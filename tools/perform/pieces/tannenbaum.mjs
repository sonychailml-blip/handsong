/* «O Christmas Tree» («O Tannenbaum») — German traditional (words E. Anschütz, 1824; public domain). F major, 3/4, quarter = 80. Melody from a
   published score (mfiles.co.uk, keyboard): C | F. F F. G | A. A A. A | G A Bb E | G F (twice) | C | C A D. C | C. Bb Bb. Bb | Bb G C. Bb | Bb. A A |
   C | F… Shows: the flute (right) over chords held on the electric piano (left, Notes held). Bar = 3 beats; the pickup on beat 2.5. */
import { seq, chord } from './_lib.mjs';
const a=[['C4',0.5], ['F4',0.75],['F4',0.25],['F4',1.5],['G4',0.5], ['A4',0.75],['A4',0.25],['A4',1.5],['A4',0.5], ['G4',0.5],['A4',0.5],['Bb4',1],['E4',1], ['G4',1],['F4',1],[null,0.5]];
const b=[['C5',0.5], ['C5',0.5],['A4',0.5],['D5',1.5],['C5',0.5], ['C5',0.75],['Bb4',0.25],['Bb4',1.5],['Bb4',0.5], ['Bb4',0.5],['G4',0.5],['C5',1.5],['Bb4',0.5], ['Bb4',0.75],['A4',0.25],['A4',1],[null,0.5]];
const R=seq([...a, ...a, ...b, ...a.slice(0,-2), ['F4',2.5]], 2.5);
const CH={ F:['F3','A3','F4'], C:['C4','E4','Bb3'], B:['Bb3','D4','F3'], G:['G3','Bb3'] }, BARS=['F', 'F','F','C','F', 'F','F','C','F', 'B','G','C','F', 'F','F','C','F'];
const L=[]; BARS.forEach((c,i)=>L.push(...chord(CH[c], i*3, i===16 ? 4 : 3, i===16 ? 0.2 : 0.6, 0.35)));
const POST={ tags:['handsong','ochristmastree','otannenbaum','christmasmusic','christmas','flute','playwithhands','airpiano','learnmusic','browserinstrument'],
  en:{ title:'O Christmas Tree (O Tannenbaum) played in the air — just hands | Handsong',
    hook:'O Christmas Tree on Handsong, the instrument you play in the air in front of your camera: the flute in the right hand, chords held by the left hand on the electric piano.',
    how:'How to play: left hand («Notes held», Electric piano) — pinch each chord finger by finger, keep the fingers pinched, let go before the next. Right hand («Notes», Flute) — the tune; farther from the camera at the end for a big hall.',
    credit:'Music: «O Tannenbaum», German traditional — public domain.' } };
export default { id:'tannenbaum', title:'O Christmas Tree (traditional)', bpm:80, lead:1.2, tail:3.5, post:POST,
  setup:{ scale:'major', key:5, field:'rect', hands:{ L:'hold', R:'note' }, timbre:{ L:'solo.firefly', R:'solo.breath-flute' }, oct:{ L:-1, R:0 }, fx:{ dly:0.1, vib:0.2, trm:0, bri:0.95 } },
  hands:{ L:{ notes:L, vol:[[0,0.9],[51,0.9]], rev:[[0,0.35],[45,0.6]] },
    R:{ notes:R, vol:[[2,0.62],[14,0.68],[26,0.8],[38,0.68],[51,0.6]], rev:[[2,0.35],[26,0.4],[42,0.55],[51,0.85]] } } };
