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
    /// Each pitch as an exact ratio, kept only where chords are tested against them (`chordFit: ratios`, Partch).
    pub ratios: Option<Vec<(i64, i64)>>,
    /// The scheme `list`: each pitch's name and its detail (the 22 shruti: svara · shruti).
    pub names: Vec<(Names, Names)>,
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
    /// Its chords: the rule (always set here), the palette of chord types, a grid, how they are built.
    pub chords: ChordSet,
    /// A set of chord modes laid over `chords` (the first is the default).
    pub chord_modes: Option<String>,
    /// How its degrees are named, when not as its tuning's pitches; and whether list names show their detail.
    pub naming: Option<String>,
    pub detail: bool,
}
impl Mode {
    pub fn fixed_key(&self) -> bool { self.anchor != Anchor::Tonic }
    /// The mode has no chords (its own rule is «none»; Full's `noChords`).
    pub fn no_chords(&self) -> bool { self.chords.rule.as_ref().map(|r| r.kind == RuleKind::None).unwrap_or(true) }
}

/// How a mode builds a chord on a degree when no type is chosen (Full's chord rule).
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum RuleKind {
    /// Every other degree of the mode (three notes, four with the seventh).
    Tertian,
    /// The same stack (blues and other six-note modes).
    Stack,
    /// Root, the tuning's nearest fifth and the period.
    Power,
    /// The rule's ratios rounded to the tuning's steps.
    Ratios,
    /// Chords come only as types of a palette.
    Palette,
    None,
}
#[derive(Clone, Debug, PartialEq)]
pub struct ChordRule { pub kind: RuleKind, pub triad: Vec<f64>, pub seventh: Vec<f64> }

/// A chord type: its label and its notes above the root — tuning steps (a steps palette) or ratios.
#[derive(Clone, Debug, PartialEq)]
pub struct ChordType { pub label: Names, pub full: Names, pub iv: Vec<f64> }
impl ChordType {
    /// The type's key within its family: its English label (Full's types carry no id of their own).
    pub fn key(&self) -> &str { self.label.get("en").map(|s| s.as_str()).unwrap_or("") }
}
#[derive(Clone, Debug, PartialEq)]
pub struct Family { pub id: String, pub name: Names, pub finger: i64, pub types: Vec<ChordType> }
/// A palette of chord families (Full's typed chords).
#[derive(Clone, Debug, PartialEq)]
pub struct Palette { pub id: String, pub ratios: bool, pub families: Vec<Family> }

/// Chord fields of a mode, or those a chord mode lays over them (absent = the mode's own).
#[derive(Clone, Debug, PartialEq, Default)]
pub struct ChordSet { pub rule: Option<ChordRule>, pub palette: Option<String>, pub grid: Option<bool>, pub build: Option<String>, pub naming: Option<String> }
/// One chord mode («free», «as on an instrument», «stack», «power» …): a dictionary key for its name or its own names.
#[derive(Clone, Debug, PartialEq)]
pub struct ChordMode { pub id: String, pub name_key: Option<String>, pub name: Names, pub set: ChordSet }
#[derive(Clone, Debug, PartialEq)]
pub struct ChordModes { pub id: String, pub modes: Vec<ChordMode> }

/// Every tuning and mode, in the manifest's order.
#[derive(Clone, Debug)]
pub struct Library { pub tunings: Vec<Tuning>, pub modes: Vec<Mode>, pub palettes: Vec<Palette>, pub chord_modes: Vec<ChordModes>, pub start: String }

// ---- reading the files (numbers read from their text: a correctly rounded parse, as JavaScript's) ----
type Raw = Box<serde_json::value::RawValue>;
#[derive(Deserialize)] struct TF { id: String, #[serde(default)] name: Names, period: Raw, pitches: PF, naming: NF, #[serde(rename = "chordFit")] chord_fit: Option<String> }
#[derive(Deserialize)] struct PF { equal: Option<u32>, list: Option<Vec<CF>> }
#[derive(Deserialize)] struct CF { cents: Raw, ratio: Option<String> }
#[derive(Deserialize)] struct NF { scheme: String, #[serde(default)] names: Vec<NameF> }
#[derive(Deserialize)] struct NameF { name: Text, #[serde(default)] detail: Text }
#[derive(Deserialize)] struct MF { id: String, #[serde(default)] name: Names, tuning: String, degrees: Vec<i64>, root: i64, anchor: AF, chords: SF, naming: Option<MNF> }
#[derive(Deserialize)] struct MNF { scheme: Option<String>, #[serde(default)] detail: bool }
#[derive(Deserialize)] struct AF { policy: String }
#[derive(Deserialize)] struct IF { start: String, tunings: Vec<String>, modes: Vec<String>, palettes: Vec<String>, #[serde(rename = "chordModeSets")] chord_modes: Vec<String> }
#[derive(Deserialize)] struct RF { kind: String, #[serde(default)] triad: Vec<Raw>, #[serde(default)] seventh: Vec<Raw> }
#[derive(Deserialize, Default)] #[serde(default)] struct SF { rule: Option<RF>, palette: Option<String>, grid: Option<bool>, build: Option<String>, naming: Option<String>, modes: Option<String> }
#[derive(Deserialize)] struct PalF { id: String, kind: String, families: Vec<FamF> }
#[derive(Deserialize)] struct FamF { id: String, #[serde(default)] name: Text, #[serde(default)] finger: i64, types: Vec<TyF> }
#[derive(Deserialize)] struct TyF { label: Text, #[serde(default)] full: Text, iv: Vec<Raw> }
/// A name as Full's data writes it: one text for every language, or per language.
#[derive(Deserialize)] #[serde(untagged)] enum Text { One(String), Many(Names) }
impl Default for Text { fn default() -> Self { Text::Many(Names::new()) } }
impl From<Text> for Names { fn from(t: Text) -> Names { match t { Text::One(s) => Names::from([("en".to_string(), s)]), Text::Many(m) => m } } }
#[derive(Deserialize)] struct CmsF { id: String, modes: Vec<CmF> }
#[derive(Deserialize)] struct CmF { id: String, #[serde(rename = "nameKey")] name_key: Option<String>, #[serde(default)] name: Names, #[serde(default)] set: SF }

fn rule_of(r: &RF) -> Result<ChordRule, String> {
    let kind = match r.kind.as_str() { "tertian" => RuleKind::Tertian, "stack" => RuleKind::Stack, "power" => RuleKind::Power, "ratios" => RuleKind::Ratios,
        "palette" => RuleKind::Palette, "none" => RuleKind::None, k => return Err(format!("chord rule «{k}»")) };
    let rs = |v: &[Raw]| v.iter().map(|x| ratio(x.get())).collect::<Result<Vec<_>, _>>();
    Ok(ChordRule { kind, triad: rs(&r.triad)?, seventh: rs(&r.seventh)? })
}
fn set_of(f: &SF) -> Result<ChordSet, String> {
    Ok(ChordSet { rule: f.rule.as_ref().map(rule_of).transpose()?, palette: f.palette.clone(), grid: f.grid, build: f.build.clone(), naming: f.naming.clone() })
}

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
        let ratios = match (&f.chord_fit, &f.pitches.list) {
            (Some(k), Some(l)) if k == "ratios" => Some(l.iter().map(|c| {
                let r = c.ratio.as_deref().ok_or("chordFit ratios: a pitch without its ratio")?;
                let (a, b) = r.split_once('/').ok_or("a ratio a/b")?;
                Ok::<_, &str>((a.trim().parse::<i64>().map_err(|_| "a whole numerator")?, b.trim().parse::<i64>().map_err(|_| "a whole denominator")?))
            }).collect::<Result<Vec<_>, _>>().map_err(|e| w(e.into()))?),
            _ => None,
        };
        let names = f.naming.names.into_iter().map(|x| (x.name.into(), x.detail.into())).collect();
        Ok(Tuning { id: f.id, name: f.name, period, equal: f.pitches.equal, cents, scheme: f.naming.scheme, ratios, names })
    }
}
impl Mode {
    pub fn from_json(s: &str) -> Result<Mode, ModelError> {
        let f: MF = serde_json::from_str(s).map_err(|e| ModelError(format!("mode file: {e}")))?;
        let anchor = match f.anchor.policy.as_str() { "tonic" => Anchor::Tonic, "fixed" => Anchor::Fixed, "choice" => Anchor::Choice,
            p => return Err(ModelError(format!("mode «{}»: anchor «{p}»", f.id))) };
        if f.degrees.is_empty() { return Err(ModelError(format!("mode «{}»: no degrees", f.id))); }
        let w = |m: String| ModelError(format!("mode «{}»: {m}", f.id));
        let chords = set_of(&f.chords).map_err(w)?;
        if chords.rule.is_none() { return Err(w("chords without a rule".into())); }
        let (naming, detail) = f.naming.map(|n| (n.scheme, n.detail)).unwrap_or((None, false));
        Ok(Mode { id: f.id, name: f.name, tuning: f.tuning, degrees: f.degrees, root: f.root, anchor, chords, chord_modes: f.chords.modes, naming, detail })
    }
}
impl Palette {
    pub fn from_json(s: &str) -> Result<Palette, ModelError> {
        let f: PalF = serde_json::from_str(s).map_err(|e| ModelError(format!("palette file: {e}")))?;
        let ratios = match f.kind.as_str() { "ratios" => true, "steps" => false, k => return Err(ModelError(format!("palette «{}»: kind «{k}»", f.id))) };
        let w = |m: String| ModelError(format!("palette «{}»: {m}", f.id));
        let families = f.families.into_iter().map(|fam| Ok(Family { id: fam.id, name: fam.name.into(), finger: fam.finger,
            types: fam.types.into_iter().map(|t| Ok(ChordType { label: t.label.into(), full: t.full.into(),
                iv: t.iv.iter().map(|x| if ratios { ratio(x.get()) } else { num(x.get()) }).collect::<Result<Vec<_>, _>>()? })).collect::<Result<Vec<_>, String>>()? }))
            .collect::<Result<Vec<_>, String>>().map_err(w)?;
        Ok(Palette { id: f.id, ratios, families })
    }
}
impl ChordModes {
    pub fn from_json(s: &str) -> Result<ChordModes, ModelError> {
        let f: CmsF = serde_json::from_str(s).map_err(|e| ModelError(format!("chord modes file: {e}")))?;
        if f.modes.is_empty() { return Err(ModelError(format!("chord modes «{}»: none", f.id))); }
        let modes = f.modes.iter().map(|m| Ok(ChordMode { id: m.id.clone(), name_key: m.name_key.clone(), name: m.name.clone(), set: set_of(&m.set)? }))
            .collect::<Result<Vec<_>, String>>().map_err(|e| ModelError(format!("chord modes «{}»: {e}", f.id)))?;
        Ok(ChordModes { id: f.id, modes })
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
        let palettes: Vec<Palette> = files::PALETTES.iter().map(|j| Palette::from_json(j).expect("a built-in palette")).collect();
        let chord_modes: Vec<ChordModes> = files::CHORD_MODES.iter().map(|j| ChordModes::from_json(j).expect("built-in chord modes")).collect();
        debug_assert!(tunings.iter().map(|t| &t.id).eq(ix.tunings.iter()) && modes.iter().map(|m| &m.id).eq(ix.modes.iter())
            && palettes.iter().map(|p| &p.id).eq(ix.palettes.iter()) && chord_modes.iter().map(|c| &c.id).eq(ix.chord_modes.iter()));
        Library { tunings, modes, palettes, chord_modes, start: ix.start }
    }
    pub fn palette(&self, id: &str) -> Option<&Palette> { self.palettes.iter().find(|p| p.id == id) }
    pub fn chord_mode_set(&self, id: &str) -> Option<&ChordModes> { self.chord_modes.iter().find(|c| c.id == id) }
    /// A mode's chords under chord mode `cm` (unknown or none = the set's first; Full's `scaleView` lays its fields over the mode's).
    pub fn chords_of<'a>(&'a self, mode: &'a Mode, cm: Option<&str>) -> ChordView<'a> {
        let set = mode.chord_modes.as_deref().and_then(|id| self.chord_mode_set(id));
        let over = set.map(|s| s.modes.iter().find(|m| Some(m.id.as_str()) == cm).unwrap_or(&s.modes[0]));
        let o = over.map(|m| &m.set);
        let base = &mode.chords;
        let rule = o.and_then(|o| o.rule.as_ref()).or(base.rule.as_ref()).expect("a mode's chords have a rule");
        let palette = o.and_then(|o| o.palette.as_deref()).or(base.palette.as_deref()).and_then(|id| self.palette(id));
        let grid = o.and_then(|o| o.grid).or(base.grid).unwrap_or(false);
        let build = o.and_then(|o| o.build.as_deref()).or(base.build.as_deref()).unwrap_or("tuning");
        ChordView { mode: over.map(|m| m.id.as_str()), rule, palette, grid, build, naming: o.and_then(|o| o.naming.as_deref()) }
    }
    pub fn tuning(&self, id: &str) -> Option<&Tuning> { self.tunings.iter().find(|t| t.id == id) }
    pub fn mode(&self, id: &str) -> Option<&Mode> { self.modes.iter().find(|m| m.id == id) }
    /// A view of mode `id` (refused in words when the mode or its tuning is unknown).
    pub fn view(&self, id: &str, key: i64, key_cents: i32, tuned_from: TunedFrom, a4: f64) -> Result<View<'_>, ModelError> {
        let mode = self.mode(id).ok_or_else(|| ModelError(format!("no mode «{id}»")))?;
        let tuning = self.tuning(&mode.tuning).ok_or_else(|| ModelError(format!("mode «{id}»: no tuning «{}»", mode.tuning)))?;
        if !(a4 > 0.0 && a4.is_finite()) { return Err(ModelError("A4 must be a frequency".into())); }
        Ok(View { mode, tuning, key, key_cents, tuned_from, a4, chords: self.chords_of(mode, None) })
    }
    /// The same view under another chord mode (an unknown id falls back to the default, as Full's view does).
    pub fn with_chord_mode<'a>(&'a self, v: View<'a>, cm: &str) -> View<'a> { View { chords: self.chords_of(v.mode, Some(cm)), ..v } }
}

/// A view's chords: the chord mode in force and the fields it gives (Full's `chordRule`, `typedChords`, `gridChords`,
/// `chordBuild`, `degNaming` on the view).
#[derive(Clone, Copy, Debug)]
pub struct ChordView<'a> { pub mode: Option<&'a str>, pub rule: &'a ChordRule, pub palette: Option<&'a Palette>, pub grid: bool, pub build: &'a str, pub naming: Option<&'a str> }

/// Where a tunable grid is tuned from: the tonic (it follows the key), or a note 0..11 (0 = C).
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum TunedFrom { Tonic, Note(i64) }

/// A mode as it sounds: at a key (0..11 from C, any integer after a transpose), the key's cents (only where the key is
/// «where 1/1 lies»: a tuning not named by the 12 notes), tuned from (only for a tunable grid) and A4.
#[derive(Clone, Copy, Debug)]
pub struct View<'a> { pub mode: &'a Mode, pub tuning: &'a Tuning, pub key: i64, pub key_cents: i32, pub tuned_from: TunedFrom, pub a4: f64, pub chords: ChordView<'a> }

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
            Some(e) => eq_law(p, e as i64, a, z, k, r),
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

/// A frequency of an equal division: A · P^R · P^((k − z)/E), Full's order of operations.
fn eq_law(p: f64, e: i64, a: f64, z: i64, k: i64, r: i64) -> f64 { a * p.powf(r as f64) * p.powf((k - z) as f64 / e as f64) }
fn gcd(mut a: i64, mut b: i64) -> i64 { while b != 0 { let t = a % b; a = b; b = t; } a }
/// The fraction p/q (q ≤ 4096) whose double is exactly x (palettes write 5/4, 36/11 …).
fn ratio_of(x: f64) -> Option<(i64, i64)> { (1..=4096i64).find_map(|q| { let p = (x * q as f64).round(); (p / q as f64 == x).then_some((p as i64, q)) }) }
/// A ratio brought into one octave, in lowest terms.
fn oct_red(n: i64, d: i64) -> (i64, i64) {
    let g = gcd(n, d); let (mut n, mut d) = (n / g, d / g);
    while n >= 2 * d { if n % 2 == 0 { n /= 2 } else { d *= 2 } }
    while n < d { if d % 2 == 0 { d /= 2 } else { n *= 2 } }
    let h = gcd(n, d); (n / h, d / h)
}

/// Chords — Full's law (`scales.js` chordNotes / chordNotesAt / chordTypeFits / chordAtRoot / chordUnit), the same gates
/// in the same order: a grid of a fixed tuning, pure ratios on a tuning's root (tables; an adaptive non-octave tuning),
/// steps of an equal tuning; without a type, the mode's rule priced in its nominal equal steps. Chords sit at A/2 (an
/// octave floor below the melody, not a period).
impl View<'_> {
    fn table(&self) -> bool { self.tuning.equal.is_none() }
    /// Full's `s.edo` / `s.iv`: an equal tuning's steps, or a table mode's own degrees counted 0..n.
    fn edo(&self) -> i64 { self.tuning.equal.map(|e| e as i64).unwrap_or(self.degrees()) }
    fn iv(&self, i: i64) -> i64 { if self.table() { i } else { self.mode.degrees[i as usize] } }
    fn adaptive_period(&self) -> bool { self.tuning.period != 2.0 && self.chords.build == "adaptive" }
    /// Priced in the mode's nominal equal steps (the tuning itself when it is equal).
    fn nominal(&self, a: f64, k: i64, r: i64) -> f64 {
        match self.tuning.equal { Some(_) => self.pitch(a, 0, k, r), None => eq_law(self.tuning.period, self.edo(), a, 0, k, r) }
    }
    /// The mode has chords (Full's `supportsChords`).
    pub fn has_chords(&self) -> bool { !self.mode.no_chords() }
    /// The chord types to choose from (Full's typed chords), if the view has a palette.
    pub fn palette(&self) -> Option<&Palette> { self.chords.palette }
    /// A type of the palette by family id and the type's key (its English label).
    pub fn chord_type(&self, family: &str, label: &str) -> Option<&[f64]> {
        self.chords.palette?.families.iter().find(|f| f.id == family)?.types.iter().find(|t| t.key() == label).map(|t| t.iv.as_slice())
    }
    /// A degree as a tuning index for the record (Full's `tuningIndexOf`): melody wraps by n + 1, a chord's root by n.
    pub fn tuning_index(&self, deg: i64, chord: bool) -> i64 {
        let n = self.degrees(); let len = if chord { n } else { n + 1 };
        self.deg_k(deg.rem_euclid(len)) + self.tuning.size() * deg.div_euclid(len)
    }
    /// The mode's degree and register of tuning index `ti` (Full's `modeSlotOfTi`), or None when the mode lacks it.
    pub fn mode_slot(&self, ti: i64, oct: i64) -> Option<(i64, i64)> {
        let (e, root, n) = (self.tuning.size(), self.mode.root, self.degrees());
        let mut j = ti - root; let mut c = 0;
        if j < 0 || j > e { c = if j > e { (j - 1).div_euclid(e) } else { j.div_euclid(e) }; j -= e * c; }
        let d = (0..=n).rev().find(|&d| self.deg_k(d) - root == j)?;
        Some((d, if c != 0 { oct + c } else { oct }))
    }
    /// The rule's steps on degree `deg` (Full's `ruleChordSteps`), in the nominal equal steps.
    pub fn rule_steps(&self, deg: i64, seventh: bool) -> Vec<i64> {
        let (n, e, r) = (self.degrees(), self.edo(), self.chords.rule);
        let at = |j: i64| self.iv(j.rem_euclid(n)) + e * j.div_euclid(n);
        match r.kind {
            RuleKind::Tertian | RuleKind::Stack => (if seventh { &[0, 2, 4, 6][..] } else { &[0, 2, 4][..] }).iter().map(|q| at(deg + q)).collect(),
            RuleKind::None => vec![],
            RuleKind::Ratios => { let r0 = at(deg); (if seventh { &r.seventh } else { &r.triad }).iter().map(|&ra| r0 + (e as f64 * ra.log2()).round() as i64).collect() }
            RuleKind::Power | RuleKind::Palette => { let r0 = at(deg); vec![r0, r0 + (e as f64 * 1.5f64.log2()).round() as i64, r0 + e] }
        }
    }
    fn untyped(&self, deg: i64, oct: i64, seventh: bool) -> Vec<f64> {
        let a = self.base_hz() / 2.0;
        self.rule_steps(deg, seventh).into_iter().map(|st| self.nominal(a, st, oct)).collect()
    }
    /// A chord on degree `deg` in chord register `oct` (Full's `chordNotes`): type `ty` (steps or ratios), or the rule.
    pub fn chord_notes(&self, deg: i64, oct: i64, seventh: bool, ty: Option<&[f64]>) -> Vec<f64> {
        let n = self.degrees(); let d = deg.rem_euclid(n); let o = oct + deg.div_euclid(n);
        if let (true, Some(ty), true) = (self.table(), ty, self.chords.grid) {
            let (a, z, key) = self.anchor(); let k = key + self.mode.degrees[d as usize];
            return ty.iter().map(|&off| self.pitch(a / 2.0, z, k + off as i64, o)).collect();
        }
        if let (true, Some(ty)) = (self.table() || self.adaptive_period(), ty) {
            let (a, z, key) = self.anchor(); let root = self.pitch(a / 2.0, z, key + self.mode.degrees[d as usize], o);
            return ty.iter().map(|&ra| root * ra).collect();
        }
        let Some(ty) = ty else { return self.untyped(deg, oct, seventh) };
        let r0 = self.iv(d) + self.edo() * deg.div_euclid(n); let a = self.base_hz() / 2.0;
        ty.iter().map(|&iv| self.nominal(a, r0 + iv as i64, oct)).collect()
    }
    /// A chord on the root at tuning index `ti` (Full's `chordNotesAt`, what its engine plays); no notes when the mode
    /// lacks that root for a chord priced by degree.
    pub fn chord_notes_at(&self, ti: i64, oct: i64, seventh: bool, ty: Option<&[f64]>) -> Vec<f64> {
        let reads = match ty { Some(_) => true, None => matches!(self.chords.rule.kind, RuleKind::Tertian | RuleKind::Stack | RuleKind::Power | RuleKind::Ratios) };
        if !reads { return self.mode_slot(ti, oct).map(|(d, o)| self.chord_notes(d, o, seventh, ty)).unwrap_or_default(); }
        let Some(ty) = ty else { return self.mode_slot(ti, oct).map(|(d, o)| self.untyped(d, o, seventh)).unwrap_or_default() };
        let e = self.tuning.size(); let c = (ti - self.mode.root).div_euclid(e); let k = ti - e * c; let r = oct + c;
        if self.table() && self.chords.grid {
            let (a, z, key) = self.anchor();
            return ty.iter().map(|&off| self.pitch(a / 2.0, z, key + k + off as i64, r)).collect();
        }
        if self.table() || self.adaptive_period() {
            let (a, z, key) = self.anchor(); let root = self.pitch(a / 2.0, z, key + k, r);
            return ty.iter().map(|&ra| root * ra).collect();
        }
        let a = self.base_hz() / 2.0;
        ty.iter().map(|&iv| self.pitch(a, 0, ti + iv as i64, oct)).collect()
    }
    /// The one-note type whose price is the root itself (Full's `chordUnit`).
    pub fn chord_unit(&self) -> Vec<f64> {
        if self.table() { return vec![if self.chords.grid { 0.0 } else { 1.0 }]; }
        vec![if self.adaptive_period() { 1.0 } else { 0.0 }]
    }
    /// Does type `ty` lie wholly in the tuning on root `ti` (Full's `chordTypeFits`: only a tuning built «from the
    /// tuning» with exact ratios — Partch — can refuse; each tone, root × ratio in one octave, must be one of its pitches).
    pub fn chord_fits(&self, ty: &[f64], ti: i64) -> bool {
        if self.chords.grid || self.chords.build != "tuning" { return true; }
        let Some(rt) = self.tuning.ratios.as_ref().filter(|_| self.table()) else { return true };
        let (rn, rd) = rt[ti.rem_euclid(rt.len() as i64) as usize];
        ty.iter().all(|&x| match ratio_of(x) { Some((p, q)) => { let t = oct_red(rn * p, rd * q); rt.iter().any(|&(a, b)| oct_red(a, b) == t) } None => false })
    }
    /// What sounds on root `ti` for a chosen type (Full's `chordAtRoot`): the type when it fits, else the root alone.
    pub fn chord_at_root(&self, ty: &[f64], ti: i64) -> Vec<f64> { if self.chord_fits(ty, ti) { ty.to_vec() } else { self.chord_unit() } }
    /// A chord as Full's live hands play it: degree `deg` (0..n−1; beyond wraps into the register) in chord register `oct`,
    /// a chosen type (or the rule, with or without the seventh).
    pub fn chord_hz(&self, deg: i64, oct: i64, seventh: bool, ty: Option<&[f64]>) -> Vec<f64> {
        let ti = self.tuning_index(deg, true);
        match ty { Some(t) => { let t = self.chord_at_root(t, ti); self.chord_notes_at(ti, oct, seventh, Some(&t)) } None => self.chord_notes_at(ti, oct, seventh, None) }
    }
}

/// A name in a language as Full's `L()` reads it: that language, else «default», English, Russian, any.
pub fn pick(n: &Names, lang: &str) -> String {
    n.get(lang).or_else(|| n.get("default")).or_else(|| n.get("en")).or_else(|| n.get("ru")).or_else(|| n.values().next()).cloned().unwrap_or_default()
}
const NOTE_NAMES: [&str; 12] = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"];
const ROMAN: [&str; 7] = ["I", "II", "III", "IV", "V", "VI", "VII"];
const TONIC: &str = "\u{422}"; // Full's tonic mark «Т»
const STEP: &str = "\u{441}\u{442}"; // Full's step prefix «ст»
const SUP7: &str = "\u{2077}";
/// A quarter-tone's name: an even step is a note, an odd one the next note a half flat (Full's `name24`).
fn name24(q: i64) -> String { let q = q.rem_euclid(24); if q % 2 == 1 { format!("{}\u{bd}\u{266d}", NOTE_NAMES[(((q + 1) / 2) % 12) as usize]) } else { NOTE_NAMES[((q / 2) % 12) as usize].to_string() } }
/// A triad's quality from its two intervals in semitones (Full's `qual`).
fn qual(t: i64, f: i64) -> Option<&'static str> {
    Some(match (t, f) { (4, 7) => "", (3, 7) => "m", (3, 6) => "\u{b0}", (4, 8) => "+", (4, 6) => "\u{266d}5", (5, 7) => "sus4", (2, 7) => "sus2", _ => return None })
}
fn sev(q: &str, s: i64) -> Option<&'static str> {
    Some(match (q, s) { ("", 11) => "maj7", ("", 10) => "7", ("m", 10) => "m7", ("m", 11) => "m(maj7)", ("\u{b0}", 9) => "\u{b0}7", ("\u{b0}", 10) => "\u{f8}",
        ("+", 11) => "+(maj7)", ("+", 10) => "+7", ("\u{266d}5", 10) => "7\u{266d}5", ("sus4", 10) => "7sus4", ("sus2", 10) => "7sus2", _ => return None })
}
const STACK_Q3: [(&str, &str); 6] = [("4,7", ""), ("3,7", "m"), ("3,6", "\u{b0}"), ("4,8", "+"), ("2,7", "sus2"), ("5,7", "sus4")];
const STACK_Q4: [(&str, &str); 11] = [("4,7,11", "maj7"), ("4,7,10", "7"), ("3,7,10", "m7"), ("3,6,10", "\u{f8}"), ("3,6,9", "\u{b0}7"), ("4,7,9", "6"), ("3,7,9", "m6"),
    ("2,4,7", "add9"), ("2,3,7", "madd9"), ("5,7,10", "7sus4"), ("4,8,11", "+(maj7)")];

/// Names — Full's labels (`scales.js` namingOf / stepName / rowLabel / listLbl / chordLabel, and the grid's `noteLbl`):
/// two schemes per view — the tuning's for pitches and steps, the degrees' (a chord mode's, else the mode's, else the
/// tuning's) for the grid. Only the scheme decides, never the number of steps.
impl View<'_> {
    pub fn pitch_scheme(&self) -> &str { &self.tuning.scheme }
    pub fn degree_scheme(&self) -> &str { self.chords.naming.or(self.mode.naming.as_deref()).unwrap_or(&self.tuning.scheme) }
    fn ivx(&self, d: i64) -> i64 { if d < self.degrees() { self.iv(d) } else { self.edo() } }
    /// A step's name (steps in the mode's nominal equal steps from the tonic).
    pub fn step_name(&self, st: i64) -> String {
        match self.pitch_scheme() {
            "notes12" => NOTE_NAMES[(self.key + st).rem_euclid(12) as usize].to_string(),
            "notes24" => name24(self.key * 2 + st),
            _ => format!("{STEP}{}", st.rem_euclid(self.edo())),
        }
    }
    /// A degree's row label (0..n): the step's name for the note schemes, else its step number, the tonic marked.
    pub fn row_label(&self, deg: i64) -> String {
        match self.pitch_scheme() {
            "notes12" | "notes24" => self.step_name(self.ivx(deg)),
            _ => { let st = self.ivx(deg) % self.edo(); if st == 0 { TONIC.to_string() } else { st.to_string() } }
        }
    }
    /// A degree's label on the grid (0..n), names in language `lang` where the tuning lists them.
    pub fn degree_label(&self, deg: i64, lang: &str) -> String {
        match self.degree_scheme() {
            "list" => {
                let n = self.degrees(); let i = deg % (n + 1); let k = if i < n { self.mode.degrees[i as usize] } else { self.mode.degrees[0] };
                let a = &self.tuning.names;
                if a.is_empty() { return (deg + 1).to_string(); }
                let (nm, de) = &a[k.rem_euclid(a.len() as i64) as usize];
                let (nm, de) = (pick(nm, lang), pick(de, lang));
                if self.mode.detail && !de.is_empty() { format!("{nm} \u{b7} {de}") } else { nm }
            }
            "ordinal" => if self.ivx(deg) % self.edo() == 0 { TONIC.to_string() } else { (deg + 1).to_string() },
            _ => self.row_label(deg),
        }
    }
    /// The rule chord's name on degree `deg` (0..n−1): quality on the 12 notes (C, Am, G7 …), a stack by its pitch set
    /// (Am/C), a power chord (C5), a Roman degree elsewhere; none without chords.
    pub fn chord_label(&self, deg: i64, seventh: bool) -> String {
        let n = self.degrees(); let d = deg % n; let p12 = self.pitch_scheme() == "notes12";
        let note = |x: i64| NOTE_NAMES[(self.key + x).rem_euclid(12) as usize];
        match self.chords.rule.kind {
            RuleKind::None => return String::new(),
            RuleKind::Stack => return self.stack_label(&self.rule_steps(deg, seventh)),
            RuleKind::Tertian => {}
            _ => return if p12 { format!("{}5", note(self.iv(d))) } else { format!("{STEP}{}\u{b7}5", self.iv(d)) },
        }
        let st = self.rule_steps(deg, seventh); let r = st[0];
        if p12 {
            let root = note(r);
            let Some(q) = qual(st[1] - r, st[2] - r) else { return format!("{root}?") };
            if seventh { let sv = st[3] - r; return match sev(q, sv) { Some(x) => format!("{root}{x}"), None => format!("{root}{q}{SUP7}") }; }
            return format!("{root}{q}");
        }
        format!("{}{}", ROMAN.get(d as usize).copied().unwrap_or("?"), if seventh { SUP7 } else { "" })
    }
    fn stack_label(&self, st: &[i64]) -> String {
        if self.pitch_scheme() != "notes12" { return st.iter().map(|&x| self.step_name(x)).collect::<Vec<_>>().join("\u{2013}"); }
        let pc = |x: i64| x.rem_euclid(12); let nm = |x: i64| NOTE_NAMES[(self.key + x).rem_euclid(12) as usize];
        let mut order: Vec<i64> = vec![]; for &x in st { let p = pc(x); if !order.contains(&p) { order.push(p); } }
        let q: &[(&str, &str)] = match order.len() { 3 => &STACK_Q3, 4 => &STACK_Q4, _ => &[] };
        for &r in &order {
            let mut rel: Vec<i64> = order.iter().filter(|&&p| p != r).map(|&p| pc(p - r)).collect(); rel.sort();
            let key = rel.iter().map(|x| x.to_string()).collect::<Vec<_>>().join(",");
            if let Some((_, name)) = q.iter().find(|(k, _)| *k == key) { return format!("{}{name}{}", nm(r), if r != order[0] { format!("/{}", nm(order[0])) } else { String::new() }); }
        }
        st.iter().map(|&x| nm(x)).collect::<Vec<_>>().join("\u{2013}")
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

    /// Full's own table (engine/tools/pitch-table.mjs: node runs Handsong Full's `core/scales.js`), run once for the tests.
    fn full_table() -> &'static str {
        static T: std::sync::OnceLock<String> = std::sync::OnceLock::new();
        T.get_or_init(|| {
            let root = std::path::Path::new(env!("CARGO_MANIFEST_DIR")).join("../../..");
            let o = std::process::Command::new("node").arg("engine/tools/pitch-table.mjs").current_dir(&root).output()
                .expect("node is needed for this check (the repository's tools run on it)");
            assert!(o.status.success(), "the table did not run: {}", String::from_utf8_lossy(&o.stderr));
            String::from_utf8(o.stdout).unwrap()
        })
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
        let lib = Library::builtin();
        const BOUND: u64 = 8;
        let (mut n, mut worst, mut off, mut lines, mut exact) = (0usize, 0u64, vec![], 0usize, 0usize);
        // controls: values a broken law would give that still land within the bound (each must stay 0), and how many were tried
        let (mut c_key, mut c_tf, mut c_kc, mut c_bass, mut tried) = (0usize, 0usize, 0usize, 0usize, [0usize; 4]);
        for line in full_table().lines().filter(|l| l.starts_with('{')) {
            let j: serde_json::Value = serde_json::from_str(line).unwrap();
            if j.get("c").is_some() || j.get("nm").is_some() || j.get("r").is_some() || j.get("h").is_some() || j.get("t").is_some() { continue; }
            lines += 1;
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

    /// Full's chords against these: every mode with chords, every chord mode, every palette type and the rule with and
    /// without the seventh, degrees −1..n+1 in chord registers 0..3, keys, the key's cents, A4 and «tuned from» — through
    /// Full's live path (the root's index, the type that sounds there, `chordFreqsAt`). The same note count always; each
    /// frequency within the bound of the melody test (the same powers; a ratio chord adds one product). CONTROLS (each
    /// must miss): the key one step off, the seventh flipped (rule chords), the default chord mode instead of the chosen
    /// one, the type played whole where Full plays the root alone (Partch «as on an instrument»).
    #[test]
    fn every_chord_is_fulls_within_the_powers_rounding() {
        let lib = Library::builtin();
        const BOUND: u64 = 8;
        let close = |a: &[f64], b: &[f64]| a.len() == b.len() && a.iter().zip(b).all(|(x, y)| ulps(*x, *y) <= BOUND);
        let (mut lines, mut chords, mut notes, mut exact, mut worst, mut off) = (0usize, 0usize, 0usize, 0usize, 0u64, vec![]);
        let (mut tried, mut landed) = ([0usize; 4], [0usize; 4]);
        for line in full_table().lines().filter(|l| l.starts_with("{\"c\"")) {
            let j: serde_json::Value = serde_json::from_str(line).unwrap(); lines += 1;
            let tf = match &j["tf"] { serde_json::Value::String(_) => TunedFrom::Tonic, x => TunedFrom::Note(x.as_i64().unwrap()) };
            let m = j["m"].as_str().unwrap();
            let v0 = lib.view(m, j["key"].as_i64().unwrap(), j["kc"].as_i64().unwrap() as i32, tf, j["a"].as_f64().unwrap()).unwrap();
            let cm = j["cm"].as_str();
            let v = match cm { Some(c) => lib.with_chord_mode(v0, c), None => v0 };
            assert_eq!(v.chords.mode, cm, "{m}: the chord mode");
            let sev = j["sev"].as_bool().unwrap();
            let ty = j["fam"].as_str().map(|f| v.chord_type(f, j["lab"].as_str().unwrap()).unwrap_or_else(|| panic!("{m}: no type {f} {}", j["lab"])).to_vec());
            let mut it = j["v"].as_array().unwrap().iter();
            // the chord-mode control is judged per line: two chord modes may price a chord alike (Partch's free and
            // instrument modes agree wherever a type fits); the whole line under the default mode must not. A rule chord
            // is tried only where the chord mode changes the rule (elsewhere Full's law itself ignores the chord mode).
            let first = lib.chords_of(v.mode, None);
            let other_cm = (cm.is_some() && first.mode != cm && (ty.is_some() || first.rule != v.chords.rule)).then_some(View { chords: first, ..v });
            let mut line_cm = (false, true);
            for d in j["d0"].as_i64().unwrap()..=j["d1"].as_i64().unwrap() { for o in j["o0"].as_i64().unwrap()..=j["o1"].as_i64().unwrap() {
                let full: Vec<f64> = it.next().unwrap().as_array().unwrap().iter().map(|x| f64::from_bits(u64::from_str_radix(x.as_str().unwrap(), 16).unwrap())).collect();
                let mine = v.chord_hz(d, o, sev, ty.as_deref());
                chords += 1;
                if mine.len() != full.len() { if off.len() < 8 { off.push(format!("{m} {cm:?} {} deg {d} oct {o}: Full {} notes, here {}", j["lab"], full.len(), mine.len())); } continue; }
                for (a, b) in full.iter().zip(&mine) { let u = ulps(*a, *b); notes += 1; worst = worst.max(u); if u == 0 { exact += 1; } }
                if !close(&full, &mine) && off.len() < 8 { off.push(format!("{m} {cm:?} {} deg {d} oct {o}: Full {full:?} here {mine:?}", j["lab"])); }
                if full.is_empty() { continue; }
                tried[0] += 1; if close(&full, &View { key: v.key + 1, ..v }.chord_hz(d, o, sev, ty.as_deref())) { landed[0] += 1; }
                if ty.is_none() && matches!(v.chords.rule.kind, RuleKind::Tertian | RuleKind::Stack | RuleKind::Ratios) {
                    tried[1] += 1; if close(&full, &v.chord_hz(d, o, !sev, None)) { landed[1] += 1; } }
                if let Some(w) = other_cm { let wt = match j["fam"].as_str() { Some(f) => w.chord_type(f, j["lab"].as_str().unwrap()).map(|t| t.to_vec()), None => None };
                    if ty.is_none() || wt.is_some() { line_cm.0 = true; if !close(&full, &w.chord_hz(d, o, sev, wt.as_deref())) { line_cm.1 = false; } } }
                if let Some(t) = ty.as_deref() { if full.len() != t.len() {
                    tried[3] += 1; let ti = v.tuning_index(d, true); if close(&full, &v.chord_notes_at(ti, o, sev, Some(t))) { landed[3] += 1; } } }
            } }
            if line_cm.0 { tried[2] += 1; if line_cm.1 { landed[2] += 1; } }
        }
        assert!(lines > 2000 && notes > 500_000, "a thin table proves nothing: {lines} lines, {notes} notes");
        println!("{chords} chords, {notes} notes: {exact} the same double, worst {worst} ulp (bound {BOUND}); controls tried {tried:?}, landed {landed:?}");
        assert!(off.is_empty(), "{chords} chords compared: {off:#?}");
        assert!(tried.iter().all(|&t| t > 100), "every control must have cases: {tried:?}");
        assert_eq!(landed, [0; 4], "a broken law landed within the bound: key, seventh, chord mode, root alone");
    }

    /// Full's labels against these, per view (keys 0, 5, 14; every chord mode) in the language Full ran in: degree labels
    /// 0..n, row labels, step names over two periods and more, the rule chord's name with and without the seventh — the
    /// same strings. CONTROL: the key one step off must change some note names of every view named by notes.
    #[test]
    fn every_name_is_fulls() {
        let lib = Library::builtin();
        let (mut lines, mut strings, mut bad, mut tried, mut landed) = (0usize, 0usize, vec![], 0usize, 0usize);
        for line in full_table().lines().filter(|l| l.starts_with("{\"nm\"")) {
            let j: serde_json::Value = serde_json::from_str(line).unwrap(); lines += 1;
            let m = j["m"].as_str().unwrap(); let key = j["key"].as_i64().unwrap(); let lang = j["lang"].as_str().unwrap();
            let v0 = lib.view(m, key, 0, TunedFrom::Tonic, 440.0).unwrap();
            let v = match j["cm"].as_str() { Some(c) => lib.with_chord_mode(v0, c), None => v0 };
            let list = |k: &str| j[k].as_array().unwrap().iter().map(|x| x.as_str().unwrap().to_string()).collect::<Vec<_>>();
            let n = v.degrees();
            let mut cmp = |what: &str, full: Vec<String>, mine: Vec<String>| { strings += full.len();
                if full != mine && bad.len() < 10 { bad.push(format!("{m} key {key} {:?} {what}: Full {full:?} here {mine:?}", j["cm"])); } };
            cmp("degrees", list("deg"), (0..=n).map(|d| v.degree_label(d, lang)).collect());
            cmp("rows", list("row"), (0..=n).map(|d| v.row_label(d)).collect());
            let s0 = j["step0"].as_i64().unwrap(); let steps = list("step");
            cmp("steps", steps.clone(), (0..steps.len() as i64).map(|i| v.step_name(s0 + i)).collect());
            cmp("chords", list("chord"), (0..n).map(|d| v.chord_label(d, false)).collect());
            cmp("chords 7", list("chord7"), (0..n).map(|d| v.chord_label(d, true)).collect());
            if v.pitch_scheme() == "notes12" || v.pitch_scheme() == "notes24" {
                tried += 1; let w = View { key: key + 1, ..v };
                if (0..steps.len() as i64).map(|i| w.step_name(s0 + i)).collect::<Vec<_>>() == steps { landed += 1; }
            }
        }
        assert!(lines > 250 && strings > 10_000, "a thin table proves nothing: {lines} lines, {strings} names");
        println!("{lines} views, {strings} names the same; control tried {tried}, landed {landed}");
        assert!(bad.is_empty(), "{bad:#?}");
        assert!(tried > 100 && landed == 0, "the key control: tried {tried}, landed {landed}");
    }

    /// Full's note bands (views/common.js rectLayout, rectBase, rectNoteAt; gestures/features.js degHyst) against Full's
    /// own code: every mode's layout, every slot of every window base, the clamp of the base, and the band under a height
    /// with the hysteresis on a grid of heights and held bands. CONTROLS: the band width searched from 2 up and the
    /// band without its hysteresis must each differ from Full somewhere.
    #[test]
    fn every_band_is_fulls() {
        use crate::hands::Bands;
        let lib = Library::builtin();
        let (mut modes, mut slots, mut heights, mut bad) = (0usize, 0usize, 0usize, vec![]);
        let (mut c_dup, mut c_hyst) = (0usize, 0usize);
        // the control layout: the band width searched from 2 up instead of Full's 4 down
        let wrong = |n: i64| { for kk in [2, 3, 4] { for dd in [0, 1] { if (n + dd) % kk == 0 { return (kk, dd); } } } (4, 0) };
        for line in full_table().lines().filter(|l| l.starts_with("{\"r\"")) {
            let j: serde_json::Value = serde_json::from_str(line).unwrap(); modes += 1;
            let m = j["m"].as_str().unwrap(); let n = j["n"].as_i64().unwrap();
            if lib.mode(m).map(|x| x.degrees.len() as i64) != Some(n) { bad.push(format!("{m}: {n} notes in Full")); continue; }
            let b = Bands::of(n); let l = &j["L"];
            let full = Bands { k: l["k"].as_i64().unwrap(), dup: l["dup"].as_i64().unwrap(), block: l["block"].as_i64().unwrap(), per_oct: l["perOct"].as_i64().unwrap(),
                octaves: l["octaves"].as_i64().unwrap(), rects: l["rects"].as_i64().unwrap(), has_reg: l["hasReg"].as_bool().unwrap(), reg_bands: l["regBands"].as_i64().unwrap(),
                bands: l["bands"].as_i64().unwrap(), notes: l["notes"].as_i64().unwrap() };
            if b != full { bad.push(format!("{m}: {b:?} vs Full {full:?}")); }
            if wrong(n) != (full.k, full.dup) { c_dup += 1; }
            if b.base(9) != j["base9"].as_i64().unwrap() || b.base(-2) != j["baseN"].as_i64().unwrap() { bad.push(format!("{m}: base clamp")); }
            for (base, row) in j["slots"].as_array().unwrap().iter().enumerate() {
                for (g, x) in row.as_array().unwrap().iter().enumerate() {
                    slots += 1; let want = (x[0].as_i64().unwrap(), x[1].as_i64().unwrap());
                    if b.note_at(g as i64, b.base(base as i64)) != want { bad.push(format!("{m}: slot {g} base {base}")); }
                }
            }
        }
        for line in full_table().lines().filter(|l| l.starts_with("{\"h\"")) {
            let j: serde_json::Value = serde_json::from_str(line).unwrap();
            let (rows, h, prev, y0, dy) = (j["rows"].as_i64().unwrap(), j["H"].as_f64().unwrap(), j["prev"].as_i64().unwrap(), j["y0"].as_f64().unwrap(), j["dy"].as_f64().unwrap());
            for (i, v) in j["v"].as_array().unwrap().iter().enumerate() {
                heights += 1; let y = y0 + dy * i as f64; let want = v.as_i64().unwrap();
                if Bands::band_at(y, rows, h, prev) != want { bad.push(format!("rows {rows} prev {prev} y {y}")); }
                if Bands::band_at(y, rows, h, -1) != want { c_hyst += 1; }
            }
        }
        println!("{modes} modes, {slots} slots, {heights} heights the same as Full; controls: the search from 2 up differs on {c_dup} modes, no hysteresis on {c_hyst} heights");
        assert!(bad.is_empty(), "{:#?}", &bad[..bad.len().min(20)]);
        assert!(modes >= 70 && slots > 2000 && heights > 50000, "too little compared");
        assert!(c_dup > 0 && c_hyst > 0, "a control did not fail: dup {c_dup}, hysteresis {c_hyst}");
    }

    #[test]
    /// Full's theremin over the bands (scales.thereminHz): the same pitch and nearest note at every height, mode, key and
    /// register window. CONTROL: the pitch straight in Hz between the neighbours (not in cents) must differ.
    fn every_theremin_is_fulls() {
        use crate::hands::{Field, Layout, ModeField};
        let (mut lines, mut points, mut exact, mut worst, mut c_lin, mut bad) = (0usize, 0usize, 0usize, 0u64, 0usize, vec![]);
        for line in full_table().lines().filter(|l| l.starts_with("{\"t\"")) {
            let j: serde_json::Value = serde_json::from_str(line).unwrap(); lines += 1;
            let m = j["m"].as_str().unwrap(); let key = j["key"].as_i64().unwrap();
            let f = Field { layout: Layout::Bands, reg: j["reg"].as_i64().unwrap(), mode: Some(ModeField { id: m.into(), key, a4: 440.0, ..ModeField::default() }), ..Field::default() };
            let (h, y0, dy) = (j["H"].as_f64().unwrap(), j["y0"].as_f64().unwrap(), j["dy"].as_f64().unwrap());
            let mut y = y0;
            for v in j["v"].as_array().unwrap() {
                points += 1;
                let want = f64::from_bits(u64::from_str_radix(v[0].as_str().unwrap(), 16).unwrap());
                let (hz, d, o) = f.theremin(y, h);
                let u = ulps(hz, want); if u == 0 { exact += 1; } worst = worst.max(u);
                // the bound: a note's own (8 ulp, the frequency test's BOUND) + log2 and exp2 of a log near 8 (an ulp of it ≈ 3 ulp of Hz) → 12
                if u > 12 || d != v[1].as_i64().unwrap() || o != v[2].as_i64().unwrap() { bad.push(format!("{m} key {key} y {y}: {hz} {d} {o} vs {want} {v}")); }
                // the control: straight in Hz
                let b = f.bands(); let last = (b.notes - 1) as f64; let span = h * (b.bands - b.reg_bands) as f64 / b.bands as f64;
                let p = (last - y.min(span).max(0.0) / (span / b.notes as f64) + 0.5).max(0.0).min(last); let d0 = p.floor();
                let base = b.base(f.reg); let hz_of = |g: f64| { let (dd, oo) = b.note_at(g as i64, base); f.band_hz(dd, oo) };
                let lin = hz_of(d0) + (hz_of((d0 + 1.0).min(last)) - hz_of(d0)) * (p - d0);
                if ulps(lin, want) > 12 { c_lin += 1; }
                y += dy;
            }
        }
        println!("{lines} theremin lines, {points} heights the same as Full ({exact} to the bit, worst {worst} ulp); control: straight in Hz differs on {c_lin}");
        assert!(bad.is_empty(), "{:#?}", &bad[..bad.len().min(20)]);
        assert!(lines >= 300 && points > 70000, "too little compared");
        assert!(c_lin > 0, "the control did not fail");
    }
}
