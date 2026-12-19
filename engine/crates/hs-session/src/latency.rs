//! The tap test: the person taps along with a click; how late each tap arrives after its click (sound out of the
//! speakers, the hand, the key, the window) is the delay a take recorded from the keys must be moved back by.

/// Taps before this many are a warm-up (not counted); at least `NEED` counted taps; their middle half may spread
/// over at most `EVEN` s.
pub const WARM: usize = 2;
pub const NEED: usize = 8;
pub const EVEN: f64 = 0.030;

/// The tap's distance from the nearest click, in s (`at`: the tap's time from the first click; `period`: between clicks).
pub fn offset(at: f64, period: f64) -> f64 { let x = at.rem_euclid(period); if x > period / 2.0 { x - period } else { x } }

/// The delay (the median offset) and the spread of the middle half, from the taps' offsets in the order they came.
pub fn measure(offsets: &[f64]) -> Result<(f64, f64), String> {
    let mut v: Vec<f64> = offsets.iter().skip(WARM).copied().collect();
    if v.len() < NEED { return Err(format!("{} taps counted (the first {WARM} warm up): tap at least {} times", v.len(), NEED + WARM)); }
    v.sort_by(f64::total_cmp);
    let q = |p: f64| { let x = p * (v.len() - 1) as f64; let (i, f) = (x.floor() as usize, x.fract()); v[i] + (v[(i + 1).min(v.len() - 1)] - v[i]) * f };
    let (med, iqr) = (q(0.5), q(0.75) - q(0.25));
    if iqr > EVEN { return Err(format!("the taps are uneven (their middle half spreads over {:.0} ms): tap again, steadily, with the click", iqr * 1000.0)); }
    if !(-0.1..=0.5).contains(&med) { return Err(format!("the taps come {:.0} ms from the clicks: not a delay this test can tell", med * 1000.0)); }
    Ok((med, iqr))
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn the_delay_is_the_median_tap_and_uneven_taps_are_refused() {
        let p = 0.6;
        assert!((offset(0.62, p) - 0.02).abs() < 1e-12); assert!((offset(1.19, p) + 0.01).abs() < 1e-12); assert!((offset(-0.05, p) + 0.05).abs() < 1e-12);
        // two warm-up taps far off, then taps 72 ms late give or take 4 ms
        let late: Vec<f64> = [0.3, -0.2].into_iter().chain((0..12).map(|i| 0.072 + [0.004, -0.004, 0.0, 0.0][i % 4])).collect();
        let (d, s) = measure(&late).unwrap();
        assert!((d - 0.072).abs() < 1e-9, "{d}"); assert!(s < 0.01);
        // CONTROL: the same taps alternately 150 ms early and late are refused
        let uneven: Vec<f64> = (0..14).map(|i| 0.072 + if i % 2 == 0 { 0.15 } else { -0.15 }).collect();
        assert!(measure(&uneven).unwrap_err().contains("uneven"));
        assert!(measure(&late[..9]).unwrap_err().contains("tap at least 10"));
        assert!(measure(&[0.0, 0.0].iter().copied().chain(std::iter::repeat(0.29).take(10)).collect::<Vec<_>>()).is_ok());
        assert!(measure(&std::iter::repeat(-0.2).take(12).collect::<Vec<_>>()).unwrap_err().contains("not a delay"));
    }
}
