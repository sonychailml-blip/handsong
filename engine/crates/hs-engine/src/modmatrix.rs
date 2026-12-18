//! Modulation sources and destinations of the «va» voice, by name (files) and by index (the voice).
pub const N_ENV: usize = 4;
pub const N_LFO: usize = 3;
pub const N_MACRO: usize = 8;
pub const MAX_OSC: usize = 4;
pub const N_FILTER: usize = 2;

// sources
pub const S_ENV: usize = 0;                  // env1..env4   0..1
pub const S_LFO: usize = S_ENV + N_ENV;      // lfo1..lfo3   -1..1
pub const S_VEL: usize = S_LFO + N_LFO;      // velocity     0..1
pub const S_KEY: usize = S_VEL + 1;          // key: octaves from A4 (440 Hz), any tuning
pub const S_RANDOM: usize = S_KEY + 1;       // per-note random -1..1
pub const S_EXPR: usize = S_RANDOM + 1;      // expr.x, expr.y, expr.z, expr.pressure (per note)
pub const S_MACRO: usize = S_EXPR + 4;       // macro1..macro8 0..1
pub const N_SRC: usize = S_MACRO + N_MACRO;

pub fn src_index(name: &str) -> Option<usize> {
    let num = |p: &str, n: usize| name.strip_prefix(p).and_then(|d| d.parse::<usize>().ok()).filter(|&i| i >= 1 && i <= n).map(|i| i - 1);
    Some(match name {
        "velocity" => S_VEL, "key" => S_KEY, "random" => S_RANDOM,
        "expr.x" => S_EXPR, "expr.y" => S_EXPR + 1, "expr.z" => S_EXPR + 2, "expr.pressure" => S_EXPR + 3,
        _ => if let Some(i) = num("env", N_ENV) { S_ENV + i } else if let Some(i) = num("lfo", N_LFO) { S_LFO + i }
             else if let Some(i) = num("macro", N_MACRO) { S_MACRO + i } else { return None },
    })
}

// destinations (units: pitch in semitones, cutoff and rate in octaves, the rest added to their 0..1 or linear value)
pub const D_PITCH: usize = 0;                       // all oscillators
pub const D_OSC: usize = 1;                         // per osc: pitch, level, width, morph, fm (index, radians)
pub const OSC_D: usize = 5;
pub const D_NOISE: usize = D_OSC + MAX_OSC * OSC_D; // noise level
pub const D_FILTER: usize = D_NOISE + 1;            // per filter: cutoff, reso, drive
pub const F_D: usize = 3;
pub const D_AMP: usize = D_FILTER + N_FILTER * F_D; // amp level
pub const D_PAN: usize = D_AMP + 1;
pub const D_LFO_RATE: usize = D_PAN + 1;            // per lfo
pub const N_DST: usize = D_LFO_RATE + N_LFO;

pub fn dst_index(name: &str) -> Option<usize> {
    if name == "pitch" { return Some(D_PITCH); }
    if name == "noise.level" { return Some(D_NOISE); }
    if name == "amp.level" { return Some(D_AMP); }
    if name == "amp.pan" { return Some(D_PAN); }
    let (head, field) = name.split_once('.')?;
    let idx = |p: &str, n: usize| head.strip_prefix(p).and_then(|d| d.parse::<usize>().ok()).filter(|&i| i >= 1 && i <= n).map(|i| i - 1);
    if let Some(i) = idx("osc", MAX_OSC) {
        return Some(D_OSC + i * OSC_D + match field { "pitch" => 0, "level" => 1, "width" => 2, "morph" => 3, "fm" => 4, _ => return None });
    }
    if let Some(i) = idx("f", N_FILTER) {
        return Some(D_FILTER + i * F_D + match field { "cutoff" => 0, "reso" => 1, "drive" => 2, _ => return None });
    }
    if let Some(i) = idx("lfo", N_LFO) { if field == "rate" { return Some(D_LFO_RATE + i); } }
    None
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn names_round_trip() {
        assert_eq!(src_index("env2"), Some(S_ENV + 1)); assert_eq!(src_index("macro8"), Some(S_MACRO + 7));
        assert_eq!(src_index("env5"), None); assert_eq!(dst_index("f2.reso"), Some(D_FILTER + F_D + 1));
        assert_eq!(dst_index("osc3.morph"), Some(D_OSC + 2 * OSC_D + 3)); assert_eq!(dst_index("osc5.pitch"), None);
    }
}
