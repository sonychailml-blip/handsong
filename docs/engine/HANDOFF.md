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
- `ENGINE-2` (2026-12-18): MSVC repaired + the three E0 spikes, all PASS. Founder away, autonomy granted («можешь брать и то на что
  как будто нужен мой ответ да … потом исправим»). (1) MSVC: the broken VC++ 14.42 registration removed (backup `tools/.out/vcfix-backup/`),
  14.44 runtimes + Build Tools 17.14 complete; Rust default → MSVC; code floor x86-64-v2 (`engine/.cargo/config.toml`): PLAN §10 scene
  49 → 40.8 % of one core. (2) WASAPI exclusive (`hs-play --exclusive`, `wasapi` crate MIT): 3.00 ms period on the built-in Realtek
  (shared: 10 ms). (3) Browser (`hs-wasm`, SIMD128): the §10 scene 43.2 % in V8 vs 40.8 % native → the browser tier is viable;
  test page `engine/web/`. (4) Plugin (`hs-plugin`, one DLL): CLAP — clap-validator 20 passed / 0 failed / 24 skipped (no params, state);
  VST3 on the `vst3` crate (MIT/Apache) — Steinberg's validator 47 passed / 0 failed, «Instrument|Synth». Not yet loaded in Ableton.
  (5) Desktop window (`hs-studio`, Tauri 2 + WebView2 159): our page with a strict CSP, the engine native; self-test: UI↔engine round
  trip median 3.1 ms, 95 % 4.6 ms, worst 9.2 ms; a chord = 9 voices. Camera not tried (founder away). (6) Licences: the check now uses
  `cargo tree` (resolver-2, no proc-macro edges) for «shipped»; 252 crates PASS; decided per crate, CONFIRMED by the founder 2026-12-18 (test: sellable as closed source):
  `option-ext` MPL-2.0 (unmodified, via Tauri → dirs), ICU4X crates + `unicode-ident` Unicode-3.0 (notice only); MPL allowed for
  build-only crates. Studio's placeholder icon registered in `tools/licences.json` (own work, dev-only).
- `ENGINE-3` (2026-12-18, founder away, autonomy as ENGINE-2): E4's first format + plugin parameters and state. (1) The scene record
  `handsong/scene` v1 (hs-model; buses, slots with chains, layer sets, scene macros onto timbre macros or any effect parameter, optional
  carried timbre copies — rule #37) and ONE builder `hs_engine::build_scene` (stable bus order, loops and every bad reference refused in
  words; 3 tests). New event `FxParam` (sample-accurate effect parameter). (2) 7 factory scenes (`engine/factory/scenes/`); the renderer,
  player, plugin and window all build from them — the four copies of `build()` are gone. Proof: the 5 demo WAVs are bit-identical
  before and after. (3) Plugin: 8 automatable macros (Brightness, Space, Echo, Chorus on `scene.three-octaves`) and the state
  (`handsong/plugin-state` v1: the self-contained scene + values; a state loaded while playing reaches the audio thread without waiting
  or freeing there). clap-validator 34 passed / 0 failed / 10 skipped (was 20/0/24); VST3 validator 47/0. (4) `hs-play`: `--scene`,
  MIDI channel N → set N, mod wheel → scene macro 1, `late` / `over` counters each second (control `--stall-test`: both count).
- `ENGINE-4` (2026-12-18, founder away): (1) Faster oscillators — table lookups once per block, not per sample; output bit-identical
  (5 demo WAVs); PLAN §10 scene 41.9 → 37.7 % of one core native, 43.2 → 38.0 % WebAssembly. A full SIMD voice rewrite deferred: the
  laptop's AVX has no gather (the table reads stay scalar), so the gain would be small for its risk. (2) E4 projects: `handsong/project`
  v1 — a folder with a snapshot and a journal written at every edit; undo/redo survive a restart; a crash loses nothing; damage named
  in words (4 tests). (3) `Built::live_edit`: an effect-parameter or macro edit plays live, bit-identical to a rebuild (test with
  controls). (4) hs-wasm builds from a scene (`hs_scene`, `hs_macro`, errors in words); the browser test page plays
  scene.three-octaves; `web/scene-check.mjs` PASS (5 checks). (5) The window works on a project (`%APPDATA%\Handsong Studio\projects\first`,
  or `HS_PROJECT`): sliders for the macros and every effect parameter — heard while dragged, one journal line when let go; Undo / Redo
  (Ctrl+Z / Ctrl+Y) / Save; a structural change would rebuild the engine and hand it over (fixed-size channels, nothing freed on the
  audio thread; not yet reachable from the page). Self-test: edit live, macro live, undo ×2, redo — OK, twice on one folder.
- `ENGINE-5` (2026-12-18, founder away): structure editing in the window — every timbre slot, bus and the master shows its chain;
  «+ effect» adds any of the 7 kinds, × removes, ↑ moves earlier (one undo step); each rebuilds the engine and hands it to the audio
  thread. Self-test: add ×2, move, undo ×3 — exactly 6 engines taken over by the audio thread (a counter, the exact proof), a note
  sounds in the newest; the parameter / macro / undo checks still OK.
- `ENGINE-6` (2026-12-18, founder present: «поехали дальше сразу»): the sound built in the window. (1) `hs_model::passport`: every
  timbre field with unit and range / choices (editors draw from it; the factory timbres lie inside; every record field has a control;
  the engine's test checks the modulation names). (2) `scene::live_change` (replaces `live_edit`; `Built::live_edit` kept): timbre
  settings → a new program per slot, swapped in place (`Engine::swap_program`, refused if the voice mode or count would change; sounding
  notes take unison, envelope times, LFO shapes), then the scene macros sent again; slot / bus / master levels, sends and layers
  (transpose, level, pan — sounding notes take level and pan) as events; all bit-identical to a rebuild, with controls. (3) The window:
  projects (list, open, new from a factory scene, save as; the last one reopens), layers, every timbre's settings, slots (choose,
  add, remove with their layers and macro targets, keep as mine → `timbres/u.<id>.json` in the Studio home `HS_HOME` /
  `%APPDATA%\Handsong Studio`). Self-test ×3 all OK (exact counts of programs and engines taken over; undo ×7 = the exact scene).
- `ENGINE-7` (2026-12-18, «бери большие блоки»): FM and effects batch 2. (1) FM by phase: each of the 4 oscillators may be modulated
  by another (`fm_from`, index `fm` rad, dst `oscN.fm`), feed back on itself (`feedback`), run at an exact `ratio`; render order
  modulators first, a loop refused; `UnisonOsc::render_pm`. Test: sidebands = Bessel J0/J1/J2 within 0.1 dB (control: none without
  FM); the old path untouched — demo WAVs 01–05 bit-identical. Timbres `keys.fm-tine`, `bell.fm`, `bass.fm` (≈0.9 % of a core per voice).
  (2) Effects `flanger`, `phaser`, `tremolo` (auto-pan), `gate`, `limiter`; side-chain `key` (another bus) for compressor and gate on
  bus/master chains — the key bus is built after its user, so it is processed first; a key against the bus order = a loop, refused.
  Test: a keyed pad falls > 20 dB under the solo, not without the key. Demos `06-fm-duck`, `07-fx-more`. Window: «listens to» choice.
  §10 scene 37.9 % native, 38.2 % WASM; CLAP 34/0/10, VST3 47/0; studio self-test all OK (side-chain block added).
- `ENGINE-8` (2026-12-18, «бери большие блоки»): wavetables, split, journal compaction. (1) `shape: "table"`: five factory sets
  (`sine-saw`, `organ` drawbars, `vowel`, `digital`, `pwm`; `hs-engine/src/wavesets.rs`, every frame at peak 1, built once per rate) or
  `own` harmonics (window: 2 frames × 32 bars, drag = one change); `morph` + dst `oscN.morph`. Test: pwm 2nd harmonic < −60 dB at
  morph 0, > −10 dB at 1. Timbres `pad.vowel` (macro «Vowel»), `keys.organ-table`. (2) Effect `split`: up to 8 parallel branches,
  summed, `out` dB; nests two deep; no keys inside; branch edits rebuild, `out` live. Test: clean ×2 = +6 dB exactly, levels, 4
  refusals. Window: branches drawn inside, «+ branch» / «× branch»; `move_fx` takes the list path. (3) `Project::compact(keep)`,
  project v2 (the snapshot names its journal `journal-<n>.jsonl`; v1 opens); the Studio compacts > 2000 lines on open, keeps 500.
  Tests: depth 10 back + 3 forward kept, reopen, a stray journal ignored, a strange name refused. Demo `08-tables`; 01–07
  bit-identical to the committed build. cargo test 58; studio self-test ×3 9/9; CLAP 34/0/10, VST3 47/0; WASM 7/7, 38.2 %.
- `ENGINE-9` (2026-12-19, «бери следующий крупный блок»): latency compensation, quality modes, chain presets, tempo. (1) `Effect::latency`;
  splits delay faster branches, each bus waits for its slowest input (`Comp`), engine latency → CLAP `latency` / VST3
  `getLatencySamples`, shown in the window. Test: clean + saturated through a send and through a split sum to ×2 ±1 % (CONTROL without
  alignment < 0.1 — the comb); saturate delay measured exact (31.25 / 79.125 samples, control ¼ sample off caught). (2) `saturate.quality`
  4× (`hs-dsp::OsLong` 127 taps): worst alias −65.5 dB vs −41.6 dB; `voice.quality: high` (FM at 2× + half-band): folding below 19 kHz
  > 35 dB lower, sidebands within 0.3 dB; both rebuild, no macro moves them; `bell.fm`, `keys.fm-tine` now high (1.85 %/voice).
  (3) Chain presets `handsong/chain` v1 (`hs-model/src/chain.rs`, 4 factory, no keys inside); window «+ preset», «keep as preset».
  (4) `scene.tempo`; delay/tremolo/LFO `sync` divisions; `Tempo` event; host tempo (CLAP transport, VST3 context). Demos 03, 05, 08
  changed (alignment), 06 (FM high); 01, 02, 04, 07 bit-identical. cargo test 65; self-test ×3 11/11; CLAP 34/0/10, VST3 47/0; WASM 7/7.
- `ENGINE-10` (2026-12-19, night, «бери задачи, которые считаешь нужными»): E7's core — the song. (1) `handsong/song` v1
  (`hs-model/src/song.rs`; inside a scene as `song`): tempo map (steps, ramps), metre, loop brace, note tracks (hz, velocity, expression
  and bend curves), lanes (scene macro by its new `id`, timbre macro, effect parameter, level); every mistake refused in words.
  (2) New crate `hs-session`: `Clock` (closed form both ways; test against Simpson < 1e-9 s, CONTROL «average tempo» 12 ms off),
  `Metre`; `compile` + `Player` (exact frames at buffers 1…4096 — one stream; chase with expression and bend, CONTROL without it silent;
  the brace seam released and chased — found a bug at a seam on a buffer edge; swap keeps held notes, CONTROL an edited held note
  restarts; lanes every 64 frames exact; a crowded buffer split, 0 dropped). (3) `loudness` (BS.1770-4 K filters = the standard's
  table at 48 kHz; EBU 3341 cases 1–4 within 0.1 LU at 48 and 44.1 kHz, CONTROL ungated < −24; true peak 4×: 12 kHz at 45° reads
  0 dBTP where samples read −3.01) and `wav` (16/24 dithered, 32f; reads PCM 8–32, float, extensible). (4) Demo `09-song` (−15.2 LUFS,
  −3.3 dBTP); the renderer prints LUFS and true peak; 01–08 bit-identical through the new writer. cargo test 80.
- `ENGINE-11` (2026-12-19, night): the song in the Studio window. The audio thread plays a `Player` beside the engine (live events
  first, then the song chunk by chunk); a song-only edit is compiled and swapped in (held notes kept), a rebuild hands over engine and
  song together (`restart_box`, chased); the edit check also compiles the song. Page «Song»: Play / Stop / To start, bar · beat · bpm,
  loop brace, record a take from the keys into an armed track (one step, undo removes it), tracks (set, mute, solo, clear, remove),
  the notes drawn over time with the playhead (click = seek), «Export WAV» off the window thread (`exports/`, LUFS, true peak).
  Self-test block «song»: a track, a take of 3 notes at 0.62 / 1.22 / 1.88 beats (300 ms apart at 120 bpm), song edits rebuilt
  no engine, exported at −21.9 LUFS, undo ×3 exact — passed on its first run. Record timing = the playhead ± one buffer; the
  tap-along latency test (PLAN §7.3) is still to come.
- `ENGINE-12` (2026-12-19, night): E8's base — audio tracks. `Track.kind: audio` (bus, level, balance pan, `clips`: media file,
  beat, from/len in seconds, level, S-curve fades). `hs-dsp::resample::Sinc` (Kaiser windowed sinc, 32 zero crossings sized by the
  Kaiser formula after a first try at 24 read −0.100 dB at 19 kHz; 44.1→48k error < −90 dB, 96→48k: 30 kHz < −85 dB, CONTROL without
  the lowered cutoff it folds through). The player computes clip samples from the file at their frames (sample-exact at buffers
  37…4096, chase exact, seam fades 64 frames, missing media silent and named); `Engine::process_fed` takes the clips' bus feeds.
  Studio: «Import WAV» (copied into `media/`), clips drawn; self-test block «audio»: the song's export imported back, heard
  while playing, exported again within 0.1 LU, undo exact. cargo test 86.
- `ENGINE-13` (2026-12-19, night): MIDI files, `hs-session::smf` (own code from the SMF 1.0 specification). Read: format 0/1,
  PPQ or SMPTE, running status, tempo map, time signatures on bar lines, bend range by RPN 0; a track per file track (format 1;
  tuned notes rotate channels, so a first version that split per channel gave 7 tracks for one) or per channel (format 0). Write:
  format 1, 960 ticks, a ramp as 1/16-beat tempo steps of exact length, tuned tracks over their own channels with a bend each.
  Round trip: beats exact, pitch 0.0118 cents (allowed: half a 14-bit step at +/-2 st = 0.0122), bends 0.0088 (0.0244), time
  within the microsecond rounding; CONTROLS: a ramp as one tempo 0.76 s off, tuning dropped 16 cents off. A key struck again
  inside itself and ending first can't be told apart in MIDI: said in words. Studio: «Import MIDI» (an empty song takes the
  file's tempo), «Export MIDI»; self-test block «midi»; the «song» block's count of songs taken over now waits (max 1 s) for
  the audio thread's next buffer (it raced: 2 of 3 runs read 2). cargo test 89; self-test ×3 14/14.
- `ENGINE-14` (2026-12-19, night): the click and the recording delay. `hs-session::click` (a pure function of song frames:
  exact at buffers 1/7/480/4096, through a ramp and the seam; CONTROL one frame late caught), `Player::set_click/click/wraps`;
  `hs-session::latency` (median of the taps after 2 warm-ups, at least 8, middle half within 30 ms; CONTROL ±150 ms refused).
  Studio: «click», «recording delay» (tap test with its own click at 100 bpm, or by hand; per output device in `studio.json`);
  a take = the playhead minus the delay, round the loop to its end once playing has gone round (`now()` also wraps its
  one-buffer guess at the seam). Found by the new block: since ENGINE-11 a stop wrote the take and DISARMED the track while
  the page still showed it armed — the track now stays armed; a removed armed track disarms with words. Self-test ×3 15/15.
- `ENGINE-15` (2026-12-19, night): E5's core — the assignments (the founder: «absolute freedom»; design: variant 2 + 1 as two
  windows, timbre picture cards, chords only a mode). `handsong/hands` v1 (`hs-model/src/hands.rs`, a scene's `hands`): PLAYS (a pinch
  → one or several layer sets; a note field of cents in a period = any tuning, rows; chords as steps, one `group`; slide off/step/
  glide; axes → per-note expression) and CONTROLS (any hand/finger/axis/pinch → any targets with range, abs or grab, dead zone, curve,
  one-pole smoothing in real time, rest). `hs-session::hands::Resolver`: frames → events + `Played` (deterministic; grace for dropped
  frames). `Note.group`, `Track::chords(tol)`. Engine fix: a reused voice kept the last note's expression (demo 03 changed, the rest
  identical). Factory scene macros got ids. Studio: `hands_frame`, `hands_view`, the basic assignments when a scene has none, hand
  takes recorded with chord groups, «Hands» panel in words; the hand tracker (`ui/tracker.js`: MediaPipe from
  `core/vendor/mediapipe/0.10.35/` served inside the program as `http://hsv.localhost/mediapipe/`, no copy, no network; pinch 0.20 on /
  0.25 off as in Full) behind «Play by hand». Self-test fixes: «stop» waits for the audio thread; `peak_take` (every buffer counted)
  replaced a sampled peak. cargo test 105; self-test ×3 17/17. Not yet tried with a real camera and hands.
- Next: the founder plays by hand (which hand is which, pinch feel, latency); Full's tunings ported (parity); then the new window
  (variants 2 + 1, timbre cards), E6 on the same assignments; streaming long files.

## Known limits
- VST3: a state loaded while playing that changes the latency does not tell the host (only CLAP asks for a restart); the host reads
  the new value at its next activation.
- Shared mode is 10 ms; exclusive is 3 ms but silences other programs. ASIO: the SDK is GPLv3 or Steinberg's free proprietary agreement
  (the founder signs; only useful with an external card — Ampero, Scarlett — memory `founder-audio-devices`).
- The UI↔engine round trip in the window is ~3 ms (Tauri IPC); hand intents at 30–60 fps tolerate it; measure Channels / raw
  WebView2 messages / native hand tracking at E5.
- Saturation aliasing −41.6 dB worst case (24 dB drive, 5.3 kHz; a plain tanh −14.8 dB); a 4× «high quality» mode later.
- Each note draws fresh oscillator phases (by design), so two plays of one note differ; exact comparisons use fresh engines.
- Offline renders show single slow buffers (60–200 % of their time) at random moments with no events: machine noise, not the engine.
- Effect chains on slots run ~12 s after the last voice, then stop when silent; the reverb's own tail detection comes with E3.

## Open questions for the founder (PLAN §14)
ASIO (▶ WASAPI first) · which Ableton for E9 · a Mac and signing later · names (▶ `apps/studio/`, «Handsong Studio», `ENGINE-n`).
