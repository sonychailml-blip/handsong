/* SPACE-23 — row «SPACE loudness even». A stand gives each player a new sound (and the room may change): every timbre it can offer — the
   forest's (the profile's) and the rain room's own — plays a 4-note phrase (vol 0.7, dry, offline on the render copy) with the level trims the
   stand applies; the K-like loudness of each (kLoud below) lies within ±LOUD_BAND dB of their median. CONTROL: a timbre measured without
   its trim (the Firefly, +16 dB) must leave the band. The render copy's trims are reset by every render (renderReset). */
import { timbreIdx, timbreInstall } from '../../../core/audio.js';
import { RAIN_ROOM } from '../../../apps/space/rooms/rain/pure/room.js';

export const LOUD_BAND=1.5;
const FILES=Object.freeze({ 'rain/e-piano':'e-piano', 'rain/vibraphone':'vibraphone', 'rain/nylon':'nylon', 'rain/celesta':'celesta', 'rain/flugelhorn':'flugelhorn' });
const F=[220, 329.63, 440, 659.26];   // A3 E4 A4 E5 — the playing's span
/* the K-like loudness of the listening page (tools/listen/night-listen.js analyse; the same arithmetic as Night's timbre row), dB */
function kLoud(x, rate){
  const a1=Math.exp(-2*Math.PI*100/rate), a2=Math.exp(-2*Math.PI*2000/rate), sh=Math.pow(10,4/20)-1, n=x.length, w=new Float32Array(n);
  let x1=0,y1=0,x2=0,y2=0,lp=0;
  for(let i=0;i<n;i++){ const v=x[i]; y1=a1*(y1+v-x1); x1=v; y2=a1*(y2+y1-x2); x2=y1; lp=lp*a2+(1-a2)*y2; w[i]=y2+sh*(y2-lp); }
  const win=Math.round(0.4*rate), hop=Math.round(0.1*rate), ms=[];
  for(let a=0;a+win<=n;a+=hop){ let e=0; for(let i=a;i<a+win;i++) e+=w[i]*w[i]; ms.push(e/win); }
  ms.sort((p,q)=>q-p); const top=ms.slice(0, Math.max(1, Math.ceil(ms.length/4)));
  return 10*Math.log10(top.reduce((s,v)=>s+v,0)/top.length+1e-12);
}
const mid=b=>{ const m=new Float32Array(b.L.length); for(let i=0;i<m.length;i++) m[i]=(b.L[i]+b.R[i])/2; return m; };
export async function checkSpaceLoud(){ const diffs=[];
  const R=await import('../../../core/render.js'), eng=await import('../../../core/audio.js?render');
  const prof=await (await fetch(new URL('../../../apps/space/data/space.json', import.meta.url), { cache:'no-store' })).json();
  for(const [id, f] of Object.entries(FILES)) if(timbreIdx('ld', id)==null){   // the rain room's session records (installed once per page, as the room does)
    const why=timbreInstall(await (await fetch(new URL('../../../apps/space/rooms/rain/timbres/'+f+'.json', import.meta.url))).json()); if(why) diffs.push(id+': not installed — '+why); }
  const lv={ ...prof.levels }, vc={ ...(prof.voices||{}) }; for(const T of RAIN_ROOM.music.timbres){ lv[T.id]=T.level; vc[T.id]=T.voices; }
  const ids=[...prof.timbres, ...RAIN_ROOM.music.timbres.map(x=>x.id)], off=undefined;
  if(!ids.every(id=>id in lv)) diffs.push('a timbre without a level: '+ids.filter(id=>!(id in lv)).join(', '));
  const loud=async(id, trims)=>{ const i=eng.LEAD_INSTR.findIndex(x=>x.id===id); if(i<0) return null;
    const b=await R.goldRender(e=>{ e.setTimbreTrim(trims); e.setNightStrikes(vc); F.forEach((f,j)=>{ e.applyFx({}); e.leadOn('p'+j,f,0.7,i,off,off,off,off,0.05+1.0*j); e.leadOff('p'+j,off,0.05+1.0*j+0.9); }); }, 4.6);
    return kLoud(mid(b), b.rate); };
  const got={}; for(const id of ids){ const L=await loud(id, lv); if(L==null) diffs.push(id+': not in the engine'); else got[id]=L; }
  const v=Object.values(got).sort((a,b)=>a-b), med=v.length ? v[v.length>>1] : 0;
  for(const [id, L] of Object.entries(got)) if(!(Math.abs(L-med)<=LOUD_BAND)) diffs.push(`${id}: ${(L-med>=0?'+':'')+(L-med).toFixed(2)} dB from the median (±${LOUD_BAND})`);
  { const { ['solo.firefly']:_, ...bare }=lv, L=await loud('solo.firefly', bare);
    if(L==null || Math.abs(L-med)<=LOUD_BAND) diffs.push(`CONTROL: the Firefly without its trim stayed in the band (${L==null ? 'no render' : (L-med).toFixed(2)+' dB'}) — the band cannot fail`); }
  return { pass:!diffs.length, diffs, note:`median ${med.toFixed(1)} dB · `+Object.entries(got).map(([id,L])=>`${id.replace(/^solo\./,'')} ${(L-med>=0?'+':'')+(L-med).toFixed(1)}`).join(' · ') };
}
