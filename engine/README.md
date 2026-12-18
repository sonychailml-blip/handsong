# Handsong engine (ENGINE track)

The new audio engine in Rust. Plan: `docs/engine/PLAN.md`; state: `docs/engine/HANDOFF.md`.

## Crates
- `crates/hs-dsp` — DSP kernels: band-limited wavetables, unison oscillators, ZDF filters (SVF, ladder), envelopes, LFOs and a rotor,
  noise, delay lines, the 2× half-band oversampler, FFT for tests.
- `crates/hs-model` — `passport.rs`: every field of a timbre with its unit and range or choices (editors draw from it); the file formats (timbre `handsong/timbre-va` v1, scene `handsong/scene` v1, project `handsong/project` v1),
  serde JSON; `factory.rs` compiles the factory records into programs that run without this folder (a test keeps it equal to
  `factory/`); `project.rs` — a project folder with its journal: every edit written at once, undo/redo across restarts.
- `crates/hs-engine` — the runtime: compiled programs, voices (poly / mono / legato), timbre slots with chains, layer sets, buses with
  sends, the master's safety stage, effects (delay, chorus, reverb, eq, compressor, saturate, utility, flanger, phaser, tremolo,
  gate, limiter, split with parallel branches; the compressor and the gate take a side-chain key), wavetable sets; `scene.rs` builds an
  engine from a scene (the one path of the player, plugin, window and renderer; every mistake refused in words).
- `crates/hs-tools` — `render` (demo scenes → `out/*.wav`), `bench` (speed on this machine), `licences` (rule #32 over every crate).
- `crates/hs-play` — the engine live: WASAPI shared (cpal) or exclusive (`--exclusive`, 3 ms on the built-in Realtek), MIDI in, load.
- `crates/hs-wasm` — the engine as WebAssembly (SIMD128) for an AudioWorklet; `web/` holds its test page and the V8 bench.
- `crates/hs-plugin` — the engine as a CLAP and VST3 instrument (one DLL, two entry points); 8 automatable macro parameters and
  the state (`handsong/plugin-state` v1: the scene with copies of its timbres + the macro values) in `shared.rs`.
- `crates/hs-studio` — the desktop window (Tauri 2 + WebView2): our web UI in `ui/`, the engine native behind it. The Studio home
  (`HS_HOME`, else `%APPDATA%\Handsong Studio`) holds `projects/<name>/`, the person's own timbres `timbres/u.<id>.json` and
  `studio.json` (the last project; `HS_PROJECT` = open this folder instead). The window: projects (open, new from a factory scene,
  save as), macros, layers, every timbre's settings (drawn from the timbre passport), timbre slots (choose, add, remove, keep as
  mine), effect chains (+ a chain preset, keep a chain as mine: `chains/u.<id>.json`), tempo; undo/redo, save.
- `factory/timbres/*.json` — factory timbre records; `factory/scenes/*.json` — factory scenes (`scene.three-octaves`: the plugin's
  and the window's; `scene.player`: the player's; `demo.*`: the renderer's — the scores stay in `render.rs`); `factory/chains/*.json`
  — chain presets (`handsong/chain` v1: id, name, tags, `chain`; no side-chain key anywhere inside, refused). File name = id.

## A scene (`handsong/scene` v1)
`buses` (id, `out` = "master" or a bus, `gain`, `chain`, `sends` [{to, level}]; built in the listed order wherever it allows, a loop
refused), `master` {gain, chain}, `slots` (id, `timbre` id, `bus`, `gain`, `chain`), `sets` (id, name, `layers` [{slot, octave, semi,
cents, ratio, level, pan}]), `macros` (name, value 0..1, `to` [{slot + macro n} or {fx: "slot:<id>/<n>" | "bus:<id>/<n>" | "master/<n>",
param, from, to}]), `timbres` (optional full copies; used before the library). A chain = [{kind, set: {param: value}}], parameters
in their units, only those that differ from the defaults; a compressor or gate on a bus or the master may name a side-chain `key`
(another bus it listens to: ducking) — that bus is processed first, so a key against the bus order is refused as a loop. A `split`
holds `branches` (up to 8, each a chain; an empty branch = the clean signal), sums them and scales the sum by `out` (dB): clean +
driven, two delays side by side; splits nest two deep, a branch takes no side-chain key; a branch's parameter edit rebuilds, the
split's own `out` is live. `tempo` (bpm, default 120) drives every synced delay, tremolo and LFO. Edit a `demo.*` file and run
`render` again: no rebuild.

## Latency compensation, quality, tempo
An effect may delay its signal (`saturate`: 31 samples at 2×, 79 at 4×; every other effect 0). The builder aligns every path that
meets: a split delays its faster branches; each bus waits for its slowest input (slot chains, other buses, sends), so a clean path and
a saturated one sum without a comb; the master's total is the engine's latency, reported to the host (CLAP `latency`, VST3
`getLatencySamples`) and shown in the window. `saturate.quality` (0 = 2×, 1 = 4× with a steeper 127-tap outer stage) and a timbre's
`voice.quality: "high"` (FM oscillators at twice the rate, then a half-band downsampler; `bell.fm`, `keys.fm-tine`) are set once:
changing them rebuilds, and no macro may move them. Tempo: `delay.sync_l/sync_r`, `tremolo.sync` (0 = off, else a division
1/32 … 1/1 incl. triplets and dotted) and a timbre LFO's `sync` follow the scene's `tempo`; a live tempo change is an event; the plugin
takes the host's tempo (CLAP transport, VST3 process context) whenever the host sends one.

## FM in a timbre
Each of the four oscillators may be phase-modulated by another (`fm_from` 1..4, index `fm` in radians, modulation destination
`oscN.fm`), feed back on itself (`feedback`, radians) and run at an exact frequency `ratio`; any algorithm of the four, a loop
refused. A modulator at level 0 is heard only through its carrier. Factory: `keys.fm-tine`, `bell.fm`, `bass.fm`.

## Wavetables in a timbre
An oscillator with `shape: "table"` plays a wavetable: `table` names a factory set (`sine-saw`, `organ` (drawbars), `vowel`, `digital`,
`pwm`; five frames each) or `own` — the frames drawn as harmonic amplitudes in `harmonics` (up to 2 frames × 32 in the window,
256 harmonics in the file; nothing drawn = a sine). `morph` 0..1 moves smoothly across the frames (destination `oscN.morph`). Every
frame is scaled to a peak of 1, so a morph keeps its loudness. Built once per sample rate and shared (`hs-engine/src/wavesets.rs`).
Factory: `pad.vowel` (macro «Vowel»), `keys.organ-table`; demo `08-tables` (with a split).

## A project (`handsong/project` v2)
A folder: `project.json` (the scene, the journal it goes with and `journal_at`, written atomically) and the journal (`journal.jsonl`,
after a compaction `journal-<n>.jsonl`; version 1 = `journal.jsonl`; one line per step, flushed at once:
`do` with the edit and its inverse, `undo`, `redo`). An edit is `set` / `unset` / `insert` / `remove` at a path in the scene — a segment
names an object key, an array number or an array item's `id` (`/slots/pad/chain/0/set/mix`) — or a `group`. Opening = the snapshot +
the lines after it, so nothing is lost in a crash; a cut-off last line is dropped with a note, a damaged line elsewhere is refused.
Every edit is checked before it is written (the caller's check: «does it build?»). `scene::live_change` turns an edit into a live
change when it only moves values — effect parameters, scene macros, slot / bus / master levels, sends, a layer's transpose, level and
pan (events), or a timbre's settings (a new program per slot, swapped in place by `Engine::swap_program`, then the scene macros sent
again) — each bit-identical to rebuilding; a timbre's voice mode or polyphony, ids and every other insert or remove ask for a rebuild. `compact(keep)` keeps the last `keep`
undo steps and the redo tail: the new journal is written and flushed, then the snapshot switches to it in one rename, then the old
one is removed — a stop at any moment leaves a whole pair; only the named journal is ever read. The Studio compacts a journal of more
than 2000 lines on open (the last 500 steps stay).

## Building on the founder's laptop (Windows, MSVC since ENGINE-2)
The Microsoft Build Tools 2022 (MSVC 14.44, Windows SDK 10.0.26100, CMake) work since ENGINE-2 (a broken VC++ 14.42 registration was
removed; backup in `tools/.out/vcfix-backup/`). Rust's default toolchain is `stable-x86_64-pc-windows-msvc`; the GNU one stays installed.
`.cargo/config.toml` sets the code floor (x86-64-v2) and WebAssembly SIMD.

```sh
cd engine
cargo test --workspace                                   # every kernel, engine and tool test
cargo run --release -p hs-tools --bin render             # demo WAVs into engine/out/
cargo run --release -p hs-tools --bin bench              # speed per voice, per effect, the PLAN §10 scene
cargo run -p hs-tools --bin licences -- --write          # licence check; writes THIRD-PARTY-CRATES.md
cargo run --release -p hs-play -- --demo [--exclusive]   # live; --scene ID|FILE; --mute measures without sound; --edo 19 for 19 equal
                                                         # each second: load, voices, late (a callback over 1.8 buffers late), over;
                                                         # --stall-test proves both counters count
cargo build --release -p hs-wasm --target wasm32-unknown-unknown && node web/bench.mjs && node web/scene-check.mjs
cargo build --release -p hs-plugin                       # then bundle (below) and validate
cargo build --release -p hs-studio && HS_SELFTEST=1 HS_HOME=<an empty folder> target/release/hs-studio.exe
```

Plugin bundles (from `target/release/hs_plugin.dll`): `target/plugins/HandsongEngine.clap` (a copy) and
`target/plugins/HandsongEngine.vst3/Contents/x86_64-win/HandsongEngine.vst3` (a copy). Validators: `clap-validator validate <.clap>`
(installed by `cargo install --git https://github.com/free-audio/clap-validator`); Steinberg's `validator.exe` built from the MIT
VST3 SDK in `C:\Users\chail\hs-dev\` (CMake, target `validator`, VSTGUI off).

Double-click files for the founder: `play-demo.bat` (30 s, shared), `play-demo-fast.bat` (exclusive, 3 ms), `studio.bat` (the test
window), `install-plugin.bat` (copies the VST3 into the system folder; asks for permission).
