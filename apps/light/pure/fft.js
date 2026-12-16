/* JAM-10 — THE SPECTRUM, AS THE BROWSER'S ANALYSER GIVES IT (pure: no DOM, no Web Audio; runs in node and in Jam's hearing worker). The Web Audio
   specification's AnalyserNode: the last N samples, a Blackman window (α = 0.16), a discrete Fourier transform, each magnitude scaled by 1/N, then
   decibels (20·log10). With smoothing 0 (Jam's analysers) that is the whole of getFloatFrequencyData — so the worker reads the same numbers the
   main thread read. The transform: an iterative radix-2 FFT (Cooley–Tukey) on a real input, done as one complex FFT of N/2 points and split. */
const PLANS=new Map();   // N → { win, cos, sin, rev } (built once per size)
function plan(N){
  let P=PLANS.get(N); if(P) return P;
  const H=N/2, win=new Float64Array(N), cos=new Float64Array(H), sin=new Float64Array(H), rev=new Uint32Array(H), a=0.16, a0=(1-a)/2, a1=0.5, a2=a/2;
  for(let i=0;i<N;i++) win[i]=a0-a1*Math.cos(2*Math.PI*i/N)+a2*Math.cos(4*Math.PI*i/N);
  for(let k=0;k<H;k++){ cos[k]=Math.cos(2*Math.PI*k/N); sin[k]=-Math.sin(2*Math.PI*k/N); }
  for(let i=0, bits=Math.log2(H)|0;i<H;i++){ let r=0; for(let b=0;b<bits;b++) r|=((i>>b)&1)<<(bits-1-b); rev[i]=r; }
  P={ N, H, win, cos, sin, rev, re:new Float64Array(H), im:new Float64Array(H) }; PLANS.set(N, P); return P;
}
/* x: N samples (oldest first, N a power of two); out: N/2 dB values (Float32Array); rect: a probe CONTROL — no window */
export function spectrumDb(x, out, rect=false){
  const N=x.length, P=plan(N), { H, win, cos, sin, rev, re, im }=P;
  for(let i=0;i<H;i++){ const j=rev[i], w0= rect ? 1 : win[2*i], w1= rect ? 1 : win[2*i+1]; re[j]=x[2*i]*w0; im[j]=x[2*i+1]*w1; }
  for(let size=2;size<=H;size*=2){ const half=size/2, step=N/size;
    for(let s=0;s<H;s+=size) for(let k=0;k<half;k++){ const c=cos[k*step], si=sin[k*step], a=s+k, b=a+half;
      const tr=re[b]*c-im[b]*si, ti=re[b]*si+im[b]*c; re[b]=re[a]-tr; im[b]=im[a]-ti; re[a]+=tr; im[a]+=ti; } }
  /* split the N/2-point transform of (even, odd) into the N-point transform of the real input: bins 0 … N/2−1 */
  for(let k=0;k<H;k++){ const k2= k ? H-k : 0, er=(re[k]+re[k2])/2, ei=(im[k]-im[k2])/2, or=(im[k]+im[k2])/2, oi=-(re[k]-re[k2])/2;
    const xr=er+cos[k]*or-sin[k]*oi, xi=ei+cos[k]*oi+sin[k]*or, m=Math.hypot(xr, xi)/N;
    out[k]= m>0 ? 20*Math.log10(m) : -Infinity; }
  return out;
}
