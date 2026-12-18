//! Everything the engine is told, each with its exact sample frame inside the current buffer.
#[derive(Clone, Copy, Debug)]
pub struct Event { pub frame: u32, pub kind: EventKind }

#[derive(Clone, Copy, Debug)]
pub enum EventKind {
    /// A note through a layer set (every layer of the set sounds; frequency in Hz from the tuning layer).
    NoteOn { id: u64, set: u16, hz: f64, vel: f32 },
    NoteOff { id: u64 },
    /// Per-note expression: 0 x, 1 y, 2 z, 3 pressure (the hand's or an MPE controller's).
    NoteExpr { id: u64, dim: u8, value: f32 },
    /// Per-note retune (bend, slide); the layer ratios are kept.
    NoteHz { id: u64, hz: f64 },
    Macro { timbre: u16, index: u8, value: f32 },
    /// An effect parameter (index into its passport), value in its unit, at its exact frame.
    FxParam { chain: ChainRef, fx: u8, param: u8, value: f32 },
    AllNotesOff,
    Panic,
}

/// Which chain: a timbre slot's or a bus's (bus 0 = the master).
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum ChainRef { Slot(u16), Bus(u16) }

impl Event {
    pub fn at(frame: u32, kind: EventKind) -> Self { Event { frame, kind } }
}
