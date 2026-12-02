/* «Für Elise» — Ludwig van Beethoven (1810; public domain), the opening. A minor, 3/8; a beat here = a sixteenth. The Chromatic scale set to B: one
   band holds E and D#, one holds B C D. From a published score (mfiles.co.uk): E D# E D# E B D C | A, C E A | B, E G# B | C, E E D# | … | A,
   B C D | E. G F E | D. F E D | C. E D C | B, E E D# (the repeated E's after it left out) and the opening again. Both hands in hold, electric
   piano; the left hand's arpeggios A E A, E E G#, C G C, G G B. Bar = 6 beats, the melody's first full bar at beat 2. */
import { seq } from './_lib.mjs';
const A=[['E5',1],['D#5',1],['E5',1],['B4',1],['D5',1],['C5',1], ['A4',3],['C4',1],['E4',1],['A4',1], ['B4',3],['E4',1],['G#4',1],['B4',1], ['C5',3],['E4',1],['E5',1],['D#5',1],
  ['E5',1],['D#5',1],['E5',1],['B4',1],['D5',1],['C5',1], ['A4',3],['C4',1],['E4',1],['A4',1], ['B4',3],['D4',1],['C5',1],['B4',1]];
const B=[['A4',3],['B4',1],['C5',1],['D5',1], ['E5',3],['G4',1],['F5',1],['E5',1], ['D5',3],['F4',1],['E5',1],['D5',1], ['C5',3],['E4',1],['D5',1],['C5',1], ['B4',3],['E4',1],['E5',1],['D#5',1]];
const R=seq([['E5',1],['D#5',1], ...A, ...B, ...A, ['A4',6]], 0);
const ARP={ a:['A2','E3','A3'], e:['E2','E3','G#3'], c:['C3','G3','C4'], g:['G2','G3','B3'] };
const BARS='- a e a - a e a c g a e - a e a - a e a'.split(' ');   // a letter = an arpeggio in that bar
const L=[]; BARS.forEach((c,i)=>{ if(c==='-') return; const b=2+i*6; ARP[c].forEach((n,k)=>L.push([n, b+k, i===BARS.length-1 && k===2 ? 4 : 0.95])); });
const POST={ tags:['handsong','furelise','beethoven','classical','piano','playwithhands','airpiano','learnmusic','browserinstrument'],
  en:{ title:'Für Elise played in the air — no piano, just hands | Handsong',
    hook:"The opening of Beethoven's Für Elise on Handsong, the instrument you play in the air in front of your camera: both hands on the electric piano.",
    how:'How to play: both hands «Notes held», Electric piano, the Chromatic scale in B — then E and D♯ lie in one band, B, C and D in another. Right hand: the theme; left hand: the broken chords, three notes a bar, one finger after another.',
    credit:'Music: Ludwig van Beethoven, 1810 — public domain (the opening, simplified).' } };
export default { id:'elise', title:'Für Elise (Beethoven), the opening', bpm:190, lead:1.2, tail:3.5, post:POST,
  setup:{ scale:'chromatic', key:11, field:'rect', hands:{ L:'hold', R:'hold' }, timbre:{ L:'solo.firefly', R:'solo.firefly' }, oct:{ L:-2, R:0 }, fx:{ dly:0.06, vib:0.04, trm:0, bri:0.95 } },
  hands:{ L:{ notes:L, vol:[[0,0.82],[44,0.9],[120,0.8]], rev:[[0,0.35],[110,0.6]] }, R:{ notes:R, vol:[[0,0.82],[44,0.92],[74,0.82],[120,0.8]], rev:[[0,0.3],[44,0.35],[110,0.6]] } } };
