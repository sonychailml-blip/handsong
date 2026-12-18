# ENGINE — handoff (the new audio engine and the constructor architecture)

Read: `docs/engine/PLAN.md` (the plan; its Russian summary is for the founder), then this file.

## Where it stands
- `ENGINE-0` (2026-12-18): PLAN ONLY — the architecture written (`docs/engine/PLAN.md`). No code yet. Awaits the founder's «да» to start E0.

## Founder's decisions (2026-12-18)
- The goal: a working instrument and a constructor in everything (own timbres; chains in any order on a layer, timbre, group, track or
  master; several timbres on one gesture, each in its octave; any motion → any parameter), clear on screen.
- Native first: a desktop app AND a plugin (Ableton: VST3) AND the browser if it never caps quality. Speed first; a heavy engine is fine.
  Floor: a 5–6-year-old laptop and the founder's i5-3210M (AVX, no AVX2). Phones are not a target.
- No A/B with today's sound: the old engine is not a reference.
- Audio tracks, the editor, projects as files to reopen — in the base from day one. The sampler's timing is open.
- Rust (Claude's choice, asked by the founder); permission to install and run Rust and the Windows build tools.
- Full, Night, Light, Space unchanged by this track.

## Open questions for the founder (PLAN §14)
ASIO (▶ WASAPI first) · which Ableton for E9 · a Mac and signing later · names (▶ `apps/studio/`, «Handsong Studio», `ENGINE-n`).
