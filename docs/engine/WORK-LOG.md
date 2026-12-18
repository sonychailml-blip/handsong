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

# ENGINE-4 (ENGINE track, 2026-12-18): faster oscillators, projects with a journal, live edits, scenes in WebAssembly — tree hashes: core, apps unchanged (only `engine/` and docs)
- Oscillator: `WaveTable::level_slice` + `morph_split` + `hermite` (same arithmetic as `read`, the index masked, a fixed-size slice: no bounds check per sample); the per-sample `match` and morph split hoisted. Demo WAVs bit-identical (`tools/.out/engine-3-render-osc.txt` = `-before.txt`; a failed build first left the old WAVs in place — caught, the WAVs deleted and rendered again). Bench: `tools/.out/engine-3-bench-before.txt` → `engine-3-bench-osc.txt` (voices −6…10 %, §10 scene 41.9 → 37.7 %).
- `hs-model::project`: `Edit` (set / unset / insert / remove / group), `apply` returns the inverse; `Project` create / open / edit / undo / redo / save. Tests: every edit undoes to the exact scene (and a failing group leaves nothing half-done); crash → reopen → same scene, undo past the restart and past a save; a refused edit writes nothing; a cut-off last line dropped with a note; a damaged middle line refused (the control).
- `hs_engine::scene::live_edit` + `fx::params_of` (passports without making an effect); test: three edits live = rebuilt, bit for bit, each with a control that the edit changes the sound; structural edits ask for a rebuild.
- hs-wasm: `hs_scene`, `hs_sets`, `hs_macro`, `hs_error`; `web/worklet.js` and `page.js` play scene.three-octaves; `web/scene-check.mjs` PASS (5); `web/bench.mjs` 38.0 %.
- hs-studio on a project: commands `project`, `preview`, `edit`, `undo`, `redo`, `save`; `Project::applied` (the edit the last step applied, the inverse for an undo) decides live or rebuild; events and engine hand-over through fixed-size `sync_channel`s (an old engine waits in fixed slots for the trash channel; the main thread empties it). Self-test (`tools/.out/engine-4-studio-selftest*.txt`): round trip median 2.6 ms; edit live, macro live, undo ×2 back, redo: OK; a second run on the same folder: OK, 12 journal lines.
- Checks: cargo test 44 PASS (hs-dsp 19, hs-engine 16, hs-model 4, hs-plugin 3, licences 2); licences 252 PASS; static PASSED; LIC1 PASS; data PASS 120/0.

# ENGINE-5 (ENGINE track, 2026-12-18): structure editing in the window — tree hashes: core, apps unchanged (only `engine/crates/hs-studio/` and docs)
- Commands `change` (any edit the page builds; used for insert / remove of an effect) and `move_fx` (one group step: remove + insert of the same record); the view lists every slot, bus and the master (empty chains too) and the effect kinds.
- The audio thread counts the engines it takes over (`stats.swaps`); the self-test asserts exactly 6 for six rebuilds (a voices count alone could not fail: the old engine has the same three timbres).
- Self-test (`tools/.out/engine-5-studio-selftest.txt`): round trip median 2.9 ms; journal OK; structure: add ×2, move, undo ×3 — 6 engines taken over, a note in the newest: 3 voices: OK.

# ENGINE-6 (ENGINE track, 2026-12-18): the sound built in the window — tree hashes: core b2239dbb153fad5a, apps/full 0148bb454440c3e3, apps/night 01e48ab7b26a947a, apps/light 0e63f269b74589a1, apps/space 9f935c6227ad1417 — unchanged (only `engine/` and docs)
- `hs-model/src/passport.rs`: the timbre passport (sections, fields, units, ranges, choices; `outside()`); test: the factory timbres lie inside, every record field has a control, CONTROL: three bad values caught.
- `hs-engine`: events `SlotGain`, `BusGain`, `SendLevel`, `Layer` (sounding notes take level and pan); `Engine::swap_program` (real-time safe swap, refused when the voice mode or count changes) + `Voice::update`; `scene::live_change` / `Map` / `LiveChange` replace the free `live_edit` (`Built::live_edit` kept for events-only). Tests: 14 edits live = rebuilt bit for bit, each with a control that it changes the sound; CONTROL: without the scene macros sent again a swap differs from a rebuild; 6 structural edits rebuild; a sounding note falls quiet on layer level 0 and survives a unison change; the passport's modulation names = the engine's.
- `hs-studio`: messages `Prog(slot, Box<Program>)` (old programs to the trash like old engines; `stats.progs` counts them); `Value` edits (choices, switches); commands `slot_timbre`, `slot_add`, `slot_remove` (layers and macro targets with it; refused for a set's only layer), `timbre_save_as` (`u.<random>`, atomic file), `project_new` / `project_open` / `project_save_as` (names checked), the last project remembered; an opened project carries every timbre it names. Page: projects bar, macros, layers, timbres (settings from the passport, log sliders for Hz/ms), effects.
- Self-test (`tools/.out/engine-6-studio-selftest.txt`, release; debug ×3 the same): all OK — timbre live ×2 = 2 programs, 0 engines; polyphony = 1 engine; slots 4 → 3 voices; «My pad» kept; undo ×7 = the exact scene; projects save as / new / open; a bad name refused. Once (the first debug run) a JavaScript TypeError in the first block; not seen again in 4 runs — not explained.
- Checks: cargo test --workspace 48 PASS (hs-dsp 19, hs-engine 19, hs-model 5, hs-plugin 3, licences 2), no warnings; static PASSED; data PASS 120/0.
