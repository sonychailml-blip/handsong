/* SPACE-15 — WHICH HAND PLAYS, AND HOW NEAR (pure; the data row «SPACE hand order (app)»).
   ORDER (SPACE-37, the founder: «the side the game began with plays, the other shapes — for everyone at the stand»): the FIRST hand in view
   sets the PLAY SIDE (the camera's own left / right, by its votes over its first `decideMs`); from then on every hand on that side plays the
   notes and every hand on the other side shapes the sound — the same for a second person. A hand's job is fixed once it has been seen
   `decideMs` (a label flip later changes nothing); the play side changes only when the player leaves (orderReset: both hands gone and the
   stand decided so) — never because one hand is lost or rests. Hands are followed between frames by their palm's place. Without the
   camera's sides (none given): the first hand plays, the next shapes. (SPACE-15's «a lone effects hand takes the notes» and SPACE-17's
   «does it look like the lead's other hand» by distance and size are gone: they guessed wrong.)
   NEAR: the depth's near end is each player's own — their nearest reach so far (the play hand's size, smoothed); the core's calibrated law
   reads it (core/handcal.js `near`, CORE-35), so the depth works wherever the player stands. The LEAD (its depth, its lesson) is the oldest
   play hand. */
export const ORDER=Object.freeze({ keepMs:700, match:0.3, decideMs:250 });
const palm=lm=>({ x:(lm[0].x+lm[9].x)/2, y:(lm[0].y+lm[9].y)/2, s:Math.hypot(lm[0].x-lm[9].x, lm[0].y-lm[9].y) });
export const orderNew=()=>({ tracks:[], t:null, n:0, hands:[], side:null });
/* the lead: the oldest play hand in view lately (null: none) */
export const orderLead=O=>{ let b=null; for(const k of O.tracks) if(k.job==='play' && (!b || k.id<b.id)) b=k; return b; };
const sideOf=k=> k.v.L===k.v.R ? null : k.v.L>k.v.R ? 'L' : 'R';
const other=sd=> sd==='L' ? 'R' : sd==='R' ? 'L' : null;
/* a hand not yet fixed: its job by its side against the play side (or, before that is known, the oldest play hand's side) */
function jobOf(O, k){
  const own=sideOf(k); let ref=O.side;
  if(!ref){ const lead=O.tracks.filter(q=>q!==k && q.job==='play').sort((a,b)=>a.id-b.id)[0]; ref= lead ? sideOf(lead) : null;
    if(!lead) return 'play'; }   // nobody plays yet: this is the first hand
  if(own && ref) return own===ref ? 'play' : 'fx';
  return O.tracks.some(q=>q!==k && q.job==='play') ? 'fx' : 'play';   // a side unknown: as SPACE-15, the first plays, the next shapes
}
/* O: the tracker; lms: the hands (21 points each) in the camera's order; t: ms; busy: unused since SPACE-37 (kept for the callers); rank: the
   camera's indices in the order new hands are taken (default: as found); sides: the camera's own 'L' | 'R' per hand → each hand's job */
export function orderStep(O, lms, t, busy=null, rank=null, sides=null){
  const L=lms||[], P=L.map(palm), jobs=new Array(P.length).fill(null), trk=new Array(P.length).fill(null); O.t=t;
  O.tracks=O.tracks.filter(k=>t-k.t<=ORDER.keepMs);
  const pairs=[]; for(let i=0;i<P.length;i++) for(const k of O.tracks) pairs.push([Math.hypot(P[i].x-k.x, P[i].y-k.y), i, k]);
  pairs.sort((a,b)=>a[0]-b[0]);
  const used=new Set();
  for(const [d,i,k] of pairs){ if(d>ORDER.match || trk[i] || used.has(k)) continue; trk[i]=k; used.add(k); k.x=P[i].x; k.y=P[i].y; k.s=P[i].s; k.t=t; }
  for(const i of (rank || P.map((p,j)=>j))) if(i<P.length && !trk[i]){ trk[i]={ id:++O.n, job:null, x:P[i].x, y:P[i].y, s:P[i].s, t, t0:t, v:{ L:0, R:0 }, fixed:false }; O.tracks.push(trk[i]); }
  if(sides) for(let i=0;i<P.length;i++) if(!trk[i].fixed && (sides[i]==='L' || sides[i]==='R')) trk[i].v[sides[i]]++;   // a fixed hand's votes stop
  for(const k of [...trk].sort((a,b)=>a.id-b.id)) if(!k.fixed){ k.job=jobOf(O, k);
    if(t-k.t0>=ORDER.decideMs){ k.fixed=true;
      if(!O.side && k.job==='play' && sideOf(k) && !O.tracks.some(q=>q!==k && q.fixed && q.job==='play')) O.side=sideOf(k); } }   // the first play hand sets the side
  for(let i=0;i<P.length;i++) jobs[i]=trk[i].job;
  O.hands=trk; return jobs;
}
/* which hand each job is: { play, fx } — 'L' | 'R' | null (no side known yet) */
export function orderSides(O){
  if(O.side) return { play:O.side, fx:other(O.side) };
  const lead=orderLead(O), fx=O.tracks.filter(q=>q.job==='fx').sort((a,b)=>b.t-a.t)[0];
  return { play: lead ? sideOf(lead) : null, fx: fx ? sideOf(fx) : null }; }
export const orderReset=O=>{ O.tracks=[]; O.t=null; O.n=0; O.hands=[]; O.side=null; };

export const NEAR=Object.freeze({ a:0.35, grow:1.02, noise:0.003 });
export const nearNew=()=>({ sm:null, near:null, cam:null });
/* one play-hand size (wrist → middle-finger base, the core's calSize) → the near point { near, noise }: the same object until it grows */
export function nearStep(N, size){
  if(!(size>0)) return N.cam;
  N.sm= N.sm==null ? size : N.sm+NEAR.a*(size-N.sm);
  if(N.near==null || N.sm>N.near*NEAR.grow){ N.near=N.sm; N.cam=Object.freeze({ near:N.near, noise:NEAR.noise }); }
  return N.cam;
}
export const nearReset=N=>{ N.sm=null; N.near=null; N.cam=null; };
