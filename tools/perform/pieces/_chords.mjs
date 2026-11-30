/* helpers for the chord lessons (not a piece: the name starts with «_»). Light's chromatic scale in C, four notes a band — the bands are
   [C D♭ D E♭] [E F F♯ G] [A♭ A B♭ B]: a major third is exactly one band, so C and E (and A♭) fall on the same finger (the index) in adjacent
   bands — every voicing below gives each hand notes on different fingers (checked by the tool's plan). Both hands in HOLD: a chord is pinched
   note by note (left hand first, STEP apart), kept, let go REST before the next. A chord: { name, notes, formula, L:[…], R:[…] }. */
export const STEP=0.3, REST=0.6;
export const SETUP=Object.freeze({ scale:'chromatic', key:0, field:'rect', hands:{ L:'hold', R:'hold' }, timbre:{ L:'solo.organ', R:'solo.organ' }, oct:{ L:0, R:0 }, fx:{ dly:0, vib:0.08, trm:0, bri:0.9 } });
/* the chords from b0, each `slot` beats; a caption per chord when `cap` (its name, its notes and formula) — returns { L, R, captions, end } */
export function lesson(chords, b0, slot, cap=true){
  const L=[], R=[], captions=[]; let b=b0;
  for(const c of chords){ const all=[...c.L.map(n=>['L',n]), ...c.R.map(n=>['R',n])];
    all.forEach(([h,n],i)=>(h==='L' ? L : R).push([n, b+i*STEP, slot-REST-i*STEP]));
    if(cap) captions.push({ beat:b, beats:slot-0.2, text:c.name, sub:`${c.notes}  ·  ${c.formula}` });
    b+=slot; }
  return { L, R, captions, end:b };
}
