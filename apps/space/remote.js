/* SPACE-30 — THE STAND LOOKED AFTER FROM AFAR (the founder, 2026-12-09). Off by default; only a stand whose operator switches it on (the panel's
   «Report» page) takes part — a home player never does. Every REMOTE.everyMs it posts NUMBERS ONLY to its own site (/api/status, the same origin:
   the CSP is unchanged): the camera's frames per second and the light, whether the sound runs (Bluetooth), today's players and minutes, the time
   since the page started, the clips' counts, the attention list's ids, asleep or not, a new version waiting, the build's version. Never a picture,
   a sound, a hand or a word typed. The stand's code (shown in the panel, «ABCD-EFGH») is what the status page asks by; its secret (never shown)
   proves later posts come from it. Stored on this device under the app's own names. */
import { nsKey } from '../../core/storens.js';
import { latReport } from '../../core/legacy-ui/latmeter.js';
import { DARK_FPS } from '../../core/pure/camlight.js';
import { countToday } from './count.js';
import { healthItems } from './health.js';
import { noticeList } from './notice.js';
import { lifeSoundOn } from './lifecycle.js';
import { sleepOn } from './sleep.js';
import { clipsCounts } from './clips.js';

export const REMOTE=Object.freeze({ key:'handsong.standRemote', everyMs:300000, firstMs:15000, path:'/api/status', limitMs:15000, codeAbc:'ABCDEFGHJKLMNPQRSTUVWXYZ23456789' });
const load=()=>{ try{ return JSON.parse(localStorage.getItem(nsKey(REMOTE.key))||'null'); }catch(e){ return null; } };
const save=v=>{ try{ localStorage.setItem(nsKey(REMOTE.key), JSON.stringify(v)); }catch(e){} };
const rand=(abc, n)=>{ const b=new Uint8Array(n); crypto.getRandomValues(b); return Array.from(b, x=>abc[x%abc.length]).join(''); };
let R={ on:false, name:'', code:'', secret:'' };
{ const v=load(); if(v && typeof v==='object') R={ on:!!v.on, name:typeof v.name==='string' ? v.name.slice(0,40) : '', code:typeof v.code==='string' ? v.code : '', secret:typeof v.secret==='string' ? v.secret : '' }; }
/* the stand's code and secret, made once on this device */
function ensureId(){ if(!/^[A-Z2-9]{4}-[A-Z2-9]{4}$/.test(R.code) || !/^[a-z0-9]{24,64}$/.test(R.secret)){
  const c=rand(REMOTE.codeAbc, 8); R.code=c.slice(0,4)+'-'+c.slice(4); R.secret=rand('abcdefghijklmnopqrstuvwxyz0123456789', 32); save(R); } }
let timer=0, firstT=0, sent=0, failed=0, last=null, lastErr='', version=null, poster=null;
const ON=[]; export const remoteOnChange=f=>{ ON.push(f); };
const changed=()=>{ for(const f of ON) f(); };
export const remoteSettings=()=>({ on:R.on, name:R.name, code: R.on || R.code ? R.code : '' });
/* the build's version: the precache's name (a players' build), else «dev» */
async function ver(){ if(version) return version; try{ const k=(await caches.keys()).find(x=>x.startsWith('handsong-space-precache-')); version= k ? k.slice('handsong-space-precache-'.length, 'handsong-space-precache-'.length+12) : 'dev'; }catch(e){ version='dev'; } return version; }
/* what is sent: numbers, booleans and known ids only */
export async function remoteSnapshot(){ let r=null; try{ r=latReport(); }catch(e){}
  const c=countToday(), fps= r && r.camera ? r.camera.fps : null, ids=noticeList().map(n=>n.id), H=healthItems().map(i=>i.key), k=clipsCounts();
  const att=[...new Set([...ids, ...(H.includes('space.health.dark') ? ['dark'] : []), ...(H.includes('space.health.bt') ? ['bt'] : []), ...(k.failed ? ['clips'] : [])])];
  return { cam: fps>0 ? fps : 0, light: fps>0 ? fps>=DARK_FPS : null, sound:lifeSoundOn(), bt:!!(r && r.output && r.output.bluetooth), asleep:sleepOn(), update:ids.includes('update'),
    players:c.players, playedMin:Math.round(c.ms/6000)/10, upMin:Math.round(performance.now()/6000)/10, clipsMade:k.made, clipsFailed:k.failed, ver:await ver(), attention:att }; }
/* one post (bounded by REMOTE.limitMs); the post function can be stood in for by the probe */
export async function remoteSend(){ if(!R.on) return false; ensureId(); const ac=new AbortController(), lim=setTimeout(()=>ac.abort(), REMOTE.limitMs);
  try{ const body=JSON.stringify({ code:R.code, secret:R.secret, name:R.name, s:await remoteSnapshot() });
    const o={ method:'POST', headers:{ 'Content-Type':'application/json' }, body, signal:ac.signal, cache:'no-store' }, r=await (poster ? poster(REMOTE.path, o) : fetch(REMOTE.path, o));
    if(!r.ok && r.status!==429) throw new Error('HTTP '+r.status); if(r.ok){ sent++; last=new Date(); lastErr=''; } changed(); return r.ok; }
  catch(e){ failed++; lastErr=String(e && e.message || e); changed(); return false; }
  finally{ clearTimeout(lim); } }
function schedule(){ clearInterval(timer); clearTimeout(firstT); timer=0; firstT=0; if(!R.on) return;
  firstT=setTimeout(remoteSend, REMOTE.firstMs); timer=setInterval(remoteSend, REMOTE.everyMs); }
export function remoteSet(o={}){ if('on' in o) R.on=!!o.on; if(typeof o.name==='string') R.name=o.name.replace(/[\u0000-\u001f<>]/g, '').slice(0, 40); if(R.on) ensureId(); save(R); schedule(); changed(); return remoteSettings(); }
/* a new code (the old one stops showing on the status page after a week) */
export function remoteNewCode(){ R.code=''; R.secret=''; ensureId(); changed(); return R.code; }
/* the status page's address for this stand (the panel's QR) */
export const remotePage=()=>new URL('status.html', import.meta.url).href+(R.code ? '#c='+R.code : '');
export function remoteStart(){ schedule(); }
/* SPACE-33: the stand's code and secret for the phone control too (control.js): made here once, the same pair the status page knows */
export function remoteId(){ ensureId(); return { code:R.code, secret:R.secret }; }
export const remoteCounts=()=>({ sent, failed, last, lastErr });
/* probe only */
export const remoteDbg=()=>({ on:R.on, code:R.code, hasSecret:!!R.secret, sent, failed, lastErr, ticking:!!timer });
export const remotePosterDbg=f=>{ poster= typeof f==='function' ? f : null; };
