/* «We Wish You a Merry Christmas» — English traditional (public domain). G major, 3/4, quarter = 171 (Light's echo, 0.35 s, rings on every
   beat). The well-known verse and refrain (D | G G A G F# | E E E | A A B A G | F# D D | B B C B A | G E D D | E A F# | G — D | G G G | F# F# |
   G F# E | D A | B A A G G | D D D D | E A F# | G). Shows: both hands — the left a round bass (the root on 1, the fifth on 3), the right the
   melody on the reed (an accordion's voice) with the echo; the second time an octave higher and louder; the end into a big hall. Bar = 3 beats. */
import { seq, up } from './_lib.mjs';
const VERSE=[['D4',1], ['G4',1],['G4',0.5],['A4',0.5],['G4',0.5],['F#4',0.5], ['E4',1],['E4',1],['E4',1], ['A4',1],['A4',0.5],['B4',0.5],['A4',0.5],['G4',0.5], ['F#4',1],['D4',1],['D4',1],
  ['B4',1],['B4',0.5],['C5',0.5],['B4',0.5],['A4',0.5], ['G4',1],['E4',1],['D4',0.5],['D4',0.5], ['E4',1],['A4',1],['F#4',1], ['G4',2]];
const REFRAIN=[['D4',1], ['G4',1],['G4',1],['G4',1], ['F#4',2],['F#4',1], ['G4',1],['F#4',1],['E4',1], ['D4',2],['A4',1],
  ['B4',1],['A4',0.5],['A4',0.5],['G4',0.5],['G4',0.5], ['D5',1],['D4',1],['D4',0.5],['D4',0.5], ['E4',1],['A4',1],['F#4',1], ['G4',3]];
/* the tune starts on its pickup (beat 5, after two bars of bass); verse+refrain = 49 beats; the second time an octave up from beat 54 */
const ONE=[...VERSE, ...REFRAIN], P1=5, P2=P1+49;
const R=[ ...seq(ONE, P1), ...seq(up(ONE), P2) ];
/* harmony a bar (after the pickup): verse G C A D E C D G · refrain G D C D G D C G */
const H=['G','C','A','D','E','C','D','G', 'G','D','C','D','G','D','C','G'], BASS={ G:['G3','D4'], C:['C4','G3'], A:['A3','E4'], D:['D4','A3'], E:['E4','B3'] };
const L=[]; for(const b of [0,3]) L.push(['G3', b, 1.7], ['D4', b+2, 0.8]);   // intro: two bars of bass
for(const s0 of [P1+1, P2+1]) H.forEach((h,i)=>{ const b=s0+i*3, [r,f]=BASS[h]; if(s0===P2+1 && i===15){ L.push([r, b, 2.8]); return; } L.push([r, b, 1.7], [f, b+2, 0.8]); });
const POST={
  tags:['handsong','wewishyouamerrychristmas','christmasmusic','christmas','accordion','playwithhands','airpiano','learnmusic','browserinstrument'],
  en:{ title:'We Wish You a Merry Christmas played in the air — just hands | Handsong',
    hook:"We Wish You a Merry Christmas on Handsong, the instrument you play in the air in front of your camera: the left hand plays the bass, the right hand the tune on a reed voice — with an echo on every beat.",
    how:'How to play: left hand («Notes», Round bass) — root on beat 1, fifth on beat 3. Right hand («Notes held», Reed) — the tune, keeping a quick note pinched while moving; the second time an octave higher and louder, away from the camera on the last note.',
    credit:'Music: «We Wish You a Merry Christmas», English traditional — public domain.' }, };
export default { id:'wewish', title:'We Wish You a Merry Christmas (traditional)', bpm:171, lead:1.2, tail:3.5, post:POST,
  setup:{ scale:'major', key:7, field:'rect', hands:{ L:'note', R:'hold' }, timbre:{ L:'light/bass-round', R:'solo.reed' }, oct:{ L:-1, R:0 }, fx:{ dly:0.22, vib:0.1, trm:0, bri:1 } },
  hands:{ L:{ notes:L, vol:[[0,0.9],[P2,0.95]], rev:[[0,0.2],[P2+46,0.5]] },
    R:{ notes:R, vol:[[P1,0.72],[P2,0.85],[P2+46,0.85]], rev:[[P1,0.22],[P2,0.3],[P2+44,0.4],[P2+46,0.85]] } } };
