//! Limiter: drive in, a ceiling out; stereo-linked, instant attack (zero latency: a peak is caught on its own
//! sample), a hold, then an exponential release. Identity below the ceiling.
use super::{Effect, ParamInfo};
use hs_dsp::math::db_to_gain;

pub const P: &[ParamInfo] = &[
    ParamInfo { key: "drive", unit: "dB", min: 0.0, max: 24.0, def: 0.0 },
    ParamInfo { key: "ceiling", unit: "dB", min: -24.0, max: 0.0, def: -1.0 },
    ParamInfo { key: "release", unit: "ms", min: 10.0, max: 1000.0, def: 100.0 },
];

pub struct Limiter { sr: f32, drive: f32, ceil: f32, rel: f32, hold_n: u32, hold: u32, g: f32, pub reduction_db: f32 }
impl Limiter { pub fn new(sr: f32) -> Self { let mut x = Limiter { sr, drive: 1.0, ceil: 1.0, rel: 0.0, hold_n: (0.005 * sr) as u32, hold: 0, g: 1.0, reduction_db: 0.0 }; x.set_defaults(); x } }
impl Effect for Limiter {
    fn kind(&self) -> &'static str { "limiter" }
    fn params(&self) -> &'static [ParamInfo] { P }
    fn set(&mut self, i: usize, v: f32) { match i { 0 => self.drive = db_to_gain(v), 1 => self.ceil = db_to_gain(v), 2 => self.rel = (-1.0 / (v * 0.001 * self.sr)).exp(), _ => {} } }
    fn process(&mut self, l: &mut [f32], r: &mut [f32]) {
        let mut min_g = 1.0f32;
        for i in 0..l.len() {
            let (a, b) = (l[i] * self.drive, r[i] * self.drive);
            let peak = a.abs().max(b.abs());
            if peak * self.g > self.ceil { self.g = self.ceil / peak; self.hold = self.hold_n; }
            else if self.hold > 0 { self.hold -= 1; }
            else { self.g = 1.0 - (1.0 - self.g) * self.rel; }
            min_g = min_g.min(self.g);
            l[i] = a * self.g; r[i] = b * self.g;
        }
        self.reduction_db = -20.0 * min_g.log10();
    }
    fn reset(&mut self) { self.g = 1.0; self.hold = 0; }
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn never_over_the_ceiling_and_identity_below() {
        let sr = 48000.0; let mut x = Limiter::new(sr); x.set_key("ceiling", -6.0); x.set_key("drive", 12.0);
        let mut l: Vec<f32> = (0..9600).map(|i| (i as f32 * 0.03).sin()).collect(); let mut r = l.clone();
        x.process(&mut l, &mut r); let c = db_to_gain(-6.0);
        assert!(l.iter().all(|v| v.abs() <= c + 1e-6)); assert!(x.reduction_db > 6.0);
        let mut y = Limiter::new(sr); let src: Vec<f32> = (0..4800).map(|i| 0.3 * (i as f32 * 0.03).sin()).collect();
        let (mut l, mut r) = (src.clone(), src.clone()); y.process(&mut l, &mut r);
        assert!(l.iter().zip(&src).all(|(a, b)| a == b), "below the ceiling: untouched");
    }
}
