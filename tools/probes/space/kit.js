/* SPACE-28 — inside row «SPACE stand page»: the client's colour and words, the opening hours, the check before opening, the panel's PIN.
   Each part with its CONTROL; every wait has a limit and fails at it; everything set is put back in finally. */
import { BRAND, brandSet, brandOf, brandShown, brandStage, brandWordsSet, brandWords, brandDbg, lumOf, contrastOf, brandInk } from '../../../apps/space/brand.js';
import { hoursInside, sleepSet, sleepDbg, sleepClockDbg, sleepResetDbg, sleepWake, sleepNow, sleepHours } from '../../../apps/space/sleep.js';
import { checkJudge, checkRun, checkDbg, CHECK } from '../../../apps/space/check.js';
import { PIN, pinSet, pinOn, pinAsk, pinDbg, pinClose, pinUnlockDbg } from '../../../apps/space/pin.js';
import { opsShow, opsDbg, opsTab } from '../../../apps/space/ops.js';
import { themeOf, themeSet } from '../../../apps/space/theme.js';
import { lifeDbg } from '../../../apps/space/lifecycle.js';
import { remoteSet, remoteSettings, remoteSend, remoteSnapshot, remoteDbg, remotePosterDbg, remotePage, REMOTE } from '../../../apps/space/remote.js';   // SPACE-30
import { standView } from '../../../apps/space/status.js';
import { clipsBase, clipsSet, clipsSettings, clipsWhyNot, clipsCardDbg, clipsPing, clipsDbg, CLIPS, clipPage } from '../../../apps/space/clips.js';   // SPACE-29
import { standWaiting, standHandsDbg, STAND } from '../../../apps/space/stand.js';
import { t, lang, setLang } from '../../../core/i18n.js';
const acState=()=>lifeDbg().ac;   // the live context's state, read through the app's own door

const frames=n=>new Promise(r=>{ const f=()=>{ if(--n<=0) r(); else requestAnimationFrame(f); }; requestAnimationFrame(f); });
const wait=ms=>new Promise(r=>setTimeout(r, ms));
async function until(f, ms){ const t0=performance.now(); while(performance.now()-t0<ms){ if(f()) return true; await wait(50); } return !!f(); }
const rootVar=n=>getComputedStyle(document.documentElement).getPropertyValue(n).trim().toLowerCase();
const press=(type, x, y)=>{ const e=new Event(type, { bubbles:true }); Object.defineProperty(e, 'clientX', { value:x }); Object.defineProperty(e, 'clientY', { value:y }); document.body.dispatchEvent(e); };

export async function checkKit(ok, notes){
  const $=id=>document.getElementById(id);
  /* the colour: a dark navy is lifted until it glows (luminance ≥ BRAND.minLum), the text on it the clearer of black and white; a light preset
     takes dark text; both looks take it; the plain light's tints follow. CONTROL: «as in the look» puts the look's own colour back */
  { const col0=brandOf(), look0=themeOf(), def=rootVar('--space-brand');
    try{ brandSet('#10204a'); const sh=brandShown(), b=rootVar('--space-brand'), ink=rootVar('--space-on-brand'), other= ink===BRAND.inkDark ? BRAND.inkLight : BRAND.inkDark;
      ok('a dark colour lifted: '+JSON.stringify({ sh, lum:+lumOf(sh).toFixed(3), b, ink }), b===sh && lumOf(sh)>=BRAND.minLum && lumOf('#10204a')<BRAND.minLum && contrastOf(sh, ink)>=contrastOf(sh, other));
      brandSet(BRAND.presets.find(p=>p[0]==='white')[1]); ok('a light colour takes dark text: '+rootVar('--space-on-brand'), rootVar('--space-on-brand')===BRAND.inkDark && brandInk('#ffffff')===BRAND.inkDark && brandInk('#000080')===BRAND.inkLight);
      themeSet('gallery'); await frames(1); const g=rootVar('--space-brand'); themeSet(look0);
      ok('the other look keeps the colour: '+g, g===brandShown());
      const S=brandStage(); ok('the plain light takes its tints: '+JSON.stringify(S), !!S && S.light!==rootVar('--cv-stage-beam-light') && lumOf(S.light)>lumOf(brandShown()));
      { const sw=[...$('spaceOpsBrand').children]; opsShow(true); opsTab('stand'); await frames(1); const red=[...$('spaceOpsBrand').children].find(b=>b.dataset.id==='red'); if(red) red.click(); await frames(1);
        ok('a swatch picks: '+JSON.stringify({ n:$('spaceOpsBrand').children.length, col:brandOf(), was:sw.length }), $('spaceOpsBrand').children.length===BRAND.presets.length+1 && brandOf()===BRAND.presets.find(p=>p[0]==='red')[1]); opsShow(false); }
      brandSet(null); ok('CONTROL: «as in the look» did not bring the look\'s colour back: '+JSON.stringify({ now:rootVar('--space-brand'), def }), rootVar('--space-brand')===def && brandStage()===null);
    } finally{ brandSet(col0); themeSet(look0); opsShow(false); } }
  /* the words: a typed headline shows as typed and stays through a language change; an empty line follows the language; back to the stand's
     words brings the keys back. CONTROL: the untyped line really changed with the language (the dictionary pass ran) */
  { const W0=brandWords(), lang0=lang;
    try{ brandWordsSet({ h1:'Hello Expo', h2:'', sub:'' }); let D=brandDbg(); const h2en=D.text.h2;
      ok('a typed line: '+JSON.stringify(D.text), D.text.h1==='Hello Expo' && D.keyed.h1===false && D.keyed.h2===true);
      setLang('de'); await frames(1); D=brandDbg();
      ok('it stays through a language change: '+JSON.stringify(D.text), D.text.h1==='Hello Expo' && D.text.h2===t('space.wait2'));
      ok('CONTROL: the untyped line did not follow the language: '+JSON.stringify({ en:h2en, de:D.text.h2 }), h2en!==D.text.h2);
      brandWordsSet({ h1:'', h2:'', sub:'' }); D=brandDbg();
      ok('back to the stand\'s words: '+JSON.stringify(D.text), D.text.h1===t('space.wait1') && D.keyed.h1 && D.keyed.sub && !Object.keys(localStorage).some(k=>k.endsWith(BRAND.wordsKey)));
    } finally{ setLang(lang0); brandWordsSet(W0); } }
  /* the hours: the rule (same day, over midnight, equal = always); outside them the stand sleeps — black, the sound suspended — only with the
     panel closed and nobody playing, and wakes when they begin; the operator wakes it for an hour. CONTROL: with the panel open it stays awake */
  { const H0=sleepHours();
    ok('the hours rule', hoursInside(600,'09:00','21:00') && !hoursInside(21*60,'09:00','21:00') && !hoursInside(8*60+59,'09:00','21:00') && hoursInside(23*60,'22:00','06:00')
      && hoursInside(5*60,'22:00','06:00') && !hoursInside(12*60,'22:00','06:00') && hoursInside(0,'10:00','10:00'));
    try{ standHandsDbg(0); const waited=await until(()=>standWaiting(), STAND.hintMs+4000); ok('the stand waits before the hours rows', waited);   // nobody in view: the waiting screen
      sleepSet({ on:true, from:'09:00', to:'21:00' });
      const day=new Date(2026, 11, 9, 12, 0), night=new Date(2026, 11, 9, 23, 30), morning=new Date(2026, 11, 10, 9, 1);
      let D=sleepClockDbg(day); ok('in the hours: awake '+JSON.stringify(D), !D.asleep && D.open);
      opsShow(true); D=sleepClockDbg(night); ok('CONTROL: fell asleep with the panel open: '+JSON.stringify(D), !D.asleep && !D.open);
      const waiting=standWaiting(); opsShow(false); await wait(10); D=sleepClockDbg(night);
      const run=await until(()=>acState()!=='running', 3000);
      ok('outside the hours, the panel closed: asleep '+JSON.stringify({ waiting, asleep:D.asleep, shown:D.shown, held:lifeDbg().held, ac:acState() }), waiting && D.asleep && D.shown && lifeDbg().held && run);
      sleepWake(); D=sleepDbg(); const back=await until(()=>!acState() || acState()==='running', 3000);
      ok('woken for an hour: '+JSON.stringify({ D, ac:acState() }), !D.asleep && D.woken && !D.shown && !lifeDbg().held && back);
      sleepResetDbg(); D=sleepClockDbg(night); ok('asleep again', D.asleep); D=sleepClockDbg(morning);
      const back2=await until(()=>!acState() || acState()==='running', 3000);
      ok('wakes by itself when the hours begin: '+JSON.stringify(D), !D.asleep && D.open && back2);
      sleepClockDbg(day); sleepNow(); D=sleepDbg(); ok('«Sleep now» in the hours: '+JSON.stringify(D), D.asleep && D.forced);
      D=sleepClockDbg(day); ok('it stays asleep in the same hours', D.asleep);
      /* someone playing: no sleep (the stand counts a hand; its play mode starts after the stand's own wait) */
      sleepResetDbg(); await until(()=>acState()==='running', 3000); standHandsDbg(1); const playing=await until(()=>!standWaiting(), 4000);
      D=sleepClockDbg(night); ok('never in the middle of a play: '+JSON.stringify({ playing, asleep:D.asleep }), playing && !D.asleep);
    } finally{ standHandsDbg(null); sleepSet(H0); sleepResetDbg(); opsShow(false); await until(()=>!acState() || acState()==='running', 3000); }
    ok('the sound runs again after the hours rows: '+acState(), !acState() || acState()==='running'); }
  /* the check before opening: the verdict law on made-up samples, then one real run from the button (the list in words, a test sound played) */
  { const good=checkJudge({ cam:[30,30], pic:[50,55], dark:false, sound:true, bt:false, played:true });
    const bad=checkJudge({ cam:[0,0], pic:[], dark:false, sound:false, bt:true, played:false });
    const slow=checkJudge({ cam:[14,15], pic:[18], dark:true, sound:true, bt:false, played:true });
    ok('the verdicts: '+JSON.stringify([good, bad, slow].map(L=>L.map(i=>i.id+':'+i.ok))),
      good.every(i=>i.ok==='ok') && good.length===5 && bad.find(i=>i.id==='camera').ok==='bad' && bad.find(i=>i.id==='sound').ok==='bad' && bad.some(i=>i.id==='bt')
      && slow.find(i=>i.id==='camera').ok==='warn' && slow.find(i=>i.id==='light').ok==='warn' && slow.find(i=>i.id==='picture').ok==='warn');
    try{ opsShow(true); opsTab('now'); await frames(1); $('spaceOpsCheck').click(); const busy=!$('spaceOpsCheckBar').hidden;
      const done=await until(()=>!checkDbg().busy && $('spaceOpsCheckList').children.length>0, CHECK.ms+4000), L=[...$('spaceOpsCheckList').children].map(li=>li.textContent);
      ok('the check from the button: '+JSON.stringify({ busy, done, L, D:checkDbg() }), busy && done && L.length>=4 && !L.some(x=>/space\.|\{/.test(x)) && checkDbg().last.items.some(i=>i.id==='heard'));
    } finally{ opsShow(false); } }
  /* the PIN: the corner hold shows the pad; a wrong PIN opens nothing; the right one opens the panel; five wrong ones lock the pad.
     CONTROL: without a PIN the way in is straight */
  { const had=pinOn();
    try{ pinSet('2468'); press('pointerdown', 10, 10); const pad=await until(()=>pinDbg().open, STAND.opsHoldMs+2000); press('pointerup', 10, 10);
      ok('the corner hold asks for the PIN: '+JSON.stringify({ pad, panel:opsDbg().open }), pad && !opsDbg().open);
      const key=d=>$('spacePinPad').querySelector('button[data-d="'+d+'"]').click();
      for(const d of '2467') key(d); await wait(PIN.shakeMs+50);
      ok('a wrong PIN opens nothing: '+JSON.stringify(pinDbg()), !opsDbg().open && pinDbg().open && pinDbg().wrong===1 && pinDbg().typed===0);
      for(const d of '2468') key(d); await frames(1);
      ok('the right PIN opens the panel: '+JSON.stringify({ pin:pinDbg(), panel:opsDbg().open }), opsDbg().open && !pinDbg().open);
      opsShow(false);
      let n=0; pinAsk(()=>{ n++; }); for(let k=0;k<PIN.tries;k++){ for(const d of '1111') key(d); await wait(PIN.shakeMs+30); }
      const L=pinDbg(); for(const d of '2468') key(d); await frames(1);
      ok('five wrong ones lock it: '+JSON.stringify({ L, n }), L.locked && n===0 && /\d/.test($('spacePinMsg').textContent));
      pinUnlockDbg(); pinClose();
      pinSet(null); let m=0; const shown=pinAsk(()=>{ m++; });
      ok('CONTROL: without a PIN the way in was not straight: '+JSON.stringify({ shown, m }), shown===false && m===1 && !pinDbg().open);
    } finally{ pinUnlockDbg(); pinClose(); if(!had) pinSet(null); opsShow(false); } }
  await checkClips(ok, $);
  await checkRemote(ok, $);
  notes.push('SPACE-28: colour, words, hours, check, PIN; SPACE-29: the clip by QR; SPACE-30: looked after from afar');
}

/* SPACE-29: the clip by QR — the address law (https only, no user name, no query); off by default and nothing sent; the reasons it waits; the QR
   card on the waiting screen (the code drawn: a white quiet zone, a dark finder corner; the words, the privacy line); «Check the connection»
   with the page's fetch stood in for (nothing leaves): the days read, a refused key named. CONTROL: an http address is refused */
async function checkClips(ok, $){ const C0=clipsSettings(), f0=window.fetch;
  ok('the address law', clipsBase('https://clips.example.org/')==='https://clips.example.org' && clipsBase('https://x.example/a/b/')==='https://x.example/a/b'
    && clipsBase('clips.example.org')==='https://clips.example.org' && clipsBase('')===null && clipsBase('https://u:p@x.example')===null && clipsBase('https://x.example/?k=1')===null && clipsBase('ftp://x.example')===null);
  ok('CONTROL: an http address was taken', clipsBase('http://clips.example.org')===null);
  ok('off by default, nothing filmed: '+JSON.stringify(clipsDbg()), !C0.on && clipsWhyNot()==='off' && !clipsDbg().recording && clipsDbg().sent===0);
  try{ clipsSet({ on:true, url:'', key:'' }); const w1=clipsWhyNot(); clipsSet({ url:'https://clips.example.org' }); const w2=clipsWhyNot(); clipsSet({ key:'k'.repeat(20) }); const w3=clipsWhyNot();
    ok('the reasons it waits: '+[w1, w2, w3].join(), w1==='address' && w2==='key' && (w3==='background' || w3==='browser' || w3===null));
    const url=clipPage('https://clips.example.org', 'abcdefgh2345'); clipsCardDbg(url); await frames(1);
    const el=$('spaceClipQr'), cv=$('spaceClipQrCv'), x=cv.getContext('2d'), px=(a,b)=>Array.from(x.getImageData(a,b,1,1).data).slice(0,3).join();
    const k=cv.width/(29+8), words=[...el.querySelectorAll('b, span, small')].map(e=>e.textContent);
    ok('the QR card: '+JSON.stringify({ shown:!el.hidden, w:cv.width, quiet:px(1,1), finder:px(Math.floor(k*4.5), Math.floor(k*4.5)), words }), !el.hidden && cv.width>=29*2 && px(1,1)==='255,255,255'
      && px(Math.floor(k*4.5), Math.floor(k*4.5))==='0,0,0' && words.length===3 && !words.some(w=>/space\.|\{/.test(w)) && document.body.classList.contains('space-qr-on'));
    clipsCardDbg(null); ok('the card hides', el.hidden && !document.body.classList.contains('space-qr-on'));
    const sent=[]; window.fetch=async (u, o={})=>{ sent.push({ u:String(u), auth:(o.headers||{}).Authorization||'' }); return new Response(JSON.stringify({ ok:true, days:14 }), { status:200, headers:{ 'Content-Type':'application/json' } }); };
    const P=await clipsPing(); window.fetch=async ()=>new Response('key', { status:401 }); const K=await clipsPing();
    ok('«Check the connection»: '+JSON.stringify({ P, K, sent }), P.ok && P.days===14 && K.why==='key' && sent.length===1 && sent[0].u==='https://clips.example.org/ping' && sent[0].auth==='Bearer '+'k'.repeat(20));
  } finally{ window.fetch=f0; clipsSet(C0); clipsCardDbg(null); } }

/* SPACE-30: looked after from afar — off by default (nothing posted, no timer); switched on: a code «ABCD-EFGH» and a secret made once, the post to
   our own /api/status carries numbers, booleans and known ids only (the page's poster stood in for: nothing leaves); the panel shows the code and
   a QR to the status page; the status page's law: fresh and well → green, something wrong → amber, quiet for long → grey. CONTROL: a post with
   the switch off sends nothing */
async function checkRemote(ok, $){ const R0=remoteSettings(), sent=[];
  ok('off by default: '+JSON.stringify(remoteDbg()), !R0.on && !remoteDbg().ticking && remoteDbg().sent===0);
  remotePosterDbg(async (u, o)=>{ sent.push({ u, body:JSON.parse(o.body) }); return new Response('{"ok":true}', { status:200 }); });
  try{ ok('CONTROL: switched off, a post went', (await remoteSend())===false && sent.length===0);
    remoteSet({ on:true, name:'Hall A' }); const D=remoteDbg(); const okSend=await remoteSend(), b=sent[0] && sent[0].body, keys=b ? Object.keys(b.s).sort().join() : '';
    ok('switched on: '+JSON.stringify({ code:D.code, ticking:D.ticking, okSend, u:sent[0] && sent[0].u, keys }), /^[A-Z2-9]{4}-[A-Z2-9]{4}$/.test(D.code) && D.hasSecret && D.ticking && okSend && sent.length===1 && sent[0].u===REMOTE.path
      && keys==='asleep,attention,bt,cam,clipsFailed,clipsMade,light,playedMin,players,sound,upMin,update,ver' && b.name==='Hall A' && b.code===D.code && Object.values(b.s).every(v=>v==null || ['number','boolean','string'].includes(typeof v) || Array.isArray(v)));
    opsShow(true); opsTab('report'); await frames(1);
    ok('the panel: the code and its QR: '+$('spaceOpsRemoteCode').textContent, !$('spaceOpsRemoteBox').hidden && $('spaceOpsRemoteCode').textContent===D.code && $('spaceOpsRemoteQr').width>0 && /status\.html#c=/.test($('spaceOpsRemoteLink').href) && remotePage().endsWith('#c='+D.code));
    opsShow(false);
    const now=1e12, fresh={ at:now-60000, cam:30, light:true, sound:true, players:3, playedMin:4, attention:[] };
    const v1=standView(fresh, now), v2=standView({ ...fresh, sound:false }, now), v3=standView({ ...fresh, at:now-2*3600e3 }, now), v4=standView(null, now);
    ok('the status page law: '+[v1.dot, v2.dot, v3.dot, v4.dot].join(), v1.dot==='ok' && v2.dot==='warn' && v3.dot==='off' && v4.dot==='off' && !v1.lines.some(l=>/space\.|\{/.test(l)));
  } finally{ remotePosterDbg(null); remoteSet({ on:R0.on, name:R0.name }); opsShow(false); }
  ok('off again, no timer', remoteDbg().ticking===R0.on); }
