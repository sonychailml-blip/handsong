# HANDOFF — Handsong, the index (read at the start of every session, then your track's handoff)

Five apps, one engine. Rules: `CLAUDE.md`. Every run belongs to one track: `CORE-n`, `FULL-n`, `NIGHT-n`, `SITE-n`, `LIGHT-n`, `SPACE-n` or `JAM-n`, counted separately (`NIGHT-0` is history, so Night starts at `NIGHT-1`).

| Track | Folder | Read | Where it stands |
|---|---|---|---|
| **CORE** | `core/` | `docs/core/HANDOFF.md`, `BACKLOG.md`, `WORK-LOG.md` | Stage 3 foundation and `CORE-1`…`CORE-28` done (latest: Night's depth → a clearly heard forest). |
| **FULL** | `apps/full/` | `docs/full/HANDOFF.md`, `BACKLOG.md`, `WORK-LOG.md`, `UI-MAP.md`, `UX-INVENTORY.md` | Waits for the first release. Next: stage 5 (saving, export, audio take, mixer) and the calibration screen. |
| **NIGHT** | `apps/night/` | `docs/night/HANDOFF.md`, `BACKLOG.md`, `WORK-LOG.md`, `STAGE4-NIGHT-plan.md`, `QUALITY.md` | ✅ **Released** (`RELEASE-1`, 2026-11): the forest and the rain are live at https://night.handsong.app. Next: the founder picks from `docs/ROADMAP.md` «After release». |
| **SITE** | `apps/site/` | `docs/site/HANDOFF.md`, `WORK-LOG.md` | ✅ Live (`SITE-1`…`SITE-22`). |
| **LIGHT** | `apps/light/` | `docs/light/HANDOFF.md`, `PLAN.md`, `WORK-LOG.md` | ✅ Live at https://play.handsong.app; `LIGHT-1`…`LIGHT-21`. **Clips: `VIDEOS.md` §7.** |
| **SPACE** | `apps/space/` | `docs/space/HANDOFF.md`, `PLAN.md`, `WORK-LOG.md` | The stand version; ⏸ paused at `SPACE-36` (ready for venues; see «Where we stopped»). |
| **JAM** | `apps/jam/` | `docs/jam/HANDOFF.md`, `PLAN.md`, `WORK-LOG.md` | `JAM-1`: Light that hears the music and follows its key. Not published yet. |

Roadmap: docs/ROADMAP.md — read it before proposing work.

**Apps:** Full (gesture synth, recorder, lessons), Night (a night forest), Light (the simplest), Space (the stand), Jam (Light that listens). Camera → MediaPipe → pinches → Web Audio; nothing leaves the device.

**Who does what:** the user commits; Claude Code never runs git, not even read-only. Since RELEASE-1 the founder talks to Claude Code directly (simple Russian reports).

**Deploy** (`CLAUDE.md` «Build and deploy»): Vercel projects per app; `dev` gives previews (with `?probe`). Production: Full builds `main` (the tech demo, https://demo.handsong.app), Night `night-release` (https://night.handsong.app), Light `light-release` (https://play.handsong.app), the site `dev` (handsong.app, only when `apps/site/` changes — a `dev` push publishes it). Build: `tools/build.mjs`.

**Local addresses (Live Server):** `http://127.0.0.1:5500/apps/<app>/`; add `?probe` for `window.P`.

**History:**
- `archive/HANDOFF-history.md` — every past record.
- `archive/WORK-LOG-before-split.md`, `archive/NIGHT-RUN-LOG-2026-10.md`, `archive/SPLIT-*.md` — frozen logs, the split.
- `archive/CLAUDE-history.md` — the full module map, architecture, known limits and verification steps.
- `archive/CLEAN-1.md` — the folder tidy-up.

They keep the old paths and name (`docs/core/STALE-NAMES.md` maps them).
