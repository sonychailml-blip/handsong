/* SOCIAL-1 — the social accounts' pictures (dev tool; nothing here ships). Writes into tools/design/social/:
     avatar-1024.png          the profile picture for YouTube, TikTok and Instagram: the app's five-dot emblem (core/icons.js) on Light's warm
                              dark ground, sized to survive the platforms' round crop
     youtube-banner.jpg       2560 × 1440 channel banner: Light's ground with faint rings, the emblem, the hand·song wordmark and the line, all
                              inside YouTube's safe area 1546 × 423 (seen on every device)
     youtube-banner-ru.jpg    the same with the Russian line
     youtube-watermark.png    150 × 150 video watermark (the emblem, transparent)
     preview.jpg              the banner with the safe area and the phone/desktop crops marked + the avatar in a circle (for the founder's look)
   SITE-7 (the founder): the emblem exactly as the app draws it, in Light's amber; a neutral ground, no forest. Our own work (the fonts are the
   site's own Literata and Inter, OFL). Headless Chrome, own static server.
     node tools/social-images.mjs */
import http from 'node:http';
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';

const ROOT=path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT=path.join(ROOT,'tools/design/social');
const MIME={ '.html':'text/html; charset=utf-8', '.png':'image/png', '.svg':'image/svg+xml', '.woff2':'font/woff2', '.js':'text/javascript; charset=utf-8', '.css':'text/css; charset=utf-8' };
function serve(){
  const srv=http.createServer(async (q,r)=>{ try{ const u=new URL(q.url,'http://x'); const f=path.join(ROOT,decodeURIComponent(u.pathname)); if(!f.startsWith(ROOT)){ r.writeHead(403); r.end(); return; }
    const b=await readFile(f); r.writeHead(200,{ 'content-type':MIME[path.extname(f).toLowerCase()]||'application/octet-stream', 'cache-control':'no-store' }); r.end(b); }
    catch(e){ r.writeHead(404); r.end(); } });
  return new Promise(res=>srv.listen(0,'127.0.0.1',()=>res(srv)));
}
const dataBuf=u=>Buffer.from(u.split(',')[1], 'base64');
const log=s=>console.log('[social-images] '+s);

await mkdir(OUT,{ recursive:true });
const srv=await serve(), base=`http://127.0.0.1:${srv.address().port}`;
const browser=await chromium.launch({ channel:'chrome', headless:true });
try{
  const ctx=await browser.newContext({ viewport:{ width:1200, height:800 }, deviceScaleFactor:1 }), p=await ctx.newPage();
  await p.goto(`${base}/apps/site/404.html`);
  await p.evaluate(async ()=>{ for(const [fam,file,w] of [['Literata','literata-latin','300 400'],['Inter','inter-latin','400 600'],['Inter','inter-cyrillic','400 600']]){
    const f=new FontFace(fam, `url(/apps/site/fonts/${file}.woff2)`, { weight:w }); await f.load(); document.fonts.add(f); } });
  const res=await p.evaluate(async ()=>{
    /* SITE-7 (the founder): the emblem exactly as the app draws it (core/icons.js EMBLEM_DOTS / EMBLEM_GLOW, viewBox 150 x 30) in Light's colours
       (light.css: quiet dots --light-emblem-dot, the centre --light-acc-hi with --light-glow-f); a neutral ground (Light's start), no forest */
    const BASE='#0f0d0b', WARM='#2a221a', DOT='rgba(246,241,232,0.78)', ACC='#ffc46a', ACC_RGB='255,180,74', INK='#f6f1e8', INK_DIM='rgba(246,241,232,0.66)';
    const DOTS=[[15,24,3],[45,12,3],[105,12,3],[135,24,3]], GLOW=[75,6,4.2], MID=[75,15];   // MID: the viewBox's centre
    const emblem=(g,cx,cy,u)=>{ const ox=cx-MID[0]*u, oy=cy-MID[1]*u;
      for(const [x,y,r] of DOTS){ g.fillStyle=DOT; g.beginPath(); g.arc(ox+x*u,oy+y*u,r*u,0,7); g.fill(); }
      const [x,y,r]=GLOW; g.save(); g.shadowColor=`rgba(${ACC_RGB},0.75)`; g.shadowBlur=7*u*1.6; g.fillStyle=ACC;   // drop-shadow 7px at the card's 130 px = 0.87 u
      for(let i=0;i<2;i++){ g.beginPath(); g.arc(ox+x*u,oy+y*u,r*u,0,7); g.fill(); } g.restore(); };
    const ground=(g,w,h,cx,cy,rad)=>{ g.fillStyle=BASE; g.fillRect(0,0,w,h); const v=g.createRadialGradient(cx,cy,0,cx,cy,rad); v.addColorStop(0,WARM); v.addColorStop(1,BASE); g.fillStyle=v; g.fillRect(0,0,w,h); };
    const can=(w,h)=>{ const c=document.createElement('canvas'); c.width=w; c.height=h; return { c, g:c.getContext('2d') }; };
    const out={}; let AV=null;
    /* the avatar: the emblem's dots span x 12…138, y 1.8…27 — centred on that box so the round crop cuts nothing */
    { const N=1024, { c, g }=can(N,N); ground(g,N,N,N/2,N*0.42,N*0.7);
      const u=N*0.74/126; emblem(g, N/2, N/2+(15-14.4)*u, u); out.avatar=c.toDataURL('image/png'); AV=c; }
    /* the watermark: the emblem alone on transparency */
    { const N=150, { c, g }=can(N,N), u=N*0.86/126; emblem(g, N/2, N/2, u); out.mark=c.toDataURL('image/png'); }
    /* the banner: Light's start ground over the whole TV area + faint rings around the glowing note (Light's rings when a finger plays);
       the emblem, the wordmark (its dot amber, as on the start card) and the line inside the safe area (507…2053 x 508…931) */
    const banner=(line)=>{ const W=2560, H=1440, { c, g }=can(W,H), u=3.64, ey=590, gx=W/2, gy=ey+(GLOW[1]-MID[1])*u;
      ground(g,W,H,W/2,620,1250);
      g.save(); g.strokeStyle=`rgba(${ACC_RGB},1)`; g.lineWidth=2; for(let i=1;i<=9;i++){ g.globalAlpha=0.075*(1-i/10); g.beginPath(); g.arc(gx,gy,140*i**1.08,0,7); g.stroke(); } g.restore();
      emblem(g, W/2, ey, u);
      g.textBaseline='alphabetic'; g.textAlign='left'; g.shadowBlur=20; g.shadowColor='rgba(0,0,0,0.5)';
      g.font='300 168px Literata'; g.letterSpacing='7px'; const parts=[['hand',INK],['·',ACC],['song',INK]], wd=parts.map(([t])=>g.measureText(t).width), tw=wd.reduce((a,b)=>a+b,0);
      let x=W/2-tw/2; parts.forEach(([t,col],i)=>{ g.fillStyle=col; g.fillText(t,x,800); x+=wd[i]; });
      g.textAlign='center'; g.font='400 50px Inter'; g.letterSpacing='1px'; g.fillStyle=INK_DIM; g.fillText(line, W/2, 885);
      return c; };
    const en=banner('Music with your hands in the air'), ru=banner('Музыка руками в воздухе');
    const jpg=c=>{ for(let q=0.92;q>0.5;q-=0.04){ const u=c.toDataURL('image/jpeg',q); if(u.length*0.75<5.5e6) return u; } return null; };
    out.en=jpg(en); out.ru=jpg(ru);
    /* the founder's preview: the banner with its crops marked, the avatar round */
    { const { c, g }=can(2560+80+700, 1440); g.fillStyle='#2b2d31'; g.fillRect(0,0,c.width,c.height); g.drawImage(en,0,0);
      const box=(x,y,w,h,col,t)=>{ g.strokeStyle=col; g.lineWidth=6; g.setLineDash([24,14]); g.strokeRect(x,y,w,h); g.setLineDash([]); g.fillStyle=col; g.font='600 34px Inter'; g.textAlign='left'; g.fillText(t,x+14,y-16); };
      box(0,508,2560,423,'#ffb347','desktop (2560 × 423)'); box(507,508,1546,423,'#7cf08a','every device, phones too (1546 × 423)');
      const N=640, ax=2560+80+30, ay=200; g.save(); g.beginPath(); g.arc(ax+N/2,ay+N/2,N/2,0,7); g.clip(); const a=AV; /* the canvas itself: the page's CSP refuses data: images */ g.drawImage(a,ax,ay,N,N); g.restore();
      for(const [s,y] of [[160,960],[64,1180]]){ g.save(); g.beginPath(); g.arc(ax+N/2,y+s/2,s/2,0,7); g.clip(); g.drawImage(a,ax+N/2-s/2,y,s,s); g.restore(); }
      g.fillStyle='#d6d8dc'; g.font='400 30px Inter'; g.textAlign='center'; g.fillText('avatar: full · 160 px · 64 px', ax+N/2, 1300);
      out.preview=c.toDataURL('image/jpeg',0.85); }
    return out; });
  for(const [k,f] of [['avatar','avatar-1024.png'],['mark','youtube-watermark.png'],['en','youtube-banner.jpg'],['ru','youtube-banner-ru.jpg'],['preview','preview.jpg']]){
    if(!res[k]) throw new Error(f+': no encoding'); const b=dataBuf(res[k]); await writeFile(path.join(OUT,f), b); log(`${f}: ${b.length} bytes`); }
  await ctx.close();
} finally { await browser.close().catch(()=>{}); srv.close(); }
