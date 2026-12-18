//! Low-frequency oscillators, evaluated once per sub-block (bipolar -1..1). Sample-and-hold and smooth random are seeded.
use crate::noise::Rng;

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum LfoShape { Sine, Triangle, SawUp, SawDown, Square, SampleHold, SmoothRandom }

#[derive(Clone, Debug)]
pub struct Lfo { pub phase: f64, shape: LfoShape, rng: Rng, held: f32, from: f32, to: f32 }

impl Lfo {
    pub fn new(shape: LfoShape, seed: u64) -> Self { let mut rng = Rng::new(seed); let to = rng.bipolar(); Lfo { phase: 0.0, shape, rng, held: to, from: 0.0, to } }
    pub fn set_shape(&mut self, s: LfoShape) { self.shape = s; }
    pub fn reset(&mut self, phase: f64) { self.phase = phase.fract(); }
    #[inline]
    pub fn value(&self) -> f32 {
        let p = self.phase as f32;
        match self.shape {
            LfoShape::Sine => (std::f32::consts::TAU * p).sin(),
            LfoShape::Triangle => 1.0 - 4.0 * (p - 0.5).abs(),
            LfoShape::SawUp => 2.0 * p - 1.0,
            LfoShape::SawDown => 1.0 - 2.0 * p,
            LfoShape::Square => if p < 0.5 { 1.0 } else { -1.0 },
            LfoShape::SampleHold => self.held,
            LfoShape::SmoothRandom => { let t = p * p * (3.0 - 2.0 * p); self.from + (self.to - self.from) * t }
        }
    }
    /// Advance by `cycles` (rate × seconds).
    #[inline]
    pub fn advance(&mut self, cycles: f64) {
        self.phase += cycles;
        if self.phase >= 1.0 {
            self.phase = self.phase.fract();
            self.held = self.rng.bipolar();
            self.from = self.to; self.to = self.rng.bipolar();
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn triangle_spans_minus_one_to_one() {
        let mut l = Lfo::new(LfoShape::Triangle, 1);
        let (mut lo, mut hi) = (9f32, -9f32);
        for _ in 0..1000 { let v = l.value(); lo = lo.min(v); hi = hi.max(v); l.advance(0.001); }
        assert!((lo + 1.0).abs() < 0.01 && (hi - 1.0).abs() < 0.01, "{lo} {hi}");
    }
}

/// A sine/cosine pair advanced by rotation (two multiplies per output pair instead of a `sin` call);
/// renormalised on every `set_rate` and every `renorm` so the amplitude never drifts.
#[derive(Clone, Copy, Debug)]
pub struct Rotor { pub c: f32, pub s: f32, wc: f32, ws: f32 }
impl Rotor {
    pub fn new(phase: f32) -> Self { Rotor { c: (phase * std::f32::consts::TAU).cos(), s: (phase * std::f32::consts::TAU).sin(), wc: 1.0, ws: 0.0 } }
    pub fn set_rate(&mut self, hz: f32, sr: f32) { let w = std::f32::consts::TAU * hz / sr; self.wc = w.cos(); self.ws = w.sin(); self.renorm(); }
    #[inline] pub fn next(&mut self) { let c = self.c * self.wc - self.s * self.ws; self.s = self.s * self.wc + self.c * self.ws; self.c = c; }
    pub fn renorm(&mut self) { let m = 1.0 / (self.c * self.c + self.s * self.s).sqrt(); self.c *= m; self.s *= m; }
    /// sin(θ + φ) for a fixed offset given as (cos φ, sin φ).
    #[inline] pub fn sin_at(&self, off: (f32, f32)) -> f32 { self.s * off.0 + self.c * off.1 }
}

#[cfg(test)]
mod rotor_tests {
    use super::*;
    #[test]
    fn rotor_matches_sin_over_a_minute() {
        let sr = 48000.0; let mut r = Rotor::new(0.0); r.set_rate(0.7, sr);
        let off = ((0.3f32 * std::f32::consts::TAU).cos(), (0.3f32 * std::f32::consts::TAU).sin());
        let mut worst = 0f32;
        for i in 1..=(60 * 48000) { r.next(); if i % 32 == 0 { r.renorm(); }
            let want = (std::f64::consts::TAU * (0.7 * i as f64 / sr as f64 + 0.3)).sin() as f32; worst = worst.max((r.sin_at(off) - want).abs()); }
        assert!(worst < 2e-3, "rotor drift {worst}");
    }
}
