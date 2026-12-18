# Handsong engine (ENGINE track)

The new audio engine in Rust. Plan: `docs/engine/PLAN.md`; state: `docs/engine/HANDOFF.md`.

## Crates
- `crates/hs-dsp` — DSP kernels: band-limited wavetables, unison oscillators, ZDF filters (SVF, ladder), envelopes, LFOs and a rotor,
  noise, delay lines, the 2× half-band oversampler, FFT for tests.
- `crates/hs-model` — the file formats (timbre `handsong/timbre-va` v1, layers and layer sets), serde JSON.
- `crates/hs-engine` — the runtime: compiled programs, voices (poly / mono / legato), timbre slots with chains, layer sets, buses with
  sends, the master's safety stage, effects (delay, chorus, reverb, eq, compressor, saturate, utility).
- `crates/hs-tools` — `render` (demo scenes → `out/*.wav`), `bench` (speed on this machine), `licences` (rule #32 over every crate).
- `crates/hs-play` — the engine live: WASAPI output, every MIDI input, the load readout.
- `factory/timbres/*.json` — factory timbre records.

## Building on the founder's laptop (Windows, GNU toolchain)
The MSVC build tools could not be installed (a broken VC++ 14.42 runtime package), so the toolchain is `stable-x86_64-pc-windows-gnu`.
The 64-bit MinGW of MSYS2 must come first on PATH (the older `C:\mingw32` has a 32-bit `dlltool` that breaks `windows` crates):

```sh
export PATH="/c/msys64/mingw64/bin:$HOME/.cargo/bin:$PATH"
cd engine
cargo test --workspace                       # every kernel and engine test
cargo run --release -p hs-tools --bin render # demo WAVs into engine/out/
cargo run --release -p hs-tools --bin bench  # speed per voice, per effect, the PLAN §10 scene
cargo run -p hs-tools --bin licences -- --write   # licence check; writes THIRD-PARTY-CRATES.md
cargo run --release -p hs-play -- --demo     # live; --mute measures without sound; --edo 19 for 19 equal
```

`play-demo.bat` runs the built player for 30 seconds (double-click).
