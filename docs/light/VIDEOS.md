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
- **Length:** the performance at most ~57 s (about 1.2 s before the first note, 2.5–3.5 s of tail after the last); the tool adds the 2.4-s
  closing card (§1b), so the file stays at about a minute (`--dry` refuses a piece over 59 s).
- **Made by the tool, nothing to do by hand:** both formats (`--fmt both`, the default), the background, the hands' size and staying in the frame,
  the opening line and the closing card, −14 LUFS. Which file goes where: §10 and `VIDEO-POSTING-PROMPT.md`.
- **Files:** `tools/.out/videos/<piece>/handsong-<piece>-land.mp4`, `handsong-<piece>-port.mp4` and `post.md` (git-ignored: heavy). A posted or scheduled clip moves to `tools/.out/videos/published/<piece>/`.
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

## 7. The pipeline — a BATCH of clips, start to finish (any session; the founder: «a new window must know what to do»)
A batch = 5–7 clips made together, one publish for all of them, then one post a day. Every step below is required; nothing else is needed.
1. **Choose** the pieces from the repertoire list §9 (never a song already there as made or posted; new ones that pass §3 go into the list
   first) with the founder's agreement: what people search for now (season, anniversaries) and
   all year. Public domain or our own only. Check the notes against a published score where one exists (mfiles.co.uk keyboard PDFs read well);
   say in the piece's header which source and what was simplified.
2. **Write** `tools/perform/pieces/<id>.mjs` (format below; helpers `seq`, `up`, `chord` in `pieces/_lib.mjs`): header comment, `setup`, `hands`,
   `post.en` (title ≤ 100 chars, hook, how, credit) + `post.tags` (≤ 15, #handsong first). Mind §1b (hands in the frame, weight: never two
   continuous sounds in hold together) and §4–§5. The `id` is permanent: it becomes the song link.
3. **Song entry:** add the song to `apps/light/songs.js` SONGS — exactly the piece's setup (scale, key, field, hands, timbre, oct, fx) plus
   `v:1`, `title {en, ru}`, `by {en, ru}`, `group {L, R}` (each hand's sound group: lead, keys, winds, strings, pads, bass, other). Never change
   or delete an entry already in a post: change a sound or scale through `ALIASES`, retire a song through `ALIASES.song`.
4. **Plan:** `node tools/perform/perform.mjs <id> --fmt both --dry` → `PASS`, no WARN, «song link: ?song=<id> sets Light up as the clip», caption
   ≤ 2200. Fix the piece (or the entry) until it passes: «two bands at once» → hold for that hand or a simpler figure; «finger busy» → gaps.
5. **Record — one piece at a time, nothing else running on the laptop:** `node tools/perform/perform.mjs <id> --fmt both --shots --takes 4`.
   A take passes only with every note on pitch and in time; the tool keeps the best take, adds the opening line and closing card (§1b) and sets
   the loudness to −14 LUFS. If one format misses a note: back the file up, record that format again (`--fmt land|port`), keep the better. Camera
   frames far below ~2000 per take = the laptop is busy (wait) or the piece is too heavy (§1b) — never loosen the check. Check one shot by eye.
6. **Checks and publish (one for the batch):** after adding the entries to `songs.js`, add the ids to `PUBLISHED` (they will be in posts), then
   `node tools/site-pages.mjs --write` (the «Songs» page is made from songs.js), and run: `node tools/check-static.mjs`,
   `node tools/probe-browser.mjs --app light` (row «LIGHT song links»), `node tools/site-check.mjs`, `node tools/check-licences.mjs --write`,
   `node tools/name-index.mjs --write`, `node tools/probe-data.mjs`. Add each clip to §8. Write the commit message to
   `tools/.out/commitmsg-<run>.txt` and give the founder the commands (Claude Code never runs git unless the founder says so):
   `git add -A apps/light apps/site docs tools/perform tools/probes tools/site tools/site-pages.mjs THIRD-PARTY-LICENSES.md`,
   `git commit -F tools/.out/commitmsg-<run>.txt`, `git push origin dev` (the site), `git push origin dev:light-release` (Handsong — the song
   links work only after this). Then open `https://play.handsong.app/?song=<id>` once: the start card names the song.
7. **Post:** only after the publish. One clip a day through `docs/light/VIDEO-POSTING-PROMPT.md` (Claude on the founder's computer), order
   agreed with the founder (seasonal ones before their day); each post logged in `docs/light/VIDEO-LOG.md`. The profiles link to
   https://handsong.app/songs. Clips already posted are never re-cut or re-captioned.
8. **Record the batch:** a line per clip in §8, a short entry in `docs/light/HANDOFF.md` (LIGHT-n), lessons learned into these rules.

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
Note names are scientific (C4 = middle C, A4 = 440 Hz); the tool finds each note on Light's field and refuses one that is not there. In a
piece file a sharp or flat is written in ASCII (`F#4`, `Bb4` — either works); Light shows and the post lists the theory spelling (LIGHT-23).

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
| chords1–3 | lessons (LIGHT-24) | chords on C, both hands in hold, organ, Chromatic 4 a band; a caption per chord (name · notes · formula, `piece.captions`); 1 triads + I–vi–IV–V, 2 sevenths + ii–V–I, 3 sixths and ninths; one song link for all three (`piece.song:'chords'`); on the site's guide (§ Chords) | 2026-11-30, both formats, −14 LUFS |
| joy | Mason, «Joy to the World» (1839) | brass melody + synth bass, the second verse in a bigger hall | 2026-12-02, both 189/189 |
| deck | «Deck the Halls» (Welsh trad.; the climb in its common form) | two hands | 2026-12-02, both 149/149 |
| tannenbaum | «O Tannenbaum» (German trad.) | two hands | 2026-12-02, both 111/111 |
| hark | Mendelssohn, «Hark!» (1840; harmony simplified) | two hands | 2026-12-02, both 170/170 |
| birthday | Hill, «Happy Birthday» (1893; from memory, even pickups) | kalimba + organ in hold, the second time an octave up | 2026-12-02, both 105/105 |
| lullaby | Brahms, «Wiegenlied» (1868; the last ornament left out) | two hands | 2026-12-02, both 99/99 |
| elise | Beethoven, «Für Elise» (1810), the opening | both hands in hold, Chromatic in B, broken chords | 2026-12-02, both 135/135 |
| together | our own | the effects hand driving two and three effects at once (LIGHT-28), captions | 2026-12-02, both 46/46, the effects ended as planned |
| mode-dorian, -phrygian, -lydian, -mixolydian, -harmonic-minor | series §9b, our own tunes | strings held + reed, five captions | 2026-12-02, both formats, 62–65 notes each |

Lessons: Light reads the note (and the theremin's pitch) at the pinching finger's TIP — the tool places the tip at the planned height (the
theremin had played ~0.5 semitone sharp). In note mode a person takes the nearest band — the «free finger» choice is for hold only.
Carol (2026-11-29): when a held chord moves to another band, let every finger go at least ~250 ms before the next chord (at 120 bpm 0.15 beat =
75 ms was too short: the left hand's notes went missing in every take); a long-tailed sound (strings) hides the gap. On a busy computer the
camera frames stall (gaps of seconds) — record again later.
Chords (2026-11-30): in the Chromatic scale (4 a band) a major third is one band, so C, E and A♭ fall on the same finger — a voicing gives each
hand notes on different fingers; the augmented triad cannot be held with two hands. Captions: `captions:[{ beat, beats, text, sub }]` (card kind `cap`).
Batch of 2026-12-02: misses were the laptop's load, not the pieces — with Chrome and other programs closed 25 of 25 clips passed on the first
run. An `fx` event's effect may be an array (several at once; `to` = the first one's end, the rest move by the same amount); every take compares
where the effects ended with the plan (0.1). `--end-only` redraws a finished clip's closing card (the sound is copied).

## 9. Repertoire — every song made or planned (look here before choosing; a song is never made twice)
The founder (2026-11-30): one list, so clips never repeat. Status: **posted** (in VIDEO-LOG) · **made** (clips ready, not posted yet) ·
**planned** (agreed for the next batch) · **idea**. When a clip is made, move its line up and add it to §8; when posted, mark it posted.
The `id` is the piece file and the song link (`play.handsong.app/?song=<id>`) — permanent.

| Song | Composer / source | id | Status | What it shows |
|---|---|---|---|---|
| Canon in D | Pachelbel, c. 1680 | canon | posted | two hands, synth bass + organ |
| Amazing Grace | trad., tune New Britain 1829 | grace | posted | theremin + effects hand |
| Nocturne | our own | nocturne | posted | hold chords + kalimba |
| Echoes | our own | echoes | posted | one note a row, SuperSaw, echo |
| Carol of the Bells (Shchedryk) | Leontovych, 1916 | carol | posted | bell figure (electric piano) + hold strings |
| Jingle Bells | Pierpont, 1857 | jingle | posted | round bass + electric piano, echo on the beat |
| Silent Night | Gruber, 1818 | silent | posted | electric-piano chords + organ, both hold |
| We Wish You a Merry Christmas | English trad. | wewish | posted | round bass + reed in hold |
| Ode to Joy | Beethoven, 1824 | ode | posted | kalimba + hold strings |
| Auld Lang Syne | Scottish trad. | auld | posted | round bass + organ |
| Chord lessons 1–3 (triads; sevenths; sixths and ninths) | lessons | chords1–3 (link `chords`) | made | captioned chords, both hold — on the guide; may be posted |
| Joy to the World | Lowell Mason (arr.), 1839 | joy | made | brass + synth bass |
| Deck the Halls | Welsh trad. | deck | made | two hands |
| O Christmas Tree (O Tannenbaum) | German trad. | tannenbaum | made | two hands |
| Hark! The Herald Angels Sing | Mendelssohn, 1840 | hark | made | two hands |
| Happy Birthday to You | Hill sisters, 1893 (public domain) | birthday | made | kalimba + organ chords |
| Together | our own | together | made | several effects at once, captions |
| Modes in a minute: Dorian, Phrygian, Lydian, Mixolydian, harmonic minor | lessons, our own tunes | mode-dorian … mode-harmonic-minor | made | §9b |
| Twinkle Twinkle Little Star | French trad. («Ah! vous dirai-je, maman») | twinkle | planned | for children and parents |
| Für Elise (opening) | Beethoven, 1810 | elise | made | both hold, electric piano |
| Swan Lake (theme) | Tchaikovsky, 1876 | swanlake | planned | — |
| Lullaby (Wiegenlied) | Brahms, 1868 | lullaby | made | two hands |
| Morning Mood | Grieg, 1875 | — | idea | major pentatonic (opening sure) |
| Largo (New World) | Dvořák, 1893 | — | idea | pentatonic (opening sure) |
| Prelude in C (WTC I) | Bach, 1722 | — | idea | hold, arpeggios |
| Sakura | Japanese trad. | — | idea | notes to check |
| In the Hall of the Mountain King | Grieg, 1875 | — | idea | speeding up (notes to check) |
| Greensleeves | English trad. | — | idea | notes to check |
| Danny Boy (Londonderry Air) | Irish trad. | — | idea | theremin (notes to check) |
| The Swan | Saint-Saëns, 1886 | — | idea | the theremin classic (notes to check) |
| Gymnopédie No. 1 | Satie, 1888 | — | idea | slow, hold |
| The Blue Danube (theme) | J. Strauss II, 1866 | — | idea | waltz |

- **Never:** protected songs and themes (films, games, pop — e.g. «Hallelujah» by Cohen, «Katyusha» by Blanter), or a brand in a title (a
  folk tune known from a game is named by its folk name only). A modern arrangement's own parts are not taken — only the original melody.
- **Notes:** check against a published score where one exists (mfiles.co.uk); otherwise only tunes known for certain.
- **Titles and tags:** the piece's well-known name + «played in the air — no instrument, just hands | Handsong».

## 9b. Series «Modes in a minute» (the founder, 2026-11-30) — five made 2026-12-02, the rest planned
One clip per mode Light offers: its sound, how it is built, its mood, where it is heard. The current format, no voice: captions in the
clip (`piece.captions`, as the chord lessons), the full story in the post text. English. Both formats, 45–60 s, ids `mode-<scale id>`.
- **In the clip:** the hook line names the mode and its colour («Dorian — minor with a bright sixth»); the scale up and back, slow, each note
  captioned with its name and degree, then the step pattern (W W H …); the colour note against the tonic (left hand holds tonic + fifth in
  hold), captioned («the ♮6 is what makes Dorian»); a short tune in the mode over a drone or chords — our own, or a public-domain tune known
  in that mode — with one caption of mood words; at most ~6 captions, each on screen long enough to read; the closing card.
- **In the post:** what it is, the formula from the major scale (degrees as `spelling.js` spells them), the mood, where it is heard
  (public-domain works by title; a modern song only named as a fact, never played; never a brand in the clip title).
- **Facts:** every formula, name and example checked (spelling.js for notes; a published source for «where it is heard»).
- **Order** (most searched first): dorian, phrygian, lydian, mixolydian, harmonic-minor, blues, major-penta + minor-penta (one clip),
  whole-tone, phrygian-dominant, double-harmonic, hungarian-minor, locrian, melodic-minor, harmonic-major, melodic-major; major +
  natural-minor (one clip, «the two everyone knows»). Chromatic is not a mode — left out.
- **Made 2026-12-02:** dorian, phrygian, lydian, mixolydian, harmonic-minor (`pieces/_modes.mjs`: `piece(id, title, m, post)`). A 7-note scale holds only
  chords on different fingers: 1 3 8 · 1 4 6 · 2 5 7 · 2 4 7 · 2 4 · drone 1 8. Each has its song link; the songs page does not list them, so a piece
  with `lesson:'mode'` closes with «Try this mode yourself … play.handsong.app» and the post says the same. Blues and pentatonics need other chords.
- **Links, if the founder wants:** «play in this mode yourself» = a songs.js entry per mode; add ALL the series' entries in ONE Light change
  before the first clip (the modes are known in advance), so the clips then go out without a Light release. Later: the clips in the
  guide's «Scales» section (as the chord lessons).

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
