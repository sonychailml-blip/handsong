//! WAV files (RIFF, PLAN §7.7): written as 16- or 24-bit PCM with TPDF dither, or 32-bit float; read from PCM
//! 8/16/24/32-bit or float (32/64), plain or WAVE_FORMAT_EXTENSIBLE, any channel count. A file that is not one is
//! refused in words.
use std::path::Path;

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum Format { Pcm16, Pcm24, Float32 }

impl Format {
    pub fn parse(s: &str) -> Option<Format> { match s { "16" | "pcm16" => Some(Format::Pcm16), "24" | "pcm24" => Some(Format::Pcm24), "32f" | "float" | "float32" => Some(Format::Float32), _ => None } }
    fn bits(self) -> u16 { match self { Format::Pcm16 => 16, Format::Pcm24 => 24, Format::Float32 => 32 } }
}

/// The bytes of a stereo WAV file. PCM: TPDF dither (two uniform values, ±1 LSB) from `seed`, rounded, clipped.
pub fn encode(sr: u32, l: &[f32], r: &[f32], f: Format, seed: u64) -> Vec<u8> {
    let n = l.len().min(r.len()); let bps = (f.bits() / 8) as usize; let data = n * 2 * bps;
    let mut b = Vec::with_capacity(44 + data);
    b.extend_from_slice(b"RIFF"); b.extend_from_slice(&((36 + data) as u32).to_le_bytes()); b.extend_from_slice(b"WAVEfmt ");
    b.extend_from_slice(&16u32.to_le_bytes()); b.extend_from_slice(&(if f == Format::Float32 { 3u16 } else { 1u16 }).to_le_bytes());
    b.extend_from_slice(&2u16.to_le_bytes()); b.extend_from_slice(&sr.to_le_bytes()); b.extend_from_slice(&(sr * 2 * bps as u32).to_le_bytes());
    b.extend_from_slice(&((2 * bps) as u16).to_le_bytes()); b.extend_from_slice(&f.bits().to_le_bytes());
    b.extend_from_slice(b"data"); b.extend_from_slice(&(data as u32).to_le_bytes());
    let mut rng = hs_dsp::noise::Rng::new(seed);
    let q = ((1u32 << (f.bits() - 1)) - 1) as f32;
    for i in 0..n { for x in [l[i], r[i]] {
        match f {
            Format::Float32 => b.extend_from_slice(&x.to_le_bytes()),
            _ => { let d = rng.unit() - rng.unit(); let v = (x * q + d).round().clamp(-q - 1.0, q) as i32; b.extend_from_slice(&v.to_le_bytes()[..bps]); }
        }
    } }
    b
}

pub fn write(path: &Path, sr: u32, l: &[f32], r: &[f32], f: Format, seed: u64) -> std::io::Result<()> { std::fs::write(path, encode(sr, l, r, f, seed)) }

/// A read file: its rate and one buffer per channel.
#[derive(Debug, Clone)]
pub struct Audio { pub sr: u32, pub ch: Vec<Vec<f32>> }

fn u16le(b: &[u8], i: usize) -> u16 { u16::from_le_bytes([b[i], b[i + 1]]) }
fn u32le(b: &[u8], i: usize) -> u32 { u32::from_le_bytes([b[i], b[i + 1], b[i + 2], b[i + 3]]) }

pub fn decode(b: &[u8]) -> Result<Audio, String> {
    if b.len() < 12 || &b[0..4] != b"RIFF" || &b[8..12] != b"WAVE" { return Err("not a WAV file (no RIFF/WAVE header)".into()); }
    let (mut fmt, mut data) = (None, None); let mut i = 12;
    while i + 8 <= b.len() {
        let id = &b[i..i + 4]; let len = u32le(b, i + 4) as usize; let body = i + 8;
        let end = body.checked_add(len).filter(|&e| e <= b.len());
        if id == b"fmt " { fmt = Some(&b[body..end.ok_or("the format chunk is cut off")?]); }
        if id == b"data" { data = Some(&b[body..end.unwrap_or(b.len())]); } // a cut-off data chunk: read what is there
        i = body + len + (len & 1);
    }
    let fmt = fmt.ok_or("no format chunk")?; let data = data.ok_or("no data chunk")?;
    if fmt.len() < 16 { return Err("the format chunk is too short".into()); }
    let mut tag = u16le(fmt, 0); let ch = u16le(fmt, 2) as usize; let sr = u32le(fmt, 4); let bits = u16le(fmt, 14);
    if tag == 0xFFFE { if fmt.len() < 26 { return Err("an extensible format chunk is too short".into()); } tag = u16le(fmt, 24); }
    if ch == 0 || sr == 0 { return Err("no channels or no sample rate".into()); }
    let bps = (bits as usize + 7) / 8; if bps == 0 { return Err("0 bits per sample".into()); }
    let frames = data.len() / (bps * ch);
    let mut out = vec![Vec::with_capacity(frames); ch];
    let s = |k: usize| -> Result<f32, String> {
        let x = &data[k * bps..k * bps + bps];
        Ok(match (tag, bits) {
            (1, 8) => (x[0] as f32 - 128.0) / 128.0,
            (1, 16) => i16::from_le_bytes([x[0], x[1]]) as f32 / 32768.0,
            (1, 24) => ((i32::from_le_bytes([0, x[0], x[1], x[2]]) >> 8) as f32) / 8_388_608.0,
            (1, 32) => i32::from_le_bytes([x[0], x[1], x[2], x[3]]) as f32 / 2_147_483_648.0,
            (3, 32) => f32::from_le_bytes([x[0], x[1], x[2], x[3]]),
            (3, 64) => f64::from_le_bytes([x[0], x[1], x[2], x[3], x[4], x[5], x[6], x[7]]) as f32,
            _ => return Err(format!("sample format {tag} with {bits} bits is not read")),
        })
    };
    for f in 0..frames { for (c, o) in out.iter_mut().enumerate() { o.push(s(f * ch + c)?); } }
    Ok(Audio { sr, ch: out })
}

pub fn read(path: &Path) -> Result<Audio, String> {
    decode(&std::fs::read(path).map_err(|e| format!("{}: {e}", path.display()))?).map_err(|e| format!("{}: {e}", path.display()))
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn every_format_round_trips_and_garbage_is_refused() {
        let n = 4800; let l: Vec<f32> = (0..n).map(|i| (i as f32 * 0.013).sin() * 0.9).collect(); let r: Vec<f32> = l.iter().map(|v| -v * 0.5).collect();
        let f = decode(&encode(48000, &l, &r, Format::Float32, 1)).unwrap();
        assert_eq!(f.sr, 48000); assert_eq!(f.ch.len(), 2); assert_eq!(f.ch[0], l); assert_eq!(f.ch[1], r);
        for (fm, bits) in [(Format::Pcm24, 24), (Format::Pcm16, 16)] {
            let a = decode(&encode(44100, &l, &r, fm, 1)).unwrap(); assert_eq!(a.sr, 44100);
            // the exact budget per sample: dither (< 1 LSB) + rounding (½ LSB), the two scales (written ×(2^(n−1)−1),
            // read ÷2^(n−1): |x|/2^(n−1)) and f32 rounding of x·q (|x|·2^−24 relative)
            let q = ((1u64 << (bits - 1)) - 1) as f64; let full = (1u64 << (bits - 1)) as f64;
            let mut worst = 0f64;
            for (x, y) in l.iter().zip(&a.ch[0]).chain(r.iter().zip(&a.ch[1])) {
                let (x, y) = (*x as f64, *y as f64); let budget = 1.5 / q + x.abs() / full + x.abs() * 2f64.powi(-23) + 2f64.powi(-24);
                assert!((x - y).abs() <= budget, "{fm:?}: {x} read back as {y}");
                worst = worst.max((x - y).abs() * q);
            }
            // the dither is there: plain rounding never errs by more than ½ LSB (CONTROL)
            assert!(worst > 0.75, "{fm:?}: worst {worst:.2} LSB — no dither");
        }
        // clipped, not wrapped
        let a = decode(&encode(48000, &[1.5, -1.5], &[0.0, 0.0], Format::Pcm16, 1)).unwrap(); assert!(a.ch[0][0] > 0.99 && a.ch[0][1] < -0.99);
        for (bad, why) in [(&b"RIFX0000WAVE"[..], "not a WAV"), (&b"RIFF0000WAVEdata\x04\x00\x00\x00abcd"[..], "no format")] {
            assert!(decode(bad).unwrap_err().contains(why));
        }
        let mut odd = encode(48000, &l, &r, Format::Pcm24, 1); odd[34] = 12; // 12 bits: not read
        assert!(decode(&odd).unwrap_err().contains("not read"));
    }
}
