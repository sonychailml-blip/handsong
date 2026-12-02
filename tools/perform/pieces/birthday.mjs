/* «Happy Birthday to You» — Patty and Mildred Hill («Good Morning to All», 1893; public domain). F major, 3/4, quarter = 104, twice, the second time
   an octave up. Melody: C C D C F E | C C D C G F | C C C' A F E D | Bb Bb A F G F. Shows: kalimba melody (right), organ chords in hold (left).
   The pickups in even eighths (a common form; the octave leap then leaves the hand time). Bar = 3 beats; the pickup is the third beat. */
import { seq, up, chord } from './_lib.mjs';
const V=[['C4',0.5],['C4',0.5], ['D4',1],['C4',1],['F4',1], ['E4',2],['C4',0.5],['C4',0.5], ['D4',1],['C4',1],['G4',1], ['F4',2],['C4',0.5],['C4',0.5],
  ['C5',1],['A4',1],['F4',1], ['E4',1],['D4',1],['Bb4',0.5],['Bb4',0.5], ['A4',1],['F4',1],['G4',1], ['F4',2]];
const R=[...seq(V,2), ...seq(up(V),26)];
const CH={ F:['F3','A3','F4'], C:['C4','E4','Bb3'], B:['Bb3','D4','F3'] }, H=['F','C','C','F','F','B','F','F'];
const L=[...chord(CH.F,0,3,0.5,0.35)]; for(const v of [3,27]) H.forEach((c,i)=>{ const b=v+i*3, end=i===7 && v===27; if(i===6){ L.push(...chord(CH.F,b,2,0.4,0.3), ...chord(['C4','E4'],b+2,1,0.35,0.2)); return; } L.push(...chord(CH[c], b, end ? 4 : 3, end ? 0.2 : 0.5, 0.35)); });
const POST={ tags:['handsong','happybirthday','birthday','birthdaysong','kalimba','playwithhands','airpiano','learnmusic','browserinstrument'],
  en:{ title:'Happy Birthday played in the air — no instrument, just hands | Handsong',
    hook:'Happy Birthday on Handsong, the instrument you play in the air in front of your camera: the kalimba in the right hand, chords held by the left hand on the organ. Send it to someone today.',
    how:'How to play: left hand («Notes held», Organ) — pinch each chord finger by finger and keep it, let go before the next. Right hand («Notes», Kalimba) — the tune; the second time one octave higher.',
    credit:'Music: Patty and Mildred Hill, 1893 — public domain.' } };
export default { id:'birthday', title:'Happy Birthday to You', bpm:104, lead:1.2, tail:3, post:POST,
  setup:{ scale:'major', key:5, field:'rect', hands:{ L:'hold', R:'note' }, timbre:{ L:'solo.organ', R:'solo.kalimba' }, oct:{ L:-1, R:0 }, fx:{ dly:0.12, vib:0.08, trm:0, bri:0.95 } },
  hands:{ L:{ notes:L, vol:[[0,0.5],[50,0.55]], rev:[[0,0.35],[46,0.6]] }, R:{ notes:R, vol:[[2,0.8],[26,0.86],[50,0.84]], rev:[[2,0.25],[26,0.32],[46,0.6]] } } };
