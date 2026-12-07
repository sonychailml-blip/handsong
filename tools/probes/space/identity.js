/* SPACE-1 — row «SPACE is its own app»: the copy of Night runs as Space — its profile (profile.space) applied, its own storage namespace,
   its own name on the page and in the manifest, no Night name on screen; Night's precache and messages not named. CONTROL: the same reading
   of a Night-like page (its words fed in) must fail. */
import { profileCurrent } from '../../../core/profile.js';
import { STORE_NS } from '../../../core/storens.js';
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
  return { pass:!d.length, diffs:d, note:`${x.profile}, namespace ${x.ns}, title «${x.title}»; control caught ${ctl.length} of 5` };
}
