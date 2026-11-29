/* measuring run (SITE-10 / the founder's question about uneven kalimba notes): the bell figure alone on the kalimba, no left hand, constant volume */
const OST=['Bb4','A4','Bb4','G4'];
const fig=(b0)=>[[OST[0], b0, 1],[OST[1], b0+1, 0.5],[OST[2], b0+1.5, 0.5],[OST[3], b0+2, 1]];
const R=[]; for(let i=0;i<16;i++) R.push(...fig(i*3));
export default { id:'_bells', title:'bells test', bpm:120, lead:1.2, tail:2,
  setup:{ scale:'natural-minor', key:7, field:'rect', hands:{ L:'fx', R:'note' }, timbre:{ R:'solo.kalimba' }, oct:{ R:1 }, fx:{ dly:0, vib:0.1, trm:0, bri:0.9 } },
  hands:{ R:{ notes:R, vol:[[0,0.7]], rev:[[0,0.25]] } } };
