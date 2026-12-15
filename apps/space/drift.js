/* SPACE-21 — EVERY DRIFT ON ONE CLOCK. A CSS animation starts when its element appears, and the room's canvas (#scene) is made anew on each room
   switch: left alone it would start its drift from zero while the 2D canvas over it went on, and the two would part by up to the drift. Pinned to
   the document's time origin (startTime 0), every drifting part stands at the same offset at every moment, whenever it was made. */
/* SPACE-40: the canvases hold still now (night.css); the small parts still share one clock */
const SEL='#nightShell .space-logo, #nightShell .space-lic-mark, #nightShell .night-bars, #start .startCard, .space-wait-mark, .space-wait-text';
const pin=el=>{ if(!el.getAnimations) return; for(const a of el.getAnimations()) if(a.animationName==='space-drift' && a.startTime!==0) a.startTime=0; };
export function driftPin(){ document.querySelectorAll(SEL).forEach(pin); }
/* a new canvas, a class that starts a drift (the body's waiting, the start screen's on): pin again on the next frame (the animation exists once styled) */
let due=0; const soon=()=>{ if(!due) due=requestAnimationFrame(()=>{ due=0; driftPin(); }); };
const mo=new MutationObserver(soon), cvs=document.getElementById('canvas'); mo.observe(cvs ? cvs.parentNode : document.body, { childList:true });   // the room's canvas made or removed beside the 2D canvas (no subtree: text updates elsewhere never wake it)
for(const el of [document.body, document.getElementById('start')]) if(el) mo.observe(el, { attributes:true, attributeFilter:['class'] });   // only the classes that start a drift (not every element's)
soon();
/* probe only: the drift's place now of each part (ms into the cycle) */
export const driftDbg=()=>[...document.querySelectorAll(SEL)].map(el=>{ const a=el.getAnimations ? el.getAnimations().find(x=>x.animationName==='space-drift') : null; return { id:el.id||el.className, t:a ? Math.round(a.currentTime) : null }; });
