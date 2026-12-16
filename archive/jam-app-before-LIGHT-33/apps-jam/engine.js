/* LIGHT-3 — Light's LIVE NOTE ADAPTER: the hands' solo notes straight into the engine contract (core/audio.js noteOn / noteOff), priced as the
   shared live path prices them (core/live/eng.js ENG.leadOn for a live call: Hz from the degree through tuningIndexOf → leadFreqTi on the live
   view; the timbre position the payload carries; the note's effect map as values; a theremin frame's own Hz, `live`) — without the recorder,
   songs or tracks (option B, the founder 2026-11-27). A tap (probe only) sees every call first, as the recorder's wTap does in Full. */
import { noteOn, noteOff, leadAllOff } from '../../core/audio.js';
import { CUR, leadFreqTi, tuningIndexOf } from '../../core/scales.js';

let tap=null, help=null, helpEnd=null, snap=null, clock=()=>0;
const startAt=new Map();   // JAM-6: an owner whose attack waits for the beat → its start (the context's time)
/* JAM-6: «snap to the beat» — f(own) gives the context time a note's attack waits for (null: at once); never a theremin (its pitch is live) */
export const lightNoteSnapSet=(f, now)=>{ snap=f||null; if(now) clock=now; };   // now: the context's clock
const RELEASE_AFTER=0.05;   // s: a note released before its snapped attack still sounds this long
export const lightNoteTapSet=f=>{ tap=f||null; };
/* JAM-3: the Help (help.js) sees every sounding note after its pricing: it may sound it at another pitch (a slide, the chord note) or muted */
export const lightNoteHelpSet=(f, end)=>{ help=f||null; helpEnd=end||null; };
const okHz=f=>typeof f==='number' && Number.isFinite(f);
/* own — the owner key ('lead:L', 'lead:R:2', 'lead:M'); p — { deg, oct, vol, fx, inst }; live — a theremin's Hz or null (never recorded: rule #11) */
export function lightNoteOn(own, p, live){
  if(tap) tap('leadOn', [own, p, live]);
  const s=CUR(), base=leadFreqTi(tuningIndexOf(p.deg, s, false), p.oct, s); if(live==null && !okHz(base)) return;   // no index — no note (as ENG)
  if(help){ const h=help(own, p, live, base); if(h){ if(h.live!=null) live=h.live; if(h.vol!=null) p={ ...p, vol:h.vol }; } }
  const at= snap && live==null ? snap(own) : null; if(at!=null) startAt.set(own, at); else startAt.delete(own);
  noteOn(own, { role:'ld', hz: live!=null ? live : base, vel:p.vol, timbre:p.inst, deg:p.deg, oct:p.oct, live: live!=null, tie:undefined, values:p.fx, symp:null, cancel:false }, at==null ? undefined : at);
}
export function lightNoteOff(own){ if(tap) tap('leadOff', [own]); if(helpEnd) helpEnd(own);
  const st=startAt.get(own); startAt.delete(own); noteOff(own, { role:'ld' }, st!=null && st+RELEASE_AFTER>clock() ? st+RELEASE_AFTER : undefined); }
/* every live solo voice off (a scale, key, timbre or hand change: the shared UI's softAllOff did this for the solo) */
export function lightAllOff(){ if(helpEnd) helpEnd(null); startAt.clear(); leadAllOff(); }
