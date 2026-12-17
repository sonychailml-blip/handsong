# HANDOFF — SITE track (handsong.app, the brand site)

The site lives in `apps/site/`: plain static HTML/CSS (no framework, no build, no canvas runtime). English at `/`, Russian at `/ru/`; pages: home, `night/`, `demo/`, `space/` (SITE-2: «Handsong Space», formerly «Install»; `/install` and `/ru/install` redirect permanently, `apps/site/vercel.json`), and a bilingual `404.html`. Design: the founder's approved variant B «Gallery» (`site-design/`). Rules #32 (licences) and #33 (privacy) apply: no cookies or third-party requests; one counter — Vercel Web Analytics' cookieless page views from our own origin (SITE-9, the founder; decision Q14, as the apps); fonts self-hosted; CSP self only (meta in every page + header in `apps/site/vercel.json`).

## How it is made
- Texts (both languages): `tools/site/texts.mjs`. Pages, 404, `sitemap.xml`, `robots.txt`: `node tools/site-pages.mjs --write` (never edit the HTML by hand — the check fails on a page that differs).
- Pictures: `node tools/site-images.mjs` (`--only forest|demo|icons`; `--fresh` re-renders the forest). Night card and page: the forest through the still's rest camera (as `tools/night-still.mjs`), undimmed, portrait crop, WebP + JPG ≤ 150 KB. Tech demo card: the live https://demo.handsong.app start screen (SITE-3: the demo moved there; handsong.vercel.app redirects) at phone size, shown as a phone screen in the card. Space: a drawn wall with the forest projected on it. Sharing picture `img/og.jpg` 1200 × 630 with the emblem and wordmark. Favicons from `favicon.svg`.
- A video later: give a page's text `videoSrc: { src, poster }` (home `home.videoSrc`, Night `night.videoSrc`); the layout's slot renders it (the files go to `apps/site/`, own origin; a host for video needs the user's decision and the CSP).
- Check: `node tools/site-check.mjs` (`--shots` for captures + `tools/.site-shots/index.html`).

## Deploy (the user sets it up once)
Vercel → Add New Project → this repository:
- Project name e.g. `handsong-site`; **Root Directory** `apps/site`; Framework Preset **Other**; Build Command and Output Directory: leave empty (no override); Install Command: empty (vercel.json sets `""`).
- Settings → Git → **Production Branch** `dev`.
- **Ignored Build Step**: already in `apps/site/vercel.json` (`ignoreCommand`; it wins over the dashboard). The same command, if the dashboard field is wanted: `if git diff --quiet "${VERCEL_GIT_PREVIOUS_SHA:-HEAD^}" HEAD -- . ; then exit 0; else exit 1; fi` (runs in `apps/site`; exit 0 = skip, 1 = build).
- Settings → Domains: add `handsong.app` and `www.handsong.app`; set `www` to redirect (308) to `handsong.app`.
- Cloudflare DNS (DNS only, grey cloud): `A  @  76.76.21.21` and `CNAME  www  cname.vercel-dns.com`. If Vercel's Domains page shows other values (newer projects may show `A 216.198.79.1` or a project-specific `…vercel-dns-0xx.com`), use what it shows. Leave the `night` record and any MX/TXT (mail for hello@handsong.app) as they are. A CAA record, if present, must allow `letsencrypt.org`.

## State
- ✅ **Live** (the founder, 2026-11-23): https://handsong.app works — the Vercel project and DNS are set up. The waits below for the project and DNS are done; the founder's look at the pages stays open.
- `SITE-19` (2026-12-12, the founder: «the most beautiful page that sells Space, then a quiet technical page with our film; lead the client
  all the way» + «two ways in: our site and our letter»): Space's own four pages, both languages — the landing `/space/` (a living hero:
  `apps/site/space.js` draws light where the pointer goes, a drifting «ghost hand» when idle, soft notes only after «Turn the sound on»;
  steps, the two rooms, numbers, venues, made for you, «It runs itself» with the console and phone shots, privacy, «How to start», the
  demo request as a mail with ready lines), «How it works» `/space/how/` (the setup film, equipment, layouts, setup, offline, console,
  phone, «What goes where» — honest: key + computer number + play minutes, phone-control snapshot, optional status and clips), «Getting
  started» `/space/start/` (try in two minutes on your laptop, the real stand, `stand.bat` download) and the staff guide `/space/guide/`
  (made from `docs/space/OPERATOR*.md`, one source). Texts `tools/site/space.mjs`, pages `tools/site/space-pages.mjs`, style
  `apps/site/space.css`; pictures `node tools/site-space-shots.mjs` → `apps/site/img/space/` (test key); film `apps/site/video/space-setup-*`
  (render.mjs, then ffmpeg 1280 px crf 27, no sound). Letters for the founder: `docs/space/OUTREACH.ru.md`. Old `T.space` texts removed.
- `SITE-18` (2026-12-11, with SPACE-31): the stand now opens with a key — the home's Space card button «Ask for a demo» / «Запросить демо» and
  the Space page's main button «Ask for a demo or a pilot» go to the page's contact (were «Try» → space.handsong.app); the small line says the
  stand opens with a personal key; the FAQ's setup answer says «your personal stand link». No page links to space.handsong.app now.
- `SITE-17` (2026-12-09, the founder: specs for the camera and the laptop, the laptop's place, chest height): Space's page — «What you need»
  names a laptop of the last 6–8 years (4 cores, 8 GB, HDMI), a USB webcam (720p/1080p, 30 fps) or the laptop's own camera with a TV, a TV /
  LED wall / short-throw projector with its bottom edge at chest height; a new question «Where do the camera and the laptop go?» (EN/RU,
  `tools/site/texts.mjs`). Pages regenerated.
- `SITE-16` (2026-12-09, the founder: Space's page with the new mark; «say everything can be made to order»): the Space picture is now the stand's own
  waiting screen (the ring mark, the forest room, the demo hand) on the drawn wall, one per language — `node tools/site-images.mjs --only space-wall` →
  `img/space-wall-<lang>.*` (the old `forest-wall.*` deleted; register «site-pictures»). New section «Made for your venue» / «Под вашу площадку»
  (your world, your music, your instrument, set on the spot); «Starts by itself» replaces «Your own world» in «Why it's easy»; the failure answer
  names the launcher (SPACE-22). site-check PASS.
- `SITE-15` (2026-12-08, the founder: a working link to Space): the home's Space card «For venues» with «Try»/«Open» → https://space.handsong.app (checked live: 200); the Space page «Try the stand» + «Discuss a pilot», a line on what is needed; «Your own world» and the brand answer name rooms and sounds; the visitors answer: up to four hands, two people together (SPACE-17). The questions section renamed «Common questions» / «Частые вопросы», its six answers rewritten plainly (the button's own name «Start the stand»). Register: the address joined «link-site-apps» (the SPACE-5 entry «link-space-own» merged there). site-check PASS.
- `SITE-14` (2026-12-08): the Space page's «What venues ask us» — six answers (setup, data, the report, failures, visitors, brand), EN/RU, three columns (`.tiles-3`); from SPACE's market notes. site-check PASS. Deploys on a push to `dev`.
- With LIGHT-29 (2026-12-02): the Songs page lists eight more songs (joy … together); `mode-*` links are not listed there. `site-images.mjs` looks for a clip in `videos/`, then `videos/published/`.
- `SITE-13` (2026-11-30): the guide's «Chords» section (EN/RU, after «Held notes and chords»): how chords sit in the Chromatic scale, the chord list with notes and formulas, and the three lesson videos (LIGHT-24) served from `apps/site/video/chords1–3.mp4` + posters (`tools/site-images.mjs --only video --piece chordsN`; register «site-guide-chord-videos»); `site-pages.mjs` renders a section's `videos` in a row (`.gvids`). Lessons stay off the «Songs» page (`NOT_SONGS`; the founder: a lesson is not a song) — the link lives in the guide.
- `SITE-11` (2026-11-30): the «Songs» page `/songs/` and `/ru/songs/` — every song from the videos with a Play button (play.handsong.app/?song=<id>), made by `tools/site-pages.mjs` from `apps/light/songs.js` (one source; newest first); links from the home's «See it played» block and Handsong's page. For the profiles' link (TikTok, Instagram, YouTube).
- `SITE-10` (2026-11-29): the guide to Handsong at `/guide/` and `/ru/guide/` (the founder: a detailed manual with pictures; no camera or computer advice, only the light): 20 sections in Light's own menu words (`tools/site/guide.mjs`), 11 real screenshots of Light per language (`tools/site-guide-shots.mjs` → `apps/site/img/guide/`, register «site-guide-pictures»); a «Guide» button beside «Play» on Handsong's page.
- `SITE-9` (2026-11-29): a page-view counter on the site (the founder): every page but the 404 loads `/va.js` (our queue stub) and Vercel's `/_vercel/insights/script.js` (same origin, cookieless; register «vercel-web-analytics»). The founder enables Analytics in the Vercel project handsong-site. site-check: every page has it (CONTROL: a page without it).
- `SITE-8` (2026-11-29): visitors from the clips. Home: the subtitle, Handsong's card and the «What Handsong is» list now speak for Light (no Night-only claims; «In tune», «Many ways to play», «See what you play», «Record and share»); a «See it played» block with our Canon clip served from our own origin (`apps/site/video/`, `node tools/site-images.mjs --only video`; register entry site-video) and the three channels. Handsong's page: «More ways to play» (both hands, hold, theremin, two fields, effects hand, tuning, offline, 8 languages) and «Watch how it's played» with the channels. The tech demo page unchanged (the founder). site-check PASS.
- `SITE-7` (2026-11-29): the social pictures redrawn with the app's own emblem (core/icons.js: the wide shallow arc, Light's amber centre), the banner on Light's warm ground with faint rings (no forest — the founder: neutral, not Night). The home cards: text on one left line with the caption, the buttons of a row on one line (text takes the spare height; card buttons 15 px; RU Space «Написать»). site-check PASS. The founder (2026-11-29): the site's own emblem (header, favicon) stays as it is.
- `SITE-6` (2026-11-28): social pictures — `node tools/social-images.mjs` → `tools/design/social/` (avatar for all three accounts, YouTube banner EN/RU and watermark, a preview). The founder uploads them.
- `SITE-5` (2026-11-28): new visitors to Light first — a large «Play now» button under the home page's title → play.handsong.app; Handsong's card and page say 17 sounds and 19 scales (were 14 / 31). The demo unchanged. site-check PASS.
- `SITE-4` (2026-11-28): Handsong (play.handsong.app, the Light app) — the FIRST card on the home page and its page `/play/` (both languages); four cards in one row on a wide screen (two by two in between); the card picture `img/light-card.*` = Handsong's start screen from `apps/light/` (`node tools/site-images.mjs --only light`); register: the picture files, the link. site-check PASS (every page, both languages, phone and laptop; 5 controls). ⚠ The site deploys on a push to `dev`.
- `SITE-3` (2026-11-19): the Tech demo card and page link to https://demo.handsong.app (the demo moved; handsong.vercel.app redirects); site-check row «the demo address» (CONTROL a page with the old address).
- `SITE-2` (2026-11-14): the venue product «Install» renamed «Handsong Space» (the founder: «Install» read as installing software and clashed with «Add to Home Screen»); both languages, page `/space/`, the old address a 308 redirect; site-check row «no product named Install» (CONTROLS: a page naming it, the redirect missing). Mock-ups in `site-design/` keep the old name on purpose. Waits for the founder's look at /space/ and /install on the live site.
- `SITE-1` (2026-11-13) built; waits for the Vercel project, DNS, and the user's checks: a link in Telegram shows the picture; the pages on a real phone; the RU redirect in a Russian browser.
- `SITE-20` (2026-12-13, the founder: «no prices on the site; do what you think is needed» after the sales review `docs/space/SALES-REVIEW.ru.md`):
  the Space landing gains «For event agencies» (`#agencies`) and «Who makes it» (`#about`); the address line has «Copy the address» (shown
  by `space.js` when the clipboard works — a mailto without a mail program does nothing); «How it works» gains «What to buy» (`#kit`) and «A
  sample report» (`#report`: a made-up museum Saturday by hour, drawn from the stand's own counter laws by `tools/site/space-sample.mjs`;
  bars as `.sp-w-N` classes — the CSP has no inline style; the CSV `apps/site/space/sample-report.csv`, renewed by running that file);
  «Getting started» tips a work laptop without its camera; the phone's speed told honestly (SPACE-36). `check-licences.mjs` OWN_EXT + `.csv`
  (our own data, as `.json`). Checks: site-check (captures `tools/.out/site-20/`), licences, static, data PASS.
- `SITE-21` (2026-12-13, the founder: «a beautiful, detailed page about Handsong (Light), every feature, EN first and RU; for an announcement»):
  `/play/` rebuilt by `tools/site/play-pages.mjs` from `tools/site/play.mjs` (no longer `appPage`): a hero with a muted loop and «Sound on»,
  three steps, numbers (the songs count follows the Songs page), contents as pills, nine chapters (notes, fields, hands, held notes, theremin,
  effects hand in Light's four colours, volume/reverb/setup, 19 scales, 17 sounds — pictures are the guide's screenshots, they open full
  size; three chapters are loops), the small things, songs (every song a link), clip, anywhere, privacy, «at a glance» (28 items), FAQ.
  Look: `space.css` + `play.css` (body `sp pl`); `space.js` `loopWire()` plays a loop only while seen, one unmuted at a time, keeps the
  browser's controls under reduced motion. Loops `apps/site/video/play-{hero,fx,theremin,hold}.mp4` (12 s, cut from our published clips) +
  posters, link picture `img/play-og.jpg` (= Light's og.jpg); register «site-play-loops». The guide's «first start» now describes the
  in-play lesson (LIGHT-32), not the old cards. Checks: site-check (captures `tools/.out/site-21/`), licences, static, data PASS.
- `SITE-25` (2026-12-16, LIGHT-33; the founder: «remove the Jam card, describe all of Jam in Light's card and page»): the home has four cards;
  Handsong's card names playing along; /play/ gains «Play along with any song» (`#along`, Jam's teal, three steps, Jam's five chapters with Jam's
  screens re-taken from Light `?jam`, three tiles), and its title, lead, privacy, «at a glance» and six questions (one: «Where did Handsong Jam go?»).
  `/jam/`, `/ru/jam/` → `/play/#along` (`apps/site/vercel.json`); the old page, `jam-card.*`, `jam-og.jpg` and `tools/site/jam*.mjs` archived. The
  card picture `light-card.*` re-taken (the start shows the teal button). site-check PASS.
- `SITE-24` (2026-12-15, the founder: «a page on the site too»): Jam's page `/jam/` and `/ru/jam/` in /play/'s look with Jam's teal (`.jm` in
  `play.css`): hero, three steps, numbers, five chapters with Jam's real screens (what it hears, the chord glow, the Help, a tab or a microphone,
  the lesson), «And all of Handsong», privacy, questions, a closing band. Texts `tools/site/jam.mjs`, renderer `tools/site/jam-pages.mjs`;
  pictures `node tools/site-jam-shots.mjs` → `img/jam/<lang>-<shot>.*` (register `site-jam-pictures`); link picture `img/jam-og.jpg`
  (`site-images --only jam-share`). The home's Jam card gains «More». site-check PASS.
- `SITE-23` (2026-12-13, the founder: «a card on handsong.app»): Handsong Jam's card on the home page, second (badge New, «Play» → https://jam.handsong.app,
  no page yet); picture `jam-card.*` = Jam's start screen (`node tools/site-images.mjs --only jam`); five cards → three, then two on a wide screen
  (`site.css`); link register `link-site-apps` + Jam. site-check PASS.
- `SITE-22` (2026-12-13, the founder: «do as you think right» — the guide and songs pages looked older than /play/): `/guide/` and `/songs/` now
  built by `tools/site/play-pages.mjs` in /play/'s look (`space.css` + `play.css`, body `sp pl`), one header for the three pages (the current one
  marked). Guide: a short hero with the contents as pills, sections with a screenshot two-column and alternating, text-only sections narrow, the
  videos in a grid; pictures open full size. Songs: a grid of cards (each opens Handsong with the song). Texts unchanged (`tools/site/guide.mjs`,
  `songs.mjs`); the old builders removed from `tools/site-pages.mjs`. Checks: site-check PASS (captures `tools/.out/site-22/`), static, data.

# SITE-24 (SITE track, 2026-12-15): Handsong Jam's page — tree hashes: apps/site (after SITE-23) → 45640faf2f6bad29; core, full, night, light, space, jam unchanged
- The founder: «yes, the page on the site too». `/jam/` (EN) and `/ru/jam/` (RU), in the look of /play/ with Jam's teal.
- New: `tools/site/jam.mjs` (texts), `tools/site/jam-pages.mjs` (renderer), `tools/site-jam-shots.mjs` (Jam's screens: the heard music fed as
  spectra, the played notes drawn by Jam's own drawing, a still warm camera picture; 5 shots × 2 languages, 960 × 540), `apps/site/img/jam/*`,
  `apps/site/img/jam-og.jpg`. Changed: `tools/site-pages.mjs` (page `jam`, slug `/jam/`, the card's «More»), `tools/site/texts.mjs`
  (`cards.jam.more`), `apps/site/play.css` (`.jm`), `tools/site-images.mjs` (jam-share also writes the site copy), `tools/licences.json`.
- Checks: `node tools/site-check.mjs` PASS (twice; captures looked at: laptop EN, phone RU), check-licences PASS — 968 cases, static PASSED.
- `SITE-26` (2026-12-16, with SPACE-42; on the Space branch): the Space guide pages say «World»; demo keys «14 days from the first play». Details: WORK-LOG.
- `SITE-27` (2026-12-17): the Space pages checked against the published stand; the console and phone pictures retaken (World); the other hand and the sleeping stand described as the stand does them. Details: WORK-LOG.
