/* SPACE-11 — THE STAND'S COUNTS (pure; the data row «SPACE counter (app)»). Numbers only: how many players, how long they played, how many
   notes, by day and by hour of the day. No picture, no sound, nothing about who played (rule #33). The shell (count.js) feeds one record per
   player when the stand resets after them and keeps the counts in this app's localStorage; the operator saves the report as a file.
   C = { v:1, days:{ 'YYYY-MM-DD': { players, ms, longest, notes, hours:[24 players], hoursMs:[24 ms] } } } */
export const COUNT=Object.freeze({ v:1, keepDays:120, minMs:1500 });
const day0=()=>({ players:0, ms:0, longest:0, notes:0, hours:Array(24).fill(0), hoursMs:Array(24).fill(0) });
export const countNew=()=>({ v:COUNT.v, days:{} });
const isDay=k=>/^\d{4}-\d{2}-\d{2}$/.test(k);
const num=v=>Number.isFinite(+v) && +v>=0 ? +v : 0;
/* one player: { day:'YYYY-MM-DD', hour:0..23, ms (time played), notes } → a new C; a touch shorter than minMs is not a player */
export function countAdd(C, r){
  if(!r || !isDay(r.day) || !(r.ms>=COUNT.minMs)) return C;
  const h=Math.max(0, Math.min(23, Math.floor(+r.hour||0))), D=C.days[r.day] ? { ...C.days[r.day], hours:C.days[r.day].hours.slice(), hoursMs:C.days[r.day].hoursMs.slice() } : day0();
  D.players++; D.ms+=r.ms; D.longest=Math.max(D.longest, r.ms); D.notes+=num(r.notes); D.hours[h]++; D.hoursMs[h]+=r.ms;
  return countTrim({ ...C, days:{ ...C.days, [r.day]:D } }); }
/* only the last keepDays days */
export function countTrim(C, keep=COUNT.keepDays){ const ks=Object.keys(C.days).sort(); if(ks.length<=keep) return C;
  const days={}; for(const k of ks.slice(-keep)) days[k]=C.days[k]; return { ...C, days }; }
/* a stored text → C (anything broken reads as no counts; a broken day is dropped) */
export function countParse(s){ let o=null; try{ o=JSON.parse(s); }catch(e){ return countNew(); }
  if(!o || o.v!==COUNT.v || !o.days || typeof o.days!=='object') return countNew();
  const days={}; for(const [k,D] of Object.entries(o.days)){ if(!isDay(k) || !D || !Array.isArray(D.hours) || D.hours.length!==24 || !Array.isArray(D.hoursMs) || D.hoursMs.length!==24) continue;
    days[k]={ players:num(D.players), ms:num(D.ms), longest:num(D.longest), notes:num(D.notes), hours:D.hours.map(num), hoursMs:D.hoursMs.map(num) }; }
  return countTrim({ v:COUNT.v, days }); }
/* one day's summary (zeros for a day without players) */
export function countDay(C, day){ const D=C.days[day]||day0(), top=D.players ? D.hours.indexOf(Math.max(...D.hours)) : -1;
  return { players:D.players, ms:D.ms, longest:D.longest, notes:D.notes, avg: D.players ? D.ms/D.players : 0, busiest:top }; }
const min=ms=>(ms/60000).toFixed(1), hh=h=>String(h).padStart(2,'0')+':00';
/* the report: a CSV file the operator saves (made = the time it was made, as text); days oldest first; the hours only where someone played */
export function countCsv(C, made){
  const ks=Object.keys(C.days).sort(), L=['Handsong Space - stand report', 'Made '+made+'. Numbers only: no pictures, no sound, nothing about who played.', '',
    'date,players,minutes played,average minutes,longest minutes,notes played,busiest hour'];
  for(const k of ks){ const s=countDay(C, k); L.push([k, s.players, min(s.ms), min(s.avg), min(s.longest), s.notes, s.busiest<0 ? '' : hh(s.busiest)].join(',')); }
  L.push('', 'date,hour,players,minutes played');
  for(const k of ks){ const D=C.days[k]; for(let h=0;h<24;h++) if(D.hours[h]) L.push([k, hh(h), D.hours[h], min(D.hoursMs[h])].join(',')); }
  return L.join('\r\n')+'\r\n'; }
