/* SPACE-28 — THE CLIENT'S OWN COLOUR AND WORDS (the operator's panel, Screen page; the founder, 2026-12-09).
   The colour: the look's own (the default) or one the operator picks — a preset or any colour. A colour too dark to glow on black is lifted toward
   white until it reads; the text on it (Begin, the lit buttons) is black or white, whichever is clearer (the contrast law of WCAG 2). It goes on the
   page's root as --space-brand / --space-on-brand (inline, so both looks take it); the plain light (stage.js) takes its tints from it.
   The words: the waiting screen's headline (two lines) and the line under it, typed by the operator; an empty field keeps the stand's own words
   (in every language). Typed words are shown as typed, in every language. Both stored on this device under the app's own names; nothing leaves it. */
import { nsKey } from '../../core/storens.js';
import { t, onLangChange } from '../../core/i18n.js';

export const BRAND=Object.freeze({ key:'handsong.standBrand', wordsKey:'handsong.standWords', minLum:0.2, inkDark:'#141414', inkLight:'#ffffff',
  presets:Object.freeze([['amber','#ffc978'], ['white','#f2efe8'], ['red','#ff6b5e'], ['orange','#ff9a3c'], ['yellow','#ffe14d'], ['green','#6fe08a'],
    ['teal','#3fd6c6'], ['blue','#5fa0ff'], ['violet','#a98bff'], ['pink','#ff7ab8']].map(p=>Object.freeze(p))),
  words:Object.freeze([['h1','space.wait1',40], ['h2','space.wait2',40], ['sub','space.waitSub',120]].map(w=>Object.freeze(w))) });
const load=k=>{ try{ return localStorage.getItem(nsKey(k)); }catch(e){ return null; } };
const store=(k,v)=>{ try{ if(v==null) localStorage.removeItem(nsKey(k)); else localStorage.setItem(nsKey(k), v); }catch(e){} };
const HEX=/^#[0-9a-f]{6}$/;
const rgbOf=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)/255);
const hexOf=c=>'#'+c.map(x=>Math.round(Math.max(0,Math.min(1,x))*255).toString(16).padStart(2,'0')).join('');
const lin=x=>x<=0.04045 ? x/12.92 : Math.pow((x+0.055)/1.055, 2.4);
/* relative luminance and the contrast ratio (WCAG 2) */
export const lumOf=h=>{ const [r,g,b]=rgbOf(h).map(lin); return 0.2126*r+0.7152*g+0.0722*b; };
export const contrastOf=(a,b)=>{ const x=lumOf(a), y=lumOf(b); return (Math.max(x,y)+0.05)/(Math.min(x,y)+0.05); };
export const mixHex=(a,b,k)=>{ const A=rgbOf(a), B=rgbOf(b); return hexOf(A.map((x,i)=>x+(B[i]-x)*k)); };
/* a colour that glows on black: mixed toward white in steps until its luminance reaches BRAND.minLum */
export function brandLift(h){ if(!HEX.test(h)) return null; let c=h, k=0; while(lumOf(c)<BRAND.minLum && k<1){ k=Math.min(1, k+0.05); c=mixHex(h, '#ffffff', k); } return c; }
export const brandInk=h=>contrastOf(h, BRAND.inkDark)>=contrastOf(h, BRAND.inkLight) ? BRAND.inkDark : BRAND.inkLight;

let col=null;   // the operator's colour as picked ('#rrggbb'), or null = the look's own
{ const v=(load(BRAND.key)||'').toLowerCase(); col=HEX.test(v) ? v : null; }
const ON=[]; export const brandOnChange=f=>{ ON.push(f); };
function applyColour(){ const s=document.documentElement.style;
  if(col){ const c=brandLift(col); s.setProperty('--space-brand', c); s.setProperty('--space-on-brand', brandInk(c)); }
  else { s.removeProperty('--space-brand'); s.removeProperty('--space-on-brand'); }
  for(const f of ON) f(col); }
export const brandOf=()=>col;
/* the colour on screen (lifted), or null for the look's own */
export const brandShown=()=>col ? brandLift(col) : null;
export function brandSet(h){ const v=h ? String(h).toLowerCase() : null; if(v && !HEX.test(v)) return col; col=v; store(BRAND.key, col); applyColour(); return col; }
/* the plain light's tints from the operator's colour (null = the look's own tokens) */
let stageC=null;   // made once per colour (read every frame)
export const brandStage=()=>{ if(!col) return null; if(stageC && stageC.col===col) return stageC; const c=brandLift(col);
  stageC=Object.freeze({ col, light:mixHex(c,'#ffffff',0.25), ring:mixHex(c,'#ffffff',0.45), dust:mixHex(c,'#ffffff',0.6) }); return stageC; };

/* the words: { h1, h2, sub } — '' keeps the stand's own */
let words={ h1:'', h2:'', sub:'' };
{ try{ const w=JSON.parse(load(BRAND.wordsKey)||'{}'); for(const [k,,max] of BRAND.words) if(typeof w[k]==='string') words[k]=w[k].slice(0, max); }catch(e){} }
const EL={};   // the waiting screen's three places, found once by their dictionary keys
function findWords(){ for(const [k,key] of BRAND.words){ if(EL[k]) continue; const el=document.querySelector('#spaceWait [data-i18n="'+key+'"]'); if(el){ el.dataset.spaceWord=key; EL[k]=el; } } }
/* a typed line is the element's text and its dictionary key is taken off (a language change leaves it); an empty one gets the key back */
function applyWords(){ findWords();
  for(const [k,key] of BRAND.words){ const el=EL[k]; if(!el) continue; const own=words[k].trim();
    if(own){ el.removeAttribute('data-i18n'); el.textContent=own; } else { el.setAttribute('data-i18n', key); el.textContent=t(key); } } }
export const brandWords=()=>({ ...words });
export function brandWordsSet(w={}){ for(const [k,,max] of BRAND.words) if(typeof w[k]==='string') words[k]=w[k].slice(0, max);
  const any=BRAND.words.some(([k])=>words[k].trim()); store(BRAND.wordsKey, any ? JSON.stringify(words) : null); applyWords(); return brandWords(); }
export function brandWire(){ applyWords(); onLangChange(applyWords); }
applyColour();
/* probe only: what is on the root and in the three places */
export const brandDbg=()=>{ findWords(); const r=getComputedStyle(document.documentElement);
  return { col, shown:brandShown(), brand:r.getPropertyValue('--space-brand').trim(), ink:r.getPropertyValue('--space-on-brand').trim(),
    words:brandWords(), text:Object.fromEntries(BRAND.words.map(([k])=>[k, EL[k] ? EL[k].textContent : null])), keyed:Object.fromEntries(BRAND.words.map(([k])=>[k, EL[k] ? EL[k].hasAttribute('data-i18n') : null])) }; };
