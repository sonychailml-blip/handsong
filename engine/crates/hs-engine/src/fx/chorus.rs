//! Chorus / ensemble: three modulated taps per side, phases spread, opposite sides in quadrature.
use super::{dry_wet, Effect, ParamInfo};
use hs_dsp::delay::DelayLine;
use hs_dsp::lfo::Rotor;

pub const P: &[ParamInfo] = &[
    ParamInfo { key: "rate", unit: "Hz", min: 0.05, max: 8.0, def: 0.6 },
    ParamInfo { key: "depth", unit: "ms", min: 0.0, max: 10.0, def: 3.0 },
    ParamInfo { key: "delay", unit: "ms", min: 2.0, max: 30.0, def: 12.0 },
    ParamInfo { key: "voices", unit: "", min: 1.0, max: 3.0, def: 3.0 },
    ParamInfo { key: "mix", unit: "", min: 0.0, max: 1.0, def: 0.5 },
];

pub struct Chorus { sr: f32, d: [DelayLine; 2], rot: Rotor, off: [[(f32, f32); 3]; 2], rate: f32, depth: f32, base: f32, voices: usize, mix: f32 }
impl Chorus { pub fn new(sr: f32) -> Self { let n = (sr * 0.05) as usize; let mut c = Chorus { sr, d: [DelayLine::new(n), DelayLine::new(n)], rot: Rotor::new(0.0), off: [[(1.0, 0.0); 3]; 2], rate: 0.6, depth: 3.0, base: 12.0, voices: 3, mix: 0.5 };
        c.rot.set_rate(0.6, sr); c.offsets(); c
    }
    /// Voice v of side c sits at phase v/voices + c/4 (the sides in quadrature).
    fn offsets(&mut self) {
        for c in 0..2 { for v in 0..3 { let p = std::f32::consts::TAU * (v as f32 / self.voices as f32 + c as f32 * 0.25); self.off[c][v] = (p.cos(), p.sin()); } }
    }
}

impl Effect for Chorus {
    fn kind(&self) -> &'static str { "chorus" }
    fn params(&self) -> &'static [ParamInfo] { P }
    fn set(&mut self, i: usize, v: f32) { match i { 0 => { self.rate = v; self.rot.set_rate(v, self.sr); } 1 => self.depth = v, 2 => self.base = v, 3 => { self.voices = v.round().clamp(1.0, 3.0) as usize; self.offsets(); } 4 => self.mix = v, _ => {} } }
    fn process(&mut self, l: &mut [f32], r: &mut [f32]) {
        let ms = self.sr * 0.001;
        let (dg, wg) = dry_wet(self.mix); let norm = 1.0 / (self.voices as f32).sqrt();
        for i in 0..l.len() {
            self.d[0].push(l[i]); self.d[1].push(r[i]);
            self.rot.next(); if i % 32 == 0 { self.rot.renorm(); }
            let mut w = [0f32; 2];
            for c in 0..2 {
                for v in 0..self.voices {
                    let m = self.rot.sin_at(self.off[c][v]);
                    w[c] += self.d[c].read((self.base + self.depth * 0.5 * (1.0 + m)) * ms);
                }
            }
            l[i] = l[i] * dg + w[0] * norm * wg; r[i] = r[i] * dg + w[1] * norm * wg;
        }
    }
    fn reset(&mut self) { for d in self.d.iter_mut() { d.clear(); } }
}
