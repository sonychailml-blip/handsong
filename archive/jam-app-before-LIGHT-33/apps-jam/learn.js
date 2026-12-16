/* LIGHT-30/31 — THE IN-PLAY LESSON (the founder, 2026-12-02: the cards before the first sound teach little; teach over the live screen instead).
   After Play a soft light hand shows a movement once, then the hint stays on the person's OWN fingers (the two to bring together glow, a dotted arc
   between them); notes sound as always; the law is learnlaw.js, the showing hand learnhand.js. Its own canvas over the picture (the clip and the
   LIGHT-14 drawing law never see it) and one line of text; the buttons stay hidden while it runs, but for the last step, which names them. LIGHT-32:
   it comes once, at the first start (the old cards' mark is kept: whoever saw them is not taught again), and from «How to play»; «?learn» asks for it,
   «?learn=2» from part 2. JAM-8: Part 3, playing with music (learnlaw.js) — once, the first time Jam listens (jam.js asks), and from the Listen
   sheet; what is heard comes from jam.js (`learnJamSet`: no import of it here), its texts are Jam's own (`jam.learn.*`), its mark its own. */
import { t, onLangChange } from '../../core/i18n.js';
import { canvas } from '../../core/vision.js';
import { handFn, handSide, mirrored, sx, sy } from '../../core/state.js';
import { FINGER_TIPS } from '../../core/config.js';
import { rectGrid, rectLayout } from '../../core/scales.js';
import { LEARN, learnNew, learnStep } from './learnlaw.js';
import { drawGhost, spark, ease } from './learnhand.js';

const $=id=>document.getElementById(id), dist=(a,b)=>Math.hypot(a.x-b.x, a.y-b.y);
const REDEMO=9000, GHOST_A=0.62;   // the movement is shown again when nothing sounds for a while; the silhouette's opacity
let st=null, side='R', fxSide=null, last=0, demoT=0, fade=0, shownKey='', ctx=null, C=null, dirty=false, more=false, tap=false;
const asked=()=>{ try{ return new URLSearchParams(location.search).get('learn'); }catch(e){ return null; } };
const SEEN='handsong.lightCards', JSEEN='handsong.jamLearn';   // the old cards' name on purpose; JAM-8: Part 3's own mark
let key=SEEN, jkey=JSEEN, want=false, jamLook=()=>null;
const jamPart=()=>!!st && (LEARN.jam.includes(st.step) || st.step==='jend');
export const learnJamSet=f=>{ jamLook= typeof f==='function' ? f : ()=>null; };   // jam.js: what is heard now, for Part 3
export const learnJamDue=()=>{ try{ return localStorage.getItem(jkey)!=='1'; }catch(e){ return false; } };
export const learnWant=v=>{ want=!!v; };   // «How to play» (true), Play (false)
const unseen=()=>{ try{ return localStorage.getItem(key)!=='1'; }catch(e){ return true; } };
export const learnDue=()=> want || asked()!=null || unseen();
export const learnOn=()=>!!st;
const plays=s=>handFn.ld[s]==='note' || handFn.ld[s]==='hold';
/* → true when it began (a hand that plays notes must exist: the right one first) */
export function learnBegin(step){
  if(!plays('R') && !plays('L')) return false;
  side= plays('R') ? 'R' : 'L'; fxSide= handFn.ld.L==='fx' ? 'L' : handFn.ld.R==='fx' ? 'R' : null;
  st=learnNew(step || (asked()==='2' ? LEARN.more[0] : LEARN.steps[0])); last=0; demoT=0; fade=1; shownKey=''; more=tap=false;
  document.body.classList.add('light-learning'); $('lightLearn').hidden=false; text(); return true;
}
export function learnEnd(){ if(st){ try{ localStorage.setItem(jamPart() ? jkey : key,'1'); }catch(e){} } st=null; want=false; document.body.classList.remove('light-learning','light-learn-menu'); $('lightLearn').hidden=true; wipe(); }

/* how many fingers have a note here, and the band of a sounding finger */
const fingersHere=()=> rectGrid() ? Math.min(4, rectLayout().k) : 4;
const bandOf=n=> rectGrid() ? (n.slot>=0 ? Math.floor(n.slot/rectLayout().k) : null) : n.deg;
/* the person's hands as the law reads them (screen coordinates: what the person sees); p / q — a point of the playing / the effects hand */
function look(hands){
  const W=canvas.width, H=canvas.height, at=g=>i=>({ x:sx(g.lm[i].x,W), y:sy(g.lm[i].y,H) });
  const h=hands.find(g=>g.play && g.lm && handSide(g.key)===side), f=fxSide ? hands.find(g=>!g.play && g.lm && handSide(g.key)===fxSide) : null, r={ h:null, hand:null, f, q:f ? at(f) : null, fx:null, other:false };
  if(f){ const amts={}; if(f.pinch){ if(f.amts && f.fxf) f.fxf.forEach((n,i)=>{ amts[n]=f.amts[i]; }); else if(f.finger>=0) amts[f.finger]=f.amt; } r.fx={ amts, size:dist(r.q(0),r.q(9))/H }; }
  if(!h){ r.other=hands.some(g=>g.lm && handSide(g.key)!==side); return r; }
  const p=at(h), tips=[4,8,12,16,20].map(p), notes= h.pinch ? h.fing||{} : {}, fingers=Object.keys(notes).map(Number);
  return { ...r, h, p, hand:{ size:dist(p(0),p(9))/H, whole:tips.every(a=>a.x>-.03*W && a.x<1.03*W && a.y>-.03*H && a.y<1.03*H), note:fingers.length>0, fingers,
    bands:Object.values(notes).map(bandOf).filter(b=>b!=null), vol:h.pinch ? h.vol : null, rev:h.pinch ? h.rev : null } };
}
const target=()=>{ if(st.step==='pinch') return 0; if(st.step==='fingers') for(let f=0;f<fingersHere();f++) if(!st.got.includes(f)) return f; return -1; };
const isFx=()=>st.step==='effects' || st.step==='fxmore';
const menuShown=()=>st.step==='menu' && st.shown>0;

/* ── the text line, the steps, the count ── */
const marks=(n, cls)=>Array.from({ length:n }, (_,i)=>{ const e=document.createElement('i'); e.className=cls(i); return e; });
const PROG=4;   // part 2's count: how far the value was moved, in quarters
function text(){
  if(!st) return;
  const tg=target(), ok=st.ok>0, part2=LEARN.more.includes(st.step), n= st.step==='fingers' ? fingersHere() : st.step==='height' ? LEARN.bands : part2 && st.step!=='menu' ? PROG : 0;
  const full= part2 ? Math.floor(st.prog*PROG+1e-9) : st.got.length, key=[st.step, st.help, ok, tg, full, n, menuShown()].join();
  if(key===shownKey) return; shownKey=key;
  const T=x=>t('light.learn.'+x).replace(/ —/g, '\u00a0—');   // a dash never starts a line
  if(jamPart()) return jamText(ok, T);
  let a, b;
  if(st.step==='done'){ a=T('done'); b=T('done.b'); }
  else if(ok){ a=T('ok'); b=''; }
  else if(st.help==='fxhand'){ a=T(fxSide==='L' ? 'raiseL' : 'raiseR'); b=T('raise.b'); }
  else if(st.help){ a=T('h.'+st.help); b=T('h.'+st.help+'.b'); }
  else if(st.step==='raise'){ a=T(side==='R' ? 'raiseR' : 'raiseL'); b=T('raise.b'); }
  else if(st.step==='fingers'){ a=T('fingers'); b=T('f'+Math.max(0,tg)); }
  else if(st.step==='volume'){ a=T(side==='R' ? 'volumeR' : 'volumeL'); b=T('volume.b'); }
  else if(st.step==='effects'){ a=T(fxSide==='L' ? 'effectsL' : 'effectsR'); b=T('effects.b'); }
  else if(menuShown()){ a=T('menu2'); b=T('menu2.b'); }
  else{ a=T(st.step); b=T(st.step+'.b'); }
  $('lightLearnSay').classList.toggle('ok', ok || st.step==='done');
  $('lightLearnA').textContent=a; $('lightLearnB').textContent=b; $('lightLearnB').hidden=!b;
  $('lightLearnPips').hidden=!n; $('lightLearnPips').replaceChildren(...marks(n, i=>i<full ? 'on' : ''));
  const P=(part2 ? LEARN.more : LEARN.steps).filter(s=>fxSide || (s!=='effects' && s!=='fxmore')), at= st.step==='done' ? P.length : P.indexOf(st.step);
  $('lightLearnDots').replaceChildren(...marks(P.length, i=>i<at ? 'on' : i===at ? 'now' : ''));
  $('lightLearnDots').hidden=menuShown();
  $('lightLearnSkip').hidden= st.step==='done' || menuShown();
  $('lightLearnBtns').hidden= st.step!=='done';
  $('lightLearn').classList.toggle('mid', menuShown());
  document.body.classList.toggle('light-learn-menu', menuShown());
}

/* JAM-8: Part 3's line, count and steps (its own texts; the shared «yes» and «no hand») */
function jamText(ok, T){
  const J=jamLook()||{}, T3=x=>t('jam.learn.'+x).replace(/ —/g, '\u00a0—'), step=st.step, n= step==='jfollow' ? LEARN.jamNeed.chords : step==='jglow' || step==='jdim' ? PROG : 0;
  const full= step==='jfollow' ? st.got.length : Math.floor(st.prog*PROG+1e-9), k=[step, st.help, ok, full, J.level].join();
  if(k===shownKey) return; shownKey=k;
  let a, b;
  if(step==='jend'){ a=T3('jend'); b=T3('jend.b'); }
  else if(ok){ a=T('ok'); b=''; }
  else if(st.help==='nohand'){ a=T('h.nohand'); b=T('h.nohand.b'); }
  else if(st.help==='jquiet'){ a=T3('quiet'); b=T3('quiet.b'); }
  else{ a=T3(step); b=T3(step==='jdim' ? 'jdim.b.'+(J.level||'resolve') : step+'.b'); }
  $('lightLearnSay').classList.toggle('ok', ok || step==='jend');
  $('lightLearnA').textContent=a; $('lightLearnB').textContent=b; $('lightLearnB').hidden=!b;
  $('lightLearnPips').hidden=!n; $('lightLearnPips').replaceChildren(...marks(n, i=>i<full ? 'on' : ''));
  const P=LEARN.jam.filter(s=>s!=='jdim' || !J.nodim), at= step==='jend' ? P.length : P.indexOf(step);
  $('lightLearnDots').replaceChildren(...marks(P.length, i=>i<at ? 'on' : i===at ? 'now' : '')); $('lightLearnDots').hidden=false;
  $('lightLearnSkip').hidden= step==='jend'; $('lightLearnBtns').hidden=true; $('lightLearn').classList.remove('mid'); document.body.classList.remove('light-learn-menu');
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
  if(step==='reverb'){ amt[0]=1; return at(4400, { k:1.3-0.65*seg(ms,600,1900)+0.65*seg(ms,2500,3700) }); }
  if(step==='effects'){ amt[0]=seg(ms,600,900); return at(3800, { dy:0.1-0.28*seg(ms,1100,2300) }); }
  if(step==='fxmore'){ let dy=0.08; for(let f=1;f<4;f++){ const a=450+(f-1)*1350; amt[f]=seg(ms,a,a+230)*(1-seg(ms,a+1050,a+1250)); dy-=0.16*seg(ms,a+250,a+850)*(1-seg(ms,a+1000,a+1350)); } return at(4700, { dy }); }
  if(step==='menu'){ const d=2600, u=ms%d; return { amt, dx:0, dy:0.45*seg(u,700,1900), k:1, alpha:seg(u,0,300)*(1-seg(u,1500,2000)) }; }
  return null;
}
function colours(){ if(C) return C; const s=getComputedStyle(document.documentElement), v=n=>s.getPropertyValue(n).trim();
  return C={ ghost:v('--light-cv-ghost'), acc:v('--light-acc'), ink:v('--light-ink'), bg:v('--light-learn-bg'), font:v('--light-font'), fx:['--light-fx1','--light-fx2','--light-fx3','--light-fx4'].map(v) }; }
function wipe(){ if(ctx && dirty){ ctx.setTransform(1,0,0,1,0,0); ctx.clearRect(0,0,ctx.canvas.width,ctx.canvas.height); dirty=false; } }

function frame(now, hands){
  if(!st) return;
  const dt= last ? Math.max(0, Math.min(250, now-last)) : 0; last=now;
  const L=look(hands), was=st.step, got=st.got.length+st.prog;
  st=learnStep(st, { dt, hand:L.hand, other:L.other, k:fingersHere(), fx:L.fx, nofx:!fxSide, any:hands.some(h=>h.lm), ctl:$('lightCtl').classList.contains('on'), more, tap, jam:jamLook() }); more=tap=false;
  if(st.step==='end'){ learnEnd(); return; }
  if(st.step!==was){ demoT=0; fade=1; } else demoT+=dt;
  if(st.step===was && st.got.length+st.prog>Math.max(got, st.step==='height' ? 1 : LEARN.more.includes(st.step) ? .15 : 0)) fade=Math.min(fade, .99);   // the person does it: the showing hand melts
  if(fade<1) fade=Math.max(0, fade-dt/300);
  if(st.step!=='raise' && st.step!=='menu' && !st.ok && st.quiet>=REDEMO && demoT>=REDEMO){ demoT=0; fade=1; }
  text(); draw(L, now);
}
function draw(L, now){
  const cv=$('lightLearnCv'), W=canvas.width, H=canvas.height, k=Math.min(2, window.devicePixelRatio||1), w=Math.round(W*k), hh=Math.round(H*k);
  if(!ctx) ctx=cv.getContext('2d');
  if(cv.width!==w || cv.height!==hh){ cv.width=w; cv.height=hh; dirty=false; }
  wipe();
  if(st.step==='done' || st.ok>0) return;
  ctx.setTransform(k,0,0,k,0,0);
  const c=colours(); if(menuShown()){ names(c, W, H); return; }
  const tg=target(), fxs=isFx(), D= fade>0 && !(st.step==='menu' && !L.h && !L.f) ? demo(st.step, demoT, fingersHere()) : null, al= D ? D.alpha*fade : 0;
  if(al>0.01){ dirty=true;
    const who=fxs ? fxSide : side, s= mirrored() ? who : who==='R' ? 'L' : 'R', right= s==='R', unit=Math.min(W*.21, H*.155)*D.k, off= right ? -unit*.4 : unit*.4;   // a hand's middle is beside its pinch point
    /* raise, effects: where the hand should come; volume: across the middle; else in the half the person's hand is not in */
    const mid= (st.step==='menu' || fxs) && L.h && (L.f || st.step==='menu') ? W/2 : st.step==='raise' || st.step==='menu' || (fxs && !L.f) ? W*(right ? .7 : .3) : st.step==='volume' ? W/2 : fxs ? W*(L.q(9).x>W/2 ? .34 : .66) : L.h ? W*(L.p(9).x>W/2 ? .34 : .66) : W/2;
    const f=D.amt.indexOf(Math.max(...D.amt));
    drawGhost(ctx, { side:s, x:mid+off+D.dx*W, y:H*(.46+D.dy), unit, amt:D.amt }, k, al*GHOST_A, c.ghost, fxs ? c.fx[f] : c.acc); }
  /* the hint on the person's own hand, as the showing hand goes */
  const size= fxs ? (L.fx ? L.fx.size : 0) : L.hand ? L.hand.size : 0, on= !size || st.step==='raise' || st.step==='menu' || size>LEARN.near*1.2 ? 0 : 1-al; if(on<.05) return;
  const pulse=.5+.5*Math.sin(now/260), P= fxs ? L.q : L.p, q9=P(9), u=size*H;
  ctx.save(); ctx.strokeStyle=c.acc; ctx.lineCap=ctx.lineJoin='round';
  const pair=(f, col)=>{ dirty=true; ctx.strokeStyle=col;
    const a=P(4), b=P(FINGER_TIPS[f]), m={ x:(a.x+b.x)/2, y:(a.y+b.y)/2 }, d=dist(a,b);
    for(const q of [a,b]){ spark(ctx, q.x, q.y, 20+5*pulse, on, col); ctx.globalAlpha=.9*on; ctx.lineWidth=2.5; ctx.beginPath(); ctx.arc(q.x, q.y, 13+3*pulse, 0, Math.PI*2); ctx.stroke(); }
    if(d>40){ const bend=Math.sign((m.x-q9.x)||-1)*Math.min(34, d*.35); ctx.globalAlpha=.9*on; ctx.lineWidth=3.5; ctx.setLineDash([1,9]); ctx.lineDashOffset=-now/60; ctx.beginPath(); ctx.moveTo(b.x,b.y); ctx.quadraticCurveTo(m.x+bend, m.y, a.x, a.y); ctx.stroke(); ctx.setLineDash([]); } };
  /* three running chevrons from (x, y) outward: dir = [dx, dy] */
  const chev=(x, y, [ex,ey], col)=>{ dirty=true; ctx.strokeStyle=col; ctx.lineWidth=4; for(let i=0;i<3;i++){ const ph=(((now/900-i/3)%1)+1)%1, X=x+ex*i*15, Y=y+ey*i*15; ctx.globalAlpha=on*(.25+.65*(1-Math.abs(ph*2-1))); ctx.beginPath(); ctx.moveTo(X-7*ex-9*ey, Y-7*ey-9*ex); ctx.lineTo(X,Y); ctx.lineTo(X-7*ex+9*ey, Y-7*ey+9*ex); ctx.stroke(); } };
  const beside=Math.max(24, Math.min(W-24, q9.x+(q9.x>W/2 ? -1 : 1)*u*1.35));   // toward the middle (the bars stand at the edges)
  if(tg>=0){ if(!L.hand.fingers.includes(tg)) pair(tg, c.acc); }
  else if(st.step==='height'){ chev(beside, q9.y-u*.5, [0,-1], c.acc); chev(beside, q9.y+u*.5, [0,1], c.acc); }
  else if(st.step==='volume'){ if(!L.hand.note) pair(0, c.acc); else for(const e of [-1,1]) chev(Math.max(50, Math.min(W-50, q9.x+e*u*1.25)), q9.y+u*1.1, [e,0], c.acc); }
  else if(st.step==='reverb'){ if(!L.hand.note) pair(0, c.acc); else{ dirty=true; ctx.lineWidth=3; for(let i=0;i<3;i++){ const ph=((now/1500+i/3)%1); ctx.globalAlpha=on*.7*Math.sin(ph*Math.PI); ctx.beginPath(); ctx.arc(q9.x, q9.y, u*(.5+1.1*ph), 0, Math.PI*2); ctx.stroke(); } } }
  else if(fxs){ const down=Object.keys(L.fx.amts).map(Number), mine= st.step==='effects' ? down.includes(0) : down.some(f=>f>0);
    for(let f=0;f<4;f++) if(!down.includes(f) && (st.step==='fxmore' ? f>0 : f===0)){ dirty=true; const q=P(FINGER_TIPS[f]); ctx.globalAlpha=on; ctx.fillStyle=c.fx[f]; ctx.beginPath(); ctx.arc(q.x,q.y,8,0,Math.PI*2); ctx.fill(); }   // a fingertip in its bar's colour
    if(!mine) pair(st.step==='effects' ? 0 : 1, c.fx[st.step==='effects' ? 0 : 1]);
    else{ const f= st.step==='effects' ? 0 : down.find(n=>n>0); chev(beside, q9.y-u*.4, [0,-1], c.fx[f]); if(st.step==='fxmore') chev(beside, q9.y+u*.4, [0,1], c.fx[f]); } }
  ctx.restore();
}

/* ── the last step: every button named, a line from its name to it ── */
const R=id=>{ const e=$(id); if(!e || e.hidden) return null; const b=e.getBoundingClientRect(); return b.width>4 && getComputedStyle(e).display!=='none' ? b : null; };
function names(c, W, H){
  dirty=true;
  const fs=Math.max(13, Math.min(17, H*.02)), hgt=fs*1.9, pad=fs*.8, T=x=>t('light.learn.'+x);
  ctx.save(); ctx.font=`500 ${fs}px ${c.font}`; ctx.textBaseline='middle'; ctx.textAlign='center'; ctx.lineCap=ctx.lineJoin='round'; ctx.lineWidth=2.5; ctx.globalAlpha=ease(st.shown/500);
  /* the pill with its name centred at (x, y); the arrow from its edge to (ax, ay) */
  const tag=(s, x, y, ax, ay, dir)=>{ const w2=ctx.measureText(s).width/2+pad, X=Math.max(w2+6, Math.min(W-w2-6, x));
    ctx.strokeStyle=c.acc; ctx.beginPath(); if(dir==='side') { ctx.moveTo(X+Math.sign(ax-X)*w2, y); ctx.lineTo(ax, ay); } else{ const sxx=Math.max(X-w2+14, Math.min(X+w2-14, ax)); ctx.moveTo(sxx, y+(ay>y ? hgt/2 : -hgt/2)); ctx.lineTo(ax, ay); } ctx.stroke();
    const e= dir==='side' ? [Math.sign(ax-X),0] : [0,Math.sign(ay-y)]; ctx.beginPath(); ctx.moveTo(ax-8*e[0]-6*e[1], ay-8*e[1]-6*e[0]); ctx.lineTo(ax, ay); ctx.lineTo(ax-8*e[0]+6*e[1], ay-8*e[1]+6*e[0]); ctx.stroke();
    ctx.fillStyle=c.bg; ctx.beginPath(); ctx.roundRect(X-w2, y-hgt/2, 2*w2, hgt, hgt/2); ctx.fill(); ctx.fillStyle=c.ink; ctx.fillText(s, X, y+.5); return w2; };
  const key=R('lightKeyBtn'), sc=R('lightScaleBtn'), rec=R('lightRecBtn'), fsb=R('lightFsBtn');
  if(sc) tag(T('m.scale'), W/2, sc.bottom+hgt*1.75, W/2, sc.bottom+6);
  const low=sc ? sc.bottom+hgt*3.1 : hgt*6;   // a narrow screen: the key's and the clip's names one row under the scale's, their lines past it
  if(key){ const s=T('m.key'), w2=ctx.measureText(s).width/2+pad, y=key.top+key.height*.55;
    if(W>700) tag(s, key.left-60-w2, y, key.left-8, y, 'side');
    else{ const x=Math.max(fsb ? fsb.right+10 : 30, Math.min(80, (sc ? sc.left : 100)-12)); ctx.strokeStyle=c.acc; ctx.beginPath(); ctx.moveTo(x, low); ctx.lineTo(x, y); ctx.lineTo(key.left-4, y); ctx.moveTo(key.left-12, y-6); ctx.lineTo(key.left-4, y); ctx.lineTo(key.left-12, y+6); ctx.stroke();
      ctx.fillStyle=c.bg; ctx.beginPath(); ctx.roundRect(12, low-hgt/2, 2*w2, hgt, hgt/2); ctx.fill(); ctx.fillStyle=c.ink; ctx.fillText(s, 12+w2, low+.5); } }
  if(rec) tag(T('m.rec'), rec.left+rec.width/2, W>700 ? rec.bottom+hgt*1.6 : low, rec.left+rec.width/2, rec.bottom+8);
  /* the four below: names at three heights, so no line crosses a name (the longest highest; the third over its own button, the others turned to the middle) */
  const B=[['lightTimbreBtn','m.timbre',0],['lightHandsBtn','m.hands',2],['lightCamBtn','m.cam',0],['lightSensBtn','m.sens',1]];
  for(const [id,name,lev] of B){ const b=R(id); if(!b) continue; const cx=b.left+b.width/2, s=T(name), w2=ctx.measureText(s).width/2+pad, x= id==='lightCamBtn' ? cx : id==='lightSensBtn' ? cx+18-w2 : cx-18+w2;
    tag(s, x, b.top-hgt*(1.55+lev*1.25), cx, b.top-6); }
  ctx.restore();
}
export function learnWire(onFrame, nsKey){
  key=nsKey(SEEN); jkey=nsKey(JSEEN);
  onFrame(frame);
  $('lightLearnSkip').onclick=learnEnd;
  $('lightLearnMore').onclick=()=>{ more=true; }; $('lightLearnPlay').onclick=learnEnd;
  document.addEventListener('pointerdown', ()=>{ if(st && (menuShown() || st.step==='jend')) tap=true; }, true);
  document.addEventListener('keydown', e=>{ if(e.key==='Escape' && learnOn()) learnEnd(); });
  onLangChange(()=>{ shownKey=''; text(); });
}
/* probe only */
export const learnDbg=()=>({ on:learnOn(), st:st && { ...st }, a:$('lightLearnA').textContent, b:$('lightLearnB').textContent, painted:dirty });
