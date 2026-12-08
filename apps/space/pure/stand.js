/* SPACE-2 — THE STAND'S LAW (pure; the data row «SPACE stand loop (app)»): waiting ↔ play by the hands in view, with its own clock (dt).
   A hand → play. No hand for hintMs → waiting again (the screen only). No hand for resetMs after someone played → one reset. */
export const STAND=Object.freeze({ hintMs:3000, resetMs:15000, restEveryMs:600000, restMs:20000 });
/* SPACE-12: the screen's rest (burn-in care) — after each restEveryMs with nobody there the still words leave the screen for restMs */
export const standRest=away=> away>=STAND.restEveryMs && away%STAND.restEveryMs<STAND.restMs;
export const standNew=()=>({ mode:'wait', away:STAND.resetMs, resetDone:true, played:false });
/* → { st, reset } — reset is true on the one step the stand resets */
export function standStep(s, { dt=0, hands=0 }={}){
  if(hands>0) return { st:{ mode:'play', away:0, resetDone:false, played:true }, reset:false };
  const away=s.away+Math.max(0, dt), mode= s.mode==='play' && away>=STAND.hintMs ? 'wait' : s.mode, reset=!s.resetDone && away>=STAND.resetMs;
  return { st:{ ...s, mode, away, resetDone:s.resetDone || reset }, reset };
}
