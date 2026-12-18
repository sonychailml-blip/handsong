//! Renders the demo scenes to engine/out/*.wav and prints each one's numbers (peak, loudness, limiter, speed).
//! Usage: cargo run --release -p hs-tools --bin render [scene ...]
use hs_engine::engine::LayerP;
use hs_engine::fx;
use hs_engine::{Engine, EventKind};
use hs_tools::*;

const SR: f32 = 48000.0;

fn lp(slot: u16, octave: i32, gain: f32, pan: f32) -> LayerP { LayerP { slot, ratio: (octave as f64).exp2(), gain, pan } }
fn fxk(kind: &str, set: &[(&str, f32)]) -> Box<dyn fx::Effect> {
    let mut e = fx::make(kind, SR).unwrap();
    for (k, v) in set { assert!(e.set_key(k, *v), "{kind}: no parameter {k}"); }
    e
}

/// The founder's example: one trigger sounds three timbres, each in its own octave, each with its own chain;
/// a reverb bus shared by two of them through sends.
fn layers(f: &[hs_model::Timbre]) -> (Engine, Score, f64) {
    let mut e = Engine::new(SR);
    let verb = e.add_bus(0, 1.0);
    e.buses[verb].chain.fx.push(fxk("reverb", &[("decay", 3.5), ("mix", 1.0), ("size", 0.8), ("predelay", 25.0)]));
    let pad_bus = e.add_bus(0, 1.0); e.add_send(pad_bus, verb, 0.35).unwrap();
    let pl_bus = e.add_bus(0, 1.0); e.add_send(pl_bus, verb, 0.5).unwrap();
    let pad = e.add_timbre(timbre(f, "pad.warm"), pad_bus).unwrap();
    let keys = e.add_timbre(timbre(f, "keys.soft"), 0).unwrap();
    let pl = e.add_timbre(timbre(f, "pluck.glass"), pl_bus).unwrap();
    e.push_slot_fx(pad, fxk("chorus", &[("mix", 0.4)]));
    e.push_slot_fx(pl, fxk("delay", &[("time_l", 375.0), ("time_r", 500.0), ("feedback", 0.4), ("mix", 0.3), ("pingpong", 1.0)]));
    let set = e.add_layer_set(&[lp(pad, -1, 0.5, 0.0), lp(keys, 0, 0.45, -0.2), lp(pl, 1, 0.3, 0.25)]).unwrap();
    let mut s = Score::default(); let a = 220.0;
    // i – vi – IV – V in A, 12 equal; each chord note is one trigger = three timbres
    let chords: [[i32; 3]; 4] = [[0, 4, 7], [-3, 0, 4], [-7, -3, 0], [-5, -1, 2]];
    let mut id = 1;
    for (c, ch) in chords.iter().enumerate() {
        for (k, st) in ch.iter().enumerate() { s.note(id, set, c as f64 * 2.0 + k as f64 * 0.03, 1.8, edo(a, *st, 12.0, 2.0), 0.8); id += 1; }
    }
    (e, s, 13.0)
}

/// The same pluck in four tunings: 12 equal, 7-limit just, 19 equal, Bohlen-Pierce (13 steps of the tritave 3/1).
fn tunings(f: &[hs_model::Timbre]) -> (Engine, Score, f64) {
    let mut e = Engine::new(SR);
    let pl = e.add_timbre(timbre(f, "pluck.glass"), 0).unwrap(); e.set_slot_gain(pl, 0.7);
    e.push_slot_fx(pl, fxk("reverb", &[("decay", 1.8), ("mix", 0.25)]));
    let set = e.add_layer_set(&[lp(pl, 0, 1.0, 0.0)]).unwrap();
    let mut s = Score::default(); let b = 261.63; let mut t = 0.0; let mut id = 1;
    let mut run = |hz: Vec<f64>, s: &mut Score, t: &mut f64| { for h in hz { s.note(id, set, *t, 0.22, h, 0.8); id += 1; *t += 0.25; } *t += 0.6; };
    run((0..8).map(|k| edo(b, [0, 2, 4, 5, 7, 9, 11, 12][k], 12.0, 2.0)).collect(), &mut s, &mut t);
    run([1.0, 9.0 / 8.0, 5.0 / 4.0, 4.0 / 3.0, 3.0 / 2.0, 5.0 / 3.0, 7.0 / 4.0, 2.0].iter().map(|r| b * r).collect(), &mut s, &mut t);
    run((0..8).map(|k| edo(b, [0, 3, 6, 8, 11, 14, 17, 19][k], 19.0, 2.0)).collect(), &mut s, &mut t);
    run((0..8).map(|k| edo(b, [0, 1, 3, 4, 6, 7, 9, 10][k], 13.0, 3.0)).collect(), &mut s, &mut t);
    (e, s, t + 1.5)
}

/// A legato acid line with glides under a mono lead with delayed vibrato and an expression sweep.
fn bass_lead(f: &[hs_model::Timbre]) -> (Engine, Score, f64) {
    let mut e = Engine::new(SR);
    let bass = e.add_timbre(timbre(f, "bass.acid"), 0).unwrap();
    e.push_slot_fx(bass, fxk("saturate", &[("drive", 9.0), ("mix", 0.7)]));
    e.push_slot_fx(bass, fxk("compressor", &[("threshold", -20.0), ("ratio", 4.0), ("makeup", 4.0)]));
    let lead = e.add_timbre(timbre(f, "lead.saw"), 0).unwrap();
    e.push_slot_fx(lead, fxk("delay", &[("time_l", 333.0), ("time_r", 333.0), ("feedback", 0.35), ("mix", 0.25), ("pingpong", 1.0)]));
    e.push_slot_fx(lead, fxk("reverb", &[("decay", 2.2), ("mix", 0.2)]));
    let bs = e.add_layer_set(&[lp(bass, -1, 1.0, 0.0)]).unwrap();
    let ls = e.add_layer_set(&[lp(lead, 0, 0.8, 0.0)]).unwrap();
    let mut s = Score::default(); let a = 110.0; let st = 0.125;
    let line = [0, 0, 12, 0, 3, 0, 10, 7, 0, 0, 12, 15, 3, 5, 7, 10];
    for bar in 0..4 { for (k, n) in line.iter().enumerate() {
        let t = (bar * 16 + k) as f64 * st; let tied = k % 4 == 3;
        s.note(1000 + (bar * 16 + k) as u64, bs, t, if tied { st * 1.6 } else { st * 0.7 }, edo(a, *n, 12.0, 2.0), if k % 4 == 0 { 1.0 } else { 0.6 });
    } }
    let mel = [(2.0, 1.0, 12), (3.0, 0.5, 15), (3.5, 0.5, 17), (4.0, 2.0, 19), (6.0, 0.5, 17), (6.5, 1.5, 15)];
    for (k, (t, d, n)) in mel.iter().enumerate() { s.note(1 + k as u64, ls, *t, *d * 1.05, edo(a, *n, 12.0, 2.0), 0.9); }
    for i in 0..60 { let t = 4.0 + i as f64 * 0.033; s.at(t, EventKind::NoteExpr { id: 4, dim: 1, value: (i as f32 / 60.0) * 0.8 }); }
    (e, s, 9.5)
}

/// A wide strings chord opened by the hand's x (per-note expression), into a long reverb; a breath texture under it.
fn strings(f: &[hs_model::Timbre]) -> (Engine, Score, f64) {
    let mut e = Engine::new(SR);
    let verb = e.add_bus(0, 1.0); e.buses[verb].chain.fx.push(fxk("reverb", &[("decay", 5.0), ("mix", 1.0), ("size", 1.0), ("damping", 0.6)]));
    let sb = e.add_bus(0, 0.4); e.add_send(sb, verb, 0.45).unwrap();
    let st = e.add_timbre(timbre(f, "strings.wide"), sb).unwrap(); e.set_slot_gain(st, 0.55);
    let br = e.add_timbre(timbre(f, "air.breath"), sb).unwrap();
    e.buses[sb].chain.fx.push(fxk("eq", &[("low_cut", 60.0), ("mid1_freq", 400.0), ("mid1_gain", -3.0), ("high_gain", 2.0)]));
    let set = e.add_layer_set(&[lp(st, 0, 1.0, 0.0)]).unwrap();
    let bset = e.add_layer_set(&[lp(br, 1, 0.6, 0.0)]).unwrap();
    let mut s = Score::default(); let d = 146.83;
    for (k, n) in [0, 7, 12, 15, 19].iter().enumerate() {
        let id = 1 + k as u64; s.note(id, set, k as f64 * 0.15, 7.0, edo(d, *n, 12.0, 2.0), 0.7);
        for i in 0..100 { s.at(0.5 + i as f64 * 0.05, EventKind::NoteExpr { id, dim: 0, value: (i as f32 * 0.0628).sin().abs() }); }
    }
    s.note(50, bset, 1.0, 5.0, edo(d, 0, 12.0, 2.0), 0.6);
    (e, s, 12.0)
}

/// Every effect on its own: the same short phrase, dry then wet, in effect order.
fn fx_tour(f: &[hs_model::Timbre]) -> (Engine, Score, f64) {
    let mut e = Engine::new(SR);
    let kinds: [(&str, Vec<(&str, f32)>); 6] = [
        ("chorus", vec![("mix", 0.6), ("depth", 5.0)]), ("delay", vec![("feedback", 0.5), ("mix", 0.4)]), ("reverb", vec![("decay", 2.5), ("mix", 0.4)]),
        ("eq", vec![("mid1_freq", 1200.0), ("mid1_gain", 9.0), ("mid1_q", 4.0)]), ("compressor", vec![("threshold", -30.0), ("ratio", 8.0), ("makeup", 3.0)]),
        ("saturate", vec![("drive", 24.0), ("shape", 3.0), ("output", -6.0)]),
    ];
    let mut sets = vec![];
    for (k, set) in kinds.iter() {
        let sl = e.add_timbre(timbre(f, "keys.soft"), 0).unwrap(); e.set_slot_gain(sl, 0.6); // a wet mix adds level: leave headroom
        e.push_slot_fx(sl, fxk(k, set));
        sets.push(e.add_layer_set(&[lp(sl, 0, 1.0, 0.0)]).unwrap());
    }
    let dry = e.add_timbre(timbre(f, "keys.soft"), 0).unwrap(); e.set_slot_gain(dry, 0.6); let ds = e.add_layer_set(&[lp(dry, 0, 1.0, 0.0)]).unwrap();
    let mut s = Score::default(); let mut t = 0.0; let mut id = 1;
    for set in sets {
        for which in [ds, set] { for n in [0, 4, 7, 12] { s.note(id, which, t, 0.18, edo(261.63, n, 12.0, 2.0), 0.8); id += 1; t += 0.2; } t += 0.6; }
        t += 0.6;
    }
    (e, s, t + 2.0)
}

fn main() {
    let f = factory();
    let want: Vec<String> = std::env::args().skip(1).collect();
    let scenes: [(&str, fn(&[hs_model::Timbre]) -> (Engine, Score, f64)); 5] =
        [("01-layers", layers), ("02-tunings", tunings), ("03-bass-lead", bass_lead), ("04-strings", strings), ("05-fx-tour", fx_tour)];
    let out = engine_dir().join("out"); std::fs::create_dir_all(&out).unwrap();
    hs_dsp::math::denormals_off();
    for (name, make) in scenes {
        if !want.is_empty() && !want.iter().any(|w| name.contains(w.as_str())) { continue; }
        let (mut e, s, secs) = make(&f);
        let r = render(&mut e, &s, secs, 128);
        let p = out.join(format!("{name}.wav")); write_wav(&p, SR as u32, &r.l, &r.r).unwrap();
        println!("{name:14} {secs:5.1} s  peak {:6.2} dBFS  rms {:6.1} dB  limiter max {:4.1} dB  faults {}  voices max {:3}  render {:5.1}x real time, worst buffer {:4.0} %",
                 20.0 * r.peak.max(1e-9).log10(), r.rms_db, r.max_reduction_db, r.faults, r.max_voices, secs / r.secs, r.worst_buffer_pct);
    }
    println!("written to {}", out.display());
}
