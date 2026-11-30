/* «Silent Night» — Franz Xaver Gruber (1818; public domain). C major, 6/8; a beat here = an eighth (bpm 180 = a dotted quarter at 60). Melody checked
   against a published score (mfiles.co.uk, Jim Paterson's keyboard arrangement: G. A G E. | G. A G E. | D D B. | C C G. | A A C. B A | … | C. E. |
   C. G E G. F D | C.). Shows: the left hand's chords on the electric piano in HOLD (strings + flute were five continuous voices — too heavy for the laptop while recording), the right hand's melody on the organ in HOLD too (the flute, also continuous, still starved the laptop) (a held note keeps sounding while the hand already travels to the next band — the quick dotted rhythm needs it), vibrato, a quiet echo, the left hand's chords on strings in HOLD (each note
   pinched in turn and kept); the second verse an octave higher, the reverb opening into a big hall. Notes: [name, beat, beats]; a bar = 6 beats. */
import { seq, up, chord } from './_lib.mjs';
const V=[['G4',1.5],['A4',0.5],['G4',1],['E4',3], ['G4',1.5],['A4',0.5],['G4',1],['E4',3], ['D5',2],['D5',1],['B4',3], ['C5',2],['C5',1],['G4',3],
  ['A4',2],['A4',1],['C5',1.5],['B4',0.5],['A4',1], ['G4',1.5],['A4',0.5],['G4',1],['E4',3], ['A4',2],['A4',1],['C5',1.5],['B4',0.5],['A4',1], ['G4',1.5],['A4',0.5],['G4',1],['E4',3],
  ['D5',2],['D5',1],['F5',1.5],['D5',0.5],['B4',1], ['C5',3],['E5',3], ['C5',1.5],['G4',0.5],['E4',1],['G4',1.5],['F4',0.5],['D4',1], ['C4',6]];
const R=[ ...seq(V, 0), ...seq(up(V), 72) ];
/* chords a bar: C C G7 C | F C F C | G7 C (C G7) C — C: C3 E3 C4 · F: C3 F3 A3 · G7: G3 B3 F3 (three different fingers each) */
const CH={ C:['C3','E3','C4'], F:['C3','F3','A3'], G:['G3','B3','F3'] }, BARS=['C','C','G','C','F','C','F','C','G','C','CG','C'];
const L=[]; for(const v0 of [0,72]) BARS.forEach((c,i)=>{ const b=v0+i*6; if(c==='CG'){ L.push(...chord(CH.C, b, 3, 1, 0.6), ...chord(CH.G, b+3, 3, 0.8, 0.6)); return; } L.push(...chord(CH[c], b, 6, i===11 && v0===72 ? 0.5 : 1, 0.8)); });   // a chord's notes 0.8 beat (0.27 s) apart: its third note lies in the next band — the hand needs the time (portrait: taller bands)
const POST={
  tags:['handsong','silentnight','christmasmusic','christmas','organ','playwithhands','airpiano','learnmusic','browserinstrument'],
  en:{ title:'Silent Night played in the air — no instrument, just hands | Handsong',
    hook:"Silent Night on Handsong, the instrument you play in the air in front of your camera: the left hand holds the chords on the electric piano, the right hand plays the melody on the organ.",
    how:'How to play: left hand («Notes held», Electric piano) — pinch the chord one finger after another and keep the fingers pinched; let go before the next chord. Right hand («Notes held», Organ) — the melody: keep a short note pinched while you move to the next one; the second verse an octave higher, the hand a little farther from the camera for a bigger hall.',
    credit:'Music: «Silent Night», Franz Xaver Gruber, 1818 — public domain.' }, };
export default { id:'_silent-heavy', title:'Silent Night (Gruber)', bpm:180, lead:1.2, tail:3.5, post:POST,
  setup:{ scale:'major', key:0, field:'rect', hands:{ L:'hold', R:'hold' }, timbre:{ L:'light/strings', R:'solo.breath-flute' }, oct:{ L:-1, R:0 }, fx:{ dly:0.12, vib:0.22, trm:0, bri:0.85 } },
  hands:{ L:{ notes:L, vol:[[0,0.62],[72,0.7],[138,0.65]], rev:[[0,0.4],[72,0.45],[138,0.75]] },
    R:{ notes:R, vol:[[0,0.7],[72,0.8],[138,0.75]], rev:[[0,0.35],[72,0.45],[132,0.55],[138,0.85]] } } };
