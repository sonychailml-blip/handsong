# HANDOFF — JAM track (shown name «Handsong Jam», code id `jam`, `apps/jam/`)

## ⛔ CLOSED — merged into Light at LIGHT-33 (2026-12-16)
The founder: «Jam is just Light with listening; merge them; nothing of either app may disappear». Jam's listening, Help, rhythm, ahead, clips with the tab's music, Part 3 of the lesson and its texts are part of `apps/light/`, loaded only when asked (`jamdoor.js`: «Play along with music» on the start card and under the scale, `?jam`, the address jam.handsong.app). The old app and its probes: `archive/jam-app-before-LIGHT-33/`. New work runs as `LIGHT-n` (`docs/light/HANDOFF.md`); how the hearing works: `docs/jam/HOW-IT-WORKS.md` (paths updated). The records below are history.

Handsong Light that **hears the music** around it (a microphone, or a browser tab's sound) and keeps its note field in that music's key, so
whatever the hands touch fits. Begun as a copy of `apps/light/` (JAM-1); Light, Full, Night and Space do not change because of it.

**A new session: read `docs/jam/HOW-IT-WORKS.md` first** (every file, the data flow, the numbers, checks, deploy, the founder's decisions).
Read: `docs/jam/PLAN.md` (the design: key + chord + tuning, why the pentatonic, modulation, sources, privacy), `docs/jam/WORK-LOG.md`.

## What is Jam's own (everything else is Light's code, copied)
- `apps/jam/pure/hear.js` — the hearing (pure; runs in node): chroma, key (Krumhansl–Kessler), chord templates, tuning, and since JAM-2 the
  MODE (`MODES`, `modeScores`: the note set by likelihood, the home by bass / chord / note / key). Numbers in `HEAR`.
- `apps/jam/pure/help.js` + `help.js` — the Help against the chord (JAM-3); `apps/jam/pure/beat.js` — the beat (JAM-6).
- `apps/jam/listen.js` — the microphone / tab input → the hearing worker (JAM-10: `worklets/hear-tap-worklet.js` → `hear-worker.js`, spectrum by
  `pure/fft.js`; the old main-thread analyser stays as the fallback) → `hearStep` ten times a second; tells key / chord / tune changes.
- `apps/jam/jam.js` — the pill, the Listen sheet, the toast, the card that asks once; the field follows the mode (`heardHome`; before it the key;
  `SAFE` = the mode's pentatonic), when no hand sounds (≤ 3 s); the hands' own notes go to the hearing (`ownPcs`, microphone only).
- `apps/jam/jamtexts.js` — the listening's texts in Light's eight languages (Georgian unchecked by a native reader, as Light's).
- Light's files changed in the copy: `controls.js` (a sheet another module builds, `applyHeard`, a hand's pick told), `draw.js` (the chord's
  notes glow), `boot.js` (profile `profile.jam`; redraw on the glow), `icons.js` (the ear), `main.js`, `index.html`, `light.css` (JAM-1 block),
  `data/jam.json` (= Light's profile, own id and name), `manifest.json`, `sw.js` / `update.js` (cache names `handsong-jam-…`).
- Storage namespace `jam` (its own choices; never Light's).

## Checks
- `node tools/jam-hear-check.mjs` (also the data row «JAM hearing (app)»; `--clips` runs our published clips through ffmpeg: 14/16 exact).
- `node tools/probe-browser.mjs --app jam` — Light's 16 rows on Jam's files + «JAM listening».
- `node tools/smoke-paths.mjs --jam` — repo and built trees, offline.
- `node tools/jam-snap.mjs` — screenshots (laptop EN, phone RU) and the real microphone path with Chrome's fake microphone.

## State
- `JAM-1` (2026-12-13): the app, the hearing, the interface, the checks.
- `JAM-2` (2026-12-13): the glow as a teal frame (seen while a note sounds), any of 16 modes heard, own notes known. Vercel project
  `handsong-jam` (production branch `jam-release`, address jam.handsong.app, verified). Published by the founder
  (`git push origin dev:jam-release`); jam.handsong.app needs a CNAME `jam` → `6efbc27f2e4024e5.vercel-dns-017.com` in Cloudflare (DNS only).
- `JAM-3` (2026-12-13): the Help (`pure/help.js`, `help.js`): free / resolve / mute / chord only; avoid notes dimmer.
- `JAM-4` (2026-12-13): 19 chord shapes; the bass line trusted only when it holds (passing notes count little); faster on a change.
- `JAM-5` (2026-12-13): Ahead — Jam plays a shared tab itself 0.4 s late and tells what it hears so it shows as heard; Music volume.
- `JAM-6` (2026-12-13): Rhythm (off by default): the beat heard (`pure/beat.js`), a pulse on the chord's glow, notes snapped onto the beat.
- `JAM-7` (2026-12-13): «Mute»: a finger sliding onto a muted note keeps sounding the note it came from, until that note may sound.
- `JAM-8` (2026-12-13): the lesson's Part 3 «playing with music» (once, at the first listening; and from the Listen sheet).
- `JAM-9` (2026-12-13): clips carry the tab's music (switch «Music in clips», on); the live music ducked while a clip's card plays.
- `SITE-23` (2026-12-13): Jam's card on handsong.app (5 cards: three, then two).
- `JAM-10` (2026-12-14): the hearing in a worker (the hands and a note's start untouched — measured, `HOW-IT-WORKS.md` §17); a sounding note
  muted by a chord change fades (250 ms); Jam's own icons and link picture; texts say «key and chords»; awkward cases (§16); Jam vs Light (§15).
- `JAM-11` (2026-12-15): six icon variants for the founder's choice (`tools/jam-icons.mjs --sheet`); Jam's page on handsong.app (SITE-24).

## Open (the founder decides)
1. The publish (above).
2. Test with real music: a phone microphone near a speaker; a YouTube tab in Chrome on a computer; a modal song; a song that changes key.
3. The founder tested real music (2026-12-13): «guesses fine»; chords change often on busy music — accepted. Next ideas: `HOW-IT-WORKS.md` §14.
