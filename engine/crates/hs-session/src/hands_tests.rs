//! The hand resolver: note fields in any tuning, pinches through several sets, chords as one group, slides, the
//! grace for dropped frames, expression, controls (abs with a dead zone and curve, grab, smoothing, gates, any hand)
//! and every refusal in words. Each claim has a control that must fail.
use crate::hands::*;
use hs_engine::{build_scene, Built, Event, EventKind};
use hs_model::{HandMap, Scene, Timbre};

const SR: f32 = 48000.0;
fn sine() -> Timbre {
    Timbre::from_json(r#"{"format":"handsong/timbre-va","version":1,"id":"test.sine","osc":[{"shape":"sine","level":0.5}],"filters":[],"amp":{"level":1},"env":[{"a":1,"d":50,"s":1,"r":20}]}"#).unwrap()
}
fn scene() -> Scene {
    Scene::from_json(r#"{"format":"handsong/scene","version":1,"id":"t",
        "master":{"chain":[{"kind":"delay","set":{"mix":0}},{"kind":"saturate","set":{"quality":4}}]},
        "slots":[{"id":"a","timbre":"test.sine"},{"id":"b","timbre":"test.sine"}],
        "sets":[{"id":"main","layers":[{"slot":"a"}]},{"id":"other","layers":[{"slot":"b"}]}],
        "macros":[{"id":"wet","name":{"en":"Wet"},"to":[{"fx":"master/0","param":"mix","from":0,"to":0.5},{"slot":"a","macro":0,"from":0,"to":1}]}]}"#).unwrap()
}
fn built(sc: &Scene) -> Built { build_scene(sc, SR, &[sine()]).unwrap() }
fn map(j: &str) -> HandMap { HandMap::from_json(&format!(r#"{{"format":"handsong/hands","version":1,"id":"h",{j}}}"#)).unwrap() }
fn res(j: &str) -> Resolver { let sc = scene(); let b = built(&sc); Resolver::new(&map(j), &sc, &b.map()).unwrap() }
fn refused(j: &str) -> String {
    let sc = scene(); let b = built(&sc);
    match HandMap::from_json(&format!(r#"{{"format":"handsong/hands","version":1,"id":"h",{j}}}"#)) {
        Err(e) => e.0,
        Ok(m) => Resolver::new(&m, &sc, &b.map()).err().unwrap_or_else(|| panic!("accepted: {j}")),
    }
}

fn hand(x: f32, y: f32, z: f32, pinch: [bool; 4]) -> HandIn { HandIn { seen: true, x, y, z, pinch } }
const P1: [bool; 4] = [true, false, false, false];
const P2: [bool; 4] = [false, true, false, false];
const NO: [bool; 4] = [false; 4];
fn fr(t: f64, l: HandIn, r: HandIn) -> HandFrame { HandFrame { t, hands: [l, r] } }
fn gone() -> HandIn { HandIn::default() }
fn run(r: &mut Resolver, f: HandFrame) -> (Vec<Event>, Vec<Played>) { let (mut e, mut p) = (vec![], vec![]); r.frame(&f, &mut e, &mut p); (e, p) }
fn ons(e: &[Event]) -> Vec<(u64, u16, f64)> { e.iter().filter_map(|e| match e.kind { EventKind::NoteOn { id, set, hz, .. } => Some((id, set, hz)), _ => None }).collect() }
fn offs(e: &[Event]) -> Vec<u64> { e.iter().filter_map(|e| match e.kind { EventKind::NoteOff { id } => Some(id), _ => None }).collect() }
fn hzs(e: &[Event]) -> Vec<(u64, f64)> { e.iter().filter_map(|e| match e.kind { EventKind::NoteHz { id, hz } => Some((id, hz)), _ => None }).collect() }
fn fxv(e: &[Event]) -> Vec<f32> { e.iter().filter_map(|e| match e.kind { EventKind::FxParam { value, .. } => Some(value), _ => None }).collect() }
fn mac(e: &[Event]) -> Vec<f32> { e.iter().filter_map(|e| match e.kind { EventKind::Macro { value, .. } => Some(value), _ => None }).collect() }
/// x at the centre of cell i of n.
fn mid(i: usize, n: usize) -> f32 { ((i as f64 + 0.5) / n as f64) as f32 }
fn rel(a: f64, b: f64) -> f64 { (a / b - 1.0).abs() }

const TWELVE: &str = r#""field":{"axis":"x","base_hz":261.6255653005986,"period_cents":1200,"steps":[0,100,200,300,400,500,600,700,800,900,1000,1100],"lo":0,"hi":12}"#;

#[test]
fn a_field_sounds_its_steps_in_any_tuning() {
    // 12 equal from middle C: cell 9 is A 440
    let mut r = res(&format!(r#""plays":[{{"id":"p","finger":"index","sets":["main"],{TWELVE}}}]"#));
    let (e, _) = run(&mut r, fr(0.0, hand(mid(9, 13), 0.5, 0.5, P1), gone()));
    let o = ons(&e); assert_eq!(o.len(), 1); assert!(rel(o[0].2, 440.0) < 1e-12, "{}", o[0].2);
    // a tuning with a 3/1 period in 13 equal steps: step 13 is exactly 3 × the base
    let bp = 1200.0 * 3f64.log2();
    let steps: Vec<String> = (0..13).map(|i| format!("{}", bp * i as f64 / 13.0)).collect();
    let j = format!(r#""plays":[{{"id":"p","finger":"index","sets":["main"],"field":{{"axis":"x","base_hz":100,"period_cents":{bp},"steps":[{}],"lo":0,"hi":13}}}}]"#, steps.join(","));
    let mut r = res(&j);
    let (e, _) = run(&mut r, fr(0.0, hand(mid(13, 14), 0.5, 0.5, P1), gone()));
    assert!(rel(ons(&e)[0].2, 300.0) < 1e-12, "{}", ons(&e)[0].2);
    // rows along y, counted from the bottom: the upper row is one period higher
    let j = r#""plays":[{"id":"p","finger":"index","sets":["main"],"field":{"axis":"x","base_hz":220,"steps":[0,200,400,500,700,900,1100],"lo":0,"hi":6,"rows":2,"row_axis":"y","row_shift":7,"row_flip":true}}]"#;
    let mut r = res(j);
    let low = ons(&run(&mut r, fr(0.0, hand(mid(0, 7), 0.9, 0.5, P1), gone())).0)[0].2; run(&mut r, fr(0.01, hand(0.0, 0.9, 0.5, NO), gone()));
    let high = ons(&run(&mut r, fr(0.02, hand(mid(0, 7), 0.1, 0.5, P1), gone())).0)[0].2;
    assert!(rel(low, 220.0) < 1e-12 && rel(high, 440.0) < 1e-12, "{low} {high}");
}

#[test]
fn a_pinch_plays_every_set_and_a_chord_is_one_group() {
    let mut r = res(&format!(r#""plays":[{{"id":"p","finger":"index","sets":["main","other"],"chord":[4,7],{TWELVE}}}]"#));
    let (e, p) = run(&mut r, fr(0.0, hand(mid(0, 13), 0.5, 0.5, P1), gone()));
    let o = ons(&e);
    assert_eq!(o.len(), 6, "3 notes × 2 sets");
    assert!(o.iter().all(|x| x.0 & HAND_ID != 0));
    let mut ids: Vec<u64> = o.iter().map(|x| x.0).collect(); ids.sort(); ids.dedup(); assert_eq!(ids.len(), 6, "every engine note its own id");
    for (k, st) in [(0, 0.0), (2, 4.0), (4, 7.0)] { assert!(rel(o[k].2, 261.6255653005986 * (st / 12.0f64).exp2()) < 1e-12); assert_eq!((o[k].1, o[k + 1].1), (0, 1), "both sets"); }
    let groups: Vec<u64> = p.iter().filter_map(|x| match x { Played::On { group, .. } => Some(*group), _ => None }).collect();
    assert_eq!(groups.len(), 3, "one recorded note per musical note"); assert!(groups[0] != 0 && groups.iter().all(|g| *g == groups[0]), "{groups:?}");
    let (e, p) = run(&mut r, fr(0.02, hand(0.5, 0.5, 0.5, NO), gone()));
    let mut f = offs(&e); f.sort(); assert_eq!(f, ids, "the release ends exactly the notes begun");
    assert_eq!(p.iter().filter(|x| matches!(x, Played::Off { .. })).count(), 3);
    assert_eq!(r.sounding(), 0);
    let (_, p) = run(&mut r, fr(0.04, hand(0.5, 0.5, 0.5, P1), gone()));
    let g2 = match p[0] { Played::On { group, .. } => group, _ => 0 }; assert!(g2 != groups[0] && g2 != 0, "a new chord, a new group");
    // single notes carry no group
    let mut r = res(&format!(r#""plays":[{{"id":"p","finger":"index","sets":["main"],{TWELVE}}}]"#));
    let (_, p) = run(&mut r, fr(0.0, hand(0.5, 0.5, 0.5, P1), gone()));
    assert!(matches!(p[0], Played::On { group: 0, .. }));
}

#[test]
fn slides_retune_the_held_notes() {
    let one = |slide: &str| res(&format!(r#""plays":[{{"id":"p","finger":"index","sets":["main"],"chord":[7],"slide":"{slide}",{TWELVE}}}]"#));
    // step: inside the cell nothing; into the next cell every note retunes by one step
    let mut r = one("step");
    run(&mut r, fr(0.0, hand(mid(2, 13), 0.5, 0.5, P1), gone()));
    assert!(hzs(&run(&mut r, fr(0.01, hand(mid(2, 13) + 0.02, 0.5, 0.5, P1), gone())).0).is_empty(), "inside the cell");
    let h = hzs(&run(&mut r, fr(0.02, hand(mid(3, 13), 0.5, 0.5, P1), gone())).0);
    assert_eq!(h.len(), 2);
    assert!(rel(h[0].1, 261.6255653005986 * (3.0f64 / 12.0).exp2()) < 1e-12 && rel(h[1].1, 261.6255653005986 * (10.0f64 / 12.0).exp2()) < 1e-12);
    // CONTROL: slide off — the same motion retunes nothing
    let mut r = one("off");
    run(&mut r, fr(0.0, hand(mid(2, 13), 0.5, 0.5, P1), gone()));
    assert!(hzs(&run(&mut r, fr(0.02, hand(mid(3, 13), 0.5, 0.5, P1), gone())).0).is_empty());
    // glide: at a cell centre the step itself, halfway between two centres the middle in cents
    let mut r = one("glide");
    // glide reads the position continuously: a hand coordinate is an f32 (7 digits), so 1e-6 (0.0017 cent) is exact here
    let a = ons(&run(&mut r, fr(0.0, hand(mid(4, 13), 0.5, 0.5, P1), gone())).0)[0].2;
    assert!(rel(a, 261.6255653005986 * (4.0f64 / 12.0).exp2()) < 1e-6);
    let h = hzs(&run(&mut r, fr(0.01, hand(5.0 / 13.0, 0.5, 0.5, P1), gone())).0);
    assert!(rel(h[0].1, 261.6255653005986 * (4.5f64 / 12.0).exp2()) < 1e-6, "{}", h[0].1);
}

#[test]
fn the_grace_keeps_a_note_through_dropped_frames() {
    let mk = |g: u32| res(&format!(r#""grace_ms":{g},"plays":[{{"id":"p","finger":"index","sets":["main"],{TWELVE}}}]"#));
    let mut r = mk(120);
    run(&mut r, fr(0.0, hand(0.5, 0.5, 0.5, P1), gone()));
    let mut ended = vec![];
    for (t, seen) in [(0.05, false), (0.10, false), (0.11, true), (0.20, false), (0.30, false)] {
        let h = if seen { hand(0.5, 0.5, 0.5, P1) } else { gone() };
        ended.extend(offs(&run(&mut r, fr(t, h, gone())).0));
    }
    assert!(ended.is_empty(), "lost for less than the grace: the note holds");
    assert_eq!(offs(&run(&mut r, fr(0.33, gone(), gone())).0).len(), 1, "lost for 130 ms: released");
    // CONTROL: no grace — the first dropped frame ends it
    let mut r = mk(0);
    run(&mut r, fr(0.0, hand(0.5, 0.5, 0.5, P1), gone()));
    assert_eq!(offs(&run(&mut r, fr(0.05, gone(), gone())).0).len(), 1);
}

#[test]
fn expression_follows_the_motion_from_the_pinch_point() {
    let mut r = res(&format!(r#""plays":[{{"id":"p","finger":"index","sets":["main","other"],"expr":[{{"axis":"y","dim":1,"span":0.2,"bipolar":true}}],{TWELVE}}}]"#));
    run(&mut r, fr(0.0, hand(0.5, 0.5, 0.5, P1), gone()));
    let ex = |e: &[Event]| e.iter().filter_map(|e| match e.kind { EventKind::NoteExpr { dim: 1, value, .. } => Some(value), _ => None }).collect::<Vec<_>>();
    assert!(ex(&run(&mut r, fr(0.01, hand(0.5, 0.5, 0.5, P1), gone())).0).is_empty(), "no motion, no expression");
    let v = ex(&run(&mut r, fr(0.02, hand(0.5, 0.6, 0.5, P1), gone())).0);
    assert_eq!(v.len(), 2); assert!((v[0] - 0.5).abs() < 1e-5, "{v:?}");
    let v = ex(&run(&mut r, fr(0.03, hand(0.5, 0.2, 0.5, P1), gone())).0); assert_eq!(v[0], -1.0, "clamped");
}

const FX: &str = r#"{"fx":"master/0","param":"mix","from":0,"to":0.5}"#;

#[test]
fn an_abs_control_with_a_dead_zone_and_a_curve() {
    let mut r = res(&format!(r#""controls":[{{"id":"c","axis":"x","dead":0.1,"smooth_ms":0,"targets":[{FX}]}}]"#));
    assert_eq!(fxv(&run(&mut r, fr(0.0, hand(0.55, 0.5, 0.5, NO), gone())).0), vec![0.25], "inside the dead band: exactly the middle");
    assert!(fxv(&run(&mut r, fr(0.01, hand(0.6, 0.5, 0.5, NO), gone())).0).is_empty(), "the band's edge: still the middle");
    let v = fxv(&run(&mut r, fr(0.02, hand(0.6001, 0.5, 0.5, NO), gone())).0);
    assert!(v.len() == 1 && (v[0] - 0.25).abs() < 1e-3, "continuous past the edge: {v:?}");
    assert_eq!(fxv(&run(&mut r, fr(0.03, hand(1.0, 0.5, 0.5, NO), gone())).0), vec![0.5]);
    // a curve: 1 = slow start (v²); a scene macro moves both its targets inside the control's range
    let mut r = res(r#""controls":[{"id":"c","axis":"x","curve":1,"smooth_ms":0,"targets":[{"scene_macro":"wet","from":0,"to":1}]}]"#);
    let e = run(&mut r, fr(0.0, hand(0.5, 0.5, 0.5, NO), gone())).0;
    assert_eq!((fxv(&e), mac(&e)), (vec![0.125], vec![0.25]), "0.5² = 0.25 of the macro: mix 0.125, timbre macro 0.25");
    // CONTROL: no hand, no events
    assert!(run(&mut r, fr(0.01, gone(), gone())).0.is_empty());
}

#[test]
fn a_grab_takes_the_value_where_it_stands_and_release_leaves_it() {
    let mk = |mode: &str| res(&format!(r#""controls":[{{"id":"c","finger":"index","axis":"x","mode":"{mode}","start":0.2,"smooth_ms":0,"targets":[{{"slot":"a","macro":0}}]}}]"#));
    let mut r = mk("rel");
    assert!(mac(&run(&mut r, fr(0.0, hand(0.3, 0.5, 0.5, P1), gone())).0).is_empty(), "the grab itself moves nothing");
    let v = mac(&run(&mut r, fr(0.01, hand(0.5, 0.5, 0.5, P1), gone())).0); assert!((v[0] - 0.4).abs() < 1e-6, "{v:?}");
    run(&mut r, fr(0.02, hand(0.5, 0.5, 0.5, NO), gone()));
    assert!(mac(&run(&mut r, fr(0.03, hand(0.9, 0.5, 0.5, NO), gone())).0).is_empty(), "released: frozen");
    assert!(mac(&run(&mut r, fr(0.04, hand(0.9, 0.5, 0.5, P1), gone())).0).is_empty(), "grabbed again where it stands");
    let v = mac(&run(&mut r, fr(0.05, hand(0.8, 0.5, 0.5, P1), gone())).0); assert!((v[0] - 0.3).abs() < 1e-6, "{v:?}");
    assert!((r.values()[0] - 0.3).abs() < 1e-6);
    // CONTROL: abs with the same finger jumps to the hand at the pinch
    let mut r = mk("abs");
    assert_eq!(mac(&run(&mut r, fr(0.0, hand(0.9, 0.5, 0.5, P1), gone())).0), vec![0.9]);
}

#[test]
fn smoothing_is_one_pole_in_real_time_whatever_the_frame_rate() {
    let mk = || res(&format!(r#""controls":[{{"id":"c","axis":"x","smooth_ms":100,"targets":[{FX}]}}]"#));
    let mut a = mk(); run(&mut a, fr(0.0, hand(1.0, 0.5, 0.5, NO), gone()));
    run(&mut a, fr(0.1, hand(1.0, 0.5, 0.5, NO), gone()));
    let mut b = mk(); for k in 0..=10 { run(&mut b, fr(k as f64 * 0.01, hand(1.0, 0.5, 0.5, NO), gone())); }
    let want = 1.0 - (-1.0f32).exp();
    assert!((a.values()[0] - want).abs() < 1e-6 && (b.values()[0] - want).abs() < 1e-5, "{} {} {want}", a.values()[0], b.values()[0]);
    // CONTROL: without smoothing the same frames reach the hand at once (the 63 % above is the smoothing's doing)
    let mut c = res(&format!(r#""controls":[{{"id":"c","axis":"x","smooth_ms":0,"targets":[{FX}]}}]"#));
    run(&mut c, fr(0.0, hand(1.0, 0.5, 0.5, NO), gone())); assert_eq!(c.values()[0], 1.0);
    assert_eq!(a.values().len(), 1);
}

#[test]
fn gates_fingers_and_either_hand() {
    let mut r = res(&format!(r#""controls":[{{"id":"c","finger":"middle","axis":"y","smooth_ms":0,"targets":[{FX}]}}]"#));
    assert!(run(&mut r, fr(0.0, hand(0.5, 1.0, 0.5, P1), gone())).0.is_empty(), "another finger: closed");
    assert_eq!(fxv(&run(&mut r, fr(0.01, hand(0.5, 1.0, 0.5, NO), hand(0.5, 0.5, 0.5, P2))).0), vec![0.25], "the right hand's middle finger");
    // a left-hand control ignores the right hand
    let mut r = res(&format!(r#""controls":[{{"id":"c","hand":"left","finger":"middle","axis":"y","smooth_ms":0,"targets":[{FX}]}}]"#));
    assert!(run(&mut r, fr(0.0, gone(), hand(0.5, 1.0, 0.5, P2))).0.is_empty());
    // a pinch as a switch: 1 while held, back to 0 on release
    let mut r = res(&format!(r#""controls":[{{"id":"c","finger":"ring","axis":"pinch","smooth_ms":0,"targets":[{FX}]}}]"#));
    assert_eq!(fxv(&run(&mut r, fr(0.0, hand(0.5, 0.5, 0.5, [false, false, true, false]), gone())).0), vec![0.5]);
    assert_eq!(fxv(&run(&mut r, fr(0.01, hand(0.5, 0.5, 0.5, NO), gone())).0), vec![0.0]);
    // abs with a rest: the value returns there when the finger lets go
    let mut r = res(&format!(r#""controls":[{{"id":"c","finger":"index","axis":"x","rest":0.5,"smooth_ms":0,"targets":[{FX}]}}]"#));
    run(&mut r, fr(0.0, hand(1.0, 0.5, 0.5, P1), gone()));
    assert_eq!(fxv(&run(&mut r, fr(0.01, hand(1.0, 0.5, 0.5, NO), gone())).0), vec![0.25]);
}

#[test]
fn two_controls_on_one_target_are_named() {
    let r = res(&format!(r#""controls":[{{"id":"a","axis":"x","targets":[{FX}]}},{{"id":"b","axis":"y","targets":[{FX}]}}]"#));
    assert_eq!(r.words.len(), 1); assert!(r.words[0].contains("«a» and «b»"), "{:?}", r.words);
    // CONTROL: different targets, no words
    assert!(res(&format!(r#""controls":[{{"id":"a","axis":"x","targets":[{FX}]}},{{"id":"b","axis":"y","targets":[{{"slot":"a","macro":1}}]}}]"#)).words.is_empty());
}

#[test]
fn every_mistake_is_refused_in_words() {
    let p = |extra: &str| format!(r#""plays":[{{"id":"p","finger":"index","sets":["main"],{TWELVE}{extra}}}]"#);
    // CONTROL: the plain record is accepted
    res(&p(""));
    // a play without a finger is accepted since ENGINE-22 (it sounds on any pinch: Light's theremin)
    res(&format!(r#""plays":[{{"id":"p","sets":["main"],{TWELVE}}}]"#));
    for (j, want) in [
        (format!(r#""plays":[{{"id":"p","finger":"index","sets":["main"],{TWELVE}}},{{"id":"p","finger":"middle","sets":["main"],{TWELVE}}}]"#), "two assignments with this id"),
        (r#""plays":[{"id":"p","finger":"index","sets":[]}]"#.into(), "at least one layer set"),
        (r#""plays":[{"id":"p","finger":"index","sets":["nope"]}]"#.into(), "no layer set «nope»"),
        (r#""plays":[{"id":"p","finger":"index","sets":["main"],"field":{"steps":[100,200]}}]"#.into(), "from 0, rising"),
        (r#""plays":[{"id":"p","finger":"index","sets":["main"],"field":{"base_hz":5000,"lo":0,"hi":60}}]"#.into(), "within 8..20000 Hz"),
        (p(r#","chord":[200]"#), "within 128 steps"),
        (r#""plays":[{"id":"p","finger":"index","sets":["main"],"field":{"rows":2,"row_axis":"x"}}]"#.into(), "another axis"),
        (format!(r#""controls":[{{"id":"c","mode":"rel","targets":[{FX}]}}]"#), "needs a finger"),
        (format!(r#""controls":[{{"id":"c","axis":"pinch","targets":[{FX}]}}]"#), "needs its finger"),
        (format!(r#""controls":[{{"id":"c","dead":0.5,"targets":[{FX}]}}]"#), "dead zone"),
        (r#""controls":[{"id":"c","targets":[]}]"#.into(), "at least one target"),
        (r#""controls":[{"id":"c","targets":[{"fx":"master/0","param":"mix","gain":"master"}]}]"#.into(), "exactly one target"),
        (r#""controls":[{"id":"c","targets":[{"fx":"master/0","param":"nope"}]}]"#.into(), "no parameter «nope»"),
        (r#""controls":[{"id":"c","targets":[{"fx":"master/1","param":"quality"}]}]"#.into(), "set once"),
        (format!(r#"{},"controls":[{{"id":"p","targets":[{FX}]}}]"#, p("")), "two assignments"),
    ] {
        let e = refused(&j); assert!(e.contains(want), "«{want}» not in «{e}» for {j}");
    }
}

#[test]
fn hands_play_the_engine() {
    let sc = scene(); let mut b = built(&sc);
    let mut r = Resolver::new(&map(&format!(r#""plays":[{{"id":"p","finger":"index","sets":["main"],"chord":[4,7],{TWELVE}}}]"#)), &sc, &b.map()).unwrap();
    let (mut l, mut rr) = (vec![0f32; 4800], vec![0f32; 4800]);
    let (e, _) = run(&mut r, fr(0.0, hand(0.5, 0.5, 0.5, P1), gone()));
    b.engine.process(&e, &mut l, &mut rr);
    assert_eq!(b.engine.active_voices(), 3, "a chord: three voices");
    assert!(l[2400..].iter().map(|v| v * v).sum::<f32>() > 1.0, "it sounds");
    let (e, _) = run(&mut r, fr(0.1, hand(0.5, 0.5, 0.5, NO), gone()));
    b.engine.process(&e, &mut l, &mut rr); b.engine.process(&[], &mut l, &mut rr);
    assert_eq!(b.engine.active_voices(), 0, "released: silent");
}

#[test]
fn a_field_in_one_of_fulls_modes_plays_fulls_pitches() {
    use hs_model::tuning::{Library, TunedFrom};
    let lib = Library::shared();
    // A major from A3: cell 0 the tonic, a chord of degrees 0, 2, 4 — Full's own frequencies, the same doubles
    let mut r = res(r#""plays":[{"id":"p","finger":"index","sets":["main"],"chord":[2,4],"field":{"axis":"x","lo":0,"hi":6,"mode":{"id":"major","key":9}}}]"#);
    let o = ons(&run(&mut r, fr(0.0, hand(mid(0, 7), 0.5, 0.5, P1), gone())).0);
    let v = lib.view("major", 9, 0, TunedFrom::Tonic, 440.0).unwrap();
    assert_eq!(o.iter().map(|x| x.2).collect::<Vec<_>>(), vec![v.lead_hz(0, 0), v.lead_hz(2, 0), v.lead_hz(4, 0)]);
    assert_eq!(o[0].2, 220.0, "A3");
    // a step past the period: the next register's tonic (no top-tonic duplicate cell)
    let mut r = res(r#""plays":[{"id":"p","finger":"index","sets":["main"],"field":{"axis":"x","lo":0,"hi":7,"mode":{"id":"major","key":9}}}]"#);
    assert_eq!(ons(&run(&mut r, fr(0.0, hand(mid(7, 8), 0.5, 0.5, P1), gone())).0)[0].2, 440.0);
    // the Pythagorean grid tuned from G, played in C: Full's anchor and key
    let mut r = res(r#""plays":[{"id":"p","finger":"index","sets":["main"],"field":{"axis":"x","lo":0,"hi":6,"mode":{"id":"pythagorean","key":0,"tuned_from":7}}}]"#);
    let g = lib.view("pythagorean", 0, 0, TunedFrom::Note(7), 440.0).unwrap();
    let c = lib.view("pythagorean", 0, 0, TunedFrom::Tonic, 440.0).unwrap();
    let got = ons(&run(&mut r, fr(0.0, hand(mid(3, 7), 0.5, 0.5, P1), gone())).0)[0].2;
    assert_eq!(got, g.step_hz(3, 0));
    // CONTROL: tuned from the tonic, the same degree differs (the anchor is really taken)
    assert!((got / c.step_hz(3, 0) - 1.0).abs() > 1e-4, "{got} {}", c.step_hz(3, 0));
    assert!(refused(r#""plays":[{"id":"p","finger":"index","sets":["main"],"field":{"mode":{"id":"nope"}}}]"#).contains("not one of Full's modes"));
}

#[test]
fn fulls_chords_by_hand_are_fulls_own() {
    use hs_model::tuning::{Library, TunedFrom};
    let lib = Library::shared();
    // the chromatic mode's palette: a maj7 on cell 4 (E) = Full's chord there, one group, its root on the cell's note
    let mut r = res(r#""plays":[{"id":"p","finger":"index","sets":["main"],"full_chord":{"family":"maj","label":"maj7"},"field":{"axis":"x","lo":0,"hi":11,"mode":{"id":"chromatic","key":0}}}]"#);
    let (e, p) = run(&mut r, fr(0.0, hand(mid(4, 12), 0.5, 0.5, P1), gone()));
    let v = lib.view("chromatic", 0, 0, TunedFrom::Tonic, 440.0).unwrap();
    let want = v.chord_hz(4, 1, false, Some(&[0.0, 4.0, 7.0, 11.0]));
    assert_eq!(ons(&e).iter().map(|x| x.2).collect::<Vec<_>>(), want);
    assert_eq!(want[0], v.step_hz(4, 0), "the root on the cell's note");
    let groups: Vec<u64> = p.iter().filter_map(|x| match x { Played::On { group, .. } => Some(*group), _ => None }).collect();
    assert!(groups.len() == 4 && groups[0] != 0 && groups.iter().all(|g| *g == groups[0]), "{groups:?}");
    // the major mode's own rule with the seventh: four notes, Full's
    let mut r = res(r#""plays":[{"id":"p","finger":"index","sets":["main"],"full_chord":{"seventh":true},"field":{"axis":"x","lo":0,"hi":6,"mode":{"id":"major","key":2}}}]"#);
    let o = ons(&run(&mut r, fr(0.0, hand(mid(1, 7), 0.5, 0.5, P1), gone())).0);
    let v = lib.view("major", 2, 0, TunedFrom::Tonic, 440.0).unwrap();
    assert_eq!(o.iter().map(|x| x.2).collect::<Vec<_>>(), v.chord_hz(1, 1, true, None));
    assert_eq!(o.len(), 4);
    // Partch «as on an instrument»: where the otonal triad does not lie in the 43 pitches, the root sounds alone; sliding
    // from a root where it fits to one where it does not attacks the root anew in the same group
    let base = lib.view("partch-43", 0, 0, TunedFrom::Tonic, 440.0).unwrap();
    let inst = lib.with_chord_mode(base, "instrument");
    let o_ty = inst.chord_type("oton", "O").unwrap().to_vec();
    let n = inst.degrees();
    let k = (0..n - 1).find(|&k| inst.chord_fits(&o_ty, inst.tuning_index(k, true)) && !inst.chord_fits(&o_ty, inst.tuning_index(k + 1, true))).expect("a fitting root next to one that does not");
    let j = format!(r#""plays":[{{"id":"p","finger":"index","sets":["main"],"slide":"step","full_chord":{{"family":"oton","label":"O"}},"field":{{"axis":"x","lo":0,"hi":{},"mode":{{"id":"partch-43","key":0,"chord_mode":"instrument"}}}}}}]"#, n - 1);
    let mut r = res(&j);
    let (e, p0) = run(&mut r, fr(0.0, hand(mid(k as usize, n as usize), 0.5, 0.5, P1), gone()));
    assert_eq!(ons(&e).len(), 3);
    let (e, p1) = run(&mut r, fr(0.03, hand(mid(k as usize + 1, n as usize), 0.5, 0.5, P1), gone()));
    assert_eq!((offs(&e).len(), ons(&e).len()), (3, 1), "three notes off, the root alone on");
    assert_eq!(ons(&e)[0].2, inst.chord_hz(k + 1, 1, false, Some(&o_ty))[0]);
    let g = |p: &[Played]| p.iter().find_map(|x| match x { Played::On { group, .. } => Some(*group), _ => None }).unwrap();
    assert_eq!(g(&p0), g(&p1), "the same chord group");
    // CONTROL: the free chord mode builds the triad there too
    let mut r = res(&j.replace(r#""chord_mode":"instrument""#, r#""chord_mode":"free""#));
    assert_eq!(ons(&run(&mut r, fr(0.0, hand(mid(k as usize + 1, n as usize), 0.5, 0.5, P1), gone())).0).len(), 3);
    // refusals
    assert!(refused(r#""plays":[{"id":"p","finger":"index","sets":["main"],"full_chord":{}}]"#).contains("Full's modes"));
    assert!(refused(r#""plays":[{"id":"p","finger":"index","sets":["main"],"full_chord":{"family":"maj","label":"nope"},"field":{"mode":{"id":"chromatic"}}}]"#).contains("no chord type"));
    assert!(refused(r#""plays":[{"id":"p","finger":"index","sets":["main"],"chord":[4],"full_chord":{},"field":{"mode":{"id":"major"}}}]"#).contains("not both"));
    assert!(refused(r#""plays":[{"id":"p","finger":"index","sets":["main"],"full_chord":{},"field":{"mode":{"id":"major","chord_mode":"power"}}}]"#).contains("no chord mode"));
    assert!(refused(r#""plays":[{"id":"p","finger":"index","sets":["main"],"full_chord":{},"field":{"mode":{"id":"maqam-rast"}}}]"#).contains("has no chords"));
}

/// Full's note bands by hand (Light's way of playing): the band under the hand and the pinching finger choose the note —
/// Full's slot law, Full's own frequency of (degree, register), the doubled top note included; a finger past the band's
/// width plays nothing; Full's hysteresis holds a band near its border; the register shift and the window base.
#[test]
fn bands_by_hand_are_fulls_slots() {
    use hs_model::tuning::{Library, TunedFrom};
    use hs_model::Bands;
    let lib = Library::shared();
    let four = |m: &str, extra: &str| format!(r#""plays":[{}]"#, ["index", "middle", "ring", "little"].iter().map(|f| format!(
        r#"{{"id":"{f}","finger":"{f}","sets":["main"],"field":{{"axis":"y","layout":"bands","mode":{{"id":"{m}","key":0}}{extra}}}}}"#)).collect::<Vec<_>>().join(","));
    let y_of = |band: usize, n: usize| 1.0 - mid(band, n);
    // major: 8 bands, four notes each (C D E F | G A B C …); band 3 → slots 12..15 = degrees 4..7 in register 1
    let v = lib.view("major", 0, 0, TunedFrom::Tonic, 440.0).unwrap(); let b = Bands::of(7);
    assert_eq!((b.k, b.dup, b.bands), (4, 1, 8));
    let mut r = res(&four("major", ""));
    let all = [true; 4];
    let o = ons(&run(&mut r, fr(0.0, gone(), hand(0.5, y_of(3, 8), 0.5, all))).0);
    let want: Vec<f64> = (0..4).map(|f| v.lead_hz(4 + f, 1)).collect();
    assert_eq!(o.iter().map(|x| x.2).collect::<Vec<_>>(), want, "index..little = degrees 4..7 of register 1");
    // the doubled top note is Full's (degree 7, register 1), not computed as (0, 2)
    assert_eq!(o[3].2, v.lead_hz(7, 1));
    // pentatonic: three notes a band — the little finger plays nothing, and its release ends nothing
    let mut r = res(&four("major-penta", ""));
    let (e, _) = run(&mut r, fr(0.0, gone(), hand(0.5, y_of(0, 8), 0.5, [false, false, false, true])));
    assert!(ons(&e).is_empty(), "the little finger past k = 3");
    assert!(offs(&run(&mut r, fr(0.03, gone(), hand(0.5, y_of(0, 8), 0.5, [false; 4]))).0).is_empty());
    // the hysteresis: with slide, a hand just past the border keeps its band; further on it takes the next
    let mut r = res(&four("major", r#","shift":0"#).replace(r#""sets":["main"]"#, r#""sets":["main"],"slide":"step""#));
    let o = ons(&run(&mut r, fr(0.0, gone(), hand(0.5, y_of(3, 8), 0.5, P1))).0);
    let border = 1.0 - 4.0 / 8.0; // between bands 3 and 4 (y from the top)
    assert!(hzs(&run(&mut r, fr(0.03, gone(), hand(0.5, border - 0.1 / 8.0, 0.5, P1))).0).is_empty(), "within 16 % of a band: held");
    let h = hzs(&run(&mut r, fr(0.06, gone(), hand(0.5, border - 0.3 / 8.0, 0.5, P1))).0);
    assert_eq!(h, vec![(o[0].0, v.lead_hz(0, 2))], "past it: band 4's index note");
    // CONTROL: without the band held before, the same height already counts as band 4
    assert_eq!(Bands::band_at((border - 0.1 / 8.0) as f64, 8, 1.0, -1), 4);
    // a shift of one register: every note a register up
    let mut r = res(&four("major", r#","shift":1"#));
    assert_eq!(ons(&run(&mut r, fr(0.0, gone(), hand(0.5, y_of(3, 8), 0.5, P1))).0)[0].2, v.lead_hz(4, 2));
    // 31 equal: one period of 8 bands over a register band; the register band plays the lowest note band (Light's law),
    // the window's register clamped to the last that fits (Full's rectBase)
    let v31 = lib.view("edo31-full", 0, 0, TunedFrom::Tonic, 440.0).unwrap(); let b31 = Bands::of(31);
    assert!(b31.has_reg && b31.bands == 9 && b31.base(7) == 3);
    let mut r = res(&four("edo31-full", r#","reg":2"#));
    let o = ons(&run(&mut r, fr(0.0, gone(), hand(0.5, y_of(0, 9), 0.5, P1))).0);
    assert_eq!(o[0].2, v31.lead_hz(0, 2), "the register band → the lowest note band in register 2");
    let o = ons(&run(&mut r, fr(0.03, gone(), hand(0.5, y_of(5, 9), 0.5, P2))).0);
    assert_eq!(o[0].2, v31.lead_hz(17, 2), "band 5 = note band 4: slot 17");
    // refusals in words
    assert!(refused(&four("major", r#","shift":5"#)).contains("shift"));
    assert!(refused(&four("major", r#","reg":7"#)).contains("register"));
}

/// The factory scene «Play like Light»: its own hands record builds against it; the right hand's pinch plays a band note
/// of C major (Full's frequency) through the right hand's set; its x moves the right slot's level, its depth the right
/// bus's reverb; the left index grabbed and moved UP raises the delay on everything (Light: up = more).
#[test]
fn the_light_scene_plays_like_light() {
    use hs_model::tuning::{Library, TunedFrom};
    let lib = hs_model::factory::timbres();
    let sc = hs_model::factory::scene("scene.light").unwrap().self_contained(&lib).unwrap();
    let b = build_scene(&sc, SR, &lib).unwrap();
    let mut r = Resolver::new(sc.hands.as_ref().unwrap(), &sc, &b.map()).unwrap();
    assert!(r.words.is_empty(), "{:?}", r.words);
    let v = Library::shared().view("major", 0, 0, TunedFrom::Tonic, 440.0).unwrap();
    let (e, _) = run(&mut r, fr(0.0, gone(), hand(0.8, 1.0 - mid(2, 8), 0.5, P1)));
    let o = ons(&e); assert_eq!(o.len(), 1);
    assert_eq!(o[0].2, v.lead_hz(0, 1), "band 2, index: slot 8 = the tonic of register 1");
    // the controls are smoothed in real time: the next frame moves them
    let (e, _) = run(&mut r, fr(0.1, gone(), hand(0.8, 1.0 - mid(2, 8), 0.9, P1)));
    assert!(e.iter().any(|x| matches!(x.kind, EventKind::SlotGain { .. })), "x moves the level");
    assert!(!fxv(&e).is_empty(), "depth moves the reverb");
    // the left index: grabbed, moved up by a third of the height → the delay's mix rises from 0
    let up = |y: f32| hand(0.3, y, 0.5, P1);
    let mut r = Resolver::new(sc.hands.as_ref().unwrap(), &sc, &b.map()).unwrap();
    let _ = run(&mut r, fr(0.0, up(0.6), gone()));
    let mut last = 0.0f32;
    for i in 1..=10 { let (e, _) = run(&mut r, fr(0.03 * i as f64, up(0.6 - 0.033 * i as f32), gone())); if let Some(x) = fxv(&e).last() { last = *x; } }
    for i in 11..=20 { let (e, _) = run(&mut r, fr(0.03 * i as f64, up(0.27), gone())); if let Some(x) = fxv(&e).last() { last = *x; } }
    // a third of the height × 1.43 ≈ 0.47 of the travel: the mix 0.6 × 0.47 ≈ 0.28
    assert!((last - 0.6 * 0.33 * 1.43).abs() < 0.02, "the delay rose to {last}");
    // CONTROL: moving down from the grab leaves the delay at nothing
    let mut r = Resolver::new(sc.hands.as_ref().unwrap(), &sc, &b.map()).unwrap();
    let _ = run(&mut r, fr(0.0, up(0.3), gone()));
    let mut most = 0.0f32;
    for i in 1..=10 { let (e, _) = run(&mut r, fr(0.03 * i as f64, up(0.3 + 0.033 * i as f32), gone())); for x in fxv(&e) { most = most.max(x); } }
    assert!(most < 1e-3, "down: the delay reached {most}");
}

/// «Two hands like Light» (the founder: two playing hands are quieter toward the centre, not both quiet at the left): the
/// right hand loudest at the right edge, the left at the left edge, each quietest at the centre; each plays its own set.
#[test]
fn two_hands_are_quieter_toward_the_centre() {
    let lib = hs_model::factory::timbres();
    let sc = hs_model::factory::scene("scene.light-two").unwrap().self_contained(&lib).unwrap();
    let b = build_scene(&sc, SR, &lib).unwrap();
    let map = b.map();
    let gain_at = |side: usize, x: f32| {
        let mut r = Resolver::new(sc.hands.as_ref().unwrap(), &sc, &map).unwrap();
        let h = |t: f64| { let hd = hand(x, 0.5, 0.5, [false; 4]); if side == 0 { fr(t, hd, gone()) } else { fr(t, gone(), hd) } };
        let mut g = f32::NAN;
        for i in 0..40 { for e in run(&mut r, h(0.02 * i as f64)).0 { if let EventKind::SlotGain { gain, .. } = e.kind { g = gain; } } }
        g
    };
    let (l_edge, l_mid, r_mid, r_edge) = (gain_at(0, 0.02), gain_at(0, 0.48), gain_at(1, 0.52), gain_at(1, 0.98));
    assert!(l_edge > 0.9 && r_edge > 0.9, "the edges loud: left {l_edge}, right {r_edge}");
    assert!(l_mid < 0.15 && r_mid < 0.15, "the centre quiet: left {l_mid}, right {r_mid}");
    // CONTROL: the right hand at the LEFT edge is quiet (its range is the right half only)
    assert!(gain_at(1, 0.02) < 0.1);
    // each hand plays its own set: a left pinch and a right pinch sound two different sets
    let mut r = Resolver::new(sc.hands.as_ref().unwrap(), &sc, &map).unwrap();
    let o = ons(&run(&mut r, fr(0.0, hand(0.2, 0.5, 0.5, P1), hand(0.8, 0.5, 0.5, P1))).0);
    assert_eq!(o.len(), 2); assert_ne!(o[0].1, o[1].1, "two sets");
}

const MAJOR_BANDS: &str = r#""field":{"axis":"y","layout":"bands","mode":{"id":"major","key":0,"key_cents":0,"a4":440}}"#;

#[test]
/// Light's theremin (a play without a finger, glide, in bands): any pinch sounds ONE voice at Full's theremin pitch for
/// the height; moving retunes it; a second finger adds nothing; the hand let go ends it. CONTROL: the same play with a
/// step slide sounds a band note, not the theremin's pitch between notes.
fn the_theremin_is_fulls_by_hand() {
    use hs_model::hands::{Field, Layout, ModeField};
    let f = Field { layout: Layout::Bands, mode: Some(ModeField { id: "major".into(), ..ModeField::default() }), ..Field::default() };
    let mut r = res(&format!(r#""plays":[{{"id":"th","hand":"right","finger":"none","slide":"glide","sets":["main"],{MAJOR_BANDS}}}]"#));
    let (e, _) = run(&mut r, fr(0.0, gone(), hand(0.5, 0.43, 0.5, P2)));
    let o = ons(&e); assert_eq!(o.len(), 1, "one voice on the middle finger's pinch");
    assert_eq!(o[0].2, f.theremin(0.43f32 as f64, 1.0).0);
    let (e, _) = run(&mut r, fr(0.03, gone(), hand(0.5, 0.40, 0.5, [true, true, false, false])));
    assert!(ons(&e).is_empty(), "a second finger adds no voice");
    let h = hzs(&e); assert_eq!(h.len(), 1); assert_eq!(h[0].1, f.theremin(0.40f32 as f64, 1.0).0, "moved up: retuned to the new height");
    let (e, _) = run(&mut r, fr(0.06, gone(), hand(0.5, 0.40, 0.5, P1)));
    assert!(offs(&e).is_empty() && ons(&e).is_empty(), "the middle let go while the index holds: the voice stays");
    let (e, _) = run(&mut r, fr(0.09, gone(), hand(0.5, 0.40, 0.5, NO)));
    assert_eq!(offs(&e).len(), 1, "every finger let go: the voice ends");
    // between two band notes the theremin is neither of them; CONTROL: a step slide plays a band note
    let (lo, hi) = (f.band_hz(0, 1), f.band_hz(1, 1)); let th = f.theremin(0.43f32 as f64, 1.0).0;
    let mut c = res(&format!(r#""plays":[{{"id":"st","hand":"right","finger":"none","slide":"step","sets":["main"],{MAJOR_BANDS}}}]"#));
    let (e, _) = run(&mut c, fr(0.0, gone(), hand(0.5, 0.43, 0.5, P2)));
    let band_note = ons(&e)[0].2;
    assert!(th != band_note && (0..8).all(|d| (0..4).all(|o| f.band_hz(d, o) != th)), "the theremin sits between notes: {th} ({lo}..{hi}), step {band_note}");
}

#[test]
/// Light's hold (LIGHT-15): a finger pinched after the hand moved takes the note of the hand's NEW band; the finger
/// already held keeps its own. CONTROL: a step slide retunes the held finger to the new band.
fn hold_keeps_each_fingers_note() {
    let plays = |slide: &str| format!(r#""plays":[{{"id":"i","hand":"right","finger":"index","slide":"{slide}","sets":["main"],{MAJOR_BANDS}}},{{"id":"m","hand":"right","finger":"middle","slide":"{slide}","sets":["main"],{MAJOR_BANDS}}}]"#);
    let at = |b: usize| 1.0 - mid(b, 8);
    let mut r = res(&plays("off"));
    let (e, _) = run(&mut r, fr(0.0, gone(), hand(0.5, at(2), 0.5, P1)));
    let first = ons(&e)[0].2;
    let (e, _) = run(&mut r, fr(0.05, gone(), hand(0.5, at(5), 0.5, P1)));
    assert!(hzs(&e).is_empty(), "held: the index keeps its note");
    let (e, _) = run(&mut r, fr(0.10, gone(), hand(0.5, at(5), 0.5, [true, true, false, false])));
    let o = ons(&e); assert_eq!(o.len(), 1);
    let mut s = res(&plays("off")); let (e2, _) = run(&mut s, fr(0.0, gone(), hand(0.5, at(5), 0.5, P2)));
    assert_eq!(o[0].2, ons(&e2)[0].2, "the middle takes band 5's note");
    assert!(o[0].2 != first);
    // CONTROL: step retunes the held index on the move
    let mut c = res(&plays("step"));
    let _ = run(&mut c, fr(0.0, gone(), hand(0.5, at(2), 0.5, P1)));
    let (e, _) = run(&mut c, fr(0.05, gone(), hand(0.5, at(5), 0.5, P1)));
    assert_eq!(hzs(&e).len(), 1, "step: the index follows the hand");
}
