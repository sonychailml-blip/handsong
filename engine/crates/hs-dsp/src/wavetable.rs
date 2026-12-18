//! Band-limited wavetables. Each frame is stored as mip levels a third of an octave apart; level i holds only the
//! harmonics that stay below Nyquist at the TOP of its range, so no level ever aliases. Built by inverse FFT.
//! Reading: 4-point 3rd-order Hermite interpolation; frames morph by a linear blend.
use crate::fft::fft;

pub const LEN: usize = 4096;
pub const STRIDE: usize = LEN + 3; // one guard sample before, two after (Hermite needs x[-1]..x[2])
const BASE_HZ: f64 = 10.0; // top of level 0
const MAX_HARM: usize = LEN / 2 - 1;

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum Classic { Sine, Saw, Square, Triangle }

pub struct WaveTable {
    pub sr: f32,
    levels: usize,
    frames: usize,
    data: Vec<f32>, // [frame][level][STRIDE]
}

impl std::fmt::Debug for WaveTable {
    fn fmt(&self, f: &mut std::fmt::Formatter) -> std::fmt::Result { write!(f, "WaveTable({} frames, {} levels, {} Hz)", self.frames, self.levels, self.sr) }
}

impl WaveTable {
    /// Frames given as harmonic amplitudes: `frames[f][h-1] = (sin amp, cos amp)` of harmonic h.
    pub fn from_harmonics(frames: &[Vec<(f64, f64)>], sr: f32) -> Self {
        let nyq = sr as f64 * 0.5;
        let mut levels = 0;
        while BASE_HZ * ((levels as f64) / 3.0).exp2() < nyq { levels += 1; }
        levels += 1; // the last level is silent (fundamental above Nyquist)
        let mut data = vec![0f32; frames.len() * levels * STRIDE];
        let (mut re, mut im) = (vec![0f64; LEN], vec![0f64; LEN]);
        for (f, harm) in frames.iter().enumerate() {
            for lv in 0..levels {
                let top = BASE_HZ * ((lv as f64) / 3.0).exp2();
                let hmax = ((nyq / top).ceil() as usize).saturating_sub(1).min(MAX_HARM).min(harm.len());
                re.iter_mut().for_each(|v| *v = 0.0); im.iter_mut().for_each(|v| *v = 0.0);
                for h in 1..=hmax {
                    let (a, b) = harm[h - 1];
                    // x[n] = sum a sin + b cos  ->  X[h] = N/2 (b - i a), X[N-h] = conj
                    re[h] = 0.5 * LEN as f64 * b; im[h] = -0.5 * LEN as f64 * a;
                    re[LEN - h] = re[h]; im[LEN - h] = -im[h];
                }
                fft(&mut re, &mut im, true);
                let base = (f * levels + lv) * STRIDE;
                data[base] = re[LEN - 1] as f32;
                for i in 0..LEN { data[base + 1 + i] = re[i] as f32; }
                data[base + LEN + 1] = re[0] as f32;
                data[base + LEN + 2] = re[1] as f32;
            }
        }
        WaveTable { sr, levels, frames: frames.len(), data }
    }

    /// The classic analogue shapes as one-frame tables (natural Fourier amplitudes; the saw rises -1 → 1).
    pub fn classic(shape: Classic, sr: f32) -> Self {
        let pi = std::f64::consts::PI;
        let harm: Vec<(f64, f64)> = (1..=MAX_HARM).map(|h| {
            let n = h as f64;
            let a = match shape {
                Classic::Sine => if h == 1 { 1.0 } else { 0.0 },
                Classic::Saw => -2.0 / (pi * n) * if h % 2 == 0 { -1.0 } else { 1.0 } * -1.0,
                Classic::Square => if h % 2 == 1 { 4.0 / (pi * n) } else { 0.0 },
                Classic::Triangle => if h % 2 == 1 { 8.0 / (pi * pi * n * n) * if (h / 2) % 2 == 0 { 1.0 } else { -1.0 } } else { 0.0 },
            };
            (a, 0.0)
        }).collect();
        Self::from_harmonics(&[harm], sr)
    }

    /// Frames given as single cycles of any length (resampled to LEN by FFT truncation).
    pub fn from_cycles(cycles: &[Vec<f32>], sr: f32) -> Self {
        let frames: Vec<Vec<(f64, f64)>> = cycles.iter().map(|c| {
            let n = c.len().next_power_of_two().max(8);
            let (mut re, mut im) = (vec![0f64; n], vec![0f64; n]);
            for i in 0..n { re[i] = c[(i * c.len()) / n] as f64; } // nearest resample to a power of two
            fft(&mut re, &mut im, false);
            (1..=MAX_HARM.min(n / 2 - 1)).map(|h| (-2.0 * im[h] / n as f64, 2.0 * re[h] / n as f64)).collect()
        }).collect();
        Self::from_harmonics(&frames, sr)
    }

    pub fn frames(&self) -> usize { self.frames }
    pub fn levels(&self) -> usize { self.levels }

    /// The level whose harmonics are all below Nyquist for a fundamental of `hz`.
    #[inline]
    pub fn level_for(&self, hz: f64) -> usize {
        if hz <= BASE_HZ { return 0; }
        let l = (3.0 * (hz / BASE_HZ).log2()).ceil() as usize;
        l.min(self.levels - 1)
    }

    /// One frame's mip level with its guard samples, for a loop of `hermite` reads (no lookup per sample).
    #[inline]
    pub fn level_slice(&self, f: usize, lv: usize) -> &[f32; STRIDE] {
        let b = (f.min(self.frames - 1) * self.levels + lv.min(self.levels - 1)) * STRIDE;
        self.data[b..b + STRIDE].try_into().unwrap()
    }
    /// The morph position split once per block: (frame, blend toward the next frame) — exactly as `read_morph` splits it.
    #[inline]
    pub fn morph_split(&self, pos: f32) -> (usize, f32) {
        if self.frames == 1 { return (0, 0.0); }
        let p = pos.clamp(0.0, (self.frames - 1) as f32);
        let f0 = (p as usize).min(self.frames - 2);
        (f0, p - f0 as f32)
    }
    /// Read frame `f`, level `lv` at `phase` in [0, 1).
    #[inline]
    pub fn read(&self, f: usize, lv: usize, phase: f64) -> f32 {
        let x = phase * LEN as f64;
        let i = x as usize & (LEN - 1);
        let t = (x - x.floor()) as f32;
        let b = (f * self.levels + lv) * STRIDE + i;
        let d = &self.data[b..b + 4];
        let (xm1, x0, x1, x2) = (d[0], d[1], d[2], d[3]);
        let c1 = 0.5 * (x1 - xm1);
        let c2 = xm1 - 2.5 * x0 + 2.0 * x1 - 0.5 * x2;
        let c3 = 0.5 * (x2 - xm1) + 1.5 * (x0 - x1);
        ((c3 * t + c2) * t + c1) * t + x0
    }

    /// Read with a morph position `pos` in [0, frames-1].
    #[inline]
    pub fn read_morph(&self, pos: f32, lv: usize, phase: f64) -> f32 {
        if self.frames == 1 { return self.read(0, lv, phase); }
        let p = pos.clamp(0.0, (self.frames - 1) as f32);
        let f0 = (p as usize).min(self.frames - 2);
        let t = p - f0 as f32;
        let a = self.read(f0, lv, phase);
        if t == 0.0 { a } else { a + t * (self.read(f0 + 1, lv, phase) - a) }
    }
}

/// 4-point Hermite read of one level at `phase` in [0, 1): the same arithmetic as `WaveTable::read`, with no bounds
/// check (the index is masked below LEN and the slice holds LEN + 3).
#[inline(always)]
pub fn hermite(s: &[f32; STRIDE], phase: f64) -> f32 {
    let x = phase * LEN as f64;
    let i = x as usize & (LEN - 1);
    let t = (x - x.floor()) as f32;
    let (xm1, x0, x1, x2) = (s[i], s[i + 1], s[i + 2], s[i + 3]);
    let c1 = 0.5 * (x1 - xm1);
    let c2 = xm1 - 2.5 * x0 + 2.0 * x1 - 0.5 * x2;
    let c3 = 0.5 * (x2 - xm1) + 1.5 * (x0 - x1);
    ((c3 * t + c2) * t + c1) * t + x0
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::fft::spectrum_db;

    fn render(wt: &WaveTable, hz: f64, sr: f64, n: usize) -> Vec<f32> {
        let lv = wt.level_for(hz);
        let inc = hz / sr; let mut ph = 0.0f64;
        (0..n).map(|_| { let v = wt.read(0, lv, ph); ph += inc; if ph >= 1.0 { ph -= 1.0; } v }).collect()
    }

    /// Worst spectral line that is NOT a harmonic of `hz` (an alias or interpolation image), in dB below the peak.
    fn worst_non_harmonic(x: &[f32], hz: f64, sr: f64) -> f64 {
        let s = spectrum_db(x);
        let bin_hz = sr / x.len() as f64;
        let mut worst = -400.0f64;
        for (k, &db) in s.iter().enumerate().skip(4) {
            let f = k as f64 * bin_hz;
            let h = (f / hz).round();
            if (f - h * hz).abs() > 6.0 * bin_hz { worst = worst.max(db); }
        }
        worst
    }

    #[test]
    fn saw_is_alias_free_across_the_keyboard() {
        let sr = 48000.0;
        let wt = WaveTable::classic(Classic::Saw, sr as f32);
        // includes non-12-TET pitches: the tables know nothing about keys
        for &hz in &[55.0, 220.0, 1000.0, 2637.0, 5000.0, 7777.7, 10000.0, 14000.0] {
            let w = worst_non_harmonic(&render(&wt, hz, sr, 1 << 15), hz, sr);
            assert!(w < -90.0, "saw at {hz} Hz: worst non-harmonic line {w:.1} dB");
        }
    }

    #[test]
    fn saw_keeps_its_top_octave() {
        // the level chosen for a note still carries harmonics up to at least 19 kHz at 48 kHz (no dull highs)
        let sr = 48000.0; let wt = WaveTable::classic(Classic::Saw, sr as f32);
        for &hz in &[110.0f64, 440.0, 1500.0] {
            let lv = wt.level_for(hz);
            let top = BASE_HZ * (lv as f64 / 3.0).exp2();
            let hmax = ((sr * 0.5 / top).ceil() - 1.0).min(MAX_HARM as f64);
            assert!(hmax * hz >= 19000.0 || hmax as usize == MAX_HARM, "{hz} Hz keeps harmonics only to {:.0} Hz", hmax * hz);
        }
    }

    #[test]
    fn sine_is_pure() {
        let sr = 48000.0; let wt = WaveTable::classic(Classic::Sine, sr as f32);
        let w = worst_non_harmonic(&render(&wt, 1234.5, sr, 1 << 15), 1234.5, sr);
        assert!(w < -94.0, "sine impurity {w:.1} dB"); // Hermite on a 4096 table: about -96 dB
    }
}
