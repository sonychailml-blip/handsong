/* SPACE-31 — inside row «SPACE stand page»: the stand opens with a key. The runner started this page with a ticket signed by the TEST key (its
   server serves the test public key as apps/space/pure/lickey.js); here more tickets are signed in the page with the test private key (handed over by
   the runner only; no build carries it). The server is never asked: licence.js's poster is replaced. Each part with its CONTROL; everything is put back. */
import { licOk, licDbg, licInfo, licMode, licPostDbg, licRecheckDbg, licStoreDbg, licTickDbg, licPhoneDbg, licLinkDbg, licActMsDbg, LICENCE } from '../../../apps/space/licence.js';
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
    /* SPACE-42: a typed key with no ticket takes nothing: one look from a throw-away device number ('play', which the server answers «device»
       for a key that exists and is on, writing nothing); the stand runs; the seat is taken only after a real play (a short glance takes nothing) */
    licActMsDbg(400); licPhoneDbg(false);
    answer=async b=>b.op==='activate' ? { ok:true, ticket:await sign({ ...base, k:'ABCD-EFGH-JKMN', iat:Date.now() }) } : b.op==='play' && b.dev!==D0.dev ? { ok:false, why:'device' } : { ok:true };
    const s0=sent.length; $('spaceLockKey').value=' abcd efgh jkmn '; $('spaceLockGo').click(); await until(()=>licOk(), 3000); await frames(1);
    const look=sent.slice(s0);
    ok('a typed key opens the stand and takes nothing: '+JSON.stringify(look), licOk() && !lockOn() && licDbg().pending && look.length===1 && look[0].op==='play' && look[0].key==='ABCD-EFGH-JKMN' && look[0].dev!==D0.dev && look[0].n===0 && !look.some(b=>b.op==='activate'));
    ok('the panel says it starts with the first play', licInfo().pend && (opsShow(true), opsTab('report'), await frames(2), $('spaceOpsLicTx').textContent.includes(t('space.ops.licPend'))) && $('spaceOpsLicFree').disabled); opsShow(false);
    licMode('play', 1000); await wait(150); licMode('wait', 1150); await wait(500);
    ok('CONTROL: a glance shorter than a real play takes nothing', !sent.slice(s0).some(b=>b.op==='activate') && licDbg().pending);
    licMode('play', 2000); await until(()=>sent.slice(s0).some(b=>b.op==='activate'), 3000); await until(()=>!licDbg().pending, 2000); await frames(1);
    const last=sent.slice(s0).find(b=>b.op==='activate');
    ok('a real play takes the seat: '+JSON.stringify(last), licOk() && !licDbg().pending && !!licDbg().p && last.key==='ABCD-EFGH-JKMN' && last.dev===D0.dev && Object.keys(last).sort().join()==='dev,key,op,open,os');
    licMode('wait', 3000);
    /* a refusal at the first play (all its computers taken) locks at the next waiting moment, never mid-play */
    answer=async b=>b.op==='activate' ? { ok:false, why:'busy' } : b.op==='play' && b.dev!==D0.dev ? { ok:false, why:'device' } : { ok:true };
    licStoreDbg({ ticket:'' }); await licRecheckDbg(); ok('no ticket again: runs, nothing taken', licOk() && licDbg().pending);
    standHandsDbg(1); licMode('play', 4000); await until(()=>sent.at(-1).op==='activate', 3000); await wait(100);
    ok('busy at the first play: still playing, not locked mid-play', licOk() && !lockOn());
    standHandsDbg(0); licMode('wait', 9000); await until(()=>standWaiting(), 8000); licTickDbg(); await wait(100);
    ok('…locked «busy» at the waiting moment: '+licDbg().why, !licOk() && licDbg().why==='busy' && lockOn());
    standHandsDbg(null);
    /* an unknown key: locked at once, nothing taken */
    answer=async b=>b.op==='play' ? { ok:false, why:'unknown' } : { ok:true }; licStoreDbg({ ticket:'' }); const s1=sent.length; await licRecheckDbg();
    ok('an unknown key: locked «unknown», nothing activated', !licOk() && licDbg().why==='unknown' && !sent.slice(s1).some(b=>b.op==='activate'));
    /* a phone: no call at all; the card asks for the stand's laptop and offers the link; CONTROL: the same key on a computer does look */
    licPhoneDbg(true); const s2=sent.length; await licRecheckDbg(); await frames(1);
    const box=$('spaceLock'), link=$('spaceLockLink').textContent;
    ok('a phone: nothing sent, the laptop card and the link: '+link, !licOk() && lockOn() && sent.length===s2 && box.classList.contains('space-lock-phone')
      && getComputedStyle(box.querySelector('.space-lock-phonebox')).display!=='none' && getComputedStyle(box.querySelector('.space-lock-row')).display==='none'
      && new URL(link).searchParams.get('k')==='ABCD-EFGH-JKMN' && link===licLinkDbg() && $('spaceLockWhy').hidden && $('spaceLockCopy').textContent===t('space.lic.copy'));
    licPhoneDbg(false); answer=async b=>b.op==='play' && b.dev!==D0.dev ? { ok:false, why:'device' } : { ok:true }; await licRecheckDbg(); await frames(1);
    ok('CONTROL: the same key on a computer looks once and runs', licOk() && licDbg().pending && sent.length===s2+1 && !box.classList.contains('space-lock-phone'));
    licActMsDbg(null);
    /* back to the typed key's ticket for the rows below */
    answer=async b=>b.op==='activate' ? { ok:true, ticket:await sign({ ...base, k:'ABCD-EFGH-JKMN', iat:Date.now() }) } : { ok:true };
    licStoreDbg({ ticket:await sign({ ...base, k:'ABCD-EFGH-JKMN', iat:Date.now() }) }); await licRecheckDbg();
    const lastSent=sent.at(-1); $('spaceLockKey').value='nonsense'; $('spaceLockGo').click(); await frames(1);
    ok('CONTROL: a malformed key asks for the form, nothing sent', licDbg().why==='form' && sent.at(-1)===lastSent);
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
  finally{ opsShow(false); standHandsDbg(null); licPostDbg(null); licPhoneDbg(null); licActMsDbg(null); licStoreDbg({ ...kept, pend:null }); await licRecheckDbg(); }
  ok('put back: the runner\'s ticket opens the stand again', licOk() && !lockOn() && licDbg().key===D0.key);
  void LICENCE; }
