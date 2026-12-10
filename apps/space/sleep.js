/* SPACE-28 — THE STAND'S HOURS (the operator's panel, Screen page; the founder, 2026-12-09: «works from 9:00 to 21:00»).
   Off by default. When on, outside the hours the stand sleeps: a black screen (#spaceSleep), no sound (the audio context suspended through
   lifecycle.js, which then resumes nothing), no hand detection and no room drawn (the lightest load; the camera stays open so the morning is
   instant). It falls asleep only while nobody plays and the panel is closed; it wakes by itself when the hours begin. The operator wakes it from
   the panel for SLEEP.wakeMs (a late event) or puts it to sleep at once. The corner hold still opens the panel over the black screen.
   Stored on this device under the app's own names; nothing leaves it. */
import { nsKey } from '../../core/storens.js';
import { lifeHold } from './lifecycle.js';
import { sceneSleep } from './scene/host.js';
import { standWaiting } from './stand.js';

export const SLEEP=Object.freeze({ key:'handsong.standHours', tickMs:15000, wakeMs:3600000, from:'09:00', to:'21:00' });
const load=()=>{ try{ return JSON.parse(localStorage.getItem(nsKey(SLEEP.key))||'null'); }catch(e){ return null; } };
const save=v=>{ try{ localStorage.setItem(nsKey(SLEEP.key), JSON.stringify(v)); }catch(e){} };
const HM=/^([01]\d|2[0-3]):[0-5]\d$/;
export const minOf=s=>HM.test(s) ? +s.slice(0,2)*60 + +s.slice(3) : null;
/* inside the hours: from < to — the same day; from > to — over midnight; equal — always */
export function hoursInside(m, from, to){ const f=minOf(from), t=minOf(to); if(f==null || t==null || f===t) return true; return f<t ? m>=f && m<t : m>=f || m<t; }
let H={ on:false, from:SLEEP.from, to:SLEEP.to };
{ const v=load(); if(v && typeof v==='object'){ H.on=!!v.on; if(HM.test(v.from)) H.from=v.from; if(HM.test(v.to)) H.to=v.to; } }
let asleep=false, wakeUntil=0, forced=false, started=false, tickT=0, clock=()=>new Date(), falls=0, wakes=0;
const ON=[]; export const sleepOnChange=f=>{ ON.push(f); };
const changed=()=>{ for(const f of ON) f(); };
const minuteNow=()=>{ const d=clock(); return d.getHours()*60+d.getMinutes(); };
export const sleepHours=()=>({ ...H });
export const sleepOn=()=>asleep;
/* the wake given by the operator still runs (ms of the page clock), or 0 */
export const sleepWokenUntil=()=> wakeUntil>Date.now() ? wakeUntil : 0;
export const sleepOpenNow=()=>!H.on || hoursInside(minuteNow(), H.from, H.to);
function apply(v){ if(v===asleep) return; asleep=v; if(v) falls++; else wakes++;
  const el=document.getElementById('spaceSleep'); if(el) el.hidden=!v;
  document.body.classList.toggle('space-asleep', v); lifeHold(v); sceneSleep(v); changed(); }
/* the rule, every SLEEP.tickMs and on every change: asleep outside the hours (or when put to sleep), unless woken; falls asleep only while
   nobody plays and the panel is closed; wakes at once */
let wasOpen=null;
function tick(){ if(!started) return; const open=sleepOpenNow(), woken=sleepWokenUntil()>0;
  if(open && wasOpen===false) forced=false;   // a sleep the operator chose ends when the hours begin
  wasOpen=open;
  const want=(forced || !open) && !woken;
  if(!want) return apply(false);
  if(!asleep && standWaiting() && !(panelOpen && panelOpen())) apply(true); }
let panelOpen=null;
export function sleepSet(o={}){ if('on' in o) H.on=!!o.on; if(HM.test(o.from)) H.from=o.from; if(HM.test(o.to)) H.to=o.to; save(H);
  if(!H.on) forced=false; if(sleepOpenNow()) wakeUntil=0; tick(); changed(); return sleepHours(); }
/* the operator: wake for SLEEP.wakeMs, or sleep now (at the next moment nobody plays and the panel is closed) */
export function sleepWake(){ forced=false; wakeUntil=Date.now()+SLEEP.wakeMs; apply(false); changed(); }
export function sleepNow(){ wakeUntil=0; forced=true; tick(); changed(); }
export function sleepCancel(){ forced=false; tick(); changed(); }   // «Sleep now» taken back before it fell asleep
export function sleepStart(o={}){ if(started) return; started=true; panelOpen=o.panelOpen||null; tickT=setInterval(tick, SLEEP.tickMs); tick();
  if(o.onPanelClose) o.onPanelClose(()=>setTimeout(tick, 0)); }
/* probe only: the state; a clock set (a Date or null = the real one) and one tick run */
export const sleepDbg=()=>({ hours:sleepHours(), asleep, forced, woken:sleepWokenUntil()>0, open:sleepOpenNow(), started, falls, wakes, ticking:!!tickT,
  shown:!!document.getElementById('spaceSleep') && !document.getElementById('spaceSleep').hidden });
export const sleepClockDbg=d=>{ clock= d ? ()=>new Date(d) : ()=>new Date(); tick(); return sleepDbg(); };
export const sleepResetDbg=()=>{ wakeUntil=0; forced=false; wasOpen=null; clock=()=>new Date(); apply(false); return sleepDbg(); };
