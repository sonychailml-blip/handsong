/* «Ode to Joy» — Ludwig van Beethoven, Symphony No. 9 (1824; public domain), the theme. D major, 4/4, quarter = 86 (Light's echo, 0.35 s, rings
   on the eighths). The theme as everyone knows it (F# F# G A | A G F# E | D D E F# | F#. E E | … | E E F# D | E F#G F# D | E F#G F# E | D E A |
   F# F# G A | A G F# E | D D E F# | E. D D). Shows: the kalimba (bright, quick — its strikes fixed at CORE-32) in the right hand, an octave up;
   the left hand's chords on strings in HOLD (D and A, each pinched finger by finger). Bar = 4 beats. */
import { seq, chord } from './_lib.mjs';
const A=[['F#5',1],['F#5',1],['G5',1],['A5',1], ['A5',1],['G5',1],['F#5',1],['E5',1], ['D5',1],['D5',1],['E5',1],['F#5',1]];
const A1=[...A, ['F#5',1.5],['E5',0.5],['E5',2]], A2=[...A, ['E5',1.5],['D5',0.5],['D5',2]];
const B=[['E5',1],['E5',1],['F#5',1],['D5',1], ['E5',1],['F#5',0.5],['G5',0.5],['F#5',1],['D5',1], ['E5',1],['F#5',0.5],['G5',0.5],['F#5',1],['E5',1], ['D5',1],['E5',1],['A4',2]];
const R=seq([...A1, ...A2, ...B, ...A2], 4);   // after one bar of chord alone
/* chords a bar: D A D A | D A D D | A A A A? — A1 D A D A · A2 D A D D · B A A(D) A A · A2 D A D D */
const CH={ D:['D3','F#3','D4'], A:['A3','C#4','E3'] }, BARS=['D','D','A','D','A', 'D','A','D','D', 'A','D','A','A', 'D','A','D','D'];   // the first: the bar alone
const L=[]; BARS.forEach((c,i)=>L.push(...chord(CH[c], i*4, 4, i===BARS.length-1 ? 0.5 : 0.8)));
const POST={
  tags:['handsong','odetojoy','beethoven','kalimba','classical','playwithhands','airpiano','learnmusic','browserinstrument'],
  en:{ title:'Ode to Joy played in the air — no instrument, just hands | Handsong',
    hook:"Beethoven's Ode to Joy on Handsong, the instrument you play in the air in front of your camera: the right hand plays the theme on the kalimba, the left hand holds the chords on strings.",
    how:'How to play: left hand («Notes held», Strings) — pinch each chord finger by finger and keep it; let go just before the next. Right hand («Notes», Kalimba) — the theme, one note per finger in its band; a little farther from the camera at the end.',
    credit:'Music: «Ode to Joy», Ludwig van Beethoven, Symphony No. 9, 1824 — public domain.' }, };
export default { id:'ode', title:'Ode to Joy (Beethoven)', bpm:86, lead:1.2, tail:3.5, post:POST,
  setup:{ scale:'major', key:2, field:'rect', hands:{ L:'hold', R:'note' }, timbre:{ L:'light/strings', R:'solo.kalimba' }, oct:{ L:-1, R:0 }, fx:{ dly:0.18, vib:0.08, trm:0, bri:1 } },
  hands:{ L:{ notes:L, vol:[[0,0.45],[36,0.5],[68,0.45]], rev:[[0,0.35],[68,0.7]] },
    R:{ notes:R, vol:[[4,0.75],[36,0.82],[52,0.86],[68,0.8]], rev:[[4,0.3],[52,0.35],[64,0.45],[68,0.85]] } } };
