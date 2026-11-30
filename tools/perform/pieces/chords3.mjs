/* «Chords in Handsong, 3: sixths and ninths» — a lesson (our own): C6, Cm6, Cadd9, C9 on C, both hands in HOLD on the chromatic scale,
   captioned, and the warm C6/9 to end. */
import { SETUP, lesson } from './_chords.mjs';
const CHORDS=[
  { name:'C sixth (C6)', notes:'C – E – G – A', formula:'1 – 3 – 5 – 6', L:['C4','G4'], R:['E4','A4'] },
  { name:'C minor sixth (Cm6)', notes:'C – E♭ – G – A', formula:'1 – ♭3 – 5 – 6', L:['C4','Eb4'], R:['G4','A4'] },
  { name:'C add 9 (Cadd9)', notes:'C – E – G – D', formula:'1 – 3 – 5 – 9', L:['C4','G4'], R:['E4','D5'] },
  { name:'C ninth (C9)', notes:'C – E – G – B♭ – D', formula:'1 – 3 – 5 – ♭7 – 9', L:['C4','G4','Bb4'], R:['E4','D5'] },
  { name:'C six-nine (C6/9)', notes:'C – E – G – A – D', formula:'1 – 3 – 5 – 6 – 9', L:['C4','G4'], R:['E4','A4','D5'] } ];
const a=lesson(CHORDS, 0, 4.4);
const POST={ tags:['handsong','chords','musictheory','learnmusic','ninthchords','piano','playwithhands','airpiano','browserinstrument'],
  en:{ title:'Sixth and ninth chords played in the air: C6, Cm6, Cadd9, C9 | Handsong',
    overlay:'Chords in Handsong · 3: sixths and ninths',
    hook:'Sixth and ninth chords — the colours of jazz, soul and film music — built on C and played in Handsong, the instrument you play in the air in front of your camera.',
    how:'How to play: both hands «Notes held», Organ, Chromatic scale in C, 4 notes in a band. Pinch each chord one note at a time and keep it; the left hand takes the low notes, the right hand the high ones.',
    credit:'A Handsong lesson: sixth and ninth chords on C.' } };
export default { id:'chords3', song:'chords', title:'Chords in Handsong · 3: sixths and ninths', bpm:60, lead:1.2, tail:3.5, post:POST, setup:SETUP,
  captions:a.captions,
  hands:{ L:{ notes:a.L, vol:[[0,0.7]], rev:[[0,0.3],[a.end-3,0.6],[a.end,0.8]] }, R:{ notes:a.R, vol:[[0,0.7]], rev:[[0,0.3],[a.end-3,0.6],[a.end,0.8]] } } };
