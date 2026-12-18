//! A timbre record compiled for the engine: names resolved to indices, units to engine values. Made off the audio thread.
use crate::modmatrix::*;
use hs_dsp::env::AdsrParams;
use hs_dsp::lfo::LfoShape;
use hs_dsp::noise::NoiseColor;
use hs_dsp::osc::Wave;
use hs_model as m;

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum TableKind { Sine, Saw, Square, Triangle, Custom }

#[derive(Clone, Debug)]
pub struct OscP { pub table: TableKind, pub wave: Wave, pub level: f32, pub semis: f64, pub width: f32, pub unison: usize,
                  pub detune: f64, pub spread: f32, pub phase_random: f32, pub route: m::Route,
                  /// FM: frequency ratio, the modulating oscillator, index and self-feedback (radians), and whether another
                  /// oscillator reads this one (then it is rendered even at level 0)
                  pub ratio: f64, pub fm_from: Option<usize>, pub fm: f32, pub fb: f32, pub is_mod: bool,
                  /// a named or own wavetable (TableKind::Custom) and the morph position 0..1 across its frames
                  pub custom: Option<std::sync::Arc<hs_dsp::wavetable::WaveTable>>, pub morph: f32 }

#[derive(Clone, Copy, Debug)]
pub struct FilterP { pub kind: m::FilterKind, pub cutoff: f32, pub reso: f32, pub drive: f32, pub keytrack: f32 }

#[derive(Clone, Copy, Debug)]
/// `beats` > 0: one cycle per that many beats at the engine's tempo (instead of `rate` Hz).
pub struct LfoP { pub shape: LfoShape, pub rate: f32, pub delay_s: f32, pub fade_s: f32, pub retrigger: bool, pub beats: f64 }

#[derive(Clone, Debug)]
pub struct Program {
    pub id: String,
    pub mode: m::VoiceMode,
    pub polyphony: usize,
    pub glide_s: f32,
    pub vel_sens: f32,
    /// the oscillators at twice the rate, then down (voice quality «high»)
    pub hq: bool,
    pub osc: Vec<OscP>,
    /// oscillators in render order (modulators first)
    pub order: Vec<usize>,
    pub noise_color: NoiseColor,
    pub noise_level: f32,
    pub noise_route: m::Route,
    pub filters: [FilterP; N_FILTER],
    pub parallel: bool,
    pub amp_level: f32,
    pub amp_pan: f32,
    pub env: [AdsrParams; N_ENV],
    pub lfo: [LfoP; N_LFO],
    pub routes: Vec<(usize, usize, f32)>,
    pub macros: [f32; N_MACRO],
    pub stereo: bool,
}

impl Program {
    /// Compile at sample rate `sr` (wavetables are built for it, through the cache).
    pub fn compile(t: &m::Timbre, sr: f32) -> Result<Program, String> {
        if t.osc.len() > MAX_OSC { return Err(format!("timbre «{}»: at most {MAX_OSC} oscillators", t.id)); }
        let mut custom = vec![];
        for (i, o) in t.osc.iter().enumerate() {
            custom.push(if o.shape == m::Shape::Table {
                Some(crate::wavesets::table(if o.table.is_empty() { "sine-saw" } else { &o.table }, &o.harmonics, sr).map_err(|e| format!("timbre «{}», oscillator {}: {e}", t.id, i + 1))?)
            } else { None });
        }
        let osc: Vec<OscP> = t.osc.iter().zip(custom).map(|(o, custom)| {
            let (table, wave) = match o.shape {
                m::Shape::Sine => (TableKind::Sine, Wave::Table), m::Shape::Saw => (TableKind::Saw, Wave::Table),
                m::Shape::Square => (TableKind::Square, Wave::Table), m::Shape::Triangle => (TableKind::Triangle, Wave::Table),
                m::Shape::Pulse => (TableKind::Saw, Wave::Pulse), m::Shape::Table => (TableKind::Custom, Wave::Table),
            };
            OscP { table, wave, level: o.level.max(0.0), semis: o.octave as f64 * 12.0 + o.semi as f64 + o.cents as f64 / 100.0,
                   width: o.width.clamp(0.02, 0.98), unison: (o.unison as usize).clamp(1, hs_dsp::osc::MAX_UNISON), detune: o.detune as f64,
                   spread: o.spread.clamp(0.0, 1.0), phase_random: o.phase_random.clamp(0.0, 1.0), route: o.route,
                   ratio: if o.ratio > 0.0 && o.ratio.is_finite() { o.ratio } else { 1.0 }, fm_from: None, fm: o.fm.max(0.0), fb: o.feedback.max(0.0), is_mod: false,
                   custom, morph: o.morph.clamp(0.0, 1.0) }
        }).collect();
        let mut osc = osc;
        for (i, o) in t.osc.iter().enumerate() {
            if o.fm_from == 0 { continue; }
            let j = o.fm_from as usize - 1;
            if j >= osc.len() || j == i { return Err(format!("timbre «{}»: oscillator {} is modulated by oscillator {}, which {}", t.id, i + 1, o.fm_from,
                                                            if j == i { "is itself (use feedback)" } else { "does not exist" })); }
            osc[i].fm_from = Some(j); osc[j].is_mod = true;
        }
        // render order: every modulator before the oscillators it modulates; a loop is refused
        let mut order = Vec::with_capacity(osc.len());
        let mut state = vec![0u8; osc.len()]; // 0 new, 1 visiting, 2 done
        fn visit(i: usize, osc: &[OscP], st: &mut [u8], order: &mut Vec<usize>) -> bool {
            if st[i] == 2 { return true; } if st[i] == 1 { return false; }
            st[i] = 1;
            if let Some(j) = osc[i].fm_from { if !visit(j, osc, st, order) { return false; } }
            st[i] = 2; order.push(i); true
        }
        for i in 0..osc.len() { if !visit(i, &osc, &mut state, &mut order) { return Err(format!("timbre «{}»: the oscillators modulate each other in a loop", t.id)); } }
        let off = FilterP { kind: m::FilterKind::Off, cutoff: 20000.0, reso: 0.0, drive: 1.0, keytrack: 0.0 };
        let mut filters = [off; N_FILTER];
        if t.filters.len() > N_FILTER { return Err(format!("timbre «{}»: at most {N_FILTER} filters", t.id)); }
        for (i, f) in t.filters.iter().enumerate() {
            filters[i] = FilterP { kind: f.kind, cutoff: f.cutoff.clamp(10.0, 24000.0), reso: f.reso.clamp(0.0, 1.05), drive: f.drive.max(0.1), keytrack: f.keytrack };
        }
        let mut env = [AdsrParams::default(); N_ENV];
        for (i, e) in t.env.iter().take(N_ENV).enumerate() {
            env[i] = AdsrParams { attack: e.a.max(0.0) / 1000.0, decay: e.d.max(1.0) / 1000.0, sustain: e.s.clamp(0.0, 1.0), release: e.r.max(1.0) / 1000.0, curve: e.curve.clamp(0.0, 1.0) };
        }
        let mut lfo = [LfoP { shape: LfoShape::Sine, rate: 1.0, delay_s: 0.0, fade_s: 0.0, retrigger: true, beats: 0.0 }; N_LFO];
        for (i, l) in t.lfo.iter().take(N_LFO).enumerate() {
            let shape = match l.shape {
                m::LfoShape::Sine => LfoShape::Sine, m::LfoShape::Triangle => LfoShape::Triangle, m::LfoShape::Sawup => LfoShape::SawUp,
                m::LfoShape::Sawdown => LfoShape::SawDown, m::LfoShape::Square => LfoShape::Square, m::LfoShape::Samplehold => LfoShape::SampleHold,
                m::LfoShape::Smooth => LfoShape::SmoothRandom,
            };
            lfo[i] = LfoP { shape, rate: l.rate.max(0.0), delay_s: l.delay_ms.max(0.0) / 1000.0, fade_s: l.fade_ms.max(0.0) / 1000.0, retrigger: l.retrigger,
                          beats: m::passport::beats_of(&l.sync).unwrap_or(0.0) };
        }
        let mut routes = vec![];
        for md in &t.mods {
            let s = src_index(&md.src).ok_or_else(|| format!("timbre «{}»: unknown modulation source «{}»", t.id, md.src))?;
            if md.dst == "osc*.pitch" { routes.push((s, D_PITCH, md.depth)); continue; }
            let d = dst_index(&md.dst).ok_or_else(|| format!("timbre «{}»: unknown modulation destination «{}»", t.id, md.dst))?;
            routes.push((s, d, md.depth));
        }
        let mut macros = [0f32; N_MACRO];
        for (i, mc) in t.macros.iter().take(N_MACRO).enumerate() { macros[i] = mc.value.clamp(0.0, 1.0); }
        let stereo = osc.iter().any(|o| o.unison > 1 && o.spread > 0.0)
            || routes.iter().any(|&(_, d, _)| d == D_PAN) && false; // pan is applied after the filters: still mono inside
        Ok(Program {
            id: t.id.clone(), mode: t.voice.mode, polyphony: (t.voice.polyphony as usize).clamp(1, 64), glide_s: t.voice.glide_ms.max(0.0) / 1000.0,
            vel_sens: t.voice.velocity.clamp(0.0, 1.0), hq: t.voice.quality == m::Quality::High, osc, order,
            noise_color: match t.noise.color { m::NoiseColor::White => NoiseColor::White, m::NoiseColor::Pink => NoiseColor::Pink },
            noise_level: t.noise.level.max(0.0), noise_route: t.noise.route, filters, parallel: t.routing == m::Routing::Parallel,
            amp_level: t.amp.level.max(0.0), amp_pan: t.amp.pan.clamp(-1.0, 1.0), env, lfo, routes, macros, stereo,
        })
    }
}
