# WORK-LOG — SPACE track

# SPACE-1 (SPACE track, 2026-12-07): Night's copy as its own app — tree hashes before: core 0dfaf487f1aede59 · apps/full 0148bb454440c3e3 · apps/night 01e48ab7b26a947a · apps/light eb45619885105c52 · after: core 5d9bb3bf569ead97 (CORE-34) · apps/full, apps/night, apps/light unchanged · apps/space a3845917cae3c04e
- 1a: `cp -r apps/night apps/space` (279 files, `diff -rq` empty), committed alone so later diffs show only Space's changes.
- 1b: identity (name, namespace `space`, `profile.space`, precache and message names, clip and log file names, link-preview words); CORE-34 (the pinned
  profile id, the engine-surface lines); tools: check-static (apps list, network list mirrored from Night's while the copy's file exists, tokens,
  pages, CSP), check-licences (Space's files in the register, its page), probe-data (the profile row reads Space's record), probe-browser
  `--app space` and `tools/probes/space.js` (row «SPACE is its own app», its CONTROL a Night page read as Space).
- `migrate.js` dropped from Space (it moved Night's pre-release setting names; Space has no old users; row «OLD NAME gone»). The tab title: core's
  dictionary says Night, so Space's `texts.js` sets `night.title` itself (found by the new row).
- Checks: static PASSED · `[probe-data] PASS — 109 checks, 0 differences` · `node tools/probe-browser.mjs --app space --quick` PASS (row «SPACE is its
  own app», storage census, network, CSP); fix rounds 2 (a comment that cut a line of probe-data's profile row; the tab title).

# SPACE-2 (SPACE track, 2026-12-07): the stand loop — tree hashes before: core 5d9bb3bf569ead97 · apps/full 0148bb454440c3e3 · apps/night 01e48ab7b26a947a · apps/light eb45619885105c52 · apps/space a3845917cae3c04e
- `apps/space/stand.js` (new): the waiting screen (`#spaceWait`: its canvas with the lesson's showing hand in a 6.4-s loop, one big line), the
  reset (the profile's effects back to the snapshot taken before anyone played, through `fxParamsOf`), the operator's corner press. The law in
  `apps/space/pure/stand.js` (hintMs 3000, resetMs 15000). `shell.js`: after Begin `standStart()` (no lesson), `standFrame` in the tick, the
  controls only while the operator's switch is on, no coaching line (no calibration offer), no clip hint. Start card: the demo's words, «How
  to play» hidden. Texts `space.*` en/ru.
- Rows: data «SPACE stand loop (app)» (7 cases: exact hint and reset times, a one-frame hand restarts the count, CONTROL nobody played);
  browser «SPACE stand page» (waiting, line in words, the hand drawn, no controls for a guest — CONTROL the operator's switch shows them —, the
  corner press, the reset — CONTROL the changed value took). Screenshots: laptop (ru) and 1920×1080 (en) — the line moved lower after the first look.
- Checks: static PASSED · probe-data: 109 of 110 rows pass, «OLD NAME gone» failed on this log's own wording, fixed and rerun (pass) · `--app space --quick` PASS (2 rows). After: core, full, night, light unchanged · apps/space 474f0c89f26a8e26.
