/* «Nocturne» — our own piece (Handsong), for Light's HOLD mode: the left hand builds each chord on strings finger by finger, moving between
   rectangles while the fingers already down keep their notes (a held finger is a held note; the notes common to two chords stay down across
   the change — smooth voice leading); the right hand plays the melody on the kalimba (short, bright, clear on a phone).
   A natural minor, 4/4, i – VI – III – VII (Am F C G) and home. Notes: [name, beat, beats]. */
/* bars: 0 intro (Am) · 1 Am · 2 F · 3 C · 4 G · 5 Am · 6 F · 7 C · 8 G · 9 F · 10 G · 11–12 Am; a note common to the next chord stays down */
const L=[
  ['A3', 0, 11.85], ['C4', 0.25, 15.6], ['A4', 0.6, 7.3],       // Am, Am — A3 stays for F, C4 for F and C
  ['F4', 8, 3.85],                                              // F  (A3, C4 held)
  ['E4', 12, 3.85],                                             // C  (C4 held)
  ['B3', 16, 3.85], ['D4', 16.25, 3.6], ['G4', 16.6, 3.25],     // G
  ['A3', 20, 7.85], ['C4', 20.25, 11.6], ['A4', 20.6, 3.25],    // Am
  ['F4', 24, 3.85],                                             // F
  ['E4', 28, 3.85],                                             // C
  ['B3', 32, 3.85], ['D4', 32.25, 3.6], ['G4', 32.6, 3.25],     // G
  ['A3', 36, 3.85], ['C4', 36.25, 3.6], ['F4', 36.6, 3.25],     // F
  ['B3', 40, 3.85], ['D4', 40.25, 3.6], ['G4', 40.6, 3.25],     // G
  ['A3', 44, 7.6], ['C4', 44.25, 7.35], ['A4', 44.6, 7.0] ];    // Am to the end
const M=[ ['A4',1],['C5',1],['E5',1],['C5',1],  ['A4',1],['C5',1],['F5',1],['E5',1],  ['G4',1],['C5',1],['E5',1],['D5',1],  ['B4',1],['D5',1],['G5',2],
  ['E5',1.5],['D5',0.5],['C5',1],['E5',1],  ['F5',1.5],['E5',0.5],['C5',2],  ['E5',1.5],['D5',0.5],['C5',1],['G4',1],  ['B4',1],['D5',1],['G5',1],['D5',1],
  ['A5',1.5],['G5',0.5],['F5',1],['C5',1],  ['G5',1.5],['F5',0.5],['D5',1],['B4',1],  ['C5',1],['E5',1],['A5',2],  ['E5',1],['C5',1],['A4',2] ];
const R=[]; let b=4; for(const [n,d] of M){ R.push([n, b, d]); b+=d; }
const POST={
  tags:['handsong','chords','kalimba','ambientmusic','playwithhands','originalmusic','learnmusic','browserinstrument'],
  en:{ title:'Building chords in the air — hold mode | Handsong (original)',
    hook:'An original nocturne in Handsong\'s hold mode: the left hand builds every chord finger by finger and keeps it ringing while it moves; the right hand plays the melody on the kalimba.',
    how:'How to play: left hand («Notes held») — pinch a finger and keep it pinched: its note stays even when the hand moves to another band, so you can add the next note there. Am, F, C, G and home; notes shared by two chords stay pinched. Right hand: the melody, louder near the right edge; farther from the camera at the end.',
    credit:'Music: «Nocturne», Handsong original.' }, };
export default {
  id:'nocturne', title:'Nocturne (Handsong)', bpm:64, lead:1.2, tail:3.5,
  post:POST,
  setup:{ scale:'natural-minor', key:9, field:'rect', hands:{ L:'hold', R:'note' }, timbre:{ L:'light/strings', R:'solo.kalimba' }, fx:{ dly:0.18, vib:0.1, trm:0, bri:0.9 } },
  hands:{
    L:{ notes:L, vol:[[0,0.45],[16,0.5],[36,0.55],[44,0.5],[52,0.35]], rev:[[0,0.35],[40,0.4],[52,0.75]] },
    R:{ notes:R, vol:[[4,0.75],[16,0.8],[32,0.88],[44,0.8],[52,0.6]], rev:[[4,0.42],[32,0.45],[44,0.55],[52,0.85]] } },
};
