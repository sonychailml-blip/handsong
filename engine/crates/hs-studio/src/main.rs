//! Handsong Studio, the desktop spike (E0a): a native window (Tauri 2 on WebView2) shows our web UI; the engine runs
//! natively in this process on its own audio thread. The UI sends notes through Tauri commands; `ping` measures the
//! UI ↔ native round trip. Nothing goes over a network: the page is served from inside the program.
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]
use cpal::traits::{DeviceTrait, HostTrait, StreamTrait};
use hs_engine::engine::LayerP;
use hs_engine::{fx, Engine, Event, EventKind};
use std::sync::atomic::{AtomicU32, AtomicUsize, Ordering};
use std::sync::{mpsc, Arc, Mutex};
use std::time::Instant;

const TIMBRES: [&str; 3] = [include_str!("../../../factory/timbres/pad.warm.json"), include_str!("../../../factory/timbres/keys.soft.json"),
                            include_str!("../../../factory/timbres/pluck.glass.json")];

struct Live { tx: Mutex<mpsc::Sender<EventKind>>, load: Arc<AtomicU32>, voices: Arc<AtomicUsize>, set: u16, sr: u32, frames: Arc<AtomicUsize> }

fn build(sr: f32) -> (Engine, u16) {
    let mut e = Engine::new(sr);
    let verb = e.add_bus(0, 1.0); let mut rv = fx::make("reverb", sr).unwrap(); rv.set_key("mix", 1.0); rv.set_key("decay", 3.0); e.buses[verb].chain.fx.push(rv);
    let lay = e.add_bus(0, 1.0); e.add_send(lay, verb, 0.3).unwrap();
    let t: Vec<hs_model::Timbre> = TIMBRES.iter().map(|j| hs_model::Timbre::from_json(j).unwrap()).collect();
    let pad = e.add_timbre(&t[0], lay).unwrap(); e.push_slot_fx(pad, fx::make("chorus", sr).unwrap());
    let keys = e.add_timbre(&t[1], lay).unwrap();
    let pl = e.add_timbre(&t[2], lay).unwrap(); let mut d = fx::make("delay", sr).unwrap(); d.set_key("mix", 0.25); e.push_slot_fx(pl, d);
    let set = e.add_layer_set(&[LayerP { slot: pad, ratio: 0.5, gain: 0.4, pan: 0.0 }, LayerP { slot: keys, ratio: 1.0, gain: 0.35, pan: -0.2 },
                                LayerP { slot: pl, ratio: 2.0, gain: 0.25, pan: 0.25 }]).unwrap();
    (e, set)
}

fn start_audio(mute: bool) -> (Live, cpal::Stream) {
    let dev = cpal::default_host().default_output_device().expect("no audio output");
    let cfg: cpal::StreamConfig = dev.default_output_config().expect("no output config").config();
    let (sr, ch) = (cfg.sample_rate.0, cfg.channels as usize);
    let (mut e, set) = build(sr as f32);
    let (tx, rx) = mpsc::channel::<EventKind>();
    let (load, voices, frames) = (Arc::new(AtomicU32::new(0)), Arc::new(AtomicUsize::new(0)), Arc::new(AtomicUsize::new(0)));
    let (l2, v2, f2) = (load.clone(), voices.clone(), frames.clone());
    let (mut l, mut r) = (vec![0f32; 16384], vec![0f32; 16384]); let mut ev: Vec<Event> = Vec::with_capacity(1024); let mut first = true;
    let stream = dev.build_output_stream(&cfg, move |data: &mut [f32], _: &cpal::OutputCallbackInfo| {
        if first { hs_dsp::math::denormals_off(); first = false; }
        let t0 = Instant::now(); let n = (data.len() / ch).min(l.len());
        ev.clear(); while ev.len() < ev.capacity() { match rx.try_recv() { Ok(k) => ev.push(Event::at(0, k)), Err(_) => break } }
        e.process(&ev, &mut l[..n], &mut r[..n]);
        if mute { l[..n].fill(0.0); r[..n].fill(0.0); }
        for i in 0..n { let f = &mut data[i * ch..(i + 1) * ch]; f[0] = l[i]; if ch > 1 { f[1] = r[i]; } for x in f.iter_mut().skip(2) { *x = 0.0; } }
        l2.store((t0.elapsed().as_secs_f64() / (n as f64 / sr as f64) * 1000.0) as u32, Ordering::Relaxed);
        v2.store(e.active_voices(), Ordering::Relaxed); f2.store(n, Ordering::Relaxed);
    }, |err| eprintln!("audio: {err}"), None).expect("could not open the output");
    stream.play().expect("could not start the output");
    (Live { tx: Mutex::new(tx), load, voices, set, sr, frames }, stream)
}

#[tauri::command] fn ping(t: f64) -> f64 { t }
#[tauri::command] fn note_on(live: tauri::State<Live>, id: u64, key: f64, vel: f32) {
    let hz = 440.0 * ((key - 69.0) / 12.0).exp2(); // key may be fractional: any tuning
    let _ = live.tx.lock().unwrap().send(EventKind::NoteOn { id, set: live.set, hz, vel });
}
#[tauri::command] fn note_off(live: tauri::State<Live>, id: u64) { let _ = live.tx.lock().unwrap().send(EventKind::NoteOff { id }); }
/// HS_SELFTEST=1: the page measures itself, reports through `report`, and the program ends (sound muted).
#[tauri::command] fn selftest() -> bool { std::env::var("HS_SELFTEST").is_ok() }
#[tauri::command] fn report(app: tauri::AppHandle, text: String) { println!("{text}"); if std::env::var("HS_SELFTEST").is_ok() { app.exit(0); } }
#[derive(serde::Serialize)] struct Stat { load: f32, voices: usize, sr: u32, frames: usize }
#[tauri::command] fn stats(live: tauri::State<Live>) -> Stat {
    Stat { load: live.load.load(Ordering::Relaxed) as f32 / 10.0, voices: live.voices.load(Ordering::Relaxed), sr: live.sr, frames: live.frames.load(Ordering::Relaxed) }
}

fn main() {
    let (live, stream) = start_audio(std::env::var("HS_SELFTEST").is_ok());
    tauri::Builder::default().manage(live).invoke_handler(tauri::generate_handler![ping, note_on, note_off, stats, selftest, report])
        .run(tauri::generate_context!()).expect("the window could not start");
    drop(stream);
}
