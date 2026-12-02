/* «Hark! The Herald Angels Sing» — Felix Mendelssohn (1840; public domain). F major, 4/4, quarter = 104. Melody from a published score
   (mfiles.co.uk, keyboard): C F F. E | F A A G | C C C. Bb | A G A | C F F. E | F A A G | C G G. E | E D C | C C C F | Bb A A G (twice) |
   D. D D C | Bb A Bb | G A Bb C. F | F G A | D. D D C | Bb A Bb | G A Bb C. F | F G F. The harmony is simplified to the scale's own chords
   (the score passes through C major and G minor). Shows: organ melody (right), strings chords in hold (left). Bar = 4 beats. */
import { seq, chord } from './_lib.mjs';
const X=[['C5',1],['C5',1],['C5',1],['F4',1], ['Bb4',1],['A4',1],['A4',1],['G4',1]], Y=[['D5',1.5],['D5',0.5],['D5',1],['C5',1], ['Bb4',1],['A4',1],['Bb4',2], ['G4',1],['A4',0.5],['Bb4',0.5],['C5',1.5],['F4',0.5]];
const M=[['C4',1],['F4',1],['F4',1.5],['E4',0.5], ['F4',1],['A4',1],['A4',1],['G4',1], ['C5',1],['C5',1],['C5',1.5],['Bb4',0.5], ['A4',1],['G4',1],['A4',2],
  ['C4',1],['F4',1],['F4',1.5],['E4',0.5], ['F4',1],['A4',1],['A4',1],['G4',1], ['C5',1],['G4',1],['G4',1.5],['E4',0.5], ['E4',1],['D4',1],['C4',2],
  ...X, ...X, ...Y, ['F4',1],['G4',1],['A4',2], ...Y, ['F4',1],['G4',1],['F4',4]];
const R=seq(M,0);
const CH={ F:['F3','A3','F4'], C:['C4','E4','Bb3'], B:['Bb3','D4','F3'], G:['G3','Bb3'], D:['D4','F4','A3'] };
/* a chord per half-bar (2 beats); the same chord twice in a bar is held */
const H=['FF','FC','FB','CF', 'FF','FD','CC','CC', 'FF','CF','FF','CF', 'BF','GG','CF','CF', 'BF','GG','CF','CF'];
const L=[]; H.forEach((p,i)=>{ const b=i*4, end=i===H.length-1; if(p[0]===p[1]) L.push(...chord(CH[p[0]], b, 4, 0.55, 0.3)); else L.push(...chord(CH[p[0]], b, 2, 0.5, 0.3), ...chord(CH[p[1]], b+2, end ? 4 : 2, end ? 0.3 : 0.5, 0.3)); });
const POST={ tags:['handsong','harktheheraldangelssing','mendelssohn','christmasmusic','christmas','organ','playwithhands','airpiano','browserinstrument'],
  en:{ title:'Hark! The Herald Angels Sing played in the air — just hands | Handsong',
    hook:'Hark! The Herald Angels Sing on Handsong, the instrument you play in the air in front of your camera: the organ in the right hand, string chords held by the left.',
    how:'How to play: left hand («Notes held», Strings) — pinch each chord finger by finger and keep it, let go before the next. Right hand («Notes», Organ) — the melody; farther from the camera in the last line for a big church.',
    credit:'Music: Felix Mendelssohn, 1840 — public domain.' } };
export default { id:'hark', title:'Hark! The Herald Angels Sing (Mendelssohn)', bpm:104, lead:1.2, tail:3.5, post:POST,
  setup:{ scale:'major', key:5, field:'rect', hands:{ L:'hold', R:'note' }, timbre:{ L:'light/strings', R:'solo.organ' }, oct:{ L:-1, R:0 }, fx:{ dly:0.06, vib:0.12, trm:0, bri:0.95 } },
  hands:{ L:{ notes:L, vol:[[0,0.45],[48,0.52],[80,0.48]], rev:[[0,0.35],[64,0.5],[80,0.7]] },
    R:{ notes:R, vol:[[0,0.7],[32,0.78],[48,0.85],[80,0.8]], rev:[[0,0.3],[48,0.4],[64,0.5],[80,0.85]] } } };
