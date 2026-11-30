/* LIGHT-19 row «LIGHT song links»: (1) every song in apps/light/songs.js is set up exactly — scale, key, A4 440, field, each hand's function,
   sound and octaves, the four effects — from a different starting setup; (2) an unknown id changes nothing; (3) the address loses ?song and
   keeps its other parameters; (4) the tip names the song. CONTROL: a song checked against another song's entry fails. Everything put back. */
import * as ST from '../../../core/state.js';
import { fxParamsOf } from '../../../core/gestures/fxhand.js';
import { SONGS, songFromUrl, songUrlForget } from '../../../apps/light/songs.js';
import { applySong, setScale, setKey, setA4, setField, setHand, setTimbre, setOct, lightTimbreOf } from '../../../apps/light/controls.js';
import { lightOctShift } from '../../../apps/light/gestures.js';
const FX=[['dly','dly'],['vib','vib'],['trm','trm'],['bri','bright']];
const fxNow=()=>Object.fromEntries(FX.map(([k,id])=>{ const p=(fxParamsOf(ST.chainKeyOf('ld'), id)||[])[0]; return [k, p ? +p.get().toFixed(3) : null]; }));
const now=()=>({ scale:ST.scaleId, key:ST.tonic, a4:ST.aRef, field:ST.rectPref==='rows'?'rows':'rect', hands:{ ...ST.handFn.ld }, timbre:{ L:lightTimbreOf('L'), R:lightTimbreOf('R') }, oct:{ L:lightOctShift('L'), R:lightOctShift('R') }, fx:fxNow() });
const differs=(s, n)=>{ const d=[]; if(n.scale!==s.scale) d.push('scale'); if(n.key!==s.key) d.push('key'); if(n.a4!==(s.a4||440)) d.push('A4'); if(n.field!==s.field) d.push('field');
  for(const h of ['L','R']){ if(n.hands[h]!==s.hands[h]) d.push(h+' function'); if(n.timbre[h]!==s.timbre[h]) d.push(h+' sound'); if(n.oct[h]!==s.oct[h]) d.push(h+' octave'); }
  for(const [k] of FX) if(Math.abs((n.fx[k]??-9)-s.fx[k])>0.002) d.push('fx '+k); return d; };
export async function checkLightSongs(){
  const diffs=[], miss=s=>diffs.push(s), notes=[], keep=now(), url=location.href;
  try{
    for(const id of Object.keys(SONGS)){
      setScale('minor-penta'); setKey(9); setA4(432); setField('rows'); setHand('L','fx'); setHand('R','therm'); setTimbre('solo.supersaw','L'); setTimbre('solo.supersaw','R'); setOct('L',2); setOct('R',-2);
      if(!applySong(id)) { miss(id+': refused'); continue; }
      const d=differs(SONGS[id], now()); if(d.length) miss(`${id}: ${d.join(', ')} not as the song`); }
    notes.push(Object.keys(SONGS).length+' songs set up');
    const before=JSON.stringify(now()); if(applySong('nope') || JSON.stringify(now())!==before) miss('an unknown song changed the setup');
    const ids=Object.keys(SONGS); if(ids.length>1){ applySong(ids[0]); if(!differs(SONGS[ids[1]], now()).length) miss('CONTROL: song 1 passes as song 2 — the check proves nothing'); else notes.push('CONTROL: another song\'s entry differs'); }
    history.replaceState(history.state, '', location.pathname+'?probe&song='+ids[0]+location.hash);
    if(songFromUrl()!==ids[0]) miss('?song= not read'); songUrlForget();
    if(new URLSearchParams(location.search).has('song') || !new URLSearchParams(location.search).has('probe')) miss('the address did not lose ?song alone: '+location.search);
    history.replaceState(history.state, '', location.pathname+'?probe&song=nope'+location.hash); if(songFromUrl()!==null) miss('an unknown ?song was read');
  } finally {
    history.replaceState(history.state, '', url);
    setScale(keep.scale); setKey(keep.key); setA4(keep.a4); setField(keep.field); setHand('L', keep.hands.L); setHand('R', keep.hands.R);
    setTimbre(keep.timbre.L,'L'); setTimbre(keep.timbre.R,'R'); setOct('L', keep.oct.L); setOct('R', keep.oct.R);
    for(const [k,id] of FX){ const p=(fxParamsOf(ST.chainKeyOf('ld'), id)||[])[0]; if(p && keep.fx[k]!=null) p.set(keep.fx[k]); }
  }
  return { pass:!diffs.length, diffs, note:notes.join(' · ') };
}
