//! Handsong engine (ENGINE track, docs/engine/PLAN.md §5). Knows sample time only; every input is an explicit event.
//! The process path never allocates: voices, scratch buffers and tables are made when a program is compiled.
pub mod tables;
pub mod wavesets;
pub mod modmatrix;
pub mod program;
pub mod voice;
pub mod events;
pub mod master;
pub mod engine;
pub mod fx;
pub mod scene;

pub use engine::{BusFeed, Engine};
pub use events::{ChainRef, Event, EventKind};
pub use scene::{build_scene, Built};

/// Internal sub-block: control values are computed this often and ramped per sample inside it.
pub const BLOCK: usize = 32;
