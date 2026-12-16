# WORK-LOG — JAM track

Each entry starts: track, number, date, tree hashes before and after (`node tools/tree-hash.mjs core apps/full apps/night apps/light apps/space apps/jam`).

# JAM-1 (JAM track, 2026-12-13): Handsong Jam — Light that hears the music
Tree hashes before: core 09a773ccf34af16e · apps/full 0148bb454440c3e3 · apps/night 01e48ab7b26a947a · apps/light eb45619885105c52 · apps/space 8761dbbf0edd8879 · apps/jam (none).
After: core 5e0a0d4c327effbe (CORE-38: a pinned id and checker lines) · apps/jam 356218dccc0a6992 · full, night, light, space unchanged.
- The founder's task (chat, 2026-12-13, away for some hours): a new separate app on Light that hears the music (a microphone, or a browser tab
  if possible) and adapts its scale and key, so nothing played can be wrong; think whether to read the whole key or every chord, modulation;
  Light and the other apps must not be affected.
- Decided (Claude, `PLAN.md`): two layers — the KEY moves the field (slow, two memories, a modulation followed in ≈ 9 s, only while no hand
  sounds or after 3 s), the CHORD only glows (fast); plus the tuning (A4 follows a detuned recording). Default field: the key's pentatonic (no
  note clashes with the key's chords); «The whole scale» one tap away. A key or scale picked by hand pauses the following.
- New: `apps/jam/` (Light's copy), `pure/hear.js`, `listen.js`, `jam.js`, `jamtexts.js` (8 languages); `tools/jam-hear-check.mjs`,
  `tools/jam-snap.mjs`, `tools/probes/jam.js` + `jam/*` (Light's rows on Jam's files) + `jam/listen.js`; `docs/jam/*`.
- Registered: `core/pure/profile.js` (+ `profile.jam`), `core/engine/surface.js`, `tools/build.mjs` (jam builds as Light), `tools/check-static.mjs`
  (pages, CSP, «Jam on its own», network list), `tools/licences.json` (Jam's copies of Light's icons, picture, fonts), `tools/probe-data.mjs`
  (C0 with Jam's record; «JAM hearing»), `tools/probe-browser.mjs` (`--app jam`), `tools/smoke-paths.mjs` (`--jam`; Jam's trees with `--build`).
- Checks: static PASSED; data PASS (120); `jam-hear-check` PASS (9 rows, controls; clips 14/16 exact); Jam browser PASS (17 rows); Light PASS;
  Full `--quick` PASS (the first try hit its 3-min limit while another check ran: rerun once with `--limit-min 10`, 171 s); `smoke-paths --jam` PASS
  (repo, built, offline); `jam-snap` PASS (the fake microphone opened and heard; C major fed → C major pentatonic, the pill «C major · C»).
- Docs: the DOC2 split check read 3 lines lost from earlier runs; their old wording restored to `archive/CLAUDE-DOC2-superseded.md`.

# JAM-2 (JAM track, 2026-12-13): the glow that stays visible, any mode heard, own notes known, the Vercel project
Tree hashes before: core 5e0a0d4c327effbe · apps/jam 356218dccc0a6992 · full 0148bb454440c3e3 · night 01e48ab7b26a947a · light eb45619885105c52 · space 8761dbbf0edd8879.
After: apps/jam ec82ed7bd695c8de; core, full, night, light, space unchanged.
- The founder (chat): the chord's glow is too faint and hidden by the amber of a played note; Jam must hear any mode (Dorian, Hungarian…), as exactly
  as possible; a help that mutes or resolves clashing notes (JAM-3, both offered); a YouTube delay trick (JAM-4); rhythm as an option (JAM-5); no
  memory of the chord cycle. Chosen of three drawn variants: «A — a frame».
- Glow (`draw.js`): fits the chord = a teal frame + light teal fill, sounding = the amber fill inside it; the 4-note bands: teal pills on the chord's
  notes, a band whose sounding note fits gets the frame. `boot.js`: `lightHandsShownDbg` (probe pictures only).
- Hearing (`pure/hear.js`): the MODE — the note set by likelihood (ε 0.12) over a 20 s memory, the home by bass, chord, note and key profile; 16
  scales; the blues form told apart by name; a modulation heard on a 6 s memory (its set held 5 s, the home by vote); a key change the mode does not
  explain softens its memory. Own notes known (`jam.js` → `listen.js`, microphone only): their notes, fifths and thirds taken out of the frame.
- Field (`jam.js`): the mode governs once heard (before: the key's major / minor); «Pentatonic» = the mode's safest five (`SAFE`), else the mode
  whole; the pill names it («D Dorian», «Ре дорийский»). `listen.js` tells mode changes.
- Vercel: project `handsong-jam` (HANDSONG_APP=jam, production branch `jam-release`, builds `jam-release` and `dev` only), jam.handsong.app attached
  and verified. Not published (the founder pushes `dev:jam-release`).
- Checks: static PASSED; data PASS (120); `jam-hear-check` PASS (13 rows, controls; clips by mode 16/16, by key 14/16; 5 seeds × 12 songs: 59/60 —
  Phrygian dominant once read as double harmonic, one note apart); «JAM listening» PASS (+ D Dorian); `jam-snap` and `--glow` PASS.

# JAM-3 (JAM track, 2026-12-13): the Help — what to do with a note that clashes with the chord
Tree hashes before: apps/jam ec82ed7bd695c8de (core 5e0a0d4c327effbe, light eb45619885105c52 …). After: apps/jam f4b29a5a8a1db31a; core, full, night, light, space unchanged.
- The founder: both «resolve» and «mute» offered; the instant chord glow must stay.
- `pure/help.js` (pure, node-tested): against the chord heard now a note is a chord note, a colour, or an AVOID note (a semitone above a chord
  note); levels free / resolve (default: an avoid note held > 0.3 s slides down onto the chord note in 0.16 s; after a chord change a 0.25 s
  grace) / mute / chord only (every note sounds as the nearest chord note, a tie down). `help.js`: the live side, per sounding owner; a theremin
  untouched; only a 12-note field. `engine.js`: every note passes the Help after pricing (`lightNoteHelpSet`; a pitch through the live-only
  channel, a volume 0 to mute). `draw.js`: the avoid notes (chord only: all but the chord's) dimmer (`setLightDim`, `--jam-cv-avoid`).
- The Listen sheet: «Help» with four levels (two by two on a phone) and a line saying what the chosen one does; 9 keys × 8 languages (Georgian
  awaits a native reader, as Light's).
- Checks: static PASSED; data PASS (120); `jam-hear-check` PASS (14 rows: + «the Help's rule»); «JAM listening» PASS (+ the Help on the app's own
  path: resolve, mute, chord only, free; the sheet's four levels); Jam browser suite PASS; `smoke-paths --jam` PASS (repo, built, offline).

# JAM-4 (JAM track, 2026-12-13): more chord shapes, a bass trusted only when it holds
Tree hashes before: apps/jam f4b29a5a8a1db31a (core 5e0a0d4c327effbe, light eb45619885105c52 …). After: apps/jam 809e438fbbafbe51; core, full, night, light, space unchanged.
- The founder: add chord types and use the bass, but a bass has passing notes — think when to lean on it; do as much as possible in one go.
- `pure/hear.js`: `CHORDS` appended (6, m6, add9, m(add9), 9, m9, maj9, m7♭5, dim7, aug, 7sus4, sus2; the old seven keep their places), each with
  a cost by rarity and per-note weights (root and third most); `frameOf` gives `harm` (the middle register weighs most) and `low` (the lowest clear
  note under 250 Hz, not an overtone); `hearStep` keeps the bass line's memory `S.L` (1.2 s) and its share `S.Bl`; `bassTrust` = how one note
  dominates × how present the bass is; `chordOf` adds the trusted bass (root +0.06, a chord note +0.04, outside −0.04) and names an ambiguous set
  from a steady bass (C6 / Am7; within 0.08); a novelty of two frames running turns the chord memory to 0.12 s.
- Tried and dropped: weighting notes by how long they hold (cost inversions 13 points); the whole bass band's chroma as the bass (chords played
  in octave 3 sit there too — a C6 named Am7 under a C bass); trusting each lowest note at once (a walking line's steps became chords: 85 %).
- Checks: static PASSED; data PASS (120); `jam-hear-check` PASS (16 rows: + «chords: shapes, inversions, a walking bass», «CONTROLS (chords)»:
  a naive bass 85 % < 93, no naming from the bass 67 % < 75); `--clips` unchanged (16/16 by mode, 14/16 by key).

# JAM-5 (JAM track, 2026-12-13): Ahead — Jam plays a tab's music a moment late, so it knows the chord as it sounds
Tree hashes before: apps/jam 809e438fbbafbe51 (core 5e0a0d4c327effbe …). After: apps/jam bd64de1011e70f00; core, full, night, light, space unchanged.
- The founder (earlier): try the delay trick for a YouTube tab.
- `listen.js`: a tab asked with `suppressLocalAudioPlayback:true`; Jam plays it (delay → music gain → speakers) only when the browser honours it
  (the track's setting, or the constraint supported and unreported) and the surface is a browser tab; `heard()` tells a change now, or the lag
  later while ahead (`told`: what `listenState()` answers then); `setListenAhead` (a 40 ms fade over the delay's jump), `setListenMusicVol`,
  `listenPlays`, `listenLagS`; probe `listenPlaysDbg`. The tab's sound goes to the speakers only — never into clips (they tap Jam's own output).
- `jam.js`: prefs `ahead` (on) and `music` (0.8); the Listen sheet, for a tab Jam plays: «Ahead of the music» On / Off with a line saying what it
  does (the video runs a little ahead of the sound), the «Music volume» slider; a tab the browser plays itself: a line saying so. 5 keys × 8 languages.
- Checks: static PASSED; «JAM listening» + ahead (C then G fed: C still told at once, G after the lag; CONTROL not ahead: told at once); Jam browser suite PASS.
- Not checked here: a real tab (needs a person's pick) — the founder's ear: Chrome, a YouTube tab.

# JAM-6 (JAM track, 2026-12-13): Rhythm — the beat heard, a pulse, notes on the beat (an option, off by default)
Tree hashes before: apps/jam bd64de1011e70f00 (core 5e0a0d4c327effbe …). After: apps/jam dc37cf7ec965648b; core, full, night, light, space unchanged.
- The founder (earlier): rhythm only as an option, not required.
- `pure/beat.js` (new, pure): `fluxOf` (24 log bands), `beatNew` / `beatStep` / `beatReset`, `tempoOf` (autocorrelation × preference), `phaseOf`
  (comb), `nextBeat`, `beatBpm`; numbers in `BEAT`. Tried: the flux over raw bins — a snare's many bins outweighed the kick (120 read as 60);
  a preference of 1 octave — 128 and 140 read as their halves.
- `listen.js`: `setListenRhythm` (a second analyser, 1024, read every 10 ms, only while on), `listenBeatAt` (schedule timeline), `listenBpm`,
  `listenNow`, `listenOutLat`; probes `listenBeatFeedDbg`, `listenBeatResetDbg`. `engine.js`: `lightNoteSnapSet(f, now)` — a snapped attack
  at its time; a release before it waits 50 ms after it. `draw.js`: `setLightPulse` (the glow swells). `jam.js`: prefs `rhythm`
  (off / pulse / snap), `snapAt`, `pulseTick`, the sheet's Rhythm + a line + the tempo heard. 9 keys × 8 languages. `light.css`: the dot's beat.
- Checks: static PASSED; `jam-hear-check` PASS (18 rows: + «the beat», «CONTROLS (beat)»: no phase correction 31 %, no new tempo 0 %, no sureness
  a noise told 1201 beats); «JAM listening» + the rhythm (120 BPM fed: the beat and its phase; «On the beat» waits for it; CONTROL «Pulse» never);
  Jam browser suite PASS; `jam-snap` PASS.

# JAM-7 (JAM track, 2026-12-13): «Mute» never breaks a sliding finger
Tree hashes before: apps/jam dc37cf7ec965648b (core 5e0a0d4c327effbe …). After: apps/jam 07efcda8d7a7232e; core, full, night, light, space unchanged.
- The founder: with the Help on «Mute», a finger sliding onto a muted note cut the sound; it should keep sounding the note it came from, and
  sound its own note once that note may sound (the chord changed).
- `help.js` `helpNote`: each finger remembers what it sounds (`out`: Hz + pitch class); a move onto a muted cell carries it (`hold`) and sounds
  it at its own volume; the hold ends when the cell may sound (or the held note itself clashes with the new chord) — then the cell's own note.
  A first attack on a muted cell stays silent (unchanged).
- Checks: static PASSED; `probe-data` PASS; «JAM listening» + the slide (E → F over C keeps E; over an F chord, F itself; the old code gave
  F muted — the row fails on it); Jam browser suite PASS.

# JAM-8 (JAM track, 2026-12-13): the lesson's Part 3 — playing with music
Tree hashes before: apps/jam 07efcda8d7a7232e (core 5e0a0d4c327effbe …). After (with JAM-9): apps/jam 909b10931e39b462; core, full, night, light, space unchanged.
- The founder: «yes, lessons». `learnlaw.js`: `LEARN.jam` steps jhear → jglow → jfollow → jdim (skipped when the Help is Free) → jend; `x.jam`
  input; listening stopped ends it; no step but the first holds > 40 s. `learn.js`: `learnJamSet` (jam.js gives `jamLearnLook`; no import of
  jam.js), `learnJamDue`, Part 3's own mark `handsong.jamLearn`, `jamText` (its line, count, dots). `jam.js`: starts it once 2.5 s after the first
  listening (nothing else open) and from the sheet's «How to play with the music» (`controls.js lightSheetHide`). 16 keys × 8 languages (K8).
- Checks: «LIGHT in-play lesson» + Part 3 (the actor's order, Free skips jdim, three CONTROLS hold, no chord → help, listening stopped → end;
  the page's line is Jam's text, its mark its own, Light's untouched); a mutation (jdim always skipped) made the row fail. `jam-snap` shot 7.

# JAM-9 (JAM track, 2026-12-13): the tab's music in clips
- The founder: «the music too, not only our playing». `listen.js listenClipAudio(tapStream)`: the tap's stream + the tab's music as heard
  (Jam's delayed copy, or the raw tab the browser plays) through two MediaStream sources into a safety limiter (−3 dB, 20:1) → one track;
  `setListenClipMusic` (pref `clipMusic`, on), `setListenDuck` (a duck gain after the music: silent while the clip's card plays). `clip.js` uses
  them; never a microphone. Sheet: «Music in clips» + a note on someone else's song in a post (K9, 3 keys × 8 languages).
- Checks: «JAM listening» step 3f (a 440 Hz tone as the tab: the mixed track carries it within 2 s; CONTROLS: no tab, the switch off); a
  mutation (the music not connected) made the row fail. A real tab and a real clip: the founder's check.

# JAM-10 (JAM track, 2026-12-14): the hearing worker, the fade, Jam's pictures, awkward cases
Tree hashes before: apps/jam 909b10931e39b462 (core 5e0a0d4c327effbe …). After: apps/jam 110fbb7af2db4b50; core 5e0a0d4c327effbe, full
0148bb454440c3e3, night 01e48ab7b26a947a, light eb45619885105c52, space 8761dbbf0edd8879 — unchanged.
- The founder: «all of it; a separate thread for the hearing only if it never slows the hand detection or a note's start».
- Worker: `worklets/hear-tap-worklet.js` (audio thread) → MessagePort → `hear-worker.js` (`pure/fft.js` = the analyser's spectrum, the same
  pure hearing and beat) → the page mirrors `S` / the beat. Fallback: the old path (`mainWire`). Measured (`tools/jam-load.mjs`): detections
  6.6/s both ways; frames listening = idle (4× CPU: 422 → 422; old path 424 → 418); main-thread hearing 0.6–1.9 ms/s (old 34–101 ms/s),
  longest block ≈ 1 ms (old 4–11 ms). The level dot: ≤ 8 paints/s, five steps, no transition (it cost 7 % of frames at 4×).
- `help.js`: a sounding note muted by a chord change fades over `HELP.fadeMs` 250 ms (and back in). Texts: the start card and the meta say
  «key and chords»; «Mute» says a slide keeps the previous note. Icons `tools/jam-icons.mjs`, link picture `site-images --only jam-share`
  (register: `jam-app-icons`, `jam-share-picture`).
- Awkward cases: `ended` watched from the stream's first moment; `listenStarting()` keeps Part 3 through a source switch; shown again: the
  worker's watchdog starts over, a suspended context resumed (now or at the next touch).
- Checks: «JAM listening» 3c fade (mutation: a cut → fails), 3f the tab ending mid-clip, 3g worker = analyser 0.00 dB (CONTROL no window
  7 dB) + its beat 120 BPM, 3h hidden/shown (mutations: no watchdog reset, no wake → fail; the first version was a lottery on the watchdog's
  tick — replaced by a look at the moment of showing), 3i the switch (mutation → fails). Two probe fixes: the Help's level set through the
  prefs (each heard chord re-reads them), the spectra compared once the worker's ring is full. Static PASSED; probe-data PASS; Jam suite PASS;
  smoke-paths --jam PASS (worker + worklet built and precached); jam-snap PASS.

# JAM-11 (JAM track, 2026-12-15): icon variants for the founder's choice
Tree hashes before and after: apps/jam 110fbb7af2db4b50 (unchanged: the default run of the reworked generator rewrites today's icons byte for byte).
- The founder: «more icon variants». `tools/jam-icons.mjs` draws from one set of shapes (dots, ring, arcs, a rounded frame, a sine wave) in the
  emblem's units; six variants (`VARIANTS`: ring — today's, waves, frame, ripples, wave, warm); `--sheet` → `tools/.out/jam-icons/` (each
  variant 512 rounded + maskable, `sheet.png` at 256 and home-screen 96 px); `--variant <name>` writes the chosen one into `apps/jam/icons/`.
- With SITE-24 (Jam's page on handsong.app; `docs/site/WORK-LOG.md`).

# CLOSED at LIGHT-33 (2026-12-16): Jam merged into Light — the record is in `docs/light/WORK-LOG.md`.
Tree hashes: core 5e0a0d4c327effbe → b2239dbb153fad5a (CORE-39: `core/engine/surface.js` only) · apps/light eb45619885105c52 → 0e63f269b74589a1 · apps/site 45640faf2f6bad29 → 53bf17104a332d00 · apps/jam 110fbb7af2db4b50 → archived · full 0148bb454440c3e3, night 01e48ab7b26a947a, space 2d3b7c3edba502a4 unchanged.
