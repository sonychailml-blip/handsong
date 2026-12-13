/* SPLIT-2: THE PATH SMOKE TEST — a real page load, because only a browser shows a path failure in addModule or a fetch. For each target it opens the
   page (repo tree, or a built tree with --dist), presses Play / Begin and asserts: no failed request (allow-list: the Vercel counter outside Vercel), no
   console error, page error or CSP violation, worklets loaded, hand model loaded, first camera frame detected and drawn, only allowed hosts. Each page also
   runs from a sub-folder (proves «works from any folder»). CONTROL: a run with one worklet missing must fail. Exit 0 / 1, verdict line last.
     node tools/smoke-paths.mjs [--build] [--no-control]
   --build also builds production and preview trees (tools/.build/) and checks them: each from the root and a sub-folder; `?probe` must give window.P on a preview and nothing on production;
   the root redirect; Night's Measure button (on, and hidden in a release edition — and on the repo's page with ?release, NIGHT-7b). */
import http from 'node:http';
import net from 'node:net';
import { readFile, mkdir, writeFile } from 'node:fs/promises';
import { writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { chromium } from 'playwright-core';
import { cpSync, rmSync, appendFileSync, existsSync, readFileSync } from 'node:fs';
import os from 'node:os';
import { readPrecache, rehashPrecache } from './precache.mjs';   // NIGHT-14
import { LICKEY_PATH, testKeyJs, spaceTicketInit } from './space-licence/test-ticket.mjs';   // SPACE-31: Space opens only with a key — the test key and a test ticket

const ROOT=path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), CDN_DIR=path.join(ROOT,'tools','.cdn-cache');
const argv=process.argv.slice(2), out=s=>console.log(s), NO_CONTROL=argv.includes('--no-control');
/* the tree's entry pages: moved with the layout */
const PAGES={ full:'apps/full/', night:'apps/night/', light:'apps/light/', space:'apps/space/', jam:'apps/jam/' };   // JAM-1: + Jam (Light's copy: Light's checks)   // LIGHT-2: + the third app   // SPACE-5: + Space (Night's copy: Night's checks)
const BEGIN={ full:'#startBtn', night:'#nightBegin', light:'#startBtn', space:'#nightBegin', jam:'#startBtn' };
const nightLike=app=>app==='night' || app==='space';
const BUILD=argv.includes('--build'), BUILD_DIR=path.join(ROOT,'tools','.build');
/* NIGHT-7: kind 'deploy' = built exactly as Vercel's production build (VERCEL_ENV=production) */
function build(app, kind){ const dir=path.join(BUILD_DIR,`${app}-${kind}`), a=['tools/build.mjs','--out',dir]; if(kind==='preview') a.push('--probes');
  const r=spawnSync(process.execPath,a,{ cwd:ROOT, encoding:'utf8', env:{ ...process.env, HANDSONG_APP:app, HANDSONG_EDITION:kind==='release'?'release':'', VERCEL_ENV: kind==='deploy' ? 'production' : '' } }); out((r.stdout||'').trim()||(r.stderr||'').trim()); if(r.status!==0) throw new Error('build failed: '+app+' '+kind); return dir; }
const MIME={ '.html':'text/html; charset=utf-8', '.js':'text/javascript; charset=utf-8', '.mjs':'text/javascript; charset=utf-8', '.json':'application/json; charset=utf-8', '.css':'text/css; charset=utf-8',
  '.png':'image/png', '.woff2':'font/woff2', '.mp3':'audio/mpeg', '.wasm':'application/wasm' };   // CORE-22: MediaPipe's binary from our origin (streaming compile needs its type; Vercel sends it)
/* the server logs every request: a worklet's fetch is invisible to Playwright's own events. breakName = a file it refuses (the CONTROL) */
function serve(dir, prefix, log, breakName){
  const srv=http.createServer(async (q,r)=>{ const P=new URL(q.url,'http://x').pathname, no=()=>{ log.push([P,404]); r.writeHead(404); r.end(); };
    try{ let p=decodeURIComponent(P);
    if(!p.startsWith(prefix) || (breakName && p.endsWith('/'+breakName))) return no(); p=p.slice(prefix.length-1); if(p.endsWith('/')) p+='index.html';
    const f=path.join(dir,p); if(!f.startsWith(dir)){ r.writeHead(403); r.end(); return; }
    /* SPACE-31: the repo tree's stand trusts the test key here (a built tree has it written in) */
    const b=LICKEY_PATH.test(p) ? Buffer.from(testKeyJs()) : await readFile(f); log.push([P,200]); r.writeHead(200,{ 'content-type':MIME[path.extname(f).toLowerCase()]||'application/octet-stream', 'cache-control':'no-store' }); r.end(b); }
    catch(e){ no(); } });
  return new Promise(res=>srv.listen(0,'127.0.0.1',()=>res(srv)));
}
async function cdnCache(ctx){   // the runner's cached MediaPipe files: a smoke test measures paths, not the network
  await mkdir(CDN_DIR,{ recursive:true }); const keyOf=u=>Buffer.from(u).toString('base64url').slice(-120);
  await ctx.route(/^https:\/\/(cdn\.jsdelivr\.net\/npm\/@mediapipe|storage\.googleapis\.com\/mediapipe-models)\//, async route=>{
    const u=route.request().url(), f=path.join(CDN_DIR,keyOf(u));
    try{ const meta=JSON.parse(await readFile(f+'.json','utf8')); return route.fulfill({ status:200, headers:meta.headers, body:await readFile(f) }); }catch(e){}
    const r=await route.fetch({ timeout:0 }), body=await r.body(), h=r.headers(), headers={ 'content-type':h['content-type']||'application/octet-stream', 'access-control-allow-origin':'*' };
    if(r.status()===200){ await writeFile(f,body); await writeFile(f+'.json',JSON.stringify({ url:u, headers })); }
    return route.fulfill({ status:r.status(), headers, body }); });
}
const ALLOWED_404=/\/_vercel\/insights\/script\.js$|\/api\/control$/;   // SPACE-33: the stand asks the Space project's own function for phone commands (absent on this server, like the counter)
const HOSTS=[];   // CORE-22: our own origin only (MediaPipe's files are served from it)
async function run(app, dir, prefix, breakWorklet=false, measureOn=true, query=''){   // NIGHT-7b: query '?release' — the players' edition on the repo's own page
  const label=`${app}${dir===ROOT?'':' (built)'} at ${prefix}${query}`, bad=[], miss=s=>bad.push(s), served=[], srv=await serve(dir,prefix,served,breakWorklet?'ks-worklet.js':null), origin=`http://127.0.0.1:${srv.address().port}`;
  const browser=await chromium.launch({ channel:'chrome', headless:true, args:['--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream','--autoplay-policy=no-user-gesture-required','--disable-background-timer-throttling','--disable-renderer-backgrounding'] });
  const seen=[], talk=[], open=new Set(); let pageRef=null;
  try{
    const ctx=await browser.newContext({ viewport:{ width:1280, height:800 } }); await ctx.grantPermissions(['camera','microphone'],{ origin }); await cdnCache(ctx);
    if(app==='space') await ctx.addInitScript(...spaceTicketInit());   // SPACE-31: a ticket signed by the test key
    await ctx.addInitScript(()=>{ window.__csp=[]; document.addEventListener('securitypolicyviolation', e=>window.__csp.push(e.effectiveDirective+' '+e.blockedURI)); });
    ctx.on('response', q=>{ const u=q.url(), st=q.status(); if(/^(data|blob):/.test(u)) return; seen.push([u,st]);
      if(st>=400 && !ALLOWED_404.test(u.split('?')[0])) miss(`HTTP ${st} ${u.replace(origin,'')}`);
      if(!u.startsWith(origin) && !HOSTS.some(h=>u.startsWith(h))) miss('unlisted host: '+u); });
    ctx.on('requestfailed', q=>{ const u=q.url(); if(!/^(data|blob):/.test(u) && !ALLOWED_404.test(u.split('?')[0])) miss(`request failed ${u.replace(origin,'')} (${q.failure()&&q.failure().errorText})`); });
    const page=await ctx.newPage(); pageRef=page;
    page.on('request', q=>open.add(q)); page.on('requestfinished', q=>open.delete(q)); page.on('requestfailed', q=>open.delete(q));   // NIGHT-3: what is still pending when a page stalls
    page.on('pageerror', e=>miss('page error: '+(e&&e.message||e)));
    page.on('console', m=>{ talk.push(m.type()+': '+m.text().slice(0,160)); if(talk.length>12) talk.shift(); });   // NIGHT-3: told when a page stalls
    page.on('console', m=>{ if(m.type()!=='error') return; const t=m.text(), at=(m.location()||{}).url||''; if(/Failed to load resource/.test(t) && (ALLOWED_404.test(at.split('?')[0])||/\b40\d\b/.test(t))) return; /* a status is judged above */ miss('console error: '+t.slice(0,200)); });
    await page.goto(origin+prefix+(dir===ROOT ? PAGES[app] : '')+query);
    await page.waitForSelector(BEGIN[app], { state:'visible', timeout:60e3 });
    await page.waitForTimeout(800);
    await page.click(BEGIN[app], { force:app==='space' });   // SPACE-21: Space's start card drifts slowly (burn-in care) — never «stable» to a robot's eye
    await page.waitForFunction(()=>{ const s=document.getElementById('start'); return s && !s.classList.contains('on'); }, null, { timeout:180e3 });
    const urlOf=n=>{ const r=seen.find(([u])=>u.startsWith(origin)&&u.split('?')[0].endsWith('/'+n)); return r&&r[0]; };
    for(const w of ['ks-worklet.js','frz-worklet.js','dyn-worklet.js']){ const r=served.find(([u])=>u.endsWith('/'+w)); if(!r||r[1]!==200) miss(`worklet ${w}: ${r?'HTTP '+r[1]:'never requested'}`); }
    if(!seen.some(([u,st])=>/hand_landmarker\.task/.test(u)&&st===200)) miss('the hand model was not loaded');
    if(!seen.some(([u,st])=>/vision_wasm.*\.wasm/.test(u)&&st===200)) miss('the hand model WASM was not loaded');
    const busUrl=urlOf('bus.js'), audioUrl=urlOf('audio.js'), lightBoot=urlOf(app+'/boot.js');
    if(app==='light' || app==='jam'){   // LIGHT-3: Light's own loop (no shared bus): a detected frame shown as the picture, the canvas drawn, the audio running
      if(!lightBoot||!audioUrl) miss(app+'/boot.js or audio.js not seen');
      else{ const fr=await page.evaluate(async ([b,a])=>{ const B=await import(b), A=await import(a), t0=performance.now();
          while(performance.now()-t0<60e3){ const d=B.lightBootDbg(); if(d.frames>0 && d.picture) break; await new Promise(r=>setTimeout(r,100)); }
          await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
          const c=document.getElementById('canvas'), g=c.getContext('2d'), d=g.getImageData(0,0,c.width,c.height).data; let lit=0; for(let i=0;i<d.length;i+=4000) if(d[i]||d[i+1]||d[i+2]||d[i+3]) lit++;
          const D=B.lightBootDbg(); return { detected:D.frames>0 && D.picture, lit, ac:A.AC&&A.AC.state, csp:window.__csp.slice() }; }, [lightBoot,audioUrl]);
        if(!fr.detected) miss('no camera frame was detected and shown in 60 s');
        if(fr.ac!=='running') miss('audio is '+fr.ac);
        if(fr.csp.length) miss('CSP violation: '+fr.csp.slice(0,3).join('; '));
        if(!fr.lit) miss('the first frame drew nothing on the canvas'); }
      if(seen.some(([u])=>/\/core\/legacy-ui\/|\/core\/recorder\.js/.test(u) || new RegExp('/apps/('+Object.keys(PAGES).filter(a=>a!==app).join('|')+')/').test(u))) miss(app+' requested the shared legacy UI, the recorder or another app\'s file');   // JAM-1: any other app
    }
    else if(!busUrl||!audioUrl) miss('bus.js or audio.js not seen');
    else{ const fr=await page.evaluate(async ([b,a])=>{ const B=(await import(b)).BUS, A=await import(a); const t0=performance.now();
        while(performance.now()-t0<60e3){ if(BUS_OK(B)) break; await new Promise(r=>setTimeout(r,100)); }
        function BUS_OK(x){ const p=x.get('picture'); return p && typeof ImageBitmap!=='undefined' && p instanceof ImageBitmap; }
        await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
        const c=document.getElementById('canvas'), g=c.getContext('2d'), d=g.getImageData(0,0,c.width,c.height).data; let lit=0; for(let i=0;i<d.length;i+=4000) if(d[i]||d[i+1]||d[i+2]||d[i+3]) lit++;
        return { detected:BUS_OK(B), lit, ac:A.AC&&A.AC.state, csp:window.__csp.slice(), scene:!!document.getElementById('scene') }; }, [busUrl,audioUrl]);
      if(!fr.detected) miss('no camera frame was detected in 60 s');
      if(fr.ac!=='running') miss('audio is '+fr.ac);
      if(fr.csp.length) miss('CSP violation: '+fr.csp.slice(0,3).join('; '));
      if(app==='full' && !fr.lit) miss('the first frame drew nothing on the canvas');
      if(nightLike(app) && !fr.scene && !fr.lit) miss('neither the room nor the canvas drew anything'); }
    if(app==='full'){ if(seen.some(([u])=>/three\.min\.js|\.woff2|\/apps\/night\//.test(u))) miss('Full requested the forest library, its fonts or a Night file'); }
    if(nightLike(app)){ await page.waitForTimeout(1500);
      const f=await page.evaluate(async ()=>{ await document.fonts.ready; return [...document.fonts].filter(x=>x.status==='loaded').map(x=>x.family.replace(/"/g,'')); });
      { const want=app==='space' ? 'Space Inter' : 'Andika'; if(!f.includes(want)) miss(`the ${want} font did not load: `+f.join(',')); }   // SPACE-18: Space's own face
      if(!seen.some(([u,st])=>/three\.min\.js/.test(u)&&st===200)) miss('the forest library did not load');
      const hid=await page.evaluate(()=>document.getElementById('nightMeasure').hidden); if(hid===measureOn) miss(`«Measure this device» is ${hid?'hidden':'shown'}, expected ${measureOn?'shown':'hidden'}`);
      /* NIGHT-7: a players' build shows no development item anywhere in settings (each .night-dev hidden; no visible text that says so) and keeps the picture choice */
      if(!measureOn){ const r=await page.evaluate(()=>{ const dev=new Set(), words=new Set(); let qual=false;
          /* DESIGN-1: the settings in tabs — every tab looked at in turn (a development item in any of them is caught), the picture choice shown in one.
             SPACE-18 step 4: Space's settings live in the operator's panel (#spaceOps, its own tabs); the inherited card is looked at too */
          for(const [id, sel] of [['nightInfo', '#nightSetTabs [role=tab]'], ['spaceOps', '#spaceOpsTabs [role=tab]']]){ const card=document.getElementById(id); if(!card) continue;
            const shown=el=>{ for(let e=el;e && e!==card.parentElement;e=e.parentElement){ if(e.hidden && e!==card) return false; } return true; };
            const tabs=[...card.querySelectorAll(sel)];
            for(const t of tabs.length ? tabs : [null]){ if(t) t.click();
              for(const e of card.querySelectorAll('.night-dev')) if(shown(e)) dev.add(e.id);
              for(const e of card.querySelectorAll('*')) if(!e.children.length && /development|разработк/i.test(e.textContent) && shown(e)) words.add(e.id||e.textContent.slice(0,40));
              const q=document.getElementById('nightQualSeg'); if(q && card.contains(q) && shown(q)) qual=true; }
            if(tabs.length) tabs[0].click(); }
          return { dev:[...dev], words:[...words], qual }; });
        if(r.dev.length) miss('development items shown to players: '+r.dev.join(', ')); if(r.words.length) miss('development words shown to players: '+r.words.join(' | ')); if(!r.qual) miss('the picture choice is missing'); } }
  }catch(e){ miss('error: '+(e&&e.message||e)); const card=pageRef ? await pageRef.evaluate(()=>{ const s=document.getElementById('start'); return s ? (s.className+' · '+(s.innerText||'').replace(/\s+/g,' ').slice(0,160)) : 'no #start'; }).catch(x=>'unreadable: '+x.message) : '';
    out(`    [stalled] last served: ${served.slice(-6).map(([u,st])=>u+' '+st).join(' · ')}
    [stalled] pending: ${[...open].map(q=>q.url().replace(origin,'').slice(0,120)).join(' · ')||'none'}
    [stalled] start card: ${card}
    [stalled] console: ${talk.join(' | ')}`); }
  finally{ await browser.close().catch(()=>{}); srv.close(); }
  for(const [u,st] of served) if(st>=400 && !ALLOWED_404.test(u) && !bad.some(x=>x.includes(u))) miss(`HTTP ${st} ${u}`);   // what Playwright's events do not see
  out(`[smoke] ${label}: ${bad.length?'NOT A PASS — '+bad.length+' problem(s), '+seen.length+' responses':'PASS — '+seen.length+' responses'}`);
  for(const b of bad.slice(0,8)) out('    '+b);
  return bad;
}
let fails=0;
/* CORE-1 CP1: the guided measuring page, which must load with no console: model and fake camera up, one real step (no hand: it must ask to repeat), a scripted run to the report, the copy.
   A production tree must not hold it. breakName = a file refused (the CONTROL). */
const STATS='tools/probes/core/handstats.html';
async function statsPage(label, dir, breakName=null){ const served=[], bad=[], srv=await serve(dir,'/',served,breakName), origin=`http://127.0.0.1:${srv.address().port}`;
  const browser=await chromium.launch({ channel:'chrome', headless:true, args:['--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream'] });
  try{ const ctx=await browser.newContext({ viewport:{ width:390, height:800 } }); await ctx.grantPermissions(['camera','clipboard-read','clipboard-write'],{ origin }); await cdnCache(ctx);
    await ctx.addInitScript(()=>{ window.__csp=[]; document.addEventListener('securitypolicyviolation', e=>window.__csp.push(e.effectiveDirective+' '+e.blockedURI)); });
    const page=await ctx.newPage(); page.on('pageerror', e=>bad.push('page error: '+(e&&e.message||e)));
    page.on('console', m=>{ if(m.type()==='error') bad.push('console error: '+m.text().slice(0,160)); });
    await page.goto(origin+'/'+STATS); await page.click('#go');
    await page.waitForFunction(()=>window.__handstats.loaded() && window.__handstats.phase()==='step:near', null, { timeout:180e3 });
    await page.click('#go'); await page.waitForFunction(()=>document.getElementById('note').textContent.length>0, null, { timeout:30e3 });
    if((await page.evaluate(()=>window.__handstats.phase()))!=='step:near') bad.push('a step with no hand was accepted');
    const r=await page.evaluate(()=>{ const still=z=>Array.from({ length:151 },(_,i)=>({ t:i*1000/30, hand:{ size:z+(i%2?0.002:-0.002), wx:0.5, wy:0.5, pinch:1, out:false } }));
      const rep=window.__handstats.fill({ near:still(0.2), far:still(0.125), pinch:still(0.15), open:still(0.16), move:still(0.16) });
      return { format:rep.format, gain:rep.derived.gain, text:document.getElementById('out').value, phase:window.__handstats.phase(), csp:window.__csp.slice() }; });
    if(r.format!=='handsong/handstats' || !(r.gain>2) || r.phase!=='done' || JSON.parse(r.text).format!==r.format) bad.push('the report is wrong: '+JSON.stringify(r).slice(0,160));
    if(r.csp.length) bad.push('CSP violation: '+r.csp.slice(0,3).join('; '));
    await page.click('#go');
    /* NIGHT-13b: the clipboard read in the page and compared here, polled with a time limit (an async waitForFunction predicate is truthy at once:
       Playwright does not await it — this check could never fail); CONTROL: another text is never «held» */
    const clipHolds=async (t, ms)=>{ const t0=Date.now(); while(Date.now()-t0<ms){ const got=await page.evaluate(()=>navigator.clipboard.readText().catch(()=>null)); if(got===t) return true; await page.waitForTimeout(200); } return false; };
    if(!await clipHolds(r.text, 10e3)) bad.push('the clipboard does not hold the report');
    else if(await clipHolds(r.text+' (CONTROL)', 1500)) bad.push('CONTROL: another text reads as held — the clipboard check cannot fail');
    if(!served.some(([u,st])=>/handstats\.js$/.test(u)&&st===200)) bad.push('the page script was not served');
  }catch(e){ bad.push('error: '+(e&&e.message||e)); } finally{ await browser.close().catch(()=>{}); srv.close(); }
  out(`[smoke] measuring page, ${label}: ${bad.length?'NOT A PASS — '+bad.slice(0,5).join(' · '):'PASS'}`); return bad; }
async function statsAbsent(dir){ const served=[], srv=await serve(dir,'/',served,null), origin=`http://127.0.0.1:${srv.address().port}`; let st=0; try{ st=(await fetch(origin+'/'+STATS)).status; }catch(e){} srv.close(); const ok=st===404; out(`[smoke] measuring page on production: ${ok?'PASS — absent':'NOT A PASS — HTTP '+st}`); return ok?0:1; }
/* CORE-1: the development calibration panel: ?probe&calpanel shows it where probes are carried, ?probe alone doesn't, production never */
async function panelGate(label, dir, addr, want, breakName=null){ const served=[], bad=[], srv=await serve(dir,'/',served,breakName), origin=`http://127.0.0.1:${srv.address().port}`, browser=await chromium.launch({ channel:'chrome', headless:true });
  try{ const ctx=await browser.newContext({ viewport:{ width:390, height:800 } }); await cdnCache(ctx); const page=await ctx.newPage(); page.on('pageerror', e=>bad.push('page error: '+(e&&e.message||e)));
    await page.goto(origin+addr+'?probe&calpanel');
    if(want){ await page.waitForSelector('#calPill',{ timeout:90e3 }).catch(()=>bad.push('the panel did not appear'));
      if(!bad.length){ await page.click('#calPill'); await page.click('#calPanel button:has-text("1.4×") >> nth=0'); const r=await page.evaluate(()=>({ say:document.getElementById('calSay').textContent, on:document.querySelectorAll('#calPanel button.on').length, key:Object.keys(localStorage).filter(k=>k.startsWith('handsong.handCal.')) }));
        if(!/Play/.test(r.say)) bad.push('before Play it should ask for Play: '+r.say); if(r.on<2) bad.push('the slider stops show no choice'); if(r.key.length!==1 || !/\.dev-(full|night)$/.test(r.key[0])) bad.push('the panel stored under '+r.key.join()); if(/thumb|label/i.test(await page.evaluate(k=>localStorage.getItem(k),r.key[0]))) bad.push('the record holds more than numbers'); }
      await page.goto(origin+addr+'?probe'); await page.waitForFunction(()=>window.P,null,{ timeout:90e3 }).catch(()=>bad.push('window.P did not appear')); await page.waitForTimeout(500); if(await page.$('#calPill')) bad.push('?probe alone shows the panel'); }
    else { await page.waitForSelector('#startBtn',{ state:'attached', timeout:60e3 }).catch(()=>{}); await page.waitForTimeout(3000); if(await page.$('#calPill')) bad.push('the panel exists on production'); if(served.some(([u])=>/calpanel/.test(u))) bad.push('production served the panel'); }
  }catch(e){ bad.push('error: '+(e&&e.message||e)); } finally{ await browser.close().catch(()=>{}); srv.close(); }
  out(`[smoke] calibration panel, ${label}: ${bad.length?'NOT A PASS — '+bad.slice(0,4).join(' · '):'PASS'}`); return bad; }
/* NIGHT-1: the headroom page: ?probe&headroom runs its short plan to a report on the fake camera; ?probe alone doesn't show it; production doesn't hold it. breakName = a file refused (the CONTROL) */
const ROOM='tools/probes/night/headroom.js';
async function roomPage(label, dir, addr, breakName=null){ const served=[], bad=[], srv=await serve(dir,'/',served,breakName), origin=`http://127.0.0.1:${srv.address().port}`;
  const browser=await chromium.launch({ channel:'chrome', headless:true, args:['--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream','--autoplay-policy=no-user-gesture-required'] });
  try{ const ctx=await browser.newContext({ viewport:{ width:390, height:800 } }); await ctx.grantPermissions(['camera','clipboard-read','clipboard-write'],{ origin }); await cdnCache(ctx);
    await ctx.addInitScript(()=>{ window.__csp=[]; document.addEventListener('securitypolicyviolation', e=>window.__csp.push(e.effectiveDirective+' '+e.blockedURI)); });
    const page=await ctx.newPage(); page.on('pageerror', e=>bad.push('page error: '+(e&&e.message||e)));
    await page.goto(origin+addr+'?probe&headroom'); await page.waitForSelector('#hrPanel',{ timeout:90e3 });
    await page.evaluate(()=>window.__headroom.smoke(true)); await page.click('#hrGo');
    await page.waitForFunction(()=>['done','failed'].includes(window.__headroom.phase()), null, { timeout:360e3 });
    const r=await page.evaluate(()=>({ phase:window.__headroom.phase(), text:document.getElementById('hrOut').value, csp:window.__csp.slice() }));
    if(r.phase!=='done') bad.push('it failed: '+r.text.slice(0,300));
    else { const j=JSON.parse(r.text); if(j.format!=='handsong/headroom' || !j.offline.passages['solo.singing-bowl'].stress.us || j.realtime.runs.length!==3 || !j.meta.rate) bad.push('the report is wrong: '+r.text.slice(0,200)); }
    if(r.csp.length) bad.push('CSP violation: '+r.csp.slice(0,3).join('; '));
    await page.goto(origin+addr+'?probe'); await page.waitForFunction(()=>window.P,null,{ timeout:90e3 }).catch(()=>bad.push('window.P did not appear')); await page.waitForTimeout(500); if(await page.$('#hrPanel')) bad.push('?probe alone shows the page');
  }catch(e){ bad.push('error: '+(e&&e.message||e)); } finally{ await browser.close().catch(()=>{}); srv.close(); }
  out(`[smoke] headroom page, ${label}: ${bad.length?'NOT A PASS — '+bad.slice(0,4).join(' · '):'PASS'}`); return bad; }
/* NIGHT-1 stage 3: the quiet-floor switch: ?probe&tails=on shows the pill on, =off off; it flips; ?probe alone shows none */
async function tailPill(label, dir, addr){ const served=[], bad=[], srv=await serve(dir,'/',served,null), origin=`http://127.0.0.1:${srv.address().port}`, browser=await chromium.launch({ channel:'chrome', headless:true });
  try{ const ctx=await browser.newContext(); await cdnCache(ctx); const page=await ctx.newPage(); page.on('pageerror', e=>bad.push('page error: '+(e&&e.message||e)));
    await page.goto(origin+addr+'?probe&tails=on'); await page.waitForSelector('#tailPill',{ timeout:90e3 }); if(!/ON/.test(await page.textContent('#tailPill'))) bad.push('=on did not read on'); await page.click('#tailPill'); if(!/OFF/.test(await page.textContent('#tailPill'))) bad.push('the pill did not flip');
    await page.goto(origin+addr+'?probe&tails=off'); await page.waitForSelector('#tailPill',{ timeout:90e3 }); if(!/OFF/.test(await page.textContent('#tailPill'))) bad.push('=off did not read off');
    await page.goto(origin+addr+'?probe'); await page.waitForFunction(()=>window.P,null,{ timeout:90e3 }).catch(()=>bad.push('window.P did not appear')); await page.waitForTimeout(500); if(await page.$('#tailPill')) bad.push('?probe alone shows the pill');
  }catch(e){ bad.push('error: '+(e&&e.message||e)); } finally{ await browser.close().catch(()=>{}); srv.close(); }
  out(`[smoke] quiet-floor switch, ${label}: ${bad.length?'NOT A PASS — '+bad.slice(0,4).join(' · '):'PASS'}`); return bad; }
/* NIGHT-4: the music bed's A/B pills: ?probe&bed=v1 reads v1 and flips to v2; ?probe&bed shows the voices pill and flips it; the bed's worklet
   file is served from its path (the build carries it); ?probe alone shows no pill */
async function bedPill(label, dir, addr){ const served=[], bad=[], srv=await serve(dir,'/',served,null), origin=`http://127.0.0.1:${srv.address().port}`, browser=await chromium.launch({ channel:'chrome', headless:true });
  try{ const ctx=await browser.newContext(); await cdnCache(ctx); const page=await ctx.newPage(); page.on('pageerror', e=>bad.push('page error: '+(e&&e.message||e)));
    await page.goto(origin+addr+'?probe&bed=v1'); await page.waitForSelector('#bedEnginePill',{ timeout:90e3 }); if(!/v1/.test(await page.textContent('#bedEnginePill'))) bad.push('=v1 did not read v1');
    await page.click('#bedEnginePill'); if(!/Bed: v2/.test(await page.textContent('#bedEnginePill'))) bad.push('the bed pill did not flip to v2');
    const v0=await page.textContent('#bedVoicesPill'); await page.click('#bedVoicesPill'); if(v0===await page.textContent('#bedVoicesPill')) bad.push('the voices pill did not flip');
    const st=await page.evaluate(async ()=>(await fetch(window.__bedSwitch.worklet)).status).catch(()=>0); if(st!==200) bad.push('the bed worklet is not served (HTTP '+st+')');
    await page.goto(origin+addr+'?probe'); await page.waitForFunction(()=>window.P,null,{ timeout:90e3 }).catch(()=>bad.push('window.P did not appear')); await page.waitForTimeout(500); if(await page.$('#bedPills')) bad.push('?probe alone shows the bed pills');
  }catch(e){ bad.push('error: '+(e&&e.message||e)); } finally{ await browser.close().catch(()=>{}); srv.close(); }
  out(`[smoke] music bed switch, ${label}: ${bad.length?'NOT A PASS — '+bad.slice(0,4).join(' · '):'PASS'}`); return bad; }
async function roomAbsent(dir){ const served=[], srv=await serve(dir,'/',served,null), origin=`http://127.0.0.1:${srv.address().port}`; let st=0; try{ st=(await fetch(origin+'/'+ROOM)).status; }catch(e){} srv.close(); const ok=st===404; out(`[smoke] headroom page on production: ${ok?'PASS — absent':'NOT A PASS — HTTP '+st}`); return ok?0:1; }
/* ?probe on a built tree: window.P on a preview, nothing at all on production */
async function probeGate(app, dir, want){ const served=[], srv=await serve(dir,'/',served,null), origin=`http://127.0.0.1:${srv.address().port}`, browser=await chromium.launch({ channel:'chrome', headless:true }); const bad=[];
  try{ const ctx=await browser.newContext(); await cdnCache(ctx); const page=await ctx.newPage(); await page.goto(origin+'/?probe');
    if(want){ await page.waitForFunction(()=>window.P && typeof window.P.all==='function', null, { timeout:60e3 }).catch(()=>bad.push('window.P did not appear')); }
    else { await page.waitForSelector(BEGIN[app], { state:'attached', timeout:60e3 }); await page.waitForTimeout(3000); if(await page.evaluate(()=>!!window.P)) bad.push('window.P exists on production'); if(served.some(([u])=>u.startsWith('/tools/'))) bad.push('production requested a tool: '+served.find(([u])=>u.startsWith('/tools/'))[0]); if(await page.evaluate(()=>!!document.querySelector('link[rel="handsong-probes"]'))) bad.push('production keeps the probes tag'); }
    for(const [u,st] of served) if(st>=400 && !ALLOWED_404.test(u)) bad.push(`HTTP ${st} ${u}`);
  }catch(e){ bad.push('error: '+(e&&e.message||e)); } finally{ await browser.close().catch(()=>{}); srv.close(); }
  out(`[smoke] ?probe on ${app} ${want?'preview':'production'}: ${bad.length?'NOT A PASS — '+bad.join(' · '):'PASS — '+(want?'window.P ready':'nothing loaded')}`); return bad.length; }
/* the repository root leads to the Full app */
async function redirectCheck(){ const served=[], srv=await serve(ROOT,'/',served,null), origin=`http://127.0.0.1:${srv.address().port}`, browser=await chromium.launch({ channel:'chrome', headless:true }); let ok=false;
  try{ const ctx=await browser.newContext(); await cdnCache(ctx); const page=await ctx.newPage(); await page.goto(origin+'/'); await page.waitForURL(/\/apps\/full\/$/,{ timeout:20e3 }); ok=await page.waitForSelector('#startBtn',{ state:'attached', timeout:60e3 }).then(()=>true); }catch(e){ out('    '+(e&&e.message||e)); }
  finally{ await browser.close().catch(()=>{}); srv.close(); } out(`[smoke] root redirect: ${ok?'PASS — / leads to apps/full/':'NOT A PASS'}`); return ok?0:1; }
/* NIGHT-14 — THE PRECACHE on the players' tree (Vercel's production build). One server whose folder can be switched (A = the build; B = A with one
   file changed and its list re-hashed: a new version; C = B with that file's bytes no longer matching its hash: a deploy caught half-way), one browser:
   (1) the first visit fills the cache: one cache of this app, every listed file in it, NOTHING outside the list (CONTROL: an entry put in by hand is
       seen), the list holds no tool and no development room, and every own-origin file the start fetched is listed (the list covers the start);
   (2) a second visit OFFLINE starts: Begin works and a camera frame is detected, no listed file asked of the network (CONTROL: the same visit offline
       without the precache must fail);
   (3) version C: its install fails and the running version stays (never a mix); (4) version B: installed beside the running one, which still gets its
       own files (no mix); the quiet line says so; a tap reloads into B: the old cache gone, every listed file present with B's hash, and the update
       fetched only the changed file. Every wait has an upper limit and fails when it is reached.
   NIGHT-14b: (0) before (1), a first visit cut short (the model refused): the install fails, nothing takes over, the files it stored are kept — and
   (1)'s install resumes without downloading them again (each entry's download time unchanged); (1) waits for the top-up (the later files); (5) the
   exact CONTROL of (2): version B's worker without its navigation branch takes over — the offline visit must fail.
   NIGHT-14c: (6) after (2), Detailed chosen with its pictures not in the cache, offline: the room drawn at Standard, the choice kept (the settings say
   Detailed), every picture there; online, the top-up brings them in → Detailed with every picture. CONTROL: the hold off → pictures missing. */
/* the frame counter imports vision.js only once Night's boot is done: an import at document start would load the module graph out of Night's order
   (scalepick.js first; core/scales.js has a top-level await) — it stalled the page's start */
const FRAMES_COUNTER=()=>{ (async ()=>{ for(let i=0;i<2400;i++){ try{ if(!(window.__nightBoot && window.__nightBoot.state().done)) throw 0; const V=await import('/core/vision.js'); if(V.pumpStats().processed>0){ window.__frames=V.pumpStats().processed; return; } }catch(e){} await new Promise(r=>setTimeout(r,100)); } })(); };
/* LIGHT-10 — LIGHT OFFLINE on its production tree: (1) the worker is NOT registered before Play (the founder: loaded in the background once playing —
   the first load never slowed); after Play the precache fills and takes control: one cache of this app, every listed file in it with its hash, nothing
   outside the list, every own file the start fetched listed; (2) a second visit OFFLINE: Play works and a camera frame is shown, no listed file asked
   of the network. CONTROL: the same offline visit without the worker must fail. Every wait has an upper limit and fails when it is reached. */
async function lightPrecacheRow(dir, app='light'){   // JAM-1: Jam's tree too (its own cache name)
  const bad=[], notes=[], miss=s=>bad.push(s), L=readPrecache(dir), PRE='handsong-'+app+'-precache-';
  if(!L){ out('[smoke] Light offline: NOT A PASS — the build wrote no precache list'); return 1; }
  const listed=new Set(L.files.map(f=>f[0])); if(L.files.some(f=>/^tools\//.test(f[0]))) miss('the list holds a tool');
  const srv=http.createServer(async (q,r)=>{ let p=decodeURIComponent(new URL(q.url,'http://x').pathname); if(p.endsWith('/')) p+='index.html';
    try{ const b=await readFile(path.join(dir,p)); r.writeHead(200,{ 'content-type':MIME[path.extname(p).toLowerCase()]||'application/octet-stream', 'cache-control':'no-store' }); r.end(b); }catch(e){ r.writeHead(404); r.end(); } });
  await new Promise(res=>srv.listen(0,'127.0.0.1',res)); const origin=`http://127.0.0.1:${srv.address().port}`;
  const browser=await chromium.launch({ channel:'chrome', headless:true, args:['--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream','--autoplay-policy=no-user-gesture-required','--disable-background-timer-throttling','--disable-renderer-backgrounding'] });
  const until=async (p, fn, arg, ms, what)=>{ const t0=Date.now(); while(Date.now()-t0<ms){ if(await p.evaluate(fn, arg).catch(()=>false)) return true; await new Promise(r=>setTimeout(r,250)); } miss(`${what}: not within ${ms/1000} s`); return false; };
  const play=async (p, what)=>{ await p.waitForSelector('#startBtn',{ state:'visible', timeout:60e3 }); await p.waitForTimeout(500); await p.click('#startBtn');
    return until(p, async a=>{ const B=await import('/apps/'+a+'/boot.js'); const d=B.lightBootDbg(); return d.frames>0 && d.picture; }, app, 120e3, what+': a camera frame shown'); };
  try{
    const ctx=await browser.newContext({ viewport:{ width:1280, height:800 } }); await ctx.grantPermissions(['camera','microphone'],{ origin });
    const seen=new Set(); ctx.on('request', q=>{ const u=new URL(q.url()); if(u.origin===origin) seen.add(decodeURIComponent(u.pathname.slice(1))||'index.html'); });
    let p=await ctx.newPage(); await p.goto(origin+'/'); await p.waitForSelector('#startBtn',{ state:'visible', timeout:60e3 }); await p.waitForTimeout(2500);
    if(await p.evaluate(async ()=>!!(await navigator.serviceWorker.getRegistration()))) miss('the worker was registered before Play'); else notes.push('before Play: no worker registered');
    if(await play(p,'first visit')){
      const n=L.files.filter(f=>f[3]!=='nosimd').length;
      const ok=await until(p, async ([pre, v, n])=>{ const k=(await caches.keys()).find(x=>x===pre+v); return !!navigator.serviceWorker.controller && !!k && (await (await caches.open(k)).keys()).length>=n; }, [PRE, L.version, n], 180e3, 'first visit: the precache filled (with the top-up) and in control');
      if(ok){ const k=await p.evaluate(async ({ files, pre })=>{ const names=await caches.keys(), mine=names.filter(x=>x.startsWith(pre)), out={ names, extra:[], missing:[], wrong:[] }; if(mine.length!==1) return out;
          const c=await caches.open(mine[0]), keys=(await c.keys()).map(q=>new URL(q.url).pathname.slice(1)), want=new Map(files.map(f=>[f[0], f[1]]));
          out.extra=keys.filter(x=>!want.has(x)); out.missing=files.filter(f=>f[3]!=='nosimd' && !keys.includes(f[0])).map(f=>f[0]);
          for(const x of keys) if(want.has(x)){ const b=await (await c.match('/'+x)).arrayBuffer(), h=[...new Uint8Array(await crypto.subtle.digest('SHA-256', b))].map(v=>v.toString(16).padStart(2,'0')).join(''); if(h!==want.get(x)) out.wrong.push(x); }
          return out; }, { files:L.files, pre:PRE });
        if(k.names.length!==1) miss('caches after the first visit: '+k.names.join(', '));
        if(k.extra.length) miss('cached outside the list: '+k.extra.slice(0,5).join(', ')); if(k.missing.length) miss('listed but not cached: '+k.missing.slice(0,5).join(', ')); if(k.wrong.length) miss('cached with another hash: '+k.wrong.slice(0,5).join(', '));
        const uncovered=[...seen].filter(x=>!listed.has(x) && !/^(_vercel\/|sw\.js$|favicon\.ico$|api\/)/.test(x) && !/vision_wasm_nosimd/.test(x));   /* SPACE-33: api/ = a function call, never a file */ if(uncovered.length) miss('the start fetched files the list does not hold: '+uncovered.slice(0,6).join(', '));
        notes.push(`first visit: ${L.files.length} listed (version ${L.version}), every wanted file cached with its hash, nothing outside, the start's ${seen.size} own files covered`); } }
    await p.close();
    await ctx.setOffline(true); const failedListed=[]; const onFail=q=>{ const u=new URL(q.url()); if(u.origin===origin && listed.has(decodeURIComponent(u.pathname.slice(1)))) failedListed.push(u.pathname); }; ctx.on('requestfailed', onFail);
    p=await ctx.newPage(); let off=false; try{ await p.goto(origin+'/?v=2'); off=await play(p,'offline second visit'); }catch(e){ miss('offline second visit: '+(e&&e.message||e).split('\n')[0]); }
    ctx.off('requestfailed', onFail); if(failedListed.length) miss('offline, listed files went to the network: '+failedListed.slice(0,5).join(', '));
    if(off) notes.push('offline second visit: Play works and a camera frame is shown, no network');
    { const c2=await browser.newContext({ serviceWorkers:'block' }); await c2.grantPermissions(['camera','microphone'],{ origin }); const q=await c2.newPage(); await q.goto(origin+'/').catch(()=>{}); await c2.setOffline(true);
      const loaded=await q.goto(origin+'/?v=3',{ timeout:20e3 }).then(()=>q.waitForSelector('#startBtn',{ state:'visible', timeout:10e3 })).then(()=>true, ()=>false); await c2.close();
      if(loaded) miss('CONTROL: offline without the worker the page still opened — the offline check cannot fail'); else notes.push('CONTROL: offline without the worker the page does not open'); }
  } finally { await browser.close(); srv.close(); }
  out(`[smoke] Light offline (LIGHT-10), the production tree: ${bad.length?'NOT A PASS — '+bad.length+' problem(s)':'PASS'}`); for(const n of notes) out('    '+n); for(const b of bad.slice(0,10)) out('    '+b);
  return bad.length ? 1 : 0;
}
/* SPACE-20 — SPACE OFFLINE (venue Wi-Fi is poor): Light's row on Space's deploy tree — after Start the precache fills (the rain's media on demand
   excepted) and takes control; a second visit OFFLINE starts and a camera frame is detected, no listed file asked of the network.
   CONTROL: the same offline visit without the worker must fail. */
async function spacePrecacheRow(dir){
  const bad=[], notes=[], miss=s=>bad.push(s), L=readPrecache(dir), PRE='handsong-space-precache-';
  if(!L){ out('[smoke] Space offline: NOT A PASS — the build wrote no precache list'); return 1; }
  const listed=new Set(L.files.map(f=>f[0])); if(L.files.some(f=>/^tools\//.test(f[0]))) miss('the list holds a tool');
  const srv=http.createServer(async (q,r)=>{ let p=decodeURIComponent(new URL(q.url,'http://x').pathname); if(p.endsWith('/')) p+='index.html';
    try{ const b=await readFile(path.join(dir,p)); r.writeHead(200,{ 'content-type':MIME[path.extname(p).toLowerCase()]||'application/octet-stream', 'cache-control':'no-store' }); r.end(b); }catch(e){ r.writeHead(404); r.end(); } });
  await new Promise(res=>srv.listen(0,'127.0.0.1',res)); const origin=`http://127.0.0.1:${srv.address().port}`;
  const browser=await chromium.launch({ channel:'chrome', headless:true, args:['--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream','--autoplay-policy=no-user-gesture-required','--disable-background-timer-throttling','--disable-renderer-backgrounding'] });
  const until=async (p, fn, arg, ms, what)=>{ const t0=Date.now(); while(Date.now()-t0<ms){ if(await p.evaluate(fn, arg).catch(()=>false)) return true; await new Promise(r=>setTimeout(r,250)); } miss(`${what}: not within ${ms/1000} s`); return false; };
  const play=async (p, what)=>{ await p.waitForSelector('#nightBegin',{ state:'visible', timeout:90e3 }); await p.waitForFunction(()=>!document.body.classList.contains('night-loading') && !document.body.classList.contains('space-preparing'), null, { timeout:90e3 }); await p.click('#nightBegin', { force:true });
    const got=await until(p, ()=>window.__frames>0, null, 120e3, what+': a camera frame detected');
    if(!got) notes.push(what+', no frame — the page then: '+JSON.stringify(await p.evaluate(()=>({ body:document.body.className, start:(document.getElementById('start')||{}).className, frames:window.__frames, url:location.pathname+location.search }) ).catch(e=>'unreadable: '+e.message)));
    return got; };
  try{
    const ctx=await browser.newContext({ viewport:{ width:1280, height:800 } }); await ctx.grantPermissions(['camera','microphone'],{ origin }); await ctx.addInitScript(FRAMES_COUNTER); await ctx.addInitScript(...spaceTicketInit());   // SPACE-31
    const seen=new Set(); ctx.on('request', q=>{ const u=new URL(q.url()); if(u.origin===origin && /^https?:$/.test(u.protocol)) seen.add(decodeURIComponent(u.pathname.slice(1))||'index.html'); });
    let p=await ctx.newPage(); await p.goto(origin+'/');
    if(await play(p,'first visit')){
      const n=L.files.filter(f=>f[3]!=='nosimd' && f[4]!==2).length;
      const ok=await until(p, async ([pre, v, n])=>{ const k=(await caches.keys()).find(x=>x===pre+v); return !!navigator.serviceWorker.controller && !!k && (await (await caches.open(k)).keys()).length>=n; }, [PRE, L.version, n], 180e3, 'first visit: the precache filled (with the top-up) and in control');
      if(ok){ const k=await p.evaluate(async ({ files, pre })=>{ const names=await caches.keys(), mine=names.filter(x=>x.startsWith(pre)), out={ names, extra:[], missing:[], wrong:[] }; if(mine.length!==1) return out;
          const c=await caches.open(mine[0]), keys=(await c.keys()).map(q=>new URL(q.url).pathname.slice(1)), want=new Map(files.map(f=>[f[0], f[1]]));
          out.extra=keys.filter(x=>!want.has(x)); out.missing=files.filter(f=>f[3]!=='nosimd' && f[4]!==2 && !keys.includes(f[0])).map(f=>f[0]);
          for(const x of keys) if(want.has(x)){ const b=await (await c.match('/'+x)).arrayBuffer(), h=[...new Uint8Array(await crypto.subtle.digest('SHA-256', b))].map(v=>v.toString(16).padStart(2,'0')).join(''); if(h!==want.get(x)) out.wrong.push(x); }
          return out; }, { files:L.files, pre:PRE });
        if(k.names.length!==1) miss('caches after the first visit: '+k.names.join(', '));
        if(k.extra.length) miss('cached outside the list: '+k.extra.slice(0,5).join(', ')); if(k.missing.length) miss('listed but not cached: '+k.missing.slice(0,5).join(', ')); if(k.wrong.length) miss('cached with another hash: '+k.wrong.slice(0,5).join(', '));
        const uncovered=[...seen].filter(x=>!listed.has(x) && !/^(_vercel\/|sw\.js$|favicon\.ico$|api\/)/.test(x) && !/vision_wasm_nosimd/.test(x));   /* SPACE-33: api/ = a function call, never a file */ if(uncovered.length) miss('the start fetched files the list does not hold: '+uncovered.slice(0,6).join(', '));
        notes.push(`first visit: ${L.files.length} listed (version ${L.version}), every wanted file cached with its hash, nothing outside, the start's ${seen.size} own files covered`); } }
    await p.close();
    await ctx.setOffline(true); const failedListed=[]; const onFail=q=>{ const u=new URL(q.url()); if(u.origin===origin && listed.has(decodeURIComponent(u.pathname.slice(1)))) failedListed.push(u.pathname); }; ctx.on('requestfailed', onFail);
    p=await ctx.newPage(); let off=false; try{ await p.goto(origin+'/?v=2'); off=await play(p,'offline second visit'); }catch(e){ miss('offline second visit: '+(e&&e.message||e).split('\n')[0]); }
    ctx.off('requestfailed', onFail); if(failedListed.length) miss('offline, listed files went to the network: '+failedListed.slice(0,5).join(', '));
    if(off) notes.push('offline second visit: Play works and a camera frame is shown, no network');
    { const c2=await browser.newContext({ serviceWorkers:'block' }); await c2.grantPermissions(['camera','microphone'],{ origin }); const q=await c2.newPage(); await q.goto(origin+'/').catch(()=>{}); await c2.setOffline(true);
      const loaded=await q.goto(origin+'/?v=3',{ timeout:20e3 }).then(()=>q.waitForSelector('#nightBegin',{ state:'visible', timeout:10e3 })).then(()=>true, ()=>false); await c2.close();
      if(loaded) miss('CONTROL: offline without the worker the page still opened — the offline check cannot fail'); else notes.push('CONTROL: offline without the worker the page does not open'); }
  } finally { await browser.close(); srv.close(); }
  out(`[smoke] Space offline (SPACE-20), the deploy tree: ${bad.length?'NOT A PASS — '+bad.length+' problem(s)':'PASS'}`); for(const n of notes) out('    '+n); for(const b of bad.slice(0,10)) out('    '+b);
  return bad.length ? 1 : 0;
}
async function precacheRows(dir){
  const bad=[], notes=[], miss=s=>bad.push(s), WORK=path.join(BUILD_DIR,'night-precache'), A=path.join(WORK,'A'), B=path.join(WORK,'B'), C=path.join(WORK,'C'), CHANGED='apps/night/texts.js';
  rmSync(WORK,{ recursive:true, force:true }); cpSync(dir,A,{ recursive:true }); cpSync(dir,B,{ recursive:true });
  appendFileSync(path.join(B,CHANGED),'\n/* NIGHT-14 smoke: the update row\'s new version */\n'); rehashPrecache(B);
  cpSync(B,C,{ recursive:true }); appendFileSync(path.join(C,CHANGED),'/* bytes the list does not know */\n');
  const LA=readPrecache(A), LB=readPrecache(B), listed=new Set(LA.files.map(f=>f[0]));
  if(LA.version===LB.version) miss('a changed file did not change the version');
  if(LA.files.some(f=>/^tools\//.test(f[0]))) miss('the list holds a tool');
  { const sm=LA.files.filter(f=>/^apps\/night\/rooms\/rain\/samples\//.test(f[0])); if(sm.length<2) miss('the list lacks the rain music recordings (rooms/rain/samples/: '+sm.length+')'); else notes.push(`the rain music's recordings listed: ${sm.length}`); }   // RELEASE-1: the lo-fi bed plays from them (a players' build without them: no rain music)
  /* cur.refuse: paths answered 503 (an install cut short); cur.sw: the worker script served instead of the folder's (the exact CONTROL) */
  const cur={ dir:A, refuse:null, sw:null }, log=[], served={ n:0, bytes:0 }, srv=http.createServer(async (q,r)=>{ let p=decodeURIComponent(new URL(q.url,'http://x').pathname); if(p.endsWith('/')) p+='index.html';
    if(cur.refuse && cur.refuse.test(p)){ r.writeHead(503); r.end(); return; }
    if(cur.sw && p==='/sw.js'){ log.push(p); r.writeHead(200,{ 'content-type':'text/javascript; charset=utf-8', 'cache-control':'no-store' }); r.end(cur.sw); return; }
    try{ const b=await readFile(path.join(cur.dir,p)); log.push(p); served.n++; served.bytes+=b.length; r.writeHead(200,{ 'content-type':MIME[path.extname(p).toLowerCase()]||'application/octet-stream', 'cache-control':'no-store' }); r.end(b); }catch(e){ r.writeHead(404); r.end(); } });
  await new Promise(res=>srv.listen(0,'127.0.0.1',res)); const origin=`http://127.0.0.1:${srv.address().port}`;
  const browser=await chromium.launch({ channel:'chrome', headless:true, args:['--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream','--autoplay-policy=no-user-gesture-required','--disable-background-timer-throttling','--disable-renderer-backgrounding'] });
  /* polled from here, each answer awaited (Playwright's waitForFunction does not await an async predicate: it would pass at once) */
  const until=async (p, fn, arg, ms, what)=>{ const t0=Date.now(); while(Date.now()-t0<ms){ if(await p.evaluate(fn, arg).catch(()=>false)) return true; await new Promise(r=>setTimeout(r,250)); } miss(`${what}: not within ${ms/1000} s`); return false; };
  const started=async (p, what)=>{ await p.waitForSelector('#nightBegin',{ state:'visible', timeout:90e3 }); await p.waitForFunction(()=>!document.body.classList.contains('night-loading'), null, { timeout:90e3 }); await p.click('#nightBegin');
    return until(p, ()=>window.__frames>0, null, 120e3, what+': a camera frame detected'); };
  /* in the page: this app's caches and what they hold (pathnames), checked against a list */
  const census=(p, files)=>p.evaluate(async ({ files, prefix })=>{ const names=await caches.keys(), mine=names.filter(n=>n.startsWith(prefix)), out={ names, extra:[], missing:[], wrong:[] };
    if(mine.length!==1) return out; const c=await caches.open(mine[0]), keys=(await c.keys()).map(q=>new URL(q.url).pathname.slice(1)), want=new Map(files.map(f=>[f[0], f[1]]));
    const simd=WebAssembly.validate(new Uint8Array([0,97,115,109,1,0,0,0,1,5,1,96,0,1,123,3,2,1,0,10,10,1,8,0,65,0,253,15,253,98,11]));
    out.extra=keys.filter(k=>!want.has(k)); out.missing=files.filter(f=>f[4]!==2 && !(f[3]==='simd'&&!simd) && !(f[3]==='nosimd'&&simd) && !keys.includes(f[0])).map(f=>f[0]);   /* RELEASE-1: stage 2 (on demand) cached only once fetched */
    for(const k of keys) if(want.has(k)){ const b=await (await c.match('/'+k)).arrayBuffer(), h=[...new Uint8Array(await crypto.subtle.digest('SHA-256', b))].map(x=>x.toString(16).padStart(2,'0')).join(''); if(h!==want.get(k)) out.wrong.push(k); }
    return out; }, { files, prefix:'handsong-night-precache-' });
  try{
    const ctx=await browser.newContext({ viewport:{ width:1280, height:800 } }); await ctx.grantPermissions(['camera','microphone'],{ origin }); await ctx.addInitScript(FRAMES_COUNTER);
    const seen=new Set(); ctx.on('request', q=>{ const u=new URL(q.url()); if(u.origin===origin && u.protocol!=='blob:') seen.add(decodeURIComponent(u.pathname.slice(1))||'index.html'); });
    /* (1) first visit */
    const events=[]; ctx.on('page', q=>{ q.on('crash', ()=>events.push('page crashed')); q.on('framenavigated', fr=>{ if(fr===q.mainFrame()) events.push('navigated to '+fr.url().replace(origin,'')); }); q.on('pageerror', e=>events.push('page error: '+String(e&&e.message||e).slice(0,120))); });
    /* (0) NIGHT-14b: a first visit cut short — the hand model refused (MediaPipe's files come last in the start set): the install fails, nothing takes
       over, and what it stored stays for the next visit */
    const PRE='handsong-night-precache-', stamps=p=>p.evaluate(async pre=>{ const k=(await caches.keys()).find(n=>n.startsWith(pre)), o={}; if(!k) return o; const c=await caches.open(k);
      for(const q of await c.keys()) o[new URL(q.url).pathname]=(await c.match(q)).headers.get('x-handsong-at'); return o; }, PRE);
    cur.refuse=/hand_landmarker\.task$/; let p=await ctx.newPage(); await p.goto(origin+'/');
    await until(p, async ()=>{ const r=await navigator.serviceWorker.getRegistration(), busy=r && (r.installing || r.waiting || r.active); return !busy && (await caches.keys()).length>0; }, null, 120e3, 'a first visit cut short: its install ended');
    const before=await stamps(p), n0=Object.keys(before).length, ctl0=await p.evaluate(()=>!!navigator.serviceWorker.controller);
    if(n0<50 || ctl0) miss(`a first visit cut short: ${n0} files stored, in control ${ctl0} (expected: many files kept, nothing in control)`); else notes.push(`a first visit cut short (the model refused): the install failed, ${n0} files kept for the next visit`);
    await p.close(); cur.refuse=null;
    p=await ctx.newPage(); await p.goto(origin+'/');
    const filled=await until(p, async v=>{ const r=navigator.serviceWorker && await navigator.serviceWorker.getRegistration(); return !!(navigator.serviceWorker.controller && r && r.active && (await caches.keys()).includes('handsong-night-precache-'+v)); }, LA.version, 240e3, 'first visit: the precache filled and in control');
    if(!filled){ const why=await p.evaluate(async ()=>{ const r=await navigator.serviceWorker.getRegistration(), st=w=>w ? w.state+' '+w.scriptURL.replace(location.origin,'') : null, out={ controller:!!navigator.serviceWorker.controller, installing:st(r&&r.installing), waiting:st(r&&r.waiting), active:st(r&&r.active), caches:{} };
        for(const k of await caches.keys()) out.caches[k]=(await (await caches.open(k)).keys()).length; return out; }).catch(e=>'unreadable: '+e.message);
      notes.push('first visit, not filled: '+JSON.stringify(why)+' · page events '+JSON.stringify(events.slice(0,8))+' · sw.js asked '+log.filter(x=>x==='/sw.js').length+' times · served '+served.n+' files, the last: '+log.slice(-4).join(' ')); }
    if(filled){ const after=await stamps(p), again=Object.keys(before).filter(k=>after[k]!==before[k]);
      if(again.length) miss(`the resumed install downloaded again ${again.length} file(s) it had: ${again.slice(0,4).join(', ')}`); else notes.push(`the next visit resumed the install: the ${n0} kept files not downloaded again`); }
    if(filled && await started(p,'first visit')){
      await until(p, async ([pre, n])=>{ const k=(await caches.keys()).find(x=>x.startsWith(pre)); return !!k && (await (await caches.open(k)).keys()).length>=n; }, [PRE, LA.files.filter(f=>f[3]!=='nosimd' && f[4]!==2).length], 120e3, 'first visit: the top-up (every listed file)');
      const k=await census(p, LA.files); if(k.names.filter(n=>n.startsWith('handsong-night-precache-')).length!==1 || k.names.length!==1) miss('caches after the first visit: '+k.names.join(', '));
      if(k.extra.length) miss('cached outside the list: '+k.extra.slice(0,5).join(', ')); if(k.missing.length) miss('listed but not cached: '+k.missing.slice(0,5).join(', ')); if(k.wrong.length) miss('cached with another hash: '+k.wrong.slice(0,5).join(', '));
      /* not counted: the Vercel counter, the worker's own script, the browser's own icon request (NIGHT-14b: this check sat behind a comment and never ran) */
      const uncovered=[...seen].filter(x=>!listed.has(x) && !/^(_vercel\/|sw\.js$|favicon\.ico$|api\/)/.test(x) && !/vision_wasm_nosimd/.test(x));   /* SPACE-33: api/ = a function call, never a file */ if(uncovered.length) miss('the start fetched files the list does not hold: '+uncovered.slice(0,6).join(', '));
      await p.evaluate(async ()=>{ const c=await caches.open((await caches.keys())[0]); await c.put('/not-listed.txt', new Response('x')); });
      const kc=await census(p, LA.files); if(!kc.extra.includes('not-listed.txt')) miss('CONTROL: an entry outside the list was not seen — «nothing outside the list» cannot fail'); else notes.push('CONTROL: an entry outside the list is seen');
      await p.evaluate(async ()=>{ const c=await caches.open((await caches.keys())[0]); await c.delete('/not-listed.txt'); });
      notes.push(`first visit: ${served.n} requests, ${(served.bytes/1048576).toFixed(1)} MB served (the page and the precache together; nothing compressed on this server); ${LA.files.length} listed, ${k.missing.length} missing, nothing outside, the start's ${seen.size} own files covered`); }
    await p.close();
    /* (2) offline second visit (+ CONTROL without the precache) */
    await ctx.setOffline(true); const failedListed=[]; const onFail=q=>{ const u=new URL(q.url()); if(u.origin===origin && listed.has(decodeURIComponent(u.pathname.slice(1)))) failedListed.push(u.pathname); }; ctx.on('requestfailed', onFail);
    p=await ctx.newPage(); let offOk=false; try{ await p.goto(origin+'/?v=2'); offOk=await started(p,'offline second visit'); }catch(e){ miss('offline second visit: '+(e&&e.message||e).split('\n')[0]); }
    ctx.off('requestfailed', onFail); if(failedListed.length) miss('offline, listed files went to the network: '+failedListed.slice(0,5).join(', '));
    if(offOk) notes.push('offline second visit: Begin works and a camera frame is detected, no network');
    { const c2=await browser.newContext({ serviceWorkers:'block' }); await c2.grantPermissions(['camera','microphone'],{ origin }); const q=await c2.newPage(); await q.goto(origin+'/').catch(()=>{}); await c2.setOffline(true);
      const loaded=await q.goto(origin+'/?v=3',{ timeout:20e3 }).then(()=>q.waitForSelector('#nightBegin',{ state:'visible', timeout:10e3 })).then(()=>true, ()=>false); await c2.close();
      if(loaded) miss('CONTROL: offline without the precache the page still opened — the offline check cannot fail'); else notes.push('CONTROL: offline without the precache the page does not open'); }
    await ctx.setOffline(false);
    /* (6) NIGHT-14c: Detailed chosen, its pictures not in the cache yet, offline → the room drawn at Standard, the choice kept (the settings still say
       Detailed), no missing picture; online, the top-up brings them in → Detailed with every picture. CONTROL: the hold off → the offline Detailed
       room misses its pictures (the check must see it). */
    await p.close().catch(()=>{});
    { const LATER=LA.files.filter(f=>f[4]===1 && f[0].startsWith('apps/night/rooms/')).map(f=>f[0]);
      const H='/apps/night/scene/host.js', drop=q=>q.evaluate(async ([pre, list])=>{ const c=await caches.open((await caches.keys()).find(k=>k.startsWith(pre))); for(const p of list) await c.delete('/'+p); localStorage.setItem('handsong.sceneLevel', 'full'); localStorage.setItem('handsong.nightLight', '0'); }, [PRE, LATER]);   // RELEASE-1: a weak GPU's first visit stored Light (PERF-4) — Detailed chosen means Light off
      const booted=q=>until(q, ()=>!!(window.__nightBoot && window.__nightBoot.state().done), null, 90e3, 'Detailed held: Night booted');
      const roomUp=(q, lv, what)=>until(q, async ([H, lv])=>{ const m=await import(H), i=m.sceneInfo(); return !!(i.id && !i.opening && i.webgl && i.level===lv); }, [H, lv], 90e3, what);
      const look=q=>q.evaluate(async H=>{ const m=await import(H), i=m.sceneInfo(), r=m.sceneRoomDbg(), f=r && r.state ? r.state().files : null, seg=document.querySelector('#nightQualSeg .on');
        return { level:i.level, held:i.held, choice:m.sceneLevel(), seg:seg ? seg.dataset.q : null, web:!!(f && f.web), floor:!!(f && f.floor), errors:f ? f.errors.length : -1 }; }, H);
      if(LATER.length<5) miss(`Detailed held: only ${LATER.length} later room files in the list`);
      else { let q=await ctx.newPage(); await q.goto(origin+'/'); await booted(q); await drop(q); await q.close();
        await ctx.setOffline(true); q=await ctx.newPage(); await q.goto(origin+'/?held'); let L=null;
        if(await booted(q) && await started(q, 'Detailed held, offline') && await roomUp(q, 'reduced', 'Detailed held, offline: the room open at Standard')){ L=await look(q);
          if(L.held!=='full' || L.choice!=='full' || L.seg!=='full' || !L.web || !L.floor || L.errors) miss('Detailed held, offline: '+JSON.stringify(L)+' (expected Standard drawn, the choice Detailed, every picture)');
          else notes.push(`Detailed chosen, ${LATER.length} pictures not cached, offline: drawn at Standard, the choice kept, every picture there`); }
        await ctx.setOffline(false);
        if(L && !bad.some(b=>b.startsWith('Detailed held'))){
          await q.evaluate(()=>navigator.serviceWorker.controller.postMessage({ type:'handsong-night-topup' }));
          if(await until(q, async H=>(await import(H)).sceneHoldDbg().backDue, H, 120e3, 'Detailed held: the precache\'s word that the files are in')){
            await q.evaluate(()=>document.dispatchEvent(new Event('visibilitychange')));   // a quiet moment: the page back in view
            if(await roomUp(q, 'full', 'Detailed back: the room open at Detailed')){ const B2=await look(q);
              if(B2.held || !B2.web || !B2.floor || B2.errors) miss('Detailed back: '+JSON.stringify(B2)); else notes.push('online, the top-up done: back to Detailed, every picture there'); } } }
        await q.close();
        /* CONTROL: the same offline visit with the hold off */
        q=await ctx.newPage(); await q.goto(origin+'/'); await booted(q); await drop(q); await q.close();
        await ctx.setOffline(true); q=await ctx.newPage(); await q.goto(origin+'/?held-control');
        if(await booted(q)){ await q.evaluate(async H=>(await import(H)).sceneHoldDbg({ off:true }), H);
          if(await started(q, 'CONTROL (hold off), offline') && await roomUp(q, 'full', 'CONTROL (hold off): the room open at Detailed')){ const C2=await look(q);
            if(C2.web && C2.floor && !C2.errors) miss('CONTROL: with the hold off the offline Detailed room still had every picture — the check cannot fail'); else notes.push(`CONTROL: the hold off → the offline Detailed room misses pictures (${C2.errors} failed)`); } }
        await q.evaluate(async H=>(await import(H)).sceneHoldDbg({ off:false }), H).catch(()=>{}); await ctx.setOffline(false);
        /* back to a whole cache and the default level for the rows below */
        await q.evaluate(()=>{ localStorage.removeItem('handsong.sceneLevel'); navigator.serviceWorker.controller.postMessage({ type:'handsong-night-topup' }); });
        await until(q, async ([pre, n])=>{ const k=(await caches.keys()).find(x=>x.startsWith(pre)); return !!k && (await (await caches.open(k)).keys()).length>=n; }, [PRE, LA.files.filter(f=>f[3]!=='nosimd' && f[4]!==2).length], 120e3, 'Detailed held: the cache whole again');
        p=q; } }
    if(p.isClosed()){ p=await ctx.newPage(); await p.goto(origin+'/'); }
    /* (3) version C: a file that does not match its hash — the install must fail, the running version stays */
    cur.dir=C; log.length=0;
    const failed=await p.evaluate(async ()=>{ const r=await navigator.serviceWorker.getRegistration(); await r.update().catch(()=>{}); const w=r.installing; if(!w) return 'no install started';
      return await new Promise(res=>{ const t=setTimeout(()=>res('still installing after 120 s'), 120e3); w.addEventListener('statechange', ()=>{ if(w.state==='redundant'){ clearTimeout(t); res('redundant'); } else if(w.state==='installed'){ clearTimeout(t); res('installed'); } }); }); });
    const afterC=await p.evaluate(async ()=>({ names:await caches.keys(), waiting:!!(await navigator.serviceWorker.getRegistration()).waiting }));
    if(failed!=='redundant' || afterC.waiting || !afterC.names.includes('handsong-night-precache-'+LA.version)) miss(`a file not matching its hash: the install ${failed}, waiting ${afterC.waiting}, caches ${afterC.names.join(', ')} — it must fail and leave the running version`);
    else notes.push('a version whose file does not match its hash is refused; the running version stays');
    /* (4) version B */
    cur.dir=B; log.length=0;
    await p.evaluate(async ()=>{ const r=await navigator.serviceWorker.getRegistration(); await r.update().catch(()=>{}); });
    if(await until(p, async ()=>{ const r=await navigator.serviceWorker.getRegistration(); return !!(r && r.waiting); }, null, 180e3, 'version B installed and waiting')){
      const fetched=log.filter(x=>x!=='/sw.js'); if(fetched.length!==1 || fetched[0]!=='/'+CHANGED) miss('the update fetched '+JSON.stringify(fetched)+' (only '+CHANGED+' changed)'); else notes.push('the update fetched only the changed file');
      const own=await p.evaluate(async f=>(await (await fetch('/'+f)).text()).includes('the update row'), CHANGED); if(own) miss('while B waits, the running page got a file of version B (a mix)');
      const said=await until(p, ()=>{ const n=document.getElementById('nightNotice'); return !!n && !n.hidden && n.dataset.notice==='update'; }, null, 15e3, 'the «new version» line');
      if(said){ const nav=p.waitForNavigation({ timeout:60e3 }).then(()=>true, ()=>false); await p.click('#nightNotice'); if(!await nav) miss('a tap on the line did not reload');
        await until(p, async v=>(await caches.keys()).join()==='handsong-night-precache-'+v && !!navigator.serviceWorker.controller, LB.version, 60e3, 'after the reload: only version B\'s cache');
        const k=await census(p, LB.files); if(k.extra.length || k.missing.length || k.wrong.length) miss(`version B in the cache: ${k.missing.length} missing, ${k.wrong.length} with another hash, ${k.extra.length} outside the list`); else notes.push(`the update replaced every file: ${LB.files.length} listed, all with version B's hash`);
        if(!await p.evaluate(async f=>(await (await fetch('/'+f)).text()).includes('the update row'), CHANGED)) miss('after the update the page still gets the old file');
        /* (5) NIGHT-14b, the exact CONTROL of the offline check: version B's worker WITHOUT its navigation branch takes over — the offline visit must fail */
        const FALLBACK="if(q.mode==='navigate'){ if(p!=='' && p!=='index.html') return; p='index.html'; }", swB=readFileSync(path.join(B,'sw.js'),'utf8');
        if(!swB.includes(FALLBACK)) miss('CONTROL: the navigation branch not found in sw.js');
        else { cur.sw=swB.replace(FALLBACK, "if(q.mode==='navigate') return;   // CONTROL: no navigation fallback");
          const took=await p.evaluate(async ()=>{ const r=await navigator.serviceWorker.getRegistration(); await r.update(); const w=r.installing || r.waiting; if(!w) return 'no new worker';
            const ok=await new Promise(res=>{ const t=setTimeout(()=>res('not installed within 120 s'), 120e3), chk=()=>{ if(w.state==='installed' || w.state==='activated'){ clearTimeout(t); res('ok'); } else if(w.state==='redundant'){ clearTimeout(t); res('redundant'); } }; w.addEventListener('statechange', chk); chk(); });
            if(ok!=='ok') return ok; const ch=new Promise(res=>{ navigator.serviceWorker.addEventListener('controllerchange', ()=>res('ok'), { once:true }); setTimeout(()=>res('no take-over within 30 s'), 30e3); });
            w.postMessage({ type:'handsong-night-update' }); return await ch; }).catch(e=>'error: '+e.message.split('\n')[0]);
          if(took!=='ok') miss('CONTROL could not be set up: the worker without its navigation branch: '+took);
          else { await ctx.setOffline(true); const q=await ctx.newPage(); const opened=await q.goto(origin+'/',{ timeout:20e3 }).then(()=>q.waitForSelector('#nightBegin',{ state:'visible', timeout:10e3 })).then(()=>true, ()=>false); await q.close(); await ctx.setOffline(false);
            if(opened) miss('CONTROL: a worker without its navigation branch still opened the page offline — the offline check cannot fail'); else notes.push('CONTROL: a worker without its navigation branch: the offline visit fails'); } } } }
    await ctx.close();
  }catch(e){ miss('error: '+(e&&e.message||e).split('\n')[0]); }
  finally{ await browser.close().catch(()=>{}); srv.close(); rmSync(WORK,{ recursive:true, force:true }); }
  out(`[smoke] precache (NIGHT-14), the players' tree: ${bad.length?'NOT A PASS — '+bad.length+' problem(s)':'PASS'}`); for(const n of notes) out('    '+n); for(const b of bad.slice(0,10)) out('    '+b);
  return bad.length; }
/* NIGHT-14d — THE «A NEW VERSION IS READY» LINE, end to end (the founder saw none on the Poco). Trees A (the players' build) and B (one harmless
   change, its list re-hashed). Each case: a fresh profile settles on A (the worker in control, every file cached), B is deployed, and
   (a) the start screen, one reload; (b) the start screen, B already installed and waiting, then a reload — how long the line stays, then one more
   reload; (c) during play, the tab in the background while B is deployed, then back in view.
   The line must appear within 30 s and be SEEN: displayed, and the element at its centre is the line (nothing over it); where (start screen / play);
   how long it stays; a tap must open B (the page reloads, only B's cache, B's file served). CONTROL: the line muted (window.__updateMute, read by
   apps/night/update.js) — the same case must see no line. Every wait has an upper limit. */
async function updateRows(dir){
  const bad=[], notes=[], miss=s=>bad.push(s), WORK=path.join(BUILD_DIR,'night-update'), A=path.join(WORK,'A'), B=path.join(WORK,'B'), CHANGED='apps/night/texts.js', MARK='NIGHT-14d smoke: version B';
  rmSync(WORK,{ recursive:true, force:true }); cpSync(dir,A,{ recursive:true }); cpSync(dir,B,{ recursive:true });
  appendFileSync(path.join(B,CHANGED),`\n/* ${MARK} */\n`); rehashPrecache(B);
  const LA=readPrecache(A), LB=readPrecache(B), PRE='handsong-night-precache-', nAll=LA.files.filter(f=>f[3]!=='nosimd' && f[4]!==2).length;
  const cur={ dir:A }, srv=http.createServer(async (q,r)=>{ let p=decodeURIComponent(new URL(q.url,'http://x').pathname); if(p.endsWith('/')) p+='index.html';
    try{ const b=await readFile(path.join(cur.dir,p)); r.writeHead(200,{ 'content-type':MIME[path.extname(p).toLowerCase()]||'application/octet-stream', 'cache-control':'no-store' }); r.end(b); }catch(e){ r.writeHead(404); r.end(); } });
  await new Promise(res=>srv.listen(0,'127.0.0.1',res)); const origin=`http://127.0.0.1:${srv.address().port}`;
  const browser=await chromium.launch({ channel:'chrome', headless:true, args:['--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream','--autoplay-policy=no-user-gesture-required'] });
  const until=async (p, fn, arg, ms)=>{ const t0=Date.now(); while(Date.now()-t0<ms){ if(await p.evaluate(fn, arg).catch(()=>false)) return Date.now()-t0; await new Promise(r=>setTimeout(r,250)); } return -1; };
  /* the line as a person sees it — the start screen's own (#nightUpdateStart) or the play's notice line: null = neither present; otherwise which, where,
     whether it is shown at all and whether anything covers its centre. `ever` (window.__lineEver) remembers a line present but never seen */
  const SEEN=()=>{ const st=document.getElementById('start'), where=st && st.classList.contains('on') ? 'start screen' : 'play';
    const cand=[document.getElementById('nightUpdateStart'), document.getElementById('nightNotice')].filter(el=>el && (el.id==='nightUpdateStart' ? !el.hidden : el.dataset.notice==='update'));
    let best=null; for(const el of cand){ const cs=getComputedStyle(el), r=el.getBoundingClientRect();
      let shown=!el.hidden && cs.display!=='none' && cs.visibility!=='hidden' && +cs.opacity>0.5 && r.width>10 && r.height>10; for(let e=el.parentElement; shown && e; e=e.parentElement){ const s=getComputedStyle(e); if(e.hidden || s.display==='none' || s.visibility==='hidden') shown=false; }
      const top=shown ? document.elementFromPoint(r.left+r.width/2, r.top+r.height/2) : null, o={ id:el.id, seen:shown && !!top && (top===el || el.contains(top)), shown, over:top && top!==el && !el.contains(top) ? (top.id || top.className || top.tagName) : null, where };
      if(!best || o.seen) best=o; }
    if(best && !best.seen) window.__lineEver=best; return best; };
  const settle=async (ctx, what)=>{ const p=await ctx.newPage(); await p.goto(origin+'/');
    const t=await until(p, async ([pre, n])=>{ const r=await navigator.serviceWorker.getRegistration(), k=(await caches.keys()).find(x=>x.startsWith(pre)); return !!(navigator.serviceWorker.controller && r && r.active && k && (await (await caches.open(k)).keys()).length>=n); }, [PRE, nAll], 180e3);
    if(t<0) miss(`${what}: version A did not settle within 180 s`); return t<0 ? null : p; };
  const DIAG=async ()=>{ const r=await navigator.serviceWorker.getRegistration(), U=await import('/apps/night/update.js'), N=await import('/apps/night/notice.js');
    return JSON.stringify({ controller:!!navigator.serviceWorker.controller, waiting:!!(r && r.waiting), installing:!!(r && r.installing), update:U.updateDbg(), notice:N.noticeDbg() }); };
  const waitLine=async (p, ms=30e3)=>{ const t0=Date.now(); let last=null; while(Date.now()-t0<ms){ last=await p.evaluate(SEEN).catch(()=>null); if(last && last.seen) return { ms:Date.now()-t0, ...last }; await new Promise(r=>setTimeout(r,250)); } return { ms:-1, ...(last||{ shown:false }), ever:await p.evaluate(()=>window.__lineEver||null).catch(()=>null), diag:await p.evaluate(DIAG).catch(e=>'unreadable: '+e.message.slice(0,80)) }; };
  const stays=async (p, cap)=>{ const t0=Date.now(); while(Date.now()-t0<cap){ const s=await p.evaluate(SEEN).catch(()=>null); if(!s || !s.seen) return Date.now()-t0; await new Promise(r=>setTimeout(r,250)); } return cap; };
  const lasts=(ms, cap)=>ms>=cap ? `still there after ${cap/1000} s` : `it stays ${(ms/1000).toFixed(1)} s`;
  const tapOpensB=async (p, what, id)=>{ const nav=p.waitForNavigation({ timeout:60e3 }).then(()=>true, ()=>false); await p.click('#'+id); if(!await nav){ miss(`${what}: a tap did not reload`); return false; }
    const ok=await until(p, async ([v, f, mark])=>(await caches.keys()).join()==='handsong-night-precache-'+v && !!navigator.serviceWorker.controller && (await (await fetch('/'+f)).text()).includes(mark), [LB.version, CHANGED, MARK], 60e3);
    if(ok<0) miss(`${what}: after the tap the page is not on version B (B's cache alone, B's file served)`); return ok>=0; };
  const waiting=p=>until(p, async ()=>{ const r=await navigator.serviceWorker.getRegistration(); return !!(r && r.waiting); }, null, 120e3);
  const ctxOf=async (mute=false)=>{ const c=await browser.newContext({ viewport:{ width:412, height:915 } }); await c.grantPermissions(['camera','microphone'],{ origin }); await c.addInitScript(FRAMES_COUNTER); if(mute) await c.addInitScript(()=>{ window.__updateMute=true; }); return c; };
  const say=(what, L)=>L.ms<0 ? `${what}: NO line seen within 30 s (${L.id ? L.id+' present but '+(L.shown ? 'covered by '+L.over : 'not displayed') : 'none present'}, ${L.where||'?'}; ever present unseen: ${JSON.stringify(L.ever||null)}) — ${L.diag}` : `${what}: the line (${L.id}) seen after ${(L.ms/1000).toFixed(1)} s on the ${L.where}`;
  /* the tab to the background and back: headless Chrome keeps every tab «visible», so the page's own visibility is emulated (the event the code listens to) */
  const setVis=(p, v)=>p.evaluate(v=>{ Object.defineProperty(document, 'visibilityState', { configurable:true, get:()=>v }); Object.defineProperty(document, 'hidden', { configurable:true, get:()=>v==='hidden' }); document.dispatchEvent(new Event('visibilitychange')); }, v);
  try{
    /* (a) the start screen, one reload */
    { const ctx=await ctxOf(), p=await settle(ctx, '(a)'); if(p){ cur.dir=B; await p.reload(); const L=await waitLine(p); const s=say('(a) start screen, one reload', L); if(L.ms<0) miss(s); else { notes.push(s); if(await tapOpensB(p, '(a)', L.id)) notes.push('(a) a tap opened version B'); } } cur.dir=A; await ctx.close(); }
    /* (b) B already waiting, then a reload: how long it stays, then one more reload and a tap */
    { const ctx=await ctxOf(), p=await settle(ctx, '(b)'); if(p){ cur.dir=B; await p.evaluate(async ()=>{ const r=await navigator.serviceWorker.getRegistration(); await r.update().catch(()=>{}); });
        if(await waiting(p)<0) miss('(b) version B not waiting within 120 s');
        else { await p.reload(); const L=await waitLine(p); const s=say('(b) start screen, B waiting, a reload', L); if(L.ms<0) miss(s); else { const st=await stays(p, 45e3); notes.push(`${s}; ${lasts(st, 45e3)}`); if(st<45e3) miss('(b) on the start screen the line went away while B still waits');
            await p.reload(); const L2=await waitLine(p); const s2=say('(b) one more reload', L2); if(L2.ms<0) miss(s2); else { notes.push(s2); if(await tapOpensB(p, '(b)', L2.id)) notes.push('(b) a tap opened version B'); } } } }
      cur.dir=A; await ctx.close(); }
    /* (c) during play, backgrounded while B is deployed, then back in view */
    { const ctx=await ctxOf(), p=await settle(ctx, '(c)'); if(p){ await p.waitForSelector('#nightBegin',{ state:'visible', timeout:90e3 }).catch(()=>{}); await p.click('#nightBegin').catch(()=>{});
        if(await until(p, ()=>window.__frames>0, null, 120e3)<0) miss('(c) the play did not start');
        await setVis(p, 'hidden'); cur.dir=B; await new Promise(r=>setTimeout(r, 8000)); await setVis(p, 'visible');
        notes.push('(c) the tab put in the background while B was deployed, then back (visibility emulated: headless Chrome keeps every tab visible)');
        const L=await waitLine(p); const s=say('(c) during play, back in view', L); if(L.ms<0) miss(s);
        else { const st=await stays(p, 45e3); notes.push(`${s}; ${lasts(st, 45e3)}`); if(st<15e3) miss('(c) during play the line went away in under 15 s');
          await setVis(p, 'hidden'); await new Promise(r=>setTimeout(r, 1000)); await setVis(p, 'visible');
          const L2=await waitLine(p); const s2=say('(c) back in view once more, B still waiting', L2); if(L2.ms<0) miss(s2); else { notes.push(s2); if(await tapOpensB(p, '(c)', L2.id)) notes.push('(c) a tap opened version B'); } } }
      cur.dir=A; await ctx.close(); }
    /* CONTROL: case (b) with the line muted — the row must see no line */
    { const ctx=await ctxOf(true), p=await settle(ctx, 'CONTROL'); if(p){ cur.dir=B; await p.evaluate(async ()=>{ const r=await navigator.serviceWorker.getRegistration(); await r.update().catch(()=>{}); });
        if(await waiting(p)<0) miss('CONTROL: version B not waiting within 120 s');
        else { await p.reload(); const L=await waitLine(p, 15e3); if(L.ms>=0) miss('CONTROL: with the line muted a line was still seen — the row cannot fail'); else notes.push('CONTROL: the line muted → no line seen'); } }
      cur.dir=A; await ctx.close(); }
  }catch(e){ miss('error: '+(e&&e.message||e).split('\n')[0]); }
  finally{ await browser.close().catch(()=>{}); srv.close(); rmSync(WORK,{ recursive:true, force:true }); }
  out(`[smoke] the «new version» line (NIGHT-14d), the players' tree: ${bad.length?'NOT A PASS — '+bad.length+' problem(s)':'PASS'}`); for(const n of notes) out('    '+n); for(const b of bad.slice(0,10)) out('    '+b);
  return bad.length; }
{ const i=argv.indexOf('--update'); if(i>=0){ const f=await updateRows(path.resolve(ROOT, argv[i+1])); out(`[smoke] --update ${argv[i+1]}: ${f?'failed':'ok'} (a diagnosis, not a verdict of the whole test)`); process.exit(f?1:0); } }
/* NIGHT-14b — --precache-url URL: the offline second visit against a DEPLOYED Night (a Vercel preview or the dev branch alias): Vercel's own headers,
   compression and protection, which no local tree has (NIGHT-14's install passed every local row and failed on the founder's phone). A disk profile, as
   on a phone (an in-memory HTTP cache drops the 8–11 MB MediaPipe files). Deployment protection: the bypass secret from VERCEL_AUTOMATION_BYPASS_SECRET or
   the file ~/.handsong-vercel-bypass (read, never printed) sets Vercel's cookie on the first visit, as the founder's login does on the phone.
   (1) first visit online: the worker installed, activated and in control, its cache holding every START file (states, cache names and entries printed;
       limit 300 s); the top-up (the later files) waited for, limit 180 s, reported;
   (2) second visit OFFLINE: the page answered by the worker, Begin works and a camera frame is detected;
   (3) CONTROL: the worker left with no answer for the navigation (the cached page deleted from its cache): the offline visit must fail.
   --phone: the founder's steps (the NIGHT-14b failure): a phone-like network (a local proxy adding PHONE.rtt ms per round trip, PHONE.mbit Mbit/s,
   for the page and the worker alike), the first visit lasts exactly PHONE.playMs and the tab is closed whatever the worker is doing; it must be in
   control with the start files by then. NIGHT-14's worker (one file at a time, everything before taking over) fails it on the real preview. */
const PHONE=Object.freeze({ rtt:150, mbit:8, playMs:60e3 });
/* a CONNECT proxy (HTTPS passes through untouched): each direction a pipeline — a chunk leaves half a round trip after the link has carried it at the
   capped rate (the delay added ONCE, as a real link does: pausing the socket for it per chunk queued every stream of an HTTP/2 connection behind the
   last one, NIGHT-14c); s.off refuses new tunnels; s.down counts the bytes down */
async function phoneProxy(){ const s={ off:false, down:0 }, rate=PHONE.mbit*1e3/8;   // bytes per ms
  /* one ordered queue per direction, drained by one timer (a timer per chunk can fire two chunks of one millisecond out of order: TLS breaks) */
  const pipe=(a, b, down)=>{ let free=0, timer=null, ended=false; const q=[];
    const pump=()=>{ timer=null; const now=Date.now(); while(q.length && q[0].at<=now) b.write(q.shift().d); if(q.length) timer=setTimeout(pump, q[0].at-now); else if(ended) b.end(); };
    a.on('data', d=>{ if(down) s.down+=d.length; const now=Date.now(); free=Math.max(free, now)+d.length/rate; q.push({ at:free+PHONE.rtt/2, d }); if(!timer) timer=setTimeout(pump, Math.max(0, q[0].at-now)); });
    a.on('end', ()=>{ ended=true; if(!timer) timer=setTimeout(pump, PHONE.rtt/2); }); a.on('error', ()=>b.destroy()); };
  s.srv=http.createServer((q,r)=>{ r.writeHead(501); r.end(); });
  s.srv.on('connect', (q, sock, head)=>{ if(s.off){ sock.destroy(); return; } const [h, port]=q.url.split(':'), up=net.connect(+port||443, h, ()=>{ sock.write('HTTP/1.1 200 OK\r\n\r\n'); if(head.length) up.write(head); pipe(up, sock, true); pipe(sock, up); });
    up.on('error', ()=>sock.destroy()); sock.on('error', ()=>up.destroy()); });
  await new Promise(r=>s.srv.listen(0,'127.0.0.1',r)); s.url='http://127.0.0.1:'+s.srv.address().port; return s; }
async function precacheUrlRow(url, phone=false){
  const STOP={}, bad=[], notes=[], miss=s=>bad.push(s), base=url.replace(/[?#].*$/,'').replace(/\/?$/,'/'), origin=new URL(base).origin, BP=path.join(os.homedir(),'.handsong-vercel-bypass');
  const secret=(process.env.VERCEL_AUTOMATION_BYPASS_SECRET || (existsSync(BP) ? readFileSync(BP,'utf8') : '')).trim(), clean=s=>secret ? String(s).split(secret).join('<secret>').split(encodeURIComponent(secret)).join('<secret>') : String(s);
  const UD=path.join(BUILD_DIR,'precache-url-profile'), T0=Date.now(), sec=()=>((Date.now()-T0)/1000).toFixed(0)+' s';
  rmSync(UD,{ recursive:true, force:true }); const px=phone ? await phoneProxy() : null;
  if(phone) notes.push(`--phone: +${PHONE.rtt} ms per round trip, ${PHONE.mbit} Mbit/s; the first visit lasts ${PHONE.playMs/1000} s, then the tab is closed and the network cut`);
  const ctx=await chromium.launchPersistentContext(UD,{ channel:'chrome', headless:true, viewport:{ width:412, height:915 }, ...(px ? { proxy:{ server:px.url } } : {}), args:['--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream','--autoplay-policy=no-user-gesture-required'] });
  const until=async (p, fn, arg, ms, what)=>{ const t0=Date.now(); while(Date.now()-t0<ms){ if(await p.evaluate(fn, arg).catch(()=>false)) return true; await new Promise(r=>setTimeout(r,250)); } miss(`${what}: not within ${ms/1000} s`); return false; };
  const state=p=>p.evaluate(async ()=>{ const r=await navigator.serviceWorker.getRegistration(), s=w=>w ? w.state : null, o={ controlled:!!navigator.serviceWorker.controller, installing:s(r&&r.installing), waiting:s(r&&r.waiting), active:s(r&&r.active), caches:{} };
    for(const k of await caches.keys()) o.caches[k]=(await (await caches.open(k)).keys()).length; return o; }).catch(e=>({ unreadable:e.message.split('\n')[0] }));
  try{
    await ctx.grantPermissions(['camera','microphone'],{ origin }); await ctx.addInitScript(FRAMES_COUNTER);
    let p=ctx.pages()[0] || await ctx.newPage();
    /* (1) first visit */
    const r0=await p.goto(base+(secret ? `?x-vercel-protection-bypass=${encodeURIComponent(secret)}&x-vercel-set-bypass-cookie=true` : ''),{ timeout:120e3 });
    notes.push(`first visit: HTTP ${r0 && r0.status()}${secret ? ' (protection bypass: a cookie set, as a login does)' : ''}`);
    const L=await p.evaluate(async ()=>{ const m=/^const PRECACHE=(\{.*\});/m.exec(await (await fetch('sw.js',{ cache:'no-store' })).text()); return m ? JSON.parse(m[1]) : null; }).catch(()=>null);
    if(!L){ miss('the deployed sw.js carries no precache list (a repository tree, or protection answered instead)'); throw STOP; }
    const NAME='handsong-night-precache-'+L.version, nStart=L.files.filter(f=>!f[4] && f[3]!=='nosimd').length, nAll=L.files.filter(f=>f[3]!=='nosimd' && f[4]!==2).length;   // RELEASE-1: stage 2 (on demand, RAIN-R1) is cached when first fetched, never by the top-up
    notes.push(`list ${L.version}: ${L.files.length} files, ${nStart} to start (with SIMD), ${nAll} in all`);
    let last='', lastAt=0, ok=false; const t1=Date.now(), ready=s=>!!(s.controlled && s.active==='activated' && (s.caches && s.caches[NAME]||0)>=nStart);
    while(Date.now()-t1<(phone ? PHONE.playMs : 300e3)){ const s=await state(p), shape=JSON.stringify({ ...s, caches:Object.keys(s.caches||{}) });
      if(shape!==last || Date.now()-lastAt>10e3){ notes.push(`${sec()}: ${JSON.stringify(s)}${px ? ` · ${(px.down/1048576).toFixed(1)} MB down` : ''}`); last=shape; lastAt=Date.now(); }
      if(ready(s) && !ok){ ok=true; notes.push(`${sec()}: in control, the start files cached`); if(!phone) break; } await p.waitForTimeout(1000); }
    if(phone){ const s=await state(p); notes.push(`${sec()}: the ${PHONE.playMs/1000} s visit ends — ${JSON.stringify(s)}`); if(!ok) miss(`the founder's steps: the worker not in control with every start file after a ${PHONE.playMs/1000} s first visit on a phone network`); }
    else if(!ok){ miss('first visit: the worker not installed, activated and in control with every start file within 300 s'); throw STOP; }
    if(!phone){ const topped=await until(p, async ([n, k])=>((await (await caches.open(n)).keys()).length>=k), [NAME, nAll], 180e3, 'the top-up (every listed file)');
      { const s=await state(p); notes.push(`${sec()}: ${topped ? 'topped up' : 'NOT topped up'} — caches ${JSON.stringify(s.caches)}`); } }
    await p.close();
    /* (2) offline second visit */
    await ctx.setOffline(true); if(px) px.off=true; p=await ctx.newPage();
    let nav=null; try{ nav=await p.goto(base,{ timeout:30e3 }); }catch(e){ miss('offline second visit: '+e.message.split('\n')[0]+' (the browser\'s offline page)'); }
    if(nav){ if(!nav.fromServiceWorker()) miss('offline second visit: the page did not come from the worker');
      await p.waitForSelector('#nightBegin',{ state:'visible', timeout:90e3 }).catch(()=>{}); await p.waitForFunction(()=>!document.body.classList.contains('night-loading') && !document.body.classList.contains('space-preparing'), null, { timeout:90e3 }).catch(()=>{});
      if(await p.isVisible('#nightBegin')){ await p.click('#nightBegin'); if(await until(p, ()=>window.__frames>0, null, 120e3, 'offline second visit: a camera frame detected')) notes.push('offline second visit: the page from the worker, Begin works, a camera frame detected'); }
      else miss('offline second visit: Begin not visible'); }
    /* (3) CONTROL: the worker left with no answer for the navigation (its cached page deleted; the script of a worker cannot be swapped on a deployed
       URL — Playwright's routing never sees the browser's own fetch of it; the exact control, a worker script without its navigation branch, is in
       the local precache row): the offline visit must fail */
    if(!nav){ notes.push('CONTROL skipped: the offline visit already failed'); throw STOP; }
    const gone=await p.evaluate(async n=>(await caches.open(n)).delete(new URL('index.html', location.href).href), NAME).catch(()=>false);
    if(!gone){ miss('CONTROL could not be set up: the cached page was not found in the cache of the worker'); throw STOP; }
    await p.close(); p=await ctx.newPage();
    const opened=await p.goto(base,{ timeout:20e3 }).then(()=>p.waitForSelector('#nightBegin',{ state:'visible', timeout:10e3 })).then(()=>true, ()=>false);
    if(opened) miss('CONTROL: with no answer for the navigation the page still opened offline — the offline check cannot fail'); else notes.push('CONTROL: the worker with no answer for the navigation: the offline visit fails (the offline page of the browser)');
  }catch(e){ if(e!==STOP) miss('error: '+(e&&e.message||e).split('\n')[0]); }
  finally{ await ctx.close().catch(()=>{}); rmSync(UD,{ recursive:true, force:true }); if(px) px.srv.close(); }
  out(clean(`[smoke] precache on a deployed Night (NIGHT-14b) ${base}: ${bad.length ? 'NOT A PASS — '+bad.length+' problem(s)' : 'PASS'}`)); for(const n of notes) out(clean('    '+n)); for(const b of bad.slice(0,10)) out(clean('    '+b));
  return bad.length; }
{ const i=argv.indexOf('--precache-url'); if(i>=0){ const f=await precacheUrlRow(argv[i+1], argv.includes('--phone')); out(`[smoke] --precache-url: ${f ? 'NOT A PASS' : 'PASS'} (the deployed Night only; not a verdict of the whole test)`); process.exit(f ? 1 : 0); } }
/* --only app@prefix [--repeat N] (NIGHT-3): one repo-tree page, N times — a diagnosis of one target; it is never a pass of the whole test */
/* --precache DIR (NIGHT-14): only the precache rows, on a built Night tree — a diagnosis, never a verdict of the whole test */
/* --light-precache (LIGHT-10): builds Light's production tree and runs only its offline row — a diagnosis, never a verdict of the whole test */
if(argv.includes('--light-precache')){ const f=await lightPrecacheRow(build('light','production')); out(`[smoke] --light-precache: ${f?'failed':'ok'} (a diagnosis, not a verdict of the whole test)`); process.exit(f?1:0); }
{ const i=argv.indexOf('--precache'); if(i>=0){ const f=await precacheRows(path.resolve(ROOT, argv[i+1])); out(`[smoke] --precache ${argv[i+1]}: ${f?'failed':'ok'} (a diagnosis, not a verdict of the whole test)`); process.exit(f?1:0); } }
{ const i=argv.indexOf('--only'); if(i>=0){ const list=argv[i+1].split(',').map(x=>x.split('@')), j=argv.indexOf('--repeat'), N=j>=0 ? +argv[j+1] : 1; let f=0;
    for(let k=0;k<N;k++) for(const [app,prefix] of list){ const t0=Date.now(), b=await run(app,ROOT,prefix||'/'); out(`[smoke] --only ${app}@${prefix||'/'} ${k+1}/${N}: ${b.length?'stalled or failed':'ok'} in ${((Date.now()-t0)/1000).toFixed(0)} s`); if(b.length) f++; }
    out(`[smoke] --only ${argv[i+1]}: ${f} of ${N*list.length} failed (a diagnosis, not a verdict of the whole test)`); process.exit(f?1:0); } }
/* SPACE-5: the client link's tree (Vercel production: the release edition, no probes; root and a sub-folder; a precache list) and its preview */
async function spaceBuilt(){ let f=0; const prev=build('space','preview'), dep=build('space','deploy'), ed=await readFile(path.join(dep,'core/edition.js'),'utf8');
  for(const d of [prev, dep]){ writeFileSync(path.join(d,'apps/space/pure/lickey.js'), testKeyJs()); rehashPrecache(d); }   // SPACE-31: the built stands trust the test key (their precache rehashed to match)
  if(!/EDITION='release'/.test(ed)){ out('[smoke] space deploy: NOT A PASS — not the release edition'); f++; }
  for(const prefix of ['/','/some/sub/']) if((await run('space',dep,prefix,false,false)).length) f++;
  if((await run('space',prev,'/')).length) f++; f+=await probeGate('space',dep,false); f+=await probeGate('space',prev,true);
  if(!/const PRECACHE=\{"version"/.test(readFileSync(path.join(dep,'sw.js'),'utf8'))){ out('[smoke] space deploy: NOT A PASS — its sw.js carries no precache list'); f++; }
  f+=await spacePrecacheRow(dep);   // SPACE-20
  return f; }
/* --jam (JAM-1): only Jam — its repo page (root and a sub-folder) and its built trees, offline included; a diagnosis, never a verdict of the whole test */
if(argv.includes('--jam')){ let f=0; for(const prefix of ['/','/some/sub/']) if((await run('jam',ROOT,prefix)).length) f++;
  const prod=build('jam','production'), prev=build('jam','preview'); for(const prefix of ['/','/some/sub/']) if((await run('jam',prod,prefix)).length) f++;
  if((await run('jam',prev,'/')).length) f++; f+=await probeGate('jam',prod,false); f+=await probeGate('jam',prev,true); f+=await lightPrecacheRow(prod, 'jam');
  out(`[smoke] --jam: ${f ? 'NOT A PASS — '+f+' target(s) failed' : 'PASS — Jam from the repo and built, offline'} (Jam only, not a verdict of the whole test)`); process.exit(f ? 1 : 0); }
/* --space (SPACE-5): only Space — its repo page (root and a sub-folder) and its built trees; a diagnosis before a Space publish, never a verdict of the whole test */
if(argv.includes('--space')){ let f=0; for(const prefix of ['/','/some/sub/']) if((await run('space',ROOT,prefix)).length) f++; f+=await spaceBuilt();
  out(`[smoke] --space: ${f ? 'NOT A PASS — '+f+' target(s) failed' : 'PASS — Space from the repo and built'} (Space only, not a verdict of the whole test)`); process.exit(f ? 1 : 0); }
for(const app of ['full','night','light','space','jam']) for(const prefix of ['/','/some/sub/']) if((await run(app,ROOT,prefix)).length) fails++;   // JAM-1: + Jam   // LIGHT-2: + Light   // SPACE-5: + Space
if((await run('night',ROOT,'/',false,false,'?release')).length) fails++;   // NIGHT-7b: ?release on Live Server = the players' settings
if((await statsPage('repo tree',ROOT)).length) fails++;
if((await roomPage('repo tree',ROOT,'/apps/night/')).length) fails++;
if((await tailPill('repo tree',ROOT,'/apps/night/')).length) fails++;
if((await bedPill('repo tree',ROOT,'/apps/night/')).length) fails++;   // NIGHT-4
for(const app of ['full','night']) if((await panelGate(`${app}, repo tree`,ROOT,`/apps/${app}/`,true)).length) fails++;
if(!NO_CONTROL){ const c=await panelGate('CONTROL (its file refused)',ROOT,'/apps/night/',true,'calpanel.js'); out(`[smoke] CONTROL (the panel without its file must fail): ${c.length?'caught':'NOT caught'}`); if(!c.length) fails++; }
if(!NO_CONTROL){ const c=await roomPage('CONTROL (its sums refused)',ROOT,'/apps/night/','headroom-calc.js'); out(`[smoke] CONTROL (the headroom page without its sums must fail): ${c.length?'caught':'NOT CAUGHT — the test cannot fail'}`); if(!c.length) fails++; }
if(!NO_CONTROL){ const c=await statsPage('CONTROL (its sums refused)',ROOT,'handstats-calc.js'); const caught=c.length>0; out(`[smoke] CONTROL (the measuring page without its sums must fail): ${caught?'caught':'NOT CAUGHT — the test cannot fail'}`); if(!caught) fails++; }
let prodFull=null;
if(BUILD){ fails+=await redirectCheck();
  for(const app of ['full','night']){ const prod=build(app,'production'), prev=build(app,'preview'); if(app==='full') prodFull=prod;
    for(const prefix of ['/','/some/sub/']) if((await run(app,prod,prefix)).length) fails++;
    if((await run(app,prev,'/')).length) fails++;
    fails+=await probeGate(app,prod,false); fails+=await probeGate(app,prev,true);
    if((await statsPage(`${app} preview`,prev)).length) fails++; fails+=await statsAbsent(prod);
    if(app==='night'){ if((await roomPage('night preview',prev,'/')).length) fails++; if((await tailPill('night preview',prev,'/')).length) fails++; if((await bedPill('night preview',prev,'/')).length) fails++; fails+=await roomAbsent(prod); }
    if((await panelGate(`${app} preview`,prev,'/',true)).length) fails++; if((await panelGate(`${app} production`,prod,'/',false)).length) fails++; }
  for(const app of ['light','jam']){ const prod=build(app,'production'), prev=build(app,'preview');   // LIGHT-7: Light's trees (production pruned to what it loads); JAM-1: Jam's the same way
    for(const prefix of ['/','/some/sub/']) if((await run(app,prod,prefix)).length) fails++;
    if((await run(app,prev,'/')).length) fails++;
    fails+=await probeGate(app,prod,false); fails+=await probeGate(app,prev,true); fails+=await lightPrecacheRow(prod, app); }   // LIGHT-10: offline
  if((await run('night',build('night','release'),'/',false,false)).length) fails++;
  { const dep=build('night','deploy'), ed=await readFile(path.join(dep,'core/edition.js'),'utf8');   // NIGHT-7: the tree Vercel's production makes for Night: the release edition, no probes
    if(!/EDITION='release'/.test(ed)){ out('[smoke] night deploy: NOT A PASS — not the release edition'); fails++; }
    if((await run('night',dep,'/',false,false)).length) fails++; fails+=await probeGate('night',dep,false);
    fails+=await precacheRows(dep); fails+=await updateRows(dep); }   // NIGHT-14, NIGHT-14d
  fails+=await spaceBuilt(); }
if(!NO_CONTROL){ const c=await run('full',prodFull||ROOT,'/',true); const caught=c.some(x=>/ks-worklet/.test(x));
  out(`[smoke] CONTROL (a missing worklet must fail): ${caught?'caught':'NOT CAUGHT — the test cannot fail'}`); if(!caught) fails++; }
out(`[smoke] ${fails?'NOT A PASS — '+fails+' target(s) failed':'PASS — every target loaded, control caught'}`);
process.exit(fails?1:0);
