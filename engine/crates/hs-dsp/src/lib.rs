//! Handsong DSP kernels (ENGINE track). Every kernel is written from published methods (rule #32):
//! band-limited wavetables by inverse FFT, Hermite interpolation, TPT/ZDF filters (Zavalishin, Simper),
//! one-pole envelopes, xoshiro noise, Kellett's pink filter. Process paths never allocate.
pub mod math;
pub mod fft;
pub mod smooth;
pub mod wavetable;
pub mod osc;
pub mod filter;
pub mod env;
pub mod lfo;
pub mod noise;
pub mod delay;
pub mod halfband;
pub mod resample;
