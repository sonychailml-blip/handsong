/* C0 (RUN 6, Night plan §2) — THE PROFILE RECORD and its validator. CORE: pure (rule #36), runs in node (data row «C0 profile records
   (core)»). A profile is a face of the same app: which roles it offers, the hands' defaults, the key, moods, timbres and effects it offers,
   the scene, the shell, labels. `profile.full` = today's app (every «offer» null = nothing is touched, nothing is narrowed); `profile.night`
   = Night v1. Records: data/profiles/<name>.json, listed in data/profiles/index.json; ids permanent (rule #37, PROFILE_IDS pinned). */
import { idSpace } from './registry.js';

export const PROFILE_FORMAT='handsong/profile', PROFILE_VERSION=1;
export const PROFILE_IDS=Object.freeze(['profile.full','profile.night','profile.light','profile.space','profile.jam']);   // pinned: never renamed or reused (CORE-30: + Light; CORE-34: + Space; CORE-38: + Jam)
export const PROFILE_ROLES=Object.freeze(['ld','ch','bs','dr']);
export const BACKGROUNDS=Object.freeze(['camera','forest','dark']);
export const LEVEL_DB=24, VOICES_MAX=16;   // RUN 8: voices — how many strikes of a struck timbre may ring at once in this face   // RUN 8: the largest per-timbre trim a profile may set (dB)
/* the hand functions each role offers (= ui.js HANDFN_OPTS values; the browser row «C0 profile round trip» compares the solo list) */
export const HAND_FNS=Object.freeze({ ld:Object.freeze(['fx','note','hold','therm','expr','loop']), bs:Object.freeze(['fx','note','hold','therm','loop']),
  ch:Object.freeze(['fx','latch','hold','loop']), dr:Object.freeze(['fx','hit','loop']) });
const FIELDS=['format','version','id','name','roles','handFn','noteModes','key','moods','timbres','effects','scene','backgrounds','shell',
  'noteField','labels','recording','ambience','levels','voices','volume','chain'];   // RUN 8: levels / voices / volume (optional) — a per-timbre level trim (dB) and strike cap; the volume curve's floor   // CORE-30: chain (optional) — the solo chain as data
const AXES=['x','y','z'];
/* CORE-30: the optional solo chain a profile opens with (the same entries as state.fxChains): Volume first (its permanent entry), each
   effect once; a parameter fixed (v01 0…1 or none = the instance's own value) or driven by the playing hand (no finger) or the effects
   hand (finger 0…3) along x / y / z. null = valid; otherwise ONE line naming «chain». */
function checkChain(c, effects, offered){
  if(!Array.isArray(c) || !c.length) return 'chain: a list of entries';
  const seen=new Set();
  for(const [i,e] of c.entries()){
    const at=`chain[${i}]`;
    if(!plain(e) || Object.keys(e).sort().join()!=='fxId,params' || typeof e.fxId!=='string' || !Array.isArray(e.params) || !e.params.length) return at+': {fxId, params}';
    if(i===0 ? e.fxId!=='vol' : e.fxId==='vol') return 'chain: Volume («vol») first and only first';
    if(seen.has(e.fxId)) return `chain: «${e.fxId}» twice`; seen.add(e.fxId);
    if(i>0 && effects && !effects.includes(e.fxId)) return `chain: «${e.fxId}» is not in this app`;
    if(i>0 && offered && !offered.includes(e.fxId)) return `chain: «${e.fxId}» is not an effect this profile offers`;
    for(const [j,q] of e.params.entries()){
      const pt=`${at}.params[${j}]`;
      if(!plain(q)) return pt+': an object';
      if(q.mode==='fixed'){ if(Object.keys(q).some(k=>k!=='mode' && k!=='v01') || ('v01' in q && !(typeof q.v01==='number' && q.v01>=0 && q.v01<=1))) return pt+': fixed {v01 0…1}'; }
      else if(q.mode==='drive'){
        if(q.hand!=='play' && q.hand!=='fx') return pt+': hand «play» or «fx»';
        if(!AXES.includes(q.axis) || typeof q.inv!=='boolean') return pt+': axis x / y / z, inv true / false';
        if(q.hand==='fx' ? !(Number.isInteger(q.finger) && q.finger>=0 && q.finger<=3) : 'finger' in q) return pt+': a finger 0…3 for the effects hand only';
        if(Object.keys(q).some(k=>!['mode','hand','axis','inv','finger'].includes(k))) return pt+': unknown key';
      }
      else return pt+': mode «fixed» or «drive»';
    }
  }
  return null;
}
const plain=o=> o!==null && typeof o==='object' && !Array.isArray(o);
const strList=a=> Array.isArray(a) && a.length>0 && a.every(x=>typeof x==='string') && new Set(a).size===a.length;
/* null = valid; otherwise ONE line naming the field. known (optional, each a list): roles, handFns {role:[values]}, modes, timbres,
   effects — what this app has (the node row passes the data files; the browser passes its live tables). Absent lists are not checked
   (hand functions default to HAND_FNS). CORE-8: rooms, ambiences — the app's room and ambience ids; absent (the page checks its profile
   before the app registers them), only the id's shape is checked: «room.…», «ambience.…». */
export function checkProfile(p, known={}){
  if(!plain(p)) return 'not an object';
  for(const k of Object.keys(p)) if(!FIELDS.includes(k)) return `unknown field «${k}»`;
  if(p.format!==PROFILE_FORMAT) return 'format: '+JSON.stringify(p.format);
  if(p.version!==PROFILE_VERSION) return 'version: '+JSON.stringify(p.version);
  if(idSpace(p.id)!=='builtin' || !p.id.startsWith('profile.')) return 'id: «'+p.id+'» is not a profile id';
  if(!plain(p.name) || typeof p.name.en!=='string' || typeof p.name.ru!=='string' || !p.name.en || !p.name.ru) return 'name: {en, ru}';
  const roles=known.roles||PROFILE_ROLES;
  if(!strList(p.roles) || p.roles.some(r=>!roles.includes(r))) return 'roles: '+JSON.stringify(p.roles);
  if(p.handFn!==null){
    if(!plain(p.handFn)) return 'handFn: null or {role:{L,R}}';
    for(const [r,h] of Object.entries(p.handFn)){
      if(!p.roles.includes(r)) return `handFn.${r}: a role this profile does not offer`;
      if(!plain(h) || Object.keys(h).sort().join()!=='L,R') return `handFn.${r}: {L, R}`;
      const ok=(known.handFns||HAND_FNS)[r]; if(ok) for(const s of ['L','R']) if(!ok.includes(h[s])) return `handFn.${r}.${s}: «${h[s]}»`;
    }
  }
  if(p.noteModes!==null){
    if(!strList(p.noteModes) || p.noteModes.some(m=>m!=='note' && m!=='hold')) return 'noteModes: null or a list of «note» / «hold»';
    if(!p.handFn || !p.handFn.ld || ![p.handFn.ld.L, p.handFn.ld.R].some(v=>p.noteModes.includes(v))) return 'noteModes: the playing hand (handFn.ld) must start in one of them';
  }
  if(p.key!==null && (!plain(p.key) || !Number.isInteger(p.key.tonic) || p.key.tonic<0 || p.key.tonic>11 || !Number.isInteger(p.key.cents) || Math.abs(p.key.cents)>50
      || Object.keys(p.key).length!==2)) return 'key: null or {tonic 0…11, cents −50…50}';
  for(const [f, list] of [['moods', known.modes], ['timbres', known.timbres], ['effects', known.effects]]){
    const v=p[f]; if(v===null) continue;
    if(!strList(v)) return f+': null or a list of ids';
    if(list) for(const id of v) if(!list.includes(id)) return `${f}: «${id}» is not in this app`;
  }
  if(p.timbres && p.timbres.some(id=>!id.startsWith('solo.')) && p.roles.length===1 && p.roles[0]==='ld') return 'timbres: a solo-only profile offers solo timbres';
  const idOk=(v, list, re)=> list ? list.includes(v) : typeof v==='string' && re.test(v);
  if(p.scene!==null && !idOk(p.scene, known.rooms, /^room\.[a-z][\w-]*$/)) return 'scene: null or '+(known.rooms ? 'one of '+known.rooms.join(' / ') : 'a room id «room.…»');
  if(!strList(p.backgrounds) || p.backgrounds.some(b=>!BACKGROUNDS.includes(b))) return 'backgrounds: a list of '+BACKGROUNDS.join(' / ');
  if(p.backgrounds.some(b=>b!=='camera') && p.scene===null && p.backgrounds.includes('forest')) return 'backgrounds: «forest» needs a scene';
  if(p.shell!=='full' && p.shell!=='night') return 'shell: «full» or «night»';
  if(p.noteField!=='full' && p.noteField!=='glow') return 'noteField: «full» or «glow»';
  if(p.labels!=='full' && p.labels!=='plain') return 'labels: «full» or «plain»';
  if(typeof p.recording!=='boolean') return 'recording: true or false';
  if(p.ambience!==null && !idOk(p.ambience, known.ambiences, /^ambience\.[a-z][\w-]*$/)) return 'ambience: null or '+(known.ambiences ? 'one of '+known.ambiences.join(' / ') : 'an ambience id «ambience.…»');
  if('levels' in p){ if(!plain(p.levels)) return 'levels: {timbre id: dB}';
    for(const [id,db] of Object.entries(p.levels)){ if(!p.timbres || !p.timbres.includes(id)) return `levels: «${id}» is not a timbre this profile offers`;
      if(typeof db!=='number' || !Number.isFinite(db) || Math.abs(db)>LEVEL_DB) return `levels.${id}: dB within ±${LEVEL_DB}`; } }
  if('voices' in p){ if(!plain(p.voices)) return 'voices: {timbre id: strikes}';
    for(const [id,n] of Object.entries(p.voices)){ if(!p.timbres || !p.timbres.includes(id)) return `voices: «${id}» is not a timbre this profile offers`;
      if(!Number.isInteger(n) || n<1 || n>VOICES_MAX) return `voices.${id}: a whole number 1…${VOICES_MAX}`; } }
  if('volume' in p && (!plain(p.volume) || Object.keys(p.volume).join()!=='left' || typeof p.volume.left!=='number' || !(p.volume.left>=0 && p.volume.left<=1)))
    return 'volume: {left: 0…1} — the amplitude at the far left as a share of the right';
  if('chain' in p){ const why=checkChain(p.chain, known.effects, p.effects); if(why) return why; }
  return null;
}
/* the CONTROLS of the node row: each damage must be refused with a line naming its field */
export const PROFILE_DAMAGES=Object.freeze([
  ['roles', p=>{ p.roles=['ld','harp']; }],
  ['handFn', p=>{ p.handFn={ ch:{ L:'latch', R:'latch' } }; p.roles=['ld']; }],
  ['handFn.ld.R', p=>{ p.handFn={ ld:{ L:'fx', R:'fly' } }; }],
  ['noteModes', p=>{ p.noteModes=['note','latch']; }],
  ['key', p=>{ p.key={ tonic:12, cents:0 }; }],
  ['moods', p=>{ p.moods=['no-such-mode']; }],
  ['timbres', p=>{ p.timbres=['solo.no-such-timbre']; }],
  ['effects', p=>{ p.effects=['flanger']; }],
  ['scene', p=>{ p.scene='monastery'; }],
  ['scene', p=>{ p.scene='room.monastery'; }],   // CORE-8: a room id the app does not have
  ['ambience', p=>{ p.ambience='ambience.sea'; }],
  ['backgrounds', p=>{ p.backgrounds=['camera','aurora']; }],
  ['shell', p=>{ p.shell='kiosk'; }],
  ['labels', p=>{ p.labels='none'; }],
  ['recording', p=>{ p.recording='yes'; }],
  ['id', p=>{ p.id='u.night'; }],
  ['unknown field', p=>{ p.theme='night'; }],
  ['levels', p=>{ p.levels={ 'solo.firefly':60 }; }],
  ['voices', p=>{ p.voices={ 'solo.handpan':99 }; }],
  ['volume', p=>{ p.volume={ left:1.5 }; }],
  ['chain', p=>{ p.chain=[{ fxId:'cecho', params:[{ mode:'fixed' }] }]; }],   // CORE-30: Volume not first
  ['chain', p=>{ p.chain=[{ fxId:'vol', params:[{ mode:'drive', hand:'play', axis:'x', inv:false }] }, { fxId:'cecho', params:[{ mode:'drive', hand:'fx', axis:'y', inv:false }] }]; }],   // the effects hand without a finger
  ['chain', p=>{ p.chain=[{ fxId:'vol', params:[{ mode:'drive', hand:'play', axis:'x', inv:false }] }, { fxId:'dly', params:[{ mode:'fixed' }] }]; }],   // an effect the profile does not offer
]);
