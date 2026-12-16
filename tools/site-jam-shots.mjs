/* SITE-24 — JAM'S PAGE PICTURES: real screenshots of Handsong playing along (apps/light/?jam since LIGHT-33; Handsong Jam's apps/jam/ before), English and Russian, for handsong.app/play/#along (until LIGHT-33 /jam/) (dev tool; nothing
   here ships but its pictures). Jam in headless Chrome with a fake camera (the guide's dark warm ground, tools/site-guide-shots.mjs); what Jam
   «hears» is fed as spectra through the probe's feed (the same path a microphone takes after the analyser), so the pill, the field and the
   chord's glow are Jam's own; the sounding notes are drawn by boot's lightHandsShownDbg (nothing sounds). The control bar is hidden in the
   play shots (it shows only while no hand plays). Each shot: 1280 × 720 → apps/site/img/jam/<lang>-<shot>.webp/.jpg at 960 × 540
   (webp ≤ 70 KB, jpg ≤ 90 KB).
     node tools/site-jam-shots.mjs [--only en|ru] [--shot field|rect|sheet|ask] (the sheet's shot makes «help» too)
   Every wait has an upper limit and fails there. */
import http from 'node:http';
import { readFile, writeFile, mkdir, stat } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';

const ROOT=path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), OUT=path.join(ROOT,'apps/site/img/jam'), WORK=path.join(ROOT,'tools/.out/perform');
const argv=process.argv.slice(2), opt=k=>argv.includes(k) ? argv[argv.indexOf(k)+1] : null, ONLY=opt('--only'), SHOT=opt('--shot');
const LANGS=ONLY ? [ONLY] : ['en','ru'], VIEW={ width:1280, height:720 }, log=s=>console.log('[jam-shots] '+s), want=id=>!SHOT || SHOT===id;
const MIME={ '.html':'text/html; charset=utf-8', '.js':'text/javascript; charset=utf-8', '.mjs':'text/javascript; charset=utf-8', '.css':'text/css; charset=utf-8',
  '.json':'application/json', '.png':'image/png', '.svg':'image/svg+xml', '.woff2':'font/woff2', '.wasm':'application/wasm', '.jpg':'image/jpeg', '.task':'application/octet-stream' };
function serve(){
  const srv=http.createServer(async (q,r)=>{ try{ const u=new URL(q.url,'http://x'); let f=path.join(ROOT,decodeURIComponent(u.pathname)); if(!f.startsWith(ROOT)){ r.writeHead(403); r.end(); return; }
    if((await stat(f)).isDirectory()) f=path.join(f,'index.html');
    const b=await readFile(f); r.writeHead(200,{ 'content-type':MIME[path.extname(f).toLowerCase()]||'application/octet-stream', 'cache-control':'no-store' }); r.end(b); }
    catch(e){ r.writeHead(404); r.end(); } });
  return new Promise(res=>srv.listen(0,'127.0.0.1',()=>res(srv)));
}
/* the fake camera's picture: the guide's still warm ground */
async function background(file){
  if(existsSync(file)) return;
  const w=1280, h=720, Y=Buffer.alloc(w*h), U=Buffer.alloc(w*h/4), V=Buffer.alloc(w*h/4);
  const rgb=(x,y)=>{ const dx=(x/w-0.5)*1.25, dy=(y/h-0.42), d=Math.min(1, Math.hypot(dx,dy)/0.75), k=1-d*d*(3-2*d); const a=[22,18,15], b=[78,62,48]; return a.map((v,i)=>v+(b[i]-v)*k); };
  for(let y=0;y<h;y++) for(let x=0;x<w;x++){ const [r,g,b]=rgb(x,y); Y[y*w+x]=Math.round(0.299*r+0.587*g+0.114*b);
    if(!(x&1) && !(y&1)){ const i=(y>>1)*(w>>1)+(x>>1); U[i]=Math.round(128-0.168736*r-0.331264*g+0.5*b); V[i]=Math.round(128+0.5*r-0.418688*g-0.081312*b); } }
  const fr=Buffer.concat([Buffer.from('FRAME\n'), Y, U, V]);
  await writeFile(file, Buffer.concat([Buffer.from(`YUV4MPEG2 W${w} H${h} F30:1 Ip A1:1 C420jpeg\n`), fr, fr]));
}
const until=async (page, fn, arg, ms, what)=>{ const t0=Date.now(); for(;;){ const v=await page.evaluate(fn, arg).catch(()=>false); if(v) return v; if(Date.now()-t0>ms) throw new Error(`timed out after ${ms} ms: ${what}`); await new Promise(r=>setTimeout(r,200)); } };

/* in the page: C major heard (a progression), then the chord `ch` held; the field `field`; notes drawn as played on the pitch classes `on` */
async function scene(page, { field, ch, on, tab }){
  return page.evaluate(async ({ field, ch, on, tab })=>{
    const L=await import('/apps/light/listen.js'), F=await import('/tools/probes/light/listen.js'), Cn=await import('/apps/light/controls.js'), B=await import('/apps/light/boot.js'),
      Sc=await import('/core/scales.js'), St=await import('/core/state.js'), A=await import('/core/audio.js'), J=await import('/apps/light/jam.js');
    B.lightHandsShownDbg(null); L.listenStop(true); L.listenResetDbg();
    if(tab){ const g=A.AC.createGain(); L.listenTabDbg(g); L.listenPlaysDbg(true); }   // the sheet reads «a browser tab» Jam plays ahead (a silent node stands for it; nothing is shared)
    F.feed(F.C_MAJ, 10); const spec=F.spectrum(ch); for(let i=0;i<20;i++) L.listenFeedDbg(spec, 0.1);
    await new Promise(r=>setTimeout(r, 400)); J.jamApplyDbg();
    Cn.setField(field); await new Promise(r=>setTimeout(r, 200));
    const s=Sc.CUR(), pc=deg=>((Sc.viewKey(s)+Sc.IVX(s)[deg])%12+12)%12, hands=[];
    if(Sc.rectGrid()){ const RL=Sc.rectLayout(), base=Sc.rectBase(St.rectOctReg('ld')), mid=Math.floor(RL.bands/2)-RL.regBands;
      for(const [wi, w] of on.entries()){ let best=null; const aim=mid+wi; for(let r=0;r<RL.bands-RL.regBands;r++) for(let f=0;f<RL.k;f++){ const g=r*RL.k+f, n=Sc.rectNoteAt(g,base); if(pc(n.deg)===w && (!best || Math.abs(r-aim)<Math.abs(best.r-aim))) best={ r, g, deg:n.deg, f }; }
        if(best) hands.push({ key:'h'+w, play:true, pinch:true, zone:'ld', fn:'note', fing:{ [best.f]:{ slot:best.g, deg:best.deg } }, lm:null }); } }
    else for(const w of on){ const deg=Sc.IVX(s).findIndex((_,d)=>pc(d)===w); if(deg>=0) hands.push({ key:'h'+w, play:true, pinch:true, zone:'ld', fn:'note', fing:{ 0:{ slot:-1, deg } }, lm:null }); }
    B.lightHandsShownDbg(hands.length ? hands : null);
    await new Promise(r=>setTimeout(r, 300));
    return { pill:J.jamDbg().pill, chord:L.listenState().chord, scale:St.scaleId, tonic:St.tonic, hands:hands.length, kind:L.listenKind() };
  }, { field, ch, on, tab });
}
const AM=[45, 57, 60, 64, 69];   // A minor: A2 under A3 C4 E4 A4

await mkdir(OUT,{ recursive:true });
const BG=path.join(WORK,'bg-1280x720-30.y4m'); await mkdir(WORK,{ recursive:true }); await background(BG);
const srv=await serve(), base=`http://127.0.0.1:${srv.address().port}`;
const browser=await chromium.launch({ channel:'chrome', headless:true, args:['--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream','--use-file-for-fake-video-capture='+BG,
  '--autoplay-policy=no-user-gesture-required','--disable-background-timer-throttling','--disable-renderer-backgrounding'] });
let failed=false; const made=[];
try{
  for(const lang of LANGS){
    const ctx=await browser.newContext({ viewport:VIEW, screen:VIEW, deviceScaleFactor:1, locale: lang==='ru' ? 'ru-RU' : 'en-US' });
    await ctx.grantPermissions(['camera'], { origin:base });
    await ctx.addInitScript(()=>{ try{ for(const k of ['lightCards','lightHandOffered','lightClipHint','jamLearn']) localStorage.setItem('handsong.jam.'+k,'1');
      localStorage.setItem('handsong.jam.lightHand', JSON.stringify({})); }catch(e){} });
    const page=await ctx.newPage(), errs=[], conv=await ctx.newPage();
    page.on('pageerror', e=>errs.push(String(e))); page.on('console', m=>{ if(m.type()==='error' && !m.text().includes('404')) errs.push(m.text()); });
    const save=async id=>{ const png=(await page.screenshot({ type:'png' })).toString('base64');
      const r=await conv.evaluate(async b64=>{ const img=new Image(); img.src='data:image/png;base64,'+b64; await img.decode();
        const c=document.createElement('canvas'); c.width=960; c.height=540; const g=c.getContext('2d'); g.imageSmoothingQuality='high'; g.drawImage(img,0,0,960,540);
        const size=u=>Math.round((u.length-u.indexOf(',')-1)*3/4);
        const enc=(type,budget)=>{ for(let q=0.9;q>0.3;q-=0.04){ const u=c.toDataURL(type,q); if(size(u)<=budget) return { u, q:+q.toFixed(2), n:size(u) }; } return null; };
        return { webp:enc('image/webp',70*1024), jpg:enc('image/jpeg',90*1024) }; }, png);
      if(!r.webp || !r.jpg){ log(`  ${lang}-${id}: over budget`); failed=true; return; }
      for(const k of ['webp','jpg']) await writeFile(path.join(OUT,`${lang}-${id}.${k}`), Buffer.from(r[k].u.split(',')[1],'base64'));
      made.push(`${lang}-${id}`); log(`  ${lang}-${id}: webp ${Math.round(r.webp.n/1024)} KB (q ${r.webp.q}), jpg ${Math.round(r.jpg.n/1024)} KB (q ${r.jpg.q})`); };
    await page.goto(`${base}/apps/light/?jam`, { waitUntil:'load', timeout:60000 });
    await page.evaluate(async ()=>{ const M=await import('/core/vendor/mediapipe/0.10.35/vision_bundle.mjs');
      M.HandLandmarker.prototype.detectForVideo=function(){ return { landmarks:[], handednesses:[], handedness:[], worldLandmarks:[] }; }; });   // no hand found: the field is drawn by the shots alone
    await page.selectOption('#lightLang', lang); await page.waitForTimeout(600);
    await page.click('#startBtn');
    await until(page, async ()=>{ const b=await import('/apps/light/boot.js'); return b.lightStarted(); }, null, 120000, 'Jam started');
    await page.evaluate(async ()=>{ (await import('/apps/light/learn.js')).learnEnd(); await (await import('/apps/light/jamdoor.js')).jamLoad(); });   // LIGHT-33: the listening loads when asked (?jam)
    /* the card that asks what to listen to (the first time after the lesson) */
    await until(page, ()=>!document.getElementById('jamAsk').hidden, null, 15000, 'the card asks what to listen to');
    await page.waitForTimeout(400); if(want('ask')) await save('ask');
    await page.click('#jamAskLater'); await page.waitForTimeout(300);
    await page.evaluate(async ()=>{ (await import('/apps/light/jam.js')).jamPrefsDbg({ field:'scale' }); });   // the whole scale: the chord's frames among all seven notes
    /* the field, one note a band: A minor heard in C major, a hand on A (in the chord) */
    const hideCtl=await page.addStyleTag({ content:'#lightCtl{ display:none !important; } #jamPill[hidden]{ display:flex !important; } #jamToast{ display:none !important; }' });   // as while a hand plays: no bar, the pill shown
    for(const [id, field, on] of [['field','rows',[9]], ['rect','rect',[9,4]]]){ if(!want(id)) continue;
      const r=await scene(page, { field, ch:AM, on });
      if(!r.chord || r.chord.root!==9 || r.hands<1 || r.tonic!==0){ log(`  ${lang}-${id}: the scene is wrong ${JSON.stringify(r)}`); failed=true; continue; }
      await page.waitForTimeout(700); await save(id); }
    /* the Listen sheet while a tab is heard */
    if(want('sheet')){ await page.evaluate(async ()=>{ (await import('/apps/light/boot.js')).lightHandsShownDbg(null); });
      await hideCtl.evaluate(e=>e.remove());
      const r=await scene(page, { field:'rows', ch:AM, on:[], tab:true });
      await page.evaluate(async ()=>{ (await import('/apps/light/controls.js')).lightControlsOpenDbg('listen'); });
      await until(page, ()=>!document.getElementById('lightSheet').hidden, null, 5000, 'the sheet open'); await page.waitForTimeout(500);
      if(r.kind!=='tab'){ log(`  ${lang}-sheet: the source reads ${r.kind}`); failed=true; } else await save('sheet');
      /* the same sheet at «Jam hears» and the Help's four levels */
      const ok=await page.evaluate(()=>{ const B=document.getElementById('lightSheetBody'), segs=[...B.querySelectorAll('.light-seg')].filter(g=>g.querySelectorAll('button').length===4);
        if(!segs.length) return false; const g=segs[0]; let el=g.parentElement;
        while(el && !(el.scrollHeight>el.clientHeight+2 && /(auto|scroll)/.test(getComputedStyle(el).overflowY))) el=el.parentElement;   // the sheet's own scroller
        if(!el) return false; el.scrollTop+=g.getBoundingClientRect().top-el.getBoundingClientRect().top-150; return true; });
      await page.waitForTimeout(400); if(!ok){ log(`  ${lang}-help: no Help with four levels`); failed=true; } else await save('help');
      await page.evaluate(async ()=>{ (await import('/apps/light/controls.js')).lightControlsOpenDbg(null); const L=await import('/apps/light/listen.js'); L.listenPlaysDbg(false); L.listenTabDbg(null); }); }
    if(errs.length){ log(`  ${lang} PAGE ERRORS ${[...new Set(errs)].slice(0,5).join(' | ')}`); failed=true; }
    await ctx.close();
  }
} catch(e){ log('FAILED: '+(e&&e.stack||e)); failed=true; }
finally{ await browser.close().catch(()=>{}); srv.close(); }
log(`${made.length} pictures`);
log(failed ? 'NOT A PASS — see above' : 'PASS');
process.exit(failed ? 1 : 0);
