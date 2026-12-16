# HANDOFF — Handsong, the index (read at the start of every session, then your track's handoff)

Four apps, one engine. Rules: `CLAUDE.md`. Every run belongs to one track: `CORE-n`, `FULL-n`, `NIGHT-n`, `SITE-n`, `LIGHT-n`, `SPACE-n` (`JAM-n` closed at LIGHT-33), counted separately (`NIGHT-0` is history, so Night starts at `NIGHT-1`).

| Track | Folder | Read | Where it stands |
|---|---|---|---|
| **CORE** | `core/` | `docs/core/HANDOFF.md`, `BACKLOG.md`, `WORK-LOG.md` | Stage 3 foundation and `CORE-1`…`CORE-39` done. |
| **FULL** | `apps/full/` | `docs/full/HANDOFF.md`, `BACKLOG.md`, `WORK-LOG.md`, `UI-MAP.md`, `UX-INVENTORY.md` | Waits for the first release. Next: stage 5 (saving, export, audio take, mixer) and the calibration screen. |
| **NIGHT** | `apps/night/` | `docs/night/HANDOFF.md`, `BACKLOG.md`, `WORK-LOG.md`, `STAGE4-NIGHT-plan.md`, `QUALITY.md` | ✅ **Released** (`RELEASE-1`, 2026-11): the forest and the rain are live at https://night.handsong.app. Next: the founder picks from `docs/ROADMAP.md` «After release». |
| **SITE** | `apps/site/` | `docs/site/HANDOFF.md`, `WORK-LOG.md` | ✅ Live (`SITE-1`…`SITE-22`). |
| **LIGHT** | `apps/light/` | `docs/light/HANDOFF.md`, `PLAN.md`, `WORK-LOG.md` | ✅ Live at https://play.handsong.app; to `LIGHT-33` (Jam merged in: «Play along with music»). **Clips: `VIDEOS.md` §7.** |
| **SPACE** | `apps/space/` | `docs/space/HANDOFF.md`, `PLAN.md`, `WORK-LOG.md` | The stand version; ⏸ paused at `SPACE-36` (ready for venues; see «Where we stopped»). |
| **JAM** | merged into `apps/light/` | `docs/jam/HOW-IT-WORKS.md` | Closed: part of Light since LIGHT-33; old app in `archive/jam-app-before-LIGHT-33/`. |

Roadmap: docs/ROADMAP.md — read it before proposing work.

**Apps:** Full (gesture synth, recorder, lessons), Night (a night forest), Light (the simplest), Space (the stand). Camera → MediaPipe → pinches → Web Audio; nothing leaves the device.

**Who does what:** the user commits; Claude Code never runs git, not even read-only. Since RELEASE-1 the founder talks to Claude Code directly (simple Russian reports).

**Deploy** (`CLAUDE.md` «Build and deploy»): Vercel projects per app; `dev` gives previews (with `?probe`). Production: Full builds `main` (the tech demo, https://demo.handsong.app), Night `night-release` (https://night.handsong.app), Light `light-release` (https://play.handsong.app; jam.handsong.app too), the site `dev` (handsong.app, only when `apps/site/` changes — a `dev` push publishes it). Build: `tools/build.mjs`.

**Local:** `http://127.0.0.1:5500/apps/<app>/` (`?probe` → `window.P`).

**History:**
- `archive/HANDOFF-history.md` — every past record.
- `archive/WORK-LOG-before-split.md`, `archive/NIGHT-RUN-LOG-2026-10.md`, `archive/SPLIT-*.md` — frozen logs, the split.
- `archive/CLAUDE-history.md` — the full module map, architecture, known limits and verification steps.
- `archive/CLEAN-1.md` — the folder tidy-up.

They keep the old paths and name (`docs/core/STALE-NAMES.md` maps them).
