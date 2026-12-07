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
  its own app» (own small probe entry `tools/probes/space.js`). Not yet: build, smoke-paths, Vercel (SPACE-5). Next: SPACE-2, the stand loop.
