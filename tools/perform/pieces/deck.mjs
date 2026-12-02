/* «Deck the Halls» — Welsh traditional (16th century; public domain). F major, 4/4, quarter = 120; the Chromatic scale in F because the third line
   climbs through a B natural. Melody: C. Bb A G | F G A F | G A Bb G A. G | F E F (twice) | G. A Bb G | A. Bb C G | A B C D E F | E D C |
   C. Bb A G | F G A F | D D D D C. Bb | A G F — checked against a published score (mfiles.co.uk, keyboard; the climb in its common form), then the
   last two lines again. Shows: reed melody (right) over a round bass (left). Bar = 4 beats. */
import { seq } from './_lib.mjs';
const A=[['C5',1.5],['Bb4',0.5],['A4',1],['G4',1], ['F4',1],['G4',1],['A4',1],['F4',1], ['G4',0.5],['A4',0.5],['Bb4',0.5],['G4',0.5],['A4',1.5],['G4',0.5], ['F4',1],['E4',1],['F4',2]];
const B=[['G4',1.5],['A4',0.5],['Bb4',1],['G4',1], ['A4',1.5],['Bb4',0.5],['C5',1],['G4',1], ['A4',0.5],['B4',0.5],['C5',1],['D5',0.5],['E5',0.5],['F5',1], ['E5',1],['D5',1],['C5',2]];
const C=[['C5',1.5],['Bb4',0.5],['A4',1],['G4',1], ['F4',1],['G4',1],['A4',1],['F4',1], ['D5',0.5],['D5',0.5],['D5',0.5],['D5',0.5],['C5',1.5],['Bb4',0.5], ['A4',1],['G4',1],['F4',2]];
const R=seq([...A,...A,...B,...C,...B,...C], 0);
const BASS={ F:['F3','C4'], C:['C4','G3'], D:['D4','A3'], B:['Bb3','F3'] }, X='F F C F F F C F'.split(' '), Y='C F D C F F B F'.split(' ');
const L=[]; [...X,...Y,...Y].forEach((h,i)=>{ const b=i*4; if(i===23){ L.push(['F3',b,3.8]); return; } L.push([BASS[h][0],b,1.7],[BASS[h][1],b+2,1.6]); });
const POST={ tags:['handsong','deckthehalls','christmasmusic','christmas','reed','playwithhands','airpiano','learnmusic','browserinstrument'],
  en:{ title:'Deck the Halls played in the air — no instrument, just hands | Handsong',
    hook:'Deck the Halls on Handsong, the instrument you play in the air in front of your camera: the right hand plays the tune on the reed, the left hand the bass.',
    how:'How to play: left hand («Notes», Round bass) — two notes a bar, far to the left. Right hand («Notes», Reed) — the tune; keep it light and let each finger go before the hand moves to the next band. The Chromatic scale is there for one note: the B natural in the third line.',
    credit:'Music: «Deck the Halls», Welsh traditional — public domain.' } };
export default { id:'deck', title:'Deck the Halls (traditional)', bpm:120, lead:1.2, tail:3.2, post:POST,
  setup:{ scale:'chromatic', key:5, field:'rect', hands:{ L:'note', R:'note' }, timbre:{ L:'light/bass-round', R:'solo.reed' }, oct:{ L:-1, R:0 }, fx:{ dly:0.08, vib:0.1, trm:0, bri:1 } },
  hands:{ L:{ notes:L, vol:[[0,0.92],[96,0.92]], rev:[[0,0.25],[88,0.45]] },
    R:{ notes:R, vol:[[0,0.72],[16,0.76],[32,0.8],[48,0.84],[64,0.82],[94,0.88]], rev:[[0,0.25],[64,0.32],[88,0.45],[94,0.8]] } } };
