/* «Chords in Handsong, 1: triads» — a lesson (our own): five triads on C — major, minor, diminished, sus2, sus4 — each pinched note by note
   with both hands in HOLD on the chromatic scale, its name, notes and formula captioned; then the most used progression C – Am – F – G
   (I – vi – IV – V). The augmented triad is left out: its three notes all fall on the index finger in this field. Notes in the files in ASCII
   (Light shows the harmonic chromatic names: the diminished fifth reads F♯ on the field, G♭ in the caption — the chord's own spelling). */
import { SETUP, lesson } from './_chords.mjs';
const TRIADS=[
  { name:'C major (C)', notes:'C – E – G', formula:'1 – 3 – 5', L:['C4'], R:['E4','G4'] },
  { name:'C minor (Cm)', notes:'C – E♭ – G', formula:'1 – ♭3 – 5', L:['C4','Eb4'], R:['G4'] },
  { name:'C diminished (Cdim)', notes:'C – E♭ – G♭', formula:'1 – ♭3 – ♭5', L:['C4','Eb4'], R:['F#4'] },
  { name:'C suspended 2nd (Csus2)', notes:'C – D – G', formula:'1 – 2 – 5', L:['C4','D4'], R:['G4'] },
  { name:'C suspended 4th (Csus4)', notes:'C – F – G', formula:'1 – 4 – 5', L:['C4'], R:['F4','G4'] } ];
const PROG=[ { L:['C4'], R:['E4','G4'] }, { L:['A3','C4'], R:['E4'] }, { L:['C4','F4'], R:['A4'] }, { L:['D4','G4'], R:['B4'] } ];
const a=lesson(TRIADS, 0, 4), b=lesson(PROG, a.end+1, 2.6, false);
const POST={ tags:['handsong','chords','musictheory','learnmusic','triads','piano','playwithhands','airpiano','browserinstrument'],
  en:{ title:'Chords played in the air: major, minor, diminished, sus | Handsong',
    overlay:'Chords in Handsong · 1: triads',
    hook:'Five chords every musician should know, built on C and played in Handsong — the instrument you play in the air in front of your camera: major, minor, diminished, sus2 and sus4, then the most used progression in pop music.',
    how:'How to play: both hands «Notes held», Organ, Chromatic scale in C, 4 notes in a band. Pinch the chord one note at a time and keep the fingers pinched; the left hand takes the low notes, the right hand the high ones. The progression at the end: C – Am – F – G (I – vi – IV – V).',
    credit:'A Handsong lesson: chords on C.' } };
export default { id:'chords1', song:'chords', title:'Chords in Handsong · 1: triads', bpm:60, lead:1.2, tail:3, post:POST, setup:SETUP,
  captions:[...a.captions, { beat:a.end+1, beats:4*2.6-0.2, text:'C → Am → F → G', sub:'I – vi – IV – V' }],
  hands:{ L:{ notes:[...a.L, ...b.L], vol:[[0,0.7]], rev:[[0,0.3],[b.end-2,0.7]] }, R:{ notes:[...a.R, ...b.R], vol:[[0,0.7]], rev:[[0,0.3],[b.end-2,0.7]] } } };
