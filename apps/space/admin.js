/* SPACE-31 — THE FOUNDER'S KEYS PAGE (admin.html). The password (env SPACE_ADMIN_PASSWORD on Vercel) opens it; it is kept only for this tab
   (sessionStorage). Here: make a key for a firm (kind, days, computers, a note) and copy its personal link; see every key — opened or not, when,
   on how many computers, plays with a hand and their minutes; add days, free its computers, switch it off or on. Every call goes to our own
   /api/licence; SPACE-34: a switched-off key can be deleted (two presses). The page builds its own markup; its words are its own (Russian or English by the browser's language). */
import { nsKey } from '../../core/storens.js';

export const ADMIN_PAGE=Object.freeze({ key:'handsong.adminPass', path:'/api/licence', limitMs:15000, addDays:30 });
const CONTROL_PATH='/api/control';   // SPACE-33
const RU=/^ru\b/i.test(navigator.language||'');
const W=RU ? {
  title:'Ключи стендов Space', pass:'Пароль', enter:'Войти', bad:'Неверный пароль.', wait:'Слишком много попыток. Подождите 10 минут.', nopass:'Пароль ещё не задан в Vercel (SPACE_ADMIN_PASSWORD).',
  err:'Сервер не ответил. Попробуйте ещё раз.', setup:'Сервер ключей ещё не настроен.', make:'Новый ключ', who:'Кому (фирма)', kind:'Вид', days:'Дней', devs:'Компьютеров', note:'Заметка (для вас)',
  create:'Создать ключ', made:'Ключ создан. Отправьте эту ссылку:', copy:'Скопировать ссылку', copied:'Скопировано', list:'Все ключи', refresh:'Обновить', none:'Ключей пока нет.',
  kinds:{ demo:'Демо', pilot:'Пилот', year:'Год', event:'Мероприятие' }, states:{ new:'Ещё не открыт', on:'Работает', ended:'Срок закончился', off:'Отключён' },
  first:'Открыт впервые', until:'До', comps:'Компьютеры', plays:'Игр с рукой', min:'мин', last:'Последняя игра', never:'—', add:'+30 дней', unbind:'Отвязать компьютеры', off:'Отключить', on:'Включить',
  sure:'Нажмите ещё раз', logout:'Выйти', created:'Создан', stand:'Стенд', heard:'последний раз на связи', control:'Управлять стендом', del:'Удалить навсегда' } : {
  title:'Space stand keys', pass:'Password', enter:'Enter', bad:'Wrong password.', wait:'Too many tries. Wait 10 minutes.', nopass:'No password set in Vercel yet (SPACE_ADMIN_PASSWORD).',
  err:'The server did not answer. Try again.', setup:'The key server is not set up yet.', make:'New key', who:'For (firm)', kind:'Kind', days:'Days', devs:'Computers', note:'Note (for you)',
  create:'Make the key', made:'Key made. Send this link:', copy:'Copy link', copied:'Copied', list:'All keys', refresh:'Refresh', none:'No keys yet.',
  kinds:{ demo:'Demo', pilot:'Pilot', year:'Year', event:'Event' }, states:{ new:'Not opened yet', on:'Running', ended:'Ended', off:'Switched off' },
  first:'First opened', until:'Until', comps:'Computers', plays:'Plays with a hand', min:'min', last:'Last play', never:'—', add:'+30 days', unbind:'Free its computers', off:'Switch off', on:'Switch on',
  sure:'Tap again', logout:'Log out', created:'Made', stand:'Stand', heard:'last in touch', control:'Run the stand', del:'Delete for good' };
const KIND_DEF={ demo:{ days:14, devs:3 }, pilot:{ days:30, devs:1 }, year:{ days:365, devs:1 }, event:{ days:3, devs:1 } };
const el=(tag, cls, txt)=>{ const e=document.createElement(tag); if(cls) e.className=cls; if(txt!=null) e.textContent=txt; return e; };
const dt=ms=>ms ? new Date(ms).toLocaleDateString(RU ? 'ru' : 'en', { day:'numeric', month:'short', year:'numeric' }) : W.never;
const linkOf=k=>location.origin+'/?k='+k;
let pass=(()=>{ try{ return sessionStorage.getItem(nsKey(ADMIN_PAGE.key))||''; }catch(e){ return ''; } })(), keys=null, msg='', made=null, sure='', sureAt=0, busy=false;
const POST0=(body, path=ADMIN_PAGE.path)=>fetch(path, { method:'POST', headers:{ 'Content-Type':'application/json' }, body:JSON.stringify(body), cache:'no-store', signal:AbortSignal.timeout(ADMIN_PAGE.limitMs) });
let post=POST0;
async function call(op, extra, path){ busy=true; try{ const r=await post({ op, pass, ...extra }, path); const j=await r.json().catch(()=>({ ok:false, why:'server' }));
    if(!j.ok){ msg= j.why==='password' ? W.bad : j.why==='wait' ? W.wait : j.why==='no password set' ? W.nopass : j.why==='not set up' ? W.setup : W.err;
      if(j.why==='password'){ pass=''; try{ sessionStorage.removeItem(nsKey(ADMIN_PAGE.key)); }catch(e){} } }
    return j; }
  catch(e){ msg=W.err; return { ok:false }; } finally{ busy=false; } }
/* SPACE-33: each key's stand (the last one that ran with it and reported to /api/control) — its name, its last word, «Run the stand» */
let standsOf=new Map();
async function refresh(){ const j=await call('list'); if(j.ok){ keys=j.keys; msg='';
    const s=await call('stands', {}, CONTROL_PATH); standsOf=new Map(s.ok && Array.isArray(s.stands) ? s.stands.map(x=>[x.key, x]) : []); if(!s.ok) msg=''; }
  render(); }
function copy(text, btn){ (navigator.clipboard ? navigator.clipboard.writeText(text) : Promise.reject()).then(()=>{ btn.textContent=W.copied; }, ()=>{}); }   // no clipboard: the link stays shown to copy by hand
/* a button that acts on a second tap within 4 s (switching off, freeing computers) */
function sureBtn(label, id, go, cls=''){ const b=el('button', 'ad-btn'+(cls ? ' '+cls : ''), sure===id && performance.now()<sureAt ? W.sure : label); b.type='button';
  b.onclick=()=>{ if(sure===id && performance.now()<sureAt){ sure=''; go(); } else { sure=id; sureAt=performance.now()+4000; render(); setTimeout(render, 4100); } }; return b; }
function login(){ const f=el('form', 'ad-login'), inp=el('input'); inp.type='password'; inp.autocomplete='current-password'; inp.placeholder=W.pass; inp.setAttribute('aria-label', W.pass);
  const go=el('button', 'ad-go', W.enter); go.type='submit'; f.append(inp, go);
  f.onsubmit=e=>{ e.preventDefault(); pass=inp.value; inp.value=''; refresh().then(()=>{ if(keys) try{ sessionStorage.setItem(nsKey(ADMIN_PAGE.key), pass); }catch(e){} }); }; return f; }
function maker(){ const box=el('section', 'ad-card'); box.append(el('h2', null, W.make));
  const row=(lab, input)=>{ const l=el('label', 'ad-field'); l.append(el('span', null, lab), input); return l; };
  const who=el('input'); who.maxLength=60; const kind=el('select'); for(const k of Object.keys(KIND_DEF)){ const o=el('option', null, W.kinds[k]); o.value=k; kind.append(o); }
  const days=el('input'); days.type='number'; days.min='1'; days.max='3650'; const devs=el('input'); devs.type='number'; devs.min='1'; devs.max='10'; const note=el('input'); note.maxLength=200;
  kind.value='demo'; const fill=()=>{ days.value=KIND_DEF[kind.value].days; devs.value=KIND_DEF[kind.value].devs; }; fill(); kind.onchange=fill;
  const go=el('button', 'ad-go', W.create); go.type='button';
  go.onclick=async ()=>{ if(busy) return; const j=await call('create', { who:who.value, kind:kind.value, days:+days.value, devs:+devs.value, note:note.value }); if(j.ok){ made=j.key; msg=''; await refresh(); } else render(); };
  box.append(row(W.who, who), row(W.kind, kind), row(W.days, days), row(W.devs, devs), row(W.note, note), go);
  if(made){ const m=el('div', 'ad-made'); const a=el('code', 'ad-link', linkOf(made.key)); const c=el('button', 'ad-btn', W.copy); c.type='button'; c.onclick=()=>copy(linkOf(made.key), c);
    m.append(el('p', null, W.made), a, c); box.append(m); }
  return box; }
function card(k){ const li=el('li', 'ad-key '+k.state), top=el('div', 'ad-top');
  top.append(el('b', 'ad-who', k.who || k.key), el('span', 'ad-chip', W.states[k.state]||k.state)); li.append(top);
  const ln=(a, b)=>{ const p=el('p', 'ad-line'); p.append(el('span', null, a+': '), el('b', null, b)); return p; };
  li.append(el('p', 'ad-sub', W.kinds[k.kind]+' · '+k.days+' · '+k.key+(k.note ? ' · '+k.note : '')));
  li.append(ln(W.created, dt(k.made)), ln(W.first, dt(k.first)), ln(W.until, dt(k.end)), ln(W.comps, k.dev.length+' / '+k.devs+(k.dev.length ? ' ('+k.dev.map(d=>d.os).join(', ')+')' : '')),
    ln(W.plays, k.plays+' · '+k.min+' '+W.min), ln(W.last, dt(k.lastPlay)));
  const st=standsOf.get(k.key); if(st) li.append(ln(W.stand, (st.name || st.code)+' · '+W.heard+' '+(st.at ? new Date(st.at).toLocaleString(RU ? 'ru' : 'en', { day:'numeric', month:'short', hour:'2-digit', minute:'2-digit' }) : W.never)));
  const bt=el('div', 'ad-btns'), c=el('button', 'ad-btn', W.copy); c.type='button'; c.onclick=()=>copy(linkOf(k.key), c);
  const add=el('button', 'ad-btn', W.add); add.type='button'; add.onclick=async ()=>{ if(!busy){ await call('extend', { key:k.key, days:ADMIN_PAGE.addDays }); refresh(); } };
  bt.append(c, add, sureBtn(W.unbind, 'u'+k.key, async ()=>{ await call('unbind', { key:k.key }); refresh(); }),
    k.off ? (b=>{ b.type='button'; b.onclick=async ()=>{ await call('restore', { key:k.key }); refresh(); }; return b; })(el('button', 'ad-btn', W.on)) : sureBtn(W.off, 'o'+k.key, async ()=>{ await call('revoke', { key:k.key }); refresh(); }));
  if(k.off) bt.append(sureBtn(W.del, 'd'+k.key, async ()=>{ await call('delete', { key:k.key }); refresh(); }, 'ad-del'));   // SPACE-34: only after «Switch off»
  if(st){ const a=el('a', 'ad-btn ad-ctl', W.control); a.href='phone.html#c='+st.code+'&a=1'; bt.prepend(a); }   // the same tab: the password of this tab goes along
  li.append(bt); return li; }
function render(){ const B=document.body; B.replaceChildren(); const head=el('header', 'ad-head'); head.append(el('h1', null, W.title)); B.append(head);
  if(msg) B.append(el('p', 'ad-err', msg));
  if(!keys){ B.append(login()); return; }
  B.append(maker());
  const h=el('div', 'ad-listh'); h.append(el('h2', null, W.list)); const r=el('button', 'ad-btn', W.refresh); r.type='button'; r.onclick=refresh;
  const out=el('button', 'ad-btn', W.logout); out.type='button'; out.onclick=()=>{ pass=''; keys=null; made=null; try{ sessionStorage.removeItem(nsKey(ADMIN_PAGE.key)); }catch(e){} render(); };
  h.append(r, out); B.append(h);
  if(!keys.length){ B.append(el('p', 'ad-sub', W.none)); return; }
  const ul=el('ul', 'ad-list'); keys.forEach(k=>ul.append(card(k))); B.append(ul); }
if(typeof document!=='undefined' && document.body && /admin\.html$/.test(location.pathname)){ document.title=W.title; if(pass) refresh(); else render(); }   // only on its own page
/* probe only */
export const adminDbg=()=>({ hasPass:!!pass, keys: keys ? keys.length : null, msg, made: made ? made.key : null });
export function adminPostDbg(f){ post=f||POST0; }
