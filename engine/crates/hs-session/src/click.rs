//! The click (a metronome): a short decaying sine on every beat, higher and louder on a bar's first beat. A pure
//! function of song frames, so each click starts on its beat's exact frame at any buffer size, through tempo ramps and
//! across the loop's seam (a click cut by the seam stops there; the one at the loop's start begins whole).
use crate::clock::{Clock, Metre};
use std::f64::consts::TAU;

/// How long a click lasts (s); its decay time (s).
pub const LEN: f64 = 0.03;
const DECAY: f64 = 0.005;

/// Add the clicks that sound in song frames `s0..s1` into `out[..s1 - s0]`, at `gain`.
pub fn add(clock: &Clock, metre: &Metre, sr: f64, s0: i64, s1: i64, gain: f32, out: &mut [f32]) {
    if s1 <= s0 || gain == 0.0 { return; }
    let len = (LEN * sr).round() as i64;
    let mut k = clock.beat((s0 - len).max(0) as f64 / sr).floor().max(0.0) as i64;
    loop {
        let bf = clock.frame(k as f64, sr);
        if bf >= s1 { break; }
        if bf + len > s0 {
            let accent = metre.bar_beat(k as f64).1.abs() < 1e-9;
            let (w, g) = if accent { (TAU * 1600.0 / sr, 1.0) } else { (TAU * 1000.0 / sr, 0.6) };
            for f in bf.max(s0)..(bf + len).min(s1) {
                let t = (f - bf) as f64;
                out[(f - s0) as usize] += gain * (g * (w * t).sin() * (-t / (DECAY * sr)).exp()) as f32;
            }
        }
        k += 1;
    }
}
