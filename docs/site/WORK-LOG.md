# WORK-LOG — SITE track

Each entry starts: track, number, date, tree hashes before and after (`node tools/tree-hash.mjs core apps/full apps/night`).

# SITE-3 (SITE track, 2026-11-19): the demo at demo.handsong.app
Tree hashes after: apps/site ae5dbf3a7437b014 (no «before» hash: the pages were regenerated before it was taken). Core and Full untouched; Night only `apps/night/licences.html` regenerated (the register's link).
- `tools/site/texts.mjs` LINKS.demo → https://demo.handsong.app; `node tools/site-pages.mjs --write` (home and demo, EN and RU). `tools/site-images.mjs` shoots the demo card from the new address (the picture itself not renewed: the same app).
- `tools/licences.json` (the site's app links), `THIRD-PARTY-LICENSES.md` and `apps/night/licences.html` regenerated.
- `tools/site-check.mjs` row «the demo address» (the home cards and the demo pages link there; no page names handsong.vercel.app; CONTROL caught).
- Verdict: [site-check] PASS — every page in both languages at phone and laptop width …; 5 controls caught · 56.6 s (the new row: clean, its control caught). Fix rounds: 0.

# SITE-2 (SITE track, 2026-11-14): «Install» renamed «Handsong Space»
Tree hashes before and after: core f35f07b9825d7997 · apps/full 0148bb454440c3e3 · apps/night a92abb3fc8dffa21 (NIGHT-14d's, measured with this run's tree) (the site only: core, Full and Night untouched by this run).
- Why (the founder): «Install» read as «install the software» and clashed with «Add to Home Screen»; «Space» is the venue product (museums, galleries, events, hotel lounges, children's centres).
- `tools/site/texts.mjs`: the card and the page under the key `space`, both languages (RU keeps the Latin «Handsong Space»): name, aria, <title> («Handsong Space — a musical installation for your venue» / «… для вашей площадки»), h1, the picture's alt («Handsong Space: the night forest projected on a wall…»), the closing call («where and for whom you'd like Handsong Space»). Kept on purpose: «a musical installation» / «музыкальная инсталляция» (the art form, the word venues use) and the home page's «nothing to install» (it does mean installing software); «You set up the equipment yourself» (setting up equipment) unchanged.
- `tools/site-pages.mjs`: PAGES and the address `/space/`; `apps/site/space/`, `apps/site/ru/space/` written, the old `install/` pages removed; `site.css` classes `app-space`, `hero-space`, `--space`. `apps/site/vercel.json`: `/install`, `/install/` → `/space/` and `/ru/install`, `/ru/install/` → `/ru/space/`, permanent (308).
- `tools/site-check.mjs`: its server honours vercel.json's redirects; row «no product named Install» over every page and file of the site (no «Handsong Install», no «Install» as a name, no link to /install/; the four old addresses → 308 to the new ones); CONTROLS: a page naming «Handsong Install» caught, the redirects removed caught.
- Verdicts: static PASSED · node --check on the changed tools · [probe-data] PASS — 76 checks, 0 differences · [site-check] PASS — every page in both languages at phone and laptop width …; 5 controls caught (the new row: 10 pages and files clean, the four old addresses → 308; CONTROLS a page naming it and the redirects removed caught). Fix rounds: 0.

# SITE-1 (SITE track, 2026-11-13): handsong.app from the approved design
Tree hashes before: core 194d947d7682e4a3 · apps/full d6b90cf2cb4be6da · apps/night bf9492ecf2c60828 · tools/probes 4208a240a10ba762. After: the same (Full, Night, core and their probes untouched).
- `apps/site/`: 8 pages (EN `/`, RU `/ru/`: home, night, demo, install) + bilingual 404, `site.css` (tokens on `:root`, no inline styles), `site.js` (first visit to `/`: a saved choice, else the browser's first language, may go to `/ru/`; the switch saves the choice; storage in try/catch), self-hosted Inter + Literata (Google Fonts subsets latin + cyrillic, unmodified, OFL), pictures, favicons, `robots.txt`, `sitemap.xml` (hreflang), `vercel.json` (CSP + headers, clean URLs, trailing slash, ignoreCommand).
- Wording (founder): «Nothing to install» → «Opens right in your browser.» / «Открывается прямо в браузере.» with the new text. Install card: «More» + «Contact us» (→ the Install page's contact band). Footer on every page (the mock-ups' app pages had none: it carries the socials). CLAUDE.md's track list names SITE-n.
- Tools: `tools/site-pages.mjs`, `tools/site/texts.mjs`, `tools/site-images.mjs`, `tools/site-check.mjs` (3 CONTROLS). Register: 7 entries (two fonts, pictures, icons, own origin, app links, socials); `tools/check-licences.mjs` scans the site's pages (+ 2 CONTROLS), `.xml` counts as our own text.
- «OLD NAME gone» stays at full strength over the site's files: the old word left our texts — English «Quiet, living music…» (card, Night lead), «a gentle living screen» (Install); Russian «Тихая живая музыка…»; the design files in `docs/site/site-design/` reworded the same way (the data runner had failed on them before this run).
- Sizes: home 343 KB (EN) / 427 KB (RU) in total; Night card 78 KB WebP / 116 KB JPG; demo card 38 / 73 KB; og.jpg 96 KB.

# SITE-4 (SITE track, 2026-11-28): Handsong's card first, its page /play/
Tree hashes after: apps/site 77566d43055fc2b3 (core, apps/full, apps/night untouched by this run).
- `tools/site/texts.mjs`: Handsong's card (EN «New», RU «Новое») and page texts; the home's line «Four ways to play»; the link play.handsong.app.
- `tools/site-pages.mjs`: page `light` at `/play/` (EN and RU), the card first; `apps/site/site.css`: Handsong's warm ground and amber, four cards in
  one row from 1100 px. `tools/site-images.mjs --only light`: the card picture from `apps/light/` (19 KB WebP, 38 KB JPG).
- Register: `site-pictures` + light-card.*, `link-site-apps` + play.handsong.app. Checks: site-pages current, site-check PASS (5 controls caught),
  licences PASS. Captures: tools/.out/site4-shots/.

# SITE-5 (SITE track, 2026-11-28): new visitors to Handsong (Light) first; the numbers made current
Tree hashes after: apps/site 36ed9e2809b039e1 (no «before» hash taken); core, full, night untouched.
- The founder asked how the four sites should be organised; answer: one repository, four Vercel projects, every address under handsong.app —
  already in order. New visitors go to Light first: the home page's intro gains a large «Play now» / «Играть сейчас» button → play.handsong.app
  (`home.play` in both languages; `.intro .btns` in `site.css`). The demo stays as it is (Full's old public version on `main`, its Night card kept).
- Handsong's card and page: 17 sounds (pads added to the list), 19 scales (were 14 and 31 — stale since LIGHT-13), EN and RU.
- Checks: `node tools/site-pages.mjs --write` (13 files); site-check PASS, 5 controls caught; captures tools/.out/light16/shots/. Fix rounds: 0.

# SITE-6 (SITE track, 2026-11-28): the social accounts' pictures
No shipped file changed (core, apps untouched).
- The founder: the YouTube, TikTok and Instagram accounts (@handsongapp) are empty — at least their pictures. New dev tool
  `node tools/social-images.mjs` → `tools/design/social/`: `avatar-1024.png` (the five-dot emblem on the site's dark ground, sized for the round
  crop; one picture for all three), `youtube-banner.jpg` 2560 × 1440 (the night forest from `tools/.site-src/forest-raw.png`, the emblem, the
  wordmark and «Music with your hands in the air» inside YouTube's safe area 1546 × 423), `youtube-banner-ru.jpg` (the Russian line),
  `youtube-watermark.png` 150 × 150, `preview.jpg` (the crops marked, the avatar at 160 and 64 px). Our own work; the site's OFL fonts.
- TikTok and Instagram have no banner — only the avatar. Uploading is the founder's (the accounts are theirs).

# SITE-7 (SITE track, 2026-11-29): the app's emblem on the social pictures; the home cards aligned
Trees: apps/site 36ed9e2809b039e1 -> 30ebe25d032f41f7; core 5485fc132477fc57, apps/full 0148bb454440c3e3, apps/night 30d8f7b3c797de9e, apps/light c148c9f62a7f31e4 unchanged.
- The founder: the covers' emblem was not the app's (a steep triangle of dots, from favicon.svg) and the banner should not show Night.
  `tools/social-images.mjs` now draws core/icons.js's emblem exactly (dots 15/45/105/135, glow 75; viewBox 150 x 30) in Light's colours
  (quiet dots rgba(246,241,232,.78), the centre #ffc46a with its glow); the banner: Light's start ground (#2a221a -> #0f0d0b) with faint amber
  rings around the glowing note, the wordmark's dot amber as on Light's card. Avatar, banner EN/RU, watermark and preview re-rendered.
- The founder: the texts under the home cards looked uneven. `site.css`: `--card-in` 18 px — badge, name, text and buttons on one left line;
  `.app-text` flex 1 so the buttons of a row stand level; card buttons 15 px, padding 16, gap 8 so both fit one line in a four-card row;
  RU Space «Написать нам» -> «Написать» (texts.mjs). Pages regenerated (13 files).
- Checks: static PASSED; probe-data PASS 109/0; site-check PASS (5 controls); captures tools/.out/site7/shots/. Fix rounds: 1 (RU buttons wrapped after the first inset).
- Seen, not changed: the Light app icon (icons/icon-*.png), the site's favicon and header emblem still use the steep variant.

# SITE-8 (SITE track, 2026-11-29): the site for visitors from the clips
Trees: apps/site 30ebe25d032f41f7 -> a7d7feeb5f4aa24a; core 5485fc132477fc57, apps/light 5a7fde58023f6803 and the other apps unchanged.
- The founder: more visitors after the clips; check every text, the home page spoke mostly of Night. Languages: EN at /, RU at /ru/; the English
  home sends a Russian-first browser to /ru/ once, the switch remembers the choice (unchanged).
- Home (EN + RU, tools/site/texts.mjs): subtitle «Play music with your hands in front of your camera. Free, in your browser.»; Handsong's card
  «Melodies and chords with both hands, a theremin, 17 sounds, 19 scales — and a clip in one tap.»; the list: «In tune» (it is hard, not
  impossible, to play a wrong note — the chromatic scale), «Many ways to play», «See what you play» (rings; Night's forest), «Record and share»
  replace «Always in tune», «Living music, not a track», «Worlds that answer» (Night's). New «See it played»: the Canon clip (1280×720, 6 MB,
  preload none, poster from the clip at 40 s) from our own origin — no third-party player (rule #33) — and YouTube / TikTok / Instagram.
- Handsong's page: «More ways to play» (7 lines, checked against Light: both hands, hold, theremin, two fields, effects hand and reverb by
  distance, any key and A4 380–480 Hz, octaves per hand, hand setup, offline, Home Screen, 8 languages); the band «Watch how it's played» with
  the channels and the address. The tech demo page unchanged (the founder: no «Studio» there). Night and Space unchanged.
- tools/site-images.mjs `--only video` (copies the clip from tools/perform's output, takes the poster by playing to 40 s); tools/licences.json
  entry «site-video» (own work; Pachelbel public domain); THIRD-PARTY-LICENSES.md regenerated.
- Checks: site-check PASS (every page, both languages, phone and laptop; home 405 / 489 KB of 600); check-licences PASS.

# SITE-9 (SITE track, 2026-11-29): a page-view counter on the site
Trees: apps/site a7d7feeb5f4aa24a -> d7ee91354364eb00; core and the apps unchanged.
- The founder: Vercel showed 0 visits — the site had no counter by the SITE-1 rule; «нам нужен счетчик посещений на сайте».
- Every page but the 404: `<script src="/va.js">` (our queue stub, apps/site/va.js) + `<script defer src="/_vercel/insights/script.js">` (Vercel
  Web Analytics, same origin, cookieless; register «vercel-web-analytics», Q14). CSP unchanged. site-check: the counter on every page (after its
  stub), a stand-in for the script locally; CONTROL a page without it — caught. The founder enables Analytics in the Vercel project.
- Checks: site-check PASS, check-licences PASS, probe-data PASS 109/0 (NAME-INDEX regenerated).

# SITE-10 (SITE track, 2026-11-29): the guide to Handsong
Trees: apps/site d7ee91354364eb00 (after SITE-9) -> 37fbf575ebf89faf; core, apps/full, apps/night, apps/light unchanged (5485fc132477fc57, 0148bb454440c3e3, 30d8f7b3c797de9e, 5a7fde58023f6803).
- The founder: a detailed manual — what Handsong is, the light it needs (no camera or computer advice), every function, with pictures.
- `tools/site/guide.mjs` (EN + RU texts: what it is, light, first start, playing notes, two fields, volume and reverb, each hand's four choices, held
  notes, theremin, effects hand, the buttons, key / A4 / scale, the 17 sounds, octaves, hand setup and sensitivity, camera, clip, full screen /
  offline / Home Screen / languages, troubleshooting, privacy) checked against Light's code (the volume law, the 19 scales, the 17 sounds).
- `tools/site-pages.mjs`: page «guide» (contents panel, sections with a screenshot each), a «Guide» button on Handsong's page; `apps/site/site.css` the guide's styles.
- `tools/site-guide-shots.mjs`: Light's page with a fake camera, hands by tools/perform/live.js, menus by Light's own buttons → 22 pictures (960 × 540, webp 8–17 KB, jpg 17–53 KB).
- Checks: site-check PASS (15 page loads per view, the guide included; 5 controls caught), check-licences PASS, check-static PASSED, probe-data PASS 109/0.

# SITE-11 (SITE track, 2026-11-30): the «Songs» page
Trees: apps/site 37fbf575ebf89faf (SITE-10) -> b2624d194f89df02; core, the apps' code unchanged by it.
- tools/site/texts.mjs: songs (EN + RU); tools/site-pages.mjs: page «songs» from apps/light/songs.js (titles and authors in both languages, Play → play.handsong.app/?song=<id>), a «Songs from our videos» button on the home and on Handsong's page; site.css the list.
- Checks: site-check PASS (17 pages per view, the songs page in both languages; 5 controls caught), check-licences PASS.

# SITE-12 (SITE track, 2026-11-30): the guide's «Install Handsong» section
Trees: apps/site b2624d194f89df02 -> fd06cd176c98b8e7. tools/site/guide.mjs (EN + RU: Android / computers, iPhone / iPad, Mac, Firefox). site-check PASS.

# SITE-13 (SITE track, 2026-11-30): the guide's «Chords» section with three lesson videos
Trees: apps/site fd06cd176c98b8e7 -> 22d66610454499a1. tools/site/guide.mjs (EN + RU), tools/site-pages.mjs (`videos` row), site.css (.gvids), apps/site/video/chords1–3 (+ posters, tools/site-images.mjs --piece), register «site-guide-chord-videos». site-check PASS.

# SITE-14 (SITE track, 2026-12-08): the Space page answers the venues' questions — tree hashes: apps/site after dbc86d09426ee508 (before not taken; core, full, night unchanged)
- `tools/site/texts.mjs`: `space.faqH`, `space.faq` (six questions, EN/RU: setup, data, the report, failures, visitors, brand) from `docs/space/MARKET.md`.
- `tools/site-pages.mjs`: the section before the contact band (tiles, `tiles-3`); `apps/site/site.css` `.tiles-3`. Pages rewritten (`--write`).
- `node tools/site-check.mjs --shots` PASS (every page, both languages, phone and laptop; 5 controls).

# SITE-15 (SITE track, 2026-12-08): a working link to Handsong Space — tree hashes: see the commit message
- `tools/site/texts.mjs`: `LINKS.space`; home card space (badge, Try/Open, More → the page); the Space page: label, `go` «Try the stand» → the stand, `pilot` «Discuss a pilot» → #contact, `small`; «Your own world» and the brand answer: rooms and sounds; the visitors answer: up to four hands.
- `tools/site-pages.mjs`: the space page's go link and the pilot button; the home card's buttons. `tools/licences.json`: the address in «link-site-apps», «link-space-own» removed (merged); `THIRD-PARTY-LICENSES.md` regenerated.
- Checks: check-licences PASS (766 cases), LIC1 pass, site-check PASS.

# SITE-16 (SITE track, 2026-12-09): Space's page — the stand's own screen with the ring mark, «Made for your venue», the launcher — tree hashes: apps/site → 1f05ee4dfe5935a1; core, full, night, light unchanged
- `tools/site-images.mjs`: `spaceWall()` (`--only space-wall`) captures apps/space's waiting screen per language (its own WebGL browser; `.mjs` served as JavaScript; Begin retried on a busy machine) → `apps/site/img/space-wall-{en,ru}.{webp,jpg}`; `forest-wall.*` no longer made and deleted.
- `tools/site-pages.mjs`: `wall(lang, …)` shows the page language's picture; the Space page's optional «custom» section. `tools/site/texts.mjs`: «Made for your venue» EN/RU, «Starts by itself», the failure answer names the launcher.
- `tools/licences.json` «site-pictures»: the new files; `THIRD-PARTY-LICENSES.md` regenerated. Checks: check-licences PASS (768), site-check PASS.

# SITE-17 (SITE track, 2026-12-09): Space's page — the equipment in numbers and where it goes — tree hashes: apps/site 1f05ee4dfe5935a1 → 5ad68f847d4c3bcb
- `tools/site/texts.mjs`: Space «What you need» EN/RU rewritten with the laptop and camera specs and the screen's height; the FAQ «Where do the camera and the laptop go?» EN/RU. `node tools/site-pages.mjs --write`.
- Same numbers as `docs/space/OPERATOR.md` («Three layouts», «Why chest height», «Choosing the laptop and the camera») and the setup film v2 (SPACE-24).
# SITE-19 (SITE track, 2026-12-12): Space's own pages — the landing, «How it works», «Getting started», the staff guide — tree hashes: apps/site (before not recorded) → 02d4e116bae48bc4; core, full, night, light, space unchanged
- New: `tools/site/space.mjs` (texts EN/RU), `tools/site/space-pages.mjs` (the four pages; the guide read from `docs/space/OPERATOR*.md`), `apps/site/space.css`, `apps/site/space.js` (the hero's light, sound on request, reveal, count-up), `tools/site-space-shots.mjs` (pictures of the stand with the test key), `apps/site/img/space/*` (rooms, console, phone, og), `apps/site/video/space-setup-{en,ru}.mp4` + posters (the setup film re-rendered, 1280 px, no sound), `apps/site/space/stand.bat` (copy of `docs/space/stand.bat`).
- Changed: `tools/site-pages.mjs` (PAGES + Space's three new pages, `head()` options extra/body/og, the old Space block removed), `tools/site/texts.mjs` (old `T.space` removed), `tools/licences.json` (+ «site-space-pictures», «site-space-setup-film»; THIRD-PARTY-LICENSES.md regenerated), `tools/check-static.mjs` (GLOBALS `IntersectionObserver`), `docs/space/OPERATOR*.md` (the panel page «Screen», was «Stand»).
- Docs: `docs/space/OUTREACH.ru.md` (letters: first letter, reply to a request, reminders; EN short), docs/site/HANDOFF.md, docs/core/TOOLS.md.

# SITE-20 (SITE track, 2026-12-13): agencies, who makes it, what to buy, a sample report, copy the address — tree hashes: apps/site 02d4e116bae48bc4 (SITE-19) → a0651df23233cb1a; core, full, night, light unchanged; apps/space → 8761dbbf0edd8879 (SPACE-36).
- New: `tools/site/space-sample.mjs`, `apps/site/space/sample-report.csv`. Changed: `tools/site/space.mjs`, `tools/site/space-pages.mjs`, `apps/site/space.css`, `apps/site/space.js`, the pages; `tools/check-licences.mjs` (OWN_EXT `.csv`).
- Docs: `docs/space/SALES-REVIEW.ru.md` (the buyer's path, the market, decisions), `docs/space/PILOT.ru.md` (pilot terms draft), `docs/space/OUTREACH.ru.md` (camera tip, the agency letter).

# SITE-21 (SITE track, 2026-12-13): Handsong's page /play/ — every feature in detail, EN + RU — tree hashes: apps/site a0651df23233cb1a → see the commit message; core, full, night, light, space unchanged
- New: `tools/site/play.mjs` (texts), `tools/site/play-pages.mjs` (the page), `apps/site/play.css`, `apps/site/video/play-{hero,fx,theremin,hold}.mp4` + posters, `apps/site/img/play-og.jpg`.
- Changed: `tools/site-pages.mjs` (`light` → `playPage`), `apps/site/space.js` (`loopWire`), `tools/site/guide.mjs` («The first start»: the in-play lesson), `tools/licences.json` (+ «site-play-loops»; THIRD-PARTY-LICENSES.md regenerated), the pages (`--write`).

# SITE-22 (SITE track, 2026-12-13): the guide and songs pages in /play/'s look — tree hashes: apps/site (after SITE-21) → a9053a5ba40e65ad (with SITE-21's pages); core, full, night, light, space unchanged
- Changed: `tools/site/play-pages.mjs` (`guidePage`, `songsPage`, the shared header `top()` marks the page; `build(l, pg)`), `tools/site-pages.mjs` (the guide, songs and Light pages from `play-pages.mjs`; the old builders and an unused import removed), `apps/site/play.css` (SITE-22 block), the pages (`--write`).
- Checks: `node tools/site-check.mjs` PASS (every page, both languages, phone and laptop, 5 controls caught; captures `tools/.out/site-22/`), static PASSED, data PASS.

# SITE-23 (SITE track, 2026-12-13): Handsong Jam's card — tree hashes: apps/site (after SITE-22) → ebd5572fc2d10a64; core, full, night, light, space unchanged
- Changed: `tools/site/texts.mjs` (`LINKS.jam`, `cards.jam` EN/RU), `tools/site-pages.mjs` (a card may have no «More»: its picture links to the app), `tools/site-images.mjs` (group `jam`), `apps/site/site.css` (`.app-jam`, teal; five cards three + two), `apps/site/img/jam-card.*`, `tools/licences.json` (pictures + the link), the pages (`--write`).
- Checks: `node tools/site-check.mjs` PASS (captures `tools/.site-shots/`), check-licences PASS, static, data PASS. jam.handsong.app answers 200.

# SITE-25 (SITE track, 2026-12-16, part of LIGHT-33): Jam folded into Handsong's page — tree hashes: core 5e0a0d4c327effbe → b2239dbb153fad5a (CORE-39: `core/engine/surface.js` only) · apps/light eb45619885105c52 → 0e63f269b74589a1 · apps/site 45640faf2f6bad29 → 53bf17104a332d00 · apps/jam 110fbb7af2db4b50 → archived · full 0148bb454440c3e3, night 01e48ab7b26a947a, space 2d3b7c3edba502a4 unchanged
- `tools/site/play.mjs` (`along` EN/RU; title, desc, lead, privacy, glance, FAQ), `tools/site/play-pages.mjs` (`along()`, chapters with `/img/jam/`, the ear icon), `tools/site/texts.mjs` (Jam card out, Light card text, LINKS.jam → play.handsong.app/?jam), `tools/site-pages.mjs` (page `jam` out), `apps/site/play.css` (`.pl-along-go`), `apps/site/vercel.json` (redirects), `tools/site-images.mjs` (jam groups retired), `tools/site-jam-shots.mjs` (on Light `?jam`), `tools/licences.json`.
- Checks: site-check PASS (every page, both languages, phone and laptop; 5 controls); check-licences PASS; captures `tools/.out/light33/site-*.png`.

# SITE-26 (SITE track, 2026-12-16; with SPACE-42): the Space guide page says World; demo keys count from the first play — apps/site after d3a0e561f95d4121
- `tools/site/space.mjs`: «14 days from the first start» → «from the first play» (EN, RU, two places each). The guide pages (`/space/guide/`, `/ru/space/guide/`) regenerated from the operator guides (World, the key line). `node tools/site-pages.mjs --write`; `node tools/site-check.mjs` PASS.
- Left as is: the Space page's body still says «room» in several sentences (headings say «worlds»); the founder decides.

# SITE-27 (SITE track, 2026-12-17): the Space pages checked against the stand as published (SPACE-42 on space-release)
- Checked every claim of `/space/`, `/space/how/`, `/space/start/`, `/space/guide/` (EN, RU) against `apps/space/` and `api/licence.mjs`: key form and `/k/` link, demo 14 days / 3 computers, 30 days offline, move once in 30 days, console corner hold 1.5 s and its six pages, «Run it from a phone» on Report, PIN, report CSV = `pure/count.js countCsv`, `stand.bat`, status every 5 min, phone every 2 min, busy-hours lesson ≈ half a minute — all match.
- Fixed: the console and phone pictures still said «Room/Комната» → retaken (`node tools/site-space-shots.mjs --only panel`, `--only phone`, test key); the landing's «the other hand: closer, farther, open your palm» → what the stand teaches (a finger to the thumb, up or down: echo, warmth, a wave); «a tap wakes it» (landing, both operator guides) → a touch does not wake a sleeping stand (`sleep.js` has no touch path): it wakes at opening, or from the panel's «Wake for an hour» or the phone.
- The setup film and the forest/rain pictures: unchanged (no panel words in them). Checks: static PASSED; data PASS 120/0; site-check PASS; check-licences PASS.
