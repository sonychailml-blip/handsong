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
use hs_session::{Clock, Compiled, HandFrame, HandIn, Media, Metre, Played, Player, Resolver};
use std::collections::HashMap;
use std::sync::atomic::{AtomicBool, AtomicI64, AtomicU32, AtomicU64, AtomicUsize, Ordering};
use std::sync::{mpsc, Arc, Mutex};
use std::time::Instant;

enum Tr { Play, Stop, Seek(i64) }
enum Msg { Ev(EventKind), Swap(Box<Built>, Box<Compiled>), Prog(u16, Box<Program>), Song(Box<Compiled>), Transport(Tr), Click(f32), Tap(bool) }
/// What the audio thread hands back to be freed here.
#[allow(dead_code)]
enum Old { Engine(Box<Built>), Prog(Box<Program>), Song(Box<Compiled>) }

/// A take being recorded: notes played on the keys while the song plays, written as one step when it stops.
struct Rec { track: String, held: Vec<(u64, f64, f64, f32, u64)>, notes: Vec<(f64, f64, f64, f32, u64)>, w0: u64 } // (id, beat, hz, vel, chord), (beat, len, hz, vel, chord); the loop's wraps when playing began
/// The song's time as the window reads it: the clock, the bars, the loop brace (beats), the rate.
struct Time { clock: Clock, metre: Metre, brace: Option<(f64, f64)>, frames: Option<(i64, i64)>, sr: f64 }
/// The tap test's click: its own steady tempo (the song does not play), a click every 0.6 s.
const TAP_BPM: f64 = 100.0;
const CLICK_GAIN: f32 = 0.3;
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
    time: Mutex<Time>, rec: Mutex<Option<Rec>>, play_set: AtomicU32, media: Cache, peak: Arc<AtomicU32>, peak_hold: Arc<AtomicU32>,
    // the loop's wraps; the click; the tap test (its click's frame at the last buffer start, the taps' offsets in s);
    // the recording delay (s) for this output device; the device's own report of its output delay (us)
    wraps: Arc<AtomicU64>, click_on: AtomicBool, testing: AtomicBool, tpos: Arc<AtomicI64>, taps: Mutex<Vec<f64>>,
    rec_lat: Mutex<f64>, out_lat: Arc<AtomicU32>, device: String,
    // the hands: the resolver for the scene now playing, and where its record came from (the scene's own or the basic one) with its words
    hands: Mutex<Option<Resolver>>, hands_from: Mutex<(String, Vec<String>)>,
    // the language of names (timbres, scenes, chain presets): "en" / "ru"; "" = not chosen yet (the window picks the system's)
    lang: Mutex<String>,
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
    move |s: &Scene| {
        let b = build_scene(s, sr, &lib)?;
        if let Some(h) = &s.hands { Resolver::new(h, s, &b.map()).map_err(|e| format!("hands: {e}"))?; }
        hs_session::compile_with(s, &b.map(), &media).map(|_| ())
    }
}
/// The song of `s` compiled against `m`; a song that does not compile (an old project) plays as silence, never stops the sound.
fn song_of(s: &Scene, m: &Map, media: &dyn Fn(&str) -> Option<Arc<Media>>) -> Compiled {
    hs_session::compile_with(s, m, media).unwrap_or_else(|_| hs_session::compile(&Scene { song: None, ..s.clone() }, m).expect("an empty song"))
}
fn time_of(c: &Compiled, s: &Scene) -> Time {
    let brace = s.song.as_ref().and_then(|g| g.brace).filter(|b| b.on).map(|b| (b.from, b.to));
    Time { clock: c.clock.clone(), metre: c.metre.clone(), brace, frames: c.brace(), sr: c.sr() }
}
/// An edit that touches only what lies under `root` (e.g. /song: the engine stays, the song is compiled again).
fn only_under(e: &Edit, root: &str) -> bool {
    let p = |x: &str| x == root || x.strip_prefix(root).is_some_and(|r| r.starts_with('/'));
    match e { Edit::Set { path, .. } | Edit::Unset { path } | Edit::Insert { path, .. } | Edit::Remove { path, .. } => p(path),
              Edit::Group { edits } => !edits.is_empty() && edits.iter().all(|x| only_under(x, root)) }
}
fn song_only(e: &Edit) -> bool { only_under(e, "/song") }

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
/// `studio.json`: the last project, and the recording delay measured per output device.
fn prefs(home: &Path) -> Value {
    std::fs::read_to_string(home.join("studio.json")).ok().and_then(|j| serde_json::from_str::<Value>(&j).ok()).filter(|v| v.is_object()).unwrap_or(json!({}))
}
fn prefs_put(home: &Path, f: impl FnOnce(&mut Value)) {
    let mut v = prefs(home); f(&mut v);
    let tmp = home.join("studio.json.tmp");
    let _ = std::fs::write(&tmp, v.to_string()).and_then(|_| std::fs::rename(&tmp, home.join("studio.json")));
}
fn remember(home: &Path, p: &Project) {
    let name = p.dir.file_name().map(|n| n.to_string_lossy().into_owned()).unwrap_or_default();
    prefs_put(home, |v| v["last"] = json!(name));
}
/// The project to open at start: HS_PROJECT (a folder), else the last one, else «first».
fn start_dir(home: &Path) -> PathBuf {
    if let Some(d) = std::env::var_os("HS_PROJECT") { return PathBuf::from(d); }
    let last = prefs(home)["last"].as_str().map(String::from).filter(|n| name_ok(n).is_ok() && home.join("projects").join(n).join("project.json").exists());
    home.join("projects").join(last.unwrap_or_else(|| "first".into()))
}

fn start_audio(mute: bool) -> (Live, cpal::Stream) {
    let dev = cpal::default_host().default_output_device().expect("no audio output");
    let device = dev.name().unwrap_or_else(|_| "output".into());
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
    let peak = Arc::new(AtomicU32::new(0)); let pk2 = peak.clone(); let peak_hold = Arc::new(AtomicU32::new(0)); let ph2 = peak_hold.clone();
    let (wraps, tpos, out_lat) = (Arc::new(AtomicU64::new(0)), Arc::new(AtomicI64::new(0)), Arc::new(AtomicU32::new(0)));
    let (wr2, tp2, ol2) = (wraps.clone(), tpos.clone(), out_lat.clone());
    let (tclock, tmetre) = (Clock::constant(TAP_BPM), Metre::new(&[])); let mut tap: Option<i64> = None; let mut cl = vec![0f32; 16384];
    let (mut l, mut r) = (vec![0f32; 16384], vec![0f32; 16384]); let mut ev: Vec<Event> = Vec::with_capacity(4096); let mut first = true;
    // old engines and programs wait in fixed slots until the trash channel has room; a newer engine waits in `waiting`
    let mut olds: [Option<Old>; 16] = [(); 16].map(|_| None);
    let mut waiting: Option<(Box<Built>, Box<Compiled>)> = None;
    let stream = dev.build_output_stream(&cfg, move |data: &mut [f32], info: &cpal::OutputCallbackInfo| {
        if first { hs_dsp::math::denormals_off(); first = false; }
        let tb = Instant::now(); let n = (data.len() / ch).min(l.len());
        at2.store(tb.duration_since(t0).as_nanos() as u64, Ordering::Relaxed);
        let ts = info.timestamp(); if let Some(d) = ts.playback.duration_since(&ts.callback) { ol2.store(d.as_micros() as u32, Ordering::Relaxed); }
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
                Ok(Msg::Click(g)) => player.set_click(g),
                Ok(Msg::Tap(on)) => tap = if on { Some(0) } else { None },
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
        while done < n {
            let k = player.process(n - done); b.engine.process_fed(player.events(), player.feeds(), &mut l[done..done + k], &mut r[done..done + k]);
            if player.click_gain() > 0.0 { for (i, c) in player.click()[..k].iter().enumerate() { l[done + i] += c; r[done + i] += c; } } // after the engine: never in an export
            done += k;
        }
        if let Some(tf) = tap.as_mut() { // the tap test's click on its own steady clock
            tp2.store(*tf, Ordering::Relaxed); cl[..n].fill(0.0); hs_session::click::add(&tclock, &tmetre, sr as f64, *tf, *tf + n as i64, 0.5, &mut cl[..n]);
            for i in 0..n { l[i] += cl[i]; r[i] += cl[i]; } *tf += n as i64;
        }
        pos2.store(player.position(), Ordering::Relaxed); pl2.store(player.playing(), Ordering::Relaxed); wr2.store(player.wraps(), Ordering::Relaxed);
        let pk = l[..n].iter().chain(r[..n].iter()).fold(0f32, |m, v| m.max(v.abs()));
        pk2.store(pk.to_bits(), Ordering::Relaxed); ph2.fetch_max(pk.to_bits(), Ordering::Relaxed); // before the self-test's mute; non-negative floats order as their bits
        if mute { l[..n].fill(0.0); r[..n].fill(0.0); }
        for i in 0..n { let f = &mut data[i * ch..(i + 1) * ch]; f[0] = l[i]; if ch > 1 { f[1] = r[i]; } for x in f.iter_mut().skip(2) { *x = 0.0; } }
        l2.store((tb.elapsed().as_secs_f64() / (n as f64 / sr as f64) * 1000.0) as u32, Ordering::Relaxed);
        v2.store(b.engine.active_voices(), Ordering::Relaxed); f2.store(n, Ordering::Relaxed);
    }, |err| eprintln!("audio: {err}"), None).expect("could not open the output");
    stream.play().expect("could not start the output");
    let lang0: String = prefs(&home)["lang"].as_str().filter(|l| LANGS.contains(l)).unwrap_or("").into();
    (Live { lat, tx: Mutex::new(tx), trash: Mutex::new(trash_rx), load, voices, sr, frames, swaps, progs, project: Mutex::new(project), map: Mutex::new(map),
            rec_lat: Mutex::new(prefs(&home)["latency"][&device].as_f64().unwrap_or(0.0) / 1000.0),
            lib: Mutex::new(lib), home, pos, at, playing, songs, t0, time: Mutex::new(time), rec: Mutex::new(None), play_set: AtomicU32::new(0), media: cache, peak, peak_hold,
            wraps, click_on: AtomicBool::new(false), testing: AtomicBool::new(false), tpos, taps: Mutex::new(vec![]), out_lat, device,
            hands: Mutex::new(None), hands_from: Mutex::new((String::new(), vec![])),
            lang: Mutex::new(lang0) }, stream)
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
        if only_under(e, "/hands") { self.hands_build(after); return Ok("hands"); }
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
        self.tx.lock().unwrap().try_send(Msg::Swap(Box::new(b), Box::new(c))).map_err(|_| "the audio thread is busy — try again".to_string())?;
        self.hands_build(s); Ok(())
    }
    /// The hands for `s` against the engine now playing: the scene's own record, else the basic one (the set the keys
    /// play, the first two scene macros that have an id). Notes the old resolver held end; a record that does not fit
    /// is named in words and nothing plays by hand.
    fn hands_build(&self, s: &Scene) {
        let m = self.map.lock().unwrap().clone();
        let mut ev = vec![]; let mut pl = vec![];
        if let Some(mut old) = self.hands.lock().unwrap().take() { old.release_all(&mut ev, &mut pl); }
        for e in ev { self.send(e.kind); }
        let set_n = self.play_set.load(Ordering::Relaxed) as u16;
        let set = m.sets.iter().find(|x| x.1 == set_n).or(m.sets.first()).map(|x| x.0.clone());
        let (rec, from) = match (&s.hands, set) {
            (Some(h), _) => (h.clone(), "scene"),
            (None, Some(set)) => { let ms: Vec<(&str, f32)> = s.macros.iter().filter(|x| !x.id.is_empty()).map(|x| (x.id.as_str(), x.value)).collect();
                                   (hs_model::hands::basic(&set, &ms, 440.0), "basic") }
            (None, None) => { *self.hands_from.lock().unwrap() = ("none".into(), vec!["the scene has no layer set: nothing to play by hand".into()]); return; }
        };
        match Resolver::new(&rec, s, &m) {
            Ok(r) => { *self.hands_from.lock().unwrap() = (from.into(), r.words.clone()); *self.hands.lock().unwrap() = Some(r); }
            Err(e) => { *self.hands_from.lock().unwrap() = (from.into(), vec![e]); }
        }
    }
    fn transport(&self, t: Tr) { let _ = self.tx.lock().unwrap().try_send(Msg::Transport(t)); }
    /// Frames since the audio thread's last buffer began (at most one buffer).
    fn since(&self) -> i64 {
        let now = self.t0.elapsed().as_nanos() as u64; let s = now - self.at.load(Ordering::Relaxed).min(now);
        ((s as f64 * 1e-9 * self.sr as f64) as i64).min(self.frames.load(Ordering::Relaxed) as i64)
    }
    /// Where the song plays now (frames) and the loop's wraps by then: the last buffer's start and the time since,
    /// round the loop when that crosses its end.
    fn now(&self) -> (i64, u64) {
        let (p, w) = (self.pos.load(Ordering::Relaxed), self.wraps.load(Ordering::Relaxed));
        if !self.playing.load(Ordering::Relaxed) { return (p, w); }
        let f = p + self.since();
        match self.time.lock().unwrap().frames { Some((a, b)) if p < b && f >= b => (a + (f - b), w + 1), _ => (f, w) }
    }
    fn frame_now(&self) -> i64 { self.now().0 }
    /// The beat now (inside the loop brace when it is on).
    fn beat_now(&self) -> f64 { let f = self.frame_now(); let t = self.time.lock().unwrap(); t.clock.beat(f as f64 / t.sr) }
    /// The beat a key pressed now belongs to: the recording delay earlier (what the person heard when they played).
    /// Just after the loop's seam that is the loop's end — unless playing has not gone round since the take began
    /// (`w0`): then the loop's start.
    fn beat_rec(&self, w0: u64) -> f64 {
        let (f, w) = self.now(); let lat = *self.rec_lat.lock().unwrap();
        let t = self.time.lock().unwrap(); let mut g = f - (lat * t.sr).round() as i64;
        if let Some((a, b)) = t.frames { if f >= a && g < a { g = if w > w0 { b - (a - g) } else { a }; } }
        t.clock.beat(g.max(0) as f64 / t.sr)
    }
    /// Write the take being recorded (notes still held end now) as one step; nothing when it is empty.
    /// The track stays armed for the next take.
    fn finish_take(&self) -> Result<Option<View>, String> {
        let Some(mut rec) = self.rec.lock().unwrap().as_mut().map(|r| Rec { track: r.track.clone(), held: std::mem::take(&mut r.held), notes: std::mem::take(&mut r.notes), w0: r.w0 }) else { return Ok(None) };
        let now = self.beat_now(); let brace = self.time.lock().unwrap().brace;
        for (_, b, hz, v, g) in rec.held.drain(..) { rec.notes.push((b, now - b, hz, v, g)); }
        if rec.notes.is_empty() { return Ok(None); }
        let s = self.project.lock().unwrap().scene.clone();
        let Some(t) = s.song.as_ref().and_then(|g| g.track(&rec.track)) else {
            *self.rec.lock().unwrap() = None; return Err(format!("the armed track «{}» is gone: the take was not written", rec.track));
        };
        // one Set of the whole list: an empty list is not written to the file, so the key may be absent
        let mut k = t.notes.len() + 1; let mut all = t.notes.clone(); let n0 = all.len();
        // a chord played by hand becomes a group of its own in this track (a name no note of the track carries yet)
        let mut groups: HashMap<u64, String> = HashMap::new(); let mut gk = 1;
        for (b, len, hz, vel, chord) in rec.notes {
            let group = if chord == 0 { String::new() } else { groups.entry(chord).or_insert_with(|| {
                while t.notes.iter().any(|n| n.group == format!("c{gk}")) { gk += 1; } gk += 1; format!("c{}", gk - 1) }).clone() };
            // a note held across the loop's seam ends at the seam
            let len = if len > 0.0 { len } else { brace.map(|(_, to)| to - b).unwrap_or(0.0) };
            if !(len > 0.0) { continue; }
            while t.notes.iter().any(|n| n.id == format!("r{k}")) { k += 1; }
            let n = hs_model::Note { id: format!("r{k}"), beat: (b * 1e6).round() / 1e6, len: (len * 1e6).round() / 1e6, hz, vel, group, ..Default::default() };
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
    if live.playing.load(Ordering::Relaxed) { let w0 = live.rec.lock().unwrap().as_ref().map(|r| r.w0);
        if let Some(w0) = w0 { let b = live.beat_rec(w0); if let Some(r) = live.rec.lock().unwrap().as_mut() { r.held.push((id, b, hz, vel, 0)); } } }
}
#[tauri::command] fn note_off(live: tauri::State<Live>, id: u64) {
    live.send(EventKind::NoteOff { id });
    let Some(w0) = live.rec.lock().unwrap().as_ref().map(|r| r.w0) else { return };
    let b = live.beat_rec(w0);
    if let Some(r) = live.rec.lock().unwrap().as_mut() { if let Some(i) = r.held.iter().position(|h| h.0 == id) { let h = r.held.remove(i); r.notes.push((h.1, b - h.1, h.2, h.3, h.4)); } }
}
// ---- the hands: a tracker frame → notes and control moves; what the hands play while recording joins the take ----
#[derive(serde::Deserialize)] struct HandJ { seen: bool, x: f32, y: f32, z: f32, pinch: [bool; 4] }
#[derive(serde::Serialize)] struct HeldOut { play: String, hand: usize, band: Option<i64>, cell: f64 }
#[derive(serde::Serialize)] struct HandsOut { values: Vec<f32>, sounding: usize, held: Vec<HeldOut> }
/// One frame from the tracker (`t` in seconds on the page's steady clock; hands 0 left, 1 right).
#[tauri::command] fn hands_frame(live: tauri::State<Live>, t: f64, hands: [HandJ; 2]) -> HandsOut {
    let h = |j: &HandJ| HandIn { seen: j.seen, x: j.x, y: j.y, z: j.z, pinch: j.pinch };
    let f = HandFrame { t, hands: [h(&hands[0]), h(&hands[1])] };
    let (mut ev, mut pl) = (Vec::with_capacity(64), Vec::with_capacity(16));
    let out = { let mut g = live.hands.lock().unwrap(); let Some(r) = g.as_mut() else { return HandsOut { values: vec![], sounding: 0, held: vec![] } };
                r.frame(&f, &mut ev, &mut pl);
                HandsOut { values: r.values(), sounding: r.sounding(), held: r.held().into_iter().map(|(play, hand, band, cell)| HeldOut { play, hand, band, cell }).collect() } };
    for e in ev { live.send(e.kind); }
    if !pl.is_empty() && live.playing.load(Ordering::Relaxed) {
        // the lock is let go before the beat is read and the take is written (an `if let` would hold it: a deadlock)
        let w0 = live.rec.lock().unwrap().as_ref().map(|r| r.w0);
        if let Some(w0) = w0 {
            let b = live.beat_rec(w0);
            if let Some(r) = live.rec.lock().unwrap().as_mut() { for p in pl { match p {
                Played::On { id, hz, vel, group } => r.held.push((id, b, hz, vel, group)),
                Played::Off { id } => if let Some(i) = r.held.iter().position(|h| h.0 == id) { let h = r.held.remove(i); r.notes.push((h.1, b - h.1, h.2, h.3, h.4)); },
                Played::Hz { .. } => {} // a slide is heard, not yet written (bends from the hands come with the editor)
            } } }
        }
    }
    out
}
/// Full's modes (for the hands' note field): id, name, tuning, degrees, whether the key takes cents, whether a grid is tunable.
#[derive(serde::Serialize)] struct ModeV { id: String, name: String, names: std::collections::BTreeMap<String, String>, tuning: String, degrees: usize, cents: bool, tunable: bool }
#[tauri::command] fn modes() -> Vec<ModeV> {
    use hs_model::tuning::{Anchor, Library, TunedFrom};
    let lib = Library::shared();
    lib.modes.iter().map(|m| { let v = lib.view(&m.id, 0, 0, TunedFrom::Tonic, 440.0).unwrap();
        ModeV { id: m.id.clone(), name: m.name.get("en").cloned().unwrap_or_else(|| m.id.clone()), names: m.name.clone().into_iter().collect(), tuning: m.tuning.clone(), degrees: m.degrees.len(),
                cents: v.key_by_one_one(), tunable: m.anchor == Anchor::Choice } }).collect()
}
/// A mode's chords in words, under chord mode `chord_mode` (none = its first): the chord modes, the rule, the palette's
/// families with their types' keys (English labels) and names.
#[derive(serde::Serialize)] struct FamV { id: String, name: String, types: Vec<(String, String)> }
#[derive(serde::Serialize)] struct ChordsV { has: bool, mode: Option<String>, modes: Vec<(String, String)>, rule: String, seventh: bool, families: Vec<FamV> }
#[tauri::command] fn mode_chords(id: String, chord_mode: Option<String>) -> Result<ChordsV, String> {
    use hs_model::tuning::{Library, RuleKind, TunedFrom};
    let lib = Library::shared();
    let v = lib.view(&id, 0, 0, TunedFrom::Tonic, 440.0).map_err(|e| e.0)?;
    let v = match &chord_mode { Some(c) => lib.with_chord_mode(v, c), None => v };
    let en = |n: &hs_model::Names, or: &str| n.get("en").cloned().unwrap_or_else(|| or.to_string());
    let modes = v.mode.chord_modes.as_deref().and_then(|s| lib.chord_mode_set(s)).map(|s| s.modes.iter()
        .map(|m| (m.id.clone(), m.name_key.as_deref().map(|k| k.rsplit('.').next().unwrap_or(k).to_string()).unwrap_or_else(|| en(&m.name, &m.id)))).collect()).unwrap_or_default();
    let k = v.chords.rule.kind;
    Ok(ChordsV { has: v.has_chords(), mode: v.chords.mode.map(String::from), modes, rule: format!("{k:?}").to_lowercase(),
        seventh: matches!(k, RuleKind::Tertian | RuleKind::Stack | RuleKind::Ratios),
        families: v.palette().map(|p| p.families.iter().map(|f| FamV { id: f.id.clone(), name: en(&f.name, &f.id),
            types: f.types.iter().map(|t| (t.key().to_string(), en(&t.full, t.key()))).collect() }).collect()).unwrap_or_default() })
}
/// Everything a hand can play or move, in words, for the Hands window: the layer sets (a pinch plays them), and the
/// targets an axis moves — scene macros, timbre macros, levels, effect parameters (the chains' own effects; a parameter
/// set once, not automated, is left out).
/// `min`..`max` = the target's own range (an effect parameter's unit; macros 0..1; a level as a gain 0..2, 1 = as built).
#[derive(serde::Serialize)] struct TargetV { group: &'static str, label: String, target: hs_model::LaneTarget, min: f32, max: f32 }
#[derive(serde::Serialize)] struct HandTargets { sets: Vec<(String, String)>, targets: Vec<TargetV> }
#[tauri::command] fn hand_targets(live: tauri::State<Live>) -> HandTargets {
    use hs_model::LaneTarget;
    let s = live.project.lock().unwrap().scene.clone(); let lib = live.lib();
    let en = |n: &hs_model::Names, or: &str| n.get("en").cloned().filter(|x| !x.is_empty()).unwrap_or_else(|| or.to_string());
    let tname = |id: &str| s.timbres.iter().chain(lib.iter()).find(|x| x.id == id);
    let mut t = vec![];
    for m in s.macros.iter().filter(|m| !m.id.is_empty()) { t.push(TargetV { group: "scene", label: en(&m.name, &m.id), target: LaneTarget { scene_macro: m.id.clone(), ..Default::default() }, min: 0.0, max: 1.0 }); }
    for sl in &s.slots {
        let tim = tname(&sl.timbre); let tn = tim.map(|x| en(&x.name, &x.id)).unwrap_or_else(|| sl.timbre.clone());
        for (i, m) in tim.map(|x| x.macros.as_slice()).unwrap_or(&[]).iter().enumerate() {
            t.push(TargetV { group: "timbre", label: format!("{tn} · {}", en(&m.name, &format!("macro {}", i + 1))), target: LaneTarget { slot: sl.id.clone(), macro_n: Some(i as u8), ..Default::default() }, min: 0.0, max: 1.0 });
        }
    }
    let mut places: Vec<(String, String, &Vec<hs_model::FxRec>)> = vec![("master".into(), "master".into(), &s.master.chain)];
    for b in &s.buses { places.push((format!("bus:{}", b.id), format!("bus «{}»", b.id), &b.chain)); }
    for sl in &s.slots { let tn = tname(&sl.timbre).map(|x| en(&x.name, &x.id)).unwrap_or_else(|| sl.timbre.clone()); places.push((format!("slot:{}", sl.id), tn, &sl.chain)); }
    for (place, label, _) in &places { t.push(TargetV { group: "level", label: format!("level · {label}"), target: LaneTarget { gain: place.clone(), ..Default::default() }, min: 0.0, max: 2.0 }); }
    for (place, label, chain) in &places { for (i, r) in chain.iter().enumerate() {
        for p in fx::params_of(&r.kind).unwrap_or(&[]) {
            if fx::REBUILDS.contains(&(r.kind.as_str(), p.key)) { continue; }
            t.push(TargetV { group: "effect", label: format!("{} {} · {} ({label})", r.kind, i + 1, p.key), target: LaneTarget { fx: format!("{place}/{i}"), param: p.key.into(), ..Default::default() }, min: p.min, max: p.max });
        }
    } }
    HandTargets { sets: s.sets.iter().map(|x| (x.id.clone(), en(&x.name, &x.id))).collect(), targets: t }
}
/// The Hands window (design variant 2) or the Sound window (variant 1): opened once, brought forward after (made in an
/// async command, as window creation must be on Windows).
#[tauri::command] async fn open_window(app: tauri::AppHandle, name: String) -> Result<(), String> {
    use tauri::Manager;
    let (page, title) = match name.as_str() { "hands" => ("hands.html", "Handsong Studio · Hands"), "sound" => ("sound.html", "Handsong Studio · Sound"), "play" => ("play.html", "Handsong Studio · Play"), _ => return Err(format!("no window «{name}»")) };
    if let Some(w) = app.get_webview_window(&name) { let _ = w.set_focus(); return Ok(()); }
    tauri::WebviewWindowBuilder::new(&app, &name, tauri::WebviewUrl::App(page.into())).title(title).inner_size(1320.0, 860.0).maximized(name == "play").build().map_err(|e| e.to_string())?;
    Ok(())
}
/// A window's self-test result, handed to the main window (which alone ends a self-test).
static WIN_REPORT: std::sync::Mutex<Vec<(String, String)>> = std::sync::Mutex::new(Vec::new());
#[tauri::command] fn win_report(win: String, text: String) { WIN_REPORT.lock().unwrap().push((win, text)); }
#[tauri::command] fn win_report_take(win: String) -> Option<String> {
    let mut r = WIN_REPORT.lock().unwrap(); let i = r.iter().position(|x| x.0 == win)?; Some(r.remove(i).1)
}

// ---- timbre cards: the picture of a timbre's own sound (its portrait, drawn by the window, kept as a PNG in the Studio
// home: `cards/<id>-<the timbre's hash>.png`, so an edited timbre gets a new card) ----
fn timbre_of(live: &Live, id: &str) -> Option<Timbre> {
    let s = live.project.lock().unwrap().scene.clone();
    s.timbres.iter().find(|t| t.id == id).cloned().or_else(|| live.lib().into_iter().find(|t| t.id == id))
}
fn card_path(t: &Timbre) -> PathBuf {
    // FNV-1a over the timbre's record: the same settings, the same card
    let h = serde_json::to_string(t).unwrap().bytes().fold(0xcbf29ce484222325u64, |h, b| (h ^ b as u64).wrapping_mul(0x100000001b3));
    let safe: String = t.id.chars().map(|c| if c.is_ascii_alphanumeric() || c == '.' || c == '-' { c } else { '_' }).collect();
    home().join("cards").join(format!("{safe}-{h:016x}.png"))
}
#[tauri::command(async)] fn timbre_portrait(live: tauri::State<'_, Live>, id: String) -> Result<hs_session::portrait::Portrait, String> {
    let t = timbre_of(&live, &id).ok_or_else(|| format!("no timbre «{id}»"))?;
    hs_session::portrait::portrait(&t, &live.lib())
}
#[tauri::command] fn timbre_card(live: tauri::State<Live>, id: String) -> Result<Option<Vec<u8>>, String> {
    let t = timbre_of(&live, &id).ok_or_else(|| format!("no timbre «{id}»"))?;
    Ok(std::fs::read(card_path(&t)).ok())
}
#[tauri::command] fn timbre_card_save(live: tauri::State<Live>, id: String, png: Vec<u8>) -> Result<String, String> {
    let t = timbre_of(&live, &id).ok_or_else(|| format!("no timbre «{id}»"))?;
    if png.len() > 4 << 20 || !png.starts_with(b"\x89PNG\r\n\x1a\n") { return Err("a card is a PNG picture under 4 MB".into()); }
    let f = card_path(&t); std::fs::create_dir_all(f.parent().unwrap()).map_err(|e| e.to_string())?;
    let tmp = f.with_extension("png.tmp");
    std::fs::write(&tmp, &png).and_then(|_| std::fs::rename(&tmp, &f)).map_err(|e| format!("could not write {}: {e}", f.display()))?;
    Ok(f.display().to_string())
}
/// Full's names of a mode field's cells lo..hi (the grid's degree labels, English where the tuning lists names).
#[tauri::command] fn mode_labels(field: hs_model::ModeField, lo: i64, hi: i64) -> Vec<String> {
    let f = hs_model::Field { mode: Some(field), ..Default::default() };
    match f.view() { Some(v) => (lo..=hi).map(|k| v.degree_label(k.rem_euclid(v.degrees()), "en")).collect(), None => vec![] }
}
/// A field for the picture: its layout; for bands the bands from the bottom with each finger's note name (Full's
/// degree labels; the register band named «register») and degree, the width k and the register band's count; for a line
/// its cells and their degrees. With a mode: each degree's cents above the tonic and the period (the picture spells
/// 12-note modes by theory from them, as Light).
#[derive(serde::Serialize)] struct FieldV { layout: &'static str, k: i64, bands: i64, reg_bands: i64, names: Vec<Vec<String>>, degs: Vec<Vec<i64>>,
    cells: Vec<String>, cell_degs: Vec<i64>, mode: Option<String>, key: i64, cents: Vec<f64>, period: f64 }
#[tauri::command] fn field_view(field: hs_model::Field) -> FieldV {
    let v = field.view(); let n = field.period_n();
    let name = |deg: i64| match &v { Some(v) => v.degree_label(deg.rem_euclid(n), "en"), None => format!("{}", deg.rem_euclid(n) + 1) };
    let (cents, period) = match &v { Some(v) => { let t = v.step_hz(0, 0); ((0..n).map(|d| 1200.0 * (v.step_hz(d, 0) / t).log2()).collect(), 1200.0 * (v.step_hz(n, 0) / t).log2()) }, None => (vec![], 0.0) };
    let (mode, key) = field.mode.as_ref().map(|m| (Some(m.id.clone()), m.key)).unwrap_or((None, 0));
    if field.layout == hs_model::Layout::Bands {
        let b = field.bands();
        let notes: Vec<Vec<i64>> = (0..b.bands).map(|band| if band < b.reg_bands { vec![] } else { (0..b.k).filter_map(|f| field.band_note(band, f)).map(|(d, _)| d).collect() }).collect();
        let names = notes.iter().enumerate().map(|(band, ds)| if (band as i64) < b.reg_bands { vec!["register".to_string()] } else { ds.iter().map(|&d| name(d)).collect() }).collect();
        FieldV { layout: "bands", k: b.k, bands: b.bands, reg_bands: b.reg_bands, names, degs: notes, cells: vec![], cell_degs: vec![], mode, key, cents, period }
    } else {
        let ks = field.lo as i64..=field.hi as i64;
        FieldV { layout: "line", k: 1, bands: 0, reg_bands: 0, names: vec![], degs: vec![], cells: ks.clone().map(name).collect(), cell_degs: ks.map(|k| k.rem_euclid(n.max(1))).collect(), mode, key, cents, period }
    }
}
/// Full's chord on step `step` of a mode field, for checks.
#[tauri::command] fn mode_chord_hz(field: hs_model::ModeField, chord: hs_model::FullChord, step: i64) -> Vec<f64> {
    hs_model::Field { mode: Some(field), ..Default::default() }.full_chord_hz(step as f64, &chord)
}
/// Step `step` of a mode field (Full's pitch law), for checks and drawing.
#[tauri::command] fn mode_hz(field: hs_model::ModeField, step: i64) -> Result<f64, String> {
    let f = hs_model::Field { mode: Some(field), ..Default::default() };
    f.view().map(|v| v.step_hz(step, 0)).ok_or_else(|| "no such mode".to_string())
}
#[derive(serde::Serialize)] struct HandsV { from: String, record: Option<hs_model::HandMap>, words: Vec<String>, values: Vec<f32> }
/// The assignments in force: the scene's own («scene»), else the basic ones («basic»), with their words.
#[tauri::command] fn hands_view(live: tauri::State<Live>) -> HandsV {
    let s = live.project.lock().unwrap().scene.clone(); let (from, words) = live.hands_from.lock().unwrap().clone();
    let record = s.hands.clone().or_else(|| {
        let m = live.map.lock().unwrap(); let set_n = live.play_set.load(Ordering::Relaxed) as u16;
        m.sets.iter().find(|x| x.1 == set_n).or(m.sets.first()).map(|x| { let ms: Vec<(&str, f32)> = s.macros.iter().filter(|x| !x.id.is_empty()).map(|x| (x.id.as_str(), x.value)).collect(); hs_model::hands::basic(&x.0, &ms, 440.0) })
    });
    HandsV { from, record, words, values: live.hands.lock().unwrap().as_ref().map(|r| r.values()).unwrap_or_default() }
}
/// HS_SELFTEST=1: the page measures itself, reports through `report`, and the program ends (sound muted).
#[tauri::command] fn selftest() -> bool { std::env::var("HS_SELFTEST").is_ok() }
#[tauri::command] fn report(app: tauri::AppHandle, text: String) { println!("{text}"); if std::env::var("HS_SELFTEST").is_ok() { app.exit(0); } }
#[derive(serde::Serialize)] struct Stat { load: f32, voices: usize, sr: u32, frames: usize, swaps: u32, progs: u32, songs: u32,
    playing: bool, beat: f64, bar: i64, in_bar: f64, bpm: f64, recording: String, take: usize, peak: f32,
    click: bool, testing: bool, taps: usize, rec_latency_ms: f64, out_latency_ms: f64, device: String }
#[tauri::command] fn stats(live: tauri::State<Live>) -> Stat {
    let beat = live.beat_now(); let t = live.time.lock().unwrap(); let (bar, in_bar, ..) = t.metre.bar_beat(beat); let bpm = t.clock.bpm(beat); drop(t);
    let (recording, take) = live.rec.lock().unwrap().as_ref().map(|r| (r.track.clone(), r.notes.len() + r.held.len())).unwrap_or_default();
    Stat { load: live.load.load(Ordering::Relaxed) as f32 / 10.0, voices: live.voices.load(Ordering::Relaxed), sr: live.sr, frames: live.frames.load(Ordering::Relaxed),
           swaps: live.swaps.load(Ordering::Relaxed), progs: live.progs.load(Ordering::Relaxed), songs: live.songs.load(Ordering::Relaxed),
           playing: live.playing.load(Ordering::Relaxed), beat, bar, in_bar, bpm, recording, take, peak: f32::from_bits(live.peak.load(Ordering::Relaxed)),
           click: live.click_on.load(Ordering::Relaxed), testing: live.testing.load(Ordering::Relaxed), taps: live.taps.lock().unwrap().len(),
           rec_latency_ms: (*live.rec_lat.lock().unwrap() * 1e4).round() / 10.0, out_latency_ms: live.out_lat.load(Ordering::Relaxed) as f64 / 1000.0, device: live.device.clone() }
}

// ---- the song: transport, a track, a take recorded from the keys, export ----

/// play / stop / seek (to `beat`). Stop writes the take being recorded (one step) and returns the view.
/// The loudest sample since the last call (every buffer counted: a 30 ms click is never missed between two looks).
#[tauri::command] fn peak_take(live: tauri::State<Live>) -> f32 { f32::from_bits(live.peak_hold.swap(0, Ordering::Relaxed)) }
#[tauri::command] fn transport(live: tauri::State<Live>, cmd: String, beat: Option<f64>) -> Result<View, String> {
    match cmd.as_str() {
        "play" => { if live.testing.load(Ordering::Relaxed) { return Err("the tap test is running: finish it first".into()); }
                    live.transport(Tr::Play); if let Some(r) = live.rec.lock().unwrap().as_mut() { r.w0 = live.now().1; } }
        "stop" => { live.transport(Tr::Stop);
                    // returns once the audio thread has stopped (at most 250 ms): what follows sees it stopped
                    let t = Instant::now(); while live.playing.load(Ordering::Relaxed) && t.elapsed().as_millis() < 250 { std::thread::sleep(std::time::Duration::from_millis(1)); }
                    if let Some(v) = live.finish_take()? { return Ok(v); } }
        "seek" => { let b = beat.ok_or("seek needs a beat")?.max(0.0); let t = live.time.lock().unwrap(); let f = t.clock.frame(b, t.sr); drop(t);
                    live.pos.store(f, Ordering::Relaxed); live.transport(Tr::Seek(f)); }
        _ => return Err(format!("«{cmd}»: play, stop or seek")),
    }
    let p = live.project.lock().unwrap(); Ok(live.view(&p, ""))
}
/// Record the keys into `track` (none: stop recording; the take so far is written). The keys then play that track's set.
#[tauri::command] fn rec_arm(live: tauri::State<Live>, track: Option<String>) -> Result<View, String> {
    let took = live.finish_take()?;
    let set = match &track {
        Some(id) => { let s = live.project.lock().unwrap().scene.clone();
            let t = s.song.as_ref().and_then(|g| g.track(id)).ok_or_else(|| format!("no track «{id}»"))?;
            let m = live.map.lock().unwrap(); m.sets.iter().find(|x| x.0 == t.set).map(|x| x.1).ok_or_else(|| format!("no layer set «{}»", t.set))? }
        None => 0,
    };
    live.play_set.store(set as u32, Ordering::Relaxed);
    { let s = live.project.lock().unwrap().scene.clone(); if s.hands.is_none() { live.hands_build(&s); } }
    let w0 = live.now().1; *live.rec.lock().unwrap() = track.map(|t| Rec { track: t, held: vec![], notes: vec![], w0 });
    if let Some(v) = took { return Ok(v); }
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
/// The click on every beat while the song plays (heard only here: never in an export).
#[tauri::command] fn click(live: tauri::State<Live>, on: bool) {
    live.click_on.store(on, Ordering::Relaxed); let _ = live.tx.lock().unwrap().try_send(Msg::Click(if on { CLICK_GAIN } else { 0.0 }));
}
#[derive(serde::Serialize)] struct LatencyV { ms: f64, spread_ms: f64, taps: usize, device: String }
/// The tap test: «start» (the song stops; a steady click alone), «stop» (measured from the taps; kept for this
/// output device when they were even), «cancel».
#[tauri::command] fn latency_test(live: tauri::State<Live>, cmd: String) -> Result<LatencyV, String> {
    let tx = |on| { let _ = live.tx.lock().unwrap().try_send(Msg::Tap(on)); };
    match cmd.as_str() {
        "start" => {
            if live.rec.lock().unwrap().is_some() && live.playing.load(Ordering::Relaxed) { return Err("a take is being recorded: stop it first".into()); }
            live.transport(Tr::Stop); live.taps.lock().unwrap().clear(); live.tpos.store(0, Ordering::Relaxed);
            live.testing.store(true, Ordering::Relaxed); tx(true);
            Ok(LatencyV { ms: 0.0, spread_ms: 0.0, taps: 0, device: live.device.clone() })
        }
        "stop" | "cancel" => {
            live.testing.store(false, Ordering::Relaxed); tx(false);
            let taps = std::mem::take(&mut *live.taps.lock().unwrap());
            if cmd == "cancel" { return Ok(LatencyV { ms: 0.0, spread_ms: 0.0, taps: taps.len(), device: live.device.clone() }); }
            let (d, sp) = hs_session::latency::measure(&taps)?;
            set_latency(&live, d);
            Ok(LatencyV { ms: (d * 1e4).round() / 10.0, spread_ms: (sp * 1e4).round() / 10.0, taps: taps.len(), device: live.device.clone() })
        }
        _ => Err(format!("«{cmd}»: start, stop or cancel")),
    }
}
/// A tap during the test: how far it lies from the nearest click (as the click was put into the output).
#[derive(serde::Serialize)] struct Tap { n: usize, ms: f64 }
#[tauri::command] fn latency_tap(live: tauri::State<Live>) -> Tap {
    if !live.testing.load(Ordering::Relaxed) { return Tap { n: 0, ms: 0.0 }; }
    let f = live.tpos.load(Ordering::Relaxed) + live.since(); let o = hs_session::latency::offset(f as f64 / live.sr as f64, 60.0 / TAP_BPM);
    let mut t = live.taps.lock().unwrap(); t.push(o); Tap { n: t.len(), ms: o * 1000.0 }
}
/// Set the recording delay by hand (ms, 0..500), kept for this output device.
#[tauri::command] fn latency_set(live: tauri::State<Live>, ms: f64) -> Result<f64, String> {
    if !(0.0..=500.0).contains(&ms) { return Err("a delay of 0 to 500 ms".into()); }
    set_latency(&live, ms / 1000.0); Ok(ms)
}
fn set_latency(live: &Live, s: f64) {
    *live.rec_lat.lock().unwrap() = s; let dev = live.device.clone();
    prefs_put(&live.home, |v| { if !v["latency"].is_object() { v["latency"] = json!({}); } v["latency"][&dev] = json!((s * 1e4).round() / 10.0); });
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
        let lang = { let l = self.lang.lock().unwrap().clone(); if l.is_empty() { "en".to_string() } else { l } };
        let library = self.lib.lock().unwrap().iter().map(|t| Item { id: t.id.clone(), name: t.name_in(&lang).into(), mine: t.id.starts_with("u.") }).collect();
        let scenes = hs_model::factory::scenes().into_iter().map(|s| Item { id: s.id.clone(), name: s.name_in(&lang).into(), mine: false }).collect();
        let mut projects: Vec<String> = std::fs::read_dir(self.home.join("projects")).map(|rd| rd.filter_map(|e| e.ok())
            .filter(|e| e.path().join("project.json").exists()).map(|e| e.file_name().to_string_lossy().into_owned()).collect()).unwrap_or_default();
        projects.sort();
        View { scene: serde_json::to_value(s).unwrap(), chains, kinds: fx::KINDS, passport: hs_model::passport::TIMBRE, routing: hs_model::passport::ROUTING, own: (hs_model::passport::OWN_FRAMES, hs_model::passport::OWN_HARMONICS),
               divisions: hs_model::passport::DIVISIONS, latency: self.lat.load(Ordering::Relaxed),
               library, scenes, chain_presets: read_chains(&self.home).into_iter().map(|c| Item { mine: c.id.starts_with("u."), name: c.name_in(&lang).into(), id: c.id }).collect(), project: p.dir.file_name().map(|n| n.to_string_lossy().into_owned()).unwrap_or_default(), projects,
               can_undo: p.can_undo(), can_redo: p.can_redo(), dir: p.dir.display().to_string(), notes: p.notes.clone(), how: how.into() }
    }
}

/// The Studio's languages (ENGINE-25).
const LANGS: [&str; 2] = ["en", "ru"];
/// The language in force ("" = not chosen: the window picks the system's and tells it here without keeping it).
#[tauri::command] fn lang(live: tauri::State<Live>) -> String { live.lang.lock().unwrap().clone() }
/// Set the language; `keep` = the person chose it (kept in studio.json for every window and the next start).
#[tauri::command] fn set_lang(live: tauri::State<Live>, lang: String, keep: bool) -> Result<String, String> {
    if !LANGS.contains(&lang.as_str()) { return Err(format!("«{lang}»: the languages are en and ru")); }
    *live.lang.lock().unwrap() = lang.clone();
    if keep { prefs_put(&live.home, |v| v["lang"] = json!(lang)); }
    Ok(lang)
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

/// The hand model's files (MediaPipe, the very copy Handsong's apps ship: `core/vendor/mediapipe/<version>/`, in the licence
/// register) served from inside this program as http://hsv.localhost/mediapipe/… — nothing comes from a network. Read from
/// HS_VENDOR, else `vendor/mediapipe` beside the program, else the repository this program was built from.
fn vendor_dir() -> PathBuf {
    if let Some(d) = std::env::var_os("HS_VENDOR") { return PathBuf::from(d); }
    if let Some(d) = std::env::current_exe().ok().and_then(|e| e.parent().map(|p| p.join("vendor").join("mediapipe"))).filter(|d| d.is_dir()) { return d; }
    Path::new(env!("CARGO_MANIFEST_DIR")).join("../../../core/vendor/mediapipe/0.10.35")
}
/// Handsong Light's fonts (Inter, Literata — OFL, in the licence register): HS_FONTS, else beside the program, else the repository's.
fn fonts_dir() -> PathBuf {
    if let Some(d) = std::env::var_os("HS_FONTS") { return PathBuf::from(d); }
    if let Some(d) = std::env::current_exe().ok().and_then(|e| e.parent().map(|p| p.join("fonts"))).filter(|d| d.is_dir()) { return d; }
    Path::new(env!("CARGO_MANIFEST_DIR")).join("../../../apps/light/fonts")
}
fn vendor_file(path: &str) -> tauri::http::Response<Vec<u8>> {
    let resp = |code: u16, kind: &str, body: Vec<u8>| tauri::http::Response::builder().status(code).header("Content-Type", kind)
        .header("Access-Control-Allow-Origin", "*").body(body).unwrap();
    let (dir, rel) = if let Some(r) = path.strip_prefix("/mediapipe/") { (vendor_dir(), r) }
        else if let Some(r) = path.strip_prefix("/fonts/") { (fonts_dir(), r) }
        else { return resp(404, "text/plain", b"not here".to_vec()) };
    // a plain relative name only: no way out of the folder
    if rel.is_empty() || rel.contains("..") || !rel.chars().all(|c| c.is_ascii_alphanumeric() || "._-/".contains(c)) { return resp(404, "text/plain", b"not here".to_vec()); }
    let kind = match rel.rsplit('.').next() { Some("mjs") | Some("js") => "text/javascript", Some("wasm") => "application/wasm", Some("woff2") => "font/woff2", _ => "application/octet-stream" };
    match std::fs::read(dir.join(rel)) { Ok(b) => resp(200, kind, b), Err(_) => resp(404, "text/plain", b"not found".to_vec()) }
}

fn main() {
    let (live, stream) = start_audio(std::env::var("HS_SELFTEST").is_ok());
    { let s = live.project.lock().unwrap().scene.clone(); live.hands_build(&s); }
    tauri::Builder::default().manage(live)
        .register_uri_scheme_protocol("hsv", |_ctx, req| vendor_file(req.uri().path()))
        .invoke_handler(tauri::generate_handler![ping, note_on, note_off, stats, selftest, report, project, preview, edit, change, move_fx, undo, redo, save,
                                                 slot_timbre, slot_add, slot_remove, timbre_save_as, chain_save_as, chain_insert, project_new, project_open, project_save_as,
                                                 transport, rec_arm, song_track_add, song_export, audio_import, midi_import, midi_export, click, latency_test, latency_tap, latency_set,
                                                 hands_frame, hands_view, peak_take, modes, mode_hz, mode_chords, mode_chord_hz, mode_labels, hand_targets, open_window, win_report, win_report_take, timbre_portrait, timbre_card, timbre_card_save, field_view, lang, set_lang])
        .run(tauri::generate_context!()).expect("the window could not start");
    drop(stream);
}
