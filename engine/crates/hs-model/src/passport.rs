//! The timbre passport: every field a person may set in a «va» timbre, with its unit and range (or its choices), by
//! section. Any editor draws its controls from this one list; a test checks the factory timbres lie inside it and the
//! engine's tests check the modulation names resolve. Ranges are what an editor offers, not what a file may hold.

#[derive(Clone, Copy, Debug, serde::Serialize)]
#[serde(tag = "type", rename_all = "lowercase")]
pub enum Kind {
    /// A number; `log`: the control moves in ratios (Hz, ms); `int`: whole numbers only.
    Num { min: f32, max: f32, unit: &'static str, log: bool, int: bool },
    Choice { of: &'static [&'static str] },
    Bool,
}

#[derive(Clone, Copy, Debug, serde::Serialize)]
pub struct Field { pub key: &'static str, pub kind: Kind }

/// A section of the record: an object (`max` = 0) or a list of at most `max` items.
#[derive(Clone, Copy, Debug, serde::Serialize)]
pub struct Section { pub key: &'static str, pub max: usize, pub fields: &'static [Field] }

const fn num(key: &'static str, min: f32, max: f32, unit: &'static str) -> Field { Field { key, kind: Kind::Num { min, max, unit, log: false, int: false } } }
const fn log(key: &'static str, min: f32, max: f32, unit: &'static str) -> Field { Field { key, kind: Kind::Num { min, max, unit, log: true, int: false } } }
const fn int(key: &'static str, min: f32, max: f32) -> Field { Field { key, kind: Kind::Num { min, max, unit: "", log: false, int: true } } }
const fn choice(key: &'static str, of: &'static [&'static str]) -> Field { Field { key, kind: Kind::Choice { of } } }

pub const ROUTES: &[&str] = &["f1", "f2", "both", "dry"];
/// The wavetable sets an oscillator may name (the engine builds each; its test checks the list), and "own".
/// Note values a delay, a tremolo or an LFO can follow (index 0 = free, in its own unit); their length in beats
/// (quarter notes). `t` = triplet, `d` = dotted.
pub const DIVISIONS: &[&str] = &["off", "1/32", "1/16t", "1/16", "1/16d", "1/8t", "1/8", "1/8d", "1/4t", "1/4", "1/4d", "1/2", "1/2d", "1/1"];
pub const DIVISION_BEATS: &[f64] = &[0.0, 0.125, 1.0 / 6.0, 0.25, 0.375, 1.0 / 3.0, 0.5, 0.75, 2.0 / 3.0, 1.0, 1.5, 2.0, 3.0, 4.0];
/// The beats of a division by name (None = «off» or unknown).
pub fn beats_of(name: &str) -> Option<f64> { DIVISIONS.iter().position(|d| *d == name).filter(|i| *i > 0).map(|i| DIVISION_BEATS[i]) }

pub const WAVE_SETS: &[&str] = &["sine-saw", "organ", "vowel", "digital", "pwm", "own"];
/// Own wavetable frames: at most this many frames of this many harmonics (the window draws them as bars).
pub const OWN_FRAMES: usize = 2;
pub const OWN_HARMONICS: usize = 32;
/// Modulation sources and destinations by name (the engine resolves each; its test checks both lists).
pub const MOD_SOURCES: &[&str] = &["env1", "env2", "env3", "env4", "lfo1", "lfo2", "lfo3", "velocity", "key", "random",
    "expr.x", "expr.y", "expr.z", "expr.pressure", "macro1", "macro2", "macro3", "macro4", "macro5", "macro6", "macro7", "macro8"];
pub const MOD_DESTS: &[&str] = &["pitch", "osc*.pitch",
    "osc1.pitch", "osc1.level", "osc1.width", "osc1.morph", "osc1.fm", "osc2.pitch", "osc2.level", "osc2.width", "osc2.morph", "osc2.fm",
    "osc3.pitch", "osc3.level", "osc3.width", "osc3.morph", "osc3.fm", "osc4.pitch", "osc4.level", "osc4.width", "osc4.morph", "osc4.fm",
    "noise.level", "f1.cutoff", "f1.reso", "f1.drive", "f2.cutoff", "f2.reso", "f2.drive", "amp.level", "amp.pan",
    "lfo1.rate", "lfo2.rate", "lfo3.rate"];

pub const TIMBRE: &[Section] = &[
    Section { key: "voice", max: 0, fields: &[choice("mode", &["poly", "mono", "legato"]), int("polyphony", 1.0, 32.0),
        log("glide_ms", 0.0, 2000.0, "ms"), num("velocity", 0.0, 1.0, ""), choice("quality", &["normal", "high"])] },
    Section { key: "osc", max: 4, fields: &[choice("shape", &["sine", "saw", "square", "triangle", "pulse", "table"]),
        choice("table", WAVE_SETS), num("morph", 0.0, 1.0, ""), num("level", 0.0, 1.0, ""),
        int("octave", -3.0, 3.0), num("semi", -12.0, 12.0, "st"), num("cents", -100.0, 100.0, "ct"), num("width", 0.02, 0.98, ""),
        int("unison", 1.0, 16.0), num("detune", 0.0, 100.0, "ct"), num("spread", 0.0, 1.0, ""), num("phase_random", 0.0, 1.0, ""),
        choice("route", ROUTES), log("ratio", 0.125, 16.0, "×"), int("fm_from", 0.0, 4.0), num("fm", 0.0, 12.0, "rad"), num("feedback", 0.0, 3.0, "rad")] },
    Section { key: "noise", max: 0, fields: &[choice("color", &["white", "pink"]), num("level", 0.0, 1.0, ""), choice("route", ROUTES)] },
    Section { key: "filters", max: 2, fields: &[choice("kind", &["ladder", "lp", "bp", "hp", "notch", "peak", "off"]),
        log("cutoff", 20.0, 20000.0, "Hz"), num("reso", 0.0, 1.05, ""), num("drive", 0.1, 8.0, "×"), num("keytrack", 0.0, 1.0, "")] },
    Section { key: "amp", max: 0, fields: &[num("level", 0.0, 1.5, ""), num("pan", -1.0, 1.0, "")] },
    Section { key: "env", max: 4, fields: &[log("a", 0.0, 10000.0, "ms"), log("d", 1.0, 10000.0, "ms"), num("s", 0.0, 1.0, ""),
        log("r", 1.0, 10000.0, "ms"), num("curve", 0.0, 1.0, "")] },
    Section { key: "lfo", max: 3, fields: &[choice("shape", &["sine", "triangle", "sawup", "sawdown", "square", "samplehold", "smooth"]),
        log("rate", 0.01, 30.0, "Hz"), log("delay_ms", 0.0, 5000.0, "ms"), log("fade_ms", 0.0, 5000.0, "ms"), Field { key: "retrigger", kind: Kind::Bool }, choice("sync", DIVISIONS)] },
    Section { key: "mods", max: 32, fields: &[choice("src", MOD_SOURCES), choice("dst", MOD_DESTS), num("depth", -4.0, 4.0, "")] },
    Section { key: "macros", max: 8, fields: &[num("value", 0.0, 1.0, "")] },
];
/// The top-level choice outside the sections.
pub const ROUTING: Field = choice("routing", &["serial", "parallel"]);

/// Every value of `t` that lies outside the passport, as «section/item/key = value».
pub fn outside(t: &crate::Timbre) -> Vec<String> {
    let v = serde_json::to_value(t).unwrap();
    let mut bad = vec![];
    fn one(bad: &mut Vec<String>, at: String, f: &Field, x: &serde_json::Value) { match f.kind {
        Kind::Num { min, max, int, .. } => { let n = x.as_f64().unwrap_or(f64::NAN) as f32;
            if !(n >= min && n <= max) || (int && n.fract() != 0.0) { bad.push(format!("{at}/{} = {x}", f.key)); } }
        Kind::Choice { of } => if !x.as_str().is_some_and(|s| of.contains(&s) || (f.key == "table" && s.is_empty())) { bad.push(format!("{at}/{} = {x}", f.key)); },
        Kind::Bool => if !x.is_boolean() { bad.push(format!("{at}/{} = {x}", f.key)); },
    } }
    for s in TIMBRE {
        let items: Vec<(String, &serde_json::Value)> = match &v[s.key] {
            serde_json::Value::Array(a) => { if a.len() > s.max { bad.push(format!("{}: {} items, at most {}", s.key, a.len(), s.max)); }
                a.iter().enumerate().map(|(i, x)| (format!("{}/{i}", s.key), x)).collect() }
            x => vec![(s.key.to_string(), x)],
        };
        for (at, item) in items { for f in s.fields { if let Some(x) = item.get(f.key) { one(&mut bad, at.clone(), f, x); } } }
    }
    one(&mut bad, String::new(), &ROUTING, &v["routing"]);
    bad
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn the_factory_timbres_lie_inside_the_passport_and_every_field_is_known() {
        for t in crate::factory::timbres() { let b = outside(&t); assert!(b.is_empty(), "{}: {b:?}", t.id); }
        // every field of the record is in the passport (a new field can't be left without a control)
        let v = serde_json::to_value(crate::Timbre::default()).unwrap();
        let skip = ["format", "version", "id", "name", "tags", "author", "licence", "routing"];
        for (k, x) in v.as_object().unwrap() {
            if skip.contains(&k.as_str()) { continue; }
            let s = TIMBRE.iter().find(|s| s.key == k).unwrap_or_else(|| panic!("section «{k}» missing"));
            let item = if let Some(a) = x.as_array() { a.first().cloned().unwrap_or_else(|| match k.as_str() {
                "lfo" => serde_json::to_value(crate::Lfo::default()).unwrap(), "macros" => serde_json::to_value(crate::Macro::default()).unwrap(),
                "mods" => serde_json::json!({"src": "env1", "dst": "pitch", "depth": 0.0}), _ => panic!("{k}") }) } else { x.clone() };
            for f in item.as_object().unwrap().keys() {
                if (k == "macros" && f == "name") || (k == "osc" && f == "harmonics") { continue; } // names and own waves: their own editors
                assert!(s.fields.iter().any(|x| x.key == f), "{k}/{f} has no control");
            }
        }
        // CONTROL: a value out of range and an unknown choice are caught
        let mut t = crate::factory::timbres().remove(0);
        t.filters[0].cutoff = 30000.0; t.osc[0].unison = 40; t.lfo.push(crate::Lfo { rate: -1.0, ..Default::default() });
        let b = outside(&t); assert_eq!(b.len(), 3, "{b:?}");
    }
}
