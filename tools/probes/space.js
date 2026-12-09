/* SPACE-1: the probe entry of the Space page (?probe): its own rows behind its own small lock. P.space = P.all = P.quick on this page. */
import { checkSpaceIdentity } from './space/identity.js';
import { checkSpaceStand } from './space/stand.js';   // SPACE-2
import { checkSpaceEq } from './space/eq.js';   // SPACE-23
import { checkSpaceLoud } from './space/loud.js';   // SPACE-23

export { checkSpaceIdentity, checkSpaceStand, checkSpaceEq, checkSpaceLoud };
/* every Space row, one verdict line (the runner reads «[probe] …» lines) */
export async function space(){
  const rows=[['SPACE is its own app', checkSpaceIdentity], ['SPACE stand page', checkSpaceStand], ['SPACE room sound (EQ)', checkSpaceEq], ['SPACE loudness even', checkSpaceLoud]], out=[]; let bad=0;
  for(const [name, f] of rows){ const t0=performance.now(); let r;
    try{ r=await f(); }catch(e){ r={ pass:false, diffs:['threw: '+(e&&e.stack||e)] }; }
    if(!r.pass) bad++; out.push({ check:name, status:r.pass?'pass':'NOT A PASS', differences:(r.diffs||[]).length, ms:Math.round(performance.now()-t0), diffs:r.diffs||[] });
    console.log(`[probe] ${name}: ${r.pass?'pass':'NOT A PASS — '+(r.diffs||[]).join(' · ')}${r.note?' · '+r.note:''} · ${Math.round(performance.now()-t0)} ms`); }   // eslint-disable-line no-console
  console.log(`[probe] P.space: ${bad ? 'NOT A PASS' : 'PASS'} — ${rows.length} rows, ${bad} failed`);   // eslint-disable-line no-console
  return { pass:!bad, rows:out, seconds:+(out.reduce((s,x)=>s+x.ms,0)/1000).toFixed(1) };
}
export const all=space, quick=space;
/* one probe at a time: a call while another runs refuses in words */
let LOCK=null; const API={};
for(const [n,v] of Object.entries({ space, all, quick, checkSpaceIdentity, checkSpaceStand, checkSpaceEq, checkSpaceLoud }))
  API[n]=(...a)=>{ if(LOCK){ const why=`P.${LOCK} is still running — wait for its result before P.${n}()`; console.warn('[probe] '+why); return { pass:false, refused:true, why }; }   // eslint-disable-line no-console
    LOCK=n; let r; try{ r=v(...a); }catch(e){ LOCK=null; throw e; } if(r && typeof r.then==='function') return r.finally(()=>{ LOCK=null; }); LOCK=null; return r; };
export const api=()=>API;
export function install(){ window.P=API; console.log('[probe] window.P ready — await P.space()'); }   // eslint-disable-line no-console
