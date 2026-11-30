/* «Auld Lang Syne» — Scottish traditional (words Robert Burns, 1788; public domain), for New Year's Eve. F major, 4/4, quarter = 84. Melody from
   a published score (mfiles.co.uk, Jim Paterson's keyboard arrangement: C | F. F F A | G. F G A | F. F A C | D | C. A A F | G. F G AG | F. D D C |
   F D | C. A A F | G. F G D | C. A A C | D D | C. A A F | G. F G AG | F. D D C | F). Shows: both hands — the left a round bass (the root on 1, the
   fifth on 3), the right the melody on the organ; the last phrase farther from the camera into a big hall. Bar = 4 beats. */
import { seq } from './_lib.mjs';
const M=[['C4',1],
  ['F4',1.5],['F4',0.5],['F4',1],['A4',1], ['G4',1.5],['F4',0.5],['G4',1],['A4',1], ['F4',1.5],['F4',0.5],['A4',1],['C5',1], ['D5',3],['D5',1],
  ['C5',1.5],['A4',0.5],['A4',1],['F4',1], ['G4',1.5],['F4',0.5],['G4',1],['A4',0.5],['G4',0.5], ['F4',1.5],['D4',0.5],['D4',1],['C4',1], ['F4',3],['D5',1],
  ['C5',1.5],['A4',0.5],['A4',1],['F4',1], ['G4',1.5],['F4',0.5],['G4',1],['D5',1], ['C5',1.5],['A4',0.5],['A4',1],['C5',1], ['D5',3],['D5',1],
  ['C5',1.5],['A4',0.5],['A4',1],['F4',1], ['G4',1.5],['F4',0.5],['G4',1],['A4',0.5],['G4',0.5], ['F4',1.5],['D4',0.5],['D4',1],['C4',1], ['F4',4]];
const P=7;   // the pickup after almost two bars of bass
const R=seq(M, P);
/* harmony a bar (score): F C F Bb F C (Dm Bb C) F F C F Bb F C (Dm Bb C) F */
const H=['F','C','F','B','F','C','D','F', 'F','C','F','B','F','C','D','F'], BASS={ F:['F3','C4'], C:['C4','G3'], B:['A#3','F3'], D:['D4','A3'] };
const L=[['F3',0,1.7],['C4',2,1.7],['F3',4,1.7],['C4',6,0.8]];   // intro, then the bars after the pickup
H.forEach((h,i)=>{ const b=P+1+i*4, [r,f]=BASS[h]; if(i===15){ L.push([r, b, 3.8]); return; } if(h==='D'){ L.push(['D4', b, 1.7], ['C4', b+2, 1.7]); return; } L.push([r, b, 1.7], [f, b+2, 1.7]); });
const POST={
  tags:['handsong','auldlangsyne','newyear','newyearseve','organ','playwithhands','airpiano','learnmusic','browserinstrument'],
  en:{ title:'Auld Lang Syne played in the air — no instrument, just hands | Handsong',
    hook:"Auld Lang Syne for New Year's Eve on Handsong, the instrument you play in the air in front of your camera: the left hand plays the bass, the right hand the melody on the organ.",
    how:'How to play: left hand («Notes», Round bass) — the root on beat 1 and the fifth on beat 3, far to the left. Right hand («Notes», Organ) — the melody; on the last phrase move the hand away from the camera for a big hall.',
    credit:'Music: «Auld Lang Syne», Scottish traditional — public domain.' }, };
export default { id:'auld', title:'Auld Lang Syne (traditional)', bpm:84, lead:1.2, tail:3.5, post:POST,
  setup:{ scale:'major', key:5, field:'rect', hands:{ L:'note', R:'note' }, timbre:{ L:'light/bass-round', R:'solo.organ' }, oct:{ L:-1, R:0 }, fx:{ dly:0.08, vib:0.15, trm:0, bri:0.9 } },
  hands:{ L:{ notes:L, vol:[[0,0.9],[40,0.95],[71,0.9]], rev:[[0,0.25],[71,0.55]] },
    R:{ notes:R, vol:[[P,0.75],[40,0.85],[71,0.8]], rev:[[P,0.28],[56,0.35],[68,0.5],[71,0.85]] } } };
