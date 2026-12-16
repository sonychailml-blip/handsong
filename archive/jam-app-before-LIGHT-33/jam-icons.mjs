/* JAM-10 — Handsong Jam's own app icons (until JAM-10 a copy of Light's): the brand emblem — five dots in an arc — with the amber centre held in
   a teal ring (the field's look: a sounding note inside the chord's frame), on a dark teal ground (the site's Jam card). Drawn by code like
   tools/light-icons.mjs (circles and radial gradients, 4×4 supersampling, PNG through node's zlib); no font, no traced artwork.
     node tools/jam-icons.mjs [--variant ring]  → apps/jam/icons/icon-192.png, icon-512.png (rounded square), icon-512-maskable.png (full bleed)
     node tools/jam-icons.mjs --sheet           → every variant into tools/.out/jam-icons/ + sheet.png (big and home-screen size) for the founder's choice
   JAM-11: variants (VARIANTS below) drawn from one set of shapes in the emblem's own units (x 0..150; the arc's y already × 2.8). */
import { writeFileSync, mkdirSync } from 'node:fs';
import { deflateSync } from 'node:zlib';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT=path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DOTS=[[15,24,3],[45,12,3],[105,12,3],[135,24,3]], GLOW=[75,6,4.2];
const TEALBG=[[0x1f,0x40,0x3a],[0x09,0x14,0x12]], WARMBG=[[0x3a,0x2c,0x1c],[0x15,0x10,0x0b]], INK=[246,241,232], INK_A=0.8, AMBER=[0xff,0xc4,0x6a], HALO=[0xff,0xb4,0x4a], TEAL=[0x6f,0xe0,0xcc];

const crcT=new Uint32Array(256).map((_,n)=>{ let c=n; for(let k=0;k<8;k++) c= c&1 ? 0xedb88320^(c>>>1) : c>>>1; return c>>>0; });
const crc=b=>{ let c=0xffffffff; for(const x of b) c=crcT[(c^x)&255]^(c>>>8); return (c^0xffffffff)>>>0; };
const chunk=(type,data)=>{ const t=Buffer.from(type), len=Buffer.alloc(4), c=Buffer.alloc(4); len.writeUInt32BE(data.length); c.writeUInt32BE(crc(Buffer.concat([t,data]))); return Buffer.concat([len,t,data,c]); };
function png(w,h,rgba){ const raw=Buffer.alloc((w*4+1)*h); for(let y=0;y<h;y++){ raw[y*(w*4+1)]=0; rgba.copy(raw, y*(w*4+1)+1, y*w*4, (y+1)*w*4); }
  const ihdr=Buffer.alloc(13); ihdr.writeUInt32BE(w,0); ihdr.writeUInt32BE(h,4); ihdr[8]=8; ihdr[9]=6; ihdr[10]=0; ihdr[11]=0; ihdr[12]=0;
  return Buffer.concat([Buffer.from([0x89,0x50,0x4e,0x47,0x0d,0x0a,0x1a,0x0a]), chunk('IHDR',ihdr), chunk('IDAT',deflateSync(raw,{ level:9 })), chunk('IEND',Buffer.alloc(0))]); }

/* the emblem in its own units: dots of Light's arc, the sounding note (amber) at G; R = the note's radius, RING = the chord frame's */
const D=DOTS.map(([x,y,r])=>[x, y*2.8, r*3.4]), G=[GLOW[0], GLOW[1]*2.8], R=GLOW[2]*2.6, HS=GLOW[2]*2.6*2.6, RING=R*1.75, RW=R*0.32;
const near=(d,w)=>Math.abs(d)<=w;
/* the shapes: each f(u, w) → [colour, alpha] or null */
const ring=(cx,cy,rad,hw,col,a)=>(u,w)=> near(Math.hypot(u-cx,w-cy)-rad, hw) ? [col,a] : null;
const arc=(cx,cy,rad,hw,a0,a1,col,a)=>(u,w)=>{ const t=Math.atan2(w-cy,u-cx)*180/Math.PI; if(t<a0 || t>a1) return null; return near(Math.hypot(u-cx,w-cy)-rad, hw) ? [col,a] : null; };
const rrect=(x0,y0,x1,y1,rad,hw,col,a)=>(u,w)=>{ const cx=Math.min(Math.max(u,x0+rad),x1-rad), cy=Math.min(Math.max(w,y0+rad),y1-rad); return near(Math.hypot(u-cx,w-cy)-rad, hw) ? [col,a] : null; };
const wave=(x0,x1,y,amp,per,hw,col,a)=>(u,w)=>{ if(u<x0-hw || u>x1+hw) return null;   // a sine whose swing grows from the ends (round caps)
  const f=t=>y+amp*Math.sin(Math.PI*(t-x0)/(x1-x0))*Math.sin((t-x0)/per*2*Math.PI); let best=1e9;
  for(let t=Math.max(x0,u-hw-amp*1.2); t<=Math.min(x1,u+hw+amp*1.2); t+=0.25) best=Math.min(best, Math.hypot(u-t, w-f(t)));
  return best<=hw ? [col,a] : null; };
const VARIANTS={
  ring:  { name:'1 ring (today)', bg:TEALBG, under:[], over:[ring(G[0],G[1],RING,RW,TEAL,0.95)] },
  waves: { name:'2 waves above the note', bg:TEALBG, under:[], over:[arc(G[0],G[1]-2,22,3.2,-140,-40,TEAL,0.95), arc(G[0],G[1]-2,33,3.2,-130,-50,TEAL,0.6)], lift:-0.03 },
  frame: { name:'3 the chord frame', bg:TEALBG, under:[], over:[rrect(27,-4,123,52,16,3.2,TEAL,0.95)] },
  ripples:{ name:'4 ripples', bg:TEALBG, under:[ring(G[0],G[1],RING,RW,TEAL,0.95), ring(G[0],G[1],RING+11,RW*0.8,TEAL,0.45), ring(G[0],G[1],RING+22,RW*0.7,TEAL,0.2)], over:[] },
  wave:  { name:'5 a sound wave under the arc', bg:TEALBG, under:[], over:[wave(35,115,104,8,26.7,3.0,TEAL,0.95)], lift:-0.08 },
  warm:  { name:'6 warm ground, teal ring', bg:WARMBG, under:[], over:[ring(G[0],G[1],RING,RW,TEAL,0.95)] },
};
/* one icon of size n: rounded (corner radius r, 0 = full bleed); the emblem spans `span` of the width, centred a little low (its arc rises) */
function icon(n, rounded, span, V=VARIANTS.ring){
  const out=Buffer.alloc(n*n*4), S=4, r=rounded ? n*0.22 : 0, k=n*span/150, ox=(n-150*k)/2, oy=n*(0.48+(V.lift||0))-42*k;
  const over=(dst,src,a)=>[0,1,2].map(i=>dst[i]*(1-a)+src[i]*a), [BG0,BG1]=V.bg;
  for(let y=0;y<n;y++) for(let x=0;x<n;x++){ let acc=[0,0,0], cov=0;
    for(let sy=0;sy<S;sy++) for(let sx=0;sx<S;sx++){ const px=x+(sx+0.5)/S, py=y+(sy+0.5)/S;
      if(r){ const cx=Math.min(Math.max(px,r),n-r), cy=Math.min(Math.max(py,r),n-r); if(Math.hypot(px-cx,py-cy)>r) continue; }
      const d=Math.hypot(px-n/2, py-n*0.4)/(n*0.75); let c=over(BG1, BG0, Math.max(0,1-d));   // the ground, lighter above the centre
      const u=(px-ox)/k, w=(py-oy)/k, gd=Math.hypot(u-G[0], w-G[1]);
      c=over(c, HALO, 0.5*Math.exp(-Math.pow(gd/HS,2)));   // the halo
      for(const f of V.under){ const h=f(u,w); if(h) c=over(c, h[0], h[1]); }
      for(const [dx,dy,dr] of D){ if(Math.hypot(u-dx, w-dy)<=dr) c=over(c, INK, INK_A); }
      for(const f of V.over){ const h=f(u,w); if(h) c=over(c, h[0], h[1]); }
      if(gd<=R) c=AMBER;
      acc=acc.map((v,i)=>v+c[i]); cov++; }
    const o=(y*n+x)*4; if(cov){ out[o]=Math.round(acc[0]/cov); out[o+1]=Math.round(acc[1]/cov); out[o+2]=Math.round(acc[2]/cov); } out[o+3]=Math.round(255*cov/(S*S)); }
  return { n, rgba:out, png:()=>png(n,n,out) };
}
const argv=process.argv.slice(2), val=(f,d)=>{ const i=argv.indexOf(f); return i>=0 && argv[i+1] ? argv[i+1] : d; };
if(argv.includes('--sheet')){
  const OUT=path.join(ROOT,'tools/.out/jam-icons'); mkdirSync(OUT, { recursive:true });
  const keys=Object.keys(VARIANTS), B=256, s=96, pad=40, cols=3, rows=Math.ceil(keys.length/cols), cw=B+pad, chh=B+s+3*pad/2;
  const W=cols*cw+pad, H=rows*chh+pad, sheet=Buffer.alloc(W*H*4);
  for(let i=0;i<W*H;i++){ sheet[i*4]=0x3c; sheet[i*4+1]=0x44; sheet[i*4+2]=0x52; sheet[i*4+3]=255; }   // a home screen's grey-blue
  const put=(ic,x0,y0)=>{ for(let y=0;y<ic.n;y++) for(let x=0;x<ic.n;x++){ const o=(y*ic.n+x)*4, a=ic.rgba[o+3]/255, q=((y0+y)*W+x0+x)*4; for(let c=0;c<3;c++) sheet[q+c]=Math.round(sheet[q+c]*(1-a)+ic.rgba[o+c]*a); } };
  keys.forEach((key,i)=>{ const V=VARIANTS[key], cx=pad+(i%cols)*cw, cy=pad+Math.floor(i/cols)*chh;
    writeFileSync(path.join(OUT, key+'-512.png'), icon(512, true, 0.62, V).png()); writeFileSync(path.join(OUT, key+'-maskable.png'), icon(512, false, 0.5, V).png());
    put(icon(B, true, 0.62, V), cx, cy); put(icon(s, true, 0.62, V), cx+(B-s)/2, cy+B+pad/2); });
  writeFileSync(path.join(OUT,'sheet.png'), png(W,H,sheet));
  console.log('[jam-icons] variants: '+keys.map(k=>VARIANTS[k].name).join(' · ')+' → tools/.out/jam-icons/ (sheet.png)');
}else{
  const key=val('--variant','ring'), V=VARIANTS[key]; if(!V){ console.error('[jam-icons] no variant '+key+' (have: '+Object.keys(VARIANTS).join(', ')+')'); process.exit(1); }
  const DIR=path.join(ROOT,'apps/jam/icons');
  writeFileSync(path.join(DIR,'icon-192.png'), icon(192, true, 0.62, V).png());
  writeFileSync(path.join(DIR,'icon-512.png'), icon(512, true, 0.62, V).png());
  writeFileSync(path.join(DIR,'icon-512-maskable.png'), icon(512, false, 0.5, V).png());   // the safe zone: the inner 80 % circle
  console.log('[jam-icons] wrote apps/jam/icons/icon-192.png, icon-512.png, icon-512-maskable.png ('+V.name+')');
}
