# HANDOFF — SPACE track (Handsong Space, code id `space`, `apps/space/`)

The exhibition-stand version of Night: a big screen with a camera, played by whoever walks up, back to waiting when they leave. A byte copy of
Night (SPACE-1a) turned into its own app; Night stays. ⛳ Full, Night and Light must not change because of Space.

Read: `docs/space/PLAN.md` (the goal now, decisions, steps), `docs/space/WORK-LOG.md`.
Local: `http://127.0.0.1:5500/apps/space/` (`?probe` → `P.space`). Checks: `node tools/probe-browser.mjs --app space`.

## State
- `SPACE-1a` (2026-12-07): `apps/night/` copied byte for byte to `apps/space/` (279 files), committed alone.
- `SPACE-1b` (2026-12-07; + `CORE-34`): the copy runs as its own app — «Handsong Space» on the page, manifest and clip names; storage namespace
  `space`; profile `apps/space/data/space.json` = `profile.space` (CORE-34 pins it in `core/pure/profile.js`; `core/engine/surface.js` lists Space's
  engine calls, Night's own); its precache and worker messages `handsong-space-…`; the link preview words only (address and picture at SPACE-5).
  Tools: check-static, check-licences (+116 register files) and probe-data know Space; the browser runner `--app space` with the row «SPACE is
  its own app» (own small probe entry `tools/probes/space.js`). Not yet: build, smoke-paths, Vercel (SPACE-5).
- `SPACE-2` (2026-12-07): the stand loop (`stand.js`, law `pure/stand.js`): the start card is the stand demo's (what it does, light and camera
  tips, «Start the stand»; «How to play» hidden); after Begin the stand WAITS — the room lives, the lesson's showing hand loops (rises, each
  finger touches the thumb), one big line «Raise your hand — and play»; a hand → play; no hand 3 s → waiting again; 15 s → the three effects back
  to their values from before anyone played (`fxParamsOf`, the hand's own door). Guests get no controls, coaching lines, calibration offer,
  lesson or clip hint; the operator: a press held 1.5 s in the top-left corner shows Night's controls for 30 s. Rows: data «SPACE stand loop
  (app)», browser «SPACE stand page». Texts en/ru only (the other six fall back to English until SPACE-5). Next: SPACE-3 (one player, the
  music from the hand, full screen / cursor / awake, the sound for a hall).
