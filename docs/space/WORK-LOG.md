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

# SPACE-9 (SPACE track, 2026-12-08): the operator's panel — before: space ccdd8cdf446022bb · after: 966499fa2d59c85f (core, full, night, light unchanged)
- New `apps/space/ops.js` (the panel; `opsWire(api)`, `opsShow`, `opsFlag`). `stand.js`: `standOnOps` (the corner opens the panel), `standOpsShow`.
  `shell.js`: the panel's doors; `standRotate` (a reset turns the sound only when on); the lesson and demo switches read from storage. `demo.js`:
  `demoEnabled`. `index.html`: `#spaceOps`, the start card's hint. `night.css`: the panel (tokens `--space-ops-*`). Texts: 12 keys × 8 languages.
- Row: browser «SPACE stand page» + the panel (words, sounds listed and picked, each switch stored and applied, music level, language, More
  settings, Escape; CONTROL: the rotate switch on does turn the sound on a reset). Fix rounds: 2 (static: `Option`, `--space-ops-n`; a probe global).
- Checks: static PASSED · `[probe-data] PASS — 113 checks, 0 differences` · `[probe-browser] PASS` (--app space --quick) · `[smoke] --space: PASS`.

# SPACE-10 (SPACE track, 2026-12-08): the client's logo — before: space 966499fa2d59c85f (core, full, night, light unchanged)
- New `apps/space/logo.js` (`logoFromFile`, `logoApply`, `logoClear`, `LOGO`). `ops.js`: the logo row (pick, preview, remove, a refused file's
  line). `stand.js`: `body.space-waiting`. `shell.js`: the logo on at the start. `index.html`: `#spaceLogo`, the panel's row. `night.css`:
  `--space-logo-*`. Texts: 5 keys × 8 languages. `tools/check-static.mjs`: `DataTransfer` in GLOBALS (the probe's file door).
- Row: browser «SPACE stand page» + the logo (CONTROL: a text file refused; a 1600×400 picture → 800×200, stored under Space's name, top-right
  while waiting, smaller in play, Remove). Fix rounds: 2 (static: `DataTransfer`; the play check moved to the row's end — a player in the middle
  spoiled the idle checks).
- Checks: static PASSED · `[probe-browser] PASS` (--app space --quick).

# SPACE-11 (SPACE track, 2026-12-08): the counter and the report — before: space 7e2861deb2510b35 (core, full, night, light unchanged)
- New `apps/space/count.js` (`countBegin/Frame/End`, `countSave`, `countClear`), `apps/space/pure/count.js` (`countAdd`, `countParse`, `countDay`,
  `countCsv`, `COUNT`). `shell.js`: a player begins on `standOnPlayer`, ends on the reset; each frame counts. `ops.js` + `index.html`: today's
  numbers, Save, Clear (twice). `night.css`: the block; the panel 600 px. Texts: 6 keys × 8 languages.
- Rows: data «SPACE counter (app)» (13: sums, hours, minMs, read back, broken stores, 120 days, CSV rows, numbers only; CONTROL: two days → two
  rows); browser «SPACE stand page» + the counter in the page (a player with 3 notes; stored under Space's name; the panel's line; the file;
  CONTROLS: a short touch is no player, one tap on Clear clears nothing). Fix rounds: 1 (a check's own regex).

# SPACE-12 (SPACE track, 2026-12-08): screen care — before: space 0a06739dd901f7f0 (core, full, night, light unchanged)
- `pure/stand.js`: `STAND.restEveryMs` 600000, `restMs` 20000, `standRest(away)`. `stand.js`: `body.space-rest`, `standAwayDbg`. `night.css`:
  `@keyframes space-drift`, the rest's fade (tokens `--space-drift-*`, `--space-rest-fade`).
- Rows: data «SPACE stand loop (app)» + the rest's times (2 cases); browser «SPACE stand page» + drift while waiting, none in play, rest at
  restEveryMs and back after restMs (CONTROL: nothing rests just before). Fix rounds: 0.

# SPACE-13 (SPACE track, 2026-12-08): the operator's guide — docs only (space unchanged: 96dfb5ca9a6523c5)
- New `docs/space/OPERATOR.md` and `OPERATOR.ru.md`. HANDOFF and PLAN point to them. Checks: static, data.

# SPACE-14 (SPACE track, 2026-12-08): the soak — no app change (space 96dfb5ca9a6523c5)
- Scratch: `tools/.out/space-14/soak.mjs` (hours of synthetic players + demo + idle gaps + panel + room switches; a line a minute),
  `fast.mjs` (150 players, GC'd metrics every 25), `fast2.mjs` (panel opens, room switches).
- 48 min (stopped with the session): 20 players, ~10 000 notes, 0 errors, 0 crashes, audio/wall 0.99–1.00, heap after GC 25.0 → 28.8 MB.
  150 players: listeners 389 → 389, heap +1 MB. Panel/rooms: listeners flat after one step, heap +0.3 MB per room switch. Nothing to fix.
# SPACE-15 (SPACE track, 2026-12-08): the first hand plays, the depth's whole range, top sensitivities, a natural demo hand — tree hashes before: core 5d9bb3bf569ead97 · apps/space 96dfb5ca9a6523c5 · after: core 80c143de9ad0f7d6 (CORE-35) · apps/space 76366625fe4387d4 · apps/full, apps/night, apps/light unchanged
- New: `handorder.js` + `pure/handorder.js` (jobs by order and place; each player's near point). `main.js` frameFilter: handOrder(demo(player)).
- `calib.js`: `near:nearNow` into handCalOpen; sensitivities 2× once (`standSens`) and after reset; the travel slider always on. `shell.js`:
  REACH 1; handOrderReset on a new player and on the reset. `learn.js`: the stand's three side-free lines. `demo.js`/`pure/demo.js`
  (`demoHand`, `MOTION`)/`stand.js`/`learnhand.js` (`roll`): one hand for the points and the silhouette.
- Probe: `space/stand.js` reach 1 and the lesson's first line `space.learn.raise`. Data rows: «SPACE hand order (app)» 19 cases, «SPACE demo
  play (app)» 17 cases.

# SPACE-16 (SPACE track, 2026-12-08): busy hours, the bars drift, the venues' questions on the site — tree hashes before: apps/space 76366625fe4387d4 · after: apps/space a580ea75c8caab6a (core 80c143de9ad0f7d6, full 0148bb454440c3e3, night 01e48ab7b26a947a, light eb45619885105c52 unchanged)
- `learnlaw.js`: `LEARN.standShort` ['raise','pinch','effects'], `standShortMs` 8000, `standPlan(st)`; `learnNew(step, 'short')`. `learn.js`: `learnBegin(_, { stand, short })`, the dots follow the plan.
- `ops.js` + `index.html`: the toggle `spaceOpsShort` (key `handsong.standShort`, shown while the lesson is on). `shell.js`: `standShort`, passed to each new player's lesson.
- Texts: `space.ops.short` in eight languages. `night.css`: `.night-bars` join the waiting screen's drift.
- Data row «SPACE lesson per player (app)» 10 cases (+ busy hours played, busy hours idle ≤ 3 × 8 s, CONTROL the full plan's idle player later). Browser «SPACE stand page» + the busy-hours switch.
- Checks: static PASSED; data --only SPACE 6 rows 0 differences; NAME-INDEX rewritten; `--app space --quick` PASS (log 2026-12-08T10-57-19-quick).

# SPACE-17 (SPACE track, 2026-12-08; + CORE-36): up to four hands play at once — tree hashes before: core 80c143de9ad0f7d6 · apps/space a580ea75c8caab6a · after: core 99607faa72d5effb (CORE-36) · apps/space fcd2d9b5ae210aaa (full 0148bb454440c3e3, night 01e48ab7b26a947a, light eb45619885105c52 unchanged)
- `main.js`: `boot({ maxHands:4 })`, `setOwnPerHand(true)`. `pure/handorder.js`: `ORDER.pair` 7, `ORDER.like` 1.5, `orderLead`, track ids, `O.hands`;
  a new hand is the effects hand only when it looks like the lead's other hand. `handorder.js`: the lead keeps the play label, other play hands
  'Right#n'; the near point from the lead. `demo.js`: `demoPointsDbg` (probe only). `data/space.json`: voices 16 / 8 / 6.
- Docs: OPERATOR.md / .ru.md — up to four hands, another person's hand plays notes.
- Rows: data «SPACE hand order (app)» 29 cases (one old expectation changed: a new hand while the effects hand is only lost a moment now plays);
  browser «SPACE stand page»: the detector asks for four; three right hands → three owners (CONTROL: owners by side → one).

# SPACE-18 step 1 (SPACE track, 2026-12-08, iteration mode): the mark, the font, the colour — tree hashes: apps/space fcd2d9b5ae210aaa → 231f42373eda1e38; core 99607faa72d5effb, full, night, light unchanged
- `apps/space/mark.js` (new): the ring mark into `[data-space-mark]` (three places in `index.html`); `main.js` imports it after the icons.
- `apps/space/night.css`: «Space Inter» faces; display and body fonts → Inter, `--night-fw-light` 400; `--space-brand`, `--space-ui`; every `var(--night-tint)` / `var(--night-on-tint)` of the interface → `--space-ui` / `--space-on-ui`; the mark's tokens; the waiting words' accent and step numbers in the brand.
- `apps/space/fonts/inter/` (copied from Light, unmodified); `tools/licences.json` «site-font-inter» lists them; `THIRD-PARTY-LICENSES.md` regenerated.
- `tools/probes/space/stand.js`: an unused import (`handOrderDbg`) removed. NAME-INDEX regenerated.
- Checks: check-static PASSED; probe-data PASS (116 checks); browser `--app space` PASS; captures `tools/.out/space-18/app/` (TV, laptop RU, phone KA: start, waiting, panel).

# SPACE-18 step 2 (SPACE track, 2026-12-08, iteration mode): two looks — tree hashes: apps/space 231f42373eda1e38 → 1252e10b2cf88844; core, full, night, light unchanged
- `apps/space/theme.js` (new): `THEMES` ['beam','gallery'], stored under `handsong.standTheme` (nsKey), applied on the root at import; `main.js` imports it first of the face.
- `ops.js` + `index.html`: the panel's «Look» row (`spaceOpsLook`). `night.css`: `:root[data-space-theme="gallery"]` (white accent). Texts: `space.ops.look`, `space.theme.beam/gallery` in eight languages.
- `tools/probes/space/stand.js`: the look case (buttons, root, stored, accent; CONTROL accent differs; restored). NAME-INDEX regenerated.
- Checks: check-static PASSED; probe-data PASS (116); browser `--app space` PASS. Captures: `tools/.out/space-18/app/tv-en-gallery-*.png`.

# SPACE-18 step 3 (SPACE track, 2026-12-08, iteration mode): the looks' backdrops — tree hashes: apps/space 1252e10b2cf88844 → 664dfa23e08f3759; core, full, night, light unchanged
- `apps/space/stage.js` (new): `stageDraw` (Beam / Gallery, cached still part, motes, hand lights), `stageLayout`. `scene/host.js`: background «stage».
- `theme.js`: look «room», `themeBg`, `themeOnChange`; `main.js`: `hooks.scene` maps the asked room picture through the look; `shell.js` `forestEarly` too; `guard.js`: `data-space-theme` before the first paint.
- `night.css`: `--cv-stage-*` canvas tokens, `--space-hand`, `--space-start-beam/gallery` on `#start`, the still hidden outside Room. `stand.js`, `learn.js`: the hand's light from `--space-hand`. Texts `space.theme.room` (8 languages).
- `tools/probes/space/stand.js`: the backdrop per look (gallery → stage, room → forest, beam → stage; the asked picture put back).
- Checks: check-static PASSED; probe-data PASS (116); browser `--app space` PASS after one rerun (the first rerun's network CONTROL «a worker asking an unlisted host» not caught in a 143 s run under load — the rerun passed in 68 s; reported as load noise).

# SPACE-18 step 3 revised + step 4 (SPACE track, 2026-12-08, iteration mode): the live room back as the default background; the operator's panel in five tabs — tree hashes: apps/space 664dfa23e08f3759 → acf1694d67e35292; core, full, night, light unchanged
- `theme.js`: looks `beam`/`gallery` only; backgrounds `room`/`stage` (`backdropSet`, `handsong.standBackdrop`); `guard.js` sets `data-space-bg`; night.css keys the start screen, the still and `--space-hand` off `data-space-bg`; `main.js` reopens the scene only when the mapped background changes.
- `index.html`: `#spaceOps` rebuilt — tab bar `#spaceOpsTabs`, panes `spaceOpsPane-<tab>`; moved from `#nightInfo`: room sounds, music answer, quality, note field, calibration row and store note, camera, travel, effects sensitivity, hand points, reset, licences, write to us. New: `spaceOpsBack`, `spaceOpsMood`, `spaceOpsBed`, `spaceOpsNotes`, `spaceOpsFs`. `spaceOpsMore` removed.
- `ops.js`: `OPS_TABS`, `opsTab`, the new rows; `shell.js`: the panel's doors `refresh`, `moods/mood/setMood`, `beds/bed/setBed`, `notesStay/setNotesStay`, `fs/fsToggle`; the calibration's leave closes the panel too. Texts in eight languages (tabs, background, notes); fr/it/pt and ru notes worded without the old name's letters.
- Probe `stand.js`: words of every tab; one pane per tab + CONTROL; every setting inside the panel; mood and music listed; the background per choice.
- Checks: check-static PASSED; probe-data PASS (116; one round: OLD NAME gone caught a word of the old name in the new fr/it notes); browser `--app space` PASS (rounds: the identity row's three untranslated words).

# SPACE-18 step 5 (SPACE track, 2026-12-08, iteration mode): the start page in the look's design — tree hashes: apps/space acf1694d67e35292 → e1ff1d42f8a7dc1c; core 99607faa72d5effb, full 0148bb454440c3e3, night 01e48ab7b26a947a, light eb45619885105c52 unchanged
- `apps/space/startbg.js` (new): the look's light in `#spaceStartBg` while the start screen is on; `stage.js`: `stageLayout(W, H, place)` + `stageDraw(…, place)` ('side': right of the card; tall: under it).
- `index.html`: the start canvas; the privacy line and the panel hint moved into the card's footer. `night.css`: card tokens per look (`--space-card*`, `--space-go-*`), the footer row, the still hidden under the start, TV tier; the old `--space-start-*` gradients removed.
- `tools/probes/space/stand.js`: the start page case (+ CONTROL). NAME-INDEX regenerated. Work-log wording: no old-name word.
- Checks: check-static PASSED; probe-data PASS (116; one round: OLD NAME gone caught the log's own line); browser `--app space` PASS (69.3 s). Captures `tools/.out/space-18/app/start5-*.png`.

# SPACE-19 (SPACE track, 2026-12-08, iteration mode): a new mood, sound and music for each player — tree hashes: apps/space e1ff1d42f8a7dc1c → c106b042a32ab7f7; core 99607faa72d5effb, full 0148bb454440c3e3, night 01e48ab7b26a947a, light eb45619885105c52 unchanged
- `apps/space/pure/shuffle.js` (new): `bagNext(list, cur, bag, rnd)` — the shuffled circle. `shell.js`: `standMix` on the stand's reset (timbre, mood, music unless Off), `spaceMixDbg` (probe).
- Texts `space.ops.rotate` in eight languages; `index.html` fallback text; OPERATOR.md / .ru.md.
- `tools/probes/space/stand.js`: the rotate case for all three + the circle law (CONTROLS); `checkSpaceStand` puts the mix back. NAME-INDEX regenerated.
- Checks: check-static PASSED; probe-data PASS (116); browser `--app space` PASS (59.1 s; six players: 4 sounds, 3 moods, music still/glimmer/drift). No fix rounds.

# SPACE-20 (SPACE track, 2026-12-08, iteration mode): offline proved, the polish pass — tree hashes: apps/space c106b042a32ab7f7 → 2177c80714f4c952; core 99607faa72d5effb, full 0148bb454440c3e3, night 01e48ab7b26a947a, light eb45619885105c52 unchanged
- `tools/smoke-paths.mjs`: `spacePrecacheRow` (offline, CONTROL), run by `--space`; Space's font and operator panel in the built-page checks (Night's unchanged).
- `tools/build.mjs`: Space's precache — the rain's media with the later files, none on demand; data row «NIGHT precache list (app)» reads both branches.
- `tools/space-icons.mjs` (new) → `apps/space/icons/icon-*.png`; `tools/site-images.mjs` `spaceShare` → `apps/space/icons/og.jpg`; `tools/check-licences.mjs` Space's page style (Night's page byte-identical); register: «space-app-icons», the share picture's source, Space's Andika/Literata files removed (files deleted, `@font-face` gone).
- `apps/space/manifest.json`, `index.html`: colour #080808. `night.css`: the loading line, messenger box, «Try again», `.space-wait-sub` wrap.
- Checks: check-static PASSED; probe-data PASS (116; one round: the precache source row read the old line); browser `--app space` PASS (72.8 s); `smoke-paths --space` PASS (offline included). Captures `tools/.out/space-20/`.

# SPACE-21 (SPACE track, 2026-12-09, iteration mode): burn-in care everywhere — tree hashes: apps/space 2177c80714f4c952 → e33eb4cdff222cdc; core 99607faa72d5effb, full 0148bb454440c3e3, night 01e48ab7b26a947a, light eb45619885105c52 unchanged
- `apps/space/night.css`: the drift on `#scene`, `#canvas` (scale 1.03), the logo, the bars, the start card and its light — in every state.
- `apps/space/drift.js` (new): every drift pinned to the document's clock (a new `#scene` rejoins the 2D canvas); `main.js` imports it.
- `tools/probes/space/stand.js`: in play all drift, the margin law (CONTROL), one clock (CONTROL). NAME-INDEX regenerated.
- Docs: SPACE-18 steps 1–3 moved word for word to `archive/HANDOFF-history.md` (the handoff under 20 KB).
- Checks: check-static PASSED; browser `--app space` PASS (61.9 s); probe-data below. Captures `tools/.out/space-21/` (the drift's far points: no edge).
- The 10-hour soak (2026-12-09 night, `node tools/.out/space-14/soak.mjs 600 night21`, headless, fake camera): 600 min, 254 players, 253 resets, 2577 demo runs, 0 errors, 0 crashes, 0 reloads, audio/wall 0.996-1.000, frames ~21 fps headless (p95 50 ms). JS heap after GC 25 -> 59 MB (~3 MB/h, flatter in the last 3 h, steps of +-4 MB around room switches); listeners 610-630 flat after hour 1; DOM nodes 1320 flat. One long frame per ~70 min (1.3-1.8 s, first one 8.3 s at min 28), in the waiting state. Only console error: the dev server's 404 for `/_vercel/insights/script.js` (absent outside Vercel). Summary `tools/.out/space-14/soak-night21-summary.json`.
- Smoke: the Begin click takes `{ force:true }` (the drifting start card never stands still for Playwright); `node tools/smoke-paths.mjs --space` PASS (offline: 558 files).

# SPACE-22 (SPACE track, 2026-12-09, iteration mode): autostart, the nightly fresh start, why memory grows, the setup film — tree hashes: apps/space e33eb4cdff222cdc → be3edc1c3e0e0185; core 99607faa72d5effb, full 0148bb454440c3e3, night 01e48ab7b26a947a, light eb45619885105c52 unchanged
- `apps/space/autostart.js` (new; `main.js` imports it): `?autostart` + a browser that lets a silent sound element play → Begin's own handler (rule #1: no audio context made outside it); the nightly fresh start `nightlyDue` (20 h, 03–06 h, 10 quiet min; or 48 h), only with `?autostart`.
- `docs/space/stand.bat` (new), `OPERATOR.md`/`.ru.md`: the launcher (kiosk, the autoplay flag, its own profile, reopen loop), start with the computer, the nightly start. `tools/check-licences.mjs`: `.bat` is our own code.
- `tools/probes/space/stand.js`: nothing starts without `?autostart`; the once-a-day law; CONTROL a law without the hour. NAME-INDEX regenerated.
- Memory (scratch `tools/.out/space-22/heapdiff|heaptrend|fast3|fast4.mjs`): plain play +2.4 MB in the first hour then flat; audio nodes, listeners, DOM flat; panel and room switches alone flat; room round trips with play +0.7 MB each, flat after ~4 (rain 27, forest 31 MB) — caches of built sounds and rooms, bounded.
- `tools/space-setup/` (new, dev): the setup film — a three.js room (screen or TV, webcam and its view, player, projector behind → shadow, short-throw → none, bright day, front lamp, window behind, dark hall, five rules), `render.mjs ru|en [--stills]` → `tools/.out/space-22/setup-{ru,en}.mp4` (110 s, 1920×1080, 30 fps).
- Site: SITE-16 (docs/site). Checks: see the commit message.

# SPACE-23 (SPACE track, 2026-12-09, iteration mode): the room's sound (EQ) and the loudness levelled — tree hashes: apps/space be3edc1c3e0e0185 → e7400b7874d5b424; core 99607faa72d5effb → 09a773ccf34af16e (CORE-37); full 0148bb454440c3e3, night 01e48ab7b26a947a, light eb45619885105c52 unchanged
- `apps/space/eq.js` (new): presets Balanced / Echoing hall (bass −6) / Softer treble (−5) / Small speakers (−4/+2/+1), three bands ±9 dB, stored `handsong.standEq` (nsKey), applied by `shell.js` at the face only when set; `ops.js` renders the preset row and the sliders; `index.html` the rows in the Sound tab; texts in 8 languages (`space.ops.eq`, `space.eq.*`), `unit.db` en/ru (a unit, the same in the six).
- Loudness (scratch `tools/.out/space-23/loud.mjs`, dry 4-note phrases at vol 0.7 with the stand's trims, K-like): forest −33.3…−34.8, rain −38.1…−42 → rain room levels in Space's copy: e-piano 0→5.8, vibraphone −11→−5.2, nylon 0→6, celesta −6→−0.2, flugelhorn 0→4.5 (its loudness moves ~5 dB with the octave; set at the phrase's middle). Night's rain room untouched.
- Rows: `tools/probes/space/eq.js` «SPACE room sound (EQ)», `tools/probes/space/loud.js` «SPACE loudness even» (own copy of the K-like measure: a Space probe may not import Night's). `tools/check-static.mjs` NET_LISTED: loud.js fetch 2. `THIRD-PARTY-LICENSES.md` regenerated (the minus glyph's file list).
- `docs/space/HANDOFF.md`: SPACE-23; SPACE-1a…4 moved to `archive/HANDOFF-history.md`.

# SPACE-24 (SPACE track, 2026-12-09, iteration mode): the setup film v2 and the equipment advice — tree hashes: apps/space e7400b7874d5b424 unchanged; core 09a773ccf34af16e unchanged; apps/site → 5ad68f847d4c3bcb (SITE-17)
- `tools/space-setup/setup.js` (dev, rewritten scene list): sub-steps (`sub`, list values, `lbSub`, `ver`) replace the special cases; new objects: the side laptop and its table, the centred laptop on a stand (its lid camera = the inset's eye), cables (tubes), the LED wall, the low and high comparison cameras with their rays, the hand's two marks. Screen, TV, lamp and labels moved for the higher picture. `render.mjs`: output `tools/.out/space-24/`, stills per sub-step.
- `docs/space/OPERATOR.md`, `OPERATOR.ru.md`: the advice (see the HANDOFF record). Numbers kept the same as the film and the site.

# SPACE-25 (SPACE track, 2026-12-09, iteration mode): Detailed always, and the setup film without slips — tree hashes: apps/space e7400b7874d5b424 → 46a2ecb352c7f981; core 09a773ccf34af16e, apps/full 0148bb454440c3e3, apps/night 01e48ab7b26a947a, apps/light eb45619885105c52 unchanged
- `apps/space/scene/host.js`: `SCENE_LEVEL_DEFAULT='full'`, `startLevel()` = stored level or Detailed; removed the LOW_MEM (≤2 GB) step-down, the Detailed crash guard (`RUN_KEY`/`runFlag`) and the lost-context step-down (`LOST.stepDown:false`). `apps/space/shell.js` `firstGpu`: a weak GPU no longer stores Light. `apps/space/guard.js`: its still follows the stored level or Detailed.
- `tools/probes/space/stand.js`: the default is Detailed, `qualityOf()` 'full', no step-down, `firstGpu` stores nothing; CONTROL `qualityFrom('0','reduced')`.
- `tools/space-setup/setup.js`: a new figure (shoes, tapered limbs with joints, palms with four fingers and a thumb, neck, hair), PCF-soft shadows from one key light (floor and wall receive), cables as a dense curve clamped above the floor and routed over the table's edge, materials transparent only while fading (`setOp`), the daylight wash and the window toned. Films re-rendered to `tools/.out/space-24/setup-{ru,en}.mp4`.
- `docs/space/OPERATOR.md`, `OPERATOR.ru.md`: Quality = Detailed by default, never lowered by itself; «slow picture» → a stronger computer first.

# SPACE-26 (SPACE track, 2026-12-09, iteration mode): one style for the Russian texts, no words on the players' screen, a plainer figure in the film — tree hashes: apps/space 46a2ecb352c7f981 → e65e26ce9c807e56; core 09a773ccf34af16e, apps/full 0148bb454440c3e3, apps/night 01e48ab7b26a947a, apps/light eb45619885105c52 unchanged
- `apps/space/texts.js`, `apps/space/lang/{de,es,pt,fr,it,ka}.js`: the glossary and the changed texts (table `tools/.out/space-26-texts.md`); `night.q.crashNote` removed; Space words two core keys its own way (`night.fxHint`, `night.music.off`); new keys `space.ops.health`, `space.health.*` in 8 languages.
- `apps/space/notice.js` (rewritten): the line never shows; `noticeList`, `noticeRun`, `onNotice`; `noticeOf()` names only what stops play (sound, camera). `apps/space/health.js` (new): notes core's hidden hints (#darkHint, #latWarn) through a MutationObserver, lists everything for the panel (`healthItems`, `healthRender`, `healthWire`).
- `apps/space/ops.js`, `index.html`, `night.css`: the «Needs attention» box at the top of the Stand tab; core's two hints `display:none`. `apps/space/lifecycle.js`: a stopped camera retried every 20 s. `apps/space/update.js`: no 20 s timer; `updateTake()`; `apps/space/autostart.js`: the nightly start takes a waiting version. `apps/space/shell.js`, `scene/host.js`: the crash note and `sceneStartNote` gone.
- `tools/probes/space/stand.js`: the SPACE-26 block (core's real «too dark» path with 8 fps frames, a Bluetooth hint, a stopped camera, a new version; CONTROL: the box). `tools/space-setup/setup.js`: the new figure. `docs/core/NAME-INDEX.md` regenerated. `docs/space/OPERATOR.md`, `.ru.md`. `docs/space/HANDOFF.md`: SPACE-6…9 moved to `archive/HANDOFF-history.md`.

# SPACE-27 (SPACE track, 2026-12-09, iteration mode): the operator's console — tree hashes: apps/space e65e26ce9c807e56 → 39bdd7b54053257c; core 09a773ccf34af16e, apps/full 0148bb454440c3e3, apps/night 01e48ab7b26a947a, apps/light eb45619885105c52 unchanged
- Mocks of three panels (A tidy card, B console, C side panel): `tools/.out/space-27/mock.html` → `option-*.png` (`tools/.out/space-27-mock.mjs`); the founder left the choice to us → B.
- `apps/space/index.html`: `#spaceOps` rebuilt — nav (`.space-ops-nav`, tabs with drawn icons, badge `#spaceOpsBadge`, `#spaceOpsDone` = back), main (`#spaceOpsHead`, `#spaceOpsClock`, close), six panes in cards (`.space-ops-grid`/`.space-ops-box`); new pane `now` (health box moved here, `#spaceOpsBig*`, `#spaceOpsQRoom`/`QSound`/`QMusic`, `#spaceOpsState`, `#spaceOpsToReport`). Every old id kept (compared by script).
- `apps/space/ops.js`: `OPS_TABS` gains `now` first; `OPS.tickMs` 2 s refresh of Now while open; opens on Now when something needs attention; `opsSpan`, `opsState` (exported); quick copies rendered by `seg`; segs up to 4 per row; ArrowUp/Down in the menu.
- `apps/space/health.js`: «Got it» on the dark and Bluetooth notes. `apps/space/lifecycle.js`: `lifeSoundOn` (ops.js reads the sound's state without touching audio.js). `apps/space/icons.js`: `ops-now`, `ops-people`, `ops-report`, `ops-back`.
- `apps/space/night.css`: the console (tokens `--space-ops-*`, `--space-ok`), phone layout ≤760 px; old card/tab rules and tokens `--space-ops-w`, `--space-ops-tabs` removed.
- Texts: 22 new keys in `texts.js` (en, ru) and the six language files; `space.ops.tab.stand` → Screen/Экран, `space.ops.done` → Back to the game/Вернуться к игре.
- `tools/probes/space/stand.js`: the SPACE-27 block; IDS list widened. `docs/space/OPERATOR.md`/`.ru.md`: the six pages. `docs/space/HANDOFF.md`: SPACE-27; SPACE-10…13 moved to the archive. `docs/core/NAME-INDEX.md` regenerated.

# SPACE-28 … SPACE-30 (SPACE track, 2026-12-09, iteration mode): the venue's colour, words, hours, check and PIN; clips by QR; looked after from afar — tree hashes: apps/space 39bdd7b54053257c → 84b123156d3b8f8d; core 09a773ccf34af16e, apps/full 0148bb454440c3e3, apps/night 01e48ab7b26a947a, apps/light eb45619885105c52 unchanged
- New in `apps/space/`: `brand.js`, `sleep.js`, `check.js`, `pin.js`, `clips.js`, `remote.js`, `pure/qr.js`, `status.html`/`status.js`/`status.css`. Changed: `index.html` (sleep veil, PIN pad, clip QR card, the console's new boxes, CSP), `ops.js`, `shell.js`, `main.js`, `stage.js`, `stand.js` (`standOnMode`), `film.js` (`maxSec`), `lifecycle.js` (`lifeHold`), `scene/host.js` (`sceneSleep`), `icons.js`, `night.css`, texts (115 keys × 8 languages).
- New outside: `api/status.mjs` (Vercel function, Space project only, Upstash REST), `tools/space-clips/` (the storage program, its check and READMEs), `tools/space-status-check.mjs`, `tools/probes/space/kit.js`.
- Tools: `check-static.mjs` (check 16 per Space line + CONTROL; NET_LISTED clips/remote/status; GLOBALS `Response`), `probe-browser.mjs` (Space's CSP control by http), `probe-data.mjs` (row «SPACE QR code (app)»), `licences.json` («upstash-redis-status»; THIRD-PARTY-LICENSES regenerated).
- Fix rounds: browser 2 (the census read a missing name; sleep rows needed a waiting stand; the remote row's key order), licences 1 (no literal https in texts and the placeholder).

# SPACE-31 + SITE-18 (SPACE track, 2026-12-11, iteration mode): the stand opens with a licence key — tree hashes: apps/space 84b123156d3b8f8d → 1b9a58166fd6d9b5; apps/site → f3feea260e43b73e; core 09a773ccf34af16e, apps/full 0148bb454440c3e3, apps/night 01e48ab7b26a947a, apps/light eb45619885105c52 unchanged
- New in `apps/space/`: `licence.js` (the gate, the ticket, renewals, plays, the panel's doors), `pure/licence.js` (laws), `pure/lickey.js` (the real public key), `admin.html`/`admin.js`/`admin.css` (the founder's keys page). Changed: `index.html` (lock card, mark, Report → Licence), `shell.js` (Begin waits for a good ticket; plays → licMode), `autostart.js` (waits for the ticket), `ops.js` (Licence box), `drift.js` (the mark drifts), `night.css`, texts (35 keys × 8 languages).
- New outside: `api/licence.mjs` (Space-only Vercel function; Upstash; signs tickets), `tools/space-licence/` (test key + `test-ticket.mjs`), `tools/space-licence-check.mjs`, `tools/probes/space/lic.js`; `docs/space/KEYS.ru.md`.
- Vercel (Claude Code, the founder's authorization 2026-12-09): env `SPACE_TICKET_KEY` (a fresh P-256 private JWK, sensitive, production + preview) — never printed or stored elsewhere. The founder connected Upstash (`KV_REST_API_*`); `SPACE_ADMIN_PASSWORD` is the founder's.
- Tools: `check-static.mjs` (NET_LISTED licence/admin; GLOBALS `AbortSignal`), `probe-browser.mjs` and `smoke-paths.mjs` (the test key served as lickey.js; a test ticket seeded in Space contexts; built trees get the test key written in and their precache rehashed), `probe-data.mjs` (row «SPACE licence laws (app)»), `licences.json` (the Upstash entry covers `api/licence.mjs`).
- Site (SITE-18): `tools/site/texts.mjs`, `tools/site-pages.mjs`; pages regenerated.

## SPACE-32 — 2026-12-11 — the stand opens at its quality
Track SPACE, run 32, 2026-12-11. Tree hashes: apps/space 1b9a58166fd6d9b5 → d82dcd0cddee9713; core 09a773ccf34af16e, apps/full 0148bb454440c3e3, apps/night 01e48ab7b26a947a, apps/light eb45619885105c52 unchanged.
- New: `apps/space/prep.js` (Start waits for the room's Detailed files, the bar), `tools/probes/space/prep.js`. Changed: `guard.js` (one-time drop of a Light stored before SPACE-25), `scene/host.js` (`sceneFilesIn`), `sw.js` (top-up progress messages), `main.js` (`prepWire` after the room is known), `shell.js` (Begin waits), `autostart.js` (waits), `index.html` (`#spacePrep`), `night.css` (bar; the panel's selects dark), texts (2 keys × 8 languages).
- Tools: `check-static.mjs` GLOBALS `MessageEvent`; `smoke-paths.mjs` Space `play` waits for `space-preparing` to go and says the page state when no frame comes; `tools/probes/space/stand.js` calls `checkPrep`.
## SPACE-33 — 2026-12-11 — the stand run from a phone
Track SPACE, run 33, 2026-12-11. Tree hashes: apps/space d82dcd0cddee9713 → 9c02d164751fc54d; core 09a773ccf34af16e, apps/full 0148bb454440c3e3, apps/night 01e48ab7b26a947a, apps/light eb45619885105c52 unchanged.
- New: `apps/space/control.js` (polls `/api/control`, applies commands through the panel's doors, the snapshot), `apps/space/pure/control.js` (laws), `apps/space/phone.html`/`phone.js`/`phone.css` (the phone page), root `api/control.mjs` (Space project only, Upstash), `tools/space-control-check.mjs`, `tools/probes/space/ctl.js`.
- Changed: `shell.js` (one doors object for the panel and the control; `roomKeep`), `roomswitch.js` (`roomKeep`), `guard.js` (start room = the kept one), `ops.js` (box «Run it from a phone»; Now: offline line and control line; `opsRefresh`), `prep.js` (`prepOffline`), `remote.js` (`remoteId`), `stand.js` (`standMode`), `index.html` (control box), `admin.js`/`admin.css` (the «Stand» line, «Run the stand»), `status.js` (its start line had been swallowed by a comment at SPACE-30 — the status page was blank), texts (46 keys × 8 languages).
- Tools: `check-static.mjs` (NET_LISTED control/phone), `probe-data.mjs` (row «SPACE phone control laws (app)»), `probe-browser.mjs` («SPACE side pages»: status, admin, phone on routed functions), `smoke-paths.mjs` (`/api/control` may answer 404; `api/` never counted as a file), `tools/probes/space/stand.js` (calls `checkCtl`), `licences.json` (the Upstash entry covers `api/control.mjs`; THIRD-PARTY-LICENSES.md regenerated).
- Docs: `OPERATOR.md`/`.ru.md` (phone control, the offline line, the kept room, the Mac launcher with the key), `KEYS.ru.md`, CLAUDE.md (one new line: Space's phone control), MODULE-MAP, TOOLS, NAME-INDEX; HANDOFF records SPACE-19 … SPACE-22 moved word for word to the archive.

## SPACE-34 — 2026-12-11 — deleting a key
Track SPACE, run 34, 2026-12-11. Tree hashes: apps/space 9c02d164751fc54d → 2a5a9bdf1f7e75e0; core 09a773ccf34af16e, apps/full 0148bb454440c3e3, apps/night 01e48ab7b26a947a, apps/light eb45619885105c52 unchanged.
- `api/licence.mjs` (op `delete`, only a switched-off key), `apps/space/admin.js` (button «Delete for good», `sureBtn` optional class), `admin.css` (`.ad-del`), `tools/space-licence-check.mjs` (6 cases, DEL/SREM in its mock store), `docs/space/KEYS.ru.md`.

## SPACE-35 — 2026-12-12 — honest privacy words, the full check, the long run
Track SPACE, run 35, 2026-12-12. Tree hashes: apps/space 2a5a9bdf1f7e75e0 → 166d42b1cdf9c87c; apps/site 02d4e116bae48bc4 → 4a5e852255f306fe (the phone pictures); core 09a773ccf34af16e, apps/full 0148bb454440c3e3, apps/night 01e48ab7b26a947a, apps/light eb45619885105c52 unchanged.
- Changed: `apps/space/texts.js` + `lang/{de,es,pt,fr,it,ka}.js` (`night.privacyBody`, `space.lic.privacy`), `index.html` (their fallbacks), `phone.css` (the switch knob a drawn circle); `apps/site/img/space/phone-{en,ru}.{webp,jpg}` (recaptured, `site-space-shots.mjs --only phone`).
- Checks: the full Level 4 set (see the record); the soak scratch `tools/.out/space-35/soak.mjs` (summary `soak-night35-summary.json`).

## SPACE-36 — 2026-12-13 — phone control asks every 2 minutes
Track SPACE, run 36, 2026-12-13. Tree hashes: apps/space 166d42b1cdf9c87c → 6ca74e84e6a3a747; apps/site 4a5e852255f306fe → 98f6ef7cda9240cf; core, full, night, light unchanged.
- `apps/space/pure/control.js` + `api/control.mjs` (`CTL.idleMs` 120000, `snapEveryMs` 900000), `phone.js` (`connectS` 135), texts in 8 languages, `index.html`, OPERATOR(.ru), `tools/site/space.mjs` + pages, `tools/licences.json` (+ THIRD-PARTY-LICENSES.md), CLAUDE.md.
- SPACE-36 later the same day: the key's end text (8 languages); records SPACE-23 … SPACE-24 moved to the archive. apps/space → 8761dbbf0edd8879.

## SPACE-37 — 2026-12-15 — the play side is the first hand's side
Track SPACE, run 37, 2026-12-15. Tree hashes: apps/space 8761dbbf0edd8879 → ad5380edd0355f63; core, full, night, light, jam, site unchanged.
- `apps/space/pure/handorder.js` (the side law, `decideMs` 250, no promotion), `apps/space/handorder.js` (fx keys with numbers, the first pincher last), `tools/probe-data.mjs` (`spaceOrderApp` rewritten), OPERATOR(.ru), NAME-INDEX regenerated.
- Checks: static PASS; data PASS (120 checks); «SPACE stand page» via `--eval` PASS (four hands: 3 owners). Full Space suite not run (iteration mode).

## SPACE-38 — 2026-12-15 — ?hands=2 (a speed test) and the speed study
Track SPACE, run 38, 2026-12-15. Tree hashes: apps/space ad5380edd0355f63 → a4acc2189263d6c5; core, full, night, light, jam, site unchanged.
- `apps/space/main.js`: `?hands=2` → `maxHands` 2. Checked in a browser (scratch `tools/.out/space-speed/hands2-check.mjs`): default handsMax 4, `?hands=2` 2. Static PASS.
- The study's numbers: `tools/.out/space-speed/result-*.json`, logs `log-*.txt`.
- Study (scratch `tools/.out/space-speed/compare.mjs`; HD 4000, 1920×1080, Light, fake camera, two rounds): rain — Night ≈ 45 fps p95 50–66 ms; Space 43 / 66 with the drift, 49 / 50 with the canvases still (A-B-A; the movement costs, the 3 % scale alone does not); waiting screen 28 fps p95 150 ms (its full-screen canvas cleared and drawn every frame), 22 with the demo. Forest the same pattern. Main thread in both: `readPixels` of the hand model ≈ 300 ms/s. With two real hands Space searches LN (4 hands) every 5th frame (60–120 ms here) — not measurable with the fake camera.
- Later the same day (the founder: Space still slower with `?hands=2`): `?still` (main.js adds `html.space-still`; night.css stops every drift and the 3 % scale) to test the drift on the real screen, where Chrome may show an untouched full-screen canvas directly but must recompose a moved one every frame (headless cannot show this). Checked in a browser: default 6 drift animations and scale 1.03; `?still` 0 and none.


## SPACE-39 — 2026-12-16 — a visible settings button (demo key), a random room again
Track SPACE, run 39, 2026-12-16. Tree hashes: apps/space a4acc2189263d6c5 → f3e0ac7b3558195a; core 5e0a0d4c327effbe, full 0148bb454440c3e3, night 01e48ab7b26a947a, light eb45619885105c52, jam 110fbb7af2db4b50, site 45640faf2f6bad29 unchanged.
- The founder: with `?still` Space slows less — the drift is a real cost on the real screen (the step-drift fix still waits for a «да»).
- Button: `index.html` `#spaceOpsBtn` (drawn icon `settings`, «Settings» + «Only in the test version», 8 languages `space.opsBtn`/`space.opsBtnNote`), `night.css` (top-left inside the held corner, `pointer-events:auto` — the shell lets clicks through; hidden while the panel is open), `licence.js` (shown only on a key whose kind is demo), `shell.js` (click → `pinAsk` → `opsShow`).
- Room: `guard.js` no longer reads `handsong.space.standRoom`; `roomswitch.js` drops it at start (`roomKeep` deleted → STALE-NAMES); `shell.js` the Room button and the phone's room no longer keep it. `tools/probes/space/ctl.js` now checks the room is NOT kept; `tools/site-space-shots.mjs` names the room in the address. OPERATOR(.ru).
- Checks: static PASS; data PASS (120 checks); browser scratch `tools/.out/space-speed/s39-check.mjs`: demo key → button shown, a real click opens the panel, the button hides while it is open; year key → no button; a stored rain + `?room=random` ×4 → rain, forest, rain, forest, the key removed. First run found the shell passing clicks to the canvas and the icon missing — fixed (2 rounds). Space suite not run (iteration mode).

## SPACE-40 — 2026-12-16 — the room holds still; players at once
Track SPACE, run 40, 2026-12-16. Tree hashes: apps/space f3e0ac7b3558195a → 942bcf70ae40e05c; core 5e0a0d4c327effbe and full, night, light, jam, site unchanged.
- `night.css`: `#scene`, `#canvas`, `.space-start-bg` no longer drift or scale (`--space-drift-scale` gone); logo, bars, start card, words, licence mark keep `space-drift`. `drift.js` pins only the small parts. The founder's `?still` test: Space almost as fast as Night. Burn-in: the room moves by itself, a random room each opening, the sleep hours; a static backdrop («Simple») is the only still full-screen part (accepted).
- Players: `index.html` row `#spaceOpsPlayers` + note `#spaceOpsPlayersNote` (Players page), `ops.js` (`OPS_PLAYERS_KEY`, `opsPlayers`, restart on close via `updateTake`/reload), `main.js` (reads the stored value through `nsKey` before boot; `?hands=2` still works), texts in 8 languages. The phone control's list is unchanged (no players command).
- `tools/probes/space/stand.js`: SPACE-21's drift checks replaced — the canvases hold still, two small parts drift on one clock; CONTROLS: a drift put back on the 2D canvas is seen; a restarted drift is seen apart and pinned back.
- Checks: static PASS; «SPACE stand page» via `--eval tools/.out/space40-stand.js --no-ui` pass, `[probe-browser] PASS`; scratch `tools/.out/space-speed/s40-check.mjs`: default 4 hands, canvases still; «One person» picked → note shown, closing reloads, then 2 hands. Full Space suite not run (iteration mode).

## SPACE-41 — 2026-12-16 — players at once from the phone
Track SPACE, run 41, 2026-12-16. Tree hashes: apps/space 942bcf70ae40e05c → 2d3b7c3edba502a4; core 5e0a0d4c327effbe and full, night, light, jam, site unchanged; root `api/control.mjs` changed (deploys with the Space project).
- `apps/space/pure/control.js` + `api/control.mjs`: `ctlCmd('atOnce', 1|2)` (numbers only), `ctlSnap` field `atOnce` (1 or 2). `control.js`: the snapshot carries `opsPlayers()`; the command stores it (`ops.js opsPlayersSet`) and restarts after the done mark (as «reload»). `phone.js`: «Players at once» One person / Two people + a note on the Players card. Texts `space.ph.atOnceNote` in 8 languages. OPERATOR(.ru).
- Checks: static PASS; `node tools/space-control-check.mjs` PASS — 31 checks (the server's copy = the stand's; the command law now passes `atOnce` 1 and refuses 3 and '2'); data runner (see report); scratch `tools/.out/space-speed/s41-check.mjs`: the phone page shows the choice and sends `{k:'atOnce', v:1}`; the stand takes it, reloads, then 2 hands.

# SPACE-42 (SPACE track, 2026-12-16): a key is taken only by a real play; Room → World — tree hashes before: not recorded (core b2239dbb153fad5a unchanged) · after: apps/space b4bd73862668e3b8 · apps/site d3a0e561f95d4121; core, full, night, light unchanged
- The founder: a personal link opened on a phone took a computer and started the days; agencies read mail on phones. Separate branch, no publish, no merge into dev.
- `apps/space/licence.js`: `phoneNow()` (Android / iOS / touch macOS), `peek()` (`op:'play'`, a throw-away device number, n 0 — the server returns «device» before any write for an unbound device), `openPending()` (no ticket + a key: phone → the phone card, nothing sent; computer → one look, then the stand runs with `L.pend`), `pendActivate()` after `LICENCE.actPlayMs` (15 s) of play in one stretch (the timer starts at the stand's 'play', stops at 'wait'); `tick()` retries while offline, `actGraceMin` 30 → «offline»; refusals (busy, ended, unknown, revoked) lock at the next waiting moment. `tryKey()` takes the same road. Play minutes wait in `S.pend` until the seat is taken. Probe handles `licPhoneDbg`, `licLinkDbg`, `licActMsDbg`.
- Lock card: `.space-lock-phonebox` (text, the link with `?k=`, «Copy the link», «Copied»/«press and hold»); `night.css` styles from tokens. Panel: `space.ops.licPend`, Free disabled while pending. Keys page: «First played» / «Первая игра».
- Room → World: `space.ops.room`, `space.ops.backdropNote`, `space.clip.why.background` (8 languages), `night.room` / `night.bgRoom` / `night.roomSounds` / `night.clip.noRoom` (6 language files; en/ru as Space overrides of core's keys — core and Night untouched), the page's English fallbacks. Kept: the EQ words (the venue's real hall). `docs/space/OPERATOR.md`, `OPERATOR.ru.md` (and a line «the key starts with the first play»), `docs/space/KEYS.ru.md`.
- Checks: static PASSED · `[probe-data] PASS — 120 checks, 0 differences` · `[space-licence] PASS — 38 checks` (new: a look → 409 device, the record byte-equal; unknown and revoked looks) · row «SPACE stand page» PASS with the new licence checks (a typed key takes nothing; CONTROL a short glance; a real play takes the seat; busy at the first play locks only when waiting; unknown key; a phone sends nothing and shows the link; CONTROL the same key on a computer looks once) · site-check PASS · check-licences PASS. Fix rounds: 1 (`getSelection` → `window.getSelection`, static check). Full Space suite not run (iteration mode).

# SPACE-43 (SPACE track, 2026-12-17): a phone never runs the stand — tree hashes before: apps/space b4bd73862668e3b8 (SPACE-42) · after: apps/space f65a37d407409665 · core b2239dbb153fad5a unchanged
- The founder's test: a demo key opened in Telegram's browser on a phone ran the stand. Cause: that phone held a ticket from before SPACE-42; SPACE-42's laptop card came only without a ticket.
- `apps/space/pure/licence.js`: `handheldOf(e)` (user agent, userAgentData.mobile, touch points, any-pointer: fine, screen size). `apps/space/licence.js`: `phoneNow()` uses it; `phoneCard()`; `start()` and `tryKey()` show the card before any ticket is judged.
- `tools/probes/space/lic.js`: a phone holding a ticket → the card (CONTROL: a computer runs); 18 browsers by real user agents (CONTROL: SPACE-42's rule misses one). Scratch `tools/.out/space-43/e2e.mjs`: 12 emulated devices on the real page.
- Checks: static PASSED · `[probe-data] PASS — 120 checks, 0 differences` · `[space-licence] PASS — 38 checks` · row «SPACE stand page» PASS (no differences) · e2e PASS 12. Published to space-release on the founder's word; the full check follows.
- Full check after publishing: `node tools/probe-browser.mjs --app space --limit-min 40` PASS (4 rows: own app, stand page, room sound, loudness; P.all = P.quick on Space) · `[space-control] PASS — 31 checks` · `node tools/smoke-paths.mjs --build`: every Space target PASS (repo tree, built at / and a sub-folder, ?probe production/preview, offline precache); one non-Space line («headroom page, repo tree», Night's tool page, 90-s timeout) failed once and PASSED on the one rerun (`--no-control`, every target) — load noise; the ks-worklet 404 line is the check's own CONTROL (caught).

# SPACE-44 (SPACE track, 2026-12-17): fewer words on the start card — tree hashes before: apps/space f65a37d407409665 (SPACE-43) · after: apps/space 2d17c1c301ccda87 · apps/site e4d51748cb88ca5e · core b2239dbb153fad5a unchanged
- Removed from the start card: the kicker «Stand demo / Демо стенда» and the lead line «The screen waits… / Экран ждёт…» (markup in `apps/space/index.html`; keys `space.kicker`, `space.demo` out of `texts.js` and the six `lang/*.js`). Their CSS rules stay, unused.
- `space.begin`: «Start / Начать» (de Starten, es Iniciar, fr Lancer, it Avvia, pt Iniciar, ka დაწყება); `space.opsHint`: «Settings: press and hold the top-left corner of the screen.» without «stand» (8 languages).
- `space.opsBtnNote` (the visible settings button, demo key only): «Not shown in the full version: press and hold this corner / В полной версии кнопки не видно: подержите этот угол» (8 languages) — was «Only in the test version», which read as if the full version had no settings.
- `tools/site/space.mjs` (start pages) and `docs/space/OPERATOR.md`/`.ru.md`: the button is «Start / Начать»; pages regenerated (`node tools/site-pages.mjs --write`).
- Captures: `tools/.out/space-44/after-start-{en,ru}.png`, `after-play-{en,ru}.png` (scratch `shots.mjs`, test key).
- Checks: static PASSED · `[probe-data] PASS — 120 checks, 0 differences` · `[site-check] PASS` · row «SPACE stand page» PASS (no differences). Fix rounds: 0.

# SPACE-44b (SPACE track, 2026-12-18): the start card's tips and the settings note shortened — tree hashes before: apps/space 2d17c1c301ccda87 (SPACE-44) · after: apps/space 9f935c6227ad1417 · core unchanged
- `space.stepLight`: «Light the player’s hands from the front. / Осветите руки игрока спереди.» (no «not from behind»); `space.stepStand`: «… The player stands 1–2 m away. / … Игрок стоит в 1–2 м.» (no «both hands in view»); `space.stepScreen` and its list item removed (8 languages).
- `space.opsBtnNote`: only «Not shown in the full version / В полной версии кнопки не видно» (8 languages; the founder: «hold this corner» is extra).
- The site's and the operator guide's fuller setup lists keep their lighting, distance and screen advice (not the start card).
- Captures `tools/.out/space-44/after3-*.png`. Checks: static PASSED · `[probe-data] PASS — 120 checks, 0 differences` · row «SPACE stand page» PASS (no differences). Fix rounds: 0.
