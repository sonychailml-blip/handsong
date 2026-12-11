/* SITE-19 — PICTURES OF THE STAND FOR THE SPACE PAGES of handsong.app, captured from apps/space/ in this repository (our own work, register
   «site-pictures»). A static server over the repository, a fresh headless Chrome with a fake camera and software WebGL; the stand opens with the
   TEST key (tools/space-licence/, never the real one). Writes apps/site/img/space/:
     forest.webp/.jpg, rain.webp/.jpg   the two rooms while the demo hand plays, the stand's words hidden (1600 × 900)
     panel-<lang>.webp/.jpg             the operator's console, page «Now» (1280 × 800)
     phone-<lang>.webp/.jpg             the phone controls on a mocked stand (480 × 1040)
   Raw captures: tools/.site-src/space/. Each picture under its byte budget or the tool fails.
     node tools/site-space-shots.mjs [--only forest|rain|panel|phone] */
import http from 'node:http';
import { readFile, writeFile, mkdir, stat } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';
import { LICKEY_PATH, testKeyJs, spaceTicketInit } from './space-licence/test-ticket.mjs';

const ROOT=path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), OUT=path.join(ROOT,'apps/site/img/space'), SRC=path.join(ROOT,'tools/.site-src/space');
const argv=process.argv.slice(2), ONLY= argv.includes('--only') ? argv[argv.indexOf('--only')+1] : null, want=k=>!ONLY || ONLY===k;
const MIME={ '.html':'text/html; charset=utf-8', '.js':'text/javascript; charset=utf-8', '.mjs':'text/javascript; charset=utf-8', '.css':'text/css; charset=utf-8', '.json':'application/json',
  '.png':'image/png', '.webp':'image/webp', '.jpg':'image/jpeg', '.svg':'image/svg+xml', '.woff2':'font/woff2', '.wasm':'application/wasm', '.task':'application/octet-stream',
  '.mp3':'audio/mpeg', '.ogg':'audio/ogg', '.m4a':'audio/mp4', '.webm':'video/webm', '.mp4':'video/mp4', '.ico':'image/x-icon', '.txt':'text/plain' };
const log=s=>console.log('[site-space-shots] '+s);
const exists=async f=>{ try{ return (await stat(f)).isFile(); }catch(e){ return false; } };
const srv=http.createServer(async (q,r)=>{ try{ let p=decodeURIComponent(new URL(q.url,'http://x').pathname); if(p.includes('..')){ r.writeHead(400); r.end(); return; }
  let f=path.join(ROOT,p); if(p.endsWith('/')) f=path.join(f,'index.html');
  if(!await exists(f)){ r.writeHead(404); r.end(); return; }
  r.writeHead(200,{ 'content-type':MIME[path.extname(f).toLowerCase()]||'application/octet-stream' }); r.end(await readFile(f)); }catch(e){ r.writeHead(500); r.end(); } });
await new Promise(res=>srv.listen(0,'127.0.0.1',res)); const base='http://127.0.0.1:'+srv.address().port;
await mkdir(OUT,{ recursive:true }); await mkdir(SRC,{ recursive:true });
const browser=await chromium.launch({ channel:'chrome', headless:true, args:['--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream','--autoplay-policy=no-user-gesture-required','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'] });
const dataBuf=u=>Buffer.from(u.slice(u.indexOf(',')+1),'base64');

/* a raw PNG → WebP and JPG at (w, h), each the best quality under its budget */
async function encode(name, w, h, budget){
  const ctx=await browser.newContext({ viewport:{ width:800, height:600 } }), q=await ctx.newPage(); await q.goto(base+'/apps/site/404.html');
  const r=await q.evaluate(async ([RAW, W, H, B])=>{ const img=await new Promise((ok,no)=>{ const i=new Image(); i.onload=()=>ok(i); i.onerror=no; i.src=RAW; });
    const c=document.createElement('canvas'); c.width=W; c.height=H; const g=c.getContext('2d'); g.imageSmoothingQuality='high';
    const s=Math.max(W/img.width, H/img.height), sw=W/s, sh=H/s; g.drawImage(img,(img.width-sw)/2,(img.height-sh)/2,sw,sh,0,0,W,H);
    const size=u=>Math.floor((u.length-u.indexOf(',')-1)*3/4), enc=t=>{ for(let k=0.9;k>0.3;k-=0.03){ const u=c.toDataURL(t,k); if(size(u)<=B) return { u, q:+k.toFixed(2), n:size(u) }; } return null; };
    return { webp:enc('image/webp'), jpg:enc('image/jpeg') }; }, ['/tools/.site-src/space/'+name+'-raw.png', w, h, budget]);
  await ctx.close();
  for(const [k,e] of Object.entries(r)){ if(!e) throw new Error(name+': no '+k+' under '+budget+' bytes'); await writeFile(path.join(OUT,name+'.'+k), dataBuf(e.u)); log(`${name}.${k}: ${w}×${h}, quality ${e.q}, ${e.n} bytes`); }
}

/* the stand opened with the test key, in one room and language; returns its page */
async function stand(ctx, room, lang){
  await ctx.route(LICKEY_PATH, r=>r.fulfill({ status:200, contentType:MIME['.js'], body:testKeyJs() }));
  await ctx.route('**/api/**', r=>r.fulfill({ status:404, body:'' }));   // no server functions here: the stand plays as offline
  const [fn, arg]=spaceTicketInit({ t:'demo' }); await ctx.addInitScript(fn, arg);
  await ctx.addInitScript(([L, R])=>{ try{ localStorage.setItem('handsong.space.standTheme','beam'); localStorage.setItem('handsong.space.standBackdrop','room'); localStorage.setItem('handsong.space.lang', L);
    localStorage.setItem('handsong.space.standRoom', R); }catch(e){} }, [lang, room]);
  await ctx.grantPermissions(['camera'], { origin:base });
  const p=await ctx.newPage(); await p.goto(`${base}/apps/space/?room=kept`, { waitUntil:'load', timeout:120e3 });
  await p.waitForFunction(()=>window.__nightBoot && window.__nightBoot.state().done, null, { timeout:300e3 });
  await p.waitForFunction(()=>!document.body.classList.contains('space-preparing') && !document.body.classList.contains('space-locked'), null, { timeout:240e3 }).catch(()=>{});
  let began=false;   // a busy machine may time the fake camera out: Begin again, at most 4 tries
  for(let k=0;k<4 && !began;k++){ await p.click('#nightBegin', { force:true }); began=await p.waitForFunction(()=>!document.getElementById('start').classList.contains('on'), null, { timeout:75e3 }).then(()=>true, ()=>false); }
  if(!began) throw new Error('the stand did not start after 4 tries');
  const opened=await p.evaluate(async ()=>{ const S=await import('/apps/space/scene/host.js'); for(let i=0;i<1500;i++){ if(!S.sceneInfo().opening && S.sceneInfo().rendered) return true; await new Promise(r=>setTimeout(r,100)); } return false; });
  if(!opened) throw new Error('the room did not open in 150 s');
  return p; }

/* a room while the demo hand plays, the stand's own words, logo and marks hidden: the picture behind the page's words */
async function room(name, id){
  const ctx=await browser.newContext({ viewport:{ width:1600, height:900 }, deviceScaleFactor:1, locale:'en-US' });
  try{ const p=await stand(ctx, id, 'en');
    await p.addStyleTag({ content:'#spaceWaitText,#spaceLogo,#spaceLicMark,#spaceClipQr,#nightShell,.night-depth,#nightDepth,.space-demo-mark{visibility:hidden!important}' });
    await p.evaluate(async ()=>{ const D=await import('/apps/space/demo.js'); D.demoStartDbg(); });
    let best=null; for(let i=0;i<4;i++){ await p.waitForTimeout(2600); const png=await p.screenshot({ type:'png' }); if(!best || png.length>best.length) best=png; }   // the busiest frame (most light) of four
    await writeFile(path.join(SRC,name+'-raw.png'), best);
  } finally { await ctx.close(); }
  await encode(name, 1600, 900, 190*1024); }

/* the operator's console, page «Now» */
async function panel(lang){
  const ctx=await browser.newContext({ viewport:{ width:1280, height:800 }, deviceScaleFactor:1, locale:lang==='ru' ? 'ru-RU' : 'en-US' });
  try{ const p=await stand(ctx, 'room.forest', lang);
    await ctx.route('**/api/control', r=>r.fulfill({ status:200, contentType:'application/json', body:JSON.stringify({ ok:true, now:Date.now(), cmds:[] }) }));   // phone control «in touch» (added last: it wins over the stand's 404 for /api/)
    await p.waitForTimeout(3000);
    /* a sample day (illustration): 47 players spread over the hours, written through the counter's own laws */
    await p.evaluate(async ()=>{ const K=await import('/apps/space/pure/count.js'), N=await import('/core/storens.js'), M=await import('/apps/space/count.js');
      const d=new Date(), day=`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`; let C=K.countNew();
      for(let i=0;i<47;i++) C=K.countAdd(C, { day, hour:10+(i*7)%9, ms:60e3+((i*37)%11)*14e3, notes:20+(i*13)%40 });
      localStorage.setItem(N.nsKey(M.COUNT_KEY), JSON.stringify(C)); M.countDbg({ reload:true });
      const c=await import('/apps/space/control.js'); await c.controlPull().catch(()=>{}); });
    await p.addStyleTag({ content:'#spaceOpsState li:first-child{display:none!important}' });   // the camera's speed on this software-graphics test machine is not a stand's
    await p.evaluate(async ()=>{ const O=await import('/apps/space/ops.js'); O.opsShow(true); O.opsTab('now'); });
    await p.waitForTimeout(2500); await writeFile(path.join(SRC,'panel-'+lang+'-raw.png'), await p.screenshot({ type:'png' }));
  } finally { await ctx.close(); }
  await encode('panel-'+lang, 1280, 800, 140*1024); }

/* the phone controls over a mocked stand (the same snapshot shape the stand sends) */
async function phone(lang){
  const ru=lang==='ru', ctx=await browser.newContext({ viewport:{ width:390, height:844 }, deviceScaleFactor:2, isMobile:true, hasTouch:true, locale:ru ? 'ru-RU' : 'en-US' });
  try{ await ctx.addInitScript(L=>{ try{ localStorage.setItem('handsong.space.lang', L); }catch(e){} }, lang);
    const snap={ v:1, at:Date.now(), name: ru ? 'Музей науки · зал 2' : 'Science museum · hall 2', done:0, mode:'play', lang:'', hours:{ on:true, from:'10:00', to:'20:00' }, woken:0, forced:false, open:true,
      room:'room.forest', rooms:[['room.forest', ru ? 'Лес' : 'Forest'], ['room.rain', ru ? 'Дождь' : 'Rain']], timbre:'t1', timbres:[['t1', ru ? 'Светлячок' : 'Firefly'], ['t2', ru ? 'Флейта с дыханием' : 'Breath flute'], ['t3', ru ? 'Хэндпан' : 'Handpan']],
      mood:'m1', moods:[['m1', ru ? 'Мягко' : 'Soft'], ['m2', ru ? 'Светло' : 'Bright'], ['m3', ru ? 'Тайна' : 'Mystery']], bed:'still', beds:[['off', ru ? 'Выкл.' : 'Off'], ['still', ru ? 'Тихо' : 'Quiet'], ['full', ru ? 'Полно' : 'Full']],
      eq:'flat', eqs:[['flat', ru ? 'Как есть' : 'As is'], ['hall', ru ? 'Гулкий зал' : 'Echoing hall'], ['small', ru ? 'Маленькие колонки' : 'Small speakers']], music:0.6, demo:true, lesson:true, short:false, rotate:true, notes:false,
      players:47, playedMin:93, cam:30, sound:true, update:false, offline:'ready', offP:100, licEnd:Date.now()+12*864e5, check:null, checking:false };
    await ctx.route('**/api/control', r=>r.fulfill({ status:200, contentType:'application/json', body:JSON.stringify({ ok:true, now:Date.now(), snap:{ ...snap, at:Date.now() }, seq:0 }) }));
    const p=await ctx.newPage(); await p.goto(base+'/apps/space/phone.html#c=K7QM-3XPA&k='+'k'.repeat(32));
    await p.waitForFunction(()=>{ const b=document.querySelector('.ph-top b'); return b && b.textContent; }, null, { timeout:20e3 }); await p.waitForTimeout(1200);
    await writeFile(path.join(SRC,'phone-'+lang+'-raw.png'), await p.screenshot({ type:'png' }));
  } finally { await ctx.close(); }
  await encode('phone-'+lang, 480, 1040, 90*1024); }

let bad=0;
try{
  if(want('forest')) await room('forest', 'room.forest');
  if(want('rain')) await room('rain', 'room.rain');
  if(want('panel')) for(const l of ['en','ru']) await panel(l);
  if(want('phone')) for(const l of ['en','ru']) await phone(l);
} catch(e){ bad=1; log('FAILED — '+(e && e.stack || e)); }
finally{ await browser.close(); srv.close(); }
log(bad ? 'NOT DONE' : 'done');
process.exit(bad);
