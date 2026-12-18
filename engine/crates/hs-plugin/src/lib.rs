//! The engine as a plugin instrument (a spike for E9): CLAP here, VST3 in `vst.rs`; one DLL exports both entry points.
//! CLAP: one stereo output, one note input (CLAP and MIDI dialects),
//! the founder's layer set (pad −1 octave, keys, pluck +1 octave, each with its own chain). Events are applied at
//! their exact sample. Per-note tuning (CLAP note expression) moves a note by any amount: microtonal by design.
//! The timbres are compiled into the plugin (it runs from the host's folder).
#![allow(clippy::missing_safety_doc)]
use clap_sys::{entry::*, events::*, ext::audio_ports::*, ext::note_ports::*, factory::plugin_factory::*, host::*, plugin::*,
               plugin_features::*, process::*, version::*};
use hs_engine::engine::LayerP;
use hs_engine::{fx, Engine, Event, EventKind};
use std::ffi::{c_char, c_void, CStr};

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

const TIMBRES: [&str; 3] = [include_str!("../../../factory/timbres/pad.warm.json"), include_str!("../../../factory/timbres/keys.soft.json"),
                            include_str!("../../../factory/timbres/pluck.glass.json")];

struct Plug { clap: clap_plugin, engine: Option<Engine>, set: u16, ev: Vec<Event>, ids: [i32; 16 * 128], tuning: [f64; 16 * 128] }

pub(crate) fn build(sr: f32) -> (Engine, u16) {
    let mut e = Engine::new(sr);
    let verb = e.add_bus(0, 1.0);
    let mut rv = fx::make("reverb", sr).unwrap(); rv.set_key("mix", 1.0); rv.set_key("decay", 3.0); e.buses[verb].chain.fx.push(rv);
    let lay = e.add_bus(0, 1.0); e.add_send(lay, verb, 0.3).unwrap();
    let t: Vec<hs_model::Timbre> = TIMBRES.iter().map(|j| hs_model::Timbre::from_json(j).unwrap()).collect();
    let pad = e.add_timbre(&t[0], lay).unwrap(); e.push_slot_fx(pad, fx::make("chorus", sr).unwrap());
    let keys = e.add_timbre(&t[1], lay).unwrap();
    let pl = e.add_timbre(&t[2], lay).unwrap();
    let mut d = fx::make("delay", sr).unwrap(); d.set_key("mix", 0.25); d.set_key("pingpong", 1.0); e.push_slot_fx(pl, d);
    let set = e.add_layer_set(&[LayerP { slot: pad, ratio: 0.5, gain: 0.4, pan: 0.0 }, LayerP { slot: keys, ratio: 1.0, gain: 0.35, pan: -0.2 },
                                LayerP { slot: pl, ratio: 2.0, gain: 0.25, pan: 0.25 }]).unwrap();
    (e, set)
}

unsafe fn me<'a>(p: *const clap_plugin) -> &'a mut Plug { &mut *((*p).plugin_data as *mut Plug) }
fn slot(ch: i16, key: i16) -> Option<usize> { if (0..16).contains(&ch) && (0..128).contains(&key) { Some(ch as usize * 128 + key as usize) } else { None } }
pub(crate) fn hz(key: i16, tune_semis: f64) -> f64 { 440.0 * ((key as f64 - 69.0 + tune_semis) / 12.0).exp2() }

unsafe extern "C" fn init(_: *const clap_plugin) -> bool { true }
unsafe extern "C" fn destroy(p: *const clap_plugin) { drop(Box::from_raw((*p).plugin_data as *mut Plug)); }
unsafe extern "C" fn activate(p: *const clap_plugin, sr: f64, _min: u32, _max: u32) -> bool {
    let m = me(p); let (e, set) = build(sr as f32); m.engine = Some(e); m.set = set; true
}
unsafe extern "C" fn deactivate(p: *const clap_plugin) { me(p).engine = None; }
unsafe extern "C" fn start_processing(_: *const clap_plugin) -> bool { hs_dsp::math::denormals_off(); true }
unsafe extern "C" fn stop_processing(_: *const clap_plugin) {}
unsafe extern "C" fn reset(p: *const clap_plugin) { if let Some(e) = me(p).engine.as_mut() { e.process(&[Event::at(0, EventKind::Panic)], &mut [], &mut []); } }

unsafe extern "C" fn process(p: *const clap_plugin, pr: *const clap_process) -> clap_process_status {
    let m = me(p); let pr = &*pr; let n = pr.frames_count as usize;
    if m.engine.is_none() || pr.audio_outputs_count < 1 { return CLAP_PROCESS_ERROR; }
    m.ev.clear();
    let inev = &*pr.in_events;
    let count = inev.size.map(|f| f(inev)).unwrap_or(0);
    for i in 0..count {
        let h = inev.get.unwrap()(inev, i); if h.is_null() || (*h).space_id != CLAP_CORE_EVENT_SPACE_ID { continue; }
        let t = (*h).time.min(pr.frames_count.saturating_sub(1));
        let push = |m: &mut Plug, k: EventKind| { if m.ev.len() < m.ev.capacity() { m.ev.push(Event::at(t, k)); } };
        match (*h).type_ {
            CLAP_EVENT_NOTE_ON | CLAP_EVENT_NOTE_OFF | CLAP_EVENT_NOTE_CHOKE => {
                let ne = &*(h as *const clap_event_note);
                let Some(s) = slot(ne.channel, ne.key) else { continue };
                if (*h).type_ == CLAP_EVENT_NOTE_ON {
                    m.ids[s] = ne.note_id; m.tuning[s] = 0.0;
                    let set = m.set; push(m, EventKind::NoteOn { id: s as u64, set, hz: hz(ne.key, 0.0), vel: ne.velocity as f32 });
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
                let Some(s) = slot(ch, md.data[1] as i16) else { continue };
                if st == 0x90 && md.data[2] > 0 { let set = m.set; push(m, EventKind::NoteOn { id: s as u64, set, hz: hz(md.data[1] as i16, 0.0), vel: md.data[2] as f32 / 127.0 }); }
                else if st == 0x80 || st == 0x90 { push(m, EventKind::NoteOff { id: s as u64 }); }
                else if st == 0xB0 && md.data[1] == 1 { for tm in 0..3 { push(m, EventKind::Macro { timbre: tm, index: 0, value: md.data[2] as f32 / 127.0 }); } }
            }
            _ => {}
        }
    }
    let out = &*pr.audio_outputs;
    if out.channel_count < 1 || out.data32.is_null() { return CLAP_PROCESS_ERROR; }
    let l = std::slice::from_raw_parts_mut(*out.data32, n);
    let r = if out.channel_count > 1 { std::slice::from_raw_parts_mut(*out.data32.add(1), n) } else { &mut [] };
    m.ev.sort_by_key(|e| e.frame); // the host sends them ordered; keep the engine's contract anyway
    let e = m.engine.as_mut().unwrap();
    if r.is_empty() { let mut tmp = [0f32; 0]; e.process(&m.ev, l, &mut tmp[..]); } else { e.process(&m.ev, l, r); }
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

struct Ext<T>(T);
unsafe impl<T> Sync for Ext<T> {}
static AUDIO_PORTS: Ext<clap_plugin_audio_ports> = Ext(clap_plugin_audio_ports { count: Some(ap_count), get: Some(ap_get) });
static NOTE_PORTS: Ext<clap_plugin_note_ports> = Ext(clap_plugin_note_ports { count: Some(np_count), get: Some(np_get) });
unsafe extern "C" fn get_extension(_: *const clap_plugin, id: *const c_char) -> *const c_void {
    let id = CStr::from_ptr(id);
    if id == CLAP_EXT_AUDIO_PORTS { &AUDIO_PORTS.0 as *const _ as *const c_void }
    else if id == CLAP_EXT_NOTE_PORTS { &NOTE_PORTS.0 as *const _ as *const c_void }
    else { std::ptr::null() }
}
unsafe extern "C" fn on_main_thread(_: *const clap_plugin) {}

unsafe extern "C" fn f_count(_: *const clap_plugin_factory) -> u32 { 1 }
unsafe extern "C" fn f_desc(_: *const clap_plugin_factory, i: u32) -> *const clap_plugin_descriptor { if i == 0 { &DESC.0 } else { std::ptr::null() } }
unsafe extern "C" fn f_create(_: *const clap_plugin_factory, _host: *const clap_host, id: *const c_char) -> *const clap_plugin {
    if id.is_null() || CStr::from_ptr(id) != ID { return std::ptr::null(); }
    let b = Box::into_raw(Box::new(Plug {
        clap: clap_plugin { desc: &DESC.0, plugin_data: std::ptr::null_mut(), init: Some(init), destroy: Some(destroy), activate: Some(activate),
            deactivate: Some(deactivate), start_processing: Some(start_processing), stop_processing: Some(stop_processing), reset: Some(reset),
            process: Some(process), get_extension: Some(get_extension), on_main_thread: Some(on_main_thread) },
        engine: None, set: 0, ev: Vec::with_capacity(4096), ids: [-1; 16 * 128], tuning: [0.0; 16 * 128],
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
