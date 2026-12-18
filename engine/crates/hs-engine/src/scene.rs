//! Builds an engine from a scene record (hs-model `Scene`): the one path the player, the plugin, the window and the
//! renderer share. Every reference is checked and every mistake is refused in words, never half-built.
use crate::engine::{Engine, LayerP};
use crate::events::{ChainRef, Event, EventKind};
use crate::fx::{self, Chain};
use crate::program::Program;
use hs_model::project::Edit;
use hs_model::{FxRec, Names, Scene, Timbre};

/// The engine a scene built, with its names: set and slot ids → engine numbers, scene macros → their targets.
pub struct Built {
    pub engine: Engine,
    pub sets: Vec<(String, u16)>,
    pub slots: Vec<(String, u16)>,
    pub buses: Vec<(String, u16)>,
    pub macros: Vec<MacroMap>,
}

#[derive(Clone, Debug)]
pub struct MacroMap { pub name: Names, pub value: f32, targets: Vec<Target> }

impl MacroMap {
    /// How many events one value makes.
    pub fn len(&self) -> usize { self.targets.len() }
    pub fn is_empty(&self) -> bool { self.targets.is_empty() }
    /// The events that put this macro at `value` (0..1), each at `frame`. Real-time safe while `out` has room.
    pub fn events(&self, value: f32, frame: u32, out: &mut Vec<Event>) {
        let v = value.clamp(0.0, 1.0);
        for t in &self.targets {
            if out.len() == out.capacity() { return; }
            out.push(Event::at(frame, match *t {
                Target::Macro { slot, index, from, to } => EventKind::Macro { timbre: slot, index, value: from + (to - from) * v },
                Target::Fx { chain, fx, param, from, to } => EventKind::FxParam { chain, fx, param, value: from + (to - from) * v },
            }));
        }
    }
}

#[derive(Clone, Copy, Debug)]
enum Target { Macro { slot: u16, index: u8, from: f32, to: f32 }, Fx { chain: ChainRef, fx: u8, param: u8, from: f32, to: f32 } }

impl Built {
    pub fn set(&self, id: &str) -> Option<u16> { self.sets.iter().find(|s| s.0 == id).map(|s| s.1) }
    pub fn slot(&self, id: &str) -> Option<u16> { self.slots.iter().find(|s| s.0 == id).map(|s| s.1) }
    /// The events that put scene macro `i` at `value` (0..1), each at `frame`. Real-time safe while `out` has room.
    pub fn macro_events(&self, i: usize, value: f32, frame: u32, out: &mut Vec<Event>) { if let Some(m) = self.macros.get(i) { m.events(value, frame, out); } }

    /// The names alone (cheap to keep on the UI side while the engine plays elsewhere).
    pub fn map(&self) -> Map { Map { sr: self.engine.sr, sets: self.sets.clone(), slots: self.slots.clone(), buses: self.buses.clone(), macros: self.macros.clone() } }
    /// An edit as live events, when it only moves values (effect parameters, macros, levels, layers); false: the
    /// engine is rebuilt from `after` (the scene with the edit made). A timbre edit is not taken here (see `live_change`).
    pub fn live_edit(&self, after: &Scene, e: &Edit, frame: u32, out: &mut Vec<Event>) -> bool {
        match live_change(&self.map(), after, e, frame) { Some(l) if l.programs.is_empty() => { out.extend(l.events); true } _ => false }
    }
}

/// An engine's names: set, slot and bus ids → engine numbers, and the scene macros' targets.
#[derive(Clone, Debug, Default)]
pub struct Map { pub sr: f32, pub sets: Vec<(String, u16)>, pub slots: Vec<(String, u16)>, pub buses: Vec<(String, u16)>, pub macros: Vec<MacroMap> }

/// What an edit needs to sound without a rebuild: events, and new programs for slots (`Engine::swap_program`, in this
/// order: programs first, then the events — they put the scene macros back after a swap).
pub struct LiveChange { pub events: Vec<Event>, pub programs: Vec<(u16, Box<Program>)> }

/// An edit as a live change, or None when it changes the structure (the engine is rebuilt from `after`).
pub fn live_change(m: &Map, after: &Scene, e: &Edit, frame: u32) -> Option<LiveChange> {
    let mut l = LiveChange { events: Vec::with_capacity(64), programs: vec![] };
    if !live_one(m, after, e, frame, &mut l) { return None; }
    if !l.programs.is_empty() {
        // a swapped program starts from its own macro values: the scene macros are put back on top
        for (i, mm) in m.macros.iter().enumerate() { if let Some(sm) = after.macros.get(i) { l.events.reserve(64); mm.events(sm.value, frame, &mut l.events); } }
    }
    Some(l)
}
fn pick<'a>(seg: &str, n: usize, id_of: impl Fn(usize) -> &'a str) -> Option<usize> { seg.parse().ok().filter(|i| *i < n).or_else(|| (0..n).find(|&i| id_of(i) == seg)) }
fn push(l: &mut LiveChange, frame: u32, k: EventKind) { l.events.push(Event::at(frame, k)); }
fn num_of<T>(m: &[(String, T)], id: &str) -> Option<T> where T: Copy { m.iter().find(|x| x.0 == id).map(|x| x.1) }
fn live_one(m: &Map, after: &Scene, e: &Edit, frame: u32, l: &mut LiveChange) -> bool {
    let (path, set) = match e {
        Edit::Group { edits } => return edits.iter().all(|x| live_one(m, after, x, frame, l)),
        Edit::Set { path, .. } | Edit::Unset { path } => (path, true),
        Edit::Insert { path, .. } | Edit::Remove { path, .. } => (path, false),
    };
    let seg: Vec<&str> = path.trim_start_matches('/').split('/').collect();
    // a timbre's settings: its slots get a new program (the voice mode and count stay, else a rebuild)
    if let ["timbres", t, ref rest @ ..] = seg[..] {
        if rest.is_empty() || rest[0] == "id" || (rest[0] == "voice" && (rest.len() == 1 || rest[1] == "mode" || rest[1] == "polyphony" || rest[1] == "quality")) { return false; }
        let Some(i) = pick(t, after.timbres.len(), |i| after.timbres[i].id.as_str()) else { return false };
        let tm = &after.timbres[i];
        let Ok(p) = Program::compile(tm, m.sr) else { return false };
        for sl in after.slots.iter().filter(|s| s.timbre == tm.id) {
            let Some(n) = num_of(&m.slots, &sl.id) else { return false };
            l.programs.retain(|x| x.0 != n); l.programs.push((n, Box::new(p.clone())));
        }
        return true;
    }
    if !set { return false; } // every other insert or remove changes the structure
    match seg[..] {
        ["tempo"] => { push(l, frame, EventKind::Tempo { bpm: after.tempo }); return true; }
        ["macros", mi, "value"] => {
            let Some(i) = pick(mi, after.macros.len().min(m.macros.len()), |_| "") else { return false };
            l.events.reserve(64); m.macros[i].events(after.macros[i].value, frame, &mut l.events); return true;
        }
        ["slots", sl, "gain"] => {
            let Some(i) = pick(sl, after.slots.len(), |i| after.slots[i].id.as_str()) else { return false };
            let Some(n) = num_of(&m.slots, &after.slots[i].id) else { return false };
            push(l, frame, EventKind::SlotGain { slot: n, gain: after.slots[i].gain }); return true;
        }
        ["master", "gain"] => { push(l, frame, EventKind::BusGain { bus: 0, gain: after.master.gain }); return true; }
        ["buses", b, "gain"] | ["buses", b, "sends", _, "level"] => {
            let Some(i) = pick(b, after.buses.len(), |i| after.buses[i].id.as_str()) else { return false };
            let Some(n) = num_of(&m.buses, &after.buses[i].id) else { return false };
            if let ["buses", _, "sends", k, _] = seg[..] {
                let Some(k) = k.parse::<usize>().ok().filter(|k| *k < after.buses[i].sends.len()) else { return false };
                push(l, frame, EventKind::SendLevel { bus: n, send: k as u8, level: after.buses[i].sends[k].level });
            } else { push(l, frame, EventKind::BusGain { bus: n, gain: after.buses[i].gain }); }
            return true;
        }
        ["sets", st, "layers", li, "octave" | "semi" | "cents" | "ratio" | "level" | "pan"] => {
            let Some(i) = pick(st, after.sets.len(), |i| after.sets[i].id.as_str()) else { return false };
            let Some(n) = num_of(&m.sets, &after.sets[i].id) else { return false };
            let Some(k) = li.parse::<usize>().ok().filter(|k| *k < after.sets[i].layers.len()) else { return false };
            let ly = &after.sets[i].layers[k];
            push(l, frame, EventKind::Layer { set: n, layer: k as u8, ratio: ly.ratio(), gain: ly.level, pan: ly.pan }); return true;
        }
        _ => {}
    }
    // an effect parameter: (chain, its records in `after`, the rest of the path)
    let (chain, recs, rest) = match seg[..] {
        ["slots", sl, "chain", ref rest @ ..] => {
            let Some(i) = pick(sl, after.slots.len(), |i| after.slots[i].id.as_str()) else { return false };
            let Some(n) = num_of(&m.slots, &after.slots[i].id) else { return false };
            (ChainRef::Slot(n), &after.slots[i].chain, rest)
        }
        ["buses", b, "chain", ref rest @ ..] => {
            let Some(i) = pick(b, after.buses.len(), |i| after.buses[i].id.as_str()) else { return false };
            let Some(n) = num_of(&m.buses, &after.buses[i].id) else { return false };
            (ChainRef::Bus(n), &after.buses[i].chain, rest)
        }
        ["master", "chain", ref rest @ ..] => (ChainRef::Bus(0), &after.master.chain, rest),
        _ => return false,
    };
    let [fxn, "set", key] = rest[..] else { return false };
    let Ok(fxn) = fxn.parse::<usize>() else { return false };
    let Some(rec) = recs.get(fxn) else { return false };
    let Some(pass) = fx::params_of(&rec.kind) else { return false };
    let Some(pi) = pass.iter().position(|p| p.key == key) else { return false };
    if fx::REBUILDS.contains(&(rec.kind.as_str(), key)) { return false; } // it changes the latency: rebuild
    let v = rec.set.get(key).copied().unwrap_or(pass[pi].def); // unset → the default
    push(l, frame, EventKind::FxParam { chain, fx: fxn as u8, param: pi as u8, value: v });
    true
}

fn chain_of(recs: &[FxRec], sr: f32, at: &str) -> Result<Chain, String> {
    let mut c = Chain::default();
    for (n, r) in recs.iter().enumerate() {
        if !r.key.is_empty() {
            if at.starts_with("slot:") { return Err(format!("{at}/{n}: a side-chain key works on a bus or the master")); }
            if !fx::KEYED.contains(&r.kind.as_str()) { return Err(format!("{at}/{n}: «{}» has no side-chain input", r.kind)); }
        }
        let mut e = fx::make(&r.kind, sr).ok_or_else(|| format!("{at}/{n}: no effect «{}»", r.kind))?;
        if !r.branches.is_empty() {
            let depth = at.matches("/branch").count();
            let Some(bs) = e.branches() else { return Err(format!("{at}/{n}: only a split has branches")) };
            if depth >= 2 { return Err(format!("{at}/{n}: splits nest two deep at most")); }
            if r.branches.len() > 8 { return Err(format!("{at}/{n}: a split holds at most 8 branches")); }
            for (bi, b) in r.branches.iter().enumerate() {
                if b.iter().any(|f| !f.key.is_empty()) { return Err(format!("{at}/{n}/branch{bi}: a side-chain key works on a bus or the master")); }
                bs.push(chain_of(b, sr, &format!("{at}/{n}/branch{bi}"))?);
            }
        }
        if let Some(k) = r.set.keys().find(|k| !e.params().iter().any(|p| p.key == k.as_str())) { return Err(format!("{at}/{n}: «{}» has no parameter «{k}»", r.kind)); }
        for i in 0..e.params().len() { let p = e.params()[i]; if let Some(v) = r.set.get(p.key) { e.set(i, v.clamp(p.min, p.max)); } }
        e.built();
        c.fx.push(e);
    }
    Ok(c)
}

/// Build the scene at sample rate `sr`. Timbres come from the scene's own copies first, then from `lib`.
pub fn build_scene(sc: &Scene, sr: f32, lib: &[Timbre]) -> Result<Built, String> {
    let mut e = Engine::new(sr);
    e.buses[0].gain = sc.master.gain;
    e.buses[0].chain = chain_of(&sc.master.chain, sr, "master")?;
    // buses in the listed order wherever it allows (stable), else after the buses they feed; a loop is refused
    let mut ids: Vec<(String, usize)> = vec![("master".into(), 0)];
    let find = |ids: &[(String, usize)], id: &str| ids.iter().find(|x| x.0 == id).map(|x| x.1);
    for b in &sc.buses {
        if b.id.is_empty() || b.id == "master" || sc.buses.iter().filter(|o| o.id == b.id).count() > 1 { return Err(format!("bus id «{}» is empty, reserved or used twice", b.id)); }
        for t in std::iter::once(&b.out).chain(b.sends.iter().map(|s| &s.to)) {
            if t != "master" && !sc.buses.iter().any(|o| &o.id == t) { return Err(format!("bus «{}»: no bus «{t}»", b.id)); }
        }
    }
    // side-chain keys name another bus; a bus that keys from K is built before K (so K is processed first)
    let keys_of = |c: &[FxRec]| c.iter().filter(|f| !f.key.is_empty()).map(|f| f.key.clone()).collect::<Vec<_>>();
    for (who, c) in std::iter::once(("master", &sc.master.chain)).chain(sc.buses.iter().map(|b| (b.id.as_str(), &b.chain))) {
        for k in keys_of(c) { if k == who || !sc.buses.iter().any(|o| o.id == k) { return Err(format!("{who}: the side-chain key «{k}» is not another bus")); } }
    }
    let users = |id: &str| sc.buses.iter().filter(|o| o.chain.iter().any(|f| f.key == id)).map(|o| o.id.clone()).collect::<Vec<_>>();
    let mut left: Vec<&hs_model::BusRec> = sc.buses.iter().collect();
    while !left.is_empty() {
        let Some(k) = left.iter().position(|b| find(&ids, &b.out).is_some() && b.sends.iter().all(|s| find(&ids, &s.to).is_some())
                                              && users(&b.id).iter().all(|u| find(&ids, u).is_some())) else {
            return Err(format!("buses feed each other in a loop: {}", left.iter().map(|b| b.id.as_str()).collect::<Vec<_>>().join(", ")));
        };
        let b = left.remove(k);
        let i = e.add_bus(find(&ids, &b.out).unwrap(), b.gain);
        e.buses[i].chain = chain_of(&b.chain, sr, &format!("bus:{}", b.id))?;
        for s in &b.sends { e.add_send(i, find(&ids, &s.to).unwrap(), s.level)?; }
        ids.push((b.id.clone(), i));
    }
    // the keys, now that every bus has its number
    for (bi, c) in std::iter::once((0usize, &sc.master.chain)).chain(sc.buses.iter().map(|b| (find(&ids, &b.id).unwrap(), &b.chain))) {
        e.buses[bi].chain.keys = c.iter().map(|f| if f.key.is_empty() { None } else { find(&ids, &f.key).map(|x| x as u16) }).collect();
    }
    let mut slots = vec![];
    for s in &sc.slots {
        if s.id.is_empty() || slots.iter().any(|x: &(String, u16)| x.0 == s.id) { return Err(format!("slot id «{}» is empty or used twice", s.id)); }
        let t = sc.timbres.iter().chain(lib.iter()).find(|t| t.id == s.timbre).ok_or_else(|| format!("slot «{}»: no timbre «{}»", s.id, s.timbre))?;
        let bus = find(&ids, &s.bus).ok_or_else(|| format!("slot «{}»: no bus «{}»", s.id, s.bus))?;
        let n = e.add_timbre(t, bus).map_err(|m| format!("slot «{}»: {m}", s.id))?;
        e.set_slot_gain(n, s.gain);
        *e.slot_chain(n) = chain_of(&s.chain, sr, &format!("slot:{}", s.id))?;
        slots.push((s.id.clone(), n));
    }
    let slot_of = |id: &str| slots.iter().find(|x| x.0 == id).map(|x| x.1);
    let mut sets = vec![];
    for st in &sc.sets {
        if st.id.is_empty() || sets.iter().any(|x: &(String, u16)| x.0 == st.id) { return Err(format!("set id «{}» is empty or used twice", st.id)); }
        let mut lp = vec![];
        for l in &st.layers {
            let slot = slot_of(&l.slot).ok_or_else(|| format!("set «{}»: no slot «{}»", st.id, l.slot))?;
            lp.push(LayerP { slot, ratio: l.ratio(), gain: l.level, pan: l.pan.clamp(-1.0, 1.0) });
        }
        sets.push((st.id.clone(), e.add_layer_set(&lp).map_err(|m| format!("set «{}»: {m}", st.id))?));
    }
    let mut macros = vec![];
    for (mi, m) in sc.macros.iter().enumerate() {
        let mut targets = vec![];
        for t in &m.to {
            if let Some(index) = t.macro_n {
                let slot = slot_of(&t.slot).ok_or_else(|| format!("macro {mi}: no slot «{}»", t.slot))?;
                if index as usize >= crate::modmatrix::N_MACRO { return Err(format!("macro {mi}: a timbre has macros 0..{}", crate::modmatrix::N_MACRO - 1)); }
                targets.push(Target::Macro { slot, index, from: t.from, to: t.to });
                continue;
            }
            // "slot:<id>/<n>", "bus:<id>/<n>", "master/<n>"
            let (place, n) = t.fx.rsplit_once('/').ok_or_else(|| format!("macro {mi}: target «{}» names no effect", t.fx))?;
            let fxn: u8 = n.parse().map_err(|_| format!("macro {mi}: «{}»: effect number", t.fx))?;
            let chain = if place == "master" { ChainRef::Bus(0) }
                else if let Some(b) = place.strip_prefix("bus:") { ChainRef::Bus(find(&ids, b).ok_or_else(|| format!("macro {mi}: no bus «{b}»"))? as u16) }
                else if let Some(s) = place.strip_prefix("slot:") { ChainRef::Slot(slot_of(s).ok_or_else(|| format!("macro {mi}: no slot «{s}»"))?) }
                else { return Err(format!("macro {mi}: «{}» is not slot:, bus: or master", t.fx)); };
            let fx = e.chain(chain).and_then(|c| c.fx.get(fxn as usize)).ok_or_else(|| format!("macro {mi}: «{}»: no such effect", t.fx))?;
            let param = fx.params().iter().position(|p| p.key == t.param).ok_or_else(|| format!("macro {mi}: «{}» has no parameter «{}»", fx.kind(), t.param))?;
            if fx::REBUILDS.contains(&(fx.kind(), t.param.as_str())) { return Err(format!("macro {mi}: «{}» of «{}» is set once, not moved by a macro", t.param, fx.kind())); }
            targets.push(Target::Fx { chain, fx: fxn, param: param as u8, from: t.from, to: t.to });
        }
        macros.push(MacroMap { name: m.name.clone(), value: m.value.clamp(0.0, 1.0), targets });
    }
    e.align(); // every parallel path delayed to the slowest (latency compensation)
    e.set_tempo(sc.tempo);
    let buses = ids.into_iter().skip(1).map(|(id, i)| (id, i as u16)).collect();
    let mut b = Built { engine: e, sets, slots, buses, macros };
    // scene macros start at their stored values
    let mut ev = Vec::with_capacity(64);
    for i in 0..b.macros.len() { ev.clear(); let v = b.macros[i].value; b.macro_events(i, v, 0, &mut ev); b.engine.process(&ev, &mut [], &mut []); }
    Ok(b)
}

#[cfg(test)]
mod tests {
    use super::*;
    fn sine() -> Timbre {
        Timbre::from_json(r#"{"format":"handsong/timbre-va","version":1,"id":"test.sine","osc":[{"shape":"sine","level":0.5}],"filters":[],"amp":{"level":1},"env":[{"a":1,"d":50,"s":1,"r":20}]}"#).unwrap()
    }
    fn scene(j: &str) -> Scene { Scene::from_json(j).unwrap() }

    #[test]
    fn buses_are_ordered_by_what_they_feed_and_loops_are_refused() {
        // "a" is listed first but feeds "b": it must be built after "b"
        let s = scene(r#"{"format":"handsong/scene","version":1,"id":"t","buses":[{"id":"a","out":"b"},{"id":"b","sends":[]}],
            "slots":[{"id":"x","timbre":"test.sine","bus":"a"}],"sets":[{"id":"m","layers":[{"slot":"x"}]}]}"#);
        let b = build_scene(&s, 48000.0, &[sine()]).unwrap();
        assert_eq!(b.engine.buses.len(), 3);
        assert_eq!(b.engine.buses[2].out, 1, "a → b");
        let l = scene(r#"{"format":"handsong/scene","version":1,"id":"t","buses":[{"id":"a","out":"b"},{"id":"b","out":"a"}]}"#);
        let m = build_scene(&l, 48000.0, &[]).err().unwrap(); assert!(m.contains("loop"), "{m}");
    }

    #[test]
    fn every_bad_reference_is_refused_in_words() {
        let cases = [
            (r#""slots":[{"id":"x","timbre":"nope"}]"#, "no timbre"),
            (r#""slots":[{"id":"x","timbre":"test.sine","bus":"nope"}]"#, "no bus"),
            (r#""slots":[{"id":"x","timbre":"test.sine","chain":[{"kind":"wah-wah"}]}]"#, "no effect"),
            (r#""slots":[{"id":"x","timbre":"test.sine","chain":[{"kind":"delay","set":{"tiem":1}}]}]"#, "no parameter"),
            (r#""sets":[{"id":"m","layers":[{"slot":"nope"}]}]"#, "no slot"),
            (r#""slots":[{"id":"x","timbre":"test.sine"}],"macros":[{"to":[{"fx":"slot:x/0","param":"mix"}]}]"#, "no such effect"),
        ];
        for (body, want) in cases {
            let s = scene(&format!(r#"{{"format":"handsong/scene","version":1,"id":"t",{body}}}"#));
            let m = build_scene(&s, 48000.0, &[sine()]).err().unwrap_or_default();
            assert!(m.contains(want), "{body}: «{m}» lacks «{want}»");
        }
    }

    #[test]
    fn a_scene_macro_moves_an_effect_parameter_and_a_carried_timbre_plays() {
        let s = scene(r#"{"format":"handsong/scene","version":1,"id":"t","slots":[{"id":"x","timbre":"test.sine","chain":[{"kind":"utility"}]}],
            "sets":[{"id":"m","layers":[{"slot":"x","ratio":1.5}]}],"macros":[{"value":0,"to":[{"fx":"slot:x/0","param":"gain","from":-60,"to":0}]}]}"#);
        let s = s.self_contained(&[sine()]).unwrap();
        let mut b = build_scene(&s, 48000.0, &[]).unwrap(); // only the carried copy
        let set = b.set("m").unwrap();
        let (mut l, mut r) = (vec![0f32; 9600], vec![0f32; 9600]);
        b.engine.process(&[Event::at(0, EventKind::NoteOn { id: 1, set, hz: 400.0, vel: 1.0 })], &mut l, &mut r);
        let quiet = l[4800..].iter().fold(0f32, |m, v| m.max(v.abs()));
        let mut ev = Vec::with_capacity(8); b.macro_events(0, 1.0, 0, &mut ev);
        b.engine.process(&ev, &mut l, &mut r);
        let loud = l[4800..].iter().fold(0f32, |m, v| m.max(v.abs()));
        assert!(quiet < 0.002 && (loud - 0.5).abs() < 0.01, "quiet {quiet} loud {loud}");
    }

    #[test]
    fn a_live_parameter_edit_sounds_exactly_like_a_rebuild() {
        use hs_model::project::apply;
        let base = scene(r#"{"format":"handsong/scene","version":1,"id":"t","buses":[{"id":"verb","chain":[{"kind":"reverb","set":{"mix":1}}]},{"id":"dry","sends":[{"to":"verb","level":0.5}]}],
            "slots":[{"id":"x","timbre":"test.sine","bus":"dry","chain":[{"kind":"chorus","set":{"mix":0.3}}]}],"sets":[{"id":"m","layers":[{"slot":"x"}]}]}"#);
        let play = |b: &mut Built, pre: &[Event]| {
            let set = b.set("m").unwrap(); let mut ev = pre.to_vec(); ev.push(Event::at(0, EventKind::NoteOn { id: 1, set, hz: 330.0, vel: 1.0 }));
            let (mut l, mut r) = (vec![0f32; 24000], vec![0f32; 24000]); b.engine.process(&ev, &mut l, &mut r); l
        };
        for (path, value) in [("/buses/verb/chain/0/set/decay", serde_json::json!(7.0)), ("/slots/x/chain/0/set/mix", serde_json::json!(0.9)),
                              ("/slots/0/chain/0/set/mix", serde_json::Value::Null)] {
            let e = if value.is_null() { Edit::Unset { path: path.into() } } else { Edit::Set { path: path.into(), value } };
            let mut v = serde_json::to_value(&base).unwrap(); apply(&mut v, &e).unwrap();
            let after: Scene = serde_json::from_value(v).unwrap();
            let mut live = build_scene(&base, 48000.0, &[sine()]).unwrap();
            let mut ev = Vec::with_capacity(16);
            assert!(live.live_edit(&after, &e, 0, &mut ev), "{path}: should go live");
            let a = play(&mut live, &ev);
            let b = play(&mut build_scene(&after, 48000.0, &[sine()]).unwrap(), &[]);
            let c = play(&mut build_scene(&base, 48000.0, &[sine()]).unwrap(), &[]);
            assert!(a.iter().zip(&b).all(|(x, y)| x.to_bits() == y.to_bits()), "{path}: live ≠ rebuilt");
            assert!(b.iter().zip(&c).any(|(x, y)| x != y), "{path}: the control — the edit must change the sound");
        }
        // structural edits ask for a rebuild
        let b = build_scene(&base, 48000.0, &[sine()]).unwrap(); let mut ev = Vec::with_capacity(16);
        for e in [Edit::Insert { path: "/slots/x/chain".into(), at: 0, value: serde_json::json!({"kind":"eq"}) },
                  Edit::Set { path: "/slots/x/bus".into(), value: serde_json::json!("verb") },
                  Edit::Set { path: "/slots/x/chain/0/kind".into(), value: serde_json::json!("delay") }] {
            assert!(!b.live_edit(&base, &e, 0, &mut ev), "{e:?} must rebuild"); assert!(ev.is_empty());
        }
    }

    fn rich() -> Timbre {
        Timbre::from_json(r#"{"format":"handsong/timbre-va","version":1,"id":"test.rich","voice":{"polyphony":4},
            "osc":[{"shape":"saw","level":0.4,"unison":3,"detune":12,"spread":0.5}],"filters":[{"kind":"ladder","cutoff":800,"reso":0.3}],
            "amp":{"level":0.8},"env":[{"a":5,"d":200,"s":0.6,"r":100},{"a":50,"d":300,"s":0.2,"r":100}],"lfo":[{"shape":"sine","rate":3}],
            "mods":[{"src":"macro1","dst":"f1.cutoff","depth":2.0},{"src":"env2","dst":"f1.cutoff","depth":1.0}],
            "macros":[{"value":0.1}]}"#).unwrap()
    }
    fn rich_scene() -> Scene {
        scene(r#"{"format":"handsong/scene","version":1,"id":"t","buses":[{"id":"verb","chain":[{"kind":"reverb","set":{"mix":1}}]},{"id":"dry","sends":[{"to":"verb","level":0.3}]}],
            "slots":[{"id":"x","timbre":"test.rich","bus":"dry"},{"id":"y","timbre":"test.sine","bus":"dry"}],
            "sets":[{"id":"m","layers":[{"slot":"x","level":0.7},{"slot":"y","octave":1,"level":0.5,"pan":0.3}]}],
            "macros":[{"value":0.6,"to":[{"slot":"x","macro":0}]}]}"#).self_contained(&[rich(), sine()]).unwrap()
    }
    fn after_of(base: &Scene, e: &Edit) -> Scene { let mut v = serde_json::to_value(base).unwrap(); hs_model::project::apply(&mut v, e).unwrap(); serde_json::from_value(v).unwrap() }
    fn note(b: &mut Built, pre: &[Event]) -> Vec<f32> {
        let set = b.set("m").unwrap(); let mut ev = pre.to_vec(); ev.push(Event::at(0, EventKind::NoteOn { id: 1, set, hz: 220.0, vel: 0.9 }));
        let (mut l, mut r) = (vec![0f32; 19200], vec![0f32; 19200]); b.engine.process(&ev, &mut l, &mut r); l.extend(r); l
    }
    fn same(a: &[f32], b: &[f32]) -> bool { a.iter().zip(b).all(|(x, y)| x.to_bits() == y.to_bits()) }

    #[test]
    fn a_live_timbre_level_or_layer_edit_sounds_exactly_like_a_rebuild() {
        use serde_json::json;
        let base = rich_scene();
        let set = |p: &str, v: serde_json::Value| Edit::Set { path: p.into(), value: v };
        let cases = [
            set("/timbres/test.rich/filters/0/cutoff", json!(2500.0)),
            set("/timbres/test.rich/env/0/a", json!(80.0)),
            set("/timbres/test.rich/osc/0/shape", json!("square")),
            set("/timbres/test.rich/macros/0/value", json!(0.9)), // under a scene macro: the scene's value wins, as in a rebuild
            Edit::Insert { path: "/timbres/test.rich/osc".into(), at: 1, value: json!({"shape":"sine","level":0.3,"octave":1}) },
            Edit::Remove { path: "/timbres/test.rich/mods".into(), at: 1 },
            set("/timbres/test.sine/osc/0/level", json!(0.2)),
            set("/slots/x/gain", json!(0.4)), set("/master/gain", json!(0.7)), set("/buses/dry/gain", json!(0.5)),
            set("/buses/dry/sends/0/level", json!(0.9)),
            set("/sets/m/layers/1/level", json!(0.1)), set("/sets/m/layers/1/pan", json!(-0.8)), set("/sets/m/layers/0/octave", json!(-1)),
        ];
        for e in cases {
            let after = after_of(&base, &e);
            let mut live = build_scene(&base, 48000.0, &[]).unwrap();
            let lc = live_change(&live.map(), &after, &e, 0).unwrap_or_else(|| panic!("{e:?}: should go live"));
            for (n, mut p) in lc.programs { assert!(live.engine.swap_program(n, &mut p), "{e:?}: swap refused"); }
            let a = note(&mut live, &lc.events);
            let b = note(&mut build_scene(&after, 48000.0, &[]).unwrap(), &[]);
            let c = note(&mut build_scene(&base, 48000.0, &[]).unwrap(), &[]);
            assert!(same(&a, &b), "{e:?}: live ≠ rebuilt");
            if !matches!(&e, Edit::Set { path, .. } if path.ends_with("macros/0/value")) { assert!(!same(&b, &c), "{e:?}: the control — the edit must change the sound"); }
        }
        // CONTROL: without the scene macros sent again, a swapped program keeps its own macro value and differs from a rebuild
        let e = set("/timbres/test.rich/filters/0/reso", json!(0.6)); let after = after_of(&base, &e);
        let mut live = build_scene(&base, 48000.0, &[]).unwrap();
        let lc = live_change(&live.map(), &after, &e, 0).unwrap();
        for (n, mut p) in lc.programs { live.engine.swap_program(n, &mut p); }
        assert!(!same(&note(&mut live, &[]), &note(&mut build_scene(&after, 48000.0, &[]).unwrap(), &[])), "the macro re-send must matter");
        // the voice mode, the voice count, a timbre's id and the list of timbres change the structure: rebuilt
        let m = live.map();
        for e in [set("/timbres/test.rich/voice/polyphony", json!(8)), set("/timbres/test.rich/voice/mode", json!("mono")),
                  set("/timbres/test.rich/id", json!("z")), Edit::Remove { path: "/timbres".into(), at: 1 },
                  set("/slots/x/timbre", json!("test.sine")), Edit::Insert { path: "/sets/m/layers".into(), at: 0, value: json!({"slot":"y"}) }] {
            assert!(live_change(&m, &base, &e, 0).is_none(), "{e:?} must rebuild");
        }
    }

    #[test]
    fn a_sounding_note_takes_a_layer_level_and_a_new_program_at_once() {
        let mut base = rich_scene(); base.buses[0].chain.clear(); // no reverb tail: the measure is the voices alone
        let mut b = build_scene(&base, 48000.0, &[]).unwrap();
        let set = b.set("m").unwrap(); let (mut l, mut r) = (vec![0f32; 4800], vec![0f32; 4800]);
        b.engine.process(&[Event::at(0, EventKind::NoteOn { id: 1, set, hz: 220.0, vel: 1.0 })], &mut l, &mut r);
        // both layers silenced live: the held note falls quiet
        let e = Edit::Group { edits: vec![Edit::Set { path: "/sets/m/layers/0/level".into(), value: serde_json::json!(0.0) },
                                          Edit::Set { path: "/sets/m/layers/1/level".into(), value: serde_json::json!(0.0) },
                                          Edit::Set { path: "/buses/dry/sends/0/level".into(), value: serde_json::json!(0.0) }] };
        let lc = live_change(&b.map(), &after_of(&base, &e), &e, 0).unwrap();
        b.engine.process(&lc.events, &mut l, &mut r);
        b.engine.process(&[], &mut l, &mut r);
        let pk = l.iter().fold(0f32, |m, v| m.max(v.abs())); assert!(pk < 1e-3, "still {pk}");
        // a new program under the sounding note (more unison, longer release): no panic, finite output
        let e = Edit::Set { path: "/timbres/test.rich/osc/0/unison".into(), value: serde_json::json!(9) };
        let lc = live_change(&b.map(), &after_of(&base, &e), &e, 0).unwrap();
        for (n, mut p) in lc.programs { assert!(b.engine.swap_program(n, &mut p)); }
        b.engine.process(&lc.events, &mut l, &mut r); assert!(l.iter().all(|v| v.is_finite()));
    }

    #[test]
    fn the_passport_names_every_modulation_source_and_destination() {
        use crate::modmatrix::*; use hs_model::passport::{MOD_DESTS, MOD_SOURCES};
        for s in MOD_SOURCES { assert!(src_index(s).is_some(), "{s}"); }
        for d in MOD_DESTS { assert!(*d == "osc*.pitch" || dst_index(d).is_some(), "{d}"); }
        assert_eq!(MOD_SOURCES.len(), N_SRC); assert_eq!(MOD_DESTS.len(), N_DST + 1, "every destination once, plus the osc* alias");
    }


    #[test]
    fn a_side_chain_ducks_one_bus_under_another_and_bad_keys_are_refused() {
        let mk = |key: &str| scene(&format!(r#"{{"format":"handsong/scene","version":1,"id":"t",
            "buses":[{{"id":"pad","chain":[{{"kind":"compressor","set":{{"threshold":-40,"ratio":20,"knee":0,"attack":1,"release":50}}{key}}}]}},{{"id":"solo"}}],
            "slots":[{{"id":"p","timbre":"test.sine","bus":"pad"}},{{"id":"s","timbre":"test.sine","bus":"solo"}}],
            "sets":[{{"id":"pad","layers":[{{"slot":"p","level":0.005}}]}},{{"id":"solo","layers":[{{"slot":"s"}}]}}]}}"#));
        // the pad alone (−52 dB, under the threshold) — then the solo plays: the pad must fall, only with the key
        let run = |sc: &Scene| {
            let mut b = build_scene(sc, 48000.0, &[sine()]).unwrap(); let (ps, ss) = (b.set("pad").unwrap(), b.set("solo").unwrap());
            let (mut l, mut r) = (vec![0f32; 9600], vec![0f32; 9600]);
            b.engine.process(&[Event::at(0, EventKind::NoteOn { id: 1, set: ps, hz: 2000.0, vel: 1.0 })], &mut l, &mut r);
            let before = l[4800..].iter().fold(0f32, |m, v| m.max(v.abs()));
            b.engine.process(&[Event::at(0, EventKind::NoteOn { id: 2, set: ss, hz: 100.0, vel: 1.0 })], &mut l, &mut r);
            // the pad's own part of the mix: the 2 kHz bin (the solo is at 100 Hz)
            let sp = hs_dsp::fft::spectrum_db(&l[9600 - 8192..]); let k = (2000.0 * 8192.0 / 48000.0f32).round() as usize;
            let lo = (100.0 * 8192.0 / 48000.0f32).round() as usize;
            (before, sp[k] - sp[lo])
        };
        let (b1, keyed) = run(&mk(r#","key":"solo""#)); let (b2, plain) = run(&mk(""));
        assert!(b1 > 0.002 && (b1 - b2).abs() < 1e-6, "alone the pad is the same: {b1} {b2}");
        assert!(plain - keyed > 20.0, "ducked by the solo: {plain:.1} dB → {keyed:.1} dB relative to it");
        let bad = |body: &str, want: &str| { let m = build_scene(&scene(&format!(r#"{{"format":"handsong/scene","version":1,"id":"t",{body}}}"#)), 48000.0, &[sine()]).err().unwrap_or_default();
            assert!(m.contains(want), "{body}: «{m}» lacks «{want}»"); };
        bad(r#""buses":[{"id":"a","chain":[{"kind":"compressor","key":"a"}]}]"#, "not another bus");
        bad(r#""buses":[{"id":"a","chain":[{"kind":"compressor","key":"nope"}]}]"#, "not another bus");
        bad(r#""buses":[{"id":"a","chain":[{"kind":"delay","key":"b"}]},{"id":"b"}]"#, "no side-chain input");
        bad(r#""slots":[{"id":"x","timbre":"test.sine","chain":[{"kind":"gate","key":"b"}]}],"buses":[{"id":"b"}]"#, "bus or the master");
        bad(r#""buses":[{"id":"a","out":"b","chain":[{"kind":"gate","key":"b"}]},{"id":"b"}]"#, "loop"); // a feeds b, b keys a: no order works
    }

    #[test]
    fn fm_oscillators_are_ordered_and_loops_refused() {
        let t = |osc: &str| Timbre::from_json(&format!(r#"{{"format":"handsong/timbre-va","version":1,"id":"t.fm","osc":{osc},"filters":[],"env":[{{"a":1,"d":50,"s":1,"r":20}}]}}"#)).unwrap();
        use crate::program::Program;
        let p = Program::compile(&t(r#"[{"shape":"sine","fm_from":2,"fm":1},{"shape":"sine","fm_from":3,"level":0},{"shape":"sine","level":0,"ratio":3}]"#), 48000.0).unwrap();
        assert_eq!(p.order, vec![2, 1, 0], "every modulator before its carrier");
        for (osc, want) in [(r#"[{"fm_from":2},{"fm_from":1}]"#, "loop"), (r#"[{"fm_from":1}]"#, "itself"), (r#"[{"fm_from":3}]"#, "does not exist")] {
            let m = Program::compile(&t(osc), 48000.0).err().unwrap_or_default(); assert!(m.contains(want), "{osc}: «{m}»");
        }
        // an FM voice in the engine: sidebands at f ± 3f, gone at index 0 (the control)
        let side = |fm: f32| {
            let tm = t(&format!(r#"[{{"shape":"sine","fm_from":2,"fm":{fm}}},{{"shape":"sine","level":0,"ratio":3}}]"#));
            let mut e = crate::Engine::new(48000.0); let s = e.add_timbre(&tm, 0).unwrap();
            let set = e.add_layer_set(&[crate::engine::LayerP { slot: s, ratio: 1.0, gain: 1.0, pan: 0.0 }]).unwrap();
            let (mut l, mut r) = (vec![0f32; 24000], vec![0f32; 24000]);
            e.process(&[Event::at(0, EventKind::NoteOn { id: 1, set, hz: 1000.0, vel: 1.0 })], &mut l, &mut r);
            let sp = hs_dsp::fft::spectrum_db(&l[24000 - 16384..]); sp[(4000.0 * 16384.0 / 48000.0f32).round() as usize]
        };
        assert!(side(1.0) > -12.0 && side(0.0) < -80.0, "sideband {} / without FM {}", side(1.0), side(0.0));
    }


    #[test]
    fn a_split_sums_its_branches_and_bad_splits_are_refused() {
        // one sine through the master: plain / split(clean) / split(clean, clean) / split(clean, −6 dB utility) at out −6 dB
        let peak = |master: &str| {
            let sc = scene(&format!(r#"{{"format":"handsong/scene","version":1,"id":"t","master":{{"chain":[{master}]}},
                "slots":[{{"id":"x","timbre":"test.sine"}}],"sets":[{{"id":"m","layers":[{{"slot":"x","level":0.25}}]}}]}}"#));
            let mut b = build_scene(&sc, 48000.0, &[sine()]).unwrap(); let m = b.set("m").unwrap();
            let (mut l, mut r) = (vec![0f32; 9600], vec![0f32; 9600]);
            b.engine.process(&[Event::at(0, EventKind::NoteOn { id: 1, set: m, hz: 440.0, vel: 1.0 })], &mut l, &mut r);
            l[4800..].iter().fold(0f32, |m, v| m.max(v.abs()))
        };
        let plain = peak("");
        let one = peak(r#"{"kind":"split","branches":[[]]}"#);
        let two = peak(r#"{"kind":"split","branches":[[],[]]}"#);
        let mix = peak(r#"{"kind":"split","set":{"out":-6},"branches":[[],[{"kind":"utility","set":{"gain":-6}}]]}"#);
        let none = peak(r#"{"kind":"split"}"#);
        assert!(plain > 0.05, "a signal: {plain}");
        assert!((one / plain - 1.0).abs() < 1e-4 && (none / plain - 1.0).abs() < 1e-4, "one clean branch = no branch = plain: {one} {none} {plain}");
        assert!((two / plain - 2.0).abs() < 1e-3, "two clean branches sum: {}", two / plain);
        let want = (1.0 + 10f32.powf(-6.0 / 20.0)) * 10f32.powf(-6.0 / 20.0);
        assert!((mix / plain - want).abs() < 2e-3, "branch and out levels: {} vs {want}", mix / plain);
        let bad = |master: &str, want: &str| {
            let m = build_scene(&scene(&format!(r#"{{"format":"handsong/scene","version":1,"id":"t","master":{{"chain":[{master}]}},"buses":[{{"id":"b"}}]}}"#)), 48000.0, &[sine()]).err().unwrap_or_default();
            assert!(m.contains(want), "{master}: «{m}» lacks «{want}»");
        };
        bad(r#"{"kind":"delay","branches":[[]]}"#, "only a split");
        bad(r#"{"kind":"split","branches":[[{"kind":"split","branches":[[{"kind":"split","branches":[[]]}]]}]]}"#, "two deep");
        bad(r#"{"kind":"split","branches":[[{"kind":"gate","key":"b"}]]}"#, "bus or the master");
        bad(r#"{"kind":"split","branches":[[{"kind":"wah-wah"}]]}"#, "no effect");
        // a branch's parameter is not a live event (it rebuilds); the split's own level is
        let sc = scene(r#"{"format":"handsong/scene","version":1,"id":"t","master":{"chain":[{"kind":"split","branches":[[{"kind":"delay"}]]}]}}"#);
        let b = build_scene(&sc, 48000.0, &[sine()]).unwrap();
        let ed = |path: &str| Edit::Set { path: path.into(), value: serde_json::json!(-3.0) };
        let mut after = sc.clone(); after.master.chain[0].set.insert("out".into(), -3.0);
        assert!(live_change(&b.map(), &after, &ed("/master/chain/0/set/out"), 0).is_some(), "the split's level is live");
        let mut after = sc.clone(); after.master.chain[0].branches[0][0].set.insert("mix".into(), 0.5);
        assert!(live_change(&b.map(), &after, &ed("/master/chain/0/branches/0/0/set/mix"), 0).is_none(), "a branch parameter rebuilds");
    }

    #[test]
    fn parallel_paths_are_aligned_so_clean_and_saturated_sum_without_a_comb() {
        // 31 samples apart, two equal paths cancel at 48000 / 62 = 774 Hz; aligned they double
        let hz = 48000.0 / 62.0;
        let peak = |sc: &str, off: bool| {
            let mut b = build_scene(&scene(sc), 48000.0, &[sine()]).unwrap(); if off { b.engine.align_off(); }
            let m = b.set("m").unwrap(); let (mut l, mut r) = (vec![0f32; 19200], vec![0f32; 19200]);
            b.engine.process(&[Event::at(0, EventKind::NoteOn { id: 1, set: m, hz: hz as f64, vel: 1.0 })], &mut l, &mut r);
            (l[9600..].iter().fold(0f32, |m, v| m.max(v.abs())), b.engine.latency())
        };
        let sat = r#"{"kind":"saturate","set":{"drive":0}}"#;
        let one = format!(r#"{{"format":"handsong/scene","version":1,"id":"t","slots":[{{"id":"a","timbre":"test.sine"}}],"sets":[{{"id":"m","layers":[{{"slot":"a","level":0.1}}]}}]}}"#);
        // one signal on two paths: bus «src» straight to the master, and by a send through a saturating bus «y»
        let two = format!(r#"{{"format":"handsong/scene","version":1,"id":"t","buses":[{{"id":"y","chain":[{sat}]}},{{"id":"src","sends":[{{"to":"y","level":1}}]}}],
            "slots":[{{"id":"a","timbre":"test.sine","bus":"src"}}],"sets":[{{"id":"m","layers":[{{"slot":"a","level":0.1}}]}}]}}"#);
        // a split on the master: clean + saturated
        let split = format!(r#"{{"format":"handsong/scene","version":1,"id":"t","master":{{"chain":[{{"kind":"split","branches":[[],[{sat}]]}}]}},
            "slots":[{{"id":"a","timbre":"test.sine"}}],"sets":[{{"id":"m","layers":[{{"slot":"a","level":0.1}}]}}]}}"#);
        let (p1, l1) = peak(&one, false); let (p2, l2) = peak(&two, false); let (p2off, _) = peak(&two, true); let (ps, ls) = peak(&split, false);
        assert_eq!((l1, l2, ls), (0, 31, 31), "latencies");
        assert!((p2 / p1 - 2.0).abs() < 0.02 && (ps / p1 - 2.0).abs() < 0.02, "aligned paths double: bus {} split {}", p2 / p1, ps / p1);
        assert!(p2off / p1 < 0.1, "the control: without compensation they cancel ({})", p2off / p1);
        // the split's own control: its branches unaligned (never told it was built) cancel too
        let mut x = fx::make("split", 48000.0).unwrap(); let bs = x.branches().unwrap();
        bs.push(Chain::default()); bs.push(chain_of(&[FxRec { kind: "saturate".into(), set: [("drive".to_string(), 0.0)].into(), key: String::new(), branches: vec![] }], 48000.0, "t").unwrap());
        let run = |x: &mut Box<dyn fx::Effect>| { let mut pk = 0f32; for b in 0..300 {
            let mut l: Vec<f32> = (0..64).map(|i| 0.05 * (std::f64::consts::TAU * hz * (b * 64 + i) as f64 / 48000.0).sin() as f32).collect(); let mut r = l.clone();
            x.process(&mut l, &mut r); if b > 150 { pk = l.iter().fold(pk, |m, v| m.max(v.abs())); } } pk };
        let unaligned = run(&mut x); x.reset(); x.built(); let aligned = run(&mut x);
        assert!(unaligned < 0.01 && (aligned - 0.1).abs() < 0.002, "split: unaligned {unaligned}, aligned {aligned}");
        // whole delays add up: a bus and the master both saturating at 4×, a 4× branch in a split
        let q = r#"{"kind":"saturate","set":{"quality":1}}"#;
        let deep = format!(r#"{{"format":"handsong/scene","version":1,"id":"t","master":{{"chain":[{sat},{{"kind":"split","branches":[[],[{q}]]}}]}},"buses":[{{"id":"x","chain":[{q}]}}],
            "slots":[{{"id":"a","timbre":"test.sine","bus":"x"}},{{"id":"b","timbre":"test.sine"}}],"sets":[{{"id":"m","layers":[{{"slot":"a"}}]}}]}}"#);
        // (here slot b waits 79 samples on its way into the master: its path is the faster one)
        assert_eq!(build_scene(&scene(&deep), 48000.0, &[sine()]).unwrap().engine.latency(), 79 + 31 + 79);
        // the quality setting rebuilds (the latency changes); a macro may not move it
        let mut top = scene(r#"{"format":"handsong/scene","version":1,"id":"t","master":{"chain":[{"kind":"saturate"}]}}"#); let bt = build_scene(&top, 48000.0, &[sine()]).unwrap();
        top.master.chain[0].set.insert("quality".into(), 1.0);
        assert!(live_change(&bt.map(), &top, &Edit::Set { path: "/master/chain/0/set/quality".into(), value: serde_json::json!(1.0) }, 0).is_none(), "quality rebuilds");
        let m = build_scene(&scene(r#"{"format":"handsong/scene","version":1,"id":"t","master":{"chain":[{"kind":"saturate"}]},"macros":[{"to":[{"fx":"master/0","param":"quality","from":0,"to":1}]}]}"#), 48000.0, &[sine()]).err().unwrap_or_default();
        assert!(m.contains("set once"), "«{m}»");
    }

    #[test]
    fn a_high_quality_voice_cuts_fm_aliasing_and_keeps_the_note() {
        // a 3 kHz carrier, an inharmonic 3.17 modulator at index 4: sidebands far past Nyquist
        let (fc, fm) = (3000.0f64, 3000.0 * 3.17);
        let spec = |q: &str| {
            let t = Timbre::from_json(&format!(r#"{{"format":"handsong/timbre-va","version":1,"id":"t.fmq","voice":{{"quality":"{q}"}},
                "osc":[{{"shape":"sine","level":0.5,"fm_from":2,"fm":4}},{{"shape":"sine","level":0,"ratio":3.17}}],"filters":[],"env":[{{"a":1,"d":50,"s":1,"r":20}}]}}"#)).unwrap();
            let mut e = crate::Engine::new(48000.0); let s = e.add_timbre(&t, 0).unwrap();
            let set = e.add_layer_set(&[crate::engine::LayerP { slot: s, ratio: 1.0, gain: 1.0, pan: 0.0 }]).unwrap();
            let (mut l, mut r) = (vec![0f32; 24000], vec![0f32; 24000]);
            e.process(&[Event::at(0, EventKind::NoteOn { id: 1, set, hz: fc, vel: 1.0 })], &mut l, &mut r);
            hs_dsp::fft::spectrum_db(&l[24000 - 16384..])
        };
        let bin = 48000.0 / 16384.0;
        // the true sidebands |fc + k·fm| below Nyquist; everything else (well away from them) is folded
        let legit: Vec<f64> = (-12..=12).map(|k| (fc + k as f64 * fm).abs()).filter(|f| *f < 23000.0).collect();
        // what folds into the audible band (below 19 kHz) — and, printed, the whole band (the downsampler's edge leaks above 20 kHz)
        let worst = |sp: &[f64], top_hz: f64| { let top = sp[(fc / bin).round() as usize];
            sp.iter().enumerate().skip(10).filter(|(i, _)| { let f = *i as f64 * bin; f < top_hz && legit.iter().all(|g| (f - g).abs() > 40.0) })
              .map(|(_, v)| *v).fold(-300.0, f64::max) - top };
        let (norm, high) = (spec("normal"), spec("high"));
        let (wn, wh) = (worst(&norm, 19000.0), worst(&high, 19000.0));
        println!("FM worst folded component below 19 kHz: normal {wn:.1} dB, high {wh:.1} dB; whole band: {:.1} / {:.1} dB", worst(&norm, 23000.0), worst(&high, 23000.0));
        assert!(wn > -30.0, "the control: at normal quality the folding is plain ({wn:.1} dB)");
        assert!(wh < wn - 35.0, "high quality: {wh:.1} dB vs {wn:.1} dB");
        // the note itself: the first sidebands against the carrier, within 0.3 dB of normal (spectra are scaled to their own peak)
        let c = (fc / bin).round() as usize;
        for f in [(fc - fm).abs(), fc + fm, (fc - 2.0 * fm).abs()] { let k = (f / bin).round() as usize;
            assert!(((norm[k] - norm[c]) - (high[k] - high[c])).abs() < 0.3, "{f} Hz: {} vs {}", norm[k] - norm[c], high[k] - high[c]); }
    }

    #[test]
    fn every_factory_chain_preset_builds_anywhere() {
        for c in hs_model::factory::chains() {
            let fx = serde_json::to_string(&c.chain).unwrap();
            for (place, json) in [("slot", format!(r#""slots":[{{"id":"x","timbre":"test.sine","chain":{fx}}}],"sets":[{{"id":"m","layers":[{{"slot":"x"}}]}}]"#)),
                                  ("bus", format!(r#""buses":[{{"id":"b","chain":{fx}}}]"#)), ("master", format!(r#""master":{{"chain":{fx}}}"#)),
                                  ("branch", format!(r#""master":{{"chain":[{{"kind":"split","branches":[[],{fx}]}}]}}"#))] {
                let r = build_scene(&scene(&format!(r#"{{"format":"handsong/scene","version":1,"id":"t",{json}}}"#)), 48000.0, &[sine()]);
                assert!(r.is_ok(), "{} in a {place}: {:?}", c.id, r.err());
            }
        }
        assert!(hs_model::factory::chains().len() >= 4);
    }

    #[test]
    fn synced_delays_tremolos_and_lfos_follow_the_tempo() {
        // a delay synced to a quarter: the echo at 500 ms at 120 bpm, 666.7 ms at 90; the unsynced side keeps its ms
        let echo = |bpm: f32, sync: f32| {
            let mut d = fx::make("delay", 48000.0).unwrap();
            for (k, v) in [("mix", 1.0), ("feedback", 0.0), ("wobble", 0.0), ("high_cut", 20000.0), ("low_cut", 20.0), ("sync_l", sync), ("time_l", 375.0)] { d.set_key(k, v); }
            d.tempo(bpm); d.reset();
            // one second of silence first (the time glides to its target), then the impulse
            let n = 96000; let (mut l, mut r) = (vec![0f32; n], vec![0f32; n]); l[48000] = 1.0;
            for c in (0..n).step_by(64) { let e = (c + 64).min(n); d.process(&mut l[c..e], &mut r[c..e]); }
            (l.iter().enumerate().skip(48010).max_by(|a, b| a.1.abs().total_cmp(&b.1.abs())).unwrap().0 - 48000) as f32 / 48.0
        };
        let (q120, q90, free90) = (echo(120.0, 9.0), echo(90.0, 9.0), echo(90.0, 0.0));
        assert!((q120 - 500.0).abs() < 0.5 && (q90 - 666.7).abs() < 0.5 && (free90 - 375.0).abs() < 0.5, "echo at {q120} / {q90} / unsynced {free90} ms");
        assert_eq!(hs_model::passport::DIVISIONS.len(), 14, "the «div» parameters run 0..13");
        for k in fx::KINDS { for p in fx::params_of(k).unwrap() { if p.unit == "div" { assert_eq!(p.max as usize, hs_model::passport::DIVISIONS.len() - 1, "{k}.{}", p.key); } } }
        // an LFO synced to a quarter gating the level: a period of 500 ms at 120 bpm, 1 s at 60 (the tempo as an event)
        let t = Timbre::from_json(r#"{"format":"handsong/timbre-va","version":1,"id":"t.sync","osc":[{"shape":"sine","level":0.5}],"filters":[],
            "env":[{"a":1,"d":50,"s":1,"r":20}],"lfo":[{"shape":"square","sync":"1/4"}],"mods":[{"src":"lfo1","dst":"amp.level","depth":-0.5}]}"#).unwrap();
        let cycles = |bpm: f32| {
            let mut e = crate::Engine::new(48000.0); let s = e.add_timbre(&t, 0).unwrap();
            let set = e.add_layer_set(&[crate::engine::LayerP { slot: s, ratio: 1.0, gain: 1.0, pan: 0.0 }]).unwrap();
            let (mut l, mut r) = (vec![0f32; 192000], vec![0f32; 192000]);
            e.process(&[Event::at(0, EventKind::Tempo { bpm }), Event::at(0, EventKind::NoteOn { id: 1, set, hz: 1000.0, vel: 1.0 })], &mut l, &mut r);
            let rms: Vec<f32> = l.chunks(480).map(|c| (c.iter().map(|v| v * v).sum::<f32>() / 480.0).sqrt()).collect();
            let mid = (rms.iter().cloned().fold(0f32, f32::max) + rms.iter().cloned().fold(1f32, f32::min)) / 2.0;
            // the period from the first to the last rising edge, in ms (10 ms steps)
            let up: Vec<usize> = rms.windows(2).enumerate().filter(|(_, w)| w[0] < mid && w[1] >= mid).map(|(i, _)| i).collect();
            (up[up.len() - 1] - up[0]) as f32 * 10.0 / (up.len() - 1) as f32
        };
        let (p120, p60) = (cycles(120.0), cycles(60.0));
        assert!((p120 - 500.0).abs() <= 10.0 && (p60 - 1000.0).abs() <= 10.0, "LFO period: {p120} ms at 120 bpm, {p60} ms at 60");
        // a scene's tempo: built in, and its edit is a live event
        let sc = scene(r#"{"format":"handsong/scene","version":1,"id":"t","tempo":90}"#); let b = build_scene(&sc, 48000.0, &[sine()]).unwrap();
        assert_eq!(b.engine.tempo(), 90.0);
        let mut after = sc.clone(); after.tempo = 140.0;
        let lc = live_change(&b.map(), &after, &Edit::Set { path: "/tempo".into(), value: serde_json::json!(140.0) }, 0).unwrap();
        assert!(matches!(lc.events[..], [Event { kind: EventKind::Tempo { bpm }, .. }] if bpm == 140.0));
    }
}
