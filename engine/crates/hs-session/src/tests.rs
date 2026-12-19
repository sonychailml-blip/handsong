//! The song player against a real engine: exact frames at any buffer size, chase, the loop seam, edits while playing,
//! lanes and tempo, mute and solo, a crowded buffer. Each claim has a control that must fail.
use crate::player::*;
use crate::*;
use hs_engine::{build_scene, Built, Event, EventKind};
use hs_model::{Scene, Timbre};

const SR: f32 = 48000.0;
fn sine() -> Timbre {
    Timbre::from_json(r#"{"format":"handsong/timbre-va","version":1,"id":"test.sine","osc":[{"shape":"sine","level":0.5}],"filters":[],"amp":{"level":1},"env":[{"a":1,"d":50,"s":1,"r":20}]}"#).unwrap()
}
fn scene(song: &str) -> Scene {
    Scene::from_json(&format!(r#"{{"format":"handsong/scene","version":1,"id":"t","tempo":120,
        "master":{{"chain":[{{"kind":"delay","set":{{"mix":0}}}},{{"kind":"saturate"}}]}},
        "buses":[{{"id":"verb","chain":[{{"kind":"reverb"}}]}}],
        "slots":[{{"id":"a","timbre":"test.sine"}},{{"id":"b","timbre":"test.sine","bus":"verb"}}],
        "sets":[{{"id":"main","layers":[{{"slot":"a"}}]}},{{"id":"other","layers":[{{"slot":"b"}}]}}],
        "macros":[{{"id":"wet","name":{{"en":"Wet"}},"to":[{{"fx":"master/0","param":"mix","from":0,"to":0.5}},{{"slot":"a","macro":0,"from":0,"to":1}}]}}],
        "song":{song}}}"#)).unwrap()
}
fn built(sc: &Scene) -> Built { build_scene(sc, SR, &[sine()]).unwrap() }
fn comp(sc: &Scene, b: &Built) -> Compiled { compile(sc, &b.map()).unwrap() }

/// Every event the player gives over `frames`, at its absolute frame (buffers of `buf`).
fn events(p: &mut Player, frames: usize, buf: usize) -> Vec<(i64, String)> {
    let mut out = vec![]; let mut pos = 0usize;
    while pos < frames {
        let want = buf.min(frames - pos);
        let k = p.process(want);
        for e in p.events() { out.push(((pos + e.frame as usize) as i64, format!("{:?}", e.kind))); }
        pos += k;
    }
    out
}
fn on_frames(ev: &[(i64, String)]) -> Vec<i64> { ev.iter().filter(|e| e.1.starts_with("NoteOn")).map(|e| e.0).collect() }
fn off_frames(ev: &[(i64, String)]) -> Vec<i64> { ev.iter().filter(|e| e.1.starts_with("NoteOff")).map(|e| e.0).collect() }
fn rms(x: &[f32]) -> f32 { (x.iter().map(|v| v * v).sum::<f32>() / x.len().max(1) as f32).sqrt() }

const RAMP_SONG: &str = r#"{"tempo":[{"beat":0,"bpm":100,"ramp":true},{"beat":8,"bpm":140}],
    "tracks":[{"id":"k","set":"main","notes":[
      {"id":"n1","beat":0,"len":1,"hz":220,"vel":0.8},
      {"id":"n2","beat":1.5,"len":0.25,"hz":330,"vel":0.6,"expr":[{"dim":1,"pts":[[0,0.1],[0.125,0.7]]}],"bend":[[0.2,-100]]},
      {"id":"n3","beat":3.333,"len":2,"hz":440,"vel":1},
      {"id":"n4","beat":7.9,"len":1.5,"hz":110,"vel":0.5}]}]}"#;

#[test]
fn notes_land_on_their_exact_frames_at_any_buffer_size() {
    let sc = scene(RAMP_SONG); let b = built(&sc);
    let c = comp(&sc, &b); let clock = c.clock.clone(); let len = length(&c, 0.5);
    let want_on: Vec<i64> = [0.0, 1.5, 3.333, 7.9].iter().map(|&x| clock.frame(x, 48000.0)).collect();
    let want_off: Vec<i64> = [1.0, 1.75, 5.333, 9.4].iter().map(|&x| clock.frame(x, 48000.0)).collect();
    let mut first: Option<Vec<(i64, String)>> = None;
    for buf in [1usize, 7, 64, 128, 480, 4096] {
        let mut p = Player::new(comp(&sc, &b)); p.play();
        let ev = events(&mut p, len, buf);
        assert_eq!(p.dropped, 0);
        assert_eq!(on_frames(&ev), want_on, "buffer {buf}"); assert_eq!(off_frames(&ev), want_off, "buffer {buf}");
        // n2's expression steps and its bend, each at its own frame
        let ex: Vec<i64> = ev.iter().filter(|e| e.1.starts_with("NoteExpr")).map(|e| e.0).collect();
        assert_eq!(ex, vec![clock.frame(1.5, 48000.0), clock.frame(1.625, 48000.0)]);
        let hz: Vec<&(i64, String)> = ev.iter().filter(|e| e.1.starts_with("NoteHz")).collect();
        assert_eq!(hz.len(), 1); assert_eq!(hz[0].0, clock.frame(1.7, 48000.0));
        assert!(hz[0].1.contains(&format!("{:?}", 330.0 * (-100.0f64 / 1200.0).exp2())), "{}", hz[0].1);
        match &first { None => first = Some(ev), Some(f) => assert_eq!(&ev, f, "buffer {buf}: a different stream") }
    }
    // CONTROL: the same song at a constant 100 bpm puts n3 elsewhere (the ramp is really used)
    assert_ne!(want_on[2], crate::Clock::constant(100.0).frame(3.333, 48000.0));
}

#[test]
fn a_seek_chases_a_held_note_with_its_expression_and_bend() {
    let song = r#"{"tracks":[{"id":"k","set":"main","notes":[{"id":"long","beat":0,"len":8,"hz":220,"vel":0.8,
        "expr":[{"dim":0,"pts":[[0,0.2],[1,0.9]]}],"bend":[[2,100]]}]}]}"#;
    let sc = scene(song);
    let run = |no_chase: bool| {
        let mut b = built(&sc); let mut p = Player::new(comp(&sc, &b)); p.no_chase = no_chase;
        p.seek_beat(4.0); p.play();
        let k = p.process(256); assert_eq!(k, 256);
        let first: Vec<String> = p.events().iter().map(|e| format!("{} {:?}", e.frame, e.kind)).collect();
        let (mut l, mut r) = (vec![0f32; 256], vec![0f32; 256]); b.engine.process(p.events(), &mut l, &mut r);
        let (mut l2, mut r2) = (vec![0f32; 24000], vec![0f32; 24000]);
        let k = p.process(24000); assert_eq!(k, 24000); b.engine.process(p.events(), &mut l2, &mut r2);
        (first, rms(&l2))
    };
    let (ev, level) = run(false);
    assert!(ev[0].starts_with("0 NoteOn"), "{ev:?}");
    assert!(ev.iter().any(|e| e.starts_with("0 NoteExpr") && e.contains("dim: 0, value: 0.9")), "{ev:?}");
    assert!(ev.iter().any(|e| e.starts_with("0 NoteHz") && e.contains(&format!("{:?}", 220.0 * (100.0f64 / 1200.0).exp2()))), "{ev:?}");
    assert!(level > 0.05, "a chased note sounds: rms {level}");
    // CONTROL: without the chase the held note is silent
    let (ev, level) = run(true); assert!(ev.is_empty() && level < 1e-6, "{ev:?} {level}");
}

#[test]
fn the_loop_brace_releases_at_the_seam_and_chases_from_its_start() {
    // 120 bpm: a beat is 24000 frames; brace 2..6
    let song = r#"{"brace":{"from":2,"to":6,"on":true},"tracks":[{"id":"k","set":"main","notes":[
        {"id":"A","beat":0,"len":4,"hz":220,"vel":0.8},{"id":"B","beat":3,"len":1,"hz":330,"vel":0.8},{"id":"C","beat":5,"len":3,"hz":440,"vel":0.8}]}]}"#;
    let sc = scene(song);
    // 480 puts the seam on a buffer's edge (a bug once), 7 inside one
    for buf in [480usize, 7] {
    let mut b = built(&sc);
    let mut p = Player::new(comp(&sc, &b)); p.play();
    let beat = 24000i64; let pass = 4 * beat;
    let ev = events(&mut p, (6 * beat + 2 * pass) as usize + 100, buf);
    // pass 0: A 0, B 3, C 5; the seam at 6: C released, A chased (it sounds across beat 2)
    let seam = |k: i64| 6 * beat + k * pass;
    let want_on = vec![0, 3 * beat, 5 * beat, seam(0), seam(0) + beat, seam(0) + 3 * beat, seam(1), seam(1) + beat, seam(1) + 3 * beat, seam(2)];
    assert_eq!(on_frames(&ev), want_on);
    // offs: B at 4, A at 4, C at the seam; then each pass A at +2 beats, B at +2, C at the seam
    let mut want_off = vec![4 * beat, 4 * beat, seam(0)];
    for k in 0..2 { want_off.extend([seam(k) + 2 * beat, seam(k) + 2 * beat, seam(k + 1)]); }
    assert_eq!(off_frames(&ev), want_off);
    // every engine id that started is released (or sounding now); after stop, nothing sounds
    p.stop(); let k = p.process(64); assert_eq!(k, 64);
    let mut l = vec![0f32; 64]; let mut r = vec![0f32; 64]; b.engine.process(p.events(), &mut l, &mut r);
    assert_eq!(p.sounding(), 0); assert_eq!(p.dropped, 0);
    }
    let beat = 24000i64; let pass = 4 * beat;
    // CONTROL: with the brace off the song simply ends (four notes, no seam)
    let sc2 = scene(&song.replace("\"on\":true", "\"on\":false")); let b2 = built(&sc2);
    let mut p2 = Player::new(comp(&sc2, &b2)); p2.play();
    assert_eq!(on_frames(&events(&mut p2, (6 * beat + 2 * pass) as usize, 480)).len(), 3);
}

#[test]
fn an_edit_while_playing_keeps_the_held_note_sounding() {
    let song = |extra: &str, long_hz: f64| format!(r#"{{"tracks":[{{"id":"k","set":"main","notes":[
        {{"id":"L","beat":0,"len":16,"hz":{long_hz},"vel":0.8}},{{"id":"S","beat":8,"len":1,"hz":330,"vel":0.8}}{extra}]}}]}}"#);
    let sc = scene(&song("", 220.0)); let b = built(&sc);
    let mut p = Player::new(comp(&sc, &b)); p.play();
    let before = events(&mut p, 48000, 480); // beat 2
    assert_eq!(on_frames(&before), vec![0]);
    let l_id = before[0].1.split("id: ").nth(1).unwrap().split(',').next().unwrap().to_string();
    // the edit: a new note N spans the play point (frames below count from each call's start)
    let sc2 = scene(&song(r#",{"id":"N","beat":1,"len":3,"hz":550,"vel":0.7}"#, 220.0));
    let _old = p.swap(comp(&sc2, &b));
    let t1 = 8 * 24000 + 100;
    let after = events(&mut p, t1, 480);
    assert!(!after.iter().any(|e| e.1.starts_with("NoteOff") && e.1.contains(&l_id)), "L was cut: {after:?}");
    assert!(after[0].0 == 0 && after[0].1.starts_with("NoteOn") && after[0].1.contains("550"), "N chased at the edit: {:?}", after[0]);
    let rest = events(&mut p, 15 * 24000, 4096);
    let l_off: Vec<&(i64, String)> = rest.iter().filter(|e| e.1.starts_with("NoteOff") && e.1.contains(&l_id)).collect();
    assert_eq!(l_off.len(), 1); assert_eq!(l_off[0].0 + 48000 + t1 as i64, 16 * 24000, "L ends at its own end, with its first id");
    // CONTROL: an edit of L itself releases it and starts the new L
    let mut p = Player::new(comp(&sc, &b)); p.play(); let _ = events(&mut p, 48000, 480);
    let _old = p.swap(comp(&scene(&song("", 247.0)), &b));
    let ev = events(&mut p, 480, 480);
    assert!(ev[0].1.starts_with("NoteOff") && ev[0].1.contains(&l_id), "{ev:?}");
    assert!(ev.iter().any(|e| e.1.starts_with("NoteOn") && e.1.contains("247")), "{ev:?}");
    assert_eq!(p.dropped, 0);
}

#[test]
fn lanes_and_the_tempo_follow_their_points() {
    let song = r#"{"tempo":[{"beat":0,"bpm":120,"ramp":true},{"beat":8,"bpm":60}],
      "tracks":[{"id":"k","set":"main","notes":[],"lanes":[
        {"target":{"gain":"master"},"pts":[[0,0],[4,1]]},
        {"target":{"fx":"master/0","param":"mix"},"pts":[[1,0.3],[2,0.7]],"ramp":false},
        {"target":{"scene_macro":"wet"},"pts":[[0,0.5]],"ramp":false}]}]}"#;
    let sc = scene(song); let b = built(&sc); let c = comp(&sc, &b); let clock = c.clock.clone();
    let mut p = Player::new(c); p.play();
    let ev = events(&mut p, 5 * 48000, 333);
    assert_eq!(p.dropped, 0);
    let beat_at = |f: i64| clock.beat(f as f64 / 48000.0);
    // the ramp lane: a value at every tick it changes, exactly the line through its points at that tick's beat
    let g: Vec<&(i64, String)> = ev.iter().filter(|e| e.1.starts_with("BusGain")).collect();
    assert!(g.len() > 1000, "{}", g.len());
    for e in &g { assert!(e.0 % 64 == 0); let want = (beat_at(e.0) / 4.0).min(1.0) as f32; assert!(e.1.contains(&format!("gain: {want:?}")), "{} vs {want}", e.1); }
    // the step lane: at the frames of beats 1 and 2 (and its first value at the start)
    let mix: Vec<i64> = ev.iter().filter(|e| e.1.starts_with("FxParam") && (e.1.contains("value: 0.3 ") || e.1.contains("value: 0.7 "))).map(|e| e.0).collect();
    assert_eq!(mix, vec![0, clock.frame(1.0, 48000.0), clock.frame(2.0, 48000.0)]);
    // the scene macro lane: its two targets at the start
    assert!(ev.iter().any(|e| e.0 == 0 && e.1.starts_with("Macro") && e.1.contains("value: 0.5")));
    assert!(ev.iter().any(|e| e.0 == 0 && e.1.starts_with("FxParam") && e.1.contains("value: 0.25")));
    // the tempo ramp: bpm at each tick = the map's
    let t: Vec<&(i64, String)> = ev.iter().filter(|e| e.1.starts_with("Tempo")).collect();
    assert!(t.len() > 100);
    for e in &t { let want = clock.bpm(beat_at(e.0)) as f32; assert!(e.1.contains(&format!("{want:?}")), "{} vs {want}", e.1); }
    // every bad target is refused in words
    let bad = [(r#"{"gain":"slot:zz"}"#, "no slot «zz»"), (r#"{"gain":"bus:zz"}"#, "no bus «zz»"), (r#"{"scene_macro":"zz"}"#, "no scene macro"),
               (r#"{"fx":"master/5","param":"mix"}"#, "no such effect"), (r#"{"fx":"master/0","param":"zz"}"#, "no parameter «zz»"),
               (r#"{"fx":"master/1","param":"quality"}"#, "set once"), (r#"{"slot":"a","macro":99}"#, "macros 0..")];
    for (t, why) in bad {
        let s2 = scene(&format!(r#"{{"tracks":[{{"id":"k","set":"main","lanes":[{{"target":{t},"pts":[[0,1]]}}]}}]}}"#));
        let e = compile(&s2, &built(&s2).map()).err().unwrap_or_else(|| panic!("{t} accepted")); assert!(e.contains(why), "«{e}» lacks «{why}»");
    }
    let s2 = scene(r#"{"tracks":[{"id":"k","set":"nope","notes":[]}]}"#);
    assert!(compile(&s2, &built(&s2).map()).err().unwrap().contains("no layer set «nope»"));
}

#[test]
fn mute_and_solo_pick_the_tracks() {
    let song = |a: &str, b: &str| format!(r#"{{"tracks":[{{"id":"a","set":"main",{a}"notes":[{{"id":"1","beat":0,"len":1,"hz":220,"vel":0.8}}]}},
        {{"id":"b","set":"other",{b}"notes":[{{"id":"1","beat":0.5,"len":1,"hz":330,"vel":0.8}}]}}]}}"#);
    let count = |s: String| { let sc = scene(&s); let b = built(&sc); let mut p = Player::new(comp(&sc, &b)); p.play(); on_frames(&events(&mut p, 96000, 512)) };
    assert_eq!(count(song("", "")), vec![0, 12000]);
    assert_eq!(count(song(r#""mute":true,"#, "")), vec![12000]);
    assert_eq!(count(song("", r#""solo":true,"#)), vec![12000]);
    assert_eq!(count(song(r#""solo":true,"#, r#""solo":true,"#)), vec![0, 12000]);
}

#[test]
fn a_crowded_buffer_is_split_never_dropped() {
    // 20000 steps of a lane inside one second, asked for in one 48000-frame buffer
    let pts: Vec<String> = (0..20000).map(|i| format!("[{},{}]", i as f64 * 0.0001, (i % 100) as f64 / 100.0)).collect();
    let sc = scene(&format!(r#"{{"tracks":[{{"id":"k","set":"main","lanes":[{{"target":{{"gain":"slot:a"}},"pts":[{}],"ramp":false}}]}}]}}"#, pts.join(",")));
    let mut b = built(&sc); let c = comp(&sc, &b); let clock = c.clock.clone();
    let mut p = Player::new(c); p.play();
    let mut l = vec![0f32; 48000]; let mut r = vec![0f32; 48000]; let (mut done, mut calls) = (0, 0); let mut frames = vec![];
    while done < 48000 { let k = p.process(48000 - done); for e in p.events() { frames.push(done as i64 + e.frame as i64); }
                         b.engine.process(p.events(), &mut l[done..done + k], &mut r[done..done + k]); done += k; calls += 1; }
    assert!(calls > 1, "the buffer was split ({calls} calls)"); assert_eq!(p.dropped, 0);
    let mut want: Vec<i64> = (0..20000).map(|i| clock.frame(i as f64 * 0.0001, 48000.0)).collect(); want.insert(0, 0);
    assert_eq!(frames, want);
}

#[test]
fn a_render_is_the_same_twice_and_a_song_round_trips_inside_its_scene() {
    let sc = scene(RAMP_SONG);
    let go = || { let mut b = built(&sc); let c = comp(&sc, &b); let n = length(&c, 1.0); render(&mut b, c, n, 480).0 };
    let (a, b2) = (go(), go()); assert_eq!(a, b2); assert!(rms(&a) > 0.01);
    let back = Scene::from_json(&sc.to_json()).unwrap(); assert_eq!(back.song, sc.song);
    // a broken song inside a scene is refused when the scene is read
    let e = Scene::from_json(&sc.to_json().replace("\"len\": 2.0", "\"len\": -2.0")).unwrap_err().0;
    assert!(e.contains("song") && e.contains("length above 0"), "{e}");
    let _ = Event::at(0, EventKind::Panic);
}

// ---- audio clips ----
fn clean(song: &str) -> Scene {
    Scene::from_json(&format!(r#"{{"format":"handsong/scene","version":1,"id":"c","tempo":120,"buses":[{{"id":"aux"}}],
        "slots":[{{"id":"a","timbre":"test.sine"}}],"sets":[{{"id":"main","layers":[{{"slot":"a"}}]}}],"song":{song}}}"#)).unwrap()
}
fn media(sr: u32, n: usize) -> Arc<Media> {
    // a signal with no repeats: every sample tells where it came from
    let mut g = hs_dsp::noise::Rng::new(3); let l: Vec<f32> = (0..n).map(|_| g.bipolar() * 0.5).collect();
    let r = l.iter().map(|v| -v).collect(); Arc::new(Media { sr, l, r })
}
use std::sync::Arc;
fn feeds_over(p: &mut Player, frames: usize, buf: usize) -> (Vec<f32>, Vec<f32>) {
    let (mut l, mut r) = (vec![], vec![]); let mut done = 0;
    while done < frames { let k = p.process(buf.min(frames - done)); let f = &p.feeds()[0]; l.extend_from_slice(&f.l[..k]); r.extend_from_slice(&f.r[..k]); done += k; }
    (l, r)
}
const CLIP: &str = r#"{"tracks":[{"id":"au","kind":"audio","gain":0.5,"pan":0.5,"clips":[{"id":"c1","media":"m.wav","beat":1,"from":0.5,"len":0.25,"fade_in":0,"fade_out":0}]}]}"#;

#[test]
fn a_clip_plays_its_media_sample_for_sample_at_its_frame() {
    let m = media(48000, 48000); let sc = clean(CLIP); let b = built(&sc);
    let c = compile_with(&sc, &b.map(), &|n| (n == "m.wav").then(|| m.clone())).unwrap(); assert!(c.missing.is_empty());
    for buf in [480usize, 4096, 37] {
        let mut p = Player::new(compile_with(&sc, &b.map(), &|n| (n == "m.wav").then(|| m.clone())).unwrap()); p.play();
        let (l, r) = feeds_over(&mut p, 48000, buf);
        // beat 1 = 24000 frames; 0.25 s = 12000 frames from 0.5 s (24000) into the file; balance pan 0.5: left ×0.5, right ×1; level 0.5
        for j in 0..48000 {
            let (wl, wr) = if (24000..36000).contains(&j) { let s = j - 24000 + 24000; (m.l[s] * 0.5 * 0.5, m.r[s] * 0.5) } else { (0.0, 0.0) };
            assert_eq!((l[j], r[j]), (wl, wr), "buffer {buf}, frame {j}");
        }
    }
    // chase: a seek into the clip plays from the right place at once
    let mut p = Player::new(c); p.seek(30000); p.play(); let (l, _) = feeds_over(&mut p, 100, 100);
    assert_eq!(l[0], m.l[30000] * 0.25);
    // a render through the engine: the clip is heard (the master's DC blocker passes this noise almost unchanged)
    let mut b2 = built(&sc); let c = compile_with(&sc, &b2.map(), &|_| Some(m.clone())).unwrap(); let n = length(&c, 0.1);
    let (l, _, _) = render(&mut b2, c, n, 512); assert!(rms(&l[24000..36000]) > 0.05 && rms(&l[..23000]) < 1e-6);
    // CONTROL: without its media the clip is silent and named
    let c = compile(&sc, &b.map()).unwrap(); assert!(c.missing[0].contains("«m.wav» is missing"));
    let mut p = Player::new(c); p.play(); let (l, _) = feeds_over(&mut p, 48000, 512); assert!(l.iter().all(|v| *v == 0.0));
}

#[test]
fn a_clip_at_another_rate_is_resampled_and_fades_are_s_curves() {
    // 1 kHz at 44.1 kHz, played at 48 kHz: the sine itself, at its time
    let n = 44100; let l: Vec<f32> = (0..n).map(|i| (0.5 * (std::f64::consts::TAU * 1000.0 * i as f64 / 44100.0).sin()) as f32).collect();
    let m = Arc::new(Media { sr: 44100, r: l.clone(), l });
    let sc = clean(r#"{"tracks":[{"id":"au","kind":"audio","clips":[{"id":"c1","media":"m","beat":0,"len":0.9,"fade_in":0.01,"fade_out":0.01}]}]}"#);
    let b = built(&sc); let mut p = Player::new(compile_with(&sc, &b.map(), &|_| Some(m.clone())).unwrap()); p.play();
    let (out, _) = feeds_over(&mut p, 43200, 512);
    let want = |j: usize| (0.5 * (std::f64::consts::TAU * 1000.0 * j as f64 / 48000.0).sin()) as f32;
    let err = (2000..40000).map(|j| (out[j] - want(j)).powi(2) as f64).sum::<f64>() / 38000.0;
    assert!(10.0 * (err / 0.125).log10() < -85.0, "resampling error {:.1} dB", 10.0 * (err / 0.125).log10());
    // the fade in over 10 ms (480 frames) is an S-curve on the gain: read at the sine's peaks (12 + 48k frames)
    assert_eq!(out[0], 0.0);
    for j in [108usize, 252, 396, 492] {
        let g = if j < 480 { 0.5 - 0.5 * (std::f64::consts::PI * j as f64 / 480.0).cos() } else { 1.0 };
        let got = (out[j] / want(j)) as f64; assert!((got - g).abs() < 0.005, "frame {j}: gain {got:.4}, the curve {g:.4}");
    }
    // the fade out ends at the clip's end (0.9 s = 43200 frames)
    assert!(out[43199].abs() < 0.01 && rms(&out[42000..42100]) > 0.2);
}

#[test]
fn a_clip_across_the_loop_seam_fades_instead_of_clicking() {
    let m = media(48000, 96000);
    let sc = clean(r#"{"brace":{"from":0,"to":2,"on":true},"tracks":[{"id":"au","kind":"audio","clips":[{"id":"c1","media":"m","beat":0,"len":1.9,"fade_in":0,"fade_out":0}]}]}"#);
    let b = built(&sc); let mut p = Player::new(compile_with(&sc, &b.map(), &|_| Some(m.clone())).unwrap()); p.play();
    let (l, _) = feeds_over(&mut p, 48000 + 2000, 480);
    // the seam at 48000: the last frames before it fade to almost nothing, and after it the clip comes back from its start,
    // faded in again (it starts at the brace's start: the jump would click there too)
    assert!((l[47999] / m.l[47999]).abs() < 0.02, "{}", l[47999] / m.l[47999]);
    assert!((l[47900] / m.l[47900] - 1.0).abs() < 1e-6);
    assert!((l[48000] / m.l[0]).abs() < 0.02); assert!((l[48100] / m.l[100] - 1.0).abs() < 1e-6);
    // CONTROL: the clip is really there right before the fade
    assert!(rms(&l[46000..47900]) > 0.2);
    let bad = clean(r#"{"tracks":[{"id":"au","kind":"audio","bus":"nope","clips":[]}]}"#);
    assert!(compile(&bad, &built(&bad).map()).err().unwrap().contains("no bus «nope»"));
    // a clip's media is a file of the project's media folder, never a path out of it: refused when the scene is read
    let j = r#"{"format":"handsong/scene","version":1,"id":"c","song":{"tracks":[{"id":"au","kind":"audio","clips":[{"id":"c","media":"../x","len":1}]}]}}"#;
    assert!(Scene::from_json(j).unwrap_err().0.contains("a file name of the project's media folder"));
}

fn clicks_over(p: &mut Player, frames: usize, buf: usize) -> Vec<f32> {
    let mut out = vec![]; let mut done = 0;
    while done < frames { let k = p.process(buf.min(frames - done)); out.extend_from_slice(&p.click()[..k]); done += k; }
    out
}

#[test]
fn the_click_starts_on_every_beat_frame_at_any_buffer_size_and_across_the_seam() {
    let sr = SR as f64; let len = (crate::click::LEN * sr) as usize;
    // a tempo ramp moves the beats' frames
    let sc = scene(RAMP_SONG); let b = built(&sc); let clock = comp(&sc, &b).clock.clone();
    let run = |buf: usize| { let mut p = Player::new(comp(&sc, &b)); p.set_click(0.5); p.play(); clicks_over(&mut p, 10 * 48000, buf) };
    let whole = run(480);
    for buf in [1, 7, 4096] { assert!(run(buf) == whole, "the click at buffers of {buf} differs"); }
    let starts = |x: &[f32], f: usize| x[f] == 0.0 && x[f - 1] == 0.0 && x[f + 1].abs() > 0.01; // sine phase 0 on the beat, sounding the next frame, silence before
    let mut k = 1; while clock.sec(k as f64) < 9.9 { assert!(starts(&whole, clock.frame(k as f64, sr) as usize), "beat {k}"); k += 1; }
    // CONTROL: the same clicks one frame late fail the check
    let mut late = vec![0f32; whole.len()]; crate::click::add(&clock, &crate::Metre::new(&[]), sr, -1, whole.len() as i64 - 1, 0.5, &mut late);
    assert!((1..k).any(|k| !starts(&late, clock.frame(k as f64, sr) as usize)), "CONTROL: a click a frame late went unnoticed");
    // a bar's first beat is higher and louder
    let pk = |f: usize| whole[f..f + len].iter().fold(0f32, |m, v| m.max(v.abs()));
    assert!(pk(clock.frame(4.0, sr) as usize) > 1.5 * pk(clock.frame(5.0, sr) as usize));
    // off: silence
    let mut q = Player::new(comp(&sc, &b)); q.play(); assert!(clicks_over(&mut q, 48000, 480).iter().all(|v| *v == 0.0));

    // the loop 2..6 at 120 bpm: at the seam the click of beat 2 begins whole, and the loop's wraps are counted
    let sc = scene(r#"{"brace":{"from":2,"to":6,"on":true},"tracks":[{"id":"k","set":"main","notes":[{"id":"A","beat":0,"len":1,"hz":220,"vel":0.8}]}]}"#);
    let b = built(&sc); let mut p = Player::new(comp(&sc, &b)); p.set_click(0.5); p.play();
    let x = clicks_over(&mut p, 8 * 48000, 7);
    assert_eq!(p.wraps(), 3, "wraps at 3, 5 and 7 s");
    assert_eq!(&x[144000..144000 + len], &x[48000..48000 + len], "the click at the seam is beat 2's");
    assert!(x[144000 - 1].abs() < 0.02, "beat 5's click ended long before the seam");
}
