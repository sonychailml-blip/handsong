/* SPACE-23 / CORE-37 — row «SPACE room sound (EQ)». An untouched stand builds no EQ: the master path is Night's (no 'eq' in it). A preset
   picked by a real click and a band moved by a real slider reach the engine: the three filters stand between the master and its dynamics
   (the old direct link is gone — Web Audio refuses to undo a link that does not exist: CONTROL, an unlinked pair refuses), and their summed
   response equals three reference filters built with the bands' values (exact arithmetic of the browser's own filters). The bands are
   clamped to ±EQ.maxDb. Everything is put back: the operator's stored bands (or none, the filters flat). Every wait has a limit and fails at it. */
import { masterEq, masterDyn, engineCtx, AC } from '../../../core/audio.js';
import { EQ, eqDbg, eqSet, eqNow } from '../../../apps/space/eq.js';
import { opsShow, opsTab, opsOpen } from '../../../apps/space/ops.js';
import { t } from '../../../core/i18n.js';

const wait=ms=>new Promise(r=>setTimeout(r, ms));
const HZ=new Float32Array([50, 120, 400, 1000, 3000, 6000, 12000]);
/* the summed response (dB) of three filters at HZ */
function respDb(nodes){ const n=HZ.length, mag=new Float32Array(n), ph=new Float32Array(n), sum=new Float64Array(n);
  for(const b of nodes){ b.getFrequencyResponse(HZ, mag, ph); for(let i=0;i<n;i++) sum[i]+=20*Math.log10(mag[i]); } return [...sum]; }
/* reference filters on the same context, built with the values directly (no ramp) */
function refDb(db){ const bands=masterEq().bands, types=['lowshelf', 'peaking', 'highshelf'];
  const nodes=bands.map((f,i)=>{ const b=AC.createBiquadFilter(); b.type=types[i]; b.frequency.value=f; if(i===1) b.Q.value=masterEq().nodes[1].Q.value; b.gain.value=db[EQ.bands[i]]; return b; });
  return respDb(nodes); }
/* is a → b linked? disconnect answers (it throws on a missing link); a found link is put back at once */
function linked(a, b){ try{ a.disconnect(b); }catch(e){ return false; } a.connect(b); return true; }

export async function checkSpaceEq(){ const diffs=[], notes=[]; const had=eqDbg().stored;
  if(!AC) return { pass:false, diffs:['no live engine — the row runs after the start'] };
  try{
    const M=engineCtx().master, head=M.glue||M.limiter;
    if(!had && !masterEq().built){
      if(masterDyn().path.includes('eq')) diffs.push(`an untouched stand lists an EQ in its master path (${masterDyn().path.join(' → ')})`);
      if(!linked(M.in, head)) diffs.push('an untouched stand: the master does not feed its dynamics directly');
    } else notes.push('the EQ was already built on this page — the untouched check needs a fresh page');
    { const g1=AC.createGain(), g2=AC.createGain(); if(linked(g1, g2)) diffs.push('CONTROL: Web Audio undid a link that never existed — the link test proves nothing'); }
    /* a preset by a real click on its button in the operator's panel */
    opsShow(true); opsTab('sound'); await wait(50);
    const btn=[...document.querySelectorAll('#spaceOpsEq button')].find(b=>b.dataset.id==='hall');
    if(!btn) diffs.push('the panel has no «hall» preset button'); else btn.click();
    const want=EQ.presets.hall;
    if(eqDbg().preset!=='hall') diffs.push(`the hall button gave the bands ${JSON.stringify(eqNow())}`);
    if(!btn || !btn.classList.contains('on')) diffs.push('the hall button is not lit after the click');
    const E=masterEq(); if(!E.built) diffs.push('a preset picked, but no EQ in the engine');
    else {
      if(!masterDyn().path.includes('eq')) diffs.push('the master path does not list the EQ');
      if(!linked(M.in, E.nodes[0]) || !linked(E.nodes[0], E.nodes[1]) || !linked(E.nodes[1], E.nodes[2]) || !linked(E.nodes[2], head)) diffs.push('the EQ is not linked master → low → mid → high → dynamics');
      if(linked(M.in, head)) diffs.push('the master still feeds its dynamics directly — the EQ is bypassed in part');
      await wait(600);   // 12 time constants of the 50 ms glide
      const got=respDb(E.nodes), ref=refDb(want), worst=Math.max(...got.map((v,i)=>Math.abs(v-ref[i])));
      if(!(worst<0.01)) diffs.push(`the hall response ${got.map(v=>v.toFixed(2)).join(' ')} dB ≠ the reference ${ref.map(v=>v.toFixed(2)).join(' ')} dB`);
      if(!(got[0]< -4)) diffs.push(`CONTROL: the hall preset cut only ${got[0].toFixed(2)} dB at 50 Hz — the bass is not lowered`);
      notes.push(`hall: ${got.map(v=>v.toFixed(1)).join('/')} dB at ${[...HZ].join('/')} Hz`); }
    /* a band by a real slider */
    { const i=document.getElementById('spaceEq-high'), o=document.getElementById('spaceEqVal-high');
      if(!i) diffs.push('the panel has no treble slider');
      else { i.value='-4'; i.dispatchEvent(new Event('input', { bubbles:true }));
        if(eqNow().high!==-4 || eqNow().low!==want.low) diffs.push(`the treble slider gave ${JSON.stringify(eqNow())}`);
        if(eqDbg().preset!==null) diffs.push(`a band moved by hand still reads as the preset «${eqDbg().preset}»`);
        if(document.querySelector('#spaceOpsEq button.on')) diffs.push('a band moved by hand, but a preset button stays lit');
        if(o && o.textContent!==t('unit.db', { v:'−4' })) diffs.push(`the treble value reads «${o && o.textContent}»`);
        await wait(600); const got=respDb(masterEq().nodes), ref=refDb(eqNow()), worst=Math.max(...got.map((v,k)=>Math.abs(v-ref[k])));
        if(!(worst<0.01)) diffs.push(`after the slider the response is ${worst.toFixed(3)} dB off its reference`); } }
    /* the bands are clamped */
    { const c=eqSet({ low:40, mid:-40, high:'x' }); if(c.low!==EQ.maxDb || c.mid!==-EQ.maxDb || c.high!==0) diffs.push(`out-of-range bands became ${JSON.stringify(c)}`); }
  } finally { eqDbg(true); if(had) eqSet(had); if(opsOpen()) opsShow(false); }   // the operator's own bands come back
  if(JSON.stringify(eqDbg().stored)!==JSON.stringify(had)) diffs.push('the stored bands were not put back');
  return { pass:!diffs.length, diffs, note:notes.join(' · ') };
}
