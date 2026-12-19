# ENGINE — handoff (the new audio engine and the constructor architecture)

Read: `docs/engine/PLAN.md` (the plan; its Russian summary is for the founder), then this file.

## Where it stands
- `ENGINE-0`…`ENGINE-9` (2026-12-18/19; full records moved word for word to `archive/HANDOFF-history.md`, «ENGINE handoff
  ENGINE-0..9»): the plan; the Rust workspace, DSP kernels, `handsong/timbre-va`, the runtime (voices, layer sets, slot chains,
  buses, sample-accurate events, macros, master safety); MSVC, WASAPI exclusive 3 ms, the browser tier (WASM viable), CLAP + VST3
  pass their validators, the Tauri window; `handsong/scene` + one builder; projects with a journal (undo survives a restart);
  structure and timbre editing live; FM, wavetables, 13 effects incl. split and side-chain; latency compensation, quality modes,
  chain presets, tempo sync. Licences: 252 crates PASS (founder confirmed the MPL / Unicode cases).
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
- `ENGINE-16` (2026-12-19, night): Full's tunings in the engine — `hs-model::tuning` reads `core/data` (18 tunings, 77 modes,
  compiled in) and prices a view exactly as Full's `pitchHz` (key, key cents, tuned from, A4; melody, bass). Parity by Full's own
  code in node (`engine/tools/pitch-table.mjs`): 85 280 frequencies, 43 066 the same double, worst 4 ulp (bound 8: two `pow`
  implementations), 4 CONTROLS far outside. Hands fields may name a mode (`field.mode`); Studio: mode + key for the hands
  (`modes`, `mode_hz`). Still to port: Full's chords (palettes, ratio families, grids), names of degrees, the note layouts.
- `ENGINE-17` (2026-12-19, night): Full's chords and names in the engine — palettes, chord modes, `chordAtRoot` (Partch: the root
  alone where a type does not fit), `chordNotesAt` in Full's gate order; 205 696 chords against Full's own code, the same note count
  always, worst 4 ulp, 4 CONTROLS; names (degree, row, step, rule chord) 19 551 strings the same. Hands: `full_chord` (a palette type
  or the mode's rule ± seventh), `field.mode.chord_mode`; Studio: chord and chord-mode choice, cells named in the camera picture
  (`mode_chords`, `mode_chord_hz`, `mode_labels`); self-test block «chords». Still to port: Full's note layouts (rect grids).
- `ENGINE-18` (2026-12-19, night): the Hands window (variant 2): the hand at the centre, four fingers × X / Y / depth / pinch and
  the whole hand; things to assign on the left (`hand_targets`: sounds, macros, levels, effect parameters with ranges; search);
  drag or click onto a slot; the slot's settings on the right; camera in the window (bars move, the pinched tip lights). Opened
  by `open_hands`; Light's fonts served from `apps/light/fonts`. Self-test block «hands window» (the window runs its own test
  through its drop and setting functions; `hands_report`). Not yet seen by the founder; no screenshot (a native window).
- `ENGINE-19` (2026-12-19): the Sound window (variant 1, pedal board) and timbre cards. Places on the left (everything, buses,
  timbres with their cards), the chosen chain as pedals IN → OUT (knobs heard while dragged, one journal step when let go; add,
  move, remove, splits, side-chain), the hand that moves each knob, the whole path in words. A card = the timbre's own sound
  (`hs-session::portrait`: one C4 note offline, 40 frames × 24 log bands, loudness, centroid), drawn by `ui/cards.js`, kept as
  `cards/<id>-<hash>.png`. Windows now opened by `open_window(name)`, results by `win_report`; shared look `ui/look.css`.
  Self-test block «sound window». Not yet seen by the founder (a native window).
- `ENGINE-20` (2026-12-19): the playing screen. The founder: «not Full's interface — think; Light improved the controls».
  Three play-screen variants as plain pages (`engine/design/play-variants/`: A stage as Light, B stage + legend, C zones);
  my advice: Light's laws, variant A now. Built under every variant: Full's note BANDS in the model (`layout: bands`, Full's
  rectLayout / rectNoteAt / degHyst, checked against Full's own code: 77 modes, 2 912 slots, 62 181 heights, 2 CONTROLS),
  played by hand (band by height, note by finger); factory scenes «Play like Light» and «Two hands like Light» (quieter toward
  the centre, each hand its own reverb); Light's pinch distances; the Play window (camera picture filling it, field in the
  same crop the engine reads, points, rings, bars, controls when the hands leave). Not seen by the founder yet.
- `ENGINE-21` (2026-12-19): the founder: «port ALL of Full and Light, lose nothing; Full showed ~80 % of the frame; notes by
  height as in Full and Light; first Light's base, then the rest of Full, then new things»; «bass is the same as solo — one role,
  name it»; variant C (zones) is right, Full's chord zone splits again into types and roots. Done: `docs/engine/INVENTORY.md`
  (Russian, for the founder) — every Full and Light function: where, how on the new engine, status, the agreed order (step 1
  Light whole, 2 Full's playing, 3 the editor, 4 new). Two fixes: the Play window crops as Full (12 % unseen on every side,
  `CAM_MARGIN`); `hands::basic` = Light's (right hand's four fingers play C major in bands by height, left index / middle grab
  the first two macros, up = more); the main window's old camera preview removed (the Play window is the camera's place).
  The merged solo + bass role is named «Ноты» / Notes (the founder: «да, ноты ок»): roles Notes · Chords · Drums.
- `ENGINE-22` (2026-12-19): step 1, first block. The founder: «the points come off the fingers — do as Night, where they need not
  catch up»; «take big blocks». (1) The picture and the points are ONE camera frame: `tracker.js pump` snapshots each frame once,
  detects on it and draws that very snapshot (core's LAT2a, rule #8; the live video had run a frame ahead). (2) Light's theremin
  in the engine: `Field::theremin` = Full's `thereminHz` (308 lines, 78 848 heights; notes exact, Hz within 12 ulp — a note's 8 +
  log/exp; CONTROL straight-in-Hz fails 67 603); a play without a finger sounds on any pinch, one voice. (3) Light's menus in the
  Play window (`ui/light.js`: Light state ↔ hands record in one edit): key + A4, scale (Light's 19 + all of Full's), a sound per
  hand, each hand effects / notes / hold / theremin, octave arrows, bands / rows. (4) Names spelled by theory (`ui/spelling.js`,
  Light's code). (5) Light's rings (melting 0.5 s, effect colours) and the bars in the knuckles' order.
- `ENGINE-23` (2026-12-19): Light's sounds. Nine new factory timbres (supersaw, soft lead, flute, reed, brass, nylon guitar,
  glass pad, plucked bass, kalimba) — with the old ones every one of Light's 17 has a counterpart (22 in all). A new test
  plays middle C on each: finite, true peak < 0 dBTP, loudest 400 ms within 6 dB of the median (CONTROL: the median one +12 dB
  fails); the new nine levelled to within 0.25 dB, `air.breath` +3 dB and `pluck.glass` +2 dB brought inside. The Light scenes'
  hands play the poly supersaw (the mono saw had merged the fingers). The Sound sheet lists Light's groups in Light's order;
  picking a bass moves the hand an octave down and leaving it moves it back, only while the octave is the sound's own
  (Light's rule). `portrait::middle_c` is the card's sound and the loudness check's.
- `ENGINE-24` (2026-12-19): Light's sensitivity sheet in the Play window. The hand set-up (LIGHT-4, core's CORE-1/6 routine
  copied into `ui/handcal.js`; `ui/handsetup.js`): the playing hand held at its nearest point for 2 s, kept per camera (name
  hashed) on this computer, numbers only; while it runs no hand plays; offered once after a minute of playing (LIGHT-9). The
  hand travel (short ↔ long) bends the tracker's depth law (`tracker.setDepth`; travel 0 without a set-up = the old law to the
  bit). The effects' strength is the Light state's `fxs` → the grabs' gain 1.43 × 2^v (one undoable edit). The controls show
  0.7 s after the hands leave (Light's CTL_IDLE_MS; was 1.2 s).
- `ENGINE-25` (2026-12-19): English and Russian in all four windows. `ui/lang.js` (a plain script, loaded first): `tr(en, ru)`
  in scripts, `data-ru` / `data-ru-title` / `-placeholder` / `-aria-label` in markup; the language is the program's (`lang` /
  `set_lang`, kept in studio.json once chosen; not chosen = the system's; a self-test run stays English); a «Русский / English»
  button in the Play and main windows; another window reloads on focus. Timbre, scene and chain names come in the language
  (`name_in`); Full's modes carry all their names (`ModeV.names`); Light's own Russian for its menus and the hand set-up. Still
  English: the timbre passport's field names, effect parameter keys, the engine's messages.
- Next: ENGINE-26 — Light's in-play lesson; then step 2 (Full's playing features: zones, the chord palette, drums).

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
