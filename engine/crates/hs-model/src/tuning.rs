//! Tunings and modes (PLAN §12: «74 modes, 18 tunings … the model's tuning layer, Rust port, bit-exact»): Handsong Full's
//! data files (`core/data`, compiled in) and its pitch law, written again here from Full's rules (CLAUDE.md rules #2, #7, #16,
//! #17): a mode is a selection of a tuning's pitches; a VIEW is a mode at a key (and the key's cents where the tuning is not
//! named by the 12 notes), a «tuned from» note for the tunable fixed grids, and the A4 reference. Every frequency keeps Full's
//! order of operations (A · P^R · P^((k−z)/E) for an equal tuning, A · P^(R+carry) · 2^((c[k mod N] − c[z])/1200) for a table),
//! so the two agree to the last bits; the test runs Full's own code (node) over every mode and compares.
//! No frequency is written here: pitch comes from A4 and the data (rule #2).
use serde::Deserialize;
use std::collections::BTreeMap;
use crate::{ModelError, Names};

#[path = "tuning_files.rs"] mod files;

#[derive(Clone, Debug, PartialEq)]
pub struct Tuning {
    pub id: String,
    pub name: Names,
    /// The period as a ratio (2 = the octave; 3 for Bohlen–Pierce, 3/2 for Carlos alpha).
    pub period: f64,
    /// Equal steps per period, or (None) a table of cents.
    pub equal: Option<u32>,
    pub cents: Vec<f64>,
    /// How its pitches are named: notes12, notes24, ordinal, list.
    pub scheme: String,
}
impl Tuning {
    /// Pitches in one period.
    pub fn size(&self) -> i64 { self.equal.map(|e| e as i64).unwrap_or(self.cents.len() as i64) }
}

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum Anchor {
    /// Built from the tonic (most modes).
    Tonic,
    /// A fixed grid tuned from C (the historical temperaments).
    Fixed,
    /// A fixed grid tuned from a note the person chooses (Pythagorean).
    Choice,
}

#[derive(Clone, Debug, PartialEq)]
pub struct Mode {
    pub id: String,
    pub name: Names,
    pub tuning: String,
    /// The mode's pitches as indices of its tuning.
    pub degrees: Vec<i64>,
    /// The index that sounds on the tonic (0 for all but a few).
    pub root: i64,
    pub anchor: Anchor,
}
impl Mode { pub fn fixed_key(&self) -> bool { self.anchor != Anchor::Tonic } }

/// Every tuning and mode, in the manifest's order.
#[derive(Clone, Debug)]
pub struct Library { pub tunings: Vec<Tuning>, pub modes: Vec<Mode>, pub start: String }

// ---- reading the files (numbers read from their text: a correctly rounded parse, as JavaScript's) ----
#[derive(Deserialize)] struct TF { id: String, #[serde(default)] name: Names, period: Box<serde_json::value::RawValue>, pitches: PF, naming: NF }
#[derive(Deserialize)] struct PF { equal: Option<u32>, list: Option<Vec<CF>> }
#[derive(Deserialize)] struct CF { cents: Box<serde_json::value::RawValue> }
#[derive(Deserialize)] struct NF { scheme: String }
#[derive(Deserialize)] struct MF { id: String, #[serde(default)] name: Names, tuning: String, degrees: Vec<i64>, root: i64, anchor: AF }
#[derive(Deserialize)] struct AF { policy: String }
#[derive(Deserialize)] struct IF { start: String, tunings: Vec<String>, modes: Vec<String> }

fn num(raw: &str) -> Result<f64, String> { raw.trim().parse::<f64>().map_err(|_| format!("«{raw}» is not a number")) }
/// A ratio written as "a/b" (two whole numbers, divided once — as Full reads it) or a plain number.
fn ratio(raw: &str) -> Result<f64, String> {
    let t = raw.trim().trim_matches('"');
    match t.split_once('/') { Some((a, b)) => Ok(num(a)? / num(b)?), None => num(t) }
}

impl Tuning {
    pub fn from_json(s: &str) -> Result<Tuning, ModelError> {
        let f: TF = serde_json::from_str(s).map_err(|e| ModelError(format!("tuning file: {e}")))?;
        let w = |m: String| ModelError(format!("tuning «{}»: {m}", f.id));
        let period = ratio(f.period.get()).map_err(w)?;
        let cents = match &f.pitches.list { Some(l) => l.iter().map(|c| num(c.cents.get())).collect::<Result<Vec<_>, _>>().map_err(w)?, None => vec![] };
        if f.pitches.equal.is_none() && cents.is_empty() { return Err(w("neither equal steps nor a list of pitches".into())); }
        if !(period > 1.0) { return Err(w("a period above 1".into())); }
        Ok(Tuning { id: f.id, name: f.name, period, equal: f.pitches.equal, cents, scheme: f.naming.scheme })
    }
}
impl Mode {
    pub fn from_json(s: &str) -> Result<Mode, ModelError> {
        let f: MF = serde_json::from_str(s).map_err(|e| ModelError(format!("mode file: {e}")))?;
        let anchor = match f.anchor.policy.as_str() { "tonic" => Anchor::Tonic, "fixed" => Anchor::Fixed, "choice" => Anchor::Choice,
            p => return Err(ModelError(format!("mode «{}»: anchor «{p}»", f.id))) };
        if f.degrees.is_empty() { return Err(ModelError(format!("mode «{}»: no degrees", f.id))); }
        Ok(Mode { id: f.id, name: f.name, tuning: f.tuning, degrees: f.degrees, root: f.root, anchor })
    }
}

impl Library {
    /// The built-in library, read once and kept.
    pub fn shared() -> &'static Library { static L: std::sync::OnceLock<Library> = std::sync::OnceLock::new(); L.get_or_init(Library::builtin) }
    /// Handsong Full's own tunings and modes (compiled in).
    pub fn builtin() -> Library {
        let ix: IF = serde_json::from_str(files::INDEX).expect("core/data/index.json");
        let tunings: Vec<Tuning> = files::TUNINGS.iter().map(|j| Tuning::from_json(j).expect("a built-in tuning")).collect();
        let modes: Vec<Mode> = files::MODES.iter().map(|j| Mode::from_json(j).expect("a built-in mode")).collect();
        debug_assert!(tunings.iter().map(|t| &t.id).eq(ix.tunings.iter()) && modes.iter().map(|m| &m.id).eq(ix.modes.iter()));
        Library { tunings, modes, start: ix.start }
    }
    pub fn tuning(&self, id: &str) -> Option<&Tuning> { self.tunings.iter().find(|t| t.id == id) }
    pub fn mode(&self, id: &str) -> Option<&Mode> { self.modes.iter().find(|m| m.id == id) }
    /// A view of mode `id` (refused in words when the mode or its tuning is unknown).
    pub fn view(&self, id: &str, key: i64, key_cents: i32, tuned_from: TunedFrom, a4: f64) -> Result<View<'_>, ModelError> {
        let mode = self.mode(id).ok_or_else(|| ModelError(format!("no mode «{id}»")))?;
        let tuning = self.tuning(&mode.tuning).ok_or_else(|| ModelError(format!("mode «{id}»: no tuning «{}»", mode.tuning)))?;
        if !(a4 > 0.0 && a4.is_finite()) { return Err(ModelError("A4 must be a frequency".into())); }
        Ok(View { mode, tuning, key, key_cents, tuned_from, a4 })
    }
}

/// Where a tunable grid is tuned from: the tonic (it follows the key), or a note 0..11 (0 = C).
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum TunedFrom { Tonic, Note(i64) }

/// A mode as it sounds: at a key (0..11 from C, any integer after a transpose), the key's cents (only where the key is
/// «where 1/1 lies»: a tuning not named by the 12 notes), tuned from (only for a tunable grid) and A4.
#[derive(Clone, Copy, Debug)]
pub struct View<'a> { pub mode: &'a Mode, pub tuning: &'a Tuning, pub key: i64, pub key_cents: i32, pub tuned_from: TunedFrom, pub a4: f64 }

impl View<'_> {
    /// The number of degrees (the top tonic, one period up, is degree n).
    pub fn degrees(&self) -> i64 { self.mode.degrees.len() as i64 }
    /// The key is «where 1/1 lies» (not a fixed grid, a tuning not named by the 12 or 24 notes): it takes cents.
    pub fn key_by_one_one(&self) -> bool { !self.mode.fixed_key() && self.tuning.scheme != "notes12" && self.tuning.scheme != "notes24" }
    fn a3(&self) -> f64 { self.a4 / 2.0 }
    fn key_c(&self) -> f64 { if self.key_cents != 0 && self.key_by_one_one() { self.key_cents as f64 } else { 0.0 } }
    /// The tonic's frequency (a mode built from the tonic): a3 · 2^((key − 9)/12) [· 2^(cents/1200)].
    pub fn base_hz(&self) -> f64 {
        let c = self.key_c(); let f = self.a3() * 2f64.powf((self.key - 9) as f64 / 12.0);
        if c != 0.0 { f * 2f64.powf(c / 1200.0) } else { f }
    }
    /// The note a fixed grid is tuned from (0 = C): the five historical ones from C, a tunable one from its choice.
    fn anchor_note(&self) -> i64 {
        if self.mode.anchor != Anchor::Choice { return 0; }
        match self.tuned_from { TunedFrom::Tonic => self.key, TunedFrom::Note(n) => n }
    }
    /// A fixed grid: the tonic's place in it, and the anchor's frequency (an octave down when it lies above the key).
    fn key_of(&self) -> i64 { let (a, k) = (self.anchor_note(), self.key); k - a + if a > k { 12 } else { 0 } }
    fn c_fix(&self) -> f64 { let (a, k) = (self.anchor_note(), self.key); self.a3() * 2f64.powf((a - 9 - if a > k { 12 } else { 0 }) as f64 / 12.0) }
    /// (A, z, key): the frequency A on which tuning index z sounds, and the key's shift inside a fixed grid.
    fn anchor(&self) -> (f64, i64, i64) { if self.mode.fixed_key() { (self.c_fix(), 0, self.key_of()) } else { (self.base_hz(), self.mode.root, 0) } }
    fn deg_k(&self, i: i64) -> i64 { if i < self.degrees() { self.mode.degrees[i as usize] } else { self.mode.root + self.tuning.size() } }

    /// Tuning index k at register R from A on index z: Full's `pitchHz`, the same operations in the same order.
    pub fn pitch(&self, a: f64, z: i64, k: i64, r: i64) -> f64 {
        let t = self.tuning; let p = t.period;
        match t.equal {
            Some(e) => a * p.powf(r as f64) * p.powf((k - z) as f64 / e as f64),
            None => {
                let n = t.cents.len() as i64; let idx = k.rem_euclid(n); let carry = k.div_euclid(n);
                a * p.powf((r + carry) as f64) * 2f64.powf((t.cents[idx as usize] - t.cents[z as usize]) / 1200.0)
            }
        }
    }
    fn at(&self, deg: i64, oct: i64, bass: bool) -> f64 {
        let len = self.degrees() + 1; let i = deg.rem_euclid(len); let o = oct + deg.div_euclid(len);
        let (a, z, key) = self.anchor();
        self.pitch(if bass { a / 4.0 } else { a }, z, key + self.deg_k(i), o)
    }
    /// A melody note: degree (0..n; beyond wraps into the register) in register `oct` (Full's `leadFreq`).
    pub fn lead_hz(&self, deg: i64, oct: i64) -> f64 { self.at(deg, oct, false) }
    /// The same note two periods of the floor lower (Full's `bassFreq`: A/4).
    pub fn bass_hz(&self, deg: i64, oct: i64) -> f64 { self.at(deg, oct, true) }
    /// Degree k counted on through the registers (no top-tonic duplicate: k = n is the next period's tonic).
    pub fn step_hz(&self, k: i64, oct: i64) -> f64 { let n = self.degrees(); self.lead_hz(k.rem_euclid(n), oct + k.div_euclid(n)) }
    /// The degrees of one period as cents above the tonic, and the period in cents (a hands note field).
    pub fn degree_cents(&self) -> (Vec<f64>, f64) {
        let p = 1200.0 * self.tuning.period.log2();
        let t0 = self.lead_hz(0, 0);
        ((0..self.degrees()).map(|d| 1200.0 * (self.lead_hz(d, 0) / t0).log2()).collect(), p)
    }
}

/// The tunings in words (for lists): id → English name.
pub fn names(lib: &Library) -> BTreeMap<String, String> { lib.tunings.iter().map(|t| (t.id.clone(), t.name.get("en").cloned().unwrap_or_default())).collect() }

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn the_compiled_files_are_the_manifests() {
        let ix: IF = serde_json::from_str(files::INDEX).unwrap();
        let lib = Library::builtin();
        assert_eq!(lib.tunings.iter().map(|t| t.id.clone()).collect::<Vec<_>>(), ix.tunings, "tuning_files.rs must follow core/data/index.json");
        assert_eq!(lib.modes.iter().map(|m| m.id.clone()).collect::<Vec<_>>(), ix.modes, "tuning_files.rs must follow core/data/index.json");
        for m in &lib.modes { assert!(lib.tuning(&m.tuning).is_some(), "{}: no tuning {}", m.id, m.tuning); }
    }

    #[test]
    fn a4_reaches_every_tuning_and_the_period_is_kept() {
        let lib = Library::builtin();
        // A major from A: degree 0 at register 1 is A4 itself
        let v = lib.view("major", 9, 0, TunedFrom::Tonic, 440.0).unwrap();
        assert_eq!(v.lead_hz(0, 1), 440.0);
        assert!((v.lead_hz(7, 0) / v.lead_hz(0, 0) - 2.0).abs() < 1e-15, "the top tonic one octave up");
        // a fixed grid from C: A4 moves it too (rule #17), the key moves inside it (rule #16)
        let w = |a4| lib.view("werckmeister-3", 0, 0, TunedFrom::Tonic, a4).unwrap().lead_hz(0, 0);
        assert!((w(415.0) / w(440.0) - 415.0 / 440.0).abs() < 1e-15);
        // Bohlen–Pierce: the period is 3, never 2 (rule #2)
        let bp = lib.modes.iter().find(|m| m.tuning == "bp13").unwrap();
        let v = lib.view(&bp.id, 0, 0, TunedFrom::Tonic, 440.0).unwrap();
        assert!((v.lead_hz(v.degrees(), 0) / v.lead_hz(0, 0) - 3.0).abs() < 1e-14);
        // the key's cents only where 1/1 is not a named note
        let a = lib.view(&bp.id, 0, 17, TunedFrom::Tonic, 440.0).unwrap();
        assert!((a.lead_hz(0, 0) / v.lead_hz(0, 0) - (17.0f64 / 1200.0).exp2()).abs() < 1e-14);
        let m = lib.view("major", 0, 17, TunedFrom::Tonic, 440.0).unwrap();
        assert_eq!(m.lead_hz(0, 0), lib.view("major", 0, 0, TunedFrom::Tonic, 440.0).unwrap().lead_hz(0, 0), "12-note names: cents ignored");
        assert!(lib.view("nope", 0, 0, TunedFrom::Tonic, 440.0).unwrap_err().0.contains("no mode"));
    }

    /// The distance of two frequencies in units in the last place (0 = the same bits).
    fn ulps(a: f64, b: f64) -> u64 { (a.to_bits() as i64 - b.to_bits() as i64).unsigned_abs() }

    /// Full's pitch law against this one: node runs Handsong Full's own `core/scales.js` (engine/tools/pitch-table.mjs) over
    /// every mode — five keys, the key's cents where they apply, three A4s, every «tuned from» of the tunable grid, melody and
    /// bass, degrees −1..n+2 in registers 0..3. Equal to the last bits is not possible: V8's `Math.pow` and this platform's
    /// `powf` are different implementations, each within about 1 ulp; three powers and three products per frequency bound
    /// the difference by 3 × 2 + 3 × 0.5 → 8 ulp (2e-15, about 3e-12 cent). CONTROLS (each must miss by far more): the key
    /// one step off, the «tuned from» ignored, the key's cents dropped, the bass not two octaves down. Needs node (the repository's tools do).
    #[test]
    fn every_frequency_is_fulls_within_the_powers_rounding() {
        let root = std::path::Path::new(env!("CARGO_MANIFEST_DIR")).join("../../..");
        let o = std::process::Command::new("node").arg("engine/tools/pitch-table.mjs").current_dir(&root).output()
            .expect("node is needed for this check (the repository's tools run on it)");
        assert!(o.status.success(), "the table did not run: {}", String::from_utf8_lossy(&o.stderr));
        let lib = Library::builtin();
        const BOUND: u64 = 8;
        let (mut n, mut worst, mut off, mut lines, mut exact) = (0usize, 0u64, vec![], 0usize, 0usize);
        // controls: values a broken law would give that still land within the bound (each must stay 0), and how many were tried
        let (mut c_key, mut c_tf, mut c_kc, mut c_bass, mut tried) = (0usize, 0usize, 0usize, 0usize, [0usize; 4]);
        for line in String::from_utf8(o.stdout).unwrap().lines().filter(|l| l.starts_with('{')) {
            let j: serde_json::Value = serde_json::from_str(line).unwrap(); lines += 1;
            let tf = match &j["tf"] { serde_json::Value::String(_) => TunedFrom::Tonic, x => TunedFrom::Note(x.as_i64().unwrap()) };
            let m = j["m"].as_str().unwrap();
            let v = lib.view(m, j["key"].as_i64().unwrap(), j["kc"].as_i64().unwrap() as i32, tf, j["a"].as_f64().unwrap()).unwrap();
            let bass = j["role"] == "bass"; let mut it = j["v"].as_array().unwrap().iter();
            for d in j["d0"].as_i64().unwrap()..=j["d1"].as_i64().unwrap() { for oc in j["o0"].as_i64().unwrap()..=j["o1"].as_i64().unwrap() {
                let full = f64::from_bits(u64::from_str_radix(it.next().unwrap().as_str().unwrap(), 16).unwrap());
                let mine = if bass { v.bass_hz(d, oc) } else { v.lead_hz(d, oc) };
                let u = ulps(full, mine); n += 1; worst = worst.max(u); if u == 0 { exact += 1; }
                let other = |w: &View, b: bool| if b { w.bass_hz(d, oc) } else { w.lead_hz(d, oc) };
                tried[0] += 1; if ulps(full, other(&View { key: v.key + 1, ..v }, bass)) <= BOUND { c_key += 1; }
                if let TunedFrom::Note(t) = tf { if t != v.key { tried[1] += 1; if ulps(full, other(&View { tuned_from: TunedFrom::Tonic, ..v }, bass)) <= BOUND { c_tf += 1; } } }
                if v.key_c() != 0.0 { tried[2] += 1; if ulps(full, other(&View { key_cents: 0, ..v }, bass)) <= BOUND { c_kc += 1; } }
                if bass { tried[3] += 1; if ulps(full, other(&v, false)) <= BOUND { c_bass += 1; } }
                if u > BOUND && off.len() < 8 { off.push(format!("{m} key {} kc {} a {} {} deg {d} oct {oc}: Full {full} here {mine} ({u} ulp)", j["key"], j["kc"], j["a"], j["role"])); }
            } }
        }
        assert!(lines > 1000 && n > 80_000, "a thin table proves nothing: {lines} lines, {n} values");
        println!("{n} frequencies: {exact} the same double, worst {worst} ulp (bound {BOUND}); controls tried {tried:?}");
        assert!(worst <= BOUND, "{n} frequencies compared, worst {worst} ulp: {off:#?}");
        assert!(tried.iter().all(|&t| t > 1000), "every control must have cases: {tried:?}");
        assert_eq!((c_key, c_tf, c_kc, c_bass), (0, 0, 0, 0), "a broken law landed within the bound: key, tuned from, cents, bass");
    }
}
