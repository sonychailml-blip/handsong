/* SPACE-23 — THE ROOM'S SOUND. The operator shapes the stand's sound to the hall: four presets and three bands (bass, middle, treble,
   ±EQ.maxDb) on the core's opt-in master EQ (audio.setMasterEq, CORE-37). Stored on this device under the app's own name (nsKey); applied
   when the sound starts. Never touched = the EQ is never built: the sound path is the one Night has. */
import { setMasterEq, AC } from '../../core/audio.js';
import { nsKey } from '../../core/storens.js';
import { t } from '../../core/i18n.js';

export const EQ=Object.freeze({ key:'handsong.standEq', maxDb:9, bands:Object.freeze(['low', 'mid', 'high']),
  presets:Object.freeze({ flat:Object.freeze({ low:0, mid:0, high:0 }), hall:Object.freeze({ low:-6, mid:0, high:0 }),
    soft:Object.freeze({ low:0, mid:0, high:-5 }), small:Object.freeze({ low:-4, mid:2, high:1 }) }) });
const clampDb=v=>Math.max(-EQ.maxDb, Math.min(EQ.maxDb, Math.round(+v||0)));
const norm=o=>({ low:clampDb(o&&o.low), mid:clampDb(o&&o.mid), high:clampDb(o&&o.high) });
/* the stored bands, or null when the operator never set them */
export function eqStored(){ try{ const s=localStorage.getItem(nsKey(EQ.key)); return s ? norm(JSON.parse(s)) : null; }catch(e){ return null; } }
let cur=eqStored();
export const eqNow=()=>cur || EQ.presets.flat;
/* the preset these bands are, or null (a band moved by hand) */
export const eqPresetOf=b=>Object.keys(EQ.presets).find(id=>EQ.bands.every(k=>EQ.presets[id][k]===b[k])) || null;
/* applied to the engine only once it runs and only when set: an untouched stand builds nothing */
export function eqApply(){ if(cur && AC) setMasterEq(cur); }
export function eqSet(b){ cur=norm(b); try{ localStorage.setItem(nsKey(EQ.key), JSON.stringify(cur)); }catch(e){} eqApply(); return cur; }
const fmt=v=>t('unit.db', { v:(v>0 ? '+' : v<0 ? '−' : '')+Math.abs(v) });
/* the panel's rows: the presets (seg, from ops.js) and the three sliders with their values */
export const eqPresets=()=>Object.keys(EQ.presets).map(id=>({ id, name:t('space.eq.'+id) }));
export function eqRender(){ const b=eqNow();
  for(const k of EQ.bands){ const i=document.getElementById('spaceEq-'+k), o=document.getElementById('spaceEqVal-'+k);
    if(i && document.activeElement!==i) i.value=String(b[k]); if(o) o.textContent=fmt(b[k]); } }
export function eqWire(after){
  for(const k of EQ.bands){ const i=document.getElementById('spaceEq-'+k); if(!i) continue;
    i.min=String(-EQ.maxDb); i.max=String(EQ.maxDb); i.step='1';
    i.oninput=()=>{ eqSet({ ...eqNow(), [k]:+i.value }); eqRender(); if(after) after(); }; } }
/* probe only: the state; «forget» clears the stored bands (the engine's nodes, once built, stay — at the flat bands they pass the sound unchanged) */
export function eqDbg(forget){ if(forget){ try{ localStorage.removeItem(nsKey(EQ.key)); }catch(e){} cur=null; if(AC) setMasterEq(EQ.presets.flat); } return { stored:eqStored(), cur, preset:eqPresetOf(eqNow()) }; }
