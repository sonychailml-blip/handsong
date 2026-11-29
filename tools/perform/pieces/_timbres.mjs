/* A measuring run, not a piece: each timbre plays one note for 1.2 s, dry (the hand near), then 2.3 s of silence — the clip gives each timbre's
   loudness (plain and «as a phone hears it») and its tail after the finger lifts. Two halves (Light's clip is at most 60 s): _timbres-a / -b. */
export const ALL=[['solo.supersaw','A4'],['light/soft-lead','A4'],['solo.firefly','A4'],['solo.organ','A4'],['solo.breath-flute','A4'],['solo.reed','A4'],
  ['light/brass','A4'],['light/strings','A4'],['solo.guitar','A4'],['solo.kalimba','A4'],['light/pad-warm','A4'],['light/pad-glass','A4'],['light/pad-breath','A4'],
  ['solo.pad','A4'],['light/bass-round','A3'],['light/bass-synth','A3'],['light/bass-pluck','A3'],['light/strings','A3']];
export function half(list){ const notes=[], events=[];
  list.forEach(([id,n],k)=>{ const b0=k*3.5; if(k) events.push({ beat:b0-0.4, timbre:{ R:id } }); notes.push([n, b0, 1.2, { gap:0 }]); });
  return { segs:list.map(([id,n],k)=>({ id, n, on:1.2+k*3.5, off:1.2+k*3.5+1.2, end:1.2+k*3.5+3.1 })),
    piece:{ bpm:60, lead:1.2, tail:1.0, setup:{ scale:'major', key:9, field:'rect', hands:{ L:'fx', R:'note' }, timbre:{ R:list[0][0] } }, events,
      hands:{ R:{ notes, vol:[[0,0.7]], rev:[[0,0]] } } } };
}
