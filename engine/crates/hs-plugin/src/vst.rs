//! The engine as a VST3 instrument (the format Ableton Live loads). Written on the `vst3` crate's bindings
//! (MIT/Apache, generated from Steinberg's MIT-licensed SDK headers). One event input, one stereo output; the same
//! layer set as the CLAP plugin; notes at their exact sample; VST3's per-note tuning (cents) moves a note freely.
#![allow(non_snake_case, non_upper_case_globals)]
use crate::{build, hz};
use hs_engine::{Engine, Event, EventKind};
use std::cell::UnsafeCell;
use std::ffi::{c_char, c_void};
use std::{ptr, slice};
use vst3::{uid, Class, ComRef, ComWrapper, Steinberg::Vst::*, Steinberg::*};

fn cstr_into(src: &str, dst: &mut [c_char]) { let n = dst.len() - 1; dst.fill(0); for (d, b) in dst.iter_mut().zip(src.bytes().take(n)) { *d = b as c_char; } }
fn wstr_into(src: &str, dst: &mut [TChar]) { let n = dst.len() - 1; dst.fill(0); for (d, u) in dst.iter_mut().zip(src.encode_utf16().take(n)) { *d = u as TChar; } }

const NAME: &str = "Handsong Engine (test)";

/// Audio-thread state. The host never calls `process` at the same time as `setActive`/`setupProcessing` (VST3 rule).
struct Inner { engine: Option<Engine>, set: u16, sr: f64, ev: Vec<Event> }
struct Processor { s: UnsafeCell<Inner> }
impl Class for Processor { type Interfaces = (IComponent, IAudioProcessor, IProcessContextRequirements); }
impl Processor {
    const CID: TUID = uid(0x48534E47, 0x454E4731, 0x9A3C51D2, 0x7B04E611);
    fn new() -> Self { Processor { s: UnsafeCell::new(Inner { engine: None, set: 0, sr: 48000.0, ev: Vec::with_capacity(4096) }) } }
    #[allow(clippy::mut_from_ref)]
    unsafe fn s(&self) -> &mut Inner { &mut *self.s.get() }
}

impl IPluginBaseTrait for Processor {
    unsafe fn initialize(&self, _: *mut FUnknown) -> tresult { kResultOk }
    unsafe fn terminate(&self) -> tresult { self.s().engine = None; kResultOk }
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
        if state != 0 { let (e, set) = build(s.sr as f32); s.engine = Some(e); s.set = set; } else { s.engine = None; }
        kResultOk
    }
    unsafe fn setState(&self, _: *mut IBStream) -> tresult { kResultOk }
    unsafe fn getState(&self, _: *mut IBStream) -> tresult { kResultOk }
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
    unsafe fn getLatencySamples(&self) -> u32 { 0 }
    unsafe fn setupProcessing(&self, setup: *mut ProcessSetup) -> tresult { self.s().sr = (*setup).sampleRate; kResultOk }
    unsafe fn setProcessing(&self, state: TBool) -> tresult { if state != 0 { hs_dsp::math::denormals_off(); } kResultOk }
    unsafe fn process(&self, data: *mut ProcessData) -> tresult {
        let d = &*data; let s = self.s(); let n = d.numSamples.max(0) as usize;
        s.ev.clear();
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
                        else { EventKind::NoteOn { id, set: s.set, hz: hz(o.pitch, o.tuning as f64 / 100.0), vel: o.velocity } }
                    }
                    x if x == Event_::EventTypes_::kNoteOffEvent as u32 => {
                        let o = e.__field0.noteOff; if !(0..16).contains(&o.channel) || !(0..128).contains(&o.pitch) { continue; }
                        EventKind::NoteOff { id: (o.channel as u64) * 128 + o.pitch as u64 }
                    }
                    _ => continue,
                };
                if s.ev.len() < s.ev.capacity() { s.ev.push(Event::at(t, k)); }
            }
        }
        if d.numOutputs < 1 || d.outputs.is_null() || n == 0 { return kResultOk; }
        let out = &mut *d.outputs;
        if out.numChannels < 2 { return kResultOk; }
        let ch = slice::from_raw_parts(out.__field0.channelBuffers32, 2);
        let (l, r) = (slice::from_raw_parts_mut(ch[0], n), slice::from_raw_parts_mut(ch[1], n));
        match s.engine.as_mut() {
            Some(e) => { s.ev.sort_by_key(|x| x.frame); e.process(&s.ev, l, r); out.silenceFlags = 0; }
            None => { l.fill(0.0); r.fill(0.0); out.silenceFlags = 3; }
        }
        kResultOk
    }
    unsafe fn getTailSamples(&self) -> u32 { kInfiniteTail }
}

impl IProcessContextRequirementsTrait for Processor { unsafe fn getProcessContextRequirements(&self) -> u32 { 0 } }

/// No parameters yet (macros come with E9); the host still needs a controller.
struct Controller;
impl Class for Controller { type Interfaces = (IEditController,); }
impl Controller { const CID: TUID = uid(0x48534E47, 0x43544C31, 0x8E1F27A4, 0x55C90B3D); }
impl IPluginBaseTrait for Controller {
    unsafe fn initialize(&self, _: *mut FUnknown) -> tresult { kResultOk }
    unsafe fn terminate(&self) -> tresult { kResultOk }
}
impl IEditControllerTrait for Controller {
    unsafe fn setComponentState(&self, _: *mut IBStream) -> tresult { kResultOk }
    unsafe fn setState(&self, _: *mut IBStream) -> tresult { kResultOk }
    unsafe fn getState(&self, _: *mut IBStream) -> tresult { kResultOk }
    unsafe fn getParameterCount(&self) -> i32 { 0 }
    unsafe fn getParameterInfo(&self, _: i32, _: *mut ParameterInfo) -> tresult { kInvalidArgument }
    unsafe fn getParamStringByValue(&self, _: u32, _: f64, _: *mut String128) -> tresult { kInvalidArgument }
    unsafe fn getParamValueByString(&self, _: u32, _: *mut TChar, _: *mut f64) -> tresult { kInvalidArgument }
    unsafe fn normalizedParamToPlain(&self, _: u32, v: f64) -> f64 { v }
    unsafe fn plainParamToNormalized(&self, _: u32, v: f64) -> f64 { v }
    unsafe fn getParamNormalized(&self, _: u32) -> f64 { 0.0 }
    unsafe fn setParamNormalized(&self, _: u32, _: f64) -> tresult { kInvalidArgument }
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
            Controller::CID => ComWrapper::new(Controller).to_com_ptr::<FUnknown>(),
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
