//! Handsong model: every record a person can make, as data with a permanent id (rule #37).
//! Readers accept missing fields (defaults) and refuse a newer format version in words.
pub mod timbre;
pub mod scene;
pub mod factory;
pub mod project;
pub mod passport;
pub mod chain;
pub mod song;
pub mod hands;
pub mod tuning;
pub use timbre::*;
pub use scene::*;
pub use chain::*;
pub use song::*;
pub use hands::*;

pub const TIMBRE_FORMAT: &str = "handsong/timbre-va";
pub const TIMBRE_VERSION: u32 = 1;

#[derive(Debug)]
pub struct ModelError(pub String);
impl std::fmt::Display for ModelError { fn fmt(&self, f: &mut std::fmt::Formatter) -> std::fmt::Result { f.write_str(&self.0) } }
impl std::error::Error for ModelError {}
