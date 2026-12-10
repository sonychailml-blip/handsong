# Clip storage for Handsong Space

After each play a stand can show a QR code «Your clip»: the player points a phone and watches or saves their play. The clips are kept by
**the organiser, on a computer of their own** — we never receive or keep them. This folder is a ready program for that storage.

**What a clip holds:** the game's picture (the room, the hands' light, the effect bars) and its sound — **never the camera's image**.
Clips are deleted by themselves after a set number of days (14 by default).

## What you need

- Any Windows, macOS or Linux computer that is on while the stand works (the stand's own computer will do).
- Node.js 18 or newer (https://nodejs.org) — no other program or package.
- An **https://** address for that computer: the stand sends clips over https only (two ways below).

## Start

1. Copy `server.mjs` into a folder of its own.
2. Choose a key — a long password of 16+ characters.
3. Run there:
   - Windows (PowerShell): `$env:CLIPS_KEY="your-key"; $env:DAYS="14"; node server.mjs`
   - macOS / Linux: `CLIPS_KEY="your-key" DAYS=14 node server.mjs`

Optional settings: `PORT` (8787), `DAYS` (14), `MAX_MB` — the largest clip (300), `CLIPS_DIR` — the clips' folder, `ALLOW_ORIGIN` — the
stand's address to accept clips from (any by default).

## The https address

**A — quick, no domain (Cloudflare Tunnel):** install `cloudflared`
(https://developers.cloudflare.com/cloudflare-one/connections/connect-networks/downloads/), run `cloudflared tunnel --url http://localhost:8787`;
it prints `https://some-words.trycloudflare.com` — the storage address. It changes at every start (type the new one into the stand's panel);
a permanent one needs a free Cloudflare account and a domain (a named tunnel).

**B — your own server with a domain:** put the program behind any https web server (Caddy, nginx) passing requests to port 8787 — Caddy:
`clips.your-domain.org { reverse_proxy localhost:8787 }`.

## The stand

Hold the top-left corner → the operator's panel → **Players** → **The clip by QR**: type the **storage address** and the **key** (the same as
`CLIPS_KEY`), press **Check the connection** («Connected. Clips are kept 14 days.»), switch on **A clip of each play, by QR code**.

After each play longer than 6 seconds the waiting screen shows the QR code for 20 seconds. No internet — no QR code (the stand plays as usual);
the same with the «Simple» background (the clip is filmed from the room's picture).

## Checking the program

`node check.mjs` (next to `server.mjs`) checks the storage without a network and prints `[space-clips] PASS`.
