# HANDOFF — LIGHT track (shown name «Handsong», code id `light`, `apps/light/`)

The simplest Handsong: camera picture + note field, solo only, 12-note equal temperament, fixed effect fingers, controls that appear when
the hands leave, clips with the camera picture in MP4. Code id `light`; address later https://play.handsong.app. Separate from Night (no
shared UI); built on `core/` like Full and Night. ⛳ Full and Night must not change (the founder): every core need is an opt-in CORE run
with both apps' full checks. Since LIGHT-33 Light holds Jam's listening (loaded when asked).

Read: `docs/light/PLAN.md` (decisions, where each part comes from, core changes, steps, open questions), `docs/light/WORK-LOG.md`.

**Clips for social media (a batch of videos, song links, the «Songs» page, the publish): `docs/light/VIDEOS.md` §7 — the whole procedure, step by step.**

## State
- `LIGHT-0` … `LIGHT-6` (2026-11-27): the plan, the skeleton, Light on its own, the hand setup, the clip, the bars — records moved to `archive/HANDOFF-history.md` (2026-11-30).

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

- `LIGHT-28` (2026-11-30): the effects hand drives several effects at once (the founder): every finger touching the thumb is captured together
  (core's captureFx per finger, entries joined — gestures.js `captureFxSet`), captured again when a finger joins or leaves (bases = the values
  now: no jump); each touching finger lights its bar, rings and dot in its colour. Row «LIGHT rings…»: index + middle raise delay and vibrato
  0.3 → 0.485, tremolo and brightness stay, 4 rings in 2 colours; CONTROL one finger moves only its own. The guide says it (EN/RU).

- `LIGHT-29` (2026-12-02): thirteen new clips, both formats, every note on pitch and time (26 files): joy, deck, tannenbaum, hark, birthday, lullaby,
  elise, together (several effects at once, our own), and five of «Modes in a minute» (dorian, phrygian, lydian, mixolydian, harmonic-minor). Their
  song links are in `songs.js` and PUBLISHED (Light's only change); the site's Songs page gets the eight songs, not the modes. Tool: an `fx` event
  may move several effects, every take checks where the effects ended, `lesson` pieces close with «Try this mode yourself», `--end-only`. Posted
  clips now live in `tools/.out/videos/published/`. Details: VIDEOS.md §8, §9, §9b. Open: the guide's effects picture (old bar order); the chord
  lessons' closing card still says handsong.app/songs.
- `LIGHT-30` (2026-12-02): the IN-PLAY LESSON, a trial — only with `?learn` in the address; without it the first start is as before (the cards).
  The founder: the cards teach little, teach over the live screen after Play, a virtual hand to repeat after. Chosen: A + В with the silhouette — a
  soft light hand shows a movement once, then the hint stays on the person's own fingers. `learnlaw.js` (pure: raise → pinch → fingers → height →
  done; each passes by itself, says what is wrong, never holds a visible hand over 26 s), `learnhand.js` (the silhouette), `learn.js` (its own canvas
  over the picture, one line, «Skip» / Esc; the buttons hidden while it runs). Texts in eight languages. Row «LIGHT in-play lesson». Mock-ups and
  trial videos: `tools/.out/light-learn/`. The founder's
  trial: works; step 1 asked the hand too far (a hand seen whole now passes).
- `LIGHT-31` (2026-12-02): the lesson's PART 2 (the founder: the effects hand and the menu too; my order) — after part 1 a choice «Play / More» (left alone it
  ends in 12 s); volume, reverb, effects (first finger = delay, up), the other fingers, then the hands away → every button named with an arrow until a tap.
  A step passes when its VALUE moved enough (`LEARN.need`). `?learn=2` starts with part 2.
- `LIGHT-32` (2026-12-02; the founder): the lesson REPLACES the five teaching cards — once at the first start (the old cards' stored mark kept:
  whoever saw them is not taught again; leaving half-way — it comes again), and from «How to play» on the start page (it starts playing with the lesson,
  `boot.js lightPlay`). No line in the «Hands» menu (the founder). `cards.js` = only the iPhone's home-screen card. The privacy line (rule #33) moved
  from the last card to the start page's foot. The start scrolls from its top on a low screen. `?learn` / `?learn=2` force it. A probe ends it first.

- `LIGHT-33` (2026-12-16; the founder: «Jam is Light with listening — merge them, nothing of either may disappear»; teal for the mode; old Jam
  settings not carried; song links must not suffer): Jam's listening is part of Light. «Play along with music» (`light.jam`, 8 languages) on the
  start card (teal) and under the scale while playing; `?jam` and an address `jam.…` open it after Play. `jamdoor.js` loads `jam.js` (the hearing,
  worker, Help, rhythm, ahead, clips with the tab's music, the lesson's Part 3, `jamtexts.js`) only when asked — Light's start loads none of it
  (static check LIGHT-33 + row «LIGHT door to the listening»). The card shows only when asked; the pill only while listening. «Jam» in the texts →
  «Handsong»; the privacy line names the sound too. `clip.js` takes the tab's music from jam.js (`clipListenSet`). The old app, its probes, icons
  and site page: `archive/jam-app-before-LIGHT-33/`; `--app jam`, `smoke --jam`, the jam build retired; `profile.jam` pinned, retired. Song
  links: a `?song=` page loads no listening and opens the song's scale, key and sound (row + a page check). Site: SITE-25. ⚠️ jam.handsong.app:
  its Vercel project still builds `HANDSONG_APP=jam` — the founder sets `HANDSONG_APP=light` and production branch `light-release` (the token
  renewal was not allowed to me). Checks: static, data, Light suite 18 rows, Full `--quick`, smoke --build (Light), site-check PASS; Night 68/84 rows by the limit.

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
