//! Shared by the tools: the factory loader, a WAV writer, a score (events in seconds) and its offline render.
use hs_engine::{Engine, Event, EventKind};
use hs_model::Timbre;
use std::path::{Path, PathBuf};

pub fn engine_dir() -> PathBuf { PathBuf::from(env!("CARGO_MANIFEST_DIR")).join("../..").canonicalize().unwrap() }

/// Every factory timbre, by id.
pub fn factory() -> Vec<Timbre> {
    let dir = engine_dir().join("factory/timbres");
    let mut v: Vec<Timbre> = std::fs::read_dir(&dir).expect("factory/timbres").filter_map(|e| e.ok()).map(|e| e.path())
        .filter(|p| p.extension().map(|x| x == "json").unwrap_or(false))
        .map(|p| Timbre::from_json(&std::fs::read_to_string(&p).unwrap()).unwrap_or_else(|e| panic!("{}: {e}", p.display()))).collect();
    v.sort_by(|a, b| a.id.cmp(&b.id)); v
}
pub fn timbre<'a>(f: &'a [Timbre], id: &str) -> &'a Timbre { f.iter().find(|t| t.id == id).unwrap_or_else(|| panic!("no factory timbre {id}")) }

/// A factory scene from engine/factory/scenes (read from disk: edit the file, render again, no rebuild).
pub fn scene(id: &str) -> hs_model::Scene {
    let p = engine_dir().join("factory/scenes").join(format!("{id}.json"));
    hs_model::Scene::from_json(&std::fs::read_to_string(&p).unwrap_or_else(|e| panic!("{}: {e}", p.display()))).unwrap_or_else(|e| panic!("{}: {e}", p.display()))
}
/// Build a factory scene with the factory timbres.
pub fn built(id: &str, sr: f32) -> hs_engine::Built { hs_engine::build_scene(&scene(id), sr, &factory()).unwrap_or_else(|e| panic!("scene {id}: {e}")) }

/// Stereo WAV, 24-bit PCM, TPDF dither (seed 7) — through the session's writer.
pub fn write_wav(path: &Path, sr: u32, l: &[f32], r: &[f32]) -> std::io::Result<()> { hs_session::wav::write(path, sr, l, r, hs_session::wav::Format::Pcm24, 7) }

/// Events in seconds.
#[derive(Default)]
pub struct Score { pub ev: Vec<(f64, EventKind)> }
impl Score {
    pub fn at(&mut self, t: f64, k: EventKind) -> &mut Self { self.ev.push((t, k)); self }
    pub fn note(&mut self, id: u64, set: u16, t: f64, dur: f64, hz: f64, vel: f32) -> &mut Self {
        self.at(t, EventKind::NoteOn { id, set, hz, vel }); self.at(t + dur, EventKind::NoteOff { id })
    }
}

pub struct Rendered { pub l: Vec<f32>, pub r: Vec<f32>, pub secs: f64, pub peak: f32, pub rms_db: f32, pub max_reduction_db: f32, pub faults: u32, pub max_voices: usize, pub worst_buffer_pct: f64 }

/// Render a score through the engine in host-sized buffers, as a real host would call it.
pub fn render(e: &mut Engine, score: &Score, seconds: f64, buffer: usize) -> Rendered {
    let sr = e.sr as f64; let total = (seconds * sr) as usize;
    let mut ev: Vec<(usize, EventKind)> = score.ev.iter().map(|&(t, k)| ((t * sr).round() as usize, k)).collect();
    ev.sort_by_key(|x| x.0);
    let (mut l, mut r) = (vec![0f32; total], vec![0f32; total]);
    let mut i = 0; let mut pos = 0; let mut red = 0f32; let mut mv = 0; let mut buf_ev = Vec::with_capacity(64); let mut worst = 0f64;
    let t0 = std::time::Instant::now();
    while pos < total {
        let end = (pos + buffer).min(total); buf_ev.clear();
        while i < ev.len() && ev[i].0 < end { buf_ev.push(Event::at((ev[i].0.max(pos) - pos) as u32, ev[i].1)); i += 1; }
        let tb = std::time::Instant::now();
        e.process(&buf_ev, &mut l[pos..end], &mut r[pos..end]);
        let pct = tb.elapsed().as_secs_f64() / ((end - pos) as f64 / sr) * 100.0;
        if pct > 60.0 && std::env::var("HS_SPIKES").is_ok() { eprintln!("  spike {pct:4.0} % at {:.3} s ({} events)", pos as f64 / sr, buf_ev.len()); }
        worst = worst.max(pct);
        red = red.max(e.master.reduction_db);
        if e.master.reduction_db > 1.0 && std::env::var("HS_LIMIT").is_ok() { eprintln!("  limiter {:.1} dB at {:.2} s", e.master.reduction_db, pos as f64 / sr); } mv = mv.max(e.active_voices());
        pos = end;
    }
    let secs = t0.elapsed().as_secs_f64();
    let peak = l.iter().chain(r.iter()).fold(0f32, |m, v| m.max(v.abs()));
    let ms = l.iter().chain(r.iter()).map(|v| (*v as f64).powi(2)).sum::<f64>() / (2 * total).max(1) as f64;
    Rendered { l, r, secs, peak, rms_db: (10.0 * ms.max(1e-20).log10()) as f32, max_reduction_db: red, faults: e.master.faults, max_voices: mv, worst_buffer_pct: worst }
}

/// Render a scene's song through the song player in host-sized buffers (as a host would), with the same numbers.
pub fn render_song(e: &mut Engine, p: &mut hs_session::Player, seconds: f64, buffer: usize) -> Rendered {
    let sr = e.sr as f64; let total = (seconds * sr) as usize;
    let (mut l, mut r) = (vec![0f32; total], vec![0f32; total]);
    let (mut pos, mut red, mut mv, mut worst) = (0usize, 0f32, 0usize, 0f64);
    p.play(); let t0 = std::time::Instant::now();
    while pos < total {
        let end = (pos + buffer).min(total); let tb = std::time::Instant::now();
        let mut at = pos;
        while at < end { let k = p.process(end - at); e.process_fed(p.events(), p.feeds(), &mut l[at..at + k], &mut r[at..at + k]); at += k; }
        worst = worst.max(tb.elapsed().as_secs_f64() / ((end - pos) as f64 / sr) * 100.0);
        red = red.max(e.master.reduction_db); mv = mv.max(e.active_voices()); pos = end;
    }
    let secs = t0.elapsed().as_secs_f64();
    let peak = l.iter().chain(r.iter()).fold(0f32, |m, v| m.max(v.abs()));
    let ms = l.iter().chain(r.iter()).map(|v| (*v as f64).powi(2)).sum::<f64>() / (2 * total).max(1) as f64;
    Rendered { l, r, secs, peak, rms_db: (10.0 * ms.max(1e-20).log10()) as f32, max_reduction_db: red, faults: e.master.faults, max_voices: mv, worst_buffer_pct: worst }
}

/// Equal temperament of any division of any period, from a reference.
pub fn edo(base: f64, steps: i32, div: f64, period: f64) -> f64 { base * period.powf(steps as f64 / div) }
