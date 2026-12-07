/* SPACE-2 — row «SPACE stand page»: after the start the stand waits — its layer on, the line in words (no raw key), the showing hand drawn;
   a guest never gets Night's controls (no hand for longer than Night's 1.5 s: still hidden — CONTROL: the operator's switch on shows them);
   a press held in the top-left corner opens them; the reset brings the effects back to their values from before anyone played (CONTROL: the
   changed value really took before the reset). Every wait has a limit and fails at it. */
import { standStart, standDbg, standResetDbg, standOpsDbg, STAND } from '../../../apps/space/stand.js';
import { chainKeyOf } from '../../../core/state.js';
import { fxParamsOf } from '../../../core/gestures/fxhand.js';
import { t } from '../../../core/i18n.js';

const frames=n=>new Promise(r=>{ const f=()=>{ if(--n<=0) r(); else requestAnimationFrame(f); }; requestAnimationFrame(f); });
const wait=ms=>new Promise(r=>setTimeout(r, ms));
async function until(f, ms){ const t0=performance.now(); while(performance.now()-t0<ms){ if(f()) return true; await frames(2); } return !!f(); }
const press=(type, x, y)=>{ const e=new Event(type, { bubbles:true }); Object.defineProperty(e, 'clientX', { value:x }); Object.defineProperty(e, 'clientY', { value:y }); document.body.dispatchEvent(e); };
export async function checkSpaceStand(){
  const d=[], notes=[], ok=(what,c)=>{ if(!c) d.push(what); }, $=id=>document.getElementById(id), shown=()=>$('nightShell').classList.contains('show');
  standStart();
  ok('the stand did not start waiting within 3 s: '+JSON.stringify(standDbg().mode), await until(()=>standDbg().mode==='wait' && $('spaceWait').classList.contains('on'), 3000));
  const line=$('spaceWaitText').textContent;
  ok('the waiting line: «'+line+'»', line===t('space.wait') && line.length>3 && !/space\./.test(line));
  ok('the showing hand drawn: no pixels on its canvas', await until(()=>{ const c=$('spaceWaitCv'); if(!c.width) return false; const g=c.getContext('2d').getImageData(0, 0, c.width, c.height).data; for(let i=3;i<g.length;i+=64) if(g[i]>0) return true; return false; }, 4000));
  /* the guest: no controls, even after Night's 1.5 s without hands */
  standOpsDbg(false); await wait(2200); await frames(3);
  ok('a guest sees Night\'s controls', !shown());
  standOpsDbg(true); const ctl=await until(shown, 2000); standOpsDbg(false); await until(()=>!shown(), 2000);
  ok('CONTROL: the operator\'s switch on did not show the controls', ctl);
  /* the operator: a press held in the top-left corner */
  press('pointerdown', 10, 10); await wait(STAND.opsHoldMs+300); press('pointerup', 10, 10);
  ok('a press held in the corner did not open the controls', await until(shown, 2000));
  standOpsDbg(false); await until(()=>!shown(), 2000);
  press('pointerdown', 400, 400); await wait(STAND.opsHoldMs+300); press('pointerup', 400, 400); await frames(3);
  ok('a press held in the middle opened the controls', !shown());
  /* the reset */
  ok('the values before anyone played were not taken within 5 s', await until(()=>!!standDbg().snap, 5000));
  const snap=standDbg().snap, id=snap ? Object.keys(snap)[0] : null, ps= id ? fxParamsOf(chainKeyOf('ld'), id) : [];
  if(id && ps.length){ const v0=snap[id][0], far= v0>0.5 ? 0.05 : 0.95; ps[0].set(far); const took=Math.abs(ps[0].get()-far)<1e-6;
    standResetDbg(); const back=ps[0].get();
    ok(`CONTROL: ${id} set to ${far} did not take (${ps[0].get()})`, took);
    ok(`the reset: ${id} ${back} ≠ ${v0}`, Math.abs(back-v0)<1e-6);
    notes.push(`reset: ${id} ${far} → ${back.toFixed(3)} (before anyone played ${(+v0).toFixed(3)})`); }
  else d.push('no effect to reset: '+JSON.stringify(snap));
  return { pass:!d.length, diffs:d, note:notes.join('; ') };
}
