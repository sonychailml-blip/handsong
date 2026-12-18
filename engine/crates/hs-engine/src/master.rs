//! The master's safety stage, always on: NaN/Inf guard, DC blocker, and a stereo-linked peak limiter with
//! instant attack, 40 ms hold and 150 ms release (zero added latency; identity below the ceiling).
pub struct Master {
    pub ceiling: f32,
    pub gain: f32,
    g: f32,
    hold: u32,
    hold_n: u32,
    rel: f32,
    dc: [(f32, f32); 2],
    dc_r: f32,
    pub reduction_db: f32,
    pub faults: u32,
}

impl Master {
    pub fn new(sr: f32) -> Self {
        Master { ceiling: 10f32.powf(-1.0 / 20.0), gain: 1.0, g: 1.0, hold: 0, hold_n: (0.040 * sr) as u32,
                 rel: (-1.0 / (0.150 * sr)).exp(), dc: [(0.0, 0.0); 2], dc_r: 1.0 - std::f32::consts::TAU * 5.0 / sr, reduction_db: 0.0, faults: 0 }
    }
    pub fn process(&mut self, l: &mut [f32], r: &mut [f32]) {
        if l.iter().chain(r.iter()).any(|v| !v.is_finite()) {
            l.iter_mut().for_each(|v| *v = 0.0); r.iter_mut().for_each(|v| *v = 0.0);
            self.dc = [(0.0, 0.0); 2]; self.faults += 1; return;
        }
        let mut min_g = 1.0f32;
        for i in 0..l.len() {
            let mut x = [l[i] * self.gain, r[i] * self.gain];
            for c in 0..2 { let (px, py) = self.dc[c]; let y = x[c] - px + self.dc_r * py; self.dc[c] = (x[c], y); x[c] = y; }
            let peak = x[0].abs().max(x[1].abs());
            if peak * self.g > self.ceiling { self.g = self.ceiling / peak; self.hold = self.hold_n; }
            else if self.hold > 0 { self.hold -= 1; }
            else { self.g = 1.0 - (1.0 - self.g) * self.rel; }
            min_g = min_g.min(self.g);
            l[i] = x[0] * self.g; r[i] = x[1] * self.g;
        }
        self.reduction_db = -20.0 * min_g.log10();
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn never_exceeds_the_ceiling_and_is_identity_below() {
        let mut m = Master::new(48000.0);
        let mut l: Vec<f32> = (0..4800).map(|i| 3.0 * (i as f32 * 0.05).sin()).collect(); let mut r = l.clone();
        m.process(&mut l, &mut r);
        assert!(l.iter().all(|v| v.abs() <= m.ceiling + 1e-6));
        let mut m = Master::new(48000.0);
        let src: Vec<f32> = (0..48000).map(|i| 0.5 * (i as f32 * 0.05).sin()).collect();
        let (mut l, mut r) = (src.clone(), src.clone()); m.process(&mut l, &mut r);
        // after the DC blocker settles the output follows the input closely (the 5 Hz high-pass only)
        let err = (24000..48000).map(|i| (l[i] - src[i]).abs()).fold(0f32, f32::max);
        assert!(err < 0.01, "below the ceiling the master changed the signal by {err}");
    }
    #[test]
    fn a_nan_is_silenced_and_counted() {
        let mut m = Master::new(48000.0); let mut l = vec![0.1, f32::NAN, 0.1]; let mut r = vec![0.0; 3];
        m.process(&mut l, &mut r); assert_eq!(m.faults, 1); assert!(l.iter().all(|v| *v == 0.0));
    }
}
