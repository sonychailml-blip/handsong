/* SPACE-3 — ONE PLAYER (pure; the data row «SPACE one player (app)»): of the hands the camera found, keep those of the person in front — a hand
   at least `ratio` of the largest one's size (the player's own two hands stay; someone behind is smaller) and at least `floor` (a passer-by far
   away plays nothing even alone). Size = wrist → middle-finger base, in frame heights (aspect = frame width / height). */
export const PLAYER=Object.freeze({ ratio:0.55, floor:0.035 });
export const handSizeOf=(lm, aspect)=> lm && lm[0] && lm[9] ? Math.hypot((lm[0].x-lm[9].x)*aspect, lm[0].y-lm[9].y) : 0;
/* lms: each hand's 21 points (normalised) → the indices kept, in order */
export function playerKeep(lms, aspect=16/9, o=PLAYER){
  const s=(lms||[]).map(lm=>handSizeOf(lm, aspect)), big=Math.max(0, ...s);
  return s.map((v,i)=>i).filter(i=>s[i]>=o.floor && s[i]>=big*o.ratio);
}
/* a detection result with only the kept hands: every per-hand list (landmarks, handedness…) filtered alike; the same object when all stay */
export function playerFilter(res, aspect){
  const L=res && res.landmarks; if(!Array.isArray(L) || !L.length) return res;
  const keep=playerKeep(L, aspect); if(keep.length===L.length) return res;
  const out={ ...res }; for(const k of Object.keys(res)) if(Array.isArray(res[k]) && res[k].length===L.length) out[k]=keep.map(i=>res[k][i]);
  return out;
}
