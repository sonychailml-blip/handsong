/* SPACE-33 — the check of api/control.mjs without a network: Redis REST calls go to an in-memory stand-in, requests are made-up objects.
   The server's copy of the laws = the stand's (apps/space/pure/control.js) on every case tried; another app's project → 404; not set up → 503;
   a GET → 405. The stand: a bad code refused, its first word keeps its secret, a wrong secret refused (CONTROL), its snapshot stored CLEANED (an
   unknown field, a long name, markup and a forged mode never kept); the phone: an unknown stand, a wrong key refused (CONTROL), the right key sees
   the snapshot without the key's hash or the licence key, watching makes the stand's next ask say so; a command outside the law refused
   (CONTROL), a good one numbered and handed to the stand once, numbering going on after what the stand did, only the last 20 kept; the founder's
   password works where a key does, a wrong one refused; the keys page sees which stand a licence key runs on. The stand's own law skips commands
   it did and stale ones. Run: node tools/space-control-check.mjs → a verdict line. */
import { pathToFileURL, fileURLToPath } from 'node:url';
import path from 'node:path';
import { Readable } from 'node:stream';
import { createHash } from 'node:crypto';

const ROOT=path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const M=await import(pathToFileURL(path.join(ROOT, 'api/control.mjs')).href);
const P=await import(pathToFileURL(path.join(ROOT, 'apps/space/pure/control.js')).href);
const store=new Map(); let now=1.8e12, calls=0;
Date.now=()=>now;
globalThis.fetch=async (url, o)=>{ calls++; const c=JSON.parse(o.body), k=c[1], live=x=>x && (x.exp==null || x.exp>now);
  const get=key=>{ const x=store.get(key); return live(x) ? x.v : null; }; let result=null;
  if(c[0]==='SET'){ const nx=c.includes('NX'), ex=c.indexOf('EX'); if(nx && get(k)!=null) result=null; else { store.set(k, { v:c[2], exp: ex>0 ? now+(+c[ex+1])*1000 : null }); result='OK'; } }
  else if(c[0]==='GET') result=get(k);
  else if(c[0]==='MGET') result=c.slice(1).map(get);
  else if(c[0]==='INCR' || c[0]==='DECR'){ const v=(+get(k)||0)+(c[0]==='INCR' ? 1 : -1), x=store.get(k); store.set(k, { v:String(v), exp: live(x) ? x.exp : null }); result=v; }
  else if(c[0]==='EXPIRE'){ const x=store.get(k); if(live(x)){ x.exp=now+(+c[2])*1000; result=1; } else result=0; }
  else if(c[0]==='SMEMBERS') result=JSON.parse(get(k)||'[]');
  else throw new Error('unexpected command '+c[0]);
  return new Response(JSON.stringify({ result }), { status:200 }); };
function call(body, method='POST'){ return new Promise(res=>{ const q=Readable.from([JSON.stringify(body)]); Object.assign(q, { method, url:'/api/control', headers:{} });
  const r={ statusCode:200, headers:{}, setHeader(k,v){ this.headers[k]=v; }, end(b){ let j=null; try{ j=JSON.parse(b); }catch(e){} res({ code:this.statusCode, body:j }); } };
  M.default(q, r); }); }
const bad=[]; let n=0; const ok=(what, c)=>{ n++; if(!c) bad.push(what); };
const hash=s=>createHash('sha256').update(s).digest('hex');
const CODE='K7QM-3XPA', SEC='s'.repeat(32), KEY='k'.repeat(32), PASS='right-password-for-the-check', LIC='ABCD-EFGH-JKMN';
const SNAP={ name:'Pixel <b>hall</b> with a very long name that goes on and on', done:0, mode:'wait', lang:'ru', hours:{ on:true, from:'09:00', to:'21:00' },
  room:'room.forest', rooms:[['room.forest','Лес'], ['room.rain','Дождь'], ['<x>','bad']], timbre:'lead.tine', timbres:[['lead.tine','Колокольчики']], mood:'soft', moods:[['soft','Мягко']],
  bed:'still', beds:[['off','Выкл'], ['still','Тихая']], eq:'flat', eqs:[['flat','Ровно']], music:0.6, demo:true, lesson:false, short:false, rotate:true, notes:false,
  players:12, playedMin:31.5, cam:29.7, sound:true, update:false, offline:'ready', offP:100, licEnd:now+30*864e5,
  check:{ at:now, items:[{ key:'space.check.cam', ok:'ok', params:{ n:30 } }, { key:'evil', ok:'ok' }] }, ctl:hash(KEY), lic:LIC, secret:'leak', picture:'data:image/png;base64,AAAA' };
try{
  /* the laws: the server's copy = the stand's */
  { const cmds=[['room','room.rain'], ['room','<x>'], ['room',''], ['demo',true], ['demo','yes'], ['music',0.333], ['music',7], ['music','1'], ['hours',{ on:true, from:'08:00', to:'22:30' }], ['hours',{ on:true, from:'8:00', to:'22:00' }],
      ['act','reload'], ['act','rm -rf'], ['eval','x'], ['eq','warm'], ['timbre','a'.repeat(65)], ['atOnce',1], ['atOnce',3], ['atOnce','2']];
    const snaps=[SNAP, {}, null, { mode:'hacked', hours:'x', rooms:'x', music:'loud', check:{ items:[{ key:'space.check.cam', ok:'meh' }] } }];
    const same=JSON.stringify({ ...M.CTL, keyRe:String(M.CTL.keyRe), codeRe:String(M.CTL.codeRe) })===JSON.stringify({ ...P.CTL, keyRe:String(P.CTL.keyRe), codeRe:String(P.CTL.codeRe) })
      && ['CTL_PICKS','CTL_FLAGS','CTL_ACTS','CTL_MODES'].every(x=>JSON.stringify(M[x])===JSON.stringify(P[x]))
      && cmds.every(([k, v])=>JSON.stringify(M.ctlCmd(k, v))===JSON.stringify(P.ctlCmd(k, v)))
      && snaps.every(s=>JSON.stringify(M.ctlSnap(s, now))===JSON.stringify(P.ctlSnap(s, now)) && JSON.stringify(M.ctlPublic(M.ctlSnap(s, now)))===JSON.stringify(P.ctlPublic(P.ctlSnap(s, now))))
      && JSON.stringify(M.ctlPush({ seq:3, cmds:[] }, { k:'demo', v:true }, 5, now))===JSON.stringify(P.ctlPush({ seq:3, cmds:[] }, { k:'demo', v:true }, 5, now));
    ok('the server\'s copy of the laws = the stand\'s (constants, lists, '+cmds.length+' commands, '+snaps.length+' snapshots, numbering)', same);
    const good=cmds.filter(([k, v])=>P.ctlCmd(k, v)).map(([k])=>k).join(',');
    ok('the command law: only clean commands pass ('+good+')', good==='room,demo,music,music,hours,act,eq,atOnce' && P.ctlCmd('music', 7).v===1 && P.ctlCmd('music', 0.333).v===0.33); }
  process.env.HANDSONG_APP='night'; let r=await call({ op:'pull' }); ok('another app: 404 '+r.code, r.code===404);
  process.env.HANDSONG_APP='space'; r=await call({ op:'pull' }); ok('not set up: 503 '+r.code, r.code===503);
  process.env.KV_REST_API_URL='https://db.invalid'; process.env.KV_REST_API_TOKEN='t';
  r=await call({ op:'pull' }, 'GET'); ok('a GET: 405', r.code===405);
  r=await call({ op:'nope' }); ok('an unknown op: 400', r.code===400);
  /* the stand */
  r=await call({ op:'pull', code:'bad', secret:SEC }); ok('a bad code: 400', r.code===400);
  r=await call({ op:'get', code:CODE, key:KEY }); ok('the phone before the stand ever spoke: 404 unknown', r.code===404 && r.body.why==='unknown');
  r=await call({ op:'pull', code:CODE, secret:SEC, done:0, snap:SNAP }); ok('the first word: ok, nothing to do: '+JSON.stringify(r.body), r.code===200 && r.body.ok && r.body.cmds.length===0 && r.body.watch===false);
  ok('its secret kept as a hash', store.get('sec:'+CODE).v===hash(SEC));
  r=await call({ op:'pull', code:CODE, secret:'w'.repeat(32), snap:{ ...SNAP, name:'forged' } }); ok('CONTROL: a wrong secret refused (403) and nothing stored', r.code===403 && JSON.parse(store.get('rs:'+CODE).v).name!=='forged');
  { const s=JSON.parse(store.get('rs:'+CODE).v), want=Object.keys(P.ctlSnap({}, 0)).sort().join(',');
    ok('the stored snapshot holds only the law\'s fields (no secret, no picture): '+Object.keys(s).length+' fields', Object.keys(s).sort().join(',')===want && !('secret' in s) && !('picture' in s));
    ok('… cleaned: name without markup and cut, the bad room and check line dropped: '+JSON.stringify({ name:s.name, rooms:s.rooms.length, check:s.check.items.length }),
      s.name==='Pixel bhall/b with a very long name that' && s.name.length===40 && s.rooms.length===2 && s.check.items.length===1 && s.ctl===hash(KEY) && s.lic===LIC); }
  /* the phone */
  r=await call({ op:'get', code:CODE, key:'x'.repeat(32) }); ok('CONTROL: a wrong control key: 403', r.code===403 && r.body.why==='key');
  r=await call({ op:'get', code:CODE, key:'short' }); ok('a malformed key: 400', r.code===400);
  r=await call({ op:'get', code:CODE, key:KEY, watch:true }); ok('the right key sees the snapshot without the key\'s hash or the licence key', r.code===200 && r.body.snap && r.body.snap.room==='room.forest' && !('ctl' in r.body.snap) && !('lic' in r.body.snap));
  r=await call({ op:'pull', code:CODE, secret:SEC, done:0 }); ok('watching: the stand\'s next ask says so', r.code===200 && r.body.watch===true);
  r=await call({ op:'cmd', code:CODE, key:KEY, k:'eval', v:'alert(1)' }); ok('CONTROL: a command outside the law: 400', r.code===400 && r.body.why==='cmd');
  r=await call({ op:'cmd', code:CODE, key:KEY, k:'room', v:'room.rain' }); ok('a command queued as number 1', r.code===200 && r.body.n===1);
  r=await call({ op:'cmd', code:CODE, key:KEY, k:'music', v:2 }); ok('a second, its value clamped by the law', r.code===200 && r.body.n===2);
  r=await call({ op:'pull', code:CODE, secret:SEC, done:0 }); ok('the stand gets both, in order: '+JSON.stringify(r.body.cmds.map(c=>[c.n, c.k, c.v])), r.body.cmds.length===2 && r.body.cmds[0].k==='room' && r.body.cmds[1].v===1);
  r=await call({ op:'pull', code:CODE, secret:SEC, done:2, snap:{ ...SNAP, done:2 } }); ok('… and not again once done', r.body.cmds.length===0);
  store.delete('rc:'+CODE); r=await call({ op:'cmd', code:CODE, key:KEY, k:'demo', v:false }); ok('the list lost: numbering goes on after what the stand did (3)', r.body.n===3);
  for(let i=0;i<25;i++) await call({ op:'cmd', code:CODE, key:KEY, k:'demo', v:!!(i%2) });
  { const d=JSON.parse(store.get('rc:'+CODE).v); ok('only the last '+P.CTL.keep+' commands kept: '+d.cmds.length+', last n '+d.seq, d.cmds.length===P.CTL.keep && d.seq===28 && d.cmds[0].n===9); }
  /* the stand's own law: done and stale commands skipped */
  { const doc={ cmds:[{ n:5, at:now, k:'demo', v:true }, { n:3, at:now, k:'demo', v:true }, { n:6, at:now-P.CTL.cmdMaxAgeMs-1, k:'demo', v:true }, { n:7, at:now-1000, k:'room', v:'r' }] };
    ok('the stand\'s law: done and stale commands skipped, the rest in order', JSON.stringify(P.ctlDue(doc, 4, now).map(c=>c.n))==='[5,7]'); }
  /* the founder's password */
  r=await call({ op:'get', code:CODE, pass:'x' }); ok('no admin password set: 503', r.code===503);
  process.env.SPACE_ADMIN_PASSWORD=PASS;
  r=await call({ op:'get', code:CODE, pass:'wrong' }); ok('CONTROL: a wrong password: 403', r.code===403 && r.body.why==='password');
  r=await call({ op:'cmd', code:CODE, pass:PASS, k:'act', v:'check' }); ok('the founder\'s password runs the stand too', r.code===200 && r.body.n===29);
  store.set('lic:all', { v:JSON.stringify([LIC, 'ZZZZ-ZZZZ-ZZZZ']), exp:null });
  r=await call({ op:'stands', pass:PASS }); ok('the keys page: which stand a key runs on: '+JSON.stringify(r.body.stands), r.code===200 && r.body.stands.length===1 && r.body.stands[0].key===LIC && r.body.stands[0].code===CODE && r.body.stands[0].mode==='wait');
  r=await call({ op:'stands', pass:'wrong' }); ok('… not without the password', r.code===403);
  /* a week later the snapshot is gone: the phone hears «unknown» */
  now+=8*864e5; r=await call({ op:'get', code:CODE, key:KEY }); ok('a stand quiet for over a week: unknown', r.code===404);
}catch(e){ bad.push('ERROR: '+(e && e.stack || e)); }
for(const b of bad) console.log('  ✗ '+b);
console.log(bad.length ? `[space-control] NOT A PASS — ${bad.length} of ${n} checks failed` : `[space-control] PASS — ${n} checks (${calls} storage calls, no network)`);
process.exit(bad.length ? 1 : 0);
