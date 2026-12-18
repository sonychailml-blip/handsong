//! The engine as a WebAssembly module. A plain surface of numbers and pointers into the module's own memory:
//! the AudioWorklet writes a timbre's JSON into memory it got from `hs_alloc`, calls the setup functions once,
//! then `hs_process` every 128 frames and reads the two output buffers. No allocation while processing.
//! `hs_scene` builds the whole engine from a scene record (the same builder as the native programs; the factory timbres
//! are compiled in); the single-timbre calls stay for the bench.
use hs_engine::engine::LayerP;
use hs_engine::scene::MacroMap;
use hs_engine::{build_scene, fx, Engine, Event, EventKind};
use std::sync::Mutex;

pub struct Host { e: Engine, ev: Vec<Event>, l: Vec<f32>, r: Vec<f32>, sets: usize, macros: Vec<MacroMap> }
static ERROR: Mutex<String> = Mutex::new(String::new());

#[no_mangle] pub extern "C" fn hs_alloc(n: usize) -> *mut u8 { let mut v = Vec::<u8>::with_capacity(n.max(1)); let p = v.as_mut_ptr(); std::mem::forget(v); p }
/// # Safety: `p` came from `hs_alloc(n)`.
#[no_mangle] pub unsafe extern "C" fn hs_free(p: *mut u8, n: usize) { drop(Vec::from_raw_parts(p, 0, n.max(1))); }

#[no_mangle] pub extern "C" fn hs_new(sr: f32, max_frames: usize) -> *mut Host {
    Box::into_raw(Box::new(Host { e: Engine::new(sr), ev: Vec::with_capacity(1024), l: vec![0.0; max_frames], r: vec![0.0; max_frames], sets: 0, macros: vec![] }))
}
unsafe fn s<'a>(p: *const u8, n: usize) -> &'a str { std::str::from_utf8(std::slice::from_raw_parts(p, n)).unwrap_or("") }
/// An engine from a scene record (JSON at `p..p+n`); null when it can't be built — then `hs_error` says why.
/// # Safety: `p..p+n` readable.
#[no_mangle] pub unsafe extern "C" fn hs_scene(sr: f32, max_frames: usize, p: *const u8, n: usize) -> *mut Host {
    let built = hs_model::Scene::from_json(s(p, n)).map_err(|e| e.to_string()).and_then(|sc| build_scene(&sc, sr, &hs_model::factory::timbres()));
    match built {
        Ok(b) => Box::into_raw(Box::new(Host { sets: b.sets.len(), macros: b.macros, e: b.engine, ev: Vec::with_capacity(1024), l: vec![0.0; max_frames], r: vec![0.0; max_frames] })),
        Err(m) => { *ERROR.lock().unwrap() = m; std::ptr::null_mut() }
    }
}
/// The last error's UTF-8 text: its address; its length from `hs_error_len`.
#[no_mangle] pub extern "C" fn hs_error() -> *const u8 { ERROR.lock().unwrap().as_ptr() }
#[no_mangle] pub extern "C" fn hs_error_len() -> usize { ERROR.lock().unwrap().len() }
/// Layer sets in the scene (set numbers 0..count). # Safety: `h` from `hs_scene`.
#[no_mangle] pub unsafe extern "C" fn hs_sets(h: *mut Host) -> usize { (*h).sets }
/// Scene macro `i` to `value` 0..1 at `frame`. # Safety: `h` from `hs_scene`.
#[no_mangle] pub unsafe extern "C" fn hs_macro(h: *mut Host, frame: u32, i: usize, value: f32) {
    let h = &mut *h; if let Some(m) = h.macros.get(i) { m.events(value, frame, &mut h.ev); }
}
/// A timbre slot from a JSON record; returns the slot or −1.
/// # Safety: `h` from `hs_new`; `p..p+n` readable.
#[no_mangle] pub unsafe extern "C" fn hs_add_timbre(h: *mut Host, p: *const u8, n: usize, bus: usize) -> i32 {
    let h = &mut *h;
    match hs_model::Timbre::from_json(s(p, n)) { Ok(t) => h.e.add_timbre(&t, bus).map(|v| v as i32).unwrap_or(-1), Err(_) => -1 }
}
/// # Safety: as above.
#[no_mangle] pub unsafe extern "C" fn hs_slot_fx(h: *mut Host, slot: u16, p: *const u8, n: usize) -> i32 {
    let h = &mut *h; match fx::make(s(p, n), h.e.sr) { Some(f) => { h.e.push_slot_fx(slot, f); 0 } None => -1 }
}
/// A one-layer set. # Safety: `h` from `hs_new`.
#[no_mangle] pub unsafe extern "C" fn hs_add_set1(h: *mut Host, slot: u16, ratio: f64, gain: f32, pan: f32) -> i32 {
    (*h).e.add_layer_set(&[LayerP { slot, ratio, gain, pan }]).map(|v| v as i32).unwrap_or(-1)
}
/// # Safety: `h` from `hs_new`.
#[no_mangle] pub unsafe extern "C" fn hs_note_on(h: *mut Host, frame: u32, id: f64, set: u16, hz: f64, vel: f32) {
    let h = &mut *h; if h.ev.len() < h.ev.capacity() { h.ev.push(Event::at(frame, EventKind::NoteOn { id: id as u64, set, hz, vel })); }
}
/// # Safety: `h` from `hs_new`.
#[no_mangle] pub unsafe extern "C" fn hs_note_off(h: *mut Host, frame: u32, id: f64) {
    let h = &mut *h; if h.ev.len() < h.ev.capacity() { h.ev.push(Event::at(frame, EventKind::NoteOff { id: id as u64 })); }
}
/// Render `n` frames; the left buffer's address is returned, the right one follows at `hs_right`.
/// # Safety: `h` from `hs_new`; n ≤ max_frames.
#[no_mangle] pub unsafe extern "C" fn hs_process(h: *mut Host, n: usize) -> *const f32 {
    let h = &mut *h; let n = n.min(h.l.len());
    h.ev.sort_by_key(|e| e.frame);
    h.e.process(&h.ev, &mut h.l[..n], &mut h.r[..n]); h.ev.clear();
    h.l.as_ptr()
}
/// # Safety: `h` from `hs_new`.
#[no_mangle] pub unsafe extern "C" fn hs_right(h: *mut Host) -> *const f32 { (*h).r.as_ptr() }
/// # Safety: `h` from `hs_new`.
#[no_mangle] pub unsafe extern "C" fn hs_voices(h: *mut Host) -> usize { (*h).e.active_voices() }
