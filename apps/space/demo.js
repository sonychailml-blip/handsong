/* SPACE-4 — THE DEMO PLAY, the page's side (the law: pure/demo.js). While nobody is there, now and then a short phrase is played by a drawn
   hand: its points (SPACE-15: the showing hand's law, learnhand.js — the silhouette the waiting screen draws) go into the camera's detection result in boot's frameFilter, so the app
   hears and shows it exactly as a person's hand — the notes, the forest's light, the music's answer. A real hand ends it at once (that frame
   carries the real hands only; the drawn hand's notes close by the core's own watchdog). The stand counts only real hands (demoReal). */
import { viewRect, mirrored } from '../../core/state.js';
import { demoHand, demoDue } from './pure/demo.js';
import { ghostPoints } from './learnhand.js';   // SPACE-15: the showing hand's law — the waiting screen's silhouette and these points are one hand

let on=false, t0=0, since=0, real=0, played=false, cur=null, enabled=true, runs=0, last=0;
/* boot's frameFilter, after the player filter: res → the same result, or one with the drawn hand while a phrase runs and no real hand is here */
export function demoFilter(res, now){
  const L=res && res.landmarks; real=Array.isArray(L) ? L.length : 0;
  if(real){ if(on) demoStop(); since=0; return res; }
  if(!on) return res;
  const p=demoHand(now-t0); cur=p;
  if(!p){ demoStop(); return res; }
  return { ...(res||{}), landmarks:[demoPoints(p, innerWidth, innerHeight)], handednesses:[[{ categoryName:'Right', displayName:'Right', score:1, index:0 }]] };
}
/* SPACE-15: the drawn hand on a W × H screen (the waiting screen draws its silhouette from the same o) */
export const demoGhost=(p, W, H)=>({ side:'R', x:p.x*W, y:p.y*H, unit:p.s*H*0.9, amt:p.amt, roll:p.roll });
/* → the 21 points in the camera's raw coordinates: screen fractions back through the live crop and mirror (rule #12, as core/gestures/pose.js) */
function demoPoints(p, W, H){
  const vr=viewRect, m=mirrored(), lm=ghostPoints(demoGhost(p, W, H)).map(q=>{ const x=q.x/W*(vr.ax1-vr.ax0)+vr.ax0, y=q.y/H*(vr.ay1-vr.ay0)+vr.ay0; return { x: m ? 1-x : x, y, z:0 }; });
  lm.synthetic=true;   // CORE-1: calibration refuses generated hands
  return lm;
}
function demoStop(){ on=false; cur=null; since=0; }
/* once per screen frame from the stand: idle = nobody there; starts a phrase when one is due */
export function demoTick(now, idle){
  const dt= last ? Math.max(0, Math.min(250, now-last)) : 0; last=now;
  if(on){ if(!idle) demoStop(); return; }
  since+=dt;
  if(enabled && demoDue(idle, since, played)){ on=true; t0=now; played=true; runs++; }
}
/* how many real hands the last camera frame had (the drawn one never counts) */
export const demoReal=()=>real;
/* the drawn hand now (for the waiting screen's showing hand), or null */
export const demoNow=()=> on ? cur : null;
/* the operator's switch (on by default) */
export function demoEnable(v){ enabled=!!v; if(!enabled && on) demoStop(); }
export const demoEnabled=()=>enabled;   // SPACE-9: the operator's panel
/* probe only (SPACE-17): a drawn hand's camera points for p = { x, y, s, amt[4], roll } (screen fractions), as the demo makes them */
export const demoPointsDbg=p=>demoPoints(p, innerWidth, innerHeight);
/* probe only: start a phrase now (as if due) / the state */
export function demoStartDbg(now=performance.now()){ on=true; t0=now; played=true; runs++; }
export const demoDbg=()=>({ on, since, real, played, runs, enabled, note: cur ? cur.note : -1 });
