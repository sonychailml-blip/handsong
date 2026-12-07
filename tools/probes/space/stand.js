/* SPACE-2 — row «SPACE stand page»: after the start the stand waits — its layer on, the line in words (no raw key), the showing hand drawn;
   a guest never gets Night's controls (no hand for longer than Night's 1.5 s: still hidden — CONTROL: the operator's switch on shows them);
   a press held in the top-left corner opens them; the reset brings the effects back to their values from before anyone played (CONTROL: the
   changed value really took before the reset). Every wait has a limit and fails at it. */
import { standStart, standDbg, standResetDbg, standOpsDbg, standIdle, standWaiting, standHandsDbg, STAND } from '../../../apps/space/stand.js';
import { learnStand, learnOn, learnEnd } from '../../../apps/space/learn.js';   // SPACE-6
import { bedVolumeOf } from '../../../apps/space/bed.js';
import { spaceMusicDbg, spaceTimbreDbg, spaceLessonDbg } from '../../../apps/space/shell.js';
import { demoFilter, demoStartDbg, demoDbg, demoNow, demoEnable } from '../../../apps/space/demo.js';
import { DEMO_MS } from '../../../apps/space/pure/demo.js';
import { BUS } from '../../../core/pure/bus.js';
import { chainKeyOf, nightView } from '../../../core/state.js';
import { fxParamsOf } from '../../../core/gestures/fxhand.js';
import { t } from '../../../core/i18n.js';

const frames=n=>new Promise(r=>{ const f=()=>{ if(--n<=0) r(); else requestAnimationFrame(f); }; requestAnimationFrame(f); });
const wait=ms=>new Promise(r=>setTimeout(r, ms));
async function until(f, ms){ const t0=performance.now(); while(performance.now()-t0<ms){ if(f()) return true; await frames(2); } return !!f(); }
const press=(type, x, y)=>{ const e=new Event(type, { bubbles:true }); Object.defineProperty(e, 'clientX', { value:x }); Object.defineProperty(e, 'clientY', { value:y }); document.body.dispatchEvent(e); };
export async function checkSpaceStand(){
  const d=[], notes=[], ok=(what,c)=>{ if(!c) d.push(what); }, $=id=>document.getElementById(id), shown=()=>$('nightShell').classList.contains('show');
  /* SPACE-8: a stand shows the whole hand by default (Night: fingertips only) — unless this device chose fingertips */
  ok('the hand’s points: '+JSON.stringify(nightView && nightView.tips)+' (stored '+localStorage.getItem('handsong.nightJoints')+')', !!nightView && nightView.tips===(localStorage.getItem('handsong.nightJoints')==='tips'));
  standStart();
  ok('the stand did not start waiting within 3 s: '+JSON.stringify(standDbg().mode), await until(()=>standDbg().mode==='wait' && $('spaceWait').classList.contains('on'), 3000));
  /* SPACE-7: look B — the headline's two lines, the steps, no raw key; the words on the screen, left of the showing hand (a wide screen) */
  const line=$('spaceWaitText').innerText, box=$('spaceWaitText').getBoundingClientRect(), wide=innerWidth/innerHeight>STAND.tallAspect;
  ok('the waiting words: «'+line.replace(/\s+/g,' ').slice(0,80)+'»', line.includes(t('space.wait1')) && line.includes(t('space.wait2')) && line.includes(t('space.ws3b')) && !/space\./.test(line));
  ok(`the waiting words off the screen or over the hand: ${[box.left, box.top, box.right, box.bottom].map(Math.round)} in ${innerWidth}×${innerHeight}`,
    box.left>=0 && box.top>=0 && box.bottom<=innerHeight && (wide ? box.right<=innerWidth*.64 : box.right<=innerWidth));
  notes.push(`waiting words ${Math.round(box.width)}×${Math.round(box.height)} at ${Math.round(box.left)},${Math.round(box.top)} in ${innerWidth}×${innerHeight}`);
  ok('the showing hand drawn: no pixels on its canvas', await until(()=>{ const c=$('spaceWaitCv'); if(!c.width) return false; const g=c.getContext('2d').getImageData(0, 0, c.width, c.height).data; for(let i=3;i<g.length;i+=64) if(g[i]>0) return true; return false; }, 4000));
  /* the guest: no controls, even after Night's 1.5 s without hands */
  standOpsDbg(false); await wait(2200); await frames(3);
  ok('a guest sees Night\'s controls', !shown());
  standOpsDbg(true); const ctl=await until(shown, 2000); standOpsDbg(false); await until(()=>!shown(), 2000);
  ok('CONTROL: the operator\'s switch on did not show the controls', ctl);
  /* the operator: a press held in the top-left corner */
  press('pointerdown', 10, 10); await wait(STAND.opsHoldMs+300); press('pointerup', 10, 10);
  ok('a press held in the corner did not open the controls', await until(shown, 2000));
  standOpsDbg(false); await until(()=>!shown(), 2000);
  press('pointerdown', 400, 400); await wait(STAND.opsHoldMs+300); press('pointerup', 400, 400); await frames(3);
  ok('a press held in the middle opened the controls', !shown());
  /* the reset */
  ok('the values before anyone played were not taken within 5 s', await until(()=>!!standDbg().snap, 5000));
  const snap=standDbg().snap, id=snap ? Object.keys(snap)[0] : null, ps= id ? fxParamsOf(chainKeyOf('ld'), id) : [];
  const tim0=spaceTimbreDbg();
  if(id && ps.length){ const v0=snap[id][0], far= v0>0.5 ? 0.05 : 0.95; ps[0].set(far); const took=Math.abs(ps[0].get()-far)<1e-6;
    standResetDbg(); const back=ps[0].get(), tim1=spaceTimbreDbg(); spaceTimbreDbg(tim0);
    ok(`SPACE-4: the reset did not bring the next sound: ${tim0} → ${tim1}`, !!tim0 && !!tim1 && tim1!==tim0);
    notes.push(`next player's sound: ${tim0} → ${tim1}`);
    ok(`CONTROL: ${id} set to ${far} did not take (${ps[0].get()})`, took);
    ok(`the reset: ${id} ${back} ≠ ${v0}`, Math.abs(back-v0)<1e-6);
    notes.push(`reset: ${id} ${far} → ${back.toFixed(3)} (before anyone played ${(+v0).toFixed(3)})`); }
  else d.push('no effect to reset: '+JSON.stringify(snap));
  /* SPACE-3: nobody there — the music at STAND.idleMusic of its level; the hand's reach half the room; the pointer hidden at rest, back on a move */
  ok('nobody there, yet not idle', standIdle());
  const M=await until(()=>spaceMusicDbg().idle, 3000) && spaceMusicDbg(), vol=bedVolumeOf();
  ok(`the music while idle: ${vol}, its level ${M && M.base}`, M && M.base>0 && Math.abs(vol-M.base*STAND.idleMusic)<1e-9);
  ok('CONTROL: the idle music is not its full level', M && Math.abs(vol-M.base)>1e-6);
  const reach=spaceMusicDbg().reach;   // the current value (the aim held from the profile's chain stays 1 and is never re-applied without a transport)
  ok('the hand’s reach in the room: '+reach, reach!=null && Math.abs(reach-0.5)<1e-6);
  document.body.classList.remove('space-nocursor'); press('pointermove', 300, 300);
  const hid=await until(()=>document.body.classList.contains('space-nocursor'), STAND.cursorMs+2500); press('pointermove', 310, 300);
  ok('the pointer did not hide at rest', hid); ok('a move did not bring the pointer back', !document.body.classList.contains('space-nocursor'));
  notes.push(`idle music ${vol.toFixed(3)}, reach ${reach}`);
  /* SPACE-4: the demo play — a phrase starts: its notes go out as the solo's (role ld) through the camera's own path; the stand still counts
     nobody (the drawn hand is not a person); the waiting screen draws the demo's hand; a real hand ends it at once */
  try{
    const g0=BUS.seq('notes'), tD=performance.now(); demoStartDbg();
    const ons=()=>BUS.since('notes', g0).items.filter(x=>x.kind==='on' && x.role==='ld');
    const heard=await until(()=>ons().length>=3, 6000);
    ok(`the demo played no notes within 6 s: ${ons().length} (camera frames reach the filter: ${demoDbg().note})`, heard);
    ok('the demo hand counted as a person: '+JSON.stringify(demoDbg()), demoDbg().real===0 && standDbg().mode==='wait' && standIdle());
    ok('the waiting screen does not show the demo hand', !!demoNow());
    notes.push(`demo: ${ons().length} notes in ${((performance.now()-tD)/1000).toFixed(1)} s`);
    demoFilter({ landmarks:[[]], handednesses:[[]] }, performance.now());
    ok('a real hand did not end the demo: '+JSON.stringify(demoDbg()), !demoDbg().on && !demoNow());
    const g1=BUS.seq('notes'); await wait(1500);
    const after=BUS.since('notes', g1).items.filter(x=>x.kind==='on' && x.role==='ld').length;
    ok('notes kept coming after the demo ended: '+after, after===0);
    demoStartDbg(); demoEnable(false); ok('the operator\'s switch off did not stop it', !demoDbg().on);
  } finally{ demoEnable(true); demoFilter({ landmarks:[] }, performance.now()); }
  ok('the phrase is 10–15 s: '+DEMO_MS, DEMO_MS>=10000 && DEMO_MS<=15000);
  /* SPACE-6: each new player gets the short lesson (its first line in words, five steps, no Skip); the same player back within resetMs keeps it;
     the waiting screen hides it; the reset ends it; nothing remembered on this device. CONTROL: the lesson switched off — a new player gets none */
  const tim2=spaceTimbreDbg(), mem=()=>[localStorage.getItem('handsong.nightLesson'), localStorage.getItem('handsong.nightHints')].join('|'), mem0=mem();
  try{
    spaceLessonDbg(true); standHandsDbg(0); await until(()=>standWaiting(), STAND.hintMs+2000); standResetDbg(); const p0=standDbg().players;
    standHandsDbg(1);
    ok('a new player got no lesson within 2 s: '+JSON.stringify({ players:standDbg().players, mode:standDbg().mode }), await until(()=>learnStand(), 2000));
    const a=$('nightLearnA').textContent;
    ok('the lesson’s first line: «'+a+'»', a===t('night.learn.raiseR') && a.length>3 && !/night\./.test(a));
    ok('the lesson’s steps: '+$('nightLearnDots').children.length+', Skip shown: '+!$('nightLearnSkip').hidden, $('nightLearnDots').children.length===6 && $('nightLearnSkip').hidden);   // SPACE-8: + the effects hand's other fingers
    standHandsDbg(0);
    ok('the waiting screen did not hide the lesson within hintMs + 2 s', await until(()=>standWaiting() && $('nightLearn').classList.contains('away'), STAND.hintMs+2000));
    standHandsDbg(1);
    ok('the same player back: '+JSON.stringify({ players:standDbg().players, lesson:learnStand() }), await until(()=>!standWaiting() && !$('nightLearn').classList.contains('away'), 2000) && standDbg().players===p0+1 && learnStand());
    standResetDbg(); await frames(2);
    ok('the reset did not end the lesson', !learnStand() && !learnOn() && $('nightLearn').hidden);
    ok('the lesson remembered something on this device: '+mem()+' (was '+mem0+')', mem()===mem0);
    spaceLessonDbg(false); standHandsDbg(0); await until(()=>standWaiting(), STAND.hintMs+2000); standResetDbg(); standHandsDbg(1);
    await until(()=>standDbg().players===p0+2, 2000); await frames(4);
    ok('CONTROL: the lesson switched off, yet a new player got it: '+JSON.stringify({ players:standDbg().players, lesson:learnStand() }), standDbg().players===p0+2 && !learnStand());
    notes.push(`lesson: «${a}», ${$('nightLearnDots').children.length} steps`);
  } finally{ standHandsDbg(null); spaceLessonDbg(false); if(learnOn()) learnEnd(); spaceTimbreDbg(tim2); }
  return { pass:!d.length, diffs:d, note:notes.join('; ') };
}
