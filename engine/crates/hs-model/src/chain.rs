//! A chain preset (`handsong/chain` v1): a named list of effects to drop into any chain — a slot's, a bus's, the
//! master's or a split's branch. Factory presets ship with the program; a person's own are `u.<id>` (rule #37).
//! A side-chain key names a bus of one scene, so a preset carries none.
use serde::{Deserialize, Serialize};
use crate::{FxRec, ModelError, Names};

pub const CHAIN_FORMAT: &str = "handsong/chain";
pub const CHAIN_VERSION: u32 = 1;

#[derive(Clone, Debug, Serialize, Deserialize)]
#[serde(default)]
pub struct ChainPreset {
    pub format: String,
    pub version: u32,
    pub id: String,
    pub name: Names,
    #[serde(skip_serializing_if = "Vec::is_empty")] pub tags: Vec<String>,
    pub chain: Vec<FxRec>,
}
impl Default for ChainPreset {
    fn default() -> Self { ChainPreset { format: CHAIN_FORMAT.into(), version: CHAIN_VERSION, id: String::new(), name: Names::new(), tags: vec![], chain: vec![] } }
}

impl ChainPreset {
    pub fn from_json(s: &str) -> Result<Self, ModelError> {
        let c: ChainPreset = serde_json::from_str(s).map_err(|e| ModelError(format!("chain preset file: {e}")))?;
        if c.format != CHAIN_FORMAT { return Err(ModelError(format!("not a chain preset: format «{}»", c.format))); }
        if c.version > CHAIN_VERSION { return Err(ModelError(format!("chain preset «{}» is version {}, this engine reads up to {} — update Handsong", c.id, c.version, CHAIN_VERSION))); }
        if c.id.is_empty() { return Err(ModelError("chain preset without an id".into())); }
        if c.chain.is_empty() { return Err(ModelError(format!("chain preset «{}» holds no effect", c.id))); }
        if has_key(&c.chain) { return Err(ModelError(format!("chain preset «{}»: a side-chain key belongs to a scene, not a preset", c.id))); }
        Ok(c)
    }
    pub fn to_json(&self) -> String { serde_json::to_string_pretty(self).unwrap() }
    pub fn name_in(&self, lang: &str) -> &str { self.name.get(lang).or_else(|| self.name.get("en")).map(|s| s.as_str()).unwrap_or(&self.id) }
    /// A preset from a chain as it stands: keys removed (they name buses of that scene).
    pub fn of(id: &str, name: Names, chain: &[FxRec]) -> ChainPreset {
        ChainPreset { id: id.into(), name, chain: chain.iter().map(unkeyed).collect(), ..Default::default() }
    }
}
fn has_key(c: &[FxRec]) -> bool { c.iter().any(|f| !f.key.is_empty() || f.branches.iter().any(|b| has_key(b))) }
fn unkeyed(f: &FxRec) -> FxRec { FxRec { key: String::new(), branches: f.branches.iter().map(|b| b.iter().map(unkeyed).collect()).collect(), ..f.clone() } }
