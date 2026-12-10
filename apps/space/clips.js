/* SPACE-29 — THE PLAYER'S CLIP BY QR (the founder, 2026-12-09: variant B — each play recorded whole; the organiser chooses where the clips live).
   Off by default. When the operator turns it on and gives a storage address (https) and its key, every stretch of play is filmed by film.js — the
   room's picture, the hands' light drawn over it and the sound; never the camera's image (film.js draws no camera picture: rule #33) — up to
   CLIPS.maxSec. When the player stops, a QR code «Your clip» shows for CLIPS.showMs on the waiting screen: it points to {address}/v/{id}, the
   organiser's page for that clip; the file goes up meanwhile (PUT {address}/clips/{id}.mp4, «Authorization: Bearer {key}»). No internet, the
   plain-light background (nothing filmed) or a play shorter than CLIPS.minSec: no clip, no QR. The clip goes ONLY to the address typed in the panel
   (the CSP lets Space reach https: for this — SPACE-29, the founder's decision); the address and key stay on this device. The ready storage
   program and its guide: tools/space-clips/. */
import { nsKey } from '../../core/storens.js';
import { filmStart, filmStop, filmSupport, filmState } from './film.js';
import { qrMatrix } from './pure/qr.js';

export const CLIPS=Object.freeze({ key:'handsong.standClips', maxSec:180, minSec:6, showMs:20000, idLen:12, putMs:180000, pingMs:10000, retryMs:15000, quality:'a' });
const $=id=>document.getElementById(id);
const load=()=>{ try{ return JSON.parse(localStorage.getItem(nsKey(CLIPS.key))||'null'); }catch(e){ return null; } };
const save=v=>{ try{ localStorage.setItem(nsKey(CLIPS.key), JSON.stringify(v)); }catch(e){} };
/* an address the stand may send to (typed without a scheme it is taken as https): https only, no user name in it, no query or fragment; kept without the trailing slash */
export function clipsBase(u){ let x, v=String(u||'').trim(); if(v && !/^[a-z][a-z0-9+.-]*:/i.test(v)) v='https:'+'//'+v;   // typed without a scheme: https
  try{ x=new URL(v); }catch(e){ return null; }
  if(x.protocol!=='https:' || x.username || x.password || x.search || x.hash) return null; return x.origin+x.pathname.replace(/\/+$/, ''); }
let C={ on:false, url:'', key:'' };
{ const v=load(); if(v && typeof v==='object'){ C.on=!!v.on; C.url=typeof v.url==='string' ? v.url : ''; C.key=typeof v.key==='string' ? v.key : ''; } }
let doors={ bg:()=>'forest' }, rec=null, card=null, cardT=0, sent=0, failed=0, lastErr='', skipped=0, made=0, busy=false;
const ON=[]; export const clipsOnChange=f=>{ ON.push(f); };
const changed=()=>{ for(const f of ON) f(); };
export const clipsSettings=()=>({ ...C });
export function clipsSet(o={}){ if('on' in o) C.on=!!o.on; if(typeof o.url==='string') C.url=o.url.trim(); if(typeof o.key==='string') C.key=o.key.trim(); save(C); changed(); return clipsSettings(); }
/* ready to film: on, an https address and a key, online, a browser that films, the room's picture on screen */
export function clipsWhyNot(){ if(!C.on) return 'off'; if(!clipsBase(C.url)) return 'address'; if(!C.key) return 'key'; if(navigator.onLine===false) return 'offline';
  if(!filmSupport().video) return 'browser'; if(doors.bg()!=='forest') return 'background'; return null; }
const newId=()=>{ const A='abcdefghijkmnpqrstuvwxyz23456789', b=new Uint8Array(CLIPS.idLen); crypto.getRandomValues(b); return Array.from(b, x=>A[x%A.length]).join(''); };
export const clipPage=(base, id)=>base+'/v/'+id;
/* the code drawn: dark modules on white, a quiet zone of four, whole pixels per module */
export function clipsDrawQr(cv, text){ const q=qrMatrix(text); if(!cv || !q) return false; const n=q.size+8, k=Math.max(2, Math.floor((cv.width||256)/n)), W=n*k;
  cv.width=W; cv.height=W; const x=cv.getContext('2d'); x.fillStyle='#fff'; x.fillRect(0,0,W,W); x.fillStyle='#000';
  for(let r=0;r<q.size;r++) for(let c=0;c<q.size;c++) if(q.dark(c,r)) x.fillRect((c+4)*k, (r+4)*k, k, k); return true; }
function cardShow(url){ const el=$('spaceClipQr'); if(!el) return; clearTimeout(cardT); card={ url, at:Date.now() };
  clipsDrawQr($('spaceClipQrCv'), url); el.hidden=false; document.body.classList.add('space-qr-on'); cardT=setTimeout(cardHide, CLIPS.showMs); changed(); }
function cardHide(){ const el=$('spaceClipQr'); clearTimeout(cardT); if(el) el.hidden=true; document.body.classList.remove('space-qr-on'); if(card){ card=null; changed(); } }
/* the upload: one try, then one more after CLIPS.retryMs */
async function put(base, key, id, blob, again=true){
  const ac=new AbortController(), lim=setTimeout(()=>ac.abort(), CLIPS.putMs);
  try{ const r=await fetch(base+'/clips/'+id+'.mp4', { method:'PUT', headers:{ 'Authorization':'Bearer '+key, 'Content-Type':'video/mp4' }, body:blob, signal:ac.signal, cache:'no-store', credentials:'omit', referrerPolicy:'no-referrer' });
    if(!r.ok) throw new Error('HTTP '+r.status); sent++; lastErr=''; changed(); return true; }
  catch(e){ if(again){ await new Promise(r=>setTimeout(r, CLIPS.retryMs)); return put(base, key, id, blob, false); } failed++; lastErr=String(e && e.message || e); changed(); return false; }
  finally{ clearTimeout(lim); } }
/* one stretch of play: filmed from its start; at its end (or the cap) stopped, its QR shown, the file sent */
async function begin(){ if(rec || busy || clipsWhyNot()) { if(!rec && C.on) skipped++; return; }
  const base=clipsBase(C.url), key=C.key, id=newId(); busy=true;
  try{ await filmStart({ quality:CLIPS.quality, maxSec:CLIPS.maxSec, onStop:()=>{ finish(false); } }); rec={ base, key, id, t0:performance.now(), done:null }; }
  catch(e){ skipped++; lastErr=String(e && e.message || e); }
  finally{ busy=false; } }
async function finish(show){ const r=rec; if(!r) return null;
  if(!r.done){ r.done=(async ()=>{ const sec=(filmState()||{}).sec||0; let out=null; try{ out=await filmStop(); }catch(e){ lastErr=String(e && e.message || e); }
      if(!out || sec<CLIPS.minSec) return null; made++; put(r.base, r.key, r.id, out.blob); return clipPage(r.base, r.id); })(); }
  const url=await r.done; if(show){ rec=null; if(url) cardShow(url); } return url; }
/* the stand's doors: a change between play and waiting (stand.js standOnMode) */
export function clipsMode(mode){ if(mode==='play'){ cardHide(); begin(); } else if(mode==='wait' && rec) finish(true); }
/* the operator's «Check the connection»: GET {address}/ping with the key → { ok, days } */
export async function clipsPing(){ const base=clipsBase(C.url); if(!base) return { ok:false, why:'address' }; if(!C.key) return { ok:false, why:'key' };
  const ac=new AbortController(), lim=setTimeout(()=>ac.abort(), CLIPS.pingMs);
  try{ const r=await fetch(base+'/ping', { headers:{ 'Authorization':'Bearer '+C.key }, signal:ac.signal, cache:'no-store', credentials:'omit', referrerPolicy:'no-referrer' });
    if(r.status===401 || r.status===403) return { ok:false, why:'key' }; if(!r.ok) return { ok:false, why:'http', status:r.status };
    let j=null; try{ j=await r.json(); }catch(e){} return { ok:!!(j && j.ok), why: j && j.ok ? null : 'answer', days: j && j.days>0 ? +j.days : null }; }
  catch(e){ return { ok:false, why:'reach', err:String(e && e.message || e) }; }
  finally{ clearTimeout(lim); } }
export function clipsWire(d={}){ doors={ ...doors, ...d }; }
export const clipsCounts=()=>({ sent, failed, made, skipped, lastErr, recording:!!rec, card:card ? card.url : null });
/* probe only: the card shown for a made-up address (nothing sent), hidden; a stretch of play ended now */
export const clipsCardDbg=url=>{ if(url) cardShow(url); else cardHide(); return clipsCounts(); };
export const clipsDbg=()=>({ ...clipsCounts(), settings:{ on:C.on, url:C.url, key:C.key ? '•' : '' }, why:clipsWhyNot() });
