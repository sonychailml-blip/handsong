// Note names as music theory writes them — Light's spelling (apps/light/spelling.js, LIGHT-23; our own code, copied whole at
// ENGINE-22 so the Studio names notes as Light does), and its use on the engine's field_view (a 12-note mode: every degree a
// whole number of semitones over a 1200-cent period; any other keeps Full's own labels).
/* LIGHT-23 — NOTE NAMES AS MUSIC THEORY WRITES THEM (the founder: «every note named correctly»). Pure (no DOM, no audio): the name of every note of
   a scale in a key, spelled by the rules of theory — not one fixed list of sharps:
   · a seven-note scale (major, the minors, the modes, harmonic / melodic major, Hungarian minor, Phrygian dominant, double harmonic) uses each letter
     A–G exactly once, in order from the tonic (G minor: G A B♭ C D E♭ F, never A♯ or D♯);
   · the tonic's spelling is the one that needs the fewest accidentals in that scale (D♭ major, 5 flats, not C♯ major, 7 sharps; C♯ minor, 4 sharps,
     not D♭ minor), a double sharp or flat counting heavily; an exact tie (F♯ / G♭ major, D♯ / E♭ minor) takes the sharp spelling;
   · the pentatonics take their parent scale's spelling (major pentatonic ⊂ major, minor pentatonic ⊂ natural minor); the blues adds the flat fifth
     (A blues: A C D E♭ E G);
   · the whole-tone scale uses six consecutive letters (C D E F♯ G♯ A♯);
   · the chromatic scale is the HARMONIC CHROMATIC SCALE of its key — 1 ♭2 2 ♭3 3 4 ♯4 5 ♭6 6 ♭7 7, the same up and down (in C: C D♭ D E♭ E F F♯ G A♭
     A B♭ B): it holds every note of the key's major and minor; no fixed spelling of twelve notes fits every chord, so a chord's own correct names
     are given where chords are named (the chord video's captions).
   Names use ♯ and ♭ (a double: ♯♯ / ♭♭). */
const LETTERS=['C','D','E','F','G','A','B'], NATURAL=[0,2,4,5,7,9,11];
const PARENT={ 'major-penta':[0,2,4,5,7,9,11], 'minor-penta':[0,2,3,5,7,8,10], 'blues':[0,2,3,5,7,8,10] };
const HARMONIC_CHROMATIC=[0,1,1,2,2,3,3,4,5,5,6,6];   // the letter step (from the tonic's letter) of each semitone 0…11
const acc=(letter, pc)=>{ const d=((pc-NATURAL[letter])%12+12)%12; return d>6 ? d-12 : d; };   // −6…6 semitones off the natural letter
export const accStr=a=> a>0 ? '♯'.repeat(a) : a<0 ? '♭'.repeat(-a) : '';
/* semitone (0…11 above the tonic) → letter step from the tonic's letter, for a scale given by its id and its semitones */
function letterSteps(id, semis){
  if(id==='chromatic') return new Map(HARMONIC_CHROMATIC.map((st,s)=>[s, st]));
  if(PARENT[id]){ const m=new Map(PARENT[id].map((s,i)=>[s, i])); if(id==='blues') m.set(6, 4); return m; }   // the blues' flat fifth: the fifth's letter, lowered
  const sorted=[...new Set(semis.map(s=>((s%12)+12)%12))].sort((a,b)=>a-b);
  if(sorted.length===7 || sorted.length===6) return new Map(sorted.map((s,i)=>[s, i]));   // 7 notes: every letter once; 6 (whole-tone): six consecutive letters
  return null;
}
const MEMO=new Map();
/* the spelling of a scale in a key: { tonic, names: Map(semitone above the tonic → name), letters: Map(semitone → letter index), accidentals } — or null
   for a scale this does not know (the caller keeps its own names) */
export function spellScale(id, semis, key){
  const k=((key%12)+12)%12, mk=id+'|'+semis.join(',')+'|'+k; if(MEMO.has(mk)) return MEMO.get(mk);
  const steps=letterSteps(id, semis); if(!steps){ MEMO.set(mk, null); return null; }
  let best=null;
  for(let t=0;t<7;t++){ const ta=acc(t, k); if(Math.abs(ta)>1) continue;   // a tonic is a letter, sharp or flat (never a double)
    let score=0; const names=new Map(), letters=new Map(); let n=0;
    for(const [s,st] of steps){ const L=(t+st)%7, a=acc(L, (k+s)%12); names.set(s, LETTERS[L]+accStr(a)); letters.set(s, L); score+= Math.abs(a)>=2 ? 10 : Math.abs(a); n+=Math.abs(a); }
    const cand={ tonic:LETTERS[t]+accStr(ta), ta, names, letters, accidentals:n, score };
    if(!best || cand.score<best.score || (cand.score===best.score && cand.ta>best.ta)) best=cand; }
  MEMO.set(mk, best); return best;
}
/* the octave number of a spelled note at a MIDI pitch (scientific: C4 = middle C; B♯3 sounds as C4, C♭4 as B3) */
export function octaveOf(midi, name){ const a=(name.match(/♯/g)||[]).length-(name.match(/♭/g)||[]).length; return Math.floor((Math.round(midi)-a)/12)-1; }

/* the semitones of a field_view's degrees, or null when its mode is not 12-note (Pythagorean, maqam, 31 equal …) */
export function semisOf(fv){
  if(!fv || !fv.mode || !fv.cents?.length || Math.abs(fv.period-1200)>1e-6) return null;
  const s=fv.cents.map(c=>Math.round(c/100)); return fv.cents.every((c,i)=>Math.abs(c-100*s[i])<1e-6) ? s : null;
}
/* degree → name for a field_view (degree n, the doubled top note, is the tonic's name), or null */
export function namerOf(fv){
  const s=semisOf(fv); if(!s) return null; const sp=spellScale(fv.mode, s, fv.key); if(!sp) return null;
  return d=>sp.names.get(s[((d%s.length)+s.length)%s.length]%12) ?? null;
}
/* the tonic's name when a 12-note mode (its semitones) is played in key k (the key menu: D♭ in major, C♯ in minor) */
export function keyNameIn(k, id, semis){ const sp=semis ? spellScale(id, semis, k) : null; return sp ? sp.tonic : null; }
