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
- **Privacy (rule #33):** the sound goes into an analyser — never recorded, never stored, never sent. Since JAM-5 a tab's sound may also be
  played to the speakers by Jam itself (Ahead, below); a microphone never is. Since JAM-9 a clip the person records carries the tab's music (a switch, on by default); never a microphone.
  The start card says so in all eight languages.

## What the person sees
- The **pill** at the top while playing: «Listen to the music» → «Listening…» → «E minor · Am» (+ a level dot). A tap opens the sheet.
- The same line under the scale when the controls show.
- The **Listen sheet**: source (Nothing / Microphone / A browser tab), «Jam hears» (key, chord, level), notes on the field (Pentatonic — safest /
  The whole scale), Follow the key, Tune to the music (A4), Light up the chord's notes.
- Once, after the first lesson: a card «Play along with any music» — Listen with the microphone / Listen to a browser tab / Not now.
- A key or scale picked by hand pauses the following (toast; «Follow the key» turns it back on).

## JAM-2 — any mode, the glow that stays visible, own notes known (the founder, 2026-12-13)
- **The mode** (a third layer, above the key): which notes the song uses and which is home — any of 16 of Jam's 12-note scales (major, natural
  minor, the church modes but Locrian, harmonic / melodic minor and major, Phrygian dominant, Hungarian minor, double harmonic, blues, the two
  pentatonics). The SET by likelihood over a 20 s memory (a scale's notes share 1 − ε of the music, the rest ε: a smaller set wins only when the
  music really leaves notes out); the HOME by the bass, the chord most heard (its third), the note most heard, the key profile; a small prior for
  the common modes. The blues form (major chords on I and IV, a minor third in the tune) is told apart by name. Once heard, the mode governs the
  field; before it (≈ 10 s), the key's major / minor. A modulation: a 6 s memory whose best set (2+ notes apart) holds 5 s moves the mode (≈ 9.5 s).
- **«Pentatonic — safest»** = the mode's pentatonic when all five lie in it (major, Lydian, Mixolydian → major pentatonic; minor, Dorian, Phrygian,
  blues, harmonic minor → minor pentatonic); a mode without one (Hungarian minor, Phrygian dominant…) is shown whole — its notes are the song's.
- **Own notes known** (a microphone): the notes Jam's hands sound now, their fifths and thirds, are taken out of what is heard.
- **The glow** (the founder chose «a frame» of three): fits the chord = a teal frame + light fill; sounding = the amber fill inside it — both seen.
- Measured: synthetic songs 12/12 (59/60 over five melodies), our clips 16/16 by mode (14/16 by the key alone).

## Next (the founder's order, 2026-12-13)
- **JAM-3 Help — done:** each chord splits the field's notes into chord notes, colours (9ths, 13ths) and «avoid» notes (a semitone above a chord
  note); levels Free / Resolve (default: an avoid note held > 0.3 s slides to the chord note below) / Mute / Chord only; the avoid notes dimmer.
- **JAM-4 Chords — done:** 19 shapes (+ 6, m6, add9, m(add9), 9, m9, maj9, m7♭5, dim7, aug, 7sus4, sus2), each with a cost by how rare it is (a
  triad wins a tie; a sixth or a ninth must be clearly there); the harmony read from the middle register (a tune above counts less); the BASS LINE =
  the lowest clear note, trusted by how long one note has held (`lowTau` 1.2 s, `bassTrust` = steadiness × presence): a held bass names the root
  of an ambiguous set (C6 / Am7, Dm6 / Bm7♭5, dim7) and favours its chord a little; a walking line's passing notes spread over the memory and count
  little; no bass = the notes alone; inversions keep their chord. A harmony change (the frame unlike the memory, two frames running) turns the
  chord memory faster (0.12 s). Measured (synthetic, the right notes): root bass 98 %, inversions 81 %, walking 97 %, no bass 95 %, loud voice
  97 %, the new shapes 91–93 %; first right in 0.2–0.5 s.
- **JAM-5 Ahead for a tab — done:** a tab is asked with `suppressLocalAudioPlayback` (the browser keeps it silent); when the browser honours it
  and the shared surface is a TAB (a whole screen's sound holds Jam's own output — playing it back would echo), Jam plays it: source → delay
  (`aheadS` 0.4 s while Ahead is on, 0 when off; a 40 ms fade over the jump) → «Music volume» → speakers. The hearing runs on the undelayed
  sound; what it hears is told `aheadS − leadS` (0.1 s) late, so a change shows about when it is heard (the hearing's own delay leadS ≈ 0.3 s).
  The video runs 0.4 s ahead of its sound (said in the sheet). A browser that plays the tab itself: Jam plays nothing, the sheet says so.
- **JAM-6 Rhythm — done** (an option, off by default; the Listen sheet's «Rhythm»: Off / Pulse / On the beat). `pure/beat.js` (pure, from
  published methods): a second analyser of 1024 read every 10 ms → the log-spectral flux over 24 log-spaced bands (a kick weighs as a snare) →
  an 8 s envelope at 50 Hz → the tempo by autocorrelation × a log-Gaussian preference around 120 BPM (width 0.7 octave; 60–190 BPM), a new
  tempo taken after it leads 2 s; the phase by a comb, the predicted beat moved 35 % toward it at each look (4 a second); told only when sure
  (≥ 0.7; drum music ≥ 0.85, a noise ≤ 0.5). Beats live on the schedule timeline (a tab Jam plays: + aheadS; a microphone: − its input and the
  output latency). Pulse: the chord's glow swells for 0.15 s on each beat as heard, the pill's dot too. On the beat: a note started up to
  0.12 s before a half beat waits for it (a theremin never; a note released before its start sounds 50 ms). Synthetic drum songs 75–170 BPM,
  swing, a tempo change: 97–100 % of beats predicted within 40 ms (170 may read as 85: every other beat).
- **JAM-7** Mute never breaks a sliding finger. **JAM-8** the lesson's Part 3 «playing with music». **JAM-9** the tab's music in clips.
  **SITE-23** Jam's card on handsong.app. The whole picture: `HOW-IT-WORKS.md`.
- **JAM-10** the hearing in a worker (the founder: only if it never slows the hands or a note's start — measured: it does not, `HOW-IT-WORKS.md`
  §17); a muted note fades; Jam's own icons and link picture; awkward cases (§16); Jam vs Light and carrying Light's fixes (§15).
- Not done: remembering the chord cycle (the founder: no). A real-music test set; a site page.
