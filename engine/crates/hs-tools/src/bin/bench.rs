//! Speed on this machine: the cost of one voice of every factory timbre and of every effect, as a share of one core
//! in real time at 48 kHz, buffers of 128. Usage: cargo run --release -p hs-tools --bin bench
use hs_engine::engine::LayerP;
use hs_engine::{fx, Engine, Event, EventKind};
use hs_tools::*;
use std::time::Instant;

const SR: f32 = 48000.0;
const SECS: f64 = 4.0;

/// Share of one core (percent) to run `f` for SECS of audio.
fn cost(mut f: impl FnMut(&mut [f32], &mut [f32])) -> f64 {
    let n = (SECS * SR as f64) as usize; let (mut l, mut r) = (vec![0f32; 128], vec![0f32; 128]);
    let mut best = f64::MAX;
    for _ in 0..3 { // best of three: the machine's own noise only adds
        let t = Instant::now();
        for _ in 0..n / 128 { f(&mut l, &mut r); }
        best = best.min(t.elapsed().as_secs_f64());
    }
    best / SECS * 100.0
}

fn main() {
    hs_dsp::math::denormals_off();
    let f = factory();
    println!("one voice, % of one core (16 voices held, divided by 16):");
    let mut total = 0.0;
    for t in &f {
        let mut e = Engine::new(SR);
        let mut tt = t.clone(); tt.voice.mode = hs_model::VoiceMode::Poly; tt.voice.polyphony = 16;
        if let Some(a) = tt.env.first_mut() { a.s = a.s.max(0.5); } // decaying timbres would fall idle and look cheap
        let s = e.add_timbre(&tt, 0).unwrap();
        let set = e.add_layer_set(&[LayerP { slot: s, ratio: 1.0, gain: 0.05, pan: 0.0 }]).unwrap();
        let ev: Vec<Event> = (0..16).map(|i| Event::at(0, EventKind::NoteOn { id: i, set, hz: 110.0 * (1.0 + i as f64 * 0.37), vel: 0.8 })).collect();
        let (mut l, mut r) = (vec![0f32; 128], vec![0f32; 128]); e.process(&ev, &mut l, &mut r);
        let c = cost(|l, r| e.process(&[], l, r)) / 16.0; total += c;
        let osc: usize = t.osc.iter().map(|o| o.unison.max(1) as usize).sum();
        println!("  {:14} {:5.2} %   ({} oscillators incl. unison, {} filters)  → {:4.0} voices in 70 % of a core", t.id, c, osc,
                 t.filters.iter().filter(|x| x.kind != hs_model::FilterKind::Off).count(), 70.0 / c);
    }
    println!("  mean           {:5.2} %", total / f.len() as f64);
    println!("one effect, % of one core (stereo, playing):");
    for k in fx::KINDS {
        let mut e = fx::make(k, SR).unwrap(); let mut ph = 0f32;
        let c = cost(|l, r| { for i in 0..l.len() { ph += 0.0577; l[i] = 0.3 * ph.sin(); r[i] = l[i]; } e.process(l, r); });
        println!("  {k:12} {c:5.2} %");
    }
    let c = cost(|l, r| { for i in 0..l.len() { l[i] = 0.0; r[i] = 0.0; } }); println!("  (empty loop  {c:5.2} %)");
    // PLAN §10: 32 voices of a two-oscillator patch with 2× unison and one ZDF filter, 2 reverbs, 4 delays, a compressor,
    // the master limiter — target ≤ 60 % of one core, 128-frame buffers
    let t = hs_model::Timbre::from_json(r#"{"format":"handsong/timbre-va","version":1,"id":"bench.plan10","voice":{"polyphony":32},
        "osc":[{"shape":"saw","unison":2,"detune":12,"spread":0.6},{"shape":"pulse","unison":2,"detune":8,"spread":0.4,"octave":-1}],
        "filters":[{"kind":"ladder","cutoff":1200,"reso":0.3}],"env":[{"a":5,"d":300,"s":0.8,"r":300}],
        "mods":[{"src":"env1","dst":"f1.cutoff","depth":1.0}]}"#).unwrap();
    let mut e = Engine::new(SR);
    let s = e.add_timbre(&t, 0).unwrap();
    for k in ["reverb", "reverb", "delay", "delay", "delay", "delay", "compressor"] { e.push_slot_fx(s, fx::make(k, SR).unwrap()); }
    let set = e.add_layer_set(&[LayerP { slot: s, ratio: 1.0, gain: 0.03, pan: 0.0 }]).unwrap();
    let ev: Vec<Event> = (0..32).map(|i| Event::at(0, EventKind::NoteOn { id: i, set, hz: 65.0 * (1.0 + i as f64 * 0.21), vel: 0.8 })).collect();
    let (mut l, mut r) = (vec![0f32; 128], vec![0f32; 128]); e.process(&ev, &mut l, &mut r);
    let c = cost(|l, r| e.process(&[], l, r));
    println!("PLAN §10 scene (32 voices, 2 reverbs, 4 delays, compressor, limiter): {c:5.1} % of one core — target ≤ 60 % → {}",
             if c <= 60.0 { "MET" } else { "NOT MET" });
}
