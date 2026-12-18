//! A plain radix-2 complex FFT (f64), used to build band-limited tables and by the measurement tests.
pub fn fft(re: &mut [f64], im: &mut [f64], inverse: bool) {
    let n = re.len();
    assert!(n.is_power_of_two() && im.len() == n);
    // bit reversal
    let mut j = 0;
    for i in 1..n {
        let mut bit = n >> 1;
        while j & bit != 0 { j ^= bit; bit >>= 1; }
        j |= bit;
        if i < j { re.swap(i, j); im.swap(i, j); }
    }
    let sign = if inverse { 1.0 } else { -1.0 };
    let mut len = 2;
    while len <= n {
        let ang = sign * std::f64::consts::TAU / len as f64;
        let (wr, wi) = (ang.cos(), ang.sin());
        for start in (0..n).step_by(len) {
            let (mut cr, mut ci) = (1.0, 0.0);
            for k in 0..len / 2 {
                let (a, b) = (start + k, start + k + len / 2);
                let (xr, xi) = (re[b] * cr - im[b] * ci, re[b] * ci + im[b] * cr);
                re[b] = re[a] - xr; im[b] = im[a] - xi;
                re[a] += xr; im[a] += xi;
                let t = cr * wr - ci * wi; ci = cr * wi + ci * wr; cr = t;
            }
        }
        len <<= 1;
    }
    if inverse { let s = 1.0 / n as f64; for i in 0..n { re[i] *= s; im[i] *= s; } }
}

/// Magnitude spectrum in dB (relative to the strongest bin) of a real signal with a Blackman-Harris window.
pub fn spectrum_db(x: &[f32]) -> Vec<f64> {
    let n = x.len();
    let (mut re, mut im) = (vec![0.0; n], vec![0.0; n]);
    for i in 0..n {
        let t = std::f64::consts::TAU * i as f64 / n as f64;
        let w = 0.35875 - 0.48829 * t.cos() + 0.14128 * (2.0 * t).cos() - 0.01168 * (3.0 * t).cos();
        re[i] = x[i] as f64 * w;
    }
    fft(&mut re, &mut im, false);
    let mag: Vec<f64> = (0..n / 2).map(|k| (re[k] * re[k] + im[k] * im[k]).sqrt()).collect();
    let peak = mag.iter().cloned().fold(1e-30, f64::max);
    mag.iter().map(|m| 20.0 * (m / peak).max(1e-15).log10()).collect()
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn round_trip() {
        let n = 1024;
        let orig: Vec<f64> = (0..n).map(|i| ((i * 7919) % 97) as f64 / 97.0 - 0.5).collect();
        let (mut re, mut im) = (orig.clone(), vec![0.0; n]);
        fft(&mut re, &mut im, false);
        fft(&mut re, &mut im, true);
        for i in 0..n { assert!((re[i] - orig[i]).abs() < 1e-12 && im[i].abs() < 1e-12); }
    }
}
