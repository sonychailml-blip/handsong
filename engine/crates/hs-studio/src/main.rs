//! Handsong Studio, the desktop spike (E0a → E4): a native window (Tauri 2 on WebView2) shows our web UI; the engine runs
//! natively in this process on its own audio thread. The window works on a PROJECT (`hs_model::project`): every change
//! is written to its journal at once, undo/redo survive a restart. A slider being dragged plays live without being
//! written (`preview`); letting go writes one edit (`edit`). A value edit reaches the sound as live events or a new
//! timbre program; a structural one rebuilds the engine here and hands it to the audio thread, which never allocates
//! or frees. Projects and the person's own timbres live in the Studio home (`HS_HOME`, else «%APPDATA%\Handsong Studio»).
//! Nothing goes over a network: the page is served from inside the program.
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]
use cpal::traits::{DeviceTrait, HostTrait, StreamTrait};
use hs_engine::program::Program;
use hs_engine::scene::{live_change, Map};
use hs_engine::{build_scene, fx, Built, Event, EventKind};
use hs_model::project::{apply, Edit, Project};
use hs_model::{Scene, Timbre};
use serde_json::{json, Value};
use std::path::{Path, PathBuf};
use std::sync::atomic::{AtomicU32, AtomicUsize, Ordering};
use std::sync::{mpsc, Arc, Mutex};
use std::time::Instant;

enum Msg { Ev(EventKind), Swap(Box<Built>), Prog(u16, Box<Program>) }
/// What the audio thread hands back to be freed here.
#[allow(dead_code)]
enum Old { Engine(Box<Built>), Prog(Box<Program>) }

struct Live {
    tx: Mutex<mpsc::SyncSender<Msg>>, trash: Mutex<mpsc::Receiver<Old>>,
    load: Arc<AtomicU32>, voices: Arc<AtomicUsize>, sr: u32, frames: Arc<AtomicUsize>, swaps: Arc<AtomicU32>, progs: Arc<AtomicU32>,
    project: Mutex<Project>, map: Mutex<Map>, lib: Mutex<Vec<Timbre>>, home: PathBuf,
    lat: AtomicUsize, // the current engine's delay in samples (oversampling)
}

// ---- the Studio home: projects/<name>/, timbres/<id>.json, studio.json (the last project) ----

fn home() -> PathBuf {
    std::env::var_os("HS_HOME").map(PathBuf::from).unwrap_or_else(|| PathBuf::from(std::env::var_os("APPDATA").unwrap_or_else(|| ".".into())).join("Handsong Studio"))
}
/// A project name is a folder name: letters, digits, spaces and - _ . ( ) only, 1..60 characters, not starting with «.».
fn name_ok(n: &str) -> Result<&str, String> {
    let n = n.trim();
    if n.is_empty() || n.chars().count() > 60 || n.starts_with('.') || !n.chars().all(|c| c.is_alphanumeric() || " -_.()".contains(c)) {
        return Err(format!("«{n}»: a name uses letters, digits, spaces and - _ . ( ), up to 60 characters"));
    }
    Ok(n)
}
fn read_lib(home: &Path) -> Vec<Timbre> {
    let mut v = hs_model::factory::timbres();
    if let Ok(rd) = std::fs::read_dir(home.join("timbres")) {
        let mut mine: Vec<Timbre> = rd.filter_map(|e| e.ok()).filter(|e| e.path().extension().is_some_and(|x| x == "json"))
            .filter_map(|e| std::fs::read_to_string(e.path()).ok()).filter_map(|j| Timbre::from_json(&j).ok()).collect();
        mine.sort_by(|a, b| a.name_in("en").cmp(b.name_in("en"))); v.extend(mine);
    }
    v
}
/// Chain presets: the factory's, then the person's own (`chains/u.<id>.json` in the Studio home), by name.
fn read_chains(home: &Path) -> Vec<hs_model::ChainPreset> {
    let mut v = hs_model::factory::chains();
    if let Ok(rd) = std::fs::read_dir(home.join("chains")) {
        let mut mine: Vec<hs_model::ChainPreset> = rd.filter_map(|e| e.ok()).filter(|e| e.path().extension().is_some_and(|x| x == "json"))
            .filter_map(|e| std::fs::read_to_string(e.path()).ok()).filter_map(|j| hs_model::ChainPreset::from_json(&j).ok()).collect();
        mine.sort_by(|a, b| a.name_in("en").cmp(b.name_in("en"))); v.extend(mine);
    }
    v
}
/// A fresh permanent id for a person's own record: `u.` + 128 random bits.
fn own_id() -> String {
    use std::hash::{BuildHasher, Hasher};
    // RandomState draws fresh random keys for each new state: two 64-bit draws make the id
    let r = |k: u64| { let mut h = std::collections::hash_map::RandomState::new().build_hasher(); h.write_u64(k); h.finish() };
    format!("u.{:016x}{:016x}", r(1), r(std::time::SystemTime::now().duration_since(std::time::UNIX_EPOCH).map(|d| d.as_nanos() as u64).unwrap_or(0)))
}
fn checker(sr: f32, lib: Vec<Timbre>) -> impl Fn(&Scene) -> Result<(), String> { move |s: &Scene| build_scene(s, sr, &lib).map(|_| ()) }

/// The edits that carry timbre `id` into `s` (when missing), from the library.
fn carry_one(s: &Scene, lib: &[Timbre], id: &str, at: usize) -> Result<Option<Edit>, String> {
    if s.timbres.iter().any(|t| t.id == id) { return Ok(None); }
    let t = lib.iter().find(|t| t.id == id).ok_or_else(|| format!("no timbre «{id}»"))?;
    Ok(Some(Edit::Insert { path: "/timbres".into(), at, value: serde_json::to_value(t).unwrap() }))
}
/// Every timbre the scene names is carried in it (so its sound can be edited, and it plays anywhere): the missing copies.
fn carry_all(s: &Scene, lib: &[Timbre]) -> Option<Edit> {
    let mut edits = vec![]; let mut ids: Vec<&str> = vec![];
    for sl in &s.slots {
        if ids.contains(&sl.timbre.as_str()) { continue; }
        if let Ok(Some(e)) = carry_one(s, lib, &sl.timbre, s.timbres.len() + edits.len()) { edits.push(e); ids.push(&sl.timbre); }
    }
    if edits.is_empty() { None } else { Some(Edit::Group { edits }) }
}

fn new_in(dir: &Path, scene: &str, lib: &[Timbre]) -> Result<Project, String> {
    let s = hs_model::factory::scene(scene).ok_or_else(|| format!("no factory scene «{scene}»"))?.self_contained(lib).map_err(|m| m.0)?;
    Project::create(dir, s).map_err(|m| m.0)
}
/// Open the project in `dir` (made from the factory scene when there is none); a damaged folder is kept aside, never overwritten.
fn open_dir(dir: &Path, lib: &[Timbre], sr: f32) -> Result<Project, String> {
    let mut p = if dir.join("project.json").exists() {
        match Project::open(dir) {
            Ok(p) => p,
            Err(_) => { let _ = std::fs::rename(dir, dir.with_extension(format!("damaged-{}", std::process::id()))); new_in(dir, "scene.three-octaves", lib)? }
        }
    } else { new_in(dir, "scene.three-octaves", lib)? };
    if let Some(e) = carry_all(&p.scene, lib) { p.edit(e, &checker(sr, lib.to_vec())).map_err(|m| m.0)?; }
    // a long journal is compacted on open: the last 500 steps of undo stay (and the redo tail)
    if p.lines() > 2000 {
        let n = p.lines();
        match p.compact(500) { Ok(()) => p.notes.push(format!("the history was compacted: {n} journal lines → {}, the last 500 steps kept", p.lines())),
                               Err(m) => p.notes.push(format!("the history could not be compacted ({}); the project is fine as it is", m.0)) }
    }
    Ok(p)
}
fn remember(home: &Path, p: &Project) {
    let name = p.dir.file_name().map(|n| n.to_string_lossy().into_owned()).unwrap_or_default();
    let _ = std::fs::write(home.join("studio.json"), json!({ "last": name }).to_string());
}
/// The project to open at start: HS_PROJECT (a folder), else the last one, else «first».
fn start_dir(home: &Path) -> PathBuf {
    if let Some(d) = std::env::var_os("HS_PROJECT") { return PathBuf::from(d); }
    let last = std::fs::read_to_string(home.join("studio.json")).ok().and_then(|j| serde_json::from_str::<Value>(&j).ok())
        .and_then(|v| v["last"].as_str().map(String::from)).filter(|n| name_ok(n).is_ok() && home.join("projects").join(n).join("project.json").exists());
    home.join("projects").join(last.unwrap_or_else(|| "first".into()))
}

fn start_audio(mute: bool) -> (Live, cpal::Stream) {
    let dev = cpal::default_host().default_output_device().expect("no audio output");
    let cfg: cpal::StreamConfig = dev.default_output_config().expect("no output config").config();
    let (sr, ch) = (cfg.sample_rate.0, cfg.channels as usize);
    let home = home(); let _ = std::fs::create_dir_all(home.join("projects"));
    let lib = read_lib(&home);
    let project = open_dir(&start_dir(&home), &lib, sr as f32).expect("could not open a project");
    if std::env::var_os("HS_PROJECT").is_none() { remember(&home, &project); }
    let built = build_scene(&project.scene, sr as f32, &lib).expect("the project's scene");
    let lat = AtomicUsize::new(built.engine.latency());
    let map = built.map();
    let mut b = Box::new(built);
    // fixed-size channels: no allocation or freeing on the audio side
    let (tx, rx) = mpsc::sync_channel::<Msg>(4096);
    let (trash_tx, trash_rx) = mpsc::sync_channel::<Old>(16);
    let (load, voices, frames) = (Arc::new(AtomicU32::new(0)), Arc::new(AtomicUsize::new(0)), Arc::new(AtomicUsize::new(0)));
    let (l2, v2, f2) = (load.clone(), voices.clone(), frames.clone());
    // engines and programs taken over by the audio thread (counted: the exact proof in the self-test)
    let (swaps, progs) = (Arc::new(AtomicU32::new(0)), Arc::new(AtomicU32::new(0))); let (sw2, pg2) = (swaps.clone(), progs.clone());
    let (mut l, mut r) = (vec![0f32; 16384], vec![0f32; 16384]); let mut ev: Vec<Event> = Vec::with_capacity(4096); let mut first = true;
    // old engines and programs wait in fixed slots until the trash channel has room; a newer engine waits in `waiting`
    let mut olds: [Option<Old>; 16] = [(); 16].map(|_| None);
    let mut waiting: Option<Box<Built>> = None;
    let stream = dev.build_output_stream(&cfg, move |data: &mut [f32], _: &cpal::OutputCallbackInfo| {
        if first { hs_dsp::math::denormals_off(); first = false; }
        let t0 = Instant::now(); let n = (data.len() / ch).min(l.len());
        for o in olds.iter_mut() { if let Some(x) = o.take() { if let Err(mpsc::TrySendError::Full(x)) = trash_tx.try_send(x) { *o = Some(x); } } }
        let put_old = |x: Old, olds: &mut [Option<Old>; 16]| {
            match olds.iter_mut().find(|o| o.is_none()) { Some(o) => *o = Some(x), None => std::mem::forget(x) } // never freed here (all full: kept forever)
        };
        ev.clear();
        while ev.len() < ev.capacity() {
            match rx.try_recv() {
                Ok(Msg::Ev(k)) => ev.push(Event::at(0, k)),
                Ok(Msg::Swap(nb)) => { ev.clear(); if let Some(w) = waiting.replace(nb) { put_old(Old::Engine(w), &mut olds); } } // earlier events were for the old engine
                Ok(Msg::Prog(slot, mut p)) => {
                    let e = match waiting.as_mut() { Some(w) => &mut w.engine, None => &mut b.engine };
                    if e.swap_program(slot, &mut p) { pg2.fetch_add(1, Ordering::Relaxed); }
                    put_old(Old::Prog(p), &mut olds); // the old program (or a refused new one)
                }
                Err(_) => break,
            }
        }
        if let Some(nb) = waiting.take() { let old = std::mem::replace(&mut b, nb); put_old(Old::Engine(old), &mut olds); sw2.fetch_add(1, Ordering::Relaxed); }
        b.engine.process(&ev, &mut l[..n], &mut r[..n]);
        if mute { l[..n].fill(0.0); r[..n].fill(0.0); }
        for i in 0..n { let f = &mut data[i * ch..(i + 1) * ch]; f[0] = l[i]; if ch > 1 { f[1] = r[i]; } for x in f.iter_mut().skip(2) { *x = 0.0; } }
        l2.store((t0.elapsed().as_secs_f64() / (n as f64 / sr as f64) * 1000.0) as u32, Ordering::Relaxed);
        v2.store(b.engine.active_voices(), Ordering::Relaxed); f2.store(n, Ordering::Relaxed);
    }, |err| eprintln!("audio: {err}"), None).expect("could not open the output");
    stream.play().expect("could not start the output");
    (Live { lat, tx: Mutex::new(tx), trash: Mutex::new(trash_rx), load, voices, sr, frames, swaps, progs, project: Mutex::new(project), map: Mutex::new(map),
            lib: Mutex::new(lib), home }, stream)
}

impl Live {
    fn send(&self, k: EventKind) { let _ = self.tx.lock().unwrap().try_send(Msg::Ev(k)); }
    fn empty_trash(&self) { while self.trash.lock().unwrap().try_recv().is_ok() {} }
    fn lib(&self) -> Vec<Timbre> { self.lib.lock().unwrap().clone() }
    fn check(&self) -> impl Fn(&Scene) -> Result<(), String> { checker(self.sr as f32, self.lib()) }
    /// Sound `after` live when the edit allows (new programs first, then the events); true when it did.
    fn live(&self, after: &Scene, e: &Edit) -> bool {
        let Some(lc) = live_change(&self.map.lock().unwrap(), after, e, 0) else { return false };
        let tx = self.tx.lock().unwrap();
        for (n, p) in lc.programs { let _ = tx.try_send(Msg::Prog(n, p)); }
        for x in lc.events { let _ = tx.try_send(Msg::Ev(x.kind)); }
        true
    }
    /// Bring the sound to `after`: live when the edit allows, else a new engine.
    fn sound(&self, after: &Scene, e: &Edit) -> Result<&'static str, String> {
        self.empty_trash();
        if self.live(after, e) { return Ok("live"); }
        self.rebuild(after)?; Ok("rebuilt")
    }
    fn rebuild(&self, s: &Scene) -> Result<(), String> {
        let b = build_scene(s, self.sr as f32, &self.lib())?;
        *self.map.lock().unwrap() = b.map(); self.lat.store(b.engine.latency(), Ordering::Relaxed);
        self.tx.lock().unwrap().try_send(Msg::Swap(Box::new(b))).map_err(|_| "the audio thread is busy — try again".to_string())
    }
    /// Write one edit to the project and sound it.
    fn commit(&self, e: Edit) -> Result<View, String> {
        let mut p = self.project.lock().unwrap();
        p.edit(e, &self.check()).map_err(|m| m.0)?;
        let how = self.sound(&p.scene.clone(), p.applied.as_ref().unwrap())?; Ok(self.view(&p, how))
    }
    /// Work on another project from now on (a new engine for its scene).
    fn switch(&self, p: Project) -> Result<View, String> {
        self.empty_trash(); self.rebuild(&p.scene)?; remember(&self.home, &p);
        let mut cur = self.project.lock().unwrap(); *cur = p; Ok(self.view(&cur, "opened"))
    }
}

#[tauri::command] fn ping(t: f64) -> f64 { t }
#[tauri::command] fn note_on(live: tauri::State<Live>, id: u64, key: f64, vel: f32) {
    let hz = 440.0 * ((key - 69.0) / 12.0).exp2(); // key may be fractional: any tuning
    live.send(EventKind::NoteOn { id, set: 0, hz, vel });
}
#[tauri::command] fn note_off(live: tauri::State<Live>, id: u64) { live.send(EventKind::NoteOff { id }); }
/// HS_SELFTEST=1: the page measures itself, reports through `report`, and the program ends (sound muted).
#[tauri::command] fn selftest() -> bool { std::env::var("HS_SELFTEST").is_ok() }
#[tauri::command] fn report(app: tauri::AppHandle, text: String) { println!("{text}"); if std::env::var("HS_SELFTEST").is_ok() { app.exit(0); } }
#[derive(serde::Serialize)] struct Stat { load: f32, voices: usize, sr: u32, frames: usize, swaps: u32, progs: u32 }
#[tauri::command] fn stats(live: tauri::State<Live>) -> Stat {
    Stat { load: live.load.load(Ordering::Relaxed) as f32 / 10.0, voices: live.voices.load(Ordering::Relaxed), sr: live.sr, frames: live.frames.load(Ordering::Relaxed),
           swaps: live.swaps.load(Ordering::Relaxed), progs: live.progs.load(Ordering::Relaxed) }
}

/// What the page draws: the scene itself (timbres, layers, macros), every chain with its effects' passports, the timbre
/// passport, the library, the projects, the history.
#[derive(serde::Serialize)] struct ParamV { key: &'static str, unit: &'static str, min: f32, max: f32, value: f32, path: String }
/// One effect: `list` = the path of the list it sits in (a chain, or a split's branch), `branches` = a split's branches.
#[derive(serde::Serialize)] struct FxV { kind: String, params: Vec<ParamV>, keyed: bool, key: String, list: String, branches: Vec<Vec<FxV>> }
#[derive(serde::Serialize)] struct ChainV { label: String, base: String, fx: Vec<FxV> }
#[derive(serde::Serialize)] struct Item { id: String, name: String, mine: bool }
#[derive(serde::Serialize)] struct View {
    scene: Value, chains: Vec<ChainV>, kinds: &'static [&'static str], passport: &'static [hs_model::passport::Section], routing: hs_model::passport::Field, own: (usize, usize),
    library: Vec<Item>, scenes: Vec<Item>, chain_presets: Vec<Item>, divisions: &'static [&'static str], latency: usize, project: String, projects: Vec<String>,
    can_undo: bool, can_redo: bool, dir: String, notes: Vec<String>, how: String,
}

/// The effects of one list; a side-chain key is offered on bus and master chains only (a slot's chain runs before any
/// bus; a branch takes no key), a split's branches are drawn as lists of their own.
fn fx_list(keys: bool, list: &str, recs: &[hs_model::FxRec]) -> Vec<FxV> {
    recs.iter().enumerate().map(|(i, r)| FxV { kind: r.kind.clone(), keyed: keys && fx::KEYED.contains(&r.kind.as_str()), key: r.key.clone(), list: list.into(),
        params: fx::params_of(&r.kind).unwrap_or(&[]).iter().map(|pi| ParamV { key: pi.key, unit: pi.unit, min: pi.min, max: pi.max,
            value: r.set.get(pi.key).copied().unwrap_or(pi.def), path: format!("{list}/{i}/set/{}", pi.key) }).collect(),
        branches: r.branches.iter().enumerate().map(|(b, recs)| fx_list(false, &format!("{list}/{i}/branches/{b}"), recs)).collect() }).collect()
}

impl Live {
    fn view(&self, p: &Project, how: &str) -> View {
        let s = &p.scene;
        let chain = |label: String, base: String, recs: &[hs_model::FxRec]| ChainV { label, fx: fx_list(!base.starts_with("/slots"), &format!("{base}/chain"), recs), base };
        let mut chains = vec![];
        for sl in &s.slots { chains.push(chain(format!("timbre «{}»", sl.id), format!("/slots/{}", sl.id), &sl.chain)); }
        for b in &s.buses { chains.push(chain(format!("bus «{}»", b.id), format!("/buses/{}", b.id), &b.chain)); }
        chains.push(chain("master".into(), "/master".into(), &s.master.chain));
        let library = self.lib.lock().unwrap().iter().map(|t| Item { id: t.id.clone(), name: t.name_in("en").into(), mine: t.id.starts_with("u.") }).collect();
        let scenes = hs_model::factory::scenes().into_iter().map(|s| Item { id: s.id.clone(), name: s.name_in("en").into(), mine: false }).collect();
        let mut projects: Vec<String> = std::fs::read_dir(self.home.join("projects")).map(|rd| rd.filter_map(|e| e.ok())
            .filter(|e| e.path().join("project.json").exists()).map(|e| e.file_name().to_string_lossy().into_owned()).collect()).unwrap_or_default();
        projects.sort();
        View { scene: serde_json::to_value(s).unwrap(), chains, kinds: fx::KINDS, passport: hs_model::passport::TIMBRE, routing: hs_model::passport::ROUTING, own: (hs_model::passport::OWN_FRAMES, hs_model::passport::OWN_HARMONICS),
               divisions: hs_model::passport::DIVISIONS, latency: self.lat.load(Ordering::Relaxed),
               library, scenes, chain_presets: read_chains(&self.home).into_iter().map(|c| Item { mine: c.id.starts_with("u."), name: c.name_in("en").into(), id: c.id }).collect(), project: p.dir.file_name().map(|n| n.to_string_lossy().into_owned()).unwrap_or_default(), projects,
               can_undo: p.can_undo(), can_redo: p.can_redo(), dir: p.dir.display().to_string(), notes: p.notes.clone(), how: how.into() }
    }
}

#[tauri::command] fn project(live: tauri::State<Live>) -> View { live.view(&live.project.lock().unwrap(), "") }
/// While a control moves: heard (when it can be live), not written.
#[tauri::command] fn preview(live: tauri::State<Live>, path: String, value: Value) -> Result<(), String> {
    let e = Edit::Set { path, value };
    let mut v = serde_json::to_value(&live.project.lock().unwrap().scene).unwrap();
    apply(&mut v, &e).map_err(|m| m.0)?;
    let after: Scene = serde_json::from_value(v).map_err(|m| m.to_string())?;
    live.empty_trash(); live.live(&after, &e); Ok(())
}
/// Let go: one edit, written to the journal, then heard.
#[tauri::command] fn edit(live: tauri::State<Live>, path: String, value: Value) -> Result<View, String> { live.commit(Edit::Set { path, value }) }
/// Any edit the page builds (an effect, an oscillator, a layer added or removed), checked and written.
#[tauri::command] fn change(live: tauri::State<Live>, edit: Edit) -> Result<View, String> { live.commit(edit) }
/// Move effect `from` to place `to` in the effect list at `list` (a chain or a split's branch; one step, undone as one).
#[tauri::command] fn move_fx(live: tauri::State<Live>, list: String, from: usize, to: usize) -> Result<View, String> {
    let mut v = serde_json::to_value(&live.project.lock().unwrap().scene).unwrap();
    let path = list;
    // the record moved: what removing it would hand back
    let Edit::Insert { value, .. } = apply(&mut v, &Edit::Remove { path: path.clone(), at: from }).map_err(|m| m.0)? else { unreachable!() };
    live.commit(Edit::Group { edits: vec![Edit::Remove { path: path.clone(), at: from }, Edit::Insert { path, at: to, value }] })
}
#[tauri::command] fn undo(live: tauri::State<Live>) -> Result<View, String> {
    let mut p = live.project.lock().unwrap(); p.undo(&live.check()).map_err(|m| m.0)?;
    let how = live.sound(&p.scene.clone(), p.applied.as_ref().unwrap())?; Ok(live.view(&p, how))
}
#[tauri::command] fn redo(live: tauri::State<Live>) -> Result<View, String> {
    let mut p = live.project.lock().unwrap(); p.redo(&live.check()).map_err(|m| m.0)?;
    let how = live.sound(&p.scene.clone(), p.applied.as_ref().unwrap())?; Ok(live.view(&p, how))
}
#[tauri::command] fn save(live: tauri::State<Live>) -> Result<View, String> { let mut p = live.project.lock().unwrap(); p.save().map_err(|m| m.0)?; Ok(live.view(&p, "saved")) }

// ---- timbres: choose one for a slot, add or remove a slot, keep a timbre as one's own ----

#[tauri::command] fn slot_timbre(live: tauri::State<Live>, slot: String, timbre: String) -> Result<View, String> {
    let s = live.project.lock().unwrap().scene.clone();
    let mut edits: Vec<Edit> = carry_one(&s, &live.lib(), &timbre, s.timbres.len())?.into_iter().collect();
    edits.push(Edit::Set { path: format!("/slots/{slot}/timbre"), value: json!(timbre) });
    live.commit(Edit::Group { edits })
}
#[tauri::command] fn slot_add(live: tauri::State<Live>, timbre: String) -> Result<View, String> {
    let s = live.project.lock().unwrap().scene.clone();
    let set = s.sets.first().ok_or("the scene has no layer set")?;
    if set.layers.len() >= hs_engine::engine::MAX_LAYERS { return Err(format!("a set holds at most {} layers", hs_engine::engine::MAX_LAYERS)); }
    let id = (1..).map(|i| format!("t{i}")).find(|id| !s.slots.iter().any(|x| &x.id == id)).unwrap();
    let bus = s.slots.first().map(|x| x.bus.clone()).unwrap_or_else(|| "master".into());
    let mut edits: Vec<Edit> = carry_one(&s, &live.lib(), &timbre, s.timbres.len())?.into_iter().collect();
    edits.push(Edit::Insert { path: "/slots".into(), at: s.slots.len(), value: json!({ "id": id, "timbre": timbre, "bus": bus }) });
    edits.push(Edit::Insert { path: format!("/sets/{}/layers", set.id), at: set.layers.len(), value: json!({ "slot": id, "level": 0.5 }) });
    live.commit(Edit::Group { edits })
}
/// Remove a slot with its layers and the macro targets that name it; refused while it is a set's only layer.
#[tauri::command] fn slot_remove(live: tauri::State<Live>, slot: String) -> Result<View, String> {
    let s = live.project.lock().unwrap().scene.clone();
    let at = s.slots.iter().position(|x| x.id == slot).ok_or_else(|| format!("no slot «{slot}»"))?;
    let mut edits = vec![];
    for st in &s.sets {
        let mine: Vec<usize> = st.layers.iter().enumerate().filter(|(_, l)| l.slot == slot).map(|(i, _)| i).collect();
        if !mine.is_empty() && mine.len() == st.layers.len() { return Err(format!("«{slot}» is the only timbre of set «{}»: add another first", st.id)); }
        for i in mine.into_iter().rev() { edits.push(Edit::Remove { path: format!("/sets/{}/layers", st.id), at: i }); }
    }
    let pre = format!("slot:{slot}/");
    for (mi, m) in s.macros.iter().enumerate() {
        for (ti, t) in m.to.iter().enumerate().rev() { if t.slot == slot || t.fx.starts_with(&pre) { edits.push(Edit::Remove { path: format!("/macros/{mi}/to"), at: ti }); } }
    }
    edits.push(Edit::Remove { path: "/slots".into(), at });
    live.commit(Edit::Group { edits })
}
/// Keep the slot's timbre, as it sounds now, as the person's own: a new permanent id `u.<random>` (rule #37), a file in
/// the Studio home, and the slot plays the new record.
#[tauri::command] fn timbre_save_as(live: tauri::State<Live>, slot: String, name: String) -> Result<View, String> {
    let name = name.trim(); if name.is_empty() || name.chars().count() > 60 { return Err("a timbre's name: 1..60 characters".into()); }
    let s = live.project.lock().unwrap().scene.clone();
    let sl = s.slots.iter().find(|x| x.id == slot).ok_or_else(|| format!("no slot «{slot}»"))?;
    let mut t = s.timbres.iter().find(|t| t.id == sl.timbre).cloned().ok_or("the slot's timbre is not carried")?;
    t.id = own_id();
    t.name = [("en".to_string(), name.to_string()), ("ru".to_string(), name.to_string())].into(); t.author = "me".into(); t.licence = "own".into();
    let dir = live.home.join("timbres"); std::fs::create_dir_all(&dir).map_err(|e| e.to_string())?;
    let file = dir.join(format!("{}.json", t.id)); let tmp = file.with_extension("tmp");
    std::fs::write(&tmp, t.to_json()).and_then(|_| std::fs::rename(&tmp, &file)).map_err(|e| format!("could not write the timbre: {e}"))?;
    *live.lib.lock().unwrap() = read_lib(&live.home);
    live.commit(Edit::Group { edits: vec![Edit::Insert { path: "/timbres".into(), at: s.timbres.len(), value: serde_json::to_value(&t).unwrap() },
                                          Edit::Set { path: format!("/slots/{slot}/timbre"), value: json!(t.id) }] })
}

// ---- chain presets: keep a chain (or a branch) as a preset; put a preset's effects into any chain ----

#[tauri::command] fn chain_save_as(live: tauri::State<Live>, list: String, name: String) -> Result<View, String> {
    let name = name.trim(); if name.is_empty() || name.chars().count() > 60 { return Err("a preset's name: 1..60 characters".into()); }
    let mut v = serde_json::to_value(&live.project.lock().unwrap().scene).unwrap();
    let recs: Vec<hs_model::FxRec> = serde_json::from_value(hs_model::project::target(&mut v, &list).map_err(|m| m.0)?.clone()).map_err(|e| format!("{list}: {e}"))?;
    if recs.is_empty() { return Err("this chain holds no effect yet".into()); }
    let c = hs_model::ChainPreset::of(&own_id(), [("en".to_string(), name.to_string()), ("ru".to_string(), name.to_string())].into(), &recs);
    let dir = live.home.join("chains"); std::fs::create_dir_all(&dir).map_err(|e| e.to_string())?;
    let file = dir.join(format!("{}.json", c.id)); let tmp = file.with_extension("tmp");
    std::fs::write(&tmp, c.to_json()).and_then(|_| std::fs::rename(&tmp, &file)).map_err(|e| format!("could not write the preset: {e}"))?;
    let p = live.project.lock().unwrap(); Ok(live.view(&p, "preset saved"))
}
#[tauri::command] fn chain_insert(live: tauri::State<Live>, list: String, at: usize, preset: String) -> Result<View, String> {
    let c = read_chains(&live.home).into_iter().find(|c| c.id == preset).ok_or_else(|| format!("no chain preset «{preset}»"))?;
    live.commit(Edit::Group { edits: c.chain.iter().enumerate().map(|(k, f)| Edit::Insert { path: list.clone(), at: at + k, value: serde_json::to_value(f).unwrap() }).collect() })
}

// ---- projects: new (from a factory scene), open, save as ----

#[tauri::command] fn project_new(live: tauri::State<Live>, name: String, scene: String) -> Result<View, String> {
    let dir = live.home.join("projects").join(name_ok(&name)?);
    if dir.exists() { return Err(format!("a project «{}» exists already", name.trim())); }
    live.switch(new_in(&dir, &scene, &live.lib())?)
}
#[tauri::command] fn project_open(live: tauri::State<Live>, name: String) -> Result<View, String> {
    let dir = live.home.join("projects").join(name_ok(&name)?);
    if !dir.join("project.json").exists() { return Err(format!("no project «{}»", name.trim())); }
    let p = open_dir(&dir, &live.lib(), live.sr as f32)?;
    live.switch(p)
}
/// A copy of this project as it is now, under a new name (its history starts fresh); the window then works on the copy.
#[tauri::command] fn project_save_as(live: tauri::State<Live>, name: String) -> Result<View, String> {
    let dir = live.home.join("projects").join(name_ok(&name)?);
    if dir.exists() { return Err(format!("a project «{}» exists already", name.trim())); }
    let s = live.project.lock().unwrap().scene.clone();
    live.switch(Project::create(&dir, s).map_err(|m| m.0)?)
}

fn main() {
    let (live, stream) = start_audio(std::env::var("HS_SELFTEST").is_ok());
    tauri::Builder::default().manage(live)
        .invoke_handler(tauri::generate_handler![ping, note_on, note_off, stats, selftest, report, project, preview, edit, change, move_fx, undo, redo, save,
                                                 slot_timbre, slot_add, slot_remove, timbre_save_as, chain_save_as, chain_insert, project_new, project_open, project_save_as])
        .run(tauri::generate_context!()).expect("the window could not start");
    drop(stream);
}
