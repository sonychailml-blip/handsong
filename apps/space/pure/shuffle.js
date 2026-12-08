/* SPACE-19 — A SHUFFLED CIRCLE: the choices in a random order, each once, then a new order; never the one playing now, so the same choice never
   comes twice in a row. Pure: the bag (what is left of this round) goes in and comes back; rnd is a [0,1) source (Math.random by default). */
export function bagNext(list, cur, bag, rnd=Math.random){
  const rest=list.filter(x=>x!==cur); if(!rest.length) return { pick:cur, bag:[] };
  let b=(bag||[]).filter(x=>rest.includes(x));
  if(!b.length){ b=rest.slice(); for(let i=b.length-1;i>0;i--){ const j=Math.floor(rnd()*(i+1)); const x=b[i]; b[i]=b[j]; b[j]=x; } }
  return { pick:b[0], bag:b.slice(1) };
}
