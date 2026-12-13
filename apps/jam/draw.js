/* LIGHT-3 — LIGHT'S CANVAS: the camera picture (the cover crop: the same rectangle remaps the hands — rule #12; the front camera mirrored —
   rule #13, through core mirrored()), the note field and the hands. The field: rect (4 notes a band, chosen by finger — each band's note names
   stacked at the left edge, lowest at the bottom; the founder tried them mid-band and moved them back: the bars may lie over them) or rows (one
   note a row); the tonic in amber; a band / row lit where a note sounds. The hands: their points without lines, the fingertips larger (as in Full
   and Night), every SOUNDING finger and the thumb in amber (several fingers of one hand can sound at once). Colours: Light's tokens, read once. */
import { ctx, canvas, video } from '../../core/vision.js';
import { mirrored, setViewRect, rectOctReg } from '../../core/state.js';
import { coverView, rectBandY, FINGER_TIPS } from '../../core/config.js';
import { CUR, IVX, rectGrid, rectLayout, rectBase, rectNoteAt, rowLabel, thereminSpan, viewKey } from '../../core/scales.js';
import { degName } from './names.js';   // LIGHT-23: names spelled by theory (core's labels: sharps only)
import { handFn } from '../../core/state.js';

let C=null;   // the colours, read from light.css once
const LEFT=14;   // the note names' left margin (px), as Full's legend
const colours=()=>{ if(C) return C; const s=getComputedStyle(document.documentElement), v=n=>s.getPropertyValue(n).trim();
  C={ dim:v('--light-cv-dim'), band:v('--light-cv-band'), line:v('--light-cv-line'), on:v('--light-cv-on'), onLine:v('--light-cv-online'), ink:v('--light-ink'),
    inkDim:v('--light-ink-dim'), inkFaint:v('--light-ink-faint'), acc:v('--light-acc'), dot:v('--light-cv-dot'), font:v('--light-font'),
    chord:v('--jam-cv-chord'), chordBand:v('--jam-cv-chord-band'), chordFill:v('--jam-cv-chord-fill'), chordStrong:v('--jam-cv-chord-strong'),
    chordSolid:v('--jam-cv-chord-solid'), chordInk:v('--jam-cv-chord-ink'),
    ther:v('--light-cv-ther'), therTonic:v('--light-cv-ther-tonic'), fx:['--light-fx1','--light-fx2','--light-fx3','--light-fx4'].map(v) };   // LIGHT-27: the effects' bar colours
  return C; };

/* the crop of a frame of vw×vh on this canvas — written before the frame's hands are processed (rule #12) */
export function lightSyncViewRect(vw, vh){ if(vw&&vh) setViewRect(coverView(vw,vh,canvas.width,canvas.height)); }
function picture(src){
  const W=canvas.width, H=canvas.height, vw=src&&(src.videoWidth||src.width)||0, vh=src&&(src.videoHeight||src.height)||0;
  if(vw&&vh){ const r=coverView(vw,vh,W,H); setViewRect(r);
    const sx0=r.ax0*vw, sy0=r.ay0*vh, sw=(r.ax1-r.ax0)*vw, sh=(r.ay1-r.ay0)*vh;
    if(mirrored()){ ctx.save(); ctx.scale(-1,1); ctx.drawImage(src,sx0,sy0,sw,sh,-W,0,W,H); ctx.restore(); } else ctx.drawImage(src,sx0,sy0,sw,sh,0,0,W,H); }
  else ctx.clearRect(0,0,W,H);
  ctx.fillStyle=colours().dim; ctx.fillRect(0,0,W,H);
}
const isTonic=(deg,s)=> IVX(s)[deg]%s.edo===0;
/* JAM-1: the notes of the chord the music plays now glow on the field (a Set of pitch classes, C = 0; null: none). The field never moves with the
   chord — only its notes are shown. A change marks the scene changed (boot.js redraws on lightGlowV) */
let glow=null, glowV=0;
export const setLightGlow=pcs=>{ const n= pcs && pcs.size ? new Set(pcs) : null, same= !n ? !glow : !!glow && n.size===glow.size && [...n].every(p=>glow.has(p)); if(!same){ glow=n; glowV++; } };
export const lightGlowV=()=>glowV;
const glows=(deg,s)=> !!glow && s.edo===12 && glow.has(((viewKey(s)+IVX(s)[deg])%12+12)%12);
/* JAM-2: the glow must stay visible while the note sounds (the founder: amber hid it). Two signals that never share a channel — sounding = the amber
   fill, fits the chord = a teal mark drawn over it. Variants for the founder's choice: '0' JAM-1's, 'a' a frame, 'b' a solid teal, 'c' a bar at the left. */
let glowStyle='a';
export const jamGlowStyleDbg=v=>{ if(v && v!==glowStyle){ glowStyle=v; glowV++; } return glowStyle; };
function rr(x,y,w,h,r){ ctx.beginPath(); ctx.moveTo(x+r,y); ctx.arcTo(x+w,y,x+w,y+h,r); ctx.arcTo(x+w,y+h,x,y+h,r); ctx.arcTo(x,y+h,x,y,r); ctx.arcTo(x,y,x+w,y,r); ctx.closePath(); }
/* one row of the rows field: its fill, its outline, the glow */
function rowPaint(y, h, W, on, gl, c){
  const st=glowStyle, line=(col,lw,d)=>{ ctx.strokeStyle=col; ctx.lineWidth=lw; ctx.strokeRect(d,y+d,W-2*d,h-2*d); };
  if(!gl || st==='0'){ if(gl && !on){ ctx.fillStyle=c.chordBand; ctx.fillRect(0,y,W,h); } if(on){ ctx.fillStyle=c.on; ctx.fillRect(0,y,W,h); line(c.onLine,2,1); } return; }
  if(st==='b'){ ctx.fillStyle=c.chordStrong; ctx.fillRect(0,y,W,h);
    if(on){ const d=7; ctx.fillStyle=c.on; ctx.fillRect(d,y+d,W-2*d,h-2*d); line(c.onLine,2,d); } return; }
  if(on){ ctx.fillStyle=c.on; ctx.fillRect(0,y,W,h); }
  if(st==='c'){ const gw=Math.min(W*0.45, 420), g=ctx.createLinearGradient(0,0,gw,0); g.addColorStop(0,c.chordStrong); g.addColorStop(1,'rgba(0,0,0,0)');
    ctx.fillStyle=g; ctx.fillRect(0,y,gw,h); ctx.fillStyle=c.chordSolid; ctx.fillRect(0,y+1,7,h-2); if(on) line(c.onLine,2,1); return; }
  ctx.fillStyle=c.chordFill; ctx.fillRect(0,y,W,h); line(c.chord,3,1.5); if(on) line(c.onLine,2,5.5);   // 'a'
}
/* one note of a band's legend: the mark, the dot, the name */
function notePaint(yy, lh, fs, label, sounding, gl, tn, c){
  const st=glowStyle, x0=LEFT+fs;
  if(gl && st!=='0'){ const tw=ctx.measureText(label).width, hh=Math.max(12, lh-2), y0=yy-hh/2;
    if(st==='a'){ rr(LEFT-7, y0, fs+tw+20, hh, hh/2); ctx.fillStyle=c.chordFill; ctx.fill(); ctx.strokeStyle=c.chord; ctx.lineWidth=1.5; ctx.stroke(); }
    else if(st==='b'){ rr(LEFT-7, y0, fs+tw+20, hh, hh/2); ctx.fillStyle=c.chordSolid; ctx.fill(); if(sounding){ ctx.strokeStyle=c.acc; ctx.lineWidth=2.5; ctx.stroke(); } }
    else { const gw=x0+tw+48, g=ctx.createLinearGradient(0,0,gw,0); g.addColorStop(0,c.chordStrong); g.addColorStop(1,'rgba(0,0,0,0)');
      ctx.fillStyle=g; ctx.fillRect(0,y0,gw,hh); ctx.fillStyle=c.chordSolid; ctx.fillRect(0,y0,6,hh); } }
  const solid= gl && st==='b', mark= gl && st!=='0';
  ctx.fillStyle= sounding ? c.acc : solid ? c.chordInk : gl ? c.chord : c.inkFaint; ctx.beginPath(); ctx.arc(LEFT+3, yy, sounding || gl ? 3.5 : 2.5, 0, Math.PI*2); ctx.fill();
  if(mark) ctx.font=`600 ${fs}px ${c.font}`;
  ctx.fillStyle= solid ? c.chordInk : sounding ? c.ink : gl ? c.chord : tn ? c.acc : c.inkDim; ctx.fillText(label, x0, yy);
  if(mark) ctx.font=`${fs}px ${c.font}`;
}
function field(hands){
  const W=canvas.width, H=canvas.height, s=CUR(), c=colours(), lit=new Set(), litDeg=new Set();
  for(const h of hands) if(h.play && h.zone==='ld'){
    if(h.fn==='therm'){ if(h.pinch){ if(h.slot>=0) lit.add(h.slot); litDeg.add(h.deg); } continue; }   // LIGHT-6c (the founder): the theremin lights the note it is NEAREST (its own slot), not the band's note under the finger
    for(const n of Object.values(h.fing||{})){ if(n.slot>=0) lit.add(n.slot); litDeg.add(n.deg); } }
  ctx.textBaseline='middle'; ctx.textAlign='left';
  if(rectGrid()){
    const RL=rectLayout(), nB=RL.bands, base=rectBase(rectOctReg('ld')), fs=Math.max(10, Math.min(14, Math.round(H/nB/6)));
    ctx.font=`${fs}px ${c.font}`;
    for(let b=0;b<nB;b++){
      const [y0,y1]=rectBandY(b,H,nB), r=b-RL.regBands, h=y1-y0;
      let on=false, onGl=false; for(let f=0;f<RL.k;f++) if(lit.has(r*RL.k+f)){ on=true; if(glows(rectNoteAt(r*RL.k+f,base).deg,s)) onGl=true; }
      if(onGl && glowStyle!=='0') rowPaint(y0, h, W, true, true, c);   // JAM-2: a band whose sounding note fits the chord shows it while it sounds
      else if(on || r%2){ ctx.fillStyle= on ? c.on : c.band; ctx.fillRect(0,y0,W,h); }
      /* a frame's side on the screen's top or bottom edge goes off the canvas: drawn there it showed as a light strip against the system bar
         (the installed app, the founder 2026-11-30); the lines between bands are unchanged */
      const et= y0<=0 ? 2 : 0, eb= y1>=H ? 2 : 0;
      if(!(onGl && glowStyle!=='0')){ ctx.strokeStyle= on ? c.onLine : c.line; ctx.lineWidth= on ? 2 : 1; ctx.strokeRect(0.5,y0+0.5-et,W-1,h-1+et+eb); }
      /* the legend: one line per finger, the lowest note at the bottom, at the left edge */
      const lh=Math.min(fs+4,(h-6)/4), top=y0+(h-lh*4)/2;
      for(let f=0;f<4;f++){ const yy=top+lh*(3-f)+lh/2;
        if(f>=RL.k){ ctx.fillStyle=c.inkFaint; ctx.fillText('—', LEFT+fs, yy); continue; }
        const g=r*RL.k+f, n=rectNoteAt(g,base);
        notePaint(yy, lh, fs, degName(n.deg,s) ?? rowLabel(n.deg,s), lit.has(g), glows(n.deg,s), isTonic(n.deg,s), c); }
      const oc=rectNoteAt(r*RL.k,base).oct; ctx.fillStyle=c.inkFaint; ctx.textAlign='right'; ctx.fillText(String(oc+1), W-fs*4, y0+h/2); ctx.textAlign='left';
    }
  }else{
    const rows=IVX(s).length, seg=H/rows, fs=Math.max(10, Math.min(15, Math.round(seg*0.45)));
    ctx.font=`${fs}px ${c.font}`;
    for(let i=0;i<rows;i++){ const deg=rows-1-i, y=i*seg, on=litDeg.has(deg), gl=glows(deg,s);
      rowPaint(y, seg, W, on, gl, c);   // LIGHT-6b: the sounding row outlined, as a band is; JAM-2: the glow over it
      ctx.strokeStyle=c.line; ctx.lineWidth=1; ctx.beginPath(); ctx.moveTo(0,y+0.5); ctx.lineTo(W,y+0.5); ctx.stroke();
      const mark= gl && glowStyle!=='0'; if(mark) ctx.font=`600 ${fs}px ${c.font}`;
      ctx.fillStyle= on ? c.ink : gl ? (glowStyle==='b' ? c.ink : c.chord) : isTonic(deg,s) ? c.acc : c.inkDim; ctx.fillText(degName(deg,s) ?? rowLabel(deg,s), LEFT+fs, y+seg/2);
      if(mark) ctx.font=`${fs}px ${c.font}`; }
  }
}
/* LIGHT-6b (the founder; Full's system): when a hand plays the THEREMIN, a line through the middle of every note's place shows where the pitch is
   exactly that note (core thereminSpan: the same division the theremin's pitch law uses); the line a theremin hand is on lights. */
function thereminLines(hands){
  if(handFn.ld.L!=='therm' && handFn.ld.R!=='therm') return;
  const W=canvas.width, H=canvas.height, c=colours(), s=CUR(), {M,spanBot,divH}=thereminSpan(H), on=new Set();
  const rect=rectGrid(), base=rect ? rectBase(rectOctReg('ld')) : 0;
  for(const h of hands) if(h.play && h.pinch && h.fn==='therm') on.add(rect ? h.slot : h.deg);
  for(let i=0;i<M;i++){ const y=spanBot-(i+0.5)*divH, lit=on.has(i), deg= rect ? rectNoteAt(i,base).deg : i;
    ctx.strokeStyle= lit ? c.acc : isTonic(deg,s) ? c.therTonic : c.ther; ctx.lineWidth= lit ? 2 : 1;
    ctx.beginPath(); ctx.moveTo(0,y); ctx.lineTo(W,y); ctx.stroke(); }
}
const TIPS=new Set([4,8,12,16,20]);   // thumb, index, middle, ring, little: drawn larger
/* the fingers sounding now: every finger of the playing hand's notes (several at once), else the pinching finger (the effects hand) */
export function litFingers(h){ if(!h.pinch) return new Set();
  const f=h.play && h.fing ? Object.keys(h.fing).map(Number) : !h.play && h.fxf && h.fxf.length ? h.fxf : []; return new Set(f.length ? f : h.finger>=0 ? [h.finger] : []); }   // LIGHT-28: the effects hand's every touching finger
/* LIGHT-13 (the founder; Full's two rings, but at EVERY sounding finger — Full keeps them at the first one only): where a playing hand's thumb
   meets each sounding finger (the theremin: at its pinch point), a ring and a fainter outer ring, both growing with the note's volume.
   LIGHT-13b (cheap: two arcs a ring a frame): the outer ring grows and pales with the hand's reverb, and a released note's rings melt away over
   RING_FADE_MS (the sound's tail seen). LIGHT-27 (the founder): the effects hand's pinch gets the same rings in its effect's bar colour, the outer
   ring growing with the effect's value. */
export const RING_FADE_MS=500;
let clock=()=>performance.now(), was=new Map(), fading=[];
export const lightDrawAnimating=()=>fading.length>0;   // LIGHT-14: rings still melting → the loop keeps drawing (one more draw clears the last)
export const lightDrawClockDbg=f=>{ clock= typeof f==='function' ? f : ()=>performance.now(); was=new Map(); fading=[]; };   // probe only: a clock of its own; clears the rings' memory
function ring(x, y, v, rev, k, grow){
  ctx.globalAlpha=0.9*k; ctx.beginPath(); ctx.arc(x, y, 16+6*v+grow, 0, Math.PI*2); ctx.stroke();
  ctx.globalAlpha=0.25*(1-0.5*rev)*k; ctx.beginPath(); ctx.arc(x, y, 26+8*v+18*rev+grow, 0, Math.PI*2); ctx.stroke();
}
function rings(hands, sxOf, syOf, c){
  const now=clock(), cur=new Map();
  for(const h of hands){ if(!h.lm || !h.play || !h.pinch) continue;
    const v=Math.max(0, Math.min(1, +h.vol||0)), rev=Math.max(0, Math.min(1, +h.rev||0));
    if(h.fn==='therm'){ cur.set(h.key+':t', { x:h.x, y:h.y, v, rev }); continue; }
    for(const f of litFingers(h)){ const t=h.lm[FINGER_TIPS[f]]; if(t) cur.set(h.key+':'+f, { x:sxOf((h.lm[4].x+t.x)/2), y:syOf((h.lm[4].y+t.y)/2), v, rev }); } }
  for(const h of hands){ if(!h.lm || h.play || !h.pinch) continue;
    const fs= h.fxf && h.fxf.length ? h.fxf : h.finger>=0 ? [h.finger] : [];
    fs.forEach((f,i)=>{ const t=h.lm[FINGER_TIPS[f]], a=Math.max(0, Math.min(1, +(h.amts && h.amts[i]!=null ? h.amts[i] : h.amt)||0)); if(t) cur.set(h.key+':fx'+f, { x:sxOf((h.lm[4].x+t.x)/2), y:syOf((h.lm[4].y+t.y)/2), v:a, rev:a, col:c.fx[f] }); }); }
  for(const [k, r] of was) if(!cur.has(k)) fading.push({ ...r, t0:now });
  was=cur;
  ctx.lineWidth=2.5;
  for(const r of cur.values()){ ctx.strokeStyle=r.col||c.acc; ring(r.x, r.y, r.v, r.rev, 1, 0); }
  fading=fading.filter(r=>now-r.t0<RING_FADE_MS);
  for(const r of fading){ const u=(now-r.t0)/RING_FADE_MS; ctx.strokeStyle=r.col||c.acc; ring(r.x, r.y, r.v, r.rev, 1-u, 8*u); }
  ctx.globalAlpha=1;
  return { on:cur.size, fading:fading.length };
}
function handsDraw(hands, sxOf, syOf){
  const c=colours();
  rings(hands, sxOf, syOf, c);
  for(const h of hands){ const lm=h.lm; if(!lm) continue; const lit=litFingers(h), first=[...lit][0], col=i=> h.play ? c.acc : c.fx[i===4 ? first : FINGER_TIPS.indexOf(i)] || c.acc;   // LIGHT-27/28: the effects hand lights each finger in its effect's colour (the thumb: the first finger's)
    lm.forEach((p,i)=>{ const x=sxOf(p.x), y=syOf(p.y), tip=TIPS.has(i), on= i===4 ? lit.size>0 : tip && lit.has(FINGER_TIPS.indexOf(i));
      ctx.fillStyle= on ? col(i) : c.dot; ctx.beginPath(); ctx.arc(x, y, on ? 7 : tip ? 5.5 : 2.6, 0, Math.PI*2); ctx.fill(); }); }
}
/* one screen frame: the picture whose hands are current (rule #8), the field over it, the hands on top */
export function lightDrawFrame(src, hands, sxOf, syOf){ picture(src); field(hands); thereminLines(hands); handsDraw(hands, sxOf, syOf); }
