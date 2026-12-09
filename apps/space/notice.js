/* NIGHT-11 — ONE NOTICE LINE for what needs a tap now: the sound stopped by the browser, the camera that stopped, a new version.
   SPACE-26 (the founder: «no words on the players' screen»): the stand never shows the line; the live notices are listed for the operator's
   panel (health.js), each with its own action. noticeOf() names the top notice that stops play (sound, camera), never a new version. */
import { onLangChange } from '../../core/i18n.js';

const $=id=>document.getElementById(id);
export const NOTICE_PRI=Object.freeze({ audio:0, camera:1, info:2, update:3 });   // NIGHT-14: a new version — the quietest
const BLOCKS=Object.freeze(['audio', 'camera', 'info']);
const live=new Map();   // id → { key, params, tap }
const subs=[];
let shown=null;
const order=ids=>ids.sort((a,b)=>(NOTICE_PRI[a]??9)-(NOTICE_PRI[b]??9));
function render(){
  const el=$('nightNotice'); if(el){ el.hidden=true; delete el.dataset.notice; }
  document.body.classList.remove('night-notice-on');
  shown=order([...live.keys()].filter(id=>BLOCKS.includes(id)))[0]||null;
  for(const f of subs) f();
}
/* show (or replace) notice `id` with text key `key`; tap() is its action (the panel's button runs it, inside the tap) */
export function noticeShow(id, key, tap=null, params=null){ live.set(id, { key, params, tap }); render(); }
export function noticeHide(id){ if(live.delete(id)) render(); }
export const noticeOf=()=>shown;
/* the live notices, top first, for the operator's panel; its button runs one's action */
export const noticeList=()=>order([...live.keys()]).map(id=>({ id, ...live.get(id) }));
export function noticeRun(id){ const n=live.get(id); if(n && n.tap) n.tap(); }
export function onNotice(f){ subs.push(f); }
export function noticeWire(){ onLangChange(render); render(); }
/* probe only: the top notice, every live one, whether the line is on the players' screen (never, since SPACE-26) */
export const noticeDbg=()=>({ shown, live:[...live.keys()], onScreen:!!$('nightNotice') && !$('nightNotice').hidden && getComputedStyle($('nightNotice')).display!=='none' });
