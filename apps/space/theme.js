/* SPACE-18 — THE STAND'S LOOK AND ITS BACKGROUND (the operator's panel, Stand tab).
   The look (step 2): «Beam» — the amber accent (the default) — or «Gallery» — monochrome, a white accent; a word on the page's root
   (data-space-theme), night.css gives each its colours. The background (step 3, the founder 2026-12-08: «our rooms are beautiful — show them»):
   «room» — the live room (the default) — or «stage» — the look's own plain light drawn in 2D (stage.js), lighter for a weak computer; the room is
   still heard. Both stored on this device under the app's own names; the ids are permanent (rule #37; the look «room» of step 3 reads as Beam +
   the room's picture). */
import { nsKey } from '../../core/storens.js';

export const THEMES=Object.freeze(['beam', 'gallery']), BACKDROPS=Object.freeze(['room', 'stage']);
export const THEME_KEY='handsong.standTheme', BACKDROP_KEY='handsong.standBackdrop';
const load=k=>{ try{ return localStorage.getItem(nsKey(k)); }catch(e){ return null; } };
const store=(k,v)=>{ try{ localStorage.setItem(nsKey(k), v); }catch(e){} };
let cur= THEMES.includes(load(THEME_KEY)) ? load(THEME_KEY) : THEMES[0];
let back= BACKDROPS.includes(load(BACKDROP_KEY)) ? load(BACKDROP_KEY) : BACKDROPS[0];
const apply=()=>{ const r=document.documentElement.dataset; r.spaceTheme=cur; r.spaceBg=back; };
const ON=[]; export const themeOnChange=f=>{ ON.push(f); };
const changed=()=>{ apply(); for(const f of ON) f(cur, back); };
export const themeOf=()=>cur, backdropOf=()=>back;
export function themeSet(id){ if(!THEMES.includes(id)) return cur; const was=cur; cur=id; store(THEME_KEY, cur); if(was!==cur) changed(); else apply(); return cur; }
export function backdropSet(id){ if(!BACKDROPS.includes(id)) return back; const was=back; back=id; store(BACKDROP_KEY, back); if(was!==back) changed(); else apply(); return back; }
/* the room's picture asked (the stored «forest») becomes the plain light when that background is chosen */
export const themeBg=m=> m==='forest' && back==='stage' ? 'stage' : m;
apply();
