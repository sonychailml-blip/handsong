/* LIGHT-30 — THE IN-PLAY LESSON'S LAW (pure, no DOM): steps the person does with their own hands while Light plays as always.
   Part 1 — raise (the playing hand is seen whole) → pinch (a first note) → fingers (every finger that has a note here) → height (notes in three
   bands) → `done`: the choice (go on / play; left alone, it ends). Part 2 (LIGHT-31) — volume → reverb (the sounding hand moved until the value
   changed enough) → effects (the effects hand's first finger) → fxmore (any other finger) → menu (the hands leave; then the buttons are named until
   a tap or the hands come back). A step passes by itself when it is done; `help` says what is wrong after a while; no step holds a person for long.
   x (per frame) = { dt, hand: null | { whole, size (palm / picture height), note, fingers:[sounding], bands:[…], vol, rev (null: silent) },
   other (only the other hand is in view), k (fingers that have a note here), fx: null | { amts:{ finger:value } (the pinched ones) },
   nofx (no hand does effects), any (a hand in view), ctl (the buttons show), more / tap (the person's choice / tap this frame) }.
   JAM-8 — Part 3, PLAYING WITH MUSIC (Jam's own; begins once, the first time Jam listens, and from the Listen sheet): jhear (a chord is heard) →
   jglow (a glowing note — the chord's — played long enough) → jfollow (chord notes played over two different chords) → jdim (a dimmed note held:
   the Help acts; skipped when the Help is «Free», which dims nothing) → jend (a word, then it ends). x.jam = { listening, chord (heard now),
   chordKey, glow (a sounding note is the chord's), dim (a sounding note is dimmed), nodim }. Listening stopped → the part ends. */
export const LEARN=Object.freeze({ steps:Object.freeze(['raise','pinch','fingers','height']), more:Object.freeze(['volume','reverb','effects','fxmore','menu']),
  minMs:1200, seenMs:500, okMs:900, doneMs:12000, bands:3, helpMs:7000, badMs:1300, awayMs:2500, noHandMs:9000, limitMs:26000, moreMs:40000, menuMs:20000, menuMinMs:1500,
  near:0.55, edge:0.15, far:0.045, need:Object.freeze({ volume:0.4, reverb:0.3, effects:0.25, fxmore:0.2 }),
  jam:Object.freeze(['jhear','jglow','jfollow','jdim']), jamNeed:Object.freeze({ hearMs:800, glowMs:700, chords:2, dimMs:700 }), jamQuietMs:8000, jamEndMs:6000 });
export const learnNew=(step='raise')=>({ step, t:0, held:0, seen:0, bad:0, away:0, ok:0, got:[], help:null, quiet:0, carry:null, rng:{}, prog:0, shown:0 });
const isFx=s=>s==='effects' || s==='fxmore';
const isJam=s=>LEARN.jam.includes(s) || s==='jend';
function next(st, x){
  const P= LEARN.steps.includes(st.step) ? LEARN.steps : LEARN.jam.includes(st.step) ? LEARN.jam : LEARN.more; let i=P.indexOf(st.step)+1;
  while((x.nofx && isFx(P[i])) || (P[i]==='jdim' && x.jam && x.jam.nodim)) i++;
  return learnNew(i<P.length ? P[i] : P===LEARN.steps ? 'done' : P===LEARN.jam ? 'jend' : 'end');
}
/* JAM-8: one frame of Part 3 (after the shared «yes» moment) */
function jamStep(s, x, dt){
  const J=x.jam||{}, h=x.hand, N=LEARN.jamNeed;
  if(!J.listening) return { ...s, step:'end' };
  if(s.step==='jend') return s.t>=LEARN.jamEndMs || x.tap ? { ...s, step:'end' } : s;
  s.quiet= J.chord ? 0 : s.quiet+dt; s.away= h ? 0 : s.away+dt;
  let pass=false;
  if(s.step==='jhear'){ s.seen= J.chord ? s.seen+dt : 0; pass= s.seen>=N.hearMs; }
  else if(s.step==='jglow'){ if(J.glow) s.seen+=dt; s.prog=Math.min(1, s.seen/N.glowMs); pass= s.prog>=1; }
  else if(s.step==='jfollow'){ if(J.glow && J.chordKey && !s.got.includes(J.chordKey)) s.got=[...s.got, J.chordKey]; pass= s.got.length>=N.chords; }
  else if(s.step==='jdim'){ s.seen= J.dim ? s.seen+dt : 0; s.prog=Math.min(1, s.seen/N.dimMs); pass= s.prog>=1; }
  s.help= pass ? null : s.quiet>=LEARN.jamQuietMs ? 'jquiet' : !h && s.away>=LEARN.awayMs ? 'nohand' : null;
  if(pass){ s.ok=1; return s; }
  return s.t>=LEARN.moreMs && s.step!=='jhear' ? next(s, x) : s;   // no step holds a person for long (the music decides the first)
}
/* a value's span while it was moved (per key) */
const span=(rng, key, v)=>{ const r=rng[key]; return { ...rng, [key]: r ? [Math.min(r[0],v), Math.max(r[1],v)] : [v,v] }; };
const width=r=> r ? r[1]-r[0] : 0;
export function learnStep(st, x){
  if(st.step==='end') return st;
  const dt=Math.max(0, Math.min(250, +x.dt||0)), h=x.hand, s={ ...st, t:st.t+dt };
  if(s.step==='done') return x.more ? learnNew(LEARN.more[0]) : s.t>=LEARN.doneMs ? { ...s, step:'end' } : s;
  if(s.ok>0){ s.ok+=dt; return s.ok>=LEARN.okMs ? next(s, x) : s; }   // a short moment of «yes», then the next step
  if(isJam(s.step)) return jamStep(s, x, dt);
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
    if(s.step==='volume' || s.step==='reverb'){ const v= h && h.note ? (s.step==='volume' ? h.vol : h.rev) : null; if(v!=null) s.rng=span(s.rng, 'v', v); s.prog=width(s.rng.v); }
    else if(x.fx){ for(const [f,v] of Object.entries(x.fx.amts)) s.rng=span(s.rng, f, v); s.prog= s.step==='effects' ? width(s.rng[0]) : Math.max(width(s.rng[1]), width(s.rng[2]), width(s.rng[3])); }
    s.prog=Math.min(1, s.prog/LEARN.need[s.step]); pass= s.prog>=1 && s.t>=LEARN.minMs;
    if(fxs){ s.seen= x.fx ? 0 : s.seen+dt; s.help= !pass && s.seen>=LEARN.awayMs ? 'fxhand' : null; }
    if(!pass && s.t>=LEARN.moreMs) return next(s, x); }
  if(!fxs) s.help= pass ? null : x.other && !h && s.away>=LEARN.badMs ? 'other' : why && s.bad>=LEARN.badMs ? why
    : !h && s.away>=(s.step==='raise' ? LEARN.noHandMs : LEARN.awayMs) ? 'nohand' : s.step==='pinch' && h && s.quiet>=LEARN.helpMs ? 'near' : null;
  if(pass){ s.ok=1; return s; }
  return LEARN.steps.includes(s.step) && s.held>=LEARN.limitMs ? next(s, x) : s;
}
