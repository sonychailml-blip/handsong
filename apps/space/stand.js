/* SPACE-2 — THE STAND LOOP: the waiting screen, the play, the return. Driven once per screen frame by the shell's tick after Begin:
   - waiting: the room lives by itself; a showing hand (learnhand.js, the lesson's own drawing) rises and touches the thumb with each finger
     in turn beside the words (SPACE-7, look B: the headline, a line, three steps at the left; the hand on the right, in portrait above them);
   - a hand comes → the play: the waiting screen fades out;
   - no hand for STAND.hintMs → the waiting screen fades back in (the sound keeps playing);
   - no hand for STAND.resetMs → the stand resets: the three effects go back to the values they had before anyone played (the hand's own door,
     fxParamsOf: aim and value together). Nothing here touches the room, the music or the person's notes.
   SPACE-6: the first hand after the start or after a reset is a NEW PLAYER (standOnPlayer: the shell starts the lesson for them); a player
   back within resetMs is the same one. */
import { chainKeyOf } from '../../core/state.js';
import { fxParamsOf } from '../../core/gestures/fxhand.js';
import { profileCurrent, profileOf } from '../../core/profile.js';
import { drawGhost, ease } from './learnhand.js';
import { STAND as LAW, standNew, standStep, standRest } from './pure/stand.js';
import { demoTick, demoNow, demoGhost } from './demo.js';   // SPACE-4

export const STAND=Object.freeze({ ...LAW, tallAspect:1.2, cycleMs:6400, ghostA:0.8, opsHoldMs:1500, opsMs:30000, opsCorner:120, idleMusic:0.35, cursorMs:2500 });
const $=id=>document.getElementById(id);
let st=null, snap=null, last=0, at=0, ctx=null, dirty=false, C=null, cT=-1e9, resets=0, fresh=true, players=0, pin=null, resting=false;
const effects=()=>{ const P=profileOf(profileCurrent()); return P && P.effects ? P.effects : []; };
/* the effect values before anyone played (null until the engine has built the chain) */
function snapFx(){ const key=chainKeyOf('ld'), o={};
  for(const id of effects()){ const ps=fxParamsOf(key, id); if(!ps.length) return null; o[id]=ps.map(p=>p.get()); }
  return o; }
let onReset=null, onPlayer=null, onMode=null;
/* SPACE-4: what else a reset does (the shell: the next sound) */
export const standOnReset=f=>{ onReset=f; };
/* SPACE-6: what a new player's arrival does (the shell: the lesson) */
export const standOnPlayer=f=>{ onPlayer=f; };
/* SPACE-29: every change between play and waiting (the clips: one per stretch of play) */
export const standOnMode=f=>{ onMode=f; };
function reset(){ resets++; fresh=true; if(onReset) try{ onReset(); }catch(e){ console.warn('[stand] reset', e); }   // eslint-disable-line no-console
  if(!snap) return;
  const key=chainKeyOf('ld'); for(const id of Object.keys(snap)){ const ps=fxParamsOf(key, id); ps.forEach((p,i)=>{ if(snap[id][i]!=null) p.set(snap[id][i]); }); } }
function show(on){ const el=$('spaceWait'); document.body.classList.toggle('space-waiting', on); if(!el) return; el.hidden=false; el.classList.toggle('on', on); if(on) at=0; }   // SPACE-10: the logo's size follows
/* SPACE-3: nobody there — before the first player, or resetMs after the last one (the music waits quietly then) */
export const standIdle=()=>!!st && st.mode==='wait' && st.away>=STAND.resetMs;
/* SPACE-6: the waiting screen shows (the lesson waits unseen meanwhile) */
export const standWaiting=()=>!!st && st.mode==='wait';
/* SPACE-33: the stand's mode for the phone ('off' before Begin, then its law's 'wait' / 'play') */
export const standMode=()=>st ? st.mode : 'off';
/* after Begin: the stand starts waiting */
export function standStart(){ if(st) return; st=standNew(); last=0; show(true); }
/* once per screen frame: x = { hands (how many in view), paused (a notice, the calibration…: the waiting screen is not drawn) } */
export function standFrame(now, x={}){
  if(!st) return;
  const dt= last ? Math.max(0, Math.min(250, now-last)) : 0; last=now;
  if(!st.played && !snap) snap=snapFx();
  const was=st.mode, r=standStep(st, { dt, hands: pin!=null ? pin : x.hands }); st=r.st;
  if(st.mode!==was){ show(st.mode==='wait');
    if(st.mode==='play' && fresh){ fresh=false; players++; if(onPlayer) try{ onPlayer(); }catch(e){ console.warn('[stand] player', e); } }   // eslint-disable-line no-console
    if(onMode) try{ onMode(st.mode); }catch(e){ console.warn('[stand] mode', e); } }   // eslint-disable-line no-console
  if(r.reset) reset();
  { const rest= st.mode==='wait' && standRest(st.away); if(rest!==resting){ resting=rest; document.body.classList.toggle('space-rest', rest); } }   // SPACE-12: the words rest now and then
  demoTick(now, standIdle());   // SPACE-4: a phrase now and then while nobody is there
  document.body.classList.toggle('space-demo-on', !!demoNow());   // SPACE-7: a tall screen's words step aside while the demo plays
  if(st.mode==='wait' && !x.paused){ at+=dt; draw(now); }   // in play the last picture fades out with its layer (the next wait redraws from a wiped canvas)
}
const seg=(v,a,b)=>ease((v-a)/(b-a));
/* the showing hand's loop: it rises into place, each finger touches the thumb in turn, it rests, it fades */
function pose(ms){ const u=ms%STAND.cycleMs, amt=[0,0,0,0];
  for(let f=0;f<4;f++){ const a=1700+f*760; amt[f]=seg(u,a,a+220)*(1-seg(u,a+480,a+680)); }
  return { amt, dy:0.3*(1-seg(u,150,1400)), alpha:seg(u,0,400)*(1-seg(u,STAND.cycleMs-700,STAND.cycleMs-100)) }; }
function colours(now){ if(C && now-cT<1000) return C; cT=now; const s=getComputedStyle(document.documentElement), v=n=>s.getPropertyValue(n).trim();
  return C={ ghost:v('--night-cv-ghost'), acc:v('--space-hand') }; }   // SPACE-18: the look's light (the room's under «Room»)
function wipe(){ if(ctx && dirty){ ctx.setTransform(1,0,0,1,0,0); ctx.clearRect(0,0,ctx.canvas.width,ctx.canvas.height); dirty=false; } }
function draw(now){
  const cv=$('spaceWaitCv'); if(!cv) return; const W=cv.clientWidth, H=cv.clientHeight, k=Math.min(2, window.devicePixelRatio||1), w=Math.round(W*k), h=Math.round(H*k);
  if(!ctx) ctx=cv.getContext('2d');
  if(cv.width!==w || cv.height!==h){ cv.width=w; cv.height=h; dirty=false; }
  wipe(); if(!W || !H) return;
  const c=colours(now), Dm=demoNow(); ctx.setTransform(k,0,0,k,0,0); dirty=true;
  if(Dm){ drawGhost(ctx, demoGhost(Dm, W, H), k, STAND.ghostA, c.ghost, c.acc, c.acc); return; }   // SPACE-4: the showing hand IS the demo's hand; SPACE-15: its very points
  const P=pose(at), wide=W/H>STAND.tallAspect, unit= wide ? Math.min(W*.13, H*.21) : Math.min(W*.3, H*.15);   // SPACE-7: the right side (wide) or above the words (tall)
  drawGhost(ctx, { side:'R', x:(wide ? W*.73 : W/2)-unit*.4, y:H*((wide ? .46 : .3)+P.dy), unit, amt:P.amt }, k, P.alpha*STAND.ghostA, c.ghost, c.acc, c.acc);
}
export function standWire(){ standOpsWire(); cursorWire(); }   // SPACE-7: the words carry data-i18n (the page's own dictionary pass)
/* SPACE-3: the mouse pointer hides after cursorMs without moving (shown again by any move or press) */
let curT=0;
function cursorWire(){ const hide=()=>{ if(st) document.body.classList.add('space-nocursor'); };
  const wake=()=>{ document.body.classList.remove('space-nocursor'); clearTimeout(curT); curT=setTimeout(hide, STAND.cursorMs); };
  for(const ev of ['pointermove','pointerdown']) addEventListener(ev, wake, { passive:true, capture:true }); wake(); }
/* probe only */
export const standDbg=()=>({ ...(st||{ mode:'off' }), snap: snap ? JSON.parse(JSON.stringify(snap)) : null, resets, players, fresh, resting, shown:!!($('spaceWait') && $('spaceWait').classList.contains('on')) });
/* the operator's way in: a press held STAND.opsHoldMs in the top-left corner opens the operator's panel (SPACE-9, standOnOps; without one:
   Night's controls for STAND.opsMs); any tap on the controls keeps them; a guest never sees either */
let opsUntil=-1e9, holdT=0, onOps=null;
export const standOps=now=>now<opsUntil;
export const standOnOps=f=>{ onOps=f; };
/* Night's controls for STAND.opsMs (the panel's «More settings») */
export const standOpsShow=()=>{ opsUntil=performance.now()+STAND.opsMs; };
function standOpsWire(){
  const corner=e=>e.clientX<STAND.opsCorner && e.clientY<STAND.opsCorner;
  addEventListener('pointerdown', e=>{ if(standOps(performance.now())){ opsUntil=performance.now()+STAND.opsMs; return; }
    if(!corner(e)) return; clearTimeout(holdT); holdT=setTimeout(()=>{ if(onOps) onOps(); else standOpsShow(); }, STAND.opsHoldMs); }, true);
  for(const ev of ['pointerup','pointercancel']) addEventListener(ev, ()=>clearTimeout(holdT), true);
}
/* probe only: the reset now (as at resetMs), and the operator's controls on or off */
export const standResetDbg=()=>{ reset(); return !!snap; };
export const standOpsDbg=on=>{ opsUntil= on ? performance.now()+STAND.opsMs : -1e9; };
/* probe only (SPACE-6): the hands the stand counts, held (n) or the camera's again (null) */
export const standHandsDbg=n=>{ pin= n==null ? null : +n; };
/* probe only (SPACE-12): the time with nobody there, set (only while waiting) */
export const standAwayDbg=ms=>{ if(st && st.mode==='wait') st={ ...st, away:+ms }; return st ? st.away : null; };
