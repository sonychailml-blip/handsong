/* SPACE-32 — inside row «SPACE stand page»: Start waits for the room's Detailed files with a bar. The repository has no precache, so the page's own
   wait ended at once ('in'); here the wait is begun again with the answer forced «missing» (the CONTROL: Start must refuse and the bar must show),
   the worker's progress message is played in, then «in» ends it. Put back in finally (the stand already runs: Start is never pressed here). */
import { prepOk, prepDbg, prepForceDbg, prepRestartDbg } from '../../../apps/space/prep.js';
import { t } from '../../../core/i18n.js';

const wait=ms=>new Promise(r=>setTimeout(r, ms));
async function until(f, ms){ const t0=performance.now(); while(performance.now()-t0<ms){ if(f()) return true; await wait(50); } return !!f(); }

export async function checkPrep(ok){ const $=id=>document.getElementById(id), D0=prepDbg();
  try{
    ok('the page\'s own wait ended: '+JSON.stringify({ ok:D0.ok, why:D0.why }), D0.ok && D0.why==='in' && !document.body.classList.contains('space-preparing'));
    prepForceDbg(false, false); prepRestartDbg(); await until(()=>prepDbg().checks>0, 3000);
    const box=$('spacePrep'), busy=document.body.classList.contains('space-preparing');
    ok('CONTROL files missing: Start waits and the bar shows: '+JSON.stringify({ ok:prepOk(), busy, shown:!box.hidden, text:$('spacePrepText').textContent }),
      !prepOk() && busy && !box.hidden && $('spacePrepText').textContent===t('space.prep.text', { p:0 }));
    if(navigator.serviceWorker){ navigator.serviceWorker.dispatchEvent(new MessageEvent('message', { data:{ type:'handsong-space-fill', done:30, all:120 } }));
      ok('the worker\'s progress moves the bar: '+$('spacePrepText').textContent+' '+$('spacePrepFill').style.width, $('spacePrepText').textContent===t('space.prep.text', { p:25 }) && $('spacePrepFill').style.width==='25%'); }
    else ok('not checked: no service worker here', true);
    prepForceDbg(true); const done=await until(()=>prepOk(), 3000);
    ok('files in: Start works, the bar goes: '+JSON.stringify({ ok:prepOk(), why:prepDbg().why }), done && prepDbg().why==='in' && box.hidden && !document.body.classList.contains('space-preparing'));
  } finally{ prepForceDbg(null, false); if(!prepOk()){ prepForceDbg(true); prepForceDbg(null, false); } }
}
