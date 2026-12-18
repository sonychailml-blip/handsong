//! Flanger: one short modulated delay per side with feedback (negative feedback hollows, positive rings); the two
//! sides sweep in quadrature for width.
use super::{dry_wet, Effect, ParamInfo};
use hs_dsp::delay::DelayLine;
use hs_dsp::lfo::Rotor;

pub const P: &[ParamInfo] = &[
    ParamInfo { key: "rate", unit: "Hz", min: 0.02, max: 5.0, def: 0.25 },
    ParamInfo { key: "depth", unit: "ms", min: 0.0, max: 8.0, def: 2.0 },
    ParamInfo { key: "delay", unit: "ms", min: 0.1, max: 10.0, def: 1.0 },
    ParamInfo { key: "feedback", unit: "", min: -0.95, max: 0.95, def: 0.5 },
    ParamInfo { key: "mix", unit: "", min: 0.0, max: 1.0, def: 0.5 },
];

pub struct Flanger { sr: f32, d: [DelayLine; 2], rot: Rotor, fb_s: [f32; 2], rate: f32, depth: f32, base: f32, fb: f32, mix: f32 }
impl Flanger {
    pub fn new(sr: f32) -> Self {
        let n = (sr * 0.02) as usize + 8;
        let mut f = Flanger { sr, d: [DelayLine::new(n), DelayLine::new(n)], rot: Rotor::new(0.0), fb_s: [0.0; 2], rate: 0.25, depth: 2.0, base: 1.0, fb: 0.5, mix: 0.5 };
        f.rot.set_rate(0.25, sr); f
    }
}
impl Effect for Flanger {
    fn kind(&self) -> &'static str { "flanger" }
    fn params(&self) -> &'static [ParamInfo] { P }
    fn set(&mut self, i: usize, v: f32) { match i { 0 => { self.rate = v; self.rot.set_rate(v, self.sr); } 1 => self.depth = v, 2 => self.base = v, 3 => self.fb = v, 4 => self.mix = v, _ => {} } }
    fn process(&mut self, l: &mut [f32], r: &mut [f32]) {
        let ms = self.sr * 0.001; let (dg, wg) = dry_wet(self.mix);
        for i in 0..l.len() {
            self.rot.next(); if i % 32 == 0 { self.rot.renorm(); }
            let m = [self.rot.s, self.rot.c]; // the sides in quadrature
            let x = [l[i], r[i]]; let mut y = [0f32; 2];
            for c in 0..2 {
                self.d[c].push(x[c] + self.fb * self.fb_s[c]);
                let w = self.d[c].read((self.base + self.depth * 0.5 * (1.0 + m[c])) * ms);
                self.fb_s[c] = w; y[c] = w;
            }
            l[i] = x[0] * dg + y[0] * wg; r[i] = x[1] * dg + y[1] * wg;
        }
    }
    fn reset(&mut self) { for d in self.d.iter_mut() { d.clear(); } self.fb_s = [0.0; 2]; }
}
