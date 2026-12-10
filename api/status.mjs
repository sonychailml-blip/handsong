/* SPACE-30 — THE STANDS' REMOTE STATUS (the founder, 2026-12-09: «look after the stands without walking up to them»). A Vercel function on the
   Space project only: every other project (HANDSONG_APP ≠ space) answers 404, exactly as before this file existed.
   POST /api/status  { code, secret, name, s:{…numbers…} } — a stand that opted in (its panel), every 5 minutes. The first post of a code keeps its
                     secret (a hash); later posts must carry it. Only short numbers, booleans and known words are kept, for STATUS.ttl seconds.
   GET  /api/status?codes=AAAA-BBBB,CCCC-DDDD — the status page: the latest post of each code (the code is the reading key).
   Storage: Upstash Redis over its REST API (the Vercel integration's variables KV_REST_API_URL / KV_REST_API_TOKEN, or UPSTASH_REDIS_REST_*).
   No camera picture, no sound, nothing about players but today's counts (rule #33). */
import { createHash } from 'node:crypto';

const STATUS=Object.freeze({ ttl:7*86400, minGapS:60, maxCodes:20, maxBody:4096 });
const CODE=/^[A-Z2-9]{4}-[A-Z2-9]{4}$/, SECRET=/^[a-z0-9]{24,64}$/;
const WORDS=new Set(['camera','audio','update','dark','bt','clips']);   // attention items a stand may report (its health list's ids)
const env=k=>process.env[k]||'';
const DB_URL=()=>env('KV_REST_API_URL')||env('UPSTASH_REDIS_REST_URL'), DB_TOKEN=()=>env('KV_REST_API_TOKEN')||env('UPSTASH_REDIS_REST_TOKEN');
/* one Redis command over REST: ['SET', key, value, …] → its result */
async function db(cmd){ const r=await fetch(DB_URL(), { method:'POST', headers:{ Authorization:'Bearer '+DB_TOKEN(), 'Content-Type':'application/json' }, body:JSON.stringify(cmd) });
  const j=await r.json().catch(()=>({})); if(!r.ok || j.error) throw new Error('storage: '+(j.error||r.status)); return j.result; }
const hash=s=>createHash('sha256').update(String(s)).digest('hex');
const num=(x, lo, hi)=>{ const v=+x; return Number.isFinite(v) ? Math.max(lo, Math.min(hi, Math.round(v*10)/10)) : null; };
/* what is kept of a stand's post: numbers in range, booleans, a short name, known attention words — nothing else */
export function statusClean(b, now=Date.now()){ const s=b && typeof b.s==='object' && b.s ? b.s : {};
  return { name:String(b && b.name || '').replace(/[\u0000-\u001f<>]/g, '').slice(0, 40), at:now,
    cam:num(s.cam, 0, 240), light:typeof s.light==='boolean' ? s.light : null, sound:!!s.sound, bt:!!s.bt, asleep:!!s.asleep, update:!!s.update,
    players:num(s.players, 0, 100000), playedMin:num(s.playedMin, 0, 100000), upMin:num(s.upMin, 0, 1e7), clipsMade:num(s.clipsMade, 0, 100000), clipsFailed:num(s.clipsFailed, 0, 100000),
    ver:String(s.ver||'').replace(/[^a-z0-9.-]/gi, '').slice(0, 16), attention:(Array.isArray(s.attention) ? s.attention : []).filter(w=>WORDS.has(w)).slice(0, 8) }; }
const reply=(res, code, obj)=>{ res.statusCode=code; res.setHeader('Content-Type', 'application/json'); res.setHeader('Cache-Control', 'no-store'); res.end(JSON.stringify(obj)); };
async function body(req){ if(req.body && typeof req.body==='object') return req.body; let raw='';
  for await (const c of req){ raw+=c; if(raw.length>STATUS.maxBody) throw new Error('too large'); } return JSON.parse(raw||'{}'); }
export default async function handler(req, res){
  if(env('HANDSONG_APP')!=='space'){ res.statusCode=404; return res.end('Not found'); }   // the other apps' projects: nothing here
  if(!DB_URL() || !DB_TOKEN()) return reply(res, 503, { ok:false, why:'storage not set up' });
  try{
    if(req.method==='POST'){ const b=await body(req), code=String(b.code||''), sec=String(b.secret||'');
      if(!CODE.test(code) || !SECRET.test(sec)) return reply(res, 400, { ok:false, why:'code' });
      const h=hash(sec), set=await db(['SET', 'sec:'+code, h, 'NX', 'EX', String(STATUS.ttl*8)]);
      if(set!=='OK'){ const kept=await db(['GET', 'sec:'+code]); if(kept!==h) return reply(res, 403, { ok:false, why:'secret' }); await db(['EXPIRE', 'sec:'+code, String(STATUS.ttl*8)]); }
      const gap=await db(['SET', 'gap:'+code, '1', 'NX', 'EX', String(STATUS.minGapS)]); if(gap!=='OK') return reply(res, 429, { ok:false, why:'too often' });
      await db(['SET', 'st:'+code, JSON.stringify(statusClean(b)), 'EX', String(STATUS.ttl)]);
      return reply(res, 200, { ok:true }); }
    if(req.method==='GET'){ const q=new URL(req.url, 'http://x').searchParams.get('codes')||'';
      const codes=[...new Set(q.toUpperCase().split(/[\s,;]+/).filter(c=>CODE.test(c)))].slice(0, STATUS.maxCodes);
      if(!codes.length) return reply(res, 400, { ok:false, why:'codes' });
      const got=await db(['MGET', ...codes.map(c=>'st:'+c)]);
      return reply(res, 200, { ok:true, now:Date.now(), stands:codes.map((c,i)=>({ code:c, status: got && got[i] ? JSON.parse(got[i]) : null })) }); }
    res.setHeader('Allow', 'GET, POST'); return reply(res, 405, { ok:false });
  }catch(e){ return reply(res, 500, { ok:false, why:String(e && e.message || e).slice(0, 80) }); }
}
