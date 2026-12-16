# CLAUDE.md lines rewritten in place at DOC2 (2026-11-09) — their old wording, verbatim

DOC2 moved reference sections of CLAUDE.md to docs/core/MODULE-MAP.md, TOOLS.md and STEPS.md (word for word) and rewrote these lines
in place to point there. Kept here so `tools/doc-split-check.mjs archive/CLAUDE-before-DOC2.md …` proves nothing was lost.

No unit tests. Claude Code runs the static check, `node tools/probe-data.mjs` and `node tools/probe-browser.mjs` per the probe budget,
fixes failures until PASS and quotes the verdict lines. The user does the steps below that need ears, a camera with hands, or a phone,
plus a manual `await P.seed({replace:true})` + `await P.all()` about weekly. Never report a change as done without naming the steps not
verified. Full text of every step: archive, "How to verify a change".
  ⛳ DOC1 (user, 2026-10-17): this file stays ≈ 60 KB — rules, conventions, the SHORT module map, the step index. A new module gets one
  line in the short map; new architecture / module / probe-row / known-limit detail and a new step's full text go to
  `archive/CLAUDE-history.md` under the matching section (moved word for word at DOC1 — `tools/doc-split-check.mjs` proved it; later
  slices update a stale line there in place AND copy the old line verbatim to its section «Superseded at DOC1», so the check
  `node tools/doc-split-check.mjs archive/CLAUDE-before-DOC1.md CLAUDE.md archive/CLAUDE-history.md` keeps passing exactly).
Guidance for Claude Code in this repository. SHORT by design (DOC1, 2026-10-17): the standing working rules, conventions, hard
rules, a short module map and the verification-step index. Everything else — the full module map, the architecture sections, known
limits, the full text of every verification step — moved WORD FOR WORD to `archive/CLAUDE-history.md` (index below; grep it by
section title). The long reasoning behind each section: `archive/CLAUDE-full.md`. State, open decisions, work order: `HANDOFF.md` (the index), then `docs/<track>/HANDOFF.md`.

NIGHT-7b (2026-11-11), `docs/core/MODULE-MAP.md` (the ghost light deleted):
  `ghost.js` the first-run ghost light; `night.css`; `data/night.json` profile; `fonts/` (OFL, register entries); `vendor/three-r128/` (lazy); `pure/cycle.js` (the 24-min night `nightAt`, sleep `nightDeep`, the moods' easing, rare events, emblem), `rooms/forest/pure/forestlife.js` (stream, mushroom / flower places, rings), `rooms/forest/pure/fireflies.js`;
  `fxParamsOf`, `looper.js`, `roles.js` stateless helpers, `hands.js` the state machine `HANDS`/`processHands`, `pose.js` the pose generator: HAND1 and the ghost).

NIGHT-12 (2026-11-12), `CLAUDE.md` «Build and deploy» (Night's test build at night.handsong.app):
- ⛳ **Build and deploy** (SPLIT-2): `HANDSONG_APP=full|night node tools/build.mjs` writes one app into `dist/` (no other app, no tools). Previews (`VERCEL_ENV=preview` or `--probes`) keep `?probe`; production has no probes. `HANDSONG_EDITION=release` hides the development items. `vercel.json` is shared by two Vercel projects (`HANDSONG_APP=full`, `=night`); previews from `dev`. ⛳ Production branches differ (user, 2026-11-02): Full's project builds `main` (handsong.vercel.app); `handsong-night` builds `night-release`, a stopper branch that is a copy of the old `main`. So merging `dev` into `main` updates only Full's production. Neither new app goes public yet: `main` stays the old public version until the new Full is ready, and Night's public home (Vercel or another host) is not decided. Whenever a page, path or build changes: `node tools/smoke-paths.mjs` (`--build`: also the built trees).

DESIGN-1 (2026-11-12), `CLAUDE.md` «Check levels», Level 1 (Night gained `--ui-only`):
    `node tools/probe-data.mjs`, that app's UI checks (Full: `node tools/probe-browser.mjs --quick`; Night: `--app night` — no lighter Night mode
    exists yet, so on Night Levels 1 and 2 run the same command). A docs-only change: the static check, the data runner and its proofs.

SITE-1 (2026-11-13), `CLAUDE.md` «Build and deploy» (the brand site added):
- ⛳ **Build and deploy** (SPLIT-2): `HANDSONG_APP=full|night node tools/build.mjs` writes one app into `dist/` (no other app, no tools). Previews (`VERCEL_ENV=preview` or `--probes`) keep `?probe`; production has no probes. `HANDSONG_EDITION=release` hides the development items. `vercel.json` is shared by two Vercel projects (`HANDSONG_APP=full`, `=night`); previews from `dev`. ⛳ Production branches differ (user, 2026-11-02): Full's project builds `main` (handsong.vercel.app); `handsong-night` builds `night-release`, which carries Night's test build for the first testers (the user pushes it; NIGHT-7). ⛳ Night's test build lives at https://night.handsong.app (user, NIGHT-12, 2026-11-12; `handsong-night.vercel.app` still works). So merging `dev` into `main` updates only Full's production; `main` stays the old public version until the new Full is ready. Whenever a page, path or build changes: `node tools/smoke-paths.mjs` (`--build`: also the built trees).

SITE-1 (2026-11-13), `CLAUDE.md` «Check levels», Level 1 (the site's check added):
  - **Level 1 — texts, styles, docs, small interface changes in one app:** `node tools/check-static.mjs` (+ `node --check` on changed files),
    `node tools/probe-data.mjs`, that app's UI checks (Full: `node tools/probe-browser.mjs --quick`; Night: `--app night --ui-only` — the start, cards,
    settings, coaching and texts checks with real input, no `P.night` renders; DESIGN-1). A docs-only change: the static check, the data runner and its proofs.

SITE-1 (2026-11-13), `CLAUDE.md` «Two apps, one core» (the SITE track added):
⛳ Handsong (`apps/full/`) and Handsong Night (`apps/night/`, code id `night`) share `core/`. Every run belongs to ONE track: CORE-n, FULL-n or NIGHT-n.
Run names and logs: `CORE-n`, `FULL-n`, `NIGHT-n`, counted separately (`NIGHT-0` is history; Night starts at `NIGHT-1`). If a NIGHT or FULL run needs a core change, that part is a small `CORE-n` with its own record and both apps' checks. Each log entry in `docs/<track>/WORK-LOG.md` starts: track, number, date, tree hashes before and after.

CORE-22 + NIGHT-14 (2026-11-13), `CLAUDE.md` «What this is», «Running / developing» and hard rule #33 (MediaPipe from our own origin; Night's precache):
  A page holds markup only; `core/legacy-ui/style.css` + `core/tokens.css` (+ `apps/night/night.css`) all CSS; the only external dependency is `@mediapipe/tasks-vision` from a CDN
  (`core/vision.js`). Each app has its own `manifest.json` + `sw.js` (PWA pair) and declares its profile and probes (`<link rel="handsong-profile">`, `<link rel="handsong-probes">`); root `index.html` is a redirect.
- Scale data are JSON files in `core/data/`, fetched at start. MediaPipe model/WASM/library come from CDNs — internet required. ⚠️ The apps
  do not work offline at all (SW caches nothing on purpose). Needs a webcam + WebGL. Audio starts only on the "▶ Play" click.
    is limited to: loading itself and its assets (own origin; the pinned MediaPipe files of the register); links the person opens (feedback,
    Content-Security-Policy `<meta>` first in each page (`apps/<app>/index.html`, the same line, static check 16) — `connect-src`/`script-src` list only our origin and the MediaPipe paths, no

CORE-22 + NIGHT-14 (2026-11-13), `docs/core/MODULE-MAP.md` «Root / Pages» (Night's SW precaches in a build):
- **Root:** `index.html` redirect only; `vercel.json`. **Pages:** `apps/<app>/index.html` markup only (CSP `<meta>` first, rule #33; `#privacyNote`), `manifest.json`/`sw.js` PWA (cache-free SW); `core/tokens.css` THE design tokens (DOM +

## Superseded at CORE-26 (LANG-1, 2026-11-18) — docs/core/MODULE-MAP.md
- `core/i18n.js` — `LANGS`, `DICTS`, `t()`, `L()`, `applyI18n`. `core/icons.js` — THE icon component (`ICONS` by meaning, `icon`,
  row went "tab hidden"), `--browser msedge`, `--app full|night|light` (the page; night and light: no seed, no UI song checks; LIGHT-2: light runs `P.light`), `--night` (`P.night`), `--root DIR` (a built preview, `tools/build.mjs --probes`), `--json FILE` and `--dump NAME FILE` (results for compares), `--stress-not-judged`, `--limit-min M` (per P.all, default 15 since LAT2; seed 3, start 3), `--limit-quick M` (P.quick; NIGHT-0, 2026-10-16: without it 3 min × the SLOW FACTOR measured from P.quick's own rows — each finished row with a reference time in `SLOW_REF` (CPU-bound rows of an idle run, P.quick 112.9 s; LAT/CAM rows are time-based and left out) adds to observed / reference; from 3 rows on, factor = that ratio (1 below 1.2, at most 6) and the deadline moves with it; printed «machine speed: … slow factor …»; a busy Chrome outside the runner made rows 3–4× slower and the fixed 3 min failed). Full console →

<!-- JAM-1 (2026-12-13): three DOC2 lines rewritten in place by earlier runs without their old wording kept here (the split check read «3 lost»), restored verbatim from archive/CLAUDE-before-DOC2.md -->
  row went "tab hidden"), `--browser msedge`, `--app full|night` (the page; night: no seed, no UI song checks), `--night` (`P.night`), `--root DIR` (a built preview, `tools/build.mjs --probes`), `--json FILE` and `--dump NAME FILE` (results for compares), `--stress-not-judged`, `--limit-min M` (per P.all, default 15 since LAT2; seed 3, start 3), `--limit-quick M` (P.quick; NIGHT-0, 2026-10-16: without it 3 min × the SLOW FACTOR measured from P.quick's own rows — each finished row with a reference time in `SLOW_REF` (CPU-bound rows of an idle run, P.quick 112.9 s; LAT/CAM rows are time-based and left out) adds to observed / reference; from 3 rows on, factor = that ratio (1 below 1.2, at most 6) and the deadline moves with it; printed «machine speed: … slow factor …»; a busy Chrome outside the runner made rows 3–4× slower and the fixed 3 min failed). Full console →
- **Static checks — every slice:** `node tools/check-static.mjs` (syntax of every module; (12) the engine surface `core/engine/surface.js`; (13) rule #38; (14) boundaries: core imports no app or tool, an app only itself and core, a probe suite only core, its own suite, the core suite and its app; (15) `core/legacy-ui/` and `core/DEBT.md` only shrink; (16) every id a module reads exists on each page that loads it, the CSP line identical on both; static import names vs exports with
- `core/handcal.js` (CORE-1) — hand calibration and sensitivity, the live service, inert until an app calls `handCalOpen({scope})` (opt-in `farHold`, CORE-6: a far steady hand accepted down to the tracking floor); `core/pure/handcal.js` the laws, record and routine. Design: `docs/core/CORE-1-DESIGN.md`. Test panel (dev only): `<page>?probe&calpanel`, `tools/probes/core/calpanel.js`. Prints: `tools/prints/hand-depth.<app>.print.json`.

<!-- LIGHT-33 (2026-12-16): the JAM track line, before Jam was merged into Light -->
⛳ **Fifth app, JAM track** (the founder, JAM-1, 2026-12-13): Handsong Jam (`apps/jam/`, code id `jam`) — Light that hears the music around it (a microphone or a browser tab) and keeps its note field in that music's key; begun as a copy of Light (Light stays as it is); runs `JAM-n`, `docs/jam/HANDOFF.md`, plan `docs/jam/PLAN.md`. Every rule of this section binds it; ⛳ Full, Night, Light and Space must not change because of it. The sound it hears is analysed on the device and never leaves it (rule #33: no network, nothing recorded or stored).

<!-- LIGHT-33 (2026-12-16): docs/core/TOOLS.md, the --app line before jam was retired -->
  row went "tab hidden"), `--browser msedge`, `--app full|night|light|space|jam` (the page; night, light, space and jam: no seed, no UI song checks; LIGHT-2: light runs `P.light`; JAM-1: jam runs Light's rows on Jam's files + «JAM listening», storage in its own namespace; SPACE-1: space runs `P.space`, no engine benchmark), `--night` (`P.night`), `--root DIR` (a built preview, `tools/build.mjs --probes`), `--json FILE` and `--dump NAME FILE` (results for compares), `--stress-not-judged`, `--limit-min M` (per P.all, default 15 since LAT2; seed 3, start 3), `--limit-quick M` (P.quick; NIGHT-0, 2026-10-16: without it 3 min × the SLOW FACTOR measured from P.quick's own rows — each finished row with a reference time in `SLOW_REF` (CPU-bound rows of an idle run, P.quick 112.9 s; LAT/CAM rows are time-based and left out) adds to observed / reference; from 3 rows on, factor = that ratio (1 below 1.2, at most 6) and the deadline moves with it; printed «machine speed: … slow factor …»; a busy Chrome outside the runner made rows 3–4× slower and the fixed 3 min failed). Full console →
