# HANDOFF — SPACE track (Handsong Space, code id `space`, `apps/space/`)

The exhibition-stand version of Night: a big screen with a camera, played by whoever walks up, back to waiting when they leave. A byte copy of
Night (SPACE-1a) turned into its own app; Night stays. ⛳ Full, Night and Light must not change because of Space.

Read: `docs/space/PLAN.md` (the goal now, decisions, steps), `docs/space/WORK-LOG.md`. For clients: `docs/space/OPERATOR.md` (+ `.ru.md`), `docs/space/MARKET.md`.
Local: `http://127.0.0.1:5500/apps/space/` (`?probe` → `P.space`). Checks: `node tools/probe-browser.mjs --app space`.

## State
- `SPACE-1a` … `SPACE-4` (2026-12-07): the copy, its own name and storage, the stand loop, one player, the demo play — moved word for word to `archive/HANDOFF-history.md` («SPACE track, SPACE-1a … SPACE-4», at SPACE-23).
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
- `SPACE-18` steps 1–3 (2026-12-08): the ring mark, Inter, the amber brand, the looks Beam | Gallery, the backgrounds Room | Simple — full text moved to `archive/HANDOFF-history.md` («SPACE-18 steps 1–3»).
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
- `SPACE-21` (2026-12-09, the founder: «make sure there is burn-in protection»): the drift now runs ALWAYS, in play too — the room (`#scene`) and
  the 2D canvas over it (the plain light's beam and ring, the hands' lights, the camera picture) at scale 1.03 (margin 1.5 % > drift 1.1vw/1.4vh:
  no edge ever shows), the depth bars and the logo, the start card and its light. `drift.js` pins every drift to the document's clock (startTime 0;
  a room switch makes `#scene` anew — it rejoins the 2D canvas). Probe: in play all drift, margin law (CONTROL scale 1), one clock (CONTROL: a
  restarted drift seen and pinned back). Waiting words still rest 20 s every 10 min.
  The 10-hour soak after it: 254 players, 0 errors, 0 crashes, audio steady; heap after GC 25 -> 59 MB (~3 MB/h, slowing) — found at
  SPACE-22. Long frames 1.3-1.8 s about once in 70 min while waiting (headless). Smoke `--space` PASS.
- `SPACE-22` (2026-12-09, the founder: autostart, why memory grows, the site, a setup film): **autostart** `apps/space/autostart.js` — with
  `?autostart` and a browser that lets sound play (a silent sound element at volume 0, never an audio context — rule #1) Begin's own handler
  runs; the launcher `docs/space/stand.bat` (kiosk, `--autoplay-policy=no-user-gesture-required`, own profile, reopen loop; OPERATOR.md/.ru).
  **Nightly fresh start** (only with `?autostart`): after 20 h, 03:00–06:00, 10 quiet minutes (or 48 h) → reload. **Memory**: plain play
  flattens within an hour (+2.4 MB, last 15 min +0.08); audio nodes and listeners steady; room round trips with play add ~0.7 MB each and stop
  after ~4 (rain 27, forest 31 MB): caches of built sounds and rooms (rule #3), bounded — no leak fix needed; the nightly start is the guard.
  Probe «SPACE stand page»: nothing starts without `?autostart`, the once-a-day law, CONTROL a law without the hour. Site: SITE-16. The setup
  film (dev): `tools/space-setup/` (`node tools/space-setup/render.mjs ru|en [--stills]`, three.js scene → ffmpeg) → `tools/.out/space-22/setup-*.mp4`.
- `SPACE-23` (2026-12-09, the founder: «yes, the equalizer and the loudness levelling»; + `CORE-37`): **the room's sound** — the panel's
  Sound tab: «Room sound» Balanced | Echoing hall (bass −6) | Softer treble (−5) | Small speakers (−4/+2/+1) and three sliders Bass / Middle /
  Treble ±9 dB (`apps/space/eq.js`, stored `handsong.standEq` via nsKey, applied at the face) on the core's opt-in master EQ (CORE-37
  `setMasterEq`: low shelf 120 Hz, peak 1 kHz, high shelf 6 kHz between the master and its dynamics, live only, built on the first call —
  never set = no nodes). **Loudness levelled**: every timbre the stand can give (the forest's four, the rain room's five), a dry 4-note
  phrase with the stand's trims, K-like loudness: the rain room's were ~5.7 dB under the forest's → its levels in Space's copy +4.5…+6 dB
  (`rooms/rain/pure/room.js`); now all within −0.4…+0.9 dB of the median. The beds and the ambience were levelled between rooms before
  (RELEASE-1, RAIN-3) — unchanged. Rows (browser): «SPACE room sound (EQ)» (real click and slider; the filters linked master → EQ →
  dynamics, CONTROL an absent link refuses; response = reference filters; clamp; the operator's bands put back) and «SPACE loudness even»
  (±1.5 dB of the median; CONTROL the Firefly without its trim leaves it; ~90 s). Texts in 8 languages; `unit.db` en/ru.
- `SPACE-24` (2026-12-09, the founder: the laptop's place, the laptop's own camera, specs, other layouts, the camera's height and the depth):
  the setup film v2 (`tools/space-setup/setup.js`, 160 s, 14 scenes; `render.mjs` → `tools/.out/space-24/setup-{ru,en}.mp4`, `--stills` one
  PNG per sub-step): the picture's bottom edge at chest height (1.33 m), the camera centred just below it at 1.3 m; the laptop at the side in
  every scene with its USB/HDMI cables; a side-view scene «Why chest height» (the hand at the screen's bottom and top, 1 m apart: the camera
  low 0.6 m → 44 %, at chest 1.3 m → 12 %, above the screen 2.9 m → 41 % farther, computed from the drawn geometry); three layouts — a TV
  with the laptop's own camera (Win+P «Second screen only»), a short-throw projector, an LED wall; six rules. `OPERATOR.md`/`.ru.md`: what
  you need, setup step 1, «Three layouts», «Why chest height», «Choosing the laptop and the camera», the Sound tab's «Room sound». Site: SITE-17.
  Stale: the start card's tip «A big screen at eye level» (`space.stepScreen`, 8 languages) — to change with the founder's word.
- `SPACE-25` (2026-12-09, the founder: «always the maximum; keep the other modes in the settings; no automatic switching» + «the film
  without slips»): **Detailed always**. `scene/host.js` `SCENE_LEVEL_DEFAULT='full'` — the start level is the stored choice or Detailed; the
  ≤2 GB step-down, the Detailed crash guard (`handsong.nightDetailedRun`) and the lost-context step-down are gone; `shell.js firstGpu` no
  longer stores Light for a weak GPU; `guard.js` paints its still for the stored level or Detailed. Kept: the operator's choice in Settings,
  «Detailed held back» while offline files are missing (comes back by itself). Row «SPACE stand page» checks the default, no step-down, no
  Light stored (CONTROL: a stored «reduced» still wins). Film: a new figure (shoes, tapered limbs, palms with fingers, hair), shadows (PCF
  soft), cables kept above the floor and over the table's edge, opaque materials only fade when they fade; `OPERATOR.md`/`.ru.md`: Quality
  = Detailed by default, nothing lowers it by itself.
