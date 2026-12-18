//! Compressor: feed-forward, stereo-linked peak/RMS detector in the log domain (Giannoulis, Massberg & Reiss 2012:
//! soft knee, smooth branching attack/release), makeup, dry/wet for parallel compression. No lookahead (no latency).
use super::{dry_wet, Effect, ParamInfo};
use hs_dsp::math::{db_to_gain, gain_to_db};

pub const P: &[ParamInfo] = &[
    ParamInfo { key: "threshold", unit: "dB", min: -60.0, max: 0.0, def: -18.0 },
    ParamInfo { key: "ratio", unit: "", min: 1.0, max: 20.0, def: 4.0 },
    ParamInfo { key: "knee", unit: "dB", min: 0.0, max: 24.0, def: 6.0 },
    ParamInfo { key: "attack", unit: "ms", min: 0.1, max: 200.0, def: 10.0 },
    ParamInfo { key: "release", unit: "ms", min: 5.0, max: 2000.0, def: 120.0 },
    ParamInfo { key: "makeup", unit: "dB", min: 0.0, max: 30.0, def: 0.0 },
    ParamInfo { key: "rms", unit: "", min: 0.0, max: 1.0, def: 0.0 },
    ParamInfo { key: "mix", unit: "", min: 0.0, max: 1.0, def: 1.0 },
];

pub struct Compressor { sr: f32, th: f32, ratio: f32, knee: f32, at: f32, rt: f32, make: f32, rms: f32, mix: f32, y: f32, ms: f32, pub reduction_db: f32 }

impl Compressor {
    pub fn new(sr: f32) -> Self { let mut c = Compressor { sr, th: -18.0, ratio: 4.0, knee: 6.0, at: 0.0, rt: 0.0, make: 1.0, rms: 0.0, mix: 1.0, y: 0.0, ms: 0.0, reduction_db: 0.0 }; c.set(3, 10.0); c.set(4, 120.0); c }
    /// Static curve: gain reduction in dB (≥ 0) for an input level in dB.
    pub fn curve(&self, x: f32) -> f32 {
        let (t, w, s) = (self.th, self.knee, 1.0 - 1.0 / self.ratio);
        let o = x - t;
        if 2.0 * o < -w { 0.0 } else if 2.0 * o > w { o * s } else { s * (o + w * 0.5).powi(2) / (2.0 * w.max(1e-6)) }
    }
}

impl Effect for Compressor {
    fn kind(&self) -> &'static str { "compressor" }
    fn params(&self) -> &'static [ParamInfo] { P }
    fn set(&mut self, i: usize, v: f32) {
        let co = |ms: f32, sr: f32| (-1.0 / (ms * 0.001 * sr)).exp();
        match i { 0 => self.th = v, 1 => self.ratio = v, 2 => self.knee = v, 3 => self.at = co(v, self.sr), 4 => self.rt = co(v, self.sr),
                  5 => self.make = db_to_gain(v), 6 => self.rms = v, 7 => self.mix = v, _ => {} }
    }
    fn process(&mut self, l: &mut [f32], r: &mut [f32]) { self.run(l, r, None); }
    fn keyed(&self) -> bool { true }
    fn process_key(&mut self, l: &mut [f32], r: &mut [f32], kl: &[f32], kr: &[f32]) { self.run(l, r, Some((kl, kr))); }
    fn reset(&mut self) { self.y = 0.0; self.ms = 0.0; }
}

impl Compressor {
    /// The detector listens to `key` when given (a side-chain: ducking), else to the signal itself.
    fn run(&mut self, l: &mut [f32], r: &mut [f32], key: Option<(&[f32], &[f32])>) {
        let (dg, wg) = dry_wet(self.mix); let a_ms = (-1.0 / (0.01 * self.sr)).exp();
        for i in 0..l.len() {
            let pk = match key { Some((kl, kr)) => kl[i].abs().max(kr[i].abs()), None => l[i].abs().max(r[i].abs()) };
            self.ms = a_ms * self.ms + (1.0 - a_ms) * pk * pk;
            let det = pk * (1.0 - self.rms) + self.ms.sqrt() * std::f32::consts::SQRT_2 * self.rms;
            let gr = self.curve(gain_to_db(det));
            let c = if gr > self.y { self.at } else { self.rt };
            self.y = c * self.y + (1.0 - c) * gr;
            let g = db_to_gain(-self.y) * self.make;
            l[i] = l[i] * dg + l[i] * g * wg; r[i] = r[i] * dg + r[i] * g * wg;
        }
        self.reduction_db = self.y;
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn steady_tone_settles_on_the_static_curve() {
        let sr = 48000.0; let mut c = Compressor::new(sr); c.set_key("knee", 0.0); c.set_key("threshold", -20.0); c.set_key("ratio", 4.0);
        let n = 48000; let (mut l, mut r): (Vec<f32>, Vec<f32>) = (vec![0.5; n], vec![0.5; n]); // −6.02 dB DC level
        c.process(&mut l, &mut r);
        let expect = db_to_gain(-(-6.02 + 20.0) * 0.75) * 0.5;
        assert!((l[n - 1] - expect).abs() < 0.002, "{} vs {}", l[n - 1], expect);
    }
}
