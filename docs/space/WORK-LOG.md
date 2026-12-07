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

# SPACE-3 (SPACE track, 2026-12-07): one player, the music from the hand, the pointer, a drier hall — before: core 5d9bb3bf569ead97 · full 0148bb454440c3e3 · night 01e48ab7b26a947a · light eb45619885105c52 · space 474f0c89f26a8e26
- `pure/player.js` (PLAYER ratio 0.55, floor 0.035; size = wrist → middle-finger base with the frame's aspect) through boot's existing
  `frameFilter` (main.js; core unchanged). `stand.js`: `standIdle`, the pointer hidden after cursorMs. `shell.js`: the music at
  STAND.idleMusic of its level while idle (the base read once before the first scaling), REACH 0.5 kept every frame (`reachKeep`).
- Found by the row: the forest's reach read through `fxParamsOf().get()` gives the hand's AIM (1, from the profile's chain), not the value
  (0.5); the row reads the value (`spaceMusicDbg().reach`). Rows: data «SPACE one player (app)» (9 cases, CONTROL ratio/floor 0 keep all);
  browser «SPACE stand page» + idle music (CONTROL: not the full level), reach, pointer hides and comes back. Fix rounds: 2.
- Checks: static PASSED · `[probe-data] PASS — 111 checks, 0 differences` · `--app space --quick` PASS. After: core, full, night, light unchanged · space d44ef05b0d9200e7.

# SPACE-4 (SPACE track, 2026-12-07): the demo play and a new sound for each player — before: core 5d9bb3bf569ead97 · full 0148bb454440c3e3 · night 01e48ab7b26a947a · light eb45619885105c52 · space d44ef05b0d9200e7
- `pure/demo.js` (DEMO: first 6 s, then 60 s; the phrase 15 notes, 0.9 s in + 9.7 s + 0.9 s out; between notes every finger opens) and
  `demo.js` (`demoFilter` chained after `playerFilter` in main.js's `frameFilter`; `demoTick` from `standFrame`; `demoReal`, `demoNow`,
  `demoEnable`). `stand.js`: draws the demo's hand at its pinch point while a phrase runs; `standOnReset` hook. `shell.js`: the stand counts
  `demoReal()`; a reset sets the next timbre (`nextOf`, as Night's Sound button). Core unchanged.
- Rows: data «SPACE demo play (app)» (10 cases: length, order, one pinched finger = the note's, every note a fresh pinch, rise/sink, the due
  rules, CONTROL); browser «SPACE stand page» + the demo's notes go out as the solo's through the camera's path (3 in 1.0 s), nobody counted,
  a real hand ends it and no note follows, the operator switch, a reset brings the next sound (solo.firefly → solo.breath-flute). Fix rounds: 0.
- Checks: static PASSED · probe-data PASS · `--app space --quick` PASS. After: core, full, night, light unchanged · space 0b5db39d6a79e2bd.

# SPACE-5 (SPACE track, 2026-12-07): the client link — before: core 5d9bb3bf569ead97 · full 0148bb454440c3e3 · night 01e48ab7b26a947a · light eb45619885105c52 · space 0b5db39d6a79e2bd
- tools: `build.mjs` (+space: NIGHTLIKE, Night's precache lists moved by `inApp`), `check-licences.mjs` (`LICENCE_PAGES`; Space's page rendered
  and checked; Night's output unchanged), `smoke-paths.mjs` (Space pages, `spaceBuilt`, `--space`), `site-images.mjs` (`space-share`).
- Space: six languages' stand texts, link preview tags, `icons/og.jpg` (own composition; register «space-share-picture», «link-space-own»).
- Rows: data «NIGHT two rooms», «NIGHT precache list» read the build's new precache line (text checks); browser «SPACE is its own app» + the
  texts in eight languages (CONTROL: English left in, a raw key, missing texts — 5 of 5) and the preview address.
- Checks: static PASSED (1 round: a computed import path the checker cannot follow → plain imports) · `[probe-data] PASS — 112 checks, 0 differences`
  (1 round: the two build-text rows) · `--app space --quick` PASS · `smoke-paths --space` PASS (repo page, deploy and preview trees). After: core,
  full, night, light unchanged · space 0d0a5ee4769c3c65.

# SPACE-6 (SPACE track, 2026-12-07): a lesson for each new player, three design proposals — before: core 5d9bb3bf569ead97 · full 0148bb454440c3e3 · night 01e48ab7b26a947a · light eb45619885105c52 · space 0d0a5ee4769c3c65
- Space: `learnlaw.js` (`LEARN.stand`, `standStepMs`, `standDoneMs`; `learnNew(step, stand)`), `learn.js` (stand mode: no Skip, no choice, no
  storage; `learnStand`), `stand.js` (`standOnPlayer`, `standWaiting`, `standHandsDbg`; a new player = the first hand after start or reset),
  `shell.js` (the lesson per player, ended by the reset, unseen under the waiting screen; `spaceLessonDbg`; ?probe starts without it).
- Rows: data «SPACE lesson per player (app)» (7 cases: a player who plays, one who only stands — never held, no effects hand, never part 2;
  CONTROL Night's own lesson waits at «done»); browser «SPACE stand page» + new player gets it («Raise your right hand», 5 steps, no Skip),
  the waiting screen hides it, the same player keeps it, the reset ends it, nothing stored (CONTROL: switched off → none). Fix rounds: 0.
- Design proposals (mock-ups only, the app unchanged): `tools/.out/space-6/look-{a,b,c}-{wait,start}.png`, `lesson-{a,b}.png`.
- Checks: static PASSED · `[probe-data] PASS — 113 checks, 0 differences` · `--app space --quick` PASS. After: core, full, night, light unchanged · space a93ef8d5b8f9c508.

# SPACE-7 (SPACE track, 2026-12-08): the chosen look — before: core 5d9bb3bf569ead97 · full 0148bb454440c3e3 · night 01e48ab7b26a947a · light eb45619885105c52 · space a93ef8d5b8f9c508
- Space: `index.html` (the waiting screen's words and shade; the start card's kicker and third step), `night.css` (look B, portrait, look A's big
  card; every size a token; Georgian headline ×0.78), `stand.js` (the showing hand right / above; words aside during the demo on a tall screen;
  the words by data-i18n), `pure/demo.js` (x .70), `icons.js` (`screen`), `texts.js` + `lang/*.js` (11 new keys, `space.demo` shorter).
- Rows: browser «SPACE is its own app» reads every `space.*` key of the English dictionary (14) in eight languages; «SPACE stand page» the
  headline, the steps, no raw key, the words on the screen and left of the hand. Fix rounds: 2 (static: px and line-height literals → tokens;
  data «OLD NAME gone»: a look's name in the handoff).
- Screens checked by eye: TV en / fr / ka, laptop ru, phone de (`tools/.out/space-7/`).

# SPACE-8 (SPACE track, 2026-12-08): the whole hand, the other effect fingers — before: space 5d2194d67ae19188 (core, full, night, light as SPACE-7)
- `shell.js`: `tips` only when this device stored «tips» (was: unless it stored «all»). `learnlaw.js`: `LEARN.stand` + `fxmore`.
- Rows: data «SPACE lesson per player (app)» (the good player moves the middle finger in `fxmore`; «never part 2» without fxmore); browser
  «SPACE stand page» + the hand's points by default, six lesson steps. Fix rounds: 0.
- Checks: static PASSED · `--only SPACE` 4 rows pass · `--app space --quick` PASS. Core, full, night, light unchanged.
