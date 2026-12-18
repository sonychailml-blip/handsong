//! Renders the demo scenes (engine/factory/scenes/demo.*.json; the scores are here, demo.song carries its own) to engine/out/*.wav and prints each one's numbers (peak, true peak, LUFS, limiter, speed).
//! Usage: cargo run --release -p hs-tools --bin render [scene ...]
use hs_engine::{Engine, EventKind};
use hs_tools::*;

const SR: f32 = 48000.0;

/// The founder's example: one trigger sounds three timbres, each in its own octave, each with its own chain;
/// a reverb bus shared by two of them through sends.
fn layers() -> (Engine, Score, f64) {
    let b = built("demo.layers", SR); let set = b.set("main").unwrap();
    let mut s = Score::default(); let a = 220.0;
    // i – vi – IV – V in A, 12 equal; each chord note is one trigger = three timbres
    let chords: [[i32; 3]; 4] = [[0, 4, 7], [-3, 0, 4], [-7, -3, 0], [-5, -1, 2]];
    let mut id = 1;
    for (c, ch) in chords.iter().enumerate() {
        for (k, st) in ch.iter().enumerate() { s.note(id, set, c as f64 * 2.0 + k as f64 * 0.03, 1.8, edo(a, *st, 12.0, 2.0), 0.8); id += 1; }
    }
    (b.engine, s, 13.0)
}

/// The same pluck in four tunings: 12 equal, 7-limit just, 19 equal, Bohlen-Pierce (13 steps of the tritave 3/1).
fn tunings() -> (Engine, Score, f64) {
    let bt = built("demo.tunings", SR); let set = bt.set("main").unwrap();
    let mut s = Score::default(); let b = 261.63; let mut t = 0.0; let mut id = 1;
    let mut run = |hz: Vec<f64>, s: &mut Score, t: &mut f64| { for h in hz { s.note(id, set, *t, 0.22, h, 0.8); id += 1; *t += 0.25; } *t += 0.6; };
    run((0..8).map(|k| edo(b, [0, 2, 4, 5, 7, 9, 11, 12][k], 12.0, 2.0)).collect(), &mut s, &mut t);
    run([1.0, 9.0 / 8.0, 5.0 / 4.0, 4.0 / 3.0, 3.0 / 2.0, 5.0 / 3.0, 7.0 / 4.0, 2.0].iter().map(|r| b * r).collect(), &mut s, &mut t);
    run((0..8).map(|k| edo(b, [0, 3, 6, 8, 11, 14, 17, 19][k], 19.0, 2.0)).collect(), &mut s, &mut t);
    run((0..8).map(|k| edo(b, [0, 1, 3, 4, 6, 7, 9, 10][k], 13.0, 3.0)).collect(), &mut s, &mut t);
    (bt.engine, s, t + 1.5)
}

/// A legato acid line with glides under a mono lead with delayed vibrato and an expression sweep.
fn bass_lead() -> (Engine, Score, f64) {
    let b = built("demo.bass-lead", SR); let (bs, ls) = (b.set("bass").unwrap(), b.set("lead").unwrap());
    let mut s = Score::default(); let a = 110.0; let st = 0.125;
    let line = [0, 0, 12, 0, 3, 0, 10, 7, 0, 0, 12, 15, 3, 5, 7, 10];
    for bar in 0..4 { for (k, n) in line.iter().enumerate() {
        let t = (bar * 16 + k) as f64 * st; let tied = k % 4 == 3;
        s.note(1000 + (bar * 16 + k) as u64, bs, t, if tied { st * 1.6 } else { st * 0.7 }, edo(a, *n, 12.0, 2.0), if k % 4 == 0 { 1.0 } else { 0.6 });
    } }
    let mel = [(2.0, 1.0, 12), (3.0, 0.5, 15), (3.5, 0.5, 17), (4.0, 2.0, 19), (6.0, 0.5, 17), (6.5, 1.5, 15)];
    for (k, (t, d, n)) in mel.iter().enumerate() { s.note(1 + k as u64, ls, *t, *d * 1.05, edo(a, *n, 12.0, 2.0), 0.9); }
    for i in 0..60 { let t = 4.0 + i as f64 * 0.033; s.at(t, EventKind::NoteExpr { id: 4, dim: 1, value: (i as f32 / 60.0) * 0.8 }); }
    (b.engine, s, 9.5)
}

/// A wide strings chord opened by the hand's x (per-note expression), into a long reverb; a breath texture under it.
fn strings() -> (Engine, Score, f64) {
    let b = built("demo.strings", SR); let (set, bset) = (b.set("strings").unwrap(), b.set("breath").unwrap());
    let mut s = Score::default(); let d = 146.83;
    for (k, n) in [0, 7, 12, 15, 19].iter().enumerate() {
        let id = 1 + k as u64; s.note(id, set, k as f64 * 0.15, 7.0, edo(d, *n, 12.0, 2.0), 0.7);
        for i in 0..100 { s.at(0.5 + i as f64 * 0.05, EventKind::NoteExpr { id, dim: 0, value: (i as f32 * 0.0628).sin().abs() }); }
    }
    s.note(50, bset, 1.0, 5.0, edo(d, 0, 12.0, 2.0), 0.6);
    (b.engine, s, 12.0)
}

/// Every effect on its own: the same short phrase, dry then wet, in effect order.
fn fx_tour() -> (Engine, Score, f64) {
    let b = built("demo.fx-tour", SR);
    let sets: Vec<u16> = ["chorus", "delay", "reverb", "eq", "compressor", "saturate"].iter().map(|k| b.set(k).unwrap()).collect();
    let ds = b.set("dry").unwrap();
    let mut s = Score::default(); let mut t = 0.0; let mut id = 1;
    for set in sets {
        for which in [ds, set] { for n in [0, 4, 7, 12] { s.note(id, which, t, 0.18, edo(261.63, n, 12.0, 2.0), 0.8); id += 1; t += 0.2; } t += 0.6; }
        t += 0.6;
    }
    (b.engine, s, t + 2.0)
}

/// FM: a tine piano with a bell an octave up, an FM bass, then a saw lead — the backing ducks under it (side-chain).
fn fm_duck() -> (Engine, Score, f64) {
    let b = built("demo.fm-duck", SR); let (ks, bs, ls) = (b.set("keys").unwrap(), b.set("bass").unwrap(), b.set("lead").unwrap());
    let mut s = Score::default(); let d = 146.83; let mut id = 1;
    let chords: [[i32; 4]; 4] = [[0, 7, 10, 15], [-2, 5, 9, 14], [-4, 3, 7, 12], [-5, 2, 5, 10]];
    for rep in 0..2 { for (c, ch) in chords.iter().enumerate() {
        let t = (rep * 4 + c) as f64 * 1.6;
        for (k, n) in ch.iter().enumerate() { s.note(id, ks, t + k as f64 * 0.02, 1.4, edo(2.0 * d, *n, 12.0, 2.0), 0.7); id += 1; }
        for (k, off) in [0.0, 0.6, 1.0].iter().enumerate() { s.note(id, bs, t + off, 0.35, edo(d, ch[0] + if k == 1 { 12 } else { 0 }, 12.0, 2.0), 0.9); id += 1; }
    } }
    for (t, dur, n) in [(6.4, 0.4, 19), (6.8, 0.4, 22), (7.2, 1.2, 24), (8.8, 0.4, 22), (9.2, 0.4, 19), (9.6, 2.0, 17)] { s.note(id, ls, t, dur, edo(2.0 * d, n, 12.0, 2.0), 0.9); id += 1; }
    (b.engine, s, 14.0)
}

/// Five more effects on their own, dry then wet: flanger, phaser, tremolo, gate (it chops the release), limiter.
fn fx_more() -> (Engine, Score, f64) {
    let b = built("demo.fx-more", SR);
    let sets: Vec<u16> = ["flanger", "phaser", "tremolo", "gate", "limiter"].iter().map(|k| b.set(k).unwrap()).collect();
    let ds = b.set("dry").unwrap();
    let mut s = Score::default(); let mut t = 0.0; let mut id = 1;
    for set in sets {
        for which in [ds, set] { for n in [0, 4, 7, 12] { s.note(id, which, t, 0.3, edo(261.63, n, 12.0, 2.0), 0.8); id += 1; t += 0.32; } t += 0.8; }
        t += 0.6;
    }
    (b.engine, s, t + 2.0)
}

/// Wavetables: a vowel pad whose vowel the macro walks (and a slow LFO sways), a drawbar organ whose attack is brighter;
/// then the organ through a split — the clean signal beside a driven, band-limited copy.
fn tables() -> (Engine, Score, f64) {
    let b = built("demo.tables", SR); let (vs, os, gs) = (b.set("vowel").unwrap(), b.set("organ").unwrap(), b.set("grit").unwrap());
    let vt = b.slot("vowel").unwrap();
    let mut s = Score::default(); let d = 146.83; let mut id = 1;
    for (k, n) in [0, 7, 12, 16].iter().enumerate() { s.note(id, vs, k as f64 * 0.1, 6.0, edo(d, *n, 12.0, 2.0), 0.7); id += 1; }
    for i in 0..120 { s.at(0.5 + i as f64 * 0.045, EventKind::Macro { timbre: vt, index: 0, value: i as f32 / 120.0 }); }
    let mut t = 7.5;
    for set in [os, gs] {
        for ch in [[0, 4, 7], [5, 9, 12], [7, 11, 14], [0, 4, 7]] {
            for n in ch { s.note(id, set, t, 0.55, edo(d * 2.0, n, 12.0, 2.0), 0.8); id += 1; } t += 0.6;
        }
        t += 0.8;
    }
    (b.engine, s, t + 2.0)
}

/// A song: four tracks on a tempo ramp (92 → 108 bpm), the pad faded in and brightened by lanes, the reverb opened
/// by a scene-macro lane, a lead with bends into a tempo-synced echo — played by the song player (hs-session).
fn song() -> (Engine, hs_session::Player, f64) {
    let b = built("demo.song", SR); let sc = scene("demo.song");
    let c = hs_session::compile(&sc, &b.map()).unwrap_or_else(|e| panic!("demo.song: {e}"));
    let secs = c.end as f64 / SR as f64 + 3.0;
    (b.engine, hs_session::Player::new(c), secs)
}

fn report(name: &str, secs: f64, r: &Rendered) {
    let m = hs_session::loudness::measure(&r.l, &r.r, SR as f64);
    println!("{name:14} {secs:5.1} s  peak {:6.2} dBFS  true peak {:6.2} dBTP  {:6.1} LUFS  limiter max {:4.1} dB  faults {}  voices max {:3}  render {:5.1}x real time, worst buffer {:4.0} %",
             20.0 * r.peak.max(1e-9).log10(), m.true_peak, m.integrated, r.max_reduction_db, r.faults, r.max_voices, secs / r.secs, r.worst_buffer_pct);
}

fn main() {
    let want: Vec<String> = std::env::args().skip(1).collect();
    let scenes: [(&str, fn() -> (Engine, Score, f64)); 8] =
        [("01-layers", layers), ("02-tunings", tunings), ("03-bass-lead", bass_lead), ("04-strings", strings), ("05-fx-tour", fx_tour),
         ("06-fm-duck", fm_duck), ("07-fx-more", fx_more), ("08-tables", tables)];
    let out = engine_dir().join("out"); std::fs::create_dir_all(&out).unwrap();
    hs_dsp::math::denormals_off();
    for (name, make) in scenes {
        if !want.is_empty() && !want.iter().any(|w| name.contains(w.as_str())) { continue; }
        let (mut e, s, secs) = make();
        let r = render(&mut e, &s, secs, 128);
        let p = out.join(format!("{name}.wav")); write_wav(&p, SR as u32, &r.l, &r.r).unwrap();
        report(name, secs, &r);
    }
    let name = "09-song";
    if want.is_empty() || want.iter().any(|w| name.contains(w.as_str())) {
        let (mut e, mut p, secs) = song();
        let r = render_song(&mut e, &mut p, secs, 128);
        assert_eq!(p.dropped, 0, "the song player dropped events");
        write_wav(&out.join(format!("{name}.wav")), SR as u32, &r.l, &r.r).unwrap();
        report(name, secs, &r);
    }
    println!("written to {}", out.display());
}
