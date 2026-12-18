//! What both plugin formats share: the scene (carrying its own timbres, so a saved project plays anywhere), eight
//! macro parameters, the state as JSON, and a safe hand-over of a newly built engine to the audio thread when a state
//! is loaded while playing: the audio thread takes it without waiting and leaves the old one for the main thread to free.
use hs_engine::{build_scene, Built, Event};
use hs_model::Scene;
use serde::{Deserialize, Serialize};
use std::sync::atomic::{AtomicU32, Ordering};
use std::sync::Mutex;

pub const N_PARAMS: usize = 8;
pub const STATE_FORMAT: &str = "handsong/plugin-state";
pub const STATE_VERSION: u32 = 1;
const DEFAULT_SCENE: &str = "scene.three-octaves";

#[derive(Serialize, Deserialize)]
struct State { format: String, version: u32, scene: Scene, macros: Vec<f32> }

/// Touched by the main thread and the audio thread; every field is safe to share.
pub struct Shared {
    scene: Mutex<Scene>,
    values: [AtomicU32; N_PARAMS],
    defaults: Mutex<[f32; N_PARAMS]>,
    pending: Mutex<Option<Built>>,
    trash: Mutex<Vec<Built>>,
    latency: AtomicU32, // the last built engine's delay (samples), for the host's compensation
}

/// The audio thread's own part (also touched by activate/deactivate, which never overlap with processing).
pub struct Audio { pub built: Option<Built>, pub ev: Vec<Event> }

fn values_of(s: &Scene) -> [f32; N_PARAMS] { let mut v = [0f32; N_PARAMS]; for (i, m) in s.macros.iter().take(N_PARAMS).enumerate() { v[i] = m.value.clamp(0.0, 1.0); } v }

impl Shared {
    pub fn new() -> Self {
        let lib = hs_model::factory::timbres();
        let scene = hs_model::factory::scene(DEFAULT_SCENE).expect("factory scene").self_contained(&lib).expect("factory timbres");
        let d = values_of(&scene);
        Shared { scene: Mutex::new(scene), values: d.map(|v| AtomicU32::new(v.to_bits())), defaults: Mutex::new(d),
                 pending: Mutex::new(None), trash: Mutex::new(Vec::with_capacity(4)), latency: AtomicU32::new(0) }
    }
    pub fn value(&self, i: usize) -> f32 { self.values.get(i).map(|v| f32::from_bits(v.load(Ordering::Relaxed))).unwrap_or(0.0) }
    pub fn set_value(&self, i: usize, v: f32) { if let Some(a) = self.values.get(i) { a.store(v.clamp(0.0, 1.0).to_bits(), Ordering::Relaxed); } }
    pub fn default_of(&self, i: usize) -> f32 { self.defaults.lock().unwrap().get(i).copied().unwrap_or(0.0) }
    /// The parameter's name: the scene macro's, else «Macro N» (unused: it moves nothing).
    pub fn name(&self, i: usize) -> String {
        self.scene.lock().unwrap().macros.get(i).and_then(|m| m.name.get("en").cloned()).unwrap_or_else(|| format!("Macro {}", i + 1))
    }
    fn build_from(&self, s: &Scene, values: &[f32; N_PARAMS], sr: f32) -> Result<Built, String> {
        let mut b = build_scene(s, sr, &[])?; // a carried scene: its own timbres only
        let mut ev = Vec::with_capacity(256);
        for (i, v) in values.iter().enumerate() { b.macro_events(i, *v, 0, &mut ev); }
        b.engine.process(&ev, &mut [], &mut []);
        self.latency.store(b.engine.latency() as u32, Ordering::Relaxed);
        Ok(b)
    }
    /// The engine's delay in samples (oversampling, look-ahead), for the host to compensate.
    pub fn latency(&self) -> u32 { self.latency.load(Ordering::Relaxed) }
    /// The engine for this rate, with the current parameter values (main thread).
    pub fn build(&self, sr: f32) -> Result<Built, String> {
        let v: [f32; N_PARAMS] = std::array::from_fn(|i| self.value(i));
        let s = self.scene.lock().unwrap().clone(); self.build_from(&s, &v, sr)
    }
    pub fn save(&self) -> Vec<u8> {
        self.empty_trash();
        let st = State { format: STATE_FORMAT.into(), version: STATE_VERSION, scene: self.scene.lock().unwrap().clone(), macros: (0..N_PARAMS).map(|i| self.value(i)).collect() };
        serde_json::to_vec(&st).unwrap()
    }
    /// Load a saved state. Checked in full (it must build) before anything changes; while playing (`active` = the
    /// rate) the new engine waits for the audio thread.
    pub fn load(&self, bytes: &[u8], active: Option<f32>) -> Result<(), String> {
        self.empty_trash();
        let st: State = serde_json::from_slice(bytes).map_err(|e| format!("plugin state: {e}"))?;
        if st.format != STATE_FORMAT { return Err(format!("not a Handsong plugin state: «{}»", st.format)); }
        if st.version > STATE_VERSION { return Err(format!("plugin state version {} is newer than this plugin ({STATE_VERSION}) — update Handsong", st.version)); }
        let mut v = values_of(&st.scene); for (i, x) in st.macros.iter().take(N_PARAMS).enumerate() { v[i] = x.clamp(0.0, 1.0); }
        let b = self.build_from(&st.scene, &v, active.unwrap_or(48000.0))?;
        *self.defaults.lock().unwrap() = values_of(&st.scene);
        *self.scene.lock().unwrap() = st.scene;
        for (i, x) in v.iter().enumerate() { self.set_value(i, *x); }
        if active.is_some() { *self.pending.lock().unwrap() = Some(b); } // an older engine not yet taken is freed here
        Ok(())
    }
    /// Free engines the audio thread has let go (main thread).
    pub fn empty_trash(&self) { self.trash.lock().unwrap().clear(); }
}

impl Audio {
    pub fn new() -> Self { Audio { built: None, ev: Vec::with_capacity(4096) } }
    /// At the start of each audio callback: take a newly loaded engine, never waiting and never freeing here.
    pub fn take_pending(&mut self, sh: &Shared) {
        let Ok(mut p) = sh.pending.try_lock() else { return };
        if p.is_none() { return; }
        let Ok(mut t) = sh.trash.try_lock() else { return };
        if t.len() == t.capacity() { return; } // the main thread hasn't emptied it yet: next time
        let old = std::mem::replace(&mut self.built, p.take());
        if let Some(o) = old { t.push(o); }
    }
    /// The host's tempo this block (when it gives one): sent to the engine first when it differs (a fresh engine starts
    /// at its scene's tempo, so it is checked every block).
    pub fn host_tempo(&mut self, bpm: Option<f64>) {
        let (Some(t), Some(b)) = (bpm, self.built.as_ref()) else { return };
        let t = (t as f32).clamp(20.0, 400.0);
        if t.is_finite() && b.engine.tempo() != t && self.ev.len() < self.ev.capacity() { self.ev.insert(0, Event::at(0, hs_engine::EventKind::Tempo { bpm: t })); }
    }
    /// A parameter change at `frame`: stored, and its targets moved (real-time safe).
    pub fn param(&mut self, sh: &Shared, i: usize, v: f32, frame: u32) {
        sh.set_value(i, v);
        if let Some(b) = &self.built { b.macro_events(i, v, frame, &mut self.ev); }
    }
    /// MIDI channel N plays the scene's layer set N (the last one for higher channels).
    pub fn set_for(&self, channel: i16) -> u16 {
        let Some(b) = &self.built else { return 0 };
        b.sets.get((channel.max(0) as usize).min(b.sets.len().saturating_sub(1))).map(|s| s.1).unwrap_or(0)
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use hs_engine::EventKind;

    fn tone(sh: &Shared, au: &mut Audio) -> f32 {
        let set = au.set_for(0);
        let (mut l, mut r) = (vec![0f32; 24000], vec![0f32; 24000]);
        let b = au.built.as_mut().unwrap();
        b.engine.process(&[Event::at(0, EventKind::Panic), Event::at(0, EventKind::NoteOn { id: 1, set, hz: 220.0, vel: 0.9 })], &mut l, &mut r);
        let _ = sh; l[12000..].iter().map(|v| v * v).sum::<f32>()
    }

    #[test]
    fn a_saved_state_loads_back_exactly_and_a_bad_one_changes_nothing() {
        let sh = Shared::new();
        assert_eq!(sh.name(1), "Space"); assert_eq!(sh.name(7), "Macro 8");
        sh.set_value(1, 0.9); sh.set_value(2, 0.1);
        let saved = sh.save();
        let other = Shared::new(); assert!((other.value(1) - 0.9).abs() > 0.1);
        other.load(&saved, None).unwrap();
        for i in 0..N_PARAMS { assert_eq!(other.value(i).to_bits(), sh.value(i).to_bits(), "param {i}"); }
        assert_eq!(other.save(), saved, "save → load → save is the same bytes");
        // the same state builds the same sound
        let (mut a, mut b) = (Audio::new(), Audio::new());
        a.built = Some(sh.build(48000.0).unwrap()); b.built = Some(other.build(48000.0).unwrap());
        assert_eq!(tone(&sh, &mut a).to_bits(), tone(&other, &mut b).to_bits());
        // refused in words, nothing changed
        for (bad, want) in [(&b"{"[..], "plugin state"), (br#"{"format":"x","version":1,"scene":{},"macros":[]}"#, "not a Handsong"),
                            (br#"{"format":"handsong/plugin-state","version":9,"scene":{},"macros":[]}"#, "newer")] {
            let m = other.load(bad, None).err().unwrap(); assert!(m.contains(want), "{m}");
        }
        assert_eq!(other.save(), saved);
    }

    #[test]
    fn a_state_loaded_while_playing_reaches_the_audio_thread_without_freeing_there() {
        let sh = Shared::new(); let mut au = Audio::new();
        au.built = Some(sh.build(48000.0).unwrap());
        let saved = { let s2 = Shared::new(); s2.set_value(0, 1.0); s2.save() };
        sh.load(&saved, Some(48000.0)).unwrap();
        au.take_pending(&sh);
        assert_eq!(sh.trash.lock().unwrap().len(), 1, "the old engine waits for the main thread");
        assert!(sh.pending.lock().unwrap().is_none());
        sh.empty_trash(); assert!(sh.trash.lock().unwrap().is_empty());
        assert_eq!(sh.value(0), 1.0);
    }

    #[test]
    fn a_macro_moves_the_sound() {
        // each note draws fresh oscillator phases, so compare fresh engines: the same history gives the same bits
        let sh = Shared::new();
        let fresh = |change: bool| {
            let mut au = Audio::new(); au.built = Some(sh.build(48000.0).unwrap());
            if change { au.param(&sh, 2, 1.0, 0); au.param(&sh, 0, 1.0, 0); } // echo and brightness up
            let ev = au.ev.clone(); au.built.as_mut().unwrap().engine.process(&ev, &mut [], &mut []);
            if change { sh.set_value(2, sh.default_of(2)); sh.set_value(0, sh.default_of(0)); }
            tone(&sh, &mut au)
        };
        let (e0, same, moved) = (fresh(false), fresh(false), fresh(true));
        assert_eq!(e0.to_bits(), same.to_bits(), "the control: no change, the same sound");
        assert!((moved / e0 - 1.0).abs() > 0.05, "a macro changed nothing: {e0} → {moved}");
    }
}
