/* SPACE-31 — THE STAND OPENS WITH A KEY. A personal link (?k=KEY) or a key typed on the lock card; the first start asks our server once
   (api/licence.mjs) and keeps its signed ticket; then the stand plays offline until the ticket runs out and renews it quietly when online.
   Without a good ticket the lock card covers the start card and «Start the stand» does nothing. Sent: the key, this browser's random number,
   its system word and, after a play with a hand, the play's minutes — nothing else (rule #33). The laws: pure/licence.js; the trusted key: pure/lickey.js. */
import { LIC, keyNorm, ticketSplit, ticketJudge, ticketStale, osOf, kindOf, handheldOf } from './pure/licence.js';
import { LIC_PUB } from './pure/lickey.js';
import { nsKey } from '../../core/storens.js';
import { t, onLangChange } from '../../core/i18n.js';

export const LICENCE=Object.freeze({ key:'handsong.standLic', path:'/api/licence', limitMs:15000, tickMs:60000, minPlayMin:0.1, actPlayMs:15000, actGraceMin:30 });
const $=id=>document.getElementById(id);
const load=()=>{ try{ return JSON.parse(localStorage.getItem(nsKey(LICENCE.key))||'null')||{}; }catch(e){ return {}; } };
const S=load(), save=()=>{ try{ localStorage.setItem(nsKey(LICENCE.key), JSON.stringify(S)); }catch(e){} };
const L={ ok:false, why:'', checked:false, busy:false, p:null, dropAt:'', sent:0, failed:0, pend:false, phone:false, want:0 };
const newDev=()=>{ const a=new Uint8Array(12); crypto.getRandomValues(a); return [...a].map(b=>(b%36).toString(36)).join('')+Date.now().toString(36); };
if(!S.dev || !LIC.devRe.test(S.dev)) S.dev=newDev().slice(0, 24).padEnd(16, '0');
S.seenMax=+S.seenMax||0; S.runMin=+S.runMin||0;
/* a personal link: ?k=KEY is taken, kept, and wiped from the address (so a screenshot of the address bar does not hand it on) */
(()=>{ try{ const u=new URL(location.href), k=keyNorm(u.searchParams.get('k')); if(!u.searchParams.has('k')) return;
  if(k && k!==S.key){ S.key=k; S.ticket=''; S.runMin=0; } u.searchParams.delete('k'); history.replaceState(history.state, '', u.pathname+u.search+u.hash); }catch(e){} })();
save();
let pubKey=null;
async function verified(ticket){ const sp=ticketSplit(ticket); if(!sp) return null;
  try{ if(!pubKey) pubKey=await crypto.subtle.importKey('jwk', LIC_PUB, { name:'ECDSA', namedCurve:'P-256' }, false, ['verify']);
    const good=await crypto.subtle.verify({ name:'ECDSA', hash:'SHA-256' }, pubKey, sp.sig, new TextEncoder().encode(sp.body)); return good ? sp.p : null; }
  catch(e){ return null; } }
const POST0=(body)=>fetch(LICENCE.path, { method:'POST', headers:{ 'Content-Type':'application/json' }, body:JSON.stringify(body), cache:'no-store', signal:AbortSignal.timeout(LICENCE.limitMs) });
let post=POST0;
/* one call to the server → { ok, why, … } (no internet, a timeout or a broken answer → why 'offline' / 'server') */
async function ask(op, extra){ if(navigator.onLine===false) return { ok:false, why:'offline' };
  try{ const r=await post({ op, key:S.key, dev:S.dev, ...extra }); const j=await r.json().catch(()=>null); return j && typeof j==='object' ? j : { ok:false, why:'server' }; }
  catch(e){ return { ok:false, why: navigator.onLine===false ? 'offline' : 'server' }; } }
/* SPACE-42 (the founder: «agencies open the letter on a phone and spend the key»): a key with no ticket yet takes no seat and starts no term
   until a hand really plays here (LICENCE.actPlayMs in one stretch). A phone or tablet never takes one: it shows «open this link on the
   stand's laptop». The server is unchanged: the check asks 'play' from a throw-away device number — the server answers «device» for a key
   that exists and is on, and writes nothing (api/licence.mjs: an unknown device returns before any write). */
let phoneDbg=null;
const phoneNow=()=>phoneDbg!=null ? phoneDbg : (()=>{ try{ return handheldOf({ ua:navigator.userAgent, mobile:navigator.userAgentData ? navigator.userAgentData.mobile : undefined,
  touch:navigator.maxTouchPoints||0, fine:window.matchMedia('(any-pointer: fine)').matches, w:screen.width, h:screen.height }); }catch(e){ return false; } })();   // SPACE-43
async function peek(){ const j=await ask('play', { dev:newDev().slice(0, 24).padEnd(16, '0'), n:0, min:0 });
  return j.ok || j.why==='device' ? '' : j.why==='busy-server' ? 'server' : (j.why || 'server'); }
async function openPending(){ L.p=null; L.want=0;
  if(phoneNow()){ phoneCard(); return 'phone'; }
  L.phone=false; L.busy=true; render(); const why=await peek(); L.busy=false;
  if(why){ L.pend=false; setOk(false, why); return why; }
  L.pend=true; setOk(true, ''); return ''; }
/* the first real play: the seat and the term start now (a refusal locks at the next waiting moment, never in the middle of a play) */
let actT=0, actMs=LICENCE.actPlayMs;
async function pendActivate(){ if(!L.pend || L.busy) return; if(!L.want) L.want=Date.now();
  const w=await activate(true); if(!L.pend) return;
  if(!w){ L.pend=false; L.want=0; L.dropAt=''; render(); return; }
  if(['revoked', 'ended', 'unknown', 'busy', 'clock', 'sig'].includes(w)) L.dropAt=w; }   // offline / server: tick() tries again
/* the ticket held now: proved and judged; good → the stand may run */
async function judgeHeld(){ const p=S.ticket ? await verified(S.ticket) : null;
  const why=p ? ticketJudge(p, { now:Date.now(), dev:S.dev, seenMax:S.seenMax, runMin:S.runMin }) : (S.ticket ? 'sig' : 'none');
  L.p=p && !why ? p : null; return why; }
/* a new ticket from the server (the first start, a renewal, a typed key) */
async function activate(open){ if(!S.key) return 'nokey'; L.busy=true; render();
  const j=await ask('activate', { os:osOf(navigator.userAgent), open:!!open }); L.busy=false;
  if(j.ok && j.ticket){ const p=await verified(j.ticket); if(!p) return 'sig'; const w=ticketJudge(p, { now:Date.now(), dev:S.dev, seenMax:0, runMin:0 });
    if(!w){ S.ticket=j.ticket; S.runMin=0; S.seenMax=Date.now(); save(); L.p=p; return ''; } return w; }   // 'clock': this computer's clock is far behind the server's
  if(['revoked', 'ended', 'unknown', 'busy'].includes(j.why)){ S.ticket=''; save(); }   // the server's word ends a held ticket
  return j.why || 'server'; }
let readyOk=null; const readyP=new Promise(r=>{ readyOk=r; });
export const licReady=()=>readyP;
export const licOk=()=>L.ok;
function setOk(ok, why){ L.ok=ok; L.why=why||''; L.checked=true; if(ok) readyOk(true); render(); }
/* SPACE-43: a phone or tablet never runs the stand, a held ticket or not: the phone card */
function phoneCard(){ L.phone=true; L.pend=false; L.p=null; L.want=0; clearTimeout(actT); setOk(false, 'phone'); }
async function start(){ if(phoneNow()){ phoneCard(); return; }
  let why=await judgeHeld();
  if(why==='none' && S.key){ await openPending(); return; }   // SPACE-42: no ticket yet — nothing taken until a real play
  if(why){ const held=why; why=await activate(true); if(why && (held==='renew' || held==='hours' || held==='clock') && why==='offline') why=held; }
  else if(ticketStale(L.p, Date.now())) activate(false).then(w=>{ if(w==='revoked' || w==='ended' || w==='unknown') L.dropAt=w; });   // quietly, in the background
  setOk(!why, why); }
/* the lock card: shown whenever the stand may not run; the start card hides under it */
function render(){ const box=$('spaceLock'); if(!box) return; const lock=L.checked && !L.ok;
  box.hidden=!lock; document.body.classList.toggle('space-locked', lock); box.classList.toggle('space-lock-phone', lock && L.phone);
  { const ln=$('spaceLockLink'); if(ln) ln.textContent= L.phone ? keyLink() : ''; }
  const w=$('spaceLockWhy'); if(w){ const k=L.busy ? 'checking' : L.why==='none' || L.why==='nokey' || L.why==='phone' ? '' : L.why; w.hidden=!k; w.textContent=k ? t('space.lic.why.'+(['offline','unknown','revoked','ended','busy','clock','hours','renew','server','checking','soon','released','form'].includes(k) ? k : 'server')) : ''; }
  const go=$('spaceLockGo'); if(go) go.disabled=L.busy;
  const m=$('spaceLicMark'); if(m){ const p=L.ok && L.p, K=p && kindOf(p.t), txt=!p ? '' : K && K.demo ? t('space.lic.demoMark') : p.n; m.hidden=!txt; m.textContent=txt||''; }
  { const b=$('spaceOpsBtn'); if(b) b.hidden=!(L.ok && L.p && kindOf(L.p.t) && kindOf(L.p.t).demo); } }   // SPACE-39: the visible settings button on a demo (test) key only
async function tryKey(){ const inp=$('spaceLockKey'), k=keyNorm(inp && inp.value); if(!k){ L.why='form'; render(); return; }
  if(k!==S.key){ S.key=k; S.ticket=''; S.runMin=0; save(); }
  if(phoneNow()){ phoneCard(); return; }   // SPACE-43
  if(!S.ticket){ await openPending(); return; }   // SPACE-42: a typed key waits for a real play too
  const why=await activate(true); setOk(!why, why); }
/* SPACE-42: the phone card's link (the key back in the address) and its copy button */
const keyLink=()=>{ try{ const u=new URL(location.href); u.search=''; u.hash=''; if(S.key) u.searchParams.set('k', S.key); return u.href; }catch(e){ return ''; } };
async function copyLink(){ const ok=$('spaceLockCopied'); let done=false;
  try{ await navigator.clipboard.writeText(keyLink()); done=true; }catch(e){
    try{ const r=document.createRange(), el=$('spaceLockLink'); r.selectNodeContents(el); const sel=window.getSelection(); sel.removeAllRanges(); sel.addRange(r); done=document.execCommand('copy'); }catch(e2){} }
  if(ok){ ok.hidden=false; ok.textContent=t(done ? 'space.lic.copied' : 'space.lic.copyHand'); } }
/* the stand's own clock: a minute of running counts towards the hours cap; the latest time seen guards against a clock put back; a ticket that
   ran out (or the server's «revoked») locks the stand at its next waiting moment — never in the middle of a play */
let waitingF=()=>document.body.classList.contains('space-waiting') || !!document.querySelector('#start.on'), playAt=0;   // nobody plays: waiting, or the start card
function tick(){ if(!L.ok) return; const now=Date.now();
  if(L.pend){ if(L.want){ if(now-L.want>LICENCE.actGraceMin*60e3 && !L.dropAt) L.dropAt='offline'; else if(!L.dropAt) pendActivate(); }   // SPACE-42: played, not yet taken: try again
    if(L.dropAt && waitingF()){ L.pend=false; L.p=null; setOk(false, L.dropAt); L.dropAt=''; } return; } S.seenMax=Math.max(S.seenMax, now); if(document.visibilityState!=='hidden') S.runMin+=LICENCE.tickMs/60000; save();
  const why=L.p ? ticketJudge(L.p, { now, dev:S.dev, seenMax:S.seenMax-1, runMin:S.runMin }) : 'none';
  if(why) L.dropAt=why;
  if(why==='renew' || why==='hours' || (!why && ticketStale(L.p, now))) activate(false).then(w=>{ if(!w){ L.dropAt=''; if(!L.ok) setOk(true, ''); }   // renewed (even after a lock)
    else if(w==='revoked' || w==='ended' || w==='unknown') L.dropAt=w; });
  if(L.dropAt && waitingF()){ L.p=null; setOk(false, L.dropAt); L.dropAt=''; } }
/* plays with a hand: their minutes go to the founder's list (pending ones wait for the next good call) */
export function licMode(mode, at=performance.now()){
  if(L.pend){ clearTimeout(actT); actT=0; if(mode==='play') actT=setTimeout(()=>{ actT=0; pendActivate(); }, actMs); }   // SPACE-42: a real play takes the seat
  if(mode==='play'){ playAt=at||1e-9; return; } if(!playAt || !L.ok) return;
  const min=(at-playAt)/60000; playAt=0; if(min<LICENCE.minPlayMin) return;
  S.pend={ n:((S.pend && S.pend.n)||0)+1, min:((S.pend && S.pend.min)||0)+min }; save();
  if(L.pend) return;   // not taken yet: the minutes wait for the first good call
  ask('play', { n:S.pend.n, min:Math.round(S.pend.min*10)/10 }).then(j=>{ if(j.ok){ L.sent++; S.pend=null; save(); } else L.failed++; }); }
/* the panel: what this stand holds; «Free this computer» lets the key go to another one; «Enter another key» forgets it here */
export function licInfo(){ const p=L.p; return { ok:L.ok, pend:L.pend, key:S.key||'', who:p ? p.n : '', kind:p ? p.t : '', end:p ? p.end : 0, exp:p ? p.exp : 0, dev:S.dev.slice(0, 6), why:L.why }; }
export async function licRelease(){ if(!S.key) return { ok:false, why:'nokey' }; const j=await ask('release', {});
  if(j.ok){ S.ticket=''; save(); L.p=null; setOk(false, 'released'); } return j; }
export function licForget(){ S.key=''; S.ticket=''; S.runMin=0; save(); L.p=null; L.pend=false; L.phone=false; L.want=0; clearTimeout(actT); setOk(false, 'none'); }
export function licWire({ waiting }={}){ if(waiting) waitingF=waiting;
  const go=$('spaceLockGo'), inp=$('spaceLockKey'); if(go) go.onclick=()=>tryKey();
  if(inp){ inp.value=S.key||''; inp.onkeydown=e=>{ if(e.key==='Enter'){ e.preventDefault(); tryKey(); } }; }
  { const c=$('spaceLockCopy'); if(c) c.onclick=()=>copyLink(); }
  onLangChange(render); render(); }
setInterval(tick, LICENCE.tickMs);
licWire();
start();
/* probe only */
export const licDbg=()=>({ ...L, p:L.p ? { ...L.p } : null, key:S.key, dev:S.dev, runMin:S.runMin, seenMax:S.seenMax, hasTicket:!!S.ticket, pend:S.pend||null, pending:L.pend });
export function licPostDbg(f){ post=f || POST0; }
export const licTickDbg=()=>tick();
export async function licRecheckDbg(){ L.checked=false; L.ok=false; L.pend=false; L.phone=false; L.want=0; clearTimeout(actT); L.dropAt=''; await start(); return licDbg(); }
export function licPhoneDbg(on){ phoneDbg= on==null ? null : !!on; }
export const licLinkDbg=()=>keyLink();
export function licActMsDbg(ms){ actMs= ms==null ? LICENCE.actPlayMs : ms; }
export function licStoreDbg(patch){ Object.assign(S, patch); save(); }
