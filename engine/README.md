# Handsong engine (ENGINE track)

The new audio engine in Rust. Plan: `docs/engine/PLAN.md`; state: `docs/engine/HANDOFF.md`.

## Crates
- `crates/hs-dsp` — DSP kernels: band-limited wavetables, unison oscillators, ZDF filters (SVF, ladder), envelopes, LFOs and a rotor,
  noise, delay lines, the 2× half-band oversampler, FFT for tests.
- `crates/hs-model` — `passport.rs`: every field of a timbre with its unit and range or choices (editors draw from it); the file formats (timbre `handsong/timbre-va` v1, scene `handsong/scene` v1, project `handsong/project` v1, hands `handsong/hands` v1),
  serde JSON; `factory.rs` compiles the factory records into programs that run without this folder (a test keeps it equal to
  `factory/`); `project.rs` — a project folder with its journal: every edit written at once, undo/redo across restarts.
- `crates/hs-engine` — the runtime: compiled programs, voices (poly / mono / legato), timbre slots with chains, layer sets, buses with
  sends, the master's safety stage, effects (delay, chorus, reverb, eq, compressor, saturate, utility, flanger, phaser, tremolo,
  gate, limiter, split with parallel branches; the compressor and the gate take a side-chain key), wavetable sets; `scene.rs` builds an
  engine from a scene (the one path of the player, plugin, window and renderer; every mistake refused in words).
- `crates/hs-session` — the session above the engine (PLAN §7): the clock (tempo map, metre), the song player, offline render,
  loudness (BS.1770 / EBU R 128, true peak), WAV files (16/24-bit with dither, 32-bit float; read any PCM/float), MIDI files.
- `crates/hs-tools` — `render` (demo scenes → `out/*.wav`), `bench` (speed on this machine), `licences` (rule #32 over every crate).
- `crates/hs-play` — the engine live: WASAPI shared (cpal) or exclusive (`--exclusive`, 3 ms on the built-in Realtek), MIDI in, load.
- `crates/hs-wasm` — the engine as WebAssembly (SIMD128) for an AudioWorklet; `web/` holds its test page and the V8 bench.
- `crates/hs-plugin` — the engine as a CLAP and VST3 instrument (one DLL, two entry points); 8 automatable macro parameters and
  the state (`handsong/plugin-state` v1: the scene with copies of its timbres + the macro values) in `shared.rs`.
- `crates/hs-studio` — the desktop window (Tauri 2 + WebView2): our web UI in `ui/`, the engine native behind it. The Studio home
  (`HS_HOME`, else `%APPDATA%\Handsong Studio`) holds `projects/<name>/`, the person's own timbres `timbres/u.<id>.json` and
  `studio.json` (the last project; `HS_PROJECT` = open this folder instead). The window: projects (open, new from a factory scene,
  save as), macros, layers, every timbre's settings (drawn from the timbre passport), timbre slots (choose, add, remove, keep as
  mine), effect chains (+ a chain preset, keep a chain as mine: `chains/u.<id>.json`), tempo; undo/redo, save. The song: play / stop /
  to start, the position (bar, beat, tempo), the loop brace, tracks (mute, solo, set or bus, level), a take recorded from the keys
  into an armed track (written as one step when playing stops), a WAV imported as an audio track (copied into the project's
  `media/`), the notes and clips drawn over time (click: play from there), «Export WAV» (16 / 24-bit dithered, 32-bit float; into
  the project's `exports/`, with its LUFS and true peak), «Import MIDI» / «Export MIDI» (tuned notes as pitch bends), a click on every beat
  (`hs-session::click`, after the engine: never in an export), the recording delay (a tap test or by hand; kept per output device
  in `studio.json`; a take moves back by it, round the loop's seam to its end). A song-only edit swaps the song in; the engine is
  not rebuilt.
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
`render` again: no rebuild. A scene may carry a `song` (below); scene macros may have an `id` (a song lane names it).

## A song (`handsong/song` v1, inside a scene as `song`)
Time in beats (a quarter note). `tempo` [{beat, bpm, ramp}] (first at 0; `ramp`: even per beat to the next point; empty = the
scene's tempo), `metre` [{beat, num, den}] (on bar lines), `brace` {from, to, on} (the loop), `tracks` [{id, name, `set` (a layer
set of the scene), mute, solo, `notes` [{id, beat, len, hz, vel, `expr` [{dim 0..3, pts [[beat from the note's start, value]]}],
`bend` [[beat, cents]]}], `lanes` [{target, pts [[beat, value]], ramp}]}]. A lane's target is one of `scene_macro` (id), `slot` +
`macro`, `fx` + `param` (as scene macros), `gain` ("slot:<id>", "bus:<id>", "master"). The player (`hs-session`) compiles it to
sample frames (the tempo map in closed form, both ways), plays it on the audio thread without allocating — chase on play and seek,
the brace's seam released at its frame and chased from its start, a ramp lane every 64 frames, an edit while playing swapped in
with held notes kept —, and splits a buffer only when its events would not fit. Demo `09-song` (`demo.song`).

An audio track (`kind: "audio"`, `bus`, `gain`, `pan` as balance) plays `clips` [{id, `media` (a file name in the project's
`media/` folder), `beat`, `from` and `len` in seconds (audio is never stretched by the tempo), `gain`, `fade_in`, `fade_out` (S-curves)}].
The player computes each clip sample from the file at its exact frame (no state: seek, chase and the loop are exact); a file at
another rate is read through `hs-dsp::resample::Sinc` (windowed sinc, 32 zero crossings: 44.1 → 48 kHz error < −90 dB below
15 kHz, gain within 0.1 dB at 19 kHz; 96 → 48 kHz: 30 kHz falls under −85 dB); a clip across the loop's seam fades over 64 frames each side.
The clips reach their bus through `Engine::process_fed`. A missing file leaves its clip silent and named (`Compiled::missing`).

MIDI files (`hs-session::smf`, from the published SMF 1.0 specification): `read` takes format 0 and 1 (PPQ or SMPTE time, running
status, sysex skipped) into the tempo map, the metre (time signatures on bar lines) and one note track per file track (per channel
in format 0); keys are tuned from A4, the channel's pitch bend (range from RPN 0) goes into the note's pitch and its `bend`; offs pair
first in, first out. `write` gives format 1 at 960 ticks a beat: a ramp as tempo steps of 1/16 beat that each last exactly as long as
the ramp does there (time error: the microsecond rounding, at most 0.5 us a beat); a track in equal temperament takes one channel, a
tuned track rotates its notes over channels of their own with a pitch bend each (range +/-2 semitones or what the bends need), so a
tuning comes back within half a bend step (0.0122 cents). Everything left out or changed is said in words (`words`).

A note may carry `group` (notes played as one chord share it; the editor moves them together, the sound ignores it);
`Track::chords(tol)` finds the chords: shared groups, and unmarked notes starting within `tol` beats of each other (imported MIDI).

## Hands (`handsong/hands` v1, inside a scene as `hands`, or a file of its own)
The tracker gives per hand x, y (0..1 of the picture), z (depth) and four pinches (thumb + index, middle, ring, little). Any of
these can drive anything (the founder's E5 decision). `plays` [{id, `hand` any/left/right, `finger` (none = while any finger is pinched, one voice: Light's theremin), `sets` (one or several layer
sets sound together), `field` {axis, base_hz, period_cents, `steps` (cents in the period: any tuning), lo, hi (cells), flip, rows,
row_axis, row_shift, row_flip}, `chord` (steps above the played one: the chords MODE — the same sound, the notes one group),
`vel` {axis or fixed}, `slide` off/step/glide (in a band field glide is Full's theremin, `Field::theremin`, checked against Full's own
`thereminHz`: 308 lines, 78 848 heights), `expr` [{axis, dim, span, bipolar}] (motion from the pinch point → per-note
expression)}]; `controls` [{id, hand, finger (none = whenever the hand is seen), `axis` x/y/z/pinch, `mode` abs (follow) / rel
(grab: the pinch takes the value where it stands, release leaves it), `input` [lo, hi], `dead` (a middle band reading exactly 0.5),
`curve`, `smooth_ms` (one pole in real time), `gain` (grab), `start`, `rest`, `targets` [{a lane target, from, to}]}]; `grace_ms`
keeps what a hand holds through dropped frames. `hs-session::hands::Resolver` compiles it against a built scene (every name
refused in words; two controls on one target are named) and turns each frame into engine events plus `Played` notes for the
recorder. A scene without its own uses `hands::basic` (as Light: the right hand's four fingers play C major in Full's bands by height; the left hand's index and middle grab the first two macros, up = more).

The Studio's **Hands window** (ENGINE-18, design variant 2 «hand at the centre»; `ui/hands.html`, opened by `open_window`) edits this
record: per finger of the chosen hand four slots — X, Y, depth and the pinch — and the whole hand's X, Y, depth (finger none).
A pinch slot is the play of that hand and finger (the sounds it plays), an axis slot the control of that hand, finger and axis
(its targets with their ranges). The things to assign come from `hand_targets` (layer sets; scene macros, timbre macros, levels,
the chains' own effect parameters with their ranges; parameters set once are left out). Drag onto a slot or choose a slot and
click; the chosen slot's settings on the right (control: range per target, follow / grab, smoothing, dead zone, curve, start,
stays / goes back, invert; play: axis, scale and key, cells, single notes / Full's chord / steps, slide, loudness). Each change is
one `/hands` edit (undo); the engine's check refuses a wrong record in words. Light's fonts are served by the program from
`apps/light/fonts` (`hsv://…/fonts/`, no copy).

A field may also lie in **bands** (`layout: "bands"`, ENGINE-20): Handsong Full's rectangles — the scale's notes in bands
stacked along the axis (band 0 at the bottom of the picture), `k` notes a band, one per finger (Full's `rectLayout`: 4, 3 or 2 a
band, the period's top note doubled where it evens the bands, at most 12 note bands, a register band below them when not every
register is shown; `reg` = the window's register, `shift` = registers added, Light's octave arrows). The hand's height picks the
band with Full's hysteresis (a neighbouring band only past 16 % of a band from the border); the pinching finger picks its note;
the frequency is Full's own for that (degree, register). Every layout, slot and band choice is checked against Full's own code
(`every_band_is_fulls`: 77 modes, 2 912 slots, 62 181 heights; two CONTROLS must differ). Two factory scenes play as Light does:
**«Play like Light»** (`scene.light`: the right hand plays the bands, its x the level, its depth its own reverb; the left hand's
four fingers, grabbed and moved up, raise delay, vibrato, tremolo and brightness) and **«Two hands like Light»**
(`scene.light-two`: both hands play, each loudest at its own edge and quietest toward the centre, each depth its own reverb).
The tracker uses Light's pinch distances (on below 0.25 / 0.25 / 0.27 / 0.29, off above 0.31 / 0.31 / 0.33 / 0.35).

The Studio's **Play window** (ENGINE-20; `ui/play.html`, opened by `open_window`, maximised) is the playing screen: the camera
picture fills it, mirrored; the hands record's field over it, drawn in the same crop the engine reads positions in (the hands'
x and y are remapped into the visible part of the picture; as Full, the crop leaves 12 % of the frame on every side unseen, so a hand at
the screen's edge is still in the camera's view — ENGINE-21); the hands as points with the tips larger; Light's rings where the
thumb meets each sounding finger (inner 16 + 6·level, outer growing with the hand's reverb; a released note's rings melt in 0.5 s),
on the effects hand in its effect's colour; each named control as a bar at its hand's edge, in the knuckles' order (levels are heard,
not drawn); while no hand is in view (or a menu is open), the key with A4 and the scale on top and buttons below. Picture and points
are one camera frame: the tracker snapshots each frame once (an ImageBitmap), detects on it and draws that very snapshot (as Handsong's
core, rule #8 — ENGINE-22; before, the live video ran a frame ahead of the points). Commands `field_view` (the bands with their note
names, degrees, each degree's cents and the period) and `hands_frame`'s `held`.

Light's menus in the Play window (ENGINE-22; `ui/light.js`, pure): a Light STATE (mode, key, A4, field bands / rows, each hand's
function effects / notes / hold / theremin and octave) becomes the scene's hands record in one `/hands` edit, and reads back from it.
Sheets: Key (12 keys spelled by theory in the mode in play — `ui/spelling.js`, Light's spelling copied —, A4 432 / 440 / 442 and ±),
Scale (Light's 19 modes by Full's groups — `ui/lightmodes.js` — and all of Full's modes under them), Sound (a timbre per playing hand,
in Light's groups and order — `light.js SOUND_GROUPS`; a bass moves the hand an octave down while the octave is the sound's own;
`slot_timbre` on lh / rh), Hands (functions, octave arrows with the range named, the field). They drive a scene laid out like Light
(slots lh / rh, sets left / right, a reverb bus per hand, chorus / tremolo / delay / eq on the master); any other scene gets the key
and scale menus and an offer to open «Play like Light». The field's names are spelled by theory where the mode is 12-note.

The Studio's **Sound window** (ENGINE-19, design variant 1 «pedal board»; `ui/sound.html`, opened by `open_window`) edits the
chains: on the left every place a chain lives — everything (the master), each bus, each timbre with its card —; in the middle
that place's chain from IN to OUT as pedals (knobs: drag up or down, double-click to type, arrow keys; heard while moving through
`preview`, written once when let go through `edit`; note values as a menu; a split's branches inside it; add, move, remove, the
side-chain choice); under a knob the hand that moves it (from the hands record); below, the whole path of each timbre in words to
the speakers. Every change is one journal step (undo / redo).

The Play window's **Sensitivity** sheet (Light's): the hand set-up (`ui/handcal.js` = core's CORE-1/6 laws and routine, copied;
`ui/handsetup.js`: the nearest point held 2 s, kept per camera — its name hashed — in the window's storage, numbers only; no hand
plays while it runs; offered once after a minute of playing), the hand travel (`tracker.setDepth`: the depth law's range × 2^travel,
or the calibrated law; travel 0 without a set-up = the plain law to the bit) and the effects' strength (the grabs' gain 1.43 × 2^v,
an edit of the hands record).
**Languages** (ENGINE-25): English and Russian. `ui/lang.js` is loaded first by every window: `tr('English', 'Русский')` in the
scripts, `data-ru` (and `data-ru-title`, `-placeholder`, `-aria-label`) in the markup. Commands `lang` / `set_lang {lang, keep}`:
the choice is kept in studio.json (`lang`); not chosen = the system's language (a self-test run stays English); the view's names
(timbres, scenes, chain presets) come in it; `modes` carries every name of a mode (`names`).
Every factory timbre stands at one loudness: the same C4 (`portrait::middle_c`) measured — loudest 400 ms within 6 dB of the factory's
median, true peak under 0 dBTP (test `every_factory_timbre_stands_at_one_loudness`).
A **timbre card** is the picture of a timbre's own sound: `hs-session::portrait` plays one C4 note of the timbre alone, offline
(1 s held, 1.6 s rendered at 48 kHz), and measures 40 frames × 24 log bands (60 Hz–12 kHz, FFT 2048, Hann, 60 dB range), the
loudness per frame and the spectral centroid; the window draws it (`ui/cards.js`: glow = spectrum over time, line = loudness,
colour = brightness) and keeps it as a PNG in the Studio home, `cards/<id>-<hash of the timbre>.png` (an edited timbre gets a new
card). Commands `timbre_portrait`, `timbre_card`, `timbre_card_save` (a PNG signature, under 4 MB, written atomically).

## Tunings and modes (Handsong Full's, `hs-model::tuning`)
Full's 18 tunings and 77 modes are read from `core/data` (compiled in, never changed: `tuning_files.rs` follows `core/data/index.json`,
a test checks it). A `View` = a mode at a key (any integer; 0 = C), the key's cents (only where the tuning is not named by the 12
or 24 notes), «tuned from» (only the tunable grid) and A4: `lead_hz(deg, oct)`, `bass_hz` (A/4), `step_hz(k)` (degrees counted
on through the registers, no top-tonic duplicate) — Full's `pitchHz` with its operations in the same order. Parity: the test runs
Full's own `core/scales.js` in node (`engine/tools/pitch-table.mjs`) over 85 280 frequencies (every mode, 5 keys, the key's cents,
3 A4s, every «tuned from», melody and bass, degrees −1..n+2, registers 0..3): half the same double, the worst 4 ulp (bound 8:
V8's `Math.pow` and the platform's `powf` differ; 4 ulp ≈ 1e-12 cent); CONTROLS — key off by one, «tuned from» ignored, the
key's cents dropped, the bass an octave pair too high — all far outside. A hands field may name a mode: `field.mode` {id, key,
key_cents, tuned_from, a4, chord_mode}; its steps are the mode's degrees.

Chords and names are Full's too (ENGINE-17). The 8 palettes and 4 chord-mode sets are compiled in; a view carries its chord mode
(`Library::with_chord_mode`; Full's view lays the chord mode's fields over the mode's). `chord_hz(deg, oct, seventh, type)` is
Full's live path: the root's tuning index, the type that sounds there (`chord_at_root`: Partch «as on an instrument» plays the
root alone where a type does not lie in its 43 pitches), then `chordNotesAt` with its gates in Full's order (a fixed grid's steps,
ratios on a table's root or an adaptive non-octave tuning's, an equal tuning's steps; without a type the mode's rule in its
nominal equal steps). Parity: 205 696 chords (every mode with chords, every chord mode, every palette type, the rule with and
without the seventh, degrees −1..n+1, registers 0..3, keys, cents, A4, «tuned from»): the same note count always, the worst 4 ulp;
CONTROLS — key, seventh, chord mode, root alone — none lands. Names: `degree_label`, `row_label`, `step_name`, `chord_label`
(the two schemes of a view: pitches and degrees) — 19 551 strings against Full's, all the same; CONTROL key + 1. A hands play
may play Full's chord (`full_chord` {family, label = the type's English label, seventh, oct}; none = the mode's rule); a slide to
a root where the chord has another size attacks it anew in the same group.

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
