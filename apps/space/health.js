/* SPACE-26 — WHAT THE OPERATOR SHOULD KNOW, NEVER ON THE PLAYERS' SCREEN (the founder, 2026-12-09). The inherited messages — too little light
   (the camera slowed), Bluetooth sound (late), the sound or the camera stopped, a new version — are kept out of the play: core's two hints
   (#darkHint, #latWarn) stay in the page but hidden (night.css), and this module notes when they would have shown; the notice line (notice.js)
   is never shown either. The operator's panel lists them at the top of its «Now» page (SPACE-27), each with its time and, where one helps, a button. */
import { t, onLangChange } from '../../core/i18n.js';
import { noticeList, noticeRun, onNotice } from './notice.js';

const $=id=>document.getElementById(id);
const NOTICE_TEXT=Object.freeze({ audio:['space.health.audio', 'space.health.audioBtn'], camera:['space.health.camera', 'space.health.cameraBtn'], update:['space.health.update', 'space.health.updateBtn'] });
const seen={ dark:null, bt:null };   // { n, at } — the number the hint carried (frames per second, milliseconds) and when
const subs=[];
const changed=()=>{ for(const f of subs) f(); };
const hhmm=d=>d.toLocaleTimeString([], { hour:'2-digit', minute:'2-digit' });
const numOf=s=>{ const m=String(s||'').match(/\d+/); return m ? +m[0] : 0; };
/* a core hint that turns on: noted, then put away at once (with the body class that makes the play's lines step aside) */
function watch(id, kind){ const el=$(id); if(!el) return;
  new MutationObserver(()=>{ if(!el.classList.contains('on')) return;
    seen[kind]={ n:numOf(($(id+'Tx')||{}).textContent), at:new Date() };
    el.classList.remove('on'); document.body.classList.remove('dark-on'); changed(); }).observe(el, { attributes:true, attributeFilter:['class'] }); }
/* every item now: { key, params, btn, run } */
export function healthItems(){
  const out=noticeList().filter(n=>NOTICE_TEXT[n.id]).map(n=>({ key:NOTICE_TEXT[n.id][0], btn:NOTICE_TEXT[n.id][1], run:()=>noticeRun(n.id) }));
  /* SPACE-27: a noted hint is put away by the operator («Got it»); it comes back if core shows it again */
  if(seen.dark) out.push({ key:'space.health.dark', params:{ n:seen.dark.n, at:hhmm(seen.dark.at) }, btn:'space.health.ok', run:()=>{ seen.dark=null; changed(); } });
  if(seen.bt) out.push({ key:'space.health.bt', params:{ n:seen.bt.n, at:hhmm(seen.bt.at) }, btn:'space.health.ok', run:()=>{ seen.bt=null; changed(); } });
  return out;
}
/* the panel's box: hidden while all is well */
export function healthRender(){ const box=$('spaceOpsHealth'), list=$('spaceOpsHealthList'); if(!box || !list) return;
  const I=healthItems(); box.hidden=!I.length;
  list.replaceChildren(...I.map(i=>{ const li=document.createElement('li'); const p=document.createElement('span'); p.textContent=t(i.key, i.params); li.append(p);
    if(i.btn){ const b=document.createElement('button'); b.type='button'; b.className='night-btn'; b.textContent=t(i.btn); b.onclick=()=>{ i.run(); healthRender(); }; li.append(b); }
    return li; })); }
export function onHealth(f){ subs.push(f); }
export function healthWire(){ watch('darkHint', 'dark'); watch('latWarn', 'bt'); onNotice(changed); onLangChange(changed); }
/* probe only: what the panel would list; a hint noted as if core had shown it (the probe's CONTROL clears it) */
export const healthDbg=()=>({ items:healthItems().map(i=>i.key), dark:seen.dark, bt:seen.bt });
export const healthClearDbg=()=>{ seen.dark=null; seen.bt=null; changed(); };
