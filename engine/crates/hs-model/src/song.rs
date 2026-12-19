//! A song (`handsong/song` v1, PLAN §7): what plays over time on a scene's sound — a tempo map, a metre, a loop
//! brace and tracks. A note track plays one layer set of the scene: notes (beat, length, frequency, velocity) with
//! their own expression and bend curves, and automation lanes (a scene macro, a timbre macro, an effect parameter
//! or a level, over beats). Time is in beats (a beat = a quarter note); the tempo map turns beats into seconds.
//! Frequency is stored in Hz — exact in any tuning; the tuning layer (E5) adds the step beside it. Every track and
//! note has a permanent id (rule #37): edits name them in paths (`/song/tracks/<id>/notes/<id>/len`).
use serde::{Deserialize, Serialize};
use crate::{ModelError, Names};

pub const SONG_FORMAT: &str = "handsong/song";
pub const SONG_VERSION: u32 = 1;
/// The tempo range every reader accepts (bpm); the engine's synced effects take the same.
pub const BPM_MIN: f64 = 20.0;
pub const BPM_MAX: f64 = 400.0;

#[derive(Clone, Debug, Serialize, Deserialize, PartialEq)]
#[serde(default)]
pub struct Song {
    pub format: String,
    pub version: u32,
    pub id: String,
    pub name: Names,
    /// The tempo from each point on; `ramp`: moves evenly (per beat) to the next point's tempo. Empty = the scene's tempo.
    #[serde(skip_serializing_if = "Vec::is_empty")] pub tempo: Vec<TempoPoint>,
    /// Bars from each point on (the point lies on a bar line). Empty = 4/4.
    #[serde(skip_serializing_if = "Vec::is_empty")] pub metre: Vec<MetrePoint>,
    /// The loop brace in beats: while `on`, playing reaches `to` and goes on from `from`.
    #[serde(skip_serializing_if = "Option::is_none")] pub brace: Option<Brace>,
    pub tracks: Vec<Track>,
}
impl Default for Song {
    fn default() -> Self { Song { format: SONG_FORMAT.into(), version: SONG_VERSION, id: String::new(), name: Names::new(), tempo: vec![], metre: vec![], brace: None, tracks: vec![] } }
}

#[derive(Clone, Copy, Debug, Serialize, Deserialize, PartialEq, Default)]
#[serde(default)]
pub struct TempoPoint { pub beat: f64, pub bpm: f64, #[serde(skip_serializing_if = "is_false")] pub ramp: bool }

#[derive(Clone, Copy, Debug, Serialize, Deserialize, PartialEq)]
#[serde(default)]
pub struct MetrePoint { pub beat: f64, pub num: u32, pub den: u32 }
impl Default for MetrePoint { fn default() -> Self { MetrePoint { beat: 0.0, num: 4, den: 4 } } }

#[derive(Clone, Copy, Debug, Serialize, Deserialize, PartialEq, Default)]
#[serde(default)]
pub struct Brace { pub from: f64, pub to: f64, pub on: bool }

/// A track: a note track plays one layer set of the scene (its notes); an audio track plays clips of audio files
/// into a bus (`bus`: "master" or a bus id; its own level and pan). Both carry automation lanes.
#[derive(Clone, Debug, Serialize, Deserialize, PartialEq)]
#[serde(default)]
pub struct Track {
    pub id: String,
    pub name: Names,
    #[serde(skip_serializing_if = "TrackKind::is_notes")] pub kind: TrackKind,
    #[serde(skip_serializing_if = "String::is_empty")] pub set: String,
    #[serde(skip_serializing_if = "is_false")] pub mute: bool,
    #[serde(skip_serializing_if = "is_false")] pub solo: bool,
    #[serde(skip_serializing_if = "Vec::is_empty")] pub notes: Vec<Note>,
    #[serde(skip_serializing_if = "String::is_empty")] pub bus: String,
    #[serde(skip_serializing_if = "is_one")] pub gain: f32,
    #[serde(skip_serializing_if = "is_zero")] pub pan: f32,
    #[serde(skip_serializing_if = "Vec::is_empty")] pub clips: Vec<Clip>,
    #[serde(skip_serializing_if = "Vec::is_empty")] pub lanes: Vec<Lane>,
}
impl Default for Track {
    fn default() -> Self { Track { id: String::new(), name: Names::new(), kind: TrackKind::Notes, set: String::new(), mute: false, solo: false, notes: vec![],
                                   bus: String::new(), gain: 1.0, pan: 0.0, clips: vec![], lanes: vec![] } }
}

#[derive(Clone, Copy, Debug, Serialize, Deserialize, PartialEq, Eq, Default)]
#[serde(rename_all = "lowercase")]
pub enum TrackKind { #[default] Notes, Audio }
impl TrackKind { fn is_notes(&self) -> bool { *self == TrackKind::Notes } }

/// A clip: `len` seconds of the media file `media` (a file of the project's `media/` folder) from `from` seconds into
/// it, starting at `beat`; its level (linear) and fades (seconds; an S-curve). Audio is never stretched by the tempo.
#[derive(Clone, Debug, Serialize, Deserialize, PartialEq)]
#[serde(default)]
pub struct Clip {
    pub id: String,
    pub media: String,
    pub beat: f64,
    #[serde(skip_serializing_if = "is_zero64")] pub from: f64,
    pub len: f64,
    #[serde(skip_serializing_if = "is_one")] pub gain: f32,
    pub fade_in: f64,
    pub fade_out: f64,
}
impl Default for Clip { fn default() -> Self { Clip { id: String::new(), media: String::new(), beat: 0.0, from: 0.0, len: 1.0, gain: 1.0, fade_in: 0.005, fade_out: 0.005 } } }

#[derive(Clone, Debug, Serialize, Deserialize, PartialEq)]
#[serde(default)]
pub struct Note {
    pub id: String,
    pub beat: f64,
    pub len: f64,
    pub hz: f64,
    pub vel: f32,
    /// Per-note expression (0 x, 1 y, 2 z, 3 pressure): steps at beats from the note's start.
    #[serde(skip_serializing_if = "Vec::is_empty")] pub expr: Vec<NoteCurve>,
    /// Bend in cents: steps at beats from the note's start.
    #[serde(skip_serializing_if = "Vec::is_empty")] pub bend: Vec<[f64; 2]>,
    /// Notes played as one chord share a group (the editor moves them together); for the sound it changes nothing.
    #[serde(skip_serializing_if = "String::is_empty")] pub group: String,
}
impl Default for Note { fn default() -> Self { Note { id: String::new(), beat: 0.0, len: 1.0, hz: 440.0, vel: 0.8, expr: vec![], bend: vec![], group: String::new() } } }

#[derive(Clone, Debug, Serialize, Deserialize, PartialEq, Default)]
#[serde(default)]
pub struct NoteCurve { pub dim: u8, pub pts: Vec<[f64; 2]> }

/// An automation lane: points (beat, value in the target's unit); `ramp` (default): straight lines between points,
/// else steps. Before the first point the lane holds the first value; after the last, the last.
#[derive(Clone, Debug, Serialize, Deserialize, PartialEq)]
#[serde(default)]
pub struct Lane { pub target: LaneTarget, pub pts: Vec<[f64; 2]>, pub ramp: bool }
impl Default for Lane { fn default() -> Self { Lane { target: LaneTarget::default(), pts: vec![], ramp: true } } }

/// Exactly one of: `scene_macro` (a scene macro's id; 0..1), `slot` + `macro` (a timbre macro 0..1), `fx` + `param`
/// (an effect parameter in its unit; `fx` as in scene macros: "slot:<id>/<n>", "bus:<id>/<n>", "master/<n>"),
/// `gain` ("slot:<id>", "bus:<id>" or "master"; linear).
#[derive(Clone, Debug, Serialize, Deserialize, PartialEq, Default)]
#[serde(default)]
pub struct LaneTarget {
    #[serde(skip_serializing_if = "String::is_empty")] pub scene_macro: String,
    #[serde(skip_serializing_if = "String::is_empty")] pub slot: String,
    #[serde(rename = "macro", skip_serializing_if = "Option::is_none")] pub macro_n: Option<u8>,
    #[serde(skip_serializing_if = "String::is_empty")] pub fx: String,
    #[serde(skip_serializing_if = "String::is_empty")] pub param: String,
    #[serde(skip_serializing_if = "String::is_empty")] pub gain: String,
}

impl Track {
    /// The chords of a note track, as lists of note indices (each sorted by pitch, chords by time): notes sharing a
    /// `group`, and among the notes without one, two or more that start within `tol` beats of the chord's first note
    /// (a played or imported chord). The editor selects and moves each as a whole; the sound is untouched.
    pub fn chords(&self, tol: f64) -> Vec<Vec<usize>> {
        let mut out: Vec<Vec<usize>> = vec![];
        let mut by: std::collections::BTreeMap<&str, Vec<usize>> = Default::default();
        let mut free: Vec<usize> = vec![];
        for (i, n) in self.notes.iter().enumerate() { if n.group.is_empty() { free.push(i); } else { by.entry(n.group.as_str()).or_default().push(i); } }
        out.extend(by.into_values().filter(|g| g.len() > 1));
        free.sort_by(|&a, &b| self.notes[a].beat.total_cmp(&self.notes[b].beat));
        let mut k = 0;
        while k < free.len() {
            let b0 = self.notes[free[k]].beat; let mut j = k + 1;
            while j < free.len() && self.notes[free[j]].beat - b0 <= tol { j += 1; }
            if j - k > 1 { out.push(free[k..j].to_vec()); }
            k = j;
        }
        for c in &mut out { c.sort_by(|&a, &b| self.notes[a].hz.total_cmp(&self.notes[b].hz)); }
        out.sort_by(|a, b| { let s = |c: &Vec<usize>| c.iter().map(|&i| self.notes[i].beat).fold(f64::MAX, f64::min); s(a).total_cmp(&s(b)) });
        out
    }
}

impl LaneTarget {
    /// Exactly one kind of target, with what that kind needs (names are checked against a scene later).
    pub fn check_kind(&self) -> Result<(), String> {
        let kinds = [!self.scene_macro.is_empty(), self.macro_n.is_some(), !self.fx.is_empty(), !self.gain.is_empty()].iter().filter(|x| **x).count();
        if kinds != 1 { return Err("name exactly one target (scene_macro, slot + macro, fx + param, gain)".into()); }
        if self.macro_n.is_some() && self.slot.is_empty() { return Err("a timbre macro needs its slot".into()); }
        if !self.fx.is_empty() && self.param.is_empty() { return Err("an effect target needs its param".into()); }
        Ok(())
    }
}

fn is_false(b: &bool) -> bool { !*b }
fn is_one(x: &f32) -> bool { *x == 1.0 }
fn is_zero(x: &f32) -> bool { *x == 0.0 }
fn is_zero64(x: &f64) -> bool { *x == 0.0 }
fn e(m: String) -> ModelError { ModelError(m) }
fn sorted(p: &[[f64; 2]]) -> bool { p.windows(2).all(|w| w[0][0] <= w[1][0]) && p.iter().all(|x| x[0].is_finite() && x[1].is_finite()) }

impl Song {
    pub fn from_json(s: &str) -> Result<Self, ModelError> {
        let t: Song = serde_json::from_str(s).map_err(|x| e(format!("song file: {x}")))?;
        if t.format != SONG_FORMAT { return Err(e(format!("not a song: format «{}»", t.format))); }
        if t.version > SONG_VERSION { return Err(e(format!("song «{}» is version {}, this engine reads up to {} — update Handsong", t.id, t.version, SONG_VERSION))); }
        t.check()?; Ok(t)
    }
    pub fn to_json(&self) -> String { serde_json::to_string_pretty(self).unwrap() }
    pub fn track(&self, id: &str) -> Option<&Track> { self.tracks.iter().find(|t| t.id == id) }

    /// Everything a reader must refuse, in words (the scene's names are checked when it is compiled against one).
    pub fn check(&self) -> Result<(), ModelError> {
        for (i, p) in self.tempo.iter().enumerate() {
            if !(BPM_MIN..=BPM_MAX).contains(&p.bpm) { return Err(e(format!("tempo point {i}: {} bpm is outside {BPM_MIN}..{BPM_MAX}", p.bpm))); }
            if i == 0 && p.beat != 0.0 { return Err(e("the first tempo point lies at beat 0".into())); }
            if i > 0 && !(p.beat > self.tempo[i - 1].beat) { return Err(e(format!("tempo point {i}: beats must rise"))); }
        }
        for (i, m) in self.metre.iter().enumerate() {
            if !(1..=64).contains(&m.num) || ![1, 2, 4, 8, 16, 32].contains(&m.den) { return Err(e(format!("metre point {i}: {}/{} is not a metre", m.num, m.den))); }
            if i == 0 && m.beat != 0.0 { return Err(e("the first metre point lies at beat 0".into())); }
            if i > 0 {
                let prev = self.metre[i - 1]; let bar = prev.num as f64 * 4.0 / prev.den as f64;
                let k = (m.beat - prev.beat) / bar;
                if !(m.beat > prev.beat) || (k - k.round()).abs() > 1e-9 { return Err(e(format!("metre point {i}: beat {} is not on a bar line of {}/{}", m.beat, prev.num, prev.den))); }
            }
        }
        if let Some(b) = self.brace { if !(b.from >= 0.0 && b.to > b.from && b.to.is_finite()) { return Err(e(format!("loop brace {}..{}: from at 0 or later, to after from", b.from, b.to))); } }
        let mut ids = std::collections::BTreeSet::new();
        for t in &self.tracks {
            if t.id.is_empty() { return Err(e("a track without an id".into())); }
            if !ids.insert(t.id.as_str()) { return Err(e(format!("two tracks «{}»", t.id))); }
            let mut nid = std::collections::BTreeSet::new();
            if t.kind == TrackKind::Audio {
                if !t.notes.is_empty() { return Err(e(format!("track «{}»: an audio track holds clips, not notes", t.id))); }
                if !(0.0..=4.0).contains(&t.gain) || !(-1.0..=1.0).contains(&t.pan) { return Err(e(format!("track «{}»: level 0..4, pan -1..1", t.id))); }
            } else if !t.clips.is_empty() { return Err(e(format!("track «{}»: a note track holds notes, not clips", t.id))); }
            for c in &t.clips {
                let w = |m: &str| e(format!("track «{}», clip «{}»: {m}", t.id, c.id));
                if c.id.is_empty() { return Err(e(format!("track «{}»: a clip without an id", t.id))); }
                if !nid.insert(c.id.as_str()) { return Err(w("two clips with this id")); }
                if c.media.is_empty() || c.media.contains(['/', '\\']) || c.media.starts_with('.') { return Err(w("the media is a file name of the project's media folder")); }
                if !(c.beat >= 0.0 && c.beat.is_finite()) { return Err(w("starts before the song")); }
                if !(c.from >= 0.0 && c.len > 0.0 && c.len.is_finite()) { return Err(w("a range from 0 on, longer than 0")); }
                if !(c.fade_in >= 0.0 && c.fade_out >= 0.0 && c.fade_in + c.fade_out <= c.len) { return Err(w("fades of 0 or more, together no longer than the clip")); }
                if !(0.0..=4.0).contains(&c.gain) { return Err(w("level 0..4")); }
            }
            for n in &t.notes {
                let w = |m: &str| e(format!("track «{}», note «{}»: {m}", t.id, n.id));
                if n.id.is_empty() { return Err(e(format!("track «{}»: a note without an id", t.id))); }
                if !nid.insert(n.id.as_str()) { return Err(w("two notes with this id")); }
                if !(n.beat >= 0.0 && n.beat.is_finite()) { return Err(w("starts before the song")); }
                if !(n.len > 0.0 && n.len.is_finite()) { return Err(w("a length above 0")); }
                if !(n.hz > 0.0 && n.hz < 30000.0) { return Err(w("frequency outside 0..30000 Hz")); }
                if !(0.0..=1.0).contains(&n.vel) { return Err(w("velocity outside 0..1")); }
                if n.expr.iter().any(|c| c.dim > 3 || !sorted(&c.pts) || c.pts.iter().any(|p| p[0] < 0.0)) { return Err(w("expression: dims 0..3, points rising from 0")); }
                if !sorted(&n.bend) || n.bend.iter().any(|p| p[0] < 0.0) { return Err(w("bend: points rising from 0")); }
            }
            for (li, l) in t.lanes.iter().enumerate() {
                l.target.check_kind().map_err(|m| e(format!("track «{}», lane {li}: {m}", t.id)))?;
                if l.pts.is_empty() || !sorted(&l.pts) { return Err(e(format!("track «{}», lane {li}: points rising in beats", t.id))); }
            }
        }
        Ok(())
    }

    /// The last beat a note ends or a lane point lies (clips last seconds, not beats: the compiled song's `end` counts them).
    pub fn end_beat(&self) -> f64 {
        self.tracks.iter().flat_map(|t| t.notes.iter().map(|n| n.beat + n.len).chain(t.lanes.iter().filter_map(|l| l.pts.last().map(|p| p[0]))))
            .fold(0.0, f64::max)
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    fn ok() -> Song {
        Song::from_json(r#"{"format":"handsong/song","version":1,"id":"s","tempo":[{"beat":0,"bpm":100,"ramp":true},{"beat":8,"bpm":120}],
            "metre":[{"beat":0,"num":3,"den":4},{"beat":6,"num":7,"den":8}],"brace":{"from":0,"to":4,"on":true},
            "tracks":[{"id":"keys","set":"main","notes":[{"id":"n1","beat":0,"len":1,"hz":220,"vel":0.7,"expr":[{"dim":0,"pts":[[0,0],[0.5,1]]}],"bend":[[0.25,50]]}],
            "lanes":[{"target":{"scene_macro":"bright"},"pts":[[0,0],[4,1]]}]}]}"#).unwrap()
    }
    #[test]
    fn a_song_round_trips_and_every_mistake_is_refused_in_words() {
        let s = ok();
        assert_eq!(Song::from_json(&s.to_json()).unwrap(), s);
        assert_eq!(s.end_beat(), 4.0);
        let bad = |f: &dyn Fn(&mut Song), want: &str| {
            let mut t = s.clone(); f(&mut t);
            let m = t.check().expect_err(want).0; assert!(m.contains(want), "«{m}» lacks «{want}»");
        };
        bad(&|t| t.tempo[1].bpm = 500.0, "outside 20");
        bad(&|t| t.tempo[1].beat = 0.0, "beats must rise");
        bad(&|t| t.tempo[0].beat = 1.0, "first tempo point");
        bad(&|t| t.metre[1].beat = 5.0, "not on a bar line");
        bad(&|t| t.metre[1].den = 5, "not a metre");
        bad(&|t| t.brace = Some(Brace { from: 3.0, to: 2.0, on: true }), "loop brace");
        bad(&|t| { let x = t.tracks[0].clone(); t.tracks.push(x); }, "two tracks");
        bad(&|t| { let n = t.tracks[0].notes[0].clone(); t.tracks[0].notes.push(n); }, "two notes");
        bad(&|t| t.tracks[0].notes[0].len = 0.0, "length above 0");
        bad(&|t| t.tracks[0].notes[0].hz = -1.0, "frequency");
        bad(&|t| t.tracks[0].notes[0].vel = 2.0, "velocity");
        bad(&|t| t.tracks[0].notes[0].expr[0].dim = 4, "expression");
        bad(&|t| t.tracks[0].notes[0].bend = vec![[1.0, 0.0], [0.5, 0.0]], "bend");
        bad(&|t| t.tracks[0].lanes[0].target.gain = "master".into(), "exactly one target");
        bad(&|t| t.tracks[0].lanes[0].pts.clear(), "points rising");
        bad(&|t| { t.tracks[0].lanes[0].target = LaneTarget { macro_n: Some(0), ..Default::default() }; }, "needs its slot");
        // a newer version is refused, a wrong format too
        assert!(Song::from_json(&s.to_json().replace("\"version\": 1", "\"version\": 2")).unwrap_err().0.contains("update Handsong"));
        assert!(Song::from_json(&s.to_json().replace("handsong/song", "handsong/scene")).unwrap_err().0.contains("not a song"));
    }

    #[test]
    fn chords_are_found_by_their_group_or_by_starting_together() {
        let n = |id: &str, beat: f64, hz: f64, group: &str| Note { id: id.into(), beat, hz, group: group.into(), ..Default::default() };
        let t = Track { id: "k".into(), notes: vec![
            n("a", 0.0, 330.0, ""), n("b", 0.01, 262.0, ""), n("c", 0.02, 392.0, ""),   // a strummed chord, 0.02 beats wide
            n("d", 1.0, 440.0, ""),                                                   // a single note
            n("e", 2.0, 500.0, "g1"), n("f", 2.5, 300.0, "g1"),                       // a recorded chord (marked), however it lies
            n("g", 2.5, 200.0, "g2"),                                                 // a group of one is no chord
        ], ..Default::default() };
        assert_eq!(t.chords(0.03), vec![vec![1, 0, 2], vec![5, 4]], "by pitch inside, by time between");
        // CONTROL: a tolerance narrower than the strum finds none of it
        assert_eq!(t.chords(0.005), vec![vec![5, 4]]);
        // marked notes never join a chord by time
        assert!(t.chords(10.0).iter().all(|c| !(c.contains(&4) && c.contains(&3))));
    }
}
