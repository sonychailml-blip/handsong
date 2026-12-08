/* SPACE-20 — Space's own app icons: the stand's mark (SPACE-18: an open ring, the gap at the top, an amber dot in the gap — the circle a guest
   steps into) on a warm black ground with a soft amber light. Drawn by code (distances to the ring and the dot, 4×4 supersampling), written as PNG
   with node's zlib; no font, no traced artwork. The mark's geometry is apps/space/mark.js (viewBox 100: ring path M31 16 A40 40 0 1 0 69 16,
   stroke 11, round ends; dot at 50,12 r 10).
     node tools/space-icons.mjs   → apps/space/icons/icon-192.png, icon-512.png (rounded square, transparent corners), icon-512-maskable.png (full bleed) */
import { writeFileSync } from 'node:fs';
import { deflateSync } from 'node:zlib';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT=path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const BG0=[0x2a,0x1e,0x12], BG1=[0x07,0x06,0x05], INK=[0xf6,0xf1,0xe8], AMBER=[0xff,0xc9,0x78], HALO=[0xff,0xb8,0x58];
/* the mark in its own units: the ring's centre and radius from the path (a chord of 38 at y 16, radius 40), half the stroke, the gap's ends */
const A=[31,16], B=[69,16], R=40, CX=50, CY=16+Math.sqrt(R*R-19*19), HW=5.5, DOT=[50,12,10];

const crcT=new Uint32Array(256).map((_,n)=>{ let c=n; for(let k=0;k<8;k++) c= c&1 ? 0xedb88320^(c>>>1) : c>>>1; return c>>>0; });
const crc=b=>{ let c=0xffffffff; for(const x of b) c=crcT[(c^x)&255]^(c>>>8); return (c^0xffffffff)>>>0; };
const chunk=(type,data)=>{ const t=Buffer.from(type), len=Buffer.alloc(4), c=Buffer.alloc(4); len.writeUInt32BE(data.length); c.writeUInt32BE(crc(Buffer.concat([t,data]))); return Buffer.concat([len,t,data,c]); };
function png(w,h,rgba){ const raw=Buffer.alloc((w*4+1)*h); for(let y=0;y<h;y++){ raw[y*(w*4+1)]=0; rgba.copy(raw, y*(w*4+1)+1, y*w*4, (y+1)*w*4); }
  const ihdr=Buffer.alloc(13); ihdr.writeUInt32BE(w,0); ihdr.writeUInt32BE(h,4); ihdr[8]=8; ihdr[9]=6; ihdr[10]=0; ihdr[11]=0; ihdr[12]=0;
  return Buffer.concat([Buffer.from([0x89,0x50,0x4e,0x47,0x0d,0x0a,0x1a,0x0a]), chunk('IHDR',ihdr), chunk('IDAT',deflateSync(raw,{ level:9 })), chunk('IEND',Buffer.alloc(0))]); }

/* is a point (mark units) on the ring? on the circle's band, outside the gap at the top, or on a round end */
const gapCos=(CY-A[1])/R;   // cos of the gap's half angle, measured from straight up
function onRing(u, v){ const dx=u-CX, dy=v-CY, d=Math.hypot(dx,dy);
  if(Math.abs(d-R)<=HW && (-dy/d)<gapCos) return true;
  return Math.hypot(u-A[0], v-A[1])<=HW || Math.hypot(u-B[0], v-B[1])<=HW; }

/* one icon of size n: rounded (corner radius r, 0 = full bleed); the mark spans `span` of the width, centred */
function icon(n, rounded, span){
  const out=Buffer.alloc(n*n*4), S=4, r=rounded ? n*0.22 : 0, k=n*span/100, ox=(n-100*k)/2, oy=(n-100*k)/2+n*0.02;
  const over=(dst,src,a)=>[0,1,2].map(i=>dst[i]*(1-a)+src[i]*a);
  const dx0=ox+DOT[0]*k, dy0=oy+DOT[1]*k;
  for(let y=0;y<n;y++) for(let x=0;x<n;x++){ let acc=[0,0,0], cov=0;
    for(let sy=0;sy<S;sy++) for(let sx=0;sx<S;sx++){ const px=x+(sx+0.5)/S, py=y+(sy+0.5)/S;
      if(r){ const cx=Math.min(Math.max(px,r),n-r), cy=Math.min(Math.max(py,r),n-r); if(Math.hypot(px-cx,py-cy)>r) continue; }
      const d=Math.hypot(px-n/2, py-n*0.3)/(n*0.8); let c=over(BG1, BG0, Math.max(0,1-d));   // the warm ground, lighter from above
      const gd=Math.hypot(px-dx0, py-dy0);
      c=over(c, HALO, 0.45*Math.exp(-Math.pow(gd/(DOT[2]*k*2.6),2)));   // the dot's light
      if(onRing((px-ox)/k, (py-oy)/k)) c=INK;
      if(gd<=DOT[2]*k) c=AMBER;
      acc=acc.map((v,i)=>v+c[i]); cov++; }
    const o=(y*n+x)*4; if(cov){ out[o]=Math.round(acc[0]/cov); out[o+1]=Math.round(acc[1]/cov); out[o+2]=Math.round(acc[2]/cov); } out[o+3]=Math.round(255*cov/(S*S)); }
  return png(n,n,out);
}
const DIR=path.join(ROOT,'apps/space/icons');
writeFileSync(path.join(DIR,'icon-192.png'), icon(192, true, 0.56));
writeFileSync(path.join(DIR,'icon-512.png'), icon(512, true, 0.56));
writeFileSync(path.join(DIR,'icon-512-maskable.png'), icon(512, false, 0.46));   // the safe zone: the inner 80 % circle
console.log('[space-icons] wrote apps/space/icons/icon-192.png, icon-512.png, icon-512-maskable.png');
