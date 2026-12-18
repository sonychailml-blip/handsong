//! Phaser: a chain of first-order all-pass stages per side whose break frequency sweeps exponentially between two
//! limits; the notches come from mixing with the dry signal; feedback deepens them. The sweep is computed every 8
//! samples (control rate), the stages per sample.
use super::{Effect, ParamInfo};
use hs_dsp::lfo::Rotor;

pub const P: &[ParamInfo] = &[
    ParamInfo { key: "rate", unit: "Hz", min: 0.02, max: 8.0, def: 0.3 },
    ParamInfo { key: "low", unit: "Hz", min: 50.0, max: 2000.0, def: 200.0 },
    ParamInfo { key: "high", unit: "Hz", min: 500.0, max: 12000.0, def: 3000.0 },
    ParamInfo { key: "stages", unit: "", min: 2.0, max: 12.0, def: 6.0 },
    ParamInfo { key: "feedback", unit: "", min: -0.9, max: 0.9, def: 0.4 },
    ParamInfo { key: "mix", unit: "", min: 0.0, max: 1.0, def: 0.5 },
];
const MAX_ST: usize = 12;

pub struct Phaser { sr: f32, rot: Rotor, lo: f32, hi: f32, n: usize, fb: f32, mix: f32, rate: f32,
                    x1: [[f32; MAX_ST]; 2], y1: [[f32; MAX_ST]; 2], last: [f32; 2], a: [f32; 2] }
impl Phaser {
    pub fn new(sr: f32) -> Self {
        let mut p = Phaser { sr, rot: Rotor::new(0.0), lo: 200.0, hi: 3000.0, n: 6, fb: 0.4, mix: 0.5, rate: 0.3,
                             x1: [[0.0; MAX_ST]; 2], y1: [[0.0; MAX_ST]; 2], last: [0.0; 2], a: [0.0; 2] };
        p.rot.set_rate(0.3, sr); p
    }
    /// The all-pass coefficient for a break frequency (bilinear: a = (t − 1)/(t + 1), t = tan(π f / fs)).
    fn coef(&self, f: f32) -> f32 { let t = (std::f32::consts::PI * f.min(self.sr * 0.45) / self.sr).tan(); (t - 1.0) / (t + 1.0) }
}
impl Effect for Phaser {
    fn kind(&self) -> &'static str { "phaser" }
    fn params(&self) -> &'static [ParamInfo] { P }
    fn set(&mut self, i: usize, v: f32) {
        match i { 0 => { self.rate = v; self.rot.set_rate(v, self.sr); } 1 => self.lo = v, 2 => self.hi = v,
                  3 => self.n = ((v.round() as usize) & !1).clamp(2, MAX_ST), 4 => self.fb = v, 5 => self.mix = v, _ => {} }
    }
    fn process(&mut self, l: &mut [f32], r: &mut [f32]) {
        let (lo, hi) = (self.lo.min(self.hi), self.hi.max(self.lo));
        for i in 0..l.len() {
            self.rot.next();
            if i % 8 == 0 {
                if i % 32 == 0 { self.rot.renorm(); }
                let m = [self.rot.s, self.rot.c];
                for c in 0..2 { self.a[c] = self.coef(lo * (hi / lo).powf(0.5 * (1.0 + m[c]))); }
            }
            let x = [l[i], r[i]]; let mut out = [0f32; 2];
            for c in 0..2 {
                let a = self.a[c]; let mut v = x[c] + self.fb * self.last[c];
                for s in 0..self.n { let y = a * v + self.x1[c][s] - a * self.y1[c][s]; self.x1[c][s] = v; self.y1[c][s] = y; v = y; }
                self.last[c] = v; out[c] = x[c] * (1.0 - self.mix) + v * self.mix;
            }
            l[i] = out[0]; r[i] = out[1];
        }
    }
    fn reset(&mut self) { self.x1 = [[0.0; MAX_ST]; 2]; self.y1 = [[0.0; MAX_ST]; 2]; self.last = [0.0; 2]; }
}
