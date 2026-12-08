/* SPACE-4 — THE DEMO PLAY, the page's side (the law: pure/demo.js). While nobody is there, now and then a short phrase is played by a drawn
   hand: its pose (core/gestures/pose.js, the probes' own generator) goes into the camera's detection result in boot's frameFilter, so the app
   hears and shows it exactly as a person's hand — the notes, the forest's light, the music's answer. A real hand ends it at once (that frame
   carries the real hands only; the drawn hand's notes close by the core's own watchdog). The stand counts only real hands (demoReal). */
import { pose } from '../../core/gestures/pose.js';
import { demoPose, demoDue } from './pure/demo.js';

let on=false, t0=0, since=0, real=0, played=false, cur=null, enabled=true, runs=0, last=0;
/* boot's frameFilter, after the player filter: res → the same result, or one with the drawn hand while a phrase runs and no real hand is here */
export function demoFilter(res, now){
  const L=res && res.landmarks; real=Array.isArray(L) ? L.length : 0;
  if(real){ if(on) demoStop(); since=0; return res; }
  if(!on) return res;
  const p=demoPose(now-t0); cur=p;
  if(!p){ demoStop(); return res; }
  return { ...(res||{}), landmarks:[pose(p)], handednesses:[[{ categoryName:'Right', displayName:'Right', score:1, index:0 }]] };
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
/* probe only: start a phrase now (as if due) / the state */
export function demoStartDbg(now=performance.now()){ on=true; t0=now; played=true; runs++; }
export const demoDbg=()=>({ on, since, real, played, runs, enabled, note: cur ? cur.note : -1 });
