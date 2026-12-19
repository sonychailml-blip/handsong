//! A timbre's portrait (the founder's timbre cards): the timbre alone plays one note — middle C from A4 = 440, one second,
//! velocity 0.8 — offline, through no effect; the picture's numbers come from that sound: its spectrum over time in bands
//! spaced by ear (log), its loudness over time, and its brightness (the spectral centroid). Deterministic: the same timbre
//! always gives the same numbers, so its card is the same picture wherever it is drawn.
use hs_engine::build_scene;
use hs_model::{Scene, Timbre};

/// Frames over time × bands over pitch, each 0..1 (60 dB below the loudest cell = 0).
pub const FRAMES: usize = 40;
pub const BANDS: usize = 24;
const SR: f32 = 48000.0;
const SECS: f64 = 1.6;
const NOTE_SECS: f64 = 1.0;
const WIN: usize = 2048;
const LO_HZ: f64 = 60.0;
const HI_HZ: f64 = 12000.0;
const RANGE_DB: f64 = 60.0;

#[derive(Clone, Debug, PartialEq, serde::Serialize)]
pub struct Portrait {
    /// `FRAMES` rows (time), each `BANDS` values (low → high).
    pub bands: Vec<Vec<f32>>,
    /// Loudness per frame, 0..1 (the loudest frame = 1, 60 dB below = 0).
    pub env: Vec<f32>,
    /// The spectral centroid over the sounding frames, in Hz (a dark timbre low, a bright one high).
    pub centroid: f32,
    /// The note made no sound at all (a timbre at level 0).
    pub silent: bool,
}

/// The timbre's portrait; `lib` = every other timbre a scene may need (none for one timbre alone).
pub fn portrait(t: &Timbre, lib: &[Timbre]) -> Result<Portrait, String> {
    let (l, r) = middle_c(t, lib)?;
    let n = l.len();
    let x: Vec<f64> = l.iter().zip(&r).map(|(a, b)| (*a as f64 + *b as f64) * 0.5).collect();
    portrait_of(&x, n)
}

/// The timbre alone plays middle C for one second at velocity 0.8; `SECS` of stereo at `SR` (the card's sound, also the
/// factory's loudness check).
pub fn middle_c(t: &Timbre, lib: &[Timbre]) -> Result<(Vec<f32>, Vec<f32>), String> {
    let a4 = 440.0f64; let c4 = a4 * (-9.0f64 / 12.0).exp2();
    let beats = NOTE_SECS * 2.0; // 120 bpm: a beat is half a second
    let sc = serde_json::json!({
        "format": "handsong/scene", "version": 1, "id": "portrait",
        "slots": [{ "id": "p", "timbre": t.id }],
        "sets": [{ "id": "p", "layers": [{ "slot": "p" }] }],
        "song": { "format": "handsong/song", "version": 1, "id": "portrait",
                  "tracks": [{ "id": "t", "set": "p", "notes": [{ "id": "n", "beat": 0, "len": beats, "hz": c4, "vel": 0.8 }] }] }
    });
    let sc = Scene::from_json(&sc.to_string()).map_err(|e| e.0)?;
    let mut all = vec![t.clone()]; all.extend(lib.iter().filter(|x| x.id != t.id).cloned());
    let mut b = build_scene(&sc, SR, &all)?;
    let c = crate::compile_with(&sc, &b.map(), &|_| None)?;
    let n = (SECS * SR as f64) as usize;
    let (l, r, _) = crate::render(&mut b, c, n, 512);
    Ok((l, r))
}

fn portrait_of(x: &[f64], n: usize) -> Result<Portrait, String> {

    // bands: edges spaced evenly in log frequency between LO_HZ and HI_HZ
    let edge = |k: usize| LO_HZ * (HI_HZ / LO_HZ).powf(k as f64 / BANDS as f64);
    let bin = |hz: f64| ((hz / SR as f64 * WIN as f64).round() as usize).clamp(1, WIN / 2 - 1);
    let hop = (n - WIN) / (FRAMES - 1);
    let hann: Vec<f64> = (0..WIN).map(|i| 0.5 - 0.5 * (std::f64::consts::TAU * i as f64 / WIN as f64).cos()).collect();
    let (mut cells, mut rms, mut cen) = (vec![vec![0f64; BANDS]; FRAMES], vec![0f64; FRAMES], (0f64, 0f64));
    for f in 0..FRAMES {
        let s = &x[f * hop..f * hop + WIN];
        rms[f] = (s.iter().map(|v| v * v).sum::<f64>() / WIN as f64).sqrt();
        let (mut re, mut im): (Vec<f64>, Vec<f64>) = (s.iter().zip(&hann).map(|(a, w)| a * w).collect(), vec![0.0; WIN]);
        hs_dsp::fft::fft(&mut re, &mut im, false);
        let p: Vec<f64> = (0..WIN / 2).map(|k| re[k] * re[k] + im[k] * im[k]).collect();
        for (bi, cell) in cells[f].iter_mut().enumerate() {
            let (a, z) = (bin(edge(bi)), bin(edge(bi + 1)).max(bin(edge(bi)) + 1));
            *cell = p[a..z].iter().sum::<f64>() / (z - a) as f64;
        }
        for (k, pk) in p.iter().enumerate().skip(1) { let hz = k as f64 * SR as f64 / WIN as f64; cen.0 += hz * pk; cen.1 += pk; }
    }
    let top = cells.iter().flatten().cloned().fold(0.0, f64::max);
    let loud = rms.iter().cloned().fold(0.0, f64::max);
    let silent = !(loud > 1e-7);
    let db01 = |v: f64, max: f64| if silent || v <= 0.0 { 0.0 } else { ((10.0 * (v / max).log10() + RANGE_DB) / RANGE_DB).clamp(0.0, 1.0) as f32 };
    Ok(Portrait {
        bands: cells.iter().map(|row| row.iter().map(|&v| db01(v, top)).collect()).collect(),
        env: rms.iter().map(|&v| db01(v * v, loud * loud)).collect(),
        centroid: if silent || cen.1 <= 0.0 { 0.0 } else { (cen.0 / cen.1) as f32 },
        silent,
    })
}

#[cfg(test)]
mod tests {
    use super::*;
    fn tim(osc: &str, level: f32) -> Timbre {
        Timbre::from_json(&format!(r#"{{"format":"handsong/timbre-va","version":1,"id":"t.{osc}","osc":[{{"shape":"{osc}","level":0.5}}],"filters":[],"amp":{{"level":{level}}},"env":[{{"a":5,"d":200,"s":0.7,"r":150}}]}}"#)).unwrap()
    }
    /// A sine's portrait is one band lit (the band holding C4, 261.6 Hz); a saw lights many bands above it and is brighter;
    /// the loudness follows the note (on, then gone after its release); level 0 is silent. CONTROLS: the saw's high bands
    /// against the sine's, the sine's band against its neighbours, the same timbre twice gives the same numbers.
    #[test]
    fn a_portrait_is_the_timbres_own_sound() {
        let (s, w) = (portrait(&tim("sine", 1.0), &[]).unwrap(), portrait(&tim("saw", 1.0), &[]).unwrap());
        assert_eq!((s.bands.len(), s.bands[0].len(), s.env.len()), (FRAMES, BANDS, FRAMES));
        let c4 = 440.0 * (-9.0f64 / 12.0).exp2();
        let band = (0..BANDS).find(|&k| LO_HZ * (HI_HZ / LO_HZ).powf((k + 1) as f64 / BANDS as f64) > c4).unwrap();
        let mid = &s.bands[FRAMES / 4];
        assert!(mid[band] > 0.95, "the sine's band {band}: {mid:?}");
        assert!(mid.iter().enumerate().filter(|(k, _)| k.abs_diff(band) > 2).all(|(_, v)| *v < 0.35), "the sine lights no far band: {mid:?}");
        let high = |p: &Portrait| p.bands[FRAMES / 4][band + 4..].iter().sum::<f32>();
        assert!(high(&w) > 3.0 * high(&s) && w.centroid > 2.0 * s.centroid, "saw {} / sine {}, centroid {} / {}", high(&w), high(&s), w.centroid, s.centroid);
        assert!(s.env[FRAMES / 4] > 0.9 && s.env[FRAMES - 1] < 0.2, "the loudness follows the note: {:?}", s.env);
        let z = portrait(&tim("sine", 0.0), &[]).unwrap();
        assert!(z.silent && z.bands.iter().flatten().all(|v| *v == 0.0));
        assert_eq!(portrait(&tim("saw", 1.0), &[]).unwrap(), w, "the same timbre, the same portrait");
    }

    /// Every factory timbre plays middle C alone: finite, below full scale (true peak under 0 dBTP), not silent, and its
    /// loudest 400 ms within 6 dB of the factory's median, so changing the sound in the menu never jumps the volume.
    /// CONTROL: the median timbre raised by 12 dB must fail the same check.
    #[test]
    fn every_factory_timbre_stands_at_one_loudness() {
        let lib = hs_model::factory::timbres();
        let mut rows = vec![];
        for t in &lib {
            let (l, r) = middle_c(t, &lib).unwrap();
            assert!(l.iter().chain(&r).all(|v| v.is_finite()), "{}: not finite", t.id);
            let m = crate::loudness::measure(&l, &r, SR as f64);
            rows.push((t.id.clone(), m.momentary_max, m.true_peak, l, r));
        }
        let mut ms: Vec<f64> = rows.iter().map(|r| r.1).collect();
        ms.sort_by(|a, b| a.partial_cmp(b).unwrap());
        let med = ms[ms.len() / 2];
        for (id, m, tp, ..) in &rows { eprintln!("{id:24} {m:7.2} LUFS(M max) {:+6.2} dB from median  peak {tp:6.2} dBTP", m - med); }
        let ok = |m: f64, tp: f64| m.is_finite() && m > -70.0 && tp < 0.0 && (m - med).abs() <= 6.0;
        let bad: Vec<_> = rows.iter().filter(|r| !ok(r.1, r.2)).map(|r| r.0.clone()).collect();
        assert!(bad.is_empty(), "off the common loudness: {bad:?} (median {med:.2})");
        let at = rows.iter().find(|r| r.1 == med).unwrap();
        let up = |x: &[f32]| x.iter().map(|v| v * 4.0).collect::<Vec<f32>>();
        let c = crate::loudness::measure(&up(&at.3), &up(&at.4), SR as f64);
        assert!(!ok(c.momentary_max, c.true_peak), "CONTROL: {} raised 12 dB still passes ({:.2})", at.0, c.momentary_max);
    }
}
