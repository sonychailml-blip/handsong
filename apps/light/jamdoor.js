/* LIGHT-33 — THE DOOR TO PLAYING ALONG WITH MUSIC (the founder, 2026-12-16: Jam merged into Light, «nothing of either app is lost»). Light opens
   as it always did; the listening (jam.js and all it brings: the hearing, its worker, the Help, the rhythm, its texts) loads only when the person
   asks for it: «Play along with music» in the controls or on the start card, «?jam» in the address, or the address jam.handsong.app. Once loaded
   it stays (its card, pill, sheet and lesson as in Jam); nothing listens until the person picks a source with a tap (a permission needs one). */
import { t, onLangChange } from '../../core/i18n.js';
import { onLightStart } from './boot.js';

const $=id=>document.getElementById(id);
let J=null, loading=null, fill=null;
/* the address asks for it: ?jam, or Jam's own address (the same app served there) */
export const jamAsked=(search=location.search, host=location.hostname)=>{ try{ return new URLSearchParams(search).has('jam') || /^jam\./i.test(host); }catch(e){ return false; } };
/* jam.js, loaded and wired once → its module */
export function jamLoad(){ if(J) return Promise.resolve(J);
  if(!loading) loading=import('./jam.js').then(m=>{ m.jamWire(fill); J=m; return m; }, e=>{ loading=null; throw e; });
  return loading; }
export const jamLoaded=()=>!!J;
export const jamBusy=()=>!!J && J.jamBusy();   // the hand-setup offer waits while the card asks
/* the card when nothing else is open (after the lesson, a moment after the start) */
export const jamAskSoon=()=>jamLoad().then(m=>m.jamAskSoon(), e=>console.warn('[light] the listening failed to load', e));   // eslint-disable-line no-console
function label(){ if(J) return; const e=$('jamListenText'); if(e) e.textContent=t('light.jam'); }
export function jamDoorWire(f){ fill=f;
  $('jamListenBtn').onclick=()=>jamLoad().then(m=>m.jamOpen(), e=>console.warn('[light] the listening failed to load', e));   // eslint-disable-line no-console
  label(); onLangChange(label);
  if(jamAsked()) onLightStart(()=>{ jamAskSoon(); }); }
