# PLAN — JAM track (Handsong Jam, code id `jam`, `apps/jam/`)

## The idea (the founder, 2026-12-13)
A new, separate app built on Light: **the program hears the music that is playing** — through the microphone, or straight from a browser tab
— and tunes its scale and key to it by itself, so that **whatever the hands play fits the music**. Light and the other apps must not change.

## The main question: one key for the song, or every chord?
Both, in two layers — each does what it is good at:

| Layer | Memory | What it moves | Why |
|---|---|---|---|
| **Key** | slow: two memories, 8 s and 3 s; a new key must win in both | the note field (key + scale) | A field that jumped with every chord could not be played: the hand would land on a different note each bar. A key holds for minutes. |
| **Chord** | fast: 0.45 s | nothing — its notes **glow** on the field | Shows where the strongest notes are right now, without moving anything. |
| **Tuning** | 10 s | A4 (e.g. 440 → 432 or 446) | An old record or a detuned piano would otherwise beat against every note. |

**Why the pentatonic is the default.** In a major key, the major pentatonic (1 2 3 5 6) has no 4th and no 7th — the two notes that clash with
the I and the V chord. In minor, the minor pentatonic (1 ♭3 4 5 ♭7) leaves out the 2nd and ♭6. So against almost any chord of the key, no note
of the field is a wrong note. «The whole scale» (major / natural minor) is one tap away for people who want every note.

**Modulation.** A real key change is followed in about 9 s (measured on a synthetic C → E♭ change: 8.8 s). Faster would also follow borrowed
chords and passing dominants (tested: they then flipped C major to F). The field moves only when no hand is sounding (or after 3 s at most), with
a short toast «Now in E♭ major».

**The relative major / minor** (C major ↔ A minor: the same seven notes) needs a larger lead to switch — the field is the same notes anyway
(the pentatonics of C major and A minor are the same five notes).

## How it hears (pure, `apps/jam/pure/hear.js`; written from the published methods)
1. The analyser's spectrum (FFT 16384, about 3 Hz a bin at 48 kHz), ten times a second.
2. Peaks over the local floor; each to its nearest equal-tempered pitch class; a peak at 2×, 3×, 4× a stronger lower peak counts little
   (an overtone). → a 12-value **chroma** (Fujishima 1999) and a bass chroma (below 250 Hz).
3. **Key:** correlation of the remembered chroma with the 24 Krumhansl–Kessler key profiles (Krumhansl & Kessler 1982).
4. **Chord:** templates (major, minor, 7, m7, maj7, dim, sus4) on the short memory, the bass as a hint toward the root.
5. **Tuning:** the circular mean of every peak's offset from the nearest note.
6. Jam's own notes: a microphone hears them too; while a hand sounds, a frame counts 0.3 (headphones are better — the sheet says so).

## Sources
- **Microphone** (any device): getUserMedia with echo cancellation, noise suppression and auto gain OFF (they distort music).
- **A browser tab** (Chrome and Edge on a computer): getDisplayMedia; the person picks the tab and ticks «Share tab audio». The tab's picture is
  switched off at once and never read. Phones cannot share a tab (the option is not shown there). System sound / other apps: not possible from
  a web page in general (Chrome on Windows can offer «the whole screen + system audio» — the same button covers it when the browser offers it).
- **Privacy (rule #33):** the sound goes into an analyser and nowhere else — never to the speakers, never recorded, never stored, never sent.
  The start card says so in all eight languages.

## What the person sees
- The **pill** at the top while playing: «Listen to the music» → «Listening…» → «E minor · Am» (+ a level dot). A tap opens the sheet.
- The same line under the scale when the controls show.
- The **Listen sheet**: source (Nothing / Microphone / A browser tab), «Jam hears» (key, chord, level), notes on the field (Pentatonic — safest /
  The whole scale), Follow the key, Tune to the music (A4), Light up the chord's notes.
- Once, after the first lesson: a card «Play along with any music» — Listen with the microphone / Listen to a browser tab / Not now.
- A key or scale picked by hand pauses the following (toast; «Follow the key» turns it back on).

## Not done / later (ideas, by value)
1. A real-music test set (songs with drums and voice) — the synthetic set and our own clips pass (14 of 16 clips exact; Für Elise reads as
   E major for A minor, Ode to Joy as F♯ minor for D major — both share most notes with the right key).
2. Modes beyond major / minor (Dorian, Mixolydian — a blues or a modal song); the profile has them, the hearing does not choose them yet.
3. A beat (tempo) for later features (an arpeggio in time).
4. Its own share picture and site page; its own address (jam.handsong.app).
