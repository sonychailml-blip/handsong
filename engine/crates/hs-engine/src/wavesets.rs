//! Wavetables a timbre names: the factory sets (frames written as harmonic recipes, morphed across by `morph`) and
//! a person's own frames (amplitudes of harmonics 1..n). Built off the audio thread at a sample rate and kept in a
//! small cache, so moving a timbre's other knobs never rebuilds a table.
use hs_dsp::wavetable::WaveTable;
use std::collections::HashMap;
use std::sync::{Arc, Mutex};

/// The factory sets, by name (the passport's choices list them in this order).
pub const NAMES: &[&str] = &["sine-saw", "organ", "vowel", "digital", "pwm"];
const H: usize = 256; // harmonics per frame (higher ones are dropped per mip level anyway)

/// The frames of a factory set as (sin, cos) amplitudes of harmonics 1..H, or None for an unknown name.
pub fn recipe(name: &str) -> Option<Vec<Vec<(f64, f64)>>> {
    let pi = std::f64::consts::PI;
    let frame = |f: &dyn Fn(f64) -> f64| -> Vec<(f64, f64)> { (1..=H).map(|h| (f(h as f64), 0.0)).collect() };
    Some(match name {
        // a sine that grows into a saw: amplitudes 1/h^p with p falling from steep to 1
        "sine-saw" => [8.0, 4.0, 2.5, 1.6, 1.0].iter().map(|p| frame(&|h| if h == 1.0 { 1.0 } else { 2.0 / pi / h.powf(*p) * 2.0f64.powf(1.0 - p) })).collect(),
        // drawbar registrations, 0..8 each (3 dB a step), for the 8' row as harmonics 1, 2, 3, 4, 5, 6, 8 (8', 4', 2⅔', 2', 1⅗', 1⅓', 1')
        "organ" => [[8.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0], [8.0, 8.0, 0.0, 0.0, 0.0, 0.0, 0.0], [8.0, 6.0, 8.0, 4.0, 0.0, 3.0, 0.0],
                    [8.0, 8.0, 6.0, 6.0, 4.0, 5.0, 4.0], [8.0, 8.0, 8.0, 8.0, 8.0, 8.0, 8.0f64]].iter().map(|bars| {
            const HS: [f64; 7] = [1.0, 2.0, 3.0, 4.0, 5.0, 6.0, 8.0];
            frame(&|h| HS.iter().zip(bars).filter(|(x, b)| **x == h && **b > 0.0).map(|(_, b)| 0.4 * 10f64.powf((b - 8.0) * 3.0 / 20.0)).sum::<f64>())
        }).collect(),
        // vowels a e i o u: a saw's harmonics weighted by two formant peaks for a 130 Hz voice (Peterson & Barney 1952, male means)
        "vowel" => [(730.0, 1090.0), (530.0, 1840.0), (270.0, 2290.0), (570.0, 840.0), (300.0, 870.0)].iter().map(|(f1, f2): &(f64, f64)| {
            frame(&|h| { let f = 130.0 * h; let pk = |c: f64, w: f64| (-((f - c) / w).powi(2)).exp();
                         (pk(*f1, 90.0) + 0.6 * pk(*f2, 120.0) + 0.02) / h.sqrt() })
        }).collect(),
        // bright digital spectra: more harmonics each frame, alternating signs, a falling tilt
        "digital" => [4.0, 8.0, 16.0, 32.0, 64.0].iter().map(|n: &f64| frame(&|h| if h <= *n { (if h as u32 % 2 == 0 { -1.0 } else { 1.0 }) / h.powf(0.7) } else { 0.0 })).collect(),
        // pulse widths 50 % → 5 %: a pulse's harmonics are 2/(π h) · sin(π h w)
        "pwm" => [0.5, 0.35, 0.2, 0.1, 0.05].iter().map(|w: &f64| frame(&|h| 2.0 / (pi * h) * (pi * h * w).sin())).collect(),
        _ => return None,
    })
}

/// A person's own frames: amplitudes of harmonics 1..n per frame (sine phase).
pub fn own(frames: &[Vec<f32>]) -> Vec<Vec<(f64, f64)>> { frames.iter().map(|f| f.iter().map(|a| (*a as f64, 0.0)).collect()).collect() }

/// Every frame scaled to a peak of 1 (measured on 2048 points of the full series), so loudness holds across a morph.
fn normalised(mut frames: Vec<Vec<(f64, f64)>>) -> Vec<Vec<(f64, f64)>> {
    let tau = std::f64::consts::TAU;
    for f in frames.iter_mut() {
        let pk = (0..2048).map(|i| { let x = i as f64 / 2048.0;
            f.iter().enumerate().map(|(h, (a, b))| { let w = tau * (h + 1) as f64 * x; a * w.sin() + b * w.cos() }).sum::<f64>().abs() }).fold(0.0, f64::max);
        if pk > 1e-9 { for (a, b) in f.iter_mut() { *a /= pk; *b /= pk; } }
    }
    frames
}

static CACHE: Mutex<Option<HashMap<(String, u32), Arc<WaveTable>>>> = Mutex::new(None);

/// The table for a set name (or own frames), at `sr`, from the cache when it was built before.
pub fn table(name: &str, own_frames: &[Vec<f32>], sr: f32) -> Result<Arc<WaveTable>, String> {
    let key = if name == "own" { format!("own:{own_frames:?}") } else { name.to_string() };
    let mut c = CACHE.lock().unwrap();
    let m = c.get_or_insert_with(HashMap::new);
    if let Some(t) = m.get(&(key.clone(), sr.to_bits())) { return Ok(t.clone()); }
    let frames = if name == "own" {
        if own_frames.is_empty() { return table_of(key, vec![vec![(1.0, 0.0)]], sr, m); } // nothing drawn yet: a sine
        if own_frames.iter().any(|f| f.is_empty() || f.len() > H || f.iter().any(|a| !a.is_finite())) {
            return Err(format!("an own wave needs 1..{H} harmonic amplitudes per frame"));
        }
        own(own_frames)
    } else { recipe(name).ok_or_else(|| format!("no wavetable «{name}» (there are {})", NAMES.join(", ")))? };
    table_of(key, frames, sr, m)
}
fn table_of(key: String, frames: Vec<Vec<(f64, f64)>>, sr: f32, m: &mut HashMap<(String, u32), Arc<WaveTable>>) -> Result<Arc<WaveTable>, String> {
    let t = Arc::new(WaveTable::from_harmonics(&normalised(frames), sr));
    if m.len() >= 48 { m.clear(); } // a small cache: tables in use stay alive in their programs
    m.insert((key, sr.to_bits()), t.clone());
    Ok(t)
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn every_set_builds_morphs_and_stays_in_range() {
        for n in NAMES {
            let t = table(n, &[], 48000.0).unwrap(); assert_eq!(t.frames(), 5, "{n}");
            // every frame at the lowest level (all harmonics) peaks at 1: loudness holds across a morph
            for f in 0..5 { let pk = (0..4096).map(|i| t.read(f, 0, i as f64 / 4096.0).abs()).fold(0f32, f32::max); assert!(pk > 0.9 && pk < 1.1, "{n} frame {f}: peak {pk}"); }
            assert!(Arc::ptr_eq(&t, &table(n, &[], 48000.0).unwrap()), "{n}: cached");
        }
        assert!(table("nope", &[], 48000.0).is_err());
        let o = table("own", &[vec![1.0, 0.0, 0.33], vec![0.0, 1.0]], 48000.0).unwrap(); assert_eq!(o.frames(), 2);
        assert_eq!(table("own", &[], 48000.0).unwrap().frames(), 1, "nothing drawn: one sine frame");
        assert!(table("own", &[vec![]], 48000.0).is_err() && table("own", &[vec![f32::NAN]], 48000.0).is_err());
    }

    #[test]
    fn the_passport_lists_every_set_and_a_table_oscillator_morphs() {
        let pass: Vec<&str> = hs_model::passport::WAVE_SETS.iter().copied().filter(|n| *n != "own").collect();
        assert_eq!(pass, NAMES, "the passport's choices = the engine's sets");
        // one note at morph 0 and at morph 1 of «pwm»: the 50 % pulse has no 2nd harmonic, the 5 % one has
        let h2 = |morph: f32| {
            let t = hs_model::Timbre::from_json(&format!(r#"{{"format":"handsong/timbre-va","version":1,"id":"t.wt","osc":[{{"shape":"table","table":"pwm","morph":{morph},"level":0.5}}],
                "filters":[],"env":[{{"a":1,"d":50,"s":1,"r":20}}]}}"#)).unwrap();
            let mut e = crate::Engine::new(48000.0); let s = e.add_timbre(&t, 0).unwrap();
            let set = e.add_layer_set(&[crate::engine::LayerP { slot: s, ratio: 1.0, gain: 1.0, pan: 0.0 }]).unwrap();
            let (mut l, mut r) = (vec![0f32; 24000], vec![0f32; 24000]);
            e.process(&[crate::Event::at(0, crate::EventKind::NoteOn { id: 1, set, hz: 375.0, vel: 1.0 })], &mut l, &mut r);
            let sp = hs_dsp::fft::spectrum_db(&l[24000 - 16384..]); sp[(750.0 * 16384.0 / 48000.0f32).round() as usize]
        };
        assert!(h2(0.0) < -60.0 && h2(1.0) > -10.0, "2nd harmonic: square {} dB, thin pulse {} dB", h2(0.0), h2(1.0));
    }

}
