/* LIGHT-22 — INSTALL HANDSONG (the founder: «people should be able to put it on their phone or computer straight from the site»). Handsong is an
   installable web app already (manifest.json, sw.js); this makes it visible: an «Install Handsong» button on the start card —
   · Chrome / Edge (Android, computers): the browser offers to install (beforeinstallprompt kept and shown on the tap); once accepted, Handsong saves
     itself whole for use without the internet at once (update.js lightOfflineNow), with the progress on the start card;
   · iPhone / iPad: there is no install prompt — the tap shows the «Add to Home Screen» card alone (cards.js). A Home Screen web app keeps its own
     storage there, so the download starts when it is first opened from the Home Screen (update.js: standalone);
   · hidden when Handsong already runs installed, or the browser offers no way. */
import { t, onLangChange } from '../../core/i18n.js';
import { fsStandalone } from './fullscreen.js';
import { lightCardsShowOne } from './cards.js';
import { lightOfflineNow } from './update.js';

const $=id=>document.getElementById(id);
const IOS=(()=>{ try{ return /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform==='MacIntel' && navigator.maxTouchPoints>1); }catch(e){ return false; } })();
const S={ offered:0, prompted:0, accepted:0, installed:0, iosHint:0 };
let deferred=null;
const iosCan=()=>IOS && !fsStandalone();
function render(){ const b=$('lightInstallBtn'); if(!b) return; b.textContent=t('light.install'); b.hidden= fsStandalone() || !(deferred || iosCan()); }
async function tap(){
  if(deferred){ const e=deferred; deferred=null; S.prompted++;
    try{ await e.prompt(); const c=await e.userChoice; if(c && c.outcome==='accepted'){ S.accepted++; lightOfflineNow('install'); } }catch(err){}
    render(); return; }
  if(iosCan()){ S.iosHint++; lightCardsShowOne('home'); }
}
export function lightInstallWire(){
  addEventListener('beforeinstallprompt', e=>{ e.preventDefault(); deferred=e; S.offered++; render(); });
  addEventListener('appinstalled', ()=>{ S.installed++; deferred=null; render(); lightOfflineNow('installed'); });
  const b=$('lightInstallBtn'); if(b) b.onclick=tap;
  render(); onLangChange(render);
}
/* probe only: the button's state and what happened; offerDbg stands in for the browser's install offer */
export const lightInstallDbg=()=>({ ...S, button:!!$('lightInstallBtn') && !$('lightInstallBtn').hidden, text:($('lightInstallBtn')||{}).textContent, ios:IOS, offer:!!deferred });
export function lightInstallOfferDbg(choice){ deferred={ prompt:async ()=>{}, userChoice:Promise.resolve({ outcome:choice||'dismissed' }) }; render(); return lightInstallDbg(); }
export const lightInstallTapDbg=()=>tap();
