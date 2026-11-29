/* LIGHT-17 (the founder: videos of Light played by hands) — a natural hand as MediaPipe's 21 landmarks, in SCREEN px, built around its PINCH
   POINT (where the thumb meets a finger — the place Light reads a note from). Pure (no DOM): the performer (tools/perform/live.js) turns the
   points into the camera's normalized coordinates. A right hand, palm toward the camera, seen in the mirrored picture: the thumb points to the
   left (toward the middle of the screen); a left hand is its mirror image. Units: the palm (wrist → middle-finger base) = 1, y up.
   Each finger f (0 index … 3 little) bends from its relaxed pose toward its pinched pose by an amount 0…1; the thumb meets the bent fingers. */
const RELAX=[[0,0],[-0.28,0.22],[-0.46,0.44],[-0.58,0.64],[-0.66,0.82],
  [-0.24,0.95],[-0.29,1.29],[-0.31,1.50],[-0.32,1.67],
  [0,1],[-0.01,1.38],[-0.02,1.62],[-0.02,1.81],
  [0.21,0.94],[0.24,1.28],[0.26,1.49],[0.27,1.65],
  [0.40,0.84],[0.47,1.10],[0.51,1.27],[0.54,1.41]];
/* each finger's PIP, DIP and tip when it touches the thumb (its base stays) */
const BENT=[[[-0.28,1.24],[-0.35,1.30],[-0.38,1.09]],
  [[-0.05,1.32],[-0.20,1.36],[-0.33,1.12]],
  [[0.14,1.24],[-0.04,1.30],[-0.28,1.10]],
  [[0.33,1.08],[0.12,1.18],[-0.24,1.06]]];
export const PINCH_REF=[-0.40,1.04];   // the thumb tip's place in a pinch = the hand's anchor
const lerp=(a,b,u)=>[a[0]+(b[0]-a[0])*u, a[1]+(b[1]-a[1])*u];
const ease=u=>u<=0?0:u>=1?1:u*u*(3-2*u);

/* o = { side:'L'|'R', x, y (the pinch point, screen px), unit (palm px), rot (rad, + = fingers lean toward the middle), amt:[4] (0…1), idle:[4] (small bends) } */
export function handPoints(o){
  const P=RELAX.map(p=>p.slice()), amt=o.amt||[0,0,0,0], idle=o.idle||[0,0,0,0];
  /* a finger pinching pulls its neighbours a little (a real hand does) — never near the thumb */
  const pull=[0,1,2,3].map(f=>Math.min(0.3, 0.22*((amt[f-1]||0)+(amt[f+1]||0))));
  let tw=0, tx=0, ty=0;
  for(let f=0;f<4;f++){
    const a=amt[f], u=Math.max(a, pull[f]*(1-a), idle[f]), b=5+4*f;
    for(let j=0;j<3;j++) P[b+1+j]=lerp(RELAX[b+1+j], BENT[f][j], j===2 ? u : ease(Math.min(1, u*1.15)));
    if(a>0){ const w=a*a; tw+=w; tx+=w*BENT[f][2][0]; ty+=w*BENT[f][2][1]; }
  }
  /* the thumb: toward the bent fingers' tips (their weighted middle), as far as the strongest pinch goes */
  const amax=Math.max(...amt);
  if(amax>0){ const goal=[tx/tw-0.02, ty/tw-0.05], k=ease(amax);
    P[4]=lerp(RELAX[4], goal, k); P[3]=lerp(RELAX[3], [(RELAX[2][0]+goal[0])/2-0.04, (RELAX[2][1]+goal[1])/2], k*0.9); P[2]=lerp(RELAX[2], [-0.43,0.47], k*0.6); }
  const m=o.side==='L' ? -1 : 1, r=(o.rot||0)*m, c=Math.cos(r), s=Math.sin(r);
  const tr=p=>{ const x=p[0]*m, y=p[1]; return [x*c-y*s, x*s+y*c]; };
  const A=tr(PINCH_REF), U=o.unit;
  return P.map(p=>{ const q=tr(p); return { X:o.x+(q[0]-A[0])*U, Y:o.y-(q[1]-A[1])*U }; });
}
