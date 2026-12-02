/* «Joy to the World» — Lowell Mason (arr.), 1839; public domain. D major, 2/4, quarter = 90, twice. Melody and harmony from a published score
   (mfiles.co.uk, keyboard): D C#B | A. G | F# E | D. A | B. B | C#. C# | D. D | D C# B A | A. G F# D | D C# B A | A. G F# F# | F# F# F# F#G |
   A. GF# | E E E EF# | G. F#E | D D B | A. G F# G | F# E | D. Shows: brass melody (right) over a synth bass (left: root and fifth a bar), the second
   verse louder and in a bigger hall. Bar = 2 beats. */
import { seq } from './_lib.mjs';
const V=[['D5',1],['C#5',0.75],['B4',0.25], ['A4',1.5],['G4',0.5], ['F#4',1],['E4',1], ['D4',1.5],['A4',0.5], ['B4',1.5],['B4',0.5], ['C#5',1.5],['C#5',0.5], ['D5',1.5],['D5',0.5],
  ['D5',0.5],['C#5',0.5],['B4',0.5],['A4',0.5], ['A4',0.75],['G4',0.25],['F#4',0.5],['D5',0.5], ['D5',0.5],['C#5',0.5],['B4',0.5],['A4',0.5], ['A4',0.75],['G4',0.25],['F#4',0.5],['F#4',0.5],
  ['F#4',0.5],['F#4',0.5],['F#4',0.5],['F#4',0.25],['G4',0.25,0.14], ['A4',1.5],['G4',0.25],['F#4',0.25], ['E4',0.5],['E4',0.5],['E4',0.5],['E4',0.25],['F#4',0.25], ['G4',1.5],['F#4',0.25],['E4',0.25],
  ['D4',0.5],['D5',1],['B4',0.5], ['A4',0.75],['G4',0.25],['F#4',0.5],['G4',0.5], ['F#4',1],['E4',1], ['D4',2]];
const put=b=>seq(V,b).map((n,i)=>V[i][2] ? [...n.slice(0,3), { gap:V[i][2] }] : n);   // the G before the A lets go early: the hand goes up a band
const R=[...put(0), ...put(38)];
const H='D D A D G A D D D D D D D A A D D A D'.split(' '), BASS={ D:['D3','A3'], A:['A3','E3'], G:['G3','D3'] };
const L=[]; for(const v of [0,38]) H.forEach((h,i)=>{ const b=v+i*2; if(i===18 && v){ L.push(['D3',b,2]); return; } L.push([BASS[h][0],b,0.85],[BASS[h][1],b+1,0.75]); });
const POST={ tags:['handsong','joytotheworld','christmasmusic','christmas','brass','playwithhands','airpiano','learnmusic','browserinstrument'],
  en:{ title:'Joy to the World played in the air — no instrument, just hands | Handsong',
    hook:'Joy to the World on Handsong, the instrument you play in the air in front of your camera: the right hand plays the melody on brass, the left hand the bass.',
    how:'How to play: left hand («Notes», Synth bass) — the root and the fifth of each bar, far to the left. Right hand («Notes», Brass) — the melody, one note per finger in its band; move it right to get louder, away from the camera for a bigger hall in the second verse.',
    credit:'Music: «Joy to the World», Lowell Mason, 1839 — public domain.' } };
export default { id:'joy', title:'Joy to the World (Mason)', bpm:90, lead:1.2, tail:3.2, post:POST,
  setup:{ scale:'major', key:2, field:'rect', hands:{ L:'note', R:'note' }, timbre:{ L:'light/bass-synth', R:'light/brass' }, oct:{ L:-1, R:0 }, fx:{ dly:0.06, vib:0.1, trm:0, bri:0.95 } },
  hands:{ L:{ notes:L, vol:[[0,0.85],[38,0.92],[74,0.9]], rev:[[0,0.2],[38,0.28],[74,0.5]] },
    R:{ notes:R, vol:[[0,0.66],[16,0.74],[30,0.8],[38,0.78],[60,0.88],[74,0.85]], rev:[[0,0.28],[34,0.35],[38,0.4],[68,0.5],[74,0.8]] } } };
