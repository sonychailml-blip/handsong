/* JAM-10 — WHAT LISTENING COSTS THE MAIN THREAD (a dev measuring tool, not a check: timings vary with the machine; run it on an idle machine).
   Its own static server, a fresh headless Chrome with the fake camera and the fake microphone (Chrome's test beep), Jam started, its lessons
   ended. Two phases of `--sec` seconds each, at CPU slowdown 1× and `--slow` (default 4×, a weak phone): (A) not listening, (B) listening to the
   microphone with Rhythm on (the heaviest). Prints for each: the main thread's listening work (listen.js listenCostDbg: calls, ms per second,
   the longest single block — what can delay a hand's frame or a note's attack), the hands' detection rate (core/vision.js pumpStats) and the
   page's frame gaps (requestAnimationFrame: p95, max).
     node tools/jam-load.mjs [--sec 10] [--slow 4] [--glow 0: the chord's glow off] [--worker 0: the old main-thread hearing] [--rhythm 0] */
import http from 'node:http';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';

const ROOT=path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), argv=process.argv.slice(2), val=(f,d)=>{ const i=argv.indexOf(f); return i>=0 ? +argv[i+1] : d; };
const SEC=val('--sec', 10), SLOW=val('--slow', 4), GLOW=val('--glow', 1), WORKER=val('--worker', 1), RHY=val('--rhythm', 1);
const MIME={ '.html':'text/html; charset=utf-8', '.js':'text/javascript; charset=utf-8', '.mjs':'text/javascript; charset=utf-8', '.json':'application/json; charset=utf-8', '.css':'text/css; charset=utf-8',
  '.png':'image/png', '.jpg':'image/jpeg', '.svg':'image/svg+xml', '.woff2':'font/woff2', '.wasm':'application/wasm', '.task':'application/octet-stream' };
const srv=http.createServer(async (q,r)=>{ let p=decodeURIComponent(new URL(q.url,'http://x').pathname); if(p.endsWith('/')) p+='index.html';
  try{ const b=await readFile(path.join(ROOT,p)); r.writeHead(200,{ 'content-type':MIME[path.extname(p).toLowerCase()]||'application/octet-stream', 'cache-control':'no-store' }); r.end(b); }catch(e){ r.writeHead(404); r.end(); } });
await new Promise(res=>srv.listen(0,'127.0.0.1',res)); const origin=`http://127.0.0.1:${srv.address().port}`;
const browser=await chromium.launch({ channel:'chrome', headless:true, args:['--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream','--autoplay-policy=no-user-gesture-required','--disable-background-timer-throttling','--disable-renderer-backgrounding'] });
let bad=0;
try{
  const ctx=await browser.newContext({ viewport:{ width:1280, height:800 } }), p=await ctx.newPage(), cdp=await ctx.newCDPSession(p);
  await p.goto(origin+'/apps/light/index.html?jam'); await p.waitForSelector('#startBtn', { state:'visible', timeout:60e3 });
  await p.evaluate(()=>{ localStorage.setItem('handsong.light.jamLearn','1'); }); await p.click('#startBtn');
  const t0=Date.now(); while(!(await p.evaluate(async ()=>(await import('/apps/light/boot.js')).lightStarted()).catch(()=>false))){ if(Date.now()-t0>120e3) throw new Error('Jam did not start in 120 s'); await new Promise(r=>setTimeout(r,300)); }
  await p.evaluate(async ()=>{ (await import('/apps/light/learn.js')).learnEnd(); const J=await import('/apps/light/jam.js'); J.jamAskDbg(false); });
  /* one phase: frame gaps over SEC seconds, the listening's cost over the same seconds */
  const phase=async listen=>{
    await p.evaluate(async ([on, glow, worker, rhy])=>{ const L=await import('/apps/light/listen.js'), J=await import('/apps/light/jam.js');
      if(on){ J.jamPrefsDbg({ rhythm: rhy ? 'snap' : 'off', glow:!!glow }); L.listenWorkerSet(!!worker); L.setListenRhythm(!!rhy); if(L.listenKind()!=='mic') await L.listenStart('mic'); } else { L.listenStop(true); L.setListenRhythm(false); } }, [listen, GLOW, WORKER, RHY]);
    await new Promise(r=>setTimeout(r, 2500));
    return p.evaluate(async ([sec, on])=>{ const L=await import('/apps/light/listen.js'), V=await import('/core/vision.js'), d0=V.pumpStats().detected; L.listenCostDbg(true); const gaps=[]; let last=performance.now(), end=last+sec*1000;
      await new Promise(res=>{ const f=t=>{ gaps.push(t-last); last=t; if(t<end) requestAnimationFrame(f); else res(); }; requestAnimationFrame(f); });
      const c=L.listenCostDbg(true), q=a=>{ const s=[...a].sort((x,y)=>x-y); return s[Math.min(s.length-1, Math.floor(s.length*0.95))]; };
      return { kind:L.listenKind(), det:+((V.pumpStats().detected-d0)/sec).toFixed(1), path:V.pathInfo().runs, frames:gaps.length, p95:+q(gaps).toFixed(1), max:+Math.max(...gaps).toFixed(1),
        hear:{ n:c.h.n, msPerS:+(c.h.ms/sec).toFixed(2), max:+c.h.max.toFixed(2) }, beat:{ n:c.b.n, msPerS:+(c.b.ms/sec).toFixed(2), max:+c.b.max.toFixed(2) }, worker:L.listenWorkerDbg ? L.listenWorkerDbg() : null }; }, [SEC, listen]);
  };
  for(const rate of [1, SLOW]){
    await cdp.send('Emulation.setCPUThrottlingRate', { rate });
    const A=await phase(false), B=await phase(true);
    if(B.kind!=='mic'){ bad++; console.log(`[jam-load] FAIL the fake microphone did not open (${B.kind})`); }
    console.log(`[jam-load] CPU ${rate}× · not listening: hands detected ${A.det}/s (${A.path}), frames ${A.frames}, gap p95 ${A.p95} ms, max ${A.max} ms`);
    console.log(`[jam-load] CPU ${rate}× · listening + rhythm: hands detected ${B.det}/s, frames ${B.frames}, gap p95 ${B.p95} ms, max ${B.max} ms · main thread: hearing ${B.hear.msPerS} ms/s (longest ${B.hear.max} ms, ${B.hear.n} calls), beat ${B.beat.msPerS} ms/s (longest ${B.beat.max} ms, ${B.beat.n} calls)${B.worker ? ' · worker '+JSON.stringify(B.worker) : ''}`);
  }
  await cdp.send('Emulation.setCPUThrottlingRate', { rate:1 });
  await ctx.close();
}finally{ await browser.close(); srv.close(); }
console.log(`[jam-load] ${bad ? 'NOT A PASS' : 'done'} — timings, not a verdict`);
process.exit(bad ? 1 : 0);
