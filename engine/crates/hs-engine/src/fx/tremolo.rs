//! Tremolo and auto-pan: a level LFO (sine, or a rounded square with `shape` 1); `stereo` 0 moves both sides
//! together (tremolo), 1 in opposition (auto-pan).
use super::{Effect, ParamInfo};
use hs_dsp::lfo::Rotor;

pub const P: &[ParamInfo] = &[
    ParamInfo { key: "rate", unit: "Hz", min: 0.1, max: 20.0, def: 5.0 },
    ParamInfo { key: "depth", unit: "", min: 0.0, max: 1.0, def: 0.5 },
    ParamInfo { key: "shape", unit: "", min: 0.0, max: 1.0, def: 0.0 },
    ParamInfo { key: "stereo", unit: "", min: 0.0, max: 1.0, def: 0.0 },
    ParamInfo { key: "sync", unit: "div", min: 0.0, max: 13.0, def: 0.0 }, // one cycle per note value (0 = the rate in Hz)
];

pub struct Tremolo { sr: f32, rot: Rotor, depth: f32, shape: f32, stereo: f32, hz: f32, sync: f32, bpm: f32 }
impl Tremolo {
    pub fn new(sr: f32) -> Self { let mut t = Tremolo { sr, rot: Rotor::new(0.0), depth: 0.5, shape: 0.0, stereo: 0.0, hz: 5.0, sync: 0.0, bpm: 120.0 }; t.rot.set_rate(5.0, sr); t }
    fn rate(&mut self) { let hz = match super::beats(self.sync) { Some(b) => (self.bpm as f64 / 60.0 / b) as f32, None => self.hz }; self.rot.set_rate(hz, self.sr); }
}
impl Effect for Tremolo {
    fn kind(&self) -> &'static str { "tremolo" }
    fn params(&self) -> &'static [ParamInfo] { P }
    fn set(&mut self, i: usize, v: f32) { match i { 0 => { self.hz = v; self.rate(); } 1 => self.depth = v, 2 => self.shape = v, 3 => self.stereo = v, 4 => { self.sync = v; self.rate(); } _ => {} } }
    fn tempo(&mut self, bpm: f32) { self.bpm = bpm; self.rate(); }
    fn process(&mut self, l: &mut [f32], r: &mut [f32]) {
        let k = 1.0 + 9.0 * self.shape; // the square is a sine pushed through tanh
        let norm = 1.0 / k.tanh();
        for i in 0..l.len() {
            self.rot.next(); if i % 32 == 0 { self.rot.renorm(); }
            let m = (self.rot.s * k).tanh() * norm; // −1..1
            let gl = 1.0 - self.depth * 0.5 * (1.0 + m);
            let gr = 1.0 - self.depth * 0.5 * (1.0 + m * (1.0 - 2.0 * self.stereo));
            l[i] *= gl; r[i] *= gr;
        }
    }
    fn reset(&mut self) {}
}
