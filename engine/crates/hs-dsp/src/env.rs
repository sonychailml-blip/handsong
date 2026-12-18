//! ADSR envelope: each stage is a one-pole approach to an overshoot target (analogue-style curves). The curve
//! amount sets how far the target overshoots: small = strongly exponential, large = nearly linear.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
enum Stage { Idle, Attack, Decay, Sustain, Release }

#[derive(Clone, Copy, Debug)]
pub struct AdsrParams { pub attack: f32, pub decay: f32, pub sustain: f32, pub release: f32, pub curve: f32 } // seconds, 0..1

impl Default for AdsrParams { fn default() -> Self { AdsrParams { attack: 0.005, decay: 0.3, sustain: 0.7, release: 0.3, curve: 0.5 } } }

#[derive(Clone, Copy, Debug)]
pub struct Adsr {
    pub level: f32,
    stage: Stage,
    sustain: f32,
    a: (f32, f32), d: (f32, f32), r: (f32, f32), // (coef, base)
}

fn stage_coef(time_s: f32, sr: f32, ratio: f32) -> f32 {
    let n = (time_s * sr).max(1.0);
    (-((1.0 + ratio) / ratio).ln() / n).exp()
}

impl Adsr {
    pub fn new() -> Self { Adsr { level: 0.0, stage: Stage::Idle, sustain: 0.7, a: (0.0, 1.0), d: (0.0, 0.0), r: (0.0, 0.0) } }
    pub fn set(&mut self, p: &AdsrParams, sr: f32) {
        let ra = 0.02 + 2.0 * p.curve.clamp(0.0, 1.0);          // attack: from very convex to almost linear
        let rd = 0.0001 + 0.05 * p.curve.clamp(0.0, 1.0).powi(2); // decay/release: exponential
        self.sustain = p.sustain.clamp(0.0, 1.0);
        let ca = stage_coef(p.attack, sr, ra); self.a = (ca, (1.0 + ra) * (1.0 - ca));
        let cd = stage_coef(p.decay, sr, rd); self.d = (cd, (self.sustain - rd) * (1.0 - cd));
        let cr = stage_coef(p.release, sr, rd); self.r = (cr, -rd * (1.0 - cr));
    }
    /// Start (from the current level: no click on retrigger).
    pub fn gate_on(&mut self) { self.stage = Stage::Attack; }
    pub fn gate_off(&mut self) { if self.stage != Stage::Idle { self.stage = Stage::Release; } }
    pub fn idle(&self) -> bool { self.stage == Stage::Idle }
    pub fn released(&self) -> bool { matches!(self.stage, Stage::Release | Stage::Idle) }
    #[inline]
    pub fn next(&mut self) -> f32 {
        match self.stage {
            Stage::Idle => {}
            Stage::Attack => { self.level = self.a.1 + self.level * self.a.0; if self.level >= 1.0 { self.level = 1.0; self.stage = Stage::Decay; } }
            Stage::Decay => { self.level = self.d.1 + self.level * self.d.0; if self.level <= self.sustain { self.level = self.sustain; self.stage = Stage::Sustain; } }
            Stage::Sustain => { self.level = self.sustain; }
            Stage::Release => { self.level = self.r.1 + self.level * self.r.0; if self.level <= 1e-5 { self.level = 0.0; self.stage = Stage::Idle; } }
        }
        self.level
    }
    /// Fill a buffer; returns the last value.
    pub fn run(&mut self, out: &mut [f32]) -> f32 { for v in out.iter_mut() { *v = self.next(); } self.level }
}

impl Default for Adsr { fn default() -> Self { Self::new() } }

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn attack_time_is_respected() {
        let sr = 48000.0; let mut e = Adsr::new();
        e.set(&AdsrParams { attack: 0.01, decay: 0.1, sustain: 0.5, release: 0.1, curve: 0.5 }, sr);
        e.gate_on(); let mut n = 0; while e.next() < 1.0 { n += 1; assert!(n < 2000); }
        assert!((n as f32 - 480.0).abs() <= 2.0, "attack took {n} samples");
    }
    #[test]
    fn release_ends_idle_and_retrigger_has_no_jump() {
        let sr = 48000.0; let mut e = Adsr::new(); e.set(&AdsrParams::default(), sr);
        e.gate_on(); for _ in 0..1000 { e.next(); }
        e.gate_off(); for _ in 0..100 { e.next(); }
        let before = e.level; e.gate_on(); let after = e.next();
        assert!(after >= before && after - before < 0.05);
        e.gate_off(); for _ in 0..(sr as usize * 3) { e.next(); }
        assert!(e.idle());
    }
}
