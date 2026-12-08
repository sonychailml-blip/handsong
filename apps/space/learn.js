/* NIGHT-17 stage 3 — THE IN-PLAY LESSON (Light's LIGHT-30/31/32 lesson, Night's own copy: apps never import each other). After Begin a soft moonlit
   hand shows a movement once, then the hint stays on the person's OWN fingertips (the two to bring together glow in the room's tint, a dotted arc
   between them); the room and its sound play as always. Part 1: raise → pinch → fingers → height → the choice (Play / More); part 2: volume → depth
   (the reverb, the Depth bar) → effects (the index finger's echo) → the other two fingers → the buttons named. The law is learnlaw.js, the showing
   hand learnhand.js. Its own canvas over the room and one glass line where the coaching line sits; the controls stay hidden while it runs, but for the
   last step, which names Settings, Full screen and the clip button (the round buttons below carry their own names). It comes once, at the first Begin
   (never after a person has played: the coaching list already holds «pinch»), and from «How to play»; «?learn» asks for it, «?learn=2» from part 2.
   A ?probe page never starts it by itself (the runner's rows play with the controls). The coaching line is silent while it runs; what it taught counts
   as seen there. */
import { t, onLangChange } from '../../core/i18n.js';
import { canvas } from '../../core/vision.js';
import { handFn, handSide, mirrored, sx, sy } from '../../core/state.js';
import { FINGER_TIPS } from '../../core/config.js';
import { rectGrid, rectLayout } from '../../core/scales.js';
import { HANDS } from '../../core/gestures.js';
import { BUS } from '../../core/pure/bus.js';
import { coachSeen, COACH_KEY } from './pure/coach.js';
import { coachSeeAdd } from './coach.js';
import { sceneRoom } from './scene/host.js';
import { LEARN, learnNew, learnStep, standPlan } from './learnlaw.js';
import { drawGhost, spark, ease } from './learnhand.js';
import { handSides } from './handorder.js';   // SPACE-15

const $=id=>document.getElementById(id), dist=(a,b)=>Math.hypot(a.x-b.x, a.y-b.y), READ=BUS.reader();
const REDEMO=9000, GHOST_A=0.5;   // the movement is shown again when nothing sounds for a while; the silhouette's opacity
const KEY='handsong.nightLesson';
let stand=false, st=null, side='R', fxSide=null, last=0, demoT=0, fade=0, shownKey='', ctx=null, C=null, cT=-1e9, dirty=false, more=false, tap=false, want=false, auto=null, away=false, p2=false;
const query=()=>{ try{ return new URLSearchParams(location.search); }catch(e){ return new URLSearchParams(); } };
const asked=()=>query().get('learn');
const load=k=>{ try{ return localStorage.getItem(k); }catch(e){ return null; } };
const unseen=()=> load(KEY)!=='1' && !coachSeen(load(COACH_KEY)).includes('pinch');
export const learnWant=v=>{ want=!!v; };   // «How to play» (true), Begin (false)
export const learnDue=()=> want || asked()!=null || ((auto!=null ? auto : !query().has('probe')) && unseen());
export const learnOn=()=>!!st;
export const learnMenu=()=>!!st && st.step==='menu';   // the last step: the controls may show
/* SPACE-15: the showing hand's side — at a stand the hand that really plays (the first in view, left or right) and its other one;
   elsewhere the roles' sides */
function drawSide(fx){ if(!stand) return fx ? fxSide : side; const S=handSides(), p=S.play || (S.fx ? (S.fx==='L' ? 'R' : 'L') : 'R');
  return fx ? (S.fx || (p==='L' ? 'R' : 'L')) : p; }
export const learnStand=()=>!!st && stand;   // SPACE-6: a stand's lesson runs (for one player)
const plays=s=>handFn.ld[s]==='note' || handFn.ld[s]==='hold';
/* → true when it began (a hand that plays notes must exist: the right one first). SPACE-6: o.stand = a stand's lesson for one player (LEARN.stand; o.short: LEARN.standShort,
   no Skip, no choice, nothing remembered on this device) */
export function learnBegin(step, o={}){
  if(!plays('R') && !plays('L')) return false;
  side= plays('R') ? 'R' : 'L'; fxSide= handFn.ld.L==='fx' ? 'L' : handFn.ld.R==='fx' ? 'R' : null;
  stand= o.stand ? (o.short ? 'short' : true) : false; st=learnNew(step || (stand ? LEARN.stand[0] : asked()==='2' ? LEARN.more[0] : LEARN.steps[0]), stand); last=0; demoT=0; fade=1; shownKey=''; more=tap=false; C=null; p2=false;
  document.body.classList.add('night-learning'); $('nightLearn').hidden=false; text(); return true;
}
export function learnEnd(){
  if(st && !stand){ try{ localStorage.setItem(KEY,'1'); }catch(e){}
    coachSeeAdd(['raise','pinch','fingers', ...(p2 ? ['depth','fx'] : [])]); }
  st=null; stand=false; want=false; document.body.classList.remove('night-learning','night-learn-menu','night-learn-depth','night-learn-echo','night-learn-fxmore');
  $('nightLearn').hidden=true; $('nightLearnTags').replaceChildren(); wipe();
}

/* how many fingers have a note here, and the band of a sounding finger */
const fingersHere=()=> rectGrid() ? Math.min(4, rectLayout().k) : 4;
const bandOf=n=> rectGrid() ? (n.slot>=0 ? Math.floor(n.slot/rectLayout().k) : null) : n.deg;
/* the person's hands as the law reads them (screen coordinates); p / q — a point of the playing / the effects hand. The bus's view gives the
   roles, the play point and the depth; the core's hand state its landmarks and its sounding fingers. fx = the shell's effect values */
function look(fxv){
  const W=canvas.width, H=canvas.height, hv=READ.get('handsView'), V=(Array.isArray(hv) ? hv : []).filter(v=>HANDS[v.key] && HANDS[v.key].lm), at=k=>{ const lm=HANDS[k].lm; return i=>({ x:sx(lm[i].x,W), y:sy(lm[i].y,H) }); };
  const h=V.find(v=>v.play && handSide(v.key)===side), f=fxSide ? V.find(v=>!v.play && handSide(v.key)===fxSide) : null, r={ h:null, hand:null, f, q:f ? at(f.key) : null, fx:null, other:false, any:V.length>0 };
  if(f){ const amts={}; if(f.pinch && f.finger>=0 && f.finger<3 && fxv) amts[f.finger]=[fxv.echo, fxv.tone, fxv.wave][f.finger]; r.fx={ amts, size:dist(r.q(0),r.q(9))/H }; }
  if(!h){ r.other=V.some(v=>handSide(v.key)!==side); return r; }
  const S=HANDS[h.key], p=at(h.key), tips=[4,8,12,16,20].map(p);
  let notes= S.pinch ? S.fing||{} : {}; if(S.pinch && !Object.keys(notes).length && S.deg>=0) notes={ [S.oct]:{ deg:S.deg, slot:S.slot } };   // one voice: the pinched finger
  const fingers=Object.keys(notes).map(Number), on=fingers.length>0;
  return { ...r, h, p, hand:{ size:dist(p(0),p(9))/H, whole:tips.every(a=>a.x>-.03*W && a.x<1.03*W && a.y>-.03*H && a.y<1.03*H), note:on, fingers,
    bands:Object.values(notes).map(bandOf).filter(b=>b!=null), vol:on ? Math.max(0, Math.min(1, h.x/W)) : null, depth:on ? h.d : null } };   // Night's volume follows the play point across the screen (right = louder, either hand)
}
const target=()=>{ if(st.step==='pinch') return 0; if(st.step==='fingers') for(let f=0;f<fingersHere();f++) if(!st.got.includes(f)) return f; return -1; };
const isFx=()=>st.step==='effects' || st.step==='fxmore';
const menuShown=()=>st.step==='menu' && st.shown>0;

/* ── the glass line: the words, the steps ── */
const marks=(n, cls)=>Array.from({ length:n }, (_,i)=>{ const e=document.createElement('i'); e.className=cls(i); return e; });
function text(){
  if(!st) return;
  const tg=target(), ok=st.ok>0, part2=LEARN.more.includes(st.step), full=Math.floor(st.prog*4+1e-9), key=[st.step, st.help, ok, tg, st.got.length, full, menuShown(), sceneRoom()].join();
  if(key===shownKey) return; shownKey=key;
  const T=x=>t('night.learn.'+x).replace(/ —/g, ' —');   // a dash never starts a line
  let a, b;
  if(st.step==='done'){ a=T('done'); b= stand ? '' : T('done.b'); }
  else if(ok){ a=T('ok'); b=''; }
  else if(st.help==='fxhand'){ a= stand ? t('space.learn.raiseOther') : T(fxSide==='L' ? 'raiseL' : 'raiseR'); b=T('raise.b'); }   // SPACE-15: a stand names no side
  else if(st.help){ a=T('h.'+st.help); b=T('h.'+st.help+'.b'); }
  else if(st.step==='raise'){ a= stand ? t('space.learn.raise') : T(side==='R' ? 'raiseR' : 'raiseL'); b=T('raise.b'); }
  else if(st.step==='fingers'){ a=T('fingers'); b=T('f'+Math.max(0,tg)); }
  else if(st.step==='depth'){ a=T('depth'); b= sceneRoom()==='room.rain' ? t('night.rain.coach.depth') : T('depth.b'); }   // RAIN-R1: the rain's own words
  else if(st.step==='effects'){ a= stand ? t('space.learn.effects') : T(fxSide==='L' ? 'effectsL' : 'effectsR'); b=T('effects.b'); }
  else if(menuShown()){ a=T('menu2'); b=T('menu2.b'); }
  else{ a=T(st.step); b=T(st.step+'.b'); }
  $('nightLearnSay').classList.toggle('ok', ok || st.step==='done');
  $('nightLearnA').textContent=a; $('nightLearnB').textContent=b; $('nightLearnB').hidden=!b;
  const P=(stand ? standPlan(st) : part2 ? LEARN.more : LEARN.steps).filter(s=>fxSide || (s!=='effects' && s!=='fxmore')), at= st.step==='done' ? P.length : P.indexOf(st.step);
  $('nightLearnDots').replaceChildren(...marks(P.length, i=>i<at ? 'on' : i===at ? 'now' : ''));
  $('nightLearnDots').hidden= menuShown() || st.step==='done';
  $('nightLearnSkip').hidden= stand || st.step==='done' || menuShown();
  $('nightLearnBtns').hidden= stand || st.step!=='done';
  $('nightLearn').classList.toggle('mid', menuShown());
  const B=document.body.classList; B.toggle('night-learn-menu', menuShown()); B.toggle('night-learn-depth', st.step==='depth' && !ok); B.toggle('night-learn-echo', st.step==='effects' && !ok); B.toggle('night-learn-fxmore', st.step==='fxmore' && !ok);
  tags();
}

/* ── the showing hand: one movement per step (fingers' bends, shifts in picture parts, a size, opacity); null when it is over ── */
const seg=(v,a,b)=>ease((v-a)/(b-a));
function demo(step, ms, k){
  const amt=[0,0,0,0], inOut=d=>seg(ms,0,350)*(1-seg(ms,d-450,d)), at=(d,o)=> ms>d ? null : { amt, dx:0, dy:0, k:1, alpha:inOut(d), ...o };
  if(step==='raise'){ const d=2600, u=ms%d; return { amt, dx:0, dy:0.34*(1-seg(u,100,1300)), k:1, alpha:seg(u,0,300)*(1-seg(u,d-400,d)) }; }
  if(step==='pinch'){ amt[0]=seg(ms,700,1050)*(1-seg(ms,1600,1900))+seg(ms,2150,2450); return at(3600); }
  if(step==='fingers'){ for(let f=0;f<k;f++){ const a=550+f*800; amt[f]=seg(ms,a,a+230)*(1-seg(ms,a+560,a+760)); } return at(1000+k*800); }
  if(step==='height'){ amt[0]=1; return at(4200, { dy:-0.2*seg(ms,500,1500)+0.3*seg(ms,1700,2800)-0.1*seg(ms,3000,3800) }); }
  if(step==='volume'){ amt[0]=1; return at(4200, { dx:0.26*seg(ms,500,1600)-0.52*seg(ms,1900,3400) }); }
  if(step==='depth'){ amt[0]=1; return at(4400, { k:1.3-0.65*seg(ms,600,1900)+0.65*seg(ms,2500,3700) }); }
  if(step==='effects'){ amt[0]=seg(ms,600,900); return at(3800, { dy:0.1-0.28*seg(ms,1100,2300) }); }
  if(step==='fxmore'){ let dy=0.08; for(let f=1;f<3;f++){ const a=450+(f-1)*1350; amt[f]=seg(ms,a,a+230)*(1-seg(ms,a+1050,a+1250)); dy-=0.16*seg(ms,a+250,a+850)*(1-seg(ms,a+1000,a+1350)); } return at(3400, { dy }); }
  if(step==='menu'){ const d=2600, u=ms%d; return { amt, dx:0, dy:0.45*seg(u,700,1900), k:1, alpha:seg(u,0,300)*(1-seg(u,1500,2000)) }; }
  return null;
}
/* the room's tint changes with the room: read again at most once a second */
function colours(now){ if(C && now-cT<1000) return C; cT=now; const s=getComputedStyle(document.documentElement), v=n=>s.getPropertyValue(n).trim();
  return C={ ghost:v('--night-cv-ghost'), acc:v('--space-hand') }; }   // SPACE-18: the look's light (the room's under «Room»)
function wipe(){ if(ctx && dirty){ ctx.setTransform(1,0,0,1,0,0); ctx.clearRect(0,0,ctx.canvas.width,ctx.canvas.height); dirty=false; } }

/* once per screen frame from the shell's tick: x = { paused (Settings, a card, sleep, the calibration…: the lesson waits, unseen), fx (the effect values) } */
export function learnFrame(now, x={}){
  if(!st) return;
  if(x.paused){ if(!away){ away=true; $('nightLearn').classList.add('away'); wipe(); } last=0; return; }
  if(away){ away=false; $('nightLearn').classList.remove('away'); }
  const dt= last ? Math.max(0, Math.min(250, now-last)) : 0; last=now;
  const L=look(x.fx), was=st.step, got=st.got.length+st.prog;
  st=learnStep(st, { dt, hand:L.hand, other:L.other, k:fingersHere(), fx:L.fx, nofx:!fxSide, any:L.any, ctl:$('nightShell').classList.contains('show'), more, tap }); more=tap=false;
  if(LEARN.more.includes(st.step)) p2=true;
  if(st.step==='end'){ learnEnd(); return; }
  if(st.step!==was){ demoT=0; fade=1; } else demoT+=dt;
  if(st.step===was && st.got.length+st.prog>Math.max(got, st.step==='height' ? 1 : LEARN.more.includes(st.step) ? .15 : 0)) fade=Math.min(fade, .99);   // the person does it: the showing hand melts
  if(fade<1) fade=Math.max(0, fade-dt/300);
  if(st.step!=='raise' && st.step!=='menu' && !st.ok && st.quiet>=REDEMO && demoT>=REDEMO){ demoT=0; fade=1; }
  text(); draw(L, now);
}
function draw(L, now){
  const cv=$('nightLearnCv'), W=canvas.width, H=canvas.height, k=Math.min(2, window.devicePixelRatio||1), w=Math.round(W*k), hh=Math.round(H*k);
  if(!ctx) ctx=cv.getContext('2d');
  if(cv.width!==w || cv.height!==hh){ cv.width=w; cv.height=hh; dirty=false; }
  wipe();
  if(st.step==='done' || st.ok>0) return;
  ctx.setTransform(k,0,0,k,0,0);
  const c=colours(now); if(menuShown()){ lines(c); return; }
  const tg=target(), fxs=isFx(), D= fade>0 && !(st.step==='menu' && !L.h && !L.f) ? demo(st.step, demoT, fingersHere()) : null, al= D ? D.alpha*fade : 0;
  if(al>0.01){ dirty=true;
    const who=fxs ? drawSide(true) : drawSide(false), s= mirrored() ? who : who==='R' ? 'L' : 'R', right= s==='R', unit=Math.min(W*.21, H*.155)*D.k, off= right ? -unit*.4 : unit*.4;   // a hand's middle is beside its pinch point
    /* raise, effects: where the hand should come; volume: across the middle; else in the half the person's hand is not in */
    const mid= (st.step==='menu' || fxs) && L.h && (L.f || st.step==='menu') ? W/2 : st.step==='raise' || st.step==='menu' || (fxs && !L.f) ? W*(right ? .7 : .3) : st.step==='volume' ? W/2 : fxs ? W*(L.q(9).x>W/2 ? .34 : .66) : L.h ? W*(L.p(9).x>W/2 ? .34 : .66) : W/2;
    drawGhost(ctx, { side:s, x:mid+off+D.dx*W, y:H*(.46+D.dy), unit, amt:D.amt }, k, al*GHOST_A, c.ghost, c.acc, c.acc); }
  /* the hint on the person's own hand, as the showing hand goes */
  const size= fxs ? (L.fx ? L.fx.size : 0) : L.hand ? L.hand.size : 0, on= !size || st.step==='raise' || st.step==='menu' || size>LEARN.near*1.2 ? 0 : 1-al; if(on<.05) return;
  const pulse=.5+.5*Math.sin(now/260), P= fxs ? L.q : L.p, q9=P(9), u=size*H, col=c.acc;
  ctx.save(); ctx.strokeStyle=col; ctx.lineCap=ctx.lineJoin='round';
  const pair=f=>{ dirty=true;
    const a=P(4), b=P(FINGER_TIPS[f]), m={ x:(a.x+b.x)/2, y:(a.y+b.y)/2 }, d=dist(a,b);
    for(const q of [a,b]){ spark(ctx, q.x, q.y, 20+5*pulse, on, col); ctx.globalAlpha=.9*on; ctx.lineWidth=2.5; ctx.beginPath(); ctx.arc(q.x, q.y, 13+3*pulse, 0, Math.PI*2); ctx.stroke(); }
    if(d>40){ const bend=Math.sign((m.x-q9.x)||-1)*Math.min(34, d*.35); ctx.globalAlpha=.9*on; ctx.lineWidth=3.5; ctx.setLineDash([1,9]); ctx.lineDashOffset=-now/60; ctx.beginPath(); ctx.moveTo(b.x,b.y); ctx.quadraticCurveTo(m.x+bend, m.y, a.x, a.y); ctx.stroke(); ctx.setLineDash([]); } };
  /* three running chevrons from (x, y) outward: dir = [dx, dy] */
  const chev=(x, y, [ex,ey])=>{ dirty=true; ctx.lineWidth=4; for(let i=0;i<3;i++){ const ph=(((now/900-i/3)%1)+1)%1, X=x+ex*i*15, Y=y+ey*i*15; ctx.globalAlpha=on*(.25+.65*(1-Math.abs(ph*2-1))); ctx.beginPath(); ctx.moveTo(X-7*ex-9*ey, Y-7*ey-9*ex); ctx.lineTo(X,Y); ctx.lineTo(X-7*ex+9*ey, Y-7*ey+9*ex); ctx.stroke(); } };
  const beside=Math.max(24, Math.min(W-24, q9.x+(q9.x>W/2 ? -1 : 1)*u*1.35));   // toward the middle (the bars stand at the edges)
  if(tg>=0){ if(!L.hand.fingers.includes(tg)) pair(tg); }
  else if(st.step==='height'){ chev(beside, q9.y-u*.5, [0,-1]); chev(beside, q9.y+u*.5, [0,1]); }
  else if(st.step==='volume'){ if(!L.hand.note) pair(0); else for(const e of [-1,1]) chev(Math.max(50, Math.min(W-50, q9.x+e*u*1.25)), q9.y+u*1.1, [e,0]); }
  else if(st.step==='depth'){ if(!L.hand.note) pair(0); else{ dirty=true; ctx.lineWidth=3; for(let i=0;i<3;i++){ const ph=((now/1500+i/3)%1); ctx.globalAlpha=on*.7*Math.sin(ph*Math.PI); ctx.beginPath(); ctx.arc(q9.x, q9.y, u*(.5+1.1*ph), 0, Math.PI*2); ctx.stroke(); } } }
  else if(fxs){ const down=Object.keys(L.fx.amts).map(Number), mine= st.step==='effects' ? down.includes(0) : down.some(f=>f>0);
    if(!mine) pair(st.step==='effects' ? 0 : 1);
    else{ chev(beside, q9.y-u*.4, [0,-1]); if(st.step==='fxmore') chev(beside, q9.y+u*.4, [0,1]); } }
  ctx.restore();
}

/* ── the last step: Settings, Full screen and the clip button named (glass tags, a line from each to its button, the button's own title); the round buttons have their own names ── */
const TAGS=[['nightInfoBtn','night.settings',1],['nightFsBtn','night.fs.enter',0],['nightRecBtn','night.clip.rec',0]];
const box=id=>{ const e=$(id); if(!e || e.hidden) return null; const b=e.getBoundingClientRect(); return b.width>4 && getComputedStyle(e).display!=='none' ? b : null; };
let placed=[];   // [{ x, y (the tag's middle), bx, by (the button's edge) }]
function tags(){
  const T=$('nightLearnTags'); placed=[]; T.replaceChildren();
  if(!st || !menuShown()) return;
  const W=innerWidth, H=innerHeight, E=8;
  for(const [id,key,lvl] of TAGS){ const r=box(id); if(!r) continue;
    const cx=r.left+r.width/2, top=r.top<H/2, y= top ? r.bottom+44+lvl*42 : r.top-34-lvl*36;
    const e=document.createElement('span'); e.className='night-learn-tag night-glass'; e.textContent=(id==='nightFsBtn' && $(id).title) || t(key);   // the full-screen button's title says in or out
    T.appendChild(e); const w2=e.offsetWidth/2, x=Math.max(w2+E, Math.min(W-w2-E, cx)); e.style.left=x+'px'; e.style.top=y+'px';   // a long name stays on the screen
    placed.push({ x, y:y+(top ? -14 : 14), bx:cx, by: top ? r.bottom+4 : r.top-4 }); }
}
function lines(c){
  dirty=true; ctx.save(); ctx.strokeStyle=c.acc; ctx.lineWidth=1.6; ctx.lineCap='round'; ctx.globalAlpha=.8*ease(st.shown/500);
  for(const p of placed){ ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.bx, p.by); ctx.stroke(); }
  ctx.restore();
}
export function learnWire(){
  $('nightLearnSkip').onclick=learnEnd;
  $('nightLearnMore').onclick=()=>{ more=true; }; $('nightLearnPlay').onclick=learnEnd;
  document.addEventListener('pointerdown', ()=>{ if(st && menuShown()) tap=true; }, true);
  document.addEventListener('keydown', e=>{ if(e.key==='Escape' && learnOn()) learnEnd(); });
  addEventListener('resize', ()=>{ shownKey=''; if(st) text(); });
  onLangChange(()=>{ shownKey=''; text(); });
}
/* probe only: the state and the line's words; the automatic first start as a player's page has it (true / false; null = by the address) */
export const learnDbg=()=>({ on:learnOn(), st:st && { ...st }, a:$('nightLearnA').textContent, b:$('nightLearnB').textContent, painted:dirty, away, tags:[...$('nightLearnTags').children].map(e=>e.textContent) });
export const learnAutoDbg=v=>{ auto= v==null ? null : !!v; return learnDue(); };
