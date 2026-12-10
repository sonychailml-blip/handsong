/* SPACE-29 — THE CLIP STORAGE for Handsong Space stands, run by the organiser on a computer of their own (Node 18 or newer, no packages).
   A stand sends each player's clip here; the player's phone opens its page from the QR code. Clips are deleted after DAYS days.
     PUT  /clips/<id>.mp4   the stand's upload (Authorization: Bearer <key>)
     GET  /ping             the panel's «Check the connection» (with the key) → { ok, days }
     GET  /v/<id>           the clip's page for the phone (no key: the id is the secret, 12 random letters)
     GET  /clips/<id>.mp4   the clip itself (ranges, so phones can play and seek)
   Settings (environment): CLIPS_KEY (required, 16+ characters), PORT (8787), CLIPS_DIR (./clips), DAYS (14), MAX_MB (300), ALLOW_ORIGIN (* —
   or the stand's own address, e.g. https://space.handsong.app). The stand only talks https: put this behind an https address (see README). */
import http from 'node:http';
import { createReadStream, createWriteStream, promises as fs } from 'node:fs';
import path from 'node:path';

const KEY=process.env.CLIPS_KEY||'', PORT=+process.env.PORT||8787, DIR=path.resolve(process.env.CLIPS_DIR||'clips'), DAYS=Math.max(1, +process.env.DAYS||14);
const MAX=Math.max(1, +process.env.MAX_MB||300)*1048576, ORIGIN=process.env.ALLOW_ORIGIN||'*';
if(KEY.length<16){ console.error('Set CLIPS_KEY to a secret of 16 characters or more (the same key goes into the stand’s panel).'); process.exit(1); }
await fs.mkdir(DIR, { recursive:true });
const ID=/^[a-z0-9]{8,32}$/, fileOf=id=>path.join(DIR, id+'.mp4');
const authed=q=>{ const a=String(q.headers.authorization||''); return a.length===KEY.length+7 && a.startsWith('Bearer ') && timingSafe(a.slice(7), KEY); };
function timingSafe(a, b){ let d=a.length^b.length; for(let i=0;i<Math.max(a.length,b.length);i++) d|=(a.charCodeAt(i)||0)^(b.charCodeAt(i)||0); return d===0; }
const cors={ 'Access-Control-Allow-Origin':ORIGIN, 'Access-Control-Allow-Methods':'GET, PUT, OPTIONS', 'Access-Control-Allow-Headers':'Authorization, Content-Type', 'Access-Control-Max-Age':'86400', 'Vary':'Origin' };
const send=(s, code, body, head={})=>{ s.writeHead(code, { ...cors, 'Cache-Control':'no-store', ...head }); s.end(body); };
const esc=x=>String(x).replace(/[&<>"]/g, c=>({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;' })[c]);
const WORDS={ en:{ title:'Your clip', save:'Save the clip', wait:'The clip is still on its way. This page will refresh by itself.', gone:'This clip is no longer here: clips are kept {d} days.', kept:'Kept {d} days. No camera image in it.' },
  ru:{ title:'Ваш ролик', save:'Сохранить ролик', wait:'Ролик ещё загружается. Страница обновится сама.', gone:'Этого ролика уже нет: ролики хранятся {d} дн.', kept:'Хранится {d} дн. Изображения с камеры в нём нет.' } };
const langOf=q=>/^ru|,\s*ru/i.test(String(q.headers['accept-language']||'')) ? 'ru' : 'en';
const HTML_HEAD={ 'Content-Type':'text/html; charset=utf-8', 'Content-Security-Policy':"default-src 'none'; media-src 'self'; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'", 'Referrer-Policy':'no-referrer' };
const html0=(q, W, body, refresh)=>`<!doctype html><html lang="${langOf(q)}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">${refresh ? '<meta http-equiv="refresh" content="6">' : ''}
<title>${esc(W.title)} · Handsong Space</title><style>body{margin:0;min-height:100vh;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:18px;padding:24px;box-sizing:border-box;background:#0b0b0b;color:#eee;font:17px/1.45 system-ui,sans-serif;text-align:center}
h1{margin:0;font-size:26px}video{width:100%;max-width:720px;border-radius:14px;background:#000}.b{display:inline-block;padding:14px 26px;border-radius:999px;background:#ffc978;color:#1a1206;font-weight:700;text-decoration:none}p{margin:0;max-width:30em;color:#aaa}</style></head>
<body><h1>${esc(W.title)}</h1>${body}</body></html>`;
/* the phone's page: the clip with a save button; not there yet — «on its way», refreshing; swept — «no longer here» */
async function page(q, s, id){ const W=WORDS[langOf(q)];
  if(gone.has(id)) return send(s, 410, html0(q, W, `<p>${esc(W.gone.replace('{d}', DAYS))}</p>`, false), HTML_HEAD);
  let ok=true; try{ await fs.stat(fileOf(id)); }catch(e){ ok=false; }
  if(!ok) return send(s, 404, html0(q, W, `<p>${esc(W.wait)}</p>`, true), HTML_HEAD);
  send(s, 200, html0(q, W, `<video src="/clips/${id}.mp4" controls playsinline preload="metadata"></video><a class="b" href="/clips/${id}.mp4" download="handsong-space-${id}.mp4">${esc(W.save)}</a><p>${esc(W.kept.replace('{d}', DAYS))}</p>`, false), HTML_HEAD); }
async function file(q, s, id){ const f=fileOf(id); let st; try{ st=await fs.stat(f); }catch(e){ return send(s, 404, 'not found'); }
  const m=/^bytes=(\d*)-(\d*)$/.exec(String(q.headers.range||'')); const head={ ...cors, 'Content-Type':'video/mp4', 'Accept-Ranges':'bytes', 'Cache-Control':'private, max-age=3600' };
  if(m){ let a= m[1]==='' ? Math.max(0, st.size-(+m[2])) : +m[1], b= m[1]!=='' && m[2]!=='' ? Math.min(+m[2], st.size-1) : st.size-1;
    if(a>b || a>=st.size){ s.writeHead(416, { ...head, 'Content-Range':`bytes */${st.size}` }); return s.end(); }
    s.writeHead(206, { ...head, 'Content-Range':`bytes ${a}-${b}/${st.size}`, 'Content-Length':b-a+1 }); return createReadStream(f, { start:a, end:b }).pipe(s); }
  s.writeHead(200, { ...head, 'Content-Length':st.size }); createReadStream(f).pipe(s); }
function upload(q, s, id){ if(!authed(q)) return send(s, 401, 'key');
  const len=+q.headers['content-length']||0; if(len>MAX) return send(s, 413, 'too large');
  const tmp=fileOf(id)+'.part', out=createWriteStream(tmp); let got=0, bad=false;
  q.on('data', c=>{ got+=c.length; if(got>MAX && !bad){ bad=true; q.destroy(); out.destroy(); fs.rm(tmp, { force:true }); send(s, 413, 'too large'); } });
  q.pipe(out); out.on('finish', async ()=>{ if(bad) return; if(got<1024){ await fs.rm(tmp, { force:true }); return send(s, 400, 'empty'); }
    await fs.rename(tmp, fileOf(id)); console.log(new Date().toISOString(), 'clip', id, (got/1048576).toFixed(1)+' MB'); send(s, 201, JSON.stringify({ ok:true, page:'/v/'+id }), { 'Content-Type':'application/json' }); });
  out.on('error', ()=>{ if(!bad){ bad=true; send(s, 500, 'write'); } }); }
/* clips older than DAYS deleted; their ids remembered (a «.gone» mark, kept as long again) so the page says «no longer here» instead of waiting */
const gone=new Set();
async function sweep(){ const cut=Date.now()-DAYS*864e5; let n=0;
  for(const f of await fs.readdir(DIR)){ const p=path.join(DIR, f); try{ const st=await fs.stat(p);
    if(f.endsWith('.gone')){ if(st.mtimeMs<cut-DAYS*864e5){ await fs.rm(p, { force:true }); gone.delete(f.slice(0,-5)); } else gone.add(f.slice(0,-5)); continue; }
    if(st.mtimeMs<cut){ await fs.rm(p, { force:true }); if(f.endsWith('.mp4')){ const id=f.slice(0,-4); await fs.writeFile(path.join(DIR, id+'.gone'), ''); gone.add(id); } n++; } }catch(e){} }
  if(n) console.log(new Date().toISOString(), 'deleted', n, 'old clip(s)'); }
export const handler=(q, s)=>{ const u=new URL(q.url, 'http://x'), p=u.pathname;
  if(q.method==='OPTIONS') return send(s, 204, '');
  if(p==='/ping' && q.method==='GET') return authed(q) ? send(s, 200, JSON.stringify({ ok:true, days:DAYS }), { 'Content-Type':'application/json' }) : send(s, 401, 'key');
  let m=/^\/clips\/([^/]+)\.mp4$/.exec(p);
  if(m && ID.test(m[1])){ if(q.method==='PUT') return upload(q, s, m[1]); if(q.method==='GET' || q.method==='HEAD') return file(q, s, m[1]); }
  m=/^\/v\/([^/]+)$/.exec(p); if(m && ID.test(m[1]) && q.method==='GET') return page(q, s, m[1]);
  send(s, 404, 'not found'); };
export { sweep, gone };
/* CLIPS_TEST=1: imported by a check without opening a port */
if(!process.env.CLIPS_TEST){ http.createServer(handler).listen(PORT, ()=>console.log(`Handsong Space clip storage on port ${PORT}: ${DIR}, clips kept ${DAYS} days`)); sweep(); setInterval(sweep, 3600e3); }
