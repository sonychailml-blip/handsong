/* SITE-1 — THE SITE'S PICTURES (dev tool; never runs on the site). Writes into apps/site/img/:
     forest  the night forest through the room's camera AT REST (the still's lens, as tools/night-still.mjs; silhouettes and vignette off,
             NOT dimmed), rendered once into tools/.site-src/forest-raw.png (git-ignored; --fresh renders again)
     night-card.webp/.jpg   portrait 9:14 crop for the Night card and page (each ≤ 150 KB)
     space-wall-<lang>.webp/.jpg  SITE-16: the Space picture — the stand's own waiting screen (the Beam look over the forest room, its ring
                            mark, the demo hand), captured from apps/space/ in each site language; shown on the drawn projected wall
     og.jpg                 1200 × 630 sharing picture: the forest + the emblem and the hand·song wordmark (the site's own Literata)
     demo-card.webp/.jpg    the live https://demo.handsong.app start screen at phone size (portrait 9:14)
     icon-32.png, apple-touch-icon.png (180), ../favicon.ico (PNG inside), from apps/site/favicon.svg (the five-dot emblem)
   Headless Chrome (channel chrome), own static server over the repo. Register entries «site-pictures» and «site-icons» (tools/licences.json).
     node tools/site-images.mjs                 everything (the forest from the cache when present)
     node tools/site-images.mjs --only demo     one group: forest | demo | light | jam | icons | video (SITE-4: light = Handsong's start screen, light-card.*; SITE-23: jam = Jam's, jam-card.*;
                                                SITE-8: video = the home page's clip and its poster, apps/site/video/;
                                                SITE-13: also the guide's chord lessons; --piece chords2 = only that clip;
                                                share = Handsong's own link picture, apps/light/icons/og.jpg — LIGHT-25;
                                                night-share = Handsong Night's link picture, apps/night/icons/og.jpg — NIGHT-17;
                                                space-share = Handsong Space's, apps/space/icons/og.jpg — SPACE-5;
                                                space-wall = the Space picture, the stand's own screen per language — SITE-16;
                                                jam-share = Handsong Jam's link picture, apps/jam/icons/og.jpg — JAM-10; also apps/site/img/jam-og.jpg — SITE-24) */
import http from 'node:http';
import { readFile, writeFile, mkdir, stat, copyFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';

const ROOT=path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const argv=process.argv.slice(2), val=f=>{ const i=argv.indexOf(f); return i>=0 ? argv[i+1] : null; };
const ONLY=val('--only'), FRESH=argv.includes('--fresh'), want=g=>!ONLY || ONLY===g;
const OUT=path.join(ROOT,'apps/site/img'), SRC=path.join(ROOT,'tools/.site-src'), RAW=path.join(SRC,'forest-raw.png');
const CARD_BUDGET=150*1024;
const MIME={ '.html':'text/html; charset=utf-8', '.js':'text/javascript; charset=utf-8', '.mjs':'text/javascript; charset=utf-8', '.json':'application/json; charset=utf-8', '.css':'text/css; charset=utf-8',
  '.png':'image/png', '.mp4':'video/mp4', '.webp':'image/webp', '.jpg':'image/jpeg', '.svg':'image/svg+xml', '.mp3':'audio/mpeg', '.woff2':'font/woff2', '.wasm':'application/wasm', '.ktx2':'application/octet-stream' };
function serve(){
  const srv=http.createServer(async (q,r)=>{ try{ const u=new URL(q.url,'http://x'); let p=decodeURIComponent(u.pathname); if(p.endsWith('/')) p+='index.html';
    const f=path.join(ROOT,p); if(!f.startsWith(ROOT)){ r.writeHead(403); r.end(); return; }
    const b=await readFile(f); r.writeHead(200,{ 'content-type':MIME[path.extname(f).toLowerCase()]||'application/octet-stream', 'cache-control':'no-store' }); r.end(b); }
    catch(e){ r.writeHead(404); r.end(); } });
  return new Promise(res=>srv.listen(0,'127.0.0.1',()=>res(srv)));
}
const exists=async f=>{ try{ await stat(f); return true; }catch(e){ return false; } };
const dataBuf=u=>Buffer.from(u.split(',')[1], 'base64');
const log=s=>console.log('[site-images] '+s);

await mkdir(OUT,{ recursive:true }); await mkdir(SRC,{ recursive:true });
const srv=await serve(), port=srv.address().port, base=`http://127.0.0.1:${port}`;
const browser=await chromium.launch({ channel:'chrome', headless:true, args:['--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream','--autoplay-policy=no-user-gesture-required','--disable-background-timer-throttling','--disable-renderer-backgrounding'] });

/* the forest frame, as tools/night-still.mjs takes it (the same camera and lens), at full light */
async function renderForest(){
  const ST=(await import(new URL('../apps/night/rooms/forest/pure/room.js', import.meta.url).href)).FOREST_ROOM.still;
  const H=1400, VH=Math.round(H/0.99)+1, VW=Math.round(VH*ST.aspect);
  const ctx=await browser.newContext({ viewport:{ width:VW, height:VH }, deviceScaleFactor:1, locale:'en-US' });
  await ctx.grantPermissions(['camera','microphone'], { origin:base });
  await ctx.addInitScript(()=>{ try{ localStorage.setItem('handsong.nightBg','forest'); localStorage.setItem('handsong.sceneLevel','full'); localStorage.setItem('handsong.night.lang','en'); }catch(e){} });
  const p=await ctx.newPage();
  await p.goto(`${base}/apps/night/index.html?probe`);
  await p.waitForFunction(()=>window.P && window.__nightBoot && window.__nightBoot.state().done, null, { timeout:120e3 });
  await p.click('#nightBegin');
  await p.waitForFunction(()=>!document.getElementById('start').classList.contains('on'), null, { timeout:180e3 });
  await p.evaluate(async ()=>{ const S=await import('/apps/night/scene/host.js'), G=await import('/core/gestures.js');
    G.handsProbe(null); S.sceneClockDbg(60); for(let i=0;i<200 && (S.sceneInfo().opening || !S.sceneInfo().rendered);i++) await new Promise(r=>setTimeout(r, 100)); });
  await p.evaluate(async ([fov, H0])=>{ const S=await import('/apps/night/scene/host.js'), room=S.sceneRoomDbg();
    S.sceneOptDbg({ scale:H0/innerHeight }); S.sceneGuardDbg({ reset:true });
    room.viewDbg({ rest:true, fov }); for(const m of room.detailDbg.sils) m.visible=false; room.paintDbg.set({ uVig:0 }); }, [ST.fov, H]);
  await p.waitForTimeout(6000);   // the mist and the fireflies settled
  const url=await p.evaluate(async ()=>(await import('/apps/night/scene/host.js')).sceneShotDbg());
  if(!url) throw new Error('the room gave no frame (sceneShotDbg)');
  await writeFile(RAW, dataBuf(url)); await ctx.close();
  log(`forest frame rendered → ${path.relative(ROOT,RAW)} (lens ${ST.fov}°, ${VW}×${VH} viewport)`);
}

/* crops and compositions in a page that has the raw frame and the site's own fonts */
async function compose(){
  const ctx=await browser.newContext({ viewport:{ width:1200, height:800 }, deviceScaleFactor:1 });
  const p=await ctx.newPage(); await p.goto(`${base}/apps/site/404.html`);
  await p.evaluate(async ()=>{ for(const [fam,file,w] of [['Literata','literata-latin','300 400'],['Inter','inter-latin','400 600']]){   // the site's own fonts (its CSS uses root paths)
    const f=new FontFace(fam, `url(/apps/site/fonts/${file}.woff2)`, { weight:w }); await f.load(); document.fonts.add(f); } });
  const res=await p.evaluate(async ([BUDGET])=>{
    const img=await new Promise((r,j)=>{ const i=new Image(); i.onload=()=>r(i); i.onerror=j; i.src='/tools/.site-src/forest-raw.png'; });
    const W0=img.width, H0=img.height, size=u=>Math.floor((u.length-u.indexOf(',')-1)*3/4);
    /* draw a crop (cx = centre as a share of the width, h = share of the height) into w × h, with a lift of the light and an even glow */
    const crop=(w,h,cx,cy,hs,lift)=>{ const c=document.createElement('canvas'); c.width=w; c.height=h; const g=c.getContext('2d');
      const sh=H0*hs, sw=sh*w/h, sx=Math.max(0,Math.min(W0-sw, W0*cx-sw/2)), sy=Math.max(0,Math.min(H0-sh, H0*cy-sh/2));
      g.filter=`brightness(${lift}) contrast(1.04) saturate(1.08)`; g.drawImage(img, sx, sy, sw, sh, 0, 0, w, h); g.filter='none'; return { c, g }; };
    const enc=(c,type,budget)=>{ for(let q=0.9;q>0.3;q-=0.04){ const u=c.toDataURL(type, q); if(size(u)<=budget) return { u, q:+q.toFixed(2), n:size(u) }; } return null; };
    const out={};
    { const { c }=crop(740, 1151, 0.43, 0.5, 1, 1.5); out.card={ webp:enc(c,'image/webp',BUDGET), jpg:enc(c,'image/jpeg',BUDGET) }; }
    { const { c, g }=crop(1200, 630, 0.47, 0.55, 0.9, 1.35);
      const gr=g.createLinearGradient(0,0,0,630); gr.addColorStop(0,'rgba(8,10,12,0.55)'); gr.addColorStop(0.55,'rgba(8,10,12,0.15)'); gr.addColorStop(1,'rgba(8,10,12,0.55)'); g.fillStyle=gr; g.fillRect(0,0,1200,630);
      // the emblem: five notes in an arc, the centre one glowing
      const dots=[[-34,0,7,'#8a8f98'],[-17,-11,7,'#8a8f98'],[0,-19,10,'#ffffff'],[17,-11,7,'#8a8f98'],[34,0,7,'#8a8f98']], ox=600, oy=258;
      for(const [x,y,r,col] of dots){ if(col==='#ffffff'){ g.shadowColor='rgba(255,255,255,0.85)'; g.shadowBlur=26; } else g.shadowBlur=0; g.fillStyle=col; g.beginPath(); g.arc(ox+x*1.6, oy+y*1.6, r*0.8, 0, 7); g.fill(); }
      g.shadowBlur=18; g.shadowColor='rgba(0,0,0,0.6)'; g.fillStyle='#f3f4f6'; g.textAlign='center'; g.textBaseline='alphabetic';
      g.font='300 104px Literata'; g.letterSpacing='4px'; g.fillText('hand·song', 600, 380);
      g.font='400 30px Inter'; g.letterSpacing='0.5px'; g.fillStyle='#d6d8dc'; g.fillText('Music with your hands in the air', 600, 440);
      out.og={ jpg:enc(c,'image/jpeg',300*1024) }; }
    return out; }, [CARD_BUDGET]);
  const put=async (name,e)=>{ if(!e) throw new Error(`${name}: no encoding under its budget`); await writeFile(path.join(OUT,name), dataBuf(e.u)); log(`${name}: quality ${e.q}, ${e.n} bytes`); };
  await put('night-card.webp',res.card.webp); await put('night-card.jpg',res.card.jpg);
  await put('og.jpg',res.og.jpg);
  await ctx.close();
}

/* an app's start screen, phone portrait → <name>-card.webp/.jpg: the live tech demo (the old public Full); SITE-4: Handsong (play.handsong.app)
   from this repository's apps/light/ (the same page the build ships) */
const demo=()=>capture('demo', 'https://demo.handsong.app/');
const light=()=>capture('light', `${base}/apps/light/`, '#startBtn');
const jam=()=>capture('jam', `${base}/apps/jam/`, '#startBtn');   // SITE-23: Handsong Jam's start screen, jam-card.*
/* SITE-8: the site's clips — Handsong clips made by tools/perform (docs/light/VIDEOS.md) copied to apps/site/video/<piece>.mp4, each poster
   taken from the clip itself at `at` seconds (played up to there, not sought: the recorder's MP4 does not seek reliably). SITE-13: the guide's
   chord lessons, the poster on the first held chord under the lesson's title line (the player's bar covers the lower caption) */
const VIDEOS=[ { piece:'canon', at:40 }, { piece:'chords1', at:2.3 }, { piece:'chords2', at:2.3 }, { piece:'chords3', at:2.3 } ];
async function videos(){ const only=val('--piece'), list=VIDEOS.filter(v=>!only || v.piece===only);
  if(!list.length) throw new Error(`no clip ${only}`); for(const v of list) await video(v); }
async function video(VIDEO){
  const clip=`${VIDEO.piece}/handsong-${VIDEO.piece}-land.mp4`, at=d=>path.join(ROOT,'tools/.out/videos',d,clip), src=await exists(at('')) ? at('') : at('published'), dir=path.join(ROOT,'apps/site/video'), dst=path.join(dir,`${VIDEO.piece}.mp4`);   // a posted clip may have been moved to published/
  await mkdir(dir,{ recursive:true }); await copyFile(src, dst);
  const ctx=await browser.newContext({ viewport:{ width:1280, height:720 } }), p=await ctx.newPage();
  await p.goto(`${base}/apps/site/video/${VIDEO.piece}.mp4`);
  const r=await p.evaluate(async at=>{ const v=document.querySelector('video'); v.muted=true; v.playbackRate=4; await v.play();
    await new Promise((res,rej)=>{ const t0=performance.now(), f=()=>{ if(v.currentTime>=at){ v.pause(); res(); } else if(performance.now()-t0>60000) rej(new Error(`the clip did not reach ${at} s within 60 s`)); else v.requestVideoFrameCallback(f); }; v.requestVideoFrameCallback(f); });
    const c=document.createElement('canvas'); c.width=v.videoWidth; c.height=v.videoHeight; c.getContext('2d').drawImage(v,0,0);
    return { jpg:c.toDataURL('image/jpeg',0.82), w:v.videoWidth, h:v.videoHeight, t:+v.currentTime.toFixed(2) }; }, VIDEO.at);
  const jpg=dataBuf(r.jpg); await writeFile(path.join(dir,`${VIDEO.piece}-poster.jpg`), jpg);
  log(`video: ${VIDEO.piece}.mp4 ${((await stat(dst)).size/1e6).toFixed(1)} MB (${r.w}×${r.h}), poster at ${r.t} s: ${Math.round(jpg.length/1024)} KB`); await ctx.close();
}
/* LIGHT-25: Handsong's link picture (Telegram, WhatsApp, X… show it under a play.handsong.app link): 1200 × 630, a real frame of Handsong played by
   two hands (the site's Canon poster) under Light's emblem (amber centre, as its app icon), the wordmark and one line; ≤ 150 KB */
async function share(){
  const ctx=await browser.newContext({ viewport:{ width:1200, height:800 }, deviceScaleFactor:1 }), p=await ctx.newPage(); await p.goto(`${base}/apps/site/404.html`);
  await p.evaluate(async ()=>{ for(const [fam,file,w] of [['Literata','literata-latin','300 400'],['Inter','inter-latin','400 600']]){
    const f=new FontFace(fam, `url(/apps/site/fonts/${file}.woff2)`, { weight:w }); await f.load(); document.fonts.add(f); } });
  const r=await p.evaluate(async BUDGET=>{
    const img=await new Promise((res,rej)=>{ const i=new Image(); i.onload=()=>res(i); i.onerror=rej; i.src='/apps/site/video/canon-poster.jpg'; });
    const W=1200, H=630, c=document.createElement('canvas'); c.width=W; c.height=H; const g=c.getContext('2d');
    const sh=img.width*H/W; g.filter='blur(2.5px) brightness(1.15) saturate(1.05)'; g.drawImage(img, 0, 0, img.width, sh, -8, -8, W+16, H+16); g.filter='none';   // from the top: the clip's own corner mark stays out; blurred: the title reads first
    const rg=g.createRadialGradient(W/2, H*0.5, 40, W/2, H*0.5, W*0.55); rg.addColorStop(0,'rgba(15,13,11,0.82)'); rg.addColorStop(0.6,'rgba(15,13,11,0.55)'); rg.addColorStop(1,'rgba(15,13,11,0.2)');
    g.fillStyle=rg; g.fillRect(0,0,W,H);
    const dots=[[-34,0,7],[-17,-11,7],[0,-19,10],[17,-11,7],[34,0,7]], ox=600, oy=232;
    for(const [x,y,rr] of dots){ const mid=x===0; g.shadowBlur= mid ? 30 : 0; g.shadowColor='rgba(255,180,74,0.9)'; g.fillStyle= mid ? '#ffc46a' : 'rgba(246,241,232,0.8)';
      g.beginPath(); g.arc(ox+x*1.6, oy+y*1.6, rr*0.8, 0, 7); g.fill(); }
    g.shadowBlur=18; g.shadowColor='rgba(0,0,0,0.6)'; g.fillStyle='#f6f1e8'; g.textAlign='center'; g.textBaseline='alphabetic';
    g.font='300 108px Literata'; g.letterSpacing='4px'; g.fillText('hand·song', 600, 360);
    g.font='400 34px Inter'; g.letterSpacing='0.5px'; g.fillStyle='#ece4d6'; g.fillText('Play music with your hands in the air', 600, 428);
    g.font='400 24px Inter'; g.fillStyle='#ffc46a'; g.fillText('Free · in your browser · nothing to install', 600, 476);
    const size=u=>Math.floor((u.length-u.indexOf(',')-1)*3/4);
    for(let q=0.9;q>0.3;q-=0.04){ const u=c.toDataURL('image/jpeg', q); if(size(u)<=BUDGET) return { u, q:+q.toFixed(2), n:size(u) }; } return null; }, 150*1024);
  if(!r) throw new Error('share: no encoding under 150 KB');
  await writeFile(path.join(ROOT,'apps/light/icons/og.jpg'), dataBuf(r.u)); log(`share: apps/light/icons/og.jpg quality ${r.q}, ${r.n} bytes`); await ctx.close();
}
/* JAM-10: Handsong Jam's link picture (under a jam.handsong.app link; until JAM-10 Light's): 1200 × 630, drawn — Jam's note field as rows on the
   dark teal ground, the chord's rows framed in teal and one sounding in amber (the app's look), a veil for the text; the emblem with the teal ring
   (as Jam's icon), the hand·song wordmark, «JAM» and two lines; ≤ 150 KB */
async function jamShare(){
  const ctx=await browser.newContext({ viewport:{ width:1200, height:800 }, deviceScaleFactor:1 }), p=await ctx.newPage(); await p.goto(`${base}/apps/site/404.html`);
  await p.evaluate(async ()=>{ for(const [fam,file,w] of [['Literata','literata-latin','300 400'],['Inter','inter-latin','400 600']]){
    const f=new FontFace(fam, `url(/apps/site/fonts/${file}.woff2)`, { weight:w }); await f.load(); document.fonts.add(f); } });
  const r=await p.evaluate(async BUDGET=>{
    const W=1200, H=630, c=document.createElement('canvas'); c.width=W; c.height=H; const g=c.getContext('2d');
    const bg=g.createLinearGradient(0,0,0,H); bg.addColorStop(0,'#173430'); bg.addColorStop(1,'#08110f'); g.fillStyle=bg; g.fillRect(0,0,W,H);
    const rows=7, rh=H/rows, chord=new Set([1,3,5]), sound=3;   // a field of seven notes: the chord's three framed, one of them sounding
    for(let i=0;i<rows;i++){ const y=i*rh; g.fillStyle= i%2 ? 'rgba(255,255,255,0.035)' : 'rgba(255,255,255,0.015)'; g.fillRect(0,y,W,rh);
      if(chord.has(i)){ g.fillStyle='rgba(111,224,204,0.10)'; g.fillRect(0,y,W,rh); g.strokeStyle='rgba(111,224,204,0.75)'; g.lineWidth=3; g.strokeRect(5,y+4,W-10,rh-8); }
      if(i===sound){ const a=g.createLinearGradient(0,0,W,0); a.addColorStop(0,'rgba(255,196,106,0)'); a.addColorStop(0.5,'rgba(255,196,106,0.55)'); a.addColorStop(1,'rgba(255,196,106,0)'); g.fillStyle=a; g.fillRect(8,y+7,W-16,rh-14); } }
    const rg=g.createRadialGradient(W/2, H*0.5, 40, W/2, H*0.5, W*0.55); rg.addColorStop(0,'rgba(8,17,15,0.86)'); rg.addColorStop(0.6,'rgba(8,17,15,0.6)'); rg.addColorStop(1,'rgba(8,17,15,0.15)');
    g.fillStyle=rg; g.fillRect(0,0,W,H);
    const dots=[[-34,0,7],[-17,-11,7],[0,-19,10],[17,-11,7],[34,0,7]], ox=600, oy=212;
    for(const [x,y,rr] of dots){ const mid=x===0; g.shadowBlur= mid ? 30 : 0; g.shadowColor='rgba(255,180,74,0.9)'; g.fillStyle= mid ? '#ffc46a' : 'rgba(246,241,232,0.8)';
      g.beginPath(); g.arc(ox+x*1.6, oy+y*1.6, rr*0.8, 0, 7); g.fill(); }
    g.shadowBlur=0; g.strokeStyle='#6fe0cc'; g.lineWidth=4; g.beginPath(); g.arc(ox, oy-19*1.6, 15, 0, 7); g.stroke();   // the chord's ring (Jam's icon)
    g.shadowBlur=18; g.shadowColor='rgba(0,0,0,0.6)'; g.fillStyle='#f6f1e8'; g.textAlign='center'; g.textBaseline='alphabetic';
    g.font='300 100px Literata'; g.letterSpacing='4px'; g.fillText('hand·song', 600, 330);
    g.font='600 30px Inter'; g.letterSpacing='12px'; g.fillStyle='#6fe0cc'; g.fillText('JAM', 606, 382);
    g.font='400 34px Inter'; g.letterSpacing='0.5px'; g.fillStyle='#ece4d6'; g.fillText('Play along with any song, with your hands', 600, 450);
    g.font='400 24px Inter'; g.fillStyle='#ffc46a'; g.fillText('Jam hears the key and chords · free · in your browser', 600, 496);
    const size=u=>Math.floor((u.length-u.indexOf(',')-1)*3/4);
    for(let q=0.9;q>0.3;q-=0.04){ const u=c.toDataURL('image/jpeg', q); if(size(u)<=BUDGET) return { u, q:+q.toFixed(2), n:size(u) }; } return null; }, 150*1024);
  if(!r) throw new Error('jam-share: no encoding under 150 KB');
  await writeFile(path.join(ROOT,'apps/jam/icons/og.jpg'), dataBuf(r.u)); await writeFile(path.join(ROOT,'apps/site/img/jam-og.jpg'), dataBuf(r.u));   // SITE-24: also the site's /jam/ page
  log(`jam-share: apps/jam/icons/og.jpg + apps/site/img/jam-og.jpg quality ${r.q}, ${r.n} bytes`); await ctx.close();
}
/* NIGHT-17: Handsong Night's link picture (under a night.handsong.app link): 1200 × 630, the forest frame (the cached render, as the site's og.jpg)
   under Night's emblem (the green-lit centre, as its app icon), the wordmark, «night» and two lines; ≤ 150 KB */
/* SPACE-5: the same composition for Handsong Space (apps/space/icons/og.jpg): its own word and lines; Night's call passes nothing and draws as before */
const NIGHT_SHARE=Object.freeze({ tag:'night-share', word:'NIGHT', l1:'Quiet music you play with your hands', l2:'A night forest · free · in your browser', out:'apps/night/icons/og.jpg' });
const SPACE_SHARE=Object.freeze({ tag:'space-share', word:'SPACE', l1:'Music played with the hands, for events and spaces', l2:'An interactive stand · a camera and a screen', out:'apps/space/icons/og.jpg' });
async function nightShare(o=NIGHT_SHARE){
  if(!(await exists(RAW))) await renderForest();
  const ctx=await browser.newContext({ viewport:{ width:1200, height:800 }, deviceScaleFactor:1 }), p=await ctx.newPage(); await p.goto(`${base}/apps/site/404.html`);
  await p.evaluate(async ()=>{ for(const [fam,file,w] of [['Literata','literata-latin','300 400'],['Inter','inter-latin','400 600']]){
    const f=new FontFace(fam, `url(/apps/site/fonts/${file}.woff2)`, { weight:w }); await f.load(); document.fonts.add(f); } });
  const r=await p.evaluate(async ([BUDGET, O])=>{
    const img=await new Promise((res,rej)=>{ const i=new Image(); i.onload=()=>res(i); i.onerror=rej; i.src='/tools/.site-src/forest-raw.png'; });
    const W=1200, H=630, c=document.createElement('canvas'); c.width=W; c.height=H; const g=c.getContext('2d');
    const sh=img.height*0.9, sw=sh*W/H, sx=Math.max(0, Math.min(img.width-sw, img.width*0.47-sw/2)), sy=Math.max(0, Math.min(img.height-sh, img.height*0.55-sh/2));
    g.filter='brightness(1.3) contrast(1.04) saturate(1.08)'; g.drawImage(img, sx, sy, sw, sh, 0, 0, W, H); g.filter='none';
    const rg=g.createRadialGradient(W/2, H*0.48, 40, W/2, H*0.48, W*0.6); rg.addColorStop(0,'rgba(6,10,18,0.72)'); rg.addColorStop(0.6,'rgba(6,10,18,0.45)'); rg.addColorStop(1,'rgba(6,10,18,0.25)');
    g.fillStyle=rg; g.fillRect(0,0,W,H);
    const dots=[[-34,0,7],[-17,-11,7],[0,-19,10],[17,-11,7],[34,0,7]], ox=600, oy=214;
    for(const [x,y,rr] of dots){ const mid=x===0; g.shadowBlur= mid ? 34 : 0; g.shadowColor='rgba(190,240,120,0.95)'; g.fillStyle= mid ? '#e4f8a8' : 'rgba(200,204,212,0.85)';
      g.beginPath(); g.arc(ox+x*1.6, oy+y*1.6, rr*0.8, 0, 7); g.fill(); }
    g.shadowBlur=18; g.shadowColor='rgba(0,0,0,0.6)'; g.fillStyle='#f3f4f6'; g.textAlign='center'; g.textBaseline='alphabetic';
    g.font='300 104px Literata'; g.letterSpacing='4px'; g.fillText('hand·song', 600, 340);
    g.font='400 30px Inter'; g.letterSpacing='14px'; g.fillStyle='#d9f3a0'; g.fillText(O.word, 607, 392);
    g.font='400 32px Inter'; g.letterSpacing='0.5px'; g.fillStyle='#e6e8ec'; g.fillText(O.l1, 600, 462);
    g.font='400 23px Inter'; g.fillStyle='#c9d0da'; g.fillText(O.l2, 600, 506);
    const size=u=>Math.floor((u.length-u.indexOf(',')-1)*3/4);
    for(let q=0.9;q>0.3;q-=0.04){ const u=c.toDataURL('image/jpeg', q); if(size(u)<=BUDGET) return { u, q:+q.toFixed(2), n:size(u) }; } return null; }, [150*1024, o]);
  if(!r) throw new Error(o.tag+': no encoding under 150 KB');
  await writeFile(path.join(ROOT,o.out), dataBuf(r.u)); log(`${o.tag}: ${o.out} quality ${r.q}, ${r.n} bytes`); await ctx.close();
}
/* SPACE-20: Space's link picture in its own look (SPACE-18): the forest frame under a warm dark veil, the stand's mark — the open ring with the amber
   dot in its gap — beside «space», a small «hand·song», then two lines; Inter (Space's own face, apps/space/fonts/inter); ≤ 150 KB */
async function spaceShare(o=SPACE_SHARE){
  if(!(await exists(RAW))) await renderForest();
  const ctx=await browser.newContext({ viewport:{ width:1200, height:800 }, deviceScaleFactor:1 }), p=await ctx.newPage(); await p.goto(`${base}/apps/site/404.html`);
  await p.evaluate(async ()=>{ const f=new FontFace('Space Inter', 'url(/apps/space/fonts/inter/inter-latin.woff2)', { weight:'100 900' }); await f.load(); document.fonts.add(f); });
  const r=await p.evaluate(async ([BUDGET, O])=>{
    const img=await new Promise((res,rej)=>{ const i=new Image(); i.onload=()=>res(i); i.onerror=rej; i.src='/tools/.site-src/forest-raw.png'; });
    const W=1200, H=630, c=document.createElement('canvas'); c.width=W; c.height=H; const g=c.getContext('2d');
    const sh=img.height*0.9, sw=sh*W/H, sx=Math.max(0, Math.min(img.width-sw, img.width*0.47-sw/2)), sy=Math.max(0, Math.min(img.height-sh, img.height*0.55-sh/2));
    g.filter='brightness(1.15) contrast(1.04) saturate(0.85)'; g.drawImage(img, sx, sy, sw, sh, 0, 0, W, H); g.filter='none';
    const rg=g.createRadialGradient(W/2, H*0.45, 40, W/2, H*0.45, W*0.62); rg.addColorStop(0,'rgba(8,7,6,0.80)'); rg.addColorStop(0.6,'rgba(8,7,6,0.55)'); rg.addColorStop(1,'rgba(8,7,6,0.35)');
    g.fillStyle=rg; g.fillRect(0,0,W,H);
    /* the mark (units of 100 → k px): ring centre 50, 51.2, radius 40, stroke 11, the gap at the top; the dot at 50, 12, r 10 */
    g.font='750 132px "Space Inter"'; g.letterSpacing='-4px'; const ww=g.measureText('space').width, k=1.3, mw=100*k, gap=34, x0=(W-(mw+gap+ww))/2, base=300, mx=x0, my=base-0.92*mw;
    const cx=mx+50*k, cy=my+51.2*k, half=Math.asin(19/40);
    g.strokeStyle='#f6f1e8'; g.lineWidth=11*k; g.lineCap='round'; g.beginPath(); g.arc(cx, cy, 40*k, -Math.PI/2+half, 1.5*Math.PI-half); g.stroke();
    g.shadowBlur=40; g.shadowColor='rgba(255,201,120,0.9)'; g.fillStyle='#ffc978'; g.beginPath(); g.arc(mx+50*k, my+12*k, 10*k, 0, 7); g.fill(); g.shadowBlur=0;
    g.textAlign='left'; g.textBaseline='alphabetic'; g.fillStyle='#f6f1e8'; g.shadowBlur=18; g.shadowColor='rgba(0,0,0,0.6)'; g.fillText('space', x0+mw+gap, base);
    g.font='600 30px "Space Inter"'; g.letterSpacing='4px'; g.fillStyle='#b9b2a6'; g.textAlign='center'; g.fillText('hand·song', W/2, base+58);
    g.font='500 34px "Space Inter"'; g.letterSpacing='0px'; g.fillStyle='#f3efe8'; g.fillText(O.l1, W/2, base+150);
    g.font='400 24px "Space Inter"'; g.fillStyle='#ffc978'; g.fillText(O.l2, W/2, base+196);
    const size=u=>Math.floor((u.length-u.indexOf(',')-1)*3/4);
    for(let q=0.9;q>0.3;q-=0.04){ const u=c.toDataURL('image/jpeg', q); if(size(u)<=BUDGET) return { u, q:+q.toFixed(2), n:size(u) }; } return null; }, [150*1024, o]);
  if(!r) throw new Error(o.tag+': no encoding under 150 KB');
  await writeFile(path.join(ROOT,o.out), dataBuf(r.u)); log(`${o.tag}: ${o.out} quality ${r.q}, ${r.n} bytes`); await ctx.close();
}
async function capture(name, url, ready){
  const ctx=await browser.newContext({ viewport:{ width:390, height:607 }, deviceScaleFactor:2, locale:'en-US', isMobile:true, hasTouch:true });
  const p=await ctx.newPage(); await p.goto(url, { waitUntil:'networkidle', timeout:90e3 }); if(ready) await p.waitForSelector(ready, { state:'visible', timeout:60e3 }); await p.waitForTimeout(2500);
  const png=await p.screenshot({ type:'png' }); await writeFile(path.join(SRC,name+'-raw.png'), png); await ctx.close();
  const c2=await browser.newContext({ viewport:{ width:800, height:800 } }), q=await c2.newPage(); await q.goto(`${base}/apps/site/404.html`);
  const r=await q.evaluate(async ([BUDGET, RAWURL])=>{ const img=await new Promise((r,j)=>{ const i=new Image(); i.onload=()=>r(i); i.onerror=j; i.src=RAWURL; });
    const c=document.createElement('canvas'); c.width=740; c.height=1151; c.getContext('2d').drawImage(img,0,0,img.width,img.height,0,0,740,1151);
    const size=u=>Math.floor((u.length-u.indexOf(',')-1)*3/4), enc=t=>{ for(let q=0.9;q>0.3;q-=0.04){ const u=c.toDataURL(t,q); if(size(u)<=BUDGET) return { u, q:+q.toFixed(2), n:size(u) }; } return null; };
    return { webp:enc('image/webp'), jpg:enc('image/jpeg') }; }, [CARD_BUDGET, `/tools/.site-src/${name}-raw.png`]);
  for(const [k,e] of Object.entries(r)){ if(!e) throw new Error(name+'-card: no encoding under budget'); await writeFile(path.join(OUT,name+'-card.'+k), dataBuf(e.u)); log(`${name}-card.${k}: quality ${e.q}, ${e.n} bytes`); }
  await c2.close();
}

/* SITE-16: the Space picture — the stand itself (apps/space/ from this repository), its waiting screen in the Beam look over the forest room,
   the ring mark and the demo hand, one per site language (the screen's words are the page's); 1280 × 720 → 720 × 405, WebP ≤ 60 KB, JPG ≤ 70 KB */
async function spaceWall(){
  const sb=await chromium.launch({ channel:'chrome', headless:true, args:['--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream','--autoplay-policy=no-user-gesture-required','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'] });   // the room needs WebGL in headless
  try{ for(const lang of ['en','ru']){
    const ctx=await sb.newContext({ viewport:{ width:1280, height:720 }, deviceScaleFactor:1, locale:lang==='ru' ? 'ru-RU' : 'en-US' }); await ctx.grantPermissions(['camera'], { origin:base });
    await ctx.addInitScript(L=>{ try{ localStorage.setItem('handsong.space.standTheme','beam'); localStorage.setItem('handsong.space.standBackdrop','room'); localStorage.setItem('handsong.space.lang', L); }catch(e){} }, lang);
    const p=await ctx.newPage(); await p.goto(`${base}/apps/space/`, { waitUntil:'load', timeout:120e3 });
    await p.waitForFunction(()=>window.__nightBoot && window.__nightBoot.state().done, null, { timeout:300e3 });
    let began=false;   // a busy machine may time the fake camera out: Begin again (as a person would), at most 4 tries
    for(let k=0;k<4 && !began;k++){ await p.click('#nightBegin', { force:true }); began=await p.waitForFunction(()=>!document.getElementById('start').classList.contains('on'), null, { timeout:75e3 }).then(()=>true, ()=>false); }
    if(!began) throw new Error('space-wall: the stand did not start after 4 tries');
    const opened=await p.evaluate(async ()=>{ const S=await import('/apps/space/scene/host.js'); for(let i=0;i<1200;i++){ if(!S.sceneInfo().opening && S.sceneInfo().rendered) return true; await new Promise(r=>setTimeout(r,100)); } return false; });
    if(!opened) throw new Error('space-wall: the room did not open in 120 s');
    await p.waitForTimeout(9000);   // the room opened, the demo hand up
    const png=await p.screenshot({ type:'png' }); await writeFile(path.join(SRC,'space-wall-'+lang+'-raw.png'), png); await ctx.close();
    const c2=await browser.newContext({ viewport:{ width:800, height:600 } }), q=await c2.newPage(); await q.goto(`${base}/apps/site/404.html`);
    const r=await q.evaluate(async RAWURL=>{ const img=await new Promise((r,j)=>{ const i=new Image(); i.onload=()=>r(i); i.onerror=j; i.src=RAWURL; });
      const c=document.createElement('canvas'); c.width=720; c.height=405; const g=c.getContext('2d'); g.imageSmoothingQuality='high'; g.drawImage(img,0,0,img.width,img.height,0,0,720,405);
      const size=u=>Math.floor((u.length-u.indexOf(',')-1)*3/4), enc=(t,B)=>{ for(let q=0.92;q>0.3;q-=0.04){ const u=c.toDataURL(t,q); if(size(u)<=B) return { u, q:+q.toFixed(2), n:size(u) }; } return null; };
      return { webp:enc('image/webp',60*1024), jpg:enc('image/jpeg',70*1024) }; }, `/tools/.site-src/space-wall-${lang}-raw.png`);
    for(const [k,e] of Object.entries(r)){ if(!e) throw new Error('space-wall: no encoding under budget'); await writeFile(path.join(OUT,`space-wall-${lang}.${k}`), dataBuf(e.u)); log(`space-wall-${lang}.${k}: quality ${e.q}, ${e.n} bytes`); }
    await c2.close();
  } } finally { await sb.close(); }
}

/* the favicons from the emblem's SVG: PNG 32, the apple touch icon 180, and favicon.ico holding the 32 px PNG */
async function icons(){
  const ctx=await browser.newContext({ viewport:{ width:400, height:400 } }), p=await ctx.newPage(); await p.goto(`${base}/apps/site/404.html`);
  const r=await p.evaluate(async ()=>{ const img=await new Promise((r,j)=>{ const i=new Image(); i.onload=()=>r(i); i.onerror=j; i.src='/apps/site/favicon.svg'; });   // same origin (the page's CSP allows only 'self')
    const at=(n,pad)=>{ const c=document.createElement('canvas'); c.width=c.height=n; const g=c.getContext('2d'); if(pad){ g.fillStyle='#0f1012'; g.fillRect(0,0,n,n); } g.drawImage(img,pad,pad,n-2*pad,n-2*pad); return c.toDataURL('image/png'); };
    return { p32:at(32,0), p180:at(180,14) }; });
  const p32=dataBuf(r.p32); await writeFile(path.join(OUT,'icon-32.png'), p32); await writeFile(path.join(OUT,'apple-touch-icon.png'), dataBuf(r.p180));
  const head=Buffer.alloc(22); head.writeUInt16LE(0,0); head.writeUInt16LE(1,2); head.writeUInt16LE(1,4);   // ICONDIR, one image
  head.writeUInt8(32,6); head.writeUInt8(32,7); head.writeUInt8(0,8); head.writeUInt8(0,9); head.writeUInt16LE(1,10); head.writeUInt16LE(32,12); head.writeUInt32LE(p32.length,14); head.writeUInt32LE(22,18);
  await writeFile(path.join(ROOT,'apps/site/favicon.ico'), Buffer.concat([head,p32]));
  log(`icons: icon-32.png ${p32.length} bytes, apple-touch-icon.png, favicon.ico`); await ctx.close();
}

try{
  if(want('forest')){ if(FRESH || !(await exists(RAW))) await renderForest(); else log('forest frame from the cache (--fresh renders again)'); await compose(); }
  if(want('demo')) await demo();
  if(want('light')) await light();   // SITE-4
  if(want('jam')) await jam();   // SITE-23
  if(want('icons')) await icons();
  if(want('space-wall')) await spaceWall();   // SITE-16
  if(ONLY==='video') await videos();
  if(ONLY==='night-share') await nightShare();   // NIGHT-17: only when asked
  if(ONLY==='space-share') await spaceShare();   // SPACE-5; SPACE-20: Space's own mark and look
  if(ONLY==='jam-share') await jamShare();   // JAM-10: only when asked
  if(ONLY==='share') await share();   // LIGHT-25: only when asked   // SITE-8: only when asked (it needs the clip from tools/perform)
} finally { await browser.close().catch(()=>{}); srv.close(); }
