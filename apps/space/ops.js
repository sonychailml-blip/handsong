/* SPACE-9 — THE OPERATOR'S PANEL. A press held in the top-left corner (stand.js) opens one card with every setting of the stand. SPACE-18
   step 4: five tabs; SPACE-27: a console over the whole screen, a menu on the left — Now (what needs attention — SPACE-26 —, today's numbers, quick
   copies of the room, the instrument and the music level, the stand's state), Screen (room, look, background, logo; quality, language, full screen), Sound (sound, a new one per player, mood, music, levels, the
   music's answer, notes in place, the room's sound — SPACE-23), Guests (demo play, lesson, busy hours, the hands' points, the note field), Hands (setup, camera, travel,
   effects, reset) and Report (today's counts, licences, contact); the controls moved from the inherited settings card keep their own wiring
   (shell.js). It closes by itself after OPS.idleMs without a touch, on Escape, on Done. The shell gives the doors (opsWire(api));
   the switches are stored on this device under the app's own names (nsKey); nothing leaves it. A guest never sees it. */
import { t, setLang, onLangChange, lang } from '../../core/i18n.js';
import { nsKey } from '../../core/storens.js';
import { logoOf, logoFromFile, logoClear } from './logo.js';   // SPACE-10
import { countToday, countSave, countClear } from './count.js';   // SPACE-11
import { THEMES, BACKDROPS, themeOf, themeSet, backdropOf, backdropSet } from './theme.js';   // SPACE-18
import { EQ, eqNow, eqSet, eqPresets, eqPresetOf, eqRender, eqWire } from './eq.js';   // SPACE-23
import { healthRender, healthItems, onHealth } from './health.js';   // SPACE-26
import { noticeList } from './notice.js';   // SPACE-27: the stand's state
import { lifeSoundOn } from './lifecycle.js';
import { latReport } from '../../core/legacy-ui/latmeter.js';
import { DARK_FPS } from '../../core/pure/camlight.js';
import { BRAND, brandOf, brandSet, brandWords, brandWordsSet } from './brand.js';   // SPACE-28: the client's colour and words
import { sleepHours, sleepSet, sleepOn, sleepWokenUntil, sleepOpenNow, sleepWake, sleepNow, sleepCancel, sleepDbg, sleepOnChange } from './sleep.js';   // the opening hours
import { checkRun, checkBusy, checkLast } from './check.js';   // the check before opening
import { pinOn, pinSet, pinValid } from './pin.js';   // the panel's PIN
import { clipsSettings, clipsSet, clipsPing, clipsCounts, clipsWhyNot, clipsOnChange, clipsDrawQr } from './clips.js';   // SPACE-29: the clip by QR
import { remoteSettings, remoteSet, remoteCounts, remotePage, remoteOnChange } from './remote.js';   // SPACE-30: looked after from afar   // SPACE-29: the clip by QR
import { licInfo, licRelease, licForget } from './licence.js';   // SPACE-31: the stand's licence
import { controlSettings, controlSet, controlNewKey, controlCounts, controlOnChange } from './control.js';   // SPACE-33: run from a phone
import { prepOffline } from './prep.js';   // SPACE-33: ready without the internet
import { updateTake } from './update.js';   // SPACE-40: the restart after «players at once» changed

export const OPS_TABS=Object.freeze(['now', 'stand', 'sound', 'guests', 'hands', 'report']);
export const OPS=Object.freeze({ idleMs:60000, sureMs:4000, tickMs:2000, keys:Object.freeze({ demo:'handsong.standDemo', lesson:'handsong.standLesson', short:'handsong.standShort', rotate:'handsong.standRotate' }) });
const $=id=>document.getElementById(id);
const load=k=>{ try{ return localStorage.getItem(nsKey(k)); }catch(e){ return null; } };
const save=(k,v)=>{ try{ localStorage.setItem(nsKey(k), v); }catch(e){} };
/* a stored switch ('1' / '0'), else its default */
export const opsFlag=(name, def)=>{ const v=load(OPS.keys[name]); return v==='1' ? true : v==='0' ? false : !!def; };
export const opsFlagSet=(name, v)=>save(OPS.keys[name], v ? '1' : '0');
/* SPACE-40: players at once — 1 (two hands) or 2 (four hands, the default); read by main.js before boot, so a change restarts the page when the panel closes */
export const OPS_PLAYERS_KEY='handsong.standPlayers';
export const opsPlayers=()=>load(OPS_PLAYERS_KEY)==='1' ? 1 : 2;
export const opsPlayersSet=n=>save(OPS_PLAYERS_KEY, n===1 ? '1' : '2');   // SPACE-41: the phone's command
const PLAYERS_RUN=opsPlayers();
let A=null, idleT=0, tickT=0, open=false, opened=0, bad=false, sure=0, tab='now', pinMsg='', ping=null;
export const opsOpen=()=>open;
/* SPACE-33: a command from the phone changed something: the open panel shows it */
export const opsRefresh=()=>{ if(open) render(); };
const CLOSE=[]; export const opsOnClose=f=>{ CLOSE.push(f); };   // SPACE-28: the hours look again when the panel closes
function idle(){ clearTimeout(idleT); if(open) idleT=setTimeout(()=>opsShow(false), OPS.idleMs); }
export function opsShow(v){ const el=$('spaceOps'); if(!el || !A) return; const was=open; open=!!v; el.hidden=!open; bad=false; sure=0; pinMsg=''; clearTimeout(idleT); clearInterval(tickT); tickT=0;
  if(was && !open) for(const f of CLOSE) f();
  if(open){ opened++; if(A.refresh) A.refresh(); opsTab(healthItems().length ? 'now' : tab); render(); idle(); tickT=setInterval(()=>{ if(tab==='now') renderNow(); }, OPS.tickMs); } }
/* one tab shown (the panes share one cell), the tab marked; the tab chosen stays while the page lives */
export function opsTab(name, focus=false){ if(!OPS_TABS.includes(name)) return tab; tab=name;
  for(const b of document.querySelectorAll('#spaceOpsTabs [role=tab]')){ const on=b.dataset.tab===name; b.setAttribute('aria-selected', on ? 'true' : 'false'); b.tabIndex= on ? 0 : -1; b.classList.toggle('on', on); if(on && focus) b.focus(); }
  for(const p of document.querySelectorAll('#spaceOps [data-pane]')) p.hidden= p.dataset.pane!==name;
  { const h=$('spaceOpsHead'); if(h) h.textContent=t('space.ops.tab.'+name); }
  if(open) renderNow();
  return tab; }
/* one button per item, the current one lit (rebuilt only when the list changes) */
function seg(box, items, cur, pick){ const ids=items.map(i=>i.id).join('|');
  if(box.dataset.ids!==ids){ box.dataset.ids=ids; box.style.setProperty('--space-ops-n', String(Math.max(1, Math.min(4, items.length))));
    box.replaceChildren(...items.map(i=>{ const b=document.createElement('button'); b.type='button'; b.dataset.id=i.id; b.onclick=()=>{ pick(i.id); render(); idle(); }; return b; })); }
  [...box.children].forEach((b,k)=>{ b.textContent=items[k].name; b.classList.toggle('on', items[k].id===cur); }); }
const tg=(id, on)=>$(id).classList.toggle('on', !!on);
function render(){ if(!open || !A) return;
  healthRender();   // SPACE-26: what needs the operator, at the top of the Stand tab
  const R=A.rooms(); $('spaceOpsRoomRow').hidden=R.length<2; seg($('spaceOpsRoom'), R, A.room(), A.setRoom);
  $('spaceOpsQRoomRow').hidden=R.length<2; seg($('spaceOpsQRoom'), R, A.room(), A.setRoom);   // SPACE-27: the quick copies on «Now»
  seg($('spaceOpsQSound'), A.timbres(), A.timbre(), A.setTimbre);
  seg($('spaceOpsLook'), THEMES.map(id=>({ id, name:t('space.theme.'+id) })), themeOf(), themeSet);   // SPACE-18: the stand's look
  seg($('spaceOpsBack'), BACKDROPS.map(id=>({ id, name:t('space.backdrop.'+id) })), backdropOf(), backdropSet);   // and its background (the live room by default)
  seg($('spaceOpsSound'), A.timbres(), A.timbre(), A.setTimbre);
  { const M=A.moods(); $('spaceOpsMoodRow').hidden=M.length<2; seg($('spaceOpsMood'), M, A.mood(), A.setMood); }
  seg($('spaceOpsBed'), A.beds(), A.bed(), A.setBed); tg('spaceOpsNotes', A.notesStay());
  seg($('spaceOpsEq'), eqPresets(), eqPresetOf(eqNow()), id=>eqSet(EQ.presets[id])); eqRender();   // SPACE-23: the room's sound
  { const b=$('spaceOpsFs'), f=A.fs(); b.hidden=!f.can; b.textContent=t(f.on ? 'night.fs.exit' : 'night.fs.enter'); }
  seg($('spaceOpsPlayers'), [1, 2].map(n=>({ id:String(n), name:t('space.ops.players'+n) })), String(opsPlayers()), id=>opsPlayersSet(+id)); $('spaceOpsPlayersNote').hidden=opsPlayers()===PLAYERS_RUN;   // SPACE-40
  tg('spaceOpsRotate', A.rotate()); tg('spaceOpsDemo', A.demo()); tg('spaceOpsLesson', A.lesson()); tg('spaceOpsShort', A.short()); $('spaceOpsShort').hidden=!A.lesson();
  $('spaceOpsMusic').value=$('spaceOpsQMusic').value=String(A.music()); $('spaceOpsLang').value=lang;
  { const u=logoOf(), pic=$('spaceOpsLogoPic'); pic.hidden=!u; if(u){ if(pic.getAttribute('src')!==u) pic.setAttribute('src', u); } else pic.removeAttribute('src');
    $('spaceOpsLogoOff').hidden=!u; $('spaceOpsLogoBad').hidden=!bad; }
  renderBrand(); renderHours(); renderPin(); renderClips(); renderRemote(); renderControl(); renderLic();
  { const c=countToday(), m=ms=>(ms/60000).toFixed(1);   // SPACE-11: today's numbers; «Clear» asks once more
    $('spaceOpsStats').textContent=t('space.ops.stats', { n:c.players, m:m(c.ms), l:m(c.longest) });
    $('spaceOpsClear').textContent=t(performance.now()<sure ? 'space.ops.clearSure' : 'space.ops.clear'); }
  { const h=$('spaceOpsHead'); if(h) h.textContent=t('space.ops.tab.'+tab); }
  renderNow(); }
/* SPACE-27: «Now» — today's numbers large, the stand's state (camera, sound, version, graphics), the clock and the time since the page started;
   the menu's badge counts what needs attention. Refreshed every OPS.tickMs while «Now» shows. */
const num=x=>x.toLocaleString(lang, { maximumFractionDigits:1 });
export function opsSpan(ms){ const m=Math.floor(ms/60000), h=Math.floor(m/60);
  return h ? t('space.ops.hm', { h, m:m%60 }) : t('space.ops.min', { m:num(Math.round(ms/6000)/10) }); }
export function opsState(){ const ids=noticeList().map(n=>n.id), out=[];
  let fps=null; try{ fps=latReport().camera.fps; }catch(e){}
  if(ids.includes('camera')) out.push({ key:'space.state.camOff', ok:false });
  else if(fps==null || !(fps>0)) out.push({ key:'space.state.camWait', ok:false });
  else out.push({ key:'space.state.cam', params:{ n:Math.round(fps) }, ok:fps>=DARK_FPS });
  { const on=lifeSoundOn(); out.push({ key: on ? 'space.state.sound' : 'space.state.soundOff', ok:on }); }
  out.push({ key: ids.includes('update') ? 'space.state.verNew' : 'space.state.ver', ok:!ids.includes('update') });
  { const q=$('nightQualSeg') && $('nightQualSeg').querySelector('button.on'); if(q) out.push({ key:'space.state.quality', params:{ q:t(q.dataset.i18n) }, ok:true }); }
  { const H=sleepHours(); if(H.on) out.push({ key:'space.state.hours', params:{ f:H.from, t:H.to }, ok:true }); }   // SPACE-28
  { const C=clipsSettings(); if(C.on){ const n=clipsCounts(), why=clipsWhyNot(); out.push(why ? { key:'space.state.clipsOff', ok:false } : { key:'space.state.clips', params:{ m:n.made, s:n.sent }, ok:!n.failed }); } }   // SPACE-29
  { const O=prepOffline(); if(O.state) out.push(O.state==='ready' ? { key:'space.state.offReady', ok:true } : O.state==='loading' ? { key:'space.state.offLoading', params:{ p:O.p }, ok:false } : { key:'space.state.offMissing', ok:false }); }   // SPACE-33
  { const K=controlCounts(); if(K.on && (K.ok || K.failed)) out.push(K.lastErr ? { key:'space.state.ctlOff', ok:false } : { key:'space.state.ctl', ok:true }); }   // SPACE-33: once it has tried
  return out; }
/* SPACE-28: the colour (the look's own, ten presets, any colour) with a sample of Begin; the three lines of words (a field being typed in is left alone) */
function renderBrand(){ const box=$('spaceOpsBrand'), cur=brandOf();
  if(!box.children.length){ const mk=(id, hex)=>{ const b=document.createElement('button'); b.type='button'; b.dataset.id=id; b.className='space-ops-sw';
      if(hex){ b.style.setProperty('--space-ops-sw', hex); b.title=hex; b.setAttribute('aria-label', hex); } b.onclick=()=>{ brandSet(hex); render(); idle(); }; return b; };
    box.append(mk('look', null), ...BRAND.presets.map(([id, hex])=>mk(id, hex))); }
  for(const b of box.children){ const hex=b.dataset.id==='look' ? null : BRAND.presets.find(p=>p[0]===b.dataset.id)[1]; b.classList.toggle('on', hex===cur || (!hex && !cur)); if(!hex) b.textContent=t('space.ops.brandLook'); }
  const inp=$('spaceOpsBrandIn'); if(document.activeElement!==inp) inp.value=cur || getComputedStyle(document.documentElement).getPropertyValue('--space-brand').trim() || '#ffffff';
  const W=brandWords(); for(const [k, key, id] of [['h1','space.wait1','spaceOpsW1'], ['h2','space.wait2','spaceOpsW2'], ['sub','space.waitSub','spaceOpsWSub']]){ const f=$(id); f.placeholder=t(key); if(document.activeElement!==f) f.value=W[k]; }
  $('spaceOpsWReset').hidden=!(W.h1 || W.h2 || W.sub); }
/* the opening hours: the switch, the two times, «Sleep now»; on «Now» a line while asleep, woken or about to sleep */
function renderHours(){ const H=sleepHours(); tg('spaceOpsHours', H.on);
  for(const [id, v] of [['spaceOpsFrom', H.from], ['spaceOpsTo', H.to]]){ const f=$(id); f.disabled=!H.on; if(document.activeElement!==f) f.value=v; }
  $('spaceOpsSleepNow').hidden=!H.on || sleepOn(); }
function renderSleep(){ const box=$('spaceOpsSleep'), tx=$('spaceOpsSleepTx'), b=$('spaceOpsSleepBtn'), H=sleepHours(), D=sleepDbg(), woke=sleepWokenUntil();
  const at=ms=>new Date(ms).toLocaleTimeString(lang, { hour:'2-digit', minute:'2-digit' });
  let k=null, p=null, btn=null, run=null;
  if(sleepOn()){ k= D.forced ? 'space.sleep.onNow' : 'space.sleep.on'; p={ t:H.from }; btn='space.sleep.wake'; run=sleepWake; }
  else if(D.forced){ k='space.sleep.soon'; btn='space.sleep.cancel'; run=sleepCancel; }
  else if(woke && !sleepOpenNow()){ k='space.sleep.woken'; p={ t:at(woke) }; btn='space.sleep.now'; run=sleepNow; }
  box.hidden=!k; if(!k) return; tx.textContent=t(k, p); b.textContent=t(btn); b.onclick=()=>{ run(); render(); idle(); }; }
/* SPACE-29: the clip by QR — the switch, the address and key (a field being typed in is left alone), the connection check's answer, today's numbers */
function renderClips(){ const C=clipsSettings(); tg('spaceOpsClips', C.on);
  for(const [id, v] of [['spaceOpsClipUrl', C.url], ['spaceOpsClipKey', C.key]]){ const f=$(id); if(document.activeElement!==f) f.value=v; }
  const why=clipsWhyNot(), n=clipsCounts(), el=$('spaceOpsClipState');
  const words= ping==='busy' ? t('space.clip.pinging') : ping ? (ping.ok ? t(ping.days ? 'space.clip.pingDays' : 'space.clip.pingOk', { d:ping.days }) : t('space.clip.ping.'+ping.why))
    : C.on && why && why!=='off' ? t('space.clip.why.'+why) : C.on ? t('space.clip.counts', { m:n.made, s:n.sent, f:n.failed }) : '';
  el.textContent=words; el.classList.toggle('space-ops-bad', !!(ping && ping!=='busy' && !ping.ok) || (C.on && !!why && why!=='off') || n.failed>0); }
/* SPACE-30: looked after from afar — the switch, the stand's name, its code with a QR to the status page, the last post */
let remoteQr='';
function renderRemote(){ const R=remoteSettings(), box=$('spaceOpsRemoteBox'); tg('spaceOpsRemote', R.on); const f=$('spaceOpsRemoteName'); if(document.activeElement!==f) f.value=R.name;
  box.hidden=!R.on || !R.code; if(!box.hidden){ $('spaceOpsRemoteCode').textContent=R.code; const u=remotePage(); $('spaceOpsRemoteLink').href=u; if(remoteQr!==u){ remoteQr=u; clipsDrawQr($('spaceOpsRemoteQr'), u); } }
  const n=remoteCounts(), st=$('spaceOpsRemoteState');
  st.textContent= !R.on ? '' : n.last ? t('space.remote.sent', { t:n.last.toLocaleTimeString(lang, { hour:'2-digit', minute:'2-digit' }) }) + (n.lastErr ? ' · '+t('space.remote.fail') : '') : n.lastErr ? t('space.remote.fail') : t('space.remote.never');
  st.classList.toggle('space-ops-bad', !!(R.on && n.lastErr)); }
/* SPACE-33: run from a phone — the switch, the QR and link to the controls (this stand's control key in it), «New link» (a second press within
   OPS.sureMs: the old links stop working), the last word with Handsong */
let ctlQr='', ctlSureAt=0;
function renderControl(){ const K=controlSettings(), box=$('spaceOpsCtlBox'); tg('spaceOpsCtl', K.on); box.hidden=!K.on;
  if(K.on){ $('spaceOpsCtlLink').href=K.link; if(ctlQr!==K.link){ ctlQr=K.link; clipsDrawQr($('spaceOpsCtlQr'), K.link); } }
  $('spaceOpsCtlNew').textContent=t(performance.now()<ctlSureAt ? 'space.ops.licSure' : 'space.ops.ctlNew');
  const n=controlCounts(), st=$('spaceOpsCtlState');
  st.textContent= !K.on ? '' : n.lastErr ? t('space.ops.ctlFail') : n.last ? t('space.ops.ctlState', { t:new Date(n.last).toLocaleTimeString(lang, { hour:'2-digit', minute:'2-digit' }) }) : t('space.ops.ctlNever');
  st.classList.toggle('space-ops-bad', !!(K.on && n.lastErr)); }
/* SPACE-31: the licence this computer holds — the key (its last group hidden), for whom, which kind, until when, offline until when; the two
   buttons ask for a second press within OPS.sureMs (freeing moves the key away; another key locks the stand now) */
let licSure='', licSureAt=0, licMsg='';
function renderLic(){ const I=licInfo(), d=ms=>ms ? new Date(ms).toLocaleDateString(lang, { day:'numeric', month:'long', year:'numeric' }) : '—';
  const key=I.key ? I.key.replace(/-[A-Z0-9]{4}$/, '-••••') : '—';
  $('spaceOpsLicTx').textContent= I.pend ? [t('space.ops.licKey', { k:key }), t('space.ops.licPend')].join(' · ') : I.ok ? [t('space.ops.licKey', { k:key }), I.who ? t('space.ops.licFor', { n:I.who }) : '', t('space.lic.kind.'+(['demo','pilot','year','event'].includes(I.kind) ? I.kind : 'year')),
    t('space.ops.licUntil', { d:d(I.end) }), t('space.ops.licOffline', { d:d(I.exp) })].filter(Boolean).join(' · ') : t('space.ops.licNone');
  const sure=k=>licSure===k && performance.now()<licSureAt;
  $('spaceOpsLicFree').textContent=t(sure('free') ? 'space.ops.licSure' : 'space.ops.licFree'); $('spaceOpsLicFree').disabled=!I.ok || !!I.pend;
  $('spaceOpsLicOther').textContent=t(sure('other') ? 'space.ops.licSure' : 'space.ops.licOther');
  $('spaceOpsLicState').textContent=licMsg ? t(licMsg) : ''; }
function licPress(k, go){ const now=performance.now(); if(licSure===k && now<licSureAt){ licSure=''; go(); } else { licSure=k; licSureAt=now+OPS.sureMs; setTimeout(()=>{ if(open) renderLic(); }, OPS.sureMs+50); } renderLic(); }
/* the panel's PIN: set (four digits), removed; a word on what is on */
function renderPin(){ const on=pinOn(); $('spaceOpsPinOff').hidden=!on; $('spaceOpsPinState').textContent=t(pinMsg || (on ? 'space.ops.pinOnNote' : 'space.ops.pinNone')); }
/* the check before opening: the bar while it runs, then each line with a mark and what to do */
function renderCheck(frac){ const bar=$('spaceOpsCheckBar'), go=$('spaceOpsCheck'), busy=checkBusy(); bar.hidden=!busy; go.disabled=busy;
  if(frac!=null) bar.firstElementChild.style.width=Math.round(frac*100)+'%';
  go.textContent=t(busy ? 'space.check.running' : checkLast() ? 'space.check.again' : 'space.check.go');
  const L=checkLast(); $('spaceOpsCheckList').replaceChildren(...(L && !busy ? L.items : []).map(i=>{ const li=document.createElement('li'); li.className=i.ok;
    const a=document.createElement('span'); a.textContent=t(i.key, i.params); li.append(a);
    if(i.tip){ const s=document.createElement('small'); s.textContent=t(i.tip); li.append(s); } return li; })); }
function renderNow(){ if(!open) return;
  renderSleep(); if(!checkBusy()) renderCheck();
  const n=healthItems().length, b=$('spaceOpsBadge'); b.hidden=!n; b.textContent=String(n);
  const c=countToday(); $('spaceOpsBigN').textContent=String(c.players); $('spaceOpsBigM').textContent=opsSpan(c.ms); $('spaceOpsBigL').textContent=opsSpan(c.longest);
  $('spaceOpsClock').textContent=t('space.ops.up', { t:new Date().toLocaleTimeString(lang, { hour:'2-digit', minute:'2-digit' }), d:opsSpan(performance.now()) });
  $('spaceOpsState').replaceChildren(...opsState().map(s=>{ const li=document.createElement('li'); li.className= s.ok ? 'ok' : 'warn'; li.textContent=t(s.key, s.params); return li; })); }
export function opsWire(api){ A=api; const el=$('spaceOps'); if(!el) return;
  const L=$('langSel'), S=$('spaceOpsLang'); if(L && !S.options.length) for(const o of L.options){ const n=document.createElement('option'); n.value=o.value; n.textContent=o.textContent; S.append(n); }   // the start card's list: one place for the languages
  S.onchange=e=>setLang(e.target.value);
  const flip=(id, get, set)=>{ $(id).onclick=()=>{ set(!get()); render(); }; };
  CLOSE.push(()=>{ if(opsPlayers()!==PLAYERS_RUN) setTimeout(()=>{ if(!updateTake()) location.reload(); }, 300); });   // SPACE-40: a new number of players restarts the stand
  flip('spaceOpsRotate', A.rotate, A.setRotate); flip('spaceOpsDemo', A.demo, A.setDemo); flip('spaceOpsLesson', A.lesson, A.setLesson); flip('spaceOpsShort', A.short, A.setShort); flip('spaceOpsNotes', A.notesStay, A.setNotesStay);
  $('spaceOpsFs').onclick=()=>{ A.fsToggle().then(render, render); };
  { const tabs=[...document.querySelectorAll('#spaceOpsTabs [role=tab]')];
    for(const b of tabs){ b.onclick=()=>{ opsTab(b.dataset.tab); render(); };
      b.onkeydown=e=>{ const k=tabs.indexOf(b), go= (e.key==='ArrowRight' || e.key==='ArrowDown') ? k+1 : (e.key==='ArrowLeft' || e.key==='ArrowUp') ? k-1 : e.key==='Home' ? 0 : e.key==='End' ? tabs.length-1 : null;
        if(go==null) return; e.preventDefault(); opsTab(tabs[(go+tabs.length)%tabs.length].dataset.tab, true); }; } }
  $('spaceOpsMusic').oninput=e=>{ A.setMusic(+e.target.value); $('spaceOpsQMusic').value=e.target.value; };
  $('spaceOpsQMusic').oninput=e=>{ A.setMusic(+e.target.value); $('spaceOpsMusic').value=e.target.value; };   // SPACE-27: the quick copy
  $('spaceOpsToReport').onclick=()=>{ opsTab('report', true); render(); };
  eqWire(render); onHealth(()=>{ if(open) render(); });
  $('spaceOpsClose').onclick=()=>opsShow(false); $('spaceOpsDone').onclick=()=>opsShow(false);
  /* SPACE-10: the client's logo — a file chosen here, read on this device */
  $('spaceOpsLogoPick').onclick=()=>$('spaceOpsLogoIn').click();
  $('spaceOpsLogoIn').onchange=e=>{ const f=e.target.files && e.target.files[0]; e.target.value=''; logoFromFile(f).then(ok=>{ bad=!ok; render(); }); };
  $('spaceOpsLogoOff').onclick=()=>{ logoClear(); bad=false; render(); };
  /* SPACE-28: the colour, the words, the hours, the PIN, the check */
  $('spaceOpsBrandIn').oninput=e=>{ brandSet(e.target.value); render(); };
  for(const [k, id] of [['h1','spaceOpsW1'], ['h2','spaceOpsW2'], ['sub','spaceOpsWSub']]) $(id).oninput=e=>{ brandWordsSet({ [k]:e.target.value }); $('spaceOpsWReset').hidden=false; };
  $('spaceOpsWReset').onclick=()=>{ brandWordsSet({ h1:'', h2:'', sub:'' }); render(); };
  $('spaceOpsHours').onclick=()=>{ sleepSet({ on:!sleepHours().on }); render(); };
  $('spaceOpsFrom').onchange=e=>{ sleepSet({ from:e.target.value }); render(); }; $('spaceOpsTo').onchange=e=>{ sleepSet({ to:e.target.value }); render(); };
  $('spaceOpsSleepNow').onclick=()=>{ sleepNow(); opsTab('now', true); render(); };
  sleepOnChange(()=>{ if(open) render(); });
  $('spaceOpsPinSet').onclick=()=>{ const f=$('spaceOpsPinIn'), v=f.value.trim(); if(pinValid(v) && pinSet(v)){ f.value=''; pinMsg='space.ops.pinSaved'; } else pinMsg='space.ops.pinBad'; render(); };
  $('spaceOpsPinIn').onkeydown=e=>{ if(e.key==='Enter') $('spaceOpsPinSet').click(); };
  $('spaceOpsPinOff').onclick=()=>{ pinSet(null); pinMsg=''; render(); };
  /* SPACE-29: the clip by QR */
  $('spaceOpsClips').onclick=()=>{ clipsSet({ on:!clipsSettings().on }); ping=null; render(); };
  $('spaceOpsClipUrl').onchange=e=>{ clipsSet({ url:e.target.value }); ping=null; render(); };
  $('spaceOpsClipKey').onchange=e=>{ clipsSet({ key:e.target.value }); ping=null; render(); };
  $('spaceOpsClipTest').onclick=()=>{ clipsSet({ url:$('spaceOpsClipUrl').value, key:$('spaceOpsClipKey').value }); ping='busy'; render(); clipsPing().then(r=>{ ping=r; render(); idle(); }); };
  clipsOnChange(()=>{ if(open) renderClips(); });
  /* SPACE-30 */
  $('spaceOpsRemote').onclick=()=>{ remoteSet({ on:!remoteSettings().on }); render(); };
  $('spaceOpsRemoteName').onchange=e=>{ remoteSet({ name:e.target.value }); render(); };
  remoteOnChange(()=>{ if(open) renderRemote(); });
  /* SPACE-33 */
  $('spaceOpsCtl').onclick=()=>{ controlSet({ on:!controlSettings().on }); render(); };
  $('spaceOpsCtlNew').onclick=()=>{ const now=performance.now(); if(now<ctlSureAt){ ctlSureAt=0; controlNewKey().then(()=>{ if(open) renderControl(); }); } else { ctlSureAt=now+OPS.sureMs; setTimeout(()=>{ if(open) renderControl(); }, OPS.sureMs+50); } renderControl(); idle(); };
  controlOnChange(()=>{ if(open){ renderControl(); renderNow(); } });
  /* SPACE-31 */
  $('spaceOpsLicFree').onclick=()=>licPress('free', ()=>{ licMsg='space.lic.why.checking'; renderLic(); licRelease().then(j=>{ licMsg=j.ok ? 'space.lic.why.released' : 'space.lic.why.'+(['soon','offline','server'].includes(j.why) ? j.why : 'server'); if(j.ok) opsShow(false); else renderLic(); }); });
  $('spaceOpsLicOther').onclick=()=>licPress('other', ()=>{ licForget(); opsShow(false); });
  $('spaceOpsCheck').onclick=()=>{ if(checkBusy()) return; const run=checkRun(f=>{ renderCheck(f); idle(); }); renderCheck(0); run.then(()=>{ renderCheck(); idle(); }); };
  /* SPACE-11: the report saved as a file; the counts cleared on a second tap within OPS.sureMs */
  $('spaceOpsSave').onclick=()=>{ countSave(); render(); };
  $('spaceOpsClear').onclick=()=>{ const t0=performance.now(); if(t0<sure){ countClear(); sure=0; } else { sure=t0+OPS.sureMs; setTimeout(render, OPS.sureMs+50); } render(); };
  for(const ev of ['pointerdown','input','keydown','change']) el.addEventListener(ev, idle, { passive:true });
  addEventListener('keydown', e=>{ if(open && e.key==='Escape') opsShow(false); });
  onLangChange(()=>{ if(open) render(); });
}
/* probe only */
export const opsDbg=()=>({ open, opened, bad, tab, hidden: $('spaceOps') ? $('spaceOps').hidden : null, ticking:!!tickT });
