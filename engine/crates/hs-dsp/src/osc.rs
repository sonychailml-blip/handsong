//! The wavetable oscillator with unison. Phase is f64 (exact intonation in any tuning); the increment and the gain
//! ramp linearly inside a sub-block, so pitch and level modulation never step.
use crate::math::pan_gains;
use crate::noise::Rng;
use crate::wavetable::WaveTable;

pub const MAX_UNISON: usize = 16;

#[derive(Clone, Copy, Debug, PartialEq)]
pub enum Wave { Table, Pulse } // Pulse = saw(p) - saw(p + width): any pulse width from the saw table

#[derive(Clone, Debug)]
pub struct UnisonOsc {
    pub n: usize,
    phase: [f64; MAX_UNISON],
    ratio: [f64; MAX_UNISON],
    gl: [f32; MAX_UNISON],
    gr: [f32; MAX_UNISON],
}

impl Default for UnisonOsc {
    fn default() -> Self { UnisonOsc { n: 1, phase: [0.0; MAX_UNISON], ratio: [1.0; MAX_UNISON], gl: [1.0; MAX_UNISON], gr: [1.0; MAX_UNISON] } }
}

impl UnisonOsc {
    /// `n` voices spread over `detune_cents` in total, panned over `spread` (0 mono … 1 full width); level kept by 1/sqrt(n);
    /// equal-power pan scaled so a centred voice is unity on each side.
    pub fn setup(&mut self, n: usize, detune_cents: f64, spread: f32) {
        let n = n.clamp(1, MAX_UNISON);
        self.n = n;
        let norm = 1.0 / (n as f32).sqrt();
        for i in 0..n {
            let off = if n == 1 { 0.0 } else { i as f64 / (n - 1) as f64 * 2.0 - 1.0 };
            self.ratio[i] = (off * detune_cents * 0.5 / 1200.0).exp2();
            let (l, r) = pan_gains(off as f32 * spread);
            self.gl[i] = l * norm * std::f32::consts::SQRT_2; self.gr[i] = r * norm * std::f32::consts::SQRT_2;
        }
    }
    /// Start phases: `random` 0 = all at `start`, 1 = fully random per unison voice (seeded per note).
    pub fn reset(&mut self, rng: &mut Rng, start: f64, random: f32) {
        for i in 0..self.n { self.phase[i] = (start + rng.unit() as f64 * random as f64).fract(); }
    }

    /// Add `out_l.len()` samples into the outputs. `inc` = fundamental / sample rate at the sub-block start and end.
    #[allow(clippy::too_many_arguments)]
    pub fn render(&mut self, wt: &WaveTable, wave: Wave, morph: f32, width: f32, level: usize,
                  inc0: f64, inc1: f64, g0: f32, g1: f32, out_l: &mut [f32], out_r: &mut [f32]) {
        let len = out_l.len();
        if len == 0 { return; }
        let dinc = (inc1 - inc0) / len as f64;
        let dg = (g1 - g0) / len as f32;
        let w = width.clamp(0.02, 0.98) as f64;
        for u in 0..self.n {
            let (r, gl, gr) = (self.ratio[u], self.gl[u], self.gr[u]);
            let mut ph = self.phase[u];
            let (mut inc, mut g) = (inc0 * r, g0);
            let dincu = dinc * r;
            for i in 0..len {
                let v = match wave {
                    Wave::Table => wt.read_morph(morph, level, ph),
                    Wave::Pulse => {
                        let mut p2 = ph + w; if p2 >= 1.0 { p2 -= 1.0; }
                        wt.read_morph(morph, level, ph) - wt.read_morph(morph, level, p2) + (2.0 * w as f32 - 1.0)
                    }
                };
                let s = v * g;
                out_l[i] += s * gl; out_r[i] += s * gr;
                ph += inc; if ph >= 1.0 { ph -= 1.0; }
                inc += dincu; g += dg;
            }
            self.phase[u] = ph;
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::wavetable::{Classic, WaveTable};
    #[test]
    fn pitch_is_exact_in_any_tuning() {
        // a 7-limit interval (7/4 above 220 Hz) counted by zero crossings over 4 s at 48 kHz
        let sr = 48000.0; let wt = WaveTable::classic(Classic::Sine, sr as f32);
        let hz = 220.0 * 7.0 / 4.0;
        let mut o = UnisonOsc::default(); o.setup(1, 0.0, 0.0);
        let n = 48000 * 4; let (mut l, mut r) = (vec![0f32; n], vec![0f32; n]);
        o.render(&wt, Wave::Table, 0.0, 0.5, wt.level_for(hz), hz / sr, hz / sr, 1.0, 1.0, &mut l, &mut r);
        let mut ups = 0; let (mut first, mut last) = (0usize, 0usize);
        for i in 1..n { if l[i - 1] < 0.0 && l[i] >= 0.0 { if ups == 0 { first = i; } last = i; ups += 1; } }
        let measured = (ups - 1) as f64 * sr / (last - first) as f64;
        let cents = 1200.0 * (measured / hz).log2();
        assert!(cents.abs() < 0.01, "pitch error {cents} cents");
    }
}
