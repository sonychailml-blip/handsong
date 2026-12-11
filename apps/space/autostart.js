/* SPACE-22: the stand starts by itself — only when the page is opened with ?autostart (the stand launcher's address) AND this browser lets
   sound play without a press (the launcher's --autoplay-policy flag). The test is a silent sound element, never an audio context (rule #1):
   if it may play, Begin's own handler runs; otherwise the start card waits for a person's press, as before. */
const ASK=(()=>{ try{ return new URLSearchParams(location.search).has('autostart'); }catch(e){ return false; } })();
const S={ asked:ASK, tested:false, allowed:null, clicked:false, why:'', lic:'', prep:'' };
export const autostartDbg=()=>({ ...S });
/* a 0.05 s silent WAV (8 kHz, 8-bit), played at volume 0 but NOT muted: a muted element may always play, so it would prove nothing */
function silentUrl(){ const n=400, b=new Uint8Array(44+n), v=new DataView(b.buffer), w=(o,s)=>{ for(let i=0;i<s.length;i++) b[o+i]=s.charCodeAt(i); };
  w(0,'RIFF'); v.setUint32(4,36+n,true); w(8,'WAVEfmt '); v.setUint32(16,16,true); v.setUint16(20,1,true); v.setUint16(22,1,true); v.setUint32(24,8000,true);
  v.setUint32(28,8000,true); v.setUint16(32,1,true); v.setUint16(34,8,true); w(36,'data'); v.setUint32(40,n,true); b.fill(128,44);
  return URL.createObjectURL(new Blob([b], { type:'audio/wav' })); }
async function soundAllowed(){ const url=silentUrl(); try{ const a=new Audio(url); a.volume=0; a.muted=false; await a.play(); a.pause(); return true; }
  catch(e){ S.why=String(e && e.name || e); return false; } finally{ URL.revokeObjectURL(url); } }
async function run(){
  const t0=performance.now();   // waits for Begin to really work; gives up after 5 minutes (the card then waits for a press)
  while(!(window.__nightBoot && window.__nightBoot.state().done)){ if(performance.now()-t0>300e3){ S.why='boot timeout'; return; } await new Promise(r=>setTimeout(r,250)); }
  const st=document.getElementById('start'), go=document.getElementById('nightBegin'); if(!st || !go || !st.classList.contains('on')){ S.why='no start card'; return; }
  try{ const Lc=await import('./licence.js'); S.lic='waiting'; await Lc.licReady(); S.lic='ok'; }catch(e){ S.why='licence'; return; }   // SPACE-31: only a stand with a good ticket starts
  try{ const Pr=await import('./prep.js'); S.prep='waiting'; S.prep=await Pr.prepReady(); }catch(e){ S.prep='failed'; }   // SPACE-32: at its quality (the wait has its own limit)
  S.allowed=await soundAllowed(); S.tested=true; if(!S.allowed) return;
  if(!st.classList.contains('on')) return;   // a person pressed meanwhile
  S.clicked=true; go.click(); }
/* SPACE-22: a fresh start once a day — only with the launcher (?autostart: the page starts again by itself). After 20 h of running, between
   03:00 and 06:00 local time and with nobody at the stand for 10 minutes, the page reloads (caches built over a long day are let go); a stand
   that runs day and night without such an hour reloads after 48 h at its first 10 quiet minutes. Checked every 30 s. */
export const NIGHTLY=Object.freeze({ upH:20, from:3, to:6, quietMin:10, maxH:48, everyMs:30e3 });
const N={ busyAt:performance.now(), due:false, why:'' };
export function nightlyDue(upMs, hour, quietMs, L=NIGHTLY){ const h=upMs/3600e3, q=quietMs>=L.quietMin*60e3;
  return q && ((h>=L.upH && hour>=L.from && hour<L.to) || h>=L.maxH); }
export const nightlyDbg=()=>({ ...N, asked:ASK, up:performance.now() });
async function nightly(){ let St=null; try{ St=await import('./stand.js'); }catch(e){ return; }
  setInterval(()=>{ const now=performance.now(); if(!St.standWaiting()) N.busyAt=now;
    if(nightlyDue(now, new Date().getHours(), now-N.busyAt) && !N.due){ N.due=true; N.why='nightly'; import('./update.js').then(U=>{ if(!U.updateTake()) location.reload(); }, ()=>location.reload()); } }, NIGHTLY.everyMs); }
if(ASK){ run(); nightly(); }
