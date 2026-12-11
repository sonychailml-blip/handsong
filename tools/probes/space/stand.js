/* SPACE-2 — row «SPACE stand page»: after the start the stand waits — its layer on, the line in words (no raw key), the showing hand drawn;
   a guest never gets Night's controls (no hand for longer than Night's 1.5 s: still hidden — CONTROL: the operator's switch on shows them);
   a press held in the top-left corner opens them; the reset brings the effects back to their values from before anyone played (CONTROL: the
   changed value really took before the reset). Every wait has a limit and fails at it. */
import { standStart, standDbg, standResetDbg, standOpsDbg, standIdle, standWaiting, standHandsDbg, standAwayDbg, STAND } from '../../../apps/space/stand.js';
import { learnStand, learnOn, learnEnd } from '../../../apps/space/learn.js';   // SPACE-6
import { bedVolumeOf } from '../../../apps/space/bed.js';
import { spaceMusicDbg, spaceTimbreDbg, spaceLessonDbg, spaceMixDbg, MUSIC_KEYS } from '../../../apps/space/shell.js';
import { bagNext } from '../../../apps/space/pure/shuffle.js';   // SPACE-19
import { opsDbg, opsShow, opsTab, OPS, OPS_TABS, opsSpan, opsState } from '../../../apps/space/ops.js';   // SPACE-9; SPACE-18 step 4: the tabs; SPACE-27: the console
import { demoEnabled } from '../../../apps/space/demo.js';
import { nsKey } from '../../../core/storens.js';
import { logoOf, logoClear, logoApply, LOGO } from '../../../apps/space/logo.js';   // SPACE-10
import { countDbg, countClear, COUNT_KEY } from '../../../apps/space/count.js';   // SPACE-11
import { countParse, countCsv, COUNT } from '../../../apps/space/pure/count.js';
import { demoFilter, demoStartDbg, demoDbg, demoNow, demoEnable, demoPointsDbg } from '../../../apps/space/demo.js';
import { handOrder, handOrderReset } from '../../../apps/space/handorder.js';   // SPACE-17
import { THEMES, THEME_KEY, BACKDROP_KEY, themeOf, themeSet, backdropOf, backdropSet } from '../../../apps/space/theme.js';   // SPACE-18
import { backgroundOf } from '../../../apps/space/scene/host.js';
import { startBgDbg } from '../../../apps/space/startbg.js';   // SPACE-18 step 5
import { driftPin } from '../../../apps/space/drift.js';   // SPACE-21
import { nightlyDue, NIGHTLY, autostartDbg, nightlyDbg } from '../../../apps/space/autostart.js';   // SPACE-22
import { stageLayout } from '../../../apps/space/stage.js';
import { SCENE_LEVEL_DEFAULT, sceneLostDbg } from '../../../apps/space/scene/host.js';   // SPACE-25
import { qualityOf, firstGpu } from '../../../apps/space/shell.js';
import { qualityFrom } from '../../../apps/space/pure/quality.js';
import { noticeShow, noticeHide, noticeOf, noticeDbg } from '../../../apps/space/notice.js';   // SPACE-26
import { healthDbg, healthClearDbg, healthRender, healthItems } from '../../../apps/space/health.js';
import { darkDbg, darkHideDbg } from '../../../core/legacy-ui/latmeter.js';
import { hooks } from '../../../core/hooks.js';
import { handsProbe, processHandsProbe, HANDS } from '../../../core/gestures.js';
import { handsMax } from '../../../core/vision.js';
import { setOwnPerHand } from '../../../core/state.js';
import { DEMO_MS } from '../../../apps/space/pure/demo.js';
import { BUS } from '../../../core/pure/bus.js';
import { chainKeyOf, nightView } from '../../../core/state.js';
import { fxParamsOf } from '../../../core/gestures/fxhand.js';
import { t, lang, setLang } from '../../../core/i18n.js';
import { checkKit } from './kit.js';   // SPACE-28
import { checkLic } from './lic.js';   // SPACE-31
import { checkPrep } from './prep.js';   // SPACE-32
import { checkCtl } from './ctl.js';   // SPACE-33

const frames=n=>new Promise(r=>{ const f=()=>{ if(--n<=0) r(); else requestAnimationFrame(f); }; requestAnimationFrame(f); });
const wait=ms=>new Promise(r=>setTimeout(r, ms));
async function until(f, ms){ const t0=performance.now(); while(performance.now()-t0<ms){ if(f()) return true; await frames(2); } return !!f(); }
const press=(type, x, y)=>{ const e=new Event(type, { bubbles:true }); Object.defineProperty(e, 'clientX', { value:x }); Object.defineProperty(e, 'clientY', { value:y }); document.body.dispatchEvent(e); };
/* every reset of these rows may move the mood, the sound and the music (SPACE-19): the mix is put back after them */
export async function checkSpaceStand(){ const mix0=spaceMixDbg(); try{ return await standRows(); } finally{ spaceMixDbg(mix0); } }
async function standRows(){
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
  /* the operator: a press held in the top-left corner opens the operator's panel (SPACE-9); its «More settings» shows Night's controls */
  press('pointerdown', 10, 10); await wait(STAND.opsHoldMs+300); press('pointerup', 10, 10);
  ok('a press held in the corner did not open the operator’s panel: '+JSON.stringify(opsDbg()), await until(()=>opsDbg().open && !$('spaceOps').hidden, 2000));
  ok('the corner showed Night’s controls with the panel', !shown());
  await checkOps(ok, notes, $, shown);
  standOpsDbg(false); await until(()=>!shown(), 2000);
  press('pointerdown', 400, 400); await wait(STAND.opsHoldMs+300); press('pointerup', 400, 400); await frames(3);
  ok('a press held in the middle opened the panel or the controls', !shown() && !opsDbg().open);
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
  /* SPACE-3: nobody there — the music at STAND.idleMusic of its level; the hand's reach the whole room (SPACE-15); the pointer hidden at rest, back on a move */
  ok('nobody there, yet not idle', standIdle());
  const M=await until(()=>spaceMusicDbg().idle, 3000) && spaceMusicDbg(), vol=bedVolumeOf();
  ok(`the music while idle: ${vol}, its level ${M && M.base}`, M && M.base>0 && Math.abs(vol-M.base*STAND.idleMusic)<1e-9);
  ok('CONTROL: the idle music is not its full level', M && Math.abs(vol-M.base)>1e-6);
  const reach=spaceMusicDbg().reach;   // the current value (the aim held from the profile's chain stays 1 and is never re-applied without a transport)
  ok('the hand’s reach in the room: '+reach+' (the whole range, SPACE-15)', reach!=null && Math.abs(reach-1)<1e-6);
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
  /* SPACE-17: up to four hands — the detector asks for four (CORE-36); three right hands of two or three people, through the stand's own labels
     and the core's hand machine on the probe clock, each pinch plays on its own voice. CONTROL: the core's owners by side (setOwnPerHand(false),
     the default of the other apps) — the same three hands share one voice per finger */
  ok('the detector does not ask for four hands: '+handsMax(), handsMax()===4);
  { const clk={ t:performance.now(), W:innerWidth, H:innerHeight }, R=()=>[{ categoryName:'Right', displayName:'Right', score:1, index:1 }];
    const mk=(x, on)=>demoPointsDbg({ x, y:0.5, s:0.2, amt:[on ? 1 : 0, 0, 0, 0], roll:0.06 });
    const feed=on=>{ clk.t+=33; processHandsProbe(handOrder({ landmarks:[mk(0.22, on), mk(0.5, on), mk(0.78, on)], handednesses:[R(), R(), R()] }, clk.t)); };
    const play=()=>{ const g0=BUS.seq('notes'); let keys=[]; handOrderReset(); handsProbe(clk);
      try{ for(let i=0;i<6;i++) feed(false); for(let i=0;i<8;i++) feed(true); keys=Object.keys(HANDS); for(let i=0;i<6;i++) feed(false); }
      finally{ handsProbe(null); handOrderReset(); }
      const ons=BUS.since('notes', g0).items.filter(x=>x.kind==='on' && x.role==='ld');
      return { n:ons.length, owners:[...new Set(ons.map(x=>String(x.owner)))], keys }; };
    const A=play();
    ok(`three hands pinching: ${A.n} notes from ${A.owners.length} owners (${A.owners.join(' ')}) · keys ${A.keys.join(' ')}`, A.owners.length===3 && A.keys.length===3 && A.keys.filter(k=>k.includes('#')).length===2);
    setOwnPerHand(false); let B; try{ B=play(); } finally{ setOwnPerHand(true); }
    ok(`CONTROL: owners by side kept three hands apart: ${B.owners.join(' ')}`, B.owners.length===1);
    notes.push(`more hands: ${A.n} notes, owners ${A.owners.join(' ')}; by side ${B.n} notes on ${B.owners.join(' ')}`); }
  /* SPACE-6: each new player gets the short lesson (its first line in words, five steps, no Skip); the same player back within resetMs keeps it;
     the waiting screen hides it; the reset ends it; nothing remembered on this device. CONTROL: the lesson switched off — a new player gets none */
  const tim2=spaceTimbreDbg(), mem=()=>[localStorage.getItem('handsong.nightLesson'), localStorage.getItem('handsong.nightHints')].join('|'), mem0=mem();
  try{
    spaceLessonDbg(true); standHandsDbg(0); await until(()=>standWaiting(), STAND.hintMs+2000); standResetDbg(); const p0=standDbg().players;
    standHandsDbg(1);
    ok('a new player got no lesson within 2 s: '+JSON.stringify({ players:standDbg().players, mode:standDbg().mode }), await until(()=>learnStand(), 2000));
    const a=$('nightLearnA').textContent;
    ok('the lesson’s first line: «'+a+'»', a===t('space.learn.raise') && a.length>3 && !/night\./.test(a));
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
  /* SPACE-10: the logo is smaller while someone plays */
  if(logoKept && logoKept.url) try{
    localStorage.setItem(nsKey(LOGO.key), logoKept.url); logoApply(); const L=$('spaceLogo');
    standHandsDbg(1); await until(()=>!standWaiting(), 2000);
    const small=await until(()=>{ const h=L.getBoundingClientRect().height; return h>0 && h<logoKept.h*0.8; }, 4000), h1=L.getBoundingClientRect().height;
    ok(`the logo in play is not smaller: ${Math.round(logoKept.h)} → ${Math.round(h1)}`, small); notes.push(`logo in play ${Math.round(h1)} high`);
  } finally{ standHandsDbg(null); logoClear(); }
  else d.push('the logo test left no picture for the play-size check');
  await checkCount(ok, notes, $);
  await checkRest(ok, notes, $);
  return { pass:!d.length, diffs:d, note:notes.join('; ') };
}
/* SPACE-9 — the operator's panel: its words (no raw key), every switch does what it says and is stored on this device, the language and the music
   level take, «More settings» shows Night's controls, Escape closes it. CONTROLS: with «a new sound for each player» on, a reset does change the
   sound; the stored switch reads back. Everything set is put back (stored names removed when they were absent). */
let logoKept=null;   // the logo test's picture, for the play-size check at the end (a player now would spoil the idle checks)
async function checkOps(ok, notes, $, shown){
  const P=$('spaceOps'), key=n=>nsKey(OPS.keys[n]), stored=n=>localStorage.getItem(key(n)), was={ demo:stored('demo'), lesson:stored('lesson'), short:stored('short'), rotate:stored('rotate') };
  const music0=localStorage.getItem(MUSIC_KEYS.vol), m0=$('spaceOpsMusic').value, lang0=lang, tim0=spaceTimbreDbg(), lesson0=spaceLessonDbg(), demo0=demoEnabled();
  try{
    const words=OPS_TABS.map(k=>{ opsTab(k); return P.innerText; }).join(' '); opsTab('stand');   // SPACE-18 step 4: every tab's words
    ok('the panel’s words: «'+words.replace(/\s+/g,' ').slice(0,90)+'»', words.includes(t('space.ops.title')) && words.includes(t('space.ops.rotate')) && !/space\./.test(words));
    const S=[...$('spaceOpsSound').children], other=S.find(b=>b.dataset.id!==tim0);
    ok('the panel lists the sounds: '+S.length, S.length>=2 && S.filter(b=>b.classList.contains('on')).length===1 && !!other);
    if(other){ other.click(); ok('a sound picked in the panel did not play: '+spaceTimbreDbg()+' ≠ '+other.dataset.id, spaceTimbreDbg()===other.dataset.id && other.classList.contains('on')); spaceTimbreDbg(tim0); }
    /* SPACE-19: a new mood, sound and music for each player — on: a reset moves all three (the music while it plays); off → a reset keeps all
       three; CONTROL: the on case must move them. The shuffled circle: never twice in a row, every choice within each round (CONTROL: a plain
       random pick with a stuck source repeats) */
    const R=$('spaceOpsRotate'); if(!R.classList.contains('on')) R.click();
    const mixA=spaceMixDbg(), seen={ timbre:new Set([mixA.timbre]), mood:new Set([mixA.mood]), bed:new Set([mixA.bed]) }; let same=0;
    for(let i=0;i<6;i++){ const b=spaceMixDbg(); standResetDbg(); const c=spaceMixDbg(); for(const k of ['timbre','mood','bed']){ seen[k].add(c[k]); if(c[k]===b[k] && !(k==='bed' && c.bed==='off')) same++; } }
    const nMood=$('spaceOpsMood').children.length, turned=same===0 && seen.timbre.size>1 && (nMood<2 || seen.mood.size>1) && (mixA.bed==='off' ? seen.bed.size===1 : seen.bed.size>1);
    ok('CONTROL: «a new mood, sound and music» on, yet a reset kept one: '+JSON.stringify({ same, timbres:seen.timbre.size, moods:seen.mood.size+'/'+nMood, beds:[...seen.bed] }), turned);
    notes.push('six players: '+seen.timbre.size+' sounds, '+seen.mood.size+' moods, music '+[...seen.bed].join('/'));
    spaceMixDbg(mixA);
    R.click(); const b0=spaceMixDbg(); standResetDbg(); const b1=spaceMixDbg(), kept=JSON.stringify(b0)===JSON.stringify(b1);
    ok('«a new mood, sound and music» off: '+JSON.stringify({ kept, stored:stored('rotate'), lit:R.classList.contains('on') }), kept && stored('rotate')==='0' && !R.classList.contains('on'));
    { const L=['a','b','c'], seq=[]; let cur='a', bag=null, s=11; const rnd=()=>{ s=(s*16807)%2147483647; return s/2147483647; };
      for(let i=0;i<12;i++){ const r=bagNext(L, cur, bag, rnd); bag=r.bag; seq.push(r.pick); cur=r.pick; }
      const twice=seq.some((x,i)=>i && x===seq[i-1]);
      ok('the shuffled circle: '+seq.join(''), !twice && new Set(seq.slice(0,4)).size===3);
      const stuck=()=>0, plain=Array.from({ length:4 }, ()=>L[Math.floor(stuck()*L.length)]);
      ok('CONTROL: a stuck plain pick did not repeat', plain.every(x=>x===plain[0])); }
    R.click(); ok('the switch back on was not stored: '+stored('rotate'), stored('rotate')==='1');
    /* demo play and the lesson */
    const Dm=$('spaceOpsDemo'), d0=demoEnabled(); Dm.click();
    ok('the demo switch: '+JSON.stringify({ was:d0, now:demoEnabled(), stored:stored('demo') }), demoEnabled()===!d0 && stored('demo')===(d0 ? '0' : '1'));
    Dm.click(); ok('the demo switch back: '+demoEnabled(), demoEnabled()===d0);
    const Ls=$('spaceOpsLesson'), l0=spaceLessonDbg(); Ls.click();
    ok('the lesson switch: '+JSON.stringify({ was:l0, now:spaceLessonDbg(), stored:stored('lesson') }), spaceLessonDbg()===!l0 && stored('lesson')===(l0 ? '0' : '1') && Ls.classList.contains('on')===!l0);
    Ls.click();
    /* SPACE-16: busy hours — the switch shows only while the lesson is on, and is stored */
    { const Sh=$('spaceOpsShort'), s0=Sh.classList.contains('on'); Sh.click();
      ok('busy hours: '+JSON.stringify({ was:s0, lit:Sh.classList.contains('on'), stored:stored('short'), shown:!Sh.hidden, lesson:spaceLessonDbg() }), Sh.classList.contains('on')===!s0 && stored('short')===(s0 ? '0' : '1') && Sh.hidden===!spaceLessonDbg());
      Sh.click(); }
    /* SPACE-18: the look — one button per theme, the picked one lit, on the root, stored; the interface accent follows it. CONTROL: the accent
       under «Beam» differs from «Gallery» (a switch that changed nothing would pass the rest) */
    { const th0=themeOf(), had=localStorage.getItem(nsKey(THEME_KEY)), bk0=backdropOf(), hadB=localStorage.getItem(nsKey(BACKDROP_KEY)), acc=()=>getComputedStyle(document.documentElement).getPropertyValue('--night-brand').trim();
      const B=[...$('spaceOpsLook').children], by=id=>B.find(b=>b.dataset.id===id);
      try{
        ok('the look buttons: '+B.map(b=>b.dataset.id+'='+b.textContent).join(' '), B.length===THEMES.length && B.every(b=>b.textContent===t('space.theme.'+b.dataset.id)) && B.filter(b=>b.classList.contains('on')).length===1);
        by('beam').click(); const aB=acc(); by('gallery').click(); const aG=acc();
        ok('CONTROL: the accent is the same in both looks: '+aB, aB!==aG);
        ok('the look «gallery»: '+JSON.stringify({ root:document.documentElement.dataset.spaceTheme, stored:localStorage.getItem(nsKey(THEME_KEY)), lit:by('gallery').classList.contains('on'), acc:aG }),
          document.documentElement.dataset.spaceTheme==='gallery' && localStorage.getItem(nsKey(THEME_KEY))==='gallery' && by('gallery').classList.contains('on') && !by('beam').classList.contains('on'));
        /* step 3: the background — the live room by default, the plain light when chosen (the settings read both as the room's); a look
           change alone never changes the background */
        const ask0=hooks.scene.of(); hooks.scene.set('forest');   // the room's picture asked (the runner starts on Dark), then put back
        const K=[...$('spaceOpsBack').children], kb=id=>K.find(b=>b.dataset.id===id);
        kb('room').click(); const bg1=backgroundOf(); by('beam').click(); const bg2=backgroundOf(); kb('stage').click(); const bg3=backgroundOf(); by('gallery').click(); const bg4=backgroundOf(); kb('room').click(); const bg5=backgroundOf();
        ok('the background per choice: '+JSON.stringify({ room:bg1, roomBeam:bg2, stage:bg3, stageGallery:bg4, back:bg5, root:document.documentElement.dataset.spaceBg, stored:localStorage.getItem(nsKey(BACKDROP_KEY)) }),
          bg1==='forest' && bg2==='forest' && bg3==='stage' && bg4==='stage' && bg5==='forest' && document.documentElement.dataset.spaceBg==='room' && localStorage.getItem(nsKey(BACKDROP_KEY))==='room' && hooks.scene.of()==='forest');
        hooks.scene.set(ask0);
      } finally { themeSet(th0); backdropSet(bk0); if(had==null) localStorage.removeItem(nsKey(THEME_KEY)); else localStorage.setItem(nsKey(THEME_KEY), had);
        if(hadB==null) localStorage.removeItem(nsKey(BACKDROP_KEY)); else localStorage.setItem(nsKey(BACKDROP_KEY), hadB); } }
    /* the music level (the stand keeps its idle share) and the language */
    const M=$('spaceOpsMusic'); M.value='0.3'; M.dispatchEvent(new Event('input'));
    const k=spaceMusicDbg().idle ? STAND.idleMusic : 1, v=bedVolumeOf();
    ok(`the music level: stored ${localStorage.getItem(MUSIC_KEYS.vol)}, playing ${v} (× ${k})`, localStorage.getItem(MUSIC_KEYS.vol)==='0.3' && Math.abs(v-0.3*k)<1e-6);
    const to= lang0==='ru' ? 'en' : 'ru', Lg=$('spaceOpsLang'); Lg.value=to; Lg.dispatchEvent(new Event('change')); await frames(2);
    ok('the language: '+JSON.stringify({ lang, title:$('spaceOpsTitle').textContent, opts:Lg.options.length }), lang===to && $('spaceOpsTitle').textContent===t('space.ops.title') && Lg.options.length===8);
    setLang(lang0); await frames(2);
    /* SPACE-10: the client's logo through the panel's own file door — scaled into its bounds, stored under this app's name, large while waiting
       and smaller in play; Remove takes it away. CONTROL: a text file is refused and changes nothing */
    { const put=f=>{ const I=$('spaceOpsLogoIn'), dt=new DataTransfer(); dt.items.add(f); I.files=dt.files; I.dispatchEvent(new Event('change')); };
      const c=document.createElement('canvas'); c.width=1600; c.height=400; const g=c.getContext('2d'); g.fillStyle='#e04'; g.fillRect(0,0,1600,400); g.fillStyle='#fff'; g.fillRect(100,100,1400,200);
      const blob=await new Promise(r=>c.toBlob(r, 'image/png')), had=logoOf();
      put(new File(['not a picture'], 'logo.txt', { type:'text/plain' })); await frames(3);
      ok('CONTROL: a text file was taken as the logo: '+JSON.stringify({ bad:opsDbg().bad, stored:logoOf()!==had }), opsDbg().bad && logoOf()===had && !$('spaceOpsLogoBad').hidden);
      put(new File([blob], 'logo.png', { type:'image/png' }));
      const took=await until(()=>!!logoOf() && !$('spaceLogo').hidden && $('spaceLogo').naturalWidth>0, 4000), L=$('spaceLogo');
      ok('the logo did not take within 4 s: '+JSON.stringify({ stored:(logoOf()||'').slice(0,22), key:nsKey(LOGO.key), shown:!L.hidden }), took && logoOf().startsWith('data:image/') && nsKey(LOGO.key)!==LOGO.key && localStorage.getItem(nsKey(LOGO.key))===logoOf());
      ok(`the logo not scaled into ${LOGO.maxW}×${LOGO.maxH}: ${L.naturalWidth}×${L.naturalHeight}`, L.naturalWidth===LOGO.maxW && L.naturalHeight===LOGO.maxW/4);
      ok('the panel does not show the logo or its Remove', !$('spaceOpsLogoPic').hidden && !$('spaceOpsLogoOff').hidden && $('spaceOpsLogoBad').hidden);
      const r0=L.getBoundingClientRect();
      ok(`the logo while waiting: ${[r0.left, r0.top, r0.width, r0.height].map(Math.round)} (top-right, on screen)`, standWaiting() && r0.height>0 && r0.right<=innerWidth && r0.top>=0 && r0.left>innerWidth/2 && r0.bottom<innerHeight/3);
      logoKept={ url:logoOf(), h:r0.height }; notes.push(`logo ${L.naturalWidth}×${L.naturalHeight}: waiting ${Math.round(r0.width)}×${Math.round(r0.height)}`);
      $('spaceOpsLogoOff').click();
      ok('Remove left the logo: '+JSON.stringify({ stored:!!logoOf(), shown:!L.hidden }), !logoOf() && L.hidden && $('spaceOpsLogoOff').hidden); }
    /* SPACE-18 step 4: five tabs, one pane shown at a time; every setting of the stand inside the panel (the moved controls among them), none left
       in the inherited card; mood and music listed. CONTROL: two panes shown at once are seen as two */
    { const shownPanes=()=>[...P.querySelectorAll('[data-pane]')].filter(x=>getComputedStyle(x).visibility!=='hidden' && !x.hidden).map(x=>x.dataset.pane);
      const per=OPS_TABS.map(k=>{ $('spaceOpsTab-'+k).click(); return shownPanes().join('+'); });
      ok('one pane per tab: '+per.join(' '), per.join()===OPS_TABS.join() && $('spaceOpsTab-report').getAttribute('aria-selected')==='true');
      const other=P.querySelector('[data-pane="stand"]'); other.hidden=false; const two=shownPanes().length; other.hidden=true;
      ok('CONTROL: two panes shown at once counted as '+two, two===2);
      const IDS=['spaceOpsLook','spaceOpsRoom','spaceOpsLogoPick','spaceOpsLang','nightQualSeg','spaceOpsFs','spaceOpsSound','spaceOpsMood','spaceOpsBed','spaceOpsMusic','nightRoomSound','nightMusicAnswerTg','spaceOpsNotes',
        'spaceOpsDemo','spaceOpsLesson','spaceOpsShort','nightDotsSeg','nightFieldTg','nightCalGo','nightCamSeg','nightTravel','nightFxSens','nightCalReset','spaceOpsSave','nightLicences','nightWrite',
        'spaceOpsBack','spaceOpsLogoOff','spaceOpsMoodRow','spaceEq-low','spaceEq-mid','spaceEq-high','spaceOpsEq','spaceOpsClear','nightCalResetYes','spaceOpsQRoom','spaceOpsQSound','spaceOpsQMusic'];
      const out=IDS.filter(id=>!$(id) || !P.contains($(id))), left=IDS.filter(id=>$(id) && $('nightInfo').contains($(id)));
      ok('settings outside the panel: '+JSON.stringify({ out, left }), !out.length && !left.length);
      ok('mood and music not listed: '+JSON.stringify({ mood:$('spaceOpsMood').children.length, music:[...$('spaceOpsBed').children].map(b=>b.textContent) }), $('spaceOpsBed').children.length===4 && [...$('spaceOpsBed').children].every(b=>b.textContent && !/night\./.test(b.textContent)) && ($('spaceOpsMoodRow').hidden || $('spaceOpsMood').children.length>=2));
      ok('the More button is still there', !$('spaceOpsMore'));
      notes.push('tabs '+per.length); }
    /* SPACE-18 step 5: the start page — the look's light in its own canvas behind the card, stopped once the stand runs; the privacy line, its
       notice (rule #33) and the way to the panel in the card's footer; on a wide screen the light's floor ring clear of a TV's 720 px card.
       CONTROL: the live backdrop's own place (the waiting screen's) does fall under that card */
    { const S=$('start'), C=$('spaceStartBg'), F=S.querySelector('.startFoot'), card=S.querySelector('.startCard');
      ok('the start canvas: '+JSON.stringify({ inStart:!!C && S.contains(C), beforeCard:!!(C && card && (C.compareDocumentPosition(card) & 4)) }), !!C && S.contains(C) && !!(C.compareDocumentPosition(card) & 4));
      ok('the start canvas still drawing while the stand runs: '+JSON.stringify(startBgDbg()), !S.classList.contains('on') && !startBgDbg().on);
      ok('the footer misses the privacy line, its notice or the panel hint', !!F && F.contains($('nightPrivacyLine')) && F.contains($('privacyNote')) && !!F.querySelector('.space-ops-hint'));
      const W=1920, H=1080, cardR=W/2+360, ring=L=>L.cx-L.fw/2, side=stageLayout(W, H, 'side'), live=stageLayout(W, H);
      ok('the start light’s ring under the card: '+Math.round(ring(side))+' ≤ '+cardR, ring(side)>cardR && side.cx+side.fw/2<=W);
      ok('CONTROL: the waiting screen’s ring is clear of the card too ('+Math.round(ring(live))+')', ring(live)<cardR);
      notes.push('start ring from '+Math.round(ring(side))+' px'); }
    /* Escape closes the panel */ window.dispatchEvent(new KeyboardEvent('keydown', { key:'Escape' }));
    ok('Escape did not close the panel', !opsDbg().open && P.hidden);
    ok('the panel closes by itself after 30–120 s: '+OPS.idleMs, OPS.idleMs>=30000 && OPS.idleMs<=120000);
    notes.push(`panel: ${S.length} sounds, ${$('spaceOpsRoom').children.length} rooms, idle close ${OPS.idleMs/1000} s`);
  } finally{
    opsShow(false); standHandsDbg(null); if(logoOf()) logoClear(); spaceTimbreDbg(tim0); spaceLessonDbg(lesson0); if(lang!==lang0) setLang(lang0);
    if(demoEnabled()!==demo0) $('spaceOpsDemo').click();
    for(const n of Object.keys(was)) if(was[n]==null) localStorage.removeItem(key(n)); else localStorage.setItem(key(n), was[n]);
    { const M=$('spaceOpsMusic'); M.value=m0; M.dispatchEvent(new Event('input')); }   // the level that played before
    if(music0==null) localStorage.removeItem(MUSIC_KEYS.vol); else localStorage.setItem(MUSIC_KEYS.vol, music0);
  }
}
/* SPACE-11 — the counter in the page: a player (the stand's new player until its reset) adds one player, their time in play and their notes
   to today's numbers, stored under this app's name; the panel shows them; «Save the report» makes the file; «Clear» clears on a second tap
   only. CONTROLS: a touch shorter than minMs adds no player; one tap on «Clear» clears nothing. A clock of its own (a fixed day); the stored
   counts put back after. */
async function checkCount(ok, notes, $){
  const key=nsKey(COUNT_KEY), was=localStorage.getItem(key), day='2026-12-08', P=()=>countDbg().today;
  try{
    countDbg({ clock:()=>new Date(2026, 11, 8, 14, 30) });
    standHandsDbg(0); await until(()=>standWaiting(), STAND.hintMs+2000); standResetDbg(); countClear();
    ok('the key is this app’s own: '+key, key!==COUNT_KEY && key.includes('.space.'));
    standHandsDbg(1); const began=await until(()=>!!countDbg().cur, 2000), t0=performance.now();
    await wait(400); for(let i=0;i<3;i++) BUS.push('notes', { kind:'on', role:'ld', owner:'probe' }); BUS.push('notes', { kind:'off', role:'ld', owner:'probe' });
    await wait(1800); standHandsDbg(0); const t1=performance.now(); await frames(2); standResetDbg(); await frames(2);
    const c=P();
    ok('a player did not start a count: '+JSON.stringify(countDbg().cur), began);
    ok(`one player: ${JSON.stringify(c)} in ${Math.round(t1-t0)} ms`, c.players===1 && c.notes===3 && c.ms>=COUNT.minMs && c.ms<=t1-t0+300 && c.longest===c.ms);
    const st=countParse(countDbg().stored);
    ok('stored under this app’s name: '+Object.keys(st.days), !!st.days[day] && st.days[day].players===1 && st.days[day].hours[14]===1);
    standHandsDbg(1); await until(()=>!!countDbg().cur, 2000); await wait(300); standHandsDbg(0); await frames(2); standResetDbg(); await frames(2);
    ok('CONTROL: a touch shorter than minMs counted as a player: '+P().players, P().players===1);
    opsShow(true); await frames(2);
    ok('the panel’s numbers: «'+$('spaceOpsStats').textContent+'»', $('spaceOpsStats').textContent===t('space.ops.stats', { n:1, m:(c.ms/60000).toFixed(1), l:(c.longest/60000).toFixed(1) }));
    const s0=countDbg().saved; $('spaceOpsSave').click();
    ok('«Save the report» made no file: '+countDbg().saved, countDbg().saved===s0+1);
    const csv=countCsv(countParse(countDbg().stored), 'x').split('\r\n');
    ok('the report’s day row: '+csv.find(l=>l.startsWith(day)), csv.some(l=>l.startsWith(day+',1,')) && csv.some(l=>l.startsWith(day+',14:00,1,')));
    $('spaceOpsClear').click(); await frames(1);
    ok('CONTROL: one tap on «Clear» cleared: '+P().players+' «'+$('spaceOpsClear').textContent+'»', P().players===1 && $('spaceOpsClear').textContent===t('space.ops.clearSure'));
    $('spaceOpsClear').click(); await frames(1);
    ok('the second tap did not clear: '+P().players, P().players===0 && $('spaceOpsClear').textContent===t('space.ops.clear'));
    notes.push(`counter: one player ${(c.ms/1000).toFixed(1)} s, ${c.notes} notes; report ${csv.length} lines`);
  } finally{ opsShow(false); standHandsDbg(null); countDbg({ clock:null }); countClear(); if(was==null) localStorage.removeItem(key); else localStorage.setItem(key, was); countDbg({ reload:true }); }
}
/* SPACE-12 — burn-in care: while waiting the still words drift (a slow animation; none in play); after restEveryMs with nobody there they rest
   (fade out) for restMs and come back. CONTROL: just before restEveryMs nothing rests. */
async function checkRest(ok, notes, $){
  const T=$('spaceWaitText'), anim=()=>getComputedStyle(T).animationName;
  try{
    standHandsDbg(0); await until(()=>standWaiting(), STAND.hintMs+2000);
    ok('the waiting words do not drift: '+anim()+' '+getComputedStyle(T).animationDuration, anim()==='space-drift' && parseFloat(getComputedStyle(T).animationDuration)>=300);
    standAwayDbg(STAND.restEveryMs-2000); await frames(3);
    ok('CONTROL: resting before restEveryMs', !standDbg().resting && !document.body.classList.contains('space-rest'));
    standAwayDbg(STAND.restEveryMs+10); await frames(3);
    const gone=await until(()=>+getComputedStyle(T).opacity<0.05, 7000);
    ok('the words did not rest: '+JSON.stringify({ resting:standDbg().resting, opacity:getComputedStyle(T).opacity }), standDbg().resting && gone);
    standAwayDbg(STAND.restEveryMs+STAND.restMs+10); await frames(3);
    ok('the words did not come back after restMs', !standDbg().resting && await until(()=>+getComputedStyle(T).opacity>0.95, 7000));
    standHandsDbg(1); await until(()=>!standWaiting(), 2000); await frames(2);
    ok('the words drift in play: '+anim(), anim()==='none');
    /* SPACE-21: in play the picture itself drifts — the room and the 2D canvas together (one animation), a touch larger than the screen, the
       margin above the drift on both axes; the bars and the logo drift too. CONTROL: at scale 1 the drift would show an edge */
    { const css=e=>e ? getComputedStyle(e) : null, R=css(document.getElementById('scene')), C=css(document.getElementById('canvas')), L=css(document.querySelector('#nightShell .space-logo')), B=css(document.querySelector('#nightShell .night-bars'));
      const root=getComputedStyle(document.documentElement), sc=parseFloat(root.getPropertyValue('--space-drift-scale')), dx=parseFloat(root.getPropertyValue('--space-drift-x'))/100, dy=parseFloat(root.getPropertyValue('--space-drift-y'))/100;
      const moving=[['canvas', C], ['scene', R], ['logo', L], ['bars', B]].filter(([, s])=>s).map(([n, s])=>n+':'+s.animationName);
      ok('in play something holds still: '+moving.join(' '), moving.length>=3 && moving.every(x=>x.endsWith(':space-drift')) && (!R || R.scale===C.scale) && parseFloat(C.scale)===sc);
      const margin=k=>(k-1)/2;
      ok('the drift shows an edge: margin '+margin(sc)+' vs '+dx+' × '+dy, margin(sc)>dx && margin(sc)>dy);
      ok('CONTROL: at scale 1 the edge would be hidden', !(margin(1)>dx));
      /* one clock: the room and the 2D canvas stand at the same place of the drift; CONTROL: the 2D canvas's drift restarted (as a new canvas
         would be) is seen apart, and pinned again it rejoins */
      const at=id=>{ const e=document.getElementById(id), a=e && e.getAnimations().find(x=>x.animationName==='space-drift'); return a ? a.currentTime : null; }, a2=document.getElementById('canvas').getAnimations().find(x=>x.animationName==='space-drift');
      if(document.getElementById('scene')) ok('the room and the 2D canvas drift apart: '+Math.round(at('scene'))+' / '+Math.round(at('canvas'))+' ms', Math.abs(at('scene')-at('canvas'))<50);
      a2.startTime=document.timeline.currentTime; const apart=Math.abs(at('canvas')-a2.timeline.currentTime)>1000 || at('canvas')<1000; driftPin();
      ok('CONTROL: a restarted drift not seen, or not pinned back: '+JSON.stringify({ apart, now:Math.round(at('canvas')) }), apart && Math.abs(at('canvas')-document.timeline.currentTime)<50); }
    /* SPACE-22: the launcher's start and the once-a-day fresh start — only with ?autostart (this probe page has none: nothing ran); the law:
       after 20 h, 03:00–06:00, 10 quiet minutes, or after 48 h at any hour. CONTROL: a law without the hour would reload at noon */
    { const A=autostartDbg(), Nd=nightlyDbg(), H=3600e3, M=60e3, cases=[[21*H,4,11*M,true],[21*H,4,9*M,false],[21*H,12,30*M,false],[19*H,4,30*M,false],[49*H,14,11*M,true],[49*H,14,5*M,false],[20*H,6,30*M,false]];
      ok('without ?autostart something started or reloads: '+JSON.stringify({ A, Nd }), !A.asked && !A.clicked && !A.tested && !Nd.asked && !Nd.due);
      const bad=cases.filter(([u,h,q,w])=>nightlyDue(u,h,q)!==w); ok('the once-a-day law: '+JSON.stringify(bad), !bad.length);
      ok('CONTROL: a law without the hour not caught', nightlyDue(21*H,12,30*M,{ ...NIGHTLY, from:0, to:24 })===true); }
    /* SPACE-25: always the maximum — a fresh stand (this runner's browser stores nothing) plays at Detailed; nothing steps down by itself (a lost
       context reopens at its level; a weak GPU's first visit stores nothing); the operator's choice still reads. CONTROL: a stored Standard reads Standard */
    { const L=sceneLostDbg(); ok(`the stand's quality: default ${SCENE_LEVEL_DEFAULT}, now ${qualityOf()}, lost-context step down ${L.stepDown}, first GPU ${JSON.stringify(firstGpu)}`,
        SCENE_LEVEL_DEFAULT==='full' && qualityOf()==='full' && L.stepDown===false && (!firstGpu || firstGpu.light===false));
      ok('CONTROL: a stored Standard did not read as Standard', qualityFrom('0', 'reduced')==='reduced'); }
    /* SPACE-26: no words on the players' screen — core's «too dark» hint (its real path: 8 fps frames from a camera that granted 30) and a
       Bluetooth hint are noted for the operator and never shown; a stopped camera and a new version go to the panel's list, not the notice line;
       a new version stops nothing. CONTROL: the panel's box lists them, and hides once all is well */
    { const vis=id=>{ const e=document.getElementById(id); return !!e && !e.hidden && getComputedStyle(e).display!=='none'; }, tick=()=>new Promise(r=>setTimeout(r, 0));
      healthClearDbg(); const fr=[]; for(let k=0;k<60;k++) fr.push(1000+k*125);
      const D=darkDbg(fr, 30); await tick(); const H=healthDbg(), darkOn=document.body.classList.contains('dark-on'), shown=vis('darkHint'); darkHideDbg();
      ok('the «too dark» hint: '+JSON.stringify({ at:D.at, dark:H.dark, shown, darkOn }), D.at>=0 && !!H.dark && H.dark.n>=7 && H.dark.n<=9 && !shown && !darkOn);
      const w=document.getElementById('latWarn'), wt=document.getElementById('latWarnTx'); wt.textContent='Bluetooth: 180 ms'; w.classList.add('on'); await tick();
      const bt=healthDbg().bt; ok('the Bluetooth hint: '+JSON.stringify({ bt, shown:vis('latWarn') }), !!bt && bt.n===180 && !vis('latWarn'));
      noticeShow('update', 'night.update.ready', ()=>{}); const up=noticeOf(); noticeShow('camera', 'night.cam.lost', ()=>{}); const cam=noticeOf(), N=noticeDbg(), I=healthDbg().items;
      ok('a new version / a stopped camera: '+JSON.stringify({ up, cam, N, I }), up===null && cam==='camera' && !N.onScreen && !vis('nightNotice') && I.includes('space.health.update') && I.includes('space.health.camera') && I.includes('space.health.dark') && I.includes('space.health.bt'));
      healthRender(); const box=document.getElementById('spaceOpsHealth'), listed=!box.hidden, rows=document.querySelectorAll('#spaceOpsHealthList li').length;
      noticeHide('update'); noticeHide('camera'); healthClearDbg(); healthRender();
      ok('CONTROL: the panel did not list them, or kept the box once all was well: '+JSON.stringify({ listed, rows, after:!box.hidden }), listed && rows===4 && box.hidden); }
    /* SPACE-27: the operator's console — six pages, «Now» first; every control of the stand on its page, seen and inside the console (CONTROL: one
       put out of sight is caught); the quick copies on «Now» move the very settings of «Sound» and «Screen»; the big numbers are today's counts;
       the stand's state in four lines; the menu's badge counts what needs attention and opening the console with something listed shows «Now»;
       «Got it» puts a noted hint away; the clock ticks only while the console is open */
    { const $=id=>document.getElementById(id), C=$('spaceOps'), tab0=opsDbg().tab, music0=$('spaceOpsMusic').value;
      try{ opsShow(true);
        ok('the pages: '+OPS_TABS.join(), OPS_TABS.length===6 && OPS_TABS[0]==='now' && OPS_TABS.every(k=>$('spaceOpsTab-'+k) && $('spaceOpsPane-'+k)));
        const seen=el=>{ const r=el.getBoundingClientRect(), c=C.getBoundingClientRect(); return r.width>0 && r.height>0 && r.left>=c.left-1 && r.right<=c.right+1; };
        const IDS=['spaceOpsLook','spaceOpsRoom','spaceOpsBack','spaceOpsLogoPick','spaceOpsLang','nightQualSeg','spaceOpsSound','spaceOpsMood','spaceOpsBed','spaceOpsMusic','nightMusicAnswerTg','spaceOpsNotes',
          'spaceOpsRotate','spaceOpsEq','spaceEq-low','spaceEq-mid','spaceEq-high','spaceOpsDemo','spaceOpsLesson','nightDotsSeg','nightFieldTg','nightCalGo','nightTravel','nightFxSens','nightCalReset',
          'spaceOpsSave','spaceOpsClear','nightLicences','nightWrite','spaceOpsQRoom','spaceOpsQSound','spaceOpsQMusic','spaceOpsToReport','spaceOpsDone','spaceOpsClose',
          'spaceOpsBrand','spaceOpsBrandIn','spaceOpsW1','spaceOpsW2','spaceOpsWSub','spaceOpsHours','spaceOpsFrom','spaceOpsTo','spaceOpsPinIn','spaceOpsPinSet','spaceOpsCheck'];   // SPACE-28
        const lost=[]; for(const id of IDS){ const el=$(id), pane=el && el.closest('[data-pane]'); if(pane) opsTab(pane.dataset.pane); await frames(1);
          const off=el && el.closest('[hidden]'); if(!el || (!off && !seen(el))) lost.push(id); }
        ok('controls not seen on their page: '+JSON.stringify(lost), !lost.length);
        { opsTab('sound'); const el=$('spaceOpsNotes'); el.style.setProperty('display', 'none', 'important'); const caught=!seen(el); el.style.removeProperty('display'); ok('CONTROL: a control out of sight was seen', caught); }
        opsTab('now'); await frames(1);
        { const Q=[...$('spaceOpsQSound').children], cur=Q.find(b=>b.classList.contains('on')), other=Q.find(b=>!b.classList.contains('on'));
          if(other){ other.click(); await frames(1);
            const main=[...$('spaceOpsSound').children].find(b=>b.classList.contains('on'));
            ok('the quick instrument: '+JSON.stringify({ picked:other.dataset.id, sound:main && main.dataset.id }), !!main && main.dataset.id===other.dataset.id);
            cur.click(); await frames(1); } }
        { const QM=$('spaceOpsQMusic'); QM.value='0.35'; QM.dispatchEvent(new Event('input'));
          ok('the quick music level: '+JSON.stringify({ quick:QM.value, sound:$('spaceOpsMusic').value, stored:localStorage.getItem(MUSIC_KEYS.vol) }), $('spaceOpsMusic').value==='0.35' && Math.abs(+localStorage.getItem(MUSIC_KEYS.vol)-0.35)<1e-6);
          QM.value=music0; QM.dispatchEvent(new Event('input')); }
        { const c=countDbg().today, big=[$('spaceOpsBigN').textContent, $('spaceOpsBigM').textContent, $('spaceOpsBigL').textContent];
          ok('the big numbers: '+JSON.stringify(big), big[0]===String(c.players) && big[1]===opsSpan(c.ms) && big[2]===opsSpan(c.longest) && !/space\./.test(big.join()));
          ok('the time words: '+[opsSpan(0), opsSpan(390000), opsSpan(8040000)].join(' | '), opsSpan(390000)===t('space.ops.min', { m:(6.5).toLocaleString(lang) }) && opsSpan(8040000)===t('space.ops.hm', { h:2, m:14 })); }
        { const S=opsState(), L=[...$('spaceOpsState').children].map(li=>li.textContent);
          ok('the stand\'s state: '+JSON.stringify(L), S.length===4 && L.length===4 && S[0].key.startsWith('space.state.cam') && S[1].key==='space.state.sound' && S[2].key==='space.state.ver' && S[3].key==='space.state.quality' && !L.some(x=>/space\.|\{/.test(x))); }
        { healthClearDbg(); opsShow(false); opsTab('sound'); opsShow(true); const none=$('spaceOpsBadge').hidden, kept=opsDbg().tab;
          noticeShow('camera', 'night.cam.lost', ()=>{}); opsShow(false); opsShow(true); const badge=$('spaceOpsBadge').textContent, shown=!$('spaceOpsBadge').hidden, onNow=opsDbg().tab;
          const St=opsState(); noticeHide('camera');
          ok('the badge and the page opened: '+JSON.stringify({ none, kept, badge, shown, onNow, cam:St[0].key }), none && kept==='sound' && shown && badge==='1' && onNow==='now' && St[0].key==='space.state.camOff');
          const fr=[]; for(let k=0;k<60;k++) fr.push(1000+k*125); darkDbg(fr, 30); await new Promise(r=>setTimeout(r, 0)); darkHideDbg();
          const it=healthItems().find(i=>i.key==='space.health.dark'); const had=!!it && it.btn==='space.health.ok'; if(it) it.run();
          ok('«Got it» on the dark hint: '+JSON.stringify({ had, left:healthDbg().dark }), had && healthDbg().dark===null); }
        ok('the clock does not tick while open', opsDbg().ticking);
      } finally{ opsShow(false); opsTab(tab0); healthClearDbg(); }
      ok('the clock still ticks after closing', !opsDbg().ticking); }
    await checkKit(ok, notes);   // SPACE-28
    await checkLic(ok);   // SPACE-31
    await checkPrep(ok);   // SPACE-32
    await checkCtl(ok);   // SPACE-33
    notes.push(`rest every ${STAND.restEveryMs/60000} min for ${STAND.restMs/1000} s; drift ${getComputedStyle(document.documentElement).getPropertyValue('--space-drift-t').trim()}`);
  } finally{ standHandsDbg(null); }
}
