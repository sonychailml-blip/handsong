//! A fractional delay line (Hermite read), allocated once; the base of delays, chorus, flanger and reverbs.
pub struct DelayLine { buf: Vec<f32>, mask: usize, w: usize }

impl DelayLine {
    /// Room for at least `max_samples` of delay.
    pub fn new(max_samples: usize) -> Self { let n = (max_samples + 4).next_power_of_two(); DelayLine { buf: vec![0.0; n], mask: n - 1, w: 0 } }
    pub fn clear(&mut self) { self.buf.iter_mut().for_each(|v| *v = 0.0); }
    #[inline] pub fn push(&mut self, x: f32) { self.w = (self.w + 1) & self.mask; self.buf[self.w] = x; }
    /// Integer delay (0 = the sample just pushed).
    #[inline] pub fn tap(&self, d: usize) -> f32 { self.buf[(self.w.wrapping_sub(d)) & self.mask] }
    /// Fractional delay ≥ 1 sample, 4-point Hermite.
    #[inline]
    pub fn read(&self, d: f32) -> f32 {
        let d = d.max(1.0);
        let i = d as usize; let t = d - i as f32;
        let (xm1, x0, x1, x2) = (self.tap(i - 1), self.tap(i), self.tap(i + 1), self.tap(i + 2));
        let c1 = 0.5 * (x1 - xm1);
        let c2 = xm1 - 2.5 * x0 + 2.0 * x1 - 0.5 * x2;
        let c3 = 0.5 * (x2 - xm1) + 1.5 * (x0 - x1);
        ((c3 * t + c2) * t + c1) * t + x0
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn integer_reads_are_exact() {
        let mut d = DelayLine::new(100);
        for i in 0..50 { d.push(i as f32); }
        assert_eq!(d.tap(0), 49.0); assert_eq!(d.tap(10), 39.0);
        assert!((d.read(10.0) - 39.0).abs() < 1e-6 && (d.read(10.5) - 38.5).abs() < 1e-5);
    }
}
