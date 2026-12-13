# HANDOFF — JAM track (shown name «Handsong Jam», code id `jam`, `apps/jam/`)

Handsong Light that **hears the music** around it (a microphone, or a browser tab's sound) and keeps its note field in that music's key, so
whatever the hands touch fits. Begun as a copy of `apps/light/` (JAM-1); Light, Full, Night and Space do not change because of it.

Read: `docs/jam/PLAN.md` (the design: key + chord + tuning, why the pentatonic, modulation, sources, privacy), `docs/jam/WORK-LOG.md`.

## What is Jam's own (everything else is Light's code, copied)
- `apps/jam/pure/hear.js` — the hearing (pure; runs in node): chroma, key (Krumhansl–Kessler), chord templates, tuning. Numbers in `HEAR`.
- `apps/jam/listen.js` — the microphone / tab input → an analyser (silent) → `hearStep` ten times a second; tells key / chord / tune changes.
- `apps/jam/jam.js` — the pill, the Listen sheet, the toast, the card that asks once; the field follows the key (when no hand sounds, ≤ 3 s).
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
- `JAM-1` (2026-12-13): the app, the hearing, the interface, the checks. **Not published.** To publish: a Vercel project with
  `HANDSONG_APP=jam` (as Light's), a production branch (proposed `jam-release`), an address (proposed jam.handsong.app). The share picture is
  still Light's (`icons/og.jpg`).

## Open (the founder decides)
1. The address and the publish (above).
2. Test with real music: a phone microphone near a speaker; a YouTube tab in Chrome on a computer; a song that changes key.
3. Modes beyond major / minor (blues, Dorian) — later, see `PLAN.md`.
