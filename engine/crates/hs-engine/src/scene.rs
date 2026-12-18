//! Builds an engine from a scene record (hs-model `Scene`): the one path the player, the plugin, the window and the
//! renderer share. Every reference is checked and every mistake is refused in words, never half-built.
use crate::engine::{Engine, LayerP};
use crate::events::{ChainRef, Event, EventKind};
use crate::fx::{self, Chain};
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

    /// An edit as live events, when it only moves an effect parameter or a scene macro (`after` = the scene with the
    /// edit made). False: the edit changes the structure, so the engine is rebuilt from `after`. Needs only the names
    /// (`map()`), so the UI thread can ask while the engine plays elsewhere.
    pub fn live_edit(&self, after: &Scene, e: &Edit, frame: u32, out: &mut Vec<Event>) -> bool { live_edit(&self.slots, &self.buses, &self.macros, after, e, frame, out) }
}

/// See `Built::live_edit`: the same with the names given apart from the engine.
pub fn live_edit(slots: &[(String, u16)], buses: &[(String, u16)], macros: &[MacroMap], after: &Scene, e: &Edit, frame: u32, out: &mut Vec<Event>) -> bool {
    let start = out.len();
    let ok = live_one(slots, buses, macros, after, e, frame, out);
    if !ok { out.truncate(start); }
    ok
}
fn pick<'a>(seg: &str, n: usize, id_of: impl Fn(usize) -> &'a str) -> Option<usize> { seg.parse().ok().filter(|i| *i < n).or_else(|| (0..n).find(|&i| id_of(i) == seg)) }
fn live_one(slots: &[(String, u16)], buses: &[(String, u16)], macros: &[MacroMap], after: &Scene, e: &Edit, frame: u32, out: &mut Vec<Event>) -> bool {
    let path = match e {
        Edit::Group { edits } => return edits.iter().all(|x| live_one(slots, buses, macros, after, x, frame, out)),
        Edit::Set { path, .. } | Edit::Unset { path } => path,
        Edit::Insert { .. } | Edit::Remove { .. } => return false,
    };
    let seg: Vec<&str> = path.trim_start_matches('/').split('/').collect();
    // a scene macro's value
    if let ["macros", m, "value"] = seg[..] {
        let Some(i) = pick(m, after.macros.len().min(macros.len()), |_| "") else { return false };
        if out.capacity() - out.len() < 64 { return false; }
        macros[i].events(after.macros[i].value, frame, out); return true;
    }
    // an effect parameter: (chain, its records in `after`, the rest of the path)
    let (chain, recs, rest) = match seg[..] {
        ["slots", sl, "chain", ref rest @ ..] => {
            let Some(i) = pick(sl, after.slots.len(), |i| after.slots[i].id.as_str()) else { return false };
            let Some(&(_, n)) = slots.iter().find(|x| x.0 == after.slots[i].id) else { return false };
            (ChainRef::Slot(n), &after.slots[i].chain, rest)
        }
        ["buses", b, "chain", ref rest @ ..] => {
            let Some(i) = pick(b, after.buses.len(), |i| after.buses[i].id.as_str()) else { return false };
            let Some(&(_, n)) = buses.iter().find(|x| x.0 == after.buses[i].id) else { return false };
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
    let v = rec.set.get(key).copied().unwrap_or(pass[pi].def); // unset → the default
    if out.len() == out.capacity() { return false; }
    out.push(Event::at(frame, EventKind::FxParam { chain, fx: fxn as u8, param: pi as u8, value: v }));
    true
}

fn chain_of(recs: &[FxRec], sr: f32, at: &str) -> Result<Chain, String> {
    let mut c = Chain::default();
    for (n, r) in recs.iter().enumerate() {
        let mut e = fx::make(&r.kind, sr).ok_or_else(|| format!("{at}/{n}: no effect «{}»", r.kind))?;
        if let Some(k) = r.set.keys().find(|k| !e.params().iter().any(|p| p.key == k.as_str())) { return Err(format!("{at}/{n}: «{}» has no parameter «{k}»", r.kind)); }
        for i in 0..e.params().len() { let p = e.params()[i]; if let Some(v) = r.set.get(p.key) { e.set(i, v.clamp(p.min, p.max)); } }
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
    let mut left: Vec<&hs_model::BusRec> = sc.buses.iter().collect();
    while !left.is_empty() {
        let Some(k) = left.iter().position(|b| find(&ids, &b.out).is_some() && b.sends.iter().all(|s| find(&ids, &s.to).is_some())) else {
            return Err(format!("buses feed each other in a loop: {}", left.iter().map(|b| b.id.as_str()).collect::<Vec<_>>().join(", ")));
        };
        let b = left.remove(k);
        let i = e.add_bus(find(&ids, &b.out).unwrap(), b.gain);
        e.buses[i].chain = chain_of(&b.chain, sr, &format!("bus:{}", b.id))?;
        for s in &b.sends { e.add_send(i, find(&ids, &s.to).unwrap(), s.level)?; }
        ids.push((b.id.clone(), i));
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
            targets.push(Target::Fx { chain, fx: fxn, param: param as u8, from: t.from, to: t.to });
        }
        macros.push(MacroMap { name: m.name.clone(), value: m.value.clamp(0.0, 1.0), targets });
    }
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
            (r#""slots":[{"id":"x","timbre":"test.sine","chain":[{"kind":"flanger"}]}]"#, "no effect"),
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
                  Edit::Set { path: "/slots/x/gain".into(), value: serde_json::json!(0.5) },
                  Edit::Set { path: "/slots/x/chain/0/kind".into(), value: serde_json::json!("delay") }] {
            assert!(!b.live_edit(&base, &e, 0, &mut ev), "{e:?} must rebuild"); assert!(ev.is_empty());
        }
    }
}
