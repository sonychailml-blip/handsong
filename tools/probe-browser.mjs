/* ⛳ ПРОБЫ В БРАУЗЕРЕ ОДНОЙ КОМАНДОЙ — раннер для Claude Code и человека (слайс AUTO-PROBE).
   Открывает приложение с ?probe в браузере, которым управляет сам (Playwright, установленный в системе Chrome — без скачивания
   браузера), жмёт «▶ Играть», ждёт ОКОНЧАНИЯ P.seed({replace:true}), затем P.quick() и/или P.all() — и печатает то, что видно в
   консоли: строку на каждую пробу по её завершении, сводные строки (замороженный бас посева, страж состояния, итог) и каждый блок
   «first differences». Код выхода 0 — только если КАЖДЫЙ прогон PASS.
     node tools/probe-browser.mjs --quick            P.quick (по умолчанию, если режим не назван)
     node tools/probe-browser.mjs --all              P.all
     node tools/probe-browser.mjs --quick --all      оба на одной странице, после одного посева (как делает человек)
     node tools/probe-browser.mjs --repeat 3         P.all три раза, каждый раз — СВЕЖИЙ браузер и свой посев; затем таблица мер
                                                     строк реального времени по прогонам и запас до допуска
   Ключи: --headed (обычное окно, вынесенное за экран, вместо безголового), --browser chrome|msedge, --limit-min M (потолок на один
   P.all, default 15 since LAT2 (8 since GOLD1); посев — 3), --verbose (вся консоль страницы на экран).
   --limit-quick M: P.quick's limit in minutes; without it 3 min × the slow factor measured from P.quick's own rows (see SLOW_REF).
   --cdn-cache: serve the pinned MediaPipe files from tools/.cdn-cache/ (fetched once; for a slow network).
   --limit-start M: the app start limit in minutes (default 3; the hand model comes from the CDN — raise it on a slow network).
   Hygiene: at start it lists browsers left by earlier runner sessions (found by Playwright's temporary profile path) and orphaned
   profile folders; --kill-stale kills / removes them (--clean-only: only that, then exit). Every exit path (end, failure, time limit,
   Ctrl+C, SIGTERM, uncaught error) closes the browser with a bounded wait, then kills its process tree, then closes the server;
   --selftest-exit sigint|error fires one of those paths 3 s after ▶ (a cleanup test; the run fails by design).
   UI checks with trusted input after the seed (section rename by double click / double tap / §✎, with its control; a bend point dragged
   with the mouse); --no-ui skips them.
   PRIV1: every Content-Security-Policy violation of the session fails the run; CONTROL — a fetch to https://example.com must be refused
   by connect-src (every session); CORE-22 CONTROL — MediaPipe's old hosts (the model by fetch, the library by import) must be refused too.
   LAT2: every request of the session — the page's and its workers' (a worker has no page CSP of its own) — must go to the own origin
   (CORE-22: MediaPipe's files included); anything else fails the run.
   CORE-11: the storage census — every localStorage key and IndexedDB name the page touches; Night only its own names and two device facts,
   Full its names as before (each with a control); anything else fails the run.
   ⛳ УСТРОЙСТВО (почему так):
   • Свой статический сервер на свободном порту 127.0.0.1 (не Live Server, не 5500) — поднимается и гасится скриптом; файлы с диска
     как есть, без кэша (Cache-Control: no-store), запрос (?render…) отбрасывается — так же, как его видит любой статический сервер.
   • Свежий временный профиль на каждый браузер (chromium.launch — свой профиль во временной папке, удаляется при закрытии): данные и
     песни человека в его браузере не трогаются никогда.
   • Камера — поддельное устройство Chrome (--use-fake-device-for-media-stream; рук в кадре нет — пробы этого и ждут), разрешения без
     окна (--use-fake-ui-for-media-stream + grantPermissions), автозапуск звука без жеста (--autoplay-policy=no-user-gesture-required),
     фоновые таймеры и отрисовка не душатся (--disable-background-timer-throttling и др.).
   • Полная консоль страницы — в файл tools/.probe-logs/<время>-<режим>.log (в .gitignore); на экран — только строки проб.
   ⚠️ Нужен интернет: MediaPipe грузится с CDN (как у приложения). */
import http from 'node:http';
import { readFile, mkdir, writeFile, appendFile, readdir, rm } from 'node:fs/promises';
import { readFileSync, existsSync } from 'node:fs';   // CORE-22 / NIGHT-14: vercel.json's rules and the measured tree's sw.js, read once
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';   // CORE-20: --measure-start's ETags
import { LICKEY_PATH, testKeyJs, spaceTicketInit, testPrivJwk } from './space-licence/test-ticket.mjs';   // SPACE-31: the stand opens only with a key — the runner's server serves the test public key, a Space context starts with a test ticket

const ROOT=path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
/* --cdn-cache: the pinned MediaPipe files (library, WASM, hand model — versioned URLs) are fetched once into tools/.cdn-cache/ and served
   from there on later runs (a slow network made the app start miss its limit). Off by default: a normal run loads them from the CDN. */
const CDN_CACHE=process.argv.includes('--cdn-cache'), CDN_DIR=path.join(ROOT,'tools','.cdn-cache');
async function cdnCache(ctx){
  await mkdir(CDN_DIR,{ recursive:true });
  const keyOf=u=>Buffer.from(u).toString('base64url').slice(-120);
  const serve=async route=>{ const u=route.request().url(), f=path.join(CDN_DIR,keyOf(u));
    try{ const meta=JSON.parse(await readFile(f+'.json','utf8')); return route.fulfill({ status:200, headers:meta.headers, body:await readFile(f) }); }catch(e){ /* not cached yet */ }
    const r=await route.fetch({ timeout:0 }), body=await r.body(), h=r.headers();
    const headers={ 'content-type':h['content-type']||'application/octet-stream', 'access-control-allow-origin':'*' };
    if(r.status()===200){ await writeFile(f,body); await writeFile(f+'.json',JSON.stringify({ url:u, headers })); }
    return route.fulfill({ status:r.status(), headers, body }); };
  await ctx.route(/^https:\/\/(cdn\.jsdelivr\.net\/npm\/@mediapipe|storage\.googleapis\.com\/mediapipe-models)\//, serve);
}
const LOGDIR=path.join(ROOT,'tools','.probe-logs');
const argv=process.argv.slice(2), has=f=>argv.includes(f), val=(f,d)=>{ const i=argv.indexOf(f); return i>=0&&argv[i+1]!=null ? argv[i+1] : d; };
const REPEAT=+val('--repeat',0)||0;
let QUICK=has('--quick'), ALL=has('--all');
if(!QUICK && !ALL && !REPEAT && !has('--night')) QUICK=true;   // RUN 7: --night alone runs only P.night
/* SPLIT-2: --app full|night picks the page (night: no seed, no UI song checks, P.night by default); --json FILE writes the results for tools/split-compare.mjs;
   --dump NAME FILE writes the JSON of P[NAME]() (a baseline made on unchanged code). */
const APP=val('--app','full'), JSON_OUT=val('--json',null), DUMP=(()=>{ const i=argv.indexOf('--dump'); return i>=0 ? [argv[i+1], argv[i+2]] : null; })();
const NIGHT_PAGE=APP==='night', LIGHT_PAGE=APP==='light' || APP==='jam', SPACE_PAGE=APP==='space';   // SPACE-1: --app space (its own small entry: P.space = P.all = P.quick)   // LIGHT-2: --app light (no seed, no UI song checks; P.light = P.all = P.quick)
if(!['full','night','light','space','jam'].includes(APP)){ console.log('[probe-browser] --app must be full, night, light, space or jam'); process.exit(2); }   // JAM-1: Jam runs as Light does (its copy), in its own namespace
/* --root DIR: serve a built preview (tools/build.mjs --probes): the page is at its root */
const SERVE_ROOT=val('--root',null) ? path.resolve(val('--root',null)) : ROOT, ENTRY=SERVE_ROOT!==ROOT ? '/index.html?probe' : `/apps/${APP}/index.html?probe`;
if(NIGHT_PAGE && !has('--quick') && !has('--all')) QUICK=false;
if(DUMP && !has('--quick') && !has('--all') && !has('--night')) QUICK=false;
const EVAL=val('--eval',null);
/* DESIGN-1: --ui-only (Night page only) — no P.night (its offline renders), no engine benchmark: only the start, cards, settings, coaching and texts
   checks with real input, plus the CSP, network and storage checks every session ends with (Level 1 changes on Night, CLAUDE.md «Check levels») */
const UI_ROW=val('--ui-row',null), UI_ONLY=has('--ui-only') || !!UI_ROW;   // RAIN-R1: --ui-row <words> — only the UI checks whose name holds them (iteration mode)
if(UI_ONLY && APP!=='night'){ console.log('[probe-browser] --ui-only is for the Night page: add --app night'); process.exit(2); }
const LEAK=has('--leak');
if((EVAL||LEAK) && !has('--quick') && !has('--all')) QUICK=false;
const HEADED=has('--headed'), VERBOSE=has('--verbose'), BROWSER=val('--browser','chrome');
const LIMIT_ALL=(+val('--limit-min',15)||15)*60e3, LIMIT_SEED=3*60e3, LIMIT_START=(+val('--limit-start',3)||3)*60e3;   // --limit-start M: the app start (model from the CDN) — longer on a slow network
/* --limit-quick M: P.quick's limit in minutes. Given → used as is. Not given → 3 min × the machine's SLOW FACTOR, measured while P.quick
   runs (a busy computer ran rows 3–4× slower and P.quick missed a fixed 3 min with 0 differences): every finished row that has a
   reference time below (CPU-bound rows of an idle dev-desktop run, 2026-10-15 16:48, P.quick 112.9 s; time-based rows — LAT*, CAM* —
   are left out) adds its time to the measure; factor = observed sum / reference sum once SLOW_ROWS rows are in, 1 below SLOW_MIN, at
   most SLOW_MAX; the deadline moves with it. A row renamed or new simply does not count. */
const LIMIT_QUICK_ARG=val('--limit-quick',null), LIMIT_QUICK_BASE=3*60e3;
const SLOW_REF={ 'render repeatability':7482, 'renders serialized':7147, 'ED7 one history':6141, 'ED7-fix2 undo after clear':5965,
  'MX2 track pan':5560, 'BEND-CURVE glides and shapes':5143, 'AF5 track and live isolated':4795, 'MX1 track level and master':3021,
  'SND-F1 dynamics: curve, latency, ceiling':2801, 'S4 solo editing':2543, 'F7 Just intonation merge':2337, 'T4b4-1 row fixes':2017 };
const SLOW_ROWS=3, SLOW_MIN=1.2, SLOW_MAX=6;
function slowMeter(){ let obs=0, ref=0, n=0;
  return { row(name, ms){ if(SLOW_REF[name]>0 && ms>0){ obs+=ms; ref+=SLOW_REF[name]; n++; } },
    get n(){ return n; }, get raw(){ return ref ? obs/ref : 1; },
    get f(){ const r=ref?obs/ref:1; return n<SLOW_ROWS||r<SLOW_MIN ? 1 : Math.min(SLOW_MAX, r); } }; }
/* within() with a deadline that may move (P.quick's slow factor): checked every second */
function withinDyn(p, deadline, what){ let t; return Promise.race([ p.finally(()=>clearInterval(t)), new Promise((_,rej)=>{ t=setInterval(()=>{ const d=deadline();
  if(Date.now()>d.at){ clearInterval(t); rej(new Error(`TIME LIMIT — ${what} did not finish within ${Math.round(d.ms/1000)} s${d.note||''}`)); } }, 1000); }) ]); }
/* Строки реального времени и съёма — для таблицы --repeat (их меры печатаются по прогонам). Имена — строки P.all. */
const RT_ROWS=['LR1 live and frozen reverb agree','AF2 freeze swap inaudible','AF6b 16-bit frozen playback','MX1 track level and master','MX2 track pan','render repeatability','renders serialized','S4 solo editing'];

const out=s=>process.stdout.write(s+'\n');
const stamp=()=>new Date().toISOString().replace(/[:.]/g,'-').slice(0,19);
let LOG=null;
const log=async s=>{ if(LOG) await appendFile(LOG, s+'\n'); };

/* ---------- hygiene: browsers and profiles left by earlier runner sessions ----------
   Playwright launches every browser with a fresh profile under os.tmpdir() named PROFILE_TAG-xxxxxx; that path in a command line is
   the runner's fingerprint. A hard kill of node (a tool timeout) runs no handler, so the next start looks for what was left. */
const PROFILE_TAG='playwright_chromiumdev_profile';
const KILL_STALE=has('--kill-stale')||has('--clean-only'), CLEAN_ONLY=has('--clean-only');
function procList(){
  try{
    if(process.platform==='win32'){
      const q=`Get-CimInstance Win32_Process -Filter "Name='chrome.exe' OR Name='msedge.exe' OR Name='chromium.exe' OR Name='node.exe'" | Select-Object ProcessId,ParentProcessId,Name,CommandLine,@{n='Started';e={$_.CreationDate.ToString('s')}} | ConvertTo-Json -Compress`;
      const r=execFileSync('powershell',['-NoProfile','-Command',q],{ encoding:'utf8', maxBuffer:64<<20, windowsHide:true });
      const j=r.trim()?JSON.parse(r):[]; return (Array.isArray(j)?j:[j]).map(p=>({ pid:p.ProcessId, ppid:p.ParentProcessId, name:p.Name, cmd:p.CommandLine||'', started:p.Started }));
    }
    const r=execFileSync('ps',['-eo','pid=,ppid=,lstart=,args='],{ encoding:'utf8', maxBuffer:64<<20 });
    return r.trim().split('\n').map(l=>{ const m=l.trim().match(/^(\d+)\s+(\d+)\s+(\w+\s+\w+\s+\d+\s+[\d:]+\s+\d+)\s+(.*)$/); return m&&{ pid:+m[1], ppid:+m[2], started:m[3], cmd:m[4], name:m[4].split(/\s/)[0] }; }).filter(Boolean);
  }catch(e){ return null; }
}
const profOf=c=>{ const m=c.match(new RegExp(PROFILE_TAG+'-[A-Za-z0-9]+')); return m&&m[0]; };
/* runner browsers grouped by profile; a group is LEFTOVER unless its main process's parent is a live node (a runner running now) */
function runnerBrowsers(){
  const L=procList(); if(!L) return null;
  const alive=new Map(L.map(p=>[p.pid,p])), groups=new Map();
  for(const p of L){ const pr=profOf(p.cmd); if(!pr) continue; if(!groups.has(pr)) groups.set(pr,{ profile:pr, procs:[], main:null }); const g=groups.get(pr); g.procs.push(p); if(!/--type=/.test(p.cmd)) g.main=p; }
  for(const g of groups.values()){ const par=g.main&&alive.get(g.main.ppid); g.owner= par&&/node/i.test(par.name||par.cmd) ? par.pid : null; g.mine= g.owner===process.pid; }
  return [...groups.values()];
}
function killTree(pid){ try{ if(process.platform==='win32') execFileSync('taskkill',['/PID',String(pid),'/T','/F'],{ stdio:'ignore', windowsHide:true }); else process.kill(pid,'SIGKILL'); return true; }catch(e){ return false; } }
async function rmProfile(dir){ for(let i=0;i<5;i++){ try{ await rm(dir,{ recursive:true, force:true }); return true; }catch(e){ await new Promise(r=>setTimeout(r,400)); } } return false; }
async function staleScan(){
  const G=runnerBrowsers();
  if(!G){ out('[probe-browser] hygiene: could not list processes (skipped)'); return; }
  const left=G.filter(g=>!g.owner), other=G.filter(g=>g.owner&&!g.mine);
  const used=new Set(G.map(g=>g.profile));
  let dirs=[]; try{ dirs=(await readdir(os.tmpdir())).filter(n=>n.startsWith(PROFILE_TAG)&&!used.has(n)); }catch(e){}
  for(const g of other) out(`[probe-browser] hygiene: a runner session is running now (node pid ${g.owner}, ${g.procs.length} browser processes, ${g.profile}) — left alone`);
  if(!left.length && !dirs.length){ out('[probe-browser] hygiene: no leftover runner browsers, no orphaned profiles'); return; }
  for(const g of left) out(`[probe-browser] hygiene: LEFTOVER runner browser — ${g.procs.length} processes, main pid ${g.main?g.main.pid:'?'} started ${g.main?g.main.started:'?'}, ${g.profile}${KILL_STALE?'':' (run with --kill-stale to kill it)'}`);
  if(dirs.length) out(`[probe-browser] hygiene: ${dirs.length} orphaned profile folder(s) in ${os.tmpdir()}${KILL_STALE?'':' (--kill-stale removes them)'}`);
  if(!KILL_STALE) return;
  for(const g of left){ const ok=g.main?killTree(g.main.pid):g.procs.map(p=>killTree(p.pid)).some(Boolean); out(`[probe-browser] hygiene: killed ${g.profile} → ${ok?'done':'FAILED'}`); dirs.push(g.profile); }
  let n=0; for(const d of dirs) if(await rmProfile(path.join(os.tmpdir(),d))) n++;
  out(`[probe-browser] hygiene: removed ${n} of ${dirs.length} profile folder(s)`);
}

/* every browser this process launched is closed on every exit path (bounded wait, then its process tree), then the server */
const LIVE={ browsers:new Set(), srv:null, closing:null };
const timeout=(ms,v)=>new Promise(r=>setTimeout(()=>r(v),ms));
async function closeBrowser(b){
  if(!LIVE.browsers.has(b)) return; LIVE.browsers.delete(b);
  const ok=await Promise.race([ b.close().then(()=>true,()=>false), timeout(10e3,false) ]);
  const mine=(runnerBrowsers()||[]).filter(g=>g.mine);   // whatever is still ours after close
  for(const g of mine){ if(g.main) killTree(g.main.pid); else g.procs.forEach(p=>killTree(p.pid)); await rmProfile(path.join(os.tmpdir(),g.profile)); }
  if(!ok || mine.length) out(`[probe-browser] browser close ${ok?'returned':'TIMED OUT'}; ${mine.length} process group(s) killed by tree`);
}
function closeAll(){ return LIVE.closing||(LIVE.closing=(async()=>{ for(const b of [...LIVE.browsers]) await closeBrowser(b); if(LIVE.srv){ if(LIVE.srv.closeAllConnections) LIVE.srv.closeAllConnections(); LIVE.srv.close(); LIVE.srv=null; } })()); }
let EXITING=false;
async function bail(code, why){
  if(EXITING) return; EXITING=true; out(`\n[probe-browser] ${why} — closing the browser and the server`);
  await Promise.race([ closeAll(), timeout(20e3) ]);
  const left=(runnerBrowsers()||[]).filter(g=>g.mine); out(`[probe-browser] cleanup done — ${left.length?left.length+' process group(s) STILL ALIVE':'no runner browser left'}`);
  process.exit(code);
}
process.on('SIGINT', ()=>bail(130,'interrupted (Ctrl+C)'));
process.on('SIGTERM', ()=>bail(143,'terminated (SIGTERM)'));
process.on('SIGHUP', ()=>bail(129,'hang-up (SIGHUP)'));
process.on('uncaughtException', e=>bail(1,'uncaught error: '+(e&&e.stack||e)));
process.on('unhandledRejection', e=>bail(1,'unhandled rejection: '+(e&&e.stack||e)));

/* ---------- статический сервер ---------- */
const MIME={ '.html':'text/html; charset=utf-8', '.js':'text/javascript; charset=utf-8', '.mjs':'text/javascript; charset=utf-8', '.json':'application/json; charset=utf-8',
  '.css':'text/css; charset=utf-8', '.png':'image/png', '.svg':'image/svg+xml', '.ico':'image/x-icon', '.webmanifest':'application/manifest+json', '.md':'text/plain; charset=utf-8', '.mp3':'audio/mpeg', '.wasm':'application/wasm' };   // CORE-22: MediaPipe's binary from our origin
/* CORE-22: --measure-start answers with vercel.json's Cache-Control rules (source «/a/:path*» → a prefix), so the measured tree is cached as on Vercel */
const VERCEL_RULES=(()=>{ try{ return (JSON.parse(readFileSync(path.join(ROOT,'vercel.json'),'utf8')).headers||[]).map(h=>({ re:new RegExp('^'+h.source.replace(/[.+?^${}()|[\]\\]/g,'\\$&').replace(/:path\*/g,'.*')+'$'), cc:(h.headers.find(x=>/^cache-control$/i.test(x.key))||{}).value })).filter(h=>h.cc); }catch(e){ return []; } })();
const VERCEL_CC=p=>{ const h=VERCEL_RULES.find(x=>x.re.test(p)); return h ? h.cc : null; };
function serve(){
  const srv=http.createServer(async (q,r)=>{
    try{
      const u=new URL(q.url,'http://x'); let p=decodeURIComponent(u.pathname); if(p.endsWith('/')) p+='index.html';
      const base=p.startsWith('/tools/.probe-logs/') ? ROOT : SERVE_ROOT, f=path.join(base, p); if(!f.startsWith(base)){ r.writeHead(403); r.end(); return; }
      if(LICKEY_PATH.test(p)){ r.writeHead(200,{ 'content-type':'text/javascript', 'cache-control':'no-store' }); r.end(testKeyJs()); return; }   // SPACE-31: the test key, never the real one
      let b=await readFile(f);
      /* the measured page: its probes tag out (only what a visitor loads is counted); &nomp also takes out the build's modulepreload links (no routes: they turn the HTTP cache off) */
      if(MEASURE && /\/index\.html$/.test(p) && !p.startsWith('/tools/')){ let h=b.toString('utf8').replace(/<link rel="handsong-probes"[^>]*>\r?\n?/, ''); if(u.searchParams.has('nomp')) h=h.replace(/<link rel="modulepreload"[^>]*>\r?\n?/g, ''); b=Buffer.from(h, 'utf8'); }
      if(MEASURE){ const tag='"'+createHash('sha1').update(b).digest('hex').slice(0,16)+'"';   // CORE-20 --measure-start: revalidated like a static host (Vercel: max-age=0, must-revalidate, ETag)
        const cc=VERCEL_CC(p)||'public, max-age=0, must-revalidate';   // CORE-22: vercel.json's own header rules (the year-long immutable MediaPipe files)
        if(q.headers['if-none-match']===tag){ r.writeHead(304,{ etag:tag, 'cache-control':cc }); r.end(); return; }
        r.writeHead(200,{ 'content-type':MIME[path.extname(f).toLowerCase()]||'application/octet-stream', 'cache-control':cc, etag:tag }); r.end(b); return; }
      r.writeHead(200,{ 'content-type':MIME[path.extname(f).toLowerCase()]||'application/octet-stream', 'cache-control':'no-store' }); r.end(b);
    }catch(e){ r.writeHead(404); r.end(); }
  });
  return new Promise(res=>srv.listen(0,'127.0.0.1',()=>res(srv)));
}

/* ---------- process memory (OS): private bytes and threads of the given pids, summed ---------- */
function procMem(ids){
  const out={ privateMB:0, workingMB:0, threads:0 };
  if(!ids.length) return out;
  try{
    if(process.platform==='win32'){
      const r=execFileSync('powershell',['-NoProfile','-Command',`Get-Process -Id ${ids.join(',')} | ForEach-Object { "$($_.PrivateMemorySize64) $($_.WorkingSet64) $($_.Threads.Count)" }`],{ encoding:'utf8' });
      for(const l of r.trim().split(/\r?\n/)){ const [a,b,c]=l.trim().split(/\s+/).map(Number); out.privateMB+=a/1048576; out.workingMB+=b/1048576; out.threads+=c; }
    } else for(const id of ids){ const t=execFileSync('cat',[`/proc/${id}/status`],{ encoding:'utf8' });
      const g=k=>{ const m=t.match(new RegExp(k+':\\s+(\\d+)')); return m?+m[1]:0; }; out.privateMB+=g('RssAnon')/1024; out.workingMB+=g('VmRSS')/1024; out.threads+=g('Threads'); }
  }catch(e){ out.error=String(e&&e.message||e); }
  out.privateMB=+out.privateMB.toFixed(1); out.workingMB=+out.workingMB.toFixed(1);
  return out;
}

/* ---------- --leak (RENDER-LEAK): N consecutive track renders keep renderer memory within a margin of the start; control: the same
   N renders with the fix off (KS worklet always loaded → each offline context pinned) must exceed it. Short renders (the probe window)
   of the smallest track without a KS timbre; the watcher is paused (runner). ---------- */
const LEAK_N=30, LEAK_MARGIN_MB=20;
async function LEAK_PAGE({ N, margin }){
  const R=await import('/core/render.js'), REC=await import('/core/recorder.js'), A=await import('/core/audio.js');
  const span=l=>{ const ts=REC.events.filter(e=>e.layer===l).map(e=>e.t); return Math.max(...ts)-Math.min(...ts); };
  const isKS=l=>REC.events.some(e=>e.layer===l&&(e.fn==='leadOn'||e.fn==='leadSet')&&e.a&&e.a.inst!=null&&e.a.inst>=A.LEAD_KS_FROM);
  const ly=[...new Set(REC.events.map(e=>e.layer))].filter(l=>!isKS(l)&&!REC.events.some(e=>e.layer===l&&e.fn==='drone')).sort((a,b)=>span(a)-span(b))[0];
  if(ly==null) return { ok:false, why:'no track without a KS timbre' };
  const keep=R.renderKsLazy();
  const go=async n=>{ const ms=[]; for(let i=0;i<n;i++){ const a=performance.now(); const r=await R.renderTrack(ly,{ short:1, quiet:true }); ms.push(performance.now()-a); if(r.buf) r.buf=null; } return ms; };
  try{
    R.renderKsLazy(true); await go(2);
    const m0=await window.__procMem(); const ms=await go(N); const m1=await window.__procMem();
    R.renderKsLazy(false); await go(N); const m2=await window.__procMem();
    const fixMB=+(m1.privateMB-m0.privateMB).toFixed(1), ctrlMB=+(m2.privateMB-m1.privateMB).toFixed(1);
    return { ok:true, track:'L'+(ly+1), n:N, msPerRender:Math.round(ms.reduce((a,b)=>a+b,0)/ms.length), fixMB, ctrlMB, thr:[m0.threads,m1.threads,m2.threads],
             pass: fixMB<=margin && ctrlMB>margin };
  } finally { R.renderKsLazy(keep); }
}

/* ---------- UI check with REAL input (ED6 rename fix): a double click / double tap on a section marker opens its name field and keeps it ----------
   Synthetic DOM events carry no default actions (the focus move of a press), so this runs from here with trusted input: Playwright's mouse
   and CDP touch. The page part puts one marker in the window and reports its screen point; after the gesture the field must be visible and
   focused 400 ms later; typing a name + Enter must rename the marker. CONTROL (when the app has the switch): the old behaviour — the field
   opened inside the second press, no blur guard — must fail. Everything is undone: the window closed, the marker removed, the history reset. */
async function uiSecRename(page, cdp, label){
  const lines=[], bad=[];
  const prep=await page.evaluate(async ()=>{
    const UI=await import('/core/legacy-ui/ui.js'), REC=await import('/core/recorder.js'), D=await import('/core/legacy-ui/draw.js');
    UI.arrApi.open();
    const M=REC.loop.metre; let m=REC.sections()[0];
    if(!m){ m=REC.secAdd(M,'Probe'); }
    for(let i=0;i<4;i++) await new Promise(r=>requestAnimationFrame(()=>r()));
    const g=D.arrGeom(), r=document.getElementById('canvas').getBoundingClientRect();
    const mk=g&&g.sec&&g.sec.marks.find(x=>x.id===m.id);
    if(!mk) return { ok:false, why:'the marker is not drawn in the window' };
    return { ok:true, id:m.id, x:r.left+(mk.x0+mk.x1)/2, y:r.top+(g.sec.y0+g.sec.y1)/2, ctl:!!(UI.arrApi.secRenameDbg) };
  });
  if(!prep.ok) return { pass:false, lines:[`${label}: ${prep.why}`] };
  const state=()=>page.evaluate(()=>{ const el=document.getElementById('secNameIn'); return { open:!!el&&!el.hidden, focused:document.activeElement===el }; });
  const nameOf=id=>page.evaluate(async id=>{ const REC=await import('/core/recorder.js'); const m=REC.sections().find(x=>x.id===id); return m&&m.name; }, prep.id);
  const touchTap=async(x,y)=>{ const p=[{ x, y, radiusX:6, radiusY:6, force:1, id:1 }];
    await cdp.send('Input.dispatchTouchEvent',{ type:'touchStart', touchPoints:p }); await page.waitForTimeout(40);
    await cdp.send('Input.dispatchTouchEvent',{ type:'touchEnd', touchPoints:[] }); };
  const tryOne=async(how, name)=>{
    if(how==='mouse') await page.mouse.dblclick(prep.x, prep.y, { delay:30 });
    else { await touchTap(prep.x,prep.y); await page.waitForTimeout(120); await touchTap(prep.x,prep.y); }
    await page.waitForTimeout(400);
    const s=await state();
    if(!s.open||!s.focused) return `${how}: after the double ${how==='mouse'?'click':'tap'} the name field is ${s.open?'open but not focused':'closed'}`;
    await page.keyboard.press('Control+A'); await page.keyboard.type(name); await page.keyboard.press('Enter'); await page.waitForTimeout(100);
    const n=await nameOf(); if(n!==name) return `${how}: typed «${name}» + Enter, the marker is named «${n}»`;
    return null; };
  for(const [how,name] of [['mouse','Bridge'],['touch','Coda']]){ const d=await tryOne(how,name); if(d) bad.push(d); else lines.push(`${how}: double ${how==='mouse'?'click':'tap'} opened the field, «${name}» kept`); }
  { await page.mouse.click(prep.x, prep.y); await page.waitForTimeout(450);   // the second way: select the marker, then §✎
    await page.click('#secRen'); await page.waitForTimeout(300);
    const st=await state();
    if(!st.open||!st.focused) bad.push(`button: §✎ after selecting the marker left the field ${st.open?'unfocused':'closed'}`);
    else { await page.keyboard.press('Control+A'); await page.keyboard.type('Outro'); await page.keyboard.press('Enter'); await page.waitForTimeout(100);
      const n=await nameOf(); if(n!=='Outro') bad.push(`button: typed «Outro» + Enter, the marker is named «${n}»`); else lines.push('button: §✎ on the selected marker opened the field, «Outro» kept'); } }
  if(prep.ctl){
    await page.evaluate(async ()=>{ const UI=await import('/core/legacy-ui/ui.js'); UI.arrApi.secRenameDbg('down'); });
    const d=await tryOne('mouse','Ctrl');
    await page.evaluate(async ()=>{ const UI=await import('/core/legacy-ui/ui.js'); UI.arrApi.secRenameDbg(null); const el=document.getElementById('secNameIn'); if(el&&!el.hidden){ el.dispatchEvent(new KeyboardEvent('keydown',{ key:'Escape' })); } });
    if(!d) bad.push('CONTROL: with the field opened inside the second press (the old code) the double click still worked — the check cannot fail');
    else lines.push(`control (old behaviour) fails as it must — ${d}`);
  } else lines.push('no control switch in this build (arrApi.secRenameDbg) — control not run');
  await page.evaluate(async id=>{ const UI=await import('/core/legacy-ui/ui.js'), REC=await import('/core/recorder.js');
    if(REC.secDelete) REC.secDelete(id); if(REC.histReset) REC.histReset(); else if(REC.songHistReset) REC.songHistReset(); UI.arrApi.close(); }, prep.id);
  return { pass:!bad.length, lines:[...lines.map(l=>`${label}: ${l}`), ...bad.map(b=>`${label}: NOT A PASS — ${b}`)] };
}

/* ---------- UI check with REAL input (OWN2): drag a bend point of the selected theremin note upward → higher cents, one history step ---------- */
async function uiBendDrag(page, label){
  const prep=await page.evaluate(async ()=>{
    const UI=await import('/core/legacy-ui/ui.js'), REC=await import('/core/recorder.js'), D=await import('/core/legacy-ui/draw.js'), ST=await import('/core/state.js');
    const n=REC.songNotes().notes.find(x=>x.role==='ld' && x.head.a && x.head.a.bend && x.head.a.bend.length>=3 && REC.freezeState(x.layer)==='none');
    if(!n) return { ok:false, why:'no theremin note with three points' };
    UI.arrApi.open(); UI.arrApi.openTrack(n.layer);
    UI.arrApi.setWin(Math.max(0,n.start-1), (n.end-n.start)+2);
    ST.setRollSel(n.head); REC.histReset();
    for(let i=0;i<4;i++) await new Promise(r=>requestAnimationFrame(()=>r()));
    const P=D.rollBendProbe(), r=document.getElementById('canvas').getBoundingClientRect();
    if(!P||P.length<3) return { ok:false, why:'the handles are not drawn on the selected theremin note' };
    window.__bendEv=n.head;
    return { ok:true, x:r.left+P[1].x, y:r.top+P[1].y, c0:P[1].c };
  });
  if(!prep.ok) return { pass:false, lines:[`${label}: ${prep.why}`] };
  await page.mouse.move(prep.x, prep.y); await page.mouse.down();
  for(let k=1;k<=6;k++){ await page.mouse.move(prep.x, prep.y-k*6); await page.waitForTimeout(16); }
  await page.mouse.up(); await page.waitForTimeout(150);
  const after=await page.evaluate(async ()=>{ const REC=await import('/core/recorder.js'); const e=window.__bendEv; return { c:e.a.bend[1].c, n:REC.histLen() }; });
  const lines=[], bad=[];
  if(!(after.c>prep.c0)) bad.push(`dragging point 2 up 36 px left its cents at ${after.c} (was ${prep.c0})`);
  else if(after.n!==1) bad.push(`the drag left ${after.n} history steps, one intended`);
  else lines.push(`dragging point 2 up: ${prep.c0} → ${after.c} cents, one history step`);
  await page.evaluate(async ()=>{ const UI=await import('/core/legacy-ui/ui.js'), REC=await import('/core/recorder.js'); while(REC.histLen()) if(!REC.histUndo()) break; REC.histReset(); UI.arrApi.closeTrack(); UI.arrApi.close(); delete window.__bendEv; });
  return { pass:!bad.length, lines:[...lines.map(l=>`${label}: ${l}`), ...bad.map(b=>`${label}: NOT A PASS — ${b}`)] };
}

/* SAVE1: the song file through REAL input — the Save button's actual download is caught and read back through the real file input
   (Playwright setInputFiles; the person's file picker is the only part not exercised). The song must come back identical with no
   question asked (it was just saved); a newer-version file must be refused in words and leave the song untouched. The tracks that were
   frozen are frozen again with their old seeds, so the probes after this see the seed song exactly as before. */
async function uiSongFile(page, label){
  const lines=[], bad=[];
  const prep=await page.evaluate(async ()=>{ const REC=await import('/core/recorder.js'), R=await import('/core/render.js'), RUN=await import('/tools/probes/core/run.js');
    const L=[...new Set(REC.events.map(e=>e.layer))]; window.__songFz=L.filter(ly=>REC.freezeState(ly)==='fresh').map(ly=>[ly,R.seedOfLane(REC.laneIdOf(ly))]);
    return { print:RUN.songPrint(), fz:window.__songFz.length }; });
  const [dl]=await Promise.all([ page.waitForEvent('download',{ timeout:15000 }), page.evaluate(()=>document.getElementById('songSave').click()) ]);
  const file=path.join(LOGDIR,'ui-song.handsong'), newer=path.join(LOGDIR,'ui-song-newer.handsong'); await dl.saveAs(file);
  const name=dl.suggestedFilename(), text=await readFile(file,'utf8'); let rec=null; try{ rec=JSON.parse(text); }catch(e){}
  if(!rec || rec.format!=='handsong/song') bad.push(`the Save button's download is not a song file (${name}, ${text.length} bytes)`);
  else lines.push(`Save downloaded «${name}» (${Math.round(text.length/1024)} kB, version ${rec.version}, ${rec.events.length} events)`);
  let dialogs=0; const onDlg=d=>{ dialogs++; d.accept().catch(()=>{}); }; page.on('dialog',onDlg);
  try{
    await page.setInputFiles('#songFile', file); await page.waitForTimeout(1500);
    const a=await page.evaluate(async ()=>{ const RUN=await import('/tools/probes/core/run.js'), REC=await import('/core/recorder.js'); return { print:RUN.songPrint(), msg:document.getElementById('camMsg').dataset.msg||'', dirty:REC.songDirty() }; });
    if(a.print!==prep.print) bad.push(`after Open of the downloaded file the song differs (${prep.print} → ${a.print})`);
    else if(dialogs) bad.push(`Open asked ${dialogs} question(s) right after a save`);
    else if(!/Song opened|Песня открыта/.test(a.msg)) bad.push(`no «Song opened» message (got «${a.msg}»)`);
    else lines.push(`Open of that file through the file input: the same song (${a.print}), no question, message «${a.msg}»`);
    if(rec){ await writeFile(newer, JSON.stringify({ ...rec, version:rec.version+1 }));
      await page.setInputFiles('#songFile', newer); await page.waitForTimeout(800);
      const b=await page.evaluate(async ()=>{ const RUN=await import('/tools/probes/core/run.js'); return { print:RUN.songPrint(), msg:document.getElementById('camMsg').dataset.msg||'' }; });
      if(b.print!==prep.print || !/newer Handsong|более новым/.test(b.msg)) bad.push(`a newer-version file: song ${b.print===prep.print?'kept':'CHANGED'}, message «${b.msg}»`);
      else lines.push(`a newer-version file: refused («${b.msg}»), the song kept`); }
  } finally {
    page.off('dialog',onDlg);
    await page.evaluate(async ()=>{ const R=await import('/core/render.js'); for(const [ly,seed] of window.__songFz||[]) await R.freeze(ly,{ quiet:true, seed }); delete window.__songFz; });
    await rm(file,{ force:true }); await rm(newer,{ force:true });
  }
  return { pass:!bad.length, lines:[...lines.map(l=>`${label}: ${l}`), ...bad.map(b=>`${label}: NOT A PASS — ${b}`)] };
}

/* NIGHT-7b — «stale saved values → the start card still fully labelled» (Night page, the END of a session: it reloads the page). The page's
   store is filled with what old runs and the old handsong-night site leave behind (an unknown language, the old «seen» flags, broken numbers,
   an unreadable calibration record), the page is RELOADED and the REAL start card judged: every visible text has words (none blank, none its
   own key), the title reads «hand·song night» on two lines, the language is English or Russian. CONTROL: a blanked Begin label is caught.
   Then a trusted click on Begin: the first cards must come (the old «seen» flag must not stop them; the calibration offer, if any, is
   skipped first), every card labelled; the last «Play» hides them (by computed style, not the attribute) and no synthetic hand plays. */
const NIGHT_STALE=[['handsong.night.lang','xx'], ['handsong.lang','de'], ['handsong.nightSeen','1'], ['handsong.ca'+'lmSeen','1'], ['handsong.nightCards','old'],
  ['handsong.nightMusic','loud'], ['handsong.nightMusicVol','NaN'], ['handsong.nightForest','abc'], ['handsong.nightJoints','x'], ['handsong.nightLight','maybe'],
  ['handsong.nightField','2'], ['handsong.nightCalSide','middle'], ['handsong.nightCalOffered','{not json'], ['handsong.handCal.night','{not json'],
  ['handsong.nightRoom','cave'], ['handsong.sceneLevel','ultra'], ['handsong.nightFxHint','?'], ['handsong.nightBg','dark'],
  ['handsong.nightMusic','off'], ['handsong.nightMusicVol','0'], ['handsong.nightMusicMode','loud'], ['handsong.nightMusicLevel','NaN'], ['handsong.nightHints','{not json']];   // NIGHT-11: a broken coaching list reads as nothing seen   // NIGHT-7c: an old «off» and volume 0 must not silence the music   // Dark: no software WebGL here (the background's fallback is a list check)
/* in the page: every visible text element under the given roots — blank, or showing its own key */
function nightLabels(sels){
  const bad=[], vis=el=>{ const r=el.getBoundingClientRect(), s=getComputedStyle(el); return r.width>0 && r.height>0 && s.visibility!=='hidden' && +s.opacity>0; };
  let n=0;
  for(const root of sels.map(s=>document.querySelector(s)).filter(Boolean)) for(const el of root.querySelectorAll('[data-i18n], button, p, li, h1, h2, summary, label, select')){
    if(!vis(el) || el.matches('#loadmsg, #learnMsg, [role=status], [aria-live]')) continue; n++;   // status lines are empty until there is news
    const tx=(el.tagName==='SELECT' ? ((el.selectedOptions[0]||{}).textContent||'') : (el.textContent||'')).replace(/\s+/g,' ').trim(), name=el.id||(el.tagName.toLowerCase()+'.'+String(el.className).split(' ')[0]);
    const icon=!!el.querySelector('svg') && !!(el.title||el.getAttribute('aria-label'));
    if(!tx && !icon) bad.push(name+' blank'); else if(/^[a-z]+(\.[\w-]+)+$/.test(tx)) bad.push(`${name} shows its key «${tx}»`); }
  return { n, bad };
}
/* NIGHT-7c — after a click on Begin (trusted: a real tap), in the page and in the background: the music bed's OWN output (an analyser on its node)
   every 100 ms for 10 s → when it first rose above −60 dBFS (ms after the click), its level at 4 s and at the end; then whether it plays in the
   live view and how often it (re)started (the face must not restart it); the full-screen counters. `stub`: the browser refuses full screen once. */
async function nightBeginHear(page, stub=false){
  await page.evaluate(st=>{ window.__t0=performance.now(); if(st){ const el=document.documentElement, real=el.requestFullscreen; el.requestFullscreen=function(){ el.requestFullscreen=real; return Promise.reject(new Error('refused (control)')); }; } }, stub);
  await page.click('#nightBegin');
  await page.evaluate(()=>{ window.__hearP=(async ()=>{ const B2=await import('/apps/night/bed2.js'), A=await import('/core/audio.js'), F=await import('/apps/night/fullscreen.js');
    let an=null, first=null, last=-200, at4=null, fsTap=null, faceAt=null; const buf=new Float32Array(2048);
    for(let k=0;k<100;k++){ const n=B2.bed2NodeDbg(); if(n && !an && A.AC){ an=A.AC.createAnalyser(); an.fftSize=2048; n.connect(an); }
      if(an){ an.getFloatTimeDomainData(buf); let s=0; for(const x of buf) s+=x*x; last=10*Math.log10(s/buf.length+1e-20); if(first==null && last>-60) first=Math.round(performance.now()-window.__t0); }
      if(k===40) at4=last; if(k===5) fsTap=F.fsDbg(); if(faceAt==null && !B2.bed2ViewDbg().over && B2.bed2ViewDbg().ticked) faceAt=Math.round(performance.now()-window.__t0);   // NIGHT-8b: when the profile took over (the camera ran)   // full screen 0.5 s after the tap: before any later tap of the flow could ask again
      await new Promise(r=>setTimeout(r, 100)); }
    if(an) try{ B2.bed2NodeDbg().disconnect(an); }catch(e){}
    return { first, last:+last.toFixed(1), at4:at4==null ? null : +at4.toFixed(1), ac:A.AC && A.AC.state, view:B2.bed2ViewDbg(), fs:fsTap||F.fsDbg(), faceAt }; })(); });
}
/* CORE-20: the live view is judged once the START has ended (the start card gone, bounded by LIMIT_START) and the face has had 3 s to take over — not
   at a fixed 10 s after the tap (a lottery: a start on this machine takes 8–14 s, the old way too; measured by --measure-start) */
/* DESIGN-1: the take-over is a verdict, not a pause — true once the bed ticks in the profile's own view (the face's override gone) within 3 s of the
   start's end; false when the start never ended or the 3 s ran out (the judge then fails; it used to read on as if it had come). Its predicate is
   SYNCHRONOUS: Playwright does not await a predicate's promise (an async one is a promise, truthy at once — the CORE-20 wait never waited) */
async function nightTakeover(page, ended){ if(!ended) return false;
  await page.evaluate(async ()=>{ window.__bed2=await import('/apps/night/bed2.js'); });
  return page.waitForFunction(()=>{ const v=window.__bed2.bed2ViewDbg(); return v.ticked && !v.over; }, null, { timeout:3000, polling:100 }).then(()=>true, ()=>false); }
async function nightHeard(page){
  const h=await within(page.evaluate(()=>window.__hearP), 30e3, 'the music measure');
  const ended=await page.waitForFunction(()=>!document.getElementById('start').classList.contains('on'), null, { timeout:LIMIT_START }).then(()=>true, ()=>false);
  h.takeover=await nightTakeover(page, ended);
  h.view=await page.evaluate(async ()=>(await import('/apps/night/bed2.js')).bed2ViewDbg()); h.startEnded=ended;
  return h;
}
/* SPACE-33: SPACE'S SIDE PAGES, each in a fresh context with its server answers made up here (nothing leaves the machine): the status page shows its
   stand on load (SPACE-30's start had sat behind a comment — the page stayed blank); the keys page shows its login; the phone page shows a stand,
   wipes the key from the address and keeps it on the phone, sends ONE command on a tap and says «Done» once the stand reports it (CONTROL: a wrong
   key — the page says the link no longer works). */
async function uiSpacePages(page, label){
  const lines=[], bad=[], ok=(what, c)=>{ if(c) lines.push(what); else bad.push(what); };
  const ctx=await page.context().browser().newContext({ viewport:{ width:400, height:860 }, locale:'en-US' }), origin=new URL(page.url()).origin, CODE='K7QM-3XPA', KEY='k'.repeat(32);
  const json=(r, status, o)=>r.fulfill({ status, contentType:'application/json', body:JSON.stringify(o) });
  try{
    await ctx.route('**/api/status**', r=>json(r, 200, { ok:true, now:Date.now(), stands:[{ code:CODE, status:{ name:'Hall A', at:Date.now(), cam:30, light:true, sound:true, players:3, playedMin:7, attention:[] } }] }));
    let p=await ctx.newPage(); await p.goto(origin+'/apps/space/status.html#c='+CODE);
    const st=await p.waitForFunction(()=>{ const n=document.querySelector('.st-stand .st-name'); return n && n.textContent; }, null, { timeout:15e3 }).then(h=>h.jsonValue(), ()=>null);
    ok('the status page shows its stand on load: '+st, st==='Hall A'); await p.close();
    p=await ctx.newPage(); await p.goto(origin+'/apps/space/admin.html');
    ok('the keys page shows its login', await p.waitForSelector('.ad-login input[type=password]', { timeout:15e3 }).then(()=>true, ()=>false)); await p.close();
    const snap={ v:1, at:Date.now(), name:'Hall A', done:0, mode:'wait', lang:'', hours:{ on:false, from:'09:00', to:'21:00' }, woken:0, forced:false, open:true,
      room:'room.forest', rooms:[['room.forest', 'Forest'], ['room.rain', 'Rain']], timbre:'t1', timbres:[['t1', 'Bells'], ['t2', 'Strings']], mood:'', moods:[], bed:'still', beds:[['off', 'Off'], ['still', 'Still']],
      eq:'flat', eqs:[['flat', 'Flat']], music:0.6, demo:true, lesson:false, short:false, rotate:true, notes:false, players:3, playedMin:7, cam:30, sound:true, update:false, offline:'ready', offP:100, licEnd:0, check:null, checking:false };
    const got=[]; let seq=0;
    await ctx.route('**/api/control', r=>{ const b=JSON.parse(r.request().postData()||'{}'); got.push(b);
      if(b.key!==KEY) return json(r, 403, { ok:false, why:'key' });
      if(b.op==='cmd'){ seq++; const n=seq; setTimeout(()=>{ snap.done=n; snap[b.k]=b.v; }, 400); return json(r, 200, { ok:true, now:Date.now(), n }); }
      snap.at=Date.now(); return json(r, 200, { ok:true, now:Date.now(), snap, seq }); });
    p=await ctx.newPage(); await p.goto(origin+'/apps/space/phone.html#c='+CODE+'&k='+KEY);
    const named=await p.waitForFunction(()=>{ const b=document.querySelector('.ph-top b'); return b && b.textContent; }, null, { timeout:15e3 }).then(h=>h.jsonValue(), ()=>null);
    const after=await p.evaluate(()=>({ hash:location.hash, kept:localStorage.getItem('handsong.space.phoneStands')||'' }));
    ok('the phone page shows the stand, wipes the key from the address, keeps it on the phone: '+named, named==='Hall A' && after.hash==='' && after.kept.includes(CODE));
    await p.locator('.ph-opt', { hasText:'Rain' }).click();
    let cmd=null; for(let i=0;i<50 && !cmd;i++){ cmd=got.find(x=>x.op==='cmd')||null; if(!cmd) await p.waitForTimeout(100); }
    ok('a tap sends one command: '+JSON.stringify(cmd && { k:cmd.k, v:cmd.v }), !!cmd && cmd.k==='room' && cmd.v==='room.rain' && got.filter(x=>x.op==='cmd').length===1);
    const done=await p.waitForFunction(()=>!!document.querySelector('.ph-state.done'), null, { timeout:15e3 }).then(()=>true, ()=>false);
    const chosen=await p.evaluate(()=>{ const o=document.querySelector('.ph-opt.on'); return o && o.textContent; });
    ok('«Done» once the stand reports it; the room shown as chosen: '+chosen, done && chosen==='Rain');
    await p.goto(origin+'/apps/space/phone.html#c='+CODE+'&k='+'x'.repeat(32));
    const refused=await p.waitForSelector('.ph-err', { timeout:15e3 }).then(e=>e.textContent(), ()=>null);
    ok('CONTROL: a wrong key — the page says so: '+refused, !!refused && /no longer works/.test(refused));
    await p.close();
  } catch(e){ bad.push('ERROR — '+(e && e.message || e)); }
  finally{ await ctx.close().catch(()=>{}); }
  return { pass:!bad.length, lines:[...lines.map(l=>`${label}: ${l}`), ...bad.map(b=>`${label}: NOT A PASS — ${b}`)] };
}
async function uiNightStale(page, label){
  const lines=[], bad=[];
  await page.evaluate(L=>{ for(const [k,v] of L) localStorage.setItem(k,v); }, NIGHT_STALE);
  await page.reload();
  await within(page.waitForFunction(()=>window.P && document.getElementById('start').classList.contains('on') && getComputedStyle(document.getElementById('nightBegin')).display!=='none', null, { timeout:0 }), 60e3, 'reloading the app');
  await page.waitForTimeout(300);
  const st=await page.evaluate(nightLabels, ['#start']);
  const head=await page.evaluate(()=>{ const h=document.querySelector('.night-start-head'), w=h.querySelector('.night-word'), s=h.querySelector('.night-sub');
    return { text:h.textContent.replace(/\s+/g,' ').trim(), below:s.getBoundingClientRect().top>=w.getBoundingClientRect().bottom-1, lang:document.documentElement.lang }; });
  if(st.bad.length || st.n<5) bad.push(`the start card after stale values: ${st.n} texts, ${st.bad.length} not labelled (${st.bad.join(', ')})`);
  else lines.push(`the start card after ${NIGHT_STALE.length} stale values: ${st.n} texts, all labelled, language «${head.lang}»`);
  if(!/hand·song night/.test(head.text) || !head.below) bad.push(`the title reads «${head.text}»${head.below?'':', «night» not on its own line'}`);
  if(!['en','ru'].includes(head.lang)) bad.push(`the language fell to «${head.lang}»`);
  { await page.evaluate(()=>{ const b=document.getElementById('nightBegin'); window.__nlKeep=b.textContent; b.textContent=''; });
    const c=await page.evaluate(nightLabels, ['#start']);
    await page.evaluate(()=>{ document.getElementById('nightBegin').textContent=window.__nlKeep; delete window.__nlKeep; });
    if(!c.bad.some(x=>/nightBegin/.test(x))) bad.push('CONTROL: a blanked Begin label was not caught'); else lines.push('CONTROL: a blanked Begin label is caught'); }
  await nightBeginHear(page);
  await within(page.waitForFunction(()=>!document.getElementById('start').classList.contains('on'), null, { timeout:0 }), LIMIT_START, 'the start after Begin');
  const shownNow=()=>page.evaluate(()=>{ const vis=id=>{ const e=document.getElementById(id); return !!e && getComputedStyle(e).display!=='none' && e.getBoundingClientRect().height>0; };
    return { cal:vis('nightCalCard') && !document.getElementById('nightCal').hidden, cards:vis('nightCards'), coach:vis('nightCoach') ? document.getElementById('nightCoachText').textContent : '' }; });
  /* NIGHT-11 part 4: play first — after Begin no calibration offer and no card; the coaching line «Raise a hand», labelled (a ?probe page: the in-play lesson does not come by itself) */
  let s=null, early=false; for(let i=0;i<16;i++){ s=await shownNow(); if(s.cal || s.cards) early=true; if(s.coach) break; await page.waitForTimeout(250); }
  if(early) bad.push('a calibration offer or a card came after Begin, before any note');
  if(!s.coach) bad.push('no coaching line after Begin'); else lines.push(`after Begin: no offer, no card, the coaching line «${s.coach}»`);
  /* NIGHT-17: Settings → How to play begins the in-play lesson (the cards are no longer opened by it): its line labelled, the controls hidden; Skip ends it */
  await page.evaluate(()=>{ document.getElementById('nightInfoBtn').click(); document.getElementById('nightHowTo').click(); });
  { const up=await page.waitForFunction(()=>!document.getElementById('nightLearn').hidden, null, { timeout:3000 }).then(()=>true, ()=>false); await page.waitForTimeout(300);
    const r=await page.evaluate(nightLabels, ['#nightLearn']), st=await page.evaluate(()=>({ a:document.getElementById('nightLearnA').textContent, shell:document.getElementById('nightShell').classList.contains('show'), cards:!document.getElementById('nightCards').hidden }));
    if(!up || st.cards) bad.push(`Settings → How to play did not begin the lesson (lesson ${up}, cards ${st.cards})`);
    else if(r.bad.length || !st.a || st.shell) bad.push(`the lesson from Settings: ${r.bad.length} texts not labelled (${r.bad.join(', ')}), line «${st.a}», controls ${st.shell ? 'shown' : 'hidden'}`);
    else lines.push(`Settings → How to play begins the lesson: «${st.a}», ${r.n} texts labelled, the controls hidden`);
    await page.evaluate(()=>document.getElementById('nightLearnSkip').click()); await page.waitForTimeout(200);
    if(await page.evaluate(()=>!document.getElementById('nightLearn').hidden)) bad.push('Skip did not end the lesson from Settings'); else lines.push('Skip ends it'); }
  /* NIGHT-7c: the music under all this, and full screen on the Begin tap */
  { const h=await nightHeard(page); musicJudge(h, true, 'with stale values', lines, bad);
    if(h.fs.asked>=1 && h.fs.granted>=1 && !h.fs.deferred && !h.fs.undecided) lines.push(`camera already granted («${h.fs.cam}»): full screen asked on the Begin tap and granted (asked ${h.fs.asked}, granted ${h.fs.granted}, now ${h.fs.on ? 'on' : 'off'})`);
    else bad.push(`full screen on the Begin tap with the camera granted: asked ${h.fs.asked}, granted ${h.fs.granted}, refused ${h.fs.refused}, deferred ${h.fs.deferred}, camera «${h.fs.cam}» (api ${h.fs.api})`); }
  return { pass:!bad.length, lines:[...lines.map(l=>`${label}: ${l}`), ...bad.map(b=>`${label}: NOT A PASS — ${b}`)] };
}
/* the music measure judged: on = audible within 6 s of the tap, playing in the live view, started once (no restart when the face came) */
function musicJudge(h, on, what, lines, bad){
  if(on){ if(h.first!=null && h.first<=6000 && h.view.same && h.view.starts===1 && h.takeover) lines.push(`music ${what}: audible ${h.first} ms after Begin, ${h.at4} dBFS at 4 s, ${h.last} at 10 s; in the live view, started once; the profile took over within 3 s of the start's end`);
    else bad.push(`music ${what}: first audible ${h.first==null ? 'never' : h.first+' ms'} (6000 at most), live view ${h.view.same} ${JSON.stringify(h.view)}, started ${h.view.starts} times (once wanted), audio ${h.ac}, the start ${h.startEnded ? 'ended' : 'did not end'}, the profile ${h.takeover ? 'took over' : 'did NOT take over within 3 s of the start’s end'}${h.faceAt==null ? '' : ' (first seen at '+h.faceAt+' ms)'}`); }
  else { if(h.first==null && h.ac==='running') lines.push(`music ${what}: silent for 10 s with the audio running`); else bad.push(`music ${what}: audible ${h.first} ms after Begin (audio ${h.ac})`); }
}
/* NIGHT-7c — the music on a FRESH profile (everything cleared), and the CONTROLS: a stored «off» (the person's own choice) must fail the
   «music on» judgement — the measure can say «not playing»; a browser that refuses full screen once must fail the Begin-tap judgement, and
   the next tap in the flow (a card) must ask again and get it */
async function uiNightMusic(page, label){
  const lines=[], bad=[];
  const skipFlow=async ()=>{ for(let i=0;i<8;i++){ const s=await page.evaluate(()=>({ cal:!document.getElementById('nightCal').hidden, cards:getComputedStyle(document.getElementById('nightCards')).display!=='none' }));
      if(s.cards) return true; if(s.cal) await page.click('#nightCalNo'); await page.waitForTimeout(250); } return false; };
  const reloadWith=async kv=>{ await page.evaluate(L=>{ localStorage.clear(); for(const [k,v] of L) localStorage.setItem(k,v); }, kv); await page.reload();
    await within(page.waitForFunction(()=>window.P && document.getElementById('start').classList.contains('on') && getComputedStyle(document.getElementById('nightBegin')).display!=='none', null, { timeout:0 }), 60e3, 'reloading the app'); };
  const started=()=>within(page.waitForFunction(()=>!document.getElementById('start').classList.contains('on'), null, { timeout:0 }), LIMIT_START, 'the start after Begin');
  /* fresh */
  await reloadWith([['handsong.nightBg','dark']]); await nightBeginHear(page); await started();
  if(await skipFlow()) await page.click('#nightCardSkip');
  const hFresh=await nightHeard(page); musicJudge(hFresh, true, 'on a fresh profile', lines, bad);
  /* DESIGN-1 CONTROL: the take-over held back (the face's view override put back in place, the very view it holds: nothing glides) — the wait must
     run out and the same judge must fail; then the override is released */
  { const held=await page.evaluate(async ()=>{ const B=await import('/apps/night/bed.js'), S=await import('/core/scales.js'); B.bedViewOver(S.CUR()); return true; });
    const t=await nightTakeover(page, true), v=await page.evaluate(async ()=>(await import('/apps/night/bed2.js')).bed2ViewDbg());
    await page.evaluate(async ()=>{ (await import('/apps/night/bed.js')).bedViewOver(null); });
    const l=[], b=[]; musicJudge({ ...hFresh, takeover:t, view:v }, true, 'with the take-over held back', l, b);
    if(held && !t && b.length) lines.push('CONTROL: with the take-over held back the 3-s wait runs out and the music judgement fails');
    else bad.push(`CONTROL: the take-over held back was not caught (wait ${t ? 'came' : 'ran out'}, judge ${b.length ? 'failed' : 'passed'}) — the take-over check cannot fail`); }
  /* the controls */
  await reloadWith([['handsong.nightBg','dark'], ['handsong.nightMusicMode','off']]); await nightBeginHear(page, true); await started();
  const cards=await skipFlow(), h=await nightHeard(page);
  { const l=[], b=[]; musicJudge(h, true, 'with off stored', l, b); if(b.length) lines.push('CONTROL: a stored «off» fails the «music on» judgement'); else bad.push('CONTROL: the «music on» judgement passed with «off» stored — it cannot fail'); }
  musicJudge(h, false, 'with «off» stored (the person’s choice)', lines, bad);
  if(h.fs.refused>=1) lines.push('CONTROL: a browser that refuses full screen fails the Begin-tap judgement'); else bad.push(`CONTROL: the refusal was not seen (granted ${h.fs.granted}, refused ${h.fs.refused})`);
  { const fsNow=()=>page.evaluate(async ()=>(await import('/apps/night/fullscreen.js')).fsDbg());   // NIGHT-11: the second chance is the camera's moment (the Begin tap still counting) or the next tap
    let f=await fsNow(); if(!f.on){ if(cards) await page.click('#nightCardNext'); else await page.mouse.click(640, 400); await page.waitForTimeout(400); f=await fsNow(); }
    if(f.granted===1 && f.atCamera+f.retried===1) lines.push(`after the refusal full screen was asked again ${f.atCamera ? 'when the camera ran (the Begin tap still counting)' : 'on the next tap'} and granted (asked ${f.asked})`); else bad.push(`after the refusal no second ask: ${JSON.stringify(f)}`);
    if(cards && await page.evaluate(()=>getComputedStyle(document.getElementById('nightCards')).display!=='none')) await page.click('#nightCardSkip'); }
  return { pass:!bad.length, lines:[...lines.map(l=>`${label}: ${l}`), ...bad.map(b=>`${label}: NOT A PASS — ${b}`)] };
}

/* NIGHT-8b — THE FIRST FRAMES OF THE NIGHT PAGE (the user saw Full's start card for about a second). A new page of this session loads the app
   with a recorder run before any of the page's own code: at every animation frame (each one is about to be painted) it notes which of Full's
   start items and which of Night's are visible, for 4 s. The app's main.js is held back 1.2 s, so many frames come before any of the page's
   scripts run (as on a slow phone). PASS: from the very first frame Night's title and Begin show and nothing of Full's start card; CONTROL the
   same page with Night's body class taken out of its markup (the NIGHT-8 page) must show Full's items in its early frames. */
const FP_REC=()=>{ const fr=[]; window.__fp=fr; const t0=performance.now();
  const vis=sel=>{ const e=document.querySelector(sel); if(!e) return false; const s=getComputedStyle(e), r=e.getBoundingClientRect(); return s.display!=='none' && s.visibility!=='hidden' && +s.opacity>0 && r.width>0 && r.height>0; };
  const FULL=['#start .startCard > h1', '#start .startTag', '#startBtn', '#learnBtn', '#fsBtnStart', '#startSupport'], NIGHT=['.night-start-head', '#nightBegin'];
  try{ new PerformanceObserver(l=>{ for(const e of l.getEntries()) if(/\/still\/still-[a-z]+\.webp/.test(e.name) && fr.stillAt==null) fr.stillAt=Math.round(e.responseEnd-t0); }).observe({ type:'resource', buffered:true }); }catch(e){}   // DESIGN-1 part D
  /* a page in the same context finds the picture in its memory cache (no resource-timing entry): its arrival is also timed by loading it (the same address) */
  const stillLoad=()=>{ const e=document.getElementById('nightStill'); if(!e || fr.loadAsked) return; const m=getComputedStyle(e).backgroundImage.match(/url\("?([^")]+)"?\)/); if(!m) return;
    fr.loadAsked=true; const i=new Image(); i.onload=()=>{ if(fr.stillAt==null) fr.stillAt=Math.round(performance.now()-t0); }; i.src=m[1]; };
  const still=()=>{ const e=document.getElementById('nightStill'); stillLoad(); if(!vis('#nightStill')) return null; const bg=getComputedStyle(e).backgroundImage; return /still-[a-z]+\.webp/.test(bg) ? bg.replace(/^.*\/(still-[a-z]+\.webp).*$/, '$1') : null; };
  const tick=()=>{ if(document.body && document.getElementById('start')) fr.push({ t:Math.round(performance.now()-t0), full:FULL.filter(vis), night:NIGHT.filter(vis), js:!!document.querySelector('.night-start-head svg'), still:still(), startBg:getComputedStyle(document.getElementById('start')).backgroundColor });
    if(performance.now()-t0<4000) requestAnimationFrame(tick); else fr.done=true; };
  requestAnimationFrame(tick); };
async function nightFirstFrames(page, control, noStill=false){
  const ctx=page.context(), p=await ctx.newPage(), url=page.url();
  try{
    await p.addInitScript(FP_REC);
    await p.route(u=>/\/apps\/night\/main\.js$/.test(u.pathname), async r=>{ await new Promise(z=>setTimeout(z, 1200)); await r.continue(); });
    if(control) await p.route(u=>/\/apps\/night\/(index\.html)?$/.test(u.pathname), async r=>{ const resp=await r.fetch(); const body=(await resp.text()).replace(/<body class="night-boot[^"]*">/, '<body>'); await r.fulfill({ response:resp, body }); });
    if(noStill) await p.route(u=>/\/apps\/night\/(index\.html)?$/.test(u.pathname), async r=>{ const resp=await r.fetch(); const body=(await resp.text()).replace(/<div id="nightStill"[^>]*>[\s\S]*?<\/div>/, ''); await r.fulfill({ response:resp, body }); });   // DESIGN-1 CONTROL: the page before the still
    await p.goto(url, { waitUntil:'commit' });
    await within(p.waitForFunction(()=>window.__fp && window.__fp.done, null, { timeout:0, polling:200 }), 30e3, 'the first frames');
    const r=await p.evaluate(()=>({ f:window.__fp.slice(), at:window.__fp.stillAt==null ? null : window.__fp.stillAt })); r.f.stillAt=r.at; return r.f;   // an array's own properties do not cross page.evaluate: the time comes beside it
  } finally { await p.close().catch(()=>{}); }
}
async function uiNightFirstFrames(page, label){
  const lines=[], bad=[], judge=F=>{ const early=F.filter(f=>!f.js), wrong=F.filter(f=>f.full.length || f.night.length<2);
    return { n:F.length, early:early.length, wrong, first:F[0] }; };
  const ok=judge(await nightFirstFrames(page, false)), ctl=judge(await nightFirstFrames(page, true));
  if(!ok.n || !ok.early) bad.push(`no frame was captured before the page's scripts ran (${ok.n} frames, ${ok.early} early) — the check saw nothing`);
  else if(ok.wrong.length) bad.push(`${ok.wrong.length} of ${ok.n} frames show Full's start items or miss Night's (first at ${ok.wrong[0].t} ms: Full ${ok.wrong[0].full.join(', ')||'none'}, Night ${ok.wrong[0].night.join(', ')||'none'})`);
  else lines.push(`the first frames: ${ok.n} frames in 4 s (${ok.early} before the page's scripts, the first at ${ok.first.t} ms) — every one shows Night's title and Begin, none of Full's start card`);
  if(!(ctl.early && ctl.wrong.some(f=>!f.js && f.full.length))) bad.push(`CONTROL: the page without Night's body class showed no Full item in its early frames (${ctl.n} frames, ${ctl.early} early) — the check cannot fail`);
  else lines.push(`CONTROL: the NIGHT-8 page (no body class) shows Full's start items in ${ctl.wrong.filter(f=>!f.js).length} of its ${ctl.early} early frames`);
  /* DESIGN-1 part D: the room's still behind the start card from the first frame (the layer shown with its picture's address in every frame, the start card's own
     background clear), its picture arrived within 2 s on this local server; CONTROL the page without the still layer must fail */
  { const F=await nightFirstFrames(page, false), N=await nightFirstFrames(page, false, true);
    const judge=X=>{ const no=X.filter(f=>!f.still), opaque=X.filter(f=>!/rgba\(0, 0, 0, 0\)|transparent/.test(f.startBg)); return { n:X.length, early:X.filter(f=>!f.js).length, no, opaque, at:X.stillAt, file:(X.find(f=>f.still)||{}).still }; };
    const a=judge(F), b=judge(N);
    if(!a.n || !a.early) bad.push('the still: no early frame captured');
    else if(a.no.length || a.opaque.length) bad.push(`the still: ${a.no.length} of ${a.n} frames without it (first at ${(a.no[0]||{}).t} ms), ${a.opaque.length} with the start card's own background over it`);
    else if(!(a.at!=null && a.at<=2000)) bad.push(`the still's picture arrived at ${a.at} ms (2000 at most on this local server)`);
    else lines.push(`the start still: in all ${a.n} frames from the first (${a.early} before the page's scripts), «${a.file}», its picture arrived ${a.at} ms after the page began`);
    if(!b.no.length) bad.push('CONTROL: the page without the still layer still showed a still — the check cannot fail'); else lines.push(`CONTROL: the page without the still layer fails (${b.no.length} of ${b.n} frames without a still)`); }
  return { pass:!bad.length, lines:[...lines.map(l=>`${label}: ${l}`), ...bad.map(b=>`${label}: NOT A PASS — ${b}`)] };
}
/* NIGHT-8b — FULL SCREEN WITH THE CAMERA UNDECIDED (the user's Poco: full screen ended at the camera prompt and never came back). The camera
   permission is taken away (the browser then answers «prompt»), and the Android behaviour is played: the camera request ends full screen
   (CAM_PROMPT: the query answers «prompt»; getUserMedia ends full screen, a 0.6-s prompt, then the real camera). Begin must NOT ask (deferred, never asked while undecided); the
   camera runs; the next tap (the calibration offer's «No», or a card) asks and gets it — the real browser's full screen, no stub. CONTROL the
   old way (fsAskAlwaysDbg: Begin asks anyway) is caught: asked while undecided, and the prompt ends it. */
/* the browser's side of an undecided camera, played before the page's own code (only while this tab's flag is set): the permission query answers
   «prompt» (the runner's fake-media flag keeps the real one «granted») and turns «granted», with its change event, once the camera opens; the
   camera request ends full screen first and keeps the «prompt» up 0.6 s (Android Chrome) */
const CAM_PROMPT=()=>{ try{ if(sessionStorage.getItem('__camPrompt')!=='1') return; }catch(e){ return; }
  const P=navigator.permissions, q=P.query.bind(P), st=new EventTarget(); st.state='prompt'; st.name='camera'; st.onchange=null;
  P.query=dsc=>dsc && dsc.name==='camera' ? Promise.resolve(st) : q(dsc);
  const md=navigator.mediaDevices, g=md.getUserMedia.bind(md); window.__prompts=0;
  md.getUserMedia=async c=>{ window.__prompts++; if(document.fullscreenElement) await document.exitFullscreen().catch(()=>{}); await new Promise(r=>setTimeout(r, 600));
    if(document.fullscreenElement) await document.exitFullscreen().catch(()=>{});   // NIGHT-11: a full screen that came while the prompt was up ends too (the camera is now asked at once in the tap)
    const s=await g(c); if(st.state!=='granted'){ st.state='granted'; st.dispatchEvent(new Event('change')); } return s; }; };
const camPromptPages=new WeakSet();
async function nightFsUndecided(page, oldWay){
  if(!camPromptPages.has(page)){ await page.addInitScript(CAM_PROMPT); camPromptPages.add(page); }
  try{
    await page.evaluate(()=>{ localStorage.clear(); localStorage.setItem('handsong.nightBg', 'dark'); sessionStorage.setItem('__camPrompt', '1'); }); await page.reload();
    await within(page.waitForFunction(()=>window.P && document.getElementById('start').classList.contains('on') && getComputedStyle(document.getElementById('nightBegin')).display!=='none', null, { timeout:0 }), 60e3, 'reloading the app');
    const cam=await page.evaluate(async old=>{ (await import('/apps/night/fullscreen.js')).fsAskAlwaysDbg(old);
      try{ return (await navigator.permissions.query({ name:'camera' })).state; }catch(e){ return 'no query'; } }, oldWay);
    await page.click('#nightBegin'); await page.waitForTimeout(300);
    const atBegin=await page.evaluate(async ()=>(await import('/apps/night/fullscreen.js')).fsDbg());
    await within(page.waitForFunction(()=>!document.getElementById('start').classList.contains('on'), null, { timeout:0 }), LIMIT_START, 'the start after Begin');
    let tapped=null; await page.waitForTimeout(600);   // NIGHT-11: no offer, no card — when the camera ran (the Begin tap still counting) full screen may be on already; else a tap on the page
    if(!(await page.evaluate(async ()=>(await import('/apps/night/fullscreen.js')).fsDbg().on))){ await page.mouse.click(640, 400); tapped='the page'; } else tapped='none needed (asked when the camera ran)';
    await page.waitForTimeout(500);
    const after=await page.evaluate(async ()=>({ fs:(await import('/apps/night/fullscreen.js')).fsDbg(), prompts:window.__prompts, btn:document.getElementById('nightFsBtn').hidden,
      /* NIGHT-17: real Chrome also answers «display-mode: fullscreen» while the page is full (headless does not) — that answer stubbed */
      ...await (async ()=>{ const F=await import('/apps/night/fullscreen.js'), mm=window.matchMedia; window.matchMedia=q=>({ matches:/display-mode: fullscreen/.test(q) || mm.call(window, q).matches });
        try{ return { stubStand:F.fsStandalone(), stubCan:F.fsCanToggle(), oldWay:navigator.standalone===true || window.matchMedia('(display-mode: fullscreen), (display-mode: standalone)').matches }; } finally{ window.matchMedia=mm; } })() }));   // NIGHT-17: the corner button while full
    await page.evaluate(async ()=>{ (await import('/apps/night/fullscreen.js')).fsAskAlwaysDbg(false); if(document.fullscreenElement) await document.exitFullscreen().catch(()=>{}); });
    return { cam, atBegin, after, tapped };
  } finally { await page.evaluate(()=>sessionStorage.removeItem('__camPrompt')).catch(()=>{}); }
}
async function uiNightFsUndecided(page, label){
  const lines=[], bad=[], r=await nightFsUndecided(page, false), B=r.atBegin, A=r.after.fs;
  if(r.cam!=='prompt') bad.push(`the camera permission read «${r.cam}», not «prompt» — the undecided case was not reached`);
  if(B.undecided!==0 || B.deferred!==1) bad.push(`Begin asked for full screen with the camera undecided (asked ${B.asked}, while undecided ${B.undecided}, deferred ${B.deferred}, permission «${r.cam}»)`);   // NIGHT-11: an ask once the camera runs is allowed (the camera's moment)
  else lines.push(`camera permission «${r.cam}»: Begin asked for the camera only (full screen deferred, never asked while undecided)`);
  if(!r.tapped) bad.push('no calibration offer or card came to tap after the camera ran');
  else if(!(A.on && A.granted>=1 && A.undecided===0 && r.after.prompts>=1)) bad.push(`after the camera ran, a tap on ${r.tapped} did not bring full screen: ${JSON.stringify({ on:A.on, asked:A.asked, granted:A.granted, refused:A.refused, undecided:A.undecided, prompts:r.after.prompts, cam:A.cam })}`);
  else lines.push(`the camera prompt came (${r.after.prompts}), then ${/^none/.test(r.tapped) ? 'full screen was asked when the camera ran (the Begin tap still counting)' : 'the tap on '+r.tapped+' asked'} and full screen is on (asked ${A.asked}, granted ${A.granted}, never while undecided) — the browser's real full screen`);
  if(A.on && (r.after.btn || A.standalone)) bad.push(`full screen is on but the corner button is hidden (${r.after.btn}) or the page reads as a home-screen app (${A.standalone}) — NIGHT-17`);
  else if(A.on) lines.push('while full, the corner button shows and the page is not taken for a home-screen app (NIGHT-17)');
  if(A.on && (r.after.stubStand || !r.after.stubCan)) bad.push(`with real Chrome's «display-mode: fullscreen» answer, the full page reads as a home-screen app (${r.after.stubStand}) or hides the button (can ${r.after.stubCan}) — NIGHT-17`);
  else if(A.on) lines.push(`with real Chrome's «display-mode: fullscreen» answer (stubbed) the full page is still not a home-screen app and the button stays`);
  if(A.on && !r.after.oldWay) bad.push('CONTROL: the old test (before NIGHT-17) did not read the stubbed answer as a home-screen app — the hiding could not be caught');
  else if(A.on) lines.push('CONTROL: the old test (before NIGHT-17) reads the same answer as a home-screen app — it would have hidden the button');
  const c=await nightFsUndecided(page, true), CA=c.after.fs;
  if(c.atBegin.asked>=1 && (c.atBegin.undecided>=1 || CA.undecided>=1) && CA.exits>=1) lines.push(`CONTROL: the old way (Begin asks anyway) is caught — asked while undecided ${CA.undecided}, the prompt ended it (exits ${CA.exits})`);
  else bad.push(`CONTROL: the old way was not caught: ${JSON.stringify({ begin:c.atBegin, after:CA })}`);
  return { pass:!bad.length, lines:[...lines.map(l=>`${label}: ${l}`), ...bad.map(b=>`${label}: NOT A PASS — ${b}`)] };
}

/* NIGHT-10 — THE CAMERA CHOICE with two made-up cameras (TWO_CAMS, played before the page's own code while this tab's flag is set): the list
   names a front camera (mirrored) and a back one (not mirrored); every open is the runner's real fake camera, its settings telling the chosen
   device and facing; a device the list no longer has refuses with OverconstrainedError. Checks: Settings → Camera shows both, named «Front» /
   «Back» on a made-up phone, the open one marked, nothing technical; a tap on Back switches LIVE — the start card never comes back, the music
   goes on (started once), the hand model keeps detecting — and the back camera is NOT mirrored (camFacing, mirrored(), flipX) while the hands keep
   their roles (the playing hand unchanged) and the calibration reads this camera's own record; the choice is kept and the next start opens it;
   a kept camera that is gone opens the default quietly (no message). CONTROLS: the back camera forced mirrored fails the mirroring judgement;
   a gone camera with core's fallback switched off fails the quiet-start judgement. */
const TWO_CAMS=()=>{ try{ if(sessionStorage.getItem('__twoCams')!=='1') return; }catch(e){ return; }
  const CAMS=[{ deviceId:'cam-front', label:'Front camera', facing:'user' }, { deviceId:'cam-back', label:'Back camera', facing:'environment' }];
  const md=navigator.mediaDevices, g=md.getUserMedia.bind(md); window.__camOpened=[];
  md.enumerateDevices=async ()=>CAMS.map(c=>({ deviceId:c.deviceId, label:c.label, kind:'videoinput', groupId:'g-'+c.deviceId, toJSON(){ return this; } }));
  md.getUserMedia=async c=>{ const v=(c && c.video)||{}, want=v.deviceId && (v.deviceId.exact||v.deviceId); let cam;
    if(want){ cam=CAMS.find(x=>x.deviceId===want); if(!cam) throw new DOMException('the camera is gone', 'OverconstrainedError'); }
    else cam= v.facingMode==='environment' ? CAMS[1] : CAMS[0];
    const s=await g({ video:{ width:{ ideal:640 }, height:{ ideal:480 } }, audio:false }), tr=s.getVideoTracks()[0], gs=tr.getSettings.bind(tr);
    tr.getSettings=()=>({ ...gs(), deviceId:cam.deviceId, facingMode:cam.facing }); Object.defineProperty(tr, 'label', { value:cam.label, configurable:true });
    window.__camOpened.push(cam.deviceId); return s; }; };
const twoCamPages=new WeakSet();
async function camStart(page, kept, noFallback=false){
  if(!twoCamPages.has(page)){ await page.addInitScript(TWO_CAMS); twoCamPages.add(page); }
  await page.evaluate(k=>{ localStorage.clear(); localStorage.setItem('handsong.nightBg', 'dark'); localStorage.setItem('handsong.nightCards', '2'); localStorage.setItem('handsong.nightCalOffered', '["*"]'); if(k) localStorage.setItem('handsong.nightCam', JSON.stringify({ deviceId:k })); sessionStorage.setItem('__twoCams', '1'); }, kept);
  await page.reload();
  await within(page.waitForFunction(()=>window.P && document.getElementById('start').classList.contains('on') && getComputedStyle(document.getElementById('nightBegin')).display!=='none', null, { timeout:0 }), 60e3, 'reloading the app');
  if(noFallback) await page.evaluate(async ()=>{ (await import('/core/vision.js')).camOpenDbg({ noFallback:true, noRetry:true }); });
  await page.click('#nightBegin');
  const ok=await page.waitForFunction(()=>!document.getElementById('start').classList.contains('on'), null, { timeout:LIMIT_START }).then(()=>true, ()=>false);
  for(let i=0;ok && i<16;i++){ const c=await page.evaluate(()=>{ const e=document.getElementById('nightCal'); return !!e && !e.hidden && getComputedStyle(document.getElementById('nightCalCard')).display!=='none'; });   // the calibration offer for this camera: «No»
    if(c){ await page.click('#nightCalNo'); break; } await page.waitForTimeout(250); }
  await page.waitForTimeout(500);
  const st=await page.evaluate(async ()=>{ const V=await import('/core/vision.js'), S=await import('/core/state.js'); return { opened:window.__camOpened.slice(), pick:V.cameraPickInfo(), facing:S.camFacing, mirrored:S.mirrored(),
    msg:(document.getElementById('loadmsg')||{}).textContent||'', retry:!(document.getElementById('camRetry')||{ hidden:true }).hidden, start:document.getElementById('start').classList.contains('on') }; });
  if(noFallback) await page.evaluate(async ()=>{ (await import('/core/vision.js')).camOpenDbg({ reset:true }); });
  return { ok, ...st };
}
async function uiNightCamera(page, label){
  const lines=[], bad=[];
  try{
    const a=await camStart(page, null);
    if(!a.ok || a.facing!=='user' || !a.mirrored) bad.push(`the default start: ${JSON.stringify(a)}`);
    await page.evaluate(async ()=>{ const C=await import('/apps/night/camera.js'); C.camEnvDbg({ ua:'Mozilla/5.0 (Linux; Android 13) Mobile', platform:'Linux armv8l', touch:5 }); document.getElementById('nightInfoBtn').click(); });
    await page.waitForTimeout(400); await page.click('#nightTabHands'); await page.waitForTimeout(300);   // DESIGN-1 part C: the camera sits in the Hands tab (a real tap)
    const list=await page.evaluate(async ()=>{ const I=await import('/core/i18n.js'), sec=document.getElementById('nightCamSec'), b=[...document.querySelectorAll('#nightCamSeg button')];
      return { shown:!sec.hidden && getComputedStyle(sec).display!=='none', names:b.map(x=>x.textContent), want:[I.t('night.cam.front'), I.t('night.cam.back')], on:b.map(x=>x.classList.contains('on')) }; });   // the page's own language
    if(!list.shown || list.names.join()!==list.want.join() || list.on.join()!=='true,false' || list.names.some(x=>/cam-/.test(x))) bad.push('Settings → Camera: '+JSON.stringify(list));
    else lines.push(`Settings → Camera on a made-up phone: «${list.names[0]}» (open, marked) · «${list.names[1]}»; no ids shown`);
    const before=await page.evaluate(async ()=>{ const B2=await import('/apps/night/bed2.js'), V=await import('/core/vision.js'), S=await import('/core/state.js'), HC=await import('/core/handcal.js');
      return { starts:B2.bed2ViewDbg().starts, det:V.pumpStats().detected, hand:JSON.stringify(S.handFn.ld), cal:HC.handCalRead().camera }; });
    await page.click('#nightCamSeg button:nth-child(2)'); await page.waitForTimeout(2500);
    const after=await page.evaluate(async ()=>{ const B2=await import('/apps/night/bed2.js'), V=await import('/core/vision.js'), S=await import('/core/state.js'), HC=await import('/core/handcal.js'), A=await import('/core/audio.js'), C=await import('/apps/night/camera.js');
      return { starts:B2.bed2ViewDbg().starts, playing:B2.bed2ViewDbg().on, ac:A.AC && A.AC.state, det:V.pumpStats().detected, hand:JSON.stringify(S.handFn.ld), cal:HC.handCalRead().camera, facing:S.camFacing, mirrored:S.mirrored(),
        fx:S.flipX(0.2), start:document.getElementById('start').classList.contains('on'), kept:C.camDbg().saved, opened:window.__camOpened.slice(), on:[...document.querySelectorAll('#nightCamSeg button')].map(x=>x.classList.contains('on')) }; });
    const mirrorOK=s=>s.facing==='environment' && s.mirrored===false && s.fx===0.2;
    if(after.start || after.starts!==before.starts || after.ac!=='running') bad.push(`the switch was not live: ${JSON.stringify({ start:after.start, starts:[before.starts, after.starts], ac:after.ac })}`);
    else if(!(after.det>before.det)) bad.push(`the hand model stopped detecting after the switch (${before.det} → ${after.det})`);
    else lines.push(`a tap on Back switched live: no start card, the music started once and plays on (audio ${after.ac}), detections ${before.det} → ${after.det}`);
    if(!mirrorOK(after)) bad.push(`the back camera: ${JSON.stringify({ facing:after.facing, mirrored:after.mirrored, flipX:after.fx })}`); else lines.push('the back camera is not mirrored (camFacing environment, flipX(0.2) = 0.2: the picture and the hands together)');
    if(after.hand!==before.hand) bad.push(`the hands' roles changed with the camera: ${before.hand} → ${after.hand}`); else lines.push('the hands keep their roles (the playing hand unchanged)');
    if(after.cal===before.cal) bad.push('the calibration reads the same record for both cameras'); else lines.push(`the calibration is this camera's own (${before.cal.slice(0,10)}… → ${after.cal.slice(0,10)}…)`);
    if(!after.kept || after.kept.deviceId!=='cam-back' || after.on.join()!=='false,true') bad.push(`the choice: kept ${JSON.stringify(after.kept)}, marked ${after.on}`);
    { await page.evaluate(async ()=>{ (await import('/core/state.js')).setCamFacing('user'); }); const c=await page.evaluate(async ()=>{ const S=await import('/core/state.js'); return { facing:S.camFacing, mirrored:S.mirrored(), fx:S.flipX(0.2) }; });
      await page.evaluate(async ()=>{ (await import('/core/state.js')).setCamFacing('environment'); });
      if(mirrorOK(c)) bad.push('CONTROL: the back camera forced mirrored passed the mirroring judgement'); else lines.push('CONTROL: the back camera forced mirrored fails the mirroring judgement'); }
    const b=await camStart(page, 'cam-back');
    if(!b.ok || b.opened[0]!=='cam-back' || !mirrorOK({ facing:b.facing, mirrored:b.mirrored, fx:b.mirrored ? 0.8 : 0.2 })) bad.push(`the kept camera at the next start: ${JSON.stringify(b)}`); else lines.push('the next start opened the kept back camera (not mirrored)');
    const g=await camStart(page, 'cam-gone');
    if(!g.ok || g.start || g.retry || g.opened.slice(-1)[0]!=='cam-front' || !g.pick.missed) bad.push(`a kept camera that is gone: ${JSON.stringify(g)}`); else lines.push('a kept camera that is gone: the default opened quietly (the start card closed, no retry, no error), the miss noted');
    const x=await camStart(page, 'cam-gone', true);
    if(x.ok && !x.start && !x.retry) bad.push('CONTROL: a gone camera without the fallback still started quietly — the judgement cannot fail'); else lines.push('CONTROL: without core\'s fallback a gone camera fails the start (the judgement catches it)');
  } finally { await page.evaluate(()=>{ try{ sessionStorage.removeItem('__twoCams'); localStorage.removeItem('handsong.nightCam'); }catch(e){} }).catch(()=>{}); }
  return { pass:!bad.length, lines:[...lines.map(l=>`${label}: ${l}`), ...bad.map(b=>`${label}: NOT A PASS — ${b}`)] };
}

/* NIGHT-11 part 2 — AN HONEST START, each case in a FRESH context of this browser (no cache, no storage):
   (A) main.js held back 3 s, «Still loading» after 1.5 s (?probe&bootslow): from the first paint Begin reads as loading (dimmed, no taps, busy) and a
       real tap does nothing visible; the line «Still loading» comes; once the app is ready the look goes and a tap starts it. <html lang> is the
       page's language. CONTROL: the page without its loading class shows Begin live while nothing works.
   (B) main.js refused: a plain message with Reload, never a dead page. CONTROL: without the guard script nothing says so.
   (C) a messenger's browser (Instagram's user agent on Android): «Open this page in Chrome» with a copy-link button on the start card, in English and
       Russian; the copy button copies (or selects the link).
   (D) a camera refused at once (no prompt): the same box, and Night's words. CONTROL: a refusal after 1.2 s (a person said no) gets the denied
       words naming Night's button, no box.
   (E) the hand model's progress on the start card (a percent), no failure message after a good start; (F) the model held back with a 2.5-s stall
       limit: «did not finish loading» and Try again; released, Try again starts the app. CONTROL: with the default 20-s limit nothing is said in 6 s. */
const AWV_IG='Mozilla/5.0 (Linux; Android 14; 22111317PG; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/126.0.0.0 Mobile Safari/537.36 Instagram 300.0.0.0 Android';
const MODEL_RE=/\/core\/vendor\/mediapipe\/[^/]+\/hand_landmarker\.task/;   // CORE-22: the model from our own origin
async function freshPage(page, o={}){
  const ctx=await page.context().browser().newContext({ viewport:{ width:1280, height:800 }, ...(o.ua ? { userAgent:o.ua } : {}), ...(o.locale ? { locale:o.locale } : {}), ...(o.ctxOpt||{}) }), origin=new URL(page.url()).origin;   // DESIGN-1: ctxOpt (reduced motion)
  await ctx.grantPermissions(['camera','microphone','clipboard-read','clipboard-write'], { origin }); if(CDN_CACHE) await cdnCache(ctx);
  await ctx.addInitScript(()=>{ try{ if(!localStorage.getItem('handsong.nightBg')) localStorage.setItem('handsong.nightBg','dark'); }catch(e){} });
  if(o.init) await ctx.addInitScript(o.init[0], o.init[1]);
  const p=await ctx.newPage(); return { ctx, p, url:origin+'/apps/night/index.html?probe'+(o.q||'') };
}
const bootState=p=>p.evaluate(()=>{ const b=document.getElementById('nightBegin'), s=getComputedStyle(b), m=document.getElementById('nightBootMsg');
  return { loading:document.body.classList.contains('night-loading'), op:+s.opacity, pe:s.pointerEvents, busy:b.getAttribute('aria-busy'), msg:!!m && !m.hidden && getComputedStyle(m).display!=='none', kind:m && m.dataset.kind || '',
    text:(document.getElementById('nightBootText')||{}).textContent||'', reload:(document.getElementById('nightBootReload')||{}).textContent||'', start:document.getElementById('start').classList.contains('on'),
    starting:document.getElementById('start').classList.contains('busy'), loadmsg:(document.getElementById('loadmsg')||{}).textContent||'', lang:document.documentElement.lang, ready:!!(window.__nightBoot && window.__nightBoot.state().done) }; });
const tapAt=async (p, sel)=>{ const r=await p.evaluate(s=>{ const b=document.querySelector(s).getBoundingClientRect(); return [b.x+b.width/2, b.y+b.height/2]; }, sel); await p.mouse.click(r[0], r[1]); };
async function uiNightStart(page, label){
  const lines=[], bad=[], close=async c=>{ await c.ctx.close().catch(()=>{}); };
  const startOk=p=>p.waitForFunction(()=>!document.getElementById('start').classList.contains('on'), null, { timeout:LIMIT_START }).then(()=>true, ()=>false);
  /* (A) and its CONTROL */
  for(const control of [false, true]){ const c=await freshPage(page, { q:'&bootslow=1500' });
    try{
      await c.p.route(u=>/\/apps\/night\/main\.js$/.test(u.pathname), async r=>{ await new Promise(z=>setTimeout(z, 3000)); await r.continue(); });
      if(control) await c.p.route(u=>/\/apps\/night\/(index\.html)?$/.test(u.pathname), async r=>{ const resp=await r.fetch(); await r.fulfill({ response:resp, body:(await resp.text()).replace('night-boot night-loading', 'night-boot') }); });
      await c.p.goto(c.url, { waitUntil:'commit' }); await c.p.waitForSelector('#nightBegin', { state:'attached' }); await c.p.waitForTimeout(500);   // not «domcontentloaded»: it waits for the modules
      const a=await bootState(c.p); await tapAt(c.p, '#nightBegin'); await c.p.waitForTimeout(400); const a2=await bootState(c.p);
      const look=a.loading && a.op<0.8 && a.pe==='none' && a.busy==='true' && !a.ready;
      if(control){ if(look) bad.push('CONTROL: the page without its loading class still read as loading — the check cannot fail'); else lines.push(`CONTROL: without the loading class Begin looks live while nothing works (opacity ${a.op}, taps ${a.pe})`); continue; }
      if(!look) bad.push('Begin does not read as loading before the app works: '+JSON.stringify(a));
      else if(!a2.start || a2.starting || a2.loadmsg) bad.push('a tap during loading did something: '+JSON.stringify(a2));
      else lines.push(`from the first paint Begin reads as loading (opacity ${a.op}, no taps, busy) and a real tap does nothing visible`);
      await c.p.waitForTimeout(800); const sl=await bootState(c.p);
      if(!(sl.msg && sl.kind==='slow' && sl.text.length>20 && sl.reload)) bad.push('«Still loading» did not come: '+JSON.stringify(sl)); else lines.push(`after 1.5 s: «${sl.text}» with «${sl.reload}»`);
      await c.p.waitForFunction(()=>window.__nightBoot && window.__nightBoot.state().done, null, { timeout:60e3 }); await c.p.waitForTimeout(300);
      const r=await bootState(c.p), L=await c.p.evaluate(async ()=>(await import('/core/i18n.js')).lang);
      if(r.loading || r.op<0.99 || r.pe==='none' || r.busy || r.msg) bad.push('ready, but Begin still reads as loading or the line stays: '+JSON.stringify(r)); else lines.push('ready: the loading look and the line are gone');
      if(r.lang!==L || !['en','ru'].includes(L)) bad.push(`<html lang> «${r.lang}», the page's language «${L}»`); else lines.push(`<html lang> follows the language («${r.lang}»)`);
      await tapAt(c.p, '#nightBegin'); const go=await c.p.waitForFunction(()=>{ const s=document.getElementById('start'); return s.classList.contains('busy') || !s.classList.contains('on'); }, null, { timeout:5000 }).then(()=>true, ()=>false);
      if(!go) bad.push('after ready a tap on Begin did not start the app'); else lines.push('after ready a tap on Begin starts the app');
    } finally { await close(c); } }
  /* (B) and its CONTROL */
  for(const control of [false, true]){ const c=await freshPage(page);
    try{
      await c.p.route(u=>/\/apps\/night\/main\.js$/.test(u.pathname), r=>r.abort());
      if(control) await c.p.route(u=>/\/apps\/night\/guard\.js$/.test(u.pathname), r=>r.abort());
      await c.p.goto(c.url, { waitUntil:'commit' }); await c.p.waitForSelector('#nightBegin', { state:'attached' }); await c.p.waitForTimeout(1500); const b=await bootState(c.p);
      if(control){ if(b.msg) bad.push('CONTROL: without the guard a message still showed'); else lines.push('CONTROL: without the guard script a refused module leaves the page silent'); continue; }
      if(!(b.msg && b.kind==='fail' && b.text.length>20 && b.reload)) bad.push('a refused module left no message: '+JSON.stringify(b)); else lines.push(`a refused module: «${b.text}» with «${b.reload}»`);
    } finally { await close(c); } }
  /* (C) a messenger's browser */
  { const c=await freshPage(page, { ua:AWV_IG, locale:'en-US' });
    try{
      await c.p.goto(c.url); await c.p.waitForFunction(()=>window.__nightBoot && window.__nightBoot.state().done, null, { timeout:60e3 }); await c.p.waitForTimeout(300);
      const box=()=>c.p.evaluate(()=>{ const b=document.getElementById('nightInApp'); return { on:!b.hidden && getComputedStyle(b).display!=='none', text:document.getElementById('nightInAppText').textContent, copy:document.getElementById('nightInAppCopy').textContent, url:document.getElementById('nightInAppUrl').value }; });
      const e=await box(), T=await c.p.evaluate(async ()=>{ const I=await import('/core/i18n.js'); return { copy:I.t('night.inapp.copy'), copied:I.t('night.inapp.copied') }; });
      if(!(e.on && /Chrome/.test(e.text) && !/[а-яё]/i.test(e.text) && e.copy===T.copy && /apps\/night/.test(e.url))) bad.push('a messenger\'s browser: '+JSON.stringify(e)); else lines.push(`a messenger's browser: «${e.text.slice(0,60)}…» with «${e.copy}»`);
      await c.p.click('#nightInAppCopy'); await c.p.waitForTimeout(300);
      const k=await c.p.evaluate(()=>({ btn:document.getElementById('nightInAppCopy').textContent, sel:document.activeElement && document.activeElement.id }));
      if(!(k.btn===T.copied || k.sel==='nightInAppUrl')) bad.push('the copy button did nothing: '+JSON.stringify(k)); else lines.push(k.btn===T.copied ? 'the copy button copied the link' : 'the copy button selected the link');
      await c.p.evaluate(()=>localStorage.setItem('handsong.night.lang','ru')); await c.p.reload(); await c.p.waitForFunction(()=>window.__nightBoot && window.__nightBoot.state().done, null, { timeout:60e3 }); await c.p.waitForTimeout(300);
      const r=await box(); if(!(r.on && /[а-яё]/i.test(r.text) && /Chrome/.test(r.text) && /[а-яё]/i.test(r.copy))) bad.push('in Russian: '+JSON.stringify(r)); else lines.push(`in Russian: «${r.text.slice(0,50)}…» with «${r.copy}»`);
    } finally { await close(c); } }
  /* (D) a refusal at once, and its CONTROL (after 1.2 s) */
  for(const ms of [0, 1200]){ const c=await freshPage(page, { init:[d=>{ const md=navigator.mediaDevices; md.getUserMedia=()=>new Promise((_,rej)=>setTimeout(()=>rej(new DOMException('refused', 'NotAllowedError')), d));
      const P=navigator.permissions, q=P.query.bind(P); P.query=x=>x && x.name==='camera' ? Promise.resolve({ state:'prompt', addEventListener(){} }) : q(x); }, ms] });
    try{
      await c.p.goto(c.url); await c.p.waitForFunction(()=>window.__nightBoot && window.__nightBoot.state().done, null, { timeout:60e3 });
      await c.p.click('#nightBegin');
      await c.p.waitForFunction(()=>!document.getElementById('camRetry').hidden, null, { timeout:LIMIT_START });
      const s=await c.p.evaluate(async ()=>{ const I=await import('/core/i18n.js'); const b=document.getElementById('nightInApp');
        return { msg:document.getElementById('loadmsg').textContent, box:!b.hidden && getComputedStyle(b).display!=='none', inapp:I.t('night.cam.inapp'), begin:I.t('night.begin'), start:I.t('start.play') }; });
      if(!ms){ if(!(s.box && s.msg===s.inapp)) bad.push('a camera refused at once: '+JSON.stringify(s)); else lines.push(`a camera refused at once: «${s.msg}» and the open-in-browser box`); }
      else { if(s.box || s.msg===s.inapp) bad.push('CONTROL: a refusal after 1.2 s was taken for «without asking»'); else if(!s.msg.includes(s.begin) || s.msg.includes('«'+s.start+'»') || /press Start/.test(s.msg)) bad.push('the denied words do not name Night\'s button: '+s.msg);
        else lines.push(`CONTROL: a refusal after 1.2 s gets the denied words naming «${s.begin}», no box`); }
    } finally { await close(c); } }
  /* (D2) CORE-23: the hold, by itself and exactly — a refusal coming 200 ms after the request, while a «build» of three 700-ms steps runs on
     this thread. With the hold before each step the refusal is timed at ≈ 200 ms (quick: no prompt shown); CONTROL without it: behind a step
     (≥ 450 ms, read as a person's no). (D3) the wiring on Night's real page: its build asks the hold before each of its 4 heavy steps;
     CONTROL: the page's camHold stripped from main.js → no asks. */
  for(const held of [true, false]){ const c=await freshPage(page);
    try{
      await c.p.goto(c.url); await c.p.waitForFunction(()=>window.__nightBoot && window.__nightBoot.state().done, null, { timeout:60e3 });
      const r=await c.p.evaluate(async held=>{ const V=await import('/core/vision.js'), I=await import('/apps/night/pure/inapp.js');
        navigator.mediaDevices.getUserMedia=()=>new Promise((_,rej)=>setTimeout(()=>rej(new DOMException('refused', 'NotAllowedError')), 200));
        const P=navigator.permissions, q=P.query.bind(P); P.query=x=>x && x.name==='camera' ? Promise.resolve({ state:'prompt', addEventListener(){} }) : q(x);   // as (D): not granted yet
        const hold= held ? V.camHoldOf(I.QUICK_DENY_MS) : async ()=>{}, busy=ms=>{ const t=performance.now(); while(performance.now()-t<ms); };
        V.camOpenDbg({ noRetry:true });   // one request, one answer (the start's 1-s retry would time a second request)
        const camP=V.startCamera().then(()=>null, e=>e), t0=performance.now();
        while(!V.camHoldInfo().pending){ if(performance.now()-t0>3000) return { err:'the camera request never started' }; await new Promise(z=>setTimeout(z, 1)); }
        for(let i=0;i<3;i++){ await hold(); busy(700); await new Promise(z=>setTimeout(z, 0)); }
        const e=await Promise.race([camP, new Promise(z=>setTimeout(()=>z({ name:'none' }), 10e3))]);
        return { name:e && e.name, ms:e && Math.round(e.gumMs), quick:!!e && I.quickDeny(e.name, e.gumMs) }; }, held);
      if(r.err) bad.push('(D2) '+r.err);
      else if(held){ if(!r.quick) bad.push(`(D2) with the hold a refusal at 200 ms was timed ${r.ms} ms (${r.name}) — not read as «without asking»`); else lines.push(`(D2) with the hold: a refusal at 200 ms during a 3 × 700-ms build is timed ${r.ms} ms — «without asking»`); }
      else { if(r.quick) bad.push(`(D2) CONTROL: without the hold the refusal still read quick (${r.ms} ms) — the check cannot fail`); else lines.push(`(D2) CONTROL: without the hold it is timed ${r.ms} ms behind a step — read as a person's no`); }
    } finally { await close(c); } }
  for(const strip of [false, true]){ const c=await freshPage(page);
    try{
      if(strip) await c.p.route(u=>/\/apps\/night\/main\.js$/.test(u.pathname), async r=>{ const resp=await r.fetch(); await r.fulfill({ response:resp, body:(await resp.text()).replace('camHold:QUICK_DENY_MS', 'camHold:0') }); });
      await c.p.goto(c.url); await c.p.waitForFunction(()=>window.__nightBoot && window.__nightBoot.state().done, null, { timeout:60e3 });
      /* the early build (before the tap) ends with path.runs set; read once it has, at most 60 s */
      let h=null; const t0=Date.now();
      while(Date.now()-t0<60e3){ h=await c.p.evaluate(async ()=>{ const V=await import('/core/vision.js'); return { ...V.camHoldInfo(), path:V.pathInfo().runs }; }); if(h.path) break; await c.p.waitForTimeout(250); }
      if(!h || !h.path) bad.push('(D3) the early model build did not finish within 60 s'+(strip ? ' (CONTROL)' : ''));
      if(!strip){ if(!(h && h.asks>=4)) bad.push('(D3) the model build of Night did not ask the hold before its heavy steps: '+JSON.stringify(h)); else lines.push(`(D3) Night's model build asked the hold ${h.asks} times (both builds, both warm-ups)`); }
      else { if(h && h.asks>0) bad.push('(D3) CONTROL: with camHold stripped the build still asked the hold — the check cannot fail'); else lines.push(`(D3) CONTROL: camHold stripped → the build asks no hold (${h ? h.asks : 'n/a'})`); }
    } finally { await close(c); } }
  /* (E) the progress; (F) the stall and Try again; its CONTROL */
  { const c=await freshPage(page, { init:[()=>{ window.__msgs=[]; document.addEventListener('DOMContentLoaded', ()=>{ const m=document.getElementById('loadmsg'); new MutationObserver(()=>{ const x=m.textContent; if(x && window.__msgs[window.__msgs.length-1]!==x) window.__msgs.push(x); }).observe(m, { childList:true, characterData:true, subtree:true }); }); }, null] });
    try{
      await c.p.goto(c.url); await c.p.waitForFunction(()=>window.__nightBoot && window.__nightBoot.state().done, null, { timeout:60e3 });
      await c.p.click('#nightBegin'); const ok=await startOk(c.p); const m=await c.p.evaluate(()=>window.__msgs.slice()), b=await bootState(c.p);
      const pc=m.filter(x=>/\d+ %/.test(x));
      if(!ok || pc.length<1 || b.msg) bad.push(`the model's progress: started ${ok}, ${m.length} lines (${m.slice(0,4).join(' | ')}), boot message ${b.msg}`);
      else lines.push(`the model's progress on the start card: ${pc.length} percent lines (${pc[0]} … ${pc[pc.length-1]}), then the camera; no failure message after the start`);
    } finally { await close(c); } }
  for(const control of [false, true]){ const c=await freshPage(page, { q:control ? '' : '&modelstall=2500' });
    try{
      const held=[]; const hold=r=>{ held.push(r); }; await c.ctx.route(MODEL_RE, hold);
      await c.p.goto(c.url); await c.p.waitForFunction(()=>window.__nightBoot && window.__nightBoot.state().done, null, { timeout:60e3 });
      await c.p.click('#nightBegin');
      const said=await c.p.waitForFunction(()=>!document.getElementById('camRetry').hidden, null, { timeout:control ? 6000 : 30000 }).then(()=>true, ()=>false);
      const s=await c.p.evaluate(async ()=>{ const I=await import('/core/i18n.js'); return { msg:document.getElementById('loadmsg').textContent, want:I.t('night.load.modelFail', { again:I.t('start.retry') }) }; });
      if(control){ if(said) bad.push('CONTROL: with the default limit the stall was reported within 6 s'); else lines.push('CONTROL: with the default 20-s limit nothing is said in 6 s (still loading)'); continue; }
      if(!said || s.msg!==s.want) bad.push('a stalled model: '+JSON.stringify({ said, ...s })); else lines.push(`a stalled model (2.5 s): «${s.msg}» and Try again`);
      await c.ctx.unroute(MODEL_RE, hold); for(const r of held) r.abort().catch(()=>{});
      await c.p.click('#camRetry'); const ok=await startOk(c.p);
      if(!ok) bad.push('Try again after the stall did not start the app'); else lines.push('released, Try again started the app');
    } finally { await close(c); } }
  return { pass:!bad.length, lines:[...lines.map(l=>`${label}: ${l}`), ...bad.map(b=>`${label}: NOT A PASS — ${b}`)] };
}

/* NIGHT-12 → NIGHT-17 stage 3 — «HOW TO PLAY» ON THE START SCREEN, real taps on a fresh profile: the link under Begin (labelled in the page's language, then in
   Russian after a reload) starts the app in the tap (Begin's own handler) and the in-play lesson comes over the room: its line in words (no raw key),
   the controls hidden; Skip ends it. CONTROL: Begin alone on the same kind of page (a ?probe page: never due by itself) brings no lesson — the lesson
   comes from the link, not by chance. Every wait has a limit and fails at it. (The NIGHT-12 cards over the start card are gone with it.) */
const learnState=p=>p.evaluate(async ()=>{ const L=await import('/apps/night/learn.js'), d=L.learnDbg(), $=id=>document.getElementById(id);
  return { on:d.on, a:d.a, b:d.b, start:$('start').classList.contains('on'), shell:$('nightShell').classList.contains('show'), shown:!$('nightLearn').hidden && getComputedStyle($('nightLearn')).display!=='none',
    link:$('nightStartHowTo').textContent, skip:$('nightLearnSkip').textContent }; });
async function uiNightHowTo(page, label){
  const lines=[], bad=[], booted=p=>p.waitForFunction(()=>window.__nightBoot && window.__nightBoot.state().done, null, { timeout:60e3 });
  const started=p=>p.waitForFunction(()=>!document.getElementById('start').classList.contains('on'), null, { timeout:LIMIT_START }).then(()=>true, ()=>false);
  const lessonUp=(p, ms)=>p.waitForFunction(()=>!document.getElementById('nightLearn').hidden && document.getElementById('nightLearnA').textContent.length>0, null, { timeout:ms }).then(()=>true, ()=>false);
  for(const control of [false, true]){ const c=await freshPage(page);
    try{
      await c.p.goto(c.url); await booted(c.p); await c.p.waitForTimeout(200);
      if(control){ await tapAt(c.p, '#nightBegin'); if(!await started(c.p)){ bad.push('CONTROL: Begin did not start the app'); continue; }
        const up=await lessonUp(c.p, 3000); if(up) bad.push('CONTROL: Begin alone on a ?probe page brought the lesson — the check cannot tell the link from chance'); else lines.push('CONTROL: Begin alone brings no lesson here (3 s)'); continue; }
      const T=await c.p.evaluate(async ()=>{ const I=await import('/core/i18n.js'); return { how:I.t('night.howTo') }; });
      const a=await learnState(c.p); if(a.link!==T.how) bad.push(`the link reads «${a.link}», wanted «${T.how}»`);
      await tapAt(c.p, '#nightStartHowTo');
      if(!await started(c.p)){ bad.push('the link did not start the app'); continue; }
      if(!await lessonUp(c.p, 15000)){ bad.push('the lesson did not come within 15 s of the start: '+JSON.stringify(await learnState(c.p))); continue; }
      await c.p.waitForTimeout(300); const b=await learnState(c.p);
      if(!b.on || !b.shown || /night\.learn/.test(b.a+b.b) || b.shell) bad.push('the lesson after the link: '+JSON.stringify(b)); else lines.push(`«${a.link}» under Begin starts the app and the lesson: «${b.a}» / «${b.b}», the controls hidden`);
      await tapAt(c.p, '#nightLearnSkip'); await c.p.waitForTimeout(200); const s2=await learnState(c.p);
      if(s2.on || s2.shown) bad.push('Skip did not end the lesson: '+JSON.stringify(s2)); else lines.push(`«${b.skip}» ends it`);
      await c.p.evaluate(()=>localStorage.setItem('handsong.night.lang','ru')); await c.p.reload(); await booted(c.p); await c.p.waitForTimeout(200);
      const r0=await learnState(c.p), CYR=/[а-яё]/i; await tapAt(c.p, '#nightStartHowTo');
      const up=await started(c.p) && await lessonUp(c.p, 15000), r=await learnState(c.p);
      if(!(up && CYR.test(r0.link) && CYR.test(r.a))) bad.push('in Russian: '+JSON.stringify({ up, link:r0.link, ...r })); else lines.push(`in Russian: «${r0.link}» brings «${r.a}»`);
    } finally { await c.ctx.close().catch(()=>{}); } }
  return { pass:!bad.length, lines:[...lines.map(l=>`${label}: ${l}`), ...bad.map(b=>`${label}: NOT A PASS — ${b}`)] };
}

/* DESIGN-1 part C — «NIGHT settings tabs»: the settings card in three tabs, real taps on a fresh profile (Dark), at a laptop size (1280 × 800) and a phone
   size (390 × 844), in English then in Russian. Per tab: exactly its pane shows; its controls are visible and the other tabs' are not; «How to play» stays
   visible; NIGHT-13: no «More» anywhere — every control of a tab shows at once (Hands on screen and the reset in Hands, the full note field in Picture).
   The layout, judged on every visible line of the pane: no two lines overlap, none sticks out of the card, the card does not scroll sideways, a note sits under
   its label. NIGHT-13: THE CARD STANDS STILL — its box (top, left, width, height) is the same under all three tabs. Behaviour (English, laptop): the Lightweight
   switch and the note-field switch still do what they did (their state and the stored value), switched back. CONTROLS: every pane forced visible must fail
   «one pane»; a note pulled up over its row must fail the layout; the panes without their shared cell (a hidden pane taking no room) must fail «stands still». */
const SET_TABS_WANT={ sound:{ show:['nightMusicVol','nightMusicAnswerTg'] }, picture:{ show:['nightBgSeg','nightQualSeg','nightFieldTg'] },
  hands:{ show:['nightHandSeg','nightTravel','nightFxSens','nightDotsSeg','nightCalReset'] } };
/* the card's box under each tab (real taps) → the differences from the first tab's box, px. SHARE-4 full check: + the card's content height (scrollHeight) —
   a card held at its largest height (Russian on a phone: every tab taller than the screen) keeps its box whatever the panes do, so the box alone let
   the CONTROL pass; the content height still differs when a hidden pane takes no room */
async function setCardStill(p){ const box=[];
  for(const tab of ['sound','picture','hands']){ await p.click(`#nightSetTabs [data-tab="${tab}"]`); await p.waitForTimeout(120);
    box.push(await p.evaluate(()=>{ const c=document.getElementById('nightInfo'), r=c.getBoundingClientRect(); return [r.top, r.left, r.width, r.height, c.scrollHeight]; })); }
  const moved=[]; box.forEach((b,i)=>{ if(i && b.some((v,k)=>Math.abs(v-box[0][k])>0.5)) moved.push(`${['sound','picture','hands'][i]} ${b.map(Math.round).join('/')} vs ${box[0].map(Math.round).join('/')}`); });
  return { moved, box:box[0].map(Math.round) }; }
function setJudge(W){
  const $=id=>document.getElementById(id), card=$('nightInfo'), vis=e=>{ if(!e) return false; for(let q=e;q && q!==document.body;q=q.parentElement){ const s=getComputedStyle(q); if(s.display==='none' || s.visibility==='hidden') return false; } const r=e.getBoundingClientRect(); return r.width>0 && r.height>0; };
  const panes=[...card.querySelectorAll('[data-pane]')].filter(vis).map(p=>p.dataset.pane), tab=(card.querySelector('[role=tab][aria-selected=true]')||{}).dataset||{};
  const out={ panes, tab:tab.tab||null, missing:[], extra:[], layout:[], howTo:vis($('nightHowTo')), lines:0 };
  if(panes.length!==1) return out;
  const p=card.querySelector(`[data-pane="${panes[0]}"]`), want=W[panes[0]];
  for(const id of want.show) if(!vis($(id))) out.missing.push(id);
  for(const [k,w] of Object.entries(W)) if(k!==panes[0]) for(const id of w.show) if(vis($(id))) out.extra.push(id);
  const items=[...p.children].filter(vis); out.mores=card.querySelectorAll('.night-more, .night-more-body').length;
  const C=card.getBoundingClientRect(); out.lines=items.length;
  const R=items.map(e=>[e.id || e.className.split(' ')[0], e.getBoundingClientRect()]);
  for(const [n,r] of R) if(r.left<C.left-0.5 || r.right>C.right+0.5) out.layout.push(`${n} sticks out of the card (${Math.round(r.left)}…${Math.round(r.right)} in ${Math.round(C.left)}…${Math.round(C.right)})`);
  for(let i=0;i<R.length;i++) for(let j=i+1;j<R.length;j++){ const a=R[i][1], b=R[j][1]; if(Math.min(a.right,b.right)-Math.max(a.left,b.left)>1 && Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)>1) out.layout.push(`${R[i][0]} × ${R[j][0]} overlap`); }
  if(card.scrollWidth>card.clientWidth+1) out.layout.push(`the card scrolls sideways (${card.scrollWidth} > ${card.clientWidth})`);
  for(const nt of p.querySelectorAll('.night-tg-note')){ if(!vis(nt)) continue; const lab=nt.previousElementSibling; if(lab && nt.getBoundingClientRect().top<lab.getBoundingClientRect().bottom-1) out.layout.push(`a note is not under its label (${nt.closest('button').id})`); }
  for(const ctl of p.querySelectorAll('.night-row > .night-seg, .night-tg, .night-vol, .night-sl')){ if(!vis(ctl)) continue; const r=ctl.getBoundingClientRect(); if(r.right>C.right+0.5) out.layout.push(`${ctl.id||ctl.className} runs past the card's edge`); }
  return out;
}
async function setStart(page, lang, vp){
  const c=await freshPage(page, { init:[L=>{ try{ localStorage.setItem('handsong.night.lang', L); }catch(e){} }, lang] });
  await c.p.setViewportSize(vp); await c.p.goto(c.url); await c.p.waitForFunction(()=>window.__nightBoot && window.__nightBoot.state().done, null, { timeout:60e3 });
  await tapAt(c.p, '#nightBegin'); await c.p.waitForFunction(()=>!document.getElementById('start').classList.contains('on'), null, { timeout:LIMIT_START });
  await c.p.waitForFunction(()=>document.getElementById('nightShell').classList.contains('show'), null, { timeout:30e3 });
  await c.p.click('#nightInfoBtn'); await c.p.waitForTimeout(300); return c;
}
const dropStyle=(p, tag)=>p.evaluate(t=>{ for(const s of document.querySelectorAll('style')) if(s.textContent.includes(t)) s.remove(); }, tag);
async function uiNightSettings(page, label){
  const lines=[], bad=[];
  for(const lang of ['en','ru']){ const c=await setStart(page, lang, { width:1280, height:800 });
    try{
      for(const vp of [{ width:1280, height:800 }, { width:390, height:844 }]){ await c.p.setViewportSize(vp); await c.p.waitForTimeout(300); const at=`${lang}, ${vp.width}×${vp.height}`, seen=[];
        for(const tab of ['sound','picture','hands']){ await c.p.click(`#nightSetTabs [data-tab="${tab}"]`); await c.p.waitForTimeout(150);
          const j=await c.p.evaluate(setJudge, SET_TABS_WANT);
          if(j.panes.length!==1 || j.panes[0]!==tab || j.tab!==tab) bad.push(`${at}: the tab «${tab}» shows the panes ${j.panes.join(', ')||'none'} (selected «${j.tab}»)`);
          if(j.missing.length) bad.push(`${at}, ${tab}: not visible ${j.missing.join(', ')}`); if(j.extra.length) bad.push(`${at}, ${tab}: another tab's controls visible ${j.extra.join(', ')}`);
          if(!j.howTo) bad.push(`${at}, ${tab}: «How to play» is not visible`);
          if(j.mores) bad.push(`${at}, ${tab}: a «More» line is still in the card (${j.mores})`);
          if(j.layout.length) bad.push(`${at}, ${tab}: ${j.layout.slice(0,4).join('; ')}`);
          seen.push(`${tab} ${j.lines} lines`); }
        const still=await setCardStill(c.p);
        if(still.moved.length) bad.push(`${at}: the card moves when the tab changes — ${still.moved.join('; ')}`);
        else lines.push(`${at}: one pane per tab, all its controls shown (no «More»), «How to play» under each; layout clean (${seen.join(', ')}); the card stands still (${still.box.join('/')} under every tab)`);
        { await c.p.addStyleTag({ content:'#nightShell .night-panes > .night-pane[hidden]{ display:none !important; } /*ctl-c*/' }); const m=await setCardStill(c.p); await dropStyle(c.p, 'ctl-c');
          if(!m.moved.length) bad.push(`${at}: CONTROL the panes without their shared cell did not move the card — the check cannot fail`); else lines.push(`${at}: CONTROL the panes without their shared cell move the card (${m.moved[0]})`); }
        if(vp.width===390){   // the CONTROLS, once per language at the phone size
          await c.p.addStyleTag({ content:'#nightShell .night-pane[hidden]{ visibility:visible !important; } /*ctl-a*/' }); const a=await c.p.evaluate(setJudge, SET_TABS_WANT); await dropStyle(c.p, 'ctl-a');
          if(a.panes.length===1) bad.push(`${at}: CONTROL every pane forced visible still read as one pane — the check cannot fail`); else lines.push(`${at}: CONTROL every pane forced visible is caught (${a.panes.length} panes)`);
          await c.p.click('#nightSetTabs [data-tab="picture"]'); await c.p.waitForTimeout(100);
          await c.p.addStyleTag({ content:'.night-card #nightFieldTg{ margin-top:-2.4em !important; } /*ctl-b*/' }); const b=await c.p.evaluate(setJudge, SET_TABS_WANT); await dropStyle(c.p, 'ctl-b');   // UI-1: the quality notes are gone — the note-field switch pulled over the row above
          if(!b.layout.some(x=>/overlap/.test(x))) bad.push(`${at}: CONTROL a switch pulled over its row was not caught — the layout check cannot fail`); else lines.push(`${at}: CONTROL a switch pulled over its row is caught`); }
      }
      if(lang==='en'){ await c.p.setViewportSize({ width:1280, height:800 }); await c.p.click('#nightSetTabs [data-tab="picture"]'); await c.p.waitForTimeout(100);
        const st=()=>c.p.evaluate(async ()=>{ const S=await import('/core/state.js'), on=document.querySelector('#nightQualSeg .on'); return { light:!!on && on.dataset.q==='light', q:on ? on.dataset.q : null, stored:localStorage.getItem('handsong.nightLight'), field:!!(S.nightView && S.nightView.fieldAll) }; });   // NIGHT-16: Light is a quality choice
        let s0=await st(); if(s0.light){ await c.p.click('#nightQualSeg [data-q="reduced"]'); await c.p.waitForTimeout(200); s0=await st(); }   // RELEASE-1: a weak GPU's first visit starts at Light (PERF-4) — the test starts from Standard
        const back=s0.q||'reduced'; await c.p.click('#nightQualSeg [data-q="light"]'); await c.p.waitForTimeout(200); const s1=await st(); await c.p.click(`#nightQualSeg [data-q="${back}"]`); await c.p.waitForTimeout(200); const s2=await st();
        await c.p.click('#nightFieldTg'); await c.p.waitForTimeout(100); const f1=await st(); await c.p.click('#nightFieldTg'); await c.p.waitForTimeout(100); const f2=await st();
        if(!s1.light || s1.stored!=='1' || s2.q!==back || s2.stored!=='0') bad.push('the quality choice Light and back: '+JSON.stringify([s0, s1, s2]));
        else if(f1.field===s0.field || f2.field!==s0.field) bad.push('the note-field switch: '+JSON.stringify([s0, f1, f2]));
        else lines.push(`the quality choice Light (stored «${s1.stored}») and back to ${back}, and the note-field switch, work from their tab`); }
    } finally { await c.ctx.close().catch(()=>{}); } }
  return { pass:!bad.length, lines:[...lines.map(l=>`${label}: ${l}`), ...bad.map(b=>`${label}: NOT A PASS — ${b}`)] };
}

/* DESIGN-1 part D — «NIGHT reveal»: from the Begin tap to the live forest, frame by frame, on a fresh profile with the forest chosen. The room is made LATE on
   purpose (its three.js held back until 2.5 s after the start ends; the stand-in's deadline pushed out of the way in every case alike), so the gap between
   the start card and the live forest really exists. Judged per frame after the start ends: COVERED = the still whole (waiting: opaque, no mask) or the live
   forest fully shown (drawn, veil lifted, opacity 1); a frame that is neither is a black frame — none allowed. Also: the phases came in order (wait →
   reveal → done), the still breathed while it waited, the emblem's dot was shown and moved into the picture, the drifting lights moved on the start screen.
   CONTROL: the old way (?probe&nostill: no still after the start) under the same late room must show black frames. REDUCED MOTION (a context that asks for
   it): a plain fade — no mask, no dot, no breathing, the lights drawn once and still. */
const REVEAL_REC=()=>{ window.__rv=[]; window.__rvStop=false; const t0=performance.now();
  (async ()=>{ const S=await import('/apps/night/still.js'), H=await import('/apps/night/scene/host.js');
    const step=()=>{ const st=S.stillDbg(), c=document.getElementById('scene'), I=H.sceneInfo();
      window.__rv.push({ t:Math.round(performance.now()-t0), start:document.getElementById('start').classList.contains('on'), phase:st.phase, look:st.look, shown:st.shown,
        breathe:document.getElementById('nightStill').classList.contains('breathe'), dot:st.dot, sop:c ? +getComputedStyle(c).opacity : 0, veil:c ? c.classList.contains('veil') : true, rendered:I.rendered||0,
        pulse:st.pulse, rest:(H.sceneRestDbg().room||{}).rest, motionK:(H.sceneRestDbg().room||{}).motionK, dotSt:st.dotSt });   // NIGHT-13b: the dot outlives the reveal   // NIGHT-13: the tap's pulse, the room's camera at rest
      if(!window.__rvStop) requestAnimationFrame(step); };
    requestAnimationFrame(step); })(); };
async function revealRun(page, o={}){
  const c=await freshPage(page, { q:o.q||'', ...(o.reduced ? { ctxOpt:{ reducedMotion:'reduce' } } : {}), init:[()=>{ try{ localStorage.setItem('handsong.nightBg','forest'); }catch(e){} }, null] });
  let open=null; const gate=new Promise(r=>{ open=r; });
  try{
    if(o.late) await c.p.route(u=>/\/apps\/night\/vendor\/three-r128\/three\.min\.js$/.test(u.pathname), async r=>{ await gate; await r.continue(); });
    else open();
    await c.p.goto(c.url); await c.p.waitForFunction(()=>window.__nightBoot && window.__nightBoot.state().done, null, { timeout:60e3 });
    await c.p.evaluate(async ()=>{ (await import('/apps/night/scene/host.js')).sceneOpenDbg({ lateMs:120000 }); });   // no stand-in in the way (alike in every case)
    const d0=await c.p.evaluate(async ()=>(await import('/apps/night/still.js')).stillDbg().draws); await c.p.waitForTimeout(1500);
    const pre=await c.p.evaluate(async ()=>(await import('/apps/night/still.js')).stillDbg());
    await c.p.evaluate(REVEAL_REC); await tapAt(c.p, '#nightBegin');
    await c.p.waitForFunction(()=>!document.getElementById('start').classList.contains('on'), null, { timeout:LIMIT_START });
    if(o.late){ await c.p.waitForTimeout(2500); open(); }
    const done=await c.p.waitForFunction(()=>{ const f=window.__rv[window.__rv.length-1]; return !!f && f.phase==='done' && f.sop>=0.99 && !f.veil && f.rendered>0 && (f.dotSt==='done' || f.dotSt==='off'); }, null, { timeout:90e3, polling:200 }).then(()=>true, ()=>false);
    await c.p.waitForTimeout(400); await c.p.evaluate(()=>{ window.__rvStop=true; });
    const F=await c.p.evaluate(()=>window.__rv.slice());
    return { F, done, lights:pre.draws-d0, plain:pre.plain, image:pre.image };
  } finally { open(); await c.ctx.close().catch(()=>{}); }
}
function revealJudge(R){
  const after=R.F.filter(f=>!f.start), black=after.filter(f=>!((f.phase==='start' || f.phase==='wait') && f.shown && f.look && f.look.opacity>=0.99 && f.look.clear<=0) && !(f.sop>=0.99 && !f.veil && f.rendered>0));
  const order=[]; for(const f of after) if(order[order.length-1]!==f.phase) order.push(f.phase);
  const dots=after.filter(f=>f.dot && f.dot.a>0), moved=dots.length>1 && Math.hypot(dots[dots.length-1].dot.x-dots[0].dot.x, dots[dots.length-1].dot.y-dots[0].dot.y)>40;
  /* NIGHT-13: the flight ends on a firefly of the room (its target followed; the last frames of the flight within its radius + 2 px of it), the room's camera at rest
     from the first room frame until the still is gone, then let go */
  const fl=after.filter(f=>f.dot && f.dot.to && f.dot.q>=0.9), end=fl[fl.length-1], landed=!!end && Math.hypot(end.dot.x-end.dot.to.x, end.dot.y-end.dot.to.y)<=end.dot.to.r+2;
  const roomF=after.filter(f=>f.rest!=null && f.phase!=='done'), rested=roomF.length>0 && roomF.every(f=>f.rest===true), freed=after.some(f=>f.phase==='done' && f.rest===false);
  return { frames:after.length, black, order, breathe:after.some(f=>f.breathe), dots:dots.length, moved, mask:after.some(f=>f.phase==='reveal' && f.look && f.look.clear>0), waitMs:(after.filter(f=>f.phase==='wait').length ? after.filter(f=>f.phase==='wait').slice(-1)[0].t-after[0].t : 0),
    pulse:R.F.some(f=>f.pulse), fly:fl.length, landed, flyTo:end ? end.dot.to : null, rested, freed, roomFrames:roomF.length };
}
async function uiNightReveal(page, label){
  const lines=[], bad=[];
  const a=await revealRun(page, { late:true }), A=revealJudge(a);
  if(!a.done) bad.push('the live forest never came fully into view (90 s)');
  if(A.black.length) bad.push(`${A.black.length} black frame(s) of ${A.frames} between the start card and the live forest (first at ${A.black[0].t} ms: ${JSON.stringify(A.black[0])})`);
  if(A.order.join()!=='wait,reveal,done') bad.push('the phases came as '+A.order.join(' → ')+' (wait → reveal → done wanted)');
  if(!A.breathe) bad.push('the still did not breathe while the late room was not ready');
  if(!A.mask) bad.push('the reveal never cleared the still from the far point (no mask)');
  if(!A.moved) bad.push(`the emblem's dot did not drift into the picture (${A.dots} frames with it)`);
  if(!A.pulse) bad.push('the emblem\'s dot did not pulse at the Begin tap');   // NIGHT-13
  if(!A.landed) bad.push(`the dot did not become a firefly (${A.fly} frames flying to one, the last ${JSON.stringify(A.flyTo)})`);
  if(!A.rested || !A.freed) bad.push(`the room's camera was not at rest through the hand-over (${A.roomFrames} room frames, all at rest ${A.rested}) or not let go after (${A.freed})`);
  if(!(a.lights>=10)) bad.push(`the start screen's lights did not move (${a.lights} redraws in 1.5 s)`);
  if(!bad.length) lines.push(`NIGHT-13: the dot pulsed at the tap, flew ${A.fly} frames onto firefly ${A.flyTo && A.flyTo.i} and faded there; the room's camera at rest for ${A.roomFrames} frames of the hand-over, then let go`);
  if(!bad.length) lines.push(`a late forest (held until 2.5 s after the start): ${A.frames} frames after the start card, none black; ${A.order.join(' → ')}; the still breathed ${(A.waitMs/1000).toFixed(1)} s while it waited; the dot drifted in (${A.dots} frames); the lights moved (${a.lights} redraws in 1.5 s)`);
  const n=await revealRun(page, { late:true, q:'&nostill' }), N=revealJudge(n);
  if(!N.black.length) bad.push('CONTROL: the old way (no still after the start) showed no black frame under the late forest — the check cannot fail'); else lines.push(`CONTROL: the old way under the same late forest shows ${N.black.length} black frames of ${N.frames}`);
  const r=await revealRun(page, { reduced:true }), M=revealJudge(r);
  if(!r.plain || M.mask || M.dots || M.pulse || M.breathe || r.lights>1 || M.black.length || !r.done) bad.push(`reduced motion: plain ${r.plain}, mask ${M.mask}, pulse ${M.pulse}, dot frames ${M.dots}, breathing ${M.breathe}, lights redrawn ${r.lights}× in 1.5 s, black frames ${M.black.length}, forest shown ${r.done}`);
  else lines.push(`reduced motion: a plain fade (no mask, no dot, no breathing), the lights still (${r.lights} redraws in 1.5 s), no black frame; CONTROL the normal run above had the mask and the dot`);
  return { pass:!bad.length, lines:[...lines.map(l=>`${label}: ${l}`), ...bad.map(b=>`${label}: NOT A PASS — ${b}`)] };
}

/* NIGHT-13 — «NIGHT still matches the live room»: the start still against the first live frame, by their EDGES, on real screens: a laptop window
   (1536 × 730), full HD full screen (1920 × 1080), the still's old shape (1280 × 800), a phone upright (390 × 844) and on its side (844 × 390), and a window
   resized before Begin (1280 × 800 → 1700 × 860). Per screen, a fresh profile with the forest chosen: (A) the start screen photographed with only the
   still showing (its screen layer included, the lights and the start card hidden); Begin; at the reveal's end, with the room's camera still at rest (as at
   the hand-over), (B) the live room photographed with nothing over it. In the page: both to 320 px wide, edges = the gradient of log brightness (the
   still's dimming cancels), the scale about the centre and the shift that best line up A's edges with B's (coarse, then fine: 0.002, 0.25 px). Judged:
   scale within 0.6 % of 1 and shift within 1 px of 320, the match clearly better there than at a 3 % scale (the measure can tell). CONTROL: DESIGN-1's fit
   (?probe&oldstill: the old 55° 1.6 : 1 frame covering at 42 %, the camera not held) on the laptop window must fail. */
const MATCH_FN=async ([a, b])=>{
  const load=u=>new Promise((r,j)=>{ const i=new Image(); i.onload=()=>r(i); i.onerror=j; i.src='data:image/png;base64,'+u; });
  const [ia, ib]=await Promise.all([load(a), load(b)]), W=320, H=Math.round(W*ia.height/ia.width);
  const edges=img=>{ const c=document.createElement('canvas'); c.width=W; c.height=H; const g=c.getContext('2d'); g.drawImage(img, 0, 0, W, H); const d=g.getImageData(0,0,W,H).data, L=new Float32Array(W*H), E=new Float32Array(W*H);
    for(let i=0;i<W*H;i++) L[i]=Math.log(1+d[i*4]*0.3+d[i*4+1]*0.59+d[i*4+2]*0.11);
    for(let y=1;y<H-1;y++) for(let x=1;x<W-1;x++){ const k=y*W+x, gx=L[k+1-W]+2*L[k+1]+L[k+1+W]-L[k-1-W]-2*L[k-1]-L[k-1+W], gy=L[k-1+W]+2*L[k+W]+L[k+1+W]-L[k-1-W]-2*L[k-W]-L[k+1-W]; E[k]=Math.hypot(gx, gy); }
    return E; };
  const A=edges(ia), B=edges(ib), cx=W/2, cy=H/2, x0=Math.round(W*0.08), x1=Math.round(W*0.92), y0=Math.round(H*0.08), y1=Math.round(H*0.92);
  const at=(E,x,y)=>{ const i=Math.floor(x), j=Math.floor(y); if(i<0||j<0||i>=W-1||j>=H-1) return 0; const fx=x-i, fy=y-j, k=j*W+i; return E[k]*(1-fx)*(1-fy)+E[k+1]*fx*(1-fy)+E[k+W]*(1-fx)*fy+E[k+W+1]*fx*fy; };
  const ncc=(s, dx, dy, step)=>{ let sa=0, sb=0, saa=0, sbb=0, sab=0, n=0;
    for(let y=y0;y<y1;y+=step) for(let x=x0;x<x1;x+=step){ const va=at(A, cx+(x-cx)*s+dx, cy+(y-cy)*s+dy), vb=B[y*W+x]; sa+=va; sb+=vb; saa+=va*va; sbb+=vb*vb; sab+=va*vb; n++; }
    const cov=sab/n-(sa/n)*(sb/n), da=saa/n-(sa/n)**2, db=sbb/n-(sb/n)**2; return cov/Math.sqrt(Math.max(1e-12, da*db)); };
  let best={ v:-2 };
  for(let s=0.7;s<=1.45;s+=0.01) for(let dx=-16;dx<=16;dx+=2) for(let dy=-16;dy<=16;dy+=2){ const v=ncc(s, dx, dy, 3); if(v>best.v) best={ v, s, dx, dy }; }
  let fine={ ...best };
  for(let s=best.s-0.012;s<=best.s+0.012;s+=0.002) for(let dx=best.dx-2.5;dx<=best.dx+2.5;dx+=0.25) for(let dy=best.dy-2.5;dy<=best.dy+2.5;dy+=0.25){ const v=ncc(s, dx, dy, 2); if(v>fine.v) fine={ v, s, dx, dy }; }
  /* the scale A shows the world at, against B (A × s lines up with B): s > 1 — the still is closer */
  return { scale:1/fine.s, s:fine.s, dx:fine.dx, dy:fine.dy, peak:fine.v, at1:ncc(1, 0, 0, 2), off3:Math.max(ncc(1.03, fine.dx, fine.dy, 2), ncc(0.97, fine.dx, fine.dy, 2)), w:W, h:H };
};
/* FIX-STILL: «#nightShell *» too — the controls set their own visibility:visible (#nightShell.show .night-fade), which beats the inherited hidden: the
   live photograph held the control panel and the corner buttons, whose sharp edges outweighed the rain's soft picture on an upright phone (edge match 0.04) */
const MATCH_HIDE_A='#start, #canvas, #video, #nightShell, #nightShell *, #nightStillLights, #nightStillDot, #nightStillMist{ visibility:hidden !important; } /*match-a*/';
const MATCH_HIDE_B='#start, #canvas, #video, #nightShell, #nightShell *, #nightStill, #nightStillMist, #nightStillDot{ visibility:hidden !important; } /*match-b*/';
async function stillMatchRun(page, vp, o={}){
  const c=await freshPage(page, { q:o.q||'', init:[()=>{ try{ localStorage.setItem('handsong.nightBg','forest'); localStorage.setItem('handsong.sceneLevel','reduced'); }catch(e){} }, null] });
  try{
    await c.p.setViewportSize(vp); await c.p.goto(c.url); await c.p.waitForFunction(()=>window.__nightBoot && window.__nightBoot.state().done, null, { timeout:60e3 });
    await c.p.evaluate(async ()=>{ window.__st=await import('/apps/night/still.js'); window.__host=await import('/apps/night/scene/host.js'); window.__st.stillDbg({ freeze:true }); });
    if(o.resize){ await c.p.setViewportSize(o.resize); vp=o.resize; }
    const fitOk=await c.p.waitForFunction(old=>{ const d=window.__st.stillDbg(); return !!d.fit && d.fit.bw===innerWidth && d.fit.bh===innerHeight && (old || d.sprites && d.overDrawn>0); }, !!(o.old || o.bare), { timeout:20e3, polling:100 }).then(()=>true, ()=>false);   // RAIN-R1: bare — a still without a corner layer
    if(!fitOk) return { err:'the still was not placed for this screen within 20 s' };
    await c.p.addStyleTag({ content:MATCH_HIDE_A }); await c.p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
    const A=(await c.p.screenshot({ animations:'disabled' })).toString('base64'); const fit=await c.p.evaluate(()=>window.__st.stillDbg().fit);
    await dropStyle(c.p, 'match-a');
    await tapAt(c.p, '#nightBegin'); await c.p.waitForFunction(()=>!document.getElementById('start').classList.contains('on'), null, { timeout:LIMIT_START });
    const done=await c.p.waitForFunction(()=>window.__st.stillDbg().phase==='done', null, { timeout:90e3, polling:50 }).then(()=>true, ()=>false);
    if(!done) return { err:'the reveal did not end within 90 s' };
    const rest=await c.p.evaluate(old=>{ if(!old) window.__host.sceneRest(true); return window.__host.sceneRestDbg().room; }, !!o.old), room=await c.p.evaluate(()=>window.__host.sceneRoom());   // the camera as at the hand-over (the first live frame's pose); the old way: as it is
    await c.p.addStyleTag({ content:MATCH_HIDE_B }); await c.p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>requestAnimationFrame(r)))));
    const over=await c.p.evaluate(()=>[...document.querySelectorAll('#nightShell *')].filter(e=>getComputedStyle(e).visibility==='visible' && e.getClientRects().length && +getComputedStyle(e).opacity>0).map(e=>e.id||e.className).slice(0, 4));   // FIX-STILL: nothing of the interface over the live photograph
    if(over.length) return { err:'the live photograph still shows the interface: '+over.join(', ') };
    const B=(await c.p.screenshot({ animations:'disabled' })).toString('base64');
    const m=await c.p.evaluate(MATCH_FN, [A, B]);
    if(!matchOk(m) && !o.old) try{ const d=path.join(ROOT, 'tools/.ui-snap/still-match'), n=`${room||'room'}-${vp.width}x${vp.height}`.replace(/[^\w.-]/g, '_'); await mkdir(d, { recursive:true }); await writeFile(path.join(d, n+'-A-still.png'), Buffer.from(A, 'base64')); await writeFile(path.join(d, n+'-B-live.png'), Buffer.from(B, 'base64')); }catch(e){}   // FIX-STILL: a failing case keeps its two pictures (git-ignored captures)
    return { ...m, fit, rest, vp, room };
  } finally { await c.ctx.close().catch(()=>{}); }
}
const matchOk=m=>!m.err && Math.abs(m.scale-1)<=0.006 && Math.abs(m.dx)<=1 && Math.abs(m.dy)<=1 && m.peak>m.off3+0.02;
const matchTxt=m=>m.err ? m.err : `scale ${m.scale.toFixed(4)}, shift ${m.dx.toFixed(2)}, ${m.dy.toFixed(2)} px of ${m.w}, edge match ${m.peak.toFixed(3)} (at ±3 % ${m.off3.toFixed(3)})`;
async function uiNightStillMatch(page, label){
  const lines=[], bad=[];
  /* RAIN-R1: THE RANDOM START — the visit's draw (pinned by ?probe&rnd) opens that room, with its own still and life on the start screen; each judged against
     the other room's still too (the CONTROL that the reading can fail) */
  for(const [rnd, want, life] of [[0.2, 'room.forest', 'fireflies'], [0.8, 'room.rain', 'drops']]){
    const c=await freshPage(page, { q:`&room=random&rnd=${rnd}`, init:[()=>{ try{ localStorage.setItem('handsong.nightBg','forest'); localStorage.setItem('handsong.sceneLevel','reduced'); }catch(e){} }, null] });
    try{ await c.p.setViewportSize({ width:1280, height:800 }); await c.p.goto(c.url); await c.p.waitForFunction(()=>window.__nightBoot && window.__nightBoot.state().done, null, { timeout:90e3 });
      const R=await c.p.evaluate(async ()=>{ const H=await import('/apps/night/scene/host.js'), S=await import('/apps/night/still.js'), d=S.stillDbg(); return { host:H.sceneRoom(), html:document.documentElement.getAttribute('data-room'), still:d.room, life:d.life, lights:d.lights, bg:getComputedStyle(document.getElementById('nightStill')).backgroundImage }; });
      const mine=want==='room.rain' ? 'rooms/rain/still/still-reduced.webp' : 'rooms/forest/still/still-reduced.webp', other=want==='room.rain' ? 'rooms/forest/still/' : 'rooms/rain/still/';
      if(R.host!==want || R.html!==want || R.still!==want || R.life!==life || !(R.lights>0) || !R.bg.includes(mine)) bad.push(`the draw ${rnd}: ${JSON.stringify({ ...R, bg:R.bg.slice(-90) })} (${want} with its ${life} and its own still wanted)`);
      else if(R.bg.includes(other)) bad.push(`CONTROL the draw ${rnd}: the start screen also shows the other room's still`);
      else lines.push(`the draw ${rnd}: ${want} — its still (not the other room's), ${R.lights} ${life} on the start screen`); }
    finally { await c.ctx.close().catch(()=>{}); } }
  for(const [vp, o, name] of [[{ width:1536, height:730 }, {}, 'laptop window'], [{ width:1920, height:1080 }, {}, 'full HD full screen'], [{ width:1280, height:800 }, {}, 'the old shape'],
    [{ width:390, height:844 }, {}, 'phone upright'], [{ width:844, height:390 }, {}, 'phone on its side'], [{ width:1280, height:800 }, { resize:{ width:1700, height:860 } }, 'resized before Begin']]){
    const m=await stillMatchRun(page, vp, o), at=`${name} ${(o.resize||vp).width}×${(o.resize||vp).height}`;
    if(!matchOk(m)) bad.push(`${at}: the still and the first live frame do not line up — ${matchTxt(m)}`); else lines.push(`${at}: ${matchTxt(m)}`); }
  /* RAIN-R1: the rain's start still lines up with its first live frame (the visit's draw gives the rain: ?room=random&rnd=0.8) */
  for(const [vp, name] of [[{ width:1536, height:730 }, 'the rain, laptop window'], [{ width:390, height:844 }, 'the rain, phone upright']]){
    const m=await stillMatchRun(page, vp, { q:'&room=random&rnd=0.8', bare:true }), at=`${name} ${vp.width}×${vp.height}`;
    if(m.err || m.room!=='room.rain') bad.push(`${at}: ${m.err || 'the start room is '+m.room+', not the rain'}`); else if(!matchOk(m)) bad.push(`${at}: the still and the first live frame do not line up — ${matchTxt(m)}`); else lines.push(`${at}: ${matchTxt(m)}`); }
  { const k=await stillMatchRun(page, { width:1536, height:730 }, { q:'&room=random&rnd=0.8&oldstill', old:true });   // RAIN-R1: CONTROL — the rain's still placed the old way must fail
    if(k.err || matchOk(k)) bad.push(`CONTROL: the rain's still with DESIGN-1's fit ${k.err ? 'did not run: '+k.err : 'lined up — the check cannot fail ('+matchTxt(k)+')'}`); else lines.push(`CONTROL: the rain's still with DESIGN-1's fit is caught — ${matchTxt(k)}`); }
  const k=await stillMatchRun(page, { width:1536, height:730 }, { q:'&oldstill', old:true });
  if(k.err || matchOk(k)) bad.push(`CONTROL: DESIGN-1's fit on the laptop window ${k.err ? 'did not run: '+k.err : 'lined up — the check cannot fail ('+matchTxt(k)+')'}`); else lines.push(`CONTROL: DESIGN-1's fit on the laptop window is caught — ${matchTxt(k)}`);
  return { pass:!bad.length, lines:[...lines.map(l=>`${label}: ${l}`), ...bad.map(b=>`${label}: NOT A PASS — ${b}`)] };
}

/* NIGHT-13b — «NIGHT dot flight»: the start's dot from the Begin tap to its landing, frame by frame, on fresh profiles with the forest (Standard). Cases: the
   screen already at its final size (full screen on before Begin) and the layout resized right after the tap (as when the tap enters full screen: a phone
   upright 390 × 760 → 844, on its side 844 × 340 → 390, a laptop window 1280 × 720 → 800), and a laptop resized in the middle of the flight
   (1280 × 800 → 1536 × 864). Judged per frame: while the start card shows, the dot sits on the emblem's dot (within 1.5 px — it never shows at a stale place);
   between two shown frames it moves at most 30 px (no jump; a frame after a hold is judged against its new layout); the flare peaks ≥ 3× bright; the flight
   lasts 3–4 s (its own clock, less the holds) and the dot stays fully visible until its landing; it lands on a firefly (within its radius + 2 px; the room
   told); the dot is above the start card, the still and the mist; the controls come while it flies (no wait added). CONTROL: ?probe&dotnogate (no gate,
   no re-measure) with the phone upright resized at the tap must fail «on the emblem». */
const DOT_REC=()=>{ window.__dr=[]; window.__drStop=false; const t0=performance.now();
  (async ()=>{ const S=await import('/apps/night/still.js'); const $=id=>document.getElementById(id);
    const step=()=>{ const st=S.stillDbg(), el=$('nightStillDot'), sh=$('nightShell');
      window.__dr.push({ t:Math.round(performance.now()-t0), w:innerWidth, h:innerHeight, card:$('start').classList.contains('on'), st:st.dotSt, dot:st.dot, emb:st.emblem, shown:!!el && !el.hidden && +getComputedStyle(el).opacity>0.01,
        op:el ? +getComputedStyle(el).opacity : 0, shell:!!sh && sh.classList.contains('show'), phase:st.phase });
      if(!window.__drStop) requestAnimationFrame(step); };
    requestAnimationFrame(step); })(); };
async function dotRun(page, o){
  const c=await freshPage(page, { q:o.q||'', init:[()=>{ try{ localStorage.setItem('handsong.nightBg','forest'); localStorage.setItem('handsong.sceneLevel','reduced'); }catch(e){} }, null] });
  try{
    await c.p.setViewportSize(o.from || o.vp); await c.p.goto(c.url); await c.p.waitForFunction(()=>window.__nightBoot && window.__nightBoot.state().done, null, { timeout:60e3 });
    await c.p.evaluate(async ()=>{ window.__st=await import('/apps/night/still.js'); }); await c.p.waitForTimeout(600);
    const z=await c.p.evaluate(()=>{ const n=e=>+getComputedStyle(document.getElementById(e)).zIndex||0; return { dot:n('nightStillDot'), trail:n('nightDotTrail'), start:n('start'), still:n('nightStill'), mist:n('nightStillMist') }; });
    await c.p.evaluate(DOT_REC); await tapAt(c.p, '#nightBegin');
    if(o.rain){ await c.p.waitForFunction(()=>{ const r=window.__st && window.__st.stillDbg(); return r && (r.dotSt==='fly' || r.dotSt==='done'); }, null, { timeout:120e3, polling:50 }).catch(()=>{});
      o.litBefore=await c.p.evaluate(async ()=>{ const H=await import('/apps/night/scene/host.js'), r=H.sceneRoomDbg(); return r && r.state ? r.state().lit : null; }); }   // the windows as the flight begins
    if(o.from) await c.p.setViewportSize(o.vp);   // the layout changes in the tap (as a full screen entered there)
    if(o.mid){ await c.p.waitForFunction(()=>window.__st.stillDbg().dotSt==='fly', null, { timeout:120e3, polling:50 }); await c.p.waitForTimeout(1000); await c.p.setViewportSize(o.mid); }
    const done=await c.p.waitForFunction(()=>window.__st.stillDbg().dotSt==='done', null, { timeout:150e3, polling:100 }).then(()=>true, ()=>false);
    await c.p.waitForTimeout(200); await c.p.evaluate(()=>{ window.__drStop=true; });
    const F=await c.p.evaluate(()=>window.__dr.slice()), D=await c.p.evaluate(()=>{ const d=window.__st.stillDbg(); return { peak:d.dotPeak, log:d.dotLog }; });
    /* RAIN-R1: in the rain the dot lands on a window of the house opposite and lights it (it was dark before the landing: the CONTROL that the check can fail) */
    const W= o.rain ? await c.p.evaluate(async before=>{ const H=await import('/apps/night/scene/host.js'), r=H.sceneRoomDbg(); if(!r || !r.windowAt) return { err:'no rain room' };
      const st=r.state(), to=(window.__dr.filter(f=>f.dot && f.dot.to).pop()||{}).dot; if(!to) return { err:'no landing place' };
      let k=-1, bd=Infinity; for(let i=0;i<st.windows;i++){ const q=r.windowAt(i); const dd=Math.hypot(q.x-to.to.x, q.y-to.to.y); if(dd<bd){ bd=dd; k=i; } }
      const w=r.windowsDbg()[k]; return { room:H.sceneRoom(), k, side:w && w.side, lit:st.lit[k], before:before ? before[k] : null, off:bd }; }, o.litBefore||null) : null;
    return { F, D, z, done, W };
  } finally { await c.ctx.close().catch(()=>{}); }
}
/* the time the dot's clock stood still inside [a, b]: its logged 'hold' → 'resume' intervals (still.js dotStep holds the clock while the layout settles) */
function dotHeldMs(log, a, b){ let h0=null, sum=0; for(const x of log||[]){ if(x.ev==='hold') h0=x.t; else if(x.ev==='resume' && h0!=null){ sum+=Math.max(0, Math.min(b, x.t)-Math.max(a, h0)); h0=null; } } return sum; }
function dotJudge(R){
  const bad=[], F=R.F, D=R.D;
  if(!R.done) bad.push('the dot did not finish within 150 s');
  let off=0, offAt=null; for(const f of F) if(f.shown && f.card && f.emb && f.dot && (f.st==='flare' || f.st==='held')){ const e=Math.hypot(f.dot.x-f.emb.x, f.dot.y-f.emb.y); if(e>off){ off=e; offAt=f; } }
  if(off>1.5) bad.push(`the dot is off the emblem's dot by ${off.toFixed(1)} px while the card shows (at ${offAt.t} ms, ${offAt.w}×${offAt.h})`);
  let jump=0, jumpAt=null; for(let i=1;i<F.length;i++){ const a=F[i-1], b=F[i]; if(!(a.shown && b.shown && a.dot && b.dot) || a.w!==b.w || a.h!==b.h) continue; const m=Math.hypot(b.dot.x-a.dot.x, b.dot.y-a.dot.y); if(m>jump){ jump=m; jumpAt=b; } }
  if(jump>30) bad.push(`the dot jumped ${jump.toFixed(0)} px in one frame (at ${jumpAt.t} ms, ${jumpAt.st})`);
  if(!(D.peak>=3)) bad.push(`the flare peaked at ${(+D.peak).toFixed(2)}× (≥ 3× wanted)`);
  const ev=k=>D.log.filter(x=>x.ev===k), fly=ev('fly')[0], end=ev('done')[0], holds=D.log.filter(x=>x.ev==='hold').length;
  const flyFrames=F.filter(f=>f.st==='fly' && f.dot && f.dot.q<0.85), hidden=flyFrames.filter(f=>!f.shown || f.op<0.99);
  const flyMs=fly && end ? end.t-fly.t : 0, held=fly && end ? dotHeldMs(D.log, fly.t, end.t) : 0;   // RELEASE-1: the dot's own logged holds (exact) — hidden frames × 16 ms undercounted a hold whose frames ran slower (after a resize)
  if(!(flyMs-held>=2900 && flyMs-held<=4300)) bad.push(`the flight took ${flyMs-held} ms (${holds} holds, ${held} ms held) — 3–4 s wanted`);
  if(hidden.length>(holds ? 40 : 0)) bad.push(`the dot was hidden or faint in ${hidden.length} flight frames before its landing`);
  const last=F.filter(f=>f.st==='fly' && f.dot && f.dot.to && f.dot.q>=0.9).pop();
  if(!last || Math.hypot(last.dot.x-last.dot.to.x, last.dot.y-last.dot.to.y)>last.dot.to.r+2 || !ev('land').length) bad.push(`the dot did not land on a firefly (${last ? JSON.stringify({ x:last.dot.x, y:last.dot.y, to:last.dot.to }) : 'no flight frame'}, landing told ${ev('land').length})`);
  if(!(R.z.dot>R.z.start && R.z.dot>R.z.still && R.z.dot>=R.z.mist)) bad.push('the dot is not above the start card, the still and the mist: '+JSON.stringify(R.z));
  if(!F.some(f=>f.st==='fly' && f.shell)) bad.push('the controls did not come while the dot flew');
  let gap=0, slow=0; { const ff=F.filter(f=>f.st==='fly' && f.shown); for(let i=1;i<ff.length;i++){ const g=ff[i].t-ff[i-1].t; if(g>gap) gap=g; if(g>100) slow+=g-100; } }   // reported only: the dot's clock steps ≤ 100 ms a frame, so slower frames stretch the wall time
  return { bad, off, jump, flyMs:flyMs-held, holds, peak:D.peak, gap, slow };
}
/* RELEASE-1 — «NIGHT rain music on the first visit» (the founder: on the site the rain had no music, the forest had; on Live Server both): a fresh page,
   Begin in the forest, then the rain (roomSwitch — what the Room button calls, with its fades); the lo-fi bed must be playing within RFM.limitMs.
   (1) as is; (2) ?lofilate — the room's engine installed by the probe 1.5 s after the switch is over (a slow first visit: the race made certain;
   not installed before — checked) — the bed's heal must still put it on; CONTROL (3) ?lofilate&bedheal=off — the old way: still silent RFM.ctlMs after
   the late install (the race reproduced). */
const RFM=Object.freeze({ limitMs:30000, ctlMs:12000 });
async function rainFirstRun(page, q){
  const c=await freshPage(page, { q, init:[()=>{ try{ localStorage.setItem('handsong.nightBg','forest'); localStorage.setItem('handsong.sceneLevel','reduced'); }catch(e){} }, null] });
  try{
    await c.p.goto(c.url); await c.p.waitForFunction(()=>window.__nightBoot && window.__nightBoot.state().done, null, { timeout:60e3 });
    await tapAt(c.p, '#nightBegin'); await c.p.waitForFunction(()=>!document.getElementById('start').classList.contains('on'), null, { timeout:LIMIT_START });
    await c.p.waitForTimeout(3000);
    const before=await c.p.evaluate(async ()=>{ const H=await import('/apps/night/scene/host.js'), B=await import('/apps/night/bed.js'); return { room:H.sceneRoom(), mode:B.bedModeOf() }; });
    await c.p.evaluate(async ()=>{ window.__b2=await import('/apps/night/bed2.js'); });
    const t0=Date.now(); await c.p.evaluate(async ()=>{ const RS=await import('/apps/night/roomswitch.js'); await RS.roomSwitch('room.rain'); });
    let late=null; if(/lofilate/.test(q)){ await c.p.waitForTimeout(1500); late=await c.p.evaluate(()=>{ const B=window.__b2.bed2LofiDbg(); if(!window.__lofiLate) return { err:'no late install hook' }; const was={ wanted:B.wanted, on:B.on }; window.__lofiLate(); return was; }); }   // the switch is over, the bed put back on: only now the engine
    const lim=/bedheal=off/.test(q) ? RFM.ctlMs : RFM.limitMs;
    const on=await c.p.waitForFunction(()=>{ const B=window.__b2.bed2LofiDbg(); return B.on && B.loaded; }, null, { timeout:lim, polling:250 }).then(()=>true, ()=>false);
    const st=await c.p.evaluate(async ()=>{ const H=await import('/apps/night/scene/host.js'), B=(await import('/apps/night/bed2.js')).bed2LofiDbg(); return { room:H.sceneRoom(), wanted:B.wanted, loaded:B.loaded, on:B.on, fail:B.fail }; });
    return { on, ms:Date.now()-t0, before, st, late };
  } finally { await c.ctx.close().catch(()=>{}); }
}
async function uiNightRainFirst(page, label){
  const lines=[], bad=[], fmt=r=>`after ${(r.ms/1000).toFixed(1)} s: room ${r.st.room}, engine ${r.st.wanted ? 'installed' : 'not installed'}, loaded ${r.st.loaded}, playing ${r.st.on}${r.st.fail ? ', FAILED' : ''} (before: ${r.before.room}, music ${r.before.mode})`;
  for(const [name, q] of [['as is', ''], ['the engine installed late (?lofilate)', '&lofilate']]){ const r=await rainFirstRun(page, q);
    if(r.late && (r.late.err || r.late.wanted)) bad.push(`${name}: the engine was not held back (${JSON.stringify(r.late)})`);
    if(r.before.room!=='room.forest' || r.before.mode==='off') bad.push(`${name}: the start was not the forest with music (${JSON.stringify(r.before)})`);
    else if(!r.on) bad.push(`${name}: no lo-fi music in the rain — ${fmt(r)}`); else lines.push(`${name}: the rain's music on — ${fmt(r)}`); }
  { const r=await rainFirstRun(page, '&lofilate&bedheal=off');
    if(!r.late || r.late.err || r.late.wanted) bad.push(`CONTROL: the engine was not held back (${JSON.stringify(r.late)})`);
    if(r.on || !r.st.wanted) bad.push(`CONTROL: the old way (no heal) with the late engine ${r.on ? 'played' : 'never installed the engine'} — the check cannot fail (${fmt(r)})`); else lines.push(`CONTROL: the old way with the late engine stays silent — ${fmt(r)}`); }
  return { pass:!bad.length, lines:[...lines.map(l=>`${label}: ${l}`), ...bad.map(b=>`${label}: NOT A PASS — ${b}`)] };
}
async function uiNightDot(page, label){
  const lines=[], bad=[];
  const CASES=[['phone upright, full screen before', { vp:{ width:390, height:844 } }], ['phone upright, full screen at Begin', { from:{ width:390, height:760 }, vp:{ width:390, height:844 } }],
    ['phone on its side, before', { vp:{ width:844, height:390 } }], ['phone on its side, at Begin', { from:{ width:844, height:340 }, vp:{ width:844, height:390 } }],
    ['laptop, before', { vp:{ width:1280, height:800 } }], ['laptop, at Begin', { from:{ width:1280, height:720 }, vp:{ width:1280, height:800 } }],
    ['laptop, resized mid-flight', { vp:{ width:1280, height:800 }, mid:{ width:1536, height:864 } }],
    ['the rain, phone upright', { vp:{ width:390, height:844 }, q:'&room=rain', rain:true }], ['the rain, laptop', { vp:{ width:1280, height:800 }, q:'&room=rain', rain:true }]];   // RAIN-R1
  for(const [name, o] of CASES){ const r=await dotRun(page, o), J=dotJudge(r);
    if(o.rain){ const W=r.W||{ err:'no reading' }; if(W.err) J.bad.push('the rain: '+W.err);   // RAIN-R1: the landing lights a window of the house opposite, dark before (CONTROL)
      else { if(W.room!=='room.rain') J.bad.push('the room is '+W.room); if(W.side!=='opp') J.bad.push(`the dot landed on a window of side ${W.side}, not the house opposite`);
        if(!(W.before!=null && W.before<=0.05)) J.bad.push(`CONTROL: the window was already lit (${W.before}) before the landing — the check cannot fail`); if(!(W.lit>0.3)) J.bad.push(`the window is not lit after the landing (${W.lit})`); }
      if(!J.bad.length) lines.push(`${name}: the window #${W.k} of the house opposite — dark before (${(+W.before).toFixed(2)}), lit after (${(+W.lit).toFixed(2)})`); }
    if(J.bad.length) bad.push(`${name}: ${J.bad.join('; ')} (slowest flight frame ${Math.round(J.gap||0)} ms, ${Math.round(J.slow||0)} ms beyond the clock's 100-ms step)`);
    else lines.push(`${name}: on the emblem within ${J.off.toFixed(2)} px, largest step ${J.jump.toFixed(1)} px, flare ${J.peak.toFixed(2)}×, flight ${(J.flyMs/1000).toFixed(2)} s (${J.holds} holds; slowest frame ${Math.round(J.gap)} ms, ${Math.round(J.slow)} ms beyond the clock's 100-ms step), landed on a firefly, above the card and the mist, the controls came while it flew`); }
  { const L=[{ ev:'fly', t:0 }, { ev:'hold', t:1000 }, { ev:'resume', t:1400 }, { ev:'done', t:4900 }], fl=4900-dotHeldMs(L, 0, 4900);   // CONTROL: a flight 4.5 s on its clock (+ a 0.4-s hold) must leave the window
    if(!(fl>4300 && dotHeldMs(L, 0, 4900)===400)) bad.push(`CONTROL: a 4.5-s flight with a 0.4-s hold reads ${fl} ms — the timing check cannot fail`); else lines.push(`CONTROL: a 4.5-s flight with a logged 0.4-s hold reads ${fl} ms — outside 3–4 s, caught`); }
  const k=await dotRun(page, { from:{ width:390, height:760 }, vp:{ width:390, height:844 }, q:'&dotnogate' }), K=dotJudge(k);
  if(!(K.off>1.5)) bad.push(`CONTROL: the old way (no gate, no re-measure) stayed on the emblem (${K.off.toFixed(2)} px) — the check cannot fail`); else lines.push(`CONTROL: the old way with the layout resized at the tap is caught — the dot ${K.off.toFixed(1)} px off the emblem`);
  return { pass:!bad.length, lines:[...lines.map(l=>`${label}: ${l}`), ...bad.map(b=>`${label}: NOT A PASS — ${b}`)] };
}

/* NIGHT-11 part 3 — THE START TIMELINE on a fresh profile (a new context: no cache, no storage; the forest chosen). The page loads, the start card
   is read for 3 s, then a real tap on Begin; times from the tap: the audio context made, the camera requested, the hand model ready, the first
   processed camera frame, the forest's opening begun and its first frame, the start card gone. Judged with the options on: the context made inside
   the tap; the camera requested within 0.5 s of the tap; the model's download begun before the tap; the forest's opening begun within 0.5 s of the
   tap; the start finished. CONTROL: the old staged start (?probe&oldstart) must fail each of the three order judgements.
   --throttle: the same in contexts slowed by Chrome's own protocol (network 10 Mbit/s down, 150 ms; processor 4×), with the real CDN. */
const THROTTLE=has('--throttle');
const TL_INIT=()=>{ const T=window.__tl={}; const mark=k=>{ if(T[k]==null) T[k]=Math.round(performance.now()); };
  document.addEventListener('click', e=>{ if(e.target && e.target.closest && e.target.closest('#nightBegin')){ mark('tap'); window.__inTap=true; setTimeout(()=>{ window.__inTap=false; }, 0); } }, true);
  const AC0=window.AudioContext; if(AC0) window.AudioContext=class extends AC0{ constructor(...a){ super(...a); if(T.ac==null) T.acInTap=!!window.__inTap; mark('ac'); } };
  const md=navigator.mediaDevices, g=md.getUserMedia.bind(md); md.getUserMedia=c=>{ mark('gum'); return g(c); };
  try{ new PerformanceObserver(l=>{ for(const e of l.getEntries()) if(/hand_landmarker\.task/.test(e.name) && T.modelFetch==null) T.modelFetch=Math.round(e.startTime); }).observe({ type:'resource', buffered:true }); }catch(e){} };
async function timeline(page, old){
  const ctx=await page.context().browser().newContext({ viewport:{ width:1280, height:800 } }), origin=new URL(page.url()).origin;
  try{
    await ctx.grantPermissions(['camera','microphone'], { origin }); if(CDN_CACHE && !THROTTLE) await cdnCache(ctx);
    await ctx.addInitScript(()=>{ try{ localStorage.setItem('handsong.nightBg','forest'); }catch(e){} }); await ctx.addInitScript(TL_INIT);
    const p=await ctx.newPage();
    if(THROTTLE){ const cdp=await ctx.newCDPSession(p); await cdp.send('Network.enable'); await cdp.send('Network.emulateNetworkConditions', { offline:false, latency:150, downloadThroughput:1.25e6, uploadThroughput:4e5 }); await cdp.send('Emulation.setCPUThrottlingRate', { rate:4 }); }
    const t0=Date.now(); await p.goto(origin+'/apps/night/index.html?probe'+(old ? '&oldstart' : ''));
    await p.waitForFunction(()=>window.__nightBoot && window.__nightBoot.state().done, null, { timeout:THROTTLE ? 600e3 : 120e3 }); const readyMs=Date.now()-t0;
    await p.waitForTimeout(3000);
    await p.evaluate(()=>{ (async ()=>{ const V=await import('/core/vision.js'), H=await import('/apps/night/scene/host.js'), T=window.__tl, mark=k=>{ if(T[k]==null) T[k]=Math.round(performance.now()); };
      for(let i=0;i<6000 && (T.forestFrame==null || T.frame==null);i++){ if(V.pathInfo().runs) mark('model'); if(V.pumpStats().processed>0) mark('frame'); const I=H.sceneInfo(); if(I.opens.begun>0) mark('forestBegin'); if(I.rendered>0 && !I.opening) mark('forestFrame');
        if(!document.getElementById('start').classList.contains('on')) mark('started'); await new Promise(r=>setTimeout(r, 25)); } })(); });
    await p.click('#nightBegin');
    const lim=THROTTLE ? 600e3 : 180e3;
    await p.waitForFunction(()=>window.__tl.forestFrame!=null && window.__tl.frame!=null, null, { timeout:lim }).catch(()=>{});
    const T=await p.evaluate(()=>({ ...window.__tl })), r=k=>T[k]==null ? null : T[k]-T.tap;
    return { readyMs, acInTap:!!T.acInTap, ac:r('ac'), gum:r('gum'), modelFetch:r('modelFetch'), model:r('model'), frame:r('frame'), forestBegin:r('forestBegin'), forestFrame:r('forestFrame'), started:r('started') };
  } finally { await ctx.close().catch(()=>{}); }
}
const tlLine=x=>`page ready ${(x.readyMs/1000).toFixed(1)} s; from the tap: context ${x.ac} ms (in the tap ${x.acInTap}), camera asked ${x.gum} ms, model fetch ${x.modelFetch} ms, model ready ${x.model} ms, first camera frame ${x.frame} ms, forest opening ${x.forestBegin} ms, forest first frame ${x.forestFrame} ms, start card gone ${x.started} ms`;
const tlJudge=x=>({ ac:x.acInTap, cam:x.gum!=null && x.gum<500, early:x.modelFetch!=null && x.modelFetch<0, forest:x.forestBegin!=null && x.forestBegin<500, done:x.started!=null && x.frame!=null && x.forestFrame!=null });
async function uiNightTimeline(page, label){
  const lines=[], bad=[];
  const on=await timeline(page, false), J=tlJudge(on); lines.push((THROTTLE ? 'THROTTLED (10 Mbit/s, 150 ms, CPU 4×) — ' : '')+'options on: '+tlLine(on));
  for(const [k,why] of [['ac','the audio context was not made inside the tap'], ['cam','the camera was not asked within 0.5 s of the tap'], ['early','the model did not start downloading before the tap'], ['forest','the forest did not begin opening within 0.5 s of the tap'], ['done','the start did not finish (frame, forest, card)']]) if(!J[k]) bad.push(why);
  const off=await timeline(page, true), C=tlJudge(off); lines.push('CONTROL old start: '+tlLine(off));
  const fails=['cam','early','forest'].filter(k=>!C[k]);
  if(fails.length<3) bad.push('CONTROL: the old start passed the order judgement(s) '+['cam','early','forest'].filter(k=>C[k]).join(', ')+' — they cannot fail');
  else lines.push('CONTROL: the old staged start fails all three order judgements (camera late, model after the tap, forest after the face)');
  if(on.frame!=null && off.frame!=null) lines.push(`first camera frame ${on.frame} ms after the tap (old ${off.frame} ms), forest first frame ${on.forestFrame} ms (old ${off.forestFrame} ms)`);
  return { pass:!bad.length, lines:[...lines.map(l=>`${label}: ${l}`), ...bad.map(b=>`${label}: NOT A PASS — ${b}`)] };
}

/* NIGHT-11 part 4 — THE FIRST CONTACT'S ORDER on a fresh profile (a new context; Dark, so the room is ready at once): a real tap on Begin, then
   synthetic hands through the real gestures (the probe clock): no hand for 2.5 s → «Raise a hand»; a hand → «Touch your thumb to your first finger»;
   the touch → the first note; then playing with the coaching clock ×40 (30 s of playing in under a second) and a second hand for a moment. The cards
   and the calibration offer are watched every 100 ms. Judged by the law's own judge (pure/coach.js coachOrderOk): no card and no calibration before
   the first note, each later hint once; and the lines came in the order raise → pinch → (fingers, effects, near and far). CONTROL: the old order
   (?probe&oldflow: the calibration offer, then the cards) must fail the judge. */
async function nightOrder(page, old){
  const c=await freshPage(page, { q:old ? '&oldflow' : '' });
  try{
    await c.p.goto(c.url); await c.p.waitForFunction(()=>window.__nightBoot && window.__nightBoot.state().done, null, { timeout:60e3 });
    await c.p.click('#nightBegin');
    await c.p.waitForFunction(()=>!document.getElementById('start').classList.contains('on'), null, { timeout:LIMIT_START });
    return await c.p.evaluate(async ()=>{
      const C=await import('/apps/night/coach.js'), CA=await import('/apps/night/cards.js'), G=await import('/core/gestures.js'), PO=await import('/core/gestures/pose.js'), V=await import('/core/vision.js'), P=await import('/apps/night/pure/coach.js');
      const log=[], now=()=>Math.round(performance.now()), vis=id=>{ const e=document.getElementById(id); return !!e && !e.hidden && getComputedStyle(e).display!=='none'; };
      let cardOn=false, calOn=false; const poll=setInterval(()=>{ const k=CA.cardsOpen(), q=vis('nightCal'); if(k && !cardOn) log.push({ t:now(), kind:'card' }); if(q && !calOn) log.push({ t:now(), kind:'cal' }); cardOn=k; calOn=q; }, 100);
      const wait=ms=>new Promise(r=>setTimeout(r, ms)), clk={ t:1e6, W:V.canvas.width, H:V.canvas.height };
      const frame=hands=>{ clk.t+=1000/30; G.processHandsProbe({ landmarks:hands.map(h=>PO.pose(h.p)), handednesses:hands.map(h=>[{ categoryName:h.key }]) }); };
      const R=pinch=>({ key:'Right', p:{ x:0.7, y:0.5, s:0.25, gaps:[pinch ? 0.05 : 1, 1, 1, 1] } }), Lh={ key:'Left', p:{ x:0.25, y:0.45, s:0.2, gaps:[1, 1, 1, 1] } };
      const hold=async (ms, f)=>{ const t0=performance.now(); while(performance.now()-t0<ms){ frame(f(performance.now()-t0)); await wait(33); } };
      const play=t=>[R(Math.floor(t/400)%2===0)];
      let raiseText='', overlap=null;
      try{
        await wait(2500); raiseText=vis('nightCoach') ? document.getElementById('nightCoachText').textContent : '';
        /* one message at a time: the controls' layer shown as at rest, the idle line must give way to the coaching line; CONTROL without the rule they overlap */
        { const fade=document.getElementById('nightFade'), idle=document.getElementById('nightIdle'), co=document.getElementById('nightCoach'), box=e=>e.getBoundingClientRect(), cross=(a,b)=>!(a.right<=b.left||b.right<=a.left||a.bottom<=b.top||b.bottom<=a.top);
          fade.style.transition='none'; fade.style.visibility='visible'; fade.style.opacity='1'; await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
          const both=()=>getComputedStyle(idle).visibility!=='hidden' && vis('nightCoach') && cross(box(idle), box(co));
          overlap={ on:both() }; document.body.classList.remove('night-coach-on'); overlap.ctl=both(); document.body.classList.add('night-coach-on');
          fade.style.visibility=''; fade.style.opacity=''; fade.style.transition=''; }
        G.handsProbe(clk, ()=>true);
        await hold(1500, ()=>[R(false)]);
        await hold(600, ()=>[R(true)]); await hold(400, ()=>[R(false)]);
        C.coachSpeedDbg(40);
        await hold(2500, play); await hold(1500, t=>[...play(t), Lh]); await hold(3000, play);
      } finally { G.handsProbe(null); C.coachSpeedDbg(1); clearInterval(poll); }
      const D=C.coachDbg(), all=[...log, ...D.log].sort((a,b)=>a.t-b.t);
      return { log:all, bad:P.coachOrderOk(all), shows:D.log.filter(e=>e.kind==='show').map(e=>e.id), notes:D.log.filter(e=>e.kind==='note').length, raiseText, overlap };
    });
  } finally { await c.ctx.close().catch(()=>{}); }
}
async function uiNightOrder(page, label){
  const lines=[], bad=[];
  const a=await nightOrder(page, false), T=await page.evaluate(async ()=>(await import('/core/i18n.js')).t('night.coach.raise'));
  const want=['raise','pinch'], later=['fingers','fx','depth'];
  if(a.bad.length) bad.push('the first contact broke the order: '+a.bad.join('; '));
  else if(a.shows.slice(0,2).join()!==want.join() || later.some(k=>!a.shows.includes(k))) bad.push(`the lines came as ${a.shows.join(' → ')} (raise → pinch, then fingers, effects, near and far wanted)`);
  else if(a.raiseText!==T) bad.push(`«Raise a hand» did not show before any hand («${a.raiseText}»)`);
  else lines.push(`fresh profile: ${a.shows.join(' → ')}; ${a.notes} notes; no card and no calibration before the first note; each later hint once`);
  if(!a.overlap || a.overlap.on) bad.push('the idle line and the coaching line show together: '+JSON.stringify(a.overlap)); else if(!a.overlap.ctl) bad.push('CONTROL: without the one-message rule the idle line and the coaching line do not overlap — the check cannot fail'); else lines.push('one message at a time: the idle line gives way to the coaching line (CONTROL: without the rule they overlap)');
  const o=await nightOrder(page, true);
  if(!o.bad.length) bad.push('CONTROL: the old order passed the judge — it cannot fail'); else lines.push('CONTROL: the old order fails the judge — '+o.bad[0]);
  const cb=await nightCoachBars(page); lines.push(...cb.lines); bad.push(...cb.bad);
  return { pass:!bad.length, lines:[...lines.map(l=>`${label}: ${l}`), ...bad.map(b=>`${label}: NOT A PASS — ${b}`)] };
}
/* NIGHT-13 — the coaching line never touches the bars while playing: two synthetic hands play (the playing hand and the effects hand: both groups of bars
   on, in both arrangements left / right), every coaching line held on screen as the app shows it (coachShowDbg; the calibration line with its buttons), in
   English and Russian, at phone landscape sizes (844 × 390, 873 × 393, 740 × 360, 667 × 375) and a phone upright (390 × 844). Judged: the line's box crosses
   neither group's box and stays on the screen. CONTROL: the line's old width and the bars' words kept (the NIGHT-13 rules undone) must overlap. */
const COACH_SIZES=[[844,390],[873,393],[740,360],[667,375],[390,844]];
async function nightCoachBars(page){
  const lines=[], bad=[], c=await freshPage(page, {});
  try{
    await c.p.setViewportSize({ width:844, height:390 }); await c.p.goto(c.url); await c.p.waitForFunction(()=>window.__nightBoot && window.__nightBoot.state().done, null, { timeout:60e3 });
    await c.p.click('#nightBegin'); await c.p.waitForFunction(()=>!document.getElementById('start').classList.contains('on'), null, { timeout:LIMIT_START });
    await c.p.evaluate(async ()=>{ window.__cb={ C:await import('/apps/night/coach.js'), G:await import('/core/gestures.js'), PO:await import('/core/gestures/pose.js'), I:await import('/core/i18n.js') };
      const { G, PO }=window.__cb, clk={ t:1e6 }; window.__cbX=[0.7, 0.25]; G.handsProbe(clk, ()=>true);
      window.__cbT=setInterval(()=>{ clk.t+=1000/30; const [a,b]=window.__cbX; G.processHandsProbe({ landmarks:[PO.pose({ x:a, y:0.5, s:0.25, gaps:[1,1,1,1] }), PO.pose({ x:b, y:0.45, s:0.2, gaps:[1,1,1,1] })],
        handednesses:[[{ categoryName:'Right' }], [{ categoryName:'Left' }]] }); }, 33); });
    const measure=()=>c.p.evaluate(async ()=>{ const { C, I }=window.__cb, out=[], wait=ms=>new Promise(r=>setTimeout(r, ms)), box=e=>e.getBoundingClientRect(), $=id=>document.getElementById(id);
      const cross=(a,b)=>Math.min(a.right,b.right)-Math.max(a.left,b.left)>0.5 && Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)>0.5;
      for(const lang of ['en','ru']){ I.setLang(lang);
        for(const X of [[0.7, 0.25], [0.25, 0.7]]){ window.__cbX=X; await wait(700);
          const F=$('nightForestBar'), Fx=$('nightFxBars'); if(!F.classList.contains('on') || !Fx.classList.contains('on')){ out.push({ lang, X, why:'the bars are not on (forest '+F.className+', effects '+Fx.className+')' }); continue; }
          for(const id of ['raise','pinch','fingers','depth','fx','calib','home']){ C.coachShowDbg(id); await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
            const co=box($('nightCoach')), hit=[F, Fx].filter(g=>cross(co, box(g))).map(g=>g.id+' '+[box(g).left, box(g).top, box(g).right, box(g).bottom].map(Math.round).join(','));
            if(hit.length || co.left<0 || co.right>innerWidth) out.push({ lang, X, id, coach:[co.left, co.top, co.right, co.bottom].map(Math.round), hit }); } } }
      C.coachShowDbg(null); I.setLang('en'); return out; });
    for(const [w,h] of COACH_SIZES){ await c.p.setViewportSize({ width:w, height:h }); await c.p.waitForTimeout(400);
      const m=await measure();
      if(m.length) bad.push(`${w}×${h}: the coaching line touches the bars — ${m.slice(0,3).map(x=>JSON.stringify(x)).join('; ')}${m.length>3 ? ` (+${m.length-3})` : ''}`);
      else lines.push(`${w}×${h} while playing: no coaching line touches the bars (7 lines × English, Russian × both arrangements)`); }
    await c.p.setViewportSize({ width:844, height:390 }); await c.p.waitForTimeout(400);
    await c.p.addStyleTag({ content:'#nightShell .night-coach{ max-width:min(560px, calc(100vw - 4 * var(--night-edge))) !important; } body.night-coach-on .night-bar-lab{ display:block !important; } /*ctl-cb*/' });
    const k=await measure(); await dropStyle(c.p, 'ctl-cb');
    if(!k.some(x=>x.hit && x.hit.length)) bad.push('CONTROL: the old width and the bars\' words did not touch the bars at 844 × 390 — the check cannot fail'); else lines.push(`CONTROL: the old width and the bars' words touch the bars at 844 × 390 (${k.filter(x=>x.hit && x.hit.length).length} cases, e.g. «${k.find(x=>x.hit && x.hit.length).id}» ${k.find(x=>x.hit && x.hit.length).lang})`);
  } finally { await c.p.evaluate(()=>{ clearInterval(window.__cbT); if(window.__cb) window.__cb.G.handsProbe(null); }).catch(()=>{}); await c.ctx.close().catch(()=>{}); }
  return { lines, bad };
}

/* AUTOSAVE1 — the real thing at the END of a session: the seed song is autosaved by the app's own timer (the probe's hold released),
   the page is RELOADED, ▶ Play pressed again → the «Continue where you left off?» box must offer it; «Continue» → the same song. */
async function uiAutosave(page, label){
  const lines=[], bad=[];
  const pre=await page.evaluate(async ()=>{ const A=await import('/core/autosave.js'), RUN=await import('/tools/probes/core/run.js');
    A.asPause('probe-song', false); A.asSetEnabled(true); return { print:RUN.songPrint() }; });
  let I=null; const t0=Date.now();
  for(let i=0;i<60;i++){ I=await page.evaluate(async ()=>{ const A=await import('/core/autosave.js'); return A.asInfo(); }); if(I.n>0 && !I.pending) break; await page.waitForTimeout(500); }
  if(!(I && I.n>0 && !I.pending)){ bad.push(`the app's own timer did not autosave the song within 30 s (${JSON.stringify(I)})`); return { pass:false, lines:bad.map(b=>`${label}: NOT A PASS — ${b}`) }; }
  lines.push(`the app autosaved the song by itself after ${((Date.now()-t0)/1000).toFixed(1)} s (write ${I.lastMs} ms)`);
  await page.reload();
  await within(page.waitForFunction(()=>window.P && window.R, null, { timeout:0 }), 60e3, 'reloading the app');
  await page.click('#startBtn');
  await within(page.waitForFunction(()=>{ const s=document.getElementById('start'); return s && !s.classList.contains('on'); }, null, { timeout:0 }), LIMIT_START, 'the app start after the reload');
  const shown=await page.waitForFunction(()=>document.getElementById('resumeToast').classList.contains('on'), null, { timeout:10000 }).then(()=>true, ()=>false);
  const q=await page.evaluate(()=>document.getElementById('resumeText').textContent);
  if(!shown){ bad.push('after the reload ▶ Play offered nothing'); }
  else {
    const empty=await page.evaluate(async ()=>{ const REC=await import('/core/recorder.js'); return REC.events.length; });
    if(empty) bad.push(`the song was loaded BEFORE the answer (${empty} events)`); else lines.push(`after the reload ▶ Play asks «${q}» and the song stays empty until the answer`);
    await page.click('#resumeYes'); await page.waitForTimeout(1500);
    const a=await page.evaluate(async ()=>{ const RUN=await import('/tools/probes/core/run.js'); return { print:RUN.songPrint(), msg:document.getElementById('camMsg').dataset.msg||'' }; });
    if(a.print!==pre.print) bad.push(`«Continue» gave a different song (${pre.print} → ${a.print})`);
    else lines.push(`«Continue» → the same song (${a.print}), message «${a.msg}»`);
  }
  return { pass:!bad.length, lines:[...lines.map(l=>`${label}: ${l}`), ...bad.map(b=>`${label}: NOT A PASS — ${b}`)] };
}

/* ---------- срок ---------- */
function within(p, ms, what){ let t; return Promise.race([ p.finally(()=>clearTimeout(t)), new Promise((_,rej)=>{ t=setTimeout(()=>rej(new Error(`TIME LIMIT — ${what} did not finish within ${Math.round(ms/1000)} s`)), ms); }) ]); }

/* ---------- одна страница: старт, посев, прогоны ---------- */
async function session(port, plan, label){
  const args=['--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream','--autoplay-policy=no-user-gesture-required',
    '--disable-background-timer-throttling','--disable-backgrounding-occluded-windows','--disable-renderer-backgrounding','--disable-features=CalculateNativeWinOcclusion'];
  if(HEADED) args.push('--window-position=-2600,0','--window-size=1280,800');   // обычное окно, но за экраном: вкладка видима, кадры идут
  const browser=await chromium.launch({ channel:BROWSER, headless:!HEADED, args, handleSIGINT:false, handleSIGTERM:false, handleSIGHUP:false });
  LIVE.browsers.add(browser);
  const res={ label, runs:[], seed:null, error:null };
  let rowHook=null;   // P.quick's slow meter reads each finished row
  let page=null;
  try{
    const ctx=await browser.newContext({ viewport:{ width:1280, height:800 } });
    const origin=`http://127.0.0.1:${port}`;
    await ctx.grantPermissions(['camera','microphone'],{ origin });
    if(CDN_CACHE) await cdnCache(ctx);
    /* LAT2 / PRIV1: every request of the session, the workers' included (Chromium reports a dedicated worker's requests too) */
    const NET_OK=[origin+'/'];   // CORE-22: our own origin only — MediaPipe's files are served from it; a request to its old hosts fails this row
    res.net={ n:0, workers:0, bad:[], workerUrls:[] };
    ctx.on('request', q=>{ const u=q.url(); if(/^(data|blob):/.test(u)) return; res.net.n++;
      if(!NET_OK.some(p=>u.startsWith(p)) && !/handsong-csp-control/.test(u)) res.net.bad.push(u); });
    /* PRIV1: every Content-Security-Policy violation of the whole session is collected (an init script runs before the page's own) */
    await ctx.addInitScript(()=>{ window.__csp=[]; document.addEventListener('securitypolicyviolation', e=>window.__csp.push({ dir:e.effectiveDirective||e.violatedDirective, uri:e.blockedURI, src:e.sourceFile, line:e.lineNumber })); });
    /* CORE-11: the storage census — every localStorage key and IndexedDB name the page touches, recorded from before its first read */
    await ctx.addInitScript(()=>{ const S=window.__store=new Set(), add=x=>{ try{ S.add(x); }catch(e){} };
      const SP=Storage.prototype; for(const m of ['getItem','setItem','removeItem']){ const f=SP[m]; SP[m]=function(k,...a){ add('ls:'+String(k)); return f.call(this,k,...a); }; }
      const IP=IDBFactory.prototype; for(const m of ['open','deleteDatabase']){ const f=IP[m]; IP[m]=function(n,...a){ add('idb:'+String(n)); return f.call(this,n,...a); }; } });
    if(has('--stress-not-judged')) await ctx.addInitScript(()=>{ globalThis.__stressNotJudged=true; });
    /* SPLIT-2: this page's session rests on the Dark background (software WebGL in headless Chrome starves a small machine between rows); the forest rows choose the forest themselves */
    if(NIGHT_PAGE || SPACE_PAGE) await ctx.addInitScript(()=>{ try{ if(!localStorage.getItem('handsong.nightBg')) localStorage.setItem('handsong.nightBg','dark'); }catch(e){} });
    if(SPACE_PAGE){ await ctx.addInitScript(...spaceTicketInit()); await ctx.addInitScript(j=>{ window.__spaceTestPriv=j; }, testPrivJwk()); }   // SPACE-31: a ticket signed by the test key; the key itself for the lic rows
    page=await ctx.newPage();
    page.on('worker', w=>{ const u=w.url().replace(origin,''); if(/net-control/.test(u)) return; res.net.workers++; res.net.workerUrls.push(u); });   // the control's worker is not counted
    const seen=[];   // строки проб этого прогона (для сводки)
    page.on('console', async m=>{ const tx=m.text(), ty=m.type();
      await log(`[${ty}] ${tx}`);
      const probeLine=/^\[(scaleprobe|probe)/.test(tx);
      if(probeLine) seen.push(tx);
      { const m=/^\[scaleprobe row\] \d+\/\d+ (.+?) · .* (\d+) ms$/.exec(tx); if(m && rowHook) rowHook(m[1], +m[2]); }
      if(VERBOSE || probeLine){
        if(/^\[scaleprobe row\]/.test(tx)) out('  '+tx.replace(/^\[scaleprobe row\] /,'row '));
        else if(/^\[scaleprobe seed\]/.test(tx)) out('  '+tx);
        else if(/^\[scaleprobe all\]/.test(tx) || /^ {3}/.test(tx) || VERBOSE) out('  '+tx);
      } else if(/^ {3}/.test(tx)) out('  '+tx);   // строки «first differences» (с отступом)
    });
    page.on('pageerror', async e=>{ await log('[pageerror] '+(e&&e.stack||e)); out('  [pageerror] '+(e&&e.message||e)); });
    res.requests=[]; ctx.on('response', q=>{ const u=q.url(); if(/^(data|blob):/.test(u)) return; res.requests.push([u.replace(origin,'').split('?')[0], q.status()]); });
    await page.goto(origin+ENTRY);
    out(`[${label}] page open — waiting for the app and the probe module`);
    await within(page.waitForFunction(light=>window.P && (light || window.R), LIGHT_PAGE || SPACE_PAGE, { timeout:0 }), 60e3, 'loading the app');   // LIGHT-3: Light's page loads no renderer (it has no tracks)
    /* its own start card hides #startBtn; the same handler by script, so a first-run ghost does not play through the rows */
    if(NIGHT_PAGE || LIGHT_PAGE || SPACE_PAGE) await page.evaluate(()=>document.getElementById('startBtn').click()); else await page.click('#startBtn');
    /* --selftest-exit sigint|error: fire that exit path once the app is starting (tests the cleanup; the run fails by design) */
    const ST=val('--selftest-exit',null);
    if(ST) setTimeout(()=>{ if(ST==='sigint') process.emit('SIGINT'); else Promise.reject(new Error('selftest')); }, 3000);
    out(`[${label}] ▶ Play pressed — waiting for the start (hand-tracking model from the CDN, fake camera)`);
    await within(page.waitForFunction(()=>{ const s=document.getElementById('start'); return s && !s.classList.contains('on'); }, null, { timeout:0 }), LIMIT_START, 'the app start');
    const env=await page.evaluate(async ()=>{ const A=await import('/core/audio.js'); return { hidden:document.hidden, visibility:document.visibilityState, ac:A.AC&&A.AC.state, rate:A.AC&&A.AC.sampleRate, ua:navigator.userAgent }; });
    res.env=env;
    out(`[${label}] started — audio ${env.ac} at ${env.rate} Hz, tab ${env.visibility}${env.hidden?' (HIDDEN — drawn-window rows will not run)':''}`);
    /* AF3: the auto-freeze watcher is paused for the whole runner session (probes drive it with their own clock); resumed before closing */
    if(!LIGHT_PAGE) await page.evaluate(async ()=>{ const Q=await import('/core/frzqueue.js'); Q.afPause('runner', true); });   // LIGHT-3: Light has no auto-freeze (and must load none of its code)
    /* NIGHT-3: the ENG2 benchmark starts by itself 20 s after render.js loads on a device with none stored — every runner profile is fresh — and
       the pause above can come too late for it: it was still rendering on the engine copy when Night's first row (GOLD) took its state-guard
       snapshot. The runner runs it ONCE here and waits: one already in flight finishes first (the render queue is serial), and the stored result
       stops the timer's later one. settled() is checked, and its CONTROL (nothing stored) must read unsettled. */
    if(!UI_ONLY && !LIGHT_PAGE && !SPACE_PAGE){ const b=await page.evaluate(async ()=>{ const R=await import('/core/render.js'), E=await import('/core/pure/engclass.js'), t0=performance.now();
        const r=await R.engBench();
        /* NIGHT-15: a proper settle, not a fixed 50 ms — the page's own 20-s benchmark may have queued its render behind ours (it found nothing
           stored when it looked); that render still has to run before the rows. Wait for the queue to drain, at most 30 s, then judge as before. */
        const q0=performance.now(); let waited=0; while(R.renderQueue()>0 && performance.now()-q0<30e3){ waited++; await new Promise(q=>setTimeout(q, 50)); }
        const settled=(stored, queued)=>!!E.benchOf(stored, navigator.userAgent) && queued===0;
        let stored=null; try{ stored=localStorage.getItem(E.ENG_BENCH_KEY); }catch(e){}
        return { ms:Math.round(performance.now()-t0), cached:!!r.cached, drain:Math.round(performance.now()-q0), waited, ok:settled(stored, R.renderQueue()), control:settled(null, 0) }; });
      out(`[${label}] engine benchmark settled before the rows: ${b.cached ? 'already stored' : 'measured'} in ${b.ms} ms (the queue drained ${b.waited ? 'after '+b.drain+' ms' : 'at once'}) · control (nothing stored) ${b.control ? 'NOT caught' : 'caught'}`);
      if(!b.ok || b.control) throw new Error(`the engine benchmark did not settle (ok ${b.ok}, control ${b.control}) — a render could run by itself during the rows`); }
    if(!NIGHT_PAGE && !LIGHT_PAGE && !SPACE_PAGE && !DUMP){
    /* посев: ждём ОКОНЧАНИЯ (его итог — строка «Now run P.all()») */
    const t0=Date.now();
    /* страж консоли: P.seed пускаем, НЕ дожидаясь, и тут же «набираем» P.quick() — обязан отказать словами (как у человека, набравшего его рано) */
    await page.evaluate(()=>{ window.__seedP=P.seed({replace:true}); return true; });
    const g=await page.evaluate(()=>{ const r=P.quick(); return r&&typeof r.then!=='function' ? r : { started:true }; });
    res.guard= !!(g && g.refused && /P\.seed is still running/.test(g.why||''));
    out(`[${label}] console guard: P.quick() typed during P.seed → ${res.guard?'refused: "'+g.why+'"':'NOT REFUSED — '+JSON.stringify(g)}`);
    res.seed=await within(page.evaluate(async ()=>{ const r=await window.__seedP; return r ? { events:r.events, material:r.material&&r.material.ok, missing:r.material&&r.material.missing, built:r.built } : null; }), LIMIT_SEED, 'P.seed');
    /* итог посева — строка «Now run P.all()»; событие консоли доходит чуть позже возврата evaluate — ждём её до 3 с */
    for(let i=0;i<60 && !seen.some(l=>/Now run P\.all\(\)/.test(l));i++) await page.waitForTimeout(50);
    const seedOk=!!(res.seed && res.seed.material && seen.some(l=>/Now run P\.all\(\)/.test(l)));
    out(`[${label}] P.seed finished in ${((Date.now()-t0)/1000).toFixed(1)} s — ${res.seed?res.seed.events+' events, material '+(res.seed.material?'complete':'INCOMPLETE'):'refused'}`);
    if(!seedOk){ res.error='P.seed did not finish with complete material'; return res; }
    if(!res.guard){ res.error='the console guard did not refuse P.quick() during P.seed'; return res; }
    if(!has('--no-ui')){   // the trusted-input UI check (section rename) — every session; --no-ui skips it
      const ucdp=await ctx.newCDPSession(page);
      res.ui=await within(uiSecRename(page, ucdp, `[${label}] UI section rename`), 60e3, 'the UI check').catch(e=>({ pass:false, lines:[`[${label}] UI section rename: ERROR — ${e&&e.message||e}`] }));
      for(const l of res.ui.lines) out(l);
      const ub=await within(uiBendDrag(page, `[${label}] UI bend drag`), 60e3, 'the bend UI check').catch(e=>({ pass:false, lines:[`[${label}] UI bend drag: ERROR — ${e&&e.message||e}`] }));
      for(const l of ub.lines) out(l);
      const us=await within(uiSongFile(page, `[${label}] UI song file`), 90e3, 'the song file UI check').catch(e=>({ pass:false, lines:[`[${label}] UI song file: ERROR — ${e&&e.message||e}`] }));
      for(const l of us.lines) out(l);
      res.ui={ pass:res.ui.pass&&ub.pass&&us.pass, lines:[...res.ui.lines, ...ub.lines, ...us.lines] };
    }
    }
    if(DUMP){ const r=await within(page.evaluate(n=>P[n](), DUMP[0]), LIMIT_ALL, 'P.'+DUMP[0]); if(!r||r.refused) throw new Error('P.'+DUMP[0]+' returned nothing'); await writeFile(path.resolve(DUMP[1]), JSON.stringify(r)+'\n'); out(`[${label}] wrote ${DUMP[1]}`); res.dumped=true; }
    if(EVAL||LEAK){   // memory helpers for --eval and --leak
      /* window.__heap(): full GC, then V8 heap usage incl. ArrayBuffer backing stores (memory checks in --eval only) */
      const cdp=await ctx.newCDPSession(page);
      await page.exposeFunction('__heap', async ()=>{ await cdp.send('HeapProfiler.collectGarbage'); return await cdp.send('Runtime.getHeapUsage'); });
      /* window.__procMem(): full GC, then the renderer processes' private memory and thread count from the OS (native memory the V8
         heap does not see — offline audio contexts, their graphs and worklet threads) */
      const bcdp=await browser.newBrowserCDPSession();
      await page.exposeFunction('__procMem', async ()=>{ await cdp.send('HeapProfiler.collectGarbage'); await new Promise(r=>setTimeout(r,300)); await cdp.send('HeapProfiler.collectGarbage');
        const pi=await bcdp.send('SystemInfo.getProcessInfo'); const ids=pi.processInfo.filter(x=>x.type==='renderer').map(x=>x.id);
        return { ids, ...procMem(ids) }; });
    }
    if(LEAK){ res.leak=await within(page.evaluate(LEAK_PAGE, { N:LEAK_N, margin:LEAK_MARGIN_MB }), LIMIT_ALL, '--leak');
      const L=res.leak; res.leakPass=!!(L&&L.ok&&L.pass);
      out(`[${label}] --leak: ${L&&L.ok ? `${L.track} (no KS timbre), ${L.n} renders each, ${L.msPerRender} ms per render · with the fix ${L.fixMB>=0?'+':''}${L.fixMB} MB (margin ${LEAK_MARGIN_MB} MB), threads ${L.thr.join(' → ')} · CONTROL without the fix +${L.ctrlMB} MB (must exceed the margin) → ${L.pass?'PASS':'NOT A PASS'}` : 'ERROR — '+(L&&L.why)}`); }
    if(EVAL){   // --eval <файл>: тело async-функции, выполняется на странице после посева; печатается её JSON (отладка проб)
      const src=await readFile(path.resolve(EVAL),'utf8');
      /* CORE-20: --throttle with --eval slows this page's processor 4× (Chrome's own protocol) — a loaded machine for a determinism check */
      if(THROTTLE){ const tc=await ctx.newCDPSession(page); await tc.send('Emulation.setCPUThrottlingRate', { rate:4 }); out(`[${label}] --throttle: the page's processor slowed 4×`); }
      out(`[${label}] --eval ${EVAL}`);
      // evaluated as an expression through the debugger (the page's CSP forbids new Function — PRIV1)
      const expr=`(async()=>{ try{ return { ok:true, value:await (async()=>{${src}\n})() }; }catch(e){ return { ok:false, error:String(e&&e.stack||e) }; } })()`;
      const r=await within(page.evaluate(expr), LIMIT_ALL, '--eval');
      out(JSON.stringify(r, null, 1));
      res.evalResult=r;
    }
    for(const kind of plan){
      out(`[${label}] running P.${kind}() — one line per row as it finishes`);
      const ts=Date.now();
      const job=page.evaluate(async k=>{ const r=await P[k]({ progress:true }); return r ? { pass:r.pass, seconds:r.seconds, hidden:r.hidden, rows:r.rows, measures:r.measures||{}, material:r.material&&r.material.ok } : null; }, kind);
      let r;
      if(kind==='all'||kind==='night') r=await within(job, LIMIT_ALL, `P.${kind}()`);
      else { const S=slowMeter(); rowHook=(name,ms)=>S.row(name,ms); res.slow=S;
        const fixed=LIMIT_QUICK_ARG!=null ? (+LIMIT_QUICK_ARG||3)*60e3 : null;
        const dl=()=>{ const ms= fixed ?? Math.round(LIMIT_QUICK_BASE*S.f); return { at:ts+ms, ms, note: fixed ? ' (--limit-quick)' : S.f>1 ? ` (3 min × slow factor ${S.f.toFixed(2)})` : '' }; };
        try{ r=await withinDyn(job, dl, `P.${kind}()`); } finally{ rowHook=null; res.limitQuick=dl().ms; }
        out(`[${label}] machine speed: ${S.n} reference row(s) ran ${S.raw.toFixed(2)}× their idle time → slow factor ${S.f.toFixed(2)} · P.quick limit ${(res.limitQuick/60e3).toFixed(1)} min${fixed?' (--limit-quick)':''}`); }
      for(let i=0;i<60 && !seen.some(l=>/P\.(all|quick|night): (PASS|NOT A PASS)/.test(l));i++) await page.waitForTimeout(50);   // итоговая строка — событием консоли, чуть позже
      res.runs.push({ kind, ...r, wall:(Date.now()-ts)/1000, lines:seen.filter(l=>/^\[scaleprobe all\]/.test(l)).slice(-12) });
      seen.length=0;
    }
    /* PRIV1: no CSP violation in the whole session; CONTROL — a fetch to an unlisted host must be refused by connect-src (no request leaves) */
    /* SPACE-29: Space's connect-src also allows https: (the clip storage the operator types in) — its control asks plain http (refused), its policy
       must say exactly «'self' https:», and the model's old host is judged by that policy, not fetched (it would leave the machine) */
    res.csp=await within(page.evaluate(async (space)=>{
      const metaEl=document.querySelector('meta[http-equiv="Content-Security-Policy"]'), meta=!!metaEl, before=window.__csp.slice();
      const cs=metaEl ? ((metaEl.getAttribute('content')||'').match(/connect-src ([^;]*)/)||[,''])[1].trim() : '';
      let blocked=false, err=''; try{ await fetch((space ? 'http' : 'https')+'://example.com/handsong-csp-control'); }catch(e){ blocked=true; err=String(e&&e.message||e); }
      /* CORE-22 CONTROL: MediaPipe's OLD hosts are refused too — the model by connect-src, the library by script-src (nothing leaves) */
      /* the addresses carry the control's mark (the network row sets marked requests aside: a refused import still shows as a request); the CSP refuses by host, so the old paths' hosts are what is tested */
      let oldModel=false, oldLib=false; if(space) oldModel= cs==="'self' https:"; else try{ await fetch('https://storage.googleapis.com/mediapipe-models/hand_landmarker/handsong-csp-control.task'); }catch(e){ oldModel=true; }
      try{ await import('https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.35/handsong-csp-control.mjs'); }catch(e){ oldLib=true; }
      await new Promise(r=>setTimeout(r,300));
      const v=window.__csp.slice(before.length);
      const old=oldModel && oldLib && (space || v.some(x=>/connect-src/.test(x.dir)&&/storage\.googleapis\.com/.test(x.uri))) && v.some(x=>/script-src/.test(x.dir)&&/cdn\.jsdelivr\.net/.test(x.uri));
      return { meta, list:before, blocked, err, ctl:v.some(x=>/connect-src/.test(x.dir)&&/example\.com/.test(x.uri)) && old, old, connect:cs };
    }, SPACE_PAGE), 30e3, 'the CSP check');
    /* CORE-11: THE STORAGE CENSUS, judged — Night touches only its own names: the namespace («handsong.night.…», «….night»), its own
       «handsong.night…» keys and the old ones migrate.js moves, the scene level, its calibration scopes, and the two device facts shared on purpose
       (camera restore record, engine benchmark); never a songs database (the offer is gated off). CONTROLS: Night's census holds its namespaced
       language key and user-file database (the hook saw core's first reads at module load); Full's holds «handsong.lang», «handsong-user» and
       «handsong-songs» (its names as before; the songs = the offer at ▶ that Night skips) and nothing of the namespace. */
    { const L=await within(page.evaluate(()=>[...(window.__store||[])].sort()), 15e3, 'the storage census');
      const OK=[/^ls:handsong\.night/, new RegExp('^ls:handsong[.]ca'+'lm'), /^ls:handsong\.sceneLevel$/, /^ls:handsong\.handCal\.((dev-)?night|probe)$/, /^ls:handsong\.(camTest|engBench)$/, /^idb:handsong-user\.night$/];
      /* LIGHT-2: Light touches only its namespace («handsong.light.…», «….light») and the shared device facts; never a songs database */
      /* «handsong.nightBg»: the shared UI READS the background choice at every face (core/legacy-ui/ui.js bgStored, a core debt name); Light never writes it */
      /* SPACE-1: Space touches its namespace («handsong.space.…», «….space») and, until SPACE-2 gives them names of its own, the raw «handsong.night…» keys its
         copy of Night's code reads (a different origin from Night's in a build), the scene level, the calibration scopes and the device facts */
      const OKS=[/^ls:handsong\.space\./, /^ls:handsong\.night(?!\.)/, /^ls:handsong\.sceneLevel$/, /^ls:handsong\.handCal\.((dev-)?night|probe)$/, /^ls:handsong\.(camTest|engBench)$/, /^idb:handsong-user\.space$/];
      const OKL=[new RegExp('^ls:handsong\\.'+APP+'\\.'), new RegExp('^ls:handsong\\.handCal\\.('+APP+'|probe)$'), /^ls:handsong\.(camTest|engBench)$/, new RegExp('^idb:handsong-user\\.'+APP+'$'), /^ls:handsong\.nightBg$/];   // JAM-1: Light's rule in the page's own namespace
      const bad= NIGHT_PAGE ? L.filter(x=>!OK.some(r=>r.test(x))) : SPACE_PAGE ? L.filter(x=>!OKS.some(r=>r.test(x))) : LIGHT_PAGE ? L.filter(x=>!OKL.some(r=>r.test(x))) : L.filter(x=>/^ls:handsong\.night\.|\.night$/.test(x));
      const need= NIGHT_PAGE ? ['ls:handsong.night.lang','idb:handsong-user.night'] : SPACE_PAGE ? ['ls:handsong.space.lang','idb:handsong-user.space'] : LIGHT_PAGE ? ['ls:handsong.'+APP+'.lang','idb:handsong-user.'+APP] : ['ls:handsong.lang','idb:handsong-user','idb:handsong-songs'], miss=need.filter(x=>!L.includes(x));
      res.store={ list:L, bad, miss, pass:!bad.length && !miss.length };
      out(`[${label}] storage (CORE-11): ${L.length} name(s) touched — ${bad.length?bad.length+((NIGHT_PAGE||SPACE_PAGE||LIGHT_PAGE)?' NOT OF THIS APP: ':' IN THE NIGHT NAMESPACE: ')+bad.join(', '):((NIGHT_PAGE||SPACE_PAGE||LIGHT_PAGE)?'all its own or device facts':'none in the Night namespace')} · control (${need.join(', ')}) ${miss.length?'MISSING: '+miss.join(', '):'seen'} → ${res.store.pass?'PASS':'NOT A PASS'}`);
      await log('[storage census] '+L.join(' | ')); }
    /* CONTROL of the network check: a worker of ours asks an unlisted host (intercepted here and aborted — nothing leaves the machine);
       the check must see it, then that one request is set aside */
    { const CTL='https://example.com/handsong-net-control', f=path.join(LOGDIR,'net-control-worker.js');
      await writeFile(f, `fetch(${JSON.stringify(CTL)}).catch(()=>{}).finally(()=>postMessage(1));`);
      await ctx.route(CTL, r=>r.abort());
      await within(page.evaluate(()=>new Promise(r=>{ const w=new Worker('/tools/.probe-logs/net-control-worker.js'); w.onmessage=()=>{ w.terminate(); r(); }; w.onerror=()=>r(); setTimeout(r,5000); })), 15e3, 'the network control');
      const k=res.net.bad.indexOf(CTL); res.net.ctl=k>=0; if(k>=0) res.net.bad.splice(k,1);
      await rm(f,{ force:true }); }
    { const N=res.net; N.pass=!N.bad.length && N.n>0 && N.ctl;
      out(`[${label}] network (PRIV1, LAT2): ${N.n} request(s) of the page and its workers (${N.workers} worker(s) started${N.workerUrls.length?': '+[...new Set(N.workerUrls)].join(', '):''}) — ${N.bad.length?N.bad.length+' OUTSIDE the own origin: '+N.bad.slice(0,5).join(', '):'all to the own origin (MediaPipe files included)'} · control (a worker asking an unlisted host) ${N.ctl?'caught':'NOT CAUGHT'} → ${N.pass?'PASS':'NOT A PASS'}`); }
    { const C=res.csp; C.pass=C.meta && !C.list.length && C.blocked && C.ctl;
      out(`[${label}] CSP (PRIV1): policy ${C.meta?'present':'MISSING'} · ${C.list.length} violation(s) during the run${C.list.length?' — '+C.list.slice(0,5).map(x=>`${x.dir} ${x.uri} (${x.src}:${x.line})`).join('; '):''} · control fetch to ${SPACE_PAGE?'http':'https'}://example.com${SPACE_PAGE?' (Space connect-src: '+C.connect+')':''} ${C.blocked&&C.ctl?'refused by connect-src':'NOT REFUSED ('+(C.err||'it went out')+')'} · CONTROL MediaPipe's old hosts (the model, the library) ${C.old?'refused':'NOT REFUSED'} → ${C.pass?'PASS':'NOT A PASS'}`); }
    if(SPACE_PAGE && !DUMP && !(EVAL && has('--no-ui'))){   // SPACE-33: the side pages (status, keys, phone controls)
      res.side=await within(uiSpacePages(page, `[${label}] SPACE side pages`), 120e3, 'the side pages').catch(e=>({ pass:false, lines:[`[${label}] SPACE side pages: ERROR — ${e&&e.message||e}`] }));
      for(const l of res.side.lines) out(l); }
    if(NIGHT_PAGE && !DUMP && !(EVAL && THROTTLE) && !(EVAL && has('--no-ui'))){   // CORE-25: --eval --no-ui skips them too (iteration mode: only the rows touched)   // CORE-20: not after a throttled --eval (its page runs 4× slower); NIGHT-7b: stale saved values → the start card still fully labelled (it reloads the page)
      /* each: [name, check, time limit, in --ui-only]; DESIGN-1: --ui-only keeps the start, cards, settings, coaching and texts checks — not the music, full
         screen, camera choice or the start timeline (timing: CLAUDE.md «Check levels») */
      const ROWS=[['NIGHT stale saved values', uiNightStale, LIMIT_START+120e3, true], ['NIGHT music and full screen', uiNightMusic, 3*LIMIT_START, false],
        ['NIGHT full screen, camera undecided', uiNightFsUndecided, 3*LIMIT_START, false], ['NIGHT first frames', uiNightFirstFrames, 90e3, true],   // NIGHT-8b
        ['NIGHT camera choice', uiNightCamera, 6*LIMIT_START, false], ['NIGHT honest start', uiNightStart, 8*LIMIT_START, true],   // NIGHT-10, NIGHT-11 part 2
        ['NIGHT how to play', uiNightHowTo, 4*LIMIT_START, true], ['NIGHT settings tabs', uiNightSettings, 4*LIMIT_START, true],   // DESIGN-1 part C
        ['NIGHT reveal', uiNightReveal, 4*LIMIT_START, true],   // DESIGN-1 part D
        ['NIGHT still matches the live room', uiNightStillMatch, 9*LIMIT_START, true],   // NIGHT-13
        ['NIGHT dot flight', uiNightDot, 10*LIMIT_START, true],   // NIGHT-13b
        ['NIGHT rain music on the first visit', uiNightRainFirst, 6*LIMIT_START, false],   // RELEASE-1
        ['NIGHT start timeline', uiNightTimeline, (THROTTLE ? 25 : 8)*60e3, false],   // NIGHT-12, NIGHT-11 part 3
        ['NIGHT first contact order', uiNightOrder, 4*LIMIT_START, true]];   // NIGHT-11 part 4
      const all=[];
      for(const [name, fn, lim, ui] of ROWS){ if(UI_ROW ? !name.includes(UI_ROW) : (UI_ONLY && !ui)) continue;
        const r=await within(fn(page, `[${label}] ${name}`), lim, `the check «${name}»`).catch(e=>({ pass:false, lines:[`[${label}] ${name}: ERROR — ${e&&e.message||e}`] }));
        for(const l of r.lines) out(l); all.push(r); }
      if(UI_ONLY) out(`[${label}] --ui-only: ${all.length} UI checks (P.night, the music, full screen, the camera choice and the start timeline not run)`);
      res.stale={ pass:all.every(r=>r.pass), lines:all.flatMap(r=>r.lines) };
    }
    if(!has('--no-ui') && res.ui){   // AUTOSAVE1: reload → «Continue?» → the same song (last: it reloads the page)
      const ua=await within(uiAutosave(page, `[${label}] UI autosave`), LIMIT_START+120e3, 'the autosave UI check').catch(e=>({ pass:false, lines:[`[${label}] UI autosave: ERROR — ${e&&e.message||e}`] }));
      for(const l of ua.lines) out(l);
      res.ui={ pass:res.ui.pass&&ua.pass, lines:[...res.ui.lines, ...ua.lines] };
    }
  }catch(e){ res.error=String(e&&e.message||e); out(`[${label}] ERROR — ${res.error}`); }
  finally{
    // resume the watcher (bounded: a page stuck past a time limit must not keep the browser alive), then close
    if(page && !LIGHT_PAGE) await Promise.race([ page.evaluate(async ()=>{ const Q=await import('/core/frzqueue.js'); Q.afPause('runner', false); }).catch(()=>{}), timeout(5e3) ]);
    await closeBrowser(browser);
  }
  return res;
}

/* ---------- сводка ---------- */
const fmt=(v,w)=>String(v).padEnd(w);
function rowsTable(r){
  out(`  ${fmt('row',44)}${fmt('status',30)}${fmt('diff',8)}ms`);
  for(const x of r.rows) out(`  ${fmt(x.check,44)}${fmt(x.status,30)}${fmt(x.differences,8)}${x.ms}`);
}
function repeatTable(sessions){
  out('\n=== --repeat: measured values of the real-time rows, per run (margin = distance to the tolerance; negative = over it) ===');
  const names=new Set();
  for(const s of sessions) for(const run of s.runs) for(const k of Object.keys(run.measures||{})) names.add(k);
  for(const row of RT_ROWS.filter(n=>names.has(n)).concat([...names].filter(n=>!RT_ROWS.includes(n)))){
    out(`\n  ${row}`);
    const keys=new Map();
    sessions.forEach((s,i)=>{ const run=s.runs.find(r=>r.kind==='all'); const M=run&&run.measures&&run.measures[row]; if(!M) return;
      for(const m of M){ if(!keys.has(m.name)) keys.set(m.name,{ m, vals:[] }); keys.get(m.name).vals[i]=m; } });
    for(const [name,{m,vals}] of keys){
      const cells=sessions.map((_,i)=>{ const v=vals[i]; if(!v) return fmt('—',22);
        const mg= v.limit==null ? '' : v.dir==='max' ? v.limit-v.value : v.dir==='min' ? v.value-v.limit : v.dir==='abs' ? v.limit-Math.abs(v.value) : null;
        return fmt(`${v.value}${v.unit||''}${mg===''||mg==null?'':` (${mg>=0?'+':''}${+mg.toFixed(3)})`}`,22); }).join('');
      const lim= m.limit==null ? 'info' : `${m.dir==='max'?'≤':m.dir==='min'?'≥':'|x|≤'} ${m.limit}${m.unit||''}`;
      out(`    ${fmt(name,46)}${fmt(lim,14)}${cells}`);
    }
  }
}

/* ---------- main ---------- */
await staleScan();
if(CLEAN_ONLY) process.exit(0);
await mkdir(LOGDIR,{ recursive:true });
const mode=REPEAT?`repeat${REPEAT}`:[QUICK&&'quick',ALL&&'all',has('--night')&&'night',LEAK&&'leak',UI_ONLY&&'ui-only'].filter(Boolean).join('+');
LOG=path.join(LOGDIR, `${stamp()}-${mode}.log`);
await writeFile(LOG, `probe-browser ${argv.join(' ')}\n`);
/* CORE-20 — --measure-start [--throttle] [--root DIR]: THE START, MEASURED (no probe rows). Night's page (the repo's, or a built tree's root page with
   --root) with its probes tag taken out in flight, so only what a visitor loads is counted; two ways on the same code: «now», and ?probe&oldload (every
   scale file, no model preload from the head — the old loading). Each on a fresh profile, then a second visit in the same profile (the server answers
   like a static host: ETag, max-age=0, must-revalidate; the MediaPipe files from the real CDN — no routes, they turn the HTTP cache off —, with --throttle at
   10 Mbit/s, 150 ms and CPU 4×); on a built tree (--root) also «now» without the build's modulepreload links (stripped in flight). Per visit: requests and bytes before Begin works (own origin and MediaPipe apart; bytes = what crossed the wire),
   the time to a working Begin, and from a real tap on Begin to the first processed camera frame. Judged: every visit finished, and each MediaPipe
   preloads add no request (each MediaPipe file asked no more often than in the old way; a preload that does not match its later request would
   download twice); CONTROL: a second, uncached model download must be counted. --measure-reps N (2): the ways alternate N times (a cold browser
   favours whoever comes second; a first warm-up visit is shown, not compared). */
const MEASURE=has('--measure-start');
const PRECACHED=MEASURE && SERVE_ROOT!==ROOT && existsSync(path.join(SERVE_ROOT,'sw.js')) && /^const PRECACHE=\{/m.test(readFileSync(path.join(SERVE_ROOT,'sw.js'),'utf8'));   // NIGHT-14: a built Night tree with its precache list
const MP_RE=/\/core\/vendor\/mediapipe\/|^https:\/\/(cdn\.jsdelivr\.net\/npm\/@mediapipe|storage\.googleapis\.com\/mediapipe-models)\//;   // CORE-22: our copy (the old hosts kept for measuring a before tree)
async function measureVisit(ctx, p, cdp, url, origin){
  const req=new Map(), t0={ v:null };
  const onReq=e=>{ if(/^(data|blob):/.test(e.request.url)) return; if(t0.v==null && e.type==='Document') t0.v=e.timestamp; if(!req.has(e.requestId)) req.set(e.requestId, { url:e.request.url, t:e.timestamp, bytes:0, done:null, status:0 }); };
  const onResp=e=>{ const r=req.get(e.requestId); if(r){ r.status=e.response.status; r.sw=!!e.response.fromServiceWorker; } };   // NIGHT-14: answered by the precache
  const onFin=e=>{ const r=req.get(e.requestId); if(r){ r.bytes=e.encodedDataLength||0; r.done=e.timestamp; } };
  cdp.on('Network.requestWillBeSent', onReq); cdp.on('Network.responseReceived', onResp); cdp.on('Network.loadingFinished', onFin);
  try{
    await p.goto(url, { waitUntil:'commit' });
    await p.waitForFunction(()=>window.__readyAt!=null, null, { timeout:THROTTLE ? 600e3 : 120e3 });
    const readyMs=await p.evaluate(()=>window.__readyAt);
    await p.waitForTimeout(1000);
    await p.evaluate(()=>{ (async ()=>{ const V=await import('/core/vision.js'); for(let i=0;i<24000 && window.__frameAt==null;i++){ if(V.pumpStats().processed>0) window.__frameAt=Math.round(performance.now()); await new Promise(r=>setTimeout(r, 25)); } })(); });
    const r=await p.evaluate(()=>{ const b=document.getElementById('nightBegin').getBoundingClientRect(); return [b.x+b.width/2, b.y+b.height/2]; });
    await p.mouse.click(r[0], r[1]); const tap=await p.evaluate(()=>window.__tapAt);
    const got=await p.waitForFunction(()=>window.__frameAt!=null || (!document.getElementById('camRetry').hidden && document.getElementById('start').classList.contains('on')), null, { timeout:THROTTLE ? 600e3 : 180e3 }).then(()=>true, ()=>false);
    const frame=await p.evaluate(()=>window.__frameAt);
    if(!got || frame==null){ const why=await p.evaluate(()=>({ msg:(document.getElementById('loadmsg')||{}).textContent||'', retry:!document.getElementById('camRetry').hidden, start:document.getElementById('start').classList.contains('on') })); throw new Error('no camera frame after the tap: '+JSON.stringify(why)); }
    await p.waitForTimeout(500);
    const all=[...req.values()], ready=t0.v+readyMs/1000, before=all.filter(x=>x.t<=ready), mp=x=>MP_RE.test(x.url), own=x=>x.url.startsWith(origin) && !mp(x);
    const sum=(L, f)=>L.filter(f).reduce((n,x)=>n+((x.done!=null && x.done<=ready) ? x.bytes : 0), 0);
    const perMp={}, kbMpFile={}; for(const x of all) if(mp(x)){ const k=x.url.replace(/^.*\//, ''); perMp[k]=(perMp[k]||0)+1; kbMpFile[k]=(kbMpFile[k]||0)+Math.round(x.bytes/1024); }
    return { readyMs:Math.round(readyMs), tapToFrame:frame-tap, nOwn:before.filter(own).length, n304:before.filter(x=>own(x) && x.status===304).length, kbOwn:Math.round(sum(before, own)/1024),
      nSw:all.filter(x=>x.sw).length, nNet:all.filter(x=>!x.sw && x.url.startsWith(origin)).length, kbAll:Math.round(all.filter(x=>!x.sw).reduce((n,x)=>n+x.bytes,0)/1024), nMp:before.filter(mp).length, kbMp:Math.round(sum(before, mp)/1024), scale:before.filter(x=>/\/core\/data\/(modes|tunings|palettes|chordmodes)\//.test(x.url)).length, perMp, kbMpFile };
  } finally { cdp.off('Network.requestWillBeSent', onReq); cdp.off('Network.responseReceived', onResp); cdp.off('Network.loadingFinished', onFin); }
}
const MEASURE_INIT=()=>{ document.addEventListener('DOMContentLoaded', ()=>{ const b=document.body, done=()=>{ if(window.__readyAt==null && !b.classList.contains('night-loading')) window.__readyAt=Math.round(performance.now()); };
  done(); new MutationObserver(done).observe(b, { attributes:true, attributeFilter:['class'] }); });
  document.addEventListener('click', e=>{ if(window.__tapAt==null && e.target && e.target.closest && e.target.closest('#nightBegin')) window.__tapAt=Math.round(performance.now()); }, true);
  try{ localStorage.setItem('handsong.nightBg', 'forest'); }catch(e){} };
async function measureStart(port){
  const args=['--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream','--autoplay-policy=no-user-gesture-required','--disable-background-timer-throttling','--disable-backgrounding-occluded-windows','--disable-renderer-backgrounding','--disable-features=CalculateNativeWinOcclusion'];
  const browser=await chromium.launch({ channel:BROWSER, headless:!HEADED, args, handleSIGINT:false, handleSIGTERM:false, handleSIGHUP:false }); LIVE.browsers.add(browser);
  const origin=`http://127.0.0.1:${port}`, page=SERVE_ROOT!==ROOT ? '/index.html' : '/apps/night/index.html', bad=[], lines=[];
  try{
    const reps=Math.max(1, +val('--measure-reps', 2)||2), seen={};
    const ways=[['warm-up', '', false, 0]]; for(let k=1;k<=reps;k++) ways.push(['now', '', false, k], ['old', '&oldload', false, k], ...(SERVE_ROOT!==ROOT ? [['now without modulepreload', '&nomp', false, k]] : []));
    ways.push(['CONTROL', '', true, 0]);
    for(const [way, q, ctl, k] of ways){
      const ctx=await browser.newContext({ viewport:{ width:1280, height:800 } }); await ctx.grantPermissions(['camera','microphone'], { origin });
      try{
        await ctx.addInitScript(MEASURE_INIT);   // no routes: Playwright turns the HTTP cache off when a context routes anything
        if(ctl) await ctx.addInitScript(()=>{ document.addEventListener('DOMContentLoaded', ()=>{ fetch('/core/vendor/mediapipe/0.10.35/hand_landmarker.task', { cache:'no-store' }).catch(()=>{}); }); });
        const p=await ctx.newPage(), cdp=await ctx.newCDPSession(p); await cdp.send('Network.enable'); p.on('console', m=>{ log(`[${way} #${k}] [${m.type()}] ${m.text()}`).catch(()=>{}); });
        if(THROTTLE){ await cdp.send('Network.emulateNetworkConditions', { offline:false, latency:150, downloadThroughput:1.25e6, uploadThroughput:4e5 }); await cdp.send('Emulation.setCPUThrottlingRate', { rate:4 }); }
        const url=origin+page+'?probe'+q;
        for(const v of (ctl || way==='warm-up') ? ['fresh'] : ['fresh', 'second']){
          /* NIGHT-14: a tree whose sw.js carries a precache list — the second visit comes once the precache is in control (a later visit; at most 300 s, else NOT A PASS) */
          if(v==='second' && PRECACHED){ const t0=Date.now(); let ok=false; while(Date.now()-t0<300e3){ ok=await p.evaluate(async ()=>!!navigator.serviceWorker.controller && (await caches.keys()).some(k=>k.startsWith('handsong-night-precache-'))).catch(()=>false); if(ok) break; await new Promise(r=>setTimeout(r,500)); }
            if(ok) lines.push(`${way} #${k}: the precache in control ${((Date.now()-t0)/1000).toFixed(1)} s after the fresh visit's first frame`); else bad.push(`${way} #${k}: the precache was not in control within 300 s of the fresh visit`); }
          const m=await within(measureVisit(ctx, p, cdp, url, origin), THROTTLE ? 1500e3 : 400e3, `${way} ${v}`), tag=`${way} #${k}, ${v} visit`;
          if(ctl){ const base=(seen['now fresh']||{})['hand_landmarker.task']||0, got=m.perMp['hand_landmarker.task']||0;
            if(!(got>base)) bad.push(`CONTROL: a second, uncached model download was not counted (${got} vs ${base}) — the «no extra request» check cannot fail`); else lines.push(`CONTROL: a second, uncached model download is counted (${got} model requests vs ${base}) — the check can fail`); continue; }
          if(way==='warm-up'){ lines.push(`warm-up (a cold browser, not compared): Begin works at ${(m.readyMs/1000).toFixed(2)} s; tap → first camera frame ${(m.tapToFrame/1000).toFixed(2)} s`); continue; }
          if(v==='fresh'){ const key=`${way==='now without modulepreload' ? 'now' : way} fresh`; if(!seen[key]) seen[key]=m.perMp; }
          lines.push(`${tag}: before Begin works ${m.nOwn} own requests (${m.n304} answered 304, ${m.scale} scale files), ${m.kbOwn} KB; MediaPipe ${m.nMp} requests started, ${m.kbMp} KB arrived; Begin works at ${(m.readyMs/1000).toFixed(2)} s; tap → first camera frame ${(m.tapToFrame/1000).toFixed(2)} s; MediaPipe requests ${JSON.stringify(m.perMp)}, KB over the wire ${JSON.stringify(m.kbMpFile)}; up to the first frame: ${m.nNet} own requests to the network, ${m.nSw} answered by the service worker, ${m.kbAll} KB over the wire`);
        }
      } finally { await ctx.close().catch(()=>{}); }
    }
    /* the head's preloads add no request: every MediaPipe file asked no more often than the old way asks it (the binary twice: one per model) */
    { const a=seen['now fresh']||{}, o=seen['old fresh']||{}, more=Object.keys(a).filter(f=>(a[f]||0)>(o[f]||0));
      if(more.length) bad.push('the preloads added requests: '+more.map(f=>`${f} ${a[f]} vs ${o[f]||0}`).join(', ')); else lines.push(`the preloads add no request (each MediaPipe file asked as often as the old way: ${JSON.stringify(o)})`); }
  } finally { await closeBrowser(browser); }
  return { pass:!bad.length, lines:[...lines, ...bad.map(b=>'NOT A PASS — '+b)] };
}
const srv=await serve(), port=srv.address().port; LIVE.srv=srv;
out(`[probe-browser] ${BROWSER}, ${HEADED?'headed window placed off-screen':'headless'}; static server http://127.0.0.1:${port}; full console log → ${path.relative(ROOT,LOG)}`);
const T00=Date.now();
const sessions=[];
let pass=true;
try{
  if(MEASURE){ const M=await measureStart(port); out(`\n=== start measured (CORE-20)${THROTTLE ? ' — THROTTLED 10 Mbit/s, 150 ms, CPU 4×, the real CDN' : ' — the machine’s own connection, the real CDN'}${SERVE_ROOT!==ROOT ? ' — tree '+path.relative(ROOT, SERVE_ROOT) : ''} ===`); for(const l of M.lines) out(l);
    await closeAll(); out(`\n[probe-browser] ${M.pass ? 'PASS' : 'NOT A PASS'} — the start measured (--measure-start) · ${((Date.now()-T00)/1000).toFixed(1)} s total`); process.exit(M.pass ? 0 : 1); }
  if(REPEAT){
    for(let i=1;i<=REPEAT;i++){ out(`\n[probe-browser] run ${i} of ${REPEAT} — fresh browser, fresh profile`); await log(`===== run ${i} of ${REPEAT} =====`);
      sessions.push(await session(port, QUICK?['quick','all']:['all'], `run ${i}/${REPEAT}`)); }
  } else sessions.push(await session(port, [QUICK&&'quick', ALL&&'all', (has('--night')||(NIGHT_PAGE&&!QUICK&&!ALL&&!EVAL&&!LEAK&&!DUMP&&!UI_ONLY))&&'night'].filter(Boolean), mode||'eval'));   // RUN 7: --night runs P.night; SPLIT-2: the second page's default
} finally { await closeAll(); }
if(EXITING) await new Promise(()=>{});   // a signal/error path is closing — it prints and exits itself
const stillMine=(runnerBrowsers()||[]).filter(g=>g.mine);
out(`[probe-browser] cleanup: ${stillMine.length?stillMine.length+' runner browser group(s) STILL ALIVE':'browser and server closed, no runner browser left'}`);
out('\n=== summary ===');
for(const s of sessions){
  if(s.error){ pass=false; out(`[${s.label}] NOT A PASS — ${s.error}`); }
  if(s.slow) out(`[${s.label}] machine speed: slow factor ${s.slow.f.toFixed(2)} (${s.slow.n} reference rows, ${s.slow.raw.toFixed(2)}× idle) · P.quick limit ${(s.limitQuick/60e3).toFixed(1)} min`);
  for(const r of s.runs){
    out(`\n[${s.label}] P.${r.kind}: ${r.pass?'PASS':'NOT A PASS'} · ${r.seconds} s in the page (${r.wall.toFixed(1)} s wall)`);
    rowsTable(r);
    for(const l of r.lines) if(/frozen seed bass|state guard|P\.(all|quick|night):/.test(l)) out('  '+l);
    if(!r.pass) pass=false;
  }
  if(!s.runs.length && !s.error && !EVAL && !LEAK && !s.dumped && !UI_ONLY) pass=false;
  if(UI_ONLY && !s.stale && !s.error) pass=false;   // DESIGN-1: a --ui-only run that ran no UI check is no pass
  if(s.ui){ out(`[${s.label}] UI checks (section rename, bend drag, song file, autosave): ${s.ui.pass?'PASS':'NOT A PASS'}`); if(!s.ui.pass) pass=false; }
  if(s.side){ out(`[${s.label}] SPACE side pages (status on load, keys login, phone controls; SPACE-33): ${s.side.pass?'PASS':'NOT A PASS'}`); if(!s.side.pass) pass=false; }
  if(s.stale){ out(`[${s.label}] NIGHT stale saved values, music from Begin, full screen, first frames, camera choice, honest start, how to play, settings tabs, reveal, start timeline, first contact order (NIGHT-7b, 7c, 8b, 10, 11, 12, DESIGN-1): ${s.stale.pass?'PASS':'NOT A PASS'}`); if(!s.stale.pass) pass=false; }
  if(!s.error){ out(`[${s.label}] CSP (PRIV1): ${s.csp&&s.csp.pass?'PASS — no violation, the control fetch and the old MediaPipe hosts refused':'NOT A PASS'}`); if(!(s.csp&&s.csp.pass)) pass=false;
    out(`[${s.label}] network (PRIV1, LAT2): ${s.net&&s.net.pass?`PASS — ${s.net.n} requests, all to the own origin (MediaPipe's files included)`:'NOT A PASS'}`); if(!(s.net&&s.net.pass)) pass=false;
    out(`[${s.label}] storage (CORE-11): ${s.store&&s.store.pass?`PASS — ${s.store.list.length} names, ${NIGHT_PAGE||LIGHT_PAGE||SPACE_PAGE?'all of this app or device facts':'the Full names as before'}, the control seen`:'NOT A PASS'}`); if(!(s.store&&s.store.pass)) pass=false; }
  if(EVAL && !(s.evalResult&&s.evalResult.ok)) pass=false;
  if(LEAK){ if(!s.leakPass) pass=false; const L=s.leak; out(`[${s.label}] --leak: ${L&&L.ok?`${L.pass?'PASS':'NOT A PASS'} — ${L.n} renders: +${L.fixMB} MB with the fix (margin ${LEAK_MARGIN_MB} MB), control +${L.ctrlMB} MB`:'ERROR '+(L&&L.why)}`); }
}
if(REPEAT) repeatTable(sessions);
if(JSON_OUT){ await mkdir(path.dirname(path.resolve(JSON_OUT)),{ recursive:true }); await writeFile(path.resolve(JSON_OUT), JSON.stringify({ app:APP, pass, sessions:sessions.map(s=>({ label:s.label, error:s.error, runs:s.runs.map(r=>({ kind:r.kind, pass:r.pass, rows:r.rows })), csp:s.csp&&s.csp.pass, net:s.net&&s.net.pass, ui:s.ui&&s.ui.pass, leak:s.leakPass, requests:s.requests })) }, null, 1)); }
out(`\n[probe-browser] ${pass?'PASS':'NOT A PASS'} — ${sessions.length} browser session(s), ${sessions.reduce((n,s)=>n+s.runs.length,0)} probe run(s) · ${((Date.now()-T00)/1000).toFixed(1)} s total · log ${path.relative(ROOT,LOG)}`);
process.exitCode=pass?0:1;
