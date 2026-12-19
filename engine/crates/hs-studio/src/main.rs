//! Handsong Studio, the desktop spike (E0a → E4): a native window (Tauri 2 on WebView2) shows our web UI; the engine runs
//! natively in this process on its own audio thread. The window works on a PROJECT (`hs_model::project`): every change
//! is written to its journal at once, undo/redo survive a restart. A slider being dragged plays live without being
//! written (`preview`); letting go writes one edit (`edit`). A value edit reaches the sound as live events or a new
//! timbre program; a structural one rebuilds the engine here and hands it to the audio thread, which never allocates
//! or frees. The scene's song plays beside the engine on the audio thread (`hs_session::Player`): a song-only edit is
//! compiled here and swapped in with the notes that still sound kept; a rebuild hands over engine and song together.
//! Projects and the person's own timbres live in the Studio home (`HS_HOME`, else «%APPDATA%\Handsong Studio»).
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
use hs_session::{Clock, Compiled, Media, Metre, Player};
use std::collections::HashMap;
use std::sync::atomic::{AtomicBool, AtomicI64, AtomicU32, AtomicU64, AtomicUsize, Ordering};
use std::sync::{mpsc, Arc, Mutex};
use std::time::Instant;

enum Tr { Play, Stop, Seek(i64) }
enum Msg { Ev(EventKind), Swap(Box<Built>, Box<Compiled>), Prog(u16, Box<Program>), Song(Box<Compiled>), Transport(Tr) }
/// What the audio thread hands back to be freed here.
#[allow(dead_code)]
enum Old { Engine(Box<Built>), Prog(Box<Program>), Song(Box<Compiled>) }

/// A take being recorded: notes played on the keys while the song plays, written as one step when it stops.
struct Rec { track: String, held: Vec<(u64, f64, f64, f32)>, notes: Vec<(f64, f64, f64, f32)> } // (id, beat, hz, vel), (beat, len, hz, vel)
/// The song's time as the window reads it: the clock, the bars, the loop brace (beats), the rate.
struct Time { clock: Clock, metre: Metre, brace: Option<(f64, f64)>, sr: f64 }
/// Audio files read once (they are never rewritten: an import makes a new file), by path.
type Cache = Arc<Mutex<HashMap<PathBuf, Arc<Media>>>>;
/// The clips' media: files of the project's `media/` folder, read through the cache.
fn resolver(dir: PathBuf, cache: Cache) -> impl Fn(&str) -> Option<Arc<Media>> {
    move |name: &str| {
        let p = dir.join("media").join(name);
        if let Some(m) = cache.lock().unwrap().get(&p) { return Some(m.clone()); }
        let m = Media::load(&p).ok()?; cache.lock().unwrap().insert(p, m.clone()); Some(m)
    }
}

struct Live {
    tx: Mutex<mpsc::SyncSender<Msg>>, trash: Mutex<mpsc::Receiver<Old>>,
    load: Arc<AtomicU32>, voices: Arc<AtomicUsize>, sr: u32, frames: Arc<AtomicUsize>, swaps: Arc<AtomicU32>, progs: Arc<AtomicU32>,
    project: Mutex<Project>, map: Mutex<Map>, lib: Mutex<Vec<Timbre>>, home: PathBuf,
    lat: AtomicUsize, // the current engine's delay in samples (oversampling)
    // the song: where it plays (frames, at the audio thread's last buffer start, and when that was), songs taken over
    pos: Arc<AtomicI64>, at: Arc<AtomicU64>, playing: Arc<AtomicBool>, songs: Arc<AtomicU32>, t0: Instant,
    time: Mutex<Time>, rec: Mutex<Option<Rec>>, play_set: AtomicU32, media: Cache, peak: Arc<AtomicU32>,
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
/// The check every edit passes before it is written: the scene builds, and its song compiles against it (a missing
/// media file is not a refusal: its clip is silent until the file is back).
fn checker(sr: f32, lib: Vec<Timbre>, dir: PathBuf, cache: Cache) -> impl Fn(&Scene) -> Result<(), String> {
    let media = resolver(dir, cache);
    move |s: &Scene| { let b = build_scene(s, sr, &lib)?; hs_session::compile_with(s, &b.map(), &media).map(|_| ()) }
}
/// The song of `s` compiled against `m`; a song that does not compile (an old project) plays as silence, never stops the sound.
fn song_of(s: &Scene, m: &Map, media: &dyn Fn(&str) -> Option<Arc<Media>>) -> Compiled {
    hs_session::compile_with(s, m, media).unwrap_or_else(|_| hs_session::compile(&Scene { song: None, ..s.clone() }, m).expect("an empty song"))
}
fn time_of(c: &Compiled, s: &Scene) -> Time {
    let brace = s.song.as_ref().and_then(|g| g.brace).filter(|b| b.on).map(|b| (b.from, b.to));
    Time { clock: c.clock.clone(), metre: c.metre.clone(), brace, sr: c.sr() }
}
/// An edit that touches only the song (paths under /song): the engine stays, the song is compiled again.
fn song_only(e: &Edit) -> bool {
    let p = |x: &str| x == "/song" || x.starts_with("/song/");
    match e { Edit::Set { path, .. } | Edit::Unset { path } | Edit::Insert { path, .. } | Edit::Remove { path, .. } => p(path),
              Edit::Group { edits } => !edits.is_empty() && edits.iter().all(song_only) }
}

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
fn open_dir(dir: &Path, lib: &[Timbre], sr: f32, cache: &Cache) -> Result<Project, String> {
    let mut p = if dir.join("project.json").exists() {
        match Project::open(dir) {
            Ok(p) => p,
            Err(_) => { let _ = std::fs::rename(dir, dir.with_extension(format!("damaged-{}", std::process::id()))); new_in(dir, "scene.three-octaves", lib)? }
        }
    } else { new_in(dir, "scene.three-octaves", lib)? };
    if let Some(e) = carry_all(&p.scene, lib) { p.edit(e, &checker(sr, lib.to_vec(), dir.to_path_buf(), cache.clone())).map_err(|m| m.0)?; }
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
    let cache: Cache = Default::default();
    let project = open_dir(&start_dir(&home), &lib, sr as f32, &cache).expect("could not open a project");
    if std::env::var_os("HS_PROJECT").is_none() { remember(&home, &project); }
    let built = build_scene(&project.scene, sr as f32, &lib).expect("the project's scene");
    let lat = AtomicUsize::new(built.engine.latency());
    let map = built.map();
    let song = song_of(&project.scene, &map, &resolver(project.dir.clone(), cache.clone())); let time = time_of(&song, &project.scene);
    let mut player = Player::new(song);
    let mut b = Box::new(built);
    // fixed-size channels: no allocation or freeing on the audio side
    let (tx, rx) = mpsc::sync_channel::<Msg>(4096);
    let (trash_tx, trash_rx) = mpsc::sync_channel::<Old>(16);
    let (load, voices, frames) = (Arc::new(AtomicU32::new(0)), Arc::new(AtomicUsize::new(0)), Arc::new(AtomicUsize::new(0)));
    let (l2, v2, f2) = (load.clone(), voices.clone(), frames.clone());
    // engines and programs taken over by the audio thread (counted: the exact proof in the self-test)
    let (swaps, progs) = (Arc::new(AtomicU32::new(0)), Arc::new(AtomicU32::new(0))); let (sw2, pg2) = (swaps.clone(), progs.clone());
    let (pos, at, playing, songs) = (Arc::new(AtomicI64::new(0)), Arc::new(AtomicU64::new(0)), Arc::new(AtomicBool::new(false)), Arc::new(AtomicU32::new(0)));
    let (pos2, at2, pl2, sg2) = (pos.clone(), at.clone(), playing.clone(), songs.clone()); let t0 = Instant::now();
    let peak = Arc::new(AtomicU32::new(0)); let pk2 = peak.clone();
    let (mut l, mut r) = (vec![0f32; 16384], vec![0f32; 16384]); let mut ev: Vec<Event> = Vec::with_capacity(4096); let mut first = true;
    // old engines and programs wait in fixed slots until the trash channel has room; a newer engine waits in `waiting`
    let mut olds: [Option<Old>; 16] = [(); 16].map(|_| None);
    let mut waiting: Option<(Box<Built>, Box<Compiled>)> = None;
    let stream = dev.build_output_stream(&cfg, move |data: &mut [f32], _: &cpal::OutputCallbackInfo| {
        if first { hs_dsp::math::denormals_off(); first = false; }
        let tb = Instant::now(); let n = (data.len() / ch).min(l.len());
        at2.store(tb.duration_since(t0).as_nanos() as u64, Ordering::Relaxed);
        for o in olds.iter_mut() { if let Some(x) = o.take() { if let Err(mpsc::TrySendError::Full(x)) = trash_tx.try_send(x) { *o = Some(x); } } }
        let put_old = |x: Old, olds: &mut [Option<Old>; 16]| {
            match olds.iter_mut().find(|o| o.is_none()) { Some(o) => *o = Some(x), None => std::mem::forget(x) } // never freed here (all full: kept forever)
        };
        ev.clear();
        while ev.len() < ev.capacity() {
            match rx.try_recv() {
                Ok(Msg::Ev(k)) => ev.push(Event::at(0, k)),
                Ok(Msg::Swap(nb, ns)) => { ev.clear(); // earlier events were for the old engine
                    if let Some((w, ws)) = waiting.replace((nb, ns)) { put_old(Old::Engine(w), &mut olds); put_old(Old::Song(ws), &mut olds); } }
                Ok(Msg::Song(ns)) => match waiting.as_mut() {
                    Some(w) => { let old = std::mem::replace(&mut w.1, ns); put_old(Old::Song(old), &mut olds); }
                    None => { let old = player.swap_box(ns); put_old(Old::Song(old), &mut olds); sg2.fetch_add(1, Ordering::Relaxed); }
                },
                Ok(Msg::Transport(t)) => match t { Tr::Play => player.play(), Tr::Stop => player.stop(), Tr::Seek(f) => player.seek(f) },
                Ok(Msg::Prog(slot, mut p)) => {
                    let e = match waiting.as_mut() { Some(w) => &mut w.0.engine, None => &mut b.engine };
                    if e.swap_program(slot, &mut p) { pg2.fetch_add(1, Ordering::Relaxed); }
                    put_old(Old::Prog(p), &mut olds); // the old program (or a refused new one)
                }
                Err(_) => break,
            }
        }
        if let Some((nb, ns)) = waiting.take() {
            let old = std::mem::replace(&mut b, nb); put_old(Old::Engine(old), &mut olds); sw2.fetch_add(1, Ordering::Relaxed);
            let olds_song = player.restart_box(ns); put_old(Old::Song(olds_song), &mut olds); sg2.fetch_add(1, Ordering::Relaxed);
        }
        // the live events first (a call of no length applies them), then the song, buffer by buffer as it allows
        b.engine.process(&ev, &mut l[..0], &mut r[..0]);
        let mut done = 0;
        while done < n { let k = player.process(n - done); b.engine.process_fed(player.events(), player.feeds(), &mut l[done..done + k], &mut r[done..done + k]); done += k; }
        pos2.store(player.position(), Ordering::Relaxed); pl2.store(player.playing(), Ordering::Relaxed);
        pk2.store(l[..n].iter().chain(r[..n].iter()).fold(0f32, |m, v| m.max(v.abs())).to_bits(), Ordering::Relaxed); // before the self-test's mute
        if mute { l[..n].fill(0.0); r[..n].fill(0.0); }
        for i in 0..n { let f = &mut data[i * ch..(i + 1) * ch]; f[0] = l[i]; if ch > 1 { f[1] = r[i]; } for x in f.iter_mut().skip(2) { *x = 0.0; } }
        l2.store((tb.elapsed().as_secs_f64() / (n as f64 / sr as f64) * 1000.0) as u32, Ordering::Relaxed);
        v2.store(b.engine.active_voices(), Ordering::Relaxed); f2.store(n, Ordering::Relaxed);
    }, |err| eprintln!("audio: {err}"), None).expect("could not open the output");
    stream.play().expect("could not start the output");
    (Live { lat, tx: Mutex::new(tx), trash: Mutex::new(trash_rx), load, voices, sr, frames, swaps, progs, project: Mutex::new(project), map: Mutex::new(map),
            lib: Mutex::new(lib), home, pos, at, playing, songs, t0, time: Mutex::new(time), rec: Mutex::new(None), play_set: AtomicU32::new(0), media: cache, peak }, stream)
}

impl Live {
    fn send(&self, k: EventKind) { let _ = self.tx.lock().unwrap().try_send(Msg::Ev(k)); }
    fn empty_trash(&self) { while self.trash.lock().unwrap().try_recv().is_ok() {} }
    fn lib(&self) -> Vec<Timbre> { self.lib.lock().unwrap().clone() }
    fn check_in(&self, dir: PathBuf) -> impl Fn(&Scene) -> Result<(), String> { checker(self.sr as f32, self.lib(), dir, self.media.clone()) }
    fn media_in(&self, dir: PathBuf) -> impl Fn(&str) -> Option<Arc<Media>> { resolver(dir, self.media.clone()) }
    /// Sound `after` live when the edit allows (new programs first, then the events); true when it did.
    fn live(&self, after: &Scene, e: &Edit) -> bool {
        let Some(lc) = live_change(&self.map.lock().unwrap(), after, e, 0) else { return false };
        let tx = self.tx.lock().unwrap();
        for (n, p) in lc.programs { let _ = tx.try_send(Msg::Prog(n, p)); }
        for x in lc.events { let _ = tx.try_send(Msg::Ev(x.kind)); }
        true
    }
    /// Bring the sound to `after`: live when the edit allows, else a new engine.
    fn sound_in(&self, dir: &Path, after: &Scene, e: &Edit) -> Result<&'static str, String> {
        self.empty_trash();
        if song_only(e) { self.send_song(dir, after)?; return Ok("song"); }
        if self.live(after, e) { if after.song.is_some() { self.send_song(dir, after)?; } return Ok("live"); } // a tempo or level moves the song's frames too
        self.rebuild(dir, after)?; Ok("rebuilt")
    }
    /// The song compiled against the engine now playing, swapped in (notes still the same keep sounding).
    fn send_song(&self, dir: &Path, s: &Scene) -> Result<(), String> {
        let c = hs_session::compile_with(s, &self.map.lock().unwrap(), &self.media_in(dir.to_path_buf()))?;
        *self.time.lock().unwrap() = time_of(&c, s);
        self.tx.lock().unwrap().try_send(Msg::Song(Box::new(c))).map_err(|_| "the audio thread is busy — try again".to_string())
    }
    fn rebuild(&self, dir: &Path, s: &Scene) -> Result<(), String> {
        let b = build_scene(s, self.sr as f32, &self.lib())?;
        let m = b.map(); let c = song_of(s, &m, &self.media_in(dir.to_path_buf()));
        *self.time.lock().unwrap() = time_of(&c, s);
        *self.map.lock().unwrap() = m; self.lat.store(b.engine.latency(), Ordering::Relaxed);
        self.tx.lock().unwrap().try_send(Msg::Swap(Box::new(b), Box::new(c))).map_err(|_| "the audio thread is busy — try again".to_string())
    }
    fn transport(&self, t: Tr) { let _ = self.tx.lock().unwrap().try_send(Msg::Transport(t)); }
    /// Where the song plays now (frames), from the audio thread's last buffer and the time since it began.
    fn frame_now(&self) -> i64 {
        let p = self.pos.load(Ordering::Relaxed);
        if !self.playing.load(Ordering::Relaxed) { return p; }
        let since = self.t0.elapsed().as_nanos() as u64 - self.at.load(Ordering::Relaxed).min(self.t0.elapsed().as_nanos() as u64);
        p + ((since as f64 * 1e-9 * self.sr as f64) as i64).min(self.frames.load(Ordering::Relaxed) as i64)
    }
    /// The beat now (inside the loop brace when it is on).
    fn beat_now(&self) -> f64 { let t = self.time.lock().unwrap(); t.clock.beat(self.frame_now() as f64 / t.sr) }
    /// Write the take being recorded (notes still held end now) as one step; nothing when it is empty.
    fn finish_take(&self) -> Result<Option<View>, String> {
        let Some(mut rec) = self.rec.lock().unwrap().take() else { return Ok(None) };
        let now = self.beat_now(); let brace = self.time.lock().unwrap().brace;
        for (_, b, hz, v) in rec.held.drain(..) { rec.notes.push((b, now - b, hz, v)); }
        if rec.notes.is_empty() { return Ok(None); }
        let s = self.project.lock().unwrap().scene.clone();
        let t = s.song.as_ref().and_then(|g| g.track(&rec.track)).ok_or_else(|| format!("no track «{}»", rec.track))?;
        // one Set of the whole list: an empty list is not written to the file, so the key may be absent
        let mut k = t.notes.len() + 1; let mut all = t.notes.clone(); let n0 = all.len();
        for (b, len, hz, vel) in rec.notes {
            // a note held across the loop's seam ends at the seam
            let len = if len > 0.0 { len } else { brace.map(|(_, to)| to - b).unwrap_or(0.0) };
            if !(len > 0.0) { continue; }
            while t.notes.iter().any(|n| n.id == format!("r{k}")) { k += 1; }
            let n = hs_model::Note { id: format!("r{k}"), beat: (b * 1e6).round() / 1e6, len: (len * 1e6).round() / 1e6, hz, vel, ..Default::default() };
            all.push(n); k += 1;
        }
        if all.len() == n0 { return Ok(None); }
        self.commit(Edit::Set { path: format!("/song/tracks/{}/notes", rec.track), value: serde_json::to_value(&all).unwrap() }).map(Some)
    }
    /// Write one edit to the project and sound it.
    fn commit(&self, e: Edit) -> Result<View, String> {
        let mut p = self.project.lock().unwrap();
        let d = p.dir.clone(); p.edit(e, &self.check_in(d)).map_err(|m| m.0)?;
        let how = self.sound_in(&p.dir.clone(), &p.scene.clone(), p.applied.as_ref().unwrap())?; Ok(self.view(&p, how))
    }
    /// Work on another project from now on (a new engine for its scene).
    fn switch(&self, p: Project) -> Result<View, String> {
        self.empty_trash(); *self.rec.lock().unwrap() = None; self.transport(Tr::Stop); self.transport(Tr::Seek(0)); self.pos.store(0, Ordering::Relaxed);
        self.rebuild(&p.dir, &p.scene)?; remember(&self.home, &p);
        let mut cur = self.project.lock().unwrap(); *cur = p; Ok(self.view(&cur, "opened"))
    }
}

#[tauri::command] fn ping(t: f64) -> f64 { t }
#[tauri::command] fn note_on(live: tauri::State<Live>, id: u64, key: f64, vel: f32) {
    let hz = 440.0 * ((key - 69.0) / 12.0).exp2(); // key may be fractional: any tuning
    live.send(EventKind::NoteOn { id, set: live.play_set.load(Ordering::Relaxed) as u16, hz, vel });
    if live.playing.load(Ordering::Relaxed) { let b = live.beat_now(); if let Some(r) = live.rec.lock().unwrap().as_mut() { r.held.push((id, b, hz, vel)); } }
}
#[tauri::command] fn note_off(live: tauri::State<Live>, id: u64) {
    live.send(EventKind::NoteOff { id });
    let b = live.beat_now();
    if let Some(r) = live.rec.lock().unwrap().as_mut() { if let Some(i) = r.held.iter().position(|h| h.0 == id) { let h = r.held.remove(i); r.notes.push((h.1, b - h.1, h.2, h.3)); } }
}
/// HS_SELFTEST=1: the page measures itself, reports through `report`, and the program ends (sound muted).
#[tauri::command] fn selftest() -> bool { std::env::var("HS_SELFTEST").is_ok() }
#[tauri::command] fn report(app: tauri::AppHandle, text: String) { println!("{text}"); if std::env::var("HS_SELFTEST").is_ok() { app.exit(0); } }
#[derive(serde::Serialize)] struct Stat { load: f32, voices: usize, sr: u32, frames: usize, swaps: u32, progs: u32, songs: u32,
    playing: bool, beat: f64, bar: i64, in_bar: f64, bpm: f64, recording: String, take: usize, peak: f32 }
#[tauri::command] fn stats(live: tauri::State<Live>) -> Stat {
    let beat = live.beat_now(); let t = live.time.lock().unwrap(); let (bar, in_bar, ..) = t.metre.bar_beat(beat); let bpm = t.clock.bpm(beat); drop(t);
    let (recording, take) = live.rec.lock().unwrap().as_ref().map(|r| (r.track.clone(), r.notes.len() + r.held.len())).unwrap_or_default();
    Stat { load: live.load.load(Ordering::Relaxed) as f32 / 10.0, voices: live.voices.load(Ordering::Relaxed), sr: live.sr, frames: live.frames.load(Ordering::Relaxed),
           swaps: live.swaps.load(Ordering::Relaxed), progs: live.progs.load(Ordering::Relaxed), songs: live.songs.load(Ordering::Relaxed),
           playing: live.playing.load(Ordering::Relaxed), beat, bar, in_bar, bpm, recording, take, peak: f32::from_bits(live.peak.load(Ordering::Relaxed)) }
}

// ---- the song: transport, a track, a take recorded from the keys, export ----

/// play / stop / seek (to `beat`). Stop writes the take being recorded (one step) and returns the view.
#[tauri::command] fn transport(live: tauri::State<Live>, cmd: String, beat: Option<f64>) -> Result<View, String> {
    match cmd.as_str() {
        "play" => live.transport(Tr::Play),
        "stop" => { live.transport(Tr::Stop); if let Some(v) = live.finish_take()? { return Ok(v); } }
        "seek" => { let b = beat.ok_or("seek needs a beat")?.max(0.0); let t = live.time.lock().unwrap(); let f = t.clock.frame(b, t.sr); drop(t);
                    live.pos.store(f, Ordering::Relaxed); live.transport(Tr::Seek(f)); }
        _ => return Err(format!("«{cmd}»: play, stop or seek")),
    }
    let p = live.project.lock().unwrap(); Ok(live.view(&p, ""))
}
/// Record the keys into `track` (none: stop recording; the take so far is written). The keys then play that track's set.
#[tauri::command] fn rec_arm(live: tauri::State<Live>, track: Option<String>) -> Result<View, String> {
    if let Some(v) = live.finish_take()? { if track.is_none() { return Ok(v); } }
    let set = match &track {
        Some(id) => { let s = live.project.lock().unwrap().scene.clone();
            let t = s.song.as_ref().and_then(|g| g.track(id)).ok_or_else(|| format!("no track «{id}»"))?;
            let m = live.map.lock().unwrap(); m.sets.iter().find(|x| x.0 == t.set).map(|x| x.1).ok_or_else(|| format!("no layer set «{}»", t.set))? }
        None => 0,
    };
    live.play_set.store(set as u32, Ordering::Relaxed);
    *live.rec.lock().unwrap() = track.map(|t| Rec { track: t, held: vec![], notes: vec![] });
    let p = live.project.lock().unwrap(); Ok(live.view(&p, ""))
}
/// A new note track playing layer set `set` (the scene's song is made when there is none).
#[tauri::command] fn song_track_add(live: tauri::State<Live>, set: String, name: String) -> Result<View, String> {
    let s = live.project.lock().unwrap().scene.clone();
    let name = if name.trim().is_empty() { "Track".to_string() } else { name.trim().chars().take(60).collect() };
    let n = s.song.as_ref().map(|g| g.tracks.len()).unwrap_or(0);
    let id = (1..).map(|i| format!("t{i}")).find(|id| s.song.as_ref().map_or(true, |g| g.track(id).is_none())).unwrap();
    let t = json!({ "id": id, "name": { "en": name, "ru": name }, "set": set, "notes": [] });
    live.commit(if s.song.is_some() { Edit::Insert { path: "/song/tracks".into(), at: n, value: t } }
                else { Edit::Set { path: "/song".into(), value: json!({ "id": "song", "tracks": [t] }) } })
}
/// Bring an audio file (WAV) into the project: copied into its `media/` folder (the original is never touched; the
/// project keeps its own copy) and placed as one clip on a new audio track at the start.
#[tauri::command] fn audio_import(live: tauri::State<Live>, path: String) -> Result<View, String> {
    let src = PathBuf::from(path.trim().trim_matches('"'));
    let m = Media::load(&src)?;
    let (s, dir) = { let p = live.project.lock().unwrap(); (p.scene.clone(), p.dir.clone()) };
    let stem: String = src.file_stem().map(|x| x.to_string_lossy().into_owned()).unwrap_or_default().chars()
        .map(|c| if c.is_alphanumeric() || c == '-' || c == '_' { c } else { '_' }).take(40).collect();
    let stem = if stem.is_empty() { "audio".to_string() } else { stem };
    let md = dir.join("media"); std::fs::create_dir_all(&md).map_err(|e| e.to_string())?;
    let name = (1..).map(|k| format!("{stem}-{k}.wav")).find(|n| !md.join(n).exists()).unwrap();
    let tmp = md.join(format!("{name}.tmp"));
    std::fs::copy(&src, &tmp).and_then(|_| std::fs::rename(&tmp, md.join(&name))).map_err(|e| format!("could not copy the file: {e}"))?;
    live.media.lock().unwrap().insert(md.join(&name), m.clone());
    let n = s.song.as_ref().map(|g| g.tracks.len()).unwrap_or(0);
    let id = (1..).map(|i| format!("a{i}")).find(|id| s.song.as_ref().map_or(true, |g| g.track(id).is_none())).unwrap();
    let t = json!({ "id": id, "name": { "en": stem, "ru": stem }, "kind": "audio",
                    "clips": [{ "id": "c1", "media": name, "beat": 0.0, "len": m.secs(), "fade_in": 0.005, "fade_out": 0.005 }] });
    live.commit(if s.song.is_some() { Edit::Insert { path: "/song/tracks".into(), at: n, value: t } }
                else { Edit::Set { path: "/song".into(), value: json!({ "id": "song", "tracks": [t] }) } })
}
#[derive(serde::Serialize)] struct MidiIn { view: View, words: Vec<String> }
/// Bring a MIDI file's notes into the song (one step): a note track per file track (per channel in format 0), playing
/// `set`. An empty song takes the file's tempo and metre too; a song with tracks keeps its own. Keys tuned from A4 = 440 Hz
/// (the window's keys play the same).
#[tauri::command] fn midi_import(live: tauri::State<Live>, path: String, set: String) -> Result<MidiIn, String> {
    let src = PathBuf::from(path.trim().trim_matches('"'));
    let bytes = std::fs::read(&src).map_err(|e| format!("could not read {}: {e}", src.display()))?;
    let mut m = hs_session::smf::read(&bytes, 440.0)?;
    let s = live.project.lock().unwrap().scene.clone();
    if !s.sets.iter().any(|x| x.id == set) { return Err(format!("no layer set «{set}»")); }
    let taken = |id: &str| s.song.as_ref().map_or(false, |g| g.track(id).is_some());
    let mut k = 1;
    for t in &mut m.tracks { while taken(&format!("m{k}")) { k += 1; } t.id = format!("m{k}"); t.set = set.clone(); k += 1; }
    let tracks: Vec<Value> = m.tracks.iter().map(|t| serde_json::to_value(t).unwrap()).collect();
    let (tempo, metre) = (serde_json::to_value(&m.tempo).unwrap(), serde_json::to_value(&m.metre).unwrap());
    let edits = match &s.song {
        None => vec![Edit::Set { path: "/song".into(), value: json!({ "id": "song", "tempo": tempo, "metre": metre, "tracks": tracks }) }],
        Some(g) => {
            let mut e = vec![];
            if g.tracks.is_empty() { e.push(Edit::Set { path: "/song/tempo".into(), value: tempo }); e.push(Edit::Set { path: "/song/metre".into(), value: metre }); }
            else { m.words.push("the song keeps its own tempo and metre (only an empty song takes the file's)".into()); }
            let n = g.tracks.len();
            e.extend(tracks.into_iter().enumerate().map(|(i, t)| Edit::Insert { path: "/song/tracks".into(), at: n + i, value: t })); e
        }
    };
    Ok(MidiIn { view: live.commit(Edit::Group { edits })?, words: m.words })
}
#[derive(serde::Serialize)] struct MidiOut { path: String, notes: usize, words: Vec<String> }
/// Write the song's playing note tracks as a MIDI file (format 1) into the project's `exports/` folder.
#[tauri::command] fn midi_export(live: tauri::State<Live>) -> Result<MidiOut, String> {
    let (s, dir) = { let p = live.project.lock().unwrap(); (p.scene.clone(), p.dir.clone()) };
    let g = s.song.as_ref().ok_or("there is no song yet")?;
    let w = hs_session::smf::write(g, s.tempo as f64, 440.0)?;
    let out = dir.join("exports"); std::fs::create_dir_all(&out).map_err(|e| e.to_string())?;
    let stem = dir.file_name().map(|x| x.to_string_lossy().into_owned()).unwrap_or_else(|| "song".into());
    let file = (1..).map(|k| out.join(format!("{stem}-{k}.mid"))).find(|x| !x.exists()).unwrap();
    let tmp = file.with_extension("mid.tmp");
    std::fs::write(&tmp, &w.bytes).and_then(|_| std::fs::rename(&tmp, &file)).map_err(|e| format!("could not write {}: {e}", file.display()))?;
    Ok(MidiOut { path: file.display().to_string(), notes: w.notes, words: w.words })
}
#[derive(serde::Serialize)] struct Exported { path: String, secs: f64, lufs: f64, short_max: f64, true_peak: f64, sample_peak: f64 }
/// Render the song offline (a fresh engine, faster than real time, off the window's thread) to the project's
/// `exports/` folder: 24-bit (dithered), 16-bit (dithered) or 32-bit float; with its loudness.
#[tauri::command(async)] fn song_export(live: tauri::State<'_, Live>, format: String) -> Result<Exported, String> {
    let f = hs_session::wav::Format::parse(&format).ok_or_else(|| format!("«{format}»: 16, 24 or 32f"))?;
    let (s, dir) = { let p = live.project.lock().unwrap(); (p.scene.clone(), p.dir.clone()) };
    if s.song.as_ref().map_or(true, |g| g.tracks.iter().all(|t| t.notes.is_empty() && t.clips.is_empty())) { return Err("the song has no notes or clips yet".into()); }
    let sr = 48000.0; let mut b = build_scene(&s, sr, &live.lib())?;
    let c = hs_session::compile_with(&s, &b.map(), &live.media_in(dir.clone()))?; let n = hs_session::length(&c, 3.0);
    hs_dsp::math::denormals_off();
    let (l, r, p) = hs_session::render(&mut b, c, n, 512);
    if p.dropped > 0 { return Err(format!("the song player dropped {} events — not written", p.dropped)); }
    let out = dir.join("exports"); std::fs::create_dir_all(&out).map_err(|e| e.to_string())?;
    let stem = dir.file_name().map(|x| x.to_string_lossy().into_owned()).unwrap_or_else(|| "song".into());
    let file = (1..).map(|k| out.join(format!("{stem}-{k}.wav"))).find(|x| !x.exists()).unwrap();
    hs_session::wav::write(&file, sr as u32, &l, &r, f, 7).map_err(|e| format!("could not write {}: {e}", file.display()))?;
    let m = hs_session::loudness::measure(&l, &r, sr as f64);
    let fin = |x: f64| if x.is_finite() { (x * 100.0).round() / 100.0 } else { -999.0 };
    Ok(Exported { path: file.display().to_string(), secs: n as f64 / sr as f64, lufs: fin(m.integrated), short_max: fin(m.short_max), true_peak: fin(m.true_peak), sample_peak: fin(m.sample_peak) })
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
    let mut p = live.project.lock().unwrap(); let d = p.dir.clone(); p.undo(&live.check_in(d.clone())).map_err(|m| m.0)?;
    let how = live.sound_in(&d, &p.scene.clone(), p.applied.as_ref().unwrap())?; Ok(live.view(&p, how))
}
#[tauri::command] fn redo(live: tauri::State<Live>) -> Result<View, String> {
    let mut p = live.project.lock().unwrap(); let d = p.dir.clone(); p.redo(&live.check_in(d.clone())).map_err(|m| m.0)?;
    let how = live.sound_in(&d, &p.scene.clone(), p.applied.as_ref().unwrap())?; Ok(live.view(&p, how))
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
    let p = open_dir(&dir, &live.lib(), live.sr as f32, &live.media)?;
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
                                                 slot_timbre, slot_add, slot_remove, timbre_save_as, chain_save_as, chain_insert, project_new, project_open, project_save_as,
                                                 transport, rec_arm, song_track_add, song_export, audio_import, midi_import, midi_export])
        .run(tauri::generate_context!()).expect("the window could not start");
    drop(stream);
}
