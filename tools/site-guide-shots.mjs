/* SITE-10 — THE GUIDE'S PICTURES: real screenshots of Handsong (apps/light/), English and Russian, for handsong.app/guide/ (dev tool; nothing here
   ships but its pictures). Light's page in headless Chrome with a fake camera (a dark warm ground, as tools/perform); the hands in a picture are
   planned by tools/perform/live.js (MediaPipe's answer replaced in this page only) so Light draws and sounds exactly as for a person; the menus are
   opened by clicking Light's own buttons. Each shot: 1280 × 720 → apps/site/img/guide/<lang>-<shot>.webp/.jpg at 960 × 540 (webp ≤ 70 KB, jpg ≤ 90 KB).
     node tools/site-guide-shots.mjs [--only en|ru] [--shot <name>]
   Every wait has an upper limit and fails there. */
import http from 'node:http';
import { readFile, writeFile, mkdir, stat } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';

const ROOT=path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), OUT=path.join(ROOT,'apps/site/img/guide'), WORK=path.join(ROOT,'tools/.out/perform');
const argv=process.argv.slice(2), opt=k=>argv.includes(k) ? argv[argv.indexOf(k)+1] : null, ONLY=opt('--only'), SHOT=opt('--shot');
const LANGS=ONLY ? [ONLY] : ['en','ru'], VIEW={ width:1280, height:720 }, log=s=>console.log('[guide-shots] '+s);
const MIME={ '.html':'text/html; charset=utf-8', '.js':'text/javascript; charset=utf-8', '.mjs':'text/javascript; charset=utf-8', '.css':'text/css; charset=utf-8',
  '.json':'application/json', '.png':'image/png', '.svg':'image/svg+xml', '.woff2':'font/woff2', '.wasm':'application/wasm', '.jpg':'image/jpeg', '.task':'application/octet-stream' };
function serve(){
  const srv=http.createServer(async (q,r)=>{ try{ const u=new URL(q.url,'http://x'); let f=path.join(ROOT,decodeURIComponent(u.pathname)); if(!f.startsWith(ROOT)){ r.writeHead(403); r.end(); return; }
    if((await stat(f)).isDirectory()) f=path.join(f,'index.html');
    const b=await readFile(f); r.writeHead(200,{ 'content-type':MIME[path.extname(f).toLowerCase()]||'application/octet-stream', 'cache-control':'no-store' }); r.end(b); }
    catch(e){ r.writeHead(404); r.end(); } });
  return new Promise(res=>srv.listen(0,'127.0.0.1',()=>res(srv)));
}
/* the fake camera's picture: the same still ground as tools/perform (Light dims the camera picture) */
async function background(file){
  if(existsSync(file)) return;
  const w=1280, h=720, Y=Buffer.alloc(w*h), U=Buffer.alloc(w*h/4), V=Buffer.alloc(w*h/4);
  const rgb=(x,y)=>{ const dx=(x/w-0.5)*1.25, dy=(y/h-0.42), d=Math.min(1, Math.hypot(dx,dy)/0.75), k=1-d*d*(3-2*d); const a=[22,18,15], b=[78,62,48]; return a.map((v,i)=>v+(b[i]-v)*k); };
  for(let y=0;y<h;y++) for(let x=0;x<w;x++){ const [r,g,b]=rgb(x,y); Y[y*w+x]=Math.round(0.299*r+0.587*g+0.114*b);
    if(!(x&1) && !(y&1)){ const i=(y>>1)*(w>>1)+(x>>1); U[i]=Math.round(128-0.168736*r-0.331264*g+0.5*b); V[i]=Math.round(128+0.5*r-0.418688*g-0.081312*b); } }
  const fr=Buffer.concat([Buffer.from('FRAME\n'), Y, U, V]);
  await writeFile(file, Buffer.concat([Buffer.from(`YUV4MPEG2 W${w} H${h} F30:1 Ip A1:1 C420jpeg\n`), fr, fr]));
}
const until=async (page, fn, arg, ms, what)=>{ const t0=Date.now(); for(;;){ const v=await page.evaluate(fn, arg); if(v) return v; if(Date.now()-t0>ms) throw new Error(`timed out after ${ms} ms: ${what}`); await new Promise(r=>setTimeout(r,200)); } };

/* the poses: a piece for tools/perform/live.js (bpm 60: a beat = 1 s) and the moment of the picture; every pose sets the whole setup */
const BASE={ scale:'minor-penta', key:9, field:'rect', hands:{ L:'fx', R:'note' }, timbre:{ L:'solo.supersaw', R:'solo.supersaw' }, oct:{ L:0, R:0 }, fx:{ dly:0.25, vib:0.2, trm:0, bri:1 } };
const pose=(id, setup, hands, at)=>({ id, at, piece:{ id, bpm:60, lead:0.4, tail:1, setup:{ ...BASE, ...setup }, hands } });
const R=(notes, x=0.7)=>({ notes, vol:[[0,x]], rev:[[0,0.3]] });
const POSES=[
  pose('play', {}, { R:R([['C5',0,30]]) }, 1.6),
  pose('rows', { field:'rows' }, { R:R([['A4',0,30]]) }, 1.6),
  pose('hold', { scale:'natural-minor', hands:{ L:'fx', R:'hold' }, timbre:{ L:'solo.supersaw', R:'light/strings' } }, { R:R([['C5',0,30],['E5',0.7,29],['A5',1.4,28]]) }, 3.0),
  pose('theremin', { hands:{ L:'fx', R:'therm' }, timbre:{ L:'solo.supersaw', R:'solo.breath-flute' } }, { R:R([['E5',0,30]]) }, 1.6),
  pose('fx', {}, { R:R([['C5',0,30]]), L:{ x:0.22, fx:[{ beat:0.4, fx:'dly', to:0.75, beats:3 }] } }, 2.9) ];
/* the menus: Light's own buttons once the hands are away (the controls show after 0.7 s without a hand) */
const SHEETS=[
  { id:'controls', setup:{} },
  { id:'key', setup:{}, btn:'#lightKeyBtn' },
  { id:'hands', setup:{ hands:{ L:'hold', R:'note' } }, btn:'#lightHandsBtn' },
  { id:'sound', setup:{ hands:{ L:'note', R:'note' }, timbre:{ L:'light/strings', R:'solo.kalimba' } }, btn:'#lightTimbreBtn' },
  { id:'setup', setup:{}, btn:'#lightSensBtn' } ];

await mkdir(OUT,{ recursive:true });
const BG=path.join(WORK,'bg-1280x720-30.y4m'); await mkdir(WORK,{ recursive:true }); await background(BG);
const srv=await serve(), base=`http://127.0.0.1:${srv.address().port}`;
const browser=await chromium.launch({ channel:'chrome', headless:true, args:['--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream','--use-file-for-fake-video-capture='+BG,
  '--autoplay-policy=no-user-gesture-required','--disable-background-timer-throttling','--disable-renderer-backgrounding'] });
let failed=false; const made=[];
const want=id=>!SHOT || SHOT===id;
try{
  for(const lang of LANGS){
    const ctx=await browser.newContext({ viewport:VIEW, screen:VIEW, deviceScaleFactor:1, locale: lang==='ru' ? 'ru-RU' : 'en-US' });
    await ctx.grantPermissions(['camera'], { origin:base });
    await ctx.addInitScript(()=>{ try{ localStorage.setItem('handsong.light.lightCards','1'); localStorage.setItem('handsong.light.lightHandOffered','1'); localStorage.setItem('handsong.light.lightClipHint','1'); }catch(e){} });
    const page=await ctx.newPage(), errs=[], conv=await ctx.newPage();
    page.on('pageerror', e=>errs.push(String(e))); page.on('console', m=>{ if(m.type()==='error' && !m.text().includes('404')) errs.push(m.text()); });
    /* a screenshot → 960 × 540 webp + jpg within their budgets (encoded on a blank page: Light's own policy allows no data: pictures) */
    const save=async id=>{ const png=(await page.screenshot({ type:'png' })).toString('base64');
      const r=await conv.evaluate(async b64=>{ const img=new Image(); img.src='data:image/png;base64,'+b64; await img.decode();
        const c=document.createElement('canvas'); c.width=960; c.height=540; const g=c.getContext('2d'); g.imageSmoothingQuality='high'; g.drawImage(img,0,0,960,540);
        const size=u=>Math.round((u.length-u.indexOf(',')-1)*3/4);
        const enc=(type,budget)=>{ for(let q=0.9;q>0.3;q-=0.04){ const u=c.toDataURL(type,q); if(size(u)<=budget) return { u, q:+q.toFixed(2), n:size(u) }; } return null; };
        return { webp:enc('image/webp',70*1024), jpg:enc('image/jpeg',90*1024) }; }, png);
      if(!r.webp || !r.jpg){ log(`  ${lang}-${id}: over budget`); failed=true; return; }
      for(const k of ['webp','jpg']) await writeFile(path.join(OUT,`${lang}-${id}.${k}`), Buffer.from(r[k].u.split(',')[1],'base64'));
      made.push(`${lang}-${id}`); log(`  ${lang}-${id}: webp ${Math.round(r.webp.n/1024)} KB (q ${r.webp.q}), jpg ${Math.round(r.jpg.n/1024)} KB (q ${r.jpg.q})`); };
    const load=async ()=>{ await page.goto(`${base}/apps/light/`, { waitUntil:'load', timeout:60000 });
      await page.evaluate(async ()=>{ const M=await import('/core/vendor/mediapipe/0.10.35/vision_bundle.mjs');
        M.HandLandmarker.prototype.detectForVideo=function(src, ts){ return window.__perfHands ? window.__perfHands(ts) : { landmarks:[], handednesses:[], handedness:[], worldLandmarks:[] }; }; });
      await page.selectOption('#lightLang', lang); await page.waitForTimeout(600); };
    const play=async ()=>{ await page.click('#startBtn');
      await until(page, async ()=>{ const b=await import('/apps/light/boot.js'); const d=b.lightBootDbg(); return d.started && d.frames>5; }, null, 120000, 'Light started and camera frames processed'); };
    /* the start card, as a person first sees it */
    await load(); if(want('start')){ await page.waitForTimeout(1200); await save('start'); }
    await play();
    /* a kept hand setup (as tools/perform: a person a little back from the camera), then Light again: the hands are a natural size and the sheet says «set up» */
    await page.evaluate(async ()=>{ const P=await import('/tools/perform/live.js'); localStorage.setItem('handsong.light.lightHand', JSON.stringify({ [P.calKey()]:{ near:0.2, noise:0.002 } })); });
    await load(); await play();
    await page.evaluate(async ()=>{ window.__P=await import('/tools/perform/live.js'); });
    const apply=async setup=>{ await page.evaluate(async s=>{ window.__perfHands=undefined; await window.__P.prepare({ id:'_set', bpm:60, lead:0.4, tail:1, setup:s, hands:{} }); }, { ...BASE, ...setup }); };
    for(const p of POSES){ if(!want(p.id)) continue;
      const r=await page.evaluate(async piece=>{ window.__perfHands=undefined; const prep=await window.__P.prepare(piece); window.__norec=true; window.__P.arm(); return prep; }, p.piece);
      if(r.warn.length || r.check.length){ log(`  ${lang}-${p.id}: ${JSON.stringify(r.warn.concat(r.check))}`); failed=true; }
      await until(page, ()=>window.__P.started()!=null, null, 10000, 'the pose began');
      await page.waitForTimeout(Math.round((0.4+p.at)*1000)); await save(p.id);
      await page.evaluate(()=>{ window.__perfHands=undefined; }); await page.waitForTimeout(1200); }
    for(const s of SHEETS){ if(!want(s.id)) continue;
      await apply(s.setup); await page.waitForTimeout(1500);
      await until(page, ()=>document.getElementById('lightCtl').classList.contains('on'), null, 10000, 'the controls shown');
      if(s.btn){ await page.click(s.btn); await until(page, ()=>!document.getElementById('lightSheet').hidden, null, 5000, 'the sheet open'); await page.waitForTimeout(500); }
      await save(s.id);
      if(s.btn){ await page.click('#lightSheetClose'); await page.waitForTimeout(400); } }
    if(errs.length){ log(`  ${lang} PAGE ERRORS ${[...new Set(errs)].slice(0,5).join(' | ')}`); failed=true; }
    await ctx.close();
  }
} catch(e){ log('FAILED: '+(e&&e.stack||e)); failed=true; }
finally{ await browser.close().catch(()=>{}); srv.close(); }
log(`${made.length} pictures`);
log(failed ? 'NOT A PASS — see above' : 'PASS');
process.exit(failed ? 1 : 0);
