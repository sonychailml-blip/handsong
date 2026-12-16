/* JAM-1 — JAM'S SCREENS, CAPTURED (a dev tool: its own static server, a fresh headless Chrome with the fake camera AND the fake microphone — Chrome's
   test beep — never the person's browser data). Writes tools/.out/jam1/snap-<viewport>-<screen>.png and prints one line per step:
   the start card; after Play, the card that asks once; «Listen with the microphone» (the fake microphone really opened: the source reads 'mic', the
   level moves); then the microphone stopped and a C major progression fed through the app's own hearing step (the probe's spectra): the pill
   names the key and chord, the field follows, the chord glows; the controls with Jam's line; the listening sheet; JAM-8: the lesson's Part 3 (heard,
   then its second step). Every wait has an upper limit.
     node tools/jam-snap.mjs            laptop 1280×800 and phone 390×844
     node tools/jam-snap.mjs --glow     JAM-2: the chord's glow (a teal frame) in both fields, two notes drawn as played (E: in the C chord, D: not)
                                        → tools/.out/jam2/glow-<viewport>-<field>.png */
import http from 'node:http';
import { readFile, mkdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';

const GLOW=process.argv.includes('--glow'), ROOT=path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), OUT=path.join(ROOT,'tools','.out', GLOW ? 'jam2' : 'jam1');
const MIME={ '.html':'text/html; charset=utf-8', '.js':'text/javascript; charset=utf-8', '.mjs':'text/javascript; charset=utf-8', '.json':'application/json; charset=utf-8', '.css':'text/css; charset=utf-8',
  '.png':'image/png', '.jpg':'image/jpeg', '.svg':'image/svg+xml', '.woff2':'font/woff2', '.wasm':'application/wasm', '.task':'application/octet-stream' };
const srv=http.createServer(async (q,r)=>{ let p=decodeURIComponent(new URL(q.url,'http://x').pathname); if(p.endsWith('/')) p+='index.html';
  try{ const b=await readFile(path.join(ROOT,p)); r.writeHead(200,{ 'content-type':MIME[path.extname(p).toLowerCase()]||'application/octet-stream', 'cache-control':'no-store' }); r.end(b); }catch(e){ r.writeHead(404); r.end(); } });
await new Promise(res=>srv.listen(0,'127.0.0.1',res)); const origin=`http://127.0.0.1:${srv.address().port}`;
await mkdir(OUT, { recursive:true });
const browser=await chromium.launch({ channel:'chrome', headless:true, args:['--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream','--autoplay-policy=no-user-gesture-required','--disable-background-timer-throttling','--disable-renderer-backgrounding'] });
let bad=0; const say=(ok, s)=>{ if(!ok) bad++; console.log(`[jam-snap] ${ok ? 'ok  ' : 'FAIL'} ${s}`); };
const until=async (p, fn, arg, ms)=>{ const t0=Date.now(); while(Date.now()-t0<ms){ if(await p.evaluate(fn, arg).catch(()=>false)) return true; await new Promise(r=>setTimeout(r,200)); } return false; };
/* JAM-2: C major, the C chord glowing; a hand drawn on E (in the chord) and one on D (not) — nothing sounds (boot's lightHandsShownDbg) */
async function glowShots(p, name, shot){
  await p.evaluate(async ()=>{ (await import('/apps/light/controls.js')).applyHeard(0, 'major'); const D=await import('/apps/light/draw.js'); D.setLightGlow(new Set([0,4,7])); D.setLightDim([1,5,8]); });   // JAM-3: the Help's avoid notes over C dimmed
  for(const field of ['rect','rows']){
    const r=await p.evaluate(async field=>{ const Cn=await import('/apps/light/controls.js'), B=await import('/apps/light/boot.js'),
        Sc=await import('/core/scales.js'), St=await import('/core/state.js');
      Cn.setField(field); const s=Sc.CUR(), pc=deg=>((Sc.viewKey(s)+Sc.IVX(s)[deg])%12+12)%12, want=[4,2], hands=[];
      if(Sc.rectGrid()){ const RL=Sc.rectLayout(), base=Sc.rectBase(St.rectOctReg('ld')), mid=Math.floor(RL.bands/2)-RL.regBands;
        for(const [wi, w] of want.entries()){ let best=null; const aim=mid+2*wi; for(let r=0;r<RL.bands-RL.regBands;r++) for(let f=0;f<RL.k;f++){ const g=r*RL.k+f, n=Sc.rectNoteAt(g,base); if(pc(n.deg)===w && (!best || Math.abs(r-aim)<Math.abs(best.r-aim))) best={ r, g, deg:n.deg, f }; }
          if(best) hands.push({ key:'h'+w, play:true, pinch:true, zone:'ld', fn:'note', fing:{ [best.f]:{ slot:best.g, deg:best.deg } }, lm:null }); } }
      else for(const w of want){ const deg=Sc.IVX(s).findIndex((_,d)=>pc(d)===w); hands.push({ key:'h'+w, play:true, pinch:true, zone:'ld', fn:'note', fing:{ 0:{ slot:-1, deg } }, lm:null }); }
      const pic=document.createElement('canvas'); pic.width=1280; pic.height=720; const g=pic.getContext('2d'), rg=g.createRadialGradient(640,330,40,640,360,760);   // a dim room, not the fake camera's green
      rg.addColorStop(0,'#6b5a4c'); rg.addColorStop(0.45,'#3a332d'); rg.addColorStop(1,'#16130f'); g.fillStyle=rg; g.fillRect(0,0,1280,720);
      g.fillStyle='#2a2420'; g.beginPath(); g.ellipse(640,330,120,150,0,0,Math.PI*2); g.fill(); g.fillRect(470,470,340,260);
      B.lightHandsShownDbg(hands, pic); return { rect:Sc.rectGrid(), hands:hands.length }; }, field);
    await p.waitForTimeout(450); await shot(field);
    say(r.hands===2 && r.rect===(field==='rect'), `${name} ${field}: two notes drawn`); }
  await p.evaluate(async ()=>{ (await import('/apps/light/boot.js')).lightHandsShownDbg(null); });
}
try{
  for(const [name, vp] of [['laptop', { width:1280, height:800 }], ['phone', { width:390, height:844 }]]){
    const ctx=await browser.newContext({ viewport:vp, deviceScaleFactor: name==='phone' ? 2 : 1, locale: name==='phone' ? 'ru-RU' : 'en-US' });   // both languages seen await ctx.grantPermissions(['camera','microphone'], { origin });
    const p=await ctx.newPage(); const shot=async s=>{ await p.screenshot({ path:path.join(OUT, `${GLOW ? 'glow' : 'snap'}-${name}-${s}.png`) }); };
    await p.goto(origin+'/apps/light/index.html?jam'); await p.waitForSelector('#startBtn', { state:'visible', timeout:60e3 }); await p.waitForTimeout(800); await shot('1-start');
    await p.click('#startBtn');
    say(await until(p, async ()=>{ const B=await import('/apps/light/boot.js'); return B.lightStarted(); }, null, 120e3), `${name}: started`);
    await p.evaluate(async ()=>{ (await import('/apps/light/learn.js')).learnEnd(); localStorage.setItem('handsong.light.jamLearn','1'); });   // the first start's lesson (the card waits for its end); JAM-8: Part 3 shown at the end only
    say(await until(p, ()=>!document.getElementById('jamAsk').hidden, null, 15e3), `${name}: the card asks what to listen to`); await p.waitForTimeout(300); await shot('2-ask');
    if(GLOW){ await p.click('#jamAskLater'); await glowShots(p, name, shot); await ctx.close(); continue; }
    await p.click('#jamAskMic');
    const mic=await until(p, async ()=>{ const L=await import('/apps/light/listen.js'); return L.listenKind()==='mic' && L.listenLevel()>-100; }, null, 15e3);
    const lv=await p.evaluate(async ()=>{ const L=await import('/apps/light/listen.js'); return { kind:L.listenKind(), level:Math.round(L.listenLevel()), err:L.listenError() }; });
    say(mic, `${name}: the fake microphone opened and heard (${JSON.stringify(lv)})`); await p.waitForTimeout(1200); await shot('3-mic');
    const r=await p.evaluate(async ()=>{ const L=await import('/apps/light/listen.js'), F=await import('/tools/probes/light/listen.js'); L.listenStop(); L.listenResetDbg(); F.feed(F.C_MAJ, 10); F.feed(F.C_MAJ, 0.6);
      await new Promise(r=>setTimeout(r, 600)); const S=await import('/core/state.js'), J=await import('/apps/light/jam.js'); return { key:L.listenState().key, scale:S.scaleId, tonic:S.tonic, pill:J.jamDbg().pill }; });
    say(r.key && r.key.tonic===0 && !r.key.minor && r.scale==='major-penta' && r.tonic===0, `${name}: C major fed → ${JSON.stringify(r)}`);
    await p.waitForTimeout(300); await shot('4-heard');
    await p.evaluate(async ()=>{ (await import('/apps/light/controls.js')).lightControlsOpenDbg('listen'); }); await p.waitForTimeout(500); await shot('5-sheet');
    await p.evaluate(async ()=>{ (await import('/apps/light/controls.js')).lightControlsOpenDbg(null); }); await p.waitForTimeout(900); await shot('6-controls');
    /* JAM-8: the lesson's Part 3 over the heard C chord — it passes «Jam is listening» by itself and asks for a glowing note */
    await p.evaluate(async ()=>{ localStorage.removeItem('handsong.light.jamLearn'); (await import('/apps/light/learn.js')).learnBegin('jhear'); });
    const lz=await until(p, async ()=>{ const D=(await import('/apps/light/learn.js')).learnDbg(); return D.st && D.st.step==='jglow' && !D.st.ok; }, null, 8e3);
    const la=await p.evaluate(async ()=>(await import('/apps/light/learn.js')).learnDbg().a); say(lz && la && !/jam\.learn/.test(la), `${name}: the lesson with music — heard, then «${la}»`); await p.waitForTimeout(400); await shot('7-lesson');
    await ctx.close(); }
}finally{ await browser.close(); srv.close(); }
console.log(`[jam-snap] ${bad ? 'NOT A PASS — '+bad+' step(s) failed' : 'PASS'} — captures in tools/.out/${GLOW ? 'jam2' : 'jam1'}/`);
process.exit(bad ? 1 : 0);
