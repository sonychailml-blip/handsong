/* NIGHT-17 (a copy of Light's LIGHT-30 file: apps never import each other; + a soft glow) — THE SHOWING HAND of the in-play lesson (learn.js): a soft light silhouette that shows a movement once. Pure geometry + canvas drawing
   into the context it is given (no DOM, no state but one scratch canvas). The pose law is the performer's (tools/perform/hand.js, our own): 21
   points in MediaPipe's order around the PINCH point; units: the palm (wrist → middle-finger base) = 1, y up; a right hand, palm to the camera, as
   the mirrored picture shows it; the left one is its mirror image. */
const RELAX=[[0,0],[-0.28,0.22],[-0.46,0.44],[-0.58,0.64],[-0.66,0.82], [-0.24,0.95],[-0.29,1.29],[-0.31,1.50],[-0.32,1.67],
  [0,1],[-0.01,1.38],[-0.02,1.62],[-0.02,1.81], [0.21,0.94],[0.24,1.28],[0.26,1.49],[0.27,1.65], [0.40,0.84],[0.47,1.10],[0.51,1.27],[0.54,1.41]];
/* each finger's PIP, DIP and tip when it touches the thumb */
const BENT=[[[-0.28,1.24],[-0.35,1.30],[-0.38,1.09]], [[-0.05,1.32],[-0.20,1.36],[-0.33,1.12]], [[0.14,1.24],[-0.04,1.30],[-0.28,1.10]], [[0.33,1.08],[0.12,1.18],[-0.24,1.06]]];
const ANCHOR=[-0.40,1.04];
const mix=(a,b,u)=>[a[0]+(b[0]-a[0])*u, a[1]+(b[1]-a[1])*u];
export const ease=u=>u<=0?0:u>=1?1:u*u*(3-2*u);
/* o = { side:'L'|'R', x, y (the pinch point, px), unit (palm px), amt:[4] (0 open … 1 touching the thumb), roll (extra lean, radians; SPACE-15) } → 21 points { x, y } */
export function ghostPoints(o){
  const P=RELAX.map(p=>p.slice()), amt=o.amt||[0,0,0,0], pull=[0,1,2,3].map(f=>Math.min(0.3, 0.22*((amt[f-1]||0)+(amt[f+1]||0))));
  let tw=0, tx=0, ty=0;
  for(let f=0;f<4;f++){ const a=amt[f], u=Math.max(a, pull[f]*(1-a)), b=5+4*f;
    for(let j=0;j<3;j++) P[b+1+j]=mix(RELAX[b+1+j], BENT[f][j], j===2 ? u : ease(Math.min(1, u*1.15)));
    if(a>0){ const w=a*a; tw+=w; tx+=w*BENT[f][2][0]; ty+=w*BENT[f][2][1]; } }
  const amax=Math.max(...amt);
  if(amax>0){ const goal=[tx/tw-0.02, ty/tw-0.05], k=ease(amax); P[4]=mix(RELAX[4], goal, k); P[3]=mix(RELAX[3], [(RELAX[2][0]+goal[0])/2-0.04, (RELAX[2][1]+goal[1])/2], k*0.9); P[2]=mix(RELAX[2], [-0.43,0.47], k*0.6); }
  const m=o.side==='L' ? -1 : 1, r=(0.06+(o.roll||0))*m, c=Math.cos(r), s=Math.sin(r), tr=p=>[p[0]*m*c-p[1]*s, p[0]*m*s+p[1]*c], A=tr(ANCHOR);
  return P.map(p=>{ const q=tr(p); return { x:o.x+(q[0]-A[0])*o.unit, y:o.y-(q[1]-A[1])*o.unit }; });
}
const TIP=[8,12,16,20], WIDTH=[.25,.26,.245,.215];
let pad=null, box=0;   // the scratch canvas: the silhouette is built solid (its seams cut out), then laid down at one opacity
/* ctx in CSS px; k = the canvas's own pixel ratio; a finger that touches the thumb glows where they meet; glow = the silhouette's soft halo colour (Night's moonlit look) */
export function drawGhost(ctx, o, k, alpha, col, acc, glow){
  if(!(alpha>0.01)) return;
  const u=o.unit, size=Math.ceil(5.6*u*k), up=size*0.4, P=ghostPoints({ ...o, x:0, y:0 });
  if(!pad) pad=document.createElement('canvas');
  if(box!==size){ pad.width=pad.height=size; box=size; }
  const c=pad.getContext('2d'); c.setTransform(1,0,0,1,0,0); c.globalCompositeOperation='source-over'; c.clearRect(0,0,size,size);
  c.setTransform(k,0,0,k,size/2,up); c.lineCap=c.lineJoin='round'; c.strokeStyle=c.fillStyle=col;
  const mid=(p,q,v)=>({ x:p.x+(q.x-p.x)*v, y:p.y+(q.y-p.y)*v });
  const line=(a,w)=>{ c.lineWidth=w*u; c.beginPath(); c.moveTo(a[0].x,a[0].y); for(let i=1;i<a.length-1;i++){ const last=i===a.length-2, e=last ? a[i+1] : mid(a[i],a[i+1],.5); c.quadraticCurveTo(a[i].x,a[i].y,e.x,e.y); } c.stroke(); };
  const cut=(a,w)=>{ c.globalCompositeOperation='destination-out'; line(a,w+.085); c.globalCompositeOperation='source-over'; line(a,w); };
  const dx=P[0].x-P[9].x, dy=P[0].y-P[9].y;
  line([mid(P[0],P[9],.12), P[0], { x:P[0].x+dx*.95, y:P[0].y+dy*.95 }], .56);   // the forearm
  c.lineWidth=.26*u; c.beginPath(); [0,1,5,9,13,17].forEach((j,i)=>{ if(i) c.lineTo(P[j].x,P[j].y); else c.moveTo(P[j].x,P[j].y); }); c.lineTo(P[0].x+(P[17].x-P[5].x)*.2, P[0].y+(P[17].y-P[5].y)*.2); c.closePath(); c.fill(); c.stroke();
  for(const f of [3,2,1,0]){ const b=5+4*f, a=[P[b],P[b+1],P[b+2],P[b+3]]; line(a,WIDTH[f]); cut([mid(P[b],P[b+1],.62),P[b+1],P[b+2],P[b+3]],WIDTH[f]); line([P[b],mid(P[b],P[b+1],.5),mid(P[b],P[b+1],.75)],WIDTH[f]); }
  line([P[1],P[2],P[3],P[4]],.28); cut([mid(P[2],P[3],.5),P[3],P[4]],.26); line([P[1],P[2],mid(P[2],P[3],.6)],.28);
  /* the forearm melts away */
  { const g=c.createLinearGradient(P[0].x, P[0].y-dy*.05, P[0].x, P[0].y+dy*.72); g.addColorStop(0,'transparent'); g.addColorStop(1,'black'); c.globalCompositeOperation='destination-out'; c.fillStyle=g; c.fillRect(-2.6*u, P[0].y-dy*.05, 5.2*u, 4*u); c.globalCompositeOperation='source-over'; }   // Night: gone before the arm's end (the glow showed its cut)
  ctx.save(); ctx.globalAlpha=alpha; if(glow){ ctx.shadowColor=glow; ctx.shadowBlur=Math.min(28, u*.3); } ctx.drawImage(pad, o.x-size/2/k, o.y-up/k, size/k, size/k); ctx.restore();
  for(let f=0;f<4;f++) if((o.amt||[])[f]>0.97){ const q=P[TIP[f]], x=o.x+(P[4].x+q.x)/2, y=o.y+(P[4].y+q.y)/2; spark(ctx, x, y, u*.42, Math.min(1, alpha*1.6), acc);
    ctx.save(); ctx.globalAlpha=Math.min(1, alpha*1.6); ctx.fillStyle=col; ctx.beginPath(); ctx.arc(x, y, Math.max(3, u*.055), 0, Math.PI*2); ctx.fill(); ctx.restore(); }
}
/* a glow by a few soft discs (no shadow, no gradient: cheap) */
export function spark(ctx, x, y, r, alpha, col){ ctx.save(); ctx.fillStyle=col; for(const [k,a] of [[1,.14],[.72,.2],[.46,.35],[.28,.6]]){ ctx.globalAlpha=a*alpha; ctx.beginPath(); ctx.arc(x, y, r*k, 0, Math.PI*2); ctx.fill(); } ctx.restore(); }
