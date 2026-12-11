/* SPACE-31 — THE STANDS' LICENCE KEYS (the founder, 2026-12-11: «one stand, one computer, one key»; personal links to see who really looked).
   A Vercel function on the Space project only: every other project (HANDSONG_APP ≠ space) answers 404. One POST address, by `op`:
   - the stand: 'activate' {key, dev, os} → a signed ticket (apps/space/pure/licence.js); 'play' {key, dev, min} → a play with a hand happened;
     'release' {key, dev} → this computer lets the key go (once in LIC.moveDays for a one-computer key).
   - the admin page (the founder's password, env SPACE_ADMIN_PASSWORD): 'list', 'create', 'revoke', 'restore', 'unbind', 'extend'.
   Storage: Upstash Redis over REST (the integration's KV_REST_API_URL / KV_REST_API_TOKEN). The signing key: env SPACE_TICKET_KEY (a private JWK;
   its public half is apps/space/pure/lickey.js). Kept per key: who, kind, days, computers (a random number each + its system word), opens, plays and
   minutes — no picture, no sound, no address (rule #33). */
import { createHash, createPrivateKey, sign, timingSafeEqual, randomInt } from 'node:crypto';
/* the stand's laws, copied here so the function needs nothing outside api/ (apps/space/pure/licence.js is the source; the check
   tools/space-licence-check.mjs proves both agree: the same constants, kinds, key form and payload text) */
export const LIC=Object.freeze({ alpha:'ABCDEFGHJKMNPQRSTUVWXYZ23456789', groups:3, group:4, ticketDays:30, renewH:24, hours:720, clockSlackMin:30,
  devRe:/^[a-z0-9]{16,40}$/, os:Object.freeze(['Windows','macOS','Linux','Android','iOS','ChromeOS','other']), moveDays:30, maxDays:3650, maxDevs:10 });
export const LIC_KINDS=Object.freeze({ demo:Object.freeze({ days:14, devs:3, demo:true }), pilot:Object.freeze({ days:30, devs:1, demo:false }),
  year:Object.freeze({ days:365, devs:1, demo:false }), event:Object.freeze({ days:3, devs:1, demo:false }) });
const KEY_RE=new RegExp(`^[${LIC.alpha}]{${LIC.group}}(-[${LIC.alpha}]{${LIC.group}}){${LIC.groups-1}}$`);
export function keyNorm(s){ const c=String(s||'').toUpperCase().replace(/[^A-Z0-9]/g, ''); if(c.length!==LIC.group*LIC.groups) return '';
  const k=c.match(new RegExp(`.{${LIC.group}}`, 'g')).join('-'); return KEY_RE.test(k) ? k : ''; }
export const keyOk=k=>KEY_RE.test(String(k||''));
export function keyMake(rnd){ let s=''; for(let i=0;i<LIC.group*LIC.groups;i++){ if(i && !(i%LIC.group)) s+='-'; s+=LIC.alpha[Math.floor(rnd()*LIC.alpha.length)%LIC.alpha.length]; } return s; }
export const kindOf=k=>Object.prototype.hasOwnProperty.call(LIC_KINDS, k) ? LIC_KINDS[k] : null;
export function ticketPayload(rec, dev, now){ const exp=Math.min(rec.end, now+LIC.ticketDays*864e5);
  return { v:1, k:rec.key, d:dev, n:String(rec.who||'').slice(0, 40), t:rec.kind, iat:now, exp, end:rec.end, hrs:LIC.hours }; }
export const payloadText=p=>Buffer.from(JSON.stringify(p), 'utf8').toString('base64url');
const b64uOf=b=>Buffer.from(b).toString('base64url');

export const ADMIN=Object.freeze({ badMax:20, badWinS:600, keyBadMax:120, keyBadWinS:600, maxBody:4096, whoMax:60, noteMax:200, maxKeys:2000 });
const env=k=>process.env[k]||'';
const DB_URL=()=>env('KV_REST_API_URL')||env('UPSTASH_REDIS_REST_URL'), DB_TOKEN=()=>env('KV_REST_API_TOKEN')||env('UPSTASH_REDIS_REST_TOKEN');
async function db(cmd){ const r=await fetch(DB_URL(), { method:'POST', headers:{ Authorization:'Bearer '+DB_TOKEN(), 'Content-Type':'application/json' }, body:JSON.stringify(cmd) });
  const j=await r.json().catch(()=>({})); if(!r.ok || j.error) throw new Error('storage: '+(j.error||r.status)); return j.result; }
const reply=(res, code, obj)=>{ res.statusCode=code; res.setHeader('Content-Type', 'application/json'); res.setHeader('Cache-Control', 'no-store'); res.end(JSON.stringify(obj)); };
async function body(req){ if(req.body && typeof req.body==='object') return req.body; let raw='';
  for await (const c of req){ raw+=c; if(raw.length>ADMIN.maxBody) throw new Error('too large'); } return JSON.parse(raw||'{}'); }
const clean=(s, n)=>String(s||'').replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, n);
const getRec=async k=>{ const s=await db(['GET', 'lic:'+k]); return s ? JSON.parse(s) : null; };
const putRec=r=>db(['SET', 'lic:'+r.key, JSON.stringify(r)]);
/* a counter in a time window: true while under its limit */
async function under(name, max, winS){ const n=await db(['INCR', name]); if(n===1) await db(['EXPIRE', name, String(winS)]); return n<=max; }
/* the ticket: the payload text signed with the server's private key (ECDSA P-256, SHA-256, raw r||s as the browser's WebCrypto reads it) */
let KEY=null;
function ticketOf(rec, dev, now){ if(!KEY) KEY=createPrivateKey({ key:JSON.parse(env('SPACE_TICKET_KEY')), format:'jwk' });
  const body=payloadText(ticketPayload(rec, dev, now)); return body+'.'+b64uOf(sign('sha256', Buffer.from(body), { key:KEY, dsaEncoding:'ieee-p1363' })); }
/* what the admin page sees of a key */
const view=(r, now)=>({ key:r.key, who:r.who, note:r.note, kind:r.kind, days:r.days, devs:r.devs, made:r.made, first:r.first, end:r.end, off:!!r.off,
  dev:Object.entries(r.dev||{}).map(([id, d])=>({ id:id.slice(0, 6), at:d.at, last:d.last, os:d.os })), moved:r.moved||0, opens:r.opens||0, lastOpen:r.lastOpen||0,
  plays:r.plays||0, min:Math.round((r.min||0)*10)/10, lastPlay:r.lastPlay||0, state: r.off ? 'off' : !r.first ? 'new' : now>r.end ? 'ended' : 'on' });

async function stand(op, b, res, now){ const key=keyNorm(b.key), dev=String(b.dev||'');
  if(!key || !LIC.devRe.test(dev)) return reply(res, 400, { ok:false, why:'form' });
  if(!(await under('licbad', ADMIN.keyBadMax, ADMIN.keyBadWinS))) return reply(res, 429, { ok:false, why:'busy-server' });
  const r=await getRec(key); if(!r) return reply(res, 404, { ok:false, why:'unknown' });
  await db(['DECR', 'licbad']);   // a known key does not count against the guessing limit
  if(r.off) return reply(res, 403, { ok:false, why:'revoked' });
  r.dev=r.dev||{}; const known=Object.prototype.hasOwnProperty.call(r.dev, dev);
  if(op==='activate'){
    if(!r.first){ r.first=now; r.end=now+r.days*864e5; }
    if(now>r.end) return reply(res, 403, { ok:false, why:'ended', end:r.end });
    if(!known && Object.keys(r.dev).length>=r.devs) return reply(res, 409, { ok:false, why:'busy' });
    const os=LIC.os.includes(b.os) ? b.os : 'other'; r.dev[dev]={ at: known ? r.dev[dev].at : now, last:now, os };
    if(b.open){ r.opens=(r.opens||0)+1; r.lastOpen=now; }
    await putRec(r); return reply(res, 200, { ok:true, ticket:ticketOf(r, dev, now) }); }
  if(!known) return reply(res, 409, { ok:false, why:'device' });
  if(op==='play'){ const m=Math.max(0, Math.min(600, +b.min||0)), n=Math.max(1, Math.min(50, Math.round(+b.n||1))); r.plays=(r.plays||0)+n; r.min=(r.min||0)+m; r.lastPlay=now; r.dev[dev].last=now; await putRec(r); return reply(res, 200, { ok:true }); }
  if(op==='release'){ if(r.devs===1 && r.moved && now-r.moved<LIC.moveDays*864e5) return reply(res, 429, { ok:false, why:'soon', next:r.moved+LIC.moveDays*864e5 });
    delete r.dev[dev]; r.moved=now; await putRec(r); return reply(res, 200, { ok:true }); }
  return reply(res, 400, { ok:false, why:'op' }); }

async function admin(op, b, res, now){ const pass=env('SPACE_ADMIN_PASSWORD'); if(!pass) return reply(res, 503, { ok:false, why:'no password set' });
  if(!(await under('admbad', ADMIN.badMax, ADMIN.badWinS))) return reply(res, 429, { ok:false, why:'wait' });
  const h=s=>createHash('sha256').update(String(s)).digest();
  if(!timingSafeEqual(h(b.pass), h(pass))) return reply(res, 403, { ok:false, why:'password' });
  await db(['DECR', 'admbad']);   // a right password does not count
  if(op==='list'){ const keys=(await db(['SMEMBERS', 'lic:all'])||[]).filter(keyOk).slice(0, ADMIN.maxKeys);
    const got=keys.length ? await db(['MGET', ...keys.map(k=>'lic:'+k)]) : [];
    return reply(res, 200, { ok:true, now, keys:got.filter(Boolean).map(s=>view(JSON.parse(s), now)).sort((a, z)=>z.made-a.made) }); }
  if(op==='create'){ const K=kindOf(b.kind); if(!K) return reply(res, 400, { ok:false, why:'kind' });
    const days=Math.round(+b.days||K.days), devs=Math.round(+b.devs||K.devs);
    if(!(days>=1 && days<=LIC.maxDays) || !(devs>=1 && devs<=LIC.maxDevs)) return reply(res, 400, { ok:false, why:'numbers' });
    let key=''; for(let i=0;i<8 && !key;i++){ const k=keyMake(()=>randomInt(1e9)/1e9); if((await db(['SET', 'lic:'+k, '{}', 'NX']))==='OK') key=k; }
    if(!key) return reply(res, 500, { ok:false, why:'no key' });
    const r={ key, who:clean(b.who, ADMIN.whoMax), note:clean(b.note, ADMIN.noteMax), kind:b.kind, days, devs, made:now, first:null, end:null, off:false, dev:{} };
    await putRec(r); await db(['SADD', 'lic:all', key]); return reply(res, 200, { ok:true, key:view(r, now) }); }
  const r=await getRec(keyNorm(b.key)); if(!r) return reply(res, 404, { ok:false, why:'unknown' });
  /* SPACE-34: delete — only a key switched off first; its record, its place in the list and its stand link go; the stand then reads «unknown» */
  if(op==='delete'){ if(!r.off) return reply(res, 409, { ok:false, why:'not off' });
    await db(['DEL', 'lic:'+r.key, 'rl:'+r.key]); await db(['SREM', 'lic:all', r.key]); return reply(res, 200, { ok:true, gone:r.key }); }
  if(op==='revoke') r.off=true;
  else if(op==='restore') r.off=false;
  else if(op==='unbind'){ r.dev={}; r.moved=0; }
  else if(op==='extend'){ const d=Math.round(+b.days||0); if(!(d>=1 && d<=LIC.maxDays)) return reply(res, 400, { ok:false, why:'numbers' });
    r.days+=d; if(r.end) r.end=Math.max(r.end, now)+d*864e5; }
  else return reply(res, 400, { ok:false, why:'op' });
  await putRec(r); return reply(res, 200, { ok:true, key:view(r, now) }); }

export default async function handler(req, res){
  if(env('HANDSONG_APP')!=='space'){ res.statusCode=404; return res.end('Not found'); }   // the other apps' projects: nothing here
  if(req.method!=='POST'){ res.setHeader('Allow', 'POST'); return reply(res, 405, { ok:false }); }
  if(!DB_URL() || !DB_TOKEN() || !env('SPACE_TICKET_KEY')) return reply(res, 503, { ok:false, why:'not set up' });
  try{ const b=await body(req), op=String(b.op||''), now=Date.now();
    if(['activate', 'play', 'release'].includes(op)) return await stand(op, b, res, now);
    if(['list', 'create', 'revoke', 'restore', 'unbind', 'extend', 'delete'].includes(op)) return await admin(op, b, res, now);
    return reply(res, 400, { ok:false, why:'op' });
  }catch(e){ return reply(res, 500, { ok:false, why:String(e && e.message || e).slice(0, 80) }); }
}
