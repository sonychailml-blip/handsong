/* Canon in D — Johann Pachelbel (c. 1680; public domain), arranged for two hands on Light's four-notes-a-rectangle field.
   v2 (the founder: the bass was too quiet on a laptop or phone; the strings' long tail blurred the quick variation): the bass is Light's synth bass
   an octave up (D3–D4: a phone speaker gives almost nothing below ~150 Hz — measured, docs/light/VIDEOS.md), its hand farther out (louder); the
   melody is the organ (Pachelbel's own instrument; a 1 s tail instead of the strings' 2 s). Dynamics: each variation louder (the right hand moves
   outward), the quick one drier for clarity, the last chord into a big hall (the hand moves away: its points shrink), then a fade (the hand moves in).
   Notes: [name | [chord], beat, beats]. */
const BASS=['D4','A3','B3','F#3','G3','D3','G3','A3'];
const bass=[]; for(let c=0;c<4;c++) BASS.forEach((n,i)=>bass.push([n, c*16+i*2, 2]));
bass.push(['D3', 64, 4]);
const half=(seq, b0)=>seq.map((n,i)=>[n, b0+i*2, 2]);
const quarter=(seq, b0)=>seq.map((n,i)=>[n, b0+i, 1]);
const POST={
  tags:['handsong','canonind','pachelbel','airpiano','playwithhands','classicalmusic','learnmusic','browserinstrument'],
  en:{ title:'Canon in D played in the air — no instrument, just hands | Handsong',
    hook:'Pachelbel\'s Canon, played with two hands in front of a laptop camera. Left hand: the bass. Right hand: the melody. Nothing to touch.',
    how:'How to play: left hand low on the screen and far to the left (louder there); right hand on the right — move it outward as the variations grow, and away from the camera on the last chord for a big hall. In one band, let the next finger land before the last one lifts.',
    credit:'Music: Johann Pachelbel, Canon in D (c. 1680), public domain. Arrangement and performance: Handsong.' }, };
export default {
  id:'canon', title:'Canon in D (Pachelbel)', bpm:76, lead:1.2, tail:3.0,
  post:POST,
  setup:{ scale:'major', key:2, field:'rect', hands:{ L:'note', R:'note' }, timbre:{ L:'light/bass-synth', R:'solo.organ' }, oct:{ L:0 }, fx:{ dly:0.08, vib:0.15, trm:0, bri:1 } },
  hands:{
    L:{ notes:bass, vol:[[0,0.72],[16,0.8],[48,0.88],[64,0.9],[67,0.6]], rev:[[0,0.18],[48,0.15],[62,0.25],[68,0.6]] },
    R:{ notes:[
        ...half(['F#5','E5','D5','C#5','B4','A4','B4','C#5'], 16),
        ...half(['D5','C#5','B4','A4','G4','F#4','G4','E4'], 32),
        ...quarter(['D5','F#5','A5','G5','F#5','D5','F#5','E5','D5','B4','D5','A5','G5','B5','A5','G5'], 48),
        [['D5','F#5'], 64, 4] ],
      vol:[[14,0.45],[24,0.55],[31,0.6],[40,0.68],[47,0.72],[58,0.85],[64,0.85],[66,0.7],[68,0.45]], rev:[[14,0.35],[44,0.4],[48,0.22],[62,0.25],[64,0.55],[68,0.9]] } },
};
