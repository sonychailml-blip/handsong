//! Reverb: an 8-line feedback delay network (Jot & Chaigne) with a Hadamard mixing matrix, per-line absorption
//! filters set from two decay times (Jot's formula: low-frequency and high-frequency T60), slow modulation of four
//! lines against metallic ringing, input diffusion by four allpasses, pre-delay, stereo width. Deterministic.
use super::{dry_wet, Effect, ParamInfo};
use hs_dsp::delay::DelayLine;
use hs_dsp::lfo::Rotor;

pub const P: &[ParamInfo] = &[
    ParamInfo { key: "size", unit: "", min: 0.1, max: 1.0, def: 0.6 },
    ParamInfo { key: "decay", unit: "s", min: 0.1, max: 30.0, def: 2.5 },
    ParamInfo { key: "damping", unit: "", min: 0.0, max: 1.0, def: 0.5 },   // high-frequency decay = decay × (1 - 0.9·damping)
    ParamInfo { key: "predelay", unit: "ms", min: 0.0, max: 250.0, def: 15.0 },
    ParamInfo { key: "diffusion", unit: "", min: 0.0, max: 0.8, def: 0.65 },
    ParamInfo { key: "modulation", unit: "", min: 0.0, max: 1.0, def: 0.3 },
    ParamInfo { key: "width", unit: "", min: 0.0, max: 1.0, def: 1.0 },
    ParamInfo { key: "mix", unit: "", min: 0.0, max: 1.0, def: 0.3 },
];

const LENS_MS: [f32; 8] = [29.7, 37.1, 41.1, 43.7, 53.3, 59.9, 67.1, 73.3]; // at size 1, mutually prime in samples
const AP_MS: [f32; 4] = [4.77, 3.59, 12.73, 9.31];

pub struct Reverb {
    sr: f32, lines: Vec<DelayLine>, len: [f32; 8], g: [f32; 8], a: [f32; 8], lp: [f32; 8],
    pre: DelayLine, pre_n: f32, ap: Vec<DelayLine>, ap_n: [usize; 4], diff: f32,
    size: f32, decay: f32, damp: f32, modd: f32, width: f32, mix: f32, rot: Rotor, off: [(f32, f32); 4],
}

impl Reverb {
    pub fn new(sr: f32) -> Self {
        let max = (sr * 0.08 * 1.02) as usize + 64;
        let mut r = Reverb {
            sr, lines: (0..8).map(|_| DelayLine::new(max)).collect(), len: [0.0; 8], g: [0.0; 8], a: [0.0; 8], lp: [0.0; 8],
            pre: DelayLine::new((sr * 0.26) as usize), pre_n: 0.0, ap: (0..4).map(|_| DelayLine::new((sr * 0.014) as usize)).collect(), ap_n: [0; 4],
            diff: 0.65, size: 0.6, decay: 2.5, damp: 0.5, modd: 0.3, width: 1.0, mix: 0.3, rot: Rotor::new(0.0),
            off: std::array::from_fn(|k| { let p = std::f32::consts::TAU * k as f32 * 0.25; (p.cos(), p.sin()) }),
        };
        for (i, ms) in AP_MS.iter().enumerate() { r.ap_n[i] = (ms * 0.001 * sr) as usize; }
        r.rot.set_rate(0.37, sr); r.update(); r
    }
    fn update(&mut self) {
        let t_lo = self.decay; let t_hi = (self.decay * (1.0 - 0.9 * self.damp)).max(0.05);
        let alpha = t_hi / t_lo;
        for i in 0..8 {
            self.len[i] = (LENS_MS[i] * 0.001 * self.sr * self.size).max(8.0);
            let gdb = -60.0 * self.len[i] / (t_lo * self.sr);           // dB per pass at DC
            self.g[i] = 10f32.powf(gdb / 20.0);
            self.a[i] = (std::f32::consts::LN_10 / 4.0 * (gdb / 20.0) * (1.0 - 1.0 / (alpha * alpha))).clamp(0.0, 0.99);
        }
    }
}

impl Effect for Reverb {
    fn kind(&self) -> &'static str { "reverb" }
    fn params(&self) -> &'static [ParamInfo] { P }
    fn set(&mut self, i: usize, v: f32) {
        match i { 0 => self.size = v, 1 => self.decay = v, 2 => self.damp = v, 3 => self.pre_n = v * 0.001 * self.sr, 4 => self.diff = v,
                  5 => self.modd = v, 6 => self.width = v, 7 => self.mix = v, _ => {} }
        if i <= 2 { self.update(); }
    }
    fn process(&mut self, l: &mut [f32], r: &mut [f32]) {
        let (dg, wg) = dry_wet(self.mix);
        let mod_amp = self.modd * 0.0012 * self.sr; // up to ±1.2 ms
        for i in 0..l.len() {
            self.pre.push((l[i] + r[i]) * 0.5);
            let mut x = if self.pre_n >= 1.0 { self.pre.read(self.pre_n) } else { (l[i] + r[i]) * 0.5 };
            for k in 0..4 { // Schroeder allpasses for density
                let d = self.ap[k].tap(self.ap_n[k]); let v = x + self.diff * d; self.ap[k].push(v); x = d - self.diff * v;
            }
            self.rot.next(); if i % 32 == 0 { self.rot.renorm(); }
            let mut y = [0f32; 8];
            for k in 0..8 {
                let m = if k % 2 == 0 { self.rot.sin_at(self.off[k / 2]) * mod_amp } else { 0.0 };
                let raw = self.lines[k].read(self.len[k] + m);
                self.lp[k] = raw * (1.0 - self.a[k]) + self.lp[k] * self.a[k];
                y[k] = self.lp[k] * self.g[k];
            }
            // fast 8-point Hadamard (orthonormal)
            let mut h = y;
            let mut s = 1;
            while s < 8 { for b in (0..8).step_by(2 * s) { for j in b..b + s { let (u, v) = (h[j], h[j + s]); h[j] = u + v; h[j + s] = u - v; } } s *= 2; }
            for k in 0..8 { self.lines[k].push(h[k] * 0.353_553_4 + x * if k % 2 == 0 { 0.5 } else { -0.5 }); }
            let wl = y[0] + y[2] + y[4] + y[6]; let wr = y[1] + y[3] + y[5] + y[7];
            let (m, sd) = ((wl + wr) * 0.5, (wl - wr) * 0.5 * self.width);
            l[i] = l[i] * dg + (m + sd) * wg * 0.6; r[i] = r[i] * dg + (m - sd) * wg * 0.6;
        }
    }
    fn reset(&mut self) { for d in self.lines.iter_mut().chain(self.ap.iter_mut()) { d.clear(); } self.pre.clear(); self.lp = [0.0; 8]; }
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn decay_time_is_close_to_the_setting() {
        // energy of the wet tail falls 60 dB in about `decay` seconds (measured on 50 ms windows)
        let sr = 48000.0; let mut rv = Reverb::new(sr);
        rv.set_key("decay", 1.5); rv.set_key("mix", 1.0); rv.set_key("predelay", 0.0); rv.set_key("modulation", 0.0); rv.set_key("damping", 0.0);
        let n = (sr * 3.0) as usize; let (mut l, mut r) = (vec![0f32; n], vec![0f32; n]); l[0] = 1.0; r[0] = 1.0;
        for c in (0..n).step_by(256) { let e = (c + 256).min(n); let (a, b) = (&mut l[c..e], &mut r[c..e]); rv.process(a, b); }
        let w = (sr * 0.05) as usize;
        let energy = |s: usize| -> f32 { (s..s + w).map(|i| l[i] * l[i] + r[i] * r[i]).sum::<f32>() };
        let (e1, e2) = (energy((0.2 * sr) as usize), energy((1.2 * sr) as usize));
        let t60 = 1.0 * 60.0 / (10.0 * (e1 / e2).log10());
        assert!((t60 - 1.5).abs() < 0.3, "measured T60 {t60:.2} s for 1.5 s");
    }
}
