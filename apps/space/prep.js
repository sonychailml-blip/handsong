/* SPACE-32 — THE STAND OPENS AT ITS QUALITY (the founder: «it must open at high at once; a loading bar, so a person sees it is getting ready»).
   While the chosen level's files of the current room are not here without the network (scene/host.js sceneFilesIn — after a new version, or a
   precache still topping up), «Start the stand» waits and the start card shows a bar with the worker's progress (sw.js 'handsong-space-fill').
   It never waits forever: offline (nothing more can come), or after PREP.limitMs, the stand opens as before (Detailed held at Standard until its
   files are in — NIGHT-14c). The worker is asked to top up again every PREP.askMs while waiting (a top-up that left files out tries again). */
import { sceneFilesIn } from './scene/host.js';
import { t, onLangChange } from '../../core/i18n.js';

export const PREP=Object.freeze({ everyMs:1000, askMs:10000, limitMs:180e3, missingMs:5000 });
const $=id=>document.getElementById(id);
const S={ ok:false, why:'checking', done:0, all:0, checks:0, asked:0, t0:performance.now() };
let force=null, wake=null, timer=0, lastAsk=0;
const readyP=new Promise(r=>{ wake=r; });
function paint(){
  const box=$('spacePrep'); document.body.classList.toggle('space-preparing', !S.ok); if(!box) return;
  box.hidden=S.ok || S.checks===0; if(box.hidden) return;   // the first answer first: no flash of the bar when the files are already here
  const p=S.all ? Math.min(99, Math.floor(100*S.done/S.all)) : 0;
  $('spacePrepFill').style.width=p+'%'; $('spacePrepText').textContent=t('space.prep.text', { p });
  const b=$('nightBegin'); if(b) b.setAttribute('aria-busy', 'true'); }
function finish(why){ if(S.ok) return; S.ok=true; S.why=why; clearTimeout(timer); paint();
  const b=$('nightBegin'); if(b && !document.body.classList.contains('night-loading')) b.removeAttribute('aria-busy'); wake(why); }
function askTopUp(){ const c=navigator.serviceWorker && navigator.serviceWorker.controller; if(!c) return; lastAsk=performance.now(); S.asked++;
  try{ c.postMessage({ type:'handsong-space-topup' }); }catch(e){} }
async function check(){
  if(S.ok) return;
  const inNow= force!=null ? force : await sceneFilesIn(); S.checks++;
  if(inNow) return finish('in');
  if(force==null && navigator.onLine===false) return finish('offline');
  if(performance.now()-S.t0>PREP.limitMs) return finish('limit');
  if(performance.now()-lastAsk>PREP.askMs) askTopUp();
  paint(); timer=setTimeout(check, PREP.everyMs); }
/* resolves once the stand may open ('in' | 'offline' | 'limit') — autostart.js waits on it */
export const prepReady=()=>readyP;
export const prepOk=()=>S.ok;
/* SPACE-33: READY WITHOUT THE INTERNET — what the panel's «Now» page and the phone say: '' (no precache here: a development tree, or the
   worker not in control yet), 'loading' (the top-up under way: p %), 'ready' (every listed file is here: the worker said so), 'missing' (a top-up
   ended with files left out: the internet is still needed) */
const F={ pre:null, done:0, all:0, ready:false, endAt:0 };
export function prepOffline(now=performance.now()){ if(F.ready) return { state:'ready', p:100 }; if(!F.pre) return { state:'', p:0 };
  if(F.all>0 && F.done>=F.all) return now-F.endAt>PREP.missingMs ? { state:'missing', p:100 } : { state:'loading', p:99 };
  return { state:'loading', p: F.all ? Math.min(99, Math.floor(100*F.done/F.all)) : 0 }; }
export function prepWire(){
  try{ caches.keys().then(k=>{ F.pre=k.some(x=>x.startsWith('handsong-space-precache-')) && !!(navigator.serviceWorker && navigator.serviceWorker.controller); }, ()=>{ F.pre=false; }); }catch(e){ F.pre=false; }
  if(navigator.serviceWorker) navigator.serviceWorker.addEventListener('message', e=>{ const d=e.data;
    if(d && d.type==='handsong-space-fill' && d.all>0){ S.done=d.done; S.all=d.all; F.done=d.done; F.all=d.all; if(d.done>=d.all) F.endAt=performance.now(); if(!S.ok) paint(); } });
  addEventListener('night-files-in', ()=>{ F.ready=true; if(!S.ok){ clearTimeout(timer); check(); } });
  onLangChange(()=>{ if(!S.ok) paint(); });
  lastAsk=performance.now(); document.body.classList.add('space-preparing'); setTimeout(()=>finish('limit'), PREP.limitMs+PREP.everyMs); check(); }   // the limit holds even if a check never answers
/* probes only: the state; f true/false = answer «files in» / «missing» instead of the real check (null = the real one); recheck = begin again */
export const prepDbg=()=>({ ...S, force, files:{ ...F } });
export function prepFilesDbg(o){ Object.assign(F, o); return { ...F }; }   // probe only: the offline state's inputs
export function prepForceDbg(f, recheck=true){ force= f==null ? null : !!f; if(recheck && !S.ok){ clearTimeout(timer); check(); } return prepDbg(); }
export function prepRestartDbg(){ S.ok=false; S.why='checking'; S.checks=0; S.t0=performance.now(); clearTimeout(timer); check(); return prepDbg(); }
