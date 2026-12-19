//! Hand assignments (PLAN §4.6; the founder's E5 decision, 2026-12-19: «absolute freedom» — anything on any finger and
//! axis). The tracker gives, per hand, three coordinates (x, y, depth) and four pinches (thumb with index, middle, ring,
//! little). Two kinds of assignment:
//! - a PLAY: a pinch sounds notes through one or several layer sets; the pitch comes from a note field laid over an
//!   axis (cents within a period from a base frequency, so any tuning fits), optionally as a chord (the same sound,
//!   several notes, marked as one group); while held, axes move the notes' expression.
//! - a CONTROL: a source (a hand's axis, while a finger is pinched or whenever the hand is seen; or a pinch itself)
//!   moves any number of targets (scene macros, timbre macros, effect parameters, levels), each over its own range.
//! Setup data, not song data: a scene carries one as `hands`, a preset file is the same record alone.
use serde::{Deserialize, Serialize};
use crate::{LaneTarget, ModelError, Names};

pub const HANDS_FORMAT: &str = "handsong/hands";
pub const HANDS_VERSION: u32 = 1;

#[derive(Clone, Copy, Debug, Serialize, Deserialize, PartialEq, Eq, Default)]
#[serde(rename_all = "lowercase")]
pub enum Hand { #[default] Any, Left, Right }

#[derive(Clone, Copy, Debug, Serialize, Deserialize, PartialEq, Eq, Default)]
#[serde(rename_all = "lowercase")]
pub enum Finger { #[default] None, Index, Middle, Ring, Little }
impl Finger {
    /// 0..3 for the four pinches; None for «no finger».
    pub fn index(self) -> Option<usize> { match self { Finger::None => None, Finger::Index => Some(0), Finger::Middle => Some(1), Finger::Ring => Some(2), Finger::Little => Some(3) } }
}

/// x: left → right, y: top → bottom, z: depth (far → near), all 0..1 as the tracker gives them; `pinch`: 1 while the
/// control's finger is pinched, else 0.
#[derive(Clone, Copy, Debug, Serialize, Deserialize, PartialEq, Eq, Default)]
#[serde(rename_all = "lowercase")]
pub enum Axis { #[default] X, Y, Z, Pinch }

#[derive(Clone, Debug, Serialize, Deserialize)]
#[serde(default)]
pub struct HandMap {
    pub format: String,
    pub version: u32,
    pub id: String,
    pub name: Names,
    /// A hand missing for less than this keeps what it holds (the tracker drops single frames).
    pub grace_ms: f32,
    pub plays: Vec<Play>,
    pub controls: Vec<Control>,
}
impl Default for HandMap {
    fn default() -> Self { HandMap { format: HANDS_FORMAT.into(), version: HANDS_VERSION, id: String::new(), name: Names::new(), grace_ms: 120.0, plays: vec![], controls: vec![] } }
}

/// A pinch that plays.
#[derive(Clone, Debug, Serialize, Deserialize, Default)]
#[serde(default)]
pub struct Play {
    pub id: String,
    pub hand: Hand,
    pub finger: Finger,
    /// Layer sets sounding together (one set may already hold several timbres).
    pub sets: Vec<String>,
    pub field: Field,
    /// Chords mode: steps of the field above (or below) the played step; empty = single notes. A chord's notes are
    /// one group (the editor moves them together); for the sound they are ordinary notes.
    #[serde(skip_serializing_if = "Vec::is_empty")] pub chord: Vec<i32>,
    /// Chords mode in a field of Full's modes: Full's own chord on the played degree — a type of the mode's palette, or
    /// the mode's rule (`chord` stays empty then).
    #[serde(skip_serializing_if = "Option::is_none")] pub full_chord: Option<FullChord>,
    pub vel: Velocity,
    /// While held: off = the pitch stays; step = moving to another cell retunes to it; glide = continuous between cells.
    pub slide: Slide,
    /// While held: an axis moves a per-note expression dimension.
    #[serde(skip_serializing_if = "Vec::is_empty")] pub expr: Vec<ExprMap>,
}

/// A note field over an axis: `cells` = hi − lo + 1 steps side by side; step k sounds
/// base_hz · 2^((⌊k/n⌋·period + steps[k mod n]) / 1200) with n = steps.len() — or, with `mode`, degree k of one of
/// Handsong Full's modes (`tuning::View::step_hz`, Full's own pitch law; step 0 = the tonic in register 0). `rows` > 1 stacks rows along `row_axis`,
/// each `row_shift` steps above the one before (row 0 at the axis' low end; `row_flip`: at its high end — the bottom
/// of the picture for y).
#[derive(Clone, Debug, Serialize, Deserialize)]
#[serde(default)]
pub struct Field {
    pub axis: Axis,
    pub base_hz: f64,
    pub period_cents: f64,
    pub steps: Vec<f64>,
    pub lo: i32,
    pub hi: i32,
    #[serde(skip_serializing_if = "is_false")] pub flip: bool,
    pub rows: u32,
    pub row_axis: Axis,
    pub row_shift: i32,
    #[serde(skip_serializing_if = "is_false")] pub row_flip: bool,
    #[serde(skip_serializing_if = "Option::is_none")] pub mode: Option<ModeField>,
    /// Line: cells side by side along `axis` (above). Bands: Handsong Full's rectangles — the scale's notes in bands
    /// stacked along `axis` (band 0 at the low end of the picture for y), `k` notes a band, one per finger; the
    /// pinching finger picks the note in the band under the hand (`Bands` below). lo..hi and rows are not used then.
    #[serde(skip_serializing_if = "is_line")] pub layout: Layout,
    /// Bands: the register the window starts from (Full's sticky register; matters only where not every register is shown).
    #[serde(skip_serializing_if = "is_zero")] pub reg: i64,
    /// Bands: registers added to every note (Light's octave arrows per hand).
    #[serde(skip_serializing_if = "is_zero")] pub shift: i64,
}

#[derive(Clone, Copy, Debug, Serialize, Deserialize, PartialEq, Eq, Default)]
#[serde(rename_all = "lowercase")]
pub enum Layout { #[default] Line, Bands }
fn is_line(l: &Layout) -> bool { *l == Layout::Line }
fn is_zero(x: &i64) -> bool { *x == 0 }

/// How many registers exist (Full's I..IV): the most periods a band field shows.
pub const REG_N: i64 = 4;
/// The most note bands on the screen (Full's density ceiling).
const RECT_MAX: i64 = 12;
/// A neighbouring band is taken only past this share of a band's height from the border (Full's ROW_HYST).
pub const ROW_HYST: f64 = 0.16;

/// Handsong Full's rectangle layout of a scale with `n` notes a period (views/common.js rectLayout, the same law and
/// order): `k` notes a band (4, 3 or 2), `dup` = the period's top note repeated as a block's last slot, `block` slots a
/// period, `octaves` periods shown, `rects` note bands, a register band below them when not every register is shown.
#[derive(Clone, Copy, Debug, PartialEq, Eq, Serialize)]
pub struct Bands { pub k: i64, pub dup: i64, pub block: i64, pub per_oct: i64, pub octaves: i64, pub rects: i64, pub has_reg: bool, pub reg_bands: i64, pub bands: i64, pub notes: i64 }
impl Bands {
    pub fn of(n: i64) -> Bands {
        let (mut k, mut dup) = (4, 0);
        'outer: for kk in [4, 3, 2] { for dd in [0, 1] { if (n + dd) % kk == 0 { k = kk; dup = dd; break 'outer; } } }
        let block = n + dup; let per_oct = block / k;
        let octaves = (RECT_MAX / per_oct).clamp(1, REG_N); // Math.max(1, Math.min(REG_N, floor(RECT_MAX / perOct)))
        let rects = per_oct * octaves; let has_reg = octaves < REG_N; let reg_bands = has_reg as i64;
        Bands { k, dup, block, per_oct, octaves, rects, has_reg, reg_bands, bands: rects + reg_bands, notes: rects * k }
    }
    /// The window's base register (Full's rectBase): the chosen register while not all are shown, else 0.
    pub fn base(&self, reg: i64) -> i64 { if self.has_reg { reg.min(REG_N - self.octaves).max(0) } else { 0 } }
    /// Slot g (from the bottom left: band × k + finger) → (degree 0..=n, register) — Full's rectNoteAt.
    pub fn note_at(&self, g: i64, base: i64) -> (i64, i64) { (g % self.block, base + g / self.block) }
    /// The band under a height (Full's degHyst: y from the top over `h`, band 0 at the bottom): a neighbouring band only
    /// past ROW_HYST of a band from the border with the band held before (`prev`, −1 = none).
    pub fn band_at(y: f64, rows: i64, h: f64, prev: i64) -> i64 {
        let seg = h / rows as f64;
        let z = ((y / seg).floor() as i64).clamp(0, rows - 1); let d = rows - 1 - z;
        if prev >= 0 && prev <= rows - 1 && (d - prev).abs() == 1 {
            let z_top = rows - 1 - d.max(prev); let b = (z_top + 1) as f64 * seg;
            if (y - b).abs() < seg * ROW_HYST { return prev; }
        }
        d.min(rows - 1)
    }
}

/// A field in one of Full's modes: its id, the key (0 = C), the key's cents (where the tuning takes them), the note a
/// tunable grid is tuned from (none = the tonic), A4 and the chord mode (none = the mode's first).
#[derive(Clone, Debug, Serialize, Deserialize, PartialEq)]
#[serde(default)]
pub struct ModeField { pub id: String, pub key: i64, pub key_cents: i32, #[serde(skip_serializing_if = "Option::is_none")] pub tuned_from: Option<i64>, pub a4: f64,
                       #[serde(skip_serializing_if = "Option::is_none")] pub chord_mode: Option<String> }
impl Default for ModeField { fn default() -> Self { ModeField { id: String::new(), key: 0, key_cents: 0, tuned_from: None, a4: 440.0, chord_mode: None } } }

/// Full's chord on a played degree: a palette type (its family id and its key — the English label), or none of them:
/// the mode's own rule, with or without the seventh. `oct` = the chord register above the cell's register (Full's chords
/// sit at A/2, so 1 puts the root on the cell's note in an octave tuning).
#[derive(Clone, Debug, Serialize, Deserialize, PartialEq)]
#[serde(default)]
pub struct FullChord {
    #[serde(skip_serializing_if = "Option::is_none")] pub family: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")] pub label: Option<String>,
    #[serde(skip_serializing_if = "is_false")] pub seventh: bool,
    pub oct: i64,
}
impl Default for FullChord { fn default() -> Self { FullChord { family: None, label: None, seventh: false, oct: 1 } } }
impl Default for Field {
    fn default() -> Self {
        Field { axis: Axis::X, base_hz: 261.6255653005986, period_cents: 1200.0, steps: (0..12).map(|i| i as f64 * 100.0).collect(), lo: 0, hi: 12,
                flip: false, rows: 1, row_axis: Axis::Y, row_shift: 12, row_flip: false, mode: None, layout: Layout::Line, reg: 0, shift: 0 }
    }
}
impl Field {
    /// The view of a mode field (None for a field in cents; an unknown mode is refused by `check`).
    pub fn view(&self) -> Option<crate::tuning::View<'static>> {
        let m = self.mode.as_ref()?;
        let tf = m.tuned_from.map(crate::tuning::TunedFrom::Note).unwrap_or(crate::tuning::TunedFrom::Tonic);
        let lib = crate::tuning::Library::shared();
        let v = lib.view(&m.id, m.key, m.key_cents, tf, m.a4).ok()?;
        Some(match &m.chord_mode { Some(c) => lib.with_chord_mode(v, c), None => v })
    }
    /// Full's chord on the cell (rounded: a chord moves by steps): degree k mod n in register k div n + `oct`.
    pub fn full_chord_hz(&self, cell: f64, c: &FullChord) -> Vec<f64> {
        let Some(v) = self.view() else { return vec![] };
        let k = cell.round() as i64; let n = v.degrees();
        let ty = match (&c.family, &c.label) { (Some(f), Some(l)) => v.chord_type(f, l).map(|t| t.to_vec()), _ => None };
        v.chord_hz(k.rem_euclid(n), k.div_euclid(n) + c.oct, c.seventh, ty.as_deref())
    }
    /// Notes a period: the mode's degrees, or the field's steps.
    pub fn period_n(&self) -> i64 { self.view().map(|v| v.degrees()).unwrap_or(self.steps.len() as i64) }
    /// The band layout of this field (its number of notes a period).
    pub fn bands(&self) -> Bands { Bands::of(self.period_n()) }
    /// Bands: the note under band `band` (from the bottom, the register band included) for finger `f` (0 index … 3
    /// little): (degree, register) — Light's law over Full's (the register band plays the lowest note band; a finger past
    /// `k` plays nothing → None); `shift` added to the register.
    pub fn band_note(&self, band: i64, f: i64) -> Option<(i64, i64)> {
        let b = self.bands(); if f >= b.k || f < 0 { return None; }
        let rr = (band - b.reg_bands).clamp(0, b.rects - 1); let g = (rr * b.k + f).clamp(0, b.notes - 1);
        let (deg, oct) = b.note_at(g, b.base(self.reg)); Some((deg, oct + self.shift))
    }
    /// The frequency of a band note: Full's own pitch of (degree, register) in a mode field (the doubled top note keeps
    /// its own computation, as Full's), else the field's steps (degree n = the next period's first step).
    pub fn band_hz(&self, deg: i64, oct: i64) -> f64 {
        match self.view() { Some(v) => v.lead_hz(deg, oct), None => self.hz_at((oct * self.steps.len() as i64 + deg) as f64) }
    }
    /// Bands: Full's theremin (scales.thereminHz in the rectangles) at height `y` from the top of `h`: every note of the
    /// grid an equal share of the height above the register band, the pitch straight in cents between the two nearest
    /// notes; → (Hz, the nearest note's degree, its register + `shift`).
    pub fn theremin(&self, y: f64, h: f64) -> (f64, i64, i64) {
        let b = self.bands(); let last = (b.notes - 1) as f64;
        let span_bot = h * (b.bands - b.reg_bands) as f64 / b.bands as f64; let div_h = span_bot / b.notes as f64;
        let yc = y.min(span_bot).max(0.0); let fp = yc / div_h;
        let p = (last - fp + 0.5).max(0.0).min(last);
        let d0 = p.floor(); let d1 = (d0 + 1.0).min(last); let fr = p - d0;
        let base = b.base(self.reg);
        let at = |g: f64| { let (d, o) = b.note_at(g as i64, base); (d, o + self.shift) };
        let ((a0, o0), (a1, o1), (an, on)) = (at(d0), at(d1), at((p + 0.5).floor()));
        let (l0, l1) = (self.band_hz(a0, o0).log2(), self.band_hz(a1, o1).log2());
        ((l0 + (l1 - l0) * fr).exp2(), an, on)
    }
    /// The frequency of step k (any integer, also outside lo..hi: chords reach past the edges).
    pub fn hz(&self, k: i64) -> f64 { match self.view() { Some(v) => v.step_hz(k, 0), None => self.hz_at(k as f64) } }
    /// The frequency at a fractional step: straight in cents between the two neighbouring steps (glide).
    pub fn hz_at(&self, k: f64) -> f64 {
        if let Some(v) = self.view() {
            let k0 = k.floor(); let f = k - k0; let a = v.step_hz(k0 as i64, 0);
            return if f == 0.0 { a } else { a * (v.step_hz(k0 as i64 + 1, 0) / a).powf(f) };
        }
        let n = self.steps.len() as i64;
        let c = |k: i64| k.div_euclid(n) as f64 * self.period_cents + self.steps[k.rem_euclid(n) as usize];
        let k0 = k.floor(); let f = k - k0; let k0 = k0 as i64;
        let cents = if f == 0.0 { c(k0) } else { c(k0) + (c(k0 + 1) - c(k0)) * f };
        self.base_hz * (cents / 1200.0).exp2()
    }
}

#[derive(Clone, Copy, Debug, Serialize, Deserialize, PartialEq, Eq, Default)]
#[serde(rename_all = "lowercase")]
pub enum Slide { #[default] Off, Step, Glide }

/// Velocity: fixed, or from an axis at the moment of the pinch (its 0..1 over `range`).
#[derive(Clone, Debug, Serialize, Deserialize)]
#[serde(default)]
pub struct Velocity { #[serde(skip_serializing_if = "Option::is_none")] pub axis: Option<Axis>, pub fixed: f32, pub range: [f32; 2] }
impl Default for Velocity { fn default() -> Self { Velocity { axis: None, fixed: 0.8, range: [0.2, 1.0] } } }

/// An axis moving a per-note expression dimension (0 x, 1 y, 2 z, 3 pressure) while the note is held: the motion from
/// where the pinch began, `span` of the axis = the full swing; −1..1 when `bipolar`, else 0..1 starting at 0.
#[derive(Clone, Debug, Serialize, Deserialize)]
#[serde(default)]
pub struct ExprMap { pub axis: Axis, pub dim: u8, pub span: f32, pub bipolar: bool }
impl Default for ExprMap { fn default() -> Self { ExprMap { axis: Axis::Y, dim: 1, span: 0.3, bipolar: true } } }

#[derive(Clone, Copy, Debug, Serialize, Deserialize, PartialEq, Eq, Default)]
#[serde(rename_all = "lowercase")]
pub enum Mode {
    /// The value follows the axis (while the gate is open).
    #[default] Abs,
    /// Grab: a pinch takes the value where it stands, motion moves it, release leaves it there.
    Rel,
}

/// A source moving targets. The control's value v (0..1) is shaped by `curve`; each target goes from `from` (v = 0)
/// to `to` (v = 1) in its own unit. With a `finger`, the control listens only while that pinch holds.
#[derive(Clone, Debug, Serialize, Deserialize)]
#[serde(default)]
pub struct Control {
    pub id: String,
    pub name: Names,
    pub hand: Hand,
    pub finger: Finger,
    pub axis: Axis,
    pub mode: Mode,
    /// The part of the axis used: lo..hi → 0..1 (outside: the edge).
    pub input: [f32; 2],
    /// A band round the middle that reads exactly 0.5 (abs), or motion smaller than this that moves nothing (rel).
    pub dead: f32,
    /// 0 straight; above 0 a slow start (v^(1+c)), below 0 a fast start.
    pub curve: f32,
    /// One-pole smoothing time (ms) of the value as frames arrive.
    pub smooth_ms: f32,
    /// Rel: how far one whole input range moves the value (1 = the whole 0..1).
    pub gain: f32,
    /// Where the value stands before any hand moved it.
    pub start: f32,
    /// Abs: where the value goes when the gate closes (none = it stays).
    #[serde(skip_serializing_if = "Option::is_none")] pub rest: Option<f32>,
    pub targets: Vec<CtlTarget>,
}
impl Default for Control {
    fn default() -> Self {
        Control { id: String::new(), name: Names::new(), hand: Hand::Any, finger: Finger::None, axis: Axis::X, mode: Mode::Abs, input: [0.0, 1.0],
                  dead: 0.0, curve: 0.0, smooth_ms: 30.0, gain: 1.0, start: 0.0, rest: None, targets: vec![] }
    }
}
impl Control {
    /// The curve applied to a value 0..1.
    pub fn shape(&self, v: f32) -> f32 {
        let v = v.clamp(0.0, 1.0); let c = self.curve;
        if c == 0.0 { v } else if c > 0.0 { v.powf(1.0 + c) } else { 1.0 - (1.0 - v).powf(1.0 - c) }
    }
}

#[derive(Clone, Debug, Serialize, Deserialize)]
#[serde(default)]
pub struct CtlTarget { #[serde(flatten)] pub target: LaneTarget, pub from: f32, pub to: f32 }
impl Default for CtlTarget { fn default() -> Self { CtlTarget { target: LaneTarget::default(), from: 0.0, to: 1.0 } } }

/// A first assignment for any scene (until the person makes their own), as Handsong Light plays: the right hand's four
/// fingers play layer set `set` in bands of C major by height (Full's bands, four notes a band, one per finger); the left
/// hand's index and middle fingers grab the scene macros `macros` (the first two; id and the value they stand at) and move
/// them UP (Light: up = more).
pub fn basic(set: &str, macros: &[(&str, f32)], a4: f64) -> HandMap {
    let field = Field { axis: Axis::Y, layout: Layout::Bands, mode: Some(ModeField { id: "major".into(), a4, ..ModeField::default() }), ..Field::default() };
    let plays = [Finger::Index, Finger::Middle, Finger::Ring, Finger::Little].into_iter().zip(["index", "middle", "ring", "little"])
        .map(|(finger, id)| Play { id: format!("notes-{id}"), hand: Hand::Right, finger, sets: vec![set.into()], field: field.clone(), ..Play::default() }).collect();
    // up = more: y falls as the hand rises, so the control runs from 1 (the macro at 0) to 0 (the macro at 1)
    let controls = macros.iter().take(2).zip([Finger::Index, Finger::Middle]).map(|((m, v), finger)| Control {
        id: format!("grab-{m}"), hand: Hand::Left, finger, axis: Axis::Y, mode: Mode::Rel, start: (1.0 - v).clamp(0.0, 1.0),
        targets: vec![CtlTarget { target: LaneTarget { scene_macro: (*m).into(), ..LaneTarget::default() }, from: 1.0, to: 0.0 }], ..Control::default() }).collect();
    HandMap { id: "hands.basic".into(), name: [("en".to_string(), "Basic".to_string()), ("ru".to_string(), "Основные".to_string())].into_iter().collect(),
              plays, controls, ..HandMap::default() }
}

fn is_false(b: &bool) -> bool { !*b }
fn e(m: String) -> ModelError { ModelError(m) }

impl HandMap {
    pub fn from_json(s: &str) -> Result<Self, ModelError> {
        let m: HandMap = serde_json::from_str(s).map_err(|x| e(format!("hands file: {x}")))?;
        m.check()?; Ok(m)
    }
    pub fn to_json(&self) -> String { serde_json::to_string_pretty(self).unwrap() }

    /// Everything a reader must refuse, in words (names of sets, slots and effects are checked against a scene when
    /// the resolver is built).
    pub fn check(&self) -> Result<(), ModelError> {
        if self.format != HANDS_FORMAT { return Err(e(format!("not a hands record: format «{}»", self.format))); }
        if self.version > HANDS_VERSION { return Err(e(format!("hands «{}» is version {}, this engine reads up to {} — update Handsong", self.id, self.version, HANDS_VERSION))); }
        if !(0.0..=1000.0).contains(&self.grace_ms) { return Err(e("grace: 0..1000 ms".into())); }
        let mut ids = std::collections::BTreeSet::new();
        for p in &self.plays {
            let w = |m: &str| e(format!("play «{}»: {m}", p.id));
            if p.id.is_empty() { return Err(e("a play without an id".into())); }
            if !ids.insert(p.id.as_str()) { return Err(w("two assignments with this id")); }
            if p.sets.is_empty() { return Err(w("name at least one layer set")); }
            let f = &p.field;
            if let Some(m) = &f.mode {
                let lib = crate::tuning::Library::shared();
                if lib.mode(&m.id).is_none() { return Err(w(&format!("the field's mode «{}» is not one of Full's modes", m.id))); }
                if !(380.0..=480.0).contains(&m.a4) { return Err(w("A4: 380..480 Hz")); }
                if !(-50..=50).contains(&m.key_cents) || m.tuned_from.is_some_and(|t| !(0..12).contains(&t)) { return Err(w("key cents -50..50, tuned from a note 0..11")); }
                if let Some(c) = &m.chord_mode {
                    let md = lib.mode(&m.id).unwrap();
                    let ok = md.chord_modes.as_deref().and_then(|id| lib.chord_mode_set(id)).is_some_and(|s| s.modes.iter().any(|x| &x.id == c));
                    if !ok { return Err(w(&format!("the mode «{}» has no chord mode «{c}»", m.id))); }
                }
            }
            if let Some(c) = &p.full_chord {
                let Some(v) = f.view() else { return Err(w("Full's chords need a field in one of Full's modes")) };
                if !p.chord.is_empty() { return Err(w("a chord is either steps or Full's chord, not both")); }
                if !v.has_chords() { return Err(w(&format!("the mode «{}» has no chords", v.mode.id))); }
                if !(-2..=4).contains(&c.oct) { return Err(w("Full's chord register: -2..4 above the cell's")); }
                match (&c.family, &c.label) {
                    (Some(fa), Some(l)) => if v.chord_type(fa, l).is_none() { return Err(w(&format!("the mode «{}» has no chord type «{fa}» «{l}»", v.mode.id))); },
                    (None, None) => {}
                    _ => return Err(w("a chord type needs its family and its label")),
                }
                for k in [f.lo as i64, f.hi as i64 + (f.rows as i64 - 1) * f.row_shift as i64] {
                    let hz = f.full_chord_hz(k as f64, c);
                    if hz.is_empty() || hz.iter().any(|h| !(*h > 8.0 && *h < 20000.0)) { return Err(w(&format!("Full's chord on step {k} sounds {hz:.1?} Hz: within 8..20000 Hz"))); }
                }
            }
            if f.steps.is_empty() || f.steps.len() > 256 { return Err(w("the field needs 1..256 steps")); }
            if !(f.period_cents > 0.0 && f.period_cents <= 4800.0) { return Err(w("period: above 0, at most 4800 cents")); }
            if f.steps[0] != 0.0 || !f.steps.windows(2).all(|x| x[1] > x[0]) || *f.steps.last().unwrap() >= f.period_cents || f.steps.iter().any(|c| !c.is_finite()) {
                return Err(w("steps: from 0, rising, below the period"));
            }
            if !(f.base_hz > 1.0 && f.base_hz < 20000.0) { return Err(w("base frequency: 1..20000 Hz")); }
            if f.hi < f.lo || f.hi - f.lo > 512 { return Err(w("cells: hi at least lo, at most 513 cells")); }
            if !(1..=16).contains(&f.rows) { return Err(w("rows: 1..16")); }
            if f.axis == Axis::Pinch || f.row_axis == Axis::Pinch { return Err(w("the field lies over x, y or z")); }
            if f.rows > 1 && f.row_axis == f.axis { return Err(w("rows lie along another axis than the cells")); }
            if p.chord.len() > 15 || p.chord.iter().any(|s| s.abs() > 128) { return Err(w("a chord: at most 15 more notes, within 128 steps")); }
            let lo_k = f.lo as i64 + p.chord.iter().copied().min().unwrap_or(0).min(0) as i64;
            let hi_k = f.hi as i64 + (f.rows as i64 - 1) * f.row_shift as i64 + p.chord.iter().copied().max().unwrap_or(0).max(0) as i64;
            for k in [lo_k, hi_k, f.lo as i64 + (f.rows as i64 - 1) * f.row_shift as i64] {
                let hz = f.hz(k); if !(hz > 8.0 && hz < 20000.0) { return Err(w(&format!("step {k} sounds {hz:.1} Hz: the field must stay within 8..20000 Hz"))); }
            }
            if f.layout == Layout::Bands {
                if f.period_n() < 2 { return Err(w("bands need at least 2 notes a period")); }
                if !(0..REG_N).contains(&f.reg) { return Err(w("bands: the window's register 0..3")); }
                if !(-3..=3).contains(&f.shift) { return Err(w("bands: a shift of -3..3 registers")); }
                let b = f.bands();
                for (band, fi) in [(0, 0), (b.bands - 1, b.k - 1)] {
                    let Some((d, o)) = f.band_note(band, fi) else { continue };
                    let k = o * f.period_n() + d;
                    let mut hz = vec![f.band_hz(d, o)];
                    if let Some(c) = &p.full_chord { hz.extend(f.full_chord_hz(k as f64, c)); }
                    hz.extend(p.chord.iter().map(|&x| f.hz(k + x as i64)));
                    if hz.iter().any(|h| !(*h > 8.0 && *h < 20000.0)) { return Err(w(&format!("band {band} sounds {hz:.1?} Hz: within 8..20000 Hz"))); }
                }
            }
            let v = &p.vel;
            if !(0.0..=1.0).contains(&v.fixed) || !(0.0..=1.0).contains(&v.range[0]) || !(0.0..=1.0).contains(&v.range[1]) { return Err(w("velocity: 0..1")); }
            if v.axis == Some(Axis::Pinch) { return Err(w("velocity comes from x, y or z")); }
            for x in &p.expr {
                if x.dim > 3 { return Err(w("expression dimensions are 0..3")); }
                if x.axis == Axis::Pinch { return Err(w("expression comes from x, y or z")); }
                if !(x.span > 0.0 && x.span <= 2.0) { return Err(w("expression span: above 0, at most 2")); }
            }
        }
        for c in &self.controls {
            let w = |m: &str| e(format!("control «{}»: {m}", c.id));
            if c.id.is_empty() { return Err(e("a control without an id".into())); }
            if !ids.insert(c.id.as_str()) { return Err(w("two assignments with this id")); }
            if c.targets.is_empty() { return Err(w("name at least one target")); }
            if c.axis == Axis::Pinch && c.finger == Finger::None { return Err(w("a pinch source needs its finger")); }
            if c.mode == Mode::Rel && c.finger == Finger::None { return Err(w("a grab (rel) needs a finger: its pinch takes hold")); }
            if c.mode == Mode::Rel && c.axis == Axis::Pinch { return Err(w("a pinch cannot be grabbed: use abs")); }
            if !(c.input[0] < c.input[1]) || c.input.iter().any(|x| !x.is_finite()) { return Err(w("input: lo below hi")); }
            if !(0.0..0.5).contains(&c.dead) { return Err(w("dead zone: 0 up to (not including) 0.5")); }
            if !(-4.0..=4.0).contains(&c.curve) { return Err(w("curve: -4..4")); }
            if !(0.0..=5000.0).contains(&c.smooth_ms) { return Err(w("smoothing: 0..5000 ms")); }
            if !(c.gain > 0.0 && c.gain <= 16.0) { return Err(w("grab gain: above 0, at most 16")); }
            if !(0.0..=1.0).contains(&c.start) || c.rest.is_some_and(|r| !(0.0..=1.0).contains(&r)) { return Err(w("start and rest: 0..1")); }
            for (i, t) in c.targets.iter().enumerate() {
                t.target.check_kind().map_err(|m| w(&format!("target {i}: {m}")))?;
                if !t.from.is_finite() || !t.to.is_finite() { return Err(w(&format!("target {i}: a range of numbers"))); }
            }
        }
        Ok(())
    }
}
