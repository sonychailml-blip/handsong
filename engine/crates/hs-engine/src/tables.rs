//! The shared band-limited tables of one sample rate (built once, read by every voice).
use hs_dsp::wavetable::{Classic, WaveTable};
use std::sync::Arc;

pub struct Tables { pub sine: WaveTable, pub saw: WaveTable, pub square: WaveTable, pub triangle: WaveTable }

impl Tables {
    pub fn new(sr: f32) -> Arc<Self> {
        Arc::new(Tables { sine: WaveTable::classic(Classic::Sine, sr), saw: WaveTable::classic(Classic::Saw, sr),
            square: WaveTable::classic(Classic::Square, sr), triangle: WaveTable::classic(Classic::Triangle, sr) })
    }
}
