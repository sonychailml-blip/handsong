/* LIGHT-23 — Light's note names, spelled by theory (spelling.js) for the scale and key in play: the field's labels (draw.js), the key and its
   menu, the hands' octave ranges (controls.js), the clips' posts (tools/perform/describe.js). A note outside the scale (a pentatonic's missing
   degree in a post) takes the key's harmonic chromatic name. A scale that is not 12-note keeps core's own names (null here). */
import { CUR, IVX, viewKey, scaleById } from '../../core/scales.js';
import { spellScale, octaveOf } from './spelling.js';

const semisOf=s=>IVX(s).slice(0,-1).map(x=>((x%s.edo)+s.edo)%s.edo);   // each degree's semitones above the tonic (the top tonic left out)
const keyOf=s=>((viewKey(s)%12)+12)%12;
export const spellOf=(s=CUR())=> s && s.edo===12 ? spellScale(s.id, semisOf(s), keyOf(s)) : null;
/* the name of a degree of the scale in play (the top tonic included), or null */
export function degName(deg, s=CUR()){ const sp=spellOf(s); if(!sp) return null; const iv=IVX(s); return sp.names.get(((iv[deg]%12)+12)%12)||null; }
/* the tonic's name when scale `id` is played in key k (the key menu: D♭ in major, C♯ in minor) */
export function keyNameIn(k, id){ const s=scaleById(id); if(!s || s.edo!==12) return null; const sp=spellScale(s.id, semisOf(s), k); return sp ? sp.tonic : null; }
/* any pitch's name in the scale in play: the scale's own spelling, else the key's harmonic chromatic one */
export function pcName(midi, s=CUR()){ if(!s || s.edo!==12) return null; const k=keyOf(s), st=((Math.round(midi)-k)%12+12)%12, sp=spellOf(s);
  return (sp && sp.names.has(st) && semisOf(s).includes(st)) ? sp.names.get(st) : spellScale('chromatic', [], k).names.get(st); }
/* a pitch's name with its octave number (scientific: C4 = middle C; B♯3 sounds as C4) */
export function noteNameAt(midi, s=CUR()){ const n=pcName(midi, s); return n ? n+octaveOf(midi, n) : null; }
