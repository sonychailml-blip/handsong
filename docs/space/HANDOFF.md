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
  (app)», browser «SPACE stand page». Texts en/ru only (the other six fall back to English until SPACE-5).
- `SPACE-3` (2026-12-07): one player — boot's `frameFilter` (an existing core door) keeps only hands ≥ 55 % of the largest and ≥ 0.035 frame
  heights (`pure/player.js`; someone behind or a far passer-by plays nothing); the music at 35 % of its level while nobody is there (before the
  first player, 15 s after the last; the bed's own 1.2-s glide back); the forest's reach 0.5 (Night: 1) — a drier sound for a player who stands
  farther (kept every frame: the chain may not exist when the face comes on); the pointer hides after 2.5 s at rest. Full screen on Begin and the
  screen kept awake were already Night's. Rows: data «SPACE one player (app)»; browser «SPACE stand page» + music, reach, pointer. Next: SPACE-4
  (the operator panel, «your logo here», a counter) or SPACE-5 (the link) — the founder chooses.
- `SPACE-4` (2026-12-07): the demo play — while nobody is there, 6 s after the stand starts waiting and then once a minute, an 11.5-s
  phrase (15 notes, four fingers, heights) is played by a drawn hand: its pose (`core/gestures/pose.js`) goes into boot's `frameFilter`
  after the player filter, so the app plays and lights it exactly as a person's hand; the waiting screen's showing hand follows it; a real
  hand ends it at once; the stand counts real hands only (`demoReal`). Each reset (15 s after a player) moves to the next sound. Operator
  switch `demoEnable` (no panel yet). Rows: data «SPACE demo play (app)», browser «SPACE stand page» + demo notes, real hand, next sound.
  Next: SPACE-5 (the link: build, smoke-paths, own Vercel project and address, translations, preview picture).
- `SPACE-5` (2026-12-07): the client link, ready to deploy — `HANDSONG_APP=space` builds Space as Night (release edition on Vercel
  production, «Licences» page, precache on its own folder); `smoke-paths --space` (repo page + deploy + preview; also in `--build`); the
  stand's texts in es/pt/de/fr/it/ka; the link preview: `icons/og.jpg` (`site-images.mjs --only space-share`), og:url/og:image
  https://space.handsong.app/ (register «link-space-own»). ⛳ Vercel project `handsong-space` created by Claude Code via the CLI
  (2026-12-07, as Light: framework Other, env `HANDSONG_APP=space` production+preview, production branch `space-release`, Ignored
  Build Step = builds only `space-release`/`dev`, domain space.handsong.app). DNS is on Cloudflare: the founder adds CNAME `space` →
  `e1c8d581b206ac60.vercel-dns-017.com` (DNS only). Publish: `git push origin dev:space-release`.
- `SPACE-6` (2026-12-07): a short lesson for each new player + three design proposals. The first hand after the start or a reset is a new
  player (`standOnPlayer`); the shell starts Night's in-play lesson in a stand mode (`learnBegin(_, { stand:true })`, law `LEARN.stand`:
  raise → pinch → fingers → height → effects → «You are playing!» 3 s; each step passes by itself after 15 s; no Skip, no choice, nothing
  stored). The same player back within 15 s keeps it; the waiting screen hides it; the reset ends it. A ?probe page starts without it
  (`spaceLessonDbg`). Rows: data «SPACE lesson per player (app)», browser «SPACE stand page» + the lesson. Design: three looks (Quiet,
  Poster, Stage) for the waiting screen and the start card, mock-ups over the real room — `tools/.out/space-6/look-*.png`; the founder chooses.
  Next: SPACE-7 — the chosen look built; then the operator panel, «your logo here», the counter.
- `SPACE-7` (2026-12-08): the chosen look. Waiting screen = look B «Poster» (the founder's choice): wordmark, headline «Play music / with
  your hands», one line, three numbered steps on a shade at the left, the showing hand and the demo hand on the right (`DEMO.x` .44 → .70);
  in portrait the words sit at the bottom and step aside while the demo plays (`body.space-demo-on`). Start card = look A: larger on a big
  screen, a kicker «Stand demo», a shorter lead, a third step «A big screen at eye level» (own icon `screen`). New keys `space.kicker`,
  `stepScreen`, `wait1/2`, `waitSub`, `ws1–ws3b` in eight languages (`space.wait` retired). Screens: `tools/.out/space-7/*.png`.
  Next: the operator panel, «your logo here», the counter.
- `SPACE-8` (2026-12-08, the founder's first look at the live site): the whole hand's points by default at a stand (Night: fingertips
  only; a device that chose fingertips keeps them); the stand lesson's last step adds the effects hand's other two fingers («Middle: warm
  or bright. Ring: wave», Night's `fxmore`) after the echo — six steps.
