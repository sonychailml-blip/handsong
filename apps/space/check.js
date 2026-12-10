/* SPACE-28 — THE CHECK BEFORE OPENING (the operator's «Now» page; the founder, 2026-12-09). One button: for CHECK.ms the stand watches itself —
   the camera's frames per second (light: a dark room slows the camera), the picture's frames per second (the computer's strength), whether the
   sound runs and whether it goes to Bluetooth (late) — and plays a short test sound in the current instrument. Then a list: each line a tick or a
   warning, with what to do. Numbers only, read on this device (latmeter.js); nothing leaves it. */
import { latReport } from '../../core/legacy-ui/latmeter.js';
import { DARK_FPS } from '../../core/pure/camlight.js';
import { lifeSoundOn } from './lifecycle.js';

export const CHECK=Object.freeze({ ms:5000, stepMs:250, camGood:20, picGood:24, picLow:15 });
let busy=false, last=null, runs=0, soundDoor=null;
export const checkBusy=()=>busy;
export const checkLast=()=>last;
const mean=a=>a.length ? a.reduce((x,y)=>x+y,0)/a.length : null;
/* the verdict from the samples ({ cam:[fps], pic:[fps], dark, sound, bt, played }): [{ id, ok, key, params, tip }] — ok: 'ok' | 'warn' | 'bad' */
export function checkJudge(S){ const out=[], cam=mean(S.cam.filter(x=>x>0)), pic=mean(S.pic.filter(x=>x>0));
  if(cam==null) out.push({ id:'camera', ok:'bad', key:'space.check.camNone', tip:'space.check.camNoneTip' });
  else out.push({ id:'camera', ok: cam>=CHECK.camGood ? 'ok' : cam>=DARK_FPS ? 'warn' : 'bad', key:'space.check.cam', params:{ n:Math.round(cam) }, tip: cam>=CHECK.camGood ? null : 'space.check.camTip' });
  if(cam!=null) out.push(S.dark || cam<DARK_FPS ? { id:'light', ok:'warn', key:'space.check.dark', tip:'space.check.darkTip' } : { id:'light', ok:'ok', key:'space.check.light' });
  if(pic==null) out.push({ id:'picture', ok:'warn', key:'space.check.picNone', tip:'space.check.picNoneTip' });
  else out.push({ id:'picture', ok: pic>=CHECK.picGood ? 'ok' : pic>=CHECK.picLow ? 'warn' : 'bad', key:'space.check.pic', params:{ n:Math.round(pic) }, tip: pic>=CHECK.picGood ? null : 'space.check.picTip' });
  out.push(S.sound ? { id:'sound', ok:'ok', key:'space.check.sound' } : { id:'sound', ok:'bad', key:'space.check.soundOff', tip:'space.check.soundOffTip' });
  if(S.bt) out.push({ id:'bt', ok:'warn', key:'space.check.bt', tip:'space.check.btTip' });
  if(S.played) out.push({ id:'heard', ok:'ok', key:'space.check.heard', tip:'space.check.heardTip' });
  return out; }
/* the shell's door: plays the test sound (returns true when it could) */
export const checkSoundDoor=f=>{ soundDoor=f; };
/* the check: resolves to the list (onStep(frac) while it runs) */
export async function checkRun(onStep){ if(busy) return null; busy=true; runs++;
  const S={ cam:[], pic:[], dark:false, sound:false, bt:false, played:false }, t0=performance.now();
  let raf=0, frames=0; const count=()=>{ frames++; raf=requestAnimationFrame(count); }; raf=requestAnimationFrame(count);   // the page's own frames (when the room reports none)
  try{ S.played=!!(soundDoor && lifeSoundOn() && soundDoor());
    for(;;){ const r=(()=>{ try{ return latReport(); }catch(e){ return null; } })();
      if(r){ S.cam.push(r.camera.fps||0); const sc=r.scene; if(sc && sc.fps>0) S.pic.push(sc.fps);
        if(r.camera.hint && r.camera.hint.shown) S.dark=true; if(r.output && r.output.bluetooth) S.bt=true; }
      const f=(performance.now()-t0)/CHECK.ms; if(onStep) onStep(Math.min(1, f)); if(f>=1) break;
      await new Promise(res=>setTimeout(res, CHECK.stepMs)); }
    cancelAnimationFrame(raf); if(!S.pic.length && frames>0) S.pic.push(frames*1000/(performance.now()-t0));
    S.sound=lifeSoundOn();
    last={ at:new Date(), items:checkJudge(S), samples:{ cam:S.cam.length, pic:S.pic.length } };
    return last; }
  finally{ busy=false; cancelAnimationFrame(raf); } }
/* probe only */
export const checkDbg=()=>({ busy, runs, last: last ? { items:last.items.map(i=>({ id:i.id, ok:i.ok, key:i.key })), samples:last.samples } : null, door:!!soundDoor });
