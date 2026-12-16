/* JAM-3 — THE HELP (pure: no DOM, no Web Audio, no state of its own; runs in node — data row «JAM hearing»). Against the chord the music plays
   now, every note of the field is one of three (the jazz teachers' «available tensions» and «avoid notes», written here from that description):
     - a CHORD note (sounds right always),
     - a COLOUR (a 9th, an 11th over minor, a 13th: a dissonance that sounds good),
     - an AVOID note: a semitone ABOVE a chord note (F over C major: it rubs on E). Held, it sounds wrong; touched briefly, it is a passing note.
   The levels (the founder, 2026-12-13: both «resolve» and «mute» offered): free — nothing changes; resolve (the default) — an avoid note held
   longer than holdMs slides down a semitone onto the chord note (an appoggiatura resolved: what a musician would do); mute — an avoid note is
   silent; chord — every note sounds as the nearest chord note (a held note follows the chords). */
export const HELP=Object.freeze({
  holdMs:300,     // an avoid note touched shorter than this sounds as played (a passing note)
  graceMs:250,    // after a chord change, a held note waits this long before it moves (the chord is heard a little late)
  slideMs:160,    // the slide's length
  fadeMs:250,     // JAM-10: a SOUNDING note that becomes muted (the chord changed) fades out over this, and back in (never a cut)
});
export const HELP_LEVELS=Object.freeze(['free','resolve','mute','chord']);
const mod12=n=>((n%12)+12)%12;
/* a pitch class against the chord's pitch classes: 'chord' | 'avoid' | 'colour' (no chord: 'colour') */
export function noteClass(pc, chord){ if(!chord || !chord.length) return 'colour'; const C=new Set(chord.map(mod12));
  return C.has(mod12(pc)) ? 'chord' : C.has(mod12(pc-1)) ? 'avoid' : 'colour'; }
/* «chord only»: the semitones from pc to the nearest chord note (a tie goes down) */
export function toChord(pc, chord){ let best=0, bd=99;
  for(const c of chord){ let d=mod12(c-pc); if(d>6) d-=12; const a=Math.abs(d); if(a<bd || (a===bd && d<best)){ bd=a; best=d; } }
  return bd===99 ? 0 : best; }
/* what a held note should be now: { d (semitones from the note played), mute } — heldMs since its attack, sinceChordMs since this chord began */
export function helpTarget(level, pc, chord, heldMs, sinceChordMs, H=HELP){
  if(level==='free' || !chord || !chord.length) return { d:0, mute:false };
  if(level==='chord') return { d:toChord(pc, chord), mute:false };
  if(noteClass(pc, chord)!=='avoid') return { d:0, mute:false };
  if(level==='mute') return { d:0, mute:true };
  return { d: heldMs>=H.holdMs && sinceChordMs>=H.graceMs ? -1 : 0, mute:false };
}
/* the pitch classes the field should dim for a level (avoid notes; «chord only»: every note but the chord's) */
export function dimmedPcs(level, chord){ if(level==='free' || !chord || !chord.length) return [];
  const out=[]; for(let pc=0;pc<12;pc++){ const c=noteClass(pc, chord); if(level==='chord' ? c!=='chord' : c==='avoid') out.push(pc); } return out; }
