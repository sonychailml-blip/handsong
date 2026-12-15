/* SPACE-33 — A STAND RUN FROM A PHONE (phone.html; the founder, 2026-12-11: «the operator does not walk up to the laptop»). Opened from the QR in
   the stand's panel (#c=CODE&k=KEY: the stand's code and its control key, kept on this phone and wiped from the address) or from the founder's keys
   page (#c=CODE&a=1: the founder's password of this tab). While the page is in view it asks /api/control every PHONE.everyMs for the stand's
   snapshot (the stand then asks for commands every few seconds); every change made here is one command, done by the stand through its panel's own
   doors (apps/space/control.js) — the page shows «Sent» until the stand reports it done. The page builds its own markup; its words are the stand's
   texts (texts.js, eight languages). Nothing here but settings and today's numbers. */
import { t, onLangChange, lang } from '../../core/i18n.js';
import './texts.js';
import { nsKey } from '../../core/storens.js';
import { CTL, ctlCmd } from './pure/control.js';

export const PHONE=Object.freeze({ key:'handsong.phoneStands', adminKey:'handsong.adminPass', path:'/api/control', everyMs:3000, limitMs:10000, freshS:90, connectS:135, sureMs:4000, doneMs:2500 });
const load=()=>{ try{ return (JSON.parse(localStorage.getItem(nsKey(PHONE.key))||'[]')||[]).filter(s=>s && CTL.codeRe.test(s.code) && CTL.keyRe.test(s.key)); }catch(e){ return []; } };
const save=()=>{ try{ localStorage.setItem(nsKey(PHONE.key), JSON.stringify(stands.map(({ code, key, name })=>({ code, key, name })))); }catch(e){} };
const adminPass=()=>{ try{ return sessionStorage.getItem(nsKey(PHONE.adminKey))||''; }catch(e){ return ''; } };
let stands=load(), cur=stands.length ? stands[0].code : '', admin=null;   // admin: { code } when opened from the keys page
let snap=null, now=Date.now(), err='', openedAt=Date.now(), pending=[], doneAt=0, timer=0, busy=false, sureAt=0, held=null;
const el=(tag, cls, txt)=>{ const e=document.createElement(tag); if(cls) e.className=cls; if(txt!=null) e.textContent=txt; return e; };
const POST0=body=>fetch(PHONE.path, { method:'POST', headers:{ 'Content-Type':'application/json' }, body:JSON.stringify(body), cache:'no-store', signal:AbortSignal.timeout(PHONE.limitMs) });
let post=POST0;
const auth=()=>admin && admin.code===cur ? { pass:adminPass() } : { key:(stands.find(s=>s.code===cur)||{}).key||'' };
/* the address: a stand from the panel's QR, or from the keys page */
function fromHash(){ const h=new URLSearchParams(location.hash.slice(1)), code=(h.get('c')||'').toUpperCase(), key=h.get('k')||'';
  if(!CTL.codeRe.test(code)) return;
  if(CTL.keyRe.test(key)){ const i=stands.findIndex(s=>s.code===code), was=i>=0 ? stands.splice(i, 1)[0] : null; stands.unshift({ code, key, name:was ? was.name : '' }); save(); }
  else if(h.get('a')==='1' && adminPass()) admin={ code };
  else return;
  cur=code; snap=null; err=''; openedAt=Date.now(); pending=[];
  history.replaceState(null, '', location.pathname+location.search); }
async function call(body){ try{ const r=await post({ code:cur, ...auth(), ...body }); const j=await r.json().catch(()=>({ ok:false, why:'server' })); return { status:r.status, ...j }; }
  catch(e){ return { ok:false, why:'net' }; } }
/* one look at the stand (watching: the stand asks every few seconds while this page is in view) */
async function refresh(){ if(!cur || busy) return; busy=true;
  try{ const j=await call({ op:'get', watch:true });
    if(j.ok){ snap=j.snap; now=j.now||Date.now(); err='';
      const s=stands.find(x=>x.code===cur); if(s && snap && snap.name && s.name!==snap.name){ s.name=snap.name; save(); }
      if(snap){ const before=pending.length; pending=pending.filter(p=>p.n>snap.done); if(before && !pending.length){ doneAt=Date.now(); held=null; } } }
    else err= j.why==='net' ? 'net' : j.why==='key' ? 'key' : j.why==='unknown' ? 'unknown' : 'net'; }
  finally{ busy=false; render(); } }
/* one change → one command (the page shows the chosen value until the stand reports it done) */
async function send(k, v){ const c=ctlCmd(k, v); if(!c) return; held={ ...(held||{}), [k]:v }; render();
  const j=await call({ op:'cmd', k:c.k, v:c.v }); if(j.ok){ pending.push({ n:j.n, k }); err=''; } else { err= j.why==='key' ? 'key' : 'net'; held=null; }
  render(); clearTimeout(timer); timer=setTimeout(loop, 800); }
const val=(k, live)=>held && k in held ? held[k] : live;
function loop(){ clearTimeout(timer); if(document.visibilityState!=='visible') return; refresh().then(()=>{ timer=setTimeout(loop, PHONE.everyMs); }); }
const hm=ms=>new Date(ms).toLocaleTimeString(lang, { hour:'2-digit', minute:'2-digit' });
/* the stand's word: in touch, connecting (the stand notices a watching phone within its idle ask), or quiet */
function touch(){ if(!snap) return { cls:'', line:t('space.ph.connecting') }; const age=(now-snap.at)/1000;
  if(age<=PHONE.freshS) return { cls:'ok', line:t('space.ph.online') };
  if((Date.now()-openedAt)/1000<PHONE.connectS) return { cls:'', line:t('space.ph.connecting') };
  return { cls:'warn', line:t('space.ph.offline', { m:Math.round(age/60) }) }; }
function seg(list, on, k){ const box=el('div', 'ph-seg'); for(const [id, name] of list){ const b=el('button', 'ph-opt'+(id===on ? ' on' : ''), name); b.type='button'; b.onclick=()=>send(k, id); box.append(b); } return box; }
function sel(list, on, k){ const s=el('select', 'ph-sel'); for(const [id, name] of list){ const o=el('option', null, name); o.value=id; if(id===on) o.selected=true; s.append(o); } s.onchange=()=>{ s.blur(); send(k, s.value); }; return s; }
function tg(label, on, k){ const b=el('button', 'ph-tg'+(on ? ' on' : ''), label); b.type='button'; b.setAttribute('aria-pressed', String(!!on)); b.onclick=()=>send(k, !on); return b; }
function card(title){ const c=el('section', 'ph-card'); if(title) c.append(el('h2', null, title)); return c; }
function render(){ const a=document.activeElement; if(a && a!==document.body && /^(INPUT|SELECT)$/.test(a.tagName) && document.body.contains(a)) return;   // a field in use is left alone
  const B=document.body; B.replaceChildren();
  const head=el('header', 'ph-head'); head.append(el('h1', null, t('space.ph.title')), el('p', 'ph-hint', t('space.ph.hint'))); B.append(head);
  const list=[...stands.map(s=>({ code:s.code, name:s.name })), ...(admin && !stands.some(s=>s.code===admin.code) ? [{ code:admin.code, name:'' }] : [])];
  if(list.length>1){ const row=el('div', 'ph-stands'); for(const s of list){ const b=el('button', 'ph-chip'+(s.code===cur ? ' on' : ''), s.name||s.code); b.type='button';
      b.onclick=()=>{ cur=s.code; snap=null; err=''; pending=[]; held=null; openedAt=Date.now(); render(); loop(); }; row.append(b); } B.append(row); }
  if(!cur){ B.append(el('p', 'ph-err', t('space.ph.none'))); return; }
  if(err==='key'){ B.append(el('p', 'ph-err', admin && admin.code===cur ? t('space.ph.err') : t('space.ph.badKey'))); foot(B); return; }
  if(err==='unknown'){ B.append(el('p', 'ph-err', t('space.ph.unknown'))); foot(B); return; }
  if(err==='net') B.append(el('p', 'ph-err', t('space.ph.err')));
  const T=touch(), s=snap;
  { const c=el('section', 'ph-card '+T.cls), top=el('div', 'ph-top'); top.append(el('span', 'st-dot'), el('b', null, (s && s.name) || cur)); c.append(top);
    const L=el('ul', 'ph-lines'), add=(text, cls)=>{ const li=el('li', cls||null, text); L.append(li); };
    add(T.line, T.cls==='warn' ? 'w' : null);
    if(s){ add(t('space.ph.mode.'+s.mode), s.mode==='locked' ? 'w' : null);
      add(t('space.ph.today', { n:s.players, m:Math.round(s.playedMin) }));
      if(s.mode!=='sleep' && s.mode!=='start'){ add(s.cam>0 ? t('space.state.cam', { n:Math.round(s.cam) }) : t('space.state.camOff'), s.cam>0 ? null : 'w'); add(t(s.sound ? 'space.state.sound' : 'space.state.soundOff'), s.sound ? null : 'w'); }
      if(s.offline) add(s.offline==='ready' ? t('space.state.offReady') : s.offline==='loading' ? t('space.state.offLoading', { p:s.offP }) : t('space.state.offMissing'), s.offline==='ready' ? 'ok' : 'w');
      if(s.update) add(t('space.state.verNew'), 'w');
      if(s.licEnd) add(t('space.ph.licEnd', { d:new Date(s.licEnd).toLocaleDateString(lang, { day:'numeric', month:'long', year:'numeric' }) })); }
    if(admin && admin.code===cur) add(t('space.ph.owner'));
    c.append(L); const st=el('p', 'ph-state'+(!pending.length && Date.now()-doneAt<PHONE.doneMs ? ' done' : ''), pending.length ? t('space.ph.sent') : Date.now()-doneAt<PHONE.doneMs ? t('space.ph.done') : '');
    st.setAttribute('role', 'status'); c.append(st); B.append(c); }
  if(!s){ foot(B); return; }
  const off= T.cls==='warn' ? ' ph-off' : '';
  /* sleep and the opening hours */
  { const c=card(t('space.ph.h.sleep')); if(off) c.className+=off;
    if(s.mode==='sleep'){ const b=el('button', 'ph-go', t('space.sleep.wake')); b.type='button'; b.onclick=()=>send('act', 'wake'); c.append(b); }
    else if(s.forced){ c.append(el('p', 'ph-state', t('space.ph.forced'))); const b=el('button', 'ph-btn', t('space.sleep.cancel')); b.type='button'; b.onclick=()=>send('act', 'cancel'); c.append(b); }
    else { if(s.woken) c.append(el('p', 'ph-state', t('space.ph.woken', { t:hm(s.woken) }))); const b=el('button', 'ph-btn', t('space.sleep.now')); b.type='button'; b.onclick=()=>send('act', 'sleep'); c.append(b); }
    const H=val('hours', s.hours); c.append(tg(t('space.ops.hours'), H.on, null));
    const hb=c.lastChild; hb.onclick=()=>send('hours', { on:!H.on, from:fv.value||H.from||'09:00', to:tv.value||H.to||'21:00' });
    const times=el('div', 'ph-times'), lf=el('label', null, t('space.ops.from')), lt=el('label', null, t('space.ops.to')), fv=el('input'), tv=el('input');
    fv.type='time'; tv.type='time'; fv.value=H.from||'09:00'; tv.value=H.to||'21:00'; lf.append(fv); lt.append(tv); times.append(lf, lt);
    const sv=el('button', 'ph-btn', t('space.ph.save')); sv.type='button'; sv.onclick=()=>send('hours', { on:true, from:fv.value, to:tv.value });
    c.append(times, sv); B.append(c); }
  /* the room */
  if(s.rooms.length>1){ const c=card(t('space.ops.room')); if(off) c.className+=off; c.append(seg(s.rooms, val('room', s.room), 'room')); B.append(c); }
  /* sound and music */
  { const c=card(t('space.ph.h.music')); if(off) c.className+=off;
    const row=(label, node)=>{ c.append(el('span', 'ph-label', label), node); };
    if(s.timbres.length) row(t('space.ops.sound'), sel(s.timbres, val('timbre', s.timbre), 'timbre'));
    if(s.moods.length) row(t('night.mood'), sel(s.moods, val('mood', s.mood), 'mood'));
    if(s.beds.length) row(t('night.music'), sel(s.beds, val('bed', s.bed), 'bed'));
    if(s.music!=null){ const r=el('input', 'ph-range'); r.type='range'; r.min='0'; r.max='1'; r.step='0.01'; r.value=String(val('music', s.music)); r.setAttribute('aria-label', t('space.ops.music'));
      r.onchange=()=>{ r.blur(); send('music', +r.value); }; row(t('space.ops.music'), r); }
    if(s.eqs.length) row(t('space.ops.eq'), seg(s.eqs, val('eq', s.eq), 'eq'));
    B.append(c); }
  /* the players */
  { const c=card(t('space.ph.h.guests')); if(off) c.className+=off;
    { const n=val('atOnce', s.atOnce), box=el('div', 'ph-seg'); for(const k of [1, 2]){ const b=el('button', 'ph-opt'+(k===n ? ' on' : ''), t('space.ops.players'+k)); b.type='button'; b.onclick=()=>send('atOnce', k); box.append(b); }   // SPACE-41
      c.append(el('span', 'ph-label', t('space.ops.players')), box, el('p', 'ph-state', t('space.ph.atOnceNote'))); }
    for(const [k, key] of [['demo', 'space.ops.demo'], ['lesson', 'space.ops.lesson'], ['short', 'space.ops.short'], ['rotate', 'space.ops.rotate'], ['notes', 'space.ops.notesStay']]) c.append(tg(t(key), val(k, s[k]), k));
    B.append(c); }
  /* looking after it: the check, a waiting version, a restart (a second tap) */
  { const c=card(t('space.ph.h.care')); if(off) c.className+=off;
    const ck=el('button', 'ph-btn', t(s.checking ? 'space.check.running' : 'space.check.go')); ck.type='button'; ck.disabled=s.checking; ck.onclick=()=>send('act', 'check'); c.append(ck);
    if(s.check && s.check.items.length && !s.checking){ c.append(el('p', 'ph-state', t('space.ph.checkAt', { t:hm(s.check.at) })));
      const L=el('ul', 'ph-lines'); for(const i of s.check.items){ const li=el('li', i.ok==='ok' ? 'ok' : 'w', t(i.key, i.params)); L.append(li); if(i.tip) L.append(el('li', null, t(i.tip))); } c.append(L); }
    if(s.update){ const u=el('button', 'ph-btn', t('space.ph.update')); u.type='button'; u.onclick=()=>send('act', 'update'); c.append(u); }
    const sure=performance.now()<sureAt, rb=el('button', 'ph-btn', t(sure ? 'space.ph.sure' : 'space.ph.reload')); rb.type='button';
    rb.onclick=()=>{ if(performance.now()<sureAt){ sureAt=0; send('act', 'reload'); } else { sureAt=performance.now()+PHONE.sureMs; render(); setTimeout(render, PHONE.sureMs+50); } }; c.append(rb);
    B.append(c); }
  foot(B); }
/* the page's foot: remove this stand from the phone */
function foot(B){ if(!stands.some(s=>s.code===cur)) return; const f=el('footer', 'ph-foot'), x=el('button', 'ph-x', t('space.ph.remove')); x.type='button';
  x.onclick=()=>{ stands=stands.filter(s=>s.code!==cur); save(); cur=stands.length ? stands[0].code : (admin ? admin.code : ''); snap=null; err=''; pending=[]; render(); loop(); };
  f.append(el('span', null, cur), x); B.append(f); }
if(typeof document!=='undefined' && document.body && /phone\.html$/.test(location.pathname)){   // only on its own page (a probe may import it)
  fromHash(); render(); loop();
  addEventListener('hashchange', ()=>{ fromHash(); render(); loop(); });
  document.addEventListener('visibilitychange', ()=>{ if(document.visibilityState==='visible'){ openedAt=Date.now(); loop(); } else clearTimeout(timer); });
  onLangChange(render); }
/* probe only */
export const phoneDbg=()=>({ stands:stands.map(s=>s.code), cur, admin:admin ? admin.code : null, err, pending:pending.length, snap:!!snap, ticking:!!timer });
export function phonePostDbg(f){ post= typeof f==='function' ? f : POST0; }
