//! The «va» timbre record: oscillator, noise, filter, envelope and LFO SLOTS plus a modulation matrix and macros.
//! Units are musical (Hz, ms, cents, semitones, 0..1), never engine internals, so any future engine can read it.
use serde::{Deserialize, Serialize};
use std::collections::BTreeMap;
use crate::{ModelError, TIMBRE_FORMAT, TIMBRE_VERSION};

pub type Names = BTreeMap<String, String>; // language → name

#[derive(Clone, Debug, Serialize, Deserialize)]
#[serde(default)]
pub struct Timbre {
    pub format: String,
    pub version: u32,
    pub id: String,
    pub name: Names,
    pub tags: Vec<String>,
    pub author: String,
    pub licence: String,
    pub voice: VoiceSettings,
    pub osc: Vec<Osc>,
    pub noise: NoiseSlot,
    pub filters: Vec<Filter>,
    pub routing: Routing,
    pub amp: Amp,
    pub env: Vec<Env>,
    pub lfo: Vec<Lfo>,
    pub mods: Vec<Mod>,
    pub macros: Vec<Macro>,
}

impl Default for Timbre {
    fn default() -> Self {
        Timbre { format: TIMBRE_FORMAT.into(), version: TIMBRE_VERSION, id: String::new(), name: Names::new(), tags: vec![],
            author: "Handsong".into(), licence: "Handsong factory".into(), voice: VoiceSettings::default(), osc: vec![Osc::default()],
            noise: NoiseSlot::default(), filters: vec![Filter::default()], routing: Routing::Serial, amp: Amp::default(),
            env: vec![Env::default()], lfo: vec![], mods: vec![], macros: vec![] }
    }
}

#[derive(Clone, Copy, Debug, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "lowercase")]
pub enum VoiceMode { Poly, Mono, Legato }

#[derive(Clone, Debug, Serialize, Deserialize)]
#[serde(default)]
pub struct VoiceSettings {
    pub mode: VoiceMode, pub polyphony: u32, pub glide_ms: f32, pub velocity: f32,
    /// "high": the oscillators run at twice the rate (FM sidebands and hard waves alias far less; ≈ 2× the oscillator cost).
    #[serde(skip_serializing_if = "Quality::is_normal")] pub quality: Quality,
}
impl Default for VoiceSettings { fn default() -> Self { VoiceSettings { mode: VoiceMode::Poly, polyphony: 16, glide_ms: 0.0, velocity: 0.6, quality: Quality::Normal } } }

#[derive(Clone, Copy, Debug, Default, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "lowercase")]
pub enum Quality { #[default] Normal, High }
impl Quality { pub fn is_normal(&self) -> bool { *self == Quality::Normal } }

#[derive(Clone, Copy, Debug, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "lowercase")]
pub enum Shape { Sine, Saw, Square, Triangle, Pulse, Table }

#[derive(Clone, Copy, Debug, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "lowercase")]
pub enum Route { F1, F2, Both, Dry }

#[derive(Clone, Debug, Serialize, Deserialize)]
#[serde(default)]
pub struct Osc {
    pub shape: Shape,
    pub level: f32,
    pub octave: i32,
    pub semi: f32,
    pub cents: f32,
    pub width: f32,       // pulse width 0..1
    pub unison: u32,
    pub detune: f32,      // total spread in cents
    pub spread: f32,      // stereo width 0..1
    pub phase_random: f32,
    pub route: Route,
    /// FM: an exact frequency ratio (×, after octave/semi/cents), the oscillator that modulates this one's phase
    /// (1..4, 0 = none), the modulation index in radians, and self-feedback in radians.
    pub ratio: f64,
    pub fm_from: u32,
    pub fm: f32,
    pub feedback: f32,
    /// `shape: table`: the wavetable set by name (factory) or "own" (then `harmonics`: per frame, the amplitudes of
    /// harmonics 1..n), and the position across its frames 0..1 (modulation destination `oscN.morph`).
    #[serde(skip_serializing_if = "String::is_empty")]
    pub table: String,
    pub morph: f32,
    #[serde(skip_serializing_if = "Vec::is_empty")]
    pub harmonics: Vec<Vec<f32>>,
}
impl Default for Osc {
    fn default() -> Self { Osc { shape: Shape::Saw, level: 0.8, octave: 0, semi: 0.0, cents: 0.0, width: 0.5, unison: 1, detune: 0.0, spread: 0.0, phase_random: 1.0, route: Route::F1, ratio: 1.0, fm_from: 0, fm: 0.0, feedback: 0.0, table: String::new(), morph: 0.0, harmonics: vec![] } }
}

#[derive(Clone, Copy, Debug, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "lowercase")]
pub enum NoiseColor { White, Pink }

#[derive(Clone, Debug, Serialize, Deserialize)]
#[serde(default)]
pub struct NoiseSlot { pub color: NoiseColor, pub level: f32, pub route: Route }
impl Default for NoiseSlot { fn default() -> Self { NoiseSlot { color: NoiseColor::White, level: 0.0, route: Route::F1 } } }

#[derive(Clone, Copy, Debug, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "lowercase")]
pub enum FilterKind { Ladder, Lp, Bp, Hp, Notch, Peak, Off }

#[derive(Clone, Debug, Serialize, Deserialize)]
#[serde(default)]
pub struct Filter { pub kind: FilterKind, pub cutoff: f32, pub reso: f32, pub drive: f32, pub keytrack: f32 }
impl Default for Filter { fn default() -> Self { Filter { kind: FilterKind::Ladder, cutoff: 2000.0, reso: 0.2, drive: 1.0, keytrack: 0.5 } } }

#[derive(Clone, Copy, Debug, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "lowercase")]
pub enum Routing { Serial, Parallel }

#[derive(Clone, Debug, Serialize, Deserialize)]
#[serde(default)]
pub struct Amp { pub level: f32, pub pan: f32 }
impl Default for Amp { fn default() -> Self { Amp { level: 0.7, pan: 0.0 } } }

#[derive(Clone, Debug, Serialize, Deserialize)]
#[serde(default)]
pub struct Env { pub a: f32, pub d: f32, pub s: f32, pub r: f32, pub curve: f32 } // ms, 0..1
impl Default for Env { fn default() -> Self { Env { a: 5.0, d: 300.0, s: 0.7, r: 400.0, curve: 0.5 } } }

#[derive(Clone, Copy, Debug, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "lowercase")]
pub enum LfoShape { Sine, Triangle, Sawup, Sawdown, Square, Samplehold, Smooth }

#[derive(Clone, Debug, Serialize, Deserialize)]
#[serde(default)]
pub struct Lfo {
    pub shape: LfoShape, pub rate: f32, pub delay_ms: f32, pub fade_ms: f32, pub retrigger: bool,
    /// A note value to follow the tempo (`passport::DIVISIONS`); "off" = `rate` in Hz.
    #[serde(skip_serializing_if = "is_off")] pub sync: String,
}
impl Default for Lfo { fn default() -> Self { Lfo { shape: LfoShape::Sine, rate: 5.0, delay_ms: 0.0, fade_ms: 0.0, retrigger: true, sync: "off".into() } } }
fn is_off(s: &String) -> bool { s.is_empty() || s == "off" }

/// One route of the modulation matrix: `src` → `dst` × depth (in the destination's unit: octaves, semitones, 0..1).
#[derive(Clone, Debug, Serialize, Deserialize)]
pub struct Mod { pub src: String, pub dst: String, pub depth: f32 }

#[derive(Clone, Debug, Serialize, Deserialize, Default)]
#[serde(default)]
pub struct Macro { pub name: Names, pub value: f32 }

impl Timbre {
    pub fn from_json(s: &str) -> Result<Self, ModelError> {
        let t: Timbre = serde_json::from_str(s).map_err(|e| ModelError(format!("timbre file: {e}")))?;
        if t.format != TIMBRE_FORMAT { return Err(ModelError(format!("not a timbre: format «{}»", t.format))); }
        if t.version > TIMBRE_VERSION { return Err(ModelError(format!("timbre «{}» is version {}, this engine reads up to {} — update Handsong", t.id, t.version, TIMBRE_VERSION))); }
        if t.id.is_empty() { return Err(ModelError("timbre without an id".into())); }
        Ok(t)
    }
    pub fn to_json(&self) -> String { serde_json::to_string_pretty(self).unwrap() }
    pub fn name_in(&self, lang: &str) -> &str { self.name.get(lang).or_else(|| self.name.get("en")).map(|s| s.as_str()).unwrap_or(&self.id) }
}
