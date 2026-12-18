# ENGINE — work log

# ENGINE-0 (ENGINE track, 2026-12-18): the architecture plan — tree hashes: no code changed (docs only)
- Sources read: the foundation plan of 2026-10-14 (`archive/HANDOFF-history.md` «STAGE 3 — FOUNDATION PLAN» §4, §5, §13b), `docs/full/BACKLOG.md` §7.10, §7.13, §7.14, `docs/core/BACKLOG.md` §7.3, §7.4, `docs/core/AUD1-design.md`, `docs/review/4-strategy.md` (REVIEW-1 had shelved the Rust core; the founder's new decision is over it).
- Web facts (2026-12-18): VST3 SDK MIT since 3.8; `vst3` crate (coupler-rs) MIT/Apache, `vst3-sys` GPLv3 (not used); ASIO SDK GPLv3 or Steinberg proprietary (founder decision); Ableton Link GPL-2+ or a licence from Ableton; MTS-ESP labelled 0BSD; Signalsmith Stretch MIT; no official CLAP in Ableton Live 12; webview plugin editors in Rust exist but are young (risk spiked in E0).
- The laptop: i5-3210M, 2 cores / 4 threads, AVX without AVX2/FMA, 16 GB, Windows 10; no Rust yet.
- Written: `docs/engine/PLAN.md`, `docs/engine/HANDOFF.md`, this log; a track line in `CLAUDE.md` and a row in `HANDOFF.md`.

# ENGINE-1 (ENGINE track, 2026-12-18): the first sound — tree hashes: core, apps unchanged (only `engine/`, `tools/check-licences.mjs`, `.gitignore`, docs)
- Toolchain: rustup (SHA-256 checked), GNU target (MSVC Build Tools failed: VC++ 14.42 runtime package broken on the laptop); MSYS2 MinGW-64 first on PATH.
- Crates: hs-dsp (19 tests), hs-model, hs-engine (13 tests), hs-tools (render, bench, licences + 1 test), hs-play (WASAPI, MIDI, load).
- Factory timbres: pad.warm, bass.round, bass.acid, lead.saw, keys.soft, pluck.glass, strings.wide, air.breath.
- Demos: 01-layers (three timbres on one trigger, own octaves and chains, shared reverb bus), 02-tunings (12-equal, 7-limit just, 19-equal, Bohlen-Pierce), 03-bass-lead, 04-strings (per-note expression), 05-fx-tour.
- Fixed on the way: a centred oscillator now unity per side (was −3 dB); spikes in the live load (45–81 %) fell to 25–43 % with MMCSS priority; per-sample `sin` in chorus/reverb → a rotor; the oversampler made polyphase; the shaper's tanh and ln cosh share one exp.
- `tools/check-licences.mjs`: skips `engine/target`, `engine/out`; Rust sources, Cargo manifests and the lock are our files (their crates: `hs-tools --bin licences`, `engine/THIRD-PARTY-CRATES.md`).

# ENGINE-2 (ENGINE track, 2026-12-18): MSVC repaired, the E0 spikes — tree hashes: core, apps unchanged (`engine/`, `tools/licences.json`, `THIRD-PARTY-LICENSES.md` (generated), docs)
- MSVC: the four 14.42.34226 runtime MSIs (installed by a third-party all-in-one pack from a deleted temp folder; cached copies gone) unregistered with a registry backup; 14.44 x64 repaired, x86 installed; Build Tools «modify» (VCTools + recommended) exit 0 in 11 min. Two admin prompts, the founder pressed «Да».
- Speed: code floor x86-64-v2 = as fast as target-cpu=native (41 %); the old baseline 49 %; WASM 43–44 %.
- Exclusive output 3.00 ms (144 frames, 32-bit int 24 valid, 48 kHz) on the Realtek; load like shared.
- Plugin: CLAP 20/0/24, VST3 47/0 (validators); Tauri window self-test round trip 3.1 ms median.
- Licences: 252 crates PASS after the per-crate decisions (listed in `engine/THIRD-PARTY-CRATES.md`); LIC1 PASS (the Studio icon registered).

# ENGINE-3 (ENGINE track, 2026-12-18): scenes, plugin macros and state — tree hashes: core b2239dbb153fad5a, apps/full 0148bb454440c3e3, apps/night 01e48ab7b26a947a, apps/light 0e63f269b74589a1, apps/space 9f935c6227ad1417 — unchanged (only `engine/` and docs)
- Format `handsong/scene` v1 (`engine/crates/hs-model/src/scene.rs`, the unused `layer.rs` replaced); builder `engine/crates/hs-engine/src/scene.rs`; event `FxParam`; `hs-model::factory` compiles the factory records in.
- Proof the builder equals the old code: the 5 demo WAVs bit-identical (`tools/.out/engine-3-render-before.txt` = `-after.txt`).
- Plugin: `shared.rs` (scene, 8 macros, state, pending/trash hand-over), CLAP params + state extensions, VST3 parameters (controller) + component state; validators CLAP 34/0/10, VST3 47/0 (`tools/.out/engine-3-*-validator.txt`).
- A test control caught a meaningless pass: two plays of one note differ by design (fresh phases); the test now compares fresh engines bit for bit.
- `hs-play`: `--scene`, channel → set, mod wheel → scene macro 1, `late`/`over` counters, `--stall-test` control (exclusive: late 1–2/s, over 1–5/s; shared: one per 2 s).
- Checks: cargo test 40 PASS (hs-dsp 19, hs-engine 15, hs-model 1, hs-plugin 3, licences 2); licences 252 crates PASS; static PASSED; data PASS 120/0; LIC1 PASS; studio self-test round trip median 2.7 ms, chord 9 voices.
