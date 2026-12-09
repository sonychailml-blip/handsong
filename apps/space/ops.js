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

export const OPS_TABS=Object.freeze(['now', 'stand', 'sound', 'guests', 'hands', 'report']);
export const OPS=Object.freeze({ idleMs:60000, sureMs:4000, tickMs:2000, keys:Object.freeze({ demo:'handsong.standDemo', lesson:'handsong.standLesson', short:'handsong.standShort', rotate:'handsong.standRotate' }) });
const $=id=>document.getElementById(id);
const load=k=>{ try{ return localStorage.getItem(nsKey(k)); }catch(e){ return null; } };
const save=(k,v)=>{ try{ localStorage.setItem(nsKey(k), v); }catch(e){} };
/* a stored switch ('1' / '0'), else its default */
export const opsFlag=(name, def)=>{ const v=load(OPS.keys[name]); return v==='1' ? true : v==='0' ? false : !!def; };
export const opsFlagSet=(name, v)=>save(OPS.keys[name], v ? '1' : '0');
let A=null, idleT=0, tickT=0, open=false, opened=0, bad=false, sure=0, tab='now';
export const opsOpen=()=>open;
function idle(){ clearTimeout(idleT); if(open) idleT=setTimeout(()=>opsShow(false), OPS.idleMs); }
export function opsShow(v){ const el=$('spaceOps'); if(!el || !A) return; open=!!v; el.hidden=!open; bad=false; sure=0; clearTimeout(idleT); clearInterval(tickT); tickT=0;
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
  tg('spaceOpsRotate', A.rotate()); tg('spaceOpsDemo', A.demo()); tg('spaceOpsLesson', A.lesson()); tg('spaceOpsShort', A.short()); $('spaceOpsShort').hidden=!A.lesson();
  $('spaceOpsMusic').value=$('spaceOpsQMusic').value=String(A.music()); $('spaceOpsLang').value=lang;
  { const u=logoOf(), pic=$('spaceOpsLogoPic'); pic.hidden=!u; if(u){ if(pic.getAttribute('src')!==u) pic.setAttribute('src', u); } else pic.removeAttribute('src');
    $('spaceOpsLogoOff').hidden=!u; $('spaceOpsLogoBad').hidden=!bad; }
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
  return out; }
function renderNow(){ if(!open) return;
  const n=healthItems().length, b=$('spaceOpsBadge'); b.hidden=!n; b.textContent=String(n);
  const c=countToday(); $('spaceOpsBigN').textContent=String(c.players); $('spaceOpsBigM').textContent=opsSpan(c.ms); $('spaceOpsBigL').textContent=opsSpan(c.longest);
  $('spaceOpsClock').textContent=t('space.ops.up', { t:new Date().toLocaleTimeString(lang, { hour:'2-digit', minute:'2-digit' }), d:opsSpan(performance.now()) });
  $('spaceOpsState').replaceChildren(...opsState().map(s=>{ const li=document.createElement('li'); li.className= s.ok ? 'ok' : 'warn'; li.textContent=t(s.key, s.params); return li; })); }
export function opsWire(api){ A=api; const el=$('spaceOps'); if(!el) return;
  const L=$('langSel'), S=$('spaceOpsLang'); if(L && !S.options.length) for(const o of L.options){ const n=document.createElement('option'); n.value=o.value; n.textContent=o.textContent; S.append(n); }   // the start card's list: one place for the languages
  S.onchange=e=>setLang(e.target.value);
  const flip=(id, get, set)=>{ $(id).onclick=()=>{ set(!get()); render(); }; };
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
  /* SPACE-11: the report saved as a file; the counts cleared on a second tap within OPS.sureMs */
  $('spaceOpsSave').onclick=()=>{ countSave(); render(); };
  $('spaceOpsClear').onclick=()=>{ const t0=performance.now(); if(t0<sure){ countClear(); sure=0; } else { sure=t0+OPS.sureMs; setTimeout(render, OPS.sureMs+50); } render(); };
  for(const ev of ['pointerdown','input','keydown','change']) el.addEventListener(ev, idle, { passive:true });
  addEventListener('keydown', e=>{ if(open && e.key==='Escape') opsShow(false); });
  onLangChange(()=>{ if(open) render(); });
}
/* probe only */
export const opsDbg=()=>({ open, opened, bad, tab, hidden: $('spaceOps') ? $('spaceOps').hidden : null, ticking:!!tickT });
