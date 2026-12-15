/* SPACE-33 — THE STAND RUN FROM A PHONE (the founder, 2026-12-11: «the operator does not walk up to the laptop; we prepare the remote control
   ourselves, and there is internet»). On by default (the panel's «Report» page turns it off; a ?probe page starts with it off). Every CTL.idleMs
   the stand asks its own site (/api/control, the same origin: the CSP is unchanged) for commands; while a phone is watching, every CTL.watchMs.
   With the ask it hands in its SNAPSHOT (pure/control.js ctlSnap: settings, their choices, today's numbers) when something changed, while
   watched, or every CTL.snapEveryMs. Commands come only from the phone page with this stand's control key (its QR in the panel; a new key cuts
   the old links) or from the founder's keys page; each is checked against the stand's own lists and done through the panel's own doors. Sent:
   settings and numbers only — never a picture, a sound, a hand or a word typed (rule #33). */
import { CTL, ctlCmd, ctlSnap, ctlSteady, ctlDue } from './pure/control.js';
import { nsKey } from '../../core/storens.js';
import { lang } from '../../core/i18n.js';
import { latReport } from '../../core/legacy-ui/latmeter.js';
import { remoteId, remoteSettings } from './remote.js';
import { countToday } from './count.js';
import { noticeList } from './notice.js';
import { lifeSoundOn } from './lifecycle.js';
import { sleepHours, sleepSet, sleepOn, sleepWokenUntil, sleepOpenNow, sleepWake, sleepNow, sleepCancel, sleepDbg } from './sleep.js';
import { checkRun, checkBusy, checkLast } from './check.js';
import { EQ, eqNow, eqSet, eqPresets, eqPresetOf } from './eq.js';
import { standMode } from './stand.js';
import { licOk, licInfo } from './licence.js';
import { prepOffline } from './prep.js';
import { updateTake } from './update.js';
import { opsRefresh, opsPlayers, opsPlayersSet } from './ops.js';

export const CONTROL=Object.freeze({ key:'handsong.standControl', path:'/api/control', limitMs:10000 });
const load=()=>{ try{ return JSON.parse(localStorage.getItem(nsKey(CONTROL.key))||'null'); }catch(e){ return null; } };
const save=()=>{ try{ localStorage.setItem(nsKey(CONTROL.key), JSON.stringify(C)); }catch(e){} };
const rand=n=>{ const b=new Uint8Array(n); crypto.getRandomValues(b); return Array.from(b, x=>'abcdefghijklmnopqrstuvwxyz0123456789'[x%36]).join(''); };
const probe=typeof location!=='undefined' && new URLSearchParams(location.search).has('probe');
let C={ on:!probe, key:'', done:0 };
{ const v=load(); if(v && typeof v==='object') C={ on: typeof v.on==='boolean' ? v.on : !probe, key:CTL.keyRe.test(v.key) ? v.key : '', done:+v.done>0 ? +v.done : 0 }; }
if(!CTL.keyRe.test(C.key)){ C.key=rand(32); save(); }
let A=null, timer=0, busy=false, watch=false, lastSteady='', lastSnapAt=0, keyHash='', post=null;
const S={ pulls:0, ok:0, failed:0, applied:0, refused:0, last:0, lastErr:'', snaps:0 };
const ON=[]; export const controlOnChange=f=>{ ON.push(f); };
const changed=()=>{ for(const f of ON) f(); };
async function hashOf(s){ const b=await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)); return [...new Uint8Array(b)].map(x=>x.toString(16).padStart(2, '0')).join(''); }
/* what the stand tells about itself (cleaned by the same law the server keeps) */
export function controlSnapshot(){ const H=sleepHours(), D=sleepDbg(), c=countToday(), L=checkLast(), I=licInfo(), O=prepOffline();
  let fps=0; try{ fps=latReport().camera.fps||0; }catch(e){}
  const pairs=a=>(a||[]).map(x=>[x.id, x.name]), m=standMode();
  const mode= !licOk() ? 'locked' : sleepOn() ? 'sleep' : m==='off' ? 'start' : m;
  return ctlSnap({ name:remoteSettings().name, done:C.done, mode, lang, hours:H, woken:sleepWokenUntil(), forced:D.forced, open:sleepOpenNow(),
    room:A && A.room(), rooms:A ? pairs(A.rooms()) : [], timbre:A && A.timbre(), timbres:A ? pairs(A.timbres()) : [], mood:A && A.mood(), moods:A ? pairs(A.moods()) : [],
    bed:A && A.bed(), beds:A ? pairs(A.beds()) : [], eq:eqPresetOf(eqNow())||'', eqs:pairs(eqPresets()), music:A ? A.music() : null,
    demo:A && A.demo(), lesson:A && A.lesson(), short:A && A.short(), rotate:A && A.rotate(), notes:A && A.notesStay(), atOnce:opsPlayers(),
    players:c.players, playedMin:Math.round(c.ms/6000)/10, cam:fps, sound:lifeSoundOn(), update:noticeList().some(n=>n.id==='update'),
    offline:O.state, offP:O.p, licEnd:I.end, check: L ? { at:+L.at, items:L.items } : null, checking:checkBusy(), ctl:keyHash, lic:I.key }, Date.now()); }
/* one command, checked against the stand's own lists, done through the panel's doors → true when done */
function apply(c){ if(!A) return false; const has=(list, id)=>list.some(x=>x.id===id);
  switch(c.k){
    case 'room': if(!has(A.rooms(), c.v)) return false; A.setRoom(c.v); return true;
    case 'timbre': if(!has(A.timbres(), c.v)) return false; A.setTimbre(c.v); return true;
    case 'mood': if(!has(A.moods(), c.v)) return false; A.setMood(c.v); return true;
    case 'bed': if(!has(A.beds(), c.v)) return false; A.setBed(c.v); return true;
    case 'eq': if(!EQ.presets[c.v]) return false; eqSet(EQ.presets[c.v]); return true;
    case 'music': A.setMusic(c.v); return true;
    case 'demo': A.setDemo(c.v); return true;
    case 'lesson': A.setLesson(c.v); return true;
    case 'short': A.setShort(c.v); return true;
    case 'rotate': A.setRotate(c.v); return true;
    case 'notes': A.setNotesStay(c.v); return true;
    case 'hours': sleepSet(c.v); return true;
    case 'atOnce': if(c.v!==opsPlayers()){ opsPlayersSet(c.v); setTimeout(()=>{ if(!updateTake()) location.reload(); }, 300); } return true;   // SPACE-41: stored, then the stand restarts (the done mark first)
    case 'act':
      if(c.v==='sleep'){ sleepNow(); return true; } if(c.v==='wake'){ sleepWake(); return true; } if(c.v==='cancel'){ sleepCancel(); return true; }
      if(c.v==='check'){ if(!checkBusy()) checkRun().then(()=>{ lastSteady=''; schedule(0); }, ()=>{}); return true; }
      if(c.v==='update'){ return updateTake(); }
      if(c.v==='reload'){ setTimeout(()=>{ if(!updateTake()) location.reload(); }, 300); return true; }   // the done mark is stored first (below)
      return false;
    default: return false; } }
const POST0=(body)=>fetch(CONTROL.path, { method:'POST', headers:{ 'Content-Type':'application/json' }, body:JSON.stringify(body), cache:'no-store', signal:AbortSignal.timeout(CONTROL.limitMs) });
/* one ask: hand in the snapshot when due, take the commands, do them in order */
export async function controlPull(){ if(!C.on || busy) return null; busy=true; S.pulls++;
  try{ if(!keyHash) keyHash=await hashOf(C.key);
    const id=remoteId(), snap=controlSnapshot(), steady=ctlSteady(snap), now=Date.now();
    const give= watch || steady!==lastSteady || now-lastSnapAt>=CTL.snapEveryMs;
    const r=await (post||POST0)({ op:'pull', code:id.code, secret:id.secret, done:C.done, ...(give ? { snap } : {}) });
    const j=await r.json().catch(()=>({})); if(!r.ok || !j.ok) throw new Error(j.why||('HTTP '+r.status));
    if(give){ lastSteady=steady; lastSnapAt=now; S.snaps++; }
    watch=!!j.watch; let did=false;
    for(const raw of ctlDue({ cmds:j.cmds }, C.done, +j.now||now)){ const c=ctlCmd(raw.k, raw.v);
      if(c && apply(c)){ S.applied++; did=true; } else S.refused++;
      C.done=raw.n; save(); }
    if(did){ lastSteady=''; if(A && A.refresh) A.refresh(); opsRefresh(); }
    S.ok++; S.last=Date.now(); S.lastErr=''; changed(); return j; }
  catch(e){ S.failed++; S.lastErr=String(e && e.message || e); changed(); return null; }
  finally{ busy=false; } }
function schedule(ms){ clearTimeout(timer); timer=0; if(!C.on) return;
  timer=setTimeout(async ()=>{ await controlPull(); schedule(watch ? CTL.watchMs : CTL.idleMs); }, ms==null ? (watch ? CTL.watchMs : CTL.idleMs) : ms); }
/* the shell's doors (the same object the panel gets) */
export function controlWire(doors){ A=doors; schedule(5000); }
export const controlSettings=()=>({ on:C.on, link: C.on ? controlLink() : '' });
export function controlSet(o={}){ if('on' in o) C.on=!!o.on; save(); watch=false; schedule(C.on ? 0 : null); changed(); return controlSettings(); }
/* a new control key: every phone link made before stops working (the hash goes with the next snapshot) */
export async function controlNewKey(){ C.key=rand(32); keyHash=''; save(); lastSteady=''; changed(); if(C.on) schedule(0); return controlLink(); }
/* the phone page for this stand: its code and control key in the address's #part (never sent to a server by the browser) */
export const controlLink=()=>{ const id=remoteId(); return new URL('phone.html', import.meta.url).href+'#c='+id.code+'&k='+C.key; };
export const controlCounts=()=>({ ...S, watch, on:C.on });
/* probe only */
export const controlDbg=()=>({ ...S, on:C.on, done:C.done, watch, ticking:!!timer, hasKey:CTL.keyRe.test(C.key), keyHash });
export function controlPostDbg(f){ post= typeof f==='function' ? f : null; }
export function controlStoreDbg(patch){ Object.assign(C, patch); if('key' in patch) keyHash=''; save(); }
