//! The one door between beats and time (rule #35's single door, carried over): a tempo map of steps and ramps,
//! answered in closed form both ways, and the metre (bars). A ramp moves the tempo evenly per beat, so inside it
//! dt/db = 60 / (bpm0 + k·(b − b0)): t = t0 + 60/k · ln(bpm(b)/bpm0), and back b = b0 + bpm0·(e^(k(t − t0)/60) − 1)/k.
use hs_model::{MetrePoint, TempoPoint};

#[derive(Clone, Copy, Debug)]
struct Seg { b0: f64, t0: f64, bpm0: f64, k: f64 }

#[derive(Clone, Debug)]
pub struct Clock { segs: Vec<Seg> }

impl Clock {
    pub fn constant(bpm: f64) -> Clock { Clock { segs: vec![Seg { b0: 0.0, t0: 0.0, bpm0: bpm, k: 0.0 }] } }
    /// From a song's tempo points (checked by the song: first at 0, rising beats, bpm in range); empty = `bpm`.
    pub fn new(points: &[TempoPoint], bpm: f64) -> Clock {
        if points.is_empty() { return Clock::constant(bpm); }
        let mut segs: Vec<Seg> = Vec::with_capacity(points.len());
        for (i, p) in points.iter().enumerate() {
            let k = match points.get(i + 1) { Some(n) if p.ramp => (n.bpm - p.bpm) / (n.beat - p.beat), _ => 0.0 };
            let t0 = match segs.last() { Some(s) => s.sec(p.beat), None => 0.0 };
            segs.push(Seg { b0: p.beat, t0, bpm0: p.bpm, k });
        }
        Clock { segs }
    }
    fn at_beat(&self, b: f64) -> &Seg { let i = self.segs.partition_point(|s| s.b0 <= b); &self.segs[i.max(1) - 1] }
    fn at_sec(&self, t: f64) -> &Seg { let i = self.segs.partition_point(|s| s.t0 <= t); &self.segs[i.max(1) - 1] }
    /// Seconds from the song's start to beat `b` (before 0: the first tempo, held).
    pub fn sec(&self, b: f64) -> f64 { let s = self.at_beat(b); if b < s.b0 { s.t0 + (b - s.b0) * 60.0 / s.bpm0 } else { s.sec(b) } }
    /// The beat at `t` seconds.
    pub fn beat(&self, t: f64) -> f64 { let s = self.at_sec(t); if t < s.t0 { s.b0 + (t - s.t0) * s.bpm0 / 60.0 } else { s.beat(t) } }
    /// The tempo at beat `b`.
    pub fn bpm(&self, b: f64) -> f64 { let s = self.at_beat(b); s.bpm0 + s.k * (b - s.b0).max(0.0) }
    /// Sample frame of beat `b` at rate `sr` (rounded to the nearest frame).
    pub fn frame(&self, b: f64, sr: f64) -> i64 { (self.sec(b) * sr).round() as i64 }
    pub fn ramps(&self) -> bool { self.segs.len() > 1 || self.segs.iter().any(|s| s.k != 0.0) }
}

impl Seg {
    fn sec(&self, b: f64) -> f64 {
        let db = b - self.b0;
        if self.k.abs() < 1e-12 { self.t0 + db * 60.0 / self.bpm0 } else { self.t0 + 60.0 / self.k * (self.k * db / self.bpm0).ln_1p() }
    }
    fn beat(&self, t: f64) -> f64 {
        let dt = t - self.t0;
        if self.k.abs() < 1e-12 { self.b0 + dt * self.bpm0 / 60.0 } else { self.b0 + self.bpm0 * (self.k * dt / 60.0).exp_m1() / self.k }
    }
}

/// Bars: a bar of num/den lasts num·4/den beats (a beat = a quarter note).
#[derive(Clone, Debug)]
pub struct Metre { pts: Vec<(f64, u32, u32, i64)> } // beat, num, den, the bar number (from 1) that starts there

impl Metre {
    pub fn new(points: &[MetrePoint]) -> Metre {
        if points.is_empty() { return Metre { pts: vec![(0.0, 4, 4, 1)] }; }
        let mut pts: Vec<(f64, u32, u32, i64)> = Vec::with_capacity(points.len());
        for p in points {
            let bar = match pts.last() { Some(&(b, n, d, k)) => k + ((p.beat - b) / (n as f64 * 4.0 / d as f64)).round() as i64, None => 1 };
            pts.push((p.beat, p.num, p.den, bar));
        }
        Metre { pts }
    }
    fn at(&self, b: f64) -> (f64, u32, u32, i64) { let i = self.pts.partition_point(|p| p.0 <= b); self.pts[i.max(1) - 1] }
    /// (bar from 1, beat inside the bar from 0, num, den).
    pub fn bar_beat(&self, b: f64) -> (i64, f64, u32, u32) {
        let (b0, n, d, k) = self.at(b); let len = n as f64 * 4.0 / d as f64;
        let q = ((b - b0) / len + 1e-9).floor(); (k + q as i64, (b - b0 - q * len).max(0.0), n, d)
    }
    /// The beat where bar `bar` (from 1) starts.
    pub fn bar_start(&self, bar: i64) -> f64 {
        let i = self.pts.partition_point(|p| p.3 <= bar); let (b0, n, d, k) = self.pts[i.max(1) - 1];
        b0 + (bar - k) as f64 * n as f64 * 4.0 / d as f64
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    fn tp(beat: f64, bpm: f64, ramp: bool) -> TempoPoint { TempoPoint { beat, bpm, ramp } }

    #[test]
    fn the_tempo_map_is_exact_both_ways() {
        let c = Clock::constant(120.0);
        assert_eq!(c.sec(4.0), 2.0); assert_eq!(c.beat(2.0), 4.0);
        // 100 → 120 bpm over 8 beats, then 120 held, then a step to 90
        let c = Clock::new(&[tp(0.0, 100.0, true), tp(8.0, 120.0, false), tp(16.0, 90.0, false)], 120.0);
        // against a numeric integral of 60/bpm(b) (Simpson, 2·10⁵ steps)
        let simpson = |a: f64, b: f64| { let n = 200_000; let h = (b - a) / n as f64;
            let f = |x: f64| 60.0 / c.bpm(x); let mut s = f(a) + f(b);
            for i in 1..n { s += f(a + i as f64 * h) * if i % 2 == 1 { 4.0 } else { 2.0 }; } s * h / 3.0 };
        for b in [1.0, 3.3, 8.0, 12.5, 20.0] {
            // the ramp by Simpson; the held parts in closed form (Simpson would read the next tempo at a step's edge)
            let want = simpson(0.0, 8.0f64.min(b)) + if b > 8.0 { (b.min(16.0) - 8.0) * 60.0 / 120.0 } else { 0.0 } + if b > 16.0 { (b - 16.0) * 60.0 / 90.0 } else { 0.0 };
            assert!((c.sec(b) - want).abs() < 1e-9, "beat {b}: {} vs {want}", c.sec(b));
        }
        assert!((c.sec(8.0) - 24.0 * 1.2f64.ln()).abs() < 1e-12);
        // CONTROL: the «average tempo» shortcut (8 beats at 110) is 12 ms off — exactness is not free
        assert!((c.sec(8.0) - 8.0 * 60.0 / 110.0).abs() > 0.01);
        // back and forth across every segment, and before the start
        for i in -20..=400 { let b = i as f64 * 0.05; assert!((c.beat(c.sec(b)) - b).abs() < 1e-9, "beat {b}"); }
        assert_eq!(c.bpm(4.0), 110.0); assert_eq!(c.bpm(10.0), 120.0); assert_eq!(c.bpm(17.0), 90.0);
        assert_eq!(c.frame(8.0, 48000.0), (24.0 * 1.2f64.ln() * 48000.0).round() as i64);
    }

    #[test]
    fn bars_follow_the_metre() {
        let m = Metre::new(&[MetrePoint { beat: 0.0, num: 3, den: 4 }, MetrePoint { beat: 6.0, num: 7, den: 8 }]);
        assert_eq!(m.bar_start(1), 0.0); assert_eq!(m.bar_start(2), 3.0); assert_eq!(m.bar_start(3), 6.0); assert_eq!(m.bar_start(4), 9.5);
        assert_eq!(m.bar_beat(7.0), (3, 1.0, 7, 8)); assert_eq!(m.bar_beat(9.5), (4, 0.0, 7, 8)); assert_eq!(m.bar_beat(2.0), (1, 2.0, 3, 4));
        let d = Metre::new(&[]); assert_eq!(d.bar_start(3), 8.0); assert_eq!(d.bar_beat(9.0), (3, 1.0, 4, 4));
    }
}
