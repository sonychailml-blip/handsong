/* LIGHT-17 — LIGHT PLAYED BY HANDS, RECORDED BY ITS OWN CLIP BUTTON (dev tool; nothing here ships; Light itself is not changed).
     node tools/perform/perform.mjs <piece> [--fmt land|port|both] [--dry] [--end-only: redraw the closing card]
   Light's page (own server, headless Chrome, a fake camera showing a dark warm ground) is started with Play as a person would; MediaPipe's
   answer for each camera frame is replaced, inside this page only, by the hands the performer (tools/perform/live.js) plans for that moment
   from the piece (tools/perform/pieces/<piece>.mjs). Light then plays, draws and records as always: the clip button, 3-2-1, the clip saved
   as a download → tools/.out/videos/<piece>-<land|port>.mp4. Then: Light's note calls checked against the score, the clip's sound measured,
   four frames saved beside it (…-f1.jpg …). Formats: land 1920 × 1080, port 1080 × 1920. Every wait has an upper limit and fails there. */
import http from 'node:http';
import { readFile, writeFile, mkdir, stat, unlink, rename } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';

const ROOT=path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const argv=process.argv.slice(2), PIECE=argv.find(a=>!a.startsWith('--')), DRY=argv.includes('--dry');
const FMT=(argv.includes('--fmt') ? argv[argv.indexOf('--fmt')+1] : 'both');
if(!PIECE){ console.log('usage: node tools/perform/perform.mjs <piece> [--fmt land|port|both] [--dry]'); process.exit(2); }
const WORK=path.join(ROOT,'tools/.out/perform'), PW=path.join(WORK, PIECE||'_'), OUT= PIECE&&PIECE.startsWith('_') ? PW : path.join(ROOT,'tools/.out/videos',PIECE||'_');   // a clip's folder: tools/.out/videos/<piece>/ (both formats + post.md); measuring runs (_name), shots and sound → perform/<piece>/   // finished clips → videos/; measuring runs (_name), shots and sound → perform/<piece>/
const opt=k=>argv.includes(k) ? argv[argv.indexOf(k)+1] : null, HEADED=argv.includes('--headed'), SCALE=+(opt('--scale')||0.6667), UNTIL=+(opt('--until')||0);
const VIEW={ land:{ width:Math.round(1920*SCALE), height:Math.round(1080*SCALE) }, port:{ width:Math.round(1080*SCALE), height:Math.round(1920*SCALE) } };
const log=s=>console.log('[perform] '+s);
const MIME={ '.html':'text/html; charset=utf-8', '.js':'text/javascript; charset=utf-8', '.mjs':'text/javascript; charset=utf-8', '.css':'text/css; charset=utf-8',
  '.json':'application/json', '.webmanifest':'application/manifest+json', '.png':'image/png', '.svg':'image/svg+xml', '.woff2':'font/woff2', '.wasm':'application/wasm',
  '.mp4':'video/mp4', '.webm':'video/webm', '.jpg':'image/jpeg', '.task':'application/octet-stream' };
function serve(){
  const srv=http.createServer(async (q,r)=>{ try{ const u=new URL(q.url,'http://x'); let f=path.join(ROOT,decodeURIComponent(u.pathname)); if(!f.startsWith(ROOT)){ r.writeHead(403); r.end(); return; }
    if((await stat(f)).isDirectory()) f=path.join(f,'index.html');
    const b=await readFile(f); r.writeHead(200,{ 'content-type':MIME[path.extname(f).toLowerCase()]||'application/octet-stream', 'cache-control':'no-store' }); r.end(b); }
    catch(e){ r.writeHead(404); r.end(); } });
  return new Promise(res=>srv.listen(0,'127.0.0.1',()=>res(srv)));
}
/* the fake camera's picture: a still, dark warm ground (Light's start colours, lighter — Light dims the camera picture), 1280 × 720 at 60 fps */
async function background(file, fps){
  if(existsSync(file)) return;
  const w=1280, h=720, Y=Buffer.alloc(w*h), U=Buffer.alloc(w*h/4), V=Buffer.alloc(w*h/4);
  const rgb=(x,y)=>{ const dx=(x/w-0.5)*1.25, dy=(y/h-0.42), d=Math.min(1, Math.hypot(dx,dy)/0.75), k=1-d*d*(3-2*d);
    const a=[22,18,15], b=[78,62,48]; return a.map((v,i)=>v+(b[i]-v)*k); };
  for(let y=0;y<h;y++) for(let x=0;x<w;x++){ const [r,g,b]=rgb(x,y); Y[y*w+x]=Math.round(0.299*r+0.587*g+0.114*b);
    if(!(x&1) && !(y&1)){ const i=(y>>1)*(w>>1)+(x>>1); U[i]=Math.round(128-0.168736*r-0.331264*g+0.5*b); V[i]=Math.round(128+0.5*r-0.418688*g-0.081312*b); } }
  const fr=Buffer.concat([Buffer.from('FRAME\n'), Y, U, V]);
  await writeFile(file, Buffer.concat([Buffer.from(`YUV4MPEG2 W${w} H${h} F${fps}:1 Ip A1:1 C420jpeg\n`), fr, fr]));
}
/* the founder (2026-11-30): the hands stay in the frame (so they play softer) and the clip's loudness is set afterwards — two-pass loudness
   normalisation to −14 LUFS (where YouTube, TikTok and Instagram bring every clip), true peak ≤ −1.5 dBTP, linear when the headroom allows; the
   picture is copied untouched. Returns the measured input and output loudness, or { err } */
const FFMPEG=existsSync('C:/ffmpeg/bin/ffmpeg.exe') ? 'C:/ffmpeg/bin/ffmpeg.exe' : 'ffmpeg', LUFS=-14, TP=-1.5;
/* the founder (2026-11-30): an opening line for the first seconds and a closing card, English only. Both drawn by tools/perform/card.html in
   Handsong's look (our own fonts), then put on the finished clip by ffmpeg: the line on top for 2.7 s (fading out), the card appended for 2.4 s
   (fading in, silent). The performance itself is untouched. Returns null or { err } */
const HOOK_DEFAULT='Played in the air — no instrument', END_S=2.4;
/* a piece's captions ({ beat, beats, text, sub }) in clip seconds: the clip starts at the plan's 0 (lead seconds before beat 0) */
const capsOf=piece=>(piece.captions||[]).map(c=>{ const spb=60/piece.bpm, lead=piece.lead??1.2; return { t0:lead+c.beat*spb, t1:lead+(c.beat+c.beats)*spb, text:c.text, sub:c.sub }; });
/* the closing card's words: a piece with `lesson` ('mode') is not on the songs page, so its card sends to the app itself */
const endOf=piece=>piece.lesson ? `&text=${encodeURIComponent(`Try this ${piece.lesson} yourself — free, in your browser`)}&url=play.handsong.app` : '';
async function brandClip(ctx, file, W, H, hook, caps=[], endQ=''){   // LIGHT-24: caps — [{ t0, t1, text, sub }] in clip seconds, each shown while it lasts
  const pg=await ctx.newPage(), png=k=>file.replace(/\.\w+$/, `.${k}.png`);
  try{ await pg.setViewportSize({ width:W, height:H });
    for(const [k,q] of [['end',endQ],['hook','&text='+encodeURIComponent(hook)], ...caps.map((c,i)=>[`cap${i}`, `&text=${encodeURIComponent(c.text)}&sub=${encodeURIComponent(c.sub||'')}`])]){
      await pg.goto(`${base}/tools/perform/card.html?kind=${k.startsWith('cap') ? 'cap' : k}&w=${W}&h=${H}${q}`, { timeout:30000 });
      await pg.waitForFunction(()=>document.body.dataset.ready==='1', null, { timeout:15000 });
      await pg.locator('#c').screenshot({ path:png(k), omitBackground:k!=='end' }); } }
  finally{ await pg.close(); }
  const tmp=file.replace(/(\.\w+)$/, '.br$1'), fc=[
    '[0:v]fps=30,format=yuv420p[v0]', '[2:v]format=rgba,fade=t=out:st=2.2:d=0.5:alpha=1[hk]', "[v0][hk]overlay=0:0:enable='lte(t,2.7)'[vh0]",
    ...caps.map((c,i)=>`[${4+i}:v]format=rgba[c${i}];[vh${i}][c${i}]overlay=0:0:enable='between(t,${c.t0.toFixed(2)},${c.t1.toFixed(2)})'[vh${i+1}]`), `[vh${caps.length}]null[v0h]`,
    '[1:v]fps=30,format=yuv420p,fade=t=in:st=0:d=0.35[v1]', '[0:a]aformat=sample_rates=48000:channel_layouts=stereo[a0]', '[3:a]aformat=sample_rates=48000:channel_layouts=stereo[a1]',
    '[v0h][a0][v1][a1]concat=n=2:v=1:a=1[v][a]' ].join(';');
  const r=spawnSync(FFMPEG, ['-hide_banner','-loglevel','error','-y','-i',file,'-loop','1','-t',String(END_S),'-i',png('end'),'-loop','1','-t','3','-i',png('hook'),
    '-f','lavfi','-t',String(END_S),'-i','anullsrc=r=48000:cl=stereo', ...caps.flatMap((c,i)=>['-loop','1','-t',String(Math.ceil(c.t1+1)),'-i',png(`cap${i}`)]),'-filter_complex',fc,'-map','[v]','-map','[a]','-c:v','libx264','-preset','medium','-crf','18','-pix_fmt','yuv420p',
    '-c:a','aac','-b:a','192k','-movflags','+faststart',tmp], { encoding:'utf8', maxBuffer:32<<20 });
  for(const k of ['end','hook', ...caps.map((c,i)=>`cap${i}`)]) await unlink(png(k)).catch(()=>{});
  if(r.status!==0) return { err:'ffmpeg: '+String(r.stderr||'').slice(-400) };
  await rename(tmp, file); return null;
}
/* --end-only: a finished clip's closing card redrawn in place (its last END_S seconds); the performance's sound is copied */
async function endClip(ctx, file, W, H, endQ){
  const D=parseFloat(spawnSync(FFMPEG.replace(/ffmpeg(.exe)?$/, 'ffprobe$1'), ['-v','error','-select_streams','v:0','-show_entries','stream=duration','-of','csv=p=0',file], { encoding:'utf8' }).stdout);
  if(!(D>END_S)) return { err:'no duration' };
  const pg=await ctx.newPage(), png=file+'.end.png', tmp=file.slice(0,-4)+'.br.mp4', at=D-END_S;
  try{ await pg.setViewportSize({ width:W, height:H }); await pg.goto(`${base}/tools/perform/card.html?kind=end&w=${W}&h=${H}${endQ}`, { timeout:30000 });
    await pg.waitForFunction(()=>document.body.dataset.ready==='1', null, { timeout:15000 }); await pg.locator('#c').screenshot({ path:png }); } finally{ await pg.close(); }
  const r=spawnSync(FFMPEG, ['-hide_banner','-loglevel','error','-y','-i',file,'-loop','1','-framerate','30','-t',String(END_S+0.1),'-i',png,'-filter_complex',
    `[1:v]format=yuv420p,fade=t=in:st=0:d=0.35,setpts=PTS+${at.toFixed(3)}/TB[e];[0:v][e]overlay=0:0:enable='gte(t,${(at-0.01).toFixed(3)})':eof_action=repeat[v]`,'-map','[v]','-map','0:a','-c:v','libx264','-preset','medium','-crf','17','-pix_fmt','yuv420p','-c:a','copy','-t',String(D),'-movflags','+faststart',tmp], { encoding:'utf8', maxBuffer:32<<20 });
  await unlink(png).catch(()=>{}); if(r.status!==0) return { err:'ffmpeg: '+String(r.stderr||'').slice(-400) };
  await rename(tmp, file); return null;
}
async function loudnessFix(file){
  const tmp=file.replace(/(\.\w+)$/, '.ln$1');
  const r1=spawnSync(FFMPEG, ['-hide_banner','-nostats','-i',file,'-af',`loudnorm=I=${LUFS}:TP=${TP}:LRA=11:print_format=json`,'-f','null','-'], { encoding:'utf8', maxBuffer:32<<20 });
  const j=/\{[\s\S]*\}/.exec(r1.stderr||''); if(r1.status!==0 || !j) return { err:'ffmpeg (pass 1): '+String(r1.stderr||'').slice(-300) };
  const m=JSON.parse(j[0]);
  const af=`loudnorm=I=${LUFS}:TP=${TP}:LRA=11:measured_I=${m.input_i}:measured_TP=${m.input_tp}:measured_LRA=${m.input_lra}:measured_thresh=${m.input_thresh}:offset=${m.target_offset}:linear=true:print_format=json`;
  const r2=spawnSync(FFMPEG, ['-hide_banner','-nostats','-y','-i',file,'-af',af,'-ar','48000','-c:v','copy','-c:a','aac','-b:a','192k',tmp], { encoding:'utf8', maxBuffer:32<<20 });
  const j2=/\{[\s\S]*\}/.exec(r2.stderr||''); if(r2.status!==0 || !j2) return { err:'ffmpeg (pass 2): '+String(r2.stderr||'').slice(-300) };
  const m2=JSON.parse(j2[0]); await rename(tmp, file);
  return { inI:+m.input_i, inTP:+m.input_tp, outI:+m2.output_i, outTP:+m2.output_tp, type:m2.normalization_type };
}
/* the post for the clip: the piece's own words (title, hook, how to play, the music's source, tags) + the lesson read from Light (describe.js) */
const LINK='https://play.handsong.app';
function postOf(piece, D, song){
  const P=piece.post||{}, warn=[], len={}, parts=[`# ${piece.title} — posts (written by tools/perform/perform.mjs; edit the piece file, not this file)`, ''];
  if(!P.en) warn.push('the piece has no post texts (post.en)');
  for(const L of ['en']){ const p=P[L]||{}, d=D[L], c=[];   // the founder: the clips are posted in English only
    c.push(p.hook||''); c.push(''); c.push(song && song.ok ? `▶ ${piece.lesson ? `Try this ${piece.lesson}` : 'Play this song'} yourself, free, in your browser: ${LINK}/?song=${song.id}` : '▶ Play it yourself, free, in your browser: '+LINK); c.push('');
    c.push(d.w.settings+':'); for(const l of d.lines) c.push('• '+l); c.push('');
    c.push(d.w.before+':'); d.pre.forEach((l,i)=>c.push(`${i+1}. ${l}`)); c.push('');
    c.push(d.w.notes+':'); for(const side of ['L','R']){ const n=d.notes[side]; if(!n) continue; c.push(`${side==='L' ? d.w.left : d.w.right}${n.legend ? ` — ${n.legend}` : ''}:`); for(const r of n.rows) c.push('  '+r); }
    if(p.how){ c.push(''); c.push(p.how); }
    if(p.credit){ c.push(''); c.push(p.credit); }
    const tags=(P.tags||[]).map(x=>'#'+x).join(' '); c.push(''); c.push(tags);
    const cap=c.join('\n'); len[L]=cap.length; if(cap.length>2200) warn.push(`${L}: the caption is ${cap.length} characters (Instagram and TikTok take 2200)`);
    if((p.title||'').length>100) warn.push(`${L}: the title is over 100 characters (YouTube)`);
    if((P.tags||[]).length>15) warn.push('more than 15 tags');
    parts.push(`**Title (YouTube):** ${p.title||''}`, '', '**Caption (YouTube description, TikTok, Instagram):**', '', '```', cap, '```', ''); }
  parts.push('## Files', '', `- \`handsong-${piece.id}-port.mp4\` — TikTok, Instagram Reels, YouTube Shorts`, `- \`handsong-${piece.id}-land.mp4\` — YouTube`, '');
  return { text:parts.join('\n'), len, warn };
}
const until=async (page, fn, arg, ms, what)=>{ const t0=Date.now(); for(;;){ const v=await page.evaluate(fn, arg); if(v) return v; if(Date.now()-t0>ms) throw new Error(`timed out after ${ms} ms: ${what}`); await new Promise(r=>setTimeout(r,200)); } };

await mkdir(OUT,{ recursive:true }); await mkdir(PW,{ recursive:true });
const FPS=+(opt('--fps')||60), BG=path.join(WORK,`bg-1280x720-${FPS}.y4m`); await background(BG, FPS);
const srv=await serve(), base=`http://127.0.0.1:${srv.address().port}`;
const args=['--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream','--use-file-for-fake-video-capture='+BG,'--autoplay-policy=no-user-gesture-required',
  '--disable-background-timer-throttling','--disable-backgrounding-occluded-windows','--disable-renderer-backgrounding','--disable-features=CalculateNativeWinOcclusion'];
if(HEADED) args.push('--window-position=-2600,0','--window-size=2000,2100');   // a real window (the GPU draws), off the screen
const browser=await chromium.launch({ channel:'chrome', headless:!HEADED, args });
let failed=false;
try{
  for(const fmt of FMT==='both' ? ['land','port'] : [FMT]){
    const ctx=await browser.newContext({ viewport:VIEW[fmt], screen:VIEW[fmt], deviceScaleFactor:1, acceptDownloads:true, locale:'en-US' });
    if(argv.includes('--end-only')){
      const file=path.join(OUT, `handsong-${PIECE}-${fmt}.mp4`), v=VIEW[fmt], piece0=(await import(`./pieces/${PIECE}.mjs`)).default, e=await endClip(ctx, file, v.width, v.height, endOf(piece0));
      if(e){ log('  END '+e.err); failed=true; } else log(`  ${fmt}: the closing card redrawn`); await ctx.close(); continue; }
    if(argv.includes('--brand-only')){   // an already recorded clip of this piece: the opening line, the closing card and the loudness, once (never on a branded file)
      const file=path.join(OUT, `handsong-${PIECE}-${fmt}.mp4`), pr=spawnSync(FFMPEG.replace(/ffmpeg(.exe)?$/, 'ffprobe$1'), ['-v','error','-select_streams','v:0','-show_entries','stream=width,height','-of','csv=p=0',file], { encoding:'utf8' });
      const [W,H]=String(pr.stdout||'').trim().split(',').map(Number); if(!(W>0&&H>0)){ log('  BRAND: cannot read '+file); failed=true; await ctx.close(); continue; }
      const piece0=(await import(`./pieces/${PIECE}.mjs`)).default, br=await brandClip(ctx, file, W, H, (piece0.post && piece0.post.en && piece0.post.en.overlay) || HOOK_DEFAULT, [], endOf(piece0));
      if(br){ log('  BRAND '+br.err); failed=true; } else { const ln=await loudnessFix(file); log(`  ${fmt}: opening line and closing card added; loudness ${ln.err ? 'FAILED '+ln.err : ln.outI+' LUFS'}`); if(ln.err) failed=true; }
      await ctx.close(); continue; }
    await ctx.grantPermissions(['camera'], { origin:base });
    /* a returning person: the teaching cards seen, the hand setup offered, the clip hint shown (they would cover the picture) */
    await ctx.addInitScript(()=>{ try{ localStorage.setItem('handsong.light.lightCards','1'); localStorage.setItem('handsong.light.lightHandOffered','1'); localStorage.setItem('handsong.light.lightClipHint','1'); }catch(e){} });
    const page=await ctx.newPage(), errs=[];
    page.on('response', r=>{ if(r.status()>=400 && !r.url().includes('/_vercel/')) errs.push(r.status()+' '+r.url().replace(base,'')); });
    page.on('pageerror', e=>errs.push(String(e))); page.on('console', m=>{ if(m.type()==='error') errs.push(m.text()); });
    /* Play, as a person taps it; MediaPipe's answer → the performer's hands (this page only) */
    const open=async ()=>{ await page.goto(`${base}/apps/light/`, { waitUntil:'load', timeout:60000 });
      await page.evaluate(async ()=>{ const M=await import('/core/vendor/mediapipe/0.10.35/vision_bundle.mjs');
        M.HandLandmarker.prototype.detectForVideo=function(src, ts){ return window.__perfHands ? window.__perfHands(ts) : { landmarks:[], handednesses:[], handedness:[], worldLandmarks:[] }; }; });
      await page.click('#startBtn');
      await until(page, async ()=>{ const b=await import('/apps/light/boot.js'); const d=b.lightBootDbg(); return d.started && d.frames>5; }, null, 120000, 'Light started and camera frames processed'); };
    await open();
    /* the hand setup as a person standing a little back from the camera would have it: its near size kept for this camera; then Light again */
    const near=+(opt('--near')||(fmt==='port' ? 0.15 : 0.2));
    if(near>0){ await page.evaluate(async n=>{ const P=await import('/tools/perform/live.js'); localStorage.setItem('handsong.light.lightHand', JSON.stringify({ [P.calKey()]:{ near:n, noise:0.002 } })); }, near); await open(); }   // LIGHT-18: Light applies the kept setup once the camera is open
    if(argv.includes('--diag')){ const d=await page.evaluate(async ()=>{ const V=await import('/core/vision.js'), v=V.video; let vf=0, raf=0; const t0=performance.now(), p0=V.pumpStats().processed;
        const cb=()=>{ vf++; if(performance.now()-t0<3000) v.requestVideoFrameCallback(cb); }; v.requestVideoFrameCallback(cb);
        await new Promise(r=>{ const f=()=>{ raf++; if(performance.now()-t0<3000) requestAnimationFrame(f); else r(); }; requestAnimationFrame(f); });
        const tr=v.srcObject && v.srcObject.getVideoTracks()[0], st=tr ? tr.getSettings() : {};
        return { vf, raf, processed:V.pumpStats().processed-p0, w:v.videoWidth, h:v.videoHeight, fps:st.frameRate, path:V.pathInfo() }; }); log('  DIAG 3 s: '+JSON.stringify(d)); }
    if(argv.includes('--nopark')) await page.evaluate(async ()=>{ const A=await import('/core/audio.js'); A.setLeanPath(null); });   // measuring: Light without core's park (LIGHT-20 before/after)
    const prep=await page.evaluate(async name=>{ const P=await import('/tools/perform/live.js'), piece=(await import(`/tools/perform/pieces/${name}.mjs`)).default; window.__P=P; return P.prepare(piece); }, PIECE);
    log(`${fmt}: canvas ${prep.W}×${prep.H}, hand setup ${prep.cal ? prep.cal.near : 'none'}, ${prep.notes} notes, ${(prep.durMs/1000).toFixed(1)} s; field L ${prep.range.L}, R ${prep.range.R}`);
    log('  effects now '+JSON.stringify(prep.fx));
    for(const w of prep.warn) log('  WARN '+w);
    for(const c of prep.check) log('  PINCH CHECK '+JSON.stringify(c));
    if(prep.warn.length || prep.check.length) failed=true;
    if(argv.includes('--plan')) await writeFile(path.join(PW, `${fmt}-plan.json`), JSON.stringify(await page.evaluate(()=>window.__P.planDbg())));
    if(prep.durMs>59000){ log('  the piece is longer than Light\'s 60 s clip'); failed=true; }
    if(fmt===(FMT==='both' ? 'land' : FMT) && !PIECE.startsWith('_')){ const D=await page.evaluate(()=>window.__P.describeNow()), piece=(await import(`./pieces/${PIECE}.mjs`)).default;
      const song=await page.evaluate(async id=>{ const S=await import('/apps/light/songs.js'); if(!Object.prototype.hasOwnProperty.call(S.SONGS, id)) return null;
        const ST=await import('/core/state.js'), C=await import('/apps/light/controls.js'), G=await import('/apps/light/gestures.js'), F=await import('/core/gestures/fxhand.js'), e=S.SONGS[id], d=[];
        const fx=k=>{ const p=(F.fxParamsOf(ST.chainKeyOf('ld'), k)||[])[0]; return p ? p.get() : null; };
        if(ST.scaleId!==e.scale) d.push('scale'); if(ST.tonic!==e.key) d.push('key'); if(ST.aRef!==(e.a4||440)) d.push('A4'); if((ST.rectPref==='rows'?'rows':'rect')!==e.field) d.push('field');
        for(const h of ['L','R']){ if(ST.handFn.ld[h]!==e.hands[h]) d.push(h+' function'); if(C.lightTimbreOf(h)!==e.timbre[h]) d.push(h+' sound'); if(G.lightOctShift(h)!==e.oct[h]) d.push(h+' octave'); }
        for(const [k,fid] of [['dly','dly'],['vib','vib'],['trm','trm'],['bri','bright']]) if(Math.abs((fx(fid)??-9)-e.fx[k])>0.002) d.push('fx '+k);
        return { ok:!d.length, diffs:d, id }; }, piece.song||PIECE);   // LIGHT-24: a piece may name its song (piece.song), several clips one link
      if(song && !song.ok){ log('  SONG LINK: apps/light/songs.js «'+song.id+'» differs from the clip: '+song.diffs.join(', ')); failed=true; }
      else if(song) log('  song link: ?song='+song.id+' sets Light up as the clip');
      const md=postOf(piece, D, song); await writeFile(path.join(OUT,'post.md'), md.text); log(`  post.md written (caption ${md.len.en} characters)`); for(const w of md.warn){ log('  POST '+w); failed=true; } }
    if(argv.includes('--post-only')){ await ctx.close(); continue; }
    if(UNTIL) prep.durMs=Math.min(prep.durMs, UNTIL*1000);
    if(DRY){ if(errs.length) log('  PAGE '+[...new Set(errs)].slice(0,8).join(' | ')); await ctx.close(); continue; }
    if(argv.includes('--voices')){ await page.evaluate(()=>{ window.__norec=true; window.__P.arm(); window.__P.voiceWatch(); }); await page.waitForTimeout(prep.durMs);   // diagnostics: the pooled voice behind each fresh note (no verification)
      await writeFile(path.join(PW, `${fmt}-voices.json`), JSON.stringify(await page.evaluate(()=>window.__P.voiceLog))); log('  voices written'); await ctx.close(); continue; }
    if(argv.includes('--norec')){ await page.evaluate(()=>{ window.__norec=true; window.__P.arm(); }); await page.waitForTimeout(prep.durMs);
      const v=await page.evaluate(cut=>window.__P.verify(cut), UNTIL ? UNTIL*1000-3000 : 0); log('  park: '+JSON.stringify(await page.evaluate(async ()=>{ const A=await import('/core/audio.js'); const i=A.leanInfo(); return { park:i.park, parked:i.parked }; }))); await writeFile(path.join(PW, `${fmt}-norec-taps.json`), JSON.stringify(await page.evaluate(()=>window.__P.tapLog()))); log('  rev (got/planned) '+JSON.stringify(v.rev)); log(`  NO RECORDING — notes ${v.matched}/${v.planned}, onset ${v.maxEarly}…+${v.maxLate} ms, extra ${v.extra}; camera frames ${JSON.stringify(v.frames)}`); if(v.missing.length) log('    late or missing '+JSON.stringify(v.missing.slice(0,6))); if(v.extra) log('    extra '+JSON.stringify(v.extraSample.slice(0,4))); await ctx.close(); continue; }
    /* takes, as in a studio: a take passes when every note sounds on pitch and in time; the best take is kept */
    const TAKES=+(opt('--takes')||3); let best=null;
    for(let k=1;k<=TAKES;k++){
      if(k>1){ await page.evaluate(()=>{ const b=document.getElementById('lightClipDone'); if(b && !document.getElementById('lightClip').hidden) b.click(); }); await page.waitForTimeout(1500); }
      await page.evaluate(()=>window.__P.arm());
      await page.evaluate(()=>document.getElementById('lightRecBtn').click());
      await until(page, ()=>window.__P.started()!=null, null, 10000, 'the clip began recording');
      const dlP=page.waitForEvent('download', { timeout:prep.durMs+90000 });
      if(argv.includes('--shots')){ const t0=Date.now(); for(const [i,f] of [0.12,0.4,0.62,0.85].entries()){ const w=prep.durMs*f-(Date.now()-t0); if(w>0) await page.waitForTimeout(w);
          await page.screenshot({ path:path.join(PW, `${fmt}-t${k}-s${i+1}.jpg`), type:'jpeg', quality:80 }); }
        await page.waitForTimeout(Math.max(0, prep.durMs-(Date.now()-t0))); }
      else await page.waitForTimeout(prep.durMs);
      await page.evaluate(async ()=>{ const c=await import('/apps/light/clip.js'); if(c.lightClipDbg().mode==='rec') document.getElementById('lightRecBtn').click(); });
      const dl=await dlP, tf=path.join(OUT, `${PIECE}-${fmt}-take${k}${path.extname(dl.suggestedFilename())}`); await dl.saveAs(tf);
      const v=await page.evaluate(cut=>window.__P.verify(cut), UNTIL ? UNTIL*1000-3000 : 0);
      log(`  take ${k}: ${v.matched}/${v.planned} notes on pitch and time (glides ${v.glides}); onset ${v.maxEarly}…+${v.maxLate} ms; extra ${v.extra}; camera ${v.frames.n} frames, gaps over 50 ms ${v.frames.over50}, longest ${v.frames.gapMax} ms`);
      if(v.fx.length) log('    effects at the end '+v.fx.map(x=>`${x.k} ${x.got} (planned ${x.to})`).join(', '));
      if(v.missing.length) log('    late or missing '+JSON.stringify(v.missing.slice(0,6)));
      if(v.extra) log('    extra '+JSON.stringify(v.extraSample.slice(0,4)));
      const score=v.matched*1000-v.maxLate-v.fxBad.length*500;
      if(!best || score>best.score){ if(best) await unlink(best.tf).catch(()=>{}); best={ score, tf, v, k }; } else await unlink(tf).catch(()=>{});
      if(!v.missing.length && !v.fxBad.length) break;
    }
    const v=best.v, file=path.join(OUT, `handsong-${PIECE}-${fmt}${path.extname(best.tf)}`); await rename(best.tf, file);
    if(!argv.includes('--no-brand')){ const piece0=(await import(`./pieces/${PIECE}.mjs`)).default, br=await brandClip(ctx, file, prep.W, prep.H, (piece0.post && piece0.post.en && piece0.post.en.overlay) || HOOK_DEFAULT, capsOf(piece0), endOf(piece0)); if(br){ log('  BRAND '+br.err); failed=true; } else log('  opening line and closing card added'+(piece0.captions ? `, ${piece0.captions.length} captions` : '')); }
    if(!argv.includes('--no-loudness')){ const ln=await loudnessFix(file); if(ln.err){ log('  LOUDNESS '+ln.err); failed=true; } else log(`  loudness: ${ln.inI} → ${ln.outI} LUFS, true peak ${ln.outTP} dBTP (${ln.type})`); }
    for(let k=1;k<=TAKES;k++) if(k!==best.k) for(let i=1;i<=4;i++) await unlink(path.join(PW, `${fmt}-t${k}-s${i}.jpg`)).catch(()=>{});
    log(`  kept take ${best.k}: ${v.matched}/${v.planned} notes`);
    if(v.missing.length || v.fxBad.length) failed=true;
    if(errs.length){ log('  PAGE ERRORS '+errs.slice(0,5).join(' | ')); }
    /* the clip itself: its sound (loudness per second) and four frames, read back from the saved file */
    const p2=await ctx.newPage(); await p2.goto(`${base}/${path.relative(ROOT,file).split(path.sep).join('/')}`, { timeout:30000 });
    const a=await p2.evaluate(async ()=>{ const b=await (await fetch(location.href)).arrayBuffer(), ac=new OfflineAudioContext(1, 48000, 48000);
      let buf; try{ buf=await ac.decodeAudioData(b); }catch(e){ return { err:String(e) }; }
      /* «as a phone hears it»: a small speaker gives almost nothing below ~300 Hz — two high-pass stages at 280 Hz, then the same loudness per second */
      const oc=new OfflineAudioContext(1, buf.length, buf.sampleRate), src=oc.createBufferSource(); src.buffer=buf; let n=src;
      for(let i=0;i<2;i++){ const f=oc.createBiquadFilter(); f.type='highpass'; f.frequency.value=280; f.Q.value=0.7; n.connect(f); n=f; } n.connect(oc.destination); src.start(); const ph=await oc.startRendering();
      const d=buf.getChannelData(0), q=ph.getChannelData(0), sr=buf.sampleRate, per=[]; for(let i=0;i<d.length;i+=sr){ let pk=0, s=0, sp=0; const e=Math.min(d.length,i+sr); for(let j=i;j<e;j++){ const x=Math.abs(d[j]); if(x>pk) pk=x; s+=x*x; sp+=q[j]*q[j]; } per.push([+(20*Math.log10(pk+1e-9)).toFixed(1), +(10*Math.log10(s/(e-i)+1e-12)).toFixed(1), +(10*Math.log10(sp/(e-i)+1e-12)).toFixed(1)]); }
      const fine=[], w=Math.round(sr*0.05); for(let i=0;i+w<=d.length;i+=w){ let s=0, sp=0; for(let j=i;j<i+w;j++){ s+=d[j]*d[j]; sp+=q[j]*q[j]; } fine.push([+(10*Math.log10(s/w+1e-12)).toFixed(1), +(10*Math.log10(sp/w+1e-12)).toFixed(1)]); }   // 50 ms windows: tails and attacks
      return { sec:+buf.duration.toFixed(1), per, fine }; });
    if(a.err){ log('  SOUND: '+a.err); failed=true; }
    else { const peak=Math.max(...a.per.map(x=>x[0])), silent=a.per.filter(x=>x[1]<-60).length; log(`  sound: ${a.sec} s, peak ${peak} dBFS, ${silent} silent seconds of ${a.per.length}`); log('  rms/s '+a.per.map(x=>x[1]).join(' ')); log('  phone rms/s '+a.per.map(x=>x[2]).join(' ')); await writeFile(path.join(PW, `${fmt}-sound.json`), JSON.stringify(a)); }
    const shots=argv.includes('--frames') && await p2.evaluate(async ()=>{ const v=document.querySelector('video'); v.muted=true; await new Promise(r=>{ if(v.readyState>=1) r(); else v.onloadedmetadata=r; });
      const out=[], c=document.createElement('canvas'); c.width=v.videoWidth; c.height=v.videoHeight; const g=c.getContext('2d');
      for(const f of [0.2,0.45,0.7,0.9]){ v.currentTime=v.duration*f; await new Promise(r=>v.onseeked=r); g.drawImage(v,0,0); out.push(c.toDataURL('image/jpeg',0.8)); } return { w:v.videoWidth, h:v.videoHeight, out }; });
    if(shots) for(let i=0;i<shots.out.length;i++) await writeFile(file.replace(/\.\w+$/, `-f${i+1}.jpg`), Buffer.from(shots.out[i].split(',')[1],'base64'));
    log(`  saved ${path.relative(ROOT,file)} (${((await stat(file)).size/1e6).toFixed(1)} MB)`);
    await ctx.close();
  }
} catch(e){ log('FAILED: '+(e&&e.stack||e)); failed=true; }
finally{ await browser.close().catch(()=>{}); srv.close(); }
log(failed ? 'NOT A PASS — see above' : 'PASS');
process.exit(failed ? 1 : 0);
