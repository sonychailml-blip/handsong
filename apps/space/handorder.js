/* SPACE-15 — WHICH HAND PLAYS, the page's side (the law: pure/handorder.js). Last in boot's frameFilter (the demo's drawn hand included):
   each hand's left/right label is rewritten by its job — the first hand in view gets the label whose role plays the notes, the second the
   effects hand's — so the core's hand roles (handFn) follow the order hands came, not which hand it is. The play hand's size feeds this player's
   near point, which the core's depth reads (calib.js passes nearNow to handCalOpen). The stand resets both for each new player.
   SPACE-17: more hands play notes (four at most, boot's maxHands) — the lead keeps the play label itself, every other play hand gets it with
   its own track number ('Right#3'): the core keys each hand apart and reads its side from the label's start (state.handSide).
   SPACE-37: the side the game began with plays, the other shapes, for everyone (the law) — so two people's effects hands may be in view: the
   oldest keeps the effects label, the others get it with their number ('Left#4'); while two pinch at once, the one that began first is handed
   to the core LAST, so its value is the one that stays (the effects are one for the whole stand). */
import { HANDS } from '../../core/gestures.js';
import { handFn } from '../../core/state.js';
import { calSize } from '../../core/pure/handcal.js';
import { orderNew, orderStep, orderSides, orderReset, orderLead, nearNew, nearStep, nearReset } from './pure/handorder.js';

const O=orderNew(), N=nearNew();
let jobsLast=[];
const since=new Map();   // SPACE-37: an effects hand's key → when its pinch began (the last frame's state)
/* the labels by job: the side whose role is the effects hand's is 'fx' (Night's default: the left) */
const labels=()=>{ const fxL= handFn.ld.R==='fx' && handFn.ld.L!=='fx' ? 'Right' : 'Left'; return { fx:fxL, play: fxL==='Left' ? 'Right' : 'Left' }; };
const head=lab=>[{ categoryName:lab, displayName:lab, score:1, index: lab.slice(0,4)==='Left' ? 0 : 1 }];
/* res → the same result with each hand labelled by its job (a new object only when there are hands) */
export function handOrder(res, now){
  const L=res && res.landmarks;
  if(!Array.isArray(L) || !L.length){ orderStep(O, [], now); jobsLast=[]; return res; }
  const lab=labels(), heads=(res.handednesses||res.handedness)||[];
  const rank=L.map((x,i)=>i).sort((a,b)=>(lab0(heads[a])===lab.play ? 0 : 1)-(lab0(heads[b])===lab.play ? 0 : 1));   // two new hands at once: MediaPipe's own guess first
  const sides=L.map((x,i)=>{ const c=lab0(heads[i]); return c==='Left' ? 'L' : c==='Right' ? 'R' : null; });   // the camera's own guess, before the rewrite
  const jobs=orderStep(O, L, now, null, rank, sides); jobsLast=jobs;
  const lead=orderLead(O), i=O.hands.indexOf(lead); if(lead && i>=0) nearStep(N, calSize(L[i]));
  const fx0=O.hands.filter((k,j)=>jobs[j]==='fx').sort((a,b)=>a.id-b.id)[0];
  const keys=jobs.map((j,k)=> j==='play' ? (O.hands[k]!==lead ? lab.play+'#'+O.hands[k].id : lab.play) : (O.hands[k]!==fx0 ? lab.fx+'#'+O.hands[k].id : lab.fx));
  const H=keys.map(head), out={ ...res, handednesses:H };   // the core reads handednesses first
  /* two or more effects hands, some pinching: the earliest pincher last (it writes last in the frame, so it holds the effects) */
  const fxs=keys.filter((k,j)=>jobs[j]==='fx');
  for(const k of [...since.keys()]) if(!fxs.includes(k)) since.delete(k);
  for(const k of fxs){ const h=HANDS[k], on=!!(h && h.pinch && h.seen!=null); if(on && !since.has(k)) since.set(k, now); else if(!on) since.delete(k); }
  if(fxs.length>1 && since.size){ const w=k=> !since.has(k) ? -1e15 : -since.get(k), idx=keys.map((k,j)=>j).sort((a,b)=>(jobs[a]==='fx' ? 1 : 0)-(jobs[b]==='fx' ? 1 : 0) || (jobs[a]==='fx' ? w(keys[a])-w(keys[b]) : a-b));
    const re=a=>Array.isArray(a) && a.length===keys.length ? idx.map(j=>a[j]) : a;
    out.landmarks=re(L); out.handednesses=re(H); if(res.handedness) out.handedness=re(H); if(res.worldLandmarks) out.worldLandmarks=re(res.worldLandmarks); }
  return out;
}
const lab0=h=>h && h[0] && h[0].categoryName;
/* which hand plays and which shapes, as the camera sees them: { play, fx } 'L' | 'R' | null (the lesson draws its showing hand by it) */
export const handSides=()=>orderSides(O);
/* the core's near point for the depth (null until this player's play hand was seen) */
export const nearNow=()=>N.cam;
/* a new player, or the stand's reset */
export function handOrderReset(){ orderReset(O); nearReset(N); jobsLast=[]; since.clear(); }
/* probe only */
export const handOrderDbg=()=>({ jobs:jobsLast.slice(), tracks:O.tracks.map(k=>k.job), sides:orderSides(O), side:O.side, near:N.near, keys:Object.keys(HANDS) });
