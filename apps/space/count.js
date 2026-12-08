/* SPACE-11 — THE STAND'S COUNTER (its law: pure/count.js). A player = the stand's new player (standOnPlayer) until the stand resets after them;
   their time = the time the stand was in play; their notes = the solo's note-ons meanwhile (the demo never plays while someone does). Stored in
   this app's localStorage when a player ends and when the page goes; the operator's panel shows today's numbers and saves the report as a CSV
   file on this device. Numbers only; nothing is sent anywhere (rule #33). */
import { BUS } from '../../core/pure/bus.js';
import { nsKey } from '../../core/storens.js';
import { countNew, countAdd, countParse, countDay, countCsv } from './pure/count.js';

export const COUNT_KEY='handsong.standCount';
let C=null, cur=null, seq=0, last=0, saved=0, clock=null;
const now=()=>clock ? clock() : new Date();
const load=()=>{ try{ return localStorage.getItem(nsKey(COUNT_KEY)); }catch(e){ return null; } };
const store=()=>{ try{ localStorage.setItem(nsKey(COUNT_KEY), JSON.stringify(C)); }catch(e){} };
const p2=n=>String(n).padStart(2,'0');
/* the local calendar day */
export const dayOf=d=>`${d.getFullYear()}-${p2(d.getMonth()+1)}-${p2(d.getDate())}`;
const counts=()=>C || (C=countParse(load()));
/* a new player starts (the one before, if any, ends first) */
export function countBegin(){ countEnd(); const d=now(); cur={ day:dayOf(d), hour:d.getHours(), ms:0, notes:0 }; seq=BUS.seq('notes'); last=0; }
/* once per screen frame: the time in play and the notes played */
export function countFrame(t, playing){ if(!cur){ last=0; return; }
  const dt= last ? Math.max(0, Math.min(250, t-last)) : 0; last=t; if(playing) cur.ms+=dt;
  const r=BUS.since('notes', seq); seq=r.seq; if(playing) for(const x of r.items) if(x && x.kind==='on' && x.role==='ld') cur.notes++; }
/* the player is gone (the stand's reset, the page leaving): their numbers join the day's */
export function countEnd(){ if(!cur) return; C=countAdd(counts(), cur); cur=null; store(); }
export const countToday=()=>countDay(counts(), dayOf(now()));
export const countPlaying=()=>!!cur;
/* the report as a file on this device (Downloads) */
export function countSave(){ const d=now(), csv=countCsv(counts(), `${dayOf(d)} ${p2(d.getHours())}:${p2(d.getMinutes())}`);
  const url=URL.createObjectURL(new Blob([csv], { type:'text/csv' })), a=document.createElement('a');
  a.href=url; a.download=`handsong-space-report-${dayOf(d)}.csv`; document.body.appendChild(a); a.click(); a.remove(); setTimeout(()=>URL.revokeObjectURL(url), 4000);
  saved++; return csv; }
/* every count on this device cleared (the operator's choice, before a new event) */
export function countClear(){ C=countNew(); cur=null; store(); }
export function countWire(){ addEventListener('pagehide', countEnd); }
/* probe only: a clock of its own (a function → Date) or null; reload: read the store again */
export const countDbg=(o={})=>{ if('clock' in o) clock=o.clock; if(o.reload) C=null; return { cur: cur ? { ...cur } : null, saved, today:countToday(), stored:load() }; };
