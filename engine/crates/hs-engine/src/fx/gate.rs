//! Gate: opens when the detector (this signal, or a side-chain key) rises over the threshold, closes 4 dB below it
//! (hysteresis) after the hold time; `range` is how far a closed gate turns the level down. Attack and release are
//! ramps in the gain, so it never clicks. Zero latency (no lookahead).
use super::{Effect, ParamInfo};
use hs_dsp::math::{db_to_gain, gain_to_db};

pub const P: &[ParamInfo] = &[
    ParamInfo { key: "threshold", unit: "dB", min: -80.0, max: 0.0, def: -40.0 },
    ParamInfo { key: "range", unit: "dB", min: -80.0, max: 0.0, def: -80.0 },
    ParamInfo { key: "attack", unit: "ms", min: 0.1, max: 50.0, def: 1.0 },
    ParamInfo { key: "hold", unit: "ms", min: 0.0, max: 500.0, def: 20.0 },
    ParamInfo { key: "release", unit: "ms", min: 5.0, max: 2000.0, def: 100.0 },
];

pub struct Gate { sr: f32, th: f32, floor: f32, at: f32, hold_n: u32, rt: f32, env: f32, open: bool, hold: u32, g: f32 }
impl Gate {
    pub fn new(sr: f32) -> Self { let mut g = Gate { sr, th: -40.0, floor: 0.0, at: 0.0, hold_n: 0, rt: 0.0, env: 0.0, open: false, hold: 0, g: 0.0 }; g.set_defaults(); g.g = g.floor; g }
    fn run(&mut self, l: &mut [f32], r: &mut [f32], key: Option<(&[f32], &[f32])>) {
        let dec = (-1.0 / (0.005 * self.sr)).exp(); // the detector's own fall (5 ms)
        for i in 0..l.len() {
            let k = match key { Some((kl, kr)) => kl[i].abs().max(kr[i].abs()), None => l[i].abs().max(r[i].abs()) };
            self.env = if k > self.env { k } else { dec * self.env + (1.0 - dec) * k };
            let lv = gain_to_db(self.env);
            if lv > self.th { self.open = true; self.hold = self.hold_n; }
            else if self.open && lv < self.th - 4.0 { if self.hold > 0 { self.hold -= 1; } else { self.open = false; } }
            self.g = if self.open { (self.g + self.at).min(1.0) } else { (self.g - self.rt).max(self.floor) };
            l[i] *= self.g; r[i] *= self.g;
        }
    }
}
impl Effect for Gate {
    fn kind(&self) -> &'static str { "gate" }
    fn params(&self) -> &'static [ParamInfo] { P }
    fn set(&mut self, i: usize, v: f32) {
        // attack and release as linear ramps over the full range
        match i { 0 => self.th = v, 1 => self.floor = db_to_gain(v).min(1.0), 2 => self.at = 1.0 / (v * 0.001 * self.sr).max(1.0),
                  3 => self.hold_n = (v * 0.001 * self.sr) as u32, 4 => self.rt = 1.0 / (v * 0.001 * self.sr).max(1.0), _ => {} }
        if i == 1 { self.g = self.g.max(self.floor); }
    }
    fn process(&mut self, l: &mut [f32], r: &mut [f32]) { self.run(l, r, None); }
    fn keyed(&self) -> bool { true }
    fn process_key(&mut self, l: &mut [f32], r: &mut [f32], kl: &[f32], kr: &[f32]) { self.run(l, r, Some((kl, kr))); }
    fn reset(&mut self) { self.env = 0.0; self.open = false; self.hold = 0; self.g = self.floor; }
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn opens_on_the_key_and_closes_to_the_range() {
        let sr = 48000.0; let mut g = Gate::new(sr); g.set_key("range", -40.0); g.set_key("release", 10.0); g.set_key("hold", 0.0);
        let n = 4800; let (mut l, mut r) = (vec![0.5f32; n], vec![0.5f32; n]);
        let quiet = vec![0f32; n]; let loud = vec![0.5f32; n];
        g.process_key(&mut l, &mut r, &quiet, &quiet);
        assert!((l[n - 1] - 0.5 * 0.01).abs() < 1e-4, "closed: −40 dB, got {}", l[n - 1]);
        let (mut l, mut r) = (vec![0.5f32; n], vec![0.5f32; n]); g.process_key(&mut l, &mut r, &loud, &loud);
        assert!((l[n - 1] - 0.5).abs() < 1e-6, "open on the key, got {}", l[n - 1]);
    }
}
