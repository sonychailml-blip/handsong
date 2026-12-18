//! Parameter smoothing: a linear ramp per sub-block (no zipper noise, exact arrival).
#[derive(Clone, Copy, Debug)]
pub struct Ramp { pub cur: f32, step: f32, left: u32 }

impl Ramp {
    pub fn new(v: f32) -> Self { Ramp { cur: v, step: 0.0, left: 0 } }
    /// Go to `target` over `n` samples (n = 0 jumps).
    pub fn to(&mut self, target: f32, n: u32) {
        if n == 0 { self.cur = target; self.left = 0; self.step = 0.0; return; }
        self.step = (target - self.cur) / n as f32; self.left = n;
    }
    #[inline] pub fn next(&mut self) -> f32 {
        if self.left > 0 { self.cur += self.step; self.left -= 1; }
        self.cur
    }
    pub fn moving(&self) -> bool { self.left > 0 }
}

/// One-pole lowpass smoother for continuous controls (hand data, knobs), time constant in seconds.
#[derive(Clone, Copy, Debug)]
pub struct OnePole { pub y: f32, a: f32 }
impl OnePole {
    pub fn new(v: f32, tau_s: f32, sr: f32) -> Self { let mut s = OnePole { y: v, a: 0.0 }; s.set_tau(tau_s, sr); s }
    pub fn set_tau(&mut self, tau_s: f32, sr: f32) { self.a = if tau_s <= 0.0 { 1.0 } else { 1.0 - (-1.0 / (tau_s * sr)).exp() }; }
    #[inline] pub fn next(&mut self, x: f32) -> f32 { self.y += self.a * (x - self.y); self.y }
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn ramp_arrives_exactly() {
        let mut r = Ramp::new(0.0); r.to(1.0, 32);
        let mut last = 0.0; for _ in 0..32 { last = r.next(); }
        assert!((last - 1.0).abs() < 1e-6 && !r.moving());
    }
}
