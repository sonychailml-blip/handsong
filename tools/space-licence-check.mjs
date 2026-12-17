/* SPACE-31 — the check of api/licence.mjs without a network: Redis REST calls go to an in-memory stand-in, requests are made-up objects, the
   signing key is the TEST key (tools/space-licence/test-key.json). Another app's project → 404; not set up → 503; the admin page: no password /
   a wrong one refused, too many wrong ones wait, a key made; the stand: an unknown key, a good first start (its ticket proved with the public half
   and judged by the stand's own law), the same computer again, a second computer refused («busy»), a play counted, freeing too soon refused,
   freeing after a month, a revoked key, an ended key; the list shows it all; a key deleted only once switched off (SPACE-34). CONTROL: a ticket with a changed payload fails the signature.
   Run: node tools/space-licence-check.mjs → a verdict line. */
import { pathToFileURL, fileURLToPath } from 'node:url';
import path from 'node:path';
import { readFileSync } from 'node:fs';
import { Readable } from 'node:stream';
import { createPublicKey, verify } from 'node:crypto';

const ROOT=path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const TK=JSON.parse(readFileSync(path.join(ROOT, 'tools/space-licence/test-key.json'), 'utf8'));
const M=await import(pathToFileURL(path.join(ROOT, 'api/licence.mjs')).href);
const Lp=await import(pathToFileURL(path.join(ROOT, 'apps/space/pure/licence.js')).href);
const store=new Map(); let now=1.8e12, calls=0;
Date.now=()=>now;
globalThis.fetch=async (url, o)=>{ calls++; const c=JSON.parse(o.body), k=c[1], live=x=>x && (x.exp==null || x.exp>now);
  const get=key=>{ const x=store.get(key); return live(x) ? x.v : null; }; let result=null;
  if(c[0]==='SET'){ const nx=c.includes('NX'); if(nx && get(k)!=null) result=null; else { store.set(k, { v:c[2], exp:null }); result='OK'; } }
  else if(c[0]==='GET') result=get(k);
  else if(c[0]==='INCR' || c[0]==='DECR'){ const v=(+get(k)||0)+(c[0]==='INCR' ? 1 : -1), x=store.get(k); store.set(k, { v:String(v), exp: live(x) ? x.exp : null }); result=v; }
  else if(c[0]==='EXPIRE'){ const x=store.get(k); if(live(x)){ x.exp=now+(+c[2])*1000; result=1; } else result=0; }
  else if(c[0]==='SADD'){ const x=new Set(JSON.parse(get(k)||'[]')); c.slice(2).forEach(v=>x.add(v)); store.set(k, { v:JSON.stringify([...x]), exp:null }); result=1; }
  else if(c[0]==='SMEMBERS') result=JSON.parse(get(k)||'[]');
  else if(c[0]==='SREM'){ const x=new Set(JSON.parse(get(k)||'[]')); c.slice(2).forEach(v=>x.delete(v)); store.set(k, { v:JSON.stringify([...x]), exp:null }); result=1; }
  else if(c[0]==='DEL'){ result=c.slice(1).filter(x=>store.delete(x)).length; }
  else if(c[0]==='MGET') result=c.slice(1).map(get);
  else throw new Error('unexpected command '+c[0]);
  return new Response(JSON.stringify({ result }), { status:200 }); };
function call(body){ return new Promise(res=>{ const q=Readable.from([JSON.stringify(body)]); Object.assign(q, { method:'POST', url:'/api/licence', headers:{} });
  const r={ statusCode:200, headers:{}, setHeader(k,v){ this.headers[k]=v; }, end(b){ let j=null; try{ j=JSON.parse(b); }catch(e){} res({ code:this.statusCode, body:j }); } };
  M.default(q, r); }); }
const pub=createPublicKey({ key:TK.pub, format:'jwk' });
const proved=t=>{ const sp=Lp.ticketSplit(t); return sp && verify('sha256', Buffer.from(sp.body), { key:pub, dsaEncoding:'ieee-p1363' }, Buffer.from(sp.sig)) ? sp.p : null; };
const bad=[]; let n=0; const ok=(what, c)=>{ n++; if(!c) bad.push(what); };
const D1='a'.repeat(20), D2='b'.repeat(20), PASS='right-password-for-the-check';
try{
  { const same=JSON.stringify({ ...M.LIC, devRe:String(M.LIC.devRe) })===JSON.stringify({ ...Lp.LIC, devRe:String(Lp.LIC.devRe) }) && JSON.stringify(M.LIC_KINDS)===JSON.stringify(Lp.LIC_KINDS);
    const keys=['  abcd efgh jkmn', 'ABCD-EFGH-JKMO', 'zzzz-2222-9999', '', 'ABCDEFGHJKMN'], p={ v:1, k:'ABCD-EFGH-JKMN', d:'x'.repeat(20), n:'Пиксель «AI»', t:'year', iat:1, exp:2, end:3, hrs:720 };
    ok('the server\'s copy of the laws = the stand\'s (constants, kinds, key form, payload text, ticket)', same && keys.every(k=>M.keyNorm(k)===Lp.keyNorm(k)) && M.payloadText(p)===Lp.payloadText(p)
      && JSON.stringify(M.ticketPayload({ key:'ABCD-EFGH-JKMN', who:'F', kind:'pilot', end:5e12 }, 'y'.repeat(20), 1e12))===JSON.stringify(Lp.ticketPayload({ key:'ABCD-EFGH-JKMN', who:'F', kind:'pilot', end:5e12 }, 'y'.repeat(20), 1e12))); }
  process.env.HANDSONG_APP='night'; let r=await call({ op:'list' }); ok('another app: 404 '+r.code, r.code===404);
  process.env.HANDSONG_APP='space'; r=await call({ op:'list' }); ok('not set up: 503 '+r.code, r.code===503);
  process.env.KV_REST_API_URL='https://db.invalid'; process.env.KV_REST_API_TOKEN='t'; process.env.SPACE_TICKET_KEY=JSON.stringify(TK.priv);
  r=await call({ op:'list', pass:'x' }); ok('no admin password set: 503 '+JSON.stringify(r.body), r.code===503 && r.body.why==='no password set');
  process.env.SPACE_ADMIN_PASSWORD=PASS;
  r=await call({ op:'list', pass:'wrong' }); ok('a wrong password: 403', r.code===403);
  r=await call({ op:'create', pass:PASS, who:'Pixel <AI>', kind:'pilot', note:'first' }); const key=r.body && r.body.key && r.body.key.key;
  ok('a key made: '+JSON.stringify(r.body && r.body.key), r.code===200 && Lp.keyOk(key) && r.body.key.days===30 && r.body.key.devs===1 && r.body.key.who==='Pixel AI' && r.body.key.state==='new');
  r=await call({ op:'create', pass:PASS, kind:'gold' }); ok('an unknown kind: 400', r.code===400);
  r=await call({ op:'activate', key:'ZZZZ-ZZZZ-ZZZZ', dev:D1 }); ok('an unknown key: 404 unknown', r.code===404 && r.body.why==='unknown');
  /* SPACE-42: the stand's look before a real play — 'play' from a throw-away device number: «device» for a key that exists and is on, and
     nothing written (the seat and the days start only with 'activate'); CONTROL: 'activate' does write */
  { const before=store.get('lic:'+key).v; r=await call({ op:'play', key, dev:'q'.repeat(20), n:0, min:0 });
    ok('a look: 409 device, the record untouched', r.code===409 && r.body.why==='device' && store.get('lic:'+key).v===before && JSON.parse(before).first===null);
    r=await call({ op:'play', key:'ZZZZ-ZZZZ-ZZZZ', dev:'q'.repeat(20), n:0, min:0 }); ok('a look at an unknown key: 404 unknown', r.code===404 && r.body.why==='unknown'); }
  r=await call({ op:'activate', key:key.toLowerCase().replace(/-/g, ' '), dev:D1, os:'Windows', open:true }); const p=r.body && r.body.ticket && proved(r.body.ticket);
  ok('the first start: a ticket proved with the public half: '+JSON.stringify(p), r.code===200 && p && p.k===key && p.d===D1 && p.n==='Pixel AI' && p.t==='pilot' && p.end===now+30*864e5 && p.exp===p.end);
  ok('the stand\'s own law accepts it', p && Lp.ticketJudge(p, { now, dev:D1 })==='');
  ok('… but not on another computer', p && Lp.ticketJudge(p, { now, dev:D2 })==='device');
  const sp=Lp.ticketSplit(r.body.ticket), forged=Lp.payloadText({ ...sp.p, end:sp.p.end+365*864e5, exp:sp.p.exp+365*864e5 })+'.'+r.body.ticket.split('.')[1];
  ok('CONTROL: a changed payload fails the signature', proved(forged)===null);
  now+=3600e3; r=await call({ op:'activate', key, dev:D1 }); ok('the same computer again: '+r.code, r.code===200 && proved(r.body.ticket).iat===now);
  r=await call({ op:'activate', key, dev:D2 }); ok('a second computer: 409 busy', r.code===409 && r.body.why==='busy');
  r=await call({ op:'play', key, dev:D1, n:2, min:7.25 }); ok('plays counted', r.code===200);
  r=await call({ op:'play', key, dev:D2, min:3 }); ok('a play from an unbound computer refused', r.code===409);
  r=await call({ op:'release', key, dev:D1 }); ok('freeing: '+r.code, r.code===200);
  r=await call({ op:'activate', key, dev:D2, os:'macOS' }); ok('the new computer takes the key', r.code===200);
  r=await call({ op:'revoke', pass:PASS, key }); r=await call({ op:'activate', key, dev:D2 }); ok('a revoked key: 403 revoked', r.code===403 && r.body.why==='revoked');
  r=await call({ op:'play', key, dev:'q'.repeat(20), n:0, min:0 }); ok('a look at a revoked key: 403 revoked (SPACE-42)', r.code===403 && r.body.why==='revoked');
  r=await call({ op:'restore', pass:PASS, key }); r=await call({ op:'activate', key, dev:D2 }); ok('restored: works', r.code===200);
  r=await call({ op:'release', key, dev:D2 }); ok('freeing again within a month: 429 soon', r.code===429 && r.body.why==='soon');
  now+=31*864e5; r=await call({ op:'release', key, dev:D2 }); ok('a month on: freed', r.code===200);
  r=await call({ op:'create', pass:PASS, who:'Demo firm', kind:'demo' }); const dk=r.body.key.key;
  for(const d of ['c','d','e']) await call({ op:'activate', key:dk, dev:d.repeat(18), open:true });
  r=await call({ op:'activate', key:dk, dev:'f'.repeat(18) }); ok('a demo key: three computers, the fourth busy', r.code===409);
  now+=15*864e5; r=await call({ op:'activate', key:dk, dev:'c'.repeat(18) }); ok('a demo key after 14 days: 403 ended', r.code===403 && r.body.why==='ended');
  r=await call({ op:'extend', pass:PASS, key:dk, days:30 }); r=await call({ op:'activate', key:dk, dev:'c'.repeat(18) }); ok('extended: works again', r.code===200);
  r=await call({ op:'list', pass:PASS }); const L=r.body && r.body.keys, pk=L && L.find(k=>k.key===key), dkv=L && L.find(k=>k.key===dk);
  ok('the list: '+JSON.stringify(pk), r.code===200 && L.length===2 && pk.plays===2 && pk.min===7.3 && pk.opens===1 && pk.dev.length===0 && pk.state==='ended' && dkv.dev.length===3 && dkv.opens===3);
  ok('the list holds no full device number', !JSON.stringify(L).includes(D1));
  /* SPACE-34: delete — refused while the key works (CONTROL), then gone from the list and from the stands */
  r=await call({ op:'delete', pass:PASS, key:dk }); ok('CONTROL: a working key is not deleted: 409', r.code===409 && r.body.why==='not off');
  r=await call({ op:'list', pass:PASS }); ok('… and stays in the list', r.body.keys.some(k=>k.key===dk));
  await call({ op:'revoke', pass:PASS, key:dk }); r=await call({ op:'delete', pass:PASS, key:dk }); ok('a switched-off key deleted: '+r.code, r.code===200 && r.body.gone===dk);
  r=await call({ op:'list', pass:PASS }); ok('… gone from the list, the other kept', !r.body.keys.some(k=>k.key===dk) && r.body.keys.some(k=>k.key===key) && !store.has('lic:'+dk));
  r=await call({ op:'activate', key:dk, dev:'c'.repeat(18) }); ok('… its stand hears «unknown»', r.code===404 && r.body.why==='unknown');
  r=await call({ op:'delete', pass:'wrong', key }); ok('delete needs the password', r.code===403);
  for(let i=0;i<25;i++) await call({ op:'list', pass:'guess'+i });
  r=await call({ op:'list', pass:PASS }); ok('after many wrong passwords even the right one waits: 429', r.code===429);
  const kept=[...store.entries()].filter(([k])=>k.startsWith('lic:')).map(([,v])=>v.v).join();
  ok('CONTROL: nothing but the listed fields kept', !/picture|address|ip|\bua\b/i.test(kept));
}catch(e){ bad.push('threw: '+(e && e.stack || e)); }
console.log(bad.length ? `[space-licence] NOT A PASS — ${bad.length} of ${n} failed:\n  `+bad.join('\n  ') : `[space-licence] PASS — ${n} checks (${calls} storage calls)`);
process.exit(bad.length ? 1 : 0);
