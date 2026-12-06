/* NIGHT-17 stage 3 — row «NIGHT in-play lesson» (Light's LIGHT-30/31 row, on Night's own copy). (1) The law on an acted hand with its own clock: part 1's
   four steps pass in order and end; nothing passes without the action (CONTROL: an idle hand sees no step passed before its limit); no hand — it
   waits at the first step and says so; the wrong hand, too near, too far and an open pinch each get their own help; a finger held over from the step
   before does not count until it is played again; part 2 (volume, depth, effects, the other fingers, the buttons) by an actor; no effects hand skips
   the effects; the choice left alone ends it. (2) The page: off at first; begun — its line in words (no raw key), the controls hidden, the coaching
   line silent; when it is due (forced to a player's page: a ?probe page never starts it by itself — CONTROL: with nothing stored, the probe page is
   not due): never seen → due, ended → not, a person who played before (the coaching list holds «pinch») → not, «How to play» → due; ended — what it
   taught is seen in the coaching list. (3) The last step on the real page, no hand in view: the controls come, Settings and the clip button are named
   by tags in words, a tap ends it. Every wait has a limit and fails at it. */
import { LEARN, learnNew, learnStep } from '../../../apps/night/learnlaw.js';
import { learnBegin, learnEnd, learnDbg, learnDue, learnWant, learnAutoDbg } from '../../../apps/night/learn.js';
import { coachShown } from '../../../apps/night/coach.js';
import { coachSeen, COACH_KEY } from '../../../apps/night/pure/coach.js';
import { t } from '../../../core/i18n.js';
import { row } from '../core/rows.js';

const HAND={ whole:true, size:0.13, note:false, fingers:[], bands:[] };
const frames=n=>new Promise(r=>{ const f=()=>{ if(--n<=0) r(); else requestAnimationFrame(f); }; requestAnimationFrame(f); });
export async function checkNightLearn(){
  const d=[], notes=[]; let n=0; const ok=(what, c)=>{ n++; if(!c) d.push(what); }, DT=40, $=id=>document.getElementById(id);
  /* an actor: f(step, ms in the step) → { hand, other }; returns the steps' order, their times and every help said */
  const run=(f, ms, k=4, st=learnNew())=>{ let tin=0, at=st.step; const order=[at], helps=new Set(), times={};
    for(let t=0;t<ms && st.step!=='end';t+=DT){ const a=f(st.step, tin, st)||{}; st=learnStep(st, { dt:DT, hand:a.hand||null, other:!!a.other, k }); if(st.help) helps.add(st.help); tin+=DT; if(st.step!==at){ times[at]=tin; at=st.step; tin=0; order.push(at); } }
    return { st, order, helps:[...helps], times }; };
  const play=(fingers, bands)=>({ ...HAND, note:fingers.length>0, fingers, bands });
  const person=(step, t)=> step==='raise' ? { hand:HAND } : step==='pinch' ? { hand:t>1000 ? play([0],[2]) : HAND } : step==='fingers' ? { hand:play([Math.floor(t/600)%4],[2]) } : { hand:play([0],[Math.floor(t/500)%5]) };
  const A=run(person, 60000); ok('a person doing it: '+A.order.join(' → '), A.order.join()==='raise,pinch,fingers,height,done,end'); ok('help said to a person doing it: '+A.helps, !A.helps.length);
  notes.push('a person doing part 1: '+Object.values(A.times).map(v=>(v/1000).toFixed(1)).join(' + ')+' s');
  const I=run(()=>({ hand:HAND }), LEARN.minMs+LEARN.okMs+LEARN.limitMs-500); ok('CONTROL: an idle hand passed '+I.order.join(' → '), I.order.join()==='raise,pinch');
  ok('an open pinch was not helped', I.helps.includes('near'));
  const G=run(()=>({ hand:HAND }), 5*LEARN.limitMs); ok('an idle person is held at '+G.st.step, G.st.step==='end');
  const N=run(()=>({}), 120000); ok(`no hand: ${N.st.step}, help ${N.helps}`, N.st.step==='raise' && N.helps.includes('nohand'));
  for(const [what, hand, other, want] of [['the wrong hand', null, true, 'other'], ['too near', { ...HAND, size:0.6 }, false, 'back'], ['out of the edge', { ...HAND, whole:false }, false, 'whole'], ['too far', { ...HAND, size:0.03 }, false, 'closer']]){
    const r=run(()=>({ hand, other }), 4000); ok(`${what}: ${r.st.step}, help ${r.st.help}`, r.st.step==='raise' && r.st.help===want); }
  { const hold={ ...learnNew(), step:'fingers' }, H1=learnStep(hold, { dt:DT, hand:play([0],[0]), k:4 }), H2=learnStep(learnStep(H1, { dt:DT, hand:HAND, k:4 }), { dt:DT, hand:play([0],[0]), k:4 });
    ok(`a held-over finger: ${H1.got} then ${H2.got}`, !H1.got.length && H2.got.join()==='0'); }
  /* part 2: volume (across), depth (near / far), the effects hand's index (echo), then its middle or ring finger; the buttons */
  const run2=(f, ms, o={})=>{ let s=learnNew(o.from||'volume'), tin=0, at=s.step; const order=[at], helps=new Set();
    for(let t=0;t<ms && s.step!=='end';t+=DT){ s=learnStep(s, { dt:DT, hand:null, k:4, fx:null, any:false, ctl:false, ...f(s.step, tin, s) }); if(s.help) helps.add(s.help); tin+=DT; if(s.step!==at){ at=s.step; tin=0; order.push(at); } }
    return { s, order:order.join(), helps:[...helps] }; };
  const saw=(t,p)=>Math.abs(((t/p)%2)-1);
  const actor=(step, t)=> step==='volume' ? { hand:{ ...play([0],[2]), vol:saw(t,1500), depth:.5 }, any:true } : step==='depth' ? { hand:{ ...play([0],[2]), vol:.5, depth:saw(t,1500) }, any:true }
    : step==='effects' ? { fx:{ amts:{ 0:saw(t,1500) } }, any:true } : step==='fxmore' ? { fx:{ amts:{ 2:saw(t,1500) } }, any:true } : t<800 ? { any:true } : { ctl:true, tap:t>3000 };
  const M=run2(actor, 60000); ok(`part 2: ${M.order}, help ${M.helps}`, M.order==='volume,depth,effects,fxmore,menu,end' && !M.helps.length);
  const X=run2((st,t)=>({ ...actor(st,t), nofx:true }), 60000); ok('no effects hand: '+X.order, X.order==='volume,depth,menu,end');
  const S=run2(()=>({ hand:{ ...play([0],[2]), vol:.5, depth:.5 }, any:true }), LEARN.moreMs-500); ok('CONTROL: an unmoved hand passed '+S.order, S.order==='volume');
  const C0=run2(()=>({}), LEARN.doneMs+500, { from:'done' }), C1=run2((st,t)=>({ more:st==='done' && t>500 }), 1500, { from:'done' }); ok(`the choice: ${C0.s.step}, ${C1.order}`, C0.s.step==='end' && C1.order==='done,volume');
  /* the page */
  const LK='handsong.nightLesson', keep=[LK, COACH_KEY].map(k=>localStorage.getItem(k)), L=$('nightLearn');
  try{
    ok('the lesson is on already', !learnDbg().on && L.hidden);
    localStorage.removeItem(LK); localStorage.removeItem(COACH_KEY);
    ok('CONTROL: a ?probe page with nothing stored is due by itself', !learnAutoDbg(null) || /[?&]learn/.test(location.search));
    const first=learnAutoDbg(true);
    ok('begun: '+JSON.stringify(learnDbg()), learnBegin() && learnDbg().on && !L.hidden && !!learnDbg().a && !/night\.learn/.test(learnDbg().a+learnDbg().b));
    await frames(3);
    ok('the controls show during the lesson', !$('nightShell').classList.contains('show')); ok('a coaching line shows during the lesson: '+coachShown(), !coachShown());
    ok('the step dots: '+$('nightLearnDots').children.length, $('nightLearnDots').children.length===4);
    learnEnd(); const after=learnDue(), taught=coachSeen(localStorage.getItem(COACH_KEY));
    ok('the coaching list after the lesson: '+taught, ['raise','pinch','fingers'].every(x=>taught.includes(x)) && !taught.includes('depth'));
    localStorage.removeItem(LK); localStorage.setItem(COACH_KEY, JSON.stringify(['raise','pinch'])); const played=learnDue();
    learnWant(true); const how=learnDue(); learnWant(false);
    ok(`due: never seen ${first}, seen ${after}, played before ${played}, «How to play» ${how}`, first && !after && !played && how);
    /* the last step: no hand in view → the controls come; the tags name Settings and the clip button; a tap ends it */
    learnBegin('menu'); let tg=[]; const t0=performance.now();
    while(performance.now()-t0<8000){ await frames(2); tg=learnDbg().tags; if(tg.length>=2) break; }
    const want=[t('night.settings'), t('night.clip.rec')];
    ok(`the last step's tags within 8 s: ${tg.join(' · ')||'none'}`, want.every(w=>tg.includes(w)));
    ok('the last step says '+learnDbg().a, learnDbg().a===t('night.learn.menu2'));
    ok('the controls are hidden in the last step', $('nightShell').classList.contains('show'));
    document.body.dispatchEvent(new Event('pointerdown', { bubbles:true })); await frames(3);
    ok('a tap did not end the last step', !learnDbg().on && L.hidden && !$('nightLearnTags').children.length);
    notes.push(`the last step names ${tg.join(', ')}`);
  } catch(e){ d.push('error: '+(e&&e.stack||e)); }
  finally{ learnEnd(); learnAutoDbg(null); [LK, COACH_KEY].forEach((k,i)=>{ if(keep[i]==null) localStorage.removeItem(k); else localStorage.setItem(k, keep[i]); }); }
  ok('ended: something stayed', !learnDbg().on && L.hidden && !document.body.classList.contains('night-learning'));
  return { cases:n, total:d.length, differences:d, notes };
}
row({ at:1009.9721, night:true, name:'NIGHT in-play lesson', drawn:true, run:()=>checkNightLearn(), read:r=>({ cases:r.cases, diff:r.total, list:r.differences, notes:r.notes }) });
