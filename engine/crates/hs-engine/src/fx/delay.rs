//! Stereo delay: time per side, feedback with a tone stage (high cut and low cut inside the loop), ping-pong,
//! a gentle tape-style wobble and soft saturation in the loop so high feedback stays musical.
use super::{dry_wet, Effect, ParamInfo};
use hs_dsp::delay::DelayLine;
use hs_dsp::math::fast_tanh;
use hs_dsp::smooth::OnePole;

pub const P: &[ParamInfo] = &[
    ParamInfo { key: "time_l", unit: "ms", min: 1.0, max: 2000.0, def: 375.0 },
    ParamInfo { key: "time_r", unit: "ms", min: 1.0, max: 2000.0, def: 500.0 },
    ParamInfo { key: "feedback", unit: "", min: 0.0, max: 0.98, def: 0.35 },
    ParamInfo { key: "high_cut", unit: "Hz", min: 500.0, max: 20000.0, def: 6000.0 },
    ParamInfo { key: "low_cut", unit: "Hz", min: 20.0, max: 2000.0, def: 120.0 },
    ParamInfo { key: "pingpong", unit: "", min: 0.0, max: 1.0, def: 0.0 },
    ParamInfo { key: "wobble", unit: "", min: 0.0, max: 1.0, def: 0.15 },
    ParamInfo { key: "mix", unit: "", min: 0.0, max: 1.0, def: 0.3 },
    // a note value instead of the time (index into passport::DIVISIONS; 0 = the time in ms)
    ParamInfo { key: "sync_l", unit: "div", min: 0.0, max: 13.0, def: 0.0 },
    ParamInfo { key: "sync_r", unit: "div", min: 0.0, max: 13.0, def: 0.0 },
];

pub struct Delay {
    sr: f32, lines: [DelayLine; 2], time: [OnePole; 2], target: [f32; 2], fb: f32, pp: f32, mix: f32, wob: f32,
    hc: [f32; 2], lc: [f32; 2], hca: f32, lca: f32, ph: f64,
    ms: [f32; 2], sync: [f32; 2], bpm: f32,
}

impl Delay {
    pub fn new(sr: f32) -> Self {
        let n = (sr * 2.1) as usize;
        Delay { sr, lines: [DelayLine::new(n), DelayLine::new(n)], time: [OnePole::new(sr * 0.375, 0.08, sr), OnePole::new(sr * 0.5, 0.08, sr)],
                target: [sr * 0.375, sr * 0.5], fb: 0.35, pp: 0.0, mix: 0.3, wob: 0.15, hc: [0.0; 2], lc: [0.0; 2], hca: 0.5, lca: 0.01, ph: 0.0,
                ms: [375.0, 500.0], sync: [0.0; 2], bpm: 120.0 }
    }
    /// Each side's time: its note value at the tempo when synced, else its milliseconds; within the line's 2 s.
    fn times(&mut self) {
        for c in 0..2 {
            let ms = match super::beats(self.sync[c]) { Some(b) => (b * 60000.0 / self.bpm as f64) as f32, None => self.ms[c] };
            self.target[c] = ms.clamp(1.0, 2000.0) * 0.001 * self.sr;
        }
    }
}

impl Effect for Delay {
    fn kind(&self) -> &'static str { "delay" }
    fn params(&self) -> &'static [ParamInfo] { P }
    fn set(&mut self, i: usize, v: f32) {
        let a = |hz: f32, sr: f32| 1.0 - (-std::f32::consts::TAU * hz / sr).exp();
        match i { 0 => { self.ms[0] = v; self.times(); } 1 => { self.ms[1] = v; self.times(); } 2 => self.fb = v,
                  3 => self.hca = a(v, self.sr), 4 => self.lca = a(v, self.sr), 5 => self.pp = v, 6 => self.wob = v, 7 => self.mix = v,
                  8 => { self.sync[0] = v; self.times(); } 9 => { self.sync[1] = v; self.times(); } _ => {} }
    }
    fn tempo(&mut self, bpm: f32) { self.bpm = bpm; self.times(); }
    fn process(&mut self, l: &mut [f32], r: &mut [f32]) {
        let wob_inc = 0.6 / self.sr as f64;
        for i in 0..l.len() {
            self.ph = (self.ph + wob_inc).fract();
            let w = (std::f64::consts::TAU * self.ph).sin() as f32 * self.wob * 0.002 * self.sr; // up to ±2 ms
            let d = [self.time[0].next(self.target[0]) + w, self.time[1].next(self.target[1]) - w];
            let y = [self.lines[0].read(d[0]), self.lines[1].read(d[1])];
            let mut fbk = [0f32; 2];
            for c in 0..2 {
                self.hc[c] += self.hca * (y[c] - self.hc[c]);
                self.lc[c] += self.lca * (self.hc[c] - self.lc[c]);
                fbk[c] = fast_tanh((self.hc[c] - self.lc[c]) * self.fb);
            }
            let (inl, inr) = (l[i], r[i]);
            let x = self.pp; // ping-pong: the inputs enter on the left, the feedback crosses sides
            self.lines[0].push(inl * (1.0 - x) + (inl + inr) * 0.5 * x + fbk[0] * (1.0 - x) + fbk[1] * x);
            self.lines[1].push(inr * (1.0 - x) + fbk[1] * (1.0 - x) + fbk[0] * x);
            let (dg, wg) = dry_wet(self.mix);
            l[i] = inl * dg + y[0] * wg; r[i] = inr * dg + y[1] * wg;
        }
    }
    fn reset(&mut self) { for d in self.lines.iter_mut() { d.clear(); } self.hc = [0.0; 2]; self.lc = [0.0; 2]; }
}
