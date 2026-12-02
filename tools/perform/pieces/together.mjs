/* «Together» — our own piece, made to show the effects hand moving SEVERAL effects at once (LIGHT-28): index + middle (echo + vibrato), ring + little
   (tremolo + brightness), then index + middle + ring. A minor pentatonic, 4/4, quarter = 86 (Light's echo on the eighths). Right hand: SuperSaw. */
import { seq } from './_lib.mjs';
const p1=[['A4',1],['C5',1],['D5',1],['E5',1], ['G5',1.5],['E5',0.5],['D5',2], ['C5',1],['D5',1],['E5',1],['C5',1], ['A4',3],[null,1]];
const p2=[['E5',1],['G5',1],['A5',2], ['G5',1],['E5',1],['D5',2], ['C5',1],['E5',1],['D5',1],['C5',1], ['A4',3],[null,1]];
const R=seq([...p1,...p2,...p1,...p2.slice(0,-2),['A4',4]], 0);
const POST={ tags:['handsong','synth','supersaw','effects','delay','tremolo','playwithhands','airinstrument','learnmusic','browserinstrument'],
  en:{ title:'Several effects in one hand: echo, vibrato, tremolo, tone | Handsong', overlay:'One hand — several effects at once',
    hook:'One hand plays the melody, the other changes several effects at once in Handsong, the instrument you play in the air: touch two or three fingers to the thumb and raise the hand.',
    how:'How to play: right hand («Notes», SuperSaw) — the melody. Left hand («Effects»): index + middle to the thumb and up — echo and vibrato together; ring + little and up — tremolo and brightness; down again to take them away; at the end index, middle and ring together. Each finger has its own colour: the rings grow as its effect grows.',
    credit:'Music: Handsong original.' } };
export default { id:'together', title:'Together (Handsong original)', bpm:86, lead:1.2, tail:3.5, post:POST,
  setup:{ scale:'minor-penta', key:9, field:'rect', hands:{ L:'fx', R:'note' }, timbre:{ L:'solo.supersaw', R:'solo.supersaw' }, oct:{ L:0, R:0 }, fx:{ dly:0.05, vib:0.05, trm:0, bri:0.6 } },
  captions:[ { beat:14.6, beats:6, text:'Index + middle', sub:'echo + vibrato' }, { beat:30.6, beats:6, text:'Ring + little', sub:'tremolo + brightness' }, { beat:50.6, beats:7, text:'Index + middle + ring', sub:'echo + vibrato + tremolo' } ],
  hands:{ R:{ notes:R, vol:[[0,0.6],[16,0.72],[32,0.68],[52,0.8],[64,0.5]], rev:[[0,0.35],[32,0.4],[56,0.6],[64,0.9]] },
    L:{ x:0.2, fx:[ { beat:15, fx:['dly','vib'], to:0.4, beats:3 }, { beat:27, fx:['dly','vib'], to:0.1, beats:2 }, { beat:31, fx:['trm','bri'], to:0.35, beats:3 }, { beat:45, fx:['trm','bri'], to:0.02, beats:2 }, { beat:51, fx:['dly','vib','trm'], to:0.4, beats:4 } ] } } };
