/* SPACE-22 — renders the setup film: tools/space-setup/setup.html frame by frame (headless Chrome, its own server) → ffmpeg → MP4.
   node tools/space-setup/render.mjs [ru|en] [--stills]   → tools/.out/space-24/setup-<lang>.mp4 (--stills: one PNG per scene and sub-step, no film) */
import http from 'node:http'; import path from 'node:path'; import { readFile, mkdir } from 'node:fs/promises'; import { spawn } from 'node:child_process'; import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
const ROOT=path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..'); const require=createRequire(path.join(ROOT,'tools/package.json')); const { chromium }=require('playwright-core');
const LANG=process.argv.includes('en') ? 'en' : 'ru', STILLS=process.argv.includes('--stills'), OUT=path.join(ROOT,'tools/.out/space-24'); await mkdir(OUT,{ recursive:true });
const MIME={ '.html':'text/html; charset=utf-8', '.js':'text/javascript; charset=utf-8', '.png':'image/png', '.woff2':'font/woff2' };
const srv=http.createServer(async (q,r)=>{ try{ const f=path.join(ROOT,decodeURIComponent(new URL(q.url,'http://x').pathname)); const b=await readFile(f); r.writeHead(200,{ 'content-type':MIME[path.extname(f)]||'application/octet-stream' }); r.end(b); }catch(e){ r.writeHead(404); r.end(); } });
await new Promise(r=>srv.listen(0,'127.0.0.1',r)); const base='http://127.0.0.1:'+srv.address().port;
const b=await chromium.launch({ channel:'chrome', headless:true, args:['--enable-unsafe-swiftshader','--ignore-gpu-blocklist'] });
const p=await (await b.newContext({ viewport:{ width:1920, height:1080 }, deviceScaleFactor:1 })).newPage(); const errs=[]; p.on('pageerror', e=>errs.push(e.message));
await p.goto(`${base}/tools/space-setup/setup.html?still&lang=${LANG}`); await p.waitForFunction(()=>window.SETUP && window.SETUP.ready(), null, { timeout:60e3 });
const { dur, fps, scenes }=await p.evaluate(()=>({ dur:SETUP.dur, fps:SETUP.fps, scenes:SETUP.scenes }));
if(STILLS){ for(const [i,s] of scenes.entries()) for(let j=0;j<s.sub;j++){ const t=s.t0+s.d*(j+0.6)/s.sub; await p.evaluate(t=>SETUP.renderAt(t), t); await p.screenshot({ path:path.join(OUT,`setup-${LANG}-s${i}${s.sub>1 ? '-'+j : ''}.png`) }); } console.log('[setup] stills', scenes.length, errs); }
else{ const file=path.join(OUT,`setup-${LANG}.mp4`), N=Math.round(dur*fps);
  const ff=spawn('ffmpeg', ['-y','-f','image2pipe','-framerate',String(fps),'-c:v','mjpeg','-i','-','-c:v','libx264','-pix_fmt','yuv420p','-crf','20','-preset','medium','-movflags','+faststart',file], { stdio:['pipe','ignore','inherit'] });
  const t0=Date.now(); for(let f=0;f<N;f++){ await p.evaluate(t=>SETUP.renderAt(t), f/fps); const j=await p.screenshot({ type:'jpeg', quality:92 }); if(!ff.stdin.write(j)) await new Promise(r=>ff.stdin.once('drain',r));
    if(f%150===0) console.log(`[setup] ${f}/${N} frames · ${((Date.now()-t0)/1000).toFixed(0)} s`); }
  ff.stdin.end(); await new Promise(r=>ff.on('close',r)); console.log('[setup] wrote', path.relative(ROOT,file), N, 'frames', errs); }
await b.close(); srv.close();
