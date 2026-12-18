//! Handsong engine (ENGINE track, docs/engine/PLAN.md §5). Knows sample time only; every input is an explicit event.
//! The process path never allocates: voices, scratch buffers and tables are made when a program is compiled.
pub mod tables;
pub mod modmatrix;
pub mod program;
pub mod voice;
pub mod events;
pub mod master;
pub mod engine;
pub mod fx;

pub use engine::Engine;
pub use events::{Event, EventKind};

/// Internal sub-block: control values are computed this often and ramped per sample inside it.
pub const BLOCK: usize = 32;
