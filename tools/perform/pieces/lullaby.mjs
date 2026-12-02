/* «Lullaby» («Wiegenlied», Op. 49 No. 4) — Johannes Brahms (1868; public domain). F major, 3/4, quarter = 72. Melody from a published score
   (mfiles.co.uk, piano): A A | C. A A | C A C | F E. D | D C G A | Bb G G A | Bb G Bb | E D C E | F F F | F' D Bb | C A F | Bb C D | C F F |
   F' D Bb | C A F | Bb A G | F (the ornament before the end left out). Shows: electric piano melody (right) over chords held on strings (left). */
import { seq, chord } from './_lib.mjs';
const M=[['A4',0.5],['A4',0.5], ['C5',1.5],['A4',0.5],['A4',1], ['C5',2],['A4',0.5],['C5',0.5], ['F5',1],['E5',1.5],['D5',0.5], ['D5',1],['C5',1],['G4',0.5],['A4',0.5],
  ['Bb4',1],['G4',1],['G4',0.5],['A4',0.5], ['Bb4',2],['G4',0.5],['Bb4',0.5], ['E5',0.5],['D5',0.5],['C5',1],['E5',1], ['F5',2],['F4',0.5],['F4',0.5],
  ['F5',2],['D5',0.5],['Bb4',0.5], ['C5',2],['A4',0.5],['F4',0.5], ['Bb4',1],['C5',1],['D5',1], ['C5',2],['F4',0.5],['F4',0.5],
  ['F5',2],['D5',0.5],['Bb4',0.5], ['C5',2],['A4',0.5],['F4',0.5], ['Bb4',1],['A4',1],['G4',1], ['F4',3]];
const R=seq(M,2);
const CH={ F:['F3','A3','F4'], C:['C4','E4','Bb3'], B:['Bb3','D4','F3'] }, H='F F B F C C C F B F C F B F C F'.split(' ');
const L=[]; H.forEach((c,i)=>L.push(...chord(CH[c], 3+i*3, i===15 ? 4 : 3, i===15 ? 0.2 : 0.55, 0.35)));
const POST={ tags:['handsong','brahmslullaby','lullaby','brahms','classical','playwithhands','airpiano','learnmusic','browserinstrument'],
  en:{ title:"Brahms' Lullaby played in the air — no instrument, just hands | Handsong",
    hook:"Brahms' Lullaby on Handsong, the instrument you play in the air in front of your camera: the electric piano in the right hand, string chords held by the left.",
    how:'How to play: left hand («Notes held», Strings) — pinch each chord finger by finger and keep it, let go before the next. Right hand («Notes», Electric piano) — the tune, soft and slow; farther from the camera at the end.',
    credit:'Music: Johannes Brahms, «Wiegenlied», Op. 49 No. 4, 1868 — public domain.' } };
export default { id:'lullaby', title:"Brahms' Lullaby", bpm:72, lead:1.2, tail:3.5, post:POST,
  setup:{ scale:'major', key:5, field:'rect', hands:{ L:'hold', R:'note' }, timbre:{ L:'light/strings', R:'solo.firefly' }, oct:{ L:-1, R:0 }, fx:{ dly:0.14, vib:0.08, trm:0, bri:0.9 } },
  hands:{ L:{ notes:L, vol:[[0,0.36],[27,0.42],[52,0.36]], rev:[[0,0.45],[45,0.75]] }, R:{ notes:R, vol:[[2,0.9],[26,0.96],[52,0.88]], rev:[[2,0.35],[40,0.5],[51,0.85]] } } };
