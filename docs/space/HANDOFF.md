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
- `SPACE-6` … `SPACE-9` (2026-12-07/08): the lesson, the chosen look, the first look's fixes, the operator's panel — moved word for word to `archive/HANDOFF-history.md` («SPACE track, SPACE-6 … SPACE-9», at SPACE-26).
- `SPACE-10` … `SPACE-13` (2026-12-08): the client's logo, the counter and report, screen care, the operator's guide — moved word for word to `archive/HANDOFF-history.md` («SPACE track, SPACE-10 … SPACE-13», at SPACE-27).
- `SPACE-14` … `SPACE-17` (2026-12-08): the soak, hand order and depth, busy hours, four hands — moved word for word to `archive/HANDOFF-history.md` («SPACE track, SPACE-14 … SPACE-17», at SPACE-28).
- `SPACE-18` steps 1–3 (2026-12-08): the ring mark, Inter, the amber brand, the looks Beam | Gallery, the backgrounds Room | Simple — full text moved to `archive/HANDOFF-history.md` («SPACE-18 steps 1–3»).
- `SPACE-18` steps 4–5 (2026-12-08): one operator panel in five tabs; the start page in the look's own design — moved word for word to `archive/HANDOFF-history.md` («SPACE track, SPACE-18 steps 4–5», at SPACE-31).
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
- `SPACE-26` (2026-12-09, the founder: «one style for the Russian texts, Space only» + «no words on the players' screen; the operator sees it
  in the panel» + «the figure: thumbs on the wrong side, square feet, too many parts»): **texts** — one word for one thing (игрок, вторая рука,
  компьютер, комната = Лес/Дождь only, «коснитесь большим пальцем», «держите касание и ведите», «Выкл.»); Quality High/Medium/Low (night.q.*),
  Background Full/Simple, Room sound As is/Echoing hall/Harsh sound/Small speakers, the Sound tab's «Instrument», the tab «Players», the start
  card's screen and camera tips (chest height, centred, 1–2 m); the quality crash note removed (`sceneStartNote` gone); the other six languages
  follow where the meaning changed; table `tools/.out/space-26-texts.md`. **No words on the players' screen**: `notice.js` never shows its line
  (a new version no longer pauses play); core's «too dark» and Bluetooth hints stay hidden (`night.css`) and `health.js` notes them; the panel's
  Stand tab opens with «Needs attention» (time, a button where it helps); a stopped camera is retried every 20 s (`lifecycle.js`); the nightly
  fresh start takes a waiting version (`update.js updateTake`). Row «SPACE stand page» proves it through core's real hint path (CONTROL: the box
  lists 4 and hides when all is well). Film: thumbs inside, rounded shoes, a turned torso without joint balls. `OPERATOR.md`/`.ru.md` follow.
- `SPACE-27` (2026-12-09, the founder chose option B of three drawn panels, «the one that fits our goal best» + «every option kept, nothing
  lost»): the operator's panel became a CONSOLE over the whole screen (the game veiled, opaque, no blur): a menu on the left — Now, Screen,
  Sound, Players, Hands, Report — and the page in cards. **Now** (new): «Needs attention», today's numbers large, quick copies of the room,
  the instrument and the music level, the stand's state (camera frames a second from `latReport`, sound via `lifecycle.lifeSoundOn`, a
  waiting version, quality), the clock and the time since start; the menu's badge counts what needs attention and the console opens on
  Now when something does. «Got it» puts a light / Bluetooth note away (`health.js`). Tab «Stand» renamed «Screen», «Done» → «Back to
  the game». Every control kept its id and wiring (a script compared the old and new markup: no id lost). Mocks and shots:
  `tools/.out/space-27/` (option-*, now-* before, final-* after). Row «SPACE stand page» proves every control is seen on its page (CONTROL:
  one hidden is caught), the quick copies drive the real settings, the numbers, the state, the badge, the clock. 22 new keys × 8 languages.
- `SPACE-28` (2026-12-09, the founder: «do everything we planned», 6 hours): the venue's own stand. **Colour** (`brand.js`): ten presets
  + any colour (Screen page «Colour and words»), the ink on it chosen by contrast (WCAG), a too-dark colour lifted to luminance 0.2; drives
  `--space-brand`/`--space-on-brand` and the beam's tints (`stage.js beamCol`). **Own words** for the waiting screen (two lines + a small one,
  empty = ours in every language). **Opening hours** (`sleep.js`, Screen page): outside them, once the stand waits and the console is closed,
  it sleeps — black screen (`#spaceSleep`), no WebGL frames (`scene/host.js sceneSleep`), no detection (`main.js detectPause`), sound
  suspended (`lifecycle.js lifeHold`); a tap wakes it for an hour; «Sleep now». **Pre-open check** (`check.js`, Now page): 5 s — camera
  frames, picture fps, sound running + a three-note test; green/amber per line. **PIN** (`pin.js`, «This computer»): 4 digits before the
  console opens; 5 wrong → 30 s wait; `?resetpin` in the address clears it. Rows: `tools/probes/space/kit.js` (called from «SPACE stand page»).
- `SPACE-29` (2026-12-09, the founder chose variant B): **a clip by QR** (`clips.js`, Players page; off by default). Each play is filmed by
  `film.js` (the room only — never the camera's image; ≤ 180 s, ≥ 6 s), PUT to the VENUE'S OWN storage (`<address>/clips/<id>.mp4`, a
  Bearer key; typed in the panel; https only, an address without a scheme taken as https), then the waiting screen shows a QR to
  `<address>/v/<id>` for 20 s with «The clip has no camera image; it is kept by the organiser». Our own QR encoder `pure/qr.js` (ISO/IEC
  18004, byte mode, ECC M, v1–10; checked against an outside decoder in a scratch run; data row «SPACE QR code (app)»). The storage program:
  `tools/space-clips/server.mjs` (zero dependencies; clips deleted after DAYS, default 14; page ru/en; `README.ru.md`/`README.md`, check
  `node tools/space-clips/check.mjs`). ⛳ Space's CSP `connect-src 'self' https:` (the founder's decision; static check 16 holds Space to
  its own line, Full/Night/Light unchanged; the runner's CSP control uses an http host for Space).
- `SPACE-30` (2026-12-09): **looked after from afar** (`remote.js`, Report page; off by default). Switched on: a code `ABCD-EFGH` + a secret,
  every 5 min a post of numbers only (frames, light, sound, players, minutes, clips, version, asleep) to OUR `/api/status` (root `api/status.mjs`,
  answers only in the Space project; the first post claims the code with the secret's hash; kept 7 days); the panel shows the code, a QR and
  the link to `status.html#c=CODE` (green / amber / grey dots, several codes). Storage: Upstash Redis via the Vercel marketplace (env
  `KV_REST_API_URL`/`KV_REST_API_TOKEN`) — ⚠️ the founder must add it once (terms need a person). Register «upstash-redis-status».
  Check `node tools/space-status-check.mjs`. Open: a real phone scanning a real clip; the storage on a real server; Upstash connected.
- `SPACE-31` (2026-12-11, the founder: «hide the open version; personal links to see who really looked; one stand, one computer, one key»):
  **licence keys**. The stand opens only with a key (`ABCD-EFGH-JKMN`): a personal link `?k=` (taken and wiped from the address) or typed on
  the LOCK CARD (`#spaceLock`, over the start card; «Start the stand» and `?autostart` wait for it). The first start asks `/api/licence` (root
  `api/licence.mjs`, Space project only, Upstash) and keeps a signed TICKET (ECDSA P-256; private key only in Vercel env `SPACE_TICKET_KEY`,
  public half `apps/space/pure/lickey.js`): ≤ 30 days offline, renewed quietly online once a day, a clock put back or > 720 h offline locks at
  the next waiting moment. Kinds: demo 14 days / 3 computers / «Demo» mark; pilot 30, year 365, event 3 — one computer, the firm's name small
  bottom-left (`#spaceLicMark`, drifting). Panel → Report → Licence: the key, «Free this computer» (once a month), «Enter another key». The
  founder's page `apps/space/admin.html` (password env `SPACE_ADMIN_PASSWORD` — the founder sets it): make a key + its link, see opens,
  computers, plays with a hand and minutes; +30 days, unbind, switch off/on (`docs/space/KEYS.ru.md`). Sent: key, a random device number, a
  system word, play minutes (rule #33 exception, the founder's decision). Laws `apps/space/pure/licence.js` (data row «SPACE licence laws
  (app)»); the server keeps its own copy, proved equal by `node tools/space-licence-check.mjs`. The checks open the stand with a TEST key
  (`tools/space-licence/`: the runners serve its public half as lickey.js and seed a test ticket). Site: SITE-18.
- `SPACE-32` (2026-12-11, the founder: «it must open at high at once; a loading bar if needed»; the panel's language list unreadable):
  **the stand opens at its quality**. (1) `guard.js` drops ONCE (mark `handsong.space.qualityReset`) a Light stored before SPACE-25 — a weak
  GPU's first visit (PERF-4) had stored it by itself, so the founder's HD 4000 stand opened at «Low»; a choice made after it stays.
  (2) `prep.js`: while the current room's Detailed files are not in the precache (`scene/host.js sceneFilesIn`), «Start the stand» and
  `?autostart` wait; the start card shows a bar fed by the worker's top-up progress (`sw.js` 'handsong-space-fill'); the worker is asked again
  every 10 s; never forever — offline or after 180 s it opens as before (Detailed held at Standard, NIGHT-14c). (3) The panel's selects draw
  their open list dark (`color-scheme`, opaque options). Checks: `tools/probes/space/prep.js` in row «SPACE stand page» (CONTROL: files
  forced missing → Start waits, bar shown; progress moves it; in → ends); smoke's Space `play` waits for `space-preparing` to go.
  Open question: the start room is still random per visit (inherited from Night) — a stand may want the operator's room.
