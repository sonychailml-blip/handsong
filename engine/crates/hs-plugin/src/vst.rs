//! The engine as a VST3 instrument (the format Ableton Live loads). Written on the `vst3` crate's bindings
//! (MIT/Apache, generated from Steinberg's MIT-licensed SDK headers). One event input, one stereo output; the same
//! scene, macros and state as the CLAP plugin (`shared.rs`); notes at their exact sample; VST3's per-note tuning
//! (cents) moves a note freely. The controller keeps its own copy of the parameters (VST3 keeps them apart).
#![allow(non_snake_case, non_upper_case_globals)]
use crate::hz;
use crate::shared::{Audio, Shared, N_PARAMS};
use hs_engine::{Event, EventKind};
use std::cell::UnsafeCell;
use std::sync::atomic::{AtomicU32, Ordering};
use std::ffi::{c_char, c_void};
use std::{ptr, slice};
use vst3::{uid, Class, ComRef, ComWrapper, Steinberg::Vst::*, Steinberg::*};

fn cstr_into(src: &str, dst: &mut [c_char]) { let n = dst.len() - 1; dst.fill(0); for (d, b) in dst.iter_mut().zip(src.bytes().take(n)) { *d = b as c_char; } }
fn wstr_into(src: &str, dst: &mut [TChar]) { let n = dst.len() - 1; dst.fill(0); for (d, u) in dst.iter_mut().zip(src.encode_utf16().take(n)) { *d = u as TChar; } }

const NAME: &str = "Handsong Engine (test)";

/// Every byte of a host stream.
unsafe fn read_all(st: *mut IBStream) -> Option<Vec<u8>> {
    let st = ComRef::from_raw(st)?; let mut out = vec![]; let mut buf = [0u8; 8192];
    loop {
        let mut got = 0i32;
        if st.read(buf.as_mut_ptr() as *mut c_void, buf.len() as i32, &mut got) != kResultOk { return if out.is_empty() { None } else { Some(out) }; }
        if got <= 0 { return Some(out); }
        out.extend_from_slice(&buf[..got as usize]);
        if out.len() > 64 << 20 { return None; }
    }
}
unsafe fn write_all(st: *mut IBStream, bytes: &[u8]) -> tresult {
    let Some(st) = ComRef::from_raw(st) else { return kInvalidArgument };
    let mut at = 0;
    while at < bytes.len() {
        let mut w = 0i32;
        if st.write(bytes[at..].as_ptr() as *mut c_void, (bytes.len() - at) as i32, &mut w) != kResultOk || w <= 0 { return kResultFalse; }
        at += w as usize;
    }
    kResultOk
}

/// Audio-thread state. The host never calls `process` at the same time as `setActive`/`setupProcessing` (VST3 rule).
struct Inner { au: Audio, sr: f64 }
struct Processor { s: UnsafeCell<Inner>, sh: Shared, active: AtomicU32 } // active: the rate's bits while active, else 0
impl Class for Processor { type Interfaces = (IComponent, IAudioProcessor, IProcessContextRequirements); }
impl Processor {
    const CID: TUID = uid(0x48534E47, 0x454E4731, 0x9A3C51D2, 0x7B04E611);
    fn new() -> Self { Processor { s: UnsafeCell::new(Inner { au: Audio::new(), sr: 48000.0 }), sh: Shared::new(), active: AtomicU32::new(0) } }
    #[allow(clippy::mut_from_ref)]
    unsafe fn s(&self) -> &mut Inner { &mut *self.s.get() }
}

impl IPluginBaseTrait for Processor {
    unsafe fn initialize(&self, _: *mut FUnknown) -> tresult { kResultOk }
    unsafe fn terminate(&self) -> tresult { self.s().au.built = None; self.sh.empty_trash(); kResultOk }
}

impl IComponentTrait for Processor {
    unsafe fn getControllerClassId(&self, cid: *mut TUID) -> tresult { *cid = Controller::CID; kResultOk }
    unsafe fn setIoMode(&self, _: IoMode) -> tresult { kResultOk }
    unsafe fn getBusCount(&self, media: MediaType, dir: BusDirection) -> i32 {
        match (media as MediaTypes, dir as BusDirections) {
            (MediaTypes_::kAudio, BusDirections_::kOutput) | (MediaTypes_::kEvent, BusDirections_::kInput) => 1,
            _ => 0,
        }
    }
    unsafe fn getBusInfo(&self, media: MediaType, dir: BusDirection, index: i32, bus: *mut BusInfo) -> tresult {
        if index != 0 { return kInvalidArgument; }
        let b = &mut *bus;
        match (media as MediaTypes, dir as BusDirections) {
            (MediaTypes_::kAudio, BusDirections_::kOutput) => { b.channelCount = 2; wstr_into("Output", &mut b.name); }
            (MediaTypes_::kEvent, BusDirections_::kInput) => { b.channelCount = 16; wstr_into("Notes", &mut b.name); }
            _ => return kInvalidArgument,
        }
        b.mediaType = media; b.direction = dir; b.busType = BusTypes_::kMain as BusType; b.flags = BusInfo_::BusFlags_::kDefaultActive as u32;
        kResultOk
    }
    unsafe fn getRoutingInfo(&self, _: *mut RoutingInfo, _: *mut RoutingInfo) -> tresult { kNotImplemented }
    unsafe fn activateBus(&self, _: MediaType, _: BusDirection, _: i32, _: TBool) -> tresult { kResultOk }
    unsafe fn setActive(&self, state: TBool) -> tresult {
        let s = self.s();
        self.sh.empty_trash();
        if state != 0 {
            match self.sh.build(s.sr as f32) { Ok(b) => s.au.built = Some(b), Err(_) => return kResultFalse }
            self.active.store((s.sr as f32).to_bits(), Ordering::Relaxed);
        } else { s.au.built = None; self.active.store(0, Ordering::Relaxed); }
        kResultOk
    }
    unsafe fn setState(&self, st: *mut IBStream) -> tresult {
        let Some(bytes) = read_all(st) else { return kResultFalse };
        let a = self.active.load(Ordering::Relaxed);
        if self.sh.load(&bytes, if a == 0 { None } else { Some(f32::from_bits(a)) }).is_err() { return kResultFalse; }
        kResultOk
    }
    unsafe fn getState(&self, st: *mut IBStream) -> tresult { write_all(st, &self.sh.save()) }
}

impl IAudioProcessorTrait for Processor {
    unsafe fn setBusArrangements(&self, _ins: *mut SpeakerArrangement, num_ins: i32, outs: *mut SpeakerArrangement, num_outs: i32) -> tresult {
        if num_ins == 0 && num_outs == 1 && *outs == SpeakerArr::kStereo { kResultTrue } else { kResultFalse }
    }
    unsafe fn getBusArrangement(&self, dir: BusDirection, index: i32, arr: *mut SpeakerArrangement) -> tresult {
        if dir as BusDirections == BusDirections_::kOutput && index == 0 { *arr = SpeakerArr::kStereo; kResultOk } else { kInvalidArgument }
    }
    unsafe fn canProcessSampleSize(&self, size: i32) -> tresult {
        if size as SymbolicSampleSizes == SymbolicSampleSizes_::kSample32 { kResultOk } else { kResultFalse }
    }
    unsafe fn getLatencySamples(&self) -> u32 { self.sh.latency() }
    unsafe fn setupProcessing(&self, setup: *mut ProcessSetup) -> tresult { self.s().sr = (*setup).sampleRate; kResultOk }
    unsafe fn setProcessing(&self, state: TBool) -> tresult { if state != 0 { hs_dsp::math::denormals_off(); } kResultOk }
    unsafe fn process(&self, data: *mut ProcessData) -> tresult {
        let d = &*data; let s = self.s(); let n = d.numSamples.max(0) as usize;
        s.au.take_pending(&self.sh);
        s.au.ev.clear();
        if let Some(ch) = ComRef::from_raw(d.inputParameterChanges) {
            for i in 0..ch.getParameterCount() {
                let Some(q) = ComRef::from_raw(ch.getParameterData(i)) else { continue };
                let id = q.getParameterId() as usize; if id >= N_PARAMS { continue; }
                for k in 0..q.getPointCount() {
                    let (mut off, mut v) = (0i32, 0f64);
                    if q.getPoint(k, &mut off, &mut v) == kResultOk { s.au.param(&self.sh, id, v as f32, (off.max(0) as u32).min((n as u32).saturating_sub(1))); }
                }
            }
        }
        if let Some(list) = ComRef::from_raw(d.inputEvents) {
            for i in 0..list.getEventCount() {
                let mut e: vst3::Steinberg::Vst::Event = std::mem::zeroed();
                if list.getEvent(i, &mut e) != kResultOk { continue; }
                let t = (e.sampleOffset.max(0) as u32).min((n as u32).saturating_sub(1));
                let k = match e.r#type as u32 {
                    x if x == Event_::EventTypes_::kNoteOnEvent as u32 => {
                        let o = e.__field0.noteOn; if !(0..16).contains(&o.channel) || !(0..128).contains(&o.pitch) { continue; }
                        let id = (o.channel as u64) * 128 + o.pitch as u64;
                        if o.velocity <= 0.0 { EventKind::NoteOff { id } }
                        else { EventKind::NoteOn { id, set: s.au.set_for(o.channel), hz: hz(o.pitch, o.tuning as f64 / 100.0), vel: o.velocity } }
                    }
                    x if x == Event_::EventTypes_::kNoteOffEvent as u32 => {
                        let o = e.__field0.noteOff; if !(0..16).contains(&o.channel) || !(0..128).contains(&o.pitch) { continue; }
                        EventKind::NoteOff { id: (o.channel as u64) * 128 + o.pitch as u64 }
                    }
                    _ => continue,
                };
                if s.au.ev.len() < s.au.ev.capacity() { s.au.ev.push(Event::at(t, k)); }
            }
        }
        if !d.processContext.is_null() && (*d.processContext).state & (ProcessContext_::StatesAndFlags_::kTempoValid as u32) != 0 { s.au.host_tempo(Some((*d.processContext).tempo)); }
        let flush_only = |s: &mut Inner| { if let Some(b) = s.au.built.as_mut() { b.engine.process(&s.au.ev, &mut [], &mut []); } }; // a parameter flush
        if d.numOutputs < 1 || d.outputs.is_null() || n == 0 { flush_only(s); return kResultOk; }
        let out = &mut *d.outputs;
        if out.numChannels < 2 { flush_only(s); return kResultOk; }
        let ch = slice::from_raw_parts(out.__field0.channelBuffers32, 2);
        let (l, r) = (slice::from_raw_parts_mut(ch[0], n), slice::from_raw_parts_mut(ch[1], n));
        match s.au.built.as_mut() {
            Some(b) => { s.au.ev.sort_by_key(|x| x.frame); b.engine.process(&s.au.ev, l, r); out.silenceFlags = 0; }
            None => { l.fill(0.0); r.fill(0.0); out.silenceFlags = 3; }
        }
        kResultOk
    }
    unsafe fn getTailSamples(&self) -> u32 { kInfiniteTail }
}

impl IProcessContextRequirementsTrait for Processor {
    unsafe fn getProcessContextRequirements(&self) -> u32 { IProcessContextRequirements_::Flags_::kNeedTempo as u32 } // synced effects follow the host
}

/// The eight macro parameters as the host sees them (names follow the loaded scene).
struct Controller { sh: Shared }
impl Class for Controller { type Interfaces = (IEditController,); }
impl Controller { const CID: TUID = uid(0x48534E47, 0x43544C31, 0x8E1F27A4, 0x55C90B3D); }
impl IPluginBaseTrait for Controller {
    unsafe fn initialize(&self, _: *mut FUnknown) -> tresult { kResultOk }
    unsafe fn terminate(&self) -> tresult { kResultOk }
}
impl IEditControllerTrait for Controller {
    unsafe fn setComponentState(&self, st: *mut IBStream) -> tresult {
        match read_all(st) { Some(b) if self.sh.load(&b, None).is_ok() => kResultOk, _ => kResultFalse }
    }
    unsafe fn setState(&self, _: *mut IBStream) -> tresult { kResultOk }
    unsafe fn getState(&self, _: *mut IBStream) -> tresult { kResultOk }
    unsafe fn getParameterCount(&self) -> i32 { N_PARAMS as i32 }
    unsafe fn getParameterInfo(&self, index: i32, info: *mut ParameterInfo) -> tresult {
        if !(0..N_PARAMS as i32).contains(&index) { return kInvalidArgument; }
        let i = &mut *info; let name = self.sh.name(index as usize);
        i.id = index as u32; wstr_into(&name, &mut i.title); wstr_into(&name, &mut i.shortTitle); wstr_into("%", &mut i.units);
        i.stepCount = 0; i.defaultNormalizedValue = self.sh.default_of(index as usize) as f64; i.unitId = kRootUnitId;
        i.flags = ParameterInfo_::ParameterFlags_::kCanAutomate; kResultOk
    }
    unsafe fn getParamStringByValue(&self, id: u32, v: f64, out: *mut String128) -> tresult {
        if id as usize >= N_PARAMS { return kInvalidArgument; }
        wstr_into(&format!("{:.0}", v * 100.0), &mut *out); kResultOk
    }
    unsafe fn getParamValueByString(&self, id: u32, t: *mut TChar, out: *mut f64) -> tresult {
        if id as usize >= N_PARAMS || t.is_null() { return kInvalidArgument; }
        let mut u = vec![]; let mut k = 0; while k < 128 && *t.add(k) != 0 { u.push(*t.add(k) as u16); k += 1; }
        match String::from_utf16_lossy(&u).trim().trim_end_matches('%').trim().parse::<f64>() { Ok(v) => { *out = (v / 100.0).clamp(0.0, 1.0); kResultOk } Err(_) => kResultFalse }
    }
    unsafe fn normalizedParamToPlain(&self, _: u32, v: f64) -> f64 { v }
    unsafe fn plainParamToNormalized(&self, _: u32, v: f64) -> f64 { v }
    unsafe fn getParamNormalized(&self, id: u32) -> f64 { self.sh.value(id as usize) as f64 }
    unsafe fn setParamNormalized(&self, id: u32, v: f64) -> tresult {
        if id as usize >= N_PARAMS { return kInvalidArgument; } self.sh.set_value(id as usize, v as f32); kResultOk
    }
    unsafe fn setComponentHandler(&self, _: *mut IComponentHandler) -> tresult { kResultOk }
    unsafe fn createView(&self, _: *const c_char) -> *mut IPlugView { ptr::null_mut() }
}

struct Factory;
impl Class for Factory { type Interfaces = (IPluginFactory2,); }
impl IPluginFactoryTrait for Factory {
    unsafe fn getFactoryInfo(&self, info: *mut PFactoryInfo) -> tresult {
        let i = &mut *info; cstr_into("Handsong", &mut i.vendor); cstr_into("https://handsong.app", &mut i.url); cstr_into("", &mut i.email);
        i.flags = PFactoryInfo_::FactoryFlags_::kUnicode as int32; kResultOk
    }
    unsafe fn countClasses(&self) -> i32 { 2 }
    unsafe fn getClassInfo(&self, index: i32, info: *mut PClassInfo) -> tresult {
        let i = &mut *info;
        let (cid, cat) = match index { 0 => (Processor::CID, "Audio Module Class"), 1 => (Controller::CID, "Component Controller Class"), _ => return kInvalidArgument };
        i.cid = cid; i.cardinality = PClassInfo_::ClassCardinality_::kManyInstances as int32; cstr_into(cat, &mut i.category); cstr_into(NAME, &mut i.name);
        kResultOk
    }
    unsafe fn createInstance(&self, cid: FIDString, iid: FIDString, obj: *mut *mut c_void) -> tresult {
        let made = match *(cid as *const TUID) {
            Processor::CID => ComWrapper::new(Processor::new()).to_com_ptr::<FUnknown>(),
            Controller::CID => ComWrapper::new(Controller { sh: Shared::new() }).to_com_ptr::<FUnknown>(),
            _ => None,
        };
        match made { Some(p) => { let raw = p.as_ptr(); ((*(*raw).vtbl).queryInterface)(raw, iid as *mut TUID, obj) } None => kInvalidArgument }
    }
}
impl IPluginFactory2Trait for Factory {
    unsafe fn getClassInfo2(&self, index: i32, info: *mut PClassInfo2) -> tresult {
        let i = &mut *info;
        let (cid, cat, sub) = match index { 0 => (Processor::CID, "Audio Module Class", "Instrument|Synth"), 1 => (Controller::CID, "Component Controller Class", ""), _ => return kInvalidArgument };
        i.cid = cid; i.cardinality = PClassInfo_::ClassCardinality_::kManyInstances as int32; cstr_into(cat, &mut i.category); cstr_into(NAME, &mut i.name);
        i.classFlags = if index == 0 { ComponentFlags_::kDistributable as u32 } else { 0 };
        cstr_into(sub, &mut i.subCategories); cstr_into("Handsong", &mut i.vendor); cstr_into("0.1.0", &mut i.version); cstr_into("VST 3.7", &mut i.sdkVersion);
        kResultOk
    }
}

#[cfg(target_os = "windows")]
#[no_mangle]
extern "system" fn InitDll() -> bool { true }
#[cfg(target_os = "windows")]
#[no_mangle]
extern "system" fn ExitDll() -> bool { true }
#[no_mangle]
extern "system" fn GetPluginFactory() -> *mut IPluginFactory {
    ComWrapper::new(Factory).to_com_ptr::<IPluginFactory>().map(|p| p.into_raw()).unwrap_or(ptr::null_mut())
}
