/* LIGHT-22 row «LIGHT install»: (1) without the browser's offer (and not an iPhone) the button stays hidden; (2) with an offer it shows, named in the
   language; (3) a dismissed offer saves nothing; an accepted one asks for the whole download at once (update.js lightOfflineNow: the start card's
   line shows) — CONTROL: the dismissed case leaves the line hidden; (4) the iPhone card alone opens and closes without marking the first-run cards
   seen. The repository's worker caches nothing (PRECACHE null): the download itself is checked on a build (tools/.out/perform/offline-e2e.mjs). */
import { lightInstallDbg, lightInstallOfferDbg, lightInstallTapDbg } from '../../../apps/light/install.js';
import { lightUpdateDbg } from '../../../apps/light/update.js';
import { lightCardsShowOne, lightCardsOpen, lightCardsDbg, lightCardsCloseDbg, CARDS_BASE } from '../../../apps/light/cards.js';
export async function checkLightInstall(){
  const diffs=[], miss=s=>diffs.push(s), notes=[], line=()=>{ const l=document.getElementById('lightOfflineLine'); return !!l && !l.hidden; };
  const d0=lightInstallDbg(); if(d0.button && !d0.ios) miss('the button shows with no install offer');
  let d=lightInstallOfferDbg('dismissed'); if(!d.button) miss('an install offer does not show the button'); if(!d.text) miss('the button has no text');
  await lightInstallTapDbg(); if(lightUpdateDbg().asked || line()) miss('CONTROL: a dismissed offer started the download'); else notes.push('dismissed: nothing saved');
  d=lightInstallOfferDbg('accepted'); await lightInstallTapDbg();
  if(lightUpdateDbg().asked!=='install') miss('an accepted install did not ask for the whole download'); if(!line()) miss('the start card shows no download line');
  else notes.push('accepted: the download asked, the line shows');
  if(lightInstallDbg().button && !lightInstallDbg().ios) miss('the button stays after the offer was used');
  const seen=localStorage.getItem('handsong.light.lightCards'); lightCardsShowOne('home');
  if(!lightCardsOpen() || lightCardsDbg().n!==1) miss('the iPhone card did not open alone'); lightCardsCloseDbg();
  if(lightCardsOpen() || lightCardsDbg().n!==CARDS_BASE.length && lightCardsDbg().n!==CARDS_BASE.length+1) miss('the cards did not return to the first-run set');
  if(localStorage.getItem('handsong.light.lightCards')!==seen) miss('showing the iPhone card alone marked the first-run cards seen');
  const l=document.getElementById('lightOfflineLine'); if(l) l.hidden=true;
  return { pass:!diffs.length, diffs, note:notes.join(' · ') };
}
