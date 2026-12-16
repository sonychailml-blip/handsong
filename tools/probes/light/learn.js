/* LIGHT-30 row «LIGHT in-play lesson»: (1) the law on an acted hand with its own clock: the four steps pass in order and end; nothing passes without
   the action (CONTROL: an idle hand sees no step passed before its limit); no hand at all — it waits at the first step and says so; the wrong hand,
   too near, too far and an open pinch each get their own help; a finger held over from the step before does not count until it is played again;
   every step lets a person go at its limit. (2) the page: not asked for (no ?learn) — it is off and draws nothing; begun — its line is shown in
   words, the buttons are hidden; ended — all back. JAM-8 — Part 3 (playing with music): the four steps by an actor, «Free» skips the dimmed note,
   CONTROLS: no glow / no second chord / no held dim note pass nothing before the limit; listening stopped ends it; on the page its line is Jam's
   own text and its end keeps its own mark (Light's untouched). */
import { LEARN, learnNew, learnStep } from '../../../apps/light/learnlaw.js';
import { learnBegin, learnEnd, learnDbg, learnDue, learnWant, learnJamDue } from '../../../apps/light/learn.js';
import { t } from '../../../core/i18n.js';
import { jamLoad } from '../../../apps/light/jamdoor.js';

const HAND={ whole:true, size:0.13, note:false, fingers:[], bands:[] };
export async function checkLightLearn(){
  const diffs=[], miss=s=>diffs.push(s), notes=[], DT=40;
  /* an actor: f(step, ms in the step) → { hand, other }; returns the steps' order, their times and every help said */
  const run=(f, ms, k=4, st=learnNew())=>{ let tin=0, at=st.step; const order=[at], helps=new Set(), times={};
    for(let t=0;t<ms && st.step!=='end';t+=DT){ const a=f(st.step, tin, st)||{}; st=learnStep(st, { dt:DT, hand:a.hand||null, other:!!a.other, k }); if(st.help) helps.add(st.help); tin+=DT; if(st.step!==at){ times[at]=tin; at=st.step; tin=0; order.push(at); } }
    return { st, order, helps:[...helps], times }; };
  const play=(fingers, bands)=>({ ...HAND, note:fingers.length>0, fingers, bands });
  const person=(step, t)=> step==='raise' ? { hand:HAND } : step==='pinch' ? { hand:t>1000 ? play([0],[2]) : HAND } : step==='fingers' ? { hand:play([Math.floor(t/600)%4],[2]) } : { hand:play([0],[Math.floor(t/500)%5]) };
  const A=run(person, 60000); if(A.order.join()!=='raise,pinch,fingers,height,done,end') miss('a person doing it: '+A.order.join(' → ')); if(A.helps.length) miss('help said to a person doing it: '+A.helps);
  notes.push('a person doing it: '+Object.values(A.times).map(v=>(v/1000).toFixed(1)).join(' + ')+' s');
  const I=run(step=>({ hand:HAND }), LEARN.minMs+LEARN.okMs+LEARN.limitMs-500); if(I.order.join()!=='raise,pinch') miss('CONTROL: an idle hand passed '+I.order.join(' → '));
  if(!I.helps.includes('near')) miss('an open pinch was not helped');
  const G=run(()=>({ hand:HAND }), 5*LEARN.limitMs); if(G.st.step!=='end') miss('an idle person is held at '+G.st.step);
  const N=run(()=>({}), 120000); if(N.st.step!=='raise' || !N.helps.includes('nohand')) miss(`no hand: ${N.st.step}, help ${N.helps}`);
  for(const [what, hand, other, want] of [['the wrong hand', null, true, 'other'], ['too near', { ...HAND, size:0.6 }, false, 'back'], ['near and cut off', { ...HAND, size:0.36, whole:false }, false, 'back'], ['out of the edge', { ...HAND, whole:false }, false, 'whole'], ['too far', { ...HAND, size:0.03 }, false, 'closer']]){
    const r=run(()=>({ hand, other }), 4000); if(r.st.step!=='raise' || r.st.help!==want) miss(`${what}: ${r.st.step}, help ${r.st.help}`); }
  { const r=run(step=>({ hand:{ ...HAND, size:0.45 } }), 3000); if(r.order[1]!=='pinch' || r.helps.length) miss(`a near hand seen whole: ${r.order}, help ${r.helps}`); }   // the founder's trial
  /* k fingers; a held-over finger */
  const K=run((s,t)=>({ hand:play([Math.floor(t/400)%4],[0]) }), 4000, 3, { ...learnNew(), step:'fingers' }); if(K.order[1]!=='height') miss('three fingers with notes did not pass the step: '+K.order);
  const hold={ ...learnNew(), step:'fingers' }, H1=learnStep(hold, { dt:DT, hand:play([0],[0]), k:4 }), H2=learnStep(learnStep(H1, { dt:DT, hand:HAND, k:4 }), { dt:DT, hand:play([0],[0]), k:4 });
  if(H1.got.length || H2.got.join()!=='0') miss(`a held-over finger: ${H1.got} then ${H2.got}`);
  /* LIGHT-31, part 2: the choice (left alone — it ends; «More» — it goes on), the five steps by an actor, the limits, no effects hand, the menu */
  const run2=(f, ms, o={})=>{ let s=learnNew(o.from||'volume'), tin=0, at=s.step; const order=[at], helps=new Set();
    for(let t=0;t<ms && s.step!=='end';t+=DT){ s=learnStep(s, { dt:DT, hand:null, k:4, fx:null, any:false, ctl:false, ...f(s.step, tin, s) }); if(s.help) helps.add(s.help); tin+=DT; if(s.step!==at){ at=s.step; tin=0; order.push(at); } }
    return { s, order:order.join(), helps:[...helps] }; };
  const saw=(t,d)=>Math.abs(((t/d)%2)-1);
  const actor=(step, t)=> step==='volume' ? { hand:{ ...play([0],[2]), vol:saw(t,1500), rev:.5 }, any:true } : step==='reverb' ? { hand:{ ...play([0],[2]), vol:.5, rev:saw(t,1500) }, any:true }
    : step==='effects' ? { fx:{ amts:{ 0:saw(t,1500) } }, any:true } : step==='fxmore' ? { fx:{ amts:{ 2:saw(t,1500) } }, any:true } : t<800 ? { any:true } : { ctl:true, tap:t>3000 };
  const M=run2(actor, 60000); if(M.order!=='volume,reverb,effects,fxmore,menu,end' || M.helps.length) miss(`part 2: ${M.order}, help ${M.helps}`);
  const X=run2((st,t)=>({ ...actor(st,t), nofx:true }), 60000); if(X.order!=='volume,reverb,menu,end') miss('no effects hand: '+X.order);
  const S=run2(()=>({ hand:{ ...play([0],[2]), vol:.5, rev:.5 }, any:true }), LEARN.moreMs-500); if(S.order!=='volume') miss('CONTROL: an unmoved hand passed '+S.order);
  const Q=run2(()=>({ hand:{ ...HAND, vol:null, rev:null }, any:true }), 10*LEARN.moreMs); if(Q.s.step!=='end' || !Q.helps.includes('fxhand')) miss(`an idle person in part 2: ${Q.s.step}, help ${Q.helps}`);
  const C0=run2(()=>({}), LEARN.doneMs+500, { from:'done' }), C1=run2((st,t)=>({ more:st==='done' && t>500 }), 1500, { from:'done' }); if(C0.s.step!=='end' || C1.order!=='done,volume') miss(`the choice: ${C0.s.step}, ${C1.order}`);
  const V=run2((st,t)=>({ ctl:t<4000, any:t>=4000 }), 9000, { from:'menu' }); if(V.s.step!=='end') miss('the hands back did not end the menu step');
  /* JAM-8: Part 3 — an actor: a chord heard, a glowing note, two chords, a dim note held */
  const J0={ listening:true, chord:true, chordKey:'0:0', glow:false, dim:false, nodim:false, level:'resolve' };
  const jact=(step, t)=> step==='jglow' ? { glow:true } : step==='jfollow' ? { glow:true, chordKey: t<1000 ? '0:0' : '7:0' } : step==='jdim' ? { dim:true } : {};
  const run3=(f, ms, o={})=>{ let s=learnNew(o.from||'jhear'), tin=0, at=s.step; const order=[at], helps=new Set();
    for(let x=0;x<ms && s.step!=='end';x+=DT){ s=learnStep(s, { dt:DT, hand:play([0],[2]), k:4, any:true, jam:{ ...J0, ...(o.jam||{}), ...f(s.step, tin) } }); if(s.help) helps.add(s.help); tin+=DT; if(s.step!==at){ at=s.step; tin=0; order.push(at); } }
    return { s, order:order.join(), helps:[...helps] }; };
  const P3=run3(jact, 40000); if(P3.order!=='jhear,jglow,jfollow,jdim,jend,end' || P3.helps.length) miss(`part 3: ${P3.order}, help ${P3.helps}`);
  const F3=run3(jact, 40000, { jam:{ nodim:true, level:'free' } }); if(F3.order!=='jhear,jglow,jfollow,jend,end') miss('part 3, «Free»: '+F3.order);
  for(const [from, what] of [['jglow','no glowing note'], ['jfollow','one chord only'], ['jdim','no dim note held']]){
    const r=run3((st,x)=> st==='jfollow' ? { glow:true } : {}, LEARN.moreMs-500, { from }); if(r.order!==from) miss(`CONTROL part 3, ${what}: ${r.order}`); }
  const Q3=run3(()=>({ chord:false }), LEARN.jamQuietMs+1000); if(Q3.order!=='jhear' || !Q3.helps.includes('jquiet')) miss(`no chord heard: ${Q3.order}, help ${Q3.helps}`);
  const O3=run3(()=>({ listening:false }), 500, { from:'jglow' }); if(O3.s.step!=='end') miss('listening stopped did not end part 3: '+O3.order);
  /* the page */
  const D0=learnDbg(), vis=()=>getComputedStyle(document.getElementById('lightCtl')).visibility, L=document.getElementById('lightLearn');
  if(D0.on || !L.hidden) miss('the lesson is on already');
  const KEY='handsong.light.lightCards', kept=localStorage.getItem(KEY);   // when it is due: never seen, or asked by «How to play»
  try{ const ok=learnBegin(), D=learnDbg(); if(!ok || !D.on || L.hidden || !D.a || /light\.learn/.test(D.a+D.b)) miss('begun: '+JSON.stringify(D)); if(vis()!=='hidden') miss('the buttons show during the lesson');
    localStorage.removeItem(KEY); const first=learnDue(); learnEnd(); const after=learnDue(); learnWant(true); const how=learnDue(); learnWant(false);
    if(!first || (after && !/[?&]learn/.test(location.search)) || !how) miss(`due: never seen ${first}, seen ${after}, «How to play» ${how}`); }
  finally{ learnEnd(); if(kept==null) localStorage.removeItem(KEY); else localStorage.setItem(KEY, kept); }
  if(learnDbg().on || !L.hidden || vis()!=='visible') miss('ended: something stayed');
  await jamLoad();   // LIGHT-33: part 3's texts come with the listening, loaded on its first use
  { const JK='handsong.light.jamLearn', jk=localStorage.getItem(JK), lk=localStorage.getItem(KEY);
    try{ localStorage.removeItem(JK); const due0=learnJamDue(), ok=learnBegin('jhear'), D=learnDbg();
      if(!ok || !D.on || D.a!==t('jam.learn.jhear') || D.b!==t('jam.learn.jhear.b')) miss('part 3 begun: '+JSON.stringify({ a:D.a, b:D.b, step:D.st && D.st.step }));
      learnEnd(); if(!due0 || learnJamDue() || localStorage.getItem(KEY)!==lk) miss(`part 3's mark: due before ${due0}, after ${learnJamDue()}, Light's mark ${lk} → ${localStorage.getItem(KEY)}`); }
    finally{ learnEnd(); if(jk==null) localStorage.removeItem(JK); else localStorage.setItem(JK, jk); if(lk==null) localStorage.removeItem(KEY); else localStorage.setItem(KEY, lk); } }
  return { pass:!diffs.length, diffs, note:notes.join(' · ') };
}
