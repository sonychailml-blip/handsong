# ENGINE — handoff (the new audio engine and the constructor architecture)

Read: `docs/engine/PLAN.md` (the plan; its Russian summary is for the founder), then this file.

## Where it stands
- `ENGINE-0` (2026-12-18): PLAN ONLY — the architecture written (`docs/engine/PLAN.md`).
- `ENGINE-1` (2026-12-18): E0 (most) + E1 + parts of E2/E3 — the first sound. `engine/` cargo workspace, 5 crates (`engine/README.md`):
  DSP kernels with tests (alias-free saw < −90 dB, pitch < 0.01 cent in any tuning, ladder within 0.3 dB of its prototype, half-band
  images < −90 dB); the `handsong/timbre-va` v1 format; the runtime (poly / mono / legato + glide, layer sets — one trigger, several
  timbres each in its own octave —, slot chains in any order, buses with sends, sample-accurate events, per-note expression, macros,
  the master's safety stage); 7 effects; 8 factory timbres; 5 demo WAVs (`engine/out/`, git-ignored); live WASAPI + MIDI (`hs-play`,
  MMCSS «Pro Audio» priority, our own call — cpal's option uses an MPL crate); a crate licence check (34 crates PASS).
  Speed on the founder's laptop: PLAN §10 scene 57.5–58.5 % of one core (target ≤ 60 %, MET, scalar code, a busy machine).
- Toolchain: GNU Rust (`stable-x86_64-pc-windows-gnu`) — the MSVC Build Tools failed on a broken VC++ 14.42 package; MSYS2's 64-bit
  MinGW must lead PATH (`engine/README.md`). C/C++ pieces (VST3 SDK validator, Tauri's WebView2 loader) to be checked on GNU at E0's spikes.
- Next: E0 spikes (Tauri window with our UI + camera; VST3/CLAP skeleton in a host; WASM in an AudioWorklet), SIMD voices (E2),
  side-chain, latency compensation (saturate reports 31 samples, not yet compensated), live graph swap (E3), formats + journal (E4).

## Founder's decisions (2026-12-18)
- The goal: a working instrument and a constructor in everything (own timbres; chains in any order on a layer, timbre, group, track or
  master; several timbres on one gesture, each in its octave; any motion → any parameter), clear on screen.
- Native first: a desktop app AND a plugin (Ableton: VST3) AND the browser if it never caps quality. Speed first; a heavy engine is fine.
  Floor: a 5–6-year-old laptop and the founder's i5-3210M (AVX, no AVX2). Phones are not a target.
- No A/B with today's sound: the old engine is not a reference.
- Audio tracks, the editor, projects as files to reopen — in the base from day one. The sampler's timing is open.
- Rust (Claude's choice, asked by the founder); permission to install and run Rust and the Windows build tools.
- Full, Night, Light, Space unchanged by this track.

## Known limits (ENGINE-1)
- WASAPI shared mode only: 10 ms buffers (480 frames) whatever is asked; lower latency needs WASAPI exclusive / IAudioClient3 (ours) or
  ASIO (the SDK's licence is the founder's decision).
- Saturation aliasing −41.6 dB worst case (24 dB drive, 5.3 kHz; a plain tanh −14.8 dB); a 4× «high quality» mode later.
- Effect chains on slots run ~12 s after the last voice, then stop when silent; the reverb's own tail detection comes with E3.

## Open questions for the founder (PLAN §14)
ASIO (▶ WASAPI first) · which Ableton for E9 · a Mac and signing later · names (▶ `apps/studio/`, «Handsong Studio», `ENGINE-n`).
