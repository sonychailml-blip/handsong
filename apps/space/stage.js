/* SPACE-18 step 3 — THE LOOKS' OWN BACKDROPS (no WebGL; drawn by the scene host's backdrop on the 2D canvas while the background is «stage»).
   «Beam»: black, a warm stage light falling on a ring on the floor — the place to stand. «Gallery»: a dark hall, a soft light from above
   right, a floor line. The still part is drawn once per screen size and look into a canvas of its own, then copied each frame; on top: a few
   dust motes drifting slowly (seeded, no garbage per frame) and a soft light at each hand in the brand's colour (a sprite per colour). */
import { cv } from '../../core/palette.js';
import { brandStage } from './brand.js';   // SPACE-28: the operator's colour tints the Beam light

export const STAGE=Object.freeze({ motes:48, moteR:[0.5, 2], moteA:[0.1, 0.45], driftPx:18, driftS:[9, 23], handR:[40, 120] });
const rgba=(hex, a)=>{ const h=String(hex).replace('#',''), n=parseInt(h.length===3 ? h.replace(/./g,'$&$&') : h, 16); return `rgba(${n>>16&255},${n>>8&255},${n&255},${a})`; };
/* where the light falls: on a wide screen right of the words (the showing hand's side), on a tall one in the middle above them; place 'side'
   (the start page): further right, clear of the start card — on a tall screen at the bottom, under it */
export function stageLayout(W, H, place){ const wide=W>=H*1.1;
  if(place==='side') return wide ? { cx:W*0.84, fy:H*0.84, bw:W*0.04, fw:W*0.26, floor:H*0.78 } : { cx:W*0.5, fy:H*0.95, bw:W*0.16, fw:W*0.9, floor:H*0.95 };
  return wide ? { cx:W*0.72, fy:H*0.86, bw:W*0.06, fw:W*0.4, floor:H*0.78 } : { cx:W*0.5, fy:H*0.6, bw:W*0.14, fw:W*0.86, floor:H*0.6 }; }

let still=null, key='', sprite=null, spriteCol='', col='', colT=0;
const M=new Float32Array(STAGE.motes*6);   // per mote: u, v (0…1 in its area), radius, alpha, period, phase
{ let s=7; const r=()=>{ s=(s*16807)%2147483647; return s/2147483647; };
  for(let i=0;i<STAGE.motes;i++){ const o=i*6; M[o]=r(); M[o+1]=r(); M[o+2]=STAGE.moteR[0]+r()*(STAGE.moteR[1]-STAGE.moteR[0]); M[o+3]=STAGE.moteA[0]+r()*(STAGE.moteA[1]-STAGE.moteA[0]);
    M[o+4]=STAGE.driftS[0]+r()*(STAGE.driftS[1]-STAGE.driftS[0]); M[o+5]=r()*6.283; } }

const BEAM_TOK=Object.freeze({ light:()=>cv('stage-beam-light'), ring:()=>cv('stage-beam-ring'), dust:()=>cv('stage-beam-dust') });
const beamCol=k=>{ const B=brandStage(); return B ? B[k] : BEAM_TOK[k](); };
function drawBeam(c, W, H, place){ const L=stageLayout(W, H, place), top=-H*0.04, light=beamCol('light');
  c.fillStyle=cv('stage-beam-base'); c.fillRect(0,0,W,H);
  let g=c.createLinearGradient(0,top,0,L.fy); g.addColorStop(0, rgba(light,.42)); g.addColorStop(1, rgba(light,.05));
  c.fillStyle=g; c.beginPath(); c.moveTo(L.cx-L.bw/2,top); c.lineTo(L.cx+L.bw/2,top); c.lineTo(L.cx+L.fw/2,L.fy); c.lineTo(L.cx-L.fw/2,L.fy); c.closePath(); c.fill();
  const R=L.fw*0.62; g=c.createRadialGradient(L.cx,L.fy,R*0.02,L.cx,L.fy,R); g.addColorStop(0, rgba(light,.5)); g.addColorStop(.6, rgba(light,.12)); g.addColorStop(1, rgba(light,0));
  c.save(); c.translate(L.cx,L.fy); c.scale(1,.16); c.translate(-L.cx,-L.fy); c.fillStyle=g; c.beginPath(); c.arc(L.cx,L.fy,R,0,6.283); c.fill();
  c.strokeStyle=rgba(beamCol('ring'),.9); c.lineWidth=Math.max(3, W*0.0036); c.beginPath(); c.arc(L.cx,L.fy,L.fw*0.5,0,6.283); c.stroke(); c.restore(); }
function drawGallery(c, W, H, place){ const L=stageLayout(W, H, place), light=cv('stage-gallery-light');
  let g=c.createLinearGradient(0,0,0,H); g.addColorStop(0, cv('stage-gallery-top')); g.addColorStop(.7, cv('stage-gallery-mid')); g.addColorStop(1, cv('stage-gallery-low')); c.fillStyle=g; c.fillRect(0,0,W,H);
  g=c.createRadialGradient(L.cx,H*0.2,H*0.02,L.cx,H*0.3,H*0.9); g.addColorStop(0, rgba(light,.16)); g.addColorStop(1, rgba(light,0)); c.fillStyle=g; c.fillRect(0,0,W,H);
  c.fillStyle=rgba(light,.05); c.fillRect(0,L.floor,W,Math.max(2, H*0.002));
  g=c.createLinearGradient(0,L.floor,0,H); g.addColorStop(0, rgba(light,.045)); g.addColorStop(1, rgba(light,0)); c.fillStyle=g; c.fillRect(0,L.floor,W,H-L.floor); }
function brand(now){ if(!col || now-colT>1000){ colT=now; col=getComputedStyle(document.documentElement).getPropertyValue('--night-brand').trim()||cv('stage-beam-light'); } return col; }
function glowSprite(c){ if(sprite && spriteCol===c) return sprite; const s=document.createElement('canvas'); s.width=s.height=128; const x=s.getContext('2d'), g=x.createRadialGradient(64,64,0,64,64,64);
  g.addColorStop(0, rgba(c,.75)); g.addColorStop(.35, rgba(c,.28)); g.addColorStop(1, rgba(c,0)); x.fillStyle=g; x.fillRect(0,0,128,128); sprite=s; spriteCol=c; return s; }

/* the frame: the still part (made again when the size, the look or the place changes), the motes, a light at each hand ({ x, y, d, glow } in canvas pixels) */
export function stageDraw(ctx, W, H, hands, look, now, place){
  const B=brandStage(), k=W+'x'+H+':'+look+':'+(place||'')+':'+(B ? B.light : '');
  if(k!==key || !still){ if(!still) still=document.createElement('canvas'); still.width=W; still.height=H; const c=still.getContext('2d'); (look==='gallery' ? drawGallery : drawBeam)(c, W, H, place); key=k; }
  ctx.drawImage(still, 0, 0);
  const L=stageLayout(W, H, place), beam=look!=='gallery', s=now/1000, dust=beam ? beamCol('dust') : cv('stage-gallery-dust'), d=STAGE.driftPx*Math.min(W,H)/1080;
  for(let i=0;i<STAGE.motes;i++){ const o=i*6, u=M[o], v=M[o+1], w=Math.sin(s*6.283/M[o+4]+M[o+5]);
    let x, y; if(beam){ y=v*L.fy; const half=(L.bw+(L.fw-L.bw)*v)/2; x=L.cx+(u*2-1)*half*0.9; } else { x=W*(0.45+u*0.5); y=v*L.floor; }
    ctx.globalAlpha=M[o+3]*(0.75+0.25*w); ctx.fillStyle=dust; ctx.beginPath(); ctx.arc(x+w*d, y-((s/M[o+4])%1)*d*2, M[o+2]*Math.min(W,H)/1080*1.6, 0, 6.283); ctx.fill(); }
  ctx.globalAlpha=1;
  if(hands && hands.length){ const sp=glowSprite(brand(now));
    for(const h of hands){ const r=(STAGE.handR[0]+(STAGE.handR[1]-STAGE.handR[0])*Math.max(0, Math.min(1, 1.2-(h.d||0))))*Math.min(W,H)/1080*(h.glow>0 ? 1+0.4*h.glow : 1);
      ctx.globalAlpha= h.play===false ? 0.5 : 0.9; ctx.drawImage(sp, h.x-r, h.y-r, 2*r, 2*r); }
    ctx.globalAlpha=1; }
}
