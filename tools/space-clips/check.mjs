/* SPACE-29 — the clip storage's own check (no port opened, no network): the handler of server.mjs is fed made-up requests in a temporary folder.
   An upload without the key is refused, with it kept; the ping answers the days; the page shows the clip (English and Russian); the file plays
   by ranges; an unknown id «on its way», a swept one «no longer here»; a path trick refused; too large refused.
   Run: node tools/space-clips/check.mjs → a verdict line. */
import { PassThrough, Readable } from 'node:stream';
import { mkdtemp, rm, utimes, readdir } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const dir=await mkdtemp(path.join(os.tmpdir(), 'hs-clips-'));
Object.assign(process.env, { CLIPS_TEST:'1', CLIPS_KEY:'k'.repeat(24), CLIPS_DIR:dir, DAYS:'3', MAX_MB:'1' });
const S=await import(pathToFileURL(path.join(path.dirname(new URL(import.meta.url).pathname.replace(/^\/(\w:)/,'$1')), 'server.mjs')).href);
function call(method, url, headers={}, body=null){ return new Promise(res=>{
  const q=Readable.from(body ? [body] : []); Object.assign(q, { method, url, headers });
  const s=new PassThrough(), chunks=[]; let code=0, head={};
  s.writeHead=(c, h={})=>{ code=c; head=h; return s; }; s.on('data', c=>chunks.push(c));
  const end=s.end.bind(s); s.end=(b)=>{ if(b!=null && b!=='') s.write(typeof b==='string' ? Buffer.from(b) : b); end(); };
  s.on('finish', ()=>res({ code, head, body:Buffer.concat(chunks) }));
  S.handler(q, s); }); }
const bad=[]; let n=0; const ok=(what, c)=>{ n++; if(!c) bad.push(what); };
const KEY={ authorization:'Bearer '+'k'.repeat(24) }, ID='abcdefgh2345', clip=Buffer.alloc(4096, 7);
try{
  let r=await call('PUT', `/clips/${ID}.mp4`, { 'content-length':String(clip.length) }, clip); ok('no key: refused '+r.code, r.code===401);
  r=await call('PUT', `/clips/${ID}.mp4`, { ...KEY, 'content-length':String(clip.length) }, clip); ok('with the key: kept '+r.code, r.code===201 && JSON.parse(r.body).page==='/v/'+ID);
  r=await call('GET', '/ping', KEY); ok('ping: '+r.body, r.code===200 && JSON.parse(r.body).days===3);
  r=await call('GET', '/ping'); ok('ping without the key '+r.code, r.code===401);
  r=await call('GET', '/v/'+ID, { 'accept-language':'ru-RU,ru;q=0.9' }); ok('the page (ru)', r.code===200 && /Ваш ролик/.test(r.body) && /<video src="\/clips\/abcdefgh2345\.mp4"/.test(r.body) && !/refresh/.test(r.body));
  r=await call('GET', '/v/'+ID, { 'accept-language':'en' }); ok('the page (en)', r.code===200 && /Your clip/.test(r.body) && /default-src 'none'/.test(r.head['Content-Security-Policy']));
  r=await call('GET', `/clips/${ID}.mp4`, { range:'bytes=100-199' }); ok('a range: '+r.code+' '+r.head['Content-Range'], r.code===206 && r.body.length===100 && r.head['Content-Range']==='bytes 100-199/4096');
  r=await call('GET', `/clips/${ID}.mp4`); ok('the whole file', r.code===200 && r.body.length===4096 && r.head['Access-Control-Allow-Origin']==='*');
  r=await call('GET', '/v/zzzzzzzzzzzz'); ok('not there yet: on its way, refreshing', r.code===404 && /refresh/.test(r.body));
  r=await call('PUT', '/clips/..%2Fx.mp4', KEY, clip); ok('a path trick refused '+r.code, r.code===404);
  r=await call('PUT', '/clips/bigbigbigbig.mp4', { ...KEY, 'content-length':String(2*1048576) }, Buffer.alloc(16)); ok('too large refused '+r.code, r.code===413);
  r=await call('OPTIONS', `/clips/${ID}.mp4`); ok('the preflight', r.code===204 && /PUT/.test(r.head['Access-Control-Allow-Methods']) && /Authorization/.test(r.head['Access-Control-Allow-Headers']));
  const old=(Date.now()-4*864e5)/1000; await utimes(path.join(dir, ID+'.mp4'), old, old); await S.sweep();
  r=await call('GET', '/v/'+ID); const left=await readdir(dir);
  ok('swept after DAYS: «no longer here» '+r.code+' '+left.join(), r.code===410 && !/refresh/.test(r.body) && !left.includes(ID+'.mp4') && left.includes(ID+'.gone'));
  r=await call('GET', '/v/'+ID+'x'); ok('CONTROL: another unknown id still reads «on its way»', r.code===404);
} finally{ await rm(dir, { recursive:true, force:true }); }
console.log(bad.length ? `[space-clips] NOT A PASS — ${n} checks, ${bad.length} failed:\n  `+bad.join('\n  ') : `[space-clips] PASS — ${n} checks`);
process.exit(bad.length ? 1 : 0);
