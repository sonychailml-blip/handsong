/* SPACE-18 step 5 — THE START PAGE'S OWN PICTURE: the look's light (Beam: a stage light on a ring on the floor; Gallery: a dark hall) behind the
   start card, drawn by stage.js into a canvas of the start screen. It runs only while the start screen is on (about 30 frames a second, no
   hands); after «Start the stand» the live room takes over, as before. */
import { stageDraw } from './stage.js';
import { themeOf } from './theme.js';

const FRAME_MS=33, DPR_MAX=1.5;
const start=document.getElementById('start'), cvs=document.getElementById('spaceStartBg'), ctx=cvs && cvs.getContext('2d');
let raf=0, last=0;
function frame(now){ raf=0; if(!start.classList.contains('on')) return; raf=requestAnimationFrame(frame);
  if(now-last<FRAME_MS) return; last=now;
  const k=Math.min(DPR_MAX, window.devicePixelRatio||1), W=Math.round(cvs.clientWidth*k), H=Math.round(cvs.clientHeight*k);
  if(!W || !H) return; if(cvs.width!==W || cvs.height!==H){ cvs.width=W; cvs.height=H; }
  stageDraw(ctx, W, H, null, themeOf(), now, 'side'); }
function wake(){ if(!raf && start.classList.contains('on')) raf=requestAnimationFrame(frame); }
if(start && ctx){ new MutationObserver(wake).observe(start, { attributes:true, attributeFilter:['class'] }); wake(); }
export const startBgDbg=()=>({ on:!!raf, w:cvs ? cvs.width : 0, h:cvs ? cvs.height : 0 });
