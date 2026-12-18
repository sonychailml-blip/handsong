//! Small numeric helpers shared by every kernel.
pub const PI: f64 = std::f64::consts::PI;
pub const TAU: f64 = std::f64::consts::TAU;

#[inline] pub fn db_to_gain(db: f32) -> f32 { 10f32.powf(db / 20.0) }
#[inline] pub fn gain_to_db(g: f32) -> f32 { 20.0 * g.abs().max(1e-12).log10() }
#[inline] pub fn semis_to_ratio(s: f64) -> f64 { (s / 12.0).exp2() }

/// tanh by a 7/6 continued fraction (Lambert); |error| < 2e-4 inside ±4.97, exact saturation outside.
#[inline]
pub fn fast_tanh(x: f32) -> f32 {
    let x = x.clamp(-4.97, 4.97);
    let x2 = x * x;
    let a = x * (135135.0 + x2 * (17325.0 + x2 * (378.0 + x2)));
    let b = 135135.0 + x2 * (62370.0 + x2 * (3150.0 + x2 * 28.0));
    a / b
}

/// Equal-power pan: -1 left … +1 right → (gain L, gain R).
#[inline]
pub fn pan_gains(pan: f32) -> (f32, f32) {
    let a = (pan.clamp(-1.0, 1.0) + 1.0) * (std::f32::consts::PI * 0.25);
    (a.cos(), a.sin())
}

/// Flush denormals: on x86 set FTZ and DAZ for this thread (call once on the audio thread).
pub fn denormals_off() {
    #[cfg(target_arch = "x86_64")]
    #[allow(deprecated)]
    unsafe {
        use std::arch::x86_64::{_mm_getcsr, _mm_setcsr};
        _mm_setcsr(_mm_getcsr() | 0x8040); // FTZ (bit 15) | DAZ (bit 6)
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn tanh_error_small() {
        let mut worst = 0f32;
        for i in -6000..=6000 {
            let x = i as f32 / 1000.0;
            worst = worst.max((fast_tanh(x) - x.tanh()).abs());
        }
        assert!(worst < 2e-4, "fast_tanh worst error {worst}");
    }
    #[test]
    fn pan_is_equal_power() {
        for i in -10..=10 {
            let (l, r) = pan_gains(i as f32 / 10.0);
            assert!((l * l + r * r - 1.0).abs() < 1e-6);
        }
    }
}
