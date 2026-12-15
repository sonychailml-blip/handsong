/* SPACE-33 — THE STAND RUN FROM A PHONE: the laws shared by the stand (apps/space/control.js), the phone page (apps/space/phone.js) and the server
   (api/control.mjs keeps a copy of them; tools/space-control-check.mjs proves both agree). What may be asked of a stand (a COMMAND) and what a
   stand tells about itself (its SNAPSHOT: settings, their choices, today's numbers — never a picture, a sound or anything about a person).
   Pure: no DOM, no storage, no network. */
export const CTL=Object.freeze({ idleMs:120000, watchMs:3000, watchS:120, snapEveryMs:900000, cmdMaxAgeMs:600000, keep:20, ttlS:7*86400,
  keyRe:/^[a-z0-9]{24,48}$/, codeRe:/^[A-Z2-9]{4}-[A-Z2-9]{4}$/, maxBody:16000, listMax:40, idMax:64, nameMax:60 });
export const CTL_PICKS=Object.freeze(['room', 'timbre', 'mood', 'bed', 'eq']);   // one of the stand's own lists
export const CTL_FLAGS=Object.freeze(['demo', 'lesson', 'short', 'rotate', 'notes']);   // on / off
export const CTL_ACTS=Object.freeze(['sleep', 'wake', 'cancel', 'check', 'reload', 'update']);   // something done once
export const CTL_MODES=Object.freeze(['start', 'wait', 'play', 'sleep', 'locked']);
const HM=/^([01]\d|2[0-3]):[0-5]\d$/, ID=/^[\w.:-]+$/, CHECK_KEY=/^space\.check\.[a-zA-Z]+$/, LIC_KEY=/^[A-Z2-9]{4}-[A-Z2-9]{4}-[A-Z2-9]{4}$/;
const str=(x, n)=>typeof x==='string' ? x.replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, n) : '';
const idOf=x=>typeof x==='string' && x.length && x.length<=CTL.idMax && ID.test(x) ? x : '';
const num=(x, lo, hi)=>{ const v=+x; return x!=null && x!=='' && Number.isFinite(v) ? Math.max(lo, Math.min(hi, Math.round(v*100)/100)) : null; };
/* a command from the phone → the clean command { k, v }, or null (never anything else reaches a stand) */
export function ctlCmd(k, v){
  if(CTL_PICKS.includes(k)) return idOf(v) ? { k, v } : null;
  if(CTL_FLAGS.includes(k)) return typeof v==='boolean' ? { k, v } : null;
  if(k==='music') return typeof v==='number' && Number.isFinite(v) ? { k, v:Math.round(Math.max(0, Math.min(1, v))*100)/100 } : null;
  if(k==='hours') return v && typeof v==='object' && typeof v.on==='boolean' && HM.test(v.from) && HM.test(v.to) ? { k, v:{ on:v.on, from:v.from, to:v.to } } : null;
  if(k==='act') return CTL_ACTS.includes(v) ? { k, v } : null;
  if(k==='atOnce') return v===1 || v===2 ? { k, v } : null;   // SPACE-41: players at once (the stand restarts)
  return null; }
/* a list of choices [[id, name], …] */
const listOf=a=>Array.isArray(a) ? a.slice(0, CTL.listMax).map(p=>Array.isArray(p) ? [idOf(p[0]), str(p[1], CTL.nameMax)] : null).filter(p=>p && p[0]) : [];
/* the last check before opening: when, and each line as a text key with its numbers */
function checkOf(c){ if(!c || typeof c!=='object' || !Array.isArray(c.items)) return null;
  const items=c.items.slice(0, 10).map(i=>{ if(!i || !CHECK_KEY.test(i.key) || !['ok', 'warn', 'bad'].includes(i.ok)) return null;
    const n=i.params && num(i.params.n, 0, 1000); return { key:i.key, ok:i.ok, ...(n!=null ? { params:{ n } } : {}), ...(CHECK_KEY.test(i.tip) ? { tip:i.tip } : {}) }; }).filter(Boolean);
  return { at:num(c.at, 0, 1e14)||0, items }; }
/* what is kept of a stand's snapshot (the server stores only this; the phone reads only this) */
export function ctlSnap(s, now){ s=s && typeof s==='object' ? s : {}; const H=s.hours && typeof s.hours==='object' ? s.hours : {};
  return { v:1, at:now, name:str(s.name, 40), done:num(s.done, 0, 1e9)||0, mode:CTL_MODES.includes(s.mode) ? s.mode : 'start', lang:/^[a-z]{2}$/.test(s.lang) ? s.lang : '',
    hours:{ on:!!H.on, from:HM.test(H.from) ? H.from : '', to:HM.test(H.to) ? H.to : '' }, woken:num(s.woken, 0, 1e14)||0, forced:!!s.forced, open:s.open!==false,
    room:idOf(s.room), rooms:listOf(s.rooms), timbre:idOf(s.timbre), timbres:listOf(s.timbres), mood:idOf(s.mood), moods:listOf(s.moods),
    bed:idOf(s.bed), beds:listOf(s.beds), eq:idOf(s.eq), eqs:listOf(s.eqs), music:num(s.music, 0, 1),
    demo:!!s.demo, lesson:!!s.lesson, short:!!s.short, rotate:!!s.rotate, notes:!!s.notes, atOnce:s.atOnce===1 ? 1 : 2,
    players:num(s.players, 0, 1e5)||0, playedMin:num(s.playedMin, 0, 1e6)||0, cam:num(s.cam, 0, 240)||0, sound:!!s.sound, update:!!s.update,
    offline:['ready', 'loading', 'missing'].includes(s.offline) ? s.offline : '', offP:num(s.offP, 0, 100)||0, licEnd:num(s.licEnd, 0, 1e14)||0,
    check:checkOf(s.check), checking:!!s.checking, ctl:/^[0-9a-f]{64}$/.test(s.ctl) ? s.ctl : '', lic:LIC_KEY.test(s.lic) ? s.lic : '' }; }
/* the snapshot as the phone may see it (the control key's hash and the licence key stay on the server) */
export const ctlPublic=s=>{ if(!s) return null; const { ctl, lic, ...rest }=s; return rest; };
/* the parts of a snapshot that change by themselves (numbers, the clock) — left out when the stand asks «did anything change?» */
export const ctlSteady=s=>{ if(!s) return ''; const { at, players, playedMin, cam, offP, ...rest }=s; return JSON.stringify(rest); };
/* the commands a stand has not done yet, oldest first: newer than `done`, not older than CTL.cmdMaxAgeMs by the server's clock */
export const ctlDue=(doc, done, now)=>(doc && Array.isArray(doc.cmds) ? doc.cmds : []).filter(c=>c && c.n>done && now-c.at<=CTL.cmdMaxAgeMs).sort((a, z)=>a.n-z.n);
/* a phone's command added to the stand's list: numbered after everything the list or the stand has seen; the list keeps its last CTL.keep */
export function ctlPush(doc, cmd, done, now){ const d=doc && typeof doc==='object' ? doc : {}, cmds=Array.isArray(d.cmds) ? d.cmds : [];
  const n=Math.max(d.seq||0, done||0)+1; return { seq:n, watch:d.watch||0, cmds:[...cmds, { n, at:now, ...cmd }].slice(-CTL.keep) }; }
