//! The hand resolver (PLAN §3 part 4, §4.6): a hands record (`hs_model::HandMap`) compiled against a built scene's
//! names, then fed the tracker's frames — per hand three coordinates and four pinches — and turned into engine events:
//! pinches that play (notes through layer sets, chords as one group, slides, per-note expression) and controls that
//! move any targets (scene macros, timbre macros, effect parameters, levels). Runs beside the UI at the camera's rate;
//! the events go to the audio thread like the keys' notes. Deterministic: the same frames give the same events.
use crate::player::{target, Tgt};
use hs_engine::scene::Map;
use hs_engine::{Event, EventKind};
use hs_model::{Axis, Bands, Control, Field, Hand, HandMap, Layout, Mode, Play, Scene, Slide};

/// Engine note ids of hand notes carry this bit (song notes carry `SONG_ID`, keys and MIDI neither).
pub const HAND_ID: u64 = 1 << 61;

/// One hand as the tracker sees it: x left → right, y top → bottom, z far → near (0..1), and the four pinches
/// (thumb with index, middle, ring, little).
#[derive(Clone, Copy, Debug, Default, PartialEq)]
pub struct HandIn { pub seen: bool, pub x: f32, pub y: f32, pub z: f32, pub pinch: [bool; 4] }
impl HandIn {
    fn axis(&self, a: Axis, finger: Option<usize>) -> f32 {
        match a { Axis::X => self.x, Axis::Y => self.y, Axis::Z => self.z, Axis::Pinch => finger.map(|f| self.pinch[f] as u8 as f32).unwrap_or(0.0) }
    }
}

/// A frame: its time in seconds (any steady clock) and both hands (0 left, 1 right).
#[derive(Clone, Copy, Debug, Default, PartialEq)]
pub struct HandFrame { pub t: f64, pub hands: [HandIn; 2] }

/// What the hands played, for the recorder: one entry per musical note (not per layer set); `group` ≠ 0 joins the
/// notes of one chord.
#[derive(Clone, Copy, Debug, PartialEq)]
pub enum Played { On { id: u64, hz: f64, vel: f32, group: u64 }, Off { id: u64 }, Hz { id: u64, hz: f64 } }

/// `finger` None: the play sounds while any finger is pinched (one voice — Light's theremin), and plays as the index.
struct PlayC { p: Play, sets: Vec<u16>, finger: Option<usize>, st: [Held; 2] }
#[derive(Default)]
struct Held { on: bool, cell: f64, ids: Vec<u64>, hz: Vec<f64>, vel: f32, group: u64, origin: [f32; 3], expr: Vec<f32>, lost: Option<f64>,
              /// bands: the band this hand last stood in (the hysteresis remembers it across pinches) and the note held
              band: Option<i64>, note: Option<(i64, i64)> }

/// The notes a play sounds on a cell: Full's chord in a field of Full's modes, else the cell and the chord's steps.
/// In a band field the cell is the band note (degree, register) — none: the finger plays nothing in this layout.
fn notes(p: &Play, cell: f64, bn: Option<(i64, i64)>) -> Vec<f64> {
    if p.field.layout == Layout::Bands {
        let Some((deg, oct)) = bn else { return vec![] };
        let k = oct * p.field.period_n() + deg;
        return match (&p.full_chord, &p.field.mode) {
            (Some(c), Some(_)) => p.field.full_chord_hz(k as f64, c),
            _ => std::iter::once(p.field.band_hz(deg, oct)).chain(p.chord.iter().map(|&o| p.field.hz(k + o as i64))).collect(),
        };
    }
    match (&p.full_chord, &p.field.mode) {
        (Some(c), Some(_)) => p.field.full_chord_hz(cell, c),
        _ => std::iter::once(0).chain(p.chord.iter().copied()).map(|o| p.field.hz_at(cell + o as f64)).collect(),
    }
}
/// Start one musical note through every layer set of the play.
fn start(sets: &[u16], next: &mut u64, st: &mut Held, hz: f64, out: &mut Vec<Event>, played: &mut Vec<Played>) {
    let first = *next;
    for &set in sets {
        let id = HAND_ID | *next; *next += 1;
        out.push(Event::at(0, EventKind::NoteOn { id, set, hz, vel: st.vel }));
        st.ids.push(id);
    }
    st.hz.push(hz);
    played.push(Played::On { id: HAND_ID | first, hz, vel: st.vel, group: st.group });
}

struct CtlC { c: Control, finger: Option<usize>, targets: Vec<(Tgt, f32, f32)>, src: Option<usize>, gate: bool, lost: Option<f64>,
              goal: f32, val: f32, sent: f32, o_in: f32, o_val: f32 }

pub struct Resolver {
    grace: f64,
    plays: Vec<PlayC>,
    ctls: Vec<CtlC>,
    last_t: Option<f64>,
    next: u64,
    group: u64,
    /// Targets moved by more than one control, in words (allowed: the later control wins in a frame).
    pub words: Vec<String>,
}

fn hand_ok(h: Hand, i: usize) -> bool { matches!((h, i), (Hand::Any, _) | (Hand::Left, 0) | (Hand::Right, 1)) }
fn ax(i: usize) -> Axis { [Axis::X, Axis::Y, Axis::Z][i] }

/// The cell under the hand: an integer step (off, step) or a fractional one whose cell centres are the steps (glide).
fn cell_of(f: &Field, h: &HandIn, glide: bool) -> f64 {
    let n = (f.hi - f.lo + 1) as f64;
    let mut u = h.axis(f.axis, None).clamp(0.0, 1.0) as f64; if f.flip { u = 1.0 - u; }
    let pos = if glide { (u * n - 0.5).clamp(0.0, n - 1.0) } else { (u * n).floor().min(n - 1.0) };
    let mut row = 0.0;
    if f.rows > 1 {
        let mut r = h.axis(f.row_axis, None).clamp(0.0, 1.0) as f64; if f.row_flip { r = 1.0 - r; }
        row = (r * f.rows as f64).floor().min(f.rows as f64 - 1.0);
    }
    f.lo as f64 + pos + row * f.row_shift as f64
}

/// Bands: the band under the hand (Full's hysteresis against `prev`) and the note of `finger` there; the cell is a
/// number naming that note (to see a change), or −1 when the finger plays nothing.
fn band_of(f: &Field, h: &HandIn, finger: usize, prev: Option<i64>) -> (f64, i64, Option<(i64, i64)>) {
    let b = f.bands();
    let mut u = h.axis(f.axis, None).clamp(0.0, 1.0) as f64; if f.flip { u = 1.0 - u; }
    let band = Bands::band_at(u, b.bands, 1.0, prev.unwrap_or(-1));
    let bn = f.band_note(band, finger as i64);
    (bn.map(|(d, o)| (o * 4096 + d) as f64).unwrap_or(-1.0), band, bn)
}

/// Where a play stands under the hand: (cell, band, band note). A band field with glide is Full's theremin: the cell is
/// the pitch itself (Hz, so any motion is a change), the band note the nearest note.
fn place(p: &Play, h: &HandIn, finger: usize, prev: Option<i64>) -> (f64, i64, Option<(i64, i64)>) {
    if p.field.layout != Layout::Bands { return (cell_of(&p.field, h, p.slide == Slide::Glide), 0, None); }
    let (cell, band, bn) = band_of(&p.field, h, finger, prev);
    if p.slide != Slide::Glide { return (cell, band, bn); }
    let mut u = h.axis(p.field.axis, None).clamp(0.0, 1.0) as f64; if p.field.flip { u = 1.0 - u; }
    let (hz, d, o) = p.field.theremin(u, 1.0);
    (hz, band, Some((d, o)))
}
/// The pitches a play sounds where it stands: the theremin's one pitch (the cell), else its notes.
fn sounds(p: &Play, cell: f64, bn: Option<(i64, i64)>) -> Vec<f64> {
    if p.field.layout == Layout::Bands && p.slide == Slide::Glide { return vec![cell]; }
    notes(p, cell, bn)
}

impl Resolver {
    /// Compile a hands record against a scene and the names of the engine built from it (refused in words).
    pub fn new(map: &HandMap, sc: &Scene, m: &Map) -> Result<Resolver, String> {
        map.check().map_err(|e| e.0)?;
        let mut plays = vec![];
        for p in &map.plays {
            let sets = p.sets.iter().map(|s| m.sets.iter().find(|x| &x.0 == s).map(|x| x.1).ok_or_else(|| format!("play «{}»: no layer set «{s}»", p.id))).collect::<Result<Vec<_>, _>>()?;
            plays.push(PlayC { finger: p.finger.index(), sets, p: p.clone(), st: Default::default() });
        }
        let mut ctls = vec![]; let mut words = vec![];
        for (ci, c) in map.controls.iter().enumerate() {
            let mut targets = vec![];
            for (i, t) in c.targets.iter().enumerate() {
                let tg = target(&t.target, sc, m, &format!("control «{}», target {i}", c.id))?;
                targets.push((tg, t.from, t.to));
                for o in &map.controls[..ci] { if o.targets.iter().any(|x| x.target == t.target) { words.push(format!("controls «{}» and «{}» move the same target; the later wins in a frame", o.id, c.id)); } }
            }
            let s = c.start;
            ctls.push(CtlC { finger: c.finger.index(), c: c.clone(), targets, src: None, gate: false, lost: None, goal: s, val: s, sent: c.shape(s), o_in: 0.0, o_val: s });
        }
        Ok(Resolver { grace: map.grace_ms as f64 / 1000.0, plays, ctls, last_t: None, next: 0, group: 0, words })
    }

    /// Each control's value now (0..1, before its curve), in the record's order: for drawing.
    pub fn values(&self) -> Vec<f32> { self.ctls.iter().map(|c| c.val).collect() }
    /// What the hands hold now, for the picture: (the play's id, hand 0 left / 1 right, the band in a band field, the cell).
    pub fn held(&self) -> Vec<(String, usize, Option<i64>, f64)> {
        self.plays.iter().flat_map(|pc| (0..2).filter(|&i| pc.st[i].on).map(move |i| (pc.p.id.clone(), i, pc.st[i].band, pc.st[i].cell))).collect()
    }
    /// How many notes the hands hold now (each layer set counted).
    pub fn sounding(&self) -> usize { self.plays.iter().flat_map(|p| p.st.iter()).map(|h| h.ids.len()).sum() }

    /// One tracker frame → engine events (all at frame 0: the host places them at its next buffer) and, for the
    /// recorder, the notes begun, retuned and ended.
    pub fn frame(&mut self, f: &HandFrame, out: &mut Vec<Event>, played: &mut Vec<Played>) {
        let dt = self.last_t.map(|t| (f.t - t).max(0.0)).unwrap_or(0.0); self.last_t = Some(f.t);
        let grace = self.grace;
        for pi in 0..self.plays.len() {
            for hi in 0..2 {
                if !hand_ok(self.plays[pi].p.hand, hi) { continue; }
                let h = f.hands[hi];
                let pc = &mut self.plays[pi];
                // a hand missing for less than the grace keeps what it holds
                if !h.seen {
                    let st = &mut pc.st[hi];
                    if !st.on { continue; }
                    let since = *st.lost.get_or_insert(f.t);
                    if f.t - since >= grace { Self::release(pc, hi, out, played); }
                    continue;
                }
                pc.st[hi].lost = None;
                let down = match pc.finger { Some(i) => h.pinch[i], None => h.pinch.iter().any(|&x| x) };
                if down && !pc.st[hi].on { self.begin(pi, hi, &h, out, played); }
                else if !down && pc.st[hi].on { Self::release(&mut self.plays[pi], hi, out, played); }
                else if down { Self::hold(&mut self.plays[pi], hi, &h, &mut self.next, out, played); }
            }
        }
        for c in &mut self.ctls { Self::control(c, f, dt, grace, out); }
    }

    /// Every hand note ends now (the hands left, the window closed, the scene changed).
    pub fn release_all(&mut self, out: &mut Vec<Event>, played: &mut Vec<Played>) {
        for pc in &mut self.plays { for hi in 0..2 { if pc.st[hi].on { Self::release(pc, hi, out, played); } } }
    }

    fn begin(&mut self, pi: usize, hi: usize, h: &HandIn, out: &mut Vec<Event>, played: &mut Vec<Played>) {
        let chordy = !self.plays[pi].p.chord.is_empty() || self.plays[pi].p.full_chord.is_some();
        if chordy { self.group += 1; }
        let group = if chordy { self.group } else { 0 };
        let next = &mut self.next;
        let pc = &mut self.plays[pi]; let p = &pc.p;
        let (cell, band, bn) = place(p, h, pc.finger.unwrap_or(0), pc.st[hi].band);
        let vel = match p.vel.axis { Some(a) => p.vel.range[0] + (p.vel.range[1] - p.vel.range[0]) * h.axis(a, None).clamp(0.0, 1.0), None => p.vel.fixed };
        let st = &mut pc.st[hi];
        st.on = true; st.cell = cell; st.ids.clear(); st.hz.clear(); st.vel = vel; st.group = group; st.origin = [h.x, h.y, h.z]; st.expr = vec![0.0; p.expr.len()];
        if p.field.layout == Layout::Bands { st.band = Some(band); st.note = bn; }
        for hz in sounds(p, cell, bn) { start(&pc.sets, next, st, hz, out, played); }
    }

    fn hold(pc: &mut PlayC, hi: usize, h: &HandIn, next: &mut u64, out: &mut Vec<Event>, played: &mut Vec<Played>) {
        let p = &pc.p; let st = &mut pc.st[hi]; let ns = pc.sets.len();
        if p.slide != Slide::Off {
            // a band field steps from band note to band note, or (glide) slides as Full's theremin
            let bands = p.field.layout == Layout::Bands;
            let (cell, band, bn) = place(p, h, pc.finger.unwrap_or(0), st.band);
            if bands { st.band = Some(band); }
            if (cell - st.cell).abs() > 1e-9 {
                st.cell = cell; if bands { st.note = bn; }
                let hzs = sounds(p, cell, bn);
                if hzs.len() == st.hz.len() {
                    for (j, &hz) in hzs.iter().enumerate() {
                        if hz == st.hz[j] { continue; }
                        st.hz[j] = hz;
                        for &id in &st.ids[j * ns..(j + 1) * ns] { out.push(Event::at(0, EventKind::NoteHz { id, hz })); }
                        played.push(Played::Hz { id: st.ids[j * ns], hz });
                    }
                } else {
                    // a chord of another size on the new root (Full's Partch: the root alone where a type does not fit):
                    // its notes are attacked anew, in the same group, carrying the expression already moved
                    for (j, &id) in st.ids.iter().enumerate() { out.push(Event::at(0, EventKind::NoteOff { id })); if j % ns == 0 { played.push(Played::Off { id }); } }
                    st.ids.clear(); st.hz.clear();
                    for hz in hzs { start(&pc.sets, next, st, hz, out, played); }
                    for (k, x) in p.expr.iter().enumerate() { if st.expr[k] != 0.0 { for &id in &st.ids { out.push(Event::at(0, EventKind::NoteExpr { id, dim: x.dim, value: st.expr[k] })); } } }
                }
            }
        }
        for (k, x) in p.expr.iter().enumerate() {
            let a = [Axis::X, Axis::Y, Axis::Z].iter().position(|&q| q == x.axis).unwrap();
            let d = (h.axis(ax(a), None) - st.origin[a]) / x.span;
            let v = if x.bipolar { d.clamp(-1.0, 1.0) } else { d.clamp(0.0, 1.0) };
            if (v - st.expr[k]).abs() > 1e-4 {
                st.expr[k] = v;
                for &id in &st.ids { out.push(Event::at(0, EventKind::NoteExpr { id, dim: x.dim, value: v })); }
            }
        }
    }

    fn release(pc: &mut PlayC, hi: usize, out: &mut Vec<Event>, played: &mut Vec<Played>) {
        let st = &mut pc.st[hi]; let ns = pc.sets.len();
        for (j, &id) in st.ids.iter().enumerate() {
            out.push(Event::at(0, EventKind::NoteOff { id }));
            if j % ns == 0 { played.push(Played::Off { id }); }
        }
        st.ids.clear(); st.hz.clear(); st.on = false; st.lost = None;
    }

    fn control(c: &mut CtlC, f: &HandFrame, dt: f64, grace: f64, out: &mut Vec<Event>) {
        let ok = |i: usize| hand_ok(c.c.hand, i);
        let gated = |h: &HandIn| h.seen && match (c.c.axis, c.finger) { (Axis::Pinch, _) | (_, None) => true, (_, Some(fi)) => h.pinch[fi] };
        // the source: the hand already holding the control while it still does, else the first that opens the gate
        let src = c.src.filter(|&i| gated(&f.hands[i])).or_else(|| (0..2).find(|&i| ok(i) && gated(&f.hands[i])));
        let open = match src {
            Some(_) => { c.lost = None; true }
            None if c.gate => {
                // the held hand vanished (not released): keep the gate open through the grace
                let held = c.src.map(|i| f.hands[i].seen).unwrap_or(false);
                if held { false } else { let since = *c.lost.get_or_insert(f.t); f.t - since < grace }
            }
            None => false,
        };
        let s = &c.c;
        let raw = |h: &HandIn| ((h.axis(s.axis, c.finger) - s.input[0]) / (s.input[1] - s.input[0])).clamp(0.0, 1.0);
        if let Some(i) = src {
            let u = raw(&f.hands[i]);
            match s.mode {
                Mode::Abs => {
                    c.goal = if s.dead > 0.0 {
                        let d = u - 0.5;
                        if d.abs() <= s.dead { 0.5 } else { 0.5 + d.signum() * (d.abs() - s.dead) / (0.5 - s.dead) * 0.5 }
                    } else { u };
                }
                Mode::Rel => {
                    if !c.gate || c.src != Some(i) { c.o_in = u; c.o_val = c.goal; }
                    let d = u - c.o_in;
                    let d = if d.abs() <= s.dead { 0.0 } else { d - d.signum() * s.dead };
                    c.goal = (c.o_val + d * s.gain).clamp(0.0, 1.0);
                }
            }
        } else if c.gate && !open {
            if let (Mode::Abs, Some(r)) = (s.mode, s.rest) { c.goal = r; }
        }
        if src.is_some() { c.src = src; } else if !open { c.src = None; }
        c.gate = open;
        let a = if s.smooth_ms <= 0.0 { 1.0 } else { 1.0 - (-dt / (s.smooth_ms as f64 / 1000.0)).exp() } as f32;
        c.val += (c.goal - c.val) * a;
        if (c.goal - c.val).abs() < 1e-6 { c.val = c.goal; }
        let o = s.shape(c.val);
        if (o - c.sent).abs() <= 1e-6 { return; }
        c.sent = o;
        for (t, from, to) in &c.targets {
            let v = from + (to - from) * o;
            let k = match t {
                Tgt::Scene(mm) => { out.reserve(mm.len()); mm.events(v, 0, out); continue; }
                Tgt::Macro { slot, index } => EventKind::Macro { timbre: *slot, index: *index, value: v },
                Tgt::Fx { chain, fx, param } => EventKind::FxParam { chain: *chain, fx: *fx, param: *param, value: v },
                Tgt::Slot(sl) => EventKind::SlotGain { slot: *sl, gain: v },
                Tgt::Bus(b) => EventKind::BusGain { bus: *b, gain: v },
                Tgt::Tempo => continue,
            };
            out.push(Event::at(0, k));
        }
    }
}
