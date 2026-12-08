/* SPACE-18 — SPACE'S OWN MARK (our own drawing, rule #32): an open ring — the circle a guest steps into — with the brand's dot in its gap,
   then «space» and a small «hand·song». Fills every [data-space-mark] once, at import (the markup is parsed: module scripts run after it).
   The dot keeps the class emblem-glow, so the start card's dot still flares and flies into the room (still.js). */
const NS='http://www.w3.org/2000/svg';
const MARK=Object.freeze({ view:'0 0 100 100', ring:'M31 16 A40 40 0 1 0 69 16', width:11, dot:Object.freeze([50, 12, 10]) });

function ringSvg(doc){
  const svg=doc.createElementNS(NS,'svg'); svg.setAttribute('viewBox', MARK.view); svg.setAttribute('aria-hidden','true'); svg.setAttribute('class','space-ring');
  const p=doc.createElementNS(NS,'path'); p.setAttribute('d', MARK.ring); p.setAttribute('fill','none'); p.setAttribute('stroke','currentColor');
  p.setAttribute('stroke-width', String(MARK.width)); p.setAttribute('stroke-linecap','round'); svg.appendChild(p);
  const c=doc.createElementNS(NS,'circle'); const [cx,cy,r]=MARK.dot; c.setAttribute('cx',cx); c.setAttribute('cy',cy); c.setAttribute('r',r); c.setAttribute('class','emblem-glow space-ring-dot'); svg.appendChild(c);
  return svg;
}
function markFill(root=document){
  root.querySelectorAll('[data-space-mark]').forEach(el=>{ if(el.firstElementChild) return; const doc=el.ownerDocument;
    const w=doc.createElement('b'), by=doc.createElement('span'); w.className='space-word'; w.textContent='space'; by.className='space-by'; by.textContent='hand·song';
    el.append(ringSvg(doc), w, ' ', by); });
}
markFill();
