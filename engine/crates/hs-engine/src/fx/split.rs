//! Split: the signal goes into every branch (each a chain of its own; an empty branch = the clean signal) and the
//! branches are summed, then scaled by `out`. Parallel processing inside one chain: clean + distorted, two delays,
//! dry + reverb. With no branches it passes the signal through. Branches are aligned: a faster branch waits for the
//! slowest (an oversampled saturation adds 31 samples), so clean + driven never comb-filter; the split reports that delay.
use super::{Chain, Effect, ParamInfo};
use hs_dsp::{delay::DelayLine, math::db_to_gain};

pub const P: &[ParamInfo] = &[ParamInfo { key: "out", unit: "dB", min: -24.0, max: 12.0, def: 0.0 }];
const N: usize = 64;

pub struct Split { pub branches: Vec<Chain>, out: f32, lat: usize, wait: Vec<(usize, DelayLine, DelayLine)>, il: [f32; N], ir: [f32; N], al: [f32; N], ar: [f32; N], wl: [f32; N], wr: [f32; N] }
impl Split { pub fn new() -> Self { Split { branches: vec![], out: 1.0, lat: 0, wait: vec![], il: [0.0; N], ir: [0.0; N], al: [0.0; N], ar: [0.0; N], wl: [0.0; N], wr: [0.0; N] } } }
impl Default for Split { fn default() -> Self { Self::new() } }
impl Effect for Split {
    fn kind(&self) -> &'static str { "split" }
    fn params(&self) -> &'static [ParamInfo] { P }
    fn set(&mut self, i: usize, v: f32) { if i == 0 { self.out = db_to_gain(v); } }
    fn process(&mut self, l: &mut [f32], r: &mut [f32]) {
        if self.branches.is_empty() { return; }
        for start in (0..l.len()).step_by(N) {
            let n = N.min(l.len() - start); let (l, r) = (&mut l[start..start + n], &mut r[start..start + n]);
            self.il[..n].copy_from_slice(l); self.ir[..n].copy_from_slice(r);
            self.al[..n].fill(0.0); self.ar[..n].fill(0.0);
            for (bi, b) in self.branches.iter_mut().enumerate() {
                self.wl[..n].copy_from_slice(&self.il[..n]); self.wr[..n].copy_from_slice(&self.ir[..n]);
                b.process(&mut self.wl[..n], &mut self.wr[..n]);
                if let Some((d, dl, dr)) = self.wait.get_mut(bi).filter(|w| w.0 > 0) {
                    for i in 0..n { dl.push(self.wl[i]); self.wl[i] = dl.tap(*d); dr.push(self.wr[i]); self.wr[i] = dr.tap(*d); }
                }
                for i in 0..n { self.al[i] += self.wl[i]; self.ar[i] += self.wr[i]; }
            }
            for i in 0..n { l[i] = self.al[i] * self.out; r[i] = self.ar[i] * self.out; }
        }
    }
    fn reset(&mut self) { for b in self.branches.iter_mut() { b.reset(); } for w in self.wait.iter_mut() { w.1.clear(); w.2.clear(); } }
    fn branches(&mut self) -> Option<&mut Vec<Chain>> { Some(&mut self.branches) }
    fn latency(&self) -> usize { self.lat }
    fn tempo(&mut self, bpm: f32) { for b in self.branches.iter_mut() { b.tempo(bpm); } }
    fn built(&mut self) {
        self.lat = self.branches.iter().map(|b| b.latency()).max().unwrap_or(0);
        let lat = self.lat;
        self.wait = self.branches.iter().map(|b| { let d = lat - b.latency(); (d, DelayLine::new(d.max(1)), DelayLine::new(d.max(1))) }).collect();
    }
}
