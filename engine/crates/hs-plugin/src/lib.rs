//! The engine as a plugin instrument (a spike for E9): CLAP here, VST3 in `vst.rs`; one DLL exports both entry points.
//! CLAP: one stereo output, one note input (CLAP and MIDI dialects), eight automatable macro parameters, state saved
//! with the project (`shared.rs`). It plays a scene (default scene.three-octaves: pad −1 octave, keys, pluck +1 octave,
//! each with its own chain); MIDI channel N plays the scene's layer set N. Events are applied at their exact sample.
//! Per-note tuning (CLAP note expression) moves a note by any amount: microtonal by design.
//! The factory records are compiled into the plugin (it runs from the host's folder).
#![allow(clippy::missing_safety_doc)]
use clap_sys::{entry::*, events::*, ext::audio_ports::*, ext::latency::*, ext::note_ports::*, ext::params::*, ext::state::*, factory::plugin_factory::*, host::*, id::*,
               plugin::*, plugin_features::*, process::*, stream::*, version::*};
use shared::{Audio, Shared, N_PARAMS};
use hs_engine::{Event, EventKind};
use std::ffi::{c_char, c_void, CStr};

mod shared;
mod vst;

const ID: &CStr = c"app.handsong.engine.test";

struct Desc(clap_plugin_descriptor);
unsafe impl Sync for Desc {}
struct Feats([*const c_char; 4]);
unsafe impl Sync for Feats {}
static FEATURES: Feats = Feats([CLAP_PLUGIN_FEATURE_INSTRUMENT.as_ptr(), CLAP_PLUGIN_FEATURE_SYNTHESIZER.as_ptr(), CLAP_PLUGIN_FEATURE_STEREO.as_ptr(), std::ptr::null()]);
static DESC: Desc = Desc(clap_plugin_descriptor {
    clap_version: CLAP_VERSION, id: ID.as_ptr(), name: c"Handsong Engine (test)".as_ptr(), vendor: c"Handsong".as_ptr(),
    url: c"https://handsong.app".as_ptr(), manual_url: c"".as_ptr(), support_url: c"".as_ptr(), version: c"0.1.0".as_ptr(),
    description: c"The new Handsong engine: three timbres on one key, each in its own octave.".as_ptr(), features: FEATURES.0.as_ptr(),
});

struct Plug { clap: clap_plugin, host: *const clap_host, sh: Shared, au: Audio, sr: Option<f32>, ids: [i32; 16 * 128], tuning: [f64; 16 * 128] }

unsafe fn me<'a>(p: *const clap_plugin) -> &'a mut Plug { &mut *((*p).plugin_data as *mut Plug) }
fn slot(ch: i16, key: i16) -> Option<usize> { if (0..16).contains(&ch) && (0..128).contains(&key) { Some(ch as usize * 128 + key as usize) } else { None } }
pub(crate) fn hz(key: i16, tune_semis: f64) -> f64 { 440.0 * ((key as f64 - 69.0 + tune_semis) / 12.0).exp2() }

unsafe extern "C" fn init(_: *const clap_plugin) -> bool { true }
unsafe extern "C" fn destroy(p: *const clap_plugin) { drop(Box::from_raw((*p).plugin_data as *mut Plug)); }
unsafe extern "C" fn activate(p: *const clap_plugin, sr: f64, _min: u32, _max: u32) -> bool {
    let m = me(p); m.sh.empty_trash();
    match m.sh.build(sr as f32) { Ok(b) => { m.au.built = Some(b); m.sr = Some(sr as f32); true } Err(_) => false }
}
unsafe extern "C" fn deactivate(p: *const clap_plugin) { let m = me(p); m.au.built = None; m.sr = None; m.sh.empty_trash(); }
unsafe extern "C" fn start_processing(_: *const clap_plugin) -> bool { hs_dsp::math::denormals_off(); true }
unsafe extern "C" fn stop_processing(_: *const clap_plugin) {}
unsafe extern "C" fn reset(p: *const clap_plugin) { if let Some(b) = me(p).au.built.as_mut() { b.engine.process(&[Event::at(0, EventKind::Panic)], &mut [], &mut []); } }

/// Parameter changes from the host: stored and applied at their frame (`frames` = 0 when called from flush).
unsafe fn read_events(m: &mut Plug, inev: &clap_input_events, frames: u32) {
    let count = inev.size.map(|f| f(inev)).unwrap_or(0);
    for i in 0..count {
        let h = inev.get.unwrap()(inev, i); if h.is_null() || (*h).space_id != CLAP_CORE_EVENT_SPACE_ID { continue; }
        let t = (*h).time.min(frames.saturating_sub(1));
        let push = |m: &mut Plug, k: EventKind| { if m.au.ev.len() < m.au.ev.capacity() { m.au.ev.push(Event::at(t, k)); } };
        match (*h).type_ {
            CLAP_EVENT_PARAM_VALUE => {
                let pv = &*(h as *const clap_event_param_value);
                if (pv.param_id as usize) < N_PARAMS { let Plug { sh, au, .. } = m; au.param(sh, pv.param_id as usize, pv.value as f32, t); }
            }
            CLAP_EVENT_NOTE_ON | CLAP_EVENT_NOTE_OFF | CLAP_EVENT_NOTE_CHOKE => {
                let ne = &*(h as *const clap_event_note);
                let Some(s) = slot(ne.channel, ne.key) else { continue };
                if (*h).type_ == CLAP_EVENT_NOTE_ON {
                    m.ids[s] = ne.note_id; m.tuning[s] = 0.0;
                    let set = m.au.set_for(ne.channel); push(m, EventKind::NoteOn { id: s as u64, set, hz: hz(ne.key, 0.0), vel: ne.velocity as f32 });
                } else { push(m, EventKind::NoteOff { id: s as u64 }); }
            }
            CLAP_EVENT_NOTE_EXPRESSION => {
                let x = &*(h as *const clap_event_note_expression);
                // by key and channel, or by the host's note id
                let s = slot(x.channel, x.key).or_else(|| if x.note_id >= 0 { m.ids.iter().position(|&v| v == x.note_id) } else { None });
                let Some(s) = s else { continue };
                match x.expression_id {
                    CLAP_NOTE_EXPRESSION_TUNING => { m.tuning[s] = x.value; let key = (s % 128) as i16; push(m, EventKind::NoteHz { id: s as u64, hz: hz(key, x.value) }); }
                    CLAP_NOTE_EXPRESSION_PRESSURE => push(m, EventKind::NoteExpr { id: s as u64, dim: 3, value: x.value as f32 }),
                    CLAP_NOTE_EXPRESSION_BRIGHTNESS => push(m, EventKind::NoteExpr { id: s as u64, dim: 1, value: x.value as f32 }),
                    CLAP_NOTE_EXPRESSION_EXPRESSION => push(m, EventKind::NoteExpr { id: s as u64, dim: 0, value: x.value as f32 }),
                    _ => {}
                }
            }
            CLAP_EVENT_MIDI => {
                let md = &*(h as *const clap_event_midi); let (st, ch) = (md.data[0] & 0xF0, (md.data[0] & 0x0F) as i16);
                if st == 0xB0 && md.data[1] == 1 { let Plug { sh, au, .. } = m; au.param(sh, 0, md.data[2] as f32 / 127.0, t); continue; } // mod wheel → macro 1
                let Some(s) = slot(ch, md.data[1] as i16) else { continue };
                if st == 0x90 && md.data[2] > 0 { let set = m.au.set_for(ch); push(m, EventKind::NoteOn { id: s as u64, set, hz: hz(md.data[1] as i16, 0.0), vel: md.data[2] as f32 / 127.0 }); }
                else if st == 0x80 || st == 0x90 { push(m, EventKind::NoteOff { id: s as u64 }); }
            }
            _ => {}
        }
    }
}

unsafe extern "C" fn process(p: *const clap_plugin, pr: *const clap_process) -> clap_process_status {
    let m = me(p); let pr = &*pr; let n = pr.frames_count as usize;
    { let Plug { sh, au, .. } = &mut *m; au.take_pending(sh); }
    if m.au.built.is_none() || pr.audio_outputs_count < 1 { return CLAP_PROCESS_ERROR; }
    m.au.ev.clear();
    read_events(m, &*pr.in_events, pr.frames_count);
    let tempo = if pr.transport.is_null() || (*pr.transport).flags & CLAP_TRANSPORT_HAS_TEMPO == 0 { None } else { Some((*pr.transport).tempo) };
    m.au.host_tempo(tempo);
    let out = &*pr.audio_outputs;
    if out.channel_count < 1 || out.data32.is_null() { return CLAP_PROCESS_ERROR; }
    let l = std::slice::from_raw_parts_mut(*out.data32, n);
    let r = if out.channel_count > 1 { std::slice::from_raw_parts_mut(*out.data32.add(1), n) } else { &mut [] };
    let au = &mut m.au; au.ev.sort_by_key(|e| e.frame); // the host sends them ordered; keep the engine's contract anyway
    let e = &mut au.built.as_mut().unwrap().engine;
    if r.is_empty() { let mut tmp = [0f32; 0]; e.process(&au.ev, l, &mut tmp[..]); } else { e.process(&au.ev, l, r); }
    CLAP_PROCESS_CONTINUE
}

unsafe extern "C" fn ap_count(_: *const clap_plugin, is_input: bool) -> u32 { if is_input { 0 } else { 1 } }
unsafe extern "C" fn ap_get(_: *const clap_plugin, index: u32, is_input: bool, info: *mut clap_audio_port_info) -> bool {
    if is_input || index != 0 { return false; }
    let i = &mut *info; i.id = 0; write_name(&mut i.name, "Output"); i.flags = CLAP_AUDIO_PORT_IS_MAIN; i.channel_count = 2;
    i.port_type = CLAP_PORT_STEREO.as_ptr(); i.in_place_pair = u32::MAX; true
}
unsafe extern "C" fn np_count(_: *const clap_plugin, is_input: bool) -> u32 { if is_input { 1 } else { 0 } }
unsafe extern "C" fn np_get(_: *const clap_plugin, index: u32, is_input: bool, info: *mut clap_note_port_info) -> bool {
    if !is_input || index != 0 { return false; }
    let i = &mut *info; i.id = 0; i.supported_dialects = CLAP_NOTE_DIALECT_CLAP | CLAP_NOTE_DIALECT_MIDI; i.preferred_dialect = CLAP_NOTE_DIALECT_CLAP;
    write_name(&mut i.name, "Notes"); true
}
fn write_name(dst: &mut [c_char], s: &str) { let n = dst.len() - 1; dst.fill(0); for (d, b) in dst.iter_mut().zip(s.bytes().take(n)) { *d = b as c_char; } }

unsafe extern "C" fn pa_count(_: *const clap_plugin) -> u32 { N_PARAMS as u32 }
unsafe extern "C" fn pa_info(p: *const clap_plugin, i: u32, info: *mut clap_param_info) -> bool {
    if i as usize >= N_PARAMS { return false; }
    let m = me(p); let o = &mut *info;
    o.id = i; o.flags = CLAP_PARAM_IS_AUTOMATABLE; o.cookie = std::ptr::null_mut(); write_name(&mut o.name, &m.sh.name(i as usize)); write_name(&mut o.module, "Macros");
    o.min_value = 0.0; o.max_value = 1.0; o.default_value = m.sh.default_of(i as usize) as f64; true
}
unsafe extern "C" fn pa_value(p: *const clap_plugin, id: clap_id, out: *mut f64) -> bool { if id as usize >= N_PARAMS { return false; } *out = me(p).sh.value(id as usize) as f64; true }
unsafe extern "C" fn pa_to_text(_: *const clap_plugin, id: clap_id, v: f64, buf: *mut c_char, cap: u32) -> bool {
    if id as usize >= N_PARAMS || cap < 2 { return false; }
    write_name(std::slice::from_raw_parts_mut(buf, cap as usize), &format!("{:.0} %", v * 100.0)); true
}
unsafe extern "C" fn pa_from_text(_: *const clap_plugin, id: clap_id, t: *const c_char, out: *mut f64) -> bool {
    if id as usize >= N_PARAMS { return false; }
    match CStr::from_ptr(t).to_string_lossy().trim().trim_end_matches('%').trim().parse::<f64>() { Ok(v) => { *out = (v / 100.0).clamp(0.0, 1.0); true } Err(_) => false }
}
unsafe extern "C" fn pa_flush(p: *const clap_plugin, inev: *const clap_input_events, _out: *const clap_output_events) {
    let m = me(p); m.au.ev.clear(); read_events(m, &*inev, 1);
    if let Some(b) = m.au.built.as_mut() { b.engine.process(&m.au.ev, &mut [], &mut []); } // inactive: the values are kept for activate
    m.au.ev.clear();
}

unsafe extern "C" fn st_save(p: *const clap_plugin, os: *const clap_ostream) -> bool {
    let bytes = me(p).sh.save(); let mut at = 0;
    while at < bytes.len() {
        let w = ((*os).write.unwrap())(os, bytes[at..].as_ptr() as *const c_void, (bytes.len() - at) as u64);
        if w <= 0 { return false; } at += w as usize;
    }
    true
}
unsafe extern "C" fn st_load(p: *const clap_plugin, is: *const clap_istream) -> bool {
    let m = me(p); let mut bytes = vec![]; let mut buf = [0u8; 8192];
    loop {
        let r = ((*is).read.unwrap())(is, buf.as_mut_ptr() as *mut c_void, buf.len() as u64);
        if r < 0 { return false; } if r == 0 { break; } bytes.extend_from_slice(&buf[..r as usize]);
        if bytes.len() > 64 << 20 { return false; }
    }
    let lat0 = m.sh.latency();
    if m.sh.load(&bytes, m.sr).is_err() { return false; }
    // a new delay: while active the host restarts the plugin (it may change only when inactive), else it is told
    if m.sh.latency() != lat0 && !m.host.is_null() {
        if m.sr.is_some() { if let Some(rr) = (*m.host).request_restart { rr(m.host); } }
        else if let Some(ge) = (*m.host).get_extension {
            let hl = ge(m.host, CLAP_EXT_LATENCY.as_ptr()) as *const clap_host_latency;
            if !hl.is_null() { if let Some(c) = (*hl).changed { c(m.host); } }
        }
    }
    // names may have changed with the scene; the host asks again
    if !m.host.is_null() {
        if let Some(ge) = (*m.host).get_extension {
            let hp = ge(m.host, CLAP_EXT_PARAMS.as_ptr()) as *const clap_host_params;
            if !hp.is_null() { if let Some(rs) = (*hp).rescan { rs(m.host, if m.sr.is_some() { CLAP_PARAM_RESCAN_VALUES | CLAP_PARAM_RESCAN_TEXT } else { CLAP_PARAM_RESCAN_ALL }); } }
        }
        if let Some(rc) = (*m.host).request_callback { rc(m.host); } // the old engine is freed on the main thread
    }
    true
}

struct Ext<T>(T);
unsafe impl<T> Sync for Ext<T> {}
static AUDIO_PORTS: Ext<clap_plugin_audio_ports> = Ext(clap_plugin_audio_ports { count: Some(ap_count), get: Some(ap_get) });
static NOTE_PORTS: Ext<clap_plugin_note_ports> = Ext(clap_plugin_note_ports { count: Some(np_count), get: Some(np_get) });
static PARAMS: Ext<clap_plugin_params> = Ext(clap_plugin_params { count: Some(pa_count), get_info: Some(pa_info), get_value: Some(pa_value),
    value_to_text: Some(pa_to_text), text_to_value: Some(pa_from_text), flush: Some(pa_flush) });
static STATE: Ext<clap_plugin_state> = Ext(clap_plugin_state { save: Some(st_save), load: Some(st_load) });
unsafe extern "C" fn lat_get(p: *const clap_plugin) -> u32 { me(p).sh.latency() }
static LATENCY: Ext<clap_plugin_latency> = Ext(clap_plugin_latency { get: Some(lat_get) });
unsafe extern "C" fn get_extension(_: *const clap_plugin, id: *const c_char) -> *const c_void {
    let id = CStr::from_ptr(id);
    if id == CLAP_EXT_AUDIO_PORTS { &AUDIO_PORTS.0 as *const _ as *const c_void }
    else if id == CLAP_EXT_NOTE_PORTS { &NOTE_PORTS.0 as *const _ as *const c_void }
    else if id == CLAP_EXT_PARAMS { &PARAMS.0 as *const _ as *const c_void }
    else if id == CLAP_EXT_STATE { &STATE.0 as *const _ as *const c_void }
    else if id == CLAP_EXT_LATENCY { &LATENCY.0 as *const _ as *const c_void }
    else { std::ptr::null() }
}
unsafe extern "C" fn on_main_thread(p: *const clap_plugin) { me(p).sh.empty_trash(); }

unsafe extern "C" fn f_count(_: *const clap_plugin_factory) -> u32 { 1 }
unsafe extern "C" fn f_desc(_: *const clap_plugin_factory, i: u32) -> *const clap_plugin_descriptor { if i == 0 { &DESC.0 } else { std::ptr::null() } }
unsafe extern "C" fn f_create(_: *const clap_plugin_factory, host: *const clap_host, id: *const c_char) -> *const clap_plugin {
    if id.is_null() || CStr::from_ptr(id) != ID { return std::ptr::null(); }
    let b = Box::into_raw(Box::new(Plug {
        clap: clap_plugin { desc: &DESC.0, plugin_data: std::ptr::null_mut(), init: Some(init), destroy: Some(destroy), activate: Some(activate),
            deactivate: Some(deactivate), start_processing: Some(start_processing), stop_processing: Some(stop_processing), reset: Some(reset),
            process: Some(process), get_extension: Some(get_extension), on_main_thread: Some(on_main_thread) },
        host, sh: Shared::new(), au: Audio::new(), sr: None, ids: [-1; 16 * 128], tuning: [0.0; 16 * 128],
    }));
    (*b).clap.plugin_data = b as *mut c_void;
    &(*b).clap
}
static FACTORY: Ext<clap_plugin_factory> = Ext(clap_plugin_factory { get_plugin_count: Some(f_count), get_plugin_descriptor: Some(f_desc), create_plugin: Some(f_create) });

unsafe extern "C" fn e_init(_: *const c_char) -> bool { true }
unsafe extern "C" fn e_deinit() {}
unsafe extern "C" fn e_factory(id: *const c_char) -> *const c_void {
    if !id.is_null() && CStr::from_ptr(id) == CLAP_PLUGIN_FACTORY_ID { &FACTORY.0 as *const _ as *const c_void } else { std::ptr::null() }
}
#[no_mangle]
#[allow(non_upper_case_globals)]
pub static clap_entry: clap_plugin_entry = clap_plugin_entry { clap_version: CLAP_VERSION, init: Some(e_init), deinit: Some(e_deinit), get_factory: Some(e_factory) };
