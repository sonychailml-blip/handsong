/* SPACE-33 — inside row «SPACE stand page»: the stand run from a phone, ready without the internet, the operator's room remembered. The server is
   never asked: control.js's poster is replaced by one that records what the stand hands in and answers with made-up commands. Checked: the stand
   starts with phone control off on a ?probe page; switched on it hands in a snapshot of the law's fields only (its control key's hash, the licence
   key, the room list); good commands are done through the panel's doors (the room, the demo switch) and the room is remembered for the next
   opening; a command for a timbre the stand has not and one outside the law are refused (the CONTROLS), a stale one never done; the panel shows
   the box, the QR's link and «New link» (a second press changes the link); «Now» shows the phone line and the three offline states. Put back in finally. */
import { controlDbg, controlSet, controlPull, controlPostDbg, controlStoreDbg, controlSettings, controlSnapshot, CONTROL } from '../../../apps/space/control.js';
import { CTL, ctlSnap } from '../../../apps/space/pure/control.js';
import { ROOM_STAND_KEY } from '../../../apps/space/roomswitch.js';
import { prepDbg, prepFilesDbg } from '../../../apps/space/prep.js';
import { opsShow, opsTab, opsState, opsFlagSet } from '../../../apps/space/ops.js';
import { nsKey } from '../../../core/storens.js';
import { demoEnabled, demoEnable } from '../../../apps/space/demo.js';
import { sceneRoom, sceneRooms } from '../../../apps/space/scene/host.js';
import { roomSwitch } from '../../../apps/space/roomswitch.js';
import { licInfo } from '../../../apps/space/licence.js';
import { t } from '../../../core/i18n.js';

const wait=ms=>new Promise(r=>setTimeout(r, ms));
async function until(f, ms){ const t0=performance.now(); while(performance.now()-t0<ms){ if(f()) return true; await wait(50); } return !!f(); }
const frames=n=>new Promise(r=>{ const f=()=>{ if(--n<=0) r(); else requestAnimationFrame(f); }; requestAnimationFrame(f); });
const hex=async s=>[...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)))].map(x=>x.toString(16).padStart(2, '0')).join('');

export async function checkCtl(ok){ const $=id=>document.getElementById(id), D0=controlDbg(), room0=sceneRoom(), demo0=demoEnabled(), kept=localStorage.getItem(ROOM_STAND_KEY), F0=prepDbg().files;
  const key0=(JSON.parse(localStorage.getItem(nsKey(CONTROL.key))||'{}')||{}).key;
  const sent=[]; let answer=()=>({ ok:true, now:Date.now(), watch:false, cmds:[] });
  try{
    ok('a ?probe page starts with phone control off: '+JSON.stringify({ on:D0.on, ticking:D0.ticking, hasKey:D0.hasKey }), !D0.on && !D0.ticking && D0.hasKey);
    controlPostDbg(async body=>{ sent.push(body); return new Response(JSON.stringify(await answer(body)), { status:200 }); });
    controlSet({ on:true }); await until(()=>controlDbg().ok>0, 5000);   // the first ask done (a second one meanwhile would find it busy)
    const b=sent[0]||{}, s=b.snap||{}, law=Object.keys(ctlSnap({}, 0)).sort().join(','), key=new URL(controlSettings().link).hash.match(/k=([a-z0-9]+)/)[1];
    ok('switched on, it asks at once with a snapshot of the law\'s fields only: '+Object.keys(s).length+' fields, mode '+s.mode, b.op==='pull' && CTL.codeRe.test(b.code) && Object.keys(s).sort().join(',')===law && ['wait', 'play'].includes(s.mode));
    ok('… its control key\'s hash, the licence key and the stand\'s own lists: '+JSON.stringify({ lic:s.lic, rooms:s.rooms.length, timbres:s.timbres.length, music:s.music }),
      s.ctl===await hex(key) && s.lic===licInfo().key && s.rooms.length===sceneRooms().length && s.timbres.length>0 && s.music!=null && s.room===room0);
    const other=sceneRooms().find(id=>id!==room0), now=Date.now();
    answer=()=>({ ok:true, now, watch:true, cmds:[{ n:1, at:now, k:'room', v:other }, { n:2, at:now, k:'demo', v:!demo0 }, { n:3, at:now, k:'timbre', v:'lead.no-such-sound' },
      { n:4, at:now, k:'eval', v:'alert(1)' }, { n:5, at:now-CTL.cmdMaxAgeMs-1000, k:'demo', v:demo0 }] });
    const before=controlDbg(); let got=null; for(let i=0;i<50 && !got;i++){ got=await controlPull(); if(!got) await wait(100); } const after=controlDbg();
    await until(()=>sceneRoom()===other, 15000);
    ok('good commands done through the panel\'s doors: '+JSON.stringify({ room:sceneRoom(), demo:demoEnabled(), applied:after.applied-before.applied }), sceneRoom()===other && demoEnabled()===!demo0 && after.applied-before.applied===2);
    ok('CONTROL: a timbre the stand has not and a command outside the law refused, the stale one never done: '+JSON.stringify({ refused:after.refused-before.refused, done:after.done }), after.refused-before.refused===2 && after.done===4);
    ok('the room is NOT kept for the next opening (SPACE-39: a random room each time): '+localStorage.getItem(ROOM_STAND_KEY), localStorage.getItem(ROOM_STAND_KEY)==null);
    ok('a phone watching: the stand asks every few seconds', after.watch===true && CTL.watchMs<=3000);
    answer=()=>({ ok:true, now:Date.now(), watch:false, cmds:[] }); for(let i=0, r=null;i<50 && !r;i++){ r=await controlPull(); if(!r) await wait(100); }
    const last=sent[sent.length-1]; ok('its next ask hands in the snapshot with the done mark', last && last.snap && last.snap.done===4 && last.done===4);
    /* the panel */
    opsShow(true); opsTab('report'); await frames(2);
    const link=$('spaceOpsCtlLink').href, box=!$('spaceOpsCtlBox').hidden, st=$('spaceOpsCtlState').textContent;
    ok('the panel: the box, the link with the code and key, the last word: '+JSON.stringify({ box, st }), box && /phone\.html#c=[A-Z2-9-]{9}&k=[a-z0-9]{24,48}$/.test(link) && !/space\./.test(st) && st.length>3);
    $('spaceOpsCtlNew').click(); await frames(1); const asked=$('spaceOpsCtlNew').textContent; $('spaceOpsCtlNew').click(); await until(()=>$('spaceOpsCtlLink').href!==link, 3000);
    ok('«New link» asks a second press, then the link changes: '+asked, asked===t('space.ops.licSure') && $('spaceOpsCtlLink').href!==link);
    opsTab('now'); await frames(1);
    { const S=opsState(); ok('«Now»: the phone line', S.some(x=>x.key==='space.state.ctl' && x.ok)); }
    prepFilesDbg({ pre:true, ready:false, done:30, all:120, endAt:0 }); let S=opsState().find(x=>/^space\.state\.off/.test(x.key));
    const l1=S && t(S.key, S.params);
    prepFilesDbg({ done:120, all:120, endAt:performance.now()-10000 }); S=opsState().find(x=>/^space\.state\.off/.test(x.key)); const l2=S && S.key;
    prepFilesDbg({ ready:true }); S=opsState().find(x=>/^space\.state\.off/.test(x.key)); const l3=S && S.key;
    ok('«Now»: downloading, not all, ready without the internet: '+JSON.stringify([l1, l2, l3]), l1===t('space.state.offLoading', { p:25 }) && l2==='space.state.offMissing' && l3==='space.state.offReady');
    prepFilesDbg({ ...F0 }); ok('CONTROL: no precache here (the repository) → no offline line', !opsState().some(x=>/^space\.state\.off/.test(x.key)));
  } finally{ opsShow(false); controlSet({ on:false }); controlPostDbg(null); controlStoreDbg({ done:0, ...(key0 ? { key:key0 } : {}) }); prepFilesDbg({ ...F0 });
    if(demoEnabled()!==demo0){ demoEnable(demo0); opsFlagSet('demo', demo0); }
    if(sceneRoom()!==room0){ await roomSwitch(room0).catch(()=>{}); }
    if(kept==null) localStorage.removeItem(ROOM_STAND_KEY); else localStorage.setItem(ROOM_STAND_KEY, kept); }
}
