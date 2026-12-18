//! Layers: a timbre placed somewhere (transpose, level, pan, its own range); a layer set sounds them together.
use serde::{Deserialize, Serialize};

#[derive(Clone, Debug, Serialize, Deserialize)]
#[serde(default)]
pub struct Layer { pub timbre: String, pub octave: i32, pub semi: f32, pub cents: f32, pub level: f32, pub pan: f32, pub bus: String }
impl Default for Layer { fn default() -> Self { Layer { timbre: String::new(), octave: 0, semi: 0.0, cents: 0.0, level: 1.0, pan: 0.0, bus: "master".into() } } }

impl Layer {
    /// Frequency ratio of this layer's transpose (no 12-TET assumption for cents; semitones are 2^(1/12) by definition of the unit).
    pub fn ratio(&self) -> f64 { (self.octave as f64 + self.semi as f64 / 12.0 + self.cents as f64 / 1200.0).exp2() }
}

#[derive(Clone, Debug, Serialize, Deserialize, Default)]
#[serde(default)]
pub struct LayerSet { pub id: String, pub layers: Vec<Layer> }
