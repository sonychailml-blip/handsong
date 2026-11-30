/* LIGHT-23 row «LIGHT note names»: every scale Light offers in all 12 keys, spelled by theory (apps/light/spelling.js via names.js):
   (1) every name sounds as its note (letter + accidentals = the pitch class); (2) a seven-note scale uses each letter once, in order from the tonic;
   (3) major and natural minor: a real key signature — at most 7 accidentals, all sharps or all flats, never a double; the church modes never a double;
   (4) known cases exactly (F major B♭, E major F♯ G♯ C♯ D♯, D♭ major not C♯, C♯ minor not D♭, G minor B♭ E♭, A blues E♭, the whole-tone scale, the
   harmonic chromatic scale of C and D); (5) in the app: the field's names for the scale in play (G minor) and the key menu's tonic names.
   CONTROL: the old sharps-only names of F major and G minor break rule (2) — caught. */
import * as ST from '../../../core/state.js';
import { scaleById } from '../../../core/scales.js';
import { profileOf } from '../../../core/profile.js';
import { PROFILE } from '../../../apps/light/boot.js';
import { spellScale } from '../../../apps/light/spelling.js';
import { degName, keyNameIn } from '../../../apps/light/names.js';
import { setScale, setKey, keyName } from '../../../apps/light/controls.js';
const LET='CDEFGAB', NAT={ C:0, D:2, E:4, F:5, G:7, A:9, B:11 };
const pcOf=n=>((NAT[n[0]]+(n.match(/♯/g)||[]).length-(n.match(/♭/g)||[]).length)%12+12)%12;
const semisOf=s=>s.iv.map(x=>((x%12)+12)%12);
/* rule (2) on a list of names in degree order: each letter once, consecutive — a list of problems */
const lettersOk=names=>{ const t=LET.indexOf(names[0][0]); return names.every((n,i)=>n[0]===LET[(t+i)%7]) ? [] : ['letters '+names.join(' ')]; };
const MODES=new Set(['major','natural-minor','dorian','phrygian','lydian','mixolydian','locrian']);
const KNOWN=[['major',5,'F G A B♭ C D E'],['major',4,'E F♯ G♯ A B C♯ D♯'],['major',1,'D♭ E♭ F G♭ A♭ B♭ C'],['natural-minor',1,'C♯ D♯ E F♯ G♯ A B'],['natural-minor',7,'G A B♭ C D E♭ F'],
  ['blues',9,'A C D E♭ E G'],['minor-penta',9,'A C D E G'],['whole-tone',0,'C D E F♯ G♯ A♯'],['chromatic',0,'C D♭ D E♭ E F F♯ G A♭ A B♭ B'],['chromatic',2,'D E♭ E F F♯ G G♯ A B♭ B C C♯'],
  ['harmonic-minor',9,'A B C D E F G♯'],['dorian',2,'D E F G A B C']];
export async function checkLightNames(){
  const diffs=[], miss=s=>diffs.push(s), notes=[], keep={ scale:ST.scaleId, key:ST.tonic }; let cases=0;
  try{
    for(const id of profileOf(PROFILE).moods){ const s=scaleById(id); if(!s || s.edo!==12) continue; const semis=semisOf(s);
      for(let k=0;k<12;k++){ cases++; const sp=spellScale(id, semis, k); if(!sp){ miss(`${id} ${k}: not spelled`); continue; }
        const names=semis.map(st=>sp.names.get(st));
        semis.forEach((st,i)=>{ if(!names[i] || pcOf(names[i])!==(k+st)%12) miss(`${id} ${k}: ${names[i]} is not semitone ${st}`); });
        if(semis.length===7) for(const p of lettersOk(names)) miss(`${id} ${k}: ${p}`);
        if(MODES.has(id) && names.some(n=>/♯♯|♭♭/.test(n))) miss(`${id} ${k}: a double accidental (${names.join(' ')})`);
        if(id==='major' || id==='natural-minor'){ const sh=names.join('').split('♯').length-1, fl=names.join('').split('♭').length-1; if((sh && fl) || sh+fl>7) miss(`${id} ${k}: not a key signature (${names.join(' ')})`); } } }
    notes.push(cases+' scale-key cases');
    for(const [id,k,want] of KNOWN){ const s=scaleById(id); const sp=spellScale(id, semisOf(s), k), got=semisOf(s).map(st=>sp.names.get(st)).join(' '); if(got!==want) miss(`${id} in ${k}: ${got}, not ${want}`); }
    /* in the app */
    setScale('natural-minor'); setKey(7); const field=[0,1,2,3,4,5,6,7].map(d=>degName(d)).join(' ');
    if(field!=='G A B♭ C D E♭ F G') miss('the field names G minor '+field); else notes.push('G minor on the field: '+field);
    if(keyName(1,'major')!=='D♭' || keyName(1,'natural-minor')!=='C♯' || keyNameIn(6,'major')!=='F♯') miss(`the key menu names ${keyName(1,'major')} / ${keyName(1,'natural-minor')} / ${keyNameIn(6,'major')}`);
    /* CONTROL: the old names (sharps only) */
    const OLD=['C','C♯','D','D♯','E','F','F♯','G','G♯','A','A♯','B'], old=(k,semis)=>semis.map(st=>OLD[(k+st)%12]);
    if(!lettersOk(old(5, semisOf(scaleById('major')))).length || !lettersOk(old(7, semisOf(scaleById('natural-minor')))).length) miss('CONTROL: the sharps-only names passed the letters rule');
    else notes.push('CONTROL: sharps-only F major / G minor caught');
  } finally { setScale(keep.scale); setKey(keep.key); }
  return { pass:!diffs.length, diffs, note:notes.join(' · ') };
}
