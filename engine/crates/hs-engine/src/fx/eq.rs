//! Equaliser: low cut, low shelf, two peaks, high shelf, high cut (RBJ biquads); coefficients rebuilt only on change.
use super::{biquad::{Biquad, Kind}, Effect, ParamInfo};

pub const P: &[ParamInfo] = &[
    ParamInfo { key: "low_cut", unit: "Hz", min: 10.0, max: 1000.0, def: 10.0 },
    ParamInfo { key: "low_freq", unit: "Hz", min: 30.0, max: 1000.0, def: 120.0 },
    ParamInfo { key: "low_gain", unit: "dB", min: -24.0, max: 24.0, def: 0.0 },
    ParamInfo { key: "mid1_freq", unit: "Hz", min: 60.0, max: 8000.0, def: 500.0 },
    ParamInfo { key: "mid1_gain", unit: "dB", min: -24.0, max: 24.0, def: 0.0 },
    ParamInfo { key: "mid1_q", unit: "", min: 0.2, max: 12.0, def: 0.9 },
    ParamInfo { key: "mid2_freq", unit: "Hz", min: 200.0, max: 16000.0, def: 3000.0 },
    ParamInfo { key: "mid2_gain", unit: "dB", min: -24.0, max: 24.0, def: 0.0 },
    ParamInfo { key: "mid2_q", unit: "", min: 0.2, max: 12.0, def: 0.9 },
    ParamInfo { key: "high_freq", unit: "Hz", min: 1000.0, max: 18000.0, def: 8000.0 },
    ParamInfo { key: "high_gain", unit: "dB", min: -24.0, max: 24.0, def: 0.0 },
    ParamInfo { key: "high_cut", unit: "Hz", min: 1000.0, max: 22000.0, def: 22000.0 },
];

pub struct Eq { sr: f32, v: [f32; 12], b: [[Biquad; 2]; 6], on: [bool; 6], dirty: bool }

impl Eq {
    pub fn new(sr: f32) -> Self { let mut v = [0f32; 12]; for (i, p) in P.iter().enumerate() { v[i] = p.def; } Eq { sr, v, b: Default::default(), on: [false; 6], dirty: true } }
    fn rebuild(&mut self) {
        let v = self.v; let ny = self.sr * 0.49;
        let set: [(Kind, f32, f32, f32, bool); 6] = [
            (Kind::Highpass, v[0], 0.707, 0.0, v[0] > 10.5),
            (Kind::LowShelf, v[1], 0.707, v[2], v[2] != 0.0),
            (Kind::Peak, v[3], v[5], v[4], v[4] != 0.0),
            (Kind::Peak, v[6], v[8], v[7], v[7] != 0.0),
            (Kind::HighShelf, v[9], 0.707, v[10], v[10] != 0.0),
            (Kind::Lowpass, v[11], 0.707, 0.0, v[11] < 21900.0 && v[11] < ny),
        ];
        for (k, (kind, hz, q, g, on)) in set.into_iter().enumerate() {
            self.on[k] = on;
            for c in 0..2 { self.b[k][c].set(kind, hz.min(ny), q, g, self.sr); }
        }
        self.dirty = false;
    }
}

impl Effect for Eq {
    fn kind(&self) -> &'static str { "eq" }
    fn params(&self) -> &'static [ParamInfo] { P }
    fn set(&mut self, i: usize, v: f32) { if i < 12 && self.v[i] != v { self.v[i] = v; self.dirty = true; } }
    fn process(&mut self, l: &mut [f32], r: &mut [f32]) {
        if self.dirty { self.rebuild(); }
        for k in 0..6 {
            if !self.on[k] { continue; }
            let [bl, br] = &mut self.b[k];
            for x in l.iter_mut() { *x = bl.tick(*x); }
            for x in r.iter_mut() { *x = br.tick(*x); }
        }
    }
    fn reset(&mut self) { for b in self.b.iter_mut().flatten() { b.reset(); } }
}
