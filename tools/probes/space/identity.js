/* SPACE-1 — row «SPACE is its own app»: the copy of Night runs as Space — its profile (profile.space) applied, its own storage namespace,
   its own name on the page and in the manifest, no Night name on screen; Night's precache and messages not named. CONTROL: the same reading
   of a Night-like page (its words fed in) must fail. */
import { profileCurrent } from '../../../core/profile.js';
import { STORE_NS } from '../../../core/storens.js';
import ES from '../../../apps/space/lang/es.js';
import PT from '../../../apps/space/lang/pt.js';
import DE from '../../../apps/space/lang/de.js';
import FR from '../../../apps/space/lang/fr.js';
import IT from '../../../apps/space/lang/it.js';
import KA from '../../../apps/space/lang/ka.js';
import { NIGHT_TEXTS } from '../../../apps/space/texts.js';   // SPACE-7: every space.* key of the English dictionary
const judge=x=>{ const d=[];
  if(x.profile!=='profile.space') d.push('profile '+x.profile);
  if(x.ns!=='space') d.push('storage namespace '+x.ns);
  if(!/Handsong Space/.test(x.title)) d.push('title «'+x.title+'»');
  if(/Handsong Night/.test(x.text)) d.push('«Handsong Night» on the page');
  if(x.appName!=='Handsong Space') d.push('application-name «'+x.appName+'»');
  return d; };
export async function checkSpaceIdentity(){
  const meta=n=>(document.querySelector(`meta[name="${n}"]`)||{}).content||'';
  const x={ profile:profileCurrent(), ns:STORE_NS, title:document.title, text:document.body.innerText, appName:meta('application-name') };
  const d=judge(x);
  const ctl=judge({ profile:'profile.night', ns:'night', title:'Handsong Night', text:'Handsong Night', appName:'Handsong Night' });
  if(ctl.length<5) d.push('CONTROL: a Night page read as Space ('+ctl.length+' of 5 caught)');
  /* SPACE-5: the stand's own texts in all eight languages, each its own (not English left in), and the link preview names Space's address */
  const langs=Object.entries({ es:ES, pt:PT, de:DE, fr:FR, it:IT, ka:KA });
  const EN=NIGHT_TEXTS.en, keys=Object.keys(EN).filter(k=>k.startsWith('space.'));
  if(keys.length<10 || !keys.every(k=>typeof NIGHT_TEXTS.ru[k]==='string' && NIGHT_TEXTS.ru[k]!==EN[k])) d.push('the stand’s keys in English and Russian: '+keys.length);
  const badText=(D, k)=>{ const v=D[k]; return typeof v!=='string' || v.length<3 || v===EN[k] || /space\./.test(v); };
  for(const [l, D] of langs) for(const k of keys) if(badText(D, k)) d.push(`${l} ${k}: ${JSON.stringify(D[k])}`);
  const og=(document.querySelector('meta[property="og:url"]')||{}).content||'', img=(document.querySelector('meta[property="og:image"]')||{}).content||'';
  if(!/^https:\/\/space\.handsong\.app\/$/.test(og) || !img.startsWith(og)) d.push(`link preview: ${og} · ${img}`);
  { const caught=keys.filter(k=>badText({ ...EN, [keys[0]]:keys[0] }, k)).length; if(caught!==keys.length) d.push(`CONTROL: English left in, a raw key and missing texts — ${caught} of ${keys.length} caught`); }
  return { pass:!d.length, diffs:d, note:`${x.profile}, namespace ${x.ns}, title «${x.title}»; control caught ${ctl.length} of 5; ${keys.length} stand texts in ${langs.length+2} languages; preview ${og}` };
}
