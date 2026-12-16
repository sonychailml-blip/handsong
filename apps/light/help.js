/* JAM-3 — THE HELP, LIVE: engine.js asks it about every sounding note, every frame (the note's owner, its degree and octave, its Hz); it answers
   with a pitch to sound instead (a slide in progress, or the nearest chord note) and / or a volume of 0 (muted), from the chord heard now
   (listen.js) and the level chosen (pure/help.js holds the rule). A theremin's own pitch is never touched; nothing is recorded (Jam records
   nothing; rule #11: a live-only pitch). Only a 12-note field (a semitone is one step of it). */
import { listenState, listenKind } from './listen.js';
import { chordPcs } from './pure/hear.js';
import { HELP, HELP_LEVELS, helpTarget, noteClass } from './pure/help.js';
import { CUR, IVX, viewKey, periodOf } from '../../core/scales.js';

let level='resolve', chordKey='', chordAt=0;
const held=new Map();   // owner → { deg, oct, pc, t0, from, to, s0, hold, out }
export const helpLevel=()=>level;
export const setHelpLevel=v=>{ if(HELP_LEVELS.includes(v)) level=v; };
const mod12=n=>((n%12)+12)%12;
/* the chord heard now (its pitch classes) and when it began; null when nothing is heard */
export function helpChord(now=performance.now()){ if(listenKind()==='off') return null; const S=listenState(); if(!S.chord){ chordKey=''; return null; }
  const k=S.chord.root+':'+S.chord.type; if(k!==chordKey){ chordKey=k; chordAt=now; } return chordPcs(S.chord); }
const at=(n, now)=> n.from+(n.to-n.from)*Math.min(1, (now-n.s0)/HELP.slideMs);
/* one sounding note: { live (Hz to sound, or null = as played), vol (0 = muted, or null) } or null (nothing to change) */
export function helpNote(own, p, live, baseHz, now=performance.now()){
  if(live!=null || !Number.isFinite(baseHz)){ held.delete(own); return null; }
  const s=CUR(); if(!s || s.edo!==12 || p.deg==null || IVX(s)[p.deg]==null){ held.delete(own); return null; }
  const pc=mod12(viewKey(s)+IVX(s)[p.deg]), chord=helpChord(now);
  let n=held.get(own), fresh=false;
  /* JAM-7: a finger sliding onto a muted note keeps sounding the note it came from (`hold`: its Hz and pitch class) — the sound never breaks */
  if(!n || n.deg!==p.deg || n.oct!==p.oct){ n={ deg:p.deg, oct:p.oct, pc, t0:now, from:0, to:0, s0:now, hold: n && level==='mute' ? n.out : null, out:null, g:-1, gt:now }; held.set(own, n); fresh=true; }
  const tg=helpTarget(level, pc, chord, now-n.t0, now-chordAt);
  if(fresh && level==='chord'){ n.from=n.to=tg.d; }   // «chord only» sounds the chord note from the attack
  else if(tg.d!==n.to){ n.from=at(n, now); n.to=tg.d; n.s0=now; }
  if(!tg.mute) n.hold=null;   // the cell may sound now: the finger's own note from here on
  const held1= !!n.hold && noteClass(n.hold.pc, chord)!=='avoid';   // the held note may still sound
  /* JAM-10: the level — an attack takes its own at once (a muted cell starts silent); a sounding note muted by a chord change fades out (the held
     note keeps its pitch while it fades), and back in */
  const want= tg.mute && !held1 ? 0 : 1; n.g= n.g<0 ? want : want>n.g ? Math.min(want, n.g+(now-n.gt)/HELP.fadeMs) : Math.max(want, n.g-(now-n.gt)/HELP.fadeMs); n.gt=now;
  const vol= n.g>=1 ? null : n.g<=0 ? 0 : p.vol*n.g;
  if(n.hold && n.g<=0 && !held1) n.hold=null;
  if(n.hold){ n.out= held1 ? n.hold : null; return { live:n.hold.hz, vol }; }
  const d=at(n, now), hz=d ? baseHz*Math.pow(periodOf(s), d/s.edo) : null;
  n.out= n.g>0 ? { hz: hz ?? baseHz, pc: mod12(pc+Math.round(d)) } : null;
  if(!d && vol==null) return null;
  return { live: hz, vol };
}
export function helpOff(own){ if(own==null) held.clear(); else held.delete(own); }   // null: every voice off
