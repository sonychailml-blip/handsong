# PLAN — SPACE track (Handsong Space, code id `space`, `apps/space/`)

Handsong Space = the exhibition-stand version: a room of light and sound on a big screen with a camera, played by whoever walks up — no menus,
no words needed, back to waiting when they leave. Built from a byte copy of Night (SPACE-1a); Night stays as it is. ⛳ Full, Night and Light must
not change because of Space (a core need = an opt-in CORE run with the apps' checks).

## The goal now (the founder, 2026-12-07)
No clients yet. Make a version whose LINK can be sent to potential clients (event agencies, venues) so they can judge it on their own laptop
with a webcam. Things only clients will need later (licence keys, schedules, auto-restart, duo, QR clips, projectors) wait.

## Decided (2026-12-07)
- The sound engine stays core's (tuned, probed, runs on weak laptops; a new engine = months for nothing a client hears in a demo). A hall needs
  other sound — closer, denser, less reverb, timbres and levels for a noisy room — through Space's profile and data, not a new engine.
- One start tap stays: the browser allows sound only after a tap. The first screen is one card «Handsong Space — stand demo: tap to start»;
  the same tap gives full screen.

## Steps
1. **SPACE-1** — the copy as its own app: name, icons later, storage namespace `space`, profile `profile.space` (CORE-34 pins the id), the
   static check, the licence register, the browser runner (`--app space`, row «SPACE is its own app»). Build/Vercel wait for SPACE-5.
2. **SPACE-2** — the stand loop: start card → waiting screen (the room lives by itself; the showing hand from the lesson with one big line
   «Raise a hand») → play → nobody for ~15 s → everything fades back to waiting and resets. Out for guests: start cards, settings, the
   lesson's words, coaching lines, calibration offer, clips, sleep timer, install offers.
3. **SPACE-3** — one player (ignore hands much smaller than the largest — people behind); the music quiet until a hand comes, rising with it;
   full screen, hidden cursor, the screen kept awake; the sound for a hall.
4. **SPACE-4** (done as agreed 2026-12-07: the demo play while nobody is there + the next sound for each player). The panel moved later:
   **later** — the hidden operator panel (a long press in a corner): room, sound, volume, the language of the line; «your logo here» on the
   waiting screen (a picture chosen on this device only); a counter (how many played, how many minutes; nothing sent).
5. **SPACE-5** — `tools/build.mjs` + `tools/smoke-paths.mjs` learn space; its own Vercel project; address (proposed space.handsong.app); the
   link preview (picture, address); the stand's texts in the six more languages; publish (branch `space-release`).
6. **SPACE-6** — a short lesson for each new player (Night's in-play lesson in a stand mode: raise, pinch, fingers, height, the effects hand;
   never holds anyone); three design proposals for the waiting screen and the start card (mock-ups).
7. **SPACE-7** (done 2026-12-08: waiting screen look B, start card look A). Next: the operator panel, «your logo here», the counter (as
   listed under SPACE-4).
8. **The night of 2026-12-08** (the founder's «да, поехали»; why and sources: `docs/space/MARKET.md`): SPACE-9 the operator panel (done),
   SPACE-10 «your logo here» (done), SPACE-11 the counter (done), SPACE-12 screen care (done), SPACE-13 the operator's guide (done), SPACE-14 the soak (partly: 48 min + targeted runs; the 10-hour run is open), SPACE-11 the counter and the post-event report, SPACE-12 screen care, SPACE-13 the operator's guide, SPACE-14 a
   long soak run.

## Later, when clients ask
Licence key and demo watermark; session reports; schedule; light warning for the operator; 10+ hours reliability and auto-restart; duo;
a QR clip for the guest; big screens and projection (rotation, mirroring); rooms to order.

## Known from the copy
- Night's code keeps raw «handsong.night…» storage keys (not through `nsKey`): on one origin (Live Server) Space and Night share those
  settings; a build has its own origin. SPACE-2 removes most of them; the rest get Space's own names then.
- Space's CSS file is still `night.css` and its text keys still `night.*` — renamed only if it pays.
