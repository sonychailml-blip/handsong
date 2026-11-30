/* helpers for the pieces (not a piece: the name starts with «_») — a melody from [name, beats] pairs, an octave shift, chords for HOLD */
export const seq=(list, b0)=>{ const r=[]; let b=b0; list.forEach(([n,d],i)=>{ const nx=list[i+1]; if(n) r.push(nx && nx[0]===n ? [n, b, d, { gap:Math.min(0.3, d*0.45) }] : [n, b, d]); b+=d; }); return r; };   // a note repeated next: let go a little earlier (a re-pinch needs ~100 ms)
export const up=list=>list.map(([n,d])=>[n ? n.replace(/(-?\d)$/, m=>String(+m+1)) : n, d]);
/* a held chord: its notes pinched one after another (step beats apart, 0.4 by default), all let go `rest` beats before its end (the hand moves to the next chord's band) */
export const chord=(notes, b0, dur, rest=1, step=0.4)=>notes.map((n,i)=>[n, b0+i*step, dur-rest-i*step]);
