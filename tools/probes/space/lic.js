/* SPACE-31 — inside row «SPACE stand page»: the stand opens with a key. The runner started this page with a ticket signed by the TEST key (its
   server serves the test public key as apps/space/pure/lickey.js); here more tickets are signed in the page with the test private key (handed over by
   the runner only; no build carries it). The server is never asked: licence.js's poster is replaced. Each part with its CONTROL; everything is put back. */
import { licOk, licDbg, licInfo, licMode, licPostDbg, licRecheckDbg, licStoreDbg, licTickDbg, LICENCE } from '../../../apps/space/licence.js';
import { payloadText, LIC } from '../../../apps/space/pure/licence.js';
import { opsShow, opsTab } from '../../../apps/space/ops.js';
import { t } from '../../../core/i18n.js';
import { standWaiting, standHandsDbg } from '../../../apps/space/stand.js';

const wait=ms=>new Promise(r=>setTimeout(r, ms));
async function until(f, ms){ const t0=performance.now(); while(performance.now()-t0<ms){ if(f()) return true; await wait(50); } return !!f(); }
const frames=n=>new Promise(r=>{ const f=()=>{ if(--n<=0) r(); else requestAnimationFrame(f); }; requestAnimationFrame(f); });
const b64u=bytes=>{ let s=''; for(const b of new Uint8Array(bytes)) s+=String.fromCharCode(b); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
async function signer(){ const priv=window.__spaceTestPriv; if(!priv) return null;   // the runner hands the TEST private key over (tools/space-licence/test-ticket.mjs); no build carries it
  const key=await crypto.subtle.importKey('jwk', priv, { name:'ECDSA', namedCurve:'P-256' }, false, ['sign']);
  return async p=>{ const body=payloadText(p); return body+'.'+b64u(await crypto.subtle.sign({ name:'ECDSA', hash:'SHA-256' }, key, new TextEncoder().encode(body))); }; }

export async function checkLic(ok){ const $=id=>document.getElementById(id), D0=licDbg(), kept=JSON.parse(localStorage.getItem('handsong.space.standLic')||'{}');
  const sent=[]; let answer=()=>({ ok:false, why:'offline' });
  const lockOn=()=>!$('spaceLock').hidden && document.body.classList.contains('space-locked');
  try{
    ok('the runner\'s test ticket opens the stand: '+JSON.stringify({ ok:D0.ok, why:D0.why, kind:D0.p && D0.p.t }), licOk() && D0.ok && !lockOn() && $('spaceLicMark').hidden);
    const sign=await signer(); if(!sign){ ok('not checked: no test key (only the runner signs test tickets)', true); return; }
    const now=Date.now(), base={ v:1, k:D0.key, d:D0.dev, n:'', t:'year', iat:now, exp:now+30*864e5, end:now+300*864e5, hrs:LIC.hours };
    licPostDbg(async (body)=>{ sent.push(body); return new Response(JSON.stringify(await answer(body)), { status:200 }); });
    /* the mark: «Demo» on a demo key, the firm's name on a bought one; CONTROL: a bought key without a name shows nothing */
    licStoreDbg({ ticket:await sign({ ...base, t:'demo' }) }); await licRecheckDbg(); await frames(1);
    ok('a demo key: «Demo» on the screen: '+$('spaceLicMark').textContent, licOk() && !$('spaceLicMark').hidden && $('spaceLicMark').textContent===t('space.lic.demoMark'));
    licStoreDbg({ ticket:await sign({ ...base, n:'Pixel AI' }) }); await licRecheckDbg(); await frames(1);
    ok('a bought key: the firm\'s name: '+$('spaceLicMark').textContent, licOk() && !$('spaceLicMark').hidden && $('spaceLicMark').textContent==='Pixel AI');
    /* refusals: another computer's ticket (the server then says busy), a forged payload, the clock put back while offline */
    answer=()=>({ ok:false, why:'busy' }); licStoreDbg({ ticket:await sign({ ...base, d:'z'.repeat(20) }) }); await licRecheckDbg(); await frames(1);
    ok('another computer\'s ticket: locked, «busy»: '+JSON.stringify({ why:licDbg().why, sent:sent.length }), !licOk() && lockOn() && licDbg().why==='busy' && $('spaceLockWhy').textContent===t('space.lic.why.busy') && sent.at(-1).op==='activate');
    const good=await sign(base), forged=payloadText({ ...base, end:base.end+3650*864e5 })+'.'+good.split('.')[1];
    answer=()=>({ ok:false, why:'offline' }); licStoreDbg({ ticket:forged }); await licRecheckDbg();
    ok('CONTROL: a forged end date fails the signature: '+licDbg().why, !licOk() && lockOn() && licDbg().why==='offline');
    licStoreDbg({ ticket:good, seenMax:now+3*3600e3 }); await licRecheckDbg();
    ok('the clock put back, offline: locked «clock»: '+licDbg().why, !licOk() && licDbg().why==='clock' && $('spaceLockWhy').textContent===t('space.lic.why.clock'));
    licStoreDbg({ seenMax:0, ticket:await sign({ ...base, iat:now-40*864e5, exp:now-10*864e5 }) }); await licRecheckDbg();
    ok('a ticket run out, offline: «renew»: '+licDbg().why, !licOk() && licDbg().why==='renew');
    /* a typed key: loosely written, the server's ticket proved, the stand opens; the call carried only the key, the device, a system word */
    answer=async b=>b.op==='activate' ? { ok:true, ticket:await sign({ ...base, k:'ABCD-EFGH-JKMN', iat:Date.now() }) } : { ok:true };
    $('spaceLockKey').value=' abcd efgh jkmn '; $('spaceLockGo').click(); await until(()=>licOk(), 3000); await frames(1);
    const last=sent.at(-1);
    ok('a typed key opens the stand: '+JSON.stringify(last), licOk() && !lockOn() && last.op==='activate' && last.key==='ABCD-EFGH-JKMN' && last.dev===D0.dev && Object.keys(last).sort().join()==='dev,key,op,open,os');
    $('spaceLockKey').value='nonsense'; $('spaceLockGo').click(); await frames(1);
    ok('CONTROL: a malformed key asks for the form, nothing sent', licDbg().why==='form' && sent.at(-1)===last);
    /* a play with a hand: its minutes go to the list */
    licStoreDbg({ pend:null });   // plays of the rows before (their posts failed: no server here) wait in pend — a real stand sends them with the next
    const n0=sent.length; licMode('play', 1000); licMode('wait', 1000+3*60000); await until(()=>sent.length>n0, 2000);
    ok('a play\'s minutes posted: '+JSON.stringify(sent.at(-1)), sent.length===n0+1 && sent.at(-1).op==='play' && sent.at(-1).min===3 && sent.at(-1).n===1);
    licMode('play', 1000); licMode('wait', 1000+2000); ok('CONTROL: a glance under 6 s is no play', sent.length===n0+1);
    /* the panel: the key shown (last group hidden), «Free this computer» on the second tap → locked «released» */
    opsShow(true); opsTab('report'); await frames(2); const tx=$('spaceOpsLicTx').textContent;
    ok('the panel shows the licence: '+tx, /ABCD-EFGH-••••/.test(tx) && !tx.includes('JKMN') && !$('spaceOpsLic').closest('[hidden]'));
    answer=()=>({ ok:true }); $('spaceOpsLicFree').click(); await frames(1); const n1=sent.length; $('spaceOpsLicFree').click(); await until(()=>!licOk(), 3000); await frames(1);
    ok('freeing this computer: locked «released»: '+JSON.stringify({ why:licDbg().why, op:sent.at(-1).op }), sent.length===n1+1 && sent.at(-1).op==='release' && !licOk() && licDbg().why==='released' && lockOn());
    /* a ticket that runs out while the stand runs: locked only at a waiting moment (never mid-play) — here the start card / waiting counts */
    licStoreDbg({ ticket:good, seenMax:0, runMin:0, key:D0.key }); await licRecheckDbg(); ok('back to a good ticket', licOk());
    standHandsDbg(0); ok('the stand waits (nobody plays)', await until(()=>standWaiting(), 8000));
    licStoreDbg({ runMin:(LIC.hours+1)*60 }); answer=()=>({ ok:false, why:'offline' }); licTickDbg(); await wait(100);
    ok('too many hours offline: locked at the waiting moment: '+licDbg().why, !licOk() && licDbg().why==='hours');
  }catch(e){ ok('threw: '+(e && e.message || e), false); }
  finally{ opsShow(false); standHandsDbg(null); licPostDbg(null); licStoreDbg({ ...kept, pend:null }); await licRecheckDbg(); }
  ok('put back: the runner\'s ticket opens the stand again', licOk() && !lockOn() && licDbg().key===D0.key);
  void LICENCE; }
