/* LIGHT-33 row «LIGHT door to the listening» (Jam merged into Light): (1) Light opens without the listening — jam.js never requested, the button and
   the start card read «Play along with music», no pill — unless the address asked (?jam, or jam.…); (2) the address test: ?jam and jam.handsong.app
   ask, a song link and play.handsong.app do not; (3) the button loads the listening once and shows its card; «Not now» closes it; nothing listens;
   (4) a song link with the listening loaded: the song's scale, key and sound are set exactly and nothing starts listening.
   CONTROL: the measure of (1) — jam.js among the page's requests — reads true after (3), so it can fail. Everything put back. */
import * as ST from '../../../core/state.js';
import { t } from '../../../core/i18n.js';
import { jamLoad, jamLoaded, jamAsked } from '../../../apps/light/jamdoor.js';
import { SONGS, PUBLISHED, resolveSong } from '../../../apps/light/songs.js';
import { applySong, songOffer, lightTimbreOf } from '../../../apps/light/controls.js';
import { songKeep, songRestore } from './songs.js';

const $=id=>document.getElementById(id);
const requested=()=>performance.getEntriesByType('resource').some(e=>/\/apps\/light\/jam\.js(\?|$)/.test(e.name));
const until=async(f, ms=3000)=>{ const t0=performance.now(); while(performance.now()-t0<ms){ if(f()) return true; await new Promise(r=>setTimeout(r, 40)); } return !!f(); };
export async function checkLightDoor(){
  const diffs=[], miss=s=>diffs.push(s), notes=[], PK='handsong.light.jamPrefs', pk=localStorage.getItem(PK);
  const keep=songKeep();
  try{
    /* 1 — before anything asks */
    if(jamAsked()) notes.push('the address asked for the listening — (1) skipped');
    else { if(jamLoaded() || requested()) miss('the listening was loaded before anyone asked');
      if($('jamListenText').textContent!==t('light.jam')) miss(`the button reads «${$('jamListenText').textContent}», not «${t('light.jam')}»`);
      if(!$('jamPill').hidden) miss('the pill shows while nothing listens'); }
    { const b=$('lightJamBtn'); if(!b || !b.textContent.includes(t('light.jam'))) miss('the start card has no «'+t('light.jam')+'» button'); }
    /* 2 — the address */
    const A=[['?jam','play.handsong.app',true], ['','jam.handsong.app',true], ['?song=ode&jam=1','x',true], ['?song=ode','play.handsong.app',false], ['','handsong.app',false], ['?jammy','x',false]];
    for(const [s, h, want] of A) if(jamAsked(s, h)!==want) miss(`address ${s||'—'} at ${h}: asked ${!want}`);
    /* 3 — the button */
    $('jamListenBtn').click();
    if(!(await until(()=>jamLoaded() && !$('jamAsk').hidden))) miss('the button did not open the card');
    if(!requested()) miss('CONTROL: jam.js loaded yet not among the page\'s requests (the measure of (1) cannot fail)');
    const m=await jamLoad(); if(m.jamDbg().kind!=='off') miss('something listens after the card opened: '+m.jamDbg().kind);
    $('jamAskLater').click(); if(!$('jamAsk').hidden || m.jamDbg().asking) miss('«Not now» did not close the card');
    if(!$('jamPill').hidden) miss('the pill shows while nothing listens (loaded)');
    /* 4 — a song link with the listening loaded */
    { const id=PUBLISHED.find(x=>SONGS[x].scale!==ST.scaleId) || PUBLISHED[0], want=resolveSong(SONGS[id], songOffer()).setup;
      if(!applySong(id)) miss('song '+id+' did not open');
      if(ST.scaleId!==want.scale || ST.tonic!==want.key || lightTimbreOf('R')!==want.timbre.R) miss(`song ${id}: ${ST.scaleId} on ${ST.tonic}, ${lightTimbreOf('R')} — not ${want.scale} on ${want.key}, ${want.timbre.R}`);
      await new Promise(r=>setTimeout(r, 300)); if(m.jamDbg().kind!=='off' || ST.scaleId!==want.scale) miss('after the song: listening '+m.jamDbg().kind+', field '+ST.scaleId);
      notes.push('song '+id+' opened as '+want.scale+' on '+want.key); }
  }finally{
    try{ (await jamLoad()).jamAskDbg(false); }catch(e){}
    songRestore(keep);
    if(pk==null) localStorage.removeItem(PK); else localStorage.setItem(PK, pk); }
  return { pass:!diffs.length, diffs, note:notes.join(' · ') };
}
