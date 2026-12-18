//! Zero-delay-feedback filters (topology-preserving transform; Zavalishin, «The Art of VA Filter Design»;
//! the state-variable form after A. Simper's published technical paper). Coefficients ramp per sample inside
//! a sub-block, so cutoff and resonance can move fast without zipper noise.
use crate::math::fast_tanh;

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum SvfMode { Lp, Bp, Hp, Notch, Peak, Ap }

/// Prewarped integrator gain for a cutoff (clamped below Nyquist).
#[inline]
pub fn g_of(hz: f32, sr: f32) -> f32 {
    let f = (hz / sr).clamp(1e-5, 0.4999);
    (std::f32::consts::PI * f).tan()
}

#[derive(Clone, Copy, Debug, Default)]
pub struct Svf { ic1: f32, ic2: f32 }

impl Svf {
    pub fn reset(&mut self) { self.ic1 = 0.0; self.ic2 = 0.0; }
    /// One sample. `g` from `g_of`, `k` = 1/Q (2 = no resonance, → 0 = self-oscillation).
    #[inline]
    pub fn tick(&mut self, x: f32, g: f32, k: f32, mode: SvfMode) -> f32 {
        let a1 = 1.0 / (1.0 + g * (g + k));
        let a2 = g * a1; let a3 = g * a2;
        let v3 = x - self.ic2;
        let v1 = a1 * self.ic1 + a2 * v3;
        let v2 = self.ic2 + a2 * self.ic1 + a3 * v3;
        self.ic1 = 2.0 * v1 - self.ic1; self.ic2 = 2.0 * v2 - self.ic2;
        match mode {
            SvfMode::Lp => v2,
            SvfMode::Bp => v1,
            SvfMode::Hp => x - k * v1 - v2,
            SvfMode::Notch => x - k * v1,
            SvfMode::Peak => 2.0 * v2 - x + k * v1,
            SvfMode::Ap => x - 2.0 * k * v1,
        }
    }
    /// Process a buffer in place with g and k ramped from (g0, k0) to (g1, k1).
    pub fn run(&mut self, buf: &mut [f32], g0: f32, g1: f32, k0: f32, k1: f32, mode: SvfMode) {
        let n = buf.len() as f32; let (dg, dk) = ((g1 - g0) / n, (k1 - k0) / n);
        let (mut g, mut k) = (g0, k0);
        for x in buf.iter_mut() { *x = self.tick(*x, g, k, mode); g += dg; k += dk; }
    }
}

/// Resonance 0..1 → SVF damping k (Q from 0.5 to about 25).
#[inline] pub fn svf_k(reso: f32) -> f32 { 2.0 * (1.0 - reso.clamp(0.0, 1.0) * 0.98) }

/// A four-pole transistor-ladder lowpass: four TPT one-poles, the feedback solved without delay, with the input
/// stage saturated (tanh) — the published «cheap» nonlinear ZDF ladder. Resonance 1.0 self-oscillates.
#[derive(Clone, Copy, Debug, Default)]
pub struct Ladder { s: [f32; 4] }

impl Ladder {
    pub fn reset(&mut self) { self.s = [0.0; 4]; }
    #[inline]
    pub fn tick(&mut self, x: f32, g: f32, k: f32, drive: f32) -> f32 {
        let gg = g / (1.0 + g); let inv = 1.0 / (1.0 + g);
        let (g2, g3) = (gg * gg, gg * gg * gg); let g4 = g2 * g2;
        let sigma = (g3 * self.s[0] + g2 * self.s[1] + gg * self.s[2] + self.s[3]) * inv;
        let xin = x * drive;
        let y_lin = (g4 * xin + sigma) / (1.0 + k * g4);
        let mut u = fast_tanh(xin - k * y_lin);
        for s in self.s.iter_mut() {
            let v = (u - *s) * gg; let y = v + *s; *s = y + v; u = y;
        }
        u * (1.0 + 0.5 * k) / drive.max(1.0)
    }
    pub fn run(&mut self, buf: &mut [f32], g0: f32, g1: f32, k0: f32, k1: f32, drive: f32) {
        let n = buf.len() as f32; let (dg, dk) = ((g1 - g0) / n, (k1 - k0) / n);
        let (mut g, mut k) = (g0, k0);
        for x in buf.iter_mut() { *x = self.tick(*x, g, k, drive); g += dg; k += dk; }
    }
}

/// Resonance 0..1 → ladder feedback (4 = the edge of self-oscillation).
#[inline] pub fn ladder_k(reso: f32) -> f32 { 4.0 * reso.clamp(0.0, 1.05) }

#[cfg(test)]
mod tests {
    use super::*;
    // the test sine is made in f64: an f32 phase of thousands of radians jitters and floods the stopband
    fn sine_gain(_f: impl Fn(f32) -> f32, mut st: impl FnMut(f32) -> f32, hz: f32, sr: f32) -> f32 {
        let n = (sr as usize) / 2; let mut peak = 0f32;
        for i in 0..n { let x = (std::f64::consts::TAU * hz as f64 * i as f64 / sr as f64).sin() as f32; let y = st(x); if i > n / 2 { peak = peak.max(y.abs()); } }
        peak
    }
    #[test]
    fn svf_lowpass_is_minus_3db_at_cutoff_with_q_half_sqrt2() {
        let sr = 48000.0; let fc = 1000.0;
        let mut f = Svf::default(); let g = g_of(fc, sr); let k = std::f32::consts::SQRT_2; // Butterworth
        let gain = sine_gain(|x| x, |x| f.tick(x, g, k, SvfMode::Lp), fc, sr);
        let db = 20.0 * gain.log10();
        assert!((db + 3.0103).abs() < 0.05, "Butterworth SVF at cutoff: {db} dB");
    }
    #[test]
    fn svf_highpass_rejects_low_band() {
        let sr = 48000.0; let mut f = Svf::default(); let g = g_of(2000.0, sr); let k = 1.414;
        let gain = sine_gain(|x| x, |x| f.tick(x, g, k, SvfMode::Hp), 100.0, sr);
        assert!(20.0 * gain.log10() < -50.0);
    }
    #[test]
    fn ladder_matches_the_four_pole_prototype() {
        // |H| of four bilinear one-poles: 1 / |1 + j tan(pi f / sr) / g|^4, checked from an octave below to three above
        let sr = 96000.0; let fc = 500.0; let g = g_of(fc, sr);
        for hz in [250.0f32, 500.0, 1000.0, 2000.0, 4000.0] {
            let mut a = Ladder::default();
            let got = 20.0 * sine_gain(|x| x, |x| a.tick(x * 0.01, g, 0.0, 1.0) * 100.0, hz, sr).log10();
            let w = (std::f32::consts::PI * hz / sr).tan() / g;
            let want = -40.0 * (1.0 + w * w).log10();
            assert!((got - want).abs() < 0.3, "ladder at {hz} Hz: {got:.2} dB, prototype {want:.2} dB");
        }
    }
    #[test]
    fn ladder_stays_bounded_at_full_resonance() {
        let sr = 48000.0; let mut l = Ladder::default(); let g = g_of(2000.0, sr);
        let mut peak = 0f32;
        for i in 0..sr as usize { let x = if i < 10 { 1.0 } else { 0.0 }; let y = l.tick(x, g, ladder_k(1.05), 2.0); assert!(y.is_finite()); peak = peak.max(y.abs()); }
        assert!(peak < 4.0, "self-oscillation peak {peak}");
    }
}
