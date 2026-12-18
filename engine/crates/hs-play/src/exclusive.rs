//! WASAPI exclusive mode: the program takes the sound card alone (other programs fall silent meanwhile) and feeds it
//! in the device's own smallest period, event-driven. Tries 32-bit float, then 32/24/16-bit integers, at 48 then 44.1 kHz.
use std::sync::atomic::{AtomicBool, Ordering};
use std::sync::Arc;
use wasapi::*;

pub struct Opened { pub sr: u32, pub period_frames: u32, pub format: String, pub stop: Arc<AtomicBool>, pub thread: std::thread::JoinHandle<()> }

/// `make` builds the renderer once the rate is known; it is moved into the audio thread.
pub fn open<R: FnMut(&mut [f32], &mut [f32]) + Send + 'static>(make: impl FnOnce(u32) -> R + Send + 'static, periods: f64) -> Result<Opened, String> {
    let (tx, rx) = std::sync::mpsc::channel::<Result<(u32, u32, String), String>>();
    let stop = Arc::new(AtomicBool::new(false)); let stop2 = stop.clone();
    let thread = std::thread::spawn(move || {
        let fail = |tx: &std::sync::mpsc::Sender<_>, e: String| { let _ = tx.send(Err(e)); };
        if initialize_mta().is_err() { return fail(&tx, "COM init failed".into()); }
        let dev = match get_default_device(&Direction::Render) { Ok(d) => d, Err(e) => return fail(&tx, format!("no device: {e}")) };
        let mut client = match dev.get_iaudioclient() { Ok(c) => c, Err(e) => return fail(&tx, format!("{e}")) };
        // (bits, valid bits, type) in order of preference
        let kinds = [(32, 32, SampleType::Float), (32, 24, SampleType::Int), (24, 24, SampleType::Int), (16, 16, SampleType::Int)];
        let mut chosen = None;
        'f: for rate in [48000usize, 44100] { for (b, v, t) in kinds.iter() {
            let want = WaveFormat::new(*b, *v, t, rate, 2, None);
            if let Ok(f) = client.is_supported_exclusive_with_quirks(&want) { chosen = Some((f, *b, *v, t.clone(), rate)); break 'f; }
        } }
        let Some((fmt, bits, valid, st, rate)) = chosen else { return fail(&tx, "no exclusive format accepted by the device".into()) };
        let (_, min_p) = match client.get_device_period() { Ok(p) => p, Err(e) => return fail(&tx, format!("{e}")) };
        let want_p = ((min_p as f64) * periods) as i64;
        let period = client.calculate_aligned_period_near(want_p, Some(128), &fmt).unwrap_or(want_p);
        let mode = StreamMode::EventsExclusive { period_hns: period };
        if let Err(e) = client.initialize_client(&fmt, &Direction::Render, &mode) {
            // not aligned: ask the size the device wants and start over (the documented recovery)
            let Ok(n) = client.get_buffer_size() else { return fail(&tx, format!("{e}")) };
            let p2 = calculate_period_100ns(n as i64, rate as i64);
            client = match dev.get_iaudioclient() { Ok(c) => c, Err(e) => return fail(&tx, format!("{e}")) };
            if let Err(e2) = client.initialize_client(&fmt, &Direction::Render, &StreamMode::EventsExclusive { period_hns: p2 }) {
                return fail(&tx, format!("exclusive mode refused: {e} / {e2}"));
            }
        }
        let ev = match client.set_get_eventhandle() { Ok(h) => h, Err(e) => return fail(&tx, format!("{e}")) };
        let rc = match client.get_audiorenderclient() { Ok(r) => r, Err(e) => return fail(&tx, format!("{e}")) };
        let frames = client.get_buffer_size().unwrap_or(0);
        let align = fmt.get_blockalign() as usize;
        let mut render = make(rate as u32);
        let mut l = vec![0f32; frames.max(1) as usize * 4]; let mut r = l.clone(); let mut bytes = vec![0u8; l.len() * align];
        let _ = tx.send(Ok((rate as u32, frames, format!("{bits}-bit {} ({valid} valid)", if matches!(st, SampleType::Float) { "float" } else { "int" }))));
        let float = matches!(st, SampleType::Float);
        let write = |n: usize, render: &mut R, l: &mut Vec<f32>, r: &mut Vec<f32>, bytes: &mut Vec<u8>| {
            render(&mut l[..n], &mut r[..n]);
            for i in 0..n { for (c, x) in [l[i], r[i]].into_iter().enumerate() {
                let o = i * align + c * (bits / 8); let x = x.clamp(-1.0, 1.0);
                match (float, bits) {
                    (true, _) => bytes[o..o + 4].copy_from_slice(&x.to_le_bytes()),
                    (false, 32) => bytes[o..o + 4].copy_from_slice(&(((x as f64) * 2147483647.0) as i32 & !0xff).to_le_bytes()),
                    (false, 24) => bytes[o..o + 3].copy_from_slice(&(((x * 8388607.0) as i32).to_le_bytes()[..3])),
                    _ => bytes[o..o + 2].copy_from_slice(&(((x * 32767.0) as i16).to_le_bytes())),
                }
            } }
            rc.write_to_device(n, &bytes[..n * align], None)
        };
        // prefill one period of silence-producing render, then run on the device's events
        let _ = write(frames as usize, &mut render, &mut l, &mut r, &mut bytes);
        if client.start_stream().is_err() { return; }
        while !stop2.load(Ordering::Relaxed) {
            if ev.wait_for_event(1000).is_err() { eprintln!("exclusive: the device stopped answering"); break; }
            let n = client.get_available_space_in_frames().unwrap_or(0) as usize;
            if n > 0 && write(n.min(l.len()), &mut render, &mut l, &mut r, &mut bytes).is_err() { eprintln!("exclusive: write failed"); break; }
        }
        let _ = client.stop_stream();
    });
    match rx.recv() {
        Ok(Ok((sr, period_frames, format))) => Ok(Opened { sr, period_frames, format, stop, thread }),
        Ok(Err(e)) => Err(e),
        Err(_) => Err("the audio thread ended before opening".into()),
    }
}
