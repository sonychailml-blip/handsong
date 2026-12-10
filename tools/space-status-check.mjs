/* SPACE-30 — the check of api/status.mjs without a network: the Redis REST calls go to an in-memory stand-in, requests are made-up objects.
   Another app's project answers 404; no storage set → 503; a first post keeps its secret, a wrong secret is refused, a second post within a
   minute is «too often»; only numbers, booleans, a cleaned name and known attention words are kept; the status page reads them by code.
   CONTROL: a field nobody listed (a picture, a word typed) never reaches the store. Run: node tools/space-status-check.mjs → a verdict line. */
import { pathToFileURL, fileURLToPath } from 'node:url';
import path from 'node:path';
import { Readable } from 'node:stream';

const ROOT=path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const M=await import(pathToFileURL(path.join(ROOT, 'api/status.mjs')).href);
const store=new Map(); let now=1e12, calls=0;
const realNow=Date.now; Date.now=()=>now;
globalThis.fetch=async (url, o)=>{ calls++; const c=JSON.parse(o.body), k=c[1], live=x=>x && (x.exp==null || x.exp>now);
  let result=null; const get=key=>{ const x=store.get(key); return live(x) ? x.v : null; };
  if(c[0]==='SET'){ const nx=c.includes('NX'), ex=c.indexOf('EX'); if(nx && get(k)!=null) result=null; else { store.set(k, { v:c[2], exp: ex>0 ? now+(+c[ex+1])*1000 : null }); result='OK'; } }
  else if(c[0]==='GET') result=get(k);
  else if(c[0]==='EXPIRE'){ const x=store.get(k); if(live(x)){ x.exp=now+(+c[2])*1000; result=1; } else result=0; }
  else if(c[0]==='MGET') result=c.slice(1).map(get);
  return new Response(JSON.stringify({ result }), { status:200 }); };
function call(method, url, body){ return new Promise(res=>{ const q=Readable.from(body ? [JSON.stringify(body)] : []); Object.assign(q, { method, url, headers:{} });
  const r={ statusCode:200, headers:{}, setHeader(k,v){ this.headers[k]=v; }, end(b){ let j=null; try{ j=JSON.parse(b); }catch(e){} res({ code:this.statusCode, body:j, raw:b }); } };
  M.default(q, r); }); }
const bad=[]; let n=0; const ok=(what, c)=>{ n++; if(!c) bad.push(what); };
const S={ code:'ABCD-EF23', secret:'s'.repeat(32), name:'Hall <A>\u0007', s:{ cam:29.97, light:true, sound:true, bt:false, players:12, playedMin:34.56, upMin:300, ver:'a1b2c3', attention:['dark','bogus'], picture:'data:image/png;base64,xx', typed:'hello' } };
try{
  process.env.HANDSONG_APP='night'; let r=await call('GET', '/api/status?codes=ABCD-EF23'); ok('another app: 404 '+r.code, r.code===404);
  process.env.HANDSONG_APP='space'; r=await call('GET', '/api/status?codes=ABCD-EF23'); ok('no storage: 503 '+r.code, r.code===503);
  process.env.KV_REST_API_URL='https://db.invalid'; process.env.KV_REST_API_TOKEN='t';
  r=await call('POST', '/api/status', S); ok('the first post: '+r.code, r.code===200 && r.body.ok);
  r=await call('POST', '/api/status', S); ok('again within a minute: too often '+r.code, r.code===429);
  now+=61000; r=await call('POST', '/api/status', { ...S, secret:'x'.repeat(32) }); ok('a wrong secret: refused '+r.code, r.code===403);
  r=await call('POST', '/api/status', { ...S, s:{ ...S.s, players:13 } }); ok('the right secret, a minute on: '+r.code, r.code===200);
  r=await call('POST', '/api/status', { ...S, code:'abcd' }); ok('a bad code: 400', r.code===400);
  r=await call('GET', '/api/status?codes=ABCD-EF23,ZZZZ-2222,bad'); const st=r.body && r.body.stands;
  ok('read by code: '+JSON.stringify(st), r.code===200 && st.length===2 && st[0].status.players===13 && st[0].status.cam===30 && st[0].status.playedMin===34.6 && st[1].status===null);
  ok('the name cleaned: '+(st && JSON.stringify(st[0].status.name)), st && st[0].status.name==='Hall A');
  ok('only known attention words', st && st[0].status.attention.join()==='dark');
  const kept=store.get('st:ABCD-EF23').v;
  ok('CONTROL: an unlisted field reached the store', !/picture|typed|hello|data:image/.test(kept));
  ok('the secret kept only as a hash', !String(store.get('sec:ABCD-EF23').v).includes('s'.repeat(32)));
  r=await call('PUT', '/api/status', {}); ok('another method: 405', r.code===405);
} finally{ Date.now=realNow; }
console.log(bad.length ? `[space-status] NOT A PASS — ${n} checks, ${bad.length} failed:\n  `+bad.join('\n  ') : `[space-status] PASS — ${n} checks (${calls} storage calls)`);
process.exit(bad.length ? 1 : 0);
