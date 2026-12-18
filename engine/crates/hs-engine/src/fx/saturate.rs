//! Saturation: drive into a shaper (soft tanh, hard clip, asymmetric tube-like, wavefold) at 2× oversampling with
//! first-order antiderivative anti-aliasing (Parker, Zavalishin & Le Bivic 2016), tone tilt after, output trim, mix.
//! The oversampler's latency (31 samples at 2×) is reported so the host can compensate; mix is phase-aligned.
use super::{dry_wet, Effect, ParamInfo};
use hs_dsp::{delay::DelayLine, halfband::Os2, math::db_to_gain};

pub const P: &[ParamInfo] = &[
    ParamInfo { key: "drive", unit: "dB", min: 0.0, max: 36.0, def: 6.0 },
    ParamInfo { key: "shape", unit: "", min: 0.0, max: 3.0, def: 0.0 }, // 0 soft, 1 hard, 2 tube, 3 fold
    ParamInfo { key: "bias", unit: "", min: -0.5, max: 0.5, def: 0.0 },
    ParamInfo { key: "tone", unit: "", min: -1.0, max: 1.0, def: 0.0 },
    ParamInfo { key: "output", unit: "dB", min: -36.0, max: 12.0, def: 0.0 },
    ParamInfo { key: "mix", unit: "", min: 0.0, max: 1.0, def: 1.0 },
];

/// Shaper and its antiderivative. tanh and ln cosh share one exp: with t = e^(-2|x|), tanh|x| = (1-t)/(1+t) and
/// ln cosh x = |x| + ln(1+t) - ln 2 (stable for any drive).
#[inline] fn th(x: f64) -> (f64, f64) { let a = x.abs(); let t = (-2.0 * a).exp(); ((1.0 - t) / (1.0 + t) * x.signum(), a + t.ln_1p() - std::f64::consts::LN_2) }
#[inline]
fn both(shape: u8, x: f64) -> (f64, f64) {
    match shape {
        0 => th(x),
        1 => (x.clamp(-1.0, 1.0), if x.abs() <= 1.0 { 0.5 * x * x } else { x.abs() - 0.5 }),
        2 => if x >= 0.0 { th(x) } else { let (t, l) = th(0.6 * x); (t / 0.6 * 0.8, l / 0.36 * 0.8) },
        _ => { let w = x * std::f64::consts::FRAC_PI_2; (w.sin(), -w.cos() / std::f64::consts::FRAC_PI_2) }
    }
}
fn f(shape: u8, x: f64) -> f64 { both(shape, x).0 }
fn fi(shape: u8, x: f64) -> f64 { both(shape, x).1 }

struct Adaa { x1: f64, fprev: f64 }
impl Adaa {
    fn tick(&mut self, s: u8, x: f64) -> f64 {
        let big = fi(s, x); let d = x - self.x1;
        let y = if d.abs() < 1e-5 { f(s, 0.5 * (x + self.x1)) } else { (big - self.fprev) / d }; // ill-conditioned: the midpoint
        self.x1 = x; self.fprev = big; y
    }
}

pub struct Saturate { os: [Os2; 2], ad: [Adaa; 2], dry: [DelayLine; 2], drive: f32, shape: u8, bias: f32, dc: f64, tone: f32, tl: [f32; 2], out: f32, mix: f32, tilt_a: f32 }

impl Saturate {
    pub fn new(sr: f32) -> Self {
        let mut s = Saturate { os: [Os2::new(), Os2::new()], ad: [Adaa { x1: 0.0, fprev: 0.0 }, Adaa { x1: 0.0, fprev: 0.0 }], dry: [DelayLine::new(64), DelayLine::new(64)],
            drive: 2.0, shape: 0, bias: 0.0, dc: 0.0, tone: 0.0, tl: [0.0; 2], out: 1.0, mix: 1.0, tilt_a: 0.0 };
        s.tilt_a = 1.0 - (-std::f32::consts::TAU * 1200.0 / sr).exp(); s.set_bias(0.0); s
    }
    pub fn latency(&self) -> usize { 31 }
    fn set_bias(&mut self, b: f32) {
        self.bias = b; self.dc = f(self.shape, b as f64);
        for a in self.ad.iter_mut() { a.x1 = b as f64; a.fprev = fi(self.shape, b as f64); } // no step at the start
    }
}

impl Effect for Saturate {
    fn kind(&self) -> &'static str { "saturate" }
    fn params(&self) -> &'static [ParamInfo] { P }
    fn set(&mut self, i: usize, v: f32) {
        match i { 0 => self.drive = db_to_gain(v), 1 => { self.shape = v.round().clamp(0.0, 3.0) as u8; let b = self.bias; self.set_bias(b); }, 2 => self.set_bias(v), 3 => self.tone = v,
                  4 => self.out = db_to_gain(v), 5 => self.mix = v, _ => {} }
    }
    fn process(&mut self, l: &mut [f32], r: &mut [f32]) {
        let (dg, wg) = dry_wet(self.mix);
        // output compensation: the shaper's slope at the bias point times the drive would make it louder
        let comp = 1.0 / (1.0 + 0.5 * (self.drive - 1.0)).sqrt();
        for (c, buf) in [l, r].into_iter().enumerate() {
            for x in buf.iter_mut() {
                let inp = *x; self.dry[c].push(inp);
                let u = self.os[c].up(inp * self.drive);
                let mut w = [0f32; 2];
                for k in 0..2 { w[k] = (self.ad[c].tick(self.shape, u[k] as f64 + self.bias as f64) - self.dc) as f32; }
                let mut y = self.os[c].down(w) * comp;
                self.tl[c] += self.tilt_a * (y - self.tl[c]); // tilt: −1 dark … +1 bright around 1.2 kHz
                y += self.tone * (y - self.tl[c]);
                *x = self.dry[c].tap(31) * dg + y * self.out * wg;
            }
        }
    }
    fn reset(&mut self) { self.os = [Os2::new(), Os2::new()]; let b = self.bias; self.set_bias(b); for d in self.dry.iter_mut() { d.clear(); } self.tl = [0.0; 2]; }
}

#[cfg(test)]
mod tests {
    use super::*;
    use hs_dsp::fft::spectrum_db;
    /// Worst non-harmonic bin (aliasing) relative to the fundamental, for a 5.3 kHz sine driven hard.
    fn worst_alias(proc: &mut dyn FnMut(f32) -> f32) -> f32 {
        let (sr, hz, n) = (48000.0f64, 5300.0f64, 16384usize);
        let x: Vec<f32> = (0..n + 4096).map(|i| (0.9 * (std::f64::consts::TAU * hz * i as f64 / sr).sin()) as f32).collect();
        let y: Vec<f32> = x.iter().map(|&v| proc(v)).collect();
        let sp = spectrum_db(&y[4096..]); let bin = |f: f64| f / sr * n as f64;
        let f0 = sp[bin(hz).round() as usize];
        let harm: Vec<f64> = (1..5).map(|k| bin(hz * k as f64)).collect();
        sp.iter().enumerate().skip(8).filter(|(i, _)| harm.iter().all(|h| (*i as f64 - h).abs() > 6.0)).map(|(_, v)| *v as f32).fold(-300.0, f32::max) - f0 as f32
    }
    #[test]
    fn oversampling_and_adaa_cut_the_aliasing() {
        let mut s = Saturate::new(48000.0); s.set_key("drive", 24.0); s.set_key("mix", 1.0);
        let ours = worst_alias(&mut |v| { let (mut l, mut r) = ([v], [v]); s.process(&mut l, &mut r); l[0] });
        let g = db_to_gain(24.0);
        let naive = worst_alias(&mut |v| (v * g).tanh());
        println!("worst alias: ours {ours:.1} dB, naive tanh {naive:.1} dB");
        assert!(ours < naive - 20.0, "ours {ours:.1} dB vs naive {naive:.1} dB");
    }
}
