/* SPACE-15 — WHICH HAND PLAYS, AND HOW NEAR (pure; the data row «SPACE hand order (app)»).
   ORDER: at a stand the first hand to come into view plays the notes and the second shapes the sound, left or right alike. Each hand is
   followed between frames by its palm's place (MediaPipe's left/right label can flip); a hand lost for a moment keeps its job; a lone
   effects hand takes the notes once it has rested (no pinch) for promoteMs.
   NEAR: the depth's near end is each player's own — their nearest reach so far (the play hand's size, smoothed); the core's calibrated law
   reads it (core/handcal.js `near`, CORE-35), so the depth works wherever the player stands. */
export const ORDER=Object.freeze({ keepMs:700, promoteMs:500, match:0.3 });
const palm=lm=>({ x:(lm[0].x+lm[9].x)/2, y:(lm[0].y+lm[9].y)/2 });
export const orderNew=()=>({ tracks:[], t:null, rest:0 });
/* O: the tracker; lms: the hands (21 points each) in the camera's order; t: ms; busy(job) → a hand with this job pinches now (the last
   frame's state); rank: the camera's indices in the order new hands take a job (default: as found); sides: the camera's own 'L' | 'R' per
   hand (each track votes, so a flip for a frame changes nothing) → each hand's job, 'play' | 'fx' */
export function orderStep(O, lms, t, busy=()=>false, rank=null, sides=null){
  const L=lms||[], P=L.map(palm), jobs=new Array(P.length).fill(null), trk=new Array(P.length).fill(null), dt= O.t==null ? 0 : Math.max(0, t-O.t); O.t=t;
  O.tracks=O.tracks.filter(k=>t-k.t<=ORDER.keepMs);
  const pairs=[]; for(let i=0;i<P.length;i++) for(const k of O.tracks) pairs.push([Math.hypot(P[i].x-k.x, P[i].y-k.y), i, k]);
  pairs.sort((a,b)=>a[0]-b[0]);
  const used=new Set();
  for(const [d,i,k] of pairs){ if(d>ORDER.match || jobs[i] || used.has(k)) continue; jobs[i]=k.job; trk[i]=k; used.add(k); k.x=P[i].x; k.y=P[i].y; k.t=t; }
  if(sides) for(let i=0;i<P.length;i++) if(trk[i] && (sides[i]==='L' || sides[i]==='R')) trk[i].v[sides[i]]++;
  for(const i of (rank || P.map((p,j)=>j))) if(i<P.length && !jobs[i]){
    const job=O.tracks.some(k=>k.job==='play') ? 'fx' : 'play'; trk[i]={ job, x:P[i].x, y:P[i].y, t, v:{ L:0, R:0 } }; if(sides && (sides[i]==='L' || sides[i]==='R')) trk[i].v[sides[i]]++; O.tracks.push(trk[i]); jobs[i]=job; }
  /* nobody plays the notes: the effects hand in view takes them after a rest */
  const lone= !O.tracks.some(k=>k.job==='play') && jobs.includes('fx');
  O.rest= lone && !busy('fx') ? O.rest+dt : 0;
  if(lone && O.rest>=ORDER.promoteMs){ const i=jobs.indexOf('fx'); trk[i].job='play'; jobs[i]='play'; O.rest=0; }
  return jobs;
}
/* which hand each job is, by the votes: { play, fx } — 'L' | 'R' | null (none in view lately, or a tie) */
export function orderSides(O){ const of=job=>{ const k=O.tracks.filter(q=>q.job===job).sort((a,b)=>b.t-a.t)[0]; return !k || k.v.L===k.v.R ? null : k.v.L>k.v.R ? 'L' : 'R'; };
  return { play:of('play'), fx:of('fx') }; }
export const orderReset=O=>{ O.tracks=[]; O.t=null; O.rest=0; };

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
