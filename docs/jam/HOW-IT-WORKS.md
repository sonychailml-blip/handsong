# HOW JAM WORKS — the full picture for a new session (Handsong Jam, code id `jam`, `apps/jam/`)

Written 2026-12-13 after JAM-9 so that a fresh Claude Code window can carry on without the old conversation. Read this, then
`docs/jam/HANDOFF.md` (the state), `docs/jam/PLAN.md` (the design and its reasons) and the newest entries of `docs/jam/WORK-LOG.md`.
The repository's own rules (`CLAUDE.md`) bind every Jam run; the points that matter most here are repeated in §11.

## 1. What Jam is
Handsong Light (`apps/light/`, the simplest Handsong: camera + note field, played by pinching fingers) that **hears the music around it**: a
microphone, or the sound of a browser tab (YouTube in Chrome / Edge on a computer). It keeps the note field in that music's key and mode, so
whatever the hands touch fits, and it lights up the notes of the chord that is playing now. Live at https://jam.handsong.app.
- Begun as a byte copy of Light (JAM-1). Light, Full, Night, Space and `core/` must NOT change because of Jam (core rule 5; the only core change
  was CORE-38: Jam's pinned profile id and engine-surface lines).
- The sound is analysed on the device, ten times a second, as numbers in memory: never recorded for analysis, stored or sent (rule #33). The two
  places where heard sound leaves the analyser are both the person's own choice: Jam plays a shared tab to the speakers (Ahead, §5) and a clip the
  person records carries the tab's music (§8). A microphone's sound is never played and never goes into a clip.
- The founder speaks Russian, is not a programmer, wants short simple reports and decides product questions. Jam runs are named `JAM-n`.

## 2. Files (everything not listed is Light's code, copied, same roles — see Light's line in `docs/core/MODULE-MAP.md`)
| File | What it does |
|---|---|
| `apps/jam/pure/hear.js` | THE HEARING, pure (no DOM / Web Audio; runs in node). `frameOf` (spectrum → chroma, bass, harmony chroma, lowest note, tuning, level), `hearStep` (memories → key, mode, chord, tune; returns what changed), `chordOf`, `modeScores`, `keyScores`, `bassTrust`; tables `HEAR` (every number), `CHORDS` (19 shapes, append-only), `MODES` (16 scales by permanent ids), `KEY_PROFILE`. |
| `apps/jam/pure/help.js` | The Help's rule, pure: `noteClass` (chord / colour / avoid), `toChord`, `helpTarget(level, …)`, `dimmedPcs`; `HELP` numbers, `HELP_LEVELS`. |
| `apps/jam/pure/beat.js` | The beat, pure: `fluxOf` (onset strength), `beatStep`, `tempoOf`, `phaseOf`, `nextBeat`, `beatBpm`; `BEAT` numbers. |
| `apps/jam/listen.js` | The INPUT: microphone / tab → analyser (silent) → `hearStep` every 100 ms; tells changes (`onHeard`); Ahead (plays a tab late); the beat analyser; the clip's music mix (`listenClipAudio`) and the duck. Probe doors `listen*Dbg`. |
| `apps/jam/jam.js` | The GLUE and UI: prefs, the pill, the Listen sheet, the toast, the «what to listen to» card, the field following the heard mode (`heardHome`, `fieldFor`, `SAFE`), the glow / dim sync, the rhythm pulse and snap, Part 3 of the lesson's input (`jamLearnLook`), labels (`keyLabel`, `modeLabel`, `chordLabel`). |
| `apps/jam/help.js` | The Help, live: `helpNote(own, p, live, baseHz)` is asked about every sounding note by `engine.js`; answers a pitch to sound instead and / or volume 0. Keeps per-finger state (`held`: slide, `hold`/`out` for JAM-7). |
| `apps/jam/engine.js` | Light's note adapter + JAM-3 (the Help hook `lightNoteHelpSet`) + JAM-6 (`lightNoteSnapSet`: an attack waits for the beat; a release before it waits 50 ms). |
| `apps/jam/draw.js` | Light's drawing + the chord glow (`setLightGlow`, teal frame), the dim (`setLightDim`), the pulse (`setLightPulse`). |
| `apps/jam/clip.js` | Light's clip (MP4 first) + JAM-9: the tab's music mixed in; the live music ducked while the clip's card plays. |
| `apps/jam/learn.js`, `learnlaw.js` | Light's in-play lesson (Part 1 hands, Part 2 sound and effects) + JAM-8 Part 3 «playing with music». |
| `apps/jam/controls.js` | Light's controls + `lightSheetAdd` (a sheet built elsewhere), `applyHeard`, `lightOnManualPick`, `lightSheetHide`. |
| `apps/jam/jamtexts.js` | Jam's texts in Light's 8 languages (en, ru, es, pt, de, fr, it, ka — Georgian unchecked by a native reader). Groups K, K3, K5, K6, K8, K9; `JAM_TEXT_KEYS`. |
| `apps/jam/index.html`, `light.css`, `icons.js`, `boot.js`, `main.js`, `data/jam.json`, `manifest.json`, `sw.js`, `update.js` | Page, styles (Jam blocks at the end of `light.css`), the ear icon, profile `profile.jam`, PWA pair (cache names `handsong-jam-…`). |

Storage: namespace `jam` (`nsKey`): prefs `handsong.jam.jamPrefs`; the lesson marks `handsong.jam.lightCards` (Parts 1–2) and
`handsong.jam.jamLearn` (Part 3). Nothing of Light's is read.

## 3. The data flow, one frame of music
1. `listen.js listenStart('mic'|'tab')` (from a tap): getUserMedia (echo cancellation, noise suppression, auto gain OFF) or getDisplayMedia (the
   tab's picture disabled at once). Source → AnalyserNode (FFT 16384) → a silent gain → destination.
2. Every 100 ms `step()`: `frameOf(spectrum)` → `hearStep(S, frame, dt, { own, lock })` → an event `{ key, mode, chord, tune }` of what changed
   → `heard(ev)` tells subscribers now, or 0.1 s later while Ahead (§5).
3. `jam.js onHeard`: a key / mode change → `schedule()` (the field moves when no hand sounds, at most 3 s later; a toast «Now in …»); a chord change
   → `glowSync()` (glow = the chord's notes, dim = the Help's avoid notes); tune → A4 moves.
4. The hands play as in Light; every sounding note passes `help.js helpNote` (§6) inside `engine.js lightNoteOn`.
5. With a microphone, the notes Jam's own hands sound (`ownPcs`) are taken out of what is heard.

## 4. How it hears (numbers in `HEAR`; methods from the literature, written by us — rule #32)
- **Chroma:** peaks over a local floor (± 1/6 octave, 7 dB), 62–2100 Hz, each to its nearest pitch class at the heard A4; a peak at 2×/3×/4× a
  stronger lower one counts little (overtone). Fujishima's pitch-class profile.
- **Key:** two memories (8 s and 3 s), Krumhansl–Kessler profiles; a new key must win in BOTH (a borrowed chord wins only the short one), by
  0.05 for 1.5 s; a neighbour key (one note apart) needs 4 s; the relative major / minor needs 0.12. Real modulation followed in ≈ 9 s.
- **Mode** (JAM-2, above the key): which of 16 scales the music uses (likelihood over a 20 s memory: the scale's notes share 1 − ε) and which note
  is home (bass, most-heard chord's third, most-heard note, key profile, small priors). Once heard, the mode governs the field.
- **Chord** (JAM-4): 19 templates with weights (root, third 1; fifth 0.85; others 0.75) and a rarity cost (a triad wins a tie). The harmony is read
  mostly from the middle register (a tune above counts less). The BASS LINE = the lowest clear note under 250 Hz, remembered 1.2 s; trusted only by
  steadiness × presence, so a walking bass's passing notes count little; a trusted bass favours the chord on its root a little, keeps inversions,
  and names an ambiguous set (C6 = Am7). The chord memory is 0.45 s, 0.12 s right after a harmony change. Known: it hears melody notes too, so on
  busy music the chord changes often (the founder, 2026-12-13: acceptable).
- **Tuning:** circular mean of the peaks' offsets; a steady offset > 12 ¢ for 5 s moves A4 (≤ 45 ¢ at once).
- **Beat** (JAM-6, only while Rhythm is on): a second analyser (1024) every 10 ms → log-spectral flux over 24 bands → 8 s envelope → tempo by
  autocorrelation × a preference around 120 BPM (60–190) → phase by a comb; told only when sure (≥ 0.7).
- Measured on synthetic music (tools/jam-hear-check.mjs): chords 81–98 % right notes; modes 12/12; our 16 published clips 16/16 by mode; beats
  97–100 % within 40 ms. The founder's real-music test (2026-12-13): «guesses fine».

## 5. Ahead (JAM-5) — a tab played late
The tab is asked with `suppressLocalAudioPlayback:true`. If the browser honours it AND the shared surface is a TAB (`displaySurface==='browser'`;
a whole screen holds Jam's own sound → echo), Jam plays it: source → DelayNode (0.4 s while Ahead is on, 0 when off; 40 ms fade over the jump)
→ «Music volume» gain → duck gain → speakers. The hearing reads the undelayed sound and the changes are told 0.1 s late (`told` snapshot), so a
chord shows about when it is heard (the hearing itself is ≈ 0.3 s late). The video runs 0.4 s ahead of its sound; the sheet says so. A browser
that plays the tab itself: Jam plays nothing (`listenPlays()` false; the sheet says so).

## 6. The Help (JAM-3, JAM-7) — notes that clash with the chord
Against the chord heard now each note is a chord note, a colour (9th, 13th…) or an AVOID note (a semitone above a chord note). Levels (the
Listen sheet): **Free**; **Resolve** (default: an avoid note held > 0.3 s slides 160 ms down onto the chord note; after a chord change it waits
0.25 s); **Mute** (an avoid note is silent); **Chord only** (every note sounds as the nearest chord note). Avoid notes are drawn dimmer.
JAM-7 (the founder): in Mute, a finger SLIDING onto a muted note keeps sounding the note it came from (`hold`), and switches to the cell's own
note as soon as the chord lets it sound. A first touch on a muted note stays silent. Not changed: a note already sounding that BECOMES an avoid
note when the chord changes is cut (an idea: keep it to the release, or fade it).
Only a 12-note field; a theremin's pitch is never touched; nothing is recorded (rule #11).

## 7. Rhythm (JAM-6) — an option, off by default
The Listen sheet's «Rhythm»: Off / Pulse (the chord's glow and the pill's dot swell 0.15 s on each beat as heard) / On the beat (a note started
up to 0.12 s before a half beat waits for it; a theremin never). Beats live on the schedule timeline: + 0.4 s for a tab Jam plays ahead;
− (input + output latency) for a microphone. The tempo heard shows in the sheet.

## 8. Clips with the music (JAM-9)
The clip (Light's: the canvas + bars + «handsong.app» mark, MP4 first, 60 s) records Jam's own sound through core's recording tap. With a tab
heard and «Music in clips» on (default), `listenClipAudio(tapStream)` returns a mixed stream: the tap's stream + the tab's music AS HEARD (Jam's
delayed copy, or the raw tab when the browser plays it), both through MediaStream sources (so they stay aligned) into a safety limiter (two
full-scale sources must not clip the file). While the clip's card plays, the live music is ducked (`setListenDuck`). The sheet warns that a
site may mute or remove a post with someone else's song. A microphone is never mixed in.

## 9. The lesson (JAM-8) — Part 3 «playing with music»
Light's in-play lesson (`learn.js` + the pure law `learnlaw.js`): Part 1 at the first start, Part 2 by «More». Jam adds Part 3: `jhear` (a
chord is heard 0.8 s) → `jglow` (a glowing note played 0.7 s) → `jfollow` (glowing notes over two different chords) → `jdim` (a dim note held
0.7 s; skipped when the Help is Free) → `jend` (6 s or a tap). Listening stopped → it ends; no step but the first holds longer than 40 s. It
starts once, 2.5 s after Jam first listens (when nothing else is open), and from the Listen sheet's «How to play with the music». Its input is
`jam.js jamLearnLook()` given through `learnJamSet` (learn.js does not import jam.js). Texts `jam.learn.*`.

## 10. Checks (run them; quote the verdict lines)
- `node tools/check-static.mjs`; `node --input-type=module --check < file` (plain `node --check` passes broken modules here).
- `node tools/probe-data.mjs` — includes «JAM hearing (app)» (= `tools/jam-hear-check.mjs`, 18 rows: synthetic keys, modes, chords with bass
  cases, the Help's rule, the beat, each with CONTROLS that must fail). `node tools/jam-hear-check.mjs --clips` runs our clips through ffmpeg.
- `node tools/probe-browser.mjs --app jam` (~40 s) — Light's rows on Jam's files + «JAM listening» (`tools/probes/jam/listen.js`: steps 1–4 feed
  synthetic spectra: key, mode, pill, the Help incl. JAM-7's slide, Ahead's lag, the rhythm, the clip's music mix with a 440 Hz tone and two
  CONTROLS) and «LIGHT in-play lesson» (`tools/probes/jam/learn.js`, incl. Part 3's law and page).
- `node tools/jam-snap.mjs` — screenshots (laptop EN, phone RU) with Chrome's fake microphone; `--glow` the glow variants. Output `tools/.out/jam1/`.
- `node tools/smoke-paths.mjs --jam` — the repo and built trees, offline.
- Tree hashes: `node tools/tree-hash.mjs core apps/full apps/night apps/light apps/space apps/jam` (only `apps/jam` may move in a Jam run).
- Scratch benches (not checks): `tools/.out/jam2/chord-bench.mjs` (env HX, SEED), `tools/.out/jam6/bt*.mjs`.
- Iteration mode (the founder): static + data + the touched rows only; the founder checks by eye. Max five manual checks per report.

## 11. Rules that bite in Jam
- No change to `core/`, Light, Full, Night or Space. If Jam needs core, stop and propose a CORE-n run. Example: the static check's «engine
  surface» lists every `core/audio.js` import per file — a new `AC` / `createRecordingTap` import in a Jam file or probe FAILS it; route through
  `listen.js` (which already imports `AC`) instead. Stale core comment noted for a future CORE run: `core/engine/surface.js` line 34 says the
  tab's sound goes «never to the speakers».
- After adding / removing / renaming an export: `node tools/name-index.mjs --write`.
- A new non-code file (picture etc.) needs a line in `tools/licences.json` (then `node tools/check-licences.mjs --write`).
- A new user-facing string: a key in all 8 languages in `jamtexts.js` (add its group to `JAM_TEXT_KEYS`).
- Never run git; give the founder the commands. Reports → `tools/.out/report-jam-<n>.md`, commit messages → `tools/.out/commitmsg-jam-<n>.txt`
  (end with the Co-Authored-By line). Records: `docs/jam/HANDOFF.md` (≤ 15 lines per run, keep it short), `docs/jam/WORK-LOG.md` (each entry:
  track, number, date, tree hashes before and after).
- Edit files keeping their line endings (Python with `newline=''` works well).

## 12. Deploy
Vercel project `handsong-jam` (`HANDSONG_APP=jam`), production branch `jam-release`, domain jam.handsong.app (Cloudflare CNAME `jam`, DNS only).
The founder publishes: `git push origin dev:jam-release`. The brand site handsong.app shows Jam's card (SITE-23; `apps/site/`, its own project,
deploys from `dev` when `apps/site/` changes).

## 13. Founder's decisions (2026-12-13)
- Two layers: the key/mode moves the field slowly; the chord only glows (instantly). The pentatonic of the mode is the default field.
- Keep the glow's instant reaction to the sounding chord; never remember the chord cycle / predict chords.
- The glow style: «A — a frame» (teal frame + amber sounding fill).
- Both «Resolve» and «Mute» offered; Resolve is the default. In Mute a sliding finger never breaks the sound (JAM-7).
- Ahead for a tab: tried and kept. Rhythm: only as an option, off by default.
- Chords changing often on busy music: acceptable (the hearing hears melody notes too).
- Lessons: yes (Part 3). Music in clips: yes (switch, on by default). A Jam card on handsong.app: yes.

## 14. Ideas not done (offer them; the founder decides)
- Microphone + speakers: Jam hears itself; a one-time «headphones are better» hint; check the phone (Poco) with a live band, and its CPU load.
- Live musicians: no Ahead possible; with Rhythm on, change the glow only on a beat (cleaner, closer to how players change chords).
- A note that becomes an avoid note while held (Mute): keep it until release or fade it over 0.2 s instead of a cut.
- A Jam page on handsong.app (today: a card only) and Jam's own link picture (`og.jpg`).
- Non-12-note music (maqam, raga) — a large separate work.
- A real-music test set with the founder's marks («right / wrong» per song) to tune the numbers.
