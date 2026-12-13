/* JAM-1 — JAM'S SCREENS, CAPTURED (a dev tool: its own static server, a fresh headless Chrome with the fake camera AND the fake microphone — Chrome's
   test beep — never the person's browser data). Writes tools/.out/jam1/snap-<viewport>-<screen>.png and prints one line per step:
   the start card; after Play, the card that asks once; «Listen with the microphone» (the fake microphone really opened: the source reads 'mic', the
   level moves); then the microphone stopped and a C major progression fed through the app's own hearing step (the probe's spectra): the pill
   names the key and chord, the field follows, the chord glows; the controls with Jam's line; the listening sheet. Every wait has an upper limit.
     node tools/jam-snap.mjs            laptop 1280×800 and phone 390×844 */
import http from 'node:http';
import { readFile, mkdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';

const ROOT=path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), OUT=path.join(ROOT,'tools','.out','jam1');
const MIME={ '.html':'text/html; charset=utf-8', '.js':'text/javascript; charset=utf-8', '.mjs':'text/javascript; charset=utf-8', '.json':'application/json; charset=utf-8', '.css':'text/css; charset=utf-8',
  '.png':'image/png', '.jpg':'image/jpeg', '.svg':'image/svg+xml', '.woff2':'font/woff2', '.wasm':'application/wasm', '.task':'application/octet-stream' };
const srv=http.createServer(async (q,r)=>{ let p=decodeURIComponent(new URL(q.url,'http://x').pathname); if(p.endsWith('/')) p+='index.html';
  try{ const b=await readFile(path.join(ROOT,p)); r.writeHead(200,{ 'content-type':MIME[path.extname(p).toLowerCase()]||'application/octet-stream', 'cache-control':'no-store' }); r.end(b); }catch(e){ r.writeHead(404); r.end(); } });
await new Promise(res=>srv.listen(0,'127.0.0.1',res)); const origin=`http://127.0.0.1:${srv.address().port}`;
await mkdir(OUT, { recursive:true });
const browser=await chromium.launch({ channel:'chrome', headless:true, args:['--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream','--autoplay-policy=no-user-gesture-required','--disable-background-timer-throttling','--disable-renderer-backgrounding'] });
let bad=0; const say=(ok, s)=>{ if(!ok) bad++; console.log(`[jam-snap] ${ok ? 'ok  ' : 'FAIL'} ${s}`); };
const until=async (p, fn, arg, ms)=>{ const t0=Date.now(); while(Date.now()-t0<ms){ if(await p.evaluate(fn, arg).catch(()=>false)) return true; await new Promise(r=>setTimeout(r,200)); } return false; };
try{
  for(const [name, vp] of [['laptop', { width:1280, height:800 }], ['phone', { width:390, height:844 }]]){
    const ctx=await browser.newContext({ viewport:vp, deviceScaleFactor: name==='phone' ? 2 : 1, locale: name==='phone' ? 'ru-RU' : 'en-US' });   // both languages seen await ctx.grantPermissions(['camera','microphone'], { origin });
    const p=await ctx.newPage(); const shot=async s=>{ await p.screenshot({ path:path.join(OUT, `snap-${name}-${s}.png`) }); };
    await p.goto(origin+'/apps/jam/index.html'); await p.waitForSelector('#startBtn', { state:'visible', timeout:60e3 }); await p.waitForTimeout(800); await shot('1-start');
    await p.click('#startBtn');
    say(await until(p, async ()=>{ const B=await import('/apps/jam/boot.js'); return B.lightStarted(); }, null, 120e3), `${name}: started`);
    await p.evaluate(async ()=>{ (await import('/apps/jam/learn.js')).learnEnd(); });   // the first start's lesson (the card waits for its end)
    say(await until(p, ()=>!document.getElementById('jamAsk').hidden, null, 15e3), `${name}: the card asks what to listen to`); await p.waitForTimeout(300); await shot('2-ask');
    await p.click('#jamAskMic');
    const mic=await until(p, async ()=>{ const L=await import('/apps/jam/listen.js'); return L.listenKind()==='mic' && L.listenLevel()>-100; }, null, 15e3);
    const lv=await p.evaluate(async ()=>{ const L=await import('/apps/jam/listen.js'); return { kind:L.listenKind(), level:Math.round(L.listenLevel()), err:L.listenError() }; });
    say(mic, `${name}: the fake microphone opened and heard (${JSON.stringify(lv)})`); await p.waitForTimeout(1200); await shot('3-mic');
    const r=await p.evaluate(async ()=>{ const L=await import('/apps/jam/listen.js'), F=await import('/tools/probes/jam/listen.js'); L.listenStop(); L.listenResetDbg(); F.feed(F.C_MAJ, 10); F.feed(F.C_MAJ, 0.6);
      await new Promise(r=>setTimeout(r, 600)); const S=await import('/core/state.js'), J=await import('/apps/jam/jam.js'); return { key:L.listenState().key, scale:S.scaleId, tonic:S.tonic, pill:J.jamDbg().pill }; });
    say(r.key && r.key.tonic===0 && !r.key.minor && r.scale==='major-penta' && r.tonic===0, `${name}: C major fed → ${JSON.stringify(r)}`);
    await p.waitForTimeout(300); await shot('4-heard');
    await p.evaluate(async ()=>{ (await import('/apps/jam/controls.js')).lightControlsOpenDbg('listen'); }); await p.waitForTimeout(500); await shot('5-sheet');
    await p.evaluate(async ()=>{ (await import('/apps/jam/controls.js')).lightControlsOpenDbg(null); }); await p.waitForTimeout(900); await shot('6-controls');
    await ctx.close(); }
}finally{ await browser.close(); srv.close(); }
console.log(`[jam-snap] ${bad ? 'NOT A PASS — '+bad+' step(s) failed' : 'PASS'} — captures in tools/.out/jam1/`);
process.exit(bad ? 1 : 0);
