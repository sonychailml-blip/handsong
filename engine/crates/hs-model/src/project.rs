//! A project on disk, every change kept (PLAN §7, E4): a folder with `project.json` (a snapshot of the scene, the
//! journal it goes with and where it stands in it) and the journal (`journal.jsonl`, after a compaction
//! `journal-<n>.jsonl`; one line per change, written and flushed the moment it is made).
//! Opening reads the snapshot and replays what came after it, so a crash loses nothing; the whole history stays, so
//! undo and redo work after a restart. A compaction (`compact`) keeps the last steps of the history and starts a new
//! journal; the snapshot names it, so the switch is one atomic rename. A change is an edit at a path in the scene (`/slots/pad/chain/0/set/mix`; a
//! segment names an array item by its `id` or by its number); its inverse is kept beside it.
use crate::{ModelError, Scene};
use serde::{Deserialize, Serialize};
use serde_json::Value;
use std::io::Write;
use std::path::{Path, PathBuf};

pub const PROJECT_FORMAT: &str = "handsong/project";
/// 2: the snapshot names its journal (ENGINE-8, compaction); a version-1 snapshot means `journal.jsonl`.
pub const PROJECT_VERSION: u32 = 2;
const JOURNAL: &str = "journal.jsonl";

/// One edit of the scene.
#[derive(Clone, Debug, PartialEq, Serialize, Deserialize)]
#[serde(tag = "op", rename_all = "lowercase")]
pub enum Edit {
    /// Put `value` at `path` (an object key may be new).
    Set { path: String, value: Value },
    /// Insert `value` into the array at `path`, before item `at` (`at` = its length appends).
    Insert { path: String, at: usize, value: Value },
    /// Remove item `at` of the array at `path`.
    Remove { path: String, at: usize },
    /// Remove the key at `path` (an object member).
    Unset { path: String },
    /// Several edits as one step (undone together).
    Group { edits: Vec<Edit> },
}

#[derive(Clone, Debug, Serialize, Deserialize)]
#[serde(tag = "kind", rename_all = "lowercase")]
enum Line { Do { n: u64, edit: Edit, undo: Edit }, Undo { n: u64 }, Redo { n: u64 } }
impl Line { fn n(&self) -> u64 { match self { Line::Do { n, .. } | Line::Undo { n } | Line::Redo { n } => *n } } }

#[derive(Serialize, Deserialize)]
struct Snapshot { format: String, version: u32, scene: Scene, journal_at: u64, #[serde(default = "journal0")] journal: String }
fn journal0() -> String { JOURNAL.into() }

fn err(m: impl Into<String>) -> ModelError { ModelError(m.into()) }
fn append(p: &Path) -> Result<std::fs::File, ModelError> { std::fs::OpenOptions::new().create(true).append(true).open(p).map_err(|e| err(format!("journal: {e}"))) }

/// Resolve one path segment inside `v`: an object key, an array number, or an array item's `id`.
fn step<'a>(v: &'a mut Value, seg: &str, full: &str) -> Result<&'a mut Value, ModelError> {
    match v {
        Value::Object(m) => m.get_mut(seg).ok_or_else(|| err(format!("{full}: no «{seg}»"))),
        Value::Array(a) => {
            let i = match seg.parse::<usize>() { Ok(i) => i, Err(_) => a.iter().position(|x| x.get("id").and_then(|i| i.as_str()) == Some(seg))
                                                                   .ok_or_else(|| err(format!("{full}: no item «{seg}»")))? };
            let n = a.len(); a.get_mut(i).ok_or_else(|| err(format!("{full}: item {i} of {n}")))
        }
        _ => Err(err(format!("{full}: «{seg}» inside a value"))),
    }
}
fn split(path: &str) -> Result<Vec<&str>, ModelError> {
    if !path.starts_with('/') || path.len() < 2 { return Err(err(format!("«{path}»: a path starts with / and names something"))); }
    Ok(path[1..].split('/').collect())
}
fn parent<'a>(root: &'a mut Value, path: &str) -> Result<(&'a mut Value, String), ModelError> {
    let segs = split(path)?; let (last, head) = segs.split_last().unwrap();
    let mut v = root; for s in head { v = step(v, s, path)?; }
    Ok((v, last.to_string()))
}
/// The value at `path` (segments as in an edit: keys, numbers, item ids).
pub fn target<'a>(root: &'a mut Value, path: &str) -> Result<&'a mut Value, ModelError> {
    let mut v = root; for s in split(path)? { v = step(v, s, path)?; } Ok(v)
}

/// Apply `e` to `root`; returns the edit that undoes it. On an error `root` is unchanged.
pub fn apply(root: &mut Value, e: &Edit) -> Result<Edit, ModelError> {
    match e {
        Edit::Set { path, value } => {
            let (p, key) = parent(root, path)?;
            match p {
                Value::Object(m) => Ok(match m.insert(key.clone(), value.clone()) { Some(old) => Edit::Set { path: path.clone(), value: old }, None => Edit::Unset { path: path.clone() } }),
                _ => { let t = step(p, &key, path)?; let old = std::mem::replace(t, value.clone()); Ok(Edit::Set { path: path.clone(), value: old }) }
            }
        }
        Edit::Unset { path } => {
            let (p, key) = parent(root, path)?;
            let Value::Object(m) = p else { return Err(err(format!("{path}: only an object member can be unset"))) };
            let old = m.remove(&key).ok_or_else(|| err(format!("{path}: nothing to unset")))?;
            Ok(Edit::Set { path: path.clone(), value: old })
        }
        Edit::Insert { path, at, value } => {
            let Value::Array(a) = target(root, path)? else { return Err(err(format!("{path}: not a list"))) };
            if *at > a.len() { return Err(err(format!("{path}: insert at {at} of {}", a.len()))); }
            a.insert(*at, value.clone()); Ok(Edit::Remove { path: path.clone(), at: *at })
        }
        Edit::Remove { path, at } => {
            let Value::Array(a) = target(root, path)? else { return Err(err(format!("{path}: not a list"))) };
            if *at >= a.len() { return Err(err(format!("{path}: remove {at} of {}", a.len()))); }
            Ok(Edit::Insert { path: path.clone(), at: *at, value: a.remove(*at) })
        }
        Edit::Group { edits } => {
            let mut undo = Vec::with_capacity(edits.len());
            for x in edits {
                match apply(root, x) { Ok(u) => undo.push(u), Err(m) => { for u in undo.iter().rev() { let _ = apply(root, u); } return Err(m); } }
            }
            undo.reverse(); Ok(Edit::Group { edits: undo })
        }
    }
}

/// An open project. `check` is asked about every new scene (the engine's builder: «does it build?»); a refused edit
/// changes nothing, on disk or in memory.
pub struct Project {
    pub dir: PathBuf,
    pub scene: Scene,
    history: Vec<(Edit, Edit)>, // (edit, its undo), oldest first
    at: usize,                  // edits in effect = history[..at]
    n: u64,                     // lines written
    journal: std::fs::File,
    jname: String,              // the journal's file name (the snapshot names it)
    /// Words about what opening found (a cut-off last line dropped, …).
    pub notes: Vec<String>,
    /// The edit the last step applied (an undo applies the inverse) — for the engine: live or rebuild.
    pub applied: Option<Edit>,
}

type Check<'a> = &'a dyn Fn(&Scene) -> Result<(), String>;

fn scene_from(v: Value) -> Result<Scene, ModelError> {
    let s: Scene = serde_json::from_value(v).map_err(|e| err(format!("the edit leaves no valid scene: {e}")))?;
    Ok(s)
}

impl Project {
    /// A new project folder (must not hold a project yet).
    pub fn create(dir: &Path, scene: Scene) -> Result<Project, ModelError> {
        std::fs::create_dir_all(dir).map_err(|e| err(format!("{}: {e}", dir.display())))?;
        if dir.join("project.json").exists() { return Err(err(format!("{}: a project is already there", dir.display()))); }
        let journal = append(&dir.join(JOURNAL))?;
        let mut p = Project { dir: dir.into(), scene, history: vec![], at: 0, n: 0, journal, jname: JOURNAL.into(), notes: vec![], applied: None };
        p.save()?; Ok(p)
    }

    /// Open a project: the snapshot, then every journal line after it.
    pub fn open(dir: &Path) -> Result<Project, ModelError> {
        let snap: Snapshot = serde_json::from_str(&std::fs::read_to_string(dir.join("project.json")).map_err(|e| err(format!("project.json: {e}")))?)
            .map_err(|e| err(format!("project.json: {e}")))?;
        if snap.format != PROJECT_FORMAT { return Err(err(format!("not a Handsong project: «{}»", snap.format))); }
        if snap.version > PROJECT_VERSION { return Err(err(format!("project version {} is newer than this program ({PROJECT_VERSION}) — update Handsong", snap.version))); }
        // only the journal the snapshot names (a file left by a compaction that stopped half-way is not read)
        if snap.journal.contains(['/', '\\']) || !snap.journal.starts_with("journal") { return Err(err(format!("project.json: a strange journal name «{}»", snap.journal))); }
        let text = std::fs::read_to_string(dir.join(&snap.journal)).unwrap_or_default();
        let mut lines = vec![]; let mut notes = vec![];
        let all: Vec<&str> = text.split('\n').filter(|l| !l.trim().is_empty()).collect();
        for (k, l) in all.iter().enumerate() {
            match serde_json::from_str::<Line>(l) {
                Ok(x) => lines.push(x),
                Err(_) if k + 1 == all.len() => notes.push("the last change was cut off (the program stopped while writing it) and is dropped".into()),
                Err(e) => return Err(err(format!("journal line {}: {e} — the journal is damaged", k + 1))),
            }
        }
        for (k, l) in lines.iter().enumerate() { if l.n() != k as u64 + 1 { return Err(err(format!("journal line {}: number {} out of order — the journal is damaged", k + 1, l.n()))); } }
        if snap.journal_at > lines.len() as u64 { return Err(err(format!("the snapshot is ahead of the journal ({} > {})", snap.journal_at, lines.len()))); }
        // the history from every line; the edits after the snapshot are applied to it
        let mut root = serde_json::to_value(&snap.scene).unwrap();
        let (mut history, mut at): (Vec<(Edit, Edit)>, usize) = (vec![], 0);
        for (k, l) in lines.iter().enumerate() {
            let live = k as u64 >= snap.journal_at;
            let what = match l {
                Line::Do { edit, undo, .. } => { history.truncate(at); history.push((edit.clone(), undo.clone())); at += 1; edit.clone() }
                Line::Undo { .. } => { if at == 0 { return Err(err(format!("journal line {}: an undo with nothing to undo", k + 1))); } at -= 1; history[at].1.clone() }
                Line::Redo { .. } => { if at >= history.len() { return Err(err(format!("journal line {}: a redo with nothing to redo", k + 1))); } at += 1; history[at - 1].0.clone() }
            };
            if live { apply(&mut root, &what).map_err(|m| err(format!("journal line {}: {}", k + 1, m.0)))?; }
        }
        let scene = scene_from(root)?;
        // rewrite the journal without a cut-off tail, so the next line starts clean
        if !notes.is_empty() {
            let mut t = String::new(); for l in &lines { t.push_str(&serde_json::to_string(l).unwrap()); t.push('\n'); }
            std::fs::write(dir.join(&snap.journal), t).map_err(|e| err(format!("journal: {e}")))?;
        }
        let journal = append(&dir.join(&snap.journal))?;
        Ok(Project { dir: dir.into(), scene, history, at, n: lines.len() as u64, journal, jname: snap.journal, notes, applied: None })
    }

    fn write(&mut self, l: &Line) -> Result<(), ModelError> {
        let mut s = serde_json::to_string(l).unwrap(); s.push('\n');
        self.journal.write_all(s.as_bytes()).and_then(|_| self.journal.sync_data()).map_err(|e| err(format!("journal: {e}")))
    }
    fn try_apply(&self, e: &Edit, check: Check) -> Result<(Scene, Edit), ModelError> {
        let mut root = serde_json::to_value(&self.scene).unwrap();
        let undo = apply(&mut root, e)?;
        let s = scene_from(root)?;
        check(&s).map_err(err)?;
        Ok((s, undo))
    }

    /// Make an edit: checked, written to the journal, then in effect.
    pub fn edit(&mut self, e: Edit, check: Check) -> Result<(), ModelError> {
        let (s, undo) = self.try_apply(&e, check)?;
        self.n += 1; self.write(&Line::Do { n: self.n, edit: e.clone(), undo: undo.clone() }).inspect_err(|_| self.n -= 1)?;
        self.history.truncate(self.at); self.history.push((e.clone(), undo)); self.at += 1; self.scene = s; self.applied = Some(e);
        Ok(())
    }
    pub fn can_undo(&self) -> bool { self.at > 0 }
    pub fn can_redo(&self) -> bool { self.at < self.history.len() }
    pub fn undo(&mut self, check: Check) -> Result<(), ModelError> {
        if self.at == 0 { return Err(err("nothing to undo")); }
        let inv = self.history[self.at - 1].1.clone();
        let (s, _) = self.try_apply(&inv, check)?;
        self.n += 1; self.write(&Line::Undo { n: self.n }).inspect_err(|_| self.n -= 1)?;
        self.at -= 1; self.scene = s; self.applied = Some(inv); Ok(())
    }
    pub fn redo(&mut self, check: Check) -> Result<(), ModelError> {
        if self.at >= self.history.len() { return Err(err("nothing to redo")); }
        let e = self.history[self.at].0.clone();
        let (s, _) = self.try_apply(&e, check)?;
        self.n += 1; self.write(&Line::Redo { n: self.n }).inspect_err(|_| self.n -= 1)?;
        self.at += 1; self.scene = s; self.applied = Some(e); Ok(())
    }

    /// Write the snapshot (atomically: a temporary file, then a rename). The journal stays: undo still reaches past it.
    pub fn save(&mut self) -> Result<(), ModelError> { let (j, n) = (self.jname.clone(), self.n); self.snapshot(&j, n) }
    fn snapshot(&self, journal: &str, at: u64) -> Result<(), ModelError> {
        let snap = Snapshot { format: PROJECT_FORMAT.into(), version: PROJECT_VERSION, scene: self.scene.clone(), journal_at: at, journal: journal.into() };
        let tmp = self.dir.join("project.json.tmp");
        let mut f = std::fs::File::create(&tmp).map_err(|e| err(format!("project.json: {e}")))?;
        f.write_all(serde_json::to_string_pretty(&snap).unwrap().as_bytes()).and_then(|_| f.sync_all()).map_err(|e| err(format!("project.json: {e}")))?;
        drop(f);
        std::fs::rename(&tmp, self.dir.join("project.json")).map_err(|e| err(format!("project.json: {e}")))
    }

    /// Lines in the journal (every edit, undo and redo since the last compaction).
    pub fn lines(&self) -> u64 { self.n }
    /// Steps undo can reach now, and redo.
    pub fn depth(&self) -> (usize, usize) { (self.at, self.history.len() - self.at) }

    /// Keep the last `keep` steps of undo (and the whole redo tail), drop the older ones: a new journal holding just
    /// them is written and flushed, then the snapshot (the scene as it is now) switches to it in one rename, then the
    /// old journal is removed. A stop at any moment leaves the old pair or the new one, both whole.
    pub fn compact(&mut self, keep: usize) -> Result<(), ModelError> {
        let k = keep.min(self.at);
        let kept = &self.history[self.at - k..];
        let mut lines: Vec<Line> = kept.iter().enumerate().map(|(i, (e, u))| Line::Do { n: i as u64 + 1, edit: e.clone(), undo: u.clone() }).collect();
        for _ in k..kept.len() { let n = lines.len() as u64 + 1; lines.push(Line::Undo { n }); } // the redo tail: done, then undone
        let gen = self.jname.strip_prefix("journal-").and_then(|x| x.strip_suffix(".jsonl")).and_then(|x| x.parse::<u64>().ok()).unwrap_or(0) + 1;
        let name = format!("journal-{gen}.jsonl"); let path = self.dir.join(&name);
        let mut t = String::new(); for l in &lines { t.push_str(&serde_json::to_string(l).unwrap()); t.push('\n'); }
        let mut f = std::fs::File::create(&path).map_err(|e| err(format!("journal: {e}")))?;
        f.write_all(t.as_bytes()).and_then(|_| f.sync_all()).map_err(|e| err(format!("journal: {e}")))?; drop(f);
        let n = lines.len() as u64;
        self.snapshot(&name, n)?; // the switch
        let old = std::mem::replace(&mut self.jname, name);
        self.journal = append(&path)?;
        self.history = kept.to_vec(); self.at = k; self.n = n;
        let _ = std::fs::remove_file(self.dir.join(old)); // a leftover would be harmless: only the named journal is read
        Ok(())
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use serde_json::json;

    fn scene() -> Scene {
        Scene::from_json(r#"{"format":"handsong/scene","version":1,"id":"t","buses":[{"id":"verb","chain":[{"kind":"reverb","set":{"mix":1}}]}],
            "slots":[{"id":"pad","timbre":"x","chain":[{"kind":"chorus","set":{"mix":0.4}}]},{"id":"keys","timbre":"y"}],
            "sets":[{"id":"main","layers":[{"slot":"pad","octave":-1},{"slot":"keys"}]}]}"#).unwrap()
    }
    fn ok(_: &Scene) -> Result<(), String> { Ok(()) }
    fn dir(name: &str) -> PathBuf {
        let d = std::env::temp_dir().join(format!("hs-project-test-{name}-{}", std::process::id()));
        let _ = std::fs::remove_dir_all(&d); d
    }
    fn js(s: &Scene) -> String { serde_json::to_string(s).unwrap() }

    #[test]
    fn every_edit_undoes_to_the_exact_scene() {
        let s0 = scene(); let mut v = serde_json::to_value(&s0).unwrap(); let v0 = v.clone();
        let edits = [
            Edit::Set { path: "/slots/pad/chain/0/set/mix".into(), value: json!(0.9) },
            Edit::Set { path: "/slots/pad/chain/0/set/rate".into(), value: json!(2.0) }, // a new key: undone by Unset
            Edit::Insert { path: "/slots/keys/chain".into(), at: 0, value: json!({"kind":"delay","set":{}}) },
            Edit::Remove { path: "/sets/main/layers".into(), at: 0 },
            Edit::Group { edits: vec![Edit::Set { path: "/buses/0/gain".into(), value: json!(0.5) }, Edit::Set { path: "/slots/1/gain".into(), value: json!(0.25) }] },
        ];
        let mut undos = vec![];
        for e in &edits { undos.push(apply(&mut v, e).unwrap()); }
        assert_ne!(v, v0);
        for u in undos.iter().rev() { apply(&mut v, u).unwrap(); }
        assert_eq!(v, v0, "undo all → the exact scene");
        // a failing group leaves nothing half-done
        let bad = Edit::Group { edits: vec![Edit::Set { path: "/buses/0/gain".into(), value: json!(0.1) }, Edit::Remove { path: "/sets/main/layers".into(), at: 9 }] };
        assert!(apply(&mut v, &bad).is_err()); assert_eq!(v, v0);
        for (p, want) in [("/slots/nope/gain", "no item «nope»"), ("slots", "starts with /"), ("/slots/pad/chain/7/set", "item 7 of 1")] {
            let m = apply(&mut v, &Edit::Set { path: p.into(), value: json!(1) }).err().unwrap().0; assert!(m.contains(want), "{p}: {m}");
        }
    }

    #[test]
    fn a_crash_loses_nothing_and_undo_works_after_a_restart() {
        let d = dir("crash");
        let mut p = Project::create(&d, scene()).unwrap();
        p.edit(Edit::Set { path: "/slots/pad/gain".into(), value: json!(0.5) }, &ok).unwrap();
        p.edit(Edit::Set { path: "/slots/keys/gain".into(), value: json!(0.7) }, &ok).unwrap();
        p.undo(&ok).unwrap();
        p.edit(Edit::Insert { path: "/slots/keys/chain".into(), at: 0, value: json!({"kind":"eq"}) }, &ok).unwrap();
        let expect = js(&p.scene);
        drop(p); // no save: the program "crashed"
        let mut q = Project::open(&d).unwrap();
        assert_eq!(js(&q.scene), expect, "replayed from the journal");
        assert!(q.notes.is_empty());
        q.undo(&ok).unwrap(); q.undo(&ok).unwrap();
        assert_eq!(js(&q.scene), js(&scene()), "undo reaches back past the restart");
        assert!(!q.can_undo() && q.can_redo());
        q.redo(&ok).unwrap(); assert_eq!(q.scene.slots[0].gain, 0.5);
        // save, edit more, reopen: the snapshot plus the lines after it
        q.save().unwrap();
        q.edit(Edit::Set { path: "/sets/main/layers/1/pan".into(), value: json!(-0.5) }, &ok).unwrap();
        let expect = js(&q.scene); drop(q);
        let mut r = Project::open(&d).unwrap(); assert_eq!(js(&r.scene), expect);
        r.undo(&ok).unwrap(); r.undo(&ok).unwrap(); assert_eq!(js(&r.scene), js(&scene()), "undo past the save too");
        let _ = std::fs::remove_dir_all(&d);
    }

    #[test]
    fn a_refused_edit_changes_nothing_and_damage_is_named() {
        let d = dir("refuse");
        let mut p = Project::create(&d, scene()).unwrap();
        let no_gain_above_one = |s: &Scene| if s.slots.iter().any(|x| x.gain > 1.0) { Err("a slot gain above 1".to_string()) } else { Ok(()) };
        let before = std::fs::read_to_string(d.join("journal.jsonl")).unwrap();
        let m = p.edit(Edit::Set { path: "/slots/pad/gain".into(), value: json!(3.0) }, &no_gain_above_one).err().unwrap();
        assert!(m.0.contains("above 1"));
        let m = p.edit(Edit::Set { path: "/slots/pad/gain".into(), value: json!("loud") }, &ok).err().unwrap();
        assert!(m.0.contains("no valid scene"), "{}", m.0);
        assert_eq!(std::fs::read_to_string(d.join("journal.jsonl")).unwrap(), before, "nothing written");
        assert_eq!(js(&p.scene), js(&scene()));
        p.edit(Edit::Set { path: "/slots/pad/gain".into(), value: json!(0.5) }, &ok).unwrap();
        p.edit(Edit::Set { path: "/slots/pad/gain".into(), value: json!(0.6) }, &ok).unwrap();
        drop(p);
        // a cut-off last line is dropped with a note …
        let j = d.join("journal.jsonl"); let mut t = std::fs::read_to_string(&j).unwrap(); t.push_str("{\"kind\":\"do\",\"n\":3,\"ed");
        std::fs::write(&j, &t).unwrap();
        let q = Project::open(&d).unwrap(); assert_eq!(q.scene.slots[0].gain, 0.6); assert_eq!(q.notes.len(), 1); drop(q);
        // … but a damaged line in the middle is refused in words (the control: never skipped silently)
        let t = std::fs::read_to_string(&j).unwrap(); let mut ls: Vec<&str> = t.lines().collect(); ls[0] = "{broken"; let t2 = ls.join("\n") + "\n";
        std::fs::write(&j, t2).unwrap();
        let m = Project::open(&d).err().unwrap(); assert!(m.0.contains("line 1") && m.0.contains("damaged"), "{}", m.0);
        let _ = std::fs::remove_dir_all(&d);
    }

    #[test]
    fn a_compaction_keeps_the_last_steps_and_the_redo_tail_and_survives_a_restart() {
        let d = dir("compact");
        let mut p = Project::create(&d, scene()).unwrap();
        for k in 0..30 { p.edit(Edit::Set { path: "/slots/pad/gain".into(), value: json!(k as f64 / 100.0) }, &ok).unwrap(); }
        for _ in 0..3 { p.undo(&ok).unwrap(); } // gain 0.26, a redo tail of 3
        let now = js(&p.scene); assert_eq!(p.lines(), 33);
        p.compact(10).unwrap();
        assert_eq!((js(&p.scene), p.depth(), p.lines()), (now.clone(), (10, 3), 16), "the same scene, 10 back, 3 forward, 16 lines");
        assert!(!d.join("journal.jsonl").exists() && d.join("journal-1.jsonl").exists(), "the old journal removed, the new one named");
        // a stray file (a compaction that stopped before its switch) is never read
        std::fs::write(d.join("journal-2.jsonl"), "{broken\n").unwrap();
        drop(p);
        let mut q = Project::open(&d).unwrap();
        assert_eq!((js(&q.scene), q.depth()), (now, (10, 3)), "after a restart: the same scene and the same reach");
        for _ in 0..3 { q.redo(&ok).unwrap(); } assert_eq!(q.scene.slots[0].gain, 0.29, "the redo tail");
        for _ in 0..13 { q.undo(&ok).unwrap(); } assert_eq!(q.scene.slots[0].gain, 0.16, "13 back: as far as kept");
        assert!(q.undo(&ok).is_err(), "and no further (the control: the dropped steps are gone)");
        // compact again (keep more than there is: nothing lost), edit, reopen
        let before = (js(&q.scene), q.depth()); q.compact(1000).unwrap(); assert_eq!((js(&q.scene), q.depth()), before);
        assert!(d.join("journal-2.jsonl").exists() && !d.join("journal-1.jsonl").exists());
        q.edit(Edit::Set { path: "/slots/keys/gain".into(), value: json!(0.5) }, &ok).unwrap(); let now = js(&q.scene); drop(q);
        let r = Project::open(&d).unwrap(); assert_eq!(js(&r.scene), now); assert_eq!(r.depth(), (1, 0), "a new edit drops the redo tail");
        let _ = std::fs::remove_dir_all(&d);
    }

    #[test]
    fn a_version_1_project_opens_and_a_strange_journal_name_is_refused() {
        let d = dir("v1"); std::fs::create_dir_all(&d).unwrap();
        let sc = serde_json::to_value(scene()).unwrap();
        std::fs::write(d.join("project.json"), json!({"format":"handsong/project","version":1,"scene":sc,"journal_at":0}).to_string()).unwrap();
        let line = json!({"kind":"do","n":1,"edit":{"op":"set","path":"/slots/pad/gain","value":0.3},"undo":{"op":"set","path":"/slots/pad/gain","value":1.0}});
        std::fs::write(d.join("journal.jsonl"), line.to_string() + "\n").unwrap();
        let mut p = Project::open(&d).unwrap(); assert_eq!(p.scene.slots[0].gain, 0.3, "version 1 reads journal.jsonl");
        p.undo(&ok).unwrap(); assert_eq!(p.scene.slots[0].gain, 1.0); drop(p);
        std::fs::write(d.join("project.json"), json!({"format":"handsong/project","version":2,"scene":sc,"journal_at":0,"journal":"../x.jsonl"}).to_string()).unwrap();
        let m = Project::open(&d).err().unwrap(); assert!(m.0.contains("strange journal"), "{}", m.0);
        let _ = std::fs::remove_dir_all(&d);
    }
}
