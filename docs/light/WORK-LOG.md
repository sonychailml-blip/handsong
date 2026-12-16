# WORK-LOG — LIGHT track

Each entry starts: track, number, date, tree hashes before and after (`node tools/tree-hash.mjs core apps/full apps/night`; `apps/light`
once it exists).

# LIGHT-0 (LIGHT track, 2026-11-27): the plan
Tree hashes before and after: core cfe3a3d190bef9ae · apps/full 0148bb454440c3e3 · apps/night 30d8f7b3c797de9e (docs only).
- The founder's idea and decisions (chat, 2026-11-27): a separate simplest app; solo, 12-note equal temperament; depth → reverb; fixed effect
  fingers (delay, vibrato, tremolo, brightness) on the vertical; controls when the hands leave (scale, timbre, key + A4, one hands menu
  with functions, octaves and the field view, camera switch, sensitivity) + a clip button apart; no settings button; a start page; clips
  with the camera picture, recorded as Full records (`core/clip.js`) but saved as MP4; only Night's clip interface taken; no shared UI
  with Night; one timbre first; Full and Night must not change.
- Checked in the code: the profile already narrows modes, timbres and effects by list (`core/pure/profile.js`, Night's `night.json`);
  38 `edo12` modes, 30 solo timbres; effects are `FX_FACTORY` blocks driven through chain entries (`state.fxChains`); Full's clip
  recorder prefers WebM (`core/clip.js` candidates). Expected core runs: profile id + shell (pure), clip MP4 option — both opt-in.
- Written: `docs/light/PLAN.md`, `docs/light/HANDOFF.md`, this log; the index `HANDOFF.md` (the LIGHT row); `CLAUDE.md` (one line: the track);
  `docs/ROADMAP.md` (one line).
- Decided after the plan (the founder, same day): scales = Full's «Familiar» section (`menu.tradition` `common`, 31 modes, all `edo12`);
  timbre = Full's default solo timbre only (`solo.supersaw`, `leadIdx` 0). `PLAN.md` «Decided after LIGHT-0».
- Name (the founder, same day): plain «Handsong», address play.handsong.app; Full becomes «Handsong Studio» at its own release; code id stays `light`.

# LIGHT-1 (LIGHT track, 2026-11-27): the drawings
Tree hashes before and after: core cfe3a3d190bef9ae · apps/full 0148bb454440c3e3 · apps/night 30d8f7b3c797de9e (a working drawing + docs only).
- `tools/.out/light-ui/index.html` (git-ignored): the play screen (phone, laptop, hands swapped, 1 note a cell), three control designs
  (A dock, B key on top + round buttons, C tiles card), the pop-ups (hands, sensitivity, key + A4, scale), the hand setup, the start page.
- The founder: variant B; the look, fonts and start page liked; two sensitivity sliders and Night's hand setup; bars vertical, over the
  field, following their hands; 3-letter English labels; asked about the app mark: the brand emblem (as Night and the site) with Light's colour proposed. Second version of
  the page drawn accordingly (A and C removed). `PLAN.md` «Decided at LIGHT-1».

# LIGHT-2 (LIGHT track, 2026-11-27): the skeleton
Tree hashes before: core cfe3a3d190bef9ae · apps/full 0148bb454440c3e3 · apps/night 30d8f7b3c797de9e (apps/light did not exist). After: core 5fb17bed147d3b99
(CORE-30) · apps/full and apps/night unchanged · apps/light 8147ecbf6864a818.
- `apps/light/`: `index.html` (Full's markup — the shared UI reads its ids — with Light's head: store «light», profile, probes link, `light.css`, the
  same CSP line; Light's start card; Full's start extras kept hidden), `main.js` (`boot({ profile:'profile.light', handFiles:'own' })`), `texts.js`
  (4 strings × 8 languages), `light.css` (tokens `--light-*`; `--night-accent` defined for core/icons.js), `data/light.json`, `manifest.json`, `sw.js`
  (Full's, no cache), `fonts/` (Inter, Literata 300 — copies, register entries extended), `icons/` (Full's for now).
- Core: CORE-30 (`docs/core/WORK-LOG.md`). Tools: `probe-browser.mjs --app light` (entry, no seed, Light's storage census: its namespace, the device
  facts and the core's READ of «handsong.nightBg» — the row proves it is never written), `tools/probes/light.js` + `light/start.js` (row «LIGHT start
  and profile»: the profile, mood, key, timbre, hands, the chain exactly, Full's bar hidden, the emblem drawn, the namespace; CONTROL Full's chain),
  `check-static.mjs` (the third app in the boundaries, pages, CSP and tokens; CONTROL its CSP), `check-licences.mjs` (Light's shipped texts),
  `probe-data.mjs` (Light's record in «C0 profile records»), `smoke-paths.mjs` (Light's page from the root and a sub-folder).
- Checks (iteration mode; the founder waived the full suites): static PASSED; `--app light`: P.light PASS 1/0, CSP, network, storage PASS; smoke
  `--only light@/,light@/some/sub/` 0 of 2 failed; Full page FULL untouched 9/0 + profile round trip 13/0; Night page NIGHT untouched 9/0.

# LIGHT-3a (LIGHT track, 2026-11-27): Light on its own, the bars, «How to play»
Tree hashes before (LIGHT-2's after): core 5fb17bed147d3b99 · apps/full 0148bb454440c3e3 · apps/night 30d8f7b3c797de9e · apps/light 8147ecbf6864a818. After: core
c73730c7ab6c850a (only `core/engine/surface.js`, the static check's list, and CORE-30's comment renumbering) · apps/full and apps/night unchanged · apps/light bdfa284300e36c3f.
- The founder: Light must hold only what it has (nothing hidden, nothing unused loaded); option B chosen over copying the core (measured: the clean core
  parts are 49 modules / 817 KB with none of Full's code; the gesture layer and the legacy UI were what tied Light to Full).
- `apps/light/`: `boot.js`, `gestures.js` (a cut copy of `core/gestures/hands.js` + `roles.js`), `engine.js`, `draw.js`, `scalepick.js`; `shell.js` rewritten (fed
  by the loop); `index.html` only Light's elements; `light.css` stands alone; `main.js`. The profile is applied through Light's own doors (`profileWire`).
- One axis per effect (the founder): Light's chain always had one driven value per effect; the three bars were Full's drawing unfolding the delay.
- Tools: check-static (17) Light on its own + page ids by reach; probe-browser (Light: no renderer, no auto-freeze code loaded); smoke-paths (Light's
  own frame check, and no legacy UI / recorder / other app requested); the probe facade with its own lock; rows «LIGHT on its own», «LIGHT start and
  profile», «LIGHT bars and one axis», «LIGHT hands = core hands» (CONTROL: sensitivity 1.5 → 82 lines differ).
- Checks (iteration mode): static PASSED; probe-data PASS 109/0; `--app light`: 4 rows PASS, CSP, network (155 requests), storage PASS; smoke
  `--only light@/,light@/some/sub/` 0 of 2 failed; licences PASS; name index PASS. Full and Night untouched (their trees unchanged).

# LIGHT-3b (LIGHT track, 2026-11-27): the reverb, the controls and the menus
Tree hashes before (LIGHT-3a's after): core c73730c7ab6c850a · apps/light bdfa284300e36c3f. After: core 4dd86761f57ed46c (only `core/engine/surface.js`: the
static check's list) · apps/full 0148bb454440c3e3 and apps/night 30d8f7b3c797de9e unchanged · apps/light 35345e9e9bd220b3.
- The reverb (the founder: «barely grows»): `REV_PARAMS` are decay, tone, mix — the profile drove params[0] (the TAIL) with the mix left at its 0.25.
  Now `{fixed v01 0.7 (≈ 1.84 s), fixed tone, drive play z → the mix 0…0.85}`; the REV bar shows the driven value (`shell.js drivenIndex`). Data row
  C0 checks it (mix on the depth, a long fixed tail).
- `apps/light/controls.js` (new): variant B and the sheets; `icons.js` (timbre, hands, camera-flip, sliders, chevrons — our drawings, through
  `svgIconAdd`); `gestures.js`: each hand's octave shift (whole periods, `periodOf` — rule #2) and the hand travel (the depth range × 2^v); `boot.js`
  `onLightStart`; texts: 26 keys × 8 languages; `light.css` the controls and sheets; the choices kept under `handsong.light.lightPrefs`.
- Row «LIGHT controls and menus» (shown with no hand; each sheet's content; each change reaches the state and the labels; A4 clamped; CONTROL a maqam
  refused; the octave range moves by one octave; everything put back). «LIGHT hands = core hands» still 108 equal calls (shift 0 and travel 1 =
  core's arithmetic).
- Checks (iteration mode): static PASSED; probe-data PASS 109/0; `--app light` 5 rows PASS, CSP, network, storage PASS; smoke `--only light@/` PASS;
  licences PASS; name index PASS.

# LIGHT-3c (LIGHT track, 2026-11-27): the hands' look, the names left, one frame for the buttons
- The founder after trying LIGHT-3b: no lines between the hand's points; fingertips larger; every sounding finger lit; the note names back at the
  left edge; the four bottom buttons in one frame. `apps/light/draw.js` (rewritten: `litFingers`, `LEFT`), `light.css` (`.light-rounds` framed;
  the bone colour token gone). Row «LIGHT bars and one axis» checks `litFingers` (two sounding fingers → both; the effects hand → its finger; no
  pinch → none). Checks: static PASSED; `--app light` 5 rows PASS, CSP, network, storage PASS. apps/full and apps/night unchanged.

# LIGHT-4 (LIGHT track, 2026-11-27): the hand setup
Tree hashes after: core e34f701f04d5c046 (only `core/engine/surface.js`, the static check's list) · apps/full 0148bb454440c3e3 and apps/night
30d8f7b3c797de9e unchanged · apps/light 06eafa82b559024e.
- `apps/light/calib.js` (new): the routine (`createCalRun`, farHold) fed the camera's frames while it runs (`boot.js`; the hands get none, so held notes
  close), the record `{camera key: {near, noise}}` under `handsong.light.lightHand`, the calibrated law per hand (one filter step a frame on `S.cal`,
  the hold band, `calDepth` with `calFarBase`), the travel slider (s = 2^−v, never below `CAL.depthMin`); the screens offer / measure (a dashed frame,
  one line, the progress) / done / failed; offered once (`handsong.light.lightHandOffered`). `gestures.js setLightDepthLaw` (null = the plain law:
  «hands = core hands» unchanged). `controls.js`: the setup line in the sensitivity sheet; a camera flip applies that camera's setup. Texts 18 keys × 8.
- Row «LIGHT hand setup»: offered once; a moving hand is refused (CONTROL); a still one ends «done» (near 0.285); the mix ≈ 0 at the near point,
  0.859 at half the size, 0.749 with the long travel; the person's kept setup put back. Core's pose marks its hands synthetic (the routine refuses
  them); the row feeds a plain copy of the points on purpose.
- Checks (iteration mode): static PASSED; probe-data PASS 109/0; `--app light` 6 rows PASS, CSP, network, storage PASS; smoke on Light PASS;
  licences PASS; name index PASS.

# LIGHT-5 (LIGHT track, 2026-11-27): the clip
Tree hashes after: core f685c1fe10916012 (only `core/engine/surface.js`, the static check's list) · apps/full 0148bb454440c3e3 and apps/night
30d8f7b3c797de9e unchanged · apps/light 527c7b87e788512b.
- `apps/light/clip.js` (new): Full's way of recording (canvas `captureStream(0)` + `requestFrame` from Light's loop after drawing, capped at 30 fps;
  `createRecordingTap`; Full's bitrate law) with the format order MP4 → WebM; Night's interface (button, countdown ring and number, the seconds and
  the minute ring, the card with its sound — `outputFade` 0 while open, 1 after —, the speaker toggle, Share where the browser shares files, saved to
  Downloads at once, iPhone through the share sheet, hidden page → stop and keep, the hint after 2 minutes once). Markup, styles, 4 icons, 12 keys × 8.
  `core/clip.js` stays Full's (static check (17) still forbids it for Light). The network guard lists its one share call.
- Row «LIGHT clip»: MP4 ahead of WebM (CONTROL a WebM-first list fails); a real 1.5 s recording in the runner's Chrome: 85 061 bytes,
  `video/mp4; avc1 + mp4a`; the card open with the live sound at 0 and back at 1 after; the button shown with the controls.
- Checks (iteration mode): static PASSED; probe-data PASS 109/0; `--app light` 7 rows PASS, CSP, network, storage PASS; smoke on Light from the root
  and a sub-folder PASS; licences PASS; name index PASS.

# LIGHT-5b + LIGHT-6 (LIGHT track, 2026-11-27): the bars in the clip, the cards, the flare; the names, messages and icons
Tree hashes after: core f685c1fe10916012 (unchanged since LIGHT-5) · apps/full 0148bb454440c3e3 and apps/night 30d8f7b3c797de9e unchanged · apps/light 16ee91e9874e6ef2.
- `clip.js`: a composing canvas per recording (the canvas + `paintBars`: each shown set's glass box, tracks, fills, the glow of the finger in use,
  the labels — read from the page, scaled; a set's fade is its opacity); `shell.js lightShellPokeDbg` (probe). `cards.js` (new) with five pictures
  (our own line drawings, the hand as Night's cards draw it), markup replaces the short card; first start: cards → hand-setup offer. `boot.js flare`
  + CSS `lightFlare` (a still version under reduced motion).
- LIGHT-6: `modenames.js` (31 modes + 8 groups × es, pt, de, fr, it, ka; Georgian awaits a native check) used by the scale label and sheet; texts:
  cards 14 keys, start messages 8 keys × 8 languages; `tools/light-icons.mjs` (new) draws `apps/light/icons/*` (rounded 192 / 512, maskable 512) —
  register entry `light-app-icons` (the Full / Night entry no longer lists Light's files).
- Rows: «LIGHT cards, flare, bars in the clip» (5 cards filled, the privacy line on the last; the flare's animation; 30 279 px painted for a shown
  set, 0 for a hidden one — CONTROL); «LIGHT eight languages» (88 keys × 8, the start messages, the page's keys, 31 modes and their groups in the six
  languages — CONTROL a maqam has none —, «Mayor (jónico)» in the Spanish sheet).
- Checks (iteration mode): static PASSED; probe-data PASS 109/0; `--app light` 9 rows PASS, CSP, network, storage PASS; smoke on Light PASS;
  licences PASS; name index PASS.

# LIGHT-6b (LIGHT track, 2026-11-27): theremin lines, a reverb per hand, outlines, the cards' hand
Tree hashes after: core 44ed0dd238a68bfb (only `core/engine/surface.js`) · apps/full 0148bb454440c3e3 and apps/night 30d8f7b3c797de9e unchanged · apps/light 2cb43ab8a5a170d6.
- `draw.js`: `thereminLines` (core `thereminSpan`; tonic lines amber-tinted, the theremin hand's line lit) and the sounding row outlined in the
  rows view. `gestures.js`: a reverb per hand — `setTrackRouteOf` sends the left hand's voices («lead:L…») to the engine's second solo head (its
  «track» head: Light has no tracks), each hand's depth writes its own chain (the entries read from the live chain), `lightMirrorFx` copies the other
  values (the delay) each frame; `setLightPerHandReverb(false)` = core's one reverb (the comparison row runs that way). `boot.js lightTrackChain`
  builds the second chain's bus effects with their fixed values. `shell.js`: REV shows the playing hand's chain. `cards.js`: a pictogram hand;
  `light.css`: opaque cards.
- Row «LIGHT each hand its own reverb»: the router (L → second head, R → live); left near / right far → live 0.82, second 0.00, swapped → 0.00 /
  0.82; the delay mirrored; off → the left hand live (CONTROL: alone, it moves the live mix, 0.82).
- Checks (iteration mode): static PASSED; probe-data PASS 109/0; `--app light` 10 rows PASS, CSP, network, storage PASS; smoke on Light PASS;
  licences PASS; name index PASS.

# LIGHT-6c (LIGHT track, 2026-11-27): two REV bars, the theremin's lit note, the volume by hand, the cards' words
Tree hashes after: core 44ed0dd238a68bfb (unchanged) · apps/full 0148bb454440c3e3 and apps/night 30d8f7b3c797de9e unchanged · apps/light bb3b5e6cbb4e1a9d.
- `index.html` + `shell.js`: `#lightRevBar2` — the second playing hand's REV at its own side (never the first's edge), its own chain's mix.
- `draw.js`: a theremin hand lights its own nearest slot (core's theremin law `slot`), not the band's finger slot (the payload stays core's).
- `gestures.js volX` + `setLightMirrorVolume` (off = core's law; the comparison row runs off): the volume by hand as decided.
- `texts.js`: the cards' 5 texts in the founder's Russian, translated to the seven other languages.
- Rows: «LIGHT bars and one axis» + two playing hands → two REV bars on opposite sides (CONTROL one playing hand → one); «LIGHT each hand its own
  reverb and volume» + the volume law (both 0.8 at their edges, 0 at the centre; the left alone mirrored; off → the plain law, CONTROL).
- Checks (iteration mode): static PASSED; probe-data PASS 109/0; `--app light` 10 rows PASS, CSP, network, storage PASS; smoke on Light PASS;
  licences PASS; name index PASS.

# LIGHT-7 (LIGHT track, 2026-11-27): the build
- `tools/build.mjs`: `HANDSONG_APP=light`; a Light production tree keeps of `core/` only what its page reaches (+ `core/data/`, `core/vendor/`,
  `core/engine/worklets/`, the hand worker), walks again (a missing load fails the build), refuses a tree holding the legacy UI or the recorder;
  production holds no other app. Light production: 265 files, 30.5 MB (55 unused core files left out; the hand model and its library are most of it).
  Full and Night build as before. `tools/smoke-paths.mjs --build`: Light's production (root and a sub-folder) and preview, `?probe` gate.
- Checks before the first publish (Level 4 for Light): `node tools/smoke-paths.mjs --build` PASS — every target loaded, the control caught (Full,
  Night and Light trees; Light's production from the root and a sub-folder, its preview, the `?probe` gate: production loads nothing, the preview has
  `window.P`); static PASSED; probe-data PASS 109/0; `--app light` 10 rows PASS (LIGHT-6c). Tree hashes: core 44ed0dd238a68bfb · apps/full
  0148bb454440c3e3 · apps/night 30d8f7b3c797de9e · apps/light bb3b5e6cbb4e1a9d. Vercel: project `handsong-light` created by the founder, the domain
  play.handsong.app added (its Cloudflare CNAME pending), the production branch `light-release` set once the branch exists.
- Published 2026-11-27: `light-release` created by the founder; Vercel did not build it (the same commit was built as a `dev` preview) — started
  by Deployments → Create Deployment. play.handsong.app (CNAME to the project's own Vercel target) serves Light's production.

# LIGHT-8 (LIGHT track, 2026-11-27): full screen
Tree hashes after: core 44ed0dd238a68bfb · apps/full 0148bb454440c3e3 · apps/night 30d8f7b3c797de9e (all unchanged) · apps/light 81b81bfc58a0d9b3.
- `apps/light/fullscreen.js` (new; Night's law, its own copy — apps never import each other): the Play tap asks for full screen when the camera
  is already granted; otherwise once the camera runs while the tap still counts, else on the next tap (twice at most); Android tries a landscape
  lock; nothing asked on iPhone Safari or from the home screen. `boot.js` calls it in the Play / Try again taps, after the camera, at the start.
- `#lightFsBtn` in `#lightCtl` (top left, the clip button's twin; shown and hidden with the controls), drawn icons `fs-enter` / `fs-exit` (Night's
  bracket drawing), words `light.fs.enter/exit` in 8 languages; `controls.js fsRender` shows the state; hidden where full screen cannot be had.
- Row «LIGHT controls and menus» + the toggle: in the controls, hidden exactly where full screen cannot be had, icon and words follow the state.
- Checks (iteration mode): static PASSED; probe-data PASS 109/0; `--app light` 10 rows PASS, CSP, network, storage PASS; smoke-paths PASS;
  name index PASS.

# LIGHT-9 (LIGHT track, 2026-11-27): the bottom band on Android, the language, the first minute, the iPhone card, the clip's mark, «Write to us»
Tree hashes after: core 44ed0dd238a68bfb · apps/full 0148bb454440c3e3 · apps/night 30d8f7b3c797de9e (all unchanged) · apps/light f5dfb3c5143e4e10.
- The bottom band under Android's system buttons (the founder's phone, browser not full screen): `#canvas` was 100vh tall — on Android Chrome the
  height WITHOUT the address bar, taller than the visible page — while its buffer was innerHeight, so the drawing was stretched and its bottom cut.
  Now `height:100dvh` minus an edge-to-edge bottom inset, `boot.js lightFit` sizes the buffer from the laid-out box (after core's resize), the
  round buttons and the sheet sit above the bottom inset, the clip maps the bars by the canvas's own box.
- `lang.js` (new): the start card's language picker (the eight endonyms, core `setLang`); the controls and an open sheet redraw on a change.
- The first minute: the hand-setup offer no longer comes at the first start — after about a minute of playing, once the hands leave and no card,
  sheet or clip is open (`calib.js lightCalOfferTick`, `CAL_OFFER`); the cards stay (Skip on each).
- iPhone Safari (no full screen, not from the home screen): a sixth card «Full screen on iPhone» — Share → Add to Home Screen, with its drawing.
- The clip carries «handsong.app» bottom right (`clip.js paintMark`, white with the amber dot, sized to the frame).
- «Write to us» on the start card: the feedback form (register entry `link-feedback-form`, a link the person opens).
- Rows: «LIGHT hand setup» + the offer's timing (not before a minute, not while the hands are in view; CONTROL: not while something is open);
  «LIGHT cards, flare, bars in the clip» + the iPhone card (5 / 6 cards, the dots follow) and the mark (pixels bottom right only); «LIGHT eight
  languages» + the picker (eight languages; choosing Russian, then German, switches Play's words and the controls).
- Checks (iteration mode): static PASSED; probe-data PASS 109/0; `--app light` 10 rows PASS, CSP, network, storage PASS; smoke `--only` Light at
  `/` and `/apps/light/` ok; licences PASS; name index PASS.

# LIGHT-9b (LIGHT track, 2026-11-27): full screen turns freely, the corner button stays, the language pill
Tree hashes after: core 44ed0dd238a68bfb · apps/full 0148bb454440c3e3 · apps/night 30d8f7b3c797de9e (all unchanged) · apps/light 9a5883b463733a7c.
- The founder's phone: full screen locked the phone to landscape — the lock is gone (both orientations).
- The corner button vanished while full screen and for a moment after leaving: Chrome matches «display-mode: fullscreen» while the PAGE is full
  screen through the API, and `fsStandalone` took that for a home-screen app. Now it counts only when not full through the API; the button is read
  afresh each time the controls show and once more 300 ms after a change. ⚠ Night's `apps/night/fullscreen.js` has the same test (not fixed here:
  outside the track).
- The language pill: the shown name in its own span, the native picker invisible over it — the pill fits the name (it was as wide as the longest).
- Row «LIGHT eight languages» + the pill shows the chosen name. Checks: static PASSED; probe-data PASS 109/0; `--app light` PASS; smoke Light ok.

# LIGHT-9c (LIGHT track, 2026-11-27): one full-screen icon
- The founder: the «leave full screen» icon (four corners pointing in) reads as a swastika — the toggle now shows the same outward corners both ways
  (its words and aria-pressed still tell the state); `fs-exit` removed from Light's icons. ⚠ Night's `fs-exit` is the same drawing (not changed here).
- Row «LIGHT controls and menus»: the one icon. Checks: static PASSED; `--app light` PASS; licences PASS. core, apps/full, apps/night unchanged.

# LIGHT-10 (LIGHT track, 2026-11-27): offline
Tree hashes after: core 44ed0dd238a68bfb · apps/full 0148bb454440c3e3 · apps/night 30d8f7b3c797de9e (all unchanged) · apps/light 407585e5809c725a.
- Before: Light registered no service worker at all (it loads no legacy UI, which registers Full's) — neither installable nor offline.
- `apps/light/sw.js`: Night's precache law, Light's own copy (cache «handsong-light-precache-<version>»; install checked by hash, an update copies
  what did not change, a new version waits; top-up; the page and listed files from the cache). `tools/build.mjs` writes the list (263 files,
  20.1 MB cached with this browser's MediaPipe build; the icons later).
- `apps/light/update.js`: the worker is registered only AFTER Play on a first visit (the founder: in the background once playing), at once when
  already installed; «A new version is ready — tap to update» at the top of the start screen, in play a pill for 20 s (8 languages).
- Rows: smoke «Light offline (LIGHT-10)» (`--build`, and `--light-precache` alone): no worker before Play; after it every wanted file cached with its
  hash, nothing outside, the start covered; offline second visit plays to a shown frame (CONTROL: without the worker offline fails) — PASS at the
  first run. «LIGHT start and profile» + the worker registered once after the start.
- Not tested by a run: the «new version» line with a real second version (Night's tested logic, copied).
- `node tools/smoke-paths.mjs --build` PASS (every target loaded, control caught; Light offline PASS).

# LIGHT-11 (LIGHT track, 2026-11-28): fourteen timbres, one per hand
Tree hashes after: core a4dd71426b6a4c32 (only `core/engine/surface.js`, the static check's list of engine calls — data, no behaviour) · apps/full
0148bb454440c3e3 · apps/night 30d8f7b3c797de9e (unchanged) · apps/light 1cb1d4a1978611a1.
- `apps/light/timbres.js` (new): 14 timbres in six groups (lead, keys, winds, strings, bass, more), named in 8 languages. Eight are core's built-in
  solo records (the profile's list: SuperSaw, electric piano «Firefly», organ, flute, reed, guitar, kalimba, warm pad); six are LIGHT'S OWN records
  (soft lead, brass, strings — breath engine; round bass, synth bass — subtractive; plucked bass — Karplus–Strong), pack ids «light/…», installed
  for the session through core's existing door `audio.timbreInstall` (as Night's rain room) — no core change, never in Full's lists; all pass core's
  bounds (the heaviest, brass, 38 nodes of 64).
- Levels: measured in the probe browser (`--eval`, the heard output, after a warm-up note) and set by `audio.setTimbreTrim` toward SuperSaw —
  tools/.out/light11-levels.txt. Found while measuring: with formants the breath engine sends the whole sound through them (no dry path), so narrow
  weak formants silenced strings (−63 dB) and brass (−41) — widened.
- A timbre per hand: when both hands play notes the sound sheet shows two columns (left / right); with one playing hand one list. Each hand's
  notes carry its timbre (`gestures.js setLightInstOf`); the live solo timbre follows the playing hand (the right one when both). A bass takes the
  hand an octave lower (a hand whose octave the person moved keeps it). Kept per hand on this device (an older single choice: both hands).
- Row «LIGHT timbres»: 14 to pick, the six installed, every name in 8 languages, one list / two columns, per hand left brass 35 / right organ 1
  (CONTROL: without the door both carry 1), the bass octave. C0 data row: eight built-in solo timbres, Full's default first.
- Checks: static PASSED; probe-data PASS 109/0; `--app light` 11 rows PASS, CSP, network, storage PASS; smoke Light ok; licences PASS.
- To hear: every timbre on a phone (levels by ear), the first note of the guitar once in the first measuring run came out near silent (not seen again).

# LIGHT-12 (LIGHT track, 2026-11-28): the latency lab
Tree hashes before and after: core a4dd71426b6a4c32 · apps/full 0148bb454440c3e3 · apps/night 30d8f7b3c797de9e · apps/light 1cb1d4a1978611a1 (unchanged; tools only).
- The founder: a small lab, independent of the app, with the simplest, lightest sound path, to learn how far the delay from a hand gesture to
  the sound can be cut on this computer; if it comes out about as long as in Handsong, the limit is the computer, not the app.
- `tools/lab/latency/index.html` + `lab.js`: camera 320×240 at 60 fps (or 640×480 / 30, by the address), each new frame
  (requestVideoFrameCallback) straight into ONE MediaPipe hand model (our own copy, `core/handdet.js mpFilesOf('own')`) on the video element —
  no snapshot, worker or search schedule; GPU or CPU; numHands 2 (clap) or 1 (strike). A gesture starts a prepared 4 ms chirp straight into the
  speakers (no effects, no limiter); the context at latencyHint 0 or «interactive» (Handsong's).
- The measure (`analyse.js`, pure): the microphone (same audio clock, echo cancelling, noise suppression and gain control off; `tap-worklet.js`;
  the last 4 s in memory, never sent or kept) hears the real clap and then the click; the click is found by normalised correlation AND loudness over
  the floor (noise alone reaches a likeness ≈ 0.3), the clap as the loudest burst in the 800 ms before it, at its first strong sample. Shown per
  measurement: total, the frame camera → page (captureTime), recognition, sound to the speaker (baseLatency + outputLatency), the rest (half a
  frame on average, exposure and transfer inside the camera, the driver). «Sound check» plays the click alone. «Copy results» gives a text.
- Gestures: clap fires once when the palm centres come within 0.9 hand sizes, or when one of two hands closer than 2.5 vanishes (MediaPipe often
  loses a hand at contact — the founder's worry); armed again past 2.0. Strike: the hand's lowest point within 3 % of the frame of its rest place
  (measured once by «Hand at the strike place»), armed again 12 % above it.
- Check `node tools/lab/latency/check.mjs` (`--pure`: node only): 11 measurement and gesture checks with controls (no click, loud noise without a
  click, no clap → refused; the click 10 ms later → +10 ms; a lost hand far away does not fire) and the page in a fresh headless Chrome with the
  fake camera and microphone (ready, frames recognised, microphone blocks, a forced gesture gives a row; no console error, CSP violation or
  request off our server). PASS 15. Headless numbers mean nothing (fake camera, no speakers): the founder's laptop decides.
- Not done: the same measure inside Light (a clap under `?lab` played through Light's own sound path) — after the first numbers.
- LIGHT-12b (same day, after the founder's first run: 22 claps, 17 unmeasured, the others 737–800 ms): the 4 ms click was too weak on the laptop
  speakers (likeness 0.12–0.38) and the «800.0 ms» rows were the window's edge, not a clap. Now a 20 ms chirp 1–5 kHz at 0.95 (noise alone: likeness
  0.12), the click searched over 600 ms, a clap cut by the window's start refused («edge»); new checks: a slow microphone (round trip 250 ms, the
  clap inside the click's span) still reads 137 ms; CONTROL the edge refused. The page shows the camera's own frame rate beside the recognised one;
  the copied text carries the sound check and, per miss, likeness, loudness and round trip. `[lab-check] PASS — 17 checks`.
  Already seen in that run: recognition with two hands 78–114 ms per frame (35 ms with none), the camera at 320×240 gives at most 30 fps (asked 60),
  sound out 51 ms (Chrome reports base 10 + output 41).
- LIGHT-12c (the founder's second run, speakers on: 19 of 19 measured, median 521 ms; camera→page 20, recognition 79–114, sound out 52, the rest
  ≈ 350 ms that the page cannot time): a camera-only test, «flash» — the screen flips black/white at random 0.6–0.85 s, the camera looks at it
  (turned to it, through a mirror, or a white sheet of paper lit by the screen; the needed brightness difference 6 of 255), each flip's time to the first frame past the middle brightness (16×12 average) = screen → frame in the page
  (with the screen's own output, 20–50 ms), also split at the browser's captureTime; no hand model in that mode. Per measured clap the copy now
  carries the click → microphone round trip. `[lab-check] PASS — 18 checks` (+ the flash test runs: flips, brightness read; the fake camera sees
  no screen, so nothing is caught there — the real camera decides).
- LIGHT-12d (the founder's flash run with a white sheet: screen → frame in the page median 84 ms of 27, 67…116; to the browser's «captured» mark
  80 ms): the camera is NOT the missing ≈ 350 ms. Added «клавиша» — audio only: a firm Space press makes the key's own sound and plays the click
  at once (keydown); key sound → click = the real sound path (+ a little keyboard). With the clap numbers it splits the rest into sound vs the
  hand model's lag in a fast clap. `[lab-check] PASS — 19 checks`.
- LIGHT-12e (the founder's key run: 24 measured; the clean presses 71–87 ms, median ≈ 76; the click → microphone loop 98 ms; outliers 690–790 ms
  came with fast pressing — the previous press was the loudest sound in the 800 ms window, and presses during the 0.7 s analysis were dropped):
  the gesture is searched only after the previous click heard (row: an earlier, louder gesture 300 ms before reads 137, CONTROL from the window
  start 437); a gesture during the analysis now says «too often» in words. Results so far on the founder's laptop: sound ≈ 55–65 ms real (key →
  click 76 incl. the keyboard; Chrome's 52 holds), camera 84 ms screen → page (incl. the screen), recognition 35–45 ms (no / one hand) and
  79–114 (two) — a floor ≈ 200 ms; the clap's 521 ms ⇒ ≈ 300 ms is the hand model reacting late to two hands meeting (overlap), not the camera
  or the sound. `[lab-check] PASS — 20 checks`.
- LIGHT-12f (the founder: «loudly join two fingers, as in our app — the result we need»): «щипок» — one hand, numHands 1, Handsong's own pinch
  law (core/gestures/features.js: thumb tip → the nearest finger tip over wrist → index base, raw coordinates; in below `PINCH_ON` 0.20, out above
  `PINCH_OFF` 0.25, imported from core/config.js), fires on the in edge; the fingers' audible tap is the gesture's sound. Row: Handsong's law,
  in-edge only (CONTROL 0.22–0.24 holds). `[lab-check] PASS — 21 checks`.
- LIGHT-12g (the founder's pinch run: the fingers' soft touch not heard; the «loop» column read 218–252 ms against the known 98 — the click's echo
  was taken for the click and the click for the gesture): the sound check runs by itself at the start (three clicks; heard ≥ 2 of 3 within 10 ms
  ⇒ the click → microphone time R.rt), and every measurement then looks for the click only within ±15 ms of it (row: a louder echo 120 ms later —
  137 ms with the round trip, CONTROL 257 without). The pinch hint asks for a nail-on-nail tick. `[lab-check] PASS — 23 checks`.
- LIGHT-12h (the founder's pinch run, nail tick: 32 of 33 measured, median 99 ms, 22…169; the start check heard 3 of 3 but one at ≈ 232 ms — the
  click arrives twice on that laptop, a second copy ≈ 120–170 ms later): the sound check takes the earliest arrival two of three agree on within
  10 ms. Reading: Handsong's pinch fires at thumb–finger 0.20 of the palm (≈ 1.5–2 cm before the nails meet), so «contact → sound» = the path
  (camera ≈ 60, recognition ≈ 41, sound ≈ 55, a frame's wait) MINUS the time the fingers take over the last centimetres — hence 22–169 by speed,
  median ≈ 100 ms on this laptop with the shortest path. `[lab-check] PASS — 23 checks`.
- LIGHT-12i (the founder: «let's try» the same measure in Light): `?probe&lab` on Light's page loads `tools/probes/light/lab.js` (the probe facade
  imports it only with `lab`; production has no probes): a panel (start / sound check / reset / copy); each time Light's note adapter starts a note
  (`lightNoteTapSet`, the call the hands make) the lab's click starts in Light's own context (`AC`, the same render quantum and output as the note);
  the microphone hears the nail tick and the click. The pure measure and the microphone tap moved to `tools/probes/light/lab-analyse.js` and
  `lab-tap-worklet.js` (the static check's boundary: a probe suite imports only core, its app and its own folder); the lab page imports them
  from there. With the click's place known (±15 ms) a likeness 0.15 is enough (Light's own note sounds with it) and the floor is measured before
  the click (rows: a note as loud as the click → 137 ms; CONTROLS the note alone and no click → refused). Core: `core/engine/surface.js` lists
  the lab's `AC` (data for the static check only, as LIGHT-11). Checks: static PASSED; probe-data PASS 109/0; the lab check PASS 26; Light under
  the runner with the eval `tools/.out/light12/lab-in-light.eval.js`: the panel, the microphone, the start check and a row from a Light note —
  pass, CSP, network and storage PASS. Trees: core 18865efad8ade039 (surface data) · full 0148bb454440c3e3 · night 30d8f7b3c797de9e · light 1cb1d4a1978611a1 (unchanged).
- LIGHT-12 result (the founder, 2026-11-28, same laptop, nail-tick pinch, both with the start check held — click → microphone 106 ms in both):
  the lab's shortest path 114 ms median from contact to sound (22 of 22, 50…149); Light 138 ms (19 of 20, 93…217). So ≈ 114 ms is this laptop's
  floor (camera ≈ 60, recognition 41 at 320×240, sound ≈ 55, the frame wait, minus the pinch firing ≈ 1.5–2 cm early); Light adds ≈ 25 ms median and
  a longer tail. Candidates for Light's part: the camera at 640×480 (lab 320×240), the snapshot + worker hop before recognition, the full-screen
  drawing on the same GPU. The report now names Light's camera (core/vision.js `video`).
- LIGHT-12 saved for later: the results and how to continue → `docs/light/LATENCY.md` (the founder: stop here, keep the numbers to refer to).

# LIGHT-13 (LIGHT track, 2026-11-28): rings at every sounding finger, four pads, wider pinch, a stronger reverb
Tree hashes before: core 18865efad8ade039 · full 0148bb454440c3e3 · night 30d8f7b3c797de9e · light 1cb1d4a1978611a1; after: core 5485fc132477fc57 (`core/engine/surface.js` data only) · full · night unchanged · light 6d59f9e256af02a6.
- The founder (chat): (2) Full's two rings where the thumb meets the sounding finger, but at EVERY sounding finger (Full keeps them at the first);
  (4) pads — they enter slowly, the delay matters little; (5) a little more distance for a pinch — one of four fingers often ends too far;
  (6) the reverb by the playing hand's depth is not strong enough even at the farthest. (1) which scales to drop and (3) more sound pictures —
  proposals sent, waiting.
- Rings (`draw.js rings`): a ring 16+6·vol px and an outer one 26+8·vol at 25 %, amber, at the midpoint thumb ↔ each sounding finger (the theremin:
  its pinch point); only the playing hand. In the clip too (it composes the canvas).
- Pads: group «Pads» (8 languages) — warm pad +2 dB (moved from «More»), glass pad +1, breathing pad −2, pad −3.5 (built-ins added to the profile;
  levels by the sustained sound 0.8–1.8 s against SuperSaw, `tools/.out/light12/pads-levels.eval.js`: −31.1/−32.3, warm −29.4 with its trim, pad −26,
  glass −30.2, breathing −27.6). 17 timbres.
- Pinch (`gestures.js LIGHT_PINCH`): Light's own distances — in below 0.25 / 0.25 / 0.27 / 0.29 (index … little), out above +0.06 (core: 0.20 / 0.25);
  core's law otherwise. Side effect: the pinch fires a little earlier (LATENCY.md).
- Reverb: the profile's tail 0.7 → 0.85 (≈ 1.8 → 2.7 s), tone fixed at 0.79 (≈ 7 kHz; was the 5 kHz default); the depth reaches the full mix at
  0.65 of the travel (`DEPTH_REACH`; the mix cap 0.85 is core's — unchanged).
- Probe switch `setLightCoreLaws(true)`: core's pinch distances and the whole depth travel — row «LIGHT hands = core hands» compares the machines
  with it (235 lines, 108 note calls equal). New row «LIGHT rings, pinch distances, reverb reach»: ring 0.26 + little 0.28 sound in Light, none with
  core's distances (CONTROL); three sounding fingers 6 rings, one 2, an effects-hand pinch 0 (CONTROL); reach and tail values. Rows updated: «LIGHT
  timbres» 17 / 34; C0 data row eleven built-in solo timbres.
- Checks (iteration mode): static PASSED; probe-data PASS 109/0; rows start, bars, hands = core, timbres, per hand, rings — all pass. The runner's
  network control («a worker asking an unlisted host») came out NOT CAUGHT in three Light runs today (CSP and storage PASS) — also in a run with no
  app change (the pads' levels): suspected Light's service worker (LIGHT-10; registered after Play, claims the page, has a fetch handler) taking the
  control worker's request out of the runner's sight. Not fixed here — reported.
- LIGHT-13b (the founder's answers): the reverb's full strength only at the full depth again (`DEPTH_REACH` removed; the longer, brighter tail
  stays — «the reverb is enough now»). Scales: 19 — the twelve dropped (both octatonics, Messiaen 3, enigmatic, Prometheus, Egyptian, Hungarian and
  Scriabin and Lydian pentatonics, Dorian and Mixolydian hexatonics, major blues); harmonic and melodic major kept. They came from Full's «Familiar»
  section and stay in core's data and in Full (C0 data row now proves it; Light's six-language names keep them, `LIGHT_MODE_IDS` offers 19). Pads:
  «the tail after the fingers part is far too long» — Light's own copies of core's three slow pads (the very recipes) with releases 0.6 / 0.6 / 0.7 s
  (`light/pad-warm`, `light/pad-glass`, `light/pad-breath`; core's records keep 2.5–2.8 s, Full unchanged); the profile's built-ins: the pad in, the
  warm pad out (eight). Pictures (cheap — two arcs a ring a frame): the outer ring grows and pales with the hand's reverb (view field `rev`), and
  released rings melt over 500 ms (`RING_FADE_MS`). Row «LIGHT rings, pinch, pads, scales»: the pose's own ratios checked against the window, then
  touching (view field `touch`: a finger can touch without a note — k < 4 leaves the little finger idle); the melt (6 arcs after 100 ms, 0 after
  600); the outer ring 30.8 → 48.8 px with full reverb; Light's pads ≤ 0.7 s, CONTROL core's still 2.5 / 2.5 / 2.8; 19 scales. Checks: static PASSED;
  probe-data PASS 109/0; rows start, controls, hands = core, timbres, per hand, texts, rings — pass; CSP, network (the control caught this time),
  storage PASS. Trees: core 5485fc132477fc57 (surface data, as LIGHT-13) · full · night unchanged · light 7cd15bdf14866679.

# LIGHT-14 (LIGHT track, 2026-11-28): code review — draw only when something is new, the REV bar's glow, leftovers removed
Trees before: core 5485fc132477fc57 · full 0148bb454440c3e3 · night 30d8f7b3c797de9e · light 7cd15bdf14866679. After: core, full, night unchanged · light 37ffcbe4a98225c3.
- The founder asked for a review of Light's code (how universal, optimised, anything extra). Verdict: in good shape — clean boundaries (core only,
  no Full code), one job per file, no unused CSS. Found: one bug, some leftovers, one real saving.
- Draw on change (`boot.js` loop): the canvas was redrawn at every screen frame (60/s) though the picture changes only with a processed camera
  frame (≈ 25/s here; rule #8). Now drawn only when `dirty` (a processed frame, a resize — a resize clears the canvas), the field's inputs change
  (scale, key, tonic cents, field, hand functions, language, camera side, register, canvas size), rings still melt (`draw.js lightDrawAnimating`),
  or no processed frame yet (the live video). A faster camera draws more often by itself; bars, controls, clip run every screen frame as before.
  Latency not re-measured (the founder's choice). Probe control `lightDrawAlwaysDbg(true)` = the old way; `lightBootDbg` gives `ticks`, `draws`.
- Bug: `shell.js` — the main REV bar's `act` toggle sat inside the comment of the line above, so its glow never lit; restored on its own line.
- Leftovers: the four keys `light.how.play/vol/fx/menu` (× 8 languages, from before the cards) removed (91 keys now); stale comments (timbre
  count, boot.js import comments); `gestures.js` depth loop checks an empty entry before reading it.
- Not done (the founder): the field cached as a picture (small gain after this); fullscreen / sw / update moved to core.
- Row «LIGHT rings, pinch, pads, scales» part (4): over 1.2 s of the running page draws ≤ processed frames + 2 and ≥ 1 while frames come
  (measured 24 draws / 63 screen frames / 24 camera frames); CONTROL the old way draws every screen frame exactly (33 of 33).
- Checks: static PASSED; probe-data PASS 109/0 (NAME-INDEX regenerated); rows start, bars, hands = core, texts, rings — pass, twice; CSP, network,
  storage PASS. Fix rounds: 0.

# LIGHT-15 (LIGHT track, 2026-11-28): the hold follows the hand for new fingers
Trees before: core 5485fc132477fc57 · full 0148bb454440c3e3 · night 30d8f7b3c797de9e · light 37ffcbe4a98225c3. After: core, full, night unchanged · light d29f700b2aaf7372.
- The founder: in «hold», one finger held in one rectangle, the hand moved to another, a second finger still took a note of the FIRST rectangle
  (both fields: 4 notes a rectangle and one note a row). Cause: `gestures.js` froze the hand's place (degree, slot) at the first frame of the
  pinch, and new fingers read their note from that place.
- Now (poly hold, Light's laws): the place follows the hand every frame as in «note»; each finger keeps the note it took when it pinched
  (`S.fing`, already kept in hold); a finger let go and pinched again takes the note under the hand then. Lead mode (one note) and core's laws
  (`setLightCoreLaws(true)`, the «hands = core» row) keep core's frozen hold.
- Row «LIGHT rings, pinch, pads, scales» part (5): index held low, the hand moved up, middle pinched — in the rect field the held note stays
  (rect 2 → 2), the new finger in rect 5; rows: 1 → 1, new row 4. CONTROL core's frozen hold gives the first place again (2; 1).
- Checks: static PASSED; probe-data PASS 109/0; rows «hands = core» and «rings, pinch, pads, scales» pass; CSP, network, storage PASS. Fix rounds: 0.

# LIGHT-16 (LIGHT track, 2026-11-28): the way back to handsong.app
Trees before: core 5485fc132477fc57 · full 0148bb454440c3e3 · night 30d8f7b3c797de9e · light d29f700b2aaf7372. After: core, full, night unchanged · light c148c9f62a7f31e4.
- The start card's foot gains a link «handsong.app» (new tab, `rel=noopener`; register entry site-own-origin, no new host, nothing fetched) beside
  «Write to us»; the foot wraps on a narrow card (`flex-wrap`). The domain is the same word in every language (no new text key).
- Measured in the runner (start card shown by the eval): default card all three in one row inside it; at 300 px the link wraps to a second row.
- With SITE-5 (the site's top button to Light, its numbers 17 / 19) and the index / CLAUDE.md lines on the four addresses.

# LIGHT-17 (LIGHT track, 2026-11-29, stage 1): Light played by hands, recorded by its own clip button
Trees: core 5485fc132477fc57 · full 0148bb454440c3e3 · night 30d8f7b3c797de9e · light c148c9f62a7f31e4 — all unchanged (a dev tool only).
- The founder: videos where the music is really played with Light's hands and features (hold, theremin, one note a row, four a rectangle,
  effects, volume, reverb), beautiful first; both formats.
- `tools/perform/hand.js` (a natural hand: 21 points around the pinch point, fingers bending to the thumb), `live.js` (in Light's page: reads
  Light's own field — slots, bands, the theremin's law —, plans each hand's path, pinches, volume (the hand's horizontal by Light's volX law), reverb
  (the hand's size by Light's depth law, the hand setup's law when kept), the effects hand's travel; checks its pinches against LIGHT_PINCH;
  logs Light's note calls through its tap and compares them with the score), `perform.mjs` (own server, fake camera with a dark ground, Play,
  MediaPipe's detectForVideo replaced in this page only, Light's clip button, the download, sound per second).
- Found by measuring: 1080p recording starves the camera frames on this laptop (13 fps, notes up to 0.47 s late); 720p keeps 42–52 fps and
  every note within +56 ms. A kept hand setup (near 0.2 / 0.15) keeps the hands a natural size. ⚠ Light defect found: calib.js applies a kept
  setup at page load under the key of 'facing:user' while it is saved under the camera's name — after a reload the setup is not used until a
  camera flip. Not fixed (outside the slice); the tool re-reads it after Play (lightCalCamera, as after a flip).
- «Canon in D» (Pachelbel, public domain): land + port, 67/67 notes on pitch and time (+36 / +56 ms max), sound peak −13.5 dBFS.
- Checks: static PASSED, probe-data PASS 109/0. Not run: browser suites (no app changed).

# LIGHT-18 (LIGHT track, 2026-11-29): the kept hand setup after a reload; the camera button both ways
Trees: light c148c9f62a7f31e4 -> 5a7fde58023f6803; core 5485fc132477fc57, full 0148bb454440c3e3, night 30d8f7b3c797de9e unchanged.
- The founder: «давай исправим найденную тобой ошибку» + «если переключить один раз камеру на телефоне с фронтальной на другую, то ещё одно
  нажатие кнопки не возвращает обратно фронтальную камеру».
- (1) `apps/light/main.js`: `onLightStart(lightCalCamera)` — calib.js reads the kept setup at page load, when the camera's name is unknown (key
  of 'facing:user'), while it is saved under the camera's name; now it is read again once the camera is open. Proved by tools/perform: a page
  reloaded with a kept setup drives the reverb exactly as planned (L 0.20/0.20) with the tool's old workaround removed.
- (2) `apps/light/controls.js flipCamera`: like Full's toggle, the side is written after a successful open (the opened track's facingMode when
  it reports one, else the side asked for; the same side as before → the «one camera» tip). Before, camFacing was never written: the second tap
  asked for 'environment' again and the back camera's picture stayed mirrored. `lightCamFlipDbg` (probe only).
- Row «LIGHT controls and menus» part: front → back (not mirrored) → front (mirrored) through the button's own action; fails on the old code
  (the side stays 'user'). Checks: static PASSED; NAME-INDEX regenerated; rows «LIGHT controls and menus» and «LIGHT hand setup» PASS (CSP,
  network, storage PASS).

# LIGHT-17 stage 2 (LIGHT track, 2026-11-29): the house rules, the bass for phones, three new clips
Trees: as LIGHT-18 (the tool changes no app file).
- The founder: the bass too quiet (phones!), the strings' tail blurred the quick variation, use volume and reverb for dynamics, write the rules
  down so every clip is made the same way. → `docs/light/VIDEOS.md` (look, formats, music and rights, phone loudness, tails, how the hands
  play, making a clip, the piece format, limits, clips made, ideas) + a memory pointer to it.
- Measured (tools/perform «as a phone hears it»: two high-pass stages at 280 Hz): Round bass at D2 −56 dB on a phone (−30 plain); every
  timbre's phone loudness and tail (table in VIDEOS.md §4); pads starve this laptop's camera frames while recording.
- Tool: timbre/field/effect changes between phrases (`events`), effects before the clip (`setup.fx`; Light starts at delay 25 %, vibrato
  0.2), a silent sound check (a timbre's voices built before the clip), the free finger chosen in hold, short glides for short theremin
  notes, the pinching TIP placed at the planned height (the theremin had played ~0.5 semitone sharp), takes (best kept), clips in
  tools/.out/videos/ and working files in tools/.out/perform/<piece>/, the sound per second plain and «phone».
- Clips (1280×720 + 720×1280, every note on pitch and within +60 ms): canon v2 (synth bass D3–D4, organ, delay 8 %; phone: bass alone −30 dB,
  together −24…−26) 67/67; grace (theremin + effects hand) 32/32; nocturne (hold, our own) 69/69; echoes (one note a row, our own) 48/48.
- Checks: static PASSED, probe-data PASS 109/0 (one round: the row «OLD NAME gone» caught a word in VIDEOS.md — replaced).

# LIGHT-33 (LIGHT track, 2026-12-16): Handsong Jam merged into Light — «Play along with music»
Tree hashes: core 5e0a0d4c327effbe → b2239dbb153fad5a (CORE-39: `core/engine/surface.js` only) · apps/light eb45619885105c52 → 0e63f269b74589a1 · apps/site 45640faf2f6bad29 → 53bf17104a332d00 · apps/jam 110fbb7af2db4b50 → archived · full 0148bb454440c3e3, night 01e48ab7b26a947a, space 2d3b7c3edba502a4 unchanged.
- The founder: «объединяй… ничего из обоих приложений исчезнуть не должно»; teal for the mode — yes; no transfer of Jam's old settings; song links must not suffer; space is separate.
- Light = Jam's versions of the shared files (Jam's were Light's plus the doors: clip, controls, draw, engine, learn, learnlaw, light.css, icons, boot with `profile.light`) + Jam's own files (listen, hear-worker, worklets/hear-tap-worklet, jam, help, jamtexts, pure/{hear,help,beat,fft}). Light kept its sw/update/manifest/icons/og/data/songs.
- New `jamdoor.js` (the door: button, start card, `?jam`, `jam.` hostname; lazy `import('./jam.js')`, wired once). `jam.js` imports its texts, opens the card only when asked (`jamOpen`, `jamAskSoon`), the pill only while listening. `clip.js` no longer imports listen.js (`clipListenSet` from jam.js; without it no tab and nothing to duck — the same behaviour).
- Texts: `light.jam` (8 languages), the privacy line names the heard sound; jamtexts.js: Light's title/tag/privacy and the «Handsong Jam» install overrides removed; 112 «Jam» → «Handsong» inside strings; `index.html` fallbacks.
- Tools: build (no jam), probe-browser (no `--app jam`), smoke-paths (jam targets, `--jam` retired), probe-data (`profile.jam` RETIRED), check-static (Jam's NET/storage/CSP/reach entries out; LIGHT-33 item: Light's start never reaches the listening, with its CONTROL), licences (apps/jam files, jam icons and share picture out), jam-hear-check / jam-load / jam-snap / site-jam-shots on `apps/light/?jam`.
- Probes: `tools/probes/light/door.js` new row «LIGHT door to the listening» (second; nothing loaded before asked — jam.js not among the requests; CONTROL: the same measure true after the tap; button, start card, address test, card, «Not now», a song with the listening loaded: exact setup, nothing listens); «JAM listening» loads with the listening; the learn row loads it before Part 3; songs.js exports `songKeep`/`songRestore`.
- Moved to `archive/jam-app-before-LIGHT-33/`: apps/jam (49 files, moved one by one — the folder was held open), tools/probes/jam*, tools/jam-icons.mjs, the site's jam page, card pictures and sources.
- Checks: static PASSED (one round: clip.js reached listen.js statically — fixed); name-index; data PASS — 120 checks, 0 differences; Light suite PASS — 18 rows, 0 failed (door, songs, lesson, JAM listening 16.7 s); a page check without probes (`tools/.out/light33/plain.mjs`): `?song=ode` → major on D, kalimba, no listening module requested, button EN/RU, the tap loads jam.js and opens the card — PASS laptop and phone; `jam-snap` (the whole Jam flow on `?jam`, real fake microphone) PASS; Full `--quick` PASS (CORE-39); site-check PASS. Night suite: rows 1–68 of 84 PASS, the 30-min limit before 69–84 (Night unchanged). `smoke-paths --build`: every Light target PASS (repo, built, production, preview, offline); one Space sub-folder image request aborted (Space unchanged).
- Not done by me: the jam Vercel project's settings (`HANDSONG_APP=light`, branch `light-release`) — the CLI token had expired and its renewal was refused to me.
