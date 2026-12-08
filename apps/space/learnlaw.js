/* NIGHT-17 (a copy of Light's LIGHT-30/31 law; part 2's «reverb» is Night's «depth») — THE IN-PLAY LESSON'S LAW (pure, no DOM): steps the person
   does with their own hands while Night plays as always.
   Part 1 — raise (the playing hand is seen whole) → pinch (a first note) → fingers (every finger that has a note here) → height (notes in three
   bands) → `done`: the choice (go on / play; left alone, it ends). Part 2 (LIGHT-31) — volume → depth (the sounding hand moved until the value
   changed enough) → effects (the effects hand's first finger) → fxmore (any other finger) → menu (the hands leave; then the buttons are named until
   a tap or the hands come back). A step passes by itself when it is done; `help` says what is wrong after a while; no step holds a person for long.
   x (per frame) = { dt, hand: null | { whole, size (palm / picture height), note, fingers:[sounding], bands:[…], vol, depth (null: silent) },
   other (only the other hand is in view), k (fingers that have a note here), fx: null | { amts:{ finger:value } (the pinched ones) },
   nofx (no hand does effects), any (a hand in view), ctl (the buttons show), more / tap (the person's choice / tap this frame) }.
   SPACE-6: a stand's lesson (learnNew(step, true)) runs LEARN.stand — part 1, then the effects hand (echo, then the other two fingers; SPACE-8) — with no choice: each step passes by
   itself after standStepMs, `done` («You are playing!») ends after standDoneMs. Busy hours (learnNew(step, 'short')): raise → pinch → the echo, each
   step passing after standShortMs at most. */
export const LEARN=Object.freeze({ steps:Object.freeze(['raise','pinch','fingers','height']), more:Object.freeze(['volume','depth','effects','fxmore','menu']),
  stand:Object.freeze(['raise','pinch','fingers','height','effects','fxmore']), standStepMs:15000, standDoneMs:3000,   // SPACE-6: each new player at a stand
  standShort:Object.freeze(['raise','pinch','effects']), standShortMs:8000,   // the operator's «busy hours»: about half a minute
  minMs:1200, seenMs:500, okMs:900, doneMs:12000, bands:3, helpMs:7000, badMs:1300, awayMs:2500, noHandMs:9000, limitMs:26000, moreMs:40000, menuMs:20000, menuMinMs:1500,
  near:0.55, edge:0.15, far:0.045, need:Object.freeze({ volume:0.4, depth:0.3, effects:0.25, fxmore:0.2 }) });
export const learnNew=(step='raise', stand=false)=>({ step, stand, t:0, held:0, seen:0, bad:0, away:0, ok:0, got:[], help:null, quiet:0, carry:null, rng:{}, prog:0, shown:0 });
const isFx=s=>s==='effects' || s==='fxmore';
/* a stand's steps and the longest each may hold a player */
export const standPlan=st=> st.stand==='short' ? LEARN.standShort : LEARN.stand;
const standMs=st=> st.stand==='short' ? LEARN.standShortMs : LEARN.standStepMs;
function next(st, x){
  const P= st.stand ? standPlan(st) : LEARN.steps.includes(st.step) ? LEARN.steps : LEARN.more; let i=P.indexOf(st.step)+1;
  while(x.nofx && isFx(P[i])) i++;
  return learnNew(i<P.length ? P[i] : P===LEARN.more ? 'end' : 'done', st.stand);
}
/* a value's span while it was moved (per key) */
const span=(rng, key, v)=>{ const r=rng[key]; return { ...rng, [key]: r ? [Math.min(r[0],v), Math.max(r[1],v)] : [v,v] }; };
const width=r=> r ? r[1]-r[0] : 0;
export function learnStep(st, x){
  if(st.step==='end') return st;
  const dt=Math.max(0, Math.min(250, +x.dt||0)), h=x.hand, s={ ...st, t:st.t+dt };
  if(s.step==='done' && s.stand) return s.t>=LEARN.standDoneMs ? { ...s, step:'end' } : s;   // SPACE-6: a short «You are playing!», no question
  if(s.step==='done') return x.more ? learnNew(LEARN.more[0]) : s.t>=LEARN.doneMs ? { ...s, step:'end' } : s;
  if(s.ok>0){ s.ok+=dt; return s.ok>=LEARN.okMs ? next(s, x) : s; }   // a short moment of «yes», then the next step
  if(s.step==='menu'){   // the hands leave → the buttons are named; a tap, the hands back or the time ends it
    if(s.shown>0 ? x.tap || (!x.ctl && s.shown>=LEARN.menuMinMs) || s.shown>=LEARN.menuMs : s.t>=LEARN.moreMs) return { ...s, step:'end' };
    s.shown= x.ctl && !x.any ? s.shown+dt : s.shown; return s; }
  if(h){ s.held+=dt; s.away=0; } else s.away+=dt;
  s.quiet= h && h.note ? 0 : s.quiet+dt;
  /* the founder's trial: a hand seen whole is near enough to play — «farther» only when it does not fit (or nearly fills the picture) */
  const fxs=isFx(s.step), why= !h || fxs ? null : h.size>LEARN.near || (!h.whole && h.size>LEARN.edge) ? 'back' : !h.whole ? 'whole' : h.size<LEARN.far ? 'closer' : null;
  s.bad= why ? s.bad+dt : 0;
  let pass=false;
  if(s.step==='raise'){ s.seen= h && !why ? s.seen+dt : 0; pass= s.seen>=LEARN.seenMs && s.t>=LEARN.minMs; }
  else if(s.step==='pinch'){ if(h && h.note) s.got=[1]; pass= s.got.length>0 && s.t>=LEARN.minMs/2; }
  else if(s.step==='fingers'){ const now=h ? h.fingers : []; s.carry=(s.carry||now).filter(f=>now.includes(f));   // a finger still held from the step before counts once it is played again
    for(const f of now) if(f<x.k && !s.carry.includes(f) && !s.got.includes(f)) s.got=[...s.got, f]; pass= s.got.length>=x.k; }
  else if(s.step==='height'){ if(h) for(const b of h.bands) if(!s.got.includes(b)) s.got=[...s.got, b]; pass= s.got.length>=LEARN.bands; }
  else{   // part 2: how far the value was moved, as a share of what is asked
    if(s.step==='volume' || s.step==='depth'){ const v= h && h.note ? (s.step==='volume' ? h.vol : h.depth) : null; if(v!=null) s.rng=span(s.rng, 'v', v); s.prog=width(s.rng.v); }
    else if(x.fx){ for(const [f,v] of Object.entries(x.fx.amts)) s.rng=span(s.rng, f, v); s.prog= s.step==='effects' ? width(s.rng[0]) : Math.max(width(s.rng[1]), width(s.rng[2]), width(s.rng[3])); }
    s.prog=Math.min(1, s.prog/LEARN.need[s.step]); pass= s.prog>=1 && s.t>=LEARN.minMs;
    if(fxs){ s.seen= x.fx ? 0 : s.seen+dt; s.help= !pass && s.seen>=LEARN.awayMs ? 'fxhand' : null; }
    if(!pass && s.t>=(s.stand ? standMs(s) : LEARN.moreMs)) return next(s, x); }
  if(!fxs) s.help= pass ? null : x.other && !h && s.away>=LEARN.badMs ? 'other' : why && s.bad>=LEARN.badMs ? why
    : !h && s.away>=(s.step==='raise' ? LEARN.noHandMs : LEARN.awayMs) ? 'nohand' : s.step==='pinch' && h && s.quiet>=LEARN.helpMs ? 'near' : null;
  if(pass){ s.ok=1; return s; }
  return (s.stand ? s.held>=standMs(s) : LEARN.steps.includes(s.step) && s.held>=LEARN.limitMs) ? next(s, x) : s;
}
