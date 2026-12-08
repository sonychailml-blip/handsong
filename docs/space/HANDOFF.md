# HANDOFF — SPACE track (Handsong Space, code id `space`, `apps/space/`)

The exhibition-stand version of Night: a big screen with a camera, played by whoever walks up, back to waiting when they leave. A byte copy of
Night (SPACE-1a) turned into its own app; Night stays. ⛳ Full, Night and Light must not change because of Space.

Read: `docs/space/PLAN.md` (the goal now, decisions, steps), `docs/space/WORK-LOG.md`. For clients: `docs/space/OPERATOR.md` (+ `.ru.md`), `docs/space/MARKET.md`.
Local: `http://127.0.0.1:5500/apps/space/` (`?probe` → `P.space`). Checks: `node tools/probe-browser.mjs --app space`.

## State
- `SPACE-1a` (2026-12-07): `apps/night/` copied byte for byte to `apps/space/` (279 files), committed alone.
- `SPACE-1b` (2026-12-07; + `CORE-34`): the copy runs as its own app — «Handsong Space» on the page, manifest and clip names; storage namespace
  `space`; profile `apps/space/data/space.json` = `profile.space` (CORE-34 pins it in `core/pure/profile.js`; `core/engine/surface.js` lists Space's
  engine calls, Night's own); its precache and worker messages `handsong-space-…`; the link preview words only (address and picture at SPACE-5).
  Tools: check-static, check-licences (+116 register files) and probe-data know Space; the browser runner `--app space` with the row «SPACE is
  its own app» (own small probe entry `tools/probes/space.js`). Not yet: build, smoke-paths, Vercel (SPACE-5).
- `SPACE-2` (2026-12-07): the stand loop (`stand.js`, law `pure/stand.js`): the start card is the stand demo's (what it does, light and camera
  tips, «Start the stand»; «How to play» hidden); after Begin the stand WAITS — the room lives, the lesson's showing hand loops (rises, each
  finger touches the thumb), one big line «Raise your hand — and play»; a hand → play; no hand 3 s → waiting again; 15 s → the three effects back
  to their values from before anyone played (`fxParamsOf`, the hand's own door). Guests get no controls, coaching lines, calibration offer,
  lesson or clip hint; the operator: a press held 1.5 s in the top-left corner shows Night's controls for 30 s. Rows: data «SPACE stand loop
  (app)», browser «SPACE stand page». Texts en/ru only (the other six fall back to English until SPACE-5).
- `SPACE-3` (2026-12-07): one player — boot's `frameFilter` (an existing core door) keeps only hands ≥ 55 % of the largest and ≥ 0.035 frame
  heights (`pure/player.js`; someone behind or a far passer-by plays nothing); the music at 35 % of its level while nobody is there (before the
  first player, 15 s after the last; the bed's own 1.2-s glide back); the forest's reach 0.5 (Night: 1) — a drier sound for a player who stands
  farther (kept every frame: the chain may not exist when the face comes on); the pointer hides after 2.5 s at rest. Full screen on Begin and the
  screen kept awake were already Night's. Rows: data «SPACE one player (app)»; browser «SPACE stand page» + music, reach, pointer. Next: SPACE-4
  (the operator panel, «your logo here», a counter) or SPACE-5 (the link) — the founder chooses.
- `SPACE-4` (2026-12-07): the demo play — while nobody is there, 6 s after the stand starts waiting and then once a minute, an 11.5-s
  phrase (15 notes, four fingers, heights) is played by a drawn hand: its pose (`core/gestures/pose.js`) goes into boot's `frameFilter`
  after the player filter, so the app plays and lights it exactly as a person's hand; the waiting screen's showing hand follows it; a real
  hand ends it at once; the stand counts real hands only (`demoReal`). Each reset (15 s after a player) moves to the next sound. Operator
  switch `demoEnable` (no panel yet). Rows: data «SPACE demo play (app)», browser «SPACE stand page» + demo notes, real hand, next sound.
  Next: SPACE-5 (the link: build, smoke-paths, own Vercel project and address, translations, preview picture).
- `SPACE-5` (2026-12-07): the client link, ready to deploy — `HANDSONG_APP=space` builds Space as Night (release edition on Vercel
  production, «Licences» page, precache on its own folder); `smoke-paths --space` (repo page + deploy + preview; also in `--build`); the
  stand's texts in es/pt/de/fr/it/ka; the link preview: `icons/og.jpg` (`site-images.mjs --only space-share`), og:url/og:image
  https://space.handsong.app/ (register «link-space-own»). ⛳ Vercel project `handsong-space` created by Claude Code via the CLI
  (2026-12-07, as Light: framework Other, env `HANDSONG_APP=space` production+preview, production branch `space-release`, Ignored
  Build Step = builds only `space-release`/`dev`, domain space.handsong.app). DNS is on Cloudflare: the founder adds CNAME `space` →
  `e1c8d581b206ac60.vercel-dns-017.com` (DNS only). Publish: `git push origin dev:space-release`.
- `SPACE-6` (2026-12-07): a short lesson for each new player + three design proposals. The first hand after the start or a reset is a new
  player (`standOnPlayer`); the shell starts Night's in-play lesson in a stand mode (`learnBegin(_, { stand:true })`, law `LEARN.stand`:
  raise → pinch → fingers → height → effects → «You are playing!» 3 s; each step passes by itself after 15 s; no Skip, no choice, nothing
  stored). The same player back within 15 s keeps it; the waiting screen hides it; the reset ends it. A ?probe page starts without it
  (`spaceLessonDbg`). Rows: data «SPACE lesson per player (app)», browser «SPACE stand page» + the lesson. Design: three looks (Quiet,
  Poster, Stage) for the waiting screen and the start card, mock-ups over the real room — `tools/.out/space-6/look-*.png`; the founder chooses.
  Next: SPACE-7 — the chosen look built; then the operator panel, «your logo here», the counter.
- `SPACE-7` (2026-12-08): the chosen look. Waiting screen = look B «Poster» (the founder's choice): wordmark, headline «Play music / with
  your hands», one line, three numbered steps on a shade at the left, the showing hand and the demo hand on the right (`DEMO.x` .44 → .70);
  in portrait the words sit at the bottom and step aside while the demo plays (`body.space-demo-on`). Start card = look A: larger on a big
  screen, a kicker «Stand demo», a shorter lead, a third step «A big screen at eye level» (own icon `screen`). New keys `space.kicker`,
  `stepScreen`, `wait1/2`, `waitSub`, `ws1–ws3b` in eight languages (`space.wait` retired). Screens: `tools/.out/space-7/*.png`.
  Next: the operator panel, «your logo here», the counter.
- `SPACE-8` (2026-12-08, the founder's first look at the live site): the whole hand's points by default at a stand (Night: fingertips
  only; a device that chose fingertips keeps them); the stand lesson's last step adds the effects hand's other two fingers («Middle: warm
  or bright. Ring: wave», Night's `fxmore`) after the echo — six steps.
- `SPACE-9` (2026-12-08, overnight): the operator's panel (`ops.js`). The corner press (1.5 s, top-left) now opens one card: room, sound, «a
  new sound for each player», music level, language (the start card's eight), «demo play when nobody is there», «a short lesson for each
  player»; «More settings» shows Night's controls for 30 s; it closes after 60 s untouched, on Escape, on Done. The three switches are stored on
  this device (`handsong.space.standDemo/standLesson/standRotate`); a ?probe page still starts without the lesson. The start card names the way in
  (`space.opsHint`). New keys `space.opsHint`, `space.ops.*` in eight languages. Screens: `tools/.out/space-9/*.png`.
- `SPACE-10` (2026-12-08, overnight): the client's logo (`logo.js`). The panel's «Client logo → Choose a picture» reads a file on this device,
  scales it into 800×400 (PNG keeps transparency), stores it (`handsong.space.standLogo`, a data URL — the CSP's `img-src data:` already allows
  it) and shows it top-right: large on the waiting screen, smaller and a little dimmer in play (`body.space-waiting`). «Remove» takes it away; a
  file that is not a readable picture is refused with a line. Nothing is uploaded. Screens: `tools/.out/space-10/*.png` (a «YOUR LOGO» sample).
- `SPACE-11` (2026-12-08, overnight): the counter and the post-event report (`count.js`, law `pure/count.js`). A player = the stand's new
  player until its reset; their time in play and the solo's notes join the day's numbers (by hour too; a touch under 1.5 s is no player; 120
  days kept) in `handsong.space.standCount`, written at each reset and when the page goes. The panel: «Today: players · minutes · longest»,
  «Save the report» (a CSV file to Downloads: a day table and an hour table, numbers only), «Clear the counts» (a second tap within 4 s).
  Nothing is sent. Sample: `tools/.out/space-11/sample-report.csv`, the panel `tools/.out/space-11/tv-en-ops.png`.
- `SPACE-12` (2026-12-08, overnight): screen care against burn-in. While waiting, the words, the wordmark and the logo drift a little (±1.1 vw,
  ±1.4 vh over 15 minutes, CSS `translate` animation; none in play). After each 10 minutes with nobody there they rest — fade out for 20 s,
  only the living room stays (`standRest` in `pure/stand.js`, `body.space-rest`). Not covered: Night's depth bar at the right edge stays still.
- `SPACE-13` (2026-12-08, overnight): the operator's guide, `docs/space/OPERATOR.md` and `OPERATOR.ru.md` — what is needed, a 15-minute setup
  checklist, the panel item by item, how the stand behaves, the computer (sleep, notifications, Chrome kiosk, start with Windows, a `stand.bat`
  that reopens Chrome after a crash; macOS), a troubleshooting table, before/after the event. Not tried on a real stand: the kiosk lines and
  the `.bat`. ⚠️ Open: after a restart someone must press Start once (rule #1: sound only after a person's press) — an auto-start is the
  founder's decision.
- `SPACE-14` (2026-12-08): the soak (scratch scripts `tools/.out/space-14/soak.mjs`, `fast.mjs`, `fast2.mjs`). 48 min of synthetic players
  (the session ended there): 0 errors, 0 crashes, audio steady, heap after GC +~4.5 MB/h. Targeted: 150 players → listeners and nodes flat,
  ~8 KB heap per player; panel and room switches → flat (+0.3 MB per room switch). Open: a full 10-hour run
  (`node tools/.out/space-14/soak.mjs 600 long`, in any terminal).
- `SPACE-15` (2026-12-08, the founder's four points): (1) the FIRST hand in view plays the notes, the second shapes the sound, left or right
  alike (`handorder.js`, law `pure/handorder.js`: last in boot's `frameFilter`, each hand's label rewritten by its job; jobs follow the palm's
  place; a lone effects hand at rest takes the notes after 0.5 s). The stand's lesson names no side (`space.learn.raise/raiseOther/effects`,
  eight languages). (2) The depth reached only half the bar: SPACE-3's `REACH=0.5` → 1, and an uncalibrated stand's depth was the laptop law
  (full at 2 m) → each player's own near point (their nearest reach, smoothed) fed to the core's calibrated law (CORE-35 `near`). (3) Both
  sensitivities start at the top (2×; once per device and after «reset», `handsong.space.standSens`); the travel slider works uncalibrated.
  (4) The demo's hand: its points came from the probes' pose (fingers fanned from the pinch point) under a silhouette of another shape → both
  now from the showing hand's law (`learnhand.ghostPoints`, + `roll`), fingers curl in/out over 90/80 ms, the hand leans and sways.
  Rows: «SPACE hand order (app)», «SPACE demo play (app)» + the drawn hand read by the core's pinch rule (and its CONTROL).
  15b: the lesson's showing hand is drawn for the hand that really plays (each track votes the camera's left/right; `handSides()`), the other
  one for the effects steps.
- `SPACE-16` (2026-12-08, the founder: «do all that can be done now», after the market notes `docs/space/MARKET.md`): (1) busy hours — the
  panel's «Busy hours: three steps instead of six» (shown while the lesson is on; `handsong.space.standShort`): raise → pinch → echo, each step
  passing after 8 s at most (`LEARN.standShort`, `standShortMs`, `standPlan`), about half a minute. (2) Burn-in: the bars the demo's hand shows
  drift with the waiting words. (3) The site's Space page answers the venues' questions (SITE-14). Rows: «SPACE lesson per player (app)» +3
  (busy hours, its CONTROL), browser «SPACE stand page» + the busy-hours switch. Open, the founder's: auto-start after a restart (rule #1), a
  take-home clip by QR (rule #33), duo play; a real-stand test; the 10-hour soak.
- `SPACE-17` (2026-12-08, the founder: «the look as now, more hands recognised, more hands play notes»; + `CORE-36`): up to four hands at once.
  `main.js`: `boot({ maxHands:4 })` (the detector's third model, CORE-36) and `setOwnPerHand(true)` (each hand its own live voices). The order
  (`pure/handorder.js`): the oldest play hand is the lead (depth, lesson); a new hand shapes the sound only while none does and it looks like the
  lead's own other hand (not the lead's camera side, within 7 hand sizes, a like size); every other hand plays notes. Labels: the lead keeps
  the play label, other play hands get it with their track number ('Right#3'). Voices (profile): firefly 16, handpan 8, singing bowl 6. The
  player filter already kept every hand of like size (people side by side), unchanged. Rows: «SPACE hand order (app)» 29 cases; browser
  «SPACE stand page» + four hands asked, three hands on three owners (CONTROL by side: one). Open: the cost of four hands on a real stand computer.
- `SPACE-18` step 1 (2026-12-08, the founder: «Space must stop looking like Night»; proposals `tools/.out/space-18/` — A «Gallery», B «Beam»,
  C «Pulse»; the founder chose A and B as two themes, step 1 = the mark, the font, the colour): the mark is an open ring with the brand's dot in
  its gap (the circle a guest steps into) + «space» heavy + a small «hand·song» (`mark.js` draws it into every `[data-space-mark]`: the start
  card, the waiting screen, the ⓘ card; the dot keeps `emblem-glow`, so the start's dot still flies into the room). One font: Inter (OFL, the
  same files as Light's, `fonts/inter/`), titles at 400, never thinner (a projector eats thin strokes); Literata and Andika no longer used
  (files kept; a later cleanup). Colour: `--space-brand` amber #ffc978; every interface accent is `--space-ui` (= the brand), the room's tint
  colours only the room's drawing (the hand, its glow). Next: step 2 — the two themes and their switch in the panel; step 3 — the waiting
  screen and the start card in the new look (own backdrops instead of the forest).
- `SPACE-18` step 2 (2026-12-08): two looks, picked in the panel («Look»: Beam | Gallery; `theme.js`, `handsong.standTheme`, ids permanent,
  default «beam»). A look is `data-space-theme` on the root; night.css gives «gallery» a white accent (`--space-gallery-brand`). Texts in
  eight languages (`space.ops.look`, `space.theme.*`). Browser «SPACE stand page» + the look switch (CONTROL: the accent differs).
- `SPACE-18` step 3 (2026-12-08, revised the same day — the founder: «our rooms are beautiful, why hide them behind black»): the LOOK
  (Beam | Gallery) sets only colours, mark and cards; the BACKGROUND is separate — «Room» (the live room, the default) or «Simple» (`stage.js`:
  the look's plain light in 2D, no WebGL, the room still heard — for a weak computer). `theme.js` `BACKDROPS`, `handsong.standBackdrop`,
  `data-space-bg` (set in `guard.js` before the first paint); `themeBg` maps the asked room picture to «stage» only under Simple (main.js wraps
  `hooks.scene`, read back as «forest»). The start screen shows the room's still as in Night; on Simple a CSS hint of the look. The hand's
  light: the room's tint on the room, the brand on Simple (`--space-hand`). A look «room» stored by step 3's first form reads as Beam.
- `SPACE-18` step 4 (2026-12-08, the founder: «make it most convenient for the operator»): ONE operator panel in five tabs — Stand (look,
  background, room, logo, language, quality, full screen), Sound (sound, new per player, mood, music, music level, room sounds, the music's
  answer, notes stay), Guests (demo, lesson, busy hours, hand points, note field), Hands (setup, camera, travel, effects, reset), Report
  (counts, licences, write to us). The controls moved from the inherited settings card keep their ids and wiring; «More settings» is gone;
  the screen choice, «play with right/left» and «How to play» stay only in the unused inherited card. Cards: warm black (Beam), graphite
  (Gallery). Phone: tabs in rows of three. Browser «SPACE stand page»: one pane per tab (CONTROL two panes), every setting inside the panel,
  the background per choice.
- `SPACE-18` step 5 (2026-12-08, the founder: «I thought we were changing this page's design»): the START PAGE in the look's own design (mocks
  A/B) — Beam: warm black card, amber hairline, centred, glowing pill button; Gallery: graphite, square corners, left text, dashes. Behind it the
  look's light (`startbg.js` → `stageDraw(…, 'side')`, ~30 fps, only while `#start.on`), the ring clear of the card; the room's still hidden
  under it until «Start the stand», then the room opens as before. Footer: privacy line, then language + Privacy, then the panel hint. TV size
  tier (≥1600×900). Browser «SPACE stand page»: canvas placed and stopped, footer holds rule-#33 items, ring clear of a 720 px card (CONTROL).
- `SPACE-19` (2026-12-08, the founder: every pair of a room sounds well; shuffled circle; the operator can pin): at each reset (15 s without a
  hand) the stand moves the MOOD, the SOUND and the MUSIC, each in its own shuffled circle (`apps/space/pure/shuffle.js bagNext`: random order,
  each once per round, never the current one — no repeat in a row). Music Off stays off. The panel switch «A new mood, sound and music for each
  player» (`handsong.standRotate`, on by default) off = all three stay. The changes are not stored (a reload starts from the operator's own
  choice). Probe: six resets move all three (CONTROL), off keeps them, the circle law (CONTROL); the stand rows put the mix back.
- `SPACE-20` (2026-12-08, the founder: «iPhone-level quality»; the 10-hour soak later): OFFLINE proved — `node tools/smoke-paths.mjs --space`
  has «Space offline» (deploy tree: the precache fills after Start, a second visit offline starts and detects a camera frame, no listed file asked
  of the network; CONTROL: without the worker the page does not open). Space's build keeps the rain's media with the LATER files (topped up after
  the start), none on demand — a room switch never waits for the venue's Wi-Fi. POLISH (captures `tools/.out/space-20/`): own app icons (ring
  mark, `tools/space-icons.mjs`, register «space-app-icons»), own link picture (`site-images.mjs --only space-share` → `spaceShare`), manifest
  and theme colour #080808, the licences page in the stand's dark (Space only), the start's loading line, messenger box and «Try again» in the
  look's shapes, the waiting line without a lone last word; Night's Andika and Literata removed from Space. Smoke fixed for Space (its font, its
  panel). Open: the 10-hour soak; a real stand; the site's Space page still shows Night's emblem (a SITE run).
