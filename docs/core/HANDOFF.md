# HANDOFF — CORE track (`core/`, used by both apps)

Index: `/HANDOFF.md`. Rules: `CLAUDE.md`; on demand (DOC2): module map `docs/core/MODULE-MAP.md`, runners and static check `docs/core/TOOLS.md`, step index `docs/core/STEPS.md`. Open items: `docs/core/BACKLOG.md`. The old handoff, word for word: `archive/HANDOFF-history.md`, «Moved from HANDOFF.md at SPLIT-2». Debt: `core/DEBT.md`.

## How we work
- The user drives Claude Code in VS Code; a strategist assistant writes English prompts, checks plan and diff against REAL code, and explains everything to the user in Russian. The user does not read code comments or these files.
- After a plan is approved, the prompt says "implement now, don't stop at plan"; otherwise only a plan comes back.
- One step = one change = one check = one commit (docs need no browser). Only the user commits; Claude Code never runs git. Claude Code runs the app ONLY through the probe runners.
- Always read the current code before editing; memory and old line numbers lie.
- Prompts English, chat with the user Russian, terminal replies English (Cyrillic breaks there). Phone: `npx cloudflared tunnel --url http://localhost:5500`, cache bust `?v=N`, or a Vercel preview.
- **Max-effort mode is for PLANS** ("PLAN ONLY" prompts; user's rule, AF2), not routine slices. Done: the foundation plan (2026-10-14), the split plan (2026-11-01). Planned: latency and hands; hearing the room (before stage 5); the synthesis core (before stage 7 or earlier); a deep code review + type-checking prep every few months.
- **Probes before every report: Claude Code runs them itself** (`CLAUDE.md`, "Standing working rules"). The user does only ear, camera/hand and phone steps, plus a manual `await P.all()` about weekly. In the console `P` is locked: while a probe (or `P.seed`) runs, other `P.*` calls refuse.
- User's philosophy: "clear base, clear foundation, then grow"; teach how music works; don't chase quantity.

## Current state
- ✅ **Stage 3 foundation:** LIC1, PRIV1, LAT1, PROBE1, GOLD1, HAND1, LAT1b, SND-F1/F1b, LAT2, LAT3, CAM-FIX, REC1–REC5, FMT1, TIM1, GES1, UI1b, TIM2, SAVE1, DRAW1, AUTOSAVE1, DRAW1b, SONG1, AUD1a–c, AUD2a–c, ENG1, IDS1, SONG2, SONG3, PACK1, DOC1, POOL1, ENG2, TIM3a–d, CMD1a–d. Mostly unverified by the user (steps 91–100). UI1a after the redesign. Moved after the first release: ROUTE1, IN1, GES2.
- ✅ **SPLIT-2** (2026-11-01/02): two apps, one core. Log: `docs/core/WORK-LOG.md`.
- ✅ **CORE-1** (2026-11-02): hand calibration and sensitivity, engine only, opt-in; no app opens it yet. Step 125 open on Night and the Poco.
- ✅ **CORE-7** (2026-11-03): `core/soundmods.js`, the door for an app's sound module (one per kind, today `ambience`), shared by both engine instances; the forest ambience left core for `apps/night/sound/`. Opt-in: Full registers nothing. GOLD's «ambience» case runs on Night's page only (declared in `gold.js` `APP_CASES`). For NIGHT-3.
- ✅ **CORE-8** (2026-11-03): the scene host left `core/legacy-ui/` for Night (`hooks.scene`); the profile takes room and ambience ids; the forest's tokens left core. For NIGHT-3 stage 3.
- ✅ **CORE-9** (2026-11-04): the Music button's icon and texts, one engine-surface line, for NIGHT-3 stage 4.
- ✅ **CORE-10** (2026-11-08): Night texts «Room» and «Room sounds»; the Lantern text removed with its switch. For NIGHT-3 stage 5 part 1.
- ✅ **DOC2** (2026-11-09, docs only): `CLAUDE.md` 73.6 → 49.5 KB; the module map, the runners' and static check's detail and the step index moved word for word to `docs/core/MODULE-MAP.md`, `TOOLS.md`, `STEPS.md`; proved by `tools/doc-split-check.mjs` (commands in `CLAUDE.md`, «Docs»).
- ✅ **CORE-13** (2026-11-09): `render.js engineProbe` takes an optional fixed rate (absent = the live rate, as before); the rows «TIM3 timbres = before», «FULL untouched» and «NIGHT lean path» render at 48 kHz (`PRINT_RATE`, the prints' rate) whatever the device runs, and check it — a headset at 44.1 kHz failed them with no code changed (found at NIGHT-6). CONTROL: one timbre at 44.1 kHz differs from its print.
- ✅ **CORE-15** (2026-11-11): `core/icons.js svgIconAdd` — an app adds its own drawn icons (Night's live in the app). For NIGHT-7c.
- ✅ **CORE-16** (2026-11-11): `core/vision.js` opt-in camera choice — `setCameraPick`, `cameraSwitch`, `cameraList`, `cameraPickInfo`; a gone camera opens the default quietly; a picked camera sets `camFacing` (the back one not mirrored). For NIGHT-10.
- ✅ **CORE-14** (2026-11-11): six Night keys left `core/i18n.js` (three deleted, three reworded into `apps/night/texts.js`). For NIGHT-7b.
- ✅ **CORE-12** (2026-11-09): boot option `detectPause` (an app's pause joins the editor's; absent = as before); Night's texts «Облегчённый режим», «Картинка комнаты», the Room button. For NIGHT-3 stage 5 part 2.
- ✅ **CORE-11** (2026-11-09): the page's storage namespace (`core/storens.js`, opt-in by a page `<meta>`; Full: every name as before); boot runs no autosave and no offer for a profile that records nothing; Night's text «Глубина». For NIGHT-5.
- ✅ **CORE-17** (2026-11-12): `core/vision.js` opt-in camera watch (`cameraWatch`, `cameraWatchRetry`): a track that ends or stays muted is reopened once, then the app is told. For NIGHT-11.
- ✅ **CORE-18** (2026-11-12): opt-in start words and the model's progress: boot `failText`, `startSay`, `modelStallMs`; `initDetector(msg, { say, stallMs })`; `handdet.js` streams the model with a stall timeout; a camera refusal carries `gumMs`. For NIGHT-11.
- ✅ **CORE-19** (2026-11-12): opt-in parallel start: boot `parallel` (camera beside the model in the tap), `earlyModel` (the model before the tap, not with Save-Data), `onCamera`. For NIGHT-11. Full sets none of the three runs' options (FULL untouched 0).
- ✅ **CORE-21** (2026-11-13): Night's hand view (`gestures/hands.js handsView`, its Night branch only) carries `palm` (wrist to the index base, canvas px — the pinch's own scale; read-only), and Night's «All points» is drawn in Night's look (`views/play.js drawGlowJoints`: the fingertip fireflies plus the other sixteen points as small dim glows; probe `glowJointsDbg`). For NIGHT-13. Full has no Night view: FULL untouched.
- ✅ **CORE-20** (2026-11-12): opt-in `core/scalepick.js` `scalesOnly({ modes, profile })` — a page loads only the modes it plays (and what they name), the profile read once; `scales.scalesLoadRest()` adds the others on demand; boot loads `render.js` only where songs are kept (`keepsSongs()`); `tools/build.mjs` writes `modulepreload` for the static closure. For NIGHT-12. Full calls none (FULL untouched).
- ✅ **CORE-22** (2026-11-13): MediaPipe's pinned files (library, SIMD + no-SIMD loader and binary, hand model, LICENSE) served from our own origin, `core/vendor/mediapipe/0.10.35/`; opt-in boot `handFiles:'own'` → `vision.initDetector(o.files)` → both detection paths (`handdet.mpFilesOf`; the default stays the CDN); BOTH apps opt in, so both pages' CSP name only `'self'` (no jsDelivr, no Google storage); a year-long immutable header in `vercel.json`. For NIGHT-14. Waits for step 157.
- 74 modes, 18 tunings. Target: phone, portrait. Branch `dev`, main `main`.

## The foundation (full plan and contracts: `archive/HANDOFF-history.md`, «STAGE 3 — FOUNDATION PLAN»)
- **Target:** a pure core (pitch truth, song + commands, clock, registry, file formats, event bus; no DOM or Web Audio; tested in node) + modules through short contracts (effects, timbre engine types, hand sources, inputs, outputs, track types, visuals, gestures) + an engine contract (explicit commands and data; the same code live and offline).
- **Engine direction:** Web Audio inside now; Rust → WebAssembly in an AudioWorklet module by module from stage 5, effects first, voices in stage 7; offline renders of WASM tracks in a Worker, which also avoids Chrome's worklet-context leak. Bass and solo are mirrored, not merged, until the timbre format.
- **A recording keeps what was heard** (notes + resulting values), never gestures; mappings are setup data. Latency compensation from the input's own timestamp (stage 5; tap-along test, switchable off). Privacy: rule #33. Licences: rule #32.
- **User answers Q1–Q19 (2026-10-14):** Rust, compiler from stage 5, effects first, A/B ear acceptance, permanent sound names, song files carry copies, values not movements, local diagnostics, data-only packs, model bundled for the first release, pinch prediction off; Q13 material licences + icon audit; Q14 the Vercel counter kept and named in the privacy notice.

## Auto-freeze (decided; do not reopen)
A track freezes itself once it settles (all but the track being recorded), unnoticed. Done AF1–AF5, AF6b. Next: AF6 memory (stage 5). Since TF4 A4/tempo re-freeze too (1.5 s settle after the last move; Q5); since TF2 the tonic stales nothing; a track created in the editor gets the live chain pinned at birth, inserts into an existing track inherit its chain, auto-freeze never pins (song load pins old chain-less tracks; seed: 0); memory guard until AF6 `AF_BUDGET_MB` 300 touch / 1024 desktop, over it = skipped, no eviction; ON by default, `R.autoFreeze(false)` off for the session; paused while any probe runs. Frozen sound = a cache; 16-bit; never MP3.

## Tuning model, the rest
Don't narrow musical possibilities (T7b: a theory restriction is a mode) · chord build adaptive vs from the tuning · scale-panel switches from the mode's data (F6b) · songs store a copy of each tuning · Scala readiness · a "central tone" for patets · open: 1/1 typed in Hz, Scala `.kbm` export.

## Known limits and debts (the list: `archive/CLAUDE-history.md`, "Known limits")
- Songs save as files by hand (SAVE1) and autosave on the device (last 5 songs, offer at ▶ Play); a song carries copies of the person's own scales; events carry timbre ids. Since TF2 the key is frozen in each note's view (+ cents for 1/1 tunings; the knob moves the hands and the backing; Transpose moves recordings, keys −12..23).
- The app does not work offline (SW caches nothing; MediaPipe from a CDN). C9 changes this for Night.
- Hand tracking on the main thread; hand→sound latency measured by LAT1 (user's desktop 2026-10-15: ≈ 126 ms daylight, ≈ 180 ms evening; detection 54 ms vs a real GPU's 10–20; phone runs pending). Since LAT2 each camera frame is detected once; the worker path is ≈ 2× slower on the user's desktop GPU, so the main thread stays the default. The old browser limiter's 6 ms are gone (SND-F1b). In low light the webcam itself slows (6.3 fps evening vs 14–30 day, LAT3); no web API forces its frame rate, so light on the hands is the remedy.
- Editor, lanes, history, paste, sections, effect networks, frozen-track and render limits (KS / Glue renders pin ≈ 6 MB, Firefly tails ring out, Night forest CPU): `archive/CLAUDE-history.md`.
- This 2-core laptop: `NIGHT stress` failed 3 sessions running, then passed twice once the laptop was cooled and on power, same core (CORE-1 CP5; CORE backlog).
- This 2-core laptop: `NIGHT stress`'s real-time part varies run to run on unchanged code (reported, judged on a cool machine or by ear). Four Night screens are structure-only in compares (`night-ghost`, `night-dark`, `night-forest`, `night-forest-land`). Never run two probe sessions at once here.

## Key lessons (expanded: `archive/HANDOFF-history.md`, «КЛЮЧЕВЫЕ УРОКИ»)
Check real code first; diagnose before building · the ear beats the maths, listen first (`R.aud`/`R.live`) · behaviour keys off mode properties; a display name is not an identifier · start small; "can" ≠ "should" · liveness lives in the middle layer, distinct channels → distinct perceptual axes, rest = exactly zero, stability by sub-stepping · one class decides visibility (CSS specificity) · lesson state leaks are the main lesson bug · a short field's default can be silently wrong (filter `Q` in dB; compute loop gain) · a render is a re-performance on a fresh engine · lazily loaded modules break silently; export-list comments on own lines · changed a field/signature → find every reader incl. the probe; new arguments before the time · probes must cover derived paths · real-time probes compare only exactly-matching frames with phase-independent measures; a control that may contain no defect is not a control · run a "random" failure many times and print where and how much · keep this file short.

## Records (English, at most about 15 lines each; older ones go to `archive/HANDOFF-history.md`)
### CORE-31 (2026-11-29): a fresh attack never inherits the previous owner's level (opt-in, Light on). Log: `docs/core/WORK-LOG.md`
- The founder heard a loud «pop» at the start of the left hand's first notes in a Light clip. Measured: a pooled solo voice keeps its last note's
  volume stage (× its timbre's trim); `leadOn` glided it to the new value (τ 40 ms), so strings on a voice the +14-dB electric piano had just used
  began ~20× too loud (the reverse: a note on a quiet voice began too soft). `bassOn` had the same 30-ms glide.
- `core/audio.js`: `setFreshLevel(on)`, off by default; on, a FRESH attack sets the level stage within a few ms (τ 2 ms, `levelAt`) — a held note
  still glides; the render copy resets it off. Light turns it on (`apps/light/timbres.js`). Full and Night unchanged (option absent).
- Check: row «LIGHT timbres» (6): a loud electric-piano note, then a soft strings note on the reused voice — 4.52 → 0.128 in 15 ms (want 0.127);
  CONTROL (old glide) 2.512 — caught. Night and Full may turn it on in their own runs (both share voices between timbres less often).
- CORE-31b (same day; the founder heard odd sounds at 29 s and in the first note): with the level fixed, a reused voice's OLD sound became audible
  at the new level — another timbre's bank still fading (20 ms) and a struck tail revived by the new attack. Under the same option: a fresh
  attack switches banks in ~2 ms; `quietAlloc` gives a new note a silent voice first (released ≥ 1.5 s, this timbre's bank), then the free
  one on this timbre released longest ago, then a silent one of another timbre, then a ringing one with the bank, a new voice only when none is
  free (a first try that grew the pool to 12 starved the laptop: every sustained bank keeps running, rule #3); the tine and modal banks gain
  `damp(t, tc)`, called at a fresh attack. Row (6): (a) level on the only free voice of a full pool, (b) a silent voice taken — both CONTROLS caught.
### CORE-30 (2026-11-27): a profile's own solo chain as data, and Light's pinned profile id (opt-in; for LIGHT-2). Log: `docs/core/WORK-LOG.md`
- `core/pure/profile.js`: `profile.light` pinned (rule #37); optional field `chain` (Volume first, each effect once, fixed or driven by the playing hand
  / the effects hand's finger 0…3 on x / y / z; an effect the profile offers), 3 CONTROLS. `core/profile.js target()`: a record's `chain` is applied;
  absent → exactly as before (Full's and Night's records carry none). Data row «C0 profile records (core)» 36/0 (Light's record: the «Familiar»
  modes exactly, SuperSaw, its chain). FULL untouched 9/0, NIGHT untouched 9/0, the profile round trip 13/0 (iteration checks; the founder waived the full suites).
  LIGHT-3: `core/engine/surface.js` (data for the static check only, read by nothing at run time) lists Light's engine calls.
### CORE-29 (2026-11-24): the second hand's search cadence while one hand plays (opt-in, Night only; SPEED-1 step 3). Log: `docs/core/WORK-LOG.md`
- `schedPlan(…, idleEvery, oneEvery)` + `setOneHandSearchEvery`, `searchCadence`; default exactly as before (row «CORE-29 one-hand search cadence (core)», CONTROL the default). Night: 5 (`?speedoff` 3). FULL untouched 3/0, NIGHT untouched 9/0.
### CORE-28 (2026-11-20): the far forest clearly heard, growing evenly with depth (the founder; Night's «Forest depth» only). Log: `docs/core/WORK-LOG.md`
- The depth did move the reverb in both rooms, but too little to hear (a far tail = a near one). The send now rises evenly in dB (+6 dB per quarter of the depth), far 8 instead of 2.5; the dry note dips with it (loudness within ±1.5 dB, RUN 8's rule); near exactly as before. The light room's return 0.5 → 0.33. GOLD «fx fdepth ½, 1» and Night's sound print renewed by declaration; Full untouched. Step 195.
### CORE-27 (2026-11-18): output buffer, no-hand search cadence, master tap (opt-in; Night's development lab). Log: `docs/core/WORK-LOG.md`
- `setLatencyHint`, `masterOut`, `schedPlan(…, idleEvery)` + `setIdleSearchEvery`; defaults exactly as before. FULL untouched 9/0.
### CORE-26 (2026-11-18): an app adds languages (opt-in, Night only; for LANG-1). Log: `docs/core/WORK-LOG.md`
- `i18n.langsAdd(codes)` + endonyms pt, fr, it, ka. Full never calls it: two languages exactly as before.
### CORE-25 (2026-11-18): the hands follow the room's colour (opt-in, Night only). Log: `docs/core/WORK-LOG.md`
- `state.setGlowTint` → the play view's glow note field and lit fingertip firefly take the app's colour; unset = the `--cv-hn-glow` token (Full unchanged). Night feeds the room's tint through its ease (`roomswitch.glowFollow`). Rows «NIGHT hands follow the room» 5/0, «NIGHT bars and fireflies» 20/0 (CONTROLS). Full suites at the next full check.
### CORE-23 (2026-11-15): the hand model's build holds while a camera request is young (opt-in, Night only; for NIGHT-15). Log: `docs/core/WORK-LOG.md`
- `handdet.js createDetector({ hold })`: awaited before both builds and both warm-ups; absent, nothing changes. `vision.js`: the camera request in flight as bookkeeping (`camAsk`, cleared when answered or when access is already granted), `camHoldOf(ms)`, `camHoldInfo()`, `initDetector` option `camHold` → the main-thread build only. `boot.js`: `opt.camHold` rides with `handFiles()`. Night passes `QUICK_DENY_MS` (450 ms).
- Why: an instant refusal (an in-app browser) was timed behind a build step and read as a person's «no». Proof: «NIGHT honest start» passed in three full Night suites in a row; (D2) the hold alone with its CONTROL, (D3) the wiring with its CONTROL. Full untouched (FULL untouched, GOLD).
### CORE-1 (2026-11-02): design `docs/core/CORE-1-DESIGN.md`; log `docs/core/WORK-LOG.md`
One near point per camera, depth as the ratio of palm size to it, a «Hand travel» slider (0.7×–2×) and an «Effects sensitivity» slider (0.5×–2×). `core/pure/handcal.js` holds the laws, record and routine; `core/handcal.js` the live state. Inert until an app calls `handCalOpen`: the apps' hashes didn't change, and the depth prints `tools/prints/hand-depth.<app>.print.json`, made before the mapping, stay exact uncalibrated. Hold band 3σ per camera: in the worst corner a still hand writes one small point in about 3.5% of minutes, and reversing waits about 10% of the range. Test panel: `<page>?probe&calpanel`, never on production. Screens are FULL and NIGHT work, as the user decided (design §6).
### SPLIT-2 (2026-11-01/02): log `docs/core/WORK-LOG.md`; plan and status `archive/SPLIT-PLAN.md`, `archive/SPLIT-PROGRESS.md`
Layout: `core/` (`pure/`, `legacy-ui/`, `data/`), `apps/full/`, `apps/night/`, `tools/probes/{core,full,night}`, `tools/prints/`. Each page declares its profile and probes (`<link rel="handsong-profile">`, `<link rel="handsong-probes">`) and calls `boot()` from `core/legacy-ui/boot.js`. Proof tools kept for now: `tools/split-*`, baselines in `tools/split-baseline/` (git-ignored).
