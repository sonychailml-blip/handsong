# Handsong engine (ENGINE track)

The new audio engine in Rust. Plan: `docs/engine/PLAN.md`; state: `docs/engine/HANDOFF.md`.

## Crates
- `crates/hs-dsp` — DSP kernels: band-limited wavetables, unison oscillators, ZDF filters (SVF, ladder), envelopes, LFOs and a rotor,
  noise, delay lines, the 2× half-band oversampler, FFT for tests.
- `crates/hs-model` — the file formats (timbre `handsong/timbre-va` v1, layers and layer sets), serde JSON.
- `crates/hs-engine` — the runtime: compiled programs, voices (poly / mono / legato), timbre slots with chains, layer sets, buses with
  sends, the master's safety stage, effects (delay, chorus, reverb, eq, compressor, saturate, utility).
- `crates/hs-tools` — `render` (demo scenes → `out/*.wav`), `bench` (speed on this machine), `licences` (rule #32 over every crate).
- `crates/hs-play` — the engine live: WASAPI shared (cpal) or exclusive (`--exclusive`, 3 ms on the built-in Realtek), MIDI in, load.
- `crates/hs-wasm` — the engine as WebAssembly (SIMD128) for an AudioWorklet; `web/` holds its test page and the V8 bench.
- `crates/hs-plugin` — the engine as a CLAP and VST3 instrument (one DLL, two entry points).
- `crates/hs-studio` — the desktop window spike (Tauri 2 + WebView2): our web UI in `ui/`, the engine native behind it.
- `factory/timbres/*.json` — factory timbre records.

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
cargo run --release -p hs-play -- --demo [--exclusive]   # live; --mute measures without sound; --edo 19 for 19 equal
cargo build --release -p hs-wasm --target wasm32-unknown-unknown && node web/bench.mjs
cargo build --release -p hs-plugin                       # then bundle (below) and validate
cargo build --release -p hs-studio && HS_SELFTEST=1 target/release/hs-studio.exe
```

Plugin bundles (from `target/release/hs_plugin.dll`): `target/plugins/HandsongEngine.clap` (a copy) and
`target/plugins/HandsongEngine.vst3/Contents/x86_64-win/HandsongEngine.vst3` (a copy). Validators: `clap-validator validate <.clap>`
(installed by `cargo install --git https://github.com/free-audio/clap-validator`); Steinberg's `validator.exe` built from the MIT
VST3 SDK in `C:\Users\chail\hs-dev\` (CMake, target `validator`, VSTGUI off).

Double-click files for the founder: `play-demo.bat` (30 s, shared), `play-demo-fast.bat` (exclusive, 3 ms), `studio.bat` (the test
window), `install-plugin.bat` (copies the VST3 into the system folder; asks for permission).
