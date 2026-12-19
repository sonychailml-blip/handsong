//! One sounding note of a «va» timbre: up to four unison oscillators and noise → two filters (serial or parallel)
//! → amp. Control values are computed once per sub-block and ramped per sample, so nothing steps or clicks.
//! Quality «high»: the oscillators run at twice the rate into their own buffers, then each buffer comes down through
//! a half-band (FM sidebands past Nyquist are filtered instead of folding back); filters and amp stay at the base rate.
use crate::modmatrix::*;
use crate::program::{Program, TableKind};
use crate::tables::Tables;
use crate::BLOCK;
use hs_dsp::env::Adsr;
use hs_dsp::filter::{g_of, ladder_k, svf_k, Ladder, Svf, SvfMode};
use hs_dsp::halfband::Os2;
use hs_dsp::lfo::Lfo;
use hs_dsp::math::pan_gains;
use hs_dsp::noise::{Noise, Rng};
use hs_dsp::osc::UnisonOsc;
use hs_dsp::wavetable::WaveTable;
use hs_model::{FilterKind, Route};

const LOG2_C4_FROM_A4: f64 = -0.75; // middle C is 9 semitones below A4: the keytrack pivot

/// Quality «high»: the oscillator buffers at twice the rate and a downsampler for each.
#[derive(Clone)]
struct Hq { b: [[f32; 2 * BLOCK]; 8], down: [Os2; 8] }

/// The buffer pair an oscillator's route writes into: f1, f2, dry, both (L at the index, R after it).
#[inline] fn route_ix(r: Route, parallel: bool) -> usize { match (r, parallel) { (Route::F1, _) | (Route::Both, false) => 0, (Route::F2, _) => 2, (Route::Dry, _) => 4, (Route::Both, true) => 6 } }
#[inline] fn pair<const N: usize>(b: &mut [[f32; N]; 8], i: usize, n: usize) -> (&mut [f32], &mut [f32]) { let (a, c) = b.split_at_mut(i + 1); (&mut a[i][..n], &mut c[0][..n]) }

#[derive(Clone)]
pub struct Voice {
    pub active: bool,
    pub note_id: u64,
    pub age: u64,
    hz: f64,
    pitch: f64, // current pitch, octaves from A4 (glides toward log2(hz/440))
    vel: f32,
    rnd: f32,
    pub expr: [f32; 4],
    pub layer_gain: f32,
    pub layer_pan: f32,
    oscs: [UnisonOsc; MAX_OSC],
    noise: Noise,
    svf: [[Svf; 2]; N_FILTER],
    lad: [[Ladder; 2]; N_FILTER],
    env: [Adsr; N_ENV],
    lfo: [Lfo; N_LFO],
    lfo_t: f32,
    fresh: bool,
    p_inc: [f64; MAX_OSC],
    p_lvl: [f32; MAX_OSC],
    p_fm: [f32; MAX_OSC],
    osig: [[f32; 2 * BLOCK]; MAX_OSC], // each modulator's unit waveform this sub-block (twice as long at «high»)
    pm: [f32; 2 * BLOCK],
    hq: Option<Box<Hq>>,
    p_noise: f32,
    p_g: [f32; N_FILTER],
    p_k: [f32; N_FILTER],
    p_amp: f32,
    p_pan: (f32, f32),
    b: [[f32; BLOCK]; 8], // f1 L/R, f2 L/R, dry L/R, both L/R
    ampenv: [f32; BLOCK],
}

impl Voice {
    pub fn new(seed: u64) -> Self { Self::new_for(seed, false) }
    /// A voice for a program of quality «high» (`hq`) or normal; the high one carries its oversampling buffers.
    pub fn new_for(seed: u64, hq: bool) -> Self {
        Voice {
            hq: hq.then(|| Box::new(Hq { b: [[0.0; 2 * BLOCK]; 8], down: std::array::from_fn(|_| Os2::new()) })),
            active: false, note_id: 0, age: 0, hz: 440.0, pitch: 0.0, vel: 1.0, rnd: 0.0, expr: [0.0; 4], layer_gain: 1.0, layer_pan: 0.0,
            oscs: Default::default(), noise: Noise::new(seed), svf: Default::default(), lad: Default::default(),
            env: [Adsr::new(); N_ENV], lfo: std::array::from_fn(|i| Lfo::new(hs_dsp::lfo::LfoShape::Sine, seed ^ (i as u64 + 1))),
            lfo_t: 0.0, fresh: true, p_inc: [0.0; MAX_OSC], p_lvl: [0.0; MAX_OSC], p_fm: [0.0; MAX_OSC], osig: [[0.0; 2 * BLOCK]; MAX_OSC], pm: [0.0; 2 * BLOCK], p_noise: 0.0, p_g: [0.0; N_FILTER], p_k: [0.0; N_FILTER],
            p_amp: 0.0, p_pan: (0.0, 0.0), b: [[0.0; BLOCK]; 8], ampenv: [0.0; BLOCK],
        }
    }

    /// The program changed under a sounding note: take its unison, envelope times and LFO shapes (state kept).
    pub fn update(&mut self, p: &Program, sr: f32) {
        for (i, o) in p.osc.iter().enumerate() { self.oscs[i].setup(o.unison, o.detune, o.spread); }
        for (e, ep) in self.env.iter_mut().zip(p.env.iter()) { e.set(ep, sr); }
        for (l, lp) in self.lfo.iter_mut().zip(p.lfo.iter()) { l.set_shape(lp.shape); }
    }

    /// Start a note. `keep_phase`: a stolen or legato voice keeps its oscillators running (no click).
    #[allow(clippy::too_many_arguments)]
    pub fn start(&mut self, p: &Program, sr: f32, note_id: u64, hz: f64, vel: f32, seed: u64, keep_phase: bool, retrigger: bool) {
        let mut rng = Rng::new(seed);
        let was_active = self.active;
        self.active = true; self.note_id = note_id; self.hz = hz.max(1.0); self.vel = vel.clamp(0.0, 1.0);
        self.rnd = rng.bipolar();
        // expression belongs to a note: a reused voice must not keep the last note's
        self.expr = [0.0; 4];
        if !was_active || p.glide_s == 0.0 { self.pitch = (self.hz / 440.0).log2(); }
        for (i, o) in p.osc.iter().enumerate() {
            self.oscs[i].setup(o.unison, o.detune, o.spread);
            if !keep_phase || !was_active { self.oscs[i].reset(&mut rng, 0.0, o.phase_random); }
        }
        for (e, ep) in self.env.iter_mut().zip(p.env.iter()) { e.set(ep, sr); if retrigger || !was_active { e.gate_on(); } }
        for (l, lp) in self.lfo.iter_mut().zip(p.lfo.iter()) { l.set_shape(lp.shape); if lp.retrigger && (retrigger || !was_active) { l.reset(0.0); } }
        if retrigger || !was_active { self.lfo_t = 0.0; }
        if !was_active {
            self.fresh = true;
            for f in self.svf.iter_mut().flatten() { f.reset(); }
            for f in self.lad.iter_mut().flatten() { f.reset(); }
            if let Some(h) = self.hq.as_mut() { for d in h.down.iter_mut() { *d = Os2::new(); } } // no tail of the last note
        }
    }

    /// Move the pitch (legato, per-note retune); glides when the timbre has a glide time.
    pub fn set_hz(&mut self, hz: f64, glide: bool) { self.hz = hz.max(1.0); if !glide { self.pitch = (self.hz / 440.0).log2(); } }
    pub fn release(&mut self) { for e in self.env.iter_mut() { e.gate_off(); } }
    pub fn released(&self) -> bool { self.env[0].released() }
    pub fn level(&self) -> f32 { self.env[0].level }

    /// Render and ADD `out_l.len()` (≤ BLOCK) samples. Returns false when the note has ended.
    pub fn render(&mut self, p: &Program, tb: &Tables, sr: f32, bpm: f32, macros: &[f32; N_MACRO], out_l: &mut [f32], out_r: &mut [f32]) -> bool {
        let n = out_l.len();
        if !self.active || n == 0 { return self.active; }
        // glide (one-pole in pitch)
        let target = (self.hz / 440.0).log2();
        if p.glide_s > 0.0 { let a = 1.0 - (-(n as f64) / (p.glide_s as f64 * sr as f64)).exp(); self.pitch += (target - self.pitch) * a; }
        else { self.pitch = target; }
        // sources
        for i in 0..n { self.ampenv[i] = self.env[0].next(); }
        let mut src = [0f32; N_SRC];
        src[S_ENV] = self.ampenv[n - 1];
        for e in 1..N_ENV { let mut v = 0.0; for _ in 0..n { v = self.env[e].next(); } src[S_ENV + e] = v; }
        for l in 0..N_LFO {
            let lp = &p.lfo[l];
            let fade = if self.lfo_t < lp.delay_s { 0.0 } else if lp.fade_s > 0.0 { ((self.lfo_t - lp.delay_s) / lp.fade_s).min(1.0) } else { 1.0 };
            src[S_LFO + l] = self.lfo[l].value() * fade;
        }
        src[S_VEL] = self.vel; src[S_KEY] = self.pitch as f32; src[S_RANDOM] = self.rnd;
        src[S_EXPR..S_EXPR + 4].copy_from_slice(&self.expr);
        src[S_MACRO..S_MACRO + N_MACRO].copy_from_slice(macros);
        let mut d = [0f32; N_DST];
        for &(s, t, depth) in &p.routes { d[t] += src[s] * depth; }
        for l in 0..N_LFO {
            let base = if p.lfo[l].beats > 0.0 { bpm as f64 / 60.0 / p.lfo[l].beats } else { p.lfo[l].rate as f64 }; // synced: cycles per beat
            let r = base * (d[D_LFO_RATE + l] as f64).exp2(); self.lfo[l].advance(r * n as f64 / sr as f64);
        }
        self.lfo_t += n as f32 / sr;

        for b in self.b.iter_mut() { b[..n].iter_mut().for_each(|v| *v = 0.0); }
        // oscillators (at «high»: twice the samples at half the increment, into the oversampled buffers)
        let hq = p.hq && self.hq.is_some();
        let (nn, rate) = if hq { (2 * n, 0.5) } else { (n, 1.0) };
        let mut used = 0u8; // the routes this program writes (fixed by the program, so a downsampler never stops halfway)
        if hq { for o in &p.osc { used |= 1 << route_ix(o.route, p.parallel); } for b in self.hq.as_mut().unwrap().b.iter_mut() { b[..nn].fill(0.0); } }
        for &i in &p.order {
            let o = &p.osc[i];
            let lvl = (o.level + d[D_OSC + i * OSC_D + 1]).max(0.0);
            let semis = o.semis + d[D_PITCH] as f64 + d[D_OSC + i * OSC_D] as f64;
            let hz = 440.0 * (self.pitch + semis / 12.0).exp2() * o.ratio;
            let inc1 = (hz / sr as f64).min(0.5);
            let inc0 = if self.fresh { inc1 } else { self.p_inc[i] };
            let l0 = if self.fresh { lvl } else { self.p_lvl[i] };
            self.p_inc[i] = inc1; self.p_lvl[i] = lvl;
            let fm_path = o.is_mod || o.fm_from.is_some() || o.fb > 0.0;
            if lvl == 0.0 && l0 == 0.0 && !o.is_mod { continue; }
            let wt: &WaveTable = match o.table { TableKind::Sine => &tb.sine, TableKind::Saw => &tb.saw, TableKind::Square => &tb.square, TableKind::Triangle => &tb.triangle,
                                                 TableKind::Custom => o.custom.as_deref().unwrap_or(&tb.sine) };
            let lv = wt.level_for(inc0.max(inc1) * sr as f64);
            let width = (o.width + d[D_OSC + i * OSC_D + 2]).clamp(0.02, 0.98);
            // a wavetable set: the position 0..1 (+ modulation) across its frames; the classic tables have one frame
            let morph = if o.table == TableKind::Custom { (o.morph + d[D_OSC + i * OSC_D + 3]).clamp(0.0, 1.0) * (wt.frames() - 1) as f32 } else { d[D_OSC + i * OSC_D + 3] };
            let ri = route_ix(o.route, p.parallel);
            let (bl_, br_) = if hq { pair(&mut self.hq.as_mut().unwrap().b, ri, nn) } else { pair(&mut self.b, ri, n) };
            let (ia, ib) = (inc0 * rate, inc1 * rate);
            if !fm_path { self.oscs[i].render(wt, o.wave, morph, width, lv, ia, ib, l0, lvl, bl_, br_); continue; }
            // FM: the index (radians) ramps over the sub-block; the modulator's unit waveform → phase offset in cycles
            let fm1 = (o.fm + d[D_OSC + i * OSC_D + 4]).max(0.0);
            let fm0 = if self.fresh { fm1 } else { self.p_fm[i] };
            self.p_fm[i] = fm1;
            let pm = match o.fm_from {
                Some(j) => {
                    let (inv, k) = (1.0 / nn as f32, 1.0 / std::f32::consts::TAU);
                    for x in 0..nn { self.pm[x] = (fm0 + (fm1 - fm0) * (x + 1) as f32 * inv) * k * self.osig[j][x]; }
                    Some(&self.pm[..nn])
                }
                None => None,
            };
            let sig = if o.is_mod { self.osig[i][..nn].fill(0.0); Some(&mut self.osig[i][..nn]) } else { None };
            self.oscs[i].render_pm(wt, o.wave, morph, width, lv, ia, ib, l0, lvl, pm, o.fb / std::f32::consts::TAU, sig, bl_, br_);
        }
        if hq { // each written buffer back to the base rate
            let h = self.hq.as_mut().unwrap();
            for k in 0..8 { if used & (1 << (k & !1)) == 0 { continue; }
                for x in 0..n { self.b[k][x] += h.down[k].down([h.b[k][2 * x], h.b[k][2 * x + 1]]); } }
        }
        let [f1l, f1r, f2l, f2r, dl, dr, bl, br] = &mut self.b;
        // noise (mono, both channels)
        let nl = (p.noise_level + d[D_NOISE]).max(0.0);
        let n0 = if self.fresh { nl } else { self.p_noise };
        self.p_noise = nl;
        if nl > 0.0 || n0 > 0.0 {
            let (bl_, br_) = match (p.noise_route, p.parallel) {
                (Route::F1, _) | (Route::Both, false) => (&mut *f1l, &mut *f1r), (Route::F2, _) => (&mut *f2l, &mut *f2r),
                (Route::Both, true) => (&mut *bl, &mut *br), (Route::Dry, _) => (&mut *dl, &mut *dr),
            };
            let dg = (nl - n0) / n as f32; let mut g = n0;
            for i in 0..n { let v = self.noise.next(p.noise_color) * g * 0.7071; bl_[i] += v; br_[i] += v; g += dg; }
        }
        if p.parallel { for i in 0..n { f1l[i] += bl[i]; f1r[i] += br[i]; f2l[i] += bl[i]; f2r[i] += br[i]; } }
        // filters
        let chans = if p.stereo { 2 } else { 1 };
        for j in 0..N_FILTER {
            let fp = &p.filters[j];
            if fp.kind == FilterKind::Off { continue; }
            let oct = fp.keytrack as f64 * (self.pitch - LOG2_C4_FROM_A4) + d[D_FILTER + j * F_D] as f64;
            let cut = (fp.cutoff as f64 * oct.exp2()).clamp(16.0, sr as f64 * 0.49) as f32;
            let g1 = g_of(cut, sr);
            let reso = (fp.reso + d[D_FILTER + j * F_D + 1]).clamp(0.0, 1.05);
            let k1 = if fp.kind == FilterKind::Ladder { ladder_k(reso) } else { svf_k(reso.min(1.0)) };
            let (g0, k0) = if self.fresh { (g1, k1) } else { (self.p_g[j], self.p_k[j]) };
            self.p_g[j] = g1; self.p_k[j] = k1;
            let drive = (fp.drive + d[D_FILTER + j * F_D + 2]).max(0.1);
            if j == 1 && !p.parallel { for i in 0..n { f2l[i] += f1l[i]; f2r[i] += f1r[i]; } } // serial: filter 1 feeds filter 2
            for c in 0..chans {
                let buf: &mut [f32] = match (j, c) { (0, 0) => &mut f1l[..n], (0, _) => &mut f1r[..n], (_, 0) => &mut f2l[..n], _ => &mut f2r[..n] };
                match fp.kind {
                    FilterKind::Ladder => self.lad[j][c].run(buf, g0, g1, k0, k1, drive),
                    FilterKind::Off => {}
                    other => {
                        let mode = match other { FilterKind::Lp => SvfMode::Lp, FilterKind::Bp => SvfMode::Bp, FilterKind::Hp => SvfMode::Hp,
                                                 FilterKind::Notch => SvfMode::Notch, _ => SvfMode::Peak };
                        if drive != 1.0 { buf.iter_mut().for_each(|v| *v = hs_dsp::math::fast_tanh(*v * drive) / drive.max(1.0)); }
                        self.svf[j][c].run(buf, g0, g1, k0, k1, mode);
                    }
                }
            }
        }
        // the filter chain's output: serial → filter 2 if present, else filter 1; parallel → both
        let f2_on = p.filters[1].kind != FilterKind::Off;
        let (ol, or_): (&[f32], &[f32]) = if !p.parallel && f2_on { (&f2l[..n], &f2r[..n]) } else { (&f1l[..n], &f1r[..n]) };
        let par = p.parallel && f2_on;
        // amp and pan
        let vgain = 1.0 - p.vel_sens * (1.0 - self.vel);
        let amp1 = (p.amp_level + d[D_AMP]).max(0.0) * vgain * self.layer_gain;
        let pan1 = pan_gains((p.amp_pan + d[D_PAN] + self.layer_pan).clamp(-1.0, 1.0));
        let (amp0, pan0) = if self.fresh { (amp1, pan1) } else { (self.p_amp, self.p_pan) };
        self.p_amp = amp1; self.p_pan = pan1;
        let inv = 1.0 / n as f32;
        let mono = !p.stereo;
        for i in 0..n {
            let t = (i + 1) as f32 * inv;
            let a = (amp0 + (amp1 - amp0) * t) * self.ampenv[i];
            let gl = pan0.0 + (pan1.0 - pan0.0) * t; let gr = pan0.1 + (pan1.1 - pan0.1) * t;
            let (mut sl, mut sr_) = if mono { (ol[i], ol[i]) } else { (ol[i], or_[i]) };
            if par { if mono { sl += f2l[i]; sr_ += f2l[i]; } else { sl += f2l[i]; sr_ += f2r[i]; } }
            sl += dl[i]; sr_ += dr[i];
            // equal-power pan around centre: 0.7071 per side at pan 0 → keep unity at centre
            out_l[i] += sl * a * gl * std::f32::consts::SQRT_2;
            out_r[i] += sr_ * a * gr * std::f32::consts::SQRT_2;
        }
        self.fresh = false;
        if self.env[0].idle() { self.active = false; }
        self.active
    }
}
