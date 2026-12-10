/* SPACE-28 — A PIN FOR THE OPERATOR'S PANEL (optional; the founder, 2026-12-09). Off by default. With a PIN set, the corner hold shows a large
   digit pad (#spacePin) first; the right four digits open the panel. A wrong PIN shakes the dots and clears; after PIN.tries wrong ones in a row the
   pad waits PIN.lockMs. The pad closes by itself after PIN.idleMs without a touch. A forgotten PIN: open the stand's address with ?resetpin once —
   the PIN is removed (the operator's guide says so). Stored on this device under the app's own names (a lock against a curious guest, not a safe). */
import { nsKey } from '../../core/storens.js';
import { t } from '../../core/i18n.js';

export const PIN=Object.freeze({ key:'handsong.standPin', len:4, tries:5, lockMs:30000, idleMs:20000, shakeMs:400 });
const $=id=>document.getElementById(id);
const load=()=>{ try{ return localStorage.getItem(nsKey(PIN.key)); }catch(e){ return null; } };
const RE=new RegExp('^\\d{'+PIN.len+'}$');
export const pinValid=s=>RE.test(String(s||''));
export const pinOn=()=>pinValid(load());
export function pinSet(v){ if(v!=null && !pinValid(v)) return false; try{ if(v==null) localStorage.removeItem(nsKey(PIN.key)); else localStorage.setItem(nsKey(PIN.key), String(v)); }catch(e){ return false; } return true; }
/* ?resetpin in the address removes the PIN (once, at load; the word is taken out of the address) */
let resetAt=false;
{ const q=new URLSearchParams(location.search); if(q.has('resetpin')){ pinSet(null); resetAt=true; q.delete('resetpin');
  try{ history.replaceState(null, '', location.pathname+(q.toString() ? '?'+q : '')+location.hash); }catch(e){} } }
let typed='', wrong=0, lockUntil=0, idleT=0, then=null, opens=0, fails=0;
const open=()=>!!$('spacePin') && !$('spacePin').hidden;
function draw(){ const d=$('spacePinDots'); if(d) [...d.children].forEach((x,k)=>x.classList.toggle('on', k<typed.length));
  const locked=performance.now()<lockUntil, m=$('spacePinMsg');
  if(m) m.textContent= locked ? t('space.pin.locked', { s:Math.ceil((lockUntil-performance.now())/1000) }) : wrong ? t('space.pin.wrong') : t('space.pin.ask');
  for(const b of document.querySelectorAll('#spacePinPad button[data-d]')) b.disabled=locked; }
function idle(){ clearTimeout(idleT); idleT=setTimeout(()=>pinClose(), PIN.idleMs); }
export function pinClose(){ const el=$('spacePin'); if(el) el.hidden=true; typed=''; then=null; clearTimeout(idleT); }
/* the corner hold: no PIN → straight on; a PIN → the pad, then go() */
export function pinAsk(go){ if(!pinOn()){ go(); return false; } const el=$('spacePin'); if(!el){ go(); return false; }
  then=go; typed=''; el.hidden=false; draw(); idle(); const f=el.querySelector('button[data-d="1"]'); if(f) f.focus(); return true; }
function key(d){ if(performance.now()<lockUntil) return draw(); idle();
  if(d==='back'){ typed=typed.slice(0,-1); return draw(); }
  if(typed.length>=PIN.len) return; typed+=d; draw();
  if(typed.length<PIN.len) return;
  if(typed===load()){ const go=then; wrong=0; opens++; pinClose(); if(go) go(); return; }
  fails++; wrong++; const dots=$('spacePinDots'); if(dots){ dots.classList.add('shake'); setTimeout(()=>dots.classList.remove('shake'), PIN.shakeMs); }
  if(wrong>=PIN.tries){ wrong=0; lockUntil=performance.now()+PIN.lockMs; const tick=setInterval(()=>{ draw(); if(performance.now()>=lockUntil) clearInterval(tick); }, 1000); }
  setTimeout(()=>{ typed=''; draw(); }, PIN.shakeMs); }
export function pinWire(){ const pad=$('spacePinPad'); if(!pad) return;
  const D=$('spacePinDots'); if(D && !D.children.length) for(let i=0;i<PIN.len;i++) D.append(document.createElement('i'));
  pad.onclick=e=>{ const b=e.target.closest('button'); if(!b) return; if(b.dataset.d) key(b.dataset.d); else if(b.id==='spacePinCancel') pinClose(); };
  addEventListener('keydown', e=>{ if(!open()) return; if(/^\d$/.test(e.key)){ e.preventDefault(); key(e.key); } else if(e.key==='Backspace'){ e.preventDefault(); key('back'); } else if(e.key==='Escape') pinClose(); });
  draw(); }
/* probe only */
export const pinDbg=()=>({ on:pinOn(), open:open(), typed:typed.length, wrong, locked:performance.now()<lockUntil, opens, fails, resetAt });
export const pinUnlockDbg=()=>{ lockUntil=0; wrong=0; draw(); };
