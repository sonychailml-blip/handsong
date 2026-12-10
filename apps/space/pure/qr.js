/* SPACE-29 — A QR CODE, OUR OWN (written from the published standard, ISO/IEC 18004: byte mode, error correction level M, versions 1–10 — up to
   213 bytes, enough for a clip's address). Pure: no DOM; qrMatrix(text) → { size, version, mask, dark(x, y) } or null when the text is too long.
   Reed–Solomon over GF(256) with the polynomial 0x11d; the format word BCH(15,5) with 0x537 masked by 0x5412; the version word BCH(18,6)
   with 0x1f25; the mask chosen by the standard's four penalty rules. */
const EC_M=Object.freeze([null, [10,[[1,16]]], [16,[[1,28]]], [26,[[1,44]]], [18,[[2,32]]], [24,[[2,43]]], [16,[[4,27]]], [18,[[4,31]]], [22,[[2,38],[2,39]]], [22,[[3,36],[2,37]]], [26,[[4,43],[1,44]]]]);
const ALIGN=Object.freeze([null, [], [6,18], [6,22], [6,26], [6,30], [6,34], [6,22,38], [6,24,42], [6,26,46], [6,28,50]]);
const REMAINDER=Object.freeze([0, 0, 7, 7, 7, 7, 7, 0, 0, 0, 0]);
export const QR=Object.freeze({ maxVersion:10, ecl:'M' });
/* GF(256): exp and log tables */
const EXP=new Uint8Array(512), LOG=new Uint8Array(256);
{ let x=1; for(let i=0;i<255;i++){ EXP[i]=x; LOG[x]=i; x<<=1; if(x&0x100) x^=0x11d; } for(let i=255;i<512;i++) EXP[i]=EXP[i-255]; }
const mul=(a,b)=> a && b ? EXP[LOG[a]+LOG[b]] : 0;
/* the generator of degree n: (x − α^0)(x − α^1)…(x − α^(n−1)), highest power first, leading 1 left out */
function generator(n){ let g=[1]; for(let i=0;i<n;i++){ const r=new Array(g.length+1).fill(0); for(let j=0;j<g.length;j++){ r[j]^=g[j]; r[j+1]^=mul(g[j], EXP[i]); } g=r; } return g.slice(1); }
/* the n error-correction bytes of a block (the remainder of data·x^n divided by the generator) */
export function rsEcc(data, n){ const g=generator(n), r=new Array(n).fill(0);
  for(const d of data){ const f=d^r[0]; r.shift(); r.push(0); for(let j=0;j<n;j++) r[j]^=mul(g[j], f); }
  return r; }
const utf8=s=>Array.from(new TextEncoder().encode(String(s)));
const dataBytes=v=>EC_M[v][1].reduce((a,[n,k])=>a+n*k, 0);
/* the smallest version holding the bytes (mode 4 bits, count 8 or 16 bits, data) */
export function qrVersionFor(len){ for(let v=1;v<=QR.maxVersion;v++){ const bits=4+(v<10 ? 8 : 16)+len*8; if(bits<=dataBytes(v)*8) return v; } return null; }
/* the codewords in their final order: data blocks interleaved, then their error-correction bytes interleaved */
export function qrCodewords(bytes, v){ const cap=dataBytes(v), bits=[], put=(x,n)=>{ for(let i=n-1;i>=0;i--) bits.push((x>>>i)&1); };
  put(4,4); put(bytes.length, v<10 ? 8 : 16); for(const b of bytes) put(b,8);
  for(let i=0;i<4 && bits.length<cap*8;i++) bits.push(0);
  while(bits.length%8) bits.push(0);
  const data=[]; for(let i=0;i<bits.length;i+=8){ let b=0; for(let j=0;j<8;j++) b=(b<<1)|bits[i+j]; data.push(b); }
  for(let p=0; data.length<cap; p^=1) data.push(p ? 0x11 : 0xec);
  const [ecn, groups]=EC_M[v], blocks=[]; let at=0;
  for(const [n,k] of groups) for(let i=0;i<n;i++){ const d=data.slice(at, at+k); at+=k; blocks.push({ d, e:rsEcc(d, ecn) }); }
  const out=[], maxK=Math.max(...blocks.map(b=>b.d.length));
  for(let i=0;i<maxK;i++) for(const b of blocks) if(i<b.d.length) out.push(b.d[i]);
  for(let i=0;i<ecn;i++) for(const b of blocks) out.push(b.e[i]);
  return out; }
/* BCH words: the format (level M = 00, the mask) and, from version 7, the version */
const bchRem=(v, poly, deg)=>{ let r=v<<deg; const top=Math.floor(Math.log2(poly)); for(let i=Math.floor(Math.log2(r));i>=top;i--) if((r>>i)&1) r^=poly<<(i-top); return r; };
export const qrFormatBits=mask=>{ const d=(0<<3)|mask; return ((d<<10)|bchRem(d, 0x537, 10))^0x5412; };
export const qrVersionBits=v=>(v<<12)|bchRem(v, 0x1f25, 12);
const MASKS=Object.freeze([ (x,y)=>(x+y)%2===0, (x,y)=>y%2===0, x=>x%3===0, (x,y)=>(x+y)%3===0, (x,y)=>(Math.floor(x/3)+Math.floor(y/2))%2===0,
  (x,y)=>x*y%2+x*y%3===0, (x,y)=>(x*y%2+x*y%3)%2===0, (x,y)=>((x+y)%2+x*y%3)%2===0 ]);
/* the fixed parts (no alignment pattern under a finder): finders with their separators, timing, alignment, the dark module, the format and version areas (marked as fixed) */
function base(v){ const n=17+4*v, M=new Uint8Array(n*n), F=new Uint8Array(n*n), set=(x,y,d)=>{ M[y*n+x]=d ? 1 : 0; F[y*n+x]=1; };
  const finder=(cx,cy)=>{ for(let dy=-4;dy<=4;dy++) for(let dx=-4;dx<=4;dx++){ const x=cx+dx, y=cy+dy; if(x<0||y<0||x>=n||y>=n) continue; const d=Math.max(Math.abs(dx),Math.abs(dy)); set(x,y, d!==2 && d!==4); } };
  finder(3,3); finder(n-4,3); finder(3,n-4);
  for(let i=8;i<n-8;i++){ set(i,6,i%2===0); set(6,i,i%2===0); }
  const A=ALIGN[v], L=A[A.length-1]; for(const ay of A) for(const ax of A){ if((ax===6 && ay===6) || (ax===6 && ay===L) || (ax===L && ay===6)) continue; for(let dy=-2;dy<=2;dy++) for(let dx=-2;dx<=2;dx++) set(ax+dx, ay+dy, Math.max(Math.abs(dx),Math.abs(dy))!==1); }
  for(let i=0;i<9;i++){ if(!F[8*n+i]) set(i,8,0); if(!F[i*n+8]) set(8,i,0); }
  for(let i=0;i<8;i++){ set(n-1-i,8,0); set(8,n-1-i,0); }
  set(8, n-8, 1);
  if(v>=7) for(let i=0;i<18;i++){ const a=n-11+i%3, b=Math.floor(i/3); set(a,b,0); set(b,a,0); }
  return { n, M, F }; }
function place(B, words, v){ const { n, M, F }=B, bits=[]; for(const w of words) for(let i=7;i>=0;i--) bits.push((w>>i)&1); for(let i=0;i<REMAINDER[v];i++) bits.push(0);
  let k=0; for(let right=n-1; right>=1; right-=2){ if(right===6) right=5;
    for(let vert=0; vert<n; vert++) for(let j=0;j<2;j++){ const x=right-j, up=((right+1)&2)===0, y= up ? n-1-vert : vert; if(F[y*n+x]) continue; M[y*n+x]= k<bits.length ? bits[k] : 0; k++; } }
  return k; }
function stamp(M, n, v, mask){ const f=qrFormatBits(mask), b=i=>(f>>i)&1, at=(x,y,d)=>{ M[y*n+x]=d; };
  for(let i=0;i<=5;i++) at(8,i,b(i)); at(8,7,b(6)); at(8,8,b(7)); at(7,8,b(8)); for(let i=9;i<15;i++) at(14-i,8,b(i));
  for(let i=0;i<8;i++) at(n-1-i,8,b(i)); for(let i=8;i<15;i++) at(8,n-15+i,b(i)); at(8,n-8,1);
  if(v>=7){ const w=qrVersionBits(v); for(let i=0;i<18;i++){ const d=(w>>i)&1, a=n-11+i%3, c=Math.floor(i/3); at(a,c,d); at(c,a,d); } } }
/* the standard's penalty: runs of five or more, 2×2 blocks, finder-like runs, the dark share */
export function qrPenalty(M, n){ let p=0; const g=(x,y)=>M[y*n+x];
  for(let dir=0;dir<2;dir++) for(let i=0;i<n;i++){ let run=1;
    for(let j=1;j<n;j++){ const a= dir ? g(i,j) : g(j,i), b= dir ? g(i,j-1) : g(j-1,i); if(a===b){ run++; if(run===5) p+=3; else if(run>5) p++; } else run=1; }
    for(let j=0;j+10<n;j++){ const s=[]; for(let k=0;k<11;k++) s.push(dir ? g(i,j+k) : g(j+k,i)); const t=s.join(''); if(t==='10111010000' || t==='00001011101') p+=40; } }
  for(let y=0;y<n-1;y++) for(let x=0;x<n-1;x++){ const c=g(x,y); if(c===g(x+1,y) && c===g(x,y+1) && c===g(x+1,y+1)) p+=3; }
  let dark=0; for(let i=0;i<n*n;i++) dark+=M[i]; p+=Math.floor(Math.abs(dark*100/(n*n)-50)/5)*10;
  return p; }
/* the code: { size, version, mask, modules (Uint8Array, row by row), dark(x, y) }; forceMask for the checks */
export function qrMatrix(text, forceMask=null){ const bytes=utf8(text), v=qrVersionFor(bytes.length); if(!v) return null;
  const words=qrCodewords(bytes, v), B=base(v), n=B.n; place(B, words, v);
  let best=null;
  for(let m=0;m<8;m++){ if(forceMask!=null && m!==forceMask) continue; const M=B.M.slice(); for(let y=0;y<n;y++) for(let x=0;x<n;x++) if(!B.F[y*n+x] && MASKS[m](x,y)) M[y*n+x]^=1;
    stamp(M, n, v, m); const p= forceMask!=null ? 0 : qrPenalty(M, n); if(!best || p<best.p) best={ M, p, m }; }
  const M=best.M; return { size:n, version:v, mask:best.m, modules:M, dark:(x,y)=>x>=0 && y>=0 && x<n && y<n && M[y*n+x]===1 }; }
