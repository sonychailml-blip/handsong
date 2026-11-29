/* «Echoes» — our own piece (Handsong), for Light's ONE-NOTE-A-ROW field: each row is a note of the scale, and the FINGER chooses the octave
   (index the low one, middle one octave up): a phrase answered an octave higher by the same hand at the same height with the next finger, and
   the last chord two fingers on one row (a note and its octave). Light's own SuperSaw. The left hand is the EFFECTS hand: the echo comes in
   (its 0.35 s repeat = an eighth at 86 beats a minute, so the echoes fall on the beat), then the tremolo shimmers the long notes, the tone darkens
   and opens. D Dorian, 4/4. Notes: [name | [chord], beat, beats]. */
const A=[ ['D4',0,1],['A4',1,1],['C5',2,1],['A4',3,1], ['G4',4,1],['F4',5,0.5],['E4',5.5,0.5],['D4',6,2] ];                  // the call
const up=(seq,b0)=>seq.map(([n,b,d])=>[n.replace(/\d/, m=>+m+1), b+b0, d]);                                                   // … answered an octave up
const B=[ ['A4',16,2],['C5',18,1],['D5',19,1], ['E5',20,3],['D5',23,1], ['C5',24,2],['A4',26,1],['G4',27,1], ['A4',28,4] ];     // sparse, with echoes
const C=[ ['F5',32,2],['E5',34,1],['D5',35,1], ['C5',36,2],['A4',38,2], ['B4',40,1.5],['C5',41.5,0.5],['D5',42,2], ['A4',44,4] ];
const D=[ ['D4',48,1],['D5',49,1],['A4',50,1],['A5',51,1], ['G5',52,1],['F5',53,1],['E5',54,1],['D5',55,1], ['C5',56,1],['A4',57,1],['F4',58,1],['E4',59,1], [['D4','D5'],60,4] ];
const POST={
  tags:['handsong','synth','supersaw','electronicmusic','playwithhands','originalmusic','learnmusic','browserinstrument'],
  en:{ title:'Octaves by finger — one note a row | Handsong (original)',
    hook:'In Handsong\'s one-note-a-row field every row is a note and every finger an octave: the same height, the next finger — an octave up. The left hand brings in the echo and the tremolo.',
    how:'How to play: right hand — index finger is the low octave, middle finger one octave up; the last chord is two fingers on one row. Left hand (effects): raise the echo (index finger, up) — at 86 beats a minute it lands on the beat; add tremolo on the long notes (ring finger, up), darken the tone (little finger, down), then take the tremolo away and open the tone again.',
    credit:'Music: «Echoes», Handsong original.' }, };
export default {
  id:'echoes', title:'Echoes (Handsong)', bpm:86, lead:1.2, tail:3.5,
  post:POST,
  setup:{ scale:'dorian', key:2, field:'rows', hands:{ L:'fx', R:'note' }, timbre:{ R:'solo.supersaw' }, oct:{ R:1 }, fx:{ dly:0, vib:0.08, trm:0, bri:0.75 } },
  hands:{
    R:{ notes:[...A, ...up(A,8), ...B, ...C, ...D],
      vol:[[0,0.55],[8,0.68],[15,0.6],[16,0.62],[20,0.78],[28,0.62],[32,0.72],[36,0.8],[44,0.65],[48,0.75],[56,0.85],[60,0.8],[64,0.3]],
      rev:[[0,0.18],[15,0.2],[16,0.3],[32,0.35],[47,0.3],[48,0.22],[60,0.45],[64,0.85]] },
    L:{ x:0.2, fx:[
        { beat:14.5, fx:'dly', to:0.42, beats:1.2 },
        { beat:30.5, fx:'trm', to:0.45, beats:1.2 },
        { beat:38.5, fx:'bri', to:0.45, beats:1.2 },
        { beat:45.5, fx:'trm', to:0, beats:1 },
        { beat:46.8, fx:'bri', to:0.85, beats:1 },
        { beat:59.5, fx:'dly', to:0.6, beats:1.5 } ] } },
};
