//! Biquad sections from the published «Audio EQ Cookbook» formulas (R. Bristow-Johnson), transposed direct form II.
#[derive(Clone, Copy, Debug, Default)]
pub struct Biquad { b0: f32, b1: f32, b2: f32, a1: f32, a2: f32, z1: f32, z2: f32 }

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum Kind { Lowpass, Highpass, Peak, LowShelf, HighShelf }

impl Biquad {
    pub fn set(&mut self, kind: Kind, hz: f32, q: f32, gain_db: f32, sr: f32) {
        let w = std::f64::consts::TAU * (hz as f64 / sr as f64).clamp(1e-5, 0.49);
        let (c, s) = (w.cos(), w.sin()); let q = (q as f64).max(0.05);
        let a = 10f64.powf(gain_db as f64 / 40.0); let al = s / (2.0 * q);
        let (b0, b1, b2, a0, a1, a2) = match kind {
            Kind::Lowpass => ((1.0 - c) / 2.0, 1.0 - c, (1.0 - c) / 2.0, 1.0 + al, -2.0 * c, 1.0 - al),
            Kind::Highpass => ((1.0 + c) / 2.0, -(1.0 + c), (1.0 + c) / 2.0, 1.0 + al, -2.0 * c, 1.0 - al),
            Kind::Peak => (1.0 + al * a, -2.0 * c, 1.0 - al * a, 1.0 + al / a, -2.0 * c, 1.0 - al / a),
            Kind::LowShelf => { let sq = 2.0 * a.sqrt() * al;
                (a * ((a + 1.0) - (a - 1.0) * c + sq), 2.0 * a * ((a - 1.0) - (a + 1.0) * c), a * ((a + 1.0) - (a - 1.0) * c - sq),
                 (a + 1.0) + (a - 1.0) * c + sq, -2.0 * ((a - 1.0) + (a + 1.0) * c), (a + 1.0) + (a - 1.0) * c - sq) }
            Kind::HighShelf => { let sq = 2.0 * a.sqrt() * al;
                (a * ((a + 1.0) + (a - 1.0) * c + sq), -2.0 * a * ((a - 1.0) + (a + 1.0) * c), a * ((a + 1.0) + (a - 1.0) * c - sq),
                 (a + 1.0) - (a - 1.0) * c + sq, 2.0 * ((a - 1.0) - (a + 1.0) * c), (a + 1.0) - (a - 1.0) * c - sq) }
        };
        self.b0 = (b0 / a0) as f32; self.b1 = (b1 / a0) as f32; self.b2 = (b2 / a0) as f32; self.a1 = (a1 / a0) as f32; self.a2 = (a2 / a0) as f32;
    }
    #[inline] pub fn tick(&mut self, x: f32) -> f32 {
        let y = self.b0 * x + self.z1; self.z1 = self.b1 * x - self.a1 * y + self.z2; self.z2 = self.b2 * x - self.a2 * y; y
    }
    pub fn reset(&mut self) { self.z1 = 0.0; self.z2 = 0.0; }
}
