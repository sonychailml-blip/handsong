//! Handsong Studio, the desktop spike (E0a → E4): a native window (Tauri 2 on WebView2) shows our web UI; the engine runs
//! natively in this process on its own audio thread. The window works on a PROJECT (`hs_model::project`): every change
//! is written to its journal at once, undo/redo survive a restart. A slider being dragged plays live without being
//! written (`preview`); letting go writes one edit (`edit`). A parameter edit reaches the sound as live events; a
//! structural one rebuilds the engine here and hands it to the audio thread, which never allocates or frees.
//! Nothing goes over a network: the page is served from inside the program.
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]
use cpal::traits::{DeviceTrait, HostTrait, StreamTrait};
use hs_engine::scene::{live_edit, MacroMap};
use hs_engine::{build_scene, fx, Built, Event, EventKind};
use hs_model::project::{apply, Edit, Project};
use hs_model::Scene;
use std::sync::atomic::{AtomicU32, AtomicUsize, Ordering};
use std::sync::{mpsc, Arc, Mutex};
use std::time::Instant;

enum Msg { Ev(EventKind), Swap(Box<Built>) }

/// The names of the engine now playing (to turn edits into live events on this side).
struct Names { slots: Vec<(String, u16)>, buses: Vec<(String, u16)>, macros: Vec<MacroMap> }
impl Names { fn of(b: &Built) -> Names { Names { slots: b.slots.clone(), buses: b.buses.clone(), macros: b.macros.clone() } } }

struct Live {
    tx: Mutex<mpsc::SyncSender<Msg>>, trash: Mutex<mpsc::Receiver<Box<Built>>>,
    load: Arc<AtomicU32>, voices: Arc<AtomicUsize>, sr: u32, frames: Arc<AtomicUsize>, swaps: Arc<AtomicU32>,
    project: Mutex<Project>, names: Mutex<Names>,
}

fn lib() -> Vec<hs_model::Timbre> { hs_model::factory::timbres() }
fn check(sr: f32) -> impl Fn(&Scene) -> Result<(), String> { move |s: &Scene| build_scene(s, sr, &lib()).map(|_| ()) }

/// The project folder: HS_PROJECT, else «%APPDATA%\Handsong Studio\projects\first»; made from the factory scene the first time.
fn open_project() -> Project {
    let dir = std::env::var_os("HS_PROJECT").map(std::path::PathBuf::from).unwrap_or_else(|| {
        std::path::PathBuf::from(std::env::var_os("APPDATA").unwrap_or_else(|| ".".into())).join("Handsong Studio").join("projects").join("first")
    });
    if dir.join("project.json").exists() { if let Ok(p) = Project::open(&dir) { return p; } }
    let scene = hs_model::factory::scene("scene.three-octaves").expect("factory scene").self_contained(&lib()).expect("factory timbres");
    // a damaged project is kept aside, never overwritten
    if dir.join("project.json").exists() { let _ = std::fs::rename(&dir, dir.with_extension(format!("damaged-{}", std::process::id()))); }
    Project::create(&dir, scene).expect("could not create the project folder")
}

fn start_audio(mute: bool) -> (Live, cpal::Stream) {
    let dev = cpal::default_host().default_output_device().expect("no audio output");
    let cfg: cpal::StreamConfig = dev.default_output_config().expect("no output config").config();
    let (sr, ch) = (cfg.sample_rate.0, cfg.channels as usize);
    let project = open_project();
    let built = build_scene(&project.scene, sr as f32, &lib()).expect("the project's scene");
    let names = Names::of(&built);
    let mut b = Box::new(built);
    // fixed-size channels: no allocation or freeing on the audio side
    let (tx, rx) = mpsc::sync_channel::<Msg>(4096);
    let (trash_tx, trash_rx) = mpsc::sync_channel::<Box<Built>>(8);
    let (load, voices, frames) = (Arc::new(AtomicU32::new(0)), Arc::new(AtomicUsize::new(0)), Arc::new(AtomicUsize::new(0)));
    let (l2, v2, f2) = (load.clone(), voices.clone(), frames.clone());
    let swaps = Arc::new(AtomicU32::new(0)); let sw2 = swaps.clone(); // engines taken over by the audio thread
    let (mut l, mut r) = (vec![0f32; 16384], vec![0f32; 16384]); let mut ev: Vec<Event> = Vec::with_capacity(4096); let mut first = true;
    // old engines wait in fixed slots until the trash channel has room; a newer engine waits in `waiting`
    let mut olds: [Option<Box<Built>>; 8] = [(); 8].map(|_| None);
    let mut waiting: Option<Box<Built>> = None;
    let stream = dev.build_output_stream(&cfg, move |data: &mut [f32], _: &cpal::OutputCallbackInfo| {
        if first { hs_dsp::math::denormals_off(); first = false; }
        let t0 = Instant::now(); let n = (data.len() / ch).min(l.len());
        for o in olds.iter_mut() { if let Some(x) = o.take() { if let Err(mpsc::TrySendError::Full(x)) = trash_tx.try_send(x) { *o = Some(x); } } }
        let put_old = |x: Box<Built>, olds: &mut [Option<Box<Built>>; 8]| {
            match olds.iter_mut().find(|o| o.is_none()) { Some(o) => *o = Some(x), None => std::mem::forget(x) } // never freed here (all full: kept forever)
        };
        ev.clear();
        while ev.len() < ev.capacity() {
            match rx.try_recv() {
                Ok(Msg::Ev(k)) => ev.push(Event::at(0, k)),
                Ok(Msg::Swap(nb)) => { ev.clear(); if let Some(w) = waiting.replace(nb) { put_old(w, &mut olds); } } // earlier events were for the old engine
                Err(_) => break,
            }
        }
        if let Some(nb) = waiting.take() { let old = std::mem::replace(&mut b, nb); put_old(old, &mut olds); sw2.fetch_add(1, Ordering::Relaxed); }
        b.engine.process(&ev, &mut l[..n], &mut r[..n]);
        if mute { l[..n].fill(0.0); r[..n].fill(0.0); }
        for i in 0..n { let f = &mut data[i * ch..(i + 1) * ch]; f[0] = l[i]; if ch > 1 { f[1] = r[i]; } for x in f.iter_mut().skip(2) { *x = 0.0; } }
        l2.store((t0.elapsed().as_secs_f64() / (n as f64 / sr as f64) * 1000.0) as u32, Ordering::Relaxed);
        v2.store(b.engine.active_voices(), Ordering::Relaxed); f2.store(n, Ordering::Relaxed);
    }, |err| eprintln!("audio: {err}"), None).expect("could not open the output");
    stream.play().expect("could not start the output");
    (Live { tx: Mutex::new(tx), trash: Mutex::new(trash_rx), load, voices, sr, frames, swaps, project: Mutex::new(project), names: Mutex::new(names) }, stream)
}

impl Live {
    fn send(&self, k: EventKind) { let _ = self.tx.lock().unwrap().try_send(Msg::Ev(k)); }
    fn empty_trash(&self) { while self.trash.lock().unwrap().try_recv().is_ok() {} }
    /// Bring the sound to `after`: live events when the edit allows, else a new engine.
    fn sound(&self, after: &Scene, e: &Edit) -> Result<&'static str, String> {
        self.empty_trash();
        let mut ev = Vec::with_capacity(256);
        let n = self.names.lock().unwrap();
        if live_edit(&n.slots, &n.buses, &n.macros, after, e, 0, &mut ev) {
            drop(n); for x in ev { self.send(x.kind); } return Ok("live");
        }
        drop(n);
        let b = build_scene(after, self.sr as f32, &lib())?;
        *self.names.lock().unwrap() = Names::of(&b);
        self.tx.lock().unwrap().try_send(Msg::Swap(Box::new(b))).map_err(|_| "the audio thread is busy — try again".to_string())?;
        Ok("rebuilt")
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
#[derive(serde::Serialize)] struct Stat { load: f32, voices: usize, sr: u32, frames: usize, swaps: u32 }
#[tauri::command] fn stats(live: tauri::State<Live>) -> Stat {
    Stat { load: live.load.load(Ordering::Relaxed) as f32 / 10.0, voices: live.voices.load(Ordering::Relaxed), sr: live.sr, frames: live.frames.load(Ordering::Relaxed),
           swaps: live.swaps.load(Ordering::Relaxed) }
}

/// What the page draws: every chain with its effects and their parameters (passport + value), the macros, the history.
#[derive(serde::Serialize)] struct ParamV { key: &'static str, unit: &'static str, min: f32, max: f32, value: f32, path: String }
#[derive(serde::Serialize)] struct FxV { kind: String, params: Vec<ParamV> }
#[derive(serde::Serialize)] struct ChainV { label: String, base: String, fx: Vec<FxV> }
#[derive(serde::Serialize)] struct MacroV { name: String, value: f32, path: String }
#[derive(serde::Serialize)] struct View { chains: Vec<ChainV>, macros: Vec<MacroV>, kinds: &'static [&'static str], can_undo: bool, can_redo: bool, dir: String, notes: Vec<String>, how: String }

fn view(p: &Project, how: &str) -> View {
    let s = &p.scene;
    let chain = |label: String, base: String, recs: &[hs_model::FxRec]| ChainV { label, base: base.clone(), fx: recs.iter().enumerate().map(|(i, r)| FxV { kind: r.kind.clone(),
        params: fx::params_of(&r.kind).unwrap_or(&[]).iter().map(|pi| ParamV { key: pi.key, unit: pi.unit, min: pi.min, max: pi.max,
            value: r.set.get(pi.key).copied().unwrap_or(pi.def), path: format!("{base}/chain/{i}/set/{}", pi.key) }).collect() }).collect() };
    let mut chains = vec![];
    for sl in &s.slots { chains.push(chain(format!("timbre «{}» ({})", sl.id, sl.timbre), format!("/slots/{}", sl.id), &sl.chain)); }
    for b in &s.buses { chains.push(chain(format!("bus «{}»", b.id), format!("/buses/{}", b.id), &b.chain)); }
    chains.push(chain("master".into(), "/master".into(), &s.master.chain));
    let macros = s.macros.iter().enumerate().map(|(i, m)| MacroV { name: m.name.get("en").cloned().unwrap_or(format!("Macro {}", i + 1)), value: m.value, path: format!("/macros/{i}/value") }).collect();
    View { chains, macros, kinds: fx::KINDS, can_undo: p.can_undo(), can_redo: p.can_redo(), dir: p.dir.display().to_string(), notes: p.notes.clone(), how: how.into() }
}

#[tauri::command] fn project(live: tauri::State<Live>) -> View { view(&live.project.lock().unwrap(), "") }
/// While a slider moves: heard, not written.
#[tauri::command] fn preview(live: tauri::State<Live>, path: String, value: f64) -> Result<(), String> {
    let e = Edit::Set { path, value: serde_json::json!(value) };
    let mut v = serde_json::to_value(&live.project.lock().unwrap().scene).unwrap();
    apply(&mut v, &e).map_err(|m| m.0)?;
    let after: Scene = serde_json::from_value(v).map_err(|m| m.to_string())?;
    let n = live.names.lock().unwrap(); let mut ev = Vec::with_capacity(256);
    if live_edit(&n.slots, &n.buses, &n.macros, &after, &e, 0, &mut ev) { drop(n); for x in ev { live.send(x.kind); } }
    Ok(())
}
/// Let go: one edit, written to the journal, then heard.
#[tauri::command] fn edit(live: tauri::State<Live>, path: String, value: f64) -> Result<View, String> {
    let mut p = live.project.lock().unwrap();
    p.edit(Edit::Set { path, value: serde_json::json!(value) }, &check(live.sr as f32)).map_err(|m| m.0)?;
    let how = live.sound(&p.scene.clone(), p.applied.as_ref().unwrap())?; Ok(view(&p, how))
}
/// Any edit the page builds (an effect added or removed: `insert` / `remove` at `<chain>/chain`), checked and written.
#[tauri::command] fn change(live: tauri::State<Live>, edit: Edit) -> Result<View, String> {
    let mut p = live.project.lock().unwrap();
    p.edit(edit, &check(live.sr as f32)).map_err(|m| m.0)?;
    let how = live.sound(&p.scene.clone(), p.applied.as_ref().unwrap())?; Ok(view(&p, how))
}
/// Move effect `from` to place `to` in the chain at `base` (one step, undone as one).
#[tauri::command] fn move_fx(live: tauri::State<Live>, base: String, from: usize, to: usize) -> Result<View, String> {
    let mut p = live.project.lock().unwrap();
    let mut v = serde_json::to_value(&p.scene).unwrap();
    let path = format!("{base}/chain");
    // the record moved: what removing it would hand back
    let Edit::Insert { value, .. } = apply(&mut v, &Edit::Remove { path: path.clone(), at: from }).map_err(|m| m.0)? else { unreachable!() };
    p.edit(Edit::Group { edits: vec![Edit::Remove { path: path.clone(), at: from }, Edit::Insert { path, at: to, value }] }, &check(live.sr as f32)).map_err(|m| m.0)?;
    let how = live.sound(&p.scene.clone(), p.applied.as_ref().unwrap())?; Ok(view(&p, how))
}
#[tauri::command] fn undo(live: tauri::State<Live>) -> Result<View, String> {
    let mut p = live.project.lock().unwrap(); p.undo(&check(live.sr as f32)).map_err(|m| m.0)?;
    let how = live.sound(&p.scene.clone(), p.applied.as_ref().unwrap())?; Ok(view(&p, how))
}
#[tauri::command] fn redo(live: tauri::State<Live>) -> Result<View, String> {
    let mut p = live.project.lock().unwrap(); p.redo(&check(live.sr as f32)).map_err(|m| m.0)?;
    let how = live.sound(&p.scene.clone(), p.applied.as_ref().unwrap())?; Ok(view(&p, how))
}
#[tauri::command] fn save(live: tauri::State<Live>) -> Result<View, String> { let mut p = live.project.lock().unwrap(); p.save().map_err(|m| m.0)?; Ok(view(&p, "saved")) }

fn main() {
    let (live, stream) = start_audio(std::env::var("HS_SELFTEST").is_ok());
    tauri::Builder::default().manage(live)
        .invoke_handler(tauri::generate_handler![ping, note_on, note_off, stats, selftest, report, project, preview, edit, change, move_fx, undo, redo, save])
        .run(tauri::generate_context!()).expect("the window could not start");
    drop(stream);
}
