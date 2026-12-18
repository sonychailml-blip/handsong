//! hs-play: the engine live. Opens the system's default output (WASAPI shared mode on Windows), takes notes from
//! every MIDI input, prints the audio thread's load once a second. The audio callback never allocates or locks:
//! events arrive through a channel into a vector made once with room for them.
//!
//! cargo run --release -p hs-play -- [--demo] [--mute] [--secs N] [--edo N] [--buffer N]
//!   --demo     play a built-in phrase (no MIDI keyboard needed)
//!   --mute     render everything but send silence (load measurement without sound)
//!   --edo N    MIDI notes as N equal steps per octave from A4 = 440 Hz (12 by default)
//!   --exclusive  WASAPI exclusive mode at the device's smallest period (other programs fall silent meanwhile)
//!   --periods X  exclusive: X × the device's minimum period (default 1.0)
//! MIDI channel 1 → the three-layer set (pad −1 oct, keys, pluck +1 oct); 2 → saw lead; 3 → acid bass.
//! Mod wheel → macro 1 of every timbre; channel pressure → per-note pressure; pitch bend ±2 steps.
#[cfg(windows)]
mod exclusive;
use cpal::traits::{DeviceTrait, HostTrait, StreamTrait};
use hs_engine::engine::LayerP;
use hs_engine::{fx, Engine, Event, EventKind};
use std::collections::HashMap;
use std::sync::atomic::{AtomicU32, AtomicUsize, Ordering};
use std::sync::{mpsc, Arc};
use std::time::{Duration, Instant};

struct Stats { load_max: AtomicU32, load_sum: AtomicU32, calls: AtomicU32, voices: AtomicUsize, limiter: AtomicU32, frames: AtomicUsize }

/// The audio thread joins the system's «Pro Audio» class (MMCSS) and runs at time-critical priority.
#[cfg(windows)]
fn realtime_priority() {
    use windows_sys::Win32::System::Threading::*;
    let task: Vec<u16> = "Pro Audio\0".encode_utf16().collect();
    let mut idx = 0u32;
    unsafe {
        let h = AvSetMmThreadCharacteristicsW(task.as_ptr(), &mut idx);
        if h.is_null() { eprintln!("MMCSS: not joined"); } else { AvSetMmThreadPriority(h, AVRT_PRIORITY_HIGH); }
        SetThreadPriority(GetCurrentThread(), THREAD_PRIORITY_TIME_CRITICAL);
    }
}
#[cfg(not(windows))]
fn realtime_priority() {}

fn arg<T: std::str::FromStr>(args: &[String], k: &str) -> Option<T> { args.iter().position(|a| a == k).and_then(|i| args.get(i + 1)).and_then(|v| v.parse().ok()) }

fn build(sr: f32) -> (Engine, [u16; 3]) {
    let f = hs_tools::factory(); let t = |id| hs_tools::timbre(&f, id);
    let mk = |k: &str, set: &[(&str, f32)]| { let mut e = fx::make(k, sr).unwrap(); for (p, v) in set { e.set_key(p, *v); } e };
    let mut e = Engine::new(sr);
    let verb = e.add_bus(0, 1.0); e.buses[verb].chain.fx.push(mk("reverb", &[("decay", 3.0), ("mix", 1.0), ("size", 0.8)]));
    let lay = e.add_bus(0, 1.0); e.add_send(lay, verb, 0.35).unwrap();
    let pad = e.add_timbre(t("pad.warm"), lay).unwrap(); e.push_slot_fx(pad, mk("chorus", &[("mix", 0.4)]));
    let keys = e.add_timbre(t("keys.soft"), lay).unwrap();
    let pl = e.add_timbre(t("pluck.glass"), lay).unwrap();
    e.push_slot_fx(pl, mk("delay", &[("time_l", 375.0), ("time_r", 500.0), ("feedback", 0.35), ("mix", 0.25), ("pingpong", 1.0)]));
    let lead = e.add_timbre(t("lead.saw"), lay).unwrap();
    let bass = e.add_timbre(t("bass.acid"), 0).unwrap(); e.push_slot_fx(bass, mk("saturate", &[("drive", 8.0), ("mix", 0.6)]));
    let s0 = e.add_layer_set(&[LayerP { slot: pad, ratio: 0.5, gain: 0.4, pan: 0.0 }, LayerP { slot: keys, ratio: 1.0, gain: 0.35, pan: -0.2 },
                               LayerP { slot: pl, ratio: 2.0, gain: 0.25, pan: 0.25 }]).unwrap();
    let s1 = e.add_layer_set(&[LayerP { slot: lead, ratio: 1.0, gain: 0.6, pan: 0.0 }]).unwrap();
    let s2 = e.add_layer_set(&[LayerP { slot: bass, ratio: 0.5, gain: 0.6, pan: 0.0 }]).unwrap();
    (e, [s0, s1, s2])
}

fn main() {
    let args: Vec<String> = std::env::args().collect();
    let has = |k: &str| args.iter().any(|a| a == k);
    let secs: Option<f64> = arg(&args, "--secs"); let edo: f64 = arg(&args, "--edo").unwrap_or(12.0); let mute = has("--mute");
    let (tx, rx) = mpsc::channel::<EventKind>();
    let st = Arc::new(Stats { load_max: AtomicU32::new(0), load_sum: AtomicU32::new(0), calls: AtomicU32::new(0), voices: AtomicUsize::new(0), limiter: AtomicU32::new(0), frames: AtomicUsize::new(0) });
    let st2 = st.clone();
    let (sets_tx, sets_rx) = mpsc::channel::<[u16; 3]>();
    // the renderer, made once the rate is known: events from the channel, the engine, the load readout
    let make = move |sr: u32| {
        let sr = sr as f32; let (mut engine, sets) = build(sr); let _ = sets_tx.send(sets);
        let mut evbuf: Vec<Event> = Vec::with_capacity(1024); let mut first = true;
        move |l: &mut [f32], r: &mut [f32]| {
            if first { hs_dsp::math::denormals_off(); realtime_priority(); first = false; }
            let t0 = Instant::now(); let n = l.len();
            evbuf.clear();
            while evbuf.len() < evbuf.capacity() { match rx.try_recv() { Ok(k) => evbuf.push(Event::at(0, k)), Err(_) => break } }
            engine.process(&evbuf, l, r);
            if mute { l.fill(0.0); r.fill(0.0); }
            let load = (t0.elapsed().as_secs_f64() / (n as f64 / sr as f64) * 1000.0) as u32; // ‰ of the buffer's time
            st2.load_max.fetch_max(load, Ordering::Relaxed); st2.load_sum.fetch_add(load, Ordering::Relaxed); st2.calls.fetch_add(1, Ordering::Relaxed);
            st2.voices.store(engine.active_voices(), Ordering::Relaxed); st2.frames.store(n, Ordering::Relaxed);
            st2.limiter.fetch_max((engine.master.reduction_db * 10.0) as u32, Ordering::Relaxed);
        }
    };
    let mut _keep: Option<cpal::Stream> = None;
    #[cfg(windows)]
    let mut _excl: Option<exclusive::Opened> = None;
    if has("--exclusive") {
        #[cfg(windows)]
        match exclusive::open(make, arg(&args, "--periods").unwrap_or(1.0)) {
            Ok(o) => { println!("output: WASAPI exclusive — {} Hz, {}, period {} frames = {:.2} ms", o.sr, o.format, o.period_frames, o.period_frames as f64 / o.sr as f64 * 1000.0); _excl = Some(o); }
            Err(e) => { eprintln!("exclusive mode: {e}"); return; }
        }
        #[cfg(not(windows))]
        { eprintln!("exclusive mode exists on Windows only"); return; }
    } else {
        let host = cpal::default_host();
        let dev = host.default_output_device().expect("no audio output device");
        let sup = dev.default_output_config().expect("no output config");
        let mut cfg: cpal::StreamConfig = sup.config();
        if let Some(n) = arg::<u32>(&args, "--buffer") { cfg.buffer_size = cpal::BufferSize::Fixed(n); }
        let sr = cfg.sample_rate.0; let ch = cfg.channels as usize;
        #[allow(deprecated)]
        let name = dev.name().unwrap_or_default();
        println!("output: {} — {} Hz, {} channels, {:?}, host {:?} (shared)", name, sr, ch, cfg.buffer_size, host.id());
        let mut render = make(sr);
        let (mut sl, mut sr_) = (vec![0f32; 16384], vec![0f32; 16384]);
        let stream = dev.build_output_stream(&cfg, move |data: &mut [f32], _: &cpal::OutputCallbackInfo| {
            let n = (data.len() / ch).min(sl.len());
            render(&mut sl[..n], &mut sr_[..n]);
            for i in 0..n { let f = &mut data[i * ch..(i + 1) * ch]; f[0] = sl[i]; if ch > 1 { f[1] = sr_[i]; } for x in f.iter_mut().skip(2) { *x = 0.0; } }
        }, |e| eprintln!("audio error: {e}"), None).expect("could not open the output stream");
        stream.play().expect("could not start the output");
        _keep = Some(stream);
    }
    let sets = sets_rx.recv().expect("the engine was not built");

    // MIDI: every input port; the callback keeps per-channel bend and held notes
    let hz_of = move |note: u8, bend: f64| 440.0 * 2f64.powf((note as f64 - 69.0 + bend) / edo);
    let mut conns = vec![];
    if let Ok(probe) = midir::MidiInput::new("handsong-probe") {
        for (pi, p) in probe.ports().iter().enumerate() {
            let pname = probe.port_name(p).unwrap_or_default();
            let Ok(mi) = midir::MidiInput::new("handsong") else { continue };
            let Some(port) = mi.ports().get(pi).cloned() else { continue };
            let tx = tx.clone();
            let mut bend = [0f64; 16]; let mut held: HashMap<(u8, u8), u64> = HashMap::new();
            match mi.connect(&port, "handsong-in", move |_, m, _| {
                if m.is_empty() { return; }
                let (kind, c) = (m[0] & 0xF0, m[0] & 0x0F); let set = sets[(c as usize).min(2)];
                let id = |n: u8| ((c as u64) << 8) | n as u64;
                match (kind, m.get(1).copied(), m.get(2).copied()) {
                    (0x90, Some(n), Some(v)) if v > 0 => { held.insert((c, n), id(n)); let _ = tx.send(EventKind::NoteOn { id: id(n), set, hz: hz_of(n, bend[c as usize]), vel: v as f32 / 127.0 }); }
                    (0x80, Some(n), _) | (0x90, Some(n), Some(0)) => { held.remove(&(c, n)); let _ = tx.send(EventKind::NoteOff { id: id(n) }); }
                    (0xE0, Some(lo), Some(hi)) => {
                        bend[c as usize] = ((((hi as i32) << 7) | lo as i32) - 8192) as f64 / 8192.0 * 2.0;
                        for (&(cc, n), &nid) in held.iter() { if cc == c { let _ = tx.send(EventKind::NoteHz { id: nid, hz: hz_of(n, bend[c as usize]) }); } }
                    }
                    (0xB0, Some(1), Some(v)) => { for t in 0..5 { let _ = tx.send(EventKind::Macro { timbre: t, index: 0, value: v as f32 / 127.0 }); } }
                    (0xB0, Some(123), _) => { let _ = tx.send(EventKind::AllNotesOff); }
                    (0xD0, Some(p), _) => { for (&(cc, _), &nid) in held.iter() { if cc == c { let _ = tx.send(EventKind::NoteExpr { id: nid, dim: 3, value: p as f32 / 127.0 }); } } }
                    _ => {}
                }
            }, ()) {
                Ok(cn) => { println!("MIDI in: {pname}"); conns.push(cn); }
                Err(e) => eprintln!("MIDI {pname}: {e}"),
            }
        }
    }
    if conns.is_empty() && !has("--demo") { println!("no MIDI input found — try --demo"); }

    let t0 = Instant::now(); let mut next_note = 0.0; let mut k = 0u64;
    let prog = [0, 4, 7, 11, 9, 5, 2, 7]; let mut last = Instant::now();
    loop {
        let t = t0.elapsed().as_secs_f64();
        if secs.map(|s| t >= s).unwrap_or(false) { break; }
        if has("--demo") && t >= next_note {
            let set = sets[0]; let root = prog[(k as usize / 3) % prog.len()];
            let _ = tx.send(EventKind::NoteOn { id: 10_000 + k, set, hz: hz_of((57 + root + [0, 4, 7][k as usize % 3]) as u8, 0.0), vel: 0.8 });
            if k >= 3 { let _ = tx.send(EventKind::NoteOff { id: 10_000 + k - 3 }); }
            if k % 2 == 0 { let _ = tx.send(EventKind::NoteOn { id: 20_000 + k, set: sets[2], hz: hz_of((45 + root) as u8, 0.0), vel: 0.9 }); }
            if k >= 1 && k % 2 == 1 { let _ = tx.send(EventKind::NoteOff { id: 20_000 + k - 1 }); }
            k += 1; next_note += 0.25;
        }
        if last.elapsed() >= Duration::from_secs(1) {
            last = Instant::now();
            let calls = st.calls.swap(0, Ordering::Relaxed).max(1);
            println!("load avg {:5.1} %  max {:5.1} %  voices {:3}  buffer {:4} frames  limiter max {:4.1} dB",
                     st.load_sum.swap(0, Ordering::Relaxed) as f64 / calls as f64 / 10.0, st.load_max.swap(0, Ordering::Relaxed) as f64 / 10.0,
                     st.voices.load(Ordering::Relaxed), st.frames.load(Ordering::Relaxed), st.limiter.swap(0, Ordering::Relaxed) as f64 / 10.0);
        }
        std::thread::sleep(Duration::from_millis(5));
    }
    #[cfg(windows)]
    if let Some(o) = _excl { o.stop.store(true, Ordering::Relaxed); let _ = o.thread.join(); }
    drop(_keep);
}
