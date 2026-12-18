//! Loudness and true peak of a stereo render, from the published standards: ITU-R BS.1770-4 (K-weighting, 400 ms
//! blocks overlapping by 75 %, the absolute gate at −70 LUFS and the relative gate 10 LU under the ungated mean) and
//! EBU R 128 / Tech 3341 (momentary 400 ms, short-term 3 s). The K filters are built for any rate from their analog
//! parameters (the two biquads the standard tabulates at 48 kHz come out of the same formulas — tested). True peak:
//! the signal upsampled 4× (two half-band stages), the largest magnitude.
use hs_dsp::halfband::{Os2, OsLong};

#[derive(Clone, Copy, Debug, PartialEq)]
struct Bq { b: [f64; 3], a: [f64; 2] }

/// The two K-weighting stages at `sr`: a high shelf (+4 dB above ≈ 1.7 kHz) and a high-pass (≈ 38 Hz).
fn k_filters(sr: f64) -> [Bq; 2] {
    let (f0, g, q) = (1681.974450955533, 3.999843853973347, 0.7071752369554196);
    let k = (std::f64::consts::PI * f0 / sr).tan(); let vh = 10f64.powf(g / 20.0); let vb = vh.powf(0.4996667741545416);
    let a0 = 1.0 + k / q + k * k;
    let shelf = Bq { b: [(vh + vb * k / q + k * k) / a0, 2.0 * (k * k - vh) / a0, (vh - vb * k / q + k * k) / a0], a: [2.0 * (k * k - 1.0) / a0, (1.0 - k / q + k * k) / a0] };
    let (f0, q) = (38.13547087602444, 0.5003270373238773);
    let k = (std::f64::consts::PI * f0 / sr).tan(); let a0 = 1.0 + k / q + k * k;
    let hp = Bq { b: [1.0, -2.0, 1.0], a: [2.0 * (k * k - 1.0) / a0, (1.0 - k / q + k * k) / a0] };
    [shelf, hp]
}

fn kweight(x: &[f32], sr: f64) -> Vec<f64> {
    let f = k_filters(sr); let mut y: Vec<f64> = x.iter().map(|v| *v as f64).collect();
    for q in f {
        let (mut x1, mut x2, mut y1, mut y2) = (0.0, 0.0, 0.0, 0.0);
        for v in y.iter_mut() {
            let x0 = *v; let o = q.b[0] * x0 + q.b[1] * x1 + q.b[2] * x2 - q.a[0] * y1 - q.a[1] * y2;
            x2 = x1; x1 = x0; y2 = y1; y1 = o; *v = o;
        }
    }
    y
}

#[derive(Clone, Copy, Debug)]
pub struct Loudness {
    /// Integrated loudness (gated), LUFS; −inf when nothing passes the gate.
    pub integrated: f64,
    /// The loudest 400 ms and 3 s windows (EBU momentary and short-term maxima), LUFS.
    pub momentary_max: f64,
    pub short_max: f64,
    /// The largest sample, dBFS, and the true peak (4× upsampled), dBTP.
    pub sample_peak: f64,
    pub true_peak: f64,
}

fn lufs(ms: f64) -> f64 { if ms > 0.0 { -0.691 + 10.0 * ms.log10() } else { f64::NEG_INFINITY } }

/// Measure a stereo signal at rate `sr`.
pub fn measure(l: &[f32], r: &[f32], sr: f64) -> Loudness {
    let (kl, kr) = (kweight(l, sr), kweight(r, sr));
    let n = kl.len();
    // per 100 ms step: the K-weighted power summed over both channels
    let step = (sr * 0.1).round() as usize;
    let steps = n / step.max(1);
    let p: Vec<f64> = (0..steps).map(|i| (i * step..(i + 1) * step).map(|j| kl[j] * kl[j] + kr[j] * kr[j]).sum::<f64>()).collect();
    let win = |w: usize| -> Vec<f64> { if steps < w { return vec![]; } (0..=steps - w).map(|i| p[i..i + w].iter().sum::<f64>() / (w * step) as f64).collect() };
    let blocks = win(4);
    let short = win(30);
    let abs: Vec<f64> = blocks.iter().copied().filter(|&z| lufs(z) > -70.0).collect();
    let integrated = if abs.is_empty() { f64::NEG_INFINITY } else {
        let rel = lufs(abs.iter().sum::<f64>() / abs.len() as f64) - 10.0;
        let kept: Vec<f64> = abs.iter().copied().filter(|&z| lufs(z) > rel).collect();
        if kept.is_empty() { f64::NEG_INFINITY } else { lufs(kept.iter().sum::<f64>() / kept.len() as f64) }
    };
    let mx = |v: &[f64]| v.iter().copied().map(lufs).fold(f64::NEG_INFINITY, f64::max);
    let sp = l.iter().chain(r.iter()).fold(0f32, |m, v| m.max(v.abs()));
    Loudness { integrated, momentary_max: mx(&blocks), short_max: mx(&short), sample_peak: db(sp as f64), true_peak: db(true_peak(l).max(true_peak(r))) }
}

fn db(x: f64) -> f64 { if x > 0.0 { 20.0 * x.log10() } else { f64::NEG_INFINITY } }

/// The largest magnitude of `x` upsampled 4× (a 127-tap then a 63-tap half-band stage).
pub fn true_peak(x: &[f32]) -> f64 {
    let (mut a, mut b) = (OsLong::new(), Os2::new()); let mut m = 0f32;
    for &v in x.iter().chain(std::iter::repeat(&0.0).take(64)) {
        for u in a.up(v) { for w in b.up(u) { m = m.max(w.abs()); } }
    }
    m as f64
}

#[cfg(test)]
mod tests {
    use super::*;
    fn sine(hz: f64, dbfs: f64, secs: f64, sr: f64, phase: f64) -> Vec<f32> {
        let a = 10f64.powf(dbfs / 20.0); (0..(secs * sr) as usize).map(|i| (a * (std::f64::consts::TAU * hz * i as f64 / sr + phase).sin()) as f32).collect()
    }
    fn cat(parts: &[(f64, f64)], sr: f64) -> Vec<f32> { parts.iter().flat_map(|&(d, s)| sine(1000.0, d, s, sr, 0.0)).collect() }

    #[test]
    fn the_k_filters_are_the_standards_own_at_48k() {
        let [s, h] = k_filters(48000.0);
        // ITU-R BS.1770-4, tables 1 and 2
        let want_s = Bq { b: [1.53512485958697, -2.69169618940638, 1.19839281085285], a: [-1.69065929318241, 0.73248077421585] };
        let want_h = Bq { b: [1.0, -2.0, 1.0], a: [-1.99004745483398, 0.99007225036621] };
        for i in 0..3 { assert!((s.b[i] - want_s.b[i]).abs() < 1e-8, "shelf b{i}"); assert!((h.b[i] - want_h.b[i]).abs() < 1e-8); }
        for i in 0..2 { assert!((s.a[i] - want_s.a[i]).abs() < 1e-8, "shelf a{i}"); assert!((h.a[i] - want_h.a[i]).abs() < 1e-8, "hp a{i}"); }
    }

    #[test]
    fn the_ebu_tech_3341_cases_read_right_at_48k_and_44k1() {
        for sr in [48000.0, 44100.0] {
            // case 1 and 2: stereo 1 kHz at −23 and −33 dBFS, 20 s
            for d in [-23.0, -33.0] {
                let x = sine(1000.0, d, 20.0, sr, 0.0); let m = measure(&x, &x, sr);
                assert!((m.integrated - d).abs() < 0.1, "{sr}: {d} dBFS reads {:.2}", m.integrated);
                assert!((m.momentary_max - d).abs() < 0.1 && (m.short_max - d).abs() < 0.1);
            }
            // case 3: −36, −23, −36 dBFS (10, 60, 10 s): the quiet parts fall under the relative gate
            let x = cat(&[(-36.0, 10.0), (-23.0, 60.0), (-36.0, 10.0)], sr); let m = measure(&x, &x, sr);
            assert!((m.integrated + 23.0).abs() < 0.1, "{sr}: case 3 reads {:.2}", m.integrated);
            // case 4: −72, −36, −23, −36, −72: the −72 parts fall under the absolute gate
            let x = cat(&[(-72.0, 10.0), (-36.0, 10.0), (-23.0, 60.0), (-36.0, 10.0), (-72.0, 10.0)], sr); let m = measure(&x, &x, sr);
            assert!((m.integrated + 23.0).abs() < 0.1, "{sr}: case 4 reads {:.2}", m.integrated);
            // CONTROL: without the gates case 4 reads well under −23
            let k: Vec<f64> = kweight(&x, sr); let ms = 2.0 * k.iter().map(|v| v * v).sum::<f64>() / k.len() as f64;
            assert!(lufs(ms) < -24.0, "ungated {:.2}", lufs(ms));
        }
        // silence: nothing passes the gate
        let z = vec![0f32; 48000 * 3]; assert_eq!(measure(&z, &z, 48000.0).integrated, f64::NEG_INFINITY);
    }

    #[test]
    fn the_true_peak_finds_what_the_samples_miss() {
        // 12 kHz at 48 kHz, phase 45°: every sample is at ±0.707 (−3.01 dBFS), the wave itself reaches 1.0
        let x = sine(12000.0, 0.0, 1.0, 48000.0, std::f64::consts::FRAC_PI_4);
        let m = measure(&x, &x, 48000.0);
        assert!((m.sample_peak + 3.01).abs() < 0.01, "sample peak {:.3}", m.sample_peak);
        assert!(m.true_peak.abs() < 0.1, "true peak {:.3}", m.true_peak);
        // a low tone: both agree
        let y = sine(500.0, -6.0, 1.0, 48000.0, 0.3); let m = measure(&y, &y, 48000.0);
        assert!((m.true_peak - m.sample_peak).abs() < 0.05 && (m.true_peak + 6.0).abs() < 0.05);
    }
}
