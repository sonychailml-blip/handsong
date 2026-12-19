//! The song player (PLAN §7.2): a song compiled against a built scene's names, then played on the audio thread —
//! every note, expression step, bend and lane value at its exact sample frame, whatever the host's buffer size.
//! Chase: a note that began before the play point starts there, with its expression as it stood. The loop brace:
//! at its end every song note is released at that frame and playing goes on from its start (chased). An edit while
//! playing compiles a new song off the audio thread; `swap` keeps every note that is still the same note sounding.
//! Nothing here allocates while playing: every buffer is sized when the song is compiled.
use crate::clock::{Clock, Metre};
use crate::media::Media;
use hs_dsp::resample::Sinc;
use hs_engine::fx;
use hs_engine::scene::{MacroMap, Map};
use hs_engine::{BusFeed, ChainRef, Event, EventKind};
use hs_model::{LaneTarget, Scene, Song, TrackKind};
use std::sync::Arc;

/// Engine note ids of song notes carry this bit (live notes from hands, keys or MIDI never do).
pub const SONG_ID: u64 = 1 << 62;
/// A ramped lane (and a tempo ramp) sends a value every CTRL frames of song time, when it changed.
pub const CTRL: i64 = 64;
/// A song with audio tracks covers at most this many frames per call (the clips' bus feeds are this long).
pub const FEED: usize = 4096;
/// At the loop's seam a clip that crosses it fades out over these frames, and in again after the jump (no click).
const SEAM: f64 = 64.0;

#[derive(Clone, Copy, Debug)]
enum K { Off(u32), Step(u16, f32), On(u32), Expr(u32, u8, f32), Hz(u32, f64) }
#[derive(Clone, Copy, Debug)]
struct Item { at: i64, k: K }
fn class(k: &K) -> u8 { match k { K::Off(_) => 0, K::Step(..) => 1, K::On(_) => 2, K::Expr(..) | K::Hz(..) => 3 } }

#[derive(Clone, Copy, Debug)]
struct NoteC { on: i64, off: i64, set: u16, hz: f64, vel: f32, key: u64, c0: u32, c1: u32 }

#[derive(Clone, Debug)]
pub(crate) enum Tgt { Scene(MacroMap), Macro { slot: u16, index: u8 }, Fx { chain: ChainRef, fx: u8, param: u8 }, Slot(u16), Bus(u16), Tempo }

/// A clip in output frames: where it plays, which media from where at what rate, its level, fades, feed and pan.
#[derive(Clone, Copy, Debug)]
struct ClipC { start: i64, end: i64, media: usize, from: f64, rate: f64, gain: f32, fi: f64, fo: f64, feed: usize, gl: f32, gr: f32, kernel: Option<usize> }

#[derive(Clone, Debug)]
struct LaneC { pts: Vec<[f64; 2]>, ramp: bool, tgt: Tgt, last: f32 }
impl LaneC {
    fn width(&self) -> usize { match &self.tgt { Tgt::Scene(m) => m.len(), _ => 1 } }
    fn value(&self, b: f64) -> f64 {
        let p = &self.pts; let i = p.partition_point(|x| x[0] <= b);
        if i == 0 { return p[0][1]; } if i == p.len() { return p[i - 1][1]; }
        let (a, c) = (p[i - 1], p[i]);
        if self.ramp && c[0] > a[0] { a[1] + (c[1] - a[1]) * (b - a[0]) / (c[0] - a[0]) } else { a[1] }
    }
}

/// A song ready to play: frames at one sample rate, targets resolved, buffers sized.
pub struct Compiled {
    sr: f64,
    pub clock: Clock,
    pub metre: Metre,
    notes: Vec<NoteC>,
    by_key: Vec<(u64, u32)>,
    curves: Vec<(i64, u8, f64)>, // frame, dim 0..3 (expression) or 4 (frequency after a bend), value
    items: Vec<Item>,
    lanes: Vec<LaneC>,
    ramped: bool,
    brace: Option<(i64, i64)>,
    /// The last frame anything happens.
    pub end: i64,
    /// The most song notes sounding at once.
    pub overlap: usize,
    sounding: Vec<(u32, u64)>,
    ev: Vec<Event>,
    bound: usize,
    clips: Vec<ClipC>,
    media: Vec<Arc<Media>>,
    kernels: Vec<Sinc>,
    feeds: Vec<BusFeed>,
    /// Clips whose media was not found (they are silent), in words.
    pub missing: Vec<String>,
}

fn key_of(track: &str, note: &str) -> u64 {
    // FNV-1a over «track␟note»: the same note keeps its key across compiles
    let mut h: u64 = 0xcbf29ce484222325;
    for b in track.bytes().chain([0x1f]).chain(note.bytes()) { h ^= b as u64; h = h.wrapping_mul(0x100000001b3); }
    h
}

/// Resolve a lane's target against the scene and its engine's names (as scene macros do; refused in words).
pub(crate) fn target(t: &LaneTarget, sc: &Scene, m: &Map, w: &str) -> Result<Tgt, String> {
    let slot = |id: &str| m.slots.iter().find(|s| s.0 == id).map(|s| s.1).ok_or_else(|| format!("{w}: no slot «{id}»"));
    let bus = |id: &str| m.buses.iter().find(|s| s.0 == id).map(|s| s.1).ok_or_else(|| format!("{w}: no bus «{id}»"));
    if !t.scene_macro.is_empty() {
        let i = sc.macros.iter().position(|x| x.id == t.scene_macro).ok_or_else(|| format!("{w}: no scene macro with id «{}»", t.scene_macro))?;
        return Ok(Tgt::Scene(m.macros.get(i).cloned().ok_or_else(|| format!("{w}: scene macro «{}» is not built", t.scene_macro))?));
    }
    if let Some(index) = t.macro_n {
        if index as usize >= hs_engine::modmatrix::N_MACRO { return Err(format!("{w}: a timbre has macros 0..{}", hs_engine::modmatrix::N_MACRO - 1)); }
        return Ok(Tgt::Macro { slot: slot(&t.slot)?, index });
    }
    if !t.gain.is_empty() {
        if t.gain == "master" { return Ok(Tgt::Bus(0)); }
        if let Some(s) = t.gain.strip_prefix("slot:") { return Ok(Tgt::Slot(slot(s)?)); }
        if let Some(b) = t.gain.strip_prefix("bus:") { return Ok(Tgt::Bus(bus(b)?)); }
        return Err(format!("{w}: gain «{}» is not slot:, bus: or master", t.gain));
    }
    let (place, n) = t.fx.rsplit_once('/').ok_or_else(|| format!("{w}: «{}» names no effect", t.fx))?;
    let fxn: usize = n.parse().map_err(|_| format!("{w}: «{}»: effect number", t.fx))?;
    let (chain, recs) = if place == "master" { (ChainRef::Bus(0), &sc.master.chain) }
        else if let Some(b) = place.strip_prefix("bus:") { (ChainRef::Bus(bus(b)?), &sc.buses.iter().find(|x| x.id == b).ok_or_else(|| format!("{w}: no bus «{b}»"))?.chain) }
        else if let Some(s) = place.strip_prefix("slot:") { (ChainRef::Slot(slot(s)?), &sc.slots.iter().find(|x| x.id == s).ok_or_else(|| format!("{w}: no slot «{s}»"))?.chain) }
        else { return Err(format!("{w}: «{}» is not slot:, bus: or master", t.fx)); };
    let rec = recs.get(fxn).ok_or_else(|| format!("{w}: «{}»: no such effect", t.fx))?;
    let ps = fx::params_of(&rec.kind).ok_or_else(|| format!("{w}: unknown effect «{}»", rec.kind))?;
    let param = ps.iter().position(|p| p.key == t.param).ok_or_else(|| format!("{w}: «{}» has no parameter «{}»", rec.kind, t.param))?;
    if fx::REBUILDS.contains(&(rec.kind.as_str(), t.param.as_str())) { return Err(format!("{w}: «{}» of «{}» is set once, not automated", t.param, rec.kind)); }
    Ok(Tgt::Fx { chain, fx: fxn as u8, param: param as u8 })
}

/// Compile the scene's song (none = silence) against the names of the engine built from that scene (no media: every
/// clip is silent and named in `missing`).
pub fn compile(sc: &Scene, m: &Map) -> Result<Compiled, String> { compile_with(sc, m, &|_| None) }
/// The same, with the clips' media found by name (the project's media folder).
pub fn compile_with(sc: &Scene, m: &Map, media: &dyn Fn(&str) -> Option<Arc<Media>>) -> Result<Compiled, String> {
    let empty = Song::default();
    let song = sc.song.as_ref().unwrap_or(&empty);
    song.check().map_err(|e| e.0)?;
    compile_song(song, sc, m, media)
}

fn scurve(x: f64) -> f32 { (0.5 - 0.5 * (std::f64::consts::PI * x.clamp(0.0, 1.0)).cos()) as f32 }

pub fn compile_song(song: &Song, sc: &Scene, m: &Map, media: &dyn Fn(&str) -> Option<Arc<Media>>) -> Result<Compiled, String> {
    let sr = m.sr as f64;
    let clock = Clock::new(&song.tempo, sc.tempo as f64);
    let fr = |b: f64| clock.frame(b, sr);
    let solo = song.tracks.iter().any(|t| t.solo);
    let (mut notes, mut curves, mut items, mut lanes) = (vec![], vec![], vec![], vec![]);
    let (mut clips, mut mlist, mut kernels, mut feeds, mut missing): (Vec<ClipC>, Vec<Arc<Media>>, Vec<Sinc>, Vec<BusFeed>, Vec<String>) = Default::default();
    for t in song.tracks.iter().filter(|t| !t.mute && (!solo || t.solo)) {
        for (li, l) in t.lanes.iter().enumerate() {
            let tgt = target(&l.target, sc, m, &format!("track «{}», lane {li}", t.id))?;
            lanes.push(LaneC { pts: l.pts.clone(), ramp: l.ramp, tgt, last: f32::NAN });
        }
        if t.kind == TrackKind::Audio {
            let bus = if t.bus.is_empty() || t.bus == "master" { 0 } else {
                m.buses.iter().find(|b| b.0 == t.bus).map(|b| b.1).ok_or_else(|| format!("track «{}»: no bus «{}»", t.id, t.bus))? };
            let feed = match feeds.iter().position(|f| f.bus == bus) { Some(i) => i, None => { feeds.push(BusFeed { bus, l: vec![0.0; FEED], r: vec![0.0; FEED] }); feeds.len() - 1 } };
            let (gl, gr) = ((1.0 - t.pan).min(1.0) * t.gain, (1.0 + t.pan).min(1.0) * t.gain); // balance: the centre at unity
            for c in &t.clips {
                let Some(md) = media(&c.media) else { missing.push(format!("track «{}», clip «{}»: the media «{}» is missing", t.id, c.id, c.media)); continue };
                let mi = match mlist.iter().position(|x| Arc::ptr_eq(x, &md)) { Some(i) => i, None => { mlist.push(md.clone()); mlist.len() - 1 } };
                let rate = md.sr as f64 / sr; let from = c.from * md.sr as f64;
                let kernel = if rate == 1.0 && from.fract() == 0.0 { None } else {
                    Some(match kernels.iter().position(|k| k.rate() == rate) { Some(i) => i, None => { kernels.push(Sinc::new(rate)); kernels.len() - 1 } }) };
                let start = fr(c.beat);
                clips.push(ClipC { start, end: start + (c.len * sr).round().max(1.0) as i64, media: mi, from, rate, gain: c.gain,
                                   fi: c.fade_in * sr, fo: c.fade_out * sr, feed, gl, gr, kernel });
            }
            continue;
        }
        let set = m.sets.iter().find(|s| s.0 == t.set).map(|s| s.1).ok_or_else(|| format!("track «{}»: no layer set «{}»", t.id, t.set))?;
        for n in &t.notes {
            let on = fr(n.beat); let off = fr(n.beat + n.len).max(on + 1);
            let c0 = curves.len() as u32;
            for c in &n.expr { for p in &c.pts { let at = fr(n.beat + p[0]).max(on); if at < off { curves.push((at, c.dim, p[1])); } } }
            for p in &n.bend { let at = fr(n.beat + p[0]).max(on); if at < off { curves.push((at, 4u8, n.hz * (p[1] / 1200.0).exp2())); } }
            curves[c0 as usize..].sort_by_key(|x| x.0);
            notes.push(NoteC { on, off, set, hz: n.hz, vel: n.vel, key: key_of(&t.id, &n.id), c0, c1: curves.len() as u32 });
        }
    }
    clips.sort_by_key(|c| c.start);
    if !song.tempo.is_empty() { lanes.push(LaneC { pts: vec![], ramp: true, tgt: Tgt::Tempo, last: f32::NAN }); }
    if lanes.len() > u16::MAX as usize { return Err("more than 65535 lanes".into()); }
    // notes in time order (chase walks them); curves stay where they are, each note names its range
    notes.sort_by_key(|n| n.on);
    for (i, n) in notes.iter().enumerate() {
        let i = i as u32;
        items.push(Item { at: n.on, k: K::On(i) }); items.push(Item { at: n.off, k: K::Off(i) });
        for &(at, d, v) in &curves[n.c0 as usize..n.c1 as usize] { items.push(Item { at, k: if d < 4 { K::Expr(i, d, v as f32) } else { K::Hz(i, v) } }); }
    }
    for (li, l) in lanes.iter().enumerate() { if !l.ramp { for p in &l.pts { items.push(Item { at: fr(p[0]), k: K::Step(li as u16, p[1] as f32) }); } } }
    items.sort_by_key(|x| (x.at, class(&x.k)));
    let ramped = lanes.iter().any(|l| l.ramp);
    let brace = song.brace.filter(|b| b.on).map(|b| (fr(b.from), fr(b.to)));
    if matches!(brace, Some((a, b)) if b <= a) { return Err("the loop brace is shorter than one sample".into()); }
    let end = notes.iter().map(|n| n.off).chain(clips.iter().map(|c| c.end)).chain(lanes.iter().filter_map(|l| l.pts.last().map(|p| fr(p[0])))).max().unwrap_or(0);
    let overlap = { let mut e: Vec<(i64, i32)> = notes.iter().flat_map(|n| [(n.on, 1), (n.off, -1)]).collect();
                    e.sort_by_key(|x| (x.0, x.1)); let (mut c, mut mx) = (0i32, 0i32); for x in e { c += x.1; mx = mx.max(c); } mx as usize };
    let mut by_key: Vec<(u64, u32)> = notes.iter().enumerate().map(|(i, n)| (n.key, i as u32)).collect(); by_key.sort();
    let bound = 6 * overlap + lanes.iter().map(|l| l.width()).sum::<usize>() + 64;
    Ok(Compiled { sr, clock, metre: Metre::new(&song.metre), notes, by_key, curves, items, lanes, ramped, brace, end, overlap,
                  sounding: Vec::with_capacity(overlap + 16), ev: Vec::with_capacity(4 * bound + 4096), bound,
                  clips, media: mlist, kernels, feeds, missing })
}

impl Compiled {
    pub fn sr(&self) -> f64 { self.sr }
    pub fn notes(&self) -> usize { self.notes.len() }
    /// The loop brace in frames, when it is on.
    pub fn brace(&self) -> Option<(i64, i64)> { self.brace }
}

/// Plays a compiled song. Control (play, stop, seek, swap) between buffers; `process` once per buffer.
pub struct Player {
    c: Box<Compiled>,
    pos: i64,
    playing: bool,
    chase: bool,
    carry: bool,
    cursor: usize,
    next_tick: i64,
    next_id: u64,
    /// Events that found no room (a bug if ever above 0; checked by the tests).
    pub dropped: u32,
    /// The click's gain (0: off) and its sound for the last `process` (frames from its start), sized once.
    click_gain: f32, click: Vec<f32>,
    /// Times playing went round the loop (from the loop's end to its start).
    wraps: u64,
    #[cfg(test)] pub(crate) no_chase: bool,
}

/// The click for buffer frames o0..o1 (buffer frame 0 = song frame `base`).
fn render_click(c: &Compiled, out: &mut [f32], gain: f32, o0: i64, o1: i64, base: i64) {
    if gain > 0.0 && o1 > o0 { crate::click::add(&c.clock, &c.metre, c.sr, base + o0, base + o1, gain, &mut out[o0 as usize..o1 as usize]); }
}

/// The clips' sound for buffer frames o0..o1, where buffer frame 0 is song frame `base`, added into their feeds.
fn render_clips(c: &mut Compiled, o0: i64, o1: i64, base: i64) {
    if c.clips.is_empty() || o1 <= o0 { return; }
    let Compiled { clips, media, kernels, feeds, brace, .. } = c;
    let (s0, s1) = (base + o0, base + o1);
    for cl in clips.iter() {
        if cl.start >= s1 { break; }
        if cl.end <= s0 { continue; }
        let md = &media[cl.media]; let f = &mut feeds[cl.feed];
        for sf in cl.start.max(s0)..cl.end.min(s1) {
            let t = (sf - cl.start) as f64; let left = (cl.end - sf) as f64;
            let mut g = cl.gain;
            if t < cl.fi { g *= scurve(t / cl.fi); }
            if left < cl.fo { g *= scurve(left / cl.fo); }
            if let Some((ba, bb)) = *brace {
                if sf < bb && cl.end > bb && ((bb - sf) as f64) < SEAM { g *= ((bb - sf) as f64 / SEAM) as f32; }
                if sf >= ba && cl.start <= ba && ((sf - ba) as f64) < SEAM { g *= ((sf - ba + 1) as f64 / SEAM) as f32; }
            }
            let p = cl.from + t * cl.rate;
            let (x, y) = match cl.kernel {
                None => { let i = p as usize; (md.l.get(i).copied().unwrap_or(0.0), md.r.get(i).copied().unwrap_or(0.0)) }
                Some(k) => (kernels[k].read(&md.l, p), kernels[k].read(&md.r, p)),
            };
            let j = (sf - base) as usize;
            f.l[j] += x * g * cl.gl; f.r[j] += y * g * cl.gr;
        }
    }
}

fn push(ev: &mut Vec<Event>, dropped: &mut u32, e: Event) { if ev.len() < ev.capacity() { ev.push(e); } else { *dropped += 1; } }
fn ceil_tick(s: i64) -> i64 { (s + CTRL - 1).div_euclid(CTRL) * CTRL }

fn lane_out(l: &LaneC, v: f32, f: u32, ev: &mut Vec<Event>, dropped: &mut u32) {
    let k = match &l.tgt {
        Tgt::Scene(m) => { if ev.capacity() - ev.len() >= m.len() { m.events(v, f, ev); } else { *dropped += 1; } return; }
        Tgt::Macro { slot, index } => EventKind::Macro { timbre: *slot, index: *index, value: v },
        Tgt::Fx { chain, fx, param } => EventKind::FxParam { chain: *chain, fx: *fx, param: *param, value: v },
        Tgt::Slot(s) => EventKind::SlotGain { slot: *s, gain: v },
        Tgt::Bus(b) => EventKind::BusGain { bus: *b, gain: v },
        Tgt::Tempo => EventKind::Tempo { bpm: v },
    };
    push(ev, dropped, Event::at(f, k));
}

fn offs_all(c: &mut Compiled, f: u32, dropped: &mut u32) {
    for &(_, id) in &c.sounding { push(&mut c.ev, dropped, Event::at(f, EventKind::NoteOff { id })); }
    c.sounding.clear();
}

fn start(c: &mut Compiled, ni: u32, f: u32, next_id: &mut u64, dropped: &mut u32) {
    if c.sounding.len() == c.sounding.capacity() { *dropped += 1; return; }
    let n = c.notes[ni as usize]; let id = SONG_ID | *next_id; *next_id += 1;
    c.sounding.push((ni, id));
    push(&mut c.ev, dropped, Event::at(f, EventKind::NoteOn { id, set: n.set, hz: n.hz, vel: n.vel }));
}

fn id_of(c: &Compiled, ni: u32) -> Option<u64> { c.sounding.iter().find(|x| x.0 == ni).map(|x| x.1) }

/// Start every note that sounds across song frame `s` (began before it) and is not sounding yet, with its
/// expression and bend as they stood; put every lane at its value there.
fn chase(c: &mut Compiled, s: i64, f: u32, next_id: &mut u64, dropped: &mut u32) {
    for ni in 0..c.notes.len() {
        let n = c.notes[ni];
        if n.on >= s { break; }
        if n.off <= s || id_of(c, ni as u32).is_some() { continue; }
        start(c, ni as u32, f, next_id, dropped);
        let id = c.sounding.last().map(|x| x.1).unwrap_or(0);
        let mut state: [Option<f64>; 5] = [None; 5];
        for &(at, d, v) in &c.curves[n.c0 as usize..n.c1 as usize] { if at < s { state[d as usize] = Some(v); } }
        for (d, v) in state.iter().enumerate() { if let Some(v) = *v {
            let k = if d < 4 { EventKind::NoteExpr { id, dim: d as u8, value: v as f32 } } else { EventKind::NoteHz { id, hz: v } };
            push(&mut c.ev, dropped, Event::at(f, k));
        } }
    }
    let b = c.clock.beat(s as f64 / c.sr);
    for i in 0..c.lanes.len() {
        let v = match c.lanes[i].tgt { Tgt::Tempo => c.clock.bpm(b), _ => c.lanes[i].value(b) } as f32;
        c.lanes[i].last = v; lane_out(&c.lanes[i], v, f, &mut c.ev, dropped);
    }
}

impl Player {
    pub fn new(c: Compiled) -> Player {
        Player { c: Box::new(c), pos: 0, playing: false, chase: false, carry: false, cursor: 0, next_tick: 0, next_id: 1, dropped: 0,
                 click_gain: 0.0, click: vec![0.0; FEED], wraps: 0, #[cfg(test)] no_chase: false }
    }
    pub fn playing(&self) -> bool { self.playing }
    /// The play position in song frames.
    pub fn position(&self) -> i64 { self.pos }
    pub fn beat(&self) -> f64 { self.c.clock.beat(self.pos as f64 / self.c.sr) }
    pub fn song(&self) -> &Compiled { &self.c }
    /// Notes sounding now.
    pub fn sounding(&self) -> usize { self.c.sounding.len() }
    /// The events for the buffer `process` just covered (frames inside it).
    pub fn events(&self) -> &[Event] { &self.c.ev }
    /// The clips' sound for that buffer, per bus (none without audio tracks): give both to `Engine::process_fed`.
    pub fn feeds(&self) -> &[BusFeed] { &self.c.feeds }
    /// The click (on while its gain is above 0): its sound for the frames `process` just covered, from index 0.
    pub fn set_click(&mut self, gain: f32) { self.click_gain = gain.max(0.0); }
    pub fn click_gain(&self) -> f32 { self.click_gain }
    pub fn click(&self) -> &[f32] { &self.click }
    /// Times playing has gone round the loop.
    pub fn wraps(&self) -> u64 { self.wraps }

    fn take_ev(&mut self) { if !self.carry { self.c.ev.clear(); } self.carry = true; }
    pub fn play(&mut self) { if !self.playing { self.playing = true; self.chase = true; self.next_tick = ceil_tick(self.pos); } }
    /// Stop: every song note is released at the next buffer's first frame.
    pub fn stop(&mut self) {
        if !self.playing { return; }
        self.take_ev(); let c = &mut *self.c; offs_all(c, 0, &mut self.dropped);
        self.playing = false; for l in c.lanes.iter_mut() { l.last = f32::NAN; }
    }
    /// Move the play position (song frames); while playing, sounding notes are released and the new place chased.
    pub fn seek(&mut self, frame: i64) {
        if self.playing { self.take_ev(); offs_all(&mut self.c, 0, &mut self.dropped); self.chase = true; }
        self.pos = frame; self.cursor = self.c.items.partition_point(|x| x.at < frame); self.next_tick = ceil_tick(frame);
        for l in self.c.lanes.iter_mut() { l.last = f32::NAN; }
    }
    pub fn seek_beat(&mut self, b: f64) { let f = self.c.clock.frame(b, self.c.sr); self.seek(f); }

    /// Take a new compile of the song (an edit while playing): a note sounding now that is the same note in the new
    /// song (same id, start, set, frequency, velocity) sounds on untouched; any other is released; what the new song
    /// sounds here is chased. Returns the old song, to be freed off the audio thread.
    pub fn swap(&mut self, new: Compiled) -> Box<Compiled> { self.swap_box(Box::new(new)) }
    pub fn swap_box(&mut self, mut new: Box<Compiled>) -> Box<Compiled> {
        new.ev.clear(); new.sounding.clear();
        if self.carry { for &e in &self.c.ev { push(&mut new.ev, &mut self.dropped, e); } }
        for &(ni, id) in &self.c.sounding {
            let k = self.c.notes[ni as usize];
            let same = new.by_key.binary_search_by_key(&k.key, |x| x.0).ok().map(|j| new.by_key[j].1)
                .filter(|&j| { let m = new.notes[j as usize]; m.on == k.on && m.set == k.set && m.hz == k.hz && m.vel == k.vel && m.off > self.pos });
            match same {
                Some(j) if new.sounding.len() < new.sounding.capacity() => new.sounding.push((j, id)),
                _ => push(&mut new.ev, &mut self.dropped, Event::at(0, EventKind::NoteOff { id })),
            }
        }
        self.carry = true;
        self.cursor = new.items.partition_point(|x| x.at < self.pos); self.next_tick = ceil_tick(self.pos);
        if self.playing { self.chase = true; }
        std::mem::replace(&mut self.c, new)
    }

    /// A new engine took over (none of the old voices exist there): forget what sounded and what was waiting for the
    /// old engine, and start the new song where playing stands (chased). Returns the old song.
    pub fn restart_box(&mut self, mut new: Box<Compiled>) -> Box<Compiled> {
        new.ev.clear(); new.sounding.clear(); self.carry = false;
        self.cursor = new.items.partition_point(|x| x.at < self.pos); self.next_tick = ceil_tick(self.pos);
        if self.playing { self.chase = true; }
        std::mem::replace(&mut self.c, new)
    }

    /// Advance up to `n` frames; returns how many were covered (fewer only when the events would not fit — call
    /// again for the rest). The events are in `events()`, frames from this call's start.
    pub fn process(&mut self, n: usize) -> usize {
        let c = &mut *self.c;
        if !self.carry { c.ev.clear(); } self.carry = false;
        let g = self.click_gain;
        let n = if c.feeds.is_empty() && g == 0.0 { n } else { n.min(FEED) };
        for f in c.feeds.iter_mut() { f.l[..n].fill(0.0); f.r[..n].fill(0.0); }
        if g > 0.0 { self.click[..n].fill(0.0); }
        if !self.playing || n == 0 { return n; }
        let n = n as i64; let mut base = self.pos; let mut o = 0i64; let mut seg = 0i64;
        #[cfg(test)] let no_chase = self.no_chase;
        #[cfg(not(test))] let no_chase = false;
        if self.chase { self.chase = false; if !no_chase { chase(c, base, 0, &mut self.next_id, &mut self.dropped); } }
        loop {
            let it = c.items.get(self.cursor).map(|x| x.at - base).unwrap_or(i64::MAX);
            let tk = if c.ramped { self.next_tick - base } else { i64::MAX };
            let wr = match c.brace { Some((_, b)) if base + o <= b => b - base, _ => i64::MAX };
            let f = it.min(tk).min(wr).max(o);
            if f >= n { break; }
            if f > 0 && c.ev.len() + 2 * c.bound > c.ev.capacity() { render_clips(c, seg, f, base); render_click(c, &mut self.click, g, seg, f, base); self.pos = base + f; return f as usize; }
            o = f;
            if f == wr {
                render_clips(c, seg, f, base); render_click(c, &mut self.click, g, seg, f, base); seg = f; self.wraps += 1;
                offs_all(c, f as u32, &mut self.dropped);
                let a = c.brace.unwrap().0; base = a - f;
                self.cursor = c.items.partition_point(|x| x.at < a); self.next_tick = ceil_tick(a);
                if !no_chase { chase(c, a, f as u32, &mut self.next_id, &mut self.dropped); }
                continue;
            }
            while let Some(&x) = c.items.get(self.cursor) {
                if x.at - base > f { break; }
                self.cursor += 1; let fu = f as u32;
                match x.k {
                    K::On(i) => start(c, i, fu, &mut self.next_id, &mut self.dropped),
                    K::Off(i) => if let Some(p) = c.sounding.iter().position(|s| s.0 == i) {
                        let id = c.sounding.swap_remove(p).1; push(&mut c.ev, &mut self.dropped, Event::at(fu, EventKind::NoteOff { id }));
                    },
                    K::Expr(i, dim, value) => if let Some(id) = id_of(c, i) { push(&mut c.ev, &mut self.dropped, Event::at(fu, EventKind::NoteExpr { id, dim, value })); },
                    K::Hz(i, hz) => if let Some(id) = id_of(c, i) { push(&mut c.ev, &mut self.dropped, Event::at(fu, EventKind::NoteHz { id, hz })); },
                    K::Step(l, v) => { c.lanes[l as usize].last = v; lane_out(&c.lanes[l as usize], v, fu, &mut c.ev, &mut self.dropped); }
                }
            }
            if tk <= f {
                let b = c.clock.beat((base + f) as f64 / c.sr);
                for i in 0..c.lanes.len() {
                    if !c.lanes[i].ramp { continue; }
                    let v = match c.lanes[i].tgt { Tgt::Tempo => c.clock.bpm(b), _ => c.lanes[i].value(b) } as f32;
                    if v != c.lanes[i].last { c.lanes[i].last = v; lane_out(&c.lanes[i], v, f as u32, &mut c.ev, &mut self.dropped); }
                }
                while self.next_tick <= base + f { self.next_tick += CTRL; }
            }
        }
        render_clips(c, seg, n, base); render_click(c, &mut self.click, g, seg, n, base);
        self.pos = base + n; n as usize
    }
}
