# HANDOFF — LIGHT track (shown name «Handsong», code id `light`, `apps/light/`)

The simplest Handsong: camera picture + note field, solo only, 12-note equal temperament, fixed effect fingers, controls that appear when
the hands leave, clips with the camera picture in MP4. Code id `light`; address later https://play.handsong.app. Separate from Night (no
shared UI); built on `core/` like Full and Night. ⛳ Full and Night must not change (the founder): every core need is an opt-in CORE run
with both apps' full checks.

Read: `docs/light/PLAN.md` (decisions, where each part comes from, core changes, steps, open questions), `docs/light/WORK-LOG.md`.

**Clips for social media (a batch of videos, song links, the «Songs» page, the publish): `docs/light/VIDEOS.md` §7 — the whole procedure, step by step.**

## State
- `LIGHT-0` (2026-11-27): the plan written; docs only, no code. Next: `LIGHT-1` — drawings of the play screen and the controls; the
  founder picks. Decided: scales = Full's «Familiar» section (31, all `edo12`); timbre = `solo.supersaw` only. Name: «Handsong» at play.handsong.app (Full
  becomes «Handsong Studio» at its release). Open: the controls' design.
- `LIGHT-1` (2026-11-27): drawings `tools/.out/light-ui/index.html` (working file); the founder chose variant B and the look; decisions in
  `PLAN.md` «Decided at LIGHT-1» (two sliders, Night's hand setup, vertical bars following the hands, 3-letter labels, the brand emblem
  with an amber centre). Next: `LIGHT-2` — the skeleton.
- `LIGHT-2` (2026-11-27): the skeleton — `apps/light/` opens in its profile (`profile.light`: the 31 «Familiar» modes, minor pentatonic first, SuperSaw,
  key A, the solo chain as data: Volume on the playing hand's horizontal, reverb on its depth, DLY / VIB / TRM / BRT on the effects hand's four
  fingers); Light's start card (emblem, wordmark, Play, privacy line; 8 languages for its own strings); the play screen is still Full's field and
  bars (Light's own controls, bars and note labels mid-band: LIGHT-3/4). Core: CORE-30 (a profile's chain as data). Tools learn `light`: the
  runner `--app light` (`P.light`), the static check, the licence register, the path check. Not yet: `tools/build.mjs` (LIGHT-7), Light's own
  icons (amber centre; it carries Full's for now), the core's start messages in the six added languages (English for now).
- `LIGHT-3a` (2026-11-27): **Light on its own** (option B): its own start, frame loop, drawing (names mid-band), hands (core's gesture
  machine cut to solo + effects hand; row «LIGHT hands = core hands»: 108 note calls equal to core's on the same synthetic hands) and note adapter (no
  recorder); the page holds only Light's elements; no shared legacy UI or its styles. Proved: static check (17) and row «LIGHT on its own» (no Full or
  Night file loaded; 67 app scripts and sheets). Bars as in Night, one per finger (DLY VIB TRM BRT, REV), shown only while used; one axis per effect
  proved. Start page: «How to play» card (privacy line inside). Next: `LIGHT-3b` — the controls when the hands leave (variant B) and their menus.
- `LIGHT-3b` (2026-11-27): the reverb fixed (the depth drove the reverb's TAIL with the mix at 25 %: now it drives the MIX 0…85 %, the tail fixed
  ≈ 1.8 s — `data/light.json`); the controls when the hands leave (variant B: key + A4 on top, the scale under it; sound, hands, camera flip,
  sensitivity) and their sheets (12 keys + A4 432/440/442 ±1 Hz; the 31 moods by group; the timbres; each hand's function and octaves «A2 – A5» with
  arrows, the field 4 / 1 notes; hand travel and effects sliders); the choices kept on this device. Next: `LIGHT-4` — Night's hand setup (the nearest
  point; the travel slider then works on the calibrated law), then `LIGHT-5` the clip.
- `LIGHT-3c` (2026-11-27): the hands as points (fingertips larger, every sounding finger lit), the names back at the left edge, the four buttons in one frame.
- `LIGHT-4` (2026-11-27): the hand setup as in Night (`apps/light/calib.js` on core's PURE laws `core/pure/handcal.js` — the routine with farHold,
  `calDepth`/`calFilter`/`calHold`; not `core/handcal.js`, which imports the recorder): offered once after the first start, «Set up again» in the
  sensitivity sheet, kept per camera on this device (numbers only); while it runs the hands play nothing; the travel slider acts on the calibrated law.
  Next: `LIGHT-5` — the clip (Full's recording made MP4 where the browser can; Night's button, countdown and card).
- `LIGHT-5` (2026-11-27): the clip (`apps/light/clip.js`): recorded the way Full records (the canvas at 0 fps with one requested frame per drawn frame,
  ≤ 30 fps; the heard sound through `createRecordingTap`) but MP4 first (H.264 + AAC; WebM only where MP4 is not offered) — Light's own module, not
  `core/clip.js` (Full's; no core change); the camera picture is in the clip (the founder); Night's interface (the button top right, 3-2-1 without
  words, the seconds and the minute ring, the card playing with its own sound while the live sound is silent, Share, saved to Downloads — iPhone:
  Save to Photos —, leaving the page stops and keeps it, the one-time hint). The bars and controls (DOM) are not in the clip. Next: `LIGHT-6` —
  the mode names in 8 languages, the core's start messages, Light's own icons; checks on the Poco and an iPhone; then `LIGHT-7` publish.
- `LIGHT-5b/6` (2026-11-27): the bars painted into the clip; the teaching cards; the emblem's flare on Play; LIGHT-6 begun: the mode and group names
  in the six added languages (`modenames.js`, kept in the app: the shared records would change Night), the start messages in all eight on Light's page
  (English and Russian now say «Play»), Light's own icons (`tools/light-icons.mjs`, amber centre). Left of LIGHT-6: the founder's checks on the Poco
  and an iPhone; a native reader for the Georgian terms. Then `LIGHT-7` — the build (`tools/build.mjs` learns light) and play.handsong.app.
- `LIGHT-7` (2026-11-27): published. `tools/build.mjs` learns light (production pruned to what Light loads); play.handsong.app serves Light's
  production from `light-release` (checked: Light's page, `core/recorder.js` 404).
- `LIGHT-8` (2026-11-27): full screen as in Night (`fullscreen.js`, Light's own copy): asked in the Play tap, never while the camera prompt may come;
  a corner toggle top left, shown and hidden with the controls; none on iPhone Safari or in the home-screen app.
- `LIGHT-9` (2026-11-27): the bottom band on Android fixed (the canvas was 100vh); the language picker on the start card; the hand-setup offer
  after a minute of playing; the iPhone home-screen card; «handsong.app» in the clip; «Write to us». Next: `LIGHT-10` — offline (precache after
  the start, a new-version notice as in Night); then the timbres (the founder's choice), the phone checks, the site card.
- `LIGHT-9b/9c`: full screen turns freely; the corner button stays; one icon both ways; the language pill fits.
- `LIGHT-10` (2026-11-27): offline — Light's own precache worker, registered after Play; «a new version is ready». Next: the timbres (the founder
  chooses from the proposal), the phone checks (Poco, iPhone), the site card; later the Android app (a Trusted Web Activity).
- `LIGHT-11` (2026-11-28): fourteen timbres in six groups (eight built-in, six Light's own session records: soft lead, brass, strings, three basses),
  a timbre per hand (two columns when both hands play), levels measured. Next: the founder listens; the latency lab (the founder's new task).
- `LIGHT-12` (2026-11-28): the latency lab — a development page `tools/lab/latency/` (no app changed): the shortest path camera → one MediaPipe
  model on each new frame → a click straight to the speakers; the microphone hears the real clap and the click, the time between them = gesture to
  sound. Gestures: clap (palms meet, or a hand lost beside the other) or a palm strike. Check `node tools/lab/latency/check.mjs`. Next: the founder
  measures (Live Server `/tools/lab/latency/`); then the same measure in Light under `?lab` to compare.
  Measured (12b–12h): camera 84 ms screen→page, sound ≈ 55–65, recognition 41 (one hand); a nail-tick pinch → click ≈ 100 ms median (the pinch fires
  ≈ 1.5–2 cm before contact). 12i: Light's own panel `apps/light/?probe&lab`: Light 138 ms vs the lab's 114 — mostly the computer; all in `LATENCY.md`.
- `LIGHT-13/13b` (2026-11-28): rings at every sounding finger (the outer one grows with the reverb, released rings melt in 0.5 s), four pads with short
  tails (17 timbres), wider pinch distances (0.25–0.29), a longer brighter reverb tail (full only at the full depth), 19 scales (twelve dropped —
  they stay in Full). Open: the runner's network control sometimes missed in Light runs (suspected Light's service worker).
- `LIGHT-14` (2026-11-28): code review of Light → the canvas is drawn only when something is new (a processed camera frame, melting rings, a
  resize, a field change; the video every frame before the first one): on the runner 24 draws in 63 screen frames instead of 63. The main REV bar's
  glow lights again (its line had slipped into a comment); four unused «How to play» texts removed; stale comments fixed. Kept as it is (the
  founder): the field is not cached; fullscreen / sw / update stay Light's own copies.
- `LIGHT-15` (2026-11-28): hold with several fingers — a finger pinched after the hand moved takes the note of the hand's NEW rectangle
  (or row); the held fingers keep theirs (was: every new finger took the first rectangle). Lead mode and core's comparison keep the frozen hold.
- `LIGHT-16` (2026-11-28): the start card links back to handsong.app. With SITE-5: new visitors go to Light first (the site's top «Play now»
  button and first card); handsong.app is the shop window for all four; the demo stays as it is.
- `LIGHT-17` (2026-11-29): videos of Light played by hands — the house rules and the how-to: `docs/light/VIDEOS.md` (look, formats, music,
  phone loudness, tails, takes); tool `tools/perform/` (Light unchanged). Clips: canon (v2: synth bass audible on phones, organ), grace (theremin +
  effects hand), nocturne (hold, our own), echoes (one note a row, our own), each 1280×720 + 720×1280 in `tools/.out/videos/`. Next: the
  founder chooses the next pieces (list in the report: December pieces first).
- `LIGHT-18` (2026-11-29): two Light fixes. (1) A kept hand setup is applied once the camera is open (`main.js`: `onLightStart(lightCalCamera)`);
  before, it was read at page load under the key of 'facing:user' and never found after a reload (proved end to end by the video tool:
  reverb = plan with a kept setup, without its old workaround). (2) The camera button flips both ways (`controls.js flipCamera` writes the side
  after the open, the camera's own facingMode first; before, the side was never written: a second tap asked for the back camera again and the
  back picture stayed mirrored). Row «LIGHT controls and menus»: front → back → front with the mirroring.

- With CORE-31 / 31b (2026-11-29, published): Light turns on `audio.setFreshLevel(true)` (`timbres.js`) — a new note never starts at the last
  note's level and never hears a reused voice's old sound (the founder's «pop» and odd sounds in the Carol clip); row «LIGHT timbres» (6) checks it.
  CORE-32 (2026-11-30): `setStrikeRamp(true)` — the kalimba's doubled / lost notes and the guitar's / plucked bass's silent first note fixed; all 17
  sounds checked note by note. Open: the founder's phone check of two hands with different sounds.

- `LIGHT-19` (2026-11-30): song links — `play.handsong.app/?song=<id>` opens Light set up as that song's clip (`songs.js`: scale, key, A4 440,
  field, each hand's function, sound and octaves, the effects; applied once at the start after the kept choices, then the address loses ?song; a tip
  «Set up for «…»» in 8 languages). Row «LIGHT song links». tools/perform checks each entry against its clip and puts the link in the post.

- `LIGHT-20` (2026-11-30): core's park on in Light (`setLeanPath({ park:true })` in `timbres.js`, `leadParkTick()` each frame in `boot.js`, as Night):
  a continuous bank silent past its release leaves the graph and returns before its next note. Measured (tools/.out/perform/park-lab.mjs: six
  continuous sounds tried, then idle; 3 × each): CPU 64.6 / 66.6 / 67.5 % off → 51.1 / 52.7 / 52.5 % on (18 banks parked). Dense playing barely
  changes (few banks are silent). The 17-sound check unchanged. Row «LIGHT timbres» (8); (7) now counts decays against attacks (exact).

- `LIGHT-21` (2026-11-30): song links that survive change (the founder): `songs.js` format 1 — a song starts from `SONG_BASE` (fixed start values),
  `ALIASES` (song / sound / scale, chains, cycles refused), a gone sound falls back to its group and a gone scale to the song's fallback or Light's first,
  `PUBLISHED` ids never removed or reused, pure `validateSongs` (row «LIGHT song links» with CONTROLS: a cycle, a lost published id, a gone sound;
  an alias redirects, a gone strings sound falls back to strings). The start card names the song a link opens («Play «…» — everything is set up», 8
  languages). The site's «Songs» page is made from this file (SITE-11). Clips: an opening line and a closing card (English).

- `LIGHT-22` (2026-11-30): «Install Handsong» (the founder: install from the site, no stores): `install.js` — the start card's button uses the
  browser's install offer (Chrome / Edge, Android and computers) and, once accepted, saves Handsong whole at once with the progress on the start card
  (`update.js lightOfflineNow`: the worker registered now, storage kept, `sw.js` reports progress); on an iPhone the button shows the «Add to Home
  Screen» card alone; an installed Handsong opened for the first time saves itself at once. Checked on a build (tools/.out/perform/offline-e2e.mjs):
  264 files saved, «Ready», offline reload + Play works. Row «LIGHT install». The guide: «Install Handsong» per device.

- `LIGHT-23` (2026-11-30): note names spelled by music theory (the founder: «everything as real theory»): `spelling.js` (pure) — a 7-note scale uses each
  letter once from the tonic; the tonic's spelling with the fewest accidentals (D♭ major, C♯ minor; a tie → sharps); pentatonics / blues by the parent
  scale (A blues: A C D E♭ E G); whole-tone six consecutive letters; chromatic = the key's HARMONIC CHROMATIC scale (1 ♭2 2 ♭3 3 4 ♯4 5 ♭6 6 ♭7 7;
  a chord's own names go into chord captions). `names.js` applies it to the field (draw.js), the key menu and the octave ranges (controls.js), the
  posts (describe.js); core's labels untouched. Row «LIGHT note names»: 228 scale-key cases + known cases, CONTROL sharps-only caught. Clips made
  before stay as they are (the founder); new clips get the theory names.

- `LIGHT-24` (2026-11-30): three chord lessons (the founder: chords taken with one or two hands in hold, each captioned; English; three videos):
  `tools/perform/pieces/chords1–3.mjs` (+ `_chords.mjs`): Chromatic in C, 4 a band, both hands in hold, organ; 1 triads + I–vi–IV–V, 2 sevenths
  + ii–V–I, 3 sixths and ninths; each chord captioned (name · notes · formula) by the tool's new captions (`piece.captions`, card kind `cap`); one
  song link for all three (`piece.song`, songs.js `chords`, now PUBLISHED since the guide prints it). The augmented triad is left out: in this
  layout C, E and G♯/A♭ fall on the same finger. All six clips every note on time (chords2 re-recorded on an idle machine). On the guide (SITE-13).

- `LIGHT-25` (2026-11-30): (a) a band frame's side on the screen's top or bottom edge now goes off the canvas (draw.js; the lines between bands
  unchanged) — it was NOT the founder's thin light strip at the bottom of the installed app: the strip is there on the start screen too (a
  1-px grey row between the page and the black system bar, nothing of ours there) — most likely Chrome's divider above the navigation bar of an
  installed app (the founder: not in a Chrome tab, only installed) — Chrome's, not fixable by the page; LIGHT-26 hides it while playing. (b) A link preview for play.handsong.app (the founder: Telegram): description + Open Graph + twitter:card tags in index.html, the
  picture `icons/og.jpg` 1200 × 630 (`tools/site-images.mjs --only share`; register «light-share-picture»). Telegram keeps an old preview
  for a while; @WebpageBot refreshes it.

- `LIGHT-26` (2026-11-30): an installed Handsong on Android does as the site — full screen at Play and the corner full-screen button (before:
  both off when installed, LIGHT-8); hides the system bars and Chrome's line above them while playing. iPhone unchanged (no door). fullscreen.js.

- `LIGHT-27` (2026-11-30): the effects hand (the founder): its pinch draws the playing hand's two rings in the effect's bar colour (index blue,
  middle violet, ring green, little yellow), the outer ring growing with the effect's value, the finger dots lit in that colour (draw.js, gestures
  `amt`); the bars stand in the order the fingers are seen — the index bar on the side of the index knuckle (`across`; a left hand palm to the
  camera: DLY rightmost), set only without a pinch and past 2 % of the width (shell.js, `.light-bars.rev`). Rows «LIGHT rings…» (the old CONTROL
  «effects draw none» replaced: 2 rings, the index colour, grows 26 → 52 px; CONTROL playing rings stay amber) and «LIGHT bars» (+ order, CONTROLS).
  The guide's effects picture still shows the old bar order.

## Deploy (LIGHT-7; the founder sets the project up once, as for Night)
- Vercel → Add New Project → this repository; name `handsong-light`; Framework **Other**; Root Directory: the repository root (the shared
  `vercel.json` builds with `node tools/build.mjs` into `dist/`); Environment Variable **`HANDSONG_APP=light`** (Production and Preview).
- Settings → Environments → Production → **Branch Tracking `light-release`** (was Settings → Git; done 2026-11-27) (proposed, as Night's `night-release`): the founder publishes with
  `git push origin dev:light-release`; `dev` pushes give previews (with `?probe`).
- Settings → Domains: `play.handsong.app`. Cloudflare DNS (DNS only, grey cloud): `CNAME play` → the project's own target Vercel shows under
  «DNS Change Recommended» (`29aeda2c5b29ceeb.vercel-dns-017.com`; the generic `cname.vercel-dns.com` works but is flagged).
- First publish: a new branch on a commit Vercel already built (as a preview from `dev`) starts NO build — Deployments → «⋯» (top right) →
  Create Deployment → `light-release`. Later pushes to `light-release` with new commits build by themselves.
- The production tree is pruned to what Light loads (`tools/build.mjs`: the legacy UI, the recorder, songs, Night's code are not shipped).
