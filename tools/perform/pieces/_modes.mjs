/* helpers for the series «Modes in a minute» (not a piece). A mode on its own tonic; the left hand holds chords on strings (tonic + octave, or degrees
   that fall on different fingers: 1 3 8 · 1 4 6 · 2 5 7 · 2 4 7 · 2 4), the right hand plays on the reed. Parts: the scale up and down, the colour
   note against the tonic chord, a short tune of our own. Degrees 1…8 (9 = 2 an octave up). Beats in quarters. */
import { seq } from './_lib.mjs';
const PC=['C','C#','D','D#','E','F','F#','G','G#','A','A#','B'], nm=m=>PC[((m%12)+12)%12]+(Math.floor(m/12)-1);
export const setupOf=(scale,key)=>({ scale, key, field:'rect', hands:{ L:'hold', R:'note' }, timbre:{ L:'light/strings', R:'solo.reed' }, oct:{ L:-1, R:0 }, fx:{ dly:0.08, vib:0.12, trm:0, bri:0.95 } });
const CH={ one:[1,3,8], drone:[1,8], four:[1,4,6], five:[2,5,7], seven:[2,4,7], two:[2,4] };
export function lessonOf({ semis, key, colour, tune, chords, caps }){
  const deg=(d,base)=>nm(base+semis[(d-1)%7]+12*Math.floor((d-1)/7)), hi=60+key, lo=48+key, R=[], L=[], captions=[];
  const hold=(name,b,d)=>CH[name].forEach((x,i)=>L.push([deg(x,lo), b+i*0.35, d-0.6-i*0.35]));
  const run=(list,b)=>R.push(...seq(list.map(([d,n])=>[deg(d,hi), n]), b));
  hold('drone',0,10); run([...[1,2,3,4,5,6,7].map(d=>[d,1]),[8,2]], 1);
  hold('drone',10,10); run([...[8,7,6,5,4,3,2].map(d=>[d,1]),[1,2]], 11);
  hold('one',20,10); run(colour, 21);
  const t0=30; chords.forEach((c,i)=>hold(c, t0+i*4, i===chords.length-1 ? 5 : 4)); run(tune, t0);
  captions.push({ beat:0.2, beats:9.6, text:caps.name, sub:caps.notes }, { beat:10.2, beats:9.6, text:caps.formula, sub:caps.steps }, { beat:20.2, beats:9.2, text:caps.colour, sub:caps.colourSub },
    { beat:30.2, beats:11.6, text:caps.mood, sub:caps.moodSub }, { beat:42.2, beats:12.6, text:caps.heard, sub:caps.heardSub });
  return { captions, hands:{ L:{ notes:L, vol:[[0,0.42],[30,0.46],[54,0.42]], rev:[[0,0.4],[50,0.7]] }, R:{ notes:R, vol:[[0,0.72],[30,0.8],[42,0.84],[54,0.7]], rev:[[0,0.3],[30,0.38],[50,0.75]] } } };
}
export const piece=(id, title, m, post)=>({ id:'mode-'+id, lesson:'mode', title, bpm:80, lead:1.2, tail:3.5, post, setup:setupOf(id, m.key), ...lessonOf(m) });
export const tags=(...x)=>['handsong','musictheory','modes',...x,'scales','learnmusic','playwithhands','airpiano','browserinstrument'];
export const HOW='How to play: left hand («Notes held», Strings) — pinch the tonic and its octave, then the chords, finger by finger, and keep them. Right hand («Notes», Reed) — the scale, one finger per note, four notes in a band; then make up your own tune over the held chord.';
export const HOOK=name=>`The ${name} in one minute: its notes, its formula, the note that gives it its colour, and a short tune. Played in Handsong, the instrument you play in the air.`;
