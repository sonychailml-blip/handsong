//! Band-limited reading of a sampled signal at any position (audio clips at another rate, PLAN §7.4): a windowed sinc
//! (Kaiser), its cutoff lowered to the output's Nyquist when reading faster than the source (no aliasing), tabled
//! finely and read with linear interpolation between table points. Stateless: each output sample is computed from the
//! source around its position, so a seek or a loop is exact. Written from the textbook method (Smith, «Digital Audio
//! Resampling»; the Kaiser window).
use crate::halfband::bessel_i0;

/// Zero crossings of the kernel on each side, at the kernel's own scale; its cutoff as a part of the lower Nyquist.
/// Sized by the Kaiser formula N ≈ (A − 7.95) / (14.36 Δf): flat to 20 kHz at 44.1 kHz (0.907 Nyquist) while the images,
/// from 24.1 kHz (1.093 Nyquist), fall under −90 dB: Δf = 0.093 of the rate, N ≈ 61 taps → 32 zero crossings a side.
const ZEROS: usize = 32;
const CUT: f64 = 1.0;
const PHASES: usize = 1024;
const BETA: f64 = 9.0;

#[derive(Clone, Debug)]
pub struct Sinc { half: usize, t: Vec<f32>, rate: f64 }

impl Sinc {
    /// A reader for `rate` source frames per output frame (source rate ÷ output rate).
    pub fn new(rate: f64) -> Sinc {
        let c = CUT * (1.0 / rate).min(1.0); // the cutoff in source Nyquists
        let half = (ZEROS as f64 / c).ceil() as usize;
        let n = half * PHASES;
        let t = (0..=n + 1).map(|j| {
            let x = j as f64 / PHASES as f64;
            if x >= half as f64 { return 0.0; }
            let s = if x == 0.0 { 1.0 } else { (std::f64::consts::PI * c * x).sin() / (std::f64::consts::PI * c * x) };
            (c * s * bessel_i0(BETA * (1.0 - (x / half as f64).powi(2)).max(0.0).sqrt()) / bessel_i0(BETA)) as f32
        }).collect();
        Sinc { half, t, rate }
    }
    pub fn rate(&self) -> f64 { self.rate }
    /// Taps on each side of a position (the cost of one read).
    pub fn half(&self) -> usize { self.half }
    #[inline] fn h(&self, x: f64) -> f32 {
        let a = x.abs() * PHASES as f64; let j = a as usize; if j >= self.t.len() - 1 { return 0.0; }
        let f = (a - j as f64) as f32; self.t[j] + (self.t[j + 1] - self.t[j]) * f
    }
    /// The signal `s` at position `p` (in its frames); outside it, silence.
    pub fn read(&self, s: &[f32], p: f64) -> f32 {
        let i = p.floor(); let f = p - i; let i = i as i64; let h = self.half as i64;
        let (lo, hi) = ((i - h + 1).max(0), (i + h).min(s.len() as i64 - 1));
        let mut acc = 0f32;
        for k in lo..=hi { acc += s[k as usize] * self.h((k - i) as f64 - f); }
        acc
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    fn sine(hz: f64, sr: f64, n: usize, a: f64) -> Vec<f32> { (0..n).map(|i| (a * (std::f64::consts::TAU * hz * i as f64 / sr).sin()) as f32).collect() }
    /// Read `src` (at `from` Hz) out at `to` Hz, `n` frames, starting a little in (away from the edges).
    fn convert(src: &[f32], from: f64, to: f64, n: usize, skip: usize) -> Vec<f32> {
        let k = Sinc::new(from / to); (0..n).map(|j| k.read(src, (j + skip) as f64 * from / to)).collect()
    }
    fn rms(x: &[f32]) -> f64 { (x.iter().map(|v| (*v as f64).powi(2)).sum::<f64>() / x.len() as f64).sqrt() }

    #[test]
    fn upsampling_44k1_to_48k_is_clean_and_flat() {
        for (hz, flat) in [(1000.0, 0.01), (10000.0, 0.02), (19000.0, 0.1)] {
            let src = sine(hz, 44100.0, 44100, 0.5);
            let out = convert(&src, 44100.0, 48000.0, 24000, 4000);
            let want: Vec<f32> = (0..24000).map(|j| (0.5 * (std::f64::consts::TAU * hz * (j + 4000) as f64 / 48000.0).sin()) as f32).collect();
            let err: Vec<f32> = out.iter().zip(&want).map(|(a, b)| a - b).collect();
            let gain_db = 20.0 * (rms(&out) / rms(&want)).log10();
            let err_db = 20.0 * (rms(&err) / rms(&want)).log10();
            assert!(gain_db.abs() < flat, "{hz} Hz: gain {gain_db:.3} dB");
            if hz < 15000.0 { assert!(err_db < -90.0, "{hz} Hz: error {err_db:.1} dB"); }
        }
    }

    #[test]
    fn downsampling_96k_to_48k_removes_what_cannot_be_kept() {
        // 30 kHz cannot exist at 48 kHz: it must vanish, not fold to 18 kHz
        let hi = convert(&sine(30000.0, 96000.0, 96000, 0.5), 96000.0, 48000.0, 20000, 2000);
        let db = 20.0 * (rms(&hi) / (0.5 / 2f64.sqrt())).log10();
        assert!(db < -85.0, "30 kHz leaks at {db:.1} dB");
        let ok = convert(&sine(10000.0, 96000.0, 96000, 0.5), 96000.0, 48000.0, 20000, 2000);
        let g = 20.0 * (rms(&ok) / (0.5 / 2f64.sqrt())).log10(); assert!(g.abs() < 0.02, "10 kHz: {g:.3} dB");
        // CONTROL: the same reader without the lowered cutoff (the upsampling kernel) lets the 30 kHz fold through
        let k = Sinc::new(1.0); let src = sine(30000.0, 96000.0, 96000, 0.5);
        let bad: Vec<f32> = (0..20000).map(|j| k.read(&src, (j + 2000) as f64 * 2.0)).collect();
        assert!(20.0 * (rms(&bad) / (0.5 / 2f64.sqrt())).log10() > -20.0);
    }

    #[test]
    fn reads_at_whole_positions_near_the_source_and_silence_outside() {
        let src = sine(500.0, 48000.0, 4800, 0.8); let k = Sinc::new(1.0);
        let worst = (100..4700).map(|i| (k.read(&src, i as f64) - src[i]).abs()).fold(0f32, f32::max);
        assert!(worst < 1e-3, "{worst}"); // a band-limited reading, not a copy (the window rolls off at Nyquist)
        assert_eq!(k.read(&src, -1000.0), 0.0); assert_eq!(k.read(&src, 10_000.0), 0.0);
    }
}
