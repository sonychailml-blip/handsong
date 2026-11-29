/* «Jingle Bells» — James Lord Pierpont (1857; public domain), the chorus, arranged for two hands. G major, 4/4, quarter = 171: Light's echo repeats
   every 0.35 s — exactly a quarter here, so every note rings again on the next beat (the sleigh's bells).
   Shows: both hands playing — the left a «boom-chick» round bass (root and fifth; the founder: the synth bass too electronic), the right the melody
   on the electric piano (bells; brass was too heavy) with the echo; the second chorus an octave higher and louder (the hand higher and farther out), the last note into a big hall (the hand away).
   Notes: [name, beat, beats]; a bar = 4 beats. Melody checked against the well-known chorus («Jingle bells, jingle bells, jingle all the way…»). */
const seq=(list, b0)=>{ const r=[]; let b=b0; list.forEach(([n,d],i)=>{ const nx=list[i+1]; if(n) r.push(nx && nx[0]===n ? [n, b, d, { gap:Math.min(0.3, d*0.45) }] : [n, b, d]); b+=d; }); return r; };   // a note repeated next: let go a little earlier (a re-pinch needs ~100 ms)
const up=list=>list.map(([n,d])=>[n ? n.replace(/(\d)$/, m=>String(+m+1)) : n, d]);
const A1=[['B4',1],['B4',1],['B4',2], ['B4',1],['B4',1],['B4',2], ['B4',1],['D5',1],['G4',1.5],['A4',0.5], ['B4',4]];
const A2=[['C5',1],['C5',1],['C5',1.5],['C5',0.5], ['C5',1],['B4',1],['B4',1],['B4',0.5],['B4',0.5], ['B4',1],['A4',1],['A4',1],['B4',1], ['A4',2],['D5',2]];
const B2=[['C5',1],['C5',1],['C5',1.5],['C5',0.5], ['C5',1],['B4',1],['B4',1],['B4',1], ['D5',1],['D5',1],['C5',1],['A4',1], ['G4',4]];   // bar 14: «sleigh» as one B (two eighths then the jump to D's band: no time for a hand)
const CHORUS=[...A1, ...A2, ...A1, ...B2];   // 16 bars
const R=[ ...seq(CHORUS, 8), ...seq(up(CHORUS), 72) ];   // after 2 bars of bass alone; the second chorus an octave up
/* the bass: the root on beat 1, the fifth on beat 3 (each held a little under two beats); harmony a bar: G G G G | C G A D | G G G G | C G D G */
const H=['G','G','G','G','C','G','A','D','G','G','G','G','C','G','D','G'], BASS={ G:['G3','D4'], C:['C4','G3'], A:['A3','E4'], D:['D4','A3'] };
const L=[];
for(const b of [0,4]) L.push(['G3', b, 1.7], ['D4', b+2, 1.7]);   // intro: 2 bars of bass alone
for(const c0 of [8,72]) H.forEach((h,i)=>{ const b=c0+i*4, [r,f]=BASS[h]; if(c0===72 && i===15){ L.push([r, b, 3.6]); return; } L.push([r, b, 1.7], [f, b+2, 1.7]); });
const POST={
  tags:['handsong','jinglebells','christmasmusic','christmas','electricpiano','playwithhands','airpiano','learnmusic','browserinstrument'],
  en:{ title:'Jingle Bells played in the air — no instrument, just hands | Handsong',
    hook:"Jingle Bells on Handsong, the instrument you play in the air in front of your camera: the left hand plays the bass, the right hand the melody on the electric piano — with an echo that rings on every beat, like sleigh bells.",
    how:'How to play: left hand («Notes», Round bass) — the root on beat 1 and the fifth on beat 3, far to the left so the bass is loud. Right hand («Notes», Electric piano) — the melody; the second time an octave higher, the hand farther to the right for more volume, and away from the camera on the last note for a big hall.',
    credit:'Music: «Jingle Bells», James Lord Pierpont, 1857 — public domain.' }, };
export default {
  id:'jingle', title:'Jingle Bells (Pierpont)', bpm:171, lead:1.2, tail:3.5,
  post:POST,
  setup:{ scale:'major', key:7, field:'rect', hands:{ L:'note', R:'note' }, timbre:{ L:'light/bass-round', R:'solo.firefly' }, fx:{ dly:0.3, vib:0.12, trm:0, bri:1 } },
  hands:{
    L:{ notes:L, vol:[[0,0.92],[72,0.95],[132,0.9]], rev:[[0,0.2],[132,0.5]] },
    R:{ notes:R, vol:[[8,0.72],[40,0.78],[72,0.88],[104,0.94],[132,0.92]], rev:[[8,0.22],[72,0.3],[128,0.4],[132,0.85]] } },
};
