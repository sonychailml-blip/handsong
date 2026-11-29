/* A measuring run, not a piece: the right hand plays the same three notes on each timbre in turn (a timbre change between them, as a person
   taps the menu), at a fixed volume and reverb — the clip's loudness per segment, plain and «as a phone hears it», compares the timbres. */
const SEG=[['light/strings',['F#5','E5','D5']], ['light/bass-round',['D2','A2','B2']], ['light/bass-synth',['D2','A2','B2']], ['light/bass-pluck',['D2','A2','B2']],
  ['light/bass-round',['D3','A3','B3']], ['light/bass-synth',['D3','A3','B3']], ['light/bass-pluck',['D3','A3','B3']], ['light/strings',['D3','A3','B3']]];
const notes=[], events=[];
SEG.forEach(([id, ns], k)=>{ const b0=k*7; if(k) events.push({ beat:b0-0.6, timbre:{ R:id } }); ns.forEach((n,i)=>notes.push([n, b0+i*2, 1.8])); });
export const SEGMENTS=SEG.map(([id,ns],k)=>({ id, notes:ns.join(' '), from:1.2+k*7, to:1.2+k*7+6 }));
export default {
  id:'_levels', bpm:60, lead:1.2, tail:1.0,
  setup:{ scale:'major', key:2, field:'rect', hands:{ L:'fx', R:'note' }, timbre:{ R:SEG[0][0] } },
  events,
  hands:{ R:{ notes, vol:[[0,0.7]], rev:[[0,0.15]] } },
};
