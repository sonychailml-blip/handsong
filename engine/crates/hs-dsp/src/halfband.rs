//! 2× oversampling by a half-band FIR (windowed sinc, Kaiser window): up and down, for nonlinear stages.
fn bessel_i0(x: f64) -> f64 { let mut s = 1.0; let mut t = 1.0; for k in 1..50 { t *= (x / (2.0 * k as f64)).powi(2); s += t; } s }

/// Half-band low-pass taps (odd length, centre 0.5, every second tap zero).
pub fn design(taps: usize, beta: f64) -> Vec<f32> {
    let c = (taps - 1) as f64 / 2.0;
    (0..taps).map(|i| {
        let m = i as f64 - c;
        let sinc = if m == 0.0 { 0.5 } else { (std::f64::consts::PI * m / 2.0).sin() / (std::f64::consts::PI * m) };
        let w = bessel_i0(beta * (1.0 - (m / c).powi(2)).max(0.0).sqrt()) / bessel_i0(beta);
        (sinc * w) as f32
    }).collect()
}

/// A newest-first window of the last 32 values over a doubled ring (one contiguous slice, no modulo).
#[derive(Clone)]
struct Win { h: [f32; 64], p: usize }
impl Win {
    fn new() -> Self { Win { h: [0.0; 64], p: 0 } }
    #[inline] fn push(&mut self, x: f32) { self.p = if self.p == 0 { 31 } else { self.p - 1 }; self.h[self.p] = x; self.h[self.p + 32] = x; }
    #[inline] fn s(&self) -> &[f32] { &self.h[self.p..self.p + 32] }
    #[inline] fn back(&self, k: usize) -> f32 { self.h[self.p + k] }
}
#[inline] fn dot(a: &[f32], b: &[f32; 32]) -> f32 {
    let mut acc = [0f32; 8]; // eight lanes so the compiler vectorises
    for k in 0..4 { for j in 0..8 { acc[j] += a[k * 8 + j] * b[k * 8 + j]; } }
    acc.iter().sum()
}

/// Up- and down-sampler pair (one per channel), polyphase: of the 63 taps only the 32 even ones and the centre
/// are non-zero, so each phase costs 32 multiplies or one.
#[derive(Clone)]
pub struct Os2 { c: [f32; 32], centre: f32, up: Win, de: Win, dodd: Win }

impl Os2 {
    pub fn new() -> Self {
        let h = design(63, 9.0); let mut c = [0f32; 32];
        for k in 0..32 { c[k] = h[2 * k]; }
        Os2 { c, centre: h[31], up: Win::new(), de: Win::new(), dodd: Win::new() }
    }
    /// Latency of up + down, in base-rate samples.
    pub fn latency(&self) -> f32 { 31.0 }
    /// One base-rate sample in → two oversampled samples out.
    #[inline]
    pub fn up(&mut self, x: f32) -> [f32; 2] {
        self.up.push(x * 2.0);
        [dot(self.up.s(), &self.c), self.centre * self.up.back(15)]
    }
    /// Two oversampled samples in → one base-rate sample out.
    #[inline]
    pub fn down(&mut self, x: [f32; 2]) -> f32 {
        self.de.push(x[0]);
        let y = dot(self.de.s(), &self.c) + self.centre * self.dodd.back(15); // the odd stream's sample 16 pairs back
        self.dodd.push(x[1]); y
    }
}

impl Default for Os2 { fn default() -> Self { Self::new() } }

#[cfg(test)]
mod tests {
    use super::*;
    use crate::fft::spectrum_db;
    #[test]
    fn upsampling_rejects_the_image() {
        // a 10 kHz sine at 48 kHz, upsampled to 96 kHz: the image at 38 kHz must sit below -90 dB
        let mut os = Os2::new(); let n = 1 << 14; let mut y = Vec::with_capacity(2 * n);
        for i in 0..n { let x = (std::f64::consts::TAU * 10000.0 * i as f64 / 48000.0).sin() as f32; y.extend_from_slice(&os.up(x)); }
        let s = spectrum_db(&y[1000..1000 + (1 << 14)]);
        let bin = 96000.0 / (1 << 14) as f64; let k = (38000.0 / bin) as usize;
        let img = s[k - 8..k + 8].iter().cloned().fold(-400.0, f64::max);
        assert!(img < -90.0, "image {img:.1} dB");
    }
    #[test]
    fn round_trip_is_transparent_in_band() {
        let mut os = Os2::new(); let lat = os.latency().round() as usize; let n = 4000; let mut out = vec![0f32; n];
        let x: Vec<f32> = (0..n).map(|i| (std::f64::consts::TAU * 3000.0 * i as f64 / 48000.0).sin() as f32).collect();
        for i in 0..n { let u = os.up(x[i]); out[i] = os.down(u); }
        let mut err = 0f32; for i in 500..n { err = err.max((out[i] - x[i - lat]).abs()); }
        assert!(err < 1e-3, "round trip error {err} (latency {lat})");
    }
}
