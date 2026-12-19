//! A scene: everything that sounds, as data — buses (each with a chain, a level, an output and sends), timbre slots
//! (a timbre placed on a bus with its own chain), layer sets (one trigger sounds several slots, each transposed, with its
//! own level and pan) and scene macros (one knob moves several targets). The player, the plugin, the window and the
//! renderer build their engine from this one record. Timbres are named by id; a scene may carry full copies of them
//! (`timbres`), so a saved scene still plays where the id is unknown (rule #37).
use serde::{Deserialize, Serialize};
use std::collections::BTreeMap;
use crate::{HandMap, ModelError, Names, Song, Timbre};

pub const SCENE_FORMAT: &str = "handsong/scene";
pub const SCENE_VERSION: u32 = 1;

#[derive(Clone, Debug, Serialize, Deserialize)]
#[serde(default)]
pub struct Scene {
    pub format: String,
    pub version: u32,
    pub id: String,
    pub name: Names,
    pub master: MasterRec,
    pub buses: Vec<BusRec>,
    pub slots: Vec<SlotRec>,
    pub sets: Vec<LayerSet>,
    pub macros: Vec<SceneMacro>,
    pub timbres: Vec<Timbre>,
    /// Beats per minute for everything that follows the tempo (synced delays, tremolos, LFOs); a host's tempo wins in a plugin.
    #[serde(skip_serializing_if = "is_120")] pub tempo: f32,
    /// What plays over time on this sound (tracks, tempo map, loop brace); a scene without one is played by hand only.
    #[serde(skip_serializing_if = "Option::is_none")] pub song: Option<Song>,
    /// How the hands play this sound (pinches → notes, axes → any targets); setup data, not song data.
    #[serde(skip_serializing_if = "Option::is_none")] pub hands: Option<HandMap>,
}
fn is_120(t: &f32) -> bool { *t == 120.0 }
impl Default for Scene {
    fn default() -> Self {
        Scene { format: SCENE_FORMAT.into(), version: SCENE_VERSION, id: String::new(), name: Names::new(), master: MasterRec::default(),
                buses: vec![], slots: vec![], sets: vec![], macros: vec![], timbres: vec![], tempo: 120.0, song: None, hands: None }
    }
}

/// One effect in a chain: its kind, the parameters that differ from the defaults (by key, in the parameter's unit),
/// for a compressor or gate on a bus or the master an optional side-chain `key` (the bus it listens to), and for a
/// `split` its branches.
#[derive(Clone, Debug, Serialize, Deserialize, Default)]
#[serde(default)]
pub struct FxRec {
    pub kind: String, pub set: BTreeMap<String, f32>,
    #[serde(skip_serializing_if = "String::is_empty")] pub key: String,
    /// A `split`: its parallel branches, each a chain (empty = the clean signal); summed.
    #[serde(skip_serializing_if = "Vec::is_empty")] pub branches: Vec<Vec<FxRec>>,
}

#[derive(Clone, Debug, Serialize, Deserialize)]
#[serde(default)]
pub struct MasterRec { pub gain: f32, pub chain: Vec<FxRec> }
impl Default for MasterRec { fn default() -> Self { MasterRec { gain: 1.0, chain: vec![] } } }

/// A bus. `out` and every send name the master ("master") or another bus; there must be no loop.
#[derive(Clone, Debug, Serialize, Deserialize)]
#[serde(default)]
pub struct BusRec { pub id: String, pub out: String, pub gain: f32, pub chain: Vec<FxRec>, pub sends: Vec<SendRec> }
impl Default for BusRec { fn default() -> Self { BusRec { id: String::new(), out: "master".into(), gain: 1.0, chain: vec![], sends: vec![] } } }

#[derive(Clone, Debug, Serialize, Deserialize, Default)]
#[serde(default)]
pub struct SendRec { pub to: String, pub level: f32 }

/// A timbre slot: the timbre (by id), the bus it plays into, its level and its own chain.
#[derive(Clone, Debug, Serialize, Deserialize)]
#[serde(default)]
pub struct SlotRec { pub id: String, pub timbre: String, pub bus: String, pub gain: f32, pub chain: Vec<FxRec> }
impl Default for SlotRec { fn default() -> Self { SlotRec { id: String::new(), timbre: String::new(), bus: "master".into(), gain: 1.0, chain: vec![] } } }

/// A layer: a slot sounded by a set, transposed by octave + semitones + cents and an exact ratio (3/2 → 1.5).
#[derive(Clone, Debug, Serialize, Deserialize)]
#[serde(default)]
pub struct Layer { pub slot: String, pub octave: i32, pub semi: f32, pub cents: f32, pub ratio: f64, pub level: f32, pub pan: f32 }
impl Default for Layer { fn default() -> Self { Layer { slot: String::new(), octave: 0, semi: 0.0, cents: 0.0, ratio: 1.0, level: 1.0, pan: 0.0 } } }

impl Layer {
    /// Frequency ratio of this layer (semitones are 2^(1/12) by definition of the unit; any tuning uses `ratio` or cents).
    pub fn ratio(&self) -> f64 { self.ratio * (self.octave as f64 + self.semi as f64 / 12.0 + self.cents as f64 / 1200.0).exp2() }
}

#[derive(Clone, Debug, Serialize, Deserialize, Default)]
#[serde(default)]
pub struct LayerSet { pub id: String, pub name: Names, pub layers: Vec<Layer> }

/// A scene macro: one value 0..1 moves every target from `from` to `to` (a slot's timbre macro, or an effect parameter
/// in its own unit). `fx` names a chain place: "slot:<id>/<n>", "bus:<id>/<n>" or "master/<n>" (n counts from 0).
#[derive(Clone, Debug, Serialize, Deserialize, Default)]
#[serde(default)]
pub struct SceneMacro { #[serde(skip_serializing_if = "String::is_empty")] pub id: String, pub name: Names, pub value: f32, pub to: Vec<MacroTarget> }

#[derive(Clone, Debug, Serialize, Deserialize)]
#[serde(default)]
pub struct MacroTarget { pub slot: String, #[serde(rename = "macro")] pub macro_n: Option<u8>, pub fx: String, pub param: String, pub from: f32, pub to: f32 }
impl Default for MacroTarget { fn default() -> Self { MacroTarget { slot: String::new(), macro_n: None, fx: String::new(), param: String::new(), from: 0.0, to: 1.0 } } }

impl Scene {
    pub fn from_json(s: &str) -> Result<Self, ModelError> {
        let t: Scene = serde_json::from_str(s).map_err(|e| ModelError(format!("scene file: {e}")))?;
        if t.format != SCENE_FORMAT { return Err(ModelError(format!("not a scene: format «{}»", t.format))); }
        if t.version > SCENE_VERSION { return Err(ModelError(format!("scene «{}» is version {}, this engine reads up to {} — update Handsong", t.id, t.version, SCENE_VERSION))); }
        if t.id.is_empty() { return Err(ModelError("scene without an id".into())); }
        if let Some(s) = &t.song { s.check().map_err(|x| ModelError(format!("scene «{}», song: {}", t.id, x.0)))?; }
        if let Some(h) = &t.hands { h.check().map_err(|x| ModelError(format!("scene «{}», hands: {}", t.id, x.0)))?; }
        Ok(t)
    }
    pub fn to_json(&self) -> String { serde_json::to_string_pretty(self).unwrap() }
    pub fn name_in(&self, lang: &str) -> &str { self.name.get(lang).or_else(|| self.name.get("en")).map(|s| s.as_str()).unwrap_or(&self.id) }
    /// A copy that carries every timbre it names (taken from `lib` unless already carried), so it plays anywhere.
    pub fn self_contained(&self, lib: &[Timbre]) -> Result<Scene, ModelError> {
        let mut s = self.clone();
        for sl in &self.slots {
            if s.timbres.iter().any(|t| t.id == sl.timbre) { continue; }
            let t = lib.iter().find(|t| t.id == sl.timbre).ok_or_else(|| ModelError(format!("slot «{}»: no timbre «{}»", sl.id, sl.timbre)))?;
            s.timbres.push(t.clone());
        }
        Ok(s)
    }
}
