/* SPACE-30 — THE STANDS' STATUS PAGE (status.html; opened on the operator's phone). The codes typed here (or brought by the panel's QR, #c=CODE)
   are kept on this phone; every STATUS.everyMs the page asks /api/status for their latest posts and shows each stand: a green dot (all well,
   heard from lately), amber (something needs attention, or quiet for a while), grey (no word for long, or never). Numbers only: nothing here
   but what the stand posted (remote.js). The page builds its own markup. */
import { t, onLangChange } from '../../core/i18n.js';
import './texts.js';
import { nsKey } from '../../core/storens.js';

export const STATUS=Object.freeze({ key:'handsong.statusCodes', everyMs:60000, freshMin:12, staleMin:60, limitMs:12000 });
const CODE=/^[A-Z2-9]{4}-[A-Z2-9]{4}$/;
const load=()=>{ try{ return (JSON.parse(localStorage.getItem(nsKey(STATUS.key))||'[]')||[]).filter(c=>CODE.test(c)); }catch(e){ return []; } };
const save=v=>{ try{ localStorage.setItem(nsKey(STATUS.key), JSON.stringify(v)); }catch(e){} };
let codes=load(), data=null, err=false, busy=false, timer=0;
const el=(tag, cls, txt)=>{ const e=document.createElement(tag); if(cls) e.className=cls; if(txt!=null) e.textContent=txt; return e; };
const norm=s=>{ const x=String(s||'').toUpperCase().replace(/[^A-Z0-9]/g, ''); return x.length===8 ? x.slice(0,4)+'-'+x.slice(4) : null; };
function addCodes(text){ const got=String(text||'').split(/[\s,;]+/).map(norm).filter(c=>c && CODE.test(c)); codes=[...new Set([...codes, ...got])]; save(codes); return got.length; }
/* one stand's verdict: 'ok' | 'warn' | 'off', and its lines */
export function standView(st, now){ if(!st) return { dot:'off', lines:[t('space.st.none')], ago:null };
  const min=Math.max(0, Math.round((now-st.at)/60000)), L=[], warn=[];
  if(st.asleep) L.push(t('space.st.asleep'));
  else { if(st.cam>0) L.push(t('space.st.cam', { n:Math.round(st.cam) })); else warn.push(t('space.st.camOff'));
    if(st.light===false || (st.attention||[]).includes('dark')) warn.push(t('space.st.dark'));
    if(st.sound) L.push(t(st.bt ? 'space.st.bt' : 'space.st.sound')); else warn.push(t('space.st.soundOff')); if(st.bt) warn.push(t('space.st.btWarn')); }
  L.push(t('space.st.players', { n:st.players||0, m:Math.round(st.playedMin||0) }));
  if(st.update) warn.push(t('space.st.update'));
  if(st.clipsFailed>0 || (st.attention||[]).includes('clips')) warn.push(t('space.st.clips'));
  if((st.attention||[]).includes('camera') && st.cam>0) warn.push(t('space.st.camOff'));
  if(min>STATUS.freshMin) warn.unshift(t('space.st.stale'));
  const dot= min>STATUS.staleMin ? 'off' : warn.length ? 'warn' : 'ok';
  return { dot, lines:[...warn, ...L], warn:warn.length, ago: min<1 ? t('space.st.now') : t('space.st.ago', { m:min }) }; }
async function refresh(){ if(!codes.length || busy){ render(); return; } busy=true; const ac=new AbortController(), lim=setTimeout(()=>ac.abort(), STATUS.limitMs);
  try{ const r=await fetch('/api/status?codes='+encodeURIComponent(codes.join(',')), { cache:'no-store', signal:ac.signal }); const j=await r.json(); if(!r.ok || !j.ok) throw new Error(j.why||r.status); data=j; err=false; }
  catch(e){ err=true; } finally{ clearTimeout(lim); busy=false; render(); } }
function render(){ const B=document.body; B.replaceChildren();
  const head=el('header', 'st-head'); head.append(el('h1', null, t('space.st.title')), el('p', 'st-hint', t('space.st.hint'))); B.append(head);
  const form=el('form', 'st-add'), inp=el('input'); inp.placeholder='ABCD-EFGH'; inp.autocomplete='off'; inp.spellcheck=false; inp.setAttribute('aria-label', t('space.st.codes'));
  const go=el('button', null, t('space.st.show')); go.type='submit'; form.append(inp, go); form.onsubmit=e=>{ e.preventDefault(); if(addCodes(inp.value)) refresh(); inp.value=''; }; B.append(form);
  if(err) B.append(el('p', 'st-err', t('space.st.err')));
  const list=el('ul', 'st-list'), now= data ? data.now : Date.now(), by=new Map(((data && data.stands)||[]).map(s=>[s.code, s.status]));
  for(const c of codes){ const st=by.get(c), v=standView(st||null, now), li=el('li', 'st-stand '+v.dot), top=el('div', 'st-top');
    top.append(el('span', 'st-dot'), el('b', 'st-name', st && st.name ? st.name : c), el('span', 'st-ago', v.ago||''));
    const x=el('button', 'st-x', t('space.st.remove')); x.type='button'; x.onclick=()=>{ codes=codes.filter(k=>k!==c); save(codes); render(); }; top.append(x);
    li.append(top); const ul=el('ul', 'st-lines'); v.lines.forEach((l,i)=>ul.append(el('li', i<(v.warn||0) ? 'w' : null, l))); li.append(ul);
    if(st && st.name) li.append(el('small', 'st-code', c)); list.append(li); }
  B.append(list); }
function fromHash(){ const m=/[#&]c=([A-Za-z0-9-]+)/.exec(location.hash); if(m && addCodes(m[1])) history.replaceState(null, '', location.pathname+location.search); }
/* only on its own page (a probe may import the law). SPACE-33: the start sat behind this comment, so the page stayed blank until it was hidden and shown again */
if(typeof document!=='undefined' && document.body && /status\.html$/.test(location.pathname)){
  fromHash(); render(); refresh(); timer=setInterval(refresh, STATUS.everyMs); addEventListener('hashchange', ()=>{ fromHash(); refresh(); });
  addEventListener('visibilitychange', ()=>{ if(document.visibilityState==='visible') refresh(); }); onLangChange(render); }
export const statusDbg=()=>({ codes:[...codes], err, ticking:!!timer, got: data ? data.stands.length : 0 });
