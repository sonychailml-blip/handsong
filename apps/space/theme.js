/* SPACE-18 step 2 — THE STAND'S LOOK. Two themes the operator picks in the panel (the founder chose both, 2026-12-08): «Beam» — a stage
   light, the amber accent (the default) — and «Gallery» — museum-quiet monochrome, a white accent. A theme is a word on the page's root
   (data-space-theme); night.css gives each its tokens. Stored on this device under the app's own name; the ids are permanent (rule #37). */
import { nsKey } from '../../core/storens.js';

export const THEMES=Object.freeze(['beam', 'gallery']);
export const THEME_KEY='handsong.standTheme', THEME_DEFAULT='beam';
const load=()=>{ try{ return localStorage.getItem(nsKey(THEME_KEY)); }catch(e){ return null; } };
const known=id=> THEMES.includes(id) ? id : THEME_DEFAULT;
let cur=known(load());
const apply=()=>{ document.documentElement.dataset.spaceTheme=cur; };
export const themeOf=()=>cur;
export function themeSet(id){ cur=known(id); try{ localStorage.setItem(nsKey(THEME_KEY), cur); }catch(e){} apply(); return cur; }
apply();
