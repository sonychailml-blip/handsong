//! Gain, pan and stereo width (mid/side).
use super::{Effect, ParamInfo};
use hs_dsp::math::{db_to_gain, pan_gains};
use hs_dsp::smooth::Ramp;

pub const P: &[ParamInfo] = &[
    ParamInfo { key: "gain", unit: "dB", min: -60.0, max: 24.0, def: 0.0 },
    ParamInfo { key: "pan", unit: "", min: -1.0, max: 1.0, def: 0.0 },
    ParamInfo { key: "width", unit: "", min: 0.0, max: 2.0, def: 1.0 },
];

pub struct Utility { gl: Ramp, gr: Ramp, width: f32, gain: f32, pan: f32 }
impl Utility { pub fn new() -> Self { Utility { gl: Ramp::new(1.0), gr: Ramp::new(1.0), width: 1.0, gain: 1.0, pan: 0.0 } } }
impl Utility {
    fn update(&mut self) { let (l, r) = pan_gains(self.pan); self.gl.to(self.gain * l * std::f32::consts::SQRT_2, 64); self.gr.to(self.gain * r * std::f32::consts::SQRT_2, 64); }
}
impl Effect for Utility {
    fn kind(&self) -> &'static str { "utility" }
    fn params(&self) -> &'static [ParamInfo] { P }
    fn set(&mut self, i: usize, v: f32) { match i { 0 => self.gain = db_to_gain(v), 1 => self.pan = v, 2 => self.width = v, _ => {} } self.update(); }
    fn process(&mut self, l: &mut [f32], r: &mut [f32]) {
        for i in 0..l.len() {
            let (m, s) = ((l[i] + r[i]) * 0.5, (l[i] - r[i]) * 0.5 * self.width);
            l[i] = (m + s) * self.gl.next(); r[i] = (m - s) * self.gr.next();
        }
    }
    fn reset(&mut self) {}
}
