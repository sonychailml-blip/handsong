/* «Carol of the Bells» — Mykola Leontovych's «Shchedryk» (first performed 1916; Leontovych died 1921 — public domain), the melody only (Peter
   Wilhousky's English words of 1936 are not used). G minor, 3/4, as in the original. Notes checked against a published score (mfiles.co.uk,
   Jim Paterson's keyboard arrangement — its melody: the ostinato Bb A Bb G, the same a third up, then G G G F Eb / D D D C Bb / C C C D C).
   The chromatic bridge (E natural, F#) is left out: G natural minor holds every other note, so the field never changes.
   Shows: the right hand rings the four-note bell figure on the electric piano (four notes a band: index G, middle A, ring Bb; the kalimba first, replaced 2026-11-29: its uneven strikes, PLAN.md «Later»); the left hand in HOLD
   lays the falling bass G – F – Eb – D under it on strings, a second note over each (Bb, A, G, A), the first kept while the hand moves to the
   second's band. Octaves shifted (left −1, right +1) so the bell figure sits in one band.
   Dynamics: a long crescendo (the right hand moves outward), the melody loudest, then the bells drift away (the hand moves back: reverb).
   Notes: [name, beat, beats]; a bar = 3 beats. */
const OST=['Bb4','A4','Bb4','G4'], UP=['D5','C5','D5','Bb4'];
const fig=(seq, b0)=>[[seq[0], b0, 1],[seq[1], b0+1, 0.5],[seq[2], b0+1.5, 0.5],[seq[3], b0+2, 1]];   // ♩ ♪♪ ♩
const bars=(seq, b0, n)=>{ const r=[]; for(let i=0;i<n;i++) r.push(...fig(seq, b0+i*3)); return r; };
const q5=(a,b,c,d,e, b0)=>[[a, b0, 1],[b, b0+1, 0.5],[c, b0+1.5, 0.5],[d, b0+2, 0.5],[e, b0+2.5, 0.5]];   // ♩ ♪♪ ♪♪
/* bars: 1–4 bells alone · 5–12 + the falling bass ×2 · 13–16 a third up · 17–20 the melody · 21–28 the bells with the bass ×2 · 29 G */
const R=[ ...bars(OST, 0, 12), ...bars(UP, 36, 4),
  ...q5('G5','G5','G5','F5','Eb5', 48), ...q5('D5','D5','D5','C5','Bb4', 51), ...q5('C5','C5','C5','D5','C5', 54), ...fig(OST, 57),
  ...bars(OST, 60, 8), ['G4', 84, 3] ];
const FALL=[['G3','Bb3'],['F3','A3'],['Eb3','G3'],['D3','A3']];   // each pair on two different fingers (hold)
const pair=([lo,hi], b0, d)=>[[lo, b0, d-0.5],[hi, b0+0.4, d-0.9]];   // the low note, then the upper one 200 ms later (time to move up a band while the first is held); both let go 250 ms before the next pair (the hand moves a band; the strings' tail covers the gap)
const L=[];
for(const b0 of [12, 24, 36, 60, 72]) FALL.forEach((p,i)=>L.push(...pair(p, b0+i*3, 3)));
L.push(...pair(['G3','Bb3'], 48, 9), ...pair(['D3','A3'], 57, 3), ...pair(['G3','Bb3'], 84, 3));
const POST={
  tags:['handsong','carolofthebells','shchedryk','christmasmusic','christmas','electricpiano','playwithhands','learnmusic','browserinstrument'],
  en:{ title:'Carol of the Bells played in the air — no instrument, just hands | Handsong',
    hook:"Carol of the Bells (Leontovych's «Shchedryk») on Handsong, the instrument you play in the air in front of your camera: the right hand rings the four-note bells on the electric piano, the left hand holds the falling bass on strings.",
    how:'How to play: right hand («Notes») — the bell figure is three fingers in one band: ring, middle, ring, index (A# A A# G — Light names B flat A#); move the hand to the right as the music grows, back toward the middle for the quiet end, and away from the camera on the last bars for a big hall. Left hand («Notes held») — pinch the low note, then add the note above with another finger, keeping the first pinched while the hand moves: G+A#, F+A, D#+G, D+A.',
    credit:'Music: «Shchedryk» (Carol of the Bells), Mykola Leontovych, 1916 — public domain.' }, };
export default {
  id:'carol', title:'Carol of the Bells (Leontovych)', bpm:120, lead:1.2, tail:3.5,
  post:POST,
  setup:{ scale:'natural-minor', key:7, field:'rect', hands:{ L:'hold', R:'note' }, timbre:{ L:'light/strings', R:'solo.firefly' }, oct:{ L:-1, R:1 }, fx:{ dly:0.05, vib:0.1, trm:0, bri:0.9 } },
  hands:{
    L:{ notes:L, vol:[[12,0.35],[36,0.45],[48,0.5],[60,0.45],[84,0.35]], rev:[[12,0.3],[60,0.35],[84,0.7]] },
    R:{ notes:R, vol:[[0,0.68],[12,0.74],[36,0.84],[48,0.92],[60,0.8],[72,0.72],[84,0.68]], rev:[[0,0.25],[48,0.3],[72,0.45],[84,0.85]] } },
};
