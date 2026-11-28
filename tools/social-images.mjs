/* SOCIAL-1 — the social accounts' pictures (dev tool; nothing here ships). Writes into tools/design/social/:
     avatar-1024.png          the profile picture for YouTube, TikTok and Instagram: the five-dot emblem (apps/site/favicon.svg's drawing) on the
                              site's dark ground, sized to survive the platforms' round crop
     youtube-banner.jpg       2560 × 1440 channel banner: the night forest (tools/.site-src/forest-raw.png, made by tools/site-images.mjs) with the
                              emblem, the hand·song wordmark and the line, all inside YouTube's safe area 1546 × 423 (seen on every device)
     youtube-banner-ru.jpg    the same with the Russian line
     youtube-watermark.png    150 × 150 video watermark (the emblem, transparent)
     preview.jpg              the banner with the safe area and the phone/desktop crops marked + the avatar in a circle (for the founder's look)
   Our own work (the forest is our scene's render; the fonts are the site's own Literata and Inter, OFL). Headless Chrome, own static server.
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
    const img=await new Promise((r,j)=>{ const i=new Image(); i.onload=()=>r(i); i.onerror=j; i.src='/tools/.site-src/forest-raw.png'; });
    const W0=img.width, H0=img.height, BG='#0f1012', GREY='#7d828a';
    /* the emblem (favicon.svg's drawing, 64-unit box): five notes in an arc, the centre one white and glowing; (cx, cy) = the arc's centre, u = px per unit */
    const emblem=(g,cx,cy,u,glow=true)=>{ const D=[[10,42,4.5],[21,33,4.5],[32,22,6],[43,33,4.5],[54,42,4.5]], ox=cx-32*u, oy=cy-32*u;
      if(glow){ const gr=g.createRadialGradient(ox+32*u,oy+22*u,0,ox+32*u,oy+22*u,14*u); gr.addColorStop(0,'rgba(255,255,255,0.5)'); gr.addColorStop(1,'rgba(255,255,255,0)'); g.fillStyle=gr; g.beginPath(); g.arc(ox+32*u,oy+22*u,14*u,0,7); g.fill(); }
      for(const [x,y,r] of D){ g.fillStyle= r===6 ? '#ffffff' : GREY; g.beginPath(); g.arc(ox+x*u,oy+y*u,r*u,0,7); g.fill(); } };
    const can=(w,h)=>{ const c=document.createElement('canvas'); c.width=w; c.height=h; return { c, g:c.getContext('2d') }; };
    const out={}; let AV=null;
    /* the avatar: the arc spans units 5.5…58.5, height 16…46.5 — centred on its own middle (y 31) so the round crop cuts nothing */
    { const N=1024, { c, g }=can(N,N); g.fillStyle=BG; g.fillRect(0,0,N,N);
      const v=g.createRadialGradient(N/2,N*0.45,0,N/2,N*0.45,N*0.62); v.addColorStop(0,'rgba(60,70,80,0.35)'); v.addColorStop(1,'rgba(0,0,0,0)'); g.fillStyle=v; g.fillRect(0,0,N,N);
      const u=N*0.62/53; emblem(g, N/2, N/2+(32-31)*u, u); out.avatar=c.toDataURL('image/png'); AV=c; }
    /* the watermark: the emblem alone on transparency */
    { const N=150, { c, g }=can(N,N), u=N*0.9/53; emblem(g, N/2, N/2+u, u, false); out.mark=c.toDataURL('image/png'); }
    /* the banner: the forest over the whole TV area, darkened toward the edges; the text in the safe area (507…2053 × 508…931) */
    const banner=(line)=>{ const W=2560, H=1440, { c, g }=can(W,H), sh=H0, sw=sh*W/H, sx=Math.max(0,Math.min(W0-sw, W0*0.47-sw/2));
      g.filter='brightness(1.35) contrast(1.04) saturate(1.08)'; g.drawImage(img, sx, 0, sw, sh, 0, 0, W, H); g.filter='none';
      const gr=g.createLinearGradient(0,0,0,H); gr.addColorStop(0,'rgba(8,10,12,0.6)'); gr.addColorStop(0.5,'rgba(8,10,12,0.25)'); gr.addColorStop(1,'rgba(8,10,12,0.6)'); g.fillStyle=gr; g.fillRect(0,0,W,H);
      const band=g.createRadialGradient(W/2,H/2,0,W/2,H/2,900); band.addColorStop(0,'rgba(8,10,12,0.35)'); band.addColorStop(1,'rgba(8,10,12,0)'); g.fillStyle=band; g.fillRect(0,0,W,H);
      emblem(g, W/2, 578, 3.1);
      g.shadowBlur=24; g.shadowColor='rgba(0,0,0,0.65)'; g.fillStyle='#f3f4f6'; g.textAlign='center'; g.textBaseline='alphabetic';
      g.font='300 168px Literata'; g.letterSpacing='6px'; g.fillText('hand·song', W/2, 790);
      g.font='400 50px Inter'; g.letterSpacing='1px'; g.fillStyle='#d6d8dc'; g.fillText(line, W/2, 880);
      return c; };
    const en=banner('Music with your hands in the air'), ru=banner('Музыка руками в воздухе');
    const jpg=c=>{ for(let q=0.92;q>0.5;q-=0.04){ const u=c.toDataURL('image/jpeg',q); if(u.length*0.75<5.5e6) return u; } return null; };
    out.en=jpg(en); out.ru=jpg(ru);
    /* the founder's preview: the banner with its crops marked, the avatar round */
    { const { c, g }=can(2560+80+700, 1440); g.fillStyle='#202226'; g.fillRect(0,0,c.width,c.height); g.drawImage(en,0,0);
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
