/* SPACE-4 — THE DEMO PLAY (pure; the data row «SPACE demo play (app)»): while nobody is there, a short phrase played by a drawn hand, through
   the same path as a camera's hand (apps/space/demo.js puts its pose into the detection result). Here: the phrase and the hand's pose at a
   moment — the pinch point (x, y in screen fractions), its size s (pose units: larger = nearer), the four fingers' gaps to the thumb (< 0.2
   pinches, 1 open). The hand rises in, plays, sinks out; between two notes every finger opens (each note is a fresh pinch). */
export const DEMO=Object.freeze({
  firstMs:6000,      // the first phrase this long after the stand starts waiting (someone who just opened the link sees it soon)
  gapMs:60000,       // then one phrase a minute at most, counted from the end of the last phrase or the last real hand
  inMs:900, outMs:900, x:0.70, s:0.16, yIn:0.95,   // SPACE-7: on the right, beside the waiting screen's words
  /* [start ms, finger 0…3, height (screen fraction), length ms] — pentatonic: any finger at any height is in the mood */
  phrase:Object.freeze([[0,0,.62,380],[480,1,.62,380],[960,2,.60,380],[1440,1,.57,520],
    [2200,0,.52,380],[2680,2,.50,380],[3160,3,.48,620],[4000,2,.46,380],
    [4600,1,.45,380],[5080,0,.45,700],[6100,2,.50,380],[6580,1,.54,380],
    [7200,0,.58,520],[8000,1,.60,380],[8600,0,.62,1100]].map(Object.freeze)),
  pinched:0.06, open:1 });
const lastNote=DEMO.phrase[DEMO.phrase.length-1];
export const DEMO_PLAY_MS=lastNote[0]+lastNote[3];
export const DEMO_MS=DEMO.inMs+DEMO_PLAY_MS+DEMO.outMs;
const ease=u=>u<=0?0:u>=1?1:u*u*(3-2*u);
/* the height the hand is at: on a note its height, between two notes a glide from one to the next */
function heightAt(t){ const P=DEMO.phrase; if(t<=P[0][0]) return P[0][2];
  for(let i=0;i<P.length;i++){ const [a,,y,len]=P[i], nx=P[i+1]; if(t<a+len || !nx) return y; if(t<nx[0]) return y+(nx[2]-y)*ease((t-a-len)/(nx[0]-a-len)); }
  return lastNote[2]; }
/* ms since the phrase began → { x, y, s, gaps, note (the finger down or -1) } or null when it is over */
export function demoPose(ms){
  if(!(ms>=0) || ms>=DEMO_MS) return null;
  const t=ms-DEMO.inMs, gaps=[DEMO.open, DEMO.open, DEMO.open, DEMO.open];
  if(t<0){ const u=ease(ms/DEMO.inMs); return { x:DEMO.x, y:DEMO.yIn+(DEMO.phrase[0][2]-DEMO.yIn)*u, s:DEMO.s, gaps, note:-1 }; }
  if(t>=DEMO_PLAY_MS){ const u=ease((t-DEMO_PLAY_MS)/DEMO.outMs); return { x:DEMO.x, y:lastNote[2]+(DEMO.yIn-lastNote[2])*u, s:DEMO.s, gaps, note:-1 }; }
  let note=-1; for(const [a,f,,len] of DEMO.phrase) if(t>=a && t<a+len){ note=f; break; }
  if(note>=0) gaps[note]=DEMO.pinched;
  return { x:DEMO.x, y:heightAt(t), s:DEMO.s, gaps, note };
}
/* is a phrase due: idle (nobody there), the stand's waiting time since the last phrase or real hand (sinceMs), whether one played yet */
export const demoDue=(idle, sinceMs, played)=> !!idle && sinceMs>=(played ? DEMO.gapMs : DEMO.firstMs);
/* SPACE-15: THE HAND'S MOTION — the drawn hand's points come from the showing hand's law (learnhand.js ghostPoints), the same the waiting
   screen draws its silhouette with, so the points sit on the hand. A finger curls in over inMs before its note and opens over outMs after
   it (a touch lands on the note's start, never a jump); the hand leans and sways slowly, and rises in leaning more. → { x, y, s, amt[4],
   roll (radians), note } or null when the phrase is over */
export const MOTION=Object.freeze({ inMs:90, outMs:80, lean:0.05, sway:0.04, swayMs:2600, enterLean:0.25 });
export function demoHand(ms){
  const p=demoPose(ms); if(!p) return null;
  const M=MOTION, P=DEMO.phrase, t=ms-DEMO.inMs, amt=[0,0,0,0];
  for(const [a,f,,len] of P){ const v= t<a-M.inMs || t>a+len+M.outMs ? 0 : t<a ? ease((t-a+M.inMs)/M.inMs) : t<=a+len ? 1 : 1-ease((t-a-len)/M.outMs); if(v>amt[f]) amt[f]=v; }
  const rise= ms<DEMO.inMs ? 1-ease(ms/DEMO.inMs) : t>=DEMO_PLAY_MS ? ease((t-DEMO_PLAY_MS)/DEMO.outMs) : 0;
  return { x:p.x, y:p.y, s:p.s, amt, roll:M.lean+M.sway*Math.sin(2*Math.PI*ms/M.swayMs)+M.enterLean*rise, note:p.note };
}
