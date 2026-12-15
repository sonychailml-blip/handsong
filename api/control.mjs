/* SPACE-33 — THE STAND RUN FROM A PHONE (the founder, 2026-12-11: «the operator does not walk up to the laptop; we prepare everything for remote
   control ourselves, and there is internet»). A Vercel function on the Space project only: every other project (HANDSONG_APP ≠ space) answers 404.
   One POST address, by `op`:
   - the stand (its code and secret, the same pair as /api/status): 'pull' {code, secret, done, snap?} → the commands it has not done yet and
     whether a phone is watching (then it asks every few seconds); `snap` = what it tells about itself (settings, choices, today's numbers).
   - the phone page (the stand's control key from its QR, or the founder's password): 'get' {code, key|pass, watch} → the snapshot; 'cmd' {code,
     key|pass, k, v} → one command queued for the stand.
   - the founder's keys page: 'stands' {pass} → which stand each licence key runs on, with its name and last word.
   Storage: Upstash Redis over REST. Kept per stand: its snapshot (rs:CODE, a week), its command list (rc:CODE: the last 20, the watch time), the
   secret's hash (sec:CODE, shared with /api/status) and the licence key → code link (rl:KEY). No picture, no sound, nothing about a player (rule #33). */
import { createHash, timingSafeEqual } from 'node:crypto';
/* the laws, copied here so the function needs nothing outside api/ (apps/space/pure/control.js is the source; tools/space-control-check.mjs proves
   both agree on every case it tries) */
export const CTL=Object.freeze({ idleMs:120000, watchMs:3000, watchS:120, snapEveryMs:900000, cmdMaxAgeMs:600000, keep:20, ttlS:7*86400,
  keyRe:/^[a-z0-9]{24,48}$/, codeRe:/^[A-Z2-9]{4}-[A-Z2-9]{4}$/, maxBody:16000, listMax:40, idMax:64, nameMax:60 });
export const CTL_PICKS=Object.freeze(['room', 'timbre', 'mood', 'bed', 'eq']);
export const CTL_FLAGS=Object.freeze(['demo', 'lesson', 'short', 'rotate', 'notes']);
export const CTL_ACTS=Object.freeze(['sleep', 'wake', 'cancel', 'check', 'reload', 'update']);
export const CTL_MODES=Object.freeze(['start', 'wait', 'play', 'sleep', 'locked']);
const HM=/^([01]\d|2[0-3]):[0-5]\d$/, ID=/^[\w.:-]+$/, CHECK_KEY=/^space\.check\.[a-zA-Z]+$/, LIC_KEY=/^[A-Z2-9]{4}-[A-Z2-9]{4}-[A-Z2-9]{4}$/;
const str=(x, n)=>typeof x==='string' ? x.replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, n) : '';
const idOf=x=>typeof x==='string' && x.length && x.length<=CTL.idMax && ID.test(x) ? x : '';
const num=(x, lo, hi)=>{ const v=+x; return x!=null && x!=='' && Number.isFinite(v) ? Math.max(lo, Math.min(hi, Math.round(v*100)/100)) : null; };
export function ctlCmd(k, v){
  if(CTL_PICKS.includes(k)) return idOf(v) ? { k, v } : null;
  if(CTL_FLAGS.includes(k)) return typeof v==='boolean' ? { k, v } : null;
  if(k==='music') return typeof v==='number' && Number.isFinite(v) ? { k, v:Math.round(Math.max(0, Math.min(1, v))*100)/100 } : null;
  if(k==='hours') return v && typeof v==='object' && typeof v.on==='boolean' && HM.test(v.from) && HM.test(v.to) ? { k, v:{ on:v.on, from:v.from, to:v.to } } : null;
  if(k==='act') return CTL_ACTS.includes(v) ? { k, v } : null;
  if(k==='atOnce') return v===1 || v===2 ? { k, v } : null;   // SPACE-41: players at once (the stand restarts)
  return null; }
const listOf=a=>Array.isArray(a) ? a.slice(0, CTL.listMax).map(p=>Array.isArray(p) ? [idOf(p[0]), str(p[1], CTL.nameMax)] : null).filter(p=>p && p[0]) : [];
function checkOf(c){ if(!c || typeof c!=='object' || !Array.isArray(c.items)) return null;
  const items=c.items.slice(0, 10).map(i=>{ if(!i || !CHECK_KEY.test(i.key) || !['ok', 'warn', 'bad'].includes(i.ok)) return null;
    const n=i.params && num(i.params.n, 0, 1000); return { key:i.key, ok:i.ok, ...(n!=null ? { params:{ n } } : {}), ...(CHECK_KEY.test(i.tip) ? { tip:i.tip } : {}) }; }).filter(Boolean);
  return { at:num(c.at, 0, 1e14)||0, items }; }
export function ctlSnap(s, now){ s=s && typeof s==='object' ? s : {}; const H=s.hours && typeof s.hours==='object' ? s.hours : {};
  return { v:1, at:now, name:str(s.name, 40), done:num(s.done, 0, 1e9)||0, mode:CTL_MODES.includes(s.mode) ? s.mode : 'start', lang:/^[a-z]{2}$/.test(s.lang) ? s.lang : '',
    hours:{ on:!!H.on, from:HM.test(H.from) ? H.from : '', to:HM.test(H.to) ? H.to : '' }, woken:num(s.woken, 0, 1e14)||0, forced:!!s.forced, open:s.open!==false,
    room:idOf(s.room), rooms:listOf(s.rooms), timbre:idOf(s.timbre), timbres:listOf(s.timbres), mood:idOf(s.mood), moods:listOf(s.moods),
    bed:idOf(s.bed), beds:listOf(s.beds), eq:idOf(s.eq), eqs:listOf(s.eqs), music:num(s.music, 0, 1),
    demo:!!s.demo, lesson:!!s.lesson, short:!!s.short, rotate:!!s.rotate, notes:!!s.notes, atOnce:s.atOnce===1 ? 1 : 2,
    players:num(s.players, 0, 1e5)||0, playedMin:num(s.playedMin, 0, 1e6)||0, cam:num(s.cam, 0, 240)||0, sound:!!s.sound, update:!!s.update,
    offline:['ready', 'loading', 'missing'].includes(s.offline) ? s.offline : '', offP:num(s.offP, 0, 100)||0, licEnd:num(s.licEnd, 0, 1e14)||0,
    check:checkOf(s.check), checking:!!s.checking, ctl:/^[0-9a-f]{64}$/.test(s.ctl) ? s.ctl : '', lic:LIC_KEY.test(s.lic) ? s.lic : '' }; }
export const ctlPublic=s=>{ if(!s) return null; const { ctl, lic, ...rest }=s; return rest; };
export function ctlPush(doc, cmd, done, now){ const d=doc && typeof doc==='object' ? doc : {}, cmds=Array.isArray(d.cmds) ? d.cmds : [];
  const n=Math.max(d.seq||0, done||0)+1; return { seq:n, watch:d.watch||0, cmds:[...cmds, { n, at:now, ...cmd }].slice(-CTL.keep) }; }

export const ADMIN=Object.freeze({ badMax:20, badWinS:600, maxKeys:2000, secTtlS:7*86400*8 });
const env=k=>process.env[k]||'';
const DB_URL=()=>env('KV_REST_API_URL')||env('UPSTASH_REDIS_REST_URL'), DB_TOKEN=()=>env('KV_REST_API_TOKEN')||env('UPSTASH_REDIS_REST_TOKEN');
async function db(cmd){ const r=await fetch(DB_URL(), { method:'POST', headers:{ Authorization:'Bearer '+DB_TOKEN(), 'Content-Type':'application/json' }, body:JSON.stringify(cmd) });
  const j=await r.json().catch(()=>({})); if(!r.ok || j.error) throw new Error('storage: '+(j.error||r.status)); return j.result; }
const reply=(res, code, obj)=>{ res.statusCode=code; res.setHeader('Content-Type', 'application/json'); res.setHeader('Cache-Control', 'no-store'); res.end(JSON.stringify(obj)); };
async function body(req){ if(req.body && typeof req.body==='object') return req.body; let raw='';
  for await (const c of req){ raw+=c; if(raw.length>CTL.maxBody) throw new Error('too large'); } return JSON.parse(raw||'{}'); }
const hash=s=>createHash('sha256').update(String(s)).digest('hex');
const same=(a, b)=>{ const x=Buffer.from(String(a)), y=Buffer.from(String(b)); return x.length===y.length && timingSafeEqual(x, y); };
const parse=s=>{ try{ return s ? JSON.parse(s) : null; }catch(e){ return null; } };
async function under(name, max, winS){ const n=await db(['INCR', name]); if(n===1) await db(['EXPIRE', name, String(winS)]); return n<=max; }
/* the founder's password (the same as the keys page's; the same counter of wrong tries) → '' when right, else why not */
async function adminWhy(pass){ const want=env('SPACE_ADMIN_PASSWORD'); if(!want) return 'no password set';
  if(!(await under('admbad', ADMIN.badMax, ADMIN.badWinS))) return 'wait';
  if(!same(hash(pass), hash(want))) return 'password';
  await db(['DECR', 'admbad']); return ''; }
const adminCode=why=>why==='no password set' ? 503 : why==='wait' ? 429 : 403;

/* the stand: its secret proves it (kept as a hash on its first word, as /api/status does); it hands in its snapshot now and then and takes its commands */
async function pull(b, res, now){ const code=String(b.code||''), sec=String(b.secret||'');
  if(!CTL.codeRe.test(code) || !/^[a-z0-9]{24,64}$/.test(sec)) return reply(res, 400, { ok:false, why:'code' });
  const [kept, rc]=await db(['MGET', 'sec:'+code, 'rc:'+code]), h=hash(sec);
  if(kept==null){ const set=await db(['SET', 'sec:'+code, h, 'NX', 'EX', String(ADMIN.secTtlS)]); if(set!=='OK' && (await db(['GET', 'sec:'+code]))!==h) return reply(res, 403, { ok:false, why:'secret' }); }
  else if(!same(kept, h)) return reply(res, 403, { ok:false, why:'secret' });
  if(b.snap){ const s=ctlSnap(b.snap, now); await db(['SET', 'rs:'+code, JSON.stringify(s), 'EX', String(CTL.ttlS)]);
    if(s.lic) await db(['SET', 'rl:'+s.lic, code, 'EX', String(CTL.ttlS)]);
    if(kept!=null) await db(['EXPIRE', 'sec:'+code, String(ADMIN.secTtlS)]); }
  const doc=parse(rc), done=Math.max(0, +b.done||0);
  return reply(res, 200, { ok:true, now, watch:!!(doc && doc.watch>now), cmds:(doc && Array.isArray(doc.cmds) ? doc.cmds : []).filter(c=>c && c.n>done) }); }
/* the phone: the stand's control key (its hash sits in the snapshot), or the founder's password */
async function phone(op, b, res, now){ const code=String(b.code||''); if(!CTL.codeRe.test(code)) return reply(res, 400, { ok:false, why:'code' });
  const [rs, rc]=await db(['MGET', 'rs:'+code, 'rc:'+code]), snap=parse(rs), doc=parse(rc);
  if(b.pass!=null){ const why=await adminWhy(b.pass); if(why) return reply(res, adminCode(why), { ok:false, why }); }
  else { const key=String(b.key||''); if(!CTL.keyRe.test(key)) return reply(res, 400, { ok:false, why:'key' });
    if(!snap) return reply(res, 404, { ok:false, why:'unknown' });
    if(!snap.ctl || !same(snap.ctl, hash(key))) return reply(res, 403, { ok:false, why:'key' }); }
  const watch=now+CTL.watchS*1000;
  if(op==='get'){ if(b.watch && (!doc || !(doc.watch>now+(CTL.watchS-60)*1000))) await db(['SET', 'rc:'+code, JSON.stringify({ seq:0, cmds:[], ...(doc||{}), watch }), 'EX', String(CTL.ttlS)]);
    return reply(res, 200, { ok:true, now, snap:ctlPublic(snap), seq: doc ? doc.seq||0 : 0 }); }
  if(op==='cmd'){ const c=ctlCmd(b.k, b.v); if(!c) return reply(res, 400, { ok:false, why:'cmd' });
    const next=ctlPush(doc, c, snap ? snap.done : 0, now); next.watch=Math.max(next.watch||0, watch);
    await db(['SET', 'rc:'+code, JSON.stringify(next), 'EX', String(CTL.ttlS)]); return reply(res, 200, { ok:true, now, n:next.seq }); }
  return reply(res, 400, { ok:false, why:'op' }); }
/* the founder's keys page: each licence key's stand (the last one that reported it), its name, mode and last word */
async function stands(b, res, now){ const why=await adminWhy(b.pass); if(why) return reply(res, adminCode(why), { ok:false, why });
  const keys=((await db(['SMEMBERS', 'lic:all']))||[]).filter(k=>LIC_KEY.test(k)).slice(0, ADMIN.maxKeys);
  const codes=keys.length ? await db(['MGET', ...keys.map(k=>'rl:'+k)]) : [], pairs=keys.map((k, i)=>[k, codes[i]]).filter(p=>p[1] && CTL.codeRe.test(p[1]));
  const snaps=pairs.length ? await db(['MGET', ...pairs.map(p=>'rs:'+p[1])]) : [];
  return reply(res, 200, { ok:true, now, stands:pairs.map((p, i)=>{ const s=parse(snaps[i]); return { key:p[0], code:p[1], name:s ? s.name : '', at:s ? s.at : 0, mode:s ? s.mode : '' }; }) }); }

export default async function handler(req, res){
  if(env('HANDSONG_APP')!=='space'){ res.statusCode=404; return res.end('Not found'); }   // the other apps' projects: nothing here
  if(!DB_URL() || !DB_TOKEN()) return reply(res, 503, { ok:false, why:'storage not set up' });
  if(req.method!=='POST') return reply(res, 405, { ok:false, why:'post' });
  try{ const b=await body(req), op=String(b.op||''), now=Date.now();
    if(op==='pull') return await pull(b, res, now);
    if(op==='get' || op==='cmd') return await phone(op, b, res, now);
    if(op==='stands') return await stands(b, res, now);
    return reply(res, 400, { ok:false, why:'op' }); }
  catch(e){ return reply(res, 500, { ok:false, why:'server' }); } }
