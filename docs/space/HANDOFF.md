# HANDOFF — SPACE track (Handsong Space, code id `space`, `apps/space/`)

The exhibition-stand version of Night: a big screen with a camera, played by whoever walks up, back to waiting when they leave. A byte copy of
Night (SPACE-1a) turned into its own app; Night stays. ⛳ Full, Night and Light must not change because of Space.

Read: `docs/space/PLAN.md` (the goal now, decisions, steps), `docs/space/WORK-LOG.md`. For clients: `docs/space/OPERATOR.md` (+ `.ru.md`), `docs/space/MARKET.md`.
Local: `http://127.0.0.1:5500/apps/space/` (`?probe` → `P.space`). Checks: `node tools/probe-browser.mjs --app space`.

## ⏸ Where we stopped (2026-12-13, the founder: «зафиксируй этап»; the work moves to Light's page)
- **Ready to send to venues:** the stand (SPACE-1 … SPACE-36: keys, phone control, sleep and hours, offline, the panel, 8 languages, the soak),
  the site (`/space/`, `/space/how/`, `/space/start/`, `/space/guide/`, SITE-19/20), the letters (`OUTREACH.ru.md`), pilot terms (`PILOT.ru.md`).
- **The founder next:** the home stand test (TV / projector, friends, 30–60 min) — and FILM it (20–40 s of real people playing, with consent):
  the biggest gap of the sales path (`SALES-REVIEW.ru.md` §4); then the client path from zero (clean Chrome, demo link, offline, phone).
- **Decided:** no prices on the site; payments and contracts after the first demos (send demos first). Phone control asks every 2 min.
- **Open, Claude:** the people video on the landing and in the letters (after the filming); an instant demo key by form (later); a
  notice to the founder when a demo key is opened (needs a decision); Night's long-suite row order (NIGHT track); a 10-hour soak again (optional).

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
- `SPACE-19` … `SPACE-22` (2026-12-08/09): the shuffled circle, offline proved + polish, drift always, autostart + nightly start + memory — moved word for word to `archive/HANDOFF-history.md` («SPACE track, SPACE-19 … SPACE-22», at SPACE-33).
- `SPACE-23` … `SPACE-24` (2026-12-09): the room's sound (EQ, loudness levelled), the setup film — moved word for word to `archive/HANDOFF-history.md` («SPACE track, SPACE-23 … SPACE-24», at SPACE-36).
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
  The start room is the operator's since SPACE-33.
- `SPACE-33` (2026-12-11, the founder: «we prepare the remote control ourselves and count on the internet» + the offline line, the Mac
  key, the stand's room; NOT code mixing): **phone control** — `control.js` (on by default, the founder's decision; panel switch; off under
  `?probe`): every 30 s (3 s while a phone watches) the stand POSTs `/api/control` (root `api/control.mjs`, Space project only, Upstash): its
  snapshot (settings, mode, today's numbers, licence end, last check — law `pure/control.js ctlSnap`, never a picture) when changed / watched /
  every 5 min, and takes the commands newer than its last done (≤ 10 min old, a fixed list `CTL_PICKS/FLAGS/ACTS`, checked again by the
  stand) through the panel's doors. Code + secret shared with `remote.js`. The phone page `phone.html#c=CODE&k=KEY` (key 32 chars; its sha256
  rides in the snapshot; the hash wiped, stands kept on the phone): state, sleep/hours, room, instrument, mood, music, tone, players' switches,
  check, update, restart; «Sent…» → «Done». Panel → Report «Run it from a phone» (QR, link, «New link» twice). The keys page: a «Stand»
  line + «Run the stand» (`phone.html#c=CODE&a=1`, the tab's admin password). **Offline line** on Now (`prep.js prepOffline`): ready /
  downloading N% / missing. **Room kept** (`roomswitch.js roomKeep`, `handsong.space.standRoom`; `guard.js startRoom`). Mac launcher with
  `k=` (OPERATOR). Fixed `status.js` (SPACE-30: its start line was inside a comment — the status page was blank). Checks: `node
  tools/space-control-check.mjs`, data row «SPACE phone control laws (app)», `tools/probes/space/ctl.js`, probe-browser «SPACE side pages».
  Cost: ~3 750 Upstash commands and ~2 900 function calls per stand a day (free tier ≈ 4 stands).
- `SPACE-34` (2026-12-11, the founder: «сделай удаление ключей»): the keys page's «Delete for good» — only on a switched-off key, two
  presses; `api/licence.mjs` op `delete` (refused 409 while the key works; removes `lic:KEY`, its place in `lic:all`, the stand link `rl:KEY`;
  the stand then hears «unknown»). `node tools/space-licence-check.mjs` 35 checks (CONTROL: a working key is not deleted). `KEYS.ru.md`.
- `SPACE-35` (2026-12-12, the founder's night: «the plans and the checks»): **honest privacy words on the stand** — the start card's Privacy
  (`night.privacyBody`, Space's own copy) now says what does leave: the key, a random computer number, play minutes, the day's numbers and settings
  (phone control); a QR clip holds only music and lights and goes to the organiser's storage; the lock card's line adds the system name and play
  minutes; 8 languages. The phone page's switch knob drawn as a circle (the inset shadow left a ring). **Full check** (Level 4): every Space
  server check, licences, Space / Light / Full `--quick` suites, `smoke-paths --build` (one Night offline timing case rerun once → PASS), site-check
  — PASS. Night's full suite: 84 rows, 5 differences in 3 rows (in-play lesson; hands follow the room + RAIN effects hand — a state-guard pair);
  the same rows alone: PASS → the order between rows in Night's long run (Night's track; Night unchanged). **Soak 256 min** (scratch
  `tools/.out/space-35/soak.mjs`: kiosk ?autostart, the test key, phone control on a mocked /api/control, players + demo, 52 phone commands,
  watched spells, sleep-now/wake and hours tests, 2 restarts from the phone): 9/9 tests ok, 0 page errors, 0 crashes, every restart autostarted,
  417/417 control asks ok, heap after GC 30.0 → 35.0 MB (max 37.4, slope −1.5 MB/h), audio clock 0.992…1.000 (mean 0.99997).
- `SPACE-36` (2026-12-13, the founder: «давай» — more stands on Upstash's free tier): the stand asks `/api/control` every 2 min (was 30 s;
  3 s while a phone watches, unchanged), its snapshot when steady every 15 min (was 5); both copies of `CTL` (app + `api/control.mjs`); the phone
  page waits 135 s before «no answer» (`PHONE.connectS`); texts «every 2 minutes» / «up to 2 minutes» in 8 languages, OPERATOR, the site's
  «What goes where», the register note (≈1 000 commands a stand a day → about fifteen stands free), CLAUDE.md's line. Checks: static, data, space-control 31, site-check, `--app space` PASS.
  Also (SITE-20 day): the lock card at a key's end says «we extend the demo or set up a full key; the stand keeps its settings» (8 languages).
- `SPACE-37` (2026-12-15, the founder: «the second hand is sometimes effects, sometimes play»): **the side decides** — the first hand's side
  (voted over its first 250 ms, `ORDER.decideMs`) plays for everyone at the stand, the other side shapes; a hand's job is then fixed. No
  partner-by-distance guess (SPACE-15/17) and no lone-effects promotion: the side changes only on `handOrderReset` (both hands gone, a new
  player). Several effects hands get `Left#n` keys; the one that began pinching first is handed to the core last (its value stays). Data row
  «SPACE hand order (app)» 28 cases (CONTROLS: the old partner rule would call the far/big hand another person's; a jump is a new hand);
  mutations (other side plays; job never fixed) fail with 13 and 8 differences. OPERATOR(.ru) line updated.
- `SPACE-38` (2026-12-15): speed tests in the address — `?hands=2` (`maxHands` 2; default 4), `?still` (nothing drifts or scales). Study (HD 4000, Light, no hands): Night ≈
  Space in play; the canvases' drift costs ≈ 6 fps (p95 50 → 66 ms), the waiting screen ≈ 28 fps. Proposed, not done: drift in steps, the waiting
  canvas around the hand only, the 4-hand search ≈ once a second (opt-in CORE). Details: WORK-LOG.
