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
