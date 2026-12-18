//! Effects: every module takes stereo audio in place, declares its parameters (a passport) and can sit anywhere in a
//! chain — on a layer, a timbre, a group, a track or the master, in any order. Setup (make, set) runs off the audio thread.
pub mod biquad;
pub mod delay;
pub mod chorus;
pub mod reverb;
pub mod eq;
pub mod comp;
pub mod saturate;
pub mod utility;
pub mod flanger;
pub mod phaser;
pub mod tremolo;
pub mod gate;
pub mod limiter;
pub mod split;

#[derive(Clone, Copy, Debug)]
pub struct ParamInfo { pub key: &'static str, pub unit: &'static str, pub min: f32, pub max: f32, pub def: f32 }

pub trait Effect: Send {
    fn kind(&self) -> &'static str;
    fn params(&self) -> &'static [ParamInfo];
    /// Set parameter `i` (index into `params()`), value in its unit. Real-time safe.
    fn set(&mut self, i: usize, v: f32);
    fn process(&mut self, l: &mut [f32], r: &mut [f32]);
    fn reset(&mut self);
    /// Set by key (setup paths); false when the key is unknown.
    fn set_key(&mut self, key: &str, v: f32) -> bool {
        match self.params().iter().position(|p| p.key == key) {
            Some(i) => { let p = self.params()[i]; self.set(i, v.clamp(p.min, p.max)); true }
            None => false,
        }
    }
    fn set_defaults(&mut self) { for (i, p) in self.params().iter().enumerate() { self.set(i, p.def); } }
    /// True when the effect can listen to a side-chain key (another bus) instead of its own input.
    fn keyed(&self) -> bool { false }
    /// Process with a key signal (same length); effects without a key input ignore it.
    fn process_key(&mut self, l: &mut [f32], r: &mut [f32], _kl: &[f32], _kr: &[f32]) { self.process(l, r) }
    /// A split's branches (setup only); None for every other effect.
    fn branches(&mut self) -> Option<&mut Vec<Chain>> { None }
    /// The delay this effect adds, in samples (a lookahead, an oversampler); the engine delays every parallel path
    /// to match. Fixed between builds: a setting that changes it rebuilds (`REBUILDS`).
    fn latency(&self) -> usize { 0 }
    /// Called once after setup (a split aligns its branches here; allocates).
    fn built(&mut self) {}
    /// The tempo changed (beats per minute): synced settings follow. Real-time safe.
    fn tempo(&mut self, _bpm: f32) {}
}

/// A note value's length in beats from a parameter's index into `passport::DIVISIONS` (0 = free: None).
pub fn beats(index: f32) -> Option<f64> {
    let i = index.round() as usize; hs_model::passport::DIVISION_BEATS.get(i).copied().filter(|b| *b > 0.0)
}

/// Settings that change an effect's latency or structure: an edit of one rebuilds instead of moving live.
pub const REBUILDS: &[(&str, &str)] = &[("saturate", "quality")];

/// Dry and wet gains for a mix 0..1: the dry stays full up to the middle, the wet reaches full at the middle.
#[inline] pub fn dry_wet(mix: f32) -> (f32, f32) { ((2.0 * (1.0 - mix)).min(1.0), (2.0 * mix).min(1.0)) }

/// Make an effect by its kind id.
pub fn make(kind: &str, sr: f32) -> Option<Box<dyn Effect>> {
    let mut e: Box<dyn Effect> = match kind {
        "delay" => Box::new(delay::Delay::new(sr)),
        "chorus" => Box::new(chorus::Chorus::new(sr)),
        "reverb" => Box::new(reverb::Reverb::new(sr)),
        "eq" => Box::new(eq::Eq::new(sr)),
        "compressor" => Box::new(comp::Compressor::new(sr)),
        "saturate" => Box::new(saturate::Saturate::new(sr)),
        "utility" => Box::new(utility::Utility::new()),
        "flanger" => Box::new(flanger::Flanger::new(sr)),
        "phaser" => Box::new(phaser::Phaser::new(sr)),
        "tremolo" => Box::new(tremolo::Tremolo::new(sr)),
        "gate" => Box::new(gate::Gate::new(sr)),
        "limiter" => Box::new(limiter::Limiter::new(sr)),
        "split" => Box::new(split::Split::new()),
        _ => return None,
    };
    e.set_defaults();
    Some(e)
}

/// An effect kind's parameter passport, without making the effect (for the UI side and for live edits).
pub fn params_of(kind: &str) -> Option<&'static [ParamInfo]> {
    Some(match kind { "delay" => delay::P, "chorus" => chorus::P, "reverb" => reverb::P, "eq" => eq::P, "compressor" => comp::P,
                      "saturate" => saturate::P, "utility" => utility::P,
                      "flanger" => flanger::P, "phaser" => phaser::P, "tremolo" => tremolo::P, "gate" => gate::P, "limiter" => limiter::P, "split" => split::P, _ => return None })
}

pub const KINDS: &[&str] = &["delay", "chorus", "reverb", "eq", "compressor", "saturate", "utility", "flanger", "phaser", "tremolo", "gate", "limiter", "split"];
/// The kinds that take a side-chain key.
pub const KEYED: &[&str] = &["compressor", "gate"];

/// An ordered list of effects; `keys[i]` = the bus whose signal keys effect i (a side-chain), if any.
#[derive(Default)]
pub struct Chain { pub fx: Vec<Box<dyn Effect>>, pub keys: Vec<Option<u16>> }

impl Chain {
    pub fn process(&mut self, l: &mut [f32], r: &mut [f32]) { for e in self.fx.iter_mut() { e.process(l, r); } }
    /// With side-chain keys: `key(bus)` hands the key bus's signal (already processed this sub-block).
    pub fn process_keyed<'a>(&mut self, l: &mut [f32], r: &mut [f32], key: impl Fn(u16) -> Option<(&'a [f32], &'a [f32])>) {
        for (i, e) in self.fx.iter_mut().enumerate() {
            match self.keys.get(i).copied().flatten().and_then(&key) { Some((kl, kr)) => e.process_key(l, r, kl, kr), None => e.process(l, r) }
        }
    }
    pub fn reset(&mut self) { for e in self.fx.iter_mut() { e.reset(); } }
    pub fn is_empty(&self) -> bool { self.fx.is_empty() }
    pub fn tempo(&mut self, bpm: f32) { for e in self.fx.iter_mut() { e.tempo(bpm); } }
    /// The chain's delay: the sum of its effects'.
    pub fn latency(&self) -> usize { self.fx.iter().map(|e| e.latency()).sum() }
}

#[cfg(test)]
mod tests {
    use super::*;
    /// Every effect: silence in → silence out, finite under extreme settings, an impulse response that ends.
    #[test]
    fn every_effect_is_stable_at_every_extreme() {
        let sr = 48000.0;
        for k in KINDS {
            for corner in 0..3 {
                let mut e = make(k, sr).unwrap();
                assert_eq!(params_of(k).unwrap().len(), e.params().len(), "{k}: passport");
                for i in 0..e.params().len() { let p = e.params()[i]; e.set(i, match corner { 0 => p.min, 1 => p.max, _ => p.def }); }
                let (mut l, mut r) = (vec![0f32; 256], vec![0f32; 256]);
                e.process(&mut l, &mut r);
                assert!(l.iter().chain(r.iter()).all(|v| v.abs() < 1e-6), "{k}: silence in, noise out");
                let mut peak = 0f32;
                for b in 0..400 {
                    let (mut l, mut r) = (vec![0f32; 240], vec![0f32; 240]);
                    if b == 0 { l[0] = 1.0; r[0] = 1.0; }
                    e.process(&mut l, &mut r);
                    for v in l.iter().chain(r.iter()) { assert!(v.is_finite(), "{k} corner {corner}: not finite"); peak = peak.max(v.abs()); }
                }
                assert!(peak < 64.0, "{k} corner {corner}: impulse peak {peak}");
            }
        }
    }
}
