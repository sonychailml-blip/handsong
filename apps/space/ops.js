/* SPACE-9 — THE OPERATOR'S PANEL. A press held in the top-left corner (stand.js) opens one card with every setting of the stand. SPACE-18
   step 4: five tabs — Stand (what needs attention — SPACE-26, look, room, logo, language, quality, full screen), Sound (sound, a new one per player, mood, music, levels, the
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
import { healthRender, onHealth } from './health.js';   // SPACE-26

export const OPS_TABS=Object.freeze(['stand', 'sound', 'guests', 'hands', 'report']);
export const OPS=Object.freeze({ idleMs:60000, sureMs:4000, keys:Object.freeze({ demo:'handsong.standDemo', lesson:'handsong.standLesson', short:'handsong.standShort', rotate:'handsong.standRotate' }) });
const $=id=>document.getElementById(id);
const load=k=>{ try{ return localStorage.getItem(nsKey(k)); }catch(e){ return null; } };
const save=(k,v)=>{ try{ localStorage.setItem(nsKey(k), v); }catch(e){} };
/* a stored switch ('1' / '0'), else its default */
export const opsFlag=(name, def)=>{ const v=load(OPS.keys[name]); return v==='1' ? true : v==='0' ? false : !!def; };
export const opsFlagSet=(name, v)=>save(OPS.keys[name], v ? '1' : '0');
let A=null, idleT=0, open=false, opened=0, bad=false, sure=0, tab='stand';
export const opsOpen=()=>open;
function idle(){ clearTimeout(idleT); if(open) idleT=setTimeout(()=>opsShow(false), OPS.idleMs); }
export function opsShow(v){ const el=$('spaceOps'); if(!el || !A) return; open=!!v; el.hidden=!open; bad=false; sure=0; clearTimeout(idleT); if(open){ opened++; if(A.refresh) A.refresh(); opsTab(tab); render(); idle(); } }
/* one tab shown (the panes share one cell), the tab marked; the tab chosen stays while the page lives */
export function opsTab(name, focus=false){ if(!OPS_TABS.includes(name)) return tab; tab=name;
  for(const b of document.querySelectorAll('#spaceOpsTabs [role=tab]')){ const on=b.dataset.tab===name; b.setAttribute('aria-selected', on ? 'true' : 'false'); b.tabIndex= on ? 0 : -1; b.classList.toggle('on', on); if(on && focus) b.focus(); }
  for(const p of document.querySelectorAll('#spaceOps [data-pane]')) p.hidden= p.dataset.pane!==name;
  return tab; }
/* one button per item, the current one lit (rebuilt only when the list changes) */
function seg(box, items, cur, pick){ const ids=items.map(i=>i.id).join('|');
  if(box.dataset.ids!==ids){ box.dataset.ids=ids; box.style.setProperty('--space-ops-n', String(Math.max(1, Math.min(3, items.length))));
    box.replaceChildren(...items.map(i=>{ const b=document.createElement('button'); b.type='button'; b.dataset.id=i.id; b.onclick=()=>{ pick(i.id); render(); idle(); }; return b; })); }
  [...box.children].forEach((b,k)=>{ b.textContent=items[k].name; b.classList.toggle('on', items[k].id===cur); }); }
const tg=(id, on)=>$(id).classList.toggle('on', !!on);
function render(){ if(!open || !A) return;
  healthRender();   // SPACE-26: what needs the operator, at the top of the Stand tab
  const R=A.rooms(); $('spaceOpsRoomRow').hidden=R.length<2; seg($('spaceOpsRoom'), R, A.room(), A.setRoom);
  seg($('spaceOpsLook'), THEMES.map(id=>({ id, name:t('space.theme.'+id) })), themeOf(), themeSet);   // SPACE-18: the stand's look
  seg($('spaceOpsBack'), BACKDROPS.map(id=>({ id, name:t('space.backdrop.'+id) })), backdropOf(), backdropSet);   // and its background (the live room by default)
  seg($('spaceOpsSound'), A.timbres(), A.timbre(), A.setTimbre);
  { const M=A.moods(); $('spaceOpsMoodRow').hidden=M.length<2; seg($('spaceOpsMood'), M, A.mood(), A.setMood); }
  seg($('spaceOpsBed'), A.beds(), A.bed(), A.setBed); tg('spaceOpsNotes', A.notesStay());
  seg($('spaceOpsEq'), eqPresets(), eqPresetOf(eqNow()), id=>eqSet(EQ.presets[id])); eqRender();   // SPACE-23: the room's sound
  { const b=$('spaceOpsFs'), f=A.fs(); b.hidden=!f.can; b.textContent=t(f.on ? 'night.fs.exit' : 'night.fs.enter'); }
  tg('spaceOpsRotate', A.rotate()); tg('spaceOpsDemo', A.demo()); tg('spaceOpsLesson', A.lesson()); tg('spaceOpsShort', A.short()); $('spaceOpsShort').hidden=!A.lesson();
  $('spaceOpsMusic').value=String(A.music()); $('spaceOpsLang').value=lang;
  { const u=logoOf(), pic=$('spaceOpsLogoPic'); pic.hidden=!u; if(u){ if(pic.getAttribute('src')!==u) pic.setAttribute('src', u); } else pic.removeAttribute('src');
    $('spaceOpsLogoOff').hidden=!u; $('spaceOpsLogoBad').hidden=!bad; }
  { const c=countToday(), m=ms=>(ms/60000).toFixed(1);   // SPACE-11: today's numbers; «Clear» asks once more
    $('spaceOpsStats').textContent=t('space.ops.stats', { n:c.players, m:m(c.ms), l:m(c.longest) });
    $('spaceOpsClear').textContent=t(performance.now()<sure ? 'space.ops.clearSure' : 'space.ops.clear'); } }
export function opsWire(api){ A=api; const el=$('spaceOps'); if(!el) return;
  const L=$('langSel'), S=$('spaceOpsLang'); if(L && !S.options.length) for(const o of L.options){ const n=document.createElement('option'); n.value=o.value; n.textContent=o.textContent; S.append(n); }   // the start card's list: one place for the languages
  S.onchange=e=>setLang(e.target.value);
  const flip=(id, get, set)=>{ $(id).onclick=()=>{ set(!get()); render(); }; };
  flip('spaceOpsRotate', A.rotate, A.setRotate); flip('spaceOpsDemo', A.demo, A.setDemo); flip('spaceOpsLesson', A.lesson, A.setLesson); flip('spaceOpsShort', A.short, A.setShort); flip('spaceOpsNotes', A.notesStay, A.setNotesStay);
  $('spaceOpsFs').onclick=()=>{ A.fsToggle().then(render, render); };
  { const tabs=[...document.querySelectorAll('#spaceOpsTabs [role=tab]')];
    for(const b of tabs){ b.onclick=()=>{ opsTab(b.dataset.tab); render(); };
      b.onkeydown=e=>{ const k=tabs.indexOf(b), go= e.key==='ArrowRight' ? k+1 : e.key==='ArrowLeft' ? k-1 : e.key==='Home' ? 0 : e.key==='End' ? tabs.length-1 : null;
        if(go==null) return; e.preventDefault(); opsTab(tabs[(go+tabs.length)%tabs.length].dataset.tab, true); }; } }
  $('spaceOpsMusic').oninput=e=>A.setMusic(+e.target.value);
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
export const opsDbg=()=>({ open, opened, bad, tab, hidden: $('spaceOps') ? $('spaceOps').hidden : null });
