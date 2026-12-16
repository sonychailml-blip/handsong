/* LIGHT-5b/22 — ONE CARD: how to add Handsong to the iPhone's home screen (install.js opens it; Safari has no full screen and no install prompt).
   LIGHT-32: the five teaching cards that stood here are gone — the in-play lesson (learn.js) took their place. The picture is our own line drawing. */
import { t, onLangChange } from '../../core/i18n.js';

const $=id=>document.getElementById(id);
/* Safari's Share sign (a box with an arrow up) → «Add to Home Screen» (a rounded square with a plus) */
const HOME=`<path d="M40,52 L32,52 L32,98 L76,98 L76,52 L68,52" class="lp-line"/><path d="M54,74 L54,24 M44,34 L54,24 L64,34" class="lp-line"/>
    <path d="M92,61 L112,61 M106,55 L112,61 L106,67" class="lp-line lp-faint"/>
    <rect x="128" y="38" width="46" height="46" rx="12" class="lp-line"/><path d="M151,50 L151,72 M140,61 L162,61" class="lp-line"/><circle cx="151" cy="61" r="4" class="lp-glow"/>`;
let open=false;
function render(){ $('lightCardTitle').textContent=t('light.card.home.t'); $('lightCardText').textContent=t('light.card.home.b'); $('lightCardNext').textContent=t('light.ok');
  $('lightCardPic').innerHTML=`<svg viewBox="0 0 200 120" class="light-pic" role="presentation">${HOME}</svg>`; }
function close(){ open=false; $('lightCards').hidden=true; }
export function homeCardShow(){ open=true; render(); $('lightCards').hidden=false; $('lightCardNext').focus({ preventScroll:true }); }
export const homeCardOpen=()=>open;
export function homeCardWire(){ $('lightCardNext').onclick=close; document.addEventListener('keydown', e=>{ if(open && e.key==='Escape') close(); }); onLangChange(render); }
/* probe only */
export const homeCardDbg=()=>({ open, title:$('lightCardTitle').textContent, text:$('lightCardText').textContent, pic:!!$('lightCardPic').querySelector('svg') });
export const homeCardCloseDbg=close;
