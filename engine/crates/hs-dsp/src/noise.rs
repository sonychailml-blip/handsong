//! Seeded randomness (xoshiro128+, Blackman & Vigna; seeded by SplitMix64) and coloured noise
//! (white; pink by Paul Kellett's refined filter).
#[derive(Clone, Debug)]
pub struct Rng { s: [u32; 4] }

impl Rng {
    pub fn new(seed: u64) -> Self {
        let mut z = seed;
        let mut next = || { z = z.wrapping_add(0x9E3779B97F4A7C15); let mut x = z; x = (x ^ (x >> 30)).wrapping_mul(0xBF58476D1CE4E5B9); x = (x ^ (x >> 27)).wrapping_mul(0x94D049BB133111EB); x ^ (x >> 31) };
        let (a, b) = (next(), next());
        Rng { s: [a as u32, (a >> 32) as u32 | 1, b as u32, (b >> 32) as u32] }
    }
    #[inline]
    pub fn next_u32(&mut self) -> u32 {
        let r = self.s[0].wrapping_add(self.s[3]);
        let t = self.s[1] << 9;
        self.s[2] ^= self.s[0]; self.s[3] ^= self.s[1]; self.s[1] ^= self.s[2]; self.s[0] ^= self.s[3];
        self.s[2] ^= t; self.s[3] = self.s[3].rotate_left(11);
        r
    }
    /// Uniform in [0, 1).
    #[inline] pub fn unit(&mut self) -> f32 { (self.next_u32() >> 8) as f32 * (1.0 / 16777216.0) }
    /// Uniform in [-1, 1).
    #[inline] pub fn bipolar(&mut self) -> f32 { self.unit() * 2.0 - 1.0 }
}

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum NoiseColor { White, Pink }

#[derive(Clone, Debug)]
pub struct Noise { rng: Rng, b: [f32; 7] }

impl Noise {
    pub fn new(seed: u64) -> Self { Noise { rng: Rng::new(seed), b: [0.0; 7] } }
    #[inline]
    pub fn next(&mut self, c: NoiseColor) -> f32 {
        let w = self.rng.bipolar();
        match c {
            NoiseColor::White => w,
            NoiseColor::Pink => {
                let b = &mut self.b;
                b[0] = 0.99886 * b[0] + w * 0.0555179; b[1] = 0.99332 * b[1] + w * 0.0750759;
                b[2] = 0.96900 * b[2] + w * 0.1538520; b[3] = 0.86650 * b[3] + w * 0.3104856;
                b[4] = 0.55000 * b[4] + w * 0.5329522; b[5] = -0.7616 * b[5] - w * 0.0168980;
                let p = b[0] + b[1] + b[2] + b[3] + b[4] + b[5] + b[6] + w * 0.5362;
                b[6] = w * 0.115926;
                p * 0.11
            }
        }
    }
}
