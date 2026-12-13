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
