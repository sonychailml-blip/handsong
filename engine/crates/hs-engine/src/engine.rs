//! The engine: timbre slots (each with its own voices, macros and effect chain) → buses (each with a chain, a level,
//! an output bus and sends) → the master chain → the master's safety stage. A layer set sounds several slots on one
//! trigger, each with its own transpose, level and pan. Events are applied at their exact frame: the buffer is
//! split at every event and at every BLOCK boundary. Setup methods allocate; `process` never does.
//! Latency compensation (`align`): where paths meet (a bus's inputs), each is delayed to the slowest, so an
//! oversampled saturation on one path never comb-filters against a clean one; `latency()` is the whole delay.
use crate::events::{ChainRef, Event, EventKind};
use crate::fx::{Chain, Effect};
use crate::master::Master;
use crate::modmatrix::N_MACRO;
use crate::program::Program;
use crate::tables::Tables;
use crate::voice::Voice;
use crate::BLOCK;
use hs_dsp::delay::DelayLine;
use hs_model::{Timbre, VoiceMode};
use std::sync::Arc;

pub const MAX_LAYERS: usize = 8;
pub const MAX_NOTES: usize = 256;
/// Extra voices per poly slot for release tails beyond the timbre's polyphony.
const TAIL_VOICES: usize = 4;

/// Audio fed into a bus from outside the voices (a song's clips): `l`/`r` hold at least the frames of the call.
#[derive(Clone, Debug, Default)]
pub struct BusFeed { pub bus: u16, pub l: Vec<f32>, pub r: Vec<f32> }

/// A compensation delay on one path (stereo); 0 = none.
pub struct Comp { pub d: usize, l: DelayLine, r: DelayLine }
impl Comp {
    fn new(d: usize) -> Self { Comp { d, l: DelayLine::new(d.max(1)), r: DelayLine::new(d.max(1)) } }
    #[inline] fn run(&mut self, l: &mut [f32], r: &mut [f32]) {
        if self.d == 0 { return; }
        for i in 0..l.len() { self.l.push(l[i]); l[i] = self.l.tap(self.d); self.r.push(r[i]); r[i] = self.r.tap(self.d); }
    }
    fn clear(&mut self) { self.l.clear(); self.r.clear(); }
}

#[derive(Clone, Copy, Debug)]
pub struct LayerP { pub slot: u16, pub ratio: f64, pub gain: f32, pub pan: f32 }

struct Slot {
    prog: Program,
    voices: Vec<Voice>,
    macros: [f32; N_MACRO],
    chain: Chain,
    bus: usize,
    gain: f32,
    /// mono / legato: notes held, newest last: (note id, layer index, hz, vel)
    held: Vec<(u64, u8, f64, f32)>,
    l: [f32; BLOCK],
    r: [f32; BLOCK],
    tail: u32, // sub-blocks the chain keeps running after the last voice (reverb/delay tails)
    comp: Comp, // waits for the slowest path into its bus
}

pub struct Bus { pub chain: Chain, pub gain: f32, pub out: usize, pub sends: Vec<(usize, f32)>, l: [f32; BLOCK], r: [f32; BLOCK],
                 /// compensation: on the way to `out`, on each send, and the scratch they are applied in
                 out_comp: Comp, send_comp: Vec<Comp>, tl: [f32; BLOCK], tr: [f32; BLOCK] }

#[derive(Clone, Copy)]
struct NoteRec { id: u64, set: u16, n: u8, v: [(u16, u16, u64, f64); MAX_LAYERS] } // (slot, voice, voice tag, layer ratio)

pub struct Engine {
    pub sr: f32,
    tables: Arc<Tables>,
    slots: Vec<Slot>,
    sets: Vec<Vec<LayerP>>,
    pub buses: Vec<Bus>,
    notes: Vec<NoteRec>,
    pub master: Master,
    tag: u64,
    pub dropped: u32, // notes refused because the note table was full
    latency: usize,
    bpm: f32,
}

impl Engine {
    pub fn new(sr: f32) -> Self {
        let mut e = Engine { sr, tables: Tables::new(sr), slots: vec![], sets: vec![], buses: vec![], notes: Vec::with_capacity(MAX_NOTES),
                             master: Master::new(sr), tag: 0, dropped: 0, latency: 0, bpm: 120.0 };
        e.add_bus(0, 1.0); // bus 0 = master
        e
    }

    // ---- setup (allocates; call before playing or off the audio thread) ----

    /// A bus. `out` must be a lower index (bus 0 is the master), so one pass from the top down mixes everything.
    pub fn add_bus(&mut self, out: usize, gain: f32) -> usize {
        let i = self.buses.len();
        self.buses.push(Bus { chain: Chain::default(), gain, out: out.min(i.saturating_sub(1)), sends: vec![], l: [0.0; BLOCK], r: [0.0; BLOCK],
                              out_comp: Comp::new(0), send_comp: vec![], tl: [0.0; BLOCK], tr: [0.0; BLOCK] });
        i
    }
    pub fn add_send(&mut self, from: usize, to: usize, level: f32) -> Result<(), String> {
        if to >= from { return Err("a send goes to a lower bus".into()); }
        self.buses[from].sends.push((to, level)); Ok(())
    }

    /// A timbre slot on bus `bus`. Returns its index.
    pub fn add_timbre(&mut self, t: &Timbre, bus: usize) -> Result<u16, String> {
        let prog = Program::compile(t, self.sr)?;
        let n = voices_for(&prog);
        let base = self.slots.len() as u64 * 1000;
        let voices = (0..n).map(|i| Voice::new_for(0x5eed ^ (base + i as u64), prog.hq)).collect();
        let macros = prog.macros;
        self.slots.push(Slot { prog, voices, macros, chain: Chain::default(), bus: bus.min(self.buses.len() - 1), gain: 1.0,
                               held: Vec::with_capacity(32), l: [0.0; BLOCK], r: [0.0; BLOCK], tail: 0, comp: Comp::new(0) });
        Ok((self.slots.len() - 1) as u16)
    }
    /// Swap a slot's program in place, real-time safe: `p` gets the old one back (free it elsewhere). Refused (false)
    /// when the voice mode or the number of voices would change — that needs a rebuild. Sounding notes go on with the
    /// new settings; the slot's macros start from the new program's values (scene macros are sent again after).
    pub fn swap_program(&mut self, slot: u16, p: &mut Program) -> bool {
        let sr = self.sr;
        let Some(s) = self.slots.get_mut(slot as usize) else { return false };
        if p.mode != s.prog.mode || p.hq != s.prog.hq || voices_for(p) != s.voices.len() { return false; }
        std::mem::swap(&mut s.prog, p); s.macros = s.prog.macros;
        for v in s.voices.iter_mut().filter(|v| v.active) { v.update(&s.prog, sr); }
        true
    }
    /// Swap a slot's program (same voice mode keeps its voices; sounding notes go on with the new settings).
    pub fn replace_timbre(&mut self, slot: u16, t: &Timbre) -> Result<(), String> {
        let prog = Program::compile(t, self.sr)?; let s = &mut self.slots[slot as usize];
        let n = voices_for(&prog);
        if n != s.voices.len() || prog.hq != s.prog.hq {
            for v in s.voices.iter_mut() { v.active = false; } s.voices.clear(); s.voices.resize_with(n, || Voice::new_for(0x5eed ^ slot as u64, prog.hq)); s.held.clear();
        }
        s.macros = prog.macros; s.prog = prog; Ok(())
    }
    pub fn slot_chain(&mut self, slot: u16) -> &mut Chain { &mut self.slots[slot as usize].chain }
    pub fn chain(&mut self, c: ChainRef) -> Option<&mut Chain> {
        match c { ChainRef::Slot(i) => self.slots.get_mut(i as usize).map(|s| &mut s.chain), ChainRef::Bus(i) => self.buses.get_mut(i as usize).map(|b| &mut b.chain) }
    }
    pub fn push_slot_fx(&mut self, slot: u16, fx: Box<dyn Effect>) { self.slots[slot as usize].chain.fx.push(fx); }
    pub fn set_slot_gain(&mut self, slot: u16, g: f32) { self.slots[slot as usize].gain = g; }
    pub fn slot_count(&self) -> usize { self.slots.len() }

    /// A layer set: every layer sounds on one trigger. Returns the set number used by NoteOn.
    pub fn add_layer_set(&mut self, layers: &[LayerP]) -> Result<u16, String> {
        if layers.is_empty() || layers.len() > MAX_LAYERS { return Err(format!("a layer set holds 1..{MAX_LAYERS} layers")); }
        if layers.iter().any(|l| l.slot as usize >= self.slots.len()) { return Err("a layer names a missing timbre slot".into()); }
        self.sets.push(layers.to_vec()); Ok((self.sets.len() - 1) as u16)
    }

    /// Latency compensation, after the structure is set (allocates). Arrival delay at bus b = the latest of its
    /// inputs (its slots' chains; each bus feeding it: that bus's arrival + chain); every input waits for that one.
    /// Buses feed lower numbers only, so one pass from the top down settles every arrival.
    pub fn align(&mut self) {
        let nb = self.buses.len();
        let mut at = vec![0usize; nb]; // arrival delay at each bus input
        for s in &self.slots { at[s.bus] = at[s.bus].max(s.chain.latency()); }
        for i in (1..nb).rev() {
            let o = at[i] + self.buses[i].chain.latency();
            let b = &self.buses[i];
            at[b.out] = at[b.out].max(o);
            for &(to, _) in &b.sends { at[to] = at[to].max(o); }
        }
        for s in self.slots.iter_mut() { let d = at[s.bus] - s.chain.latency(); s.comp = Comp::new(d); }
        for i in (1..nb).rev() {
            let o = at[i] + self.buses[i].chain.latency();
            let (out, tos): (usize, Vec<usize>) = (self.buses[i].out, self.buses[i].sends.iter().map(|s| s.0).collect());
            self.buses[i].out_comp = Comp::new(at[out] - o);
            self.buses[i].send_comp = tos.iter().map(|&t| Comp::new(at[t] - o)).collect();
        }
        self.latency = at[0] + self.buses[0].chain.latency();
    }
    /// Tests only: every compensation off (the control that alignment is what makes paths sum).
    #[cfg(test)]
    pub fn align_off(&mut self) {
        for s in self.slots.iter_mut() { s.comp = Comp::new(0); }
        for b in self.buses.iter_mut() { b.out_comp = Comp::new(0); for c in b.send_comp.iter_mut() { *c = Comp::new(0); } }
    }
    /// The tempo, beats per minute (20..400): synced effects and LFOs follow at once. Also as the event `Tempo`.
    pub fn set_tempo(&mut self, bpm: f32) {
        let bpm = if bpm.is_finite() { bpm.clamp(20.0, 400.0) } else { 120.0 }; self.bpm = bpm;
        for s in self.slots.iter_mut() { s.chain.tempo(bpm); }
        for b in self.buses.iter_mut() { b.chain.tempo(bpm); }
    }
    pub fn tempo(&self) -> f32 { self.bpm }
    /// The engine's whole delay in samples (what a host compensates): 0 unless an effect looks ahead or oversamples.
    pub fn latency(&self) -> usize { self.latency }

    // ---- state ----
    pub fn active_voices(&self) -> usize { self.slots.iter().map(|s| s.voices.iter().filter(|v| v.active).count()).sum() }

    // ---- the audio thread ----

    /// Render `l.len()` frames (overwrites). `events` sorted by frame, frames relative to this buffer.
    pub fn process(&mut self, events: &[Event], l: &mut [f32], r: &mut [f32]) { self.process_fed(events, &[], l, r) }
    /// The same, with audio fed into buses (clips of a song): each feed's frames 0.. line up with this buffer's.
    pub fn process_fed(&mut self, events: &[Event], feeds: &[BusFeed], l: &mut [f32], r: &mut [f32]) {
        let n = l.len(); let mut pos = 0; let mut ei = 0;
        while pos < n {
            while ei < events.len() && (events[ei].frame as usize) <= pos { self.apply(events[ei].kind); ei += 1; }
            let mut end = (pos + BLOCK).min(n);
            if ei < events.len() { end = end.min((events[ei].frame as usize).max(pos + 1)); }
            self.render(&mut l[pos..end], &mut r[pos..end], feeds, pos);
            pos = end;
        }
        while ei < events.len() { self.apply(events[ei].kind); ei += 1; } // frames past the end: apply now
        self.master.process(l, r);
    }

    fn render(&mut self, out_l: &mut [f32], out_r: &mut [f32], feeds: &[BusFeed], at: usize) {
        let n = out_l.len();
        for b in self.buses.iter_mut() { b.l[..n].fill(0.0); b.r[..n].fill(0.0); }
        for f in feeds {
            let Some(b) = self.buses.get_mut(f.bus as usize) else { continue };
            if f.l.len() < at + n { continue; }
            for i in 0..n { b.l[i] += f.l[at + i]; b.r[i] += f.r[at + i]; }
        }
        let tb = &*self.tables; let sr = self.sr; let bpm = self.bpm;
        for s in self.slots.iter_mut() {
            let any = s.voices.iter().any(|v| v.active);
            let after = !s.chain.is_empty() || s.comp.d > 0; // something that rings on after the last voice
            if !any && (!after || s.tail == 0) { continue; }
            s.l[..n].fill(0.0); s.r[..n].fill(0.0);
            let (prog, macros) = (&s.prog, &s.macros);
            for v in s.voices.iter_mut().filter(|v| v.active) { v.render(prog, tb, sr, bpm, macros, &mut s.l[..n], &mut s.r[..n]); }
            if after {
                s.chain.process(&mut s.l[..n], &mut s.r[..n]);
                s.comp.run(&mut s.l[..n], &mut s.r[..n]);
                // keep the chain alive ~12 s after the last voice, then until it falls silent
                if any { s.tail = (12.0 * sr / BLOCK as f32) as u32; }
                else { let quiet = s.l[..n].iter().chain(s.r[..n].iter()).all(|v| v.abs() < 1e-6); s.tail = if quiet { s.tail.saturating_sub(64) } else { s.tail.saturating_sub(1) }; }
            }
            let b = &mut self.buses[s.bus]; let g = s.gain;
            for i in 0..n { b.l[i] += s.l[i] * g; b.r[i] += s.r[i] * g; }
        }
        for i in (0..self.buses.len()).rev() {
            let (lo, hi) = self.buses.split_at_mut(i);
            let (me, later) = hi.split_at_mut(1);
            let b = &mut me[0];
            // a side-chain key is a later bus (higher number): already processed this sub-block
            b.chain.process_keyed(&mut b.l[..n], &mut b.r[..n], |k| (k as usize).checked_sub(i + 1).and_then(|j| later.get(j)).map(|x| (&x.l[..n], &x.r[..n])));
            if i == 0 { for k in 0..n { out_l[k] = b.l[k] * b.gain; out_r[k] = b.r[k] * b.gain; } continue; }
            for (j, &(to, lv)) in b.sends.iter().enumerate() {
                let t = &mut lo[to];
                match b.send_comp.get_mut(j).filter(|c| c.d > 0) {
                    Some(c) => { b.tl[..n].copy_from_slice(&b.l[..n]); b.tr[..n].copy_from_slice(&b.r[..n]); c.run(&mut b.tl[..n], &mut b.tr[..n]);
                                 for k in 0..n { t.l[k] += b.tl[k] * lv; t.r[k] += b.tr[k] * lv; } }
                    None => for k in 0..n { t.l[k] += b.l[k] * lv; t.r[k] += b.r[k] * lv; },
                }
            }
            let t = &mut lo[b.out]; let g = b.gain;
            if b.out_comp.d > 0 { b.out_comp.run(&mut b.l[..n], &mut b.r[..n]); }
            for k in 0..n { t.l[k] += b.l[k] * g; t.r[k] += b.r[k] * g; }
        }
    }

    fn apply(&mut self, k: EventKind) {
        match k {
            EventKind::NoteOn { id, set, hz, vel } => self.note_on(id, set, hz, vel),
            EventKind::NoteOff { id } => self.note_off(id),
            EventKind::NoteExpr { id, dim, value } => {
                if dim > 3 { return; }
                if let Some(rec) = self.notes.iter().find(|n| n.id == id) {
                    for &(s, v, tag, _) in &rec.v[..rec.n as usize] { let vo = &mut self.slots[s as usize].voices[v as usize]; if vo.note_id == tag { vo.expr[dim as usize] = value; } }
                }
            }
            EventKind::NoteHz { id, hz } => {
                let Some(rec) = self.notes.iter().find(|n| n.id == id).copied() else { return };
                for &(s, v, tag, ratio) in &rec.v[..rec.n as usize] {
                    let sl = &mut self.slots[s as usize];
                    if sl.prog.mode != VoiceMode::Poly {
                        if let Some(h) = sl.held.iter_mut().find(|h| h.0 == id) { h.2 = hz * ratio; }
                        if sl.held.last().map(|h| h.0) != Some(id) { continue; }
                    }
                    let vo = &mut sl.voices[v as usize]; if vo.note_id == tag { vo.set_hz(hz * ratio, false); }
                }
            }
            EventKind::Macro { timbre, index, value } => { if let Some(s) = self.slots.get_mut(timbre as usize) { if (index as usize) < N_MACRO { s.macros[index as usize] = value.clamp(0.0, 1.0); } } }
            EventKind::FxParam { chain, fx, param, value } => {
                if let Some(e) = self.chain(chain).and_then(|c| c.fx.get_mut(fx as usize)) {
                    if let Some(p) = e.params().get(param as usize).copied() { e.set(param as usize, value.clamp(p.min, p.max)); }
                }
            }
            EventKind::SlotGain { slot, gain } => { if let Some(s) = self.slots.get_mut(slot as usize) { s.gain = gain; } }
            EventKind::BusGain { bus, gain } => { if let Some(b) = self.buses.get_mut(bus as usize) { b.gain = gain; } }
            EventKind::SendLevel { bus, send, level } => { if let Some(x) = self.buses.get_mut(bus as usize).and_then(|b| b.sends.get_mut(send as usize)) { x.1 = level; } }
            EventKind::Layer { set, layer, ratio, gain, pan } => {
                let Some(lp) = self.sets.get_mut(set as usize).and_then(|s| s.get_mut(layer as usize)) else { return };
                lp.ratio = ratio; lp.gain = gain; lp.pan = pan.clamp(-1.0, 1.0); let (slot, pan) = (lp.slot, lp.pan);
                // the notes sounding through this layer take the new level and pan at once (the ratio waits for the next note)
                for rec in self.notes.iter_mut() {
                    if rec.set != set || layer >= rec.n { continue; }
                    let (s, v, tag, _) = rec.v[layer as usize];
                    if s != slot { continue; }
                    let vo = &mut self.slots[s as usize].voices[v as usize]; if vo.note_id == tag { vo.layer_gain = gain; vo.layer_pan = pan; }
                }
            }
            EventKind::Tempo { bpm } => self.set_tempo(bpm),
            EventKind::AllNotesOff => { self.notes.clear(); for s in self.slots.iter_mut() { s.held.clear(); for v in s.voices.iter_mut() { v.release(); } } }
            EventKind::Panic => {
                self.notes.clear();
                for s in self.slots.iter_mut() { s.held.clear(); s.tail = 0; s.chain.reset(); s.comp.clear(); for v in s.voices.iter_mut() { v.active = false; } }
                for b in self.buses.iter_mut() { b.chain.reset(); b.out_comp.clear(); for c in b.send_comp.iter_mut() { c.clear(); } }
            }
        }
    }

    fn note_on(&mut self, id: u64, set: u16, hz: f64, vel: f32) {
        if self.notes.iter().any(|n| n.id == id) { self.note_off(id); }
        if self.notes.len() >= MAX_NOTES || set as usize >= self.sets.len() { self.dropped += 1; return; }
        let mut rec = NoteRec { id, set, n: 0, v: [(0, 0, 0, 1.0); MAX_LAYERS] };
        let nl = self.sets[set as usize].len();
        for li in 0..nl {
            let lp = self.sets[set as usize][li];
            self.tag += 1; let tag = self.tag;
            let sr = self.sr; let s = &mut self.slots[lp.slot as usize];
            let f = hz * lp.ratio;
            let vi = if s.prog.mode == VoiceMode::Poly {
                // past the polyphony the oldest held note is released; its tail rings on in a spare voice
                if s.voices.iter().filter(|v| v.active && !v.released()).count() >= s.prog.polyphony {
                    if let Some(o) = s.voices.iter_mut().filter(|v| v.active && !v.released()).min_by_key(|v| v.note_id) { o.release(); }
                }
                let vi = pick_voice(&s.voices);
                let v = &mut s.voices[vi]; let steal = v.active;
                v.start(&s.prog, sr, tag, f, vel, tag.wrapping_mul(0x9E37_79B9_7F4A_7C15), steal, true);
                vi
            } else {
                let legato = s.prog.mode == VoiceMode::Legato && !s.held.is_empty() && s.voices[0].active && !s.voices[0].released();
                s.held.retain(|h| h.0 != id); s.held.push((id, li as u8, f, vel));
                let v = &mut s.voices[0];
                if legato { v.note_id = tag; v.set_hz(f, true); }
                else {
                    v.start(&s.prog, sr, tag, f, vel, tag.wrapping_mul(0x9E37_79B9_7F4A_7C15), true, true); // a sounding voice glides
                }
                0
            };
            s.voices[vi].layer_gain = lp.gain; s.voices[vi].layer_pan = lp.pan;
            rec.v[li] = (lp.slot, vi as u16, tag, lp.ratio); rec.n += 1;
        }
        self.notes.push(rec);
    }

    fn note_off(&mut self, id: u64) {
        let Some(ix) = self.notes.iter().position(|n| n.id == id) else { return };
        let rec = self.notes.swap_remove(ix);
        for &(s, v, tag, _) in &rec.v[..rec.n as usize] {
            let sl = &mut self.slots[s as usize];
            if sl.prog.mode == VoiceMode::Poly { let vo = &mut sl.voices[v as usize]; if vo.note_id == tag { vo.release(); } continue; }
            let was_top = sl.held.last().map(|h| h.0) == Some(id);
            sl.held.retain(|h| h.0 != id);
            if !was_top { continue; }
            match sl.held.last().copied() {
                Some((pid, _, f, _)) => {
                    // back to the newest note still held: glide there, no new attack
                    let vo = &mut sl.voices[0]; vo.set_hz(f, true);
                    if let Some(pr) = self.notes.iter().find(|n| n.id == pid) {
                        if let Some(e) = pr.v[..pr.n as usize].iter().find(|e| e.0 == s) { vo.note_id = e.2; }
                    }
                }
                None => sl.voices[0].release(),
            }
        }
    }
}

/// Voices a slot keeps for a program: its polyphony plus spare voices for release tails, or one (mono, legato).
fn voices_for(p: &Program) -> usize { if p.mode == VoiceMode::Poly { p.polyphony + TAIL_VOICES } else { 1 } }

/// A free voice, else the quietest released one (taken over in place, phase kept: no click), else the oldest.
fn pick_voice(vs: &[Voice]) -> usize {
    if let Some(i) = vs.iter().position(|v| !v.active) { return i; }
    if let Some((i, _)) = vs.iter().enumerate().filter(|(_, v)| v.released()).min_by(|a, b| a.1.level().total_cmp(&b.1.level())) { return i; }
    vs.iter().enumerate().min_by_key(|(_, v)| v.note_id).map(|(i, _)| i).unwrap_or(0)
}

#[cfg(test)]
mod tests {
    use super::*;
    use hs_dsp::fft::spectrum_db;

    fn sine_timbre(mode: &str) -> Timbre {
        Timbre::from_json(&format!(r#"{{"format":"handsong/timbre-va","version":1,"id":"test.sine","voice":{{"mode":"{mode}","polyphony":4}},
            "osc":[{{"shape":"sine","level":0.5}}],"filters":[],"amp":{{"level":1}},"env":[{{"a":1,"d":50,"s":1,"r":20}}]}}"#)).unwrap()
    }
    fn peak_hz(x: &[f32], sr: f32) -> f32 {
        let n = 16384; let sp = spectrum_db(&x[..n]);
        let (i, _) = sp.iter().enumerate().skip(2).max_by(|a, b| a.1.total_cmp(b.1)).unwrap();
        i as f32 * sr / n as f32
    }

    #[test]
    fn one_trigger_sounds_three_layers_in_three_octaves() {
        let sr = 48000.0; let mut e = Engine::new(sr);
        let s = e.add_timbre(&sine_timbre("poly"), 0).unwrap();
        let set = e.add_layer_set(&[LayerP { slot: s, ratio: 0.5, gain: 1.0, pan: 0.0 }, LayerP { slot: s, ratio: 1.0, gain: 1.0, pan: 0.0 },
                                    LayerP { slot: s, ratio: 2.0, gain: 1.0, pan: 0.0 }]).unwrap();
        let (mut l, mut r) = (vec![0f32; 20000], vec![0f32; 20000]);
        e.process(&[Event::at(0, EventKind::NoteOn { id: 1, set, hz: 440.0, vel: 1.0 })], &mut l, &mut r);
        assert_eq!(e.active_voices(), 3);
        let sp = spectrum_db(&l[2000..2000 + 16384]); let bin = |hz: f32| sp[(hz / sr * 16384.0).round() as usize];
        for hz in [220.0, 440.0, 880.0] { assert!(bin(hz) > bin(660.0) + 40.0, "{hz} Hz layer missing"); }
        e.process(&[Event::at(0, EventKind::NoteOff { id: 1 })], &mut l, &mut r);
        let mut l2 = vec![0f32; 4800]; let mut r2 = l2.clone(); e.process(&[], &mut l2, &mut r2);
        assert_eq!(e.active_voices(), 0, "released voices end");
    }

    #[test]
    fn a_reused_voice_starts_without_the_last_notes_expression() {
        let sr = 48000.0; let mut e = Engine::new(sr);
        let s = e.add_timbre(&sine_timbre("poly"), 0).unwrap();
        let set = e.add_layer_set(&[LayerP { slot: s, ratio: 1.0, gain: 1.0, pan: 0.0 }]).unwrap();
        let (mut l, mut r) = (vec![0f32; 4800], vec![0f32; 4800]);
        e.process(&[Event::at(0, EventKind::NoteOn { id: 1, set, hz: 300.0, vel: 1.0 }), Event::at(1, EventKind::NoteExpr { id: 1, dim: 1, value: 0.9 }),
                    Event::at(2, EventKind::NoteOff { id: 1 })], &mut l, &mut r);
        // CONTROL: the ended voice 0 still holds the old note's expression (the test can see the defect)
        assert!(!e.slots[0].voices[0].active && e.slots[0].voices[0].expr[1] == 0.9, "the set-up must leave expression on the free voice");
        e.process(&[Event::at(0, EventKind::NoteOn { id: 2, set, hz: 300.0, vel: 1.0 })], &mut l, &mut r);
        assert!(e.slots[0].voices[0].active && e.slots[0].voices[0].note_id != 0, "the new note took voice 0");
        assert_eq!(e.slots[0].voices[0].expr, [0.0; 4], "a new note starts from neutral expression");
    }

    #[test]
    fn a_note_starts_at_its_exact_frame() {
        let sr = 48000.0; let mut e = Engine::new(sr);
        let s = e.add_timbre(&sine_timbre("poly"), 0).unwrap();
        let set = e.add_layer_set(&[LayerP { slot: s, ratio: 1.0, gain: 1.0, pan: 0.0 }]).unwrap();
        let (mut l, mut r) = (vec![0f32; 256], vec![0f32; 256]);
        e.process(&[Event::at(77, EventKind::NoteOn { id: 9, set, hz: 1000.0, vel: 1.0 })], &mut l, &mut r);
        assert!(l[..77].iter().all(|v| *v == 0.0), "sound before its frame");
        assert!(l[78..90].iter().any(|v| v.abs() > 1e-4), "no sound right after its frame");
    }

    #[test]
    fn legato_glides_without_a_new_attack_and_returns_to_the_held_note() {
        let sr = 48000.0; let mut e = Engine::new(sr);
        let s = e.add_timbre(&sine_timbre("legato"), 0).unwrap();
        let set = e.add_layer_set(&[LayerP { slot: s, ratio: 1.0, gain: 1.0, pan: 0.0 }]).unwrap();
        let buf = |e: &mut Engine, ev: &[Event]| { let (mut l, mut r) = (vec![0f32; 20000], vec![0f32; 20000]); e.process(ev, &mut l, &mut r); l };
        buf(&mut e, &[Event::at(0, EventKind::NoteOn { id: 1, set, hz: 300.0, vel: 1.0 })]);
        let a = buf(&mut e, &[Event::at(0, EventKind::NoteOn { id: 2, set, hz: 500.0, vel: 1.0 })]);
        assert_eq!(e.active_voices(), 1);
        assert!((peak_hz(&a[2000..], sr) - 500.0).abs() < 6.0);
        let b = buf(&mut e, &[Event::at(0, EventKind::NoteOff { id: 2 })]);
        assert!((peak_hz(&b[2000..], sr) - 300.0).abs() < 6.0, "back to the held note");
        buf(&mut e, &[Event::at(0, EventKind::NoteOff { id: 1 })]); buf(&mut e, &[]);
        assert_eq!(e.active_voices(), 0);
    }

    #[test]
    fn polyphony_is_kept_and_tails_ring_in_spare_voices() {
        let sr = 48000.0; let mut e = Engine::new(sr);
        let s = e.add_timbre(&sine_timbre("poly"), 0).unwrap();
        let set = e.add_layer_set(&[LayerP { slot: s, ratio: 1.0, gain: 1.0, pan: 0.0 }]).unwrap();
        let ev: Vec<Event> = (0..10).map(|i| Event::at(i * 10, EventKind::NoteOn { id: i as u64, set, hz: 200.0 + 50.0 * i as f64, vel: 1.0 })).collect();
        let (mut l, mut r) = (vec![0f32; 512], vec![0f32; 512]); e.process(&ev, &mut l, &mut r);
        let held = e.slots[0].voices.iter().filter(|v| v.active && !v.released()).count();
        assert_eq!(held, 4, "polyphony 4");
        assert!(l.iter().chain(r.iter()).all(|v| v.is_finite() && v.abs() <= e.master.ceiling + 1e-6));
    }

    #[test]
    fn buses_sends_and_master_sum_correctly() {
        let sr = 48000.0; let mut e = Engine::new(sr);
        let g = e.add_bus(0, 0.5); let fxb = e.add_bus(0, 1.0);
        assert!(e.add_send(g, fxb, 1.0).is_err(), "a send up the order is refused");
        let g2 = e.add_bus(0, 1.0); e.add_send(g2, fxb, 0.25).unwrap(); let _ = g;
        let s = e.add_timbre(&sine_timbre("poly"), g2).unwrap();
        let set = e.add_layer_set(&[LayerP { slot: s, ratio: 1.0, gain: 1.0, pan: 0.0 }]).unwrap();
        let (mut l, mut r) = (vec![0f32; 4800], vec![0f32; 4800]);
        e.process(&[Event::at(0, EventKind::NoteOn { id: 1, set, hz: 440.0, vel: 1.0 })], &mut l, &mut r);
        // direct 1.0 + send 0.25 through a unity bus = 1.25 × the slot's own level (a 0.5 sine, unity at centre)
        let pk = l[2400..].iter().fold(0f32, |m, v| m.max(v.abs()));
        assert!((pk - 0.625).abs() < 0.01, "peak {pk}");
        let _ = &mut r;
    }
}
