/* «Chords in Handsong, 2: seventh chords» — a lesson (our own): C7, Cmaj7, Cm7, Cm7♭5, Cdim7 on C, both hands in HOLD on the chromatic scale,
   captioned; then the progression of jazz, ii – V – I: Dm7 – G7 – Cmaj7. Cdim7's top note is B♭♭ (it sounds as A; the field reads A). */
import { SETUP, lesson } from './_chords.mjs';
const SEVENTHS=[
  { name:'C dominant 7th (C7)', notes:'C – E – G – B♭', formula:'1 – 3 – 5 – ♭7', L:['C4'], R:['E4','G4','Bb4'] },
  { name:'C major 7th (Cmaj7)', notes:'C – E – G – B', formula:'1 – 3 – 5 – 7', L:['C4','G4'], R:['E4','B4'] },
  { name:'C minor 7th (Cm7)', notes:'C – E♭ – G – B♭', formula:'1 – ♭3 – 5 – ♭7', L:['C4','Eb4'], R:['G4','Bb4'] },
  { name:'C half-diminished (Cm7♭5)', notes:'C – E♭ – G♭ – B♭', formula:'1 – ♭3 – ♭5 – ♭7', L:['C4','Eb4','Bb4'], R:['F#4'] },
  { name:'C diminished 7th (Cdim7)', notes:'C – E♭ – G♭ – B♭♭', formula:'1 – ♭3 – ♭5 – ♭♭7', L:['C4','Eb4'], R:['F#4','A4'] } ];
const PROG=[ { L:['D4','F4'], R:['A4','C5'] }, { L:['G3','D4'], R:['F4','B4'] }, { L:['C4','G4'], R:['E4','B4'] } ];
const a=lesson(SEVENTHS, 0, 4.2), b=lesson(PROG, a.end+1, 3.2, false);
const POST={ tags:['handsong','chords','seventhchords','jazz','musictheory','learnmusic','piano','playwithhands','browserinstrument'],
  en:{ title:'Seventh chords played in the air: 7, maj7, m7, m7♭5, dim7 | Handsong',
    overlay:'Chords in Handsong · 2: seventh chords',
    hook:'The five seventh chords, built on C and played in Handsong — the instrument you play in the air in front of your camera — then ii – V – I, the progression at the heart of jazz.',
    how:'How to play: both hands «Notes held», Organ, Chromatic scale in C, 4 notes in a band. Pinch each chord one note at a time and keep it; the left hand takes the low notes, the right hand the high ones. At the end: Dm7 – G7 – Cmaj7 (ii – V – I).',
    credit:'A Handsong lesson: seventh chords on C.' } };
export default { id:'chords2', song:'chords', title:'Chords in Handsong · 2: seventh chords', bpm:60, lead:1.2, tail:3, post:POST, setup:SETUP,
  captions:[...a.captions, { beat:a.end+1, beats:3*3.2-0.2, text:'Dm7 → G7 → Cmaj7', sub:'ii – V – I' }],
  hands:{ L:{ notes:[...a.L, ...b.L], vol:[[0,0.7]], rev:[[0,0.3],[b.end-2,0.7]] }, R:{ notes:[...a.R, ...b.R], vol:[[0,0.7]], rev:[[0,0.3],[b.end-2,0.7]] } } };
