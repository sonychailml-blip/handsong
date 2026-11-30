# Videos of Light played by hands — the house rules (LIGHT-17, 2026-11-29)

Short clips for TikTok, Instagram Reels, YouTube Shorts and YouTube that show **Handsong (Light)** played with the hands. A new session that
makes clips reads this file first, top to bottom, and follows it; nothing here is optional unless it says so. Tool: `tools/perform/`
(`docs/core/TOOLS.md`, line «LIGHT-17 addition»). Posting language: **English only** (the founder, 2026-11-29).

## 0. Why we make them — every clip serves all three
1. **Show what Light can play.** Real music, beautiful, with Light's features visible (§3).
2. **Teach.** A viewer can repeat the clip in Light: its post lists every setting in Light's own menu words, the steps before pressing
   record, and each hand's notes as Light labels them (§6). So a clip may never do anything a person cannot do in the real app (§1).
3. **Be found, by volume and steadiness.** Many clips, posted regularly on all three platforms, so people keep coming across Handsong.
   The pipeline (§7) is built so any session can turn a piece into two clips and a ready post in one run; the founder's tactic is
   quantity with a steady rhythm, never at the cost of rules 1–2.

## 1. Only what a person can do in the real app (never break these)
- **The real app plays.** Light's own page, unchanged, in Chrome. The tool only answers MediaPipe's question «which hands are in this camera
  frame?» with planned hands. Light then plays, draws and records exactly as for a person. Nothing is generated, added or edited afterwards.
  Every note comes from a finger through Light's own laws (pinch, field, volume, depth, effects hand). The tool never writes Light's state
  during a take; a check that the tool cannot fake (Light's own note calls compared with the score) proves each take.
- **A hand's role is fixed for the whole take** unless a person could change it: Light's menus open only when no hand has been seen for
  0.7 s, so a change of a hand's function, the field, the scale, the key or a sound between phrases (`events`) is made with **both hands out of
  the frame**. The tool enforces it: no note may sound within 1.5 s of a change (the plan refuses), and the hands leave the frame and come
  back by themselves. Today Light has no way to switch one hand's role while the other plays — so no clip does it. (If the founder wants it,
  it is a Light feature first; see §10.)
- **Before the record button** a person may set things up; the post says how (§6): the effects as the effects hand leaves them (`setup.fx`);
  when both hands play notes, that means: set one hand to «Effects», adjust, set it back — before recording. The hand setup («Set up again»)
  standing back from the camera (the tool keeps a near size: §2). A note played before recording (the tool's silent sound check builds a
  sound's voices, so its first note is not late — a person who plays a note before recording gets the same).
- **Light's own clip button records** (3-2-1, MP4 H.264 + AAC, at most 60 s). The clip shows the canvas, the bars and the «handsong.app»
  mark; the menus are not in it (Light's normal behaviour).
- **Precision a person has.** Notes land on camera frames (17–33 ms apart), volume and reverb follow smooth hand moves, the effects hand
  moves to a value. Never use a feature through a path a person has no access to (probe hooks, direct state writes, hidden settings).

## 1b. Rules added 2026-11-30 (the founder)
- **The hands stay in the frame.** A viewer must see what the hands do: the tool moves a hand in from the left or right edge (live.js), so it plays
  a little softer at its loudest; the clip's loudness is set afterwards (below). Hands at the very top or bottom bands may still touch the edge.
- **Loudness afterwards:** every clip is normalised to −14 LUFS (where YouTube, TikTok and Instagram bring clips), true peak ≤ −1.5 dBTP, linear
  when the headroom allows (perform.mjs, two-pass ffmpeg loudnorm; the picture is copied untouched). The log line «loudness: X → −14 LUFS».
- **A song link in every new post:** `https://play.handsong.app/?song=<id>` opens Handsong set up as the clip (apps/light/songs.js, LIGHT-19).
  perform.mjs checks the entry equals the clip's setup before the post carries it; a new piece needs its entry there (and a Light publish) first.
- **An opening line and a closing card, English only** (the founder): «Played in the air — no instrument» on top for the first 2.7 s (a piece may set
  its own in post.en.overlay), and a 2.4-s card at the end (the emblem, «hand·song», «Play this song yourself — free, in your browser»,
  handsong.app/songs). Drawn by tools/perform/card.html (our fonts), put on by ffmpeg after the take (perform.mjs brandClip; --no-brand to skip;
  --brand-only for a clip recorded before — once). The performance is untouched.
- **The profiles' link:** handsong.app/songs (the songs page) — in each post «Song link in the description / bio».
- **Weight:** continuous sounds (flute, strings, soft lead, brass, the pads — the «breath» and pad engines) each keep their oscillators running on
  every voice that ever played them. Two of them together, especially in hold (several voices each), starve this laptop while recording (Silent
  Night: strings + flute, then flute alone in hold, both failed). Pair one of them with a struck or light sound (electric piano, kalimba, guitar,
  organ, reed, the basses).

## 2. The look (the same in every clip)
- **Background:** the fake camera shows a still, dark, warm ground (Light's start colours, lighter, because Light dims the camera picture):
  a radial gradient from #4e3e30 at the centre (slightly above the middle) to #16120f at the edges, 1280 × 720 at 60 fps, written by the
  tool (`tools/.out/perform/bg-1280x720-60.y4m`). No other background, no camera image of a person.
- **Formats:** every piece in **both**: landscape 1280 × 720 (YouTube) and portrait 720 × 1280 (TikTok, Reels, Shorts). 720p because this
  laptop cannot encode 1080p while playing (measured: 13 camera frames a second and notes up to 0.47 s late at 1080p; 42–52 frames a second
  and every note within +60 ms at 720p). On a faster machine `--scale 1` gives 1080p (the takes must still pass).
- **Hands:** a natural size through the hand setup Light keeps per camera (near 0.2 in landscape, 0.15 in portrait — a person standing a
  little back). They rise into the frame before the first note and leave after the last.
- **Length:** at most 58 s: about 1.2 s before the first note, 2.5–3.5 s of tail after the last.
- **Files:** `tools/.out/videos/<piece>/handsong-<piece>-land.mp4`, `handsong-<piece>-port.mp4` and `post.md` (git-ignored: heavy).
  Working files (screenshots of the kept take, sound per second): `tools/.out/perform/<piece>/`.

## 3. The music
- **Beautiful first.** Music people want to hear to the end, not a demo of switches. Melodic, phrased, with a shape (quiet → fuller →
  a peak → a soft end).
- **Rights:** public domain only (the composer died more than 70 years ago — in practice music published before about 1900 — or traditional
  tunes), or **our own** pieces. Never a protected song, film, game or advert theme, however renamed. The arrangement is ours. A traditional
  tune known from a protected recording is played from the traditional melody, never from that recording's arrangement.
- **Check the notes.** Only play a melody whose notes and rhythm are known for sure; if unsure, compose an original. A wrong famous tune
  is worse than a good new one.
- **Show the features across the series** (each clip one or two, named in its post): two hands with two sounds; four notes a band; one note
  a row (the finger picks the octave); hold (a held finger is a held note; chords built while moving); the theremin (glides, the hand's own
  vibrato); the effects hand (echo DLY, vibrato VIB, tremolo TRM, brightness BRT); volume = the hand's horizontal; reverb = the hand's
  distance (the points grow as it comes near).
- **Always use dynamics:** shape the volume (phrases swell, sections grow, the end fades) and the reverb (drier in quick passages, bigger on
  long notes and the last chord). Viewers see the hand move and hear it — that is the demonstration.

## 4. Sound for phones (measured)
Most people listen on a phone speaker, which gives almost nothing below ~300 Hz. The tool measures every clip «as a phone hears it» (two
high-pass stages at 280 Hz) beside the plain loudness.
- **No bass below about A2 on its own.** «Round bass» at D2: −30 dB plain, −56 dB on a phone (inaudible). Play bass lines at D3–D4,
  prefer «Synth bass» (−32 dB on a phone at A3), and keep that hand farther out (Light's volume is amplitude ∝ v²: 0.85 instead of 0.6 is
  +6 dB).
- **Balance the hands:** the bass alone within about 4–6 dB (phone) of both hands together (Canon v2: −30 dB alone, −24…−26 together).
- **Timbres** (one note held 1.2 s, dry, volume 0.7, 2026-11-29; «phone» = mean loudness while held; tail = until 30 dB down):

| Timbre | Phone dB | Tail | Use |
|---|---|---|---|
| light/strings (A4) | −26.5 | > 2 s | long notes, chords (hold); blurs quick notes |
| light/brass | −28.0 | 1.35 s | melodies, fanfares |
| light/soft-lead | −28.3 | 1.2 s | melodies |
| solo.organ | −28.5 | 0.95 s | melodies, clear lines (Canon) |
| solo.breath-flute | −28.6 | 1.25 s | theremin, slow melodies |
| solo.kalimba | −28.6 … −32.6 | 0.25–0.7 s | bright quick melodies (its uneven strikes fixed at CORE-32, 2026-11-30) |
| solo.pad | −28.8 … −31.4 | 1.3–1.6 s | soft chords |
| solo.reed | −30.1 | 0.95 s | melodies |
| light/pad-warm / glass / breath | −30 … −37 | > 2 s | slow chords only — **heavy for this laptop** (camera frames drop while recording) |
| solo.supersaw (Light's default) | −32.0 | 1.0 s | synth lines, with echo |
| light/bass-synth (A3) | −32.3 … −33.5 | 1.3 s | bass lines (D3–D4) |
| light/bass-round (A3) | −34.9 … −36.5 | 0.75–1.35 s | warm bass, only with a louder hand |
| light/bass-pluck (A3) | −39.4 … −40.3 | 1.05 s | too quiet on a phone |
| solo.firefly | −41 (decays) | 0.3 s | soft plucked keys, needs a loud hand |
| solo.guitar | −43 (decays) | 0.6 s | quiet on a phone |

- **Tails decide the sound:** quick notes need a short tail (kalimba, organ, reed); long tails (strings, pads) only for long notes and chords.
  Reverb adds to the tail: lower it in quick passages.
- **Light's start values:** delay 25 %, vibrato 0.2, tremolo 0, brightness 1 — set them per piece in `setup.fx` (Canon: delay 8 %).
- **The echo repeats every 0.35 s** (feedback 0.45): at 86 bpm on the eighths, at 171 bpm on the quarters. With the echo up, choose the
  tempo for it, or keep it low.

## 5. How the hands play (what the tool does; what a piece must respect)
- **Notes, four notes a band:** the band is read at the pinching finger's TIP, the note from the finger (index = the band's lowest).
  Moving a held finger into another band changes its note, so a jump to another band leaves ~190 ms for the hand to move; notes in one band
  are legato (the next finger lands before the last lifts). A note found in two bands (the field repeats an octave's top) is played in the
  nearest band.
- **One note a row (`field:'rows'`):** the row is the scale degree, the finger the octave (index the lowest; the field may show the
  octave's top as an extra top row). Two fingers on one row = a note and its octave. Shift the hand's octaves (`oct`) so the piece's low
  octave is the index finger.
- **Hold:** each held finger keeps its note while the hand moves; a new finger takes the note under the hand now (LIGHT-15). Simultaneous
  notes need different fingers (the tool picks the free finger when a note exists in two bands); keep common tones down across a chord change.
- **Theremin:** the fingertip's height is the pitch (continuous; lines mark the notes). Glide within a phrase (`slide`), re-pinch for
  repeated notes and new phrases, the hand's own vibrato on long notes (`vib`).
- **Effects hand:** a finger's pinch takes that effect (index DLY, middle VIB, ring TRM, little BRT); up raises it, down lowers it (0.7 of
  the frame height = the whole range); the value stays after the release. Write the target (`to`); the tool works out the travel.
- **Volume** = the playing hand's horizontal (one hand: quiet at its inner edge, loud at the outer; both hands playing: each loudest at its
  own outer edge, quietest in the middle). **Reverb** = the hand's distance (near = dry), by Light's depth law (the hand setup's when kept).

## 6. The post (the lesson) — written with every clip
`perform.mjs` writes `tools/.out/videos/<piece>/post.md` (English): the YouTube title and one caption used on all three platforms (≤ 2200
characters; the tool refuses longer):
1. the hook (the piece's `post.en.hook`: what the viewer sees and hears, one or two sentences);
2. «▶ Play it yourself, free, in your browser: https://play.handsong.app»;
3. **Settings in Handsong** — read from Light itself, in its menu words: Key · Scale · Field; each hand's function, sound and octaves;
4. **Before you press record** — generated: the effects levels (and, when both hands play, how to get the effects hand and back), the
   optional hand setup, the record button;
5. **The notes** — generated from the take's plan, as Light labels them: note + the band's octave number (four notes a band), note +
   finger (one note a row), note names (theremin); a line per phrase, repeats as «×n»;
6. how to play (the piece's `post.en.how`: where each hand goes, what moves make the dynamics, what the effects hand does and when);
7. the music's source and status (`post.en.credit`: composer, year, «public domain», or «Handsong original»);
   **Honest without hurting reach (the founder, 2026-11-29):** no post, title or hook says or suggests that a person's hands were filmed
   («I played this in front of my camera», «played by me»); write what Handsong does and what the viewer can do. No extra «how it was made»
   line and no platform «AI-generated» label (the clip is the app's own recording, with no realistic people or scenes).
8. hashtags (`post.tags`, at most 15: #handsong first, the piece's name, the feature, a few broad ones).
Never edit post.md by hand: change the piece file and run `--post-only`, so post and clip always agree.

## 7. The pipeline (any session, start to finish)
1. **Choose** a piece from §9 (or a new one that passes §3), note which feature it shows. Prefer what people search for now (season,
   anniversaries, trends) — with the founder's agreement on the list.
2. **Write** `tools/perform/pieces/<id>.mjs` (format below): the header comment (title, composer, year, why it is free, what it shows),
   `setup`, `hands`, `post.en` + `post.tags`.
3. **Plan:** `node tools/perform/perform.mjs <id> --fmt land --dry` — no WARN, no PINCH CHECK, ≤ 58 s; post.md written.
4. **Record:** `node tools/perform/perform.mjs <id> --fmt both --shots --takes 3`, or several pieces: `PIECES="a b c" sh tools/.out/perform/run-all.sh`
   (log beside it). A take passes when every planned note sounded on pitch and in time (onset within +60 ms); the best take is kept. On a
   busy computer run again later; never loosen the check.
5. **Look and listen by numbers:** the shots in `tools/.out/perform/<id>/`; the phone loudness per second (hands balanced, no holes).
6. **Hand over / post:** the folder `tools/.out/videos/<id>/` holds everything. Add the clip to §8 (and later to the posting log).
7. **Rhythm:** the founder decides how often to post; prepare clips ahead (a week's worth), seasonal ones early.

**Piece format:**
```js
const POST={ tags:['handsong', …], en:{ title, hook, how, credit } };
export default {
  id, title, bpm, lead:1.2 /* s before beat 0 */, tail:3 /* s after the last note */, post:POST,
  setup:{ scale:'major'|'natural-minor'|'dorian'|'major-penta'|…, key:0…11 (C=0), field:'rect'|'rows',
          hands:{ L:'note'|'hold'|'therm'|'fx', R:… }, timbre:{ L:id, R:id }, oct:{ L:n, R:n }, fx:{ dly, vib, trm, bri } },
  events:[ { beat, timbre:{…}, hands:{…}, fx:{…}, … } ],   // only between phrases: both hands leave the frame (no note within 1.5 s)
  hands:{
    R:{ notes:[ [name | [chord], beat, beats, { gap, slide, vib, glide, band }] ], vol:[[beat, 0…1]], rev:[[beat, 0…1]] },
    L:{ x:0.2, fx:[ { beat, fx:'dly'|'vib'|'trm'|'bri', to:0…1, beats } ] } } };
```
Note names are scientific (C4 = middle C, A4 = 440 Hz); the tool finds each note on Light's field and refuses one that is not there.

## 8. Clips made
| Piece | Source | Shows | Status |
|---|---|---|---|
| canon | Pachelbel, Canon in D (c. 1680) | two hands, synth bass + organ, four notes a band, volume and reverb shapes | v2 2026-11-29, both formats, post |
| grace | «Amazing Grace», tune New Britain (1829) | theremin (glides, vibrato), effects hand (echo, tone, vibrato) | 2026-11-29, both formats, post |
| nocturne | our own | hold: strings chords built finger by finger while moving; kalimba melody | 2026-11-29, both formats, post |
| echoes | our own | one note a row (finger = octave, octave chord), SuperSaw, echo on the eighths, tremolo, tone | 2026-11-29, both formats, post |
| carol | Leontovych, «Shchedryk» / Carol of the Bells (1916) | the bell figure on the electric piano in one band (first on the kalimba — uneven, replaced) (octave +1), the falling bass in hold on strings (pairs), a long crescendo, the bells drifting away | 2026-11-29, both formats, post |
| jingle | Pierpont, «Jingle Bells» (1857), the chorus | both hands: round-bass «boom-chick» + electric-piano melody (the founder chose both), the echo on every quarter (171 bpm = 0.35 s), the second chorus an octave up and louder, the end into a big hall | 2026-11-29, both formats 167/167, post |
| silent | Gruber, «Silent Night» (1818) | both hands in hold: electric-piano chords + organ melody (the dotted rhythm needs a held note while the hand moves), the second verse an octave up | 2026-11-30, both 170/170, −14 LUFS, song link |
| wewish | «We Wish You a Merry Christmas» (traditional) | round bass + the reed in hold, the echo on every beat, the second time an octave up | 2026-11-30, both 175/175, −14 LUFS, song link |
| ode | Beethoven, «Ode to Joy» (1824) | the kalimba (fixed at CORE-32) + strings chords in hold | 2026-11-30, both 113/113, −14 LUFS, song link |
| auld | «Auld Lang Syne» (traditional; for New Year's Eve) | round bass + organ melody, the last phrase into a big hall | 2026-11-30, both 93/93, −14 LUFS, song link |

Lessons: Light reads the note (and the theremin's pitch) at the pinching finger's TIP — the tool places the tip at the planned height (the
theremin had played ~0.5 semitone sharp). In note mode a person takes the nearest band — the «free finger» choice is for hold only.
Carol (2026-11-29): when a held chord moves to another band, let every finger go at least ~250 ms before the next chord (at 120 bpm 0.15 beat =
75 ms was too short: the left hand's notes went missing in every take); a long-tailed sound (strings) hides the gap. On a busy computer the
camera frames stall (gaps of seconds) — record again later.

## 9. Ideas for the next clips (2026-11-29, to be chosen with the founder)
Public domain, searched for, suited to a feature. «Sure» = notes and rhythm known for certain; «check» = verify before playing.
- **December first** (searches peak now): «Carol of the Bells» / «Shchedryk» (Leontovych, 1916; ostinato in hold + melody) — sure;
  «Silent Night» (Gruber, 1818; theremin or strings) — sure; «Jingle Bells» (Pierpont, 1857; two hands, bright) — sure; «Auld Lang Syne»
  (traditional; New Year's Eve; pentatonic) — sure; «We Wish You a Merry Christmas» (traditional) — sure.
- **All year:** «Für Elise» (Beethoven; Light's chromatic scale) — sure (opening); «Ode to Joy» (Beethoven; one note a row) — sure;
  «Morning Mood» (Grieg; major pentatonic, flute) — sure (opening); Dvořák's «Largo» (New World; pentatonic, theremin) — sure (opening);
  Bach's Prelude in C (hold, arpeggios) — sure (pattern); «Sakura» (Japanese traditional; kalimba) — check; «In the Hall of the Mountain
  King» (Grieg; speeding up and growing) — check; «Greensleeves» (traditional; chromatic) — check; «Danny Boy» / «Londonderry Air»
  (traditional; theremin) — check; «The Swan» (Saint-Saëns, the classic theremin piece) — check.
- **Never:** protected songs and themes (films, games, pop — e.g. «Hallelujah» by Cohen, «Katyusha» by Blanter), or a brand in a title (a
  folk tune known from a game is named by its folk name only).
- **Titles and tags:** the piece's well-known name + «played in the air with hands» / «no instrument» / «theremin in a browser».

## 10. Posting (by the founder, or by Claude in the founder's browser)
- The accounts are @handsongapp on YouTube, TikTok and Instagram (avatar and banner: `tools/design/social/`, SITE-6/7).
- Per clip: YouTube Shorts and TikTok and Instagram Reels get the portrait file; YouTube (long form) the landscape file; the same title and
  caption from post.md.
- **Claude may post only through the founder's own logged-in browser** (Claude in Chrome, or the desktop app's browser / computer use),
  and only after the founder approves each post or an explicit batch (which clips, which platforms, which day). Posting publishes: never
  without that approval; never a login, password or code typed by Claude; never comments, likes, follows or messages on the founder's behalf.
- **The prompt** for Claude on the founder's computer: `docs/light/VIDEO-POSTING-PROMPT.md` (replace `<PIECE>`). The log of every post
  (date, piece, platform, format, link): `docs/light/VIDEO-LOG.md`.
- A possible Light feature (not decided): switching one hand's role while the other plays — a gesture or a control; until it exists, no
  clip pretends it.
