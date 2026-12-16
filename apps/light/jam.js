/* JAM-1 — JAM'S LISTENING, ON THE SCREEN AND IN THE FIELD. What Jam hears (listen.js → pure/hear.js) becomes:
   · the KEY of the note field: the heard key's pentatonic (the safest: no note of it clashes with the music's chords) or its whole scale (major /
     natural minor), applied when no hand is sounding (or after FIELD_WAIT_MS at the most: a field that moved under a held note would jump);
   · the CHORD's notes, glowing on the field (draw.js) — the field never moves with a chord;
   · the TUNING: a recording tuned away from A4 = 440 moves A4 with it.
   A key or scale picked by hand pauses the following (the person chose; «Follow the key» in the sheet turns it on again).
   On the screen: a pill at the top (what Jam hears; a tap opens the sheet), the same line under the scale while the controls show, the listening
   sheet (the source, the field, three switches, a live readout), a short toast when the key moves, and once a card that asks what to listen to.
   Kept on this device (namespaced): the field, the switches and whether the card was answered — never the source (a permission is asked by a tap). */
import './jamtexts.js';   // LIGHT-33: the listening's texts come with it (this module loads only when asked — jamdoor.js)
import { tonic, scaleId, aRef } from '../../core/state.js';
import { CUR, IVX, viewKey, scaleById } from '../../core/scales.js';
import { L, t, lang, onLangChange } from '../../core/i18n.js';
import { nsKey } from '../../core/storens.js';
import { onLightFrame, onLightStart, lightStarted } from './boot.js';
import { lightSheetAdd, lightSheetShow, lightSheetKind, lightSheetOpen, lightSheetHide, lightOnManualPick, applyHeard, setA4 } from './controls.js';
import { setLightGlow, setLightDim, setLightPulse } from './draw.js';
import { lightNoteHelpSet, lightNoteSnapSet } from './engine.js';
import { helpNote, helpOff, setHelpLevel } from './help.js';
import { HELP_LEVELS, dimmedPcs } from './pure/help.js';
import { keyNameIn } from './names.js';
import { modeNameOf } from './modenames.js';
import { spellScale } from './spelling.js';
import { CHORDS, chordPcs } from './pure/hear.js';
import { onHeard, listenStart, listenStarting, listenStop, listenKind, listenState, listenLevel, setListenOwn, listenTuned, tabAudioOffered, micOffered, listenPlays, setListenAhead, setListenMusicVol, setListenRhythm, setListenClipMusic, listenClipAudio, setListenDuck, listenBeatAt, listenBpm, listenNow, listenOutLat, LISTEN } from './listen.js';
import { learnOn, learnBegin, learnJamSet, learnJamDue } from './learn.js';
import { homeCardOpen } from './cards.js';
import { clipBusy, clipListenSet } from './clip.js';
import { lightCalBusy } from './calib.js';

export const JAM=Object.freeze({ fieldWaitMs:3000, toastMs:3200, askAfterMs:1500, levelLo:-75, levelHi:-25, pulseS:0.15, snapMaxS:0.12, learnAfterMs:2500, levelMs:125 });   // JAM-8: Part 3 of the lesson waits this after the first listening; JAM-6: the pulse's length; the longest a note waits for the beat
export const FIELD_SCALES=Object.freeze({ penta:Object.freeze({ major:'major-penta', minor:'minor-penta' }), scale:Object.freeze({ major:'major', minor:'natural-minor' }) });
/* JAM-2: the SAFEST notes of a heard mode (the «Pentatonic» choice): its pentatonic when all five lie inside it — none of them clashes with the
   mode's own chords; the harmonic minor too (its ♭7 against the V chord's leading tone is the idiom's own «blue» note, and a minor song with a
   major V reads as harmonic minor); a mode with no such pentatonic among Jam's scales (Hungarian minor, Phrygian dominant…) is shown whole */
export const SAFE=Object.freeze({ major:'major-penta', lydian:'major-penta', mixolydian:'major-penta', 'major-penta':'major-penta',
  'natural-minor':'minor-penta', dorian:'minor-penta', phrygian:'minor-penta', blues:'minor-penta', 'minor-penta':'minor-penta', 'harmonic-minor':'minor-penta' });
const PREFS=nsKey('handsong.jamPrefs');
export const RHYTHM=Object.freeze(['off','pulse','snap']);   // JAM-6: the beat unused / a pulse on the field / notes wait for the next half beat
const $=id=>document.getElementById(id);
let prefs={ field:'penta', follow:true, tune:true, glow:true, asked:false, help:'resolve', ahead:true, music:0.8, rhythm:'off', clipMusic:true };   // JAM-3: help — the level against the chord; JAM-5: ahead, the music's volume
const PROBE=new URLSearchParams(location.search).has('probe');   // the runners' pages: the card only when a row asks for it
const ownPcs=[];   // JAM-2: the pitch classes Jam's hands sound now (a microphone hears them: taken out of what is heard)
let learnAt=0, readT=0, pending=null, sounding=false, readout=null, toastT=0, pillText='', startedAt=0, asking=false, askWanted=false;   // LIGHT-33: askWanted — the card asked for (the start card's button, ?jam, jam.handsong.app)

function prefsLoad(){ try{ const p=JSON.parse(localStorage.getItem(PREFS)||'null'); if(p && typeof p==='object') prefs={ ...prefs, ...p, field: p.field==='scale' ? 'scale' : 'penta', help: HELP_LEVELS.includes(p.help) ? p.help : 'resolve',
  ahead: p.ahead!==false, clipMusic: p.clipMusic!==false, rhythm: RHYTHM.includes(p.rhythm) ? p.rhythm : 'off', music: Number.isFinite(+p.music) ? Math.max(0, Math.min(1, +p.music)) : 0.8 }; }catch(e){} }
function prefsSave(){ try{ localStorage.setItem(PREFS, JSON.stringify(prefs)); }catch(e){} }

/* ── names ── */
export const scaleFor=(key, field=prefs.field)=> FIELD_SCALES[field==='scale' ? 'scale' : 'penta'][key.minor ? 'minor' : 'major'];
export function keyLabel(key){ if(!key) return ''; const note=keyNameIn(key.tonic, key.minor ? 'natural-minor' : 'major') || String(key.tonic);
  return t(key.minor ? 'jam.minor' : 'jam.major').replace('{note}', note); }
/* JAM-2: what the music is in — its MODE once heard (it governs: its notes are the song's), before that the key's major / minor.
   { tonic, id (a Jam scale id), label } or null */
export function heardHome(S=listenState()){
  if(S.mode) return { tonic:S.mode.tonic, id:S.mode.id, label:modeLabel(S.mode) };
  return S.key ? { tonic:S.key.tonic, id: S.key.minor ? 'natural-minor' : 'major', label:keyLabel(S.key) } : null; }
export function modeLabel(md){ if(md.id==='major' || md.id==='natural-minor') return keyLabel({ tonic:md.tonic, minor:md.id==='natural-minor' });
  const note=keyNameIn(md.tonic, md.id) || String(md.tonic), sc=scaleById(md.id); let name=modeNameOf(md.id) || (sc ? L(sc.name) : md.id);
  if(lang!=='en' && lang!=='de') name=name.charAt(0).toLowerCase()+name.slice(1);   // «D Dorian», «Ре дорийский», «Re dórico»
  return note+' '+name; }
export const fieldFor=(h, field=prefs.field)=> field==='scale' ? h.id : (SAFE[h.id] || h.id);
/* a chord's name in the heard key's spelling (its harmonic chromatic names: in C, B♭ not A♯) */
export function chordLabel(ch, key){ if(!ch) return ''; const k= key ? key.tonic : ch.root, sp=spellScale('chromatic', [], k), st=((ch.root-k)%12+12)%12;
  const root= sp ? sp.names.get(st) : String(ch.root); return root+CHORDS[ch.type].suffix; }

/* ── the field follows the key ── */
function want(){ const h=heardHome(); if(!prefs.follow || !h) return null; return { tonic:h.tonic, id:fieldFor(h), label:h.label }; }
function schedule(now=performance.now()){ const w=want(); pending= w && (w.tonic!==tonic || w.id!==scaleId) ? { ...w, since:now } : null; }
function applyNow(){ const p=pending; pending=null; if(!p) return false; applyHeard(p.tonic, p.id); toast(t('jam.now').replace('{key}', p.label)); return true; }
function tuneNow(){ const S=listenState(); if(!prefs.tune || !S.tuneC) { listenTuned(); return; } const hz=setA4(aRef*Math.pow(2, S.tuneC/1200)); listenTuned(); toast(t('jam.tuned').replace('{hz}', String(hz))); }

/* ── what the person sees ── */
function toast(s){ const e=$('jamToast'); if(!e) return; e.textContent=s; e.hidden=false; clearTimeout(toastT); toastT=setTimeout(()=>{ e.hidden=true; }, JAM.toastMs); }
function line(){ const kind=listenKind(), S=listenState();
  if(kind==='off') return t('light.jam');   // LIGHT-33: not listening — the button says what it opens
  const h=heardHome(S); if(!h) return t('jam.pill.wait');
  const k=h.label, c= prefs.glow && S.chord ? chordLabel(S.chord, h) : '';
  return (prefs.follow ? k : t('jam.pill.held').replace('{key}', k)) + (c ? ' · '+c : ''); }
function paint(){ const s=line(); if(s!==pillText){ pillText=s; for(const id of ['jamPillText','jamListenText']){ const e=$(id); if(e) e.textContent=s; } }
  const on=listenKind()!=='off'; for(const id of ['jamPill','jamListenBtn']){ const e=$(id); if(e) e.classList.toggle('on', on); }
  if(readout && lightSheetKind()==='listen') readout(); else readout=null; }
function glowSync(){ const S=listenState(), ch= listenKind()!=='off' && S.chord ? chordPcs(S.chord) : null;
  setLightGlow(prefs.glow && ch ? new Set(ch) : null); setLightDim(prefs.glow && ch ? dimmedPcs(prefs.help, ch) : null); setHelpLevel(prefs.help); }
function level01(){ const v=listenLevel(); return Math.max(0, Math.min(1, (v-JAM.levelLo)/(JAM.levelHi-JAM.levelLo))); }
let lastLv=-1;
/* JAM-10: the level dot — at most 8 times a second, in five steps (measured: a change every frame cost 7 % of the frames at 4× CPU slowdown) */
let lvAt=0;
function levelPaint(now){ if(now-lvAt<JAM.levelMs) return; lvAt=now; const lv= listenKind()==='off' ? 0 : Math.round(level01()*4)/4; if(lv===lastLv) return; lastLv=lv;
  for(const id of ['jamPillDot','jamListenDot']){ const e=$(id); if(e) e.style.setProperty('--jam-lv', String(lv)); } }

/* ── the source: started from the person's tap (a tab's choice needs one) ── */
export async function jamListen(kind){
  if(kind!=='mic' && kind!=='tab'){ listenStop(); paint(); glowSync(); return null; }
  const why=await listenStart(kind);
  if(why) toast(t('jam.err.'+why)); else { prefs.asked=true; prefsSave(); }
  paint(); glowSync(); if(lightSheetKind()==='listen') lightSheetShow('listen');
  return why;
}
/* the listening sheet (controls.js opens it; built here) */
function buildSheet(B, { el, seg }){
  const kinds=[['off', t('jam.src.off')]]; if(micOffered()) kinds.push(['mic', t('jam.src.mic')]); if(tabAudioOffered()) kinds.push(['tab', t('jam.src.tab')]);
  B.appendChild(el('p','light-lbl', t('jam.src')));
  B.appendChild(seg(kinds, listenKind(), v=>{ if(v!==listenKind()) jamListen(v); }));
  const k=listenKind(); if(k!=='off') B.appendChild(el('p','light-note', t(k==='tab' ? 'jam.src.tabNote' : 'jam.src.micNote')));
  else if(tabAudioOffered()) B.appendChild(el('p','light-note', t('jam.src.tabNote')));
  if(k!=='off'){ const b=el('button','light-item jam-learn-btn', t('jam.learn.open')); b.onclick=()=>{ lightSheetHide(); learnAt=0; learnBegin('jhear'); }; B.appendChild(b); }   // JAM-8
  /* JAM-5: a tab Jam plays itself — ahead of the music, and the music's volume (the browser keeps the tab silent) */
  if(k==='tab'){ if(listenPlays()){
      const r=el('div','jam-sw'); r.appendChild(el('span', null, t('jam.ahead')));
      r.appendChild(seg([[true, t('jam.on')], [false, t('jam.off')]], !!prefs.ahead, v=>{ prefs.ahead=v; prefsSave(); setListenAhead(v); glowSync(); paint(); lightSheetShow('listen'); })); B.appendChild(r);
      B.appendChild(el('p','light-note', t(prefs.ahead ? 'jam.ahead.note' : 'jam.ahead.offNote').replace('{s}', String(LISTEN.aheadS).replace('.', lang==='en' ? '.' : ','))));
      const w=el('div','light-sl'); w.appendChild(el('p','light-lbl', t('jam.music')));
      const v=el('input'); v.type='range'; v.min='0'; v.max='1'; v.step='0.01'; v.value=String(prefs.music); v.id='jamMusicVol';
      v.oninput=()=>{ prefs.music=+v.value; setListenMusicVol(prefs.music); prefsSave(); }; w.appendChild(v); B.appendChild(w); }
    else B.appendChild(el('p','light-note', t('jam.ahead.none')));
    /* JAM-9: the tab's music in the clips (on by default) — and a word about someone else's song in a post */
    const r=el('div','jam-sw'); r.appendChild(el('span', null, t('jam.clipMusic')));
    r.appendChild(seg([[true, t('jam.on')], [false, t('jam.off')]], !!prefs.clipMusic, v=>{ prefs.clipMusic=v; prefsSave(); setListenClipMusic(v); lightSheetShow('listen'); })); B.appendChild(r);
    B.appendChild(el('p','light-note', t(prefs.clipMusic ? 'jam.clipMusic.note' : 'jam.clipMusic.offNote'))); }
  /* the live readout: what is heard now (rewritten in place on every change; never the sheet rebuilt) */
  const box=el('div','jam-read'), lvl=el('span','jam-read-lv'), keyV=el('b'), chV=el('b');
  const row=(label, v)=>{ const r=el('div','jam-read-row'); r.append(el('span', null, label), v); return r; };
  box.append(el('p','light-lbl', t('jam.hear')), row(t('jam.key'), keyV), row(t('jam.chord'), chV), lvl); B.appendChild(box);
  readout=()=>{ const S=listenState(), off=listenKind()==='off';
    const h=heardHome(S); keyV.textContent= off ? '—' : h ? h.label : t('jam.hear.none'); chV.textContent= off || !S.chord ? '—' : chordLabel(S.chord, h);
    lvl.style.setProperty('--jam-lv', String(off ? 0 : level01())); };
  readout();
  B.appendChild(el('p','light-lbl', t('jam.notes')));
  B.appendChild(seg([['penta', t('jam.notes.penta')], ['scale', t('jam.notes.scale')]], prefs.field, v=>{ prefs.field=v; prefsSave(); schedule(); applyNow(); lightSheetShow('listen'); }));
  const sw=(label, k, after)=>{ const r=el('div','jam-sw'); r.appendChild(el('span', null, t(label)));
    r.appendChild(seg([[true, t('jam.on')], [false, t('jam.off')]], !!prefs[k], v=>{ prefs[k]=v; prefsSave(); if(after) after(v); paint(); lightSheetShow('listen'); })); B.appendChild(r); };
  /* JAM-3: the Help — four levels and a line saying what the chosen one does */
  B.appendChild(el('p','light-lbl', t('jam.help')));
  { const hs=seg(HELP_LEVELS.map(k=>[k, t('jam.help.'+k)]), prefs.help, v=>{ prefs.help=v; prefsSave(); glowSync(); lightSheetShow('listen'); }); hs.classList.add('jam-seg4'); B.appendChild(hs); }
  B.appendChild(el('p','light-note', t('jam.help.note.'+prefs.help)));
  sw('jam.follow', 'follow', v=>{ if(v){ schedule(); applyNow(); } else pending=null; });
  sw('jam.tune', 'tune');
  sw('jam.glow', 'glow', ()=>glowSync());
  /* JAM-6: Rhythm — off (default) / a pulse on the beat / notes snapped onto it; the tempo heard, when sure */
  B.appendChild(el('p','light-lbl', t('jam.rhythm')));
  B.appendChild(seg(RHYTHM.map(k=>[k, t('jam.rhythm.'+k)]), prefs.rhythm, v=>{ prefs.rhythm=v; prefsSave(); setListenRhythm(v!=='off'); lightSheetShow('listen'); }));
  { const n=el('p','light-note', t('jam.rhythm.note.'+prefs.rhythm)); B.appendChild(n);
    if(prefs.rhythm!=='off'){ const bpm=el('p','light-note jam-bpm'); B.appendChild(bpm); const was=readout;
      readout=()=>{ was(); const b=Math.round(listenBpm()); bpm.textContent= b ? t('jam.rhythm.bpm').replace('{n}', String(b)) : t('jam.rhythm.none'); }; readout(); } }
}
/* JAM-6: where a note's attack waits — the next half beat when it is near (≤ snapMaxS); else at once */
function snapAt(){ if(prefs.rhythm!=='snap') return null; const now=listenNow(), b=listenBeatAt(now); if(!b) return null;
  const h=b.period/2, g=b.prev+Math.ceil((now-b.prev)/h - 1e-9)*h; return g-now>0.005 && g-now<=JAM.snapMaxS ? g : null; }
let pulseOn=false;
function pulseTick(){ let v=0;
  if(prefs.rhythm!=='off' && listenKind()!=='off'){ const t=listenNow()-listenOutLat(), b=listenBeatAt(t);
    if(b){ const since= t>=b.prev ? t-b.prev : t-(b.prev-b.period); if(since>=0 && since<JAM.pulseS) v=1-since/JAM.pulseS; } }
  setLightPulse(v); const on=v>0; if(on!==pulseOn){ pulseOn=on; const d=$('jamPillDot'); if(d) d.classList.toggle('jam-beat', on); } }
/* JAM-8: what the lesson's Part 3 reads — listening, the chord heard, whether a sounding note is the chord's or a dimmed one */
function jamLearnLook(){ const S=listenState(), live=listenKind()!=='off', on=live || listenStarting(),   // JAM-10: a source being switched still counts as listening
  ch= live && S.chord ? chordPcs(S.chord) : null, dim= ch ? dimmedPcs(prefs.help, ch) : [];
  return { listening:on, chord:!!ch, chordKey: ch ? S.chord.root+':'+S.chord.type : '', glow: !!ch && ownPcs.some(p=>ch.includes(p)), dim: ownPcs.some(p=>dim.includes(p)),
    nodim: prefs.help==='free', level: prefs.help }; }
/* the card that asks once what to listen to (after the lesson, when nothing else is open) */
function askShow(){ asking=true; $('jamAskTab').hidden=!tabAudioOffered(); $('jamAskMic').hidden=!micOffered(); $('jamAsk').hidden=false; }
function askClose(){ asking=false; $('jamAsk').hidden=true; prefs.asked=true; prefsSave(); }

function frame(now, hands){
  sounding=hands.some(h=>h.play && h.pinch);
  ownPcs.length=0; if(sounding){ const s=CUR(), iv=IVX(s), k=viewKey(s), add=d=>{ if(d!=null && iv[d]!=null){ const p=((k+iv[d])%12+12)%12; if(!ownPcs.includes(p)) ownPcs.push(p); } };
    for(const h of hands) if(h.play && h.pinch){ if(h.fn==='therm') add(h.deg); else for(const n of Object.values(h.fing||{})) add(n.deg); } }
  const pill=$('jamPill'), ctlOn=$('lightCtl').classList.contains('on'), show=lightStarted() && !ctlOn && !asking && (listenKind()!=='off' || listenStarting());   // LIGHT-33: the pill only while Handsong listens
  if(pill.hidden===show) pill.hidden=!show;
  pulseTick(); levelPaint(now); if(readout && now-readT>=200){ readT=now; if(lightSheetKind()==='listen') readout(); else readout=null; }
  if(pending && (!sounding || now-pending.since>=JAM.fieldWaitMs)) applyNow();
  /* JAM-8: Part 3 of the lesson, once, a moment after Jam first listens — when nothing else is open */
  if(learnAt && listenKind()==='off' && !listenStarting()) learnAt=0;
  else if(learnAt && now>=learnAt && !learnOn() && !lightSheetOpen() && !homeCardOpen() && !clipBusy() && !asking && !lightCalBusy()){ learnAt=0; if(learnJamDue()) learnBegin('jhear'); }
  if(askWanted && !asking && lightStarted() && now-startedAt>=JAM.askAfterMs && listenKind()==='off' && !learnOn() && !lightSheetOpen() && !homeCardOpen() && !clipBusy() && !lightCalBusy()){ askWanted=false; askShow(); }   // LIGHT-33: only when asked for
}
export function jamWire(fill){
  prefsLoad();   // a paused following still hears the key (the pill names it, «held»); only the field stays
  lightNoteHelpSet(helpNote, helpOff); setHelpLevel(prefs.help);
  setListenAhead(prefs.ahead); setListenMusicVol(prefs.music); setListenClipMusic(prefs.clipMusic); clipListenSet(listenClipAudio, setListenDuck);   // JAM-5; JAM-9 (LIGHT-33: the clip gets the tab's music from here)
  setListenRhythm(prefs.rhythm!=='off'); lightNoteSnapSet(snapAt, listenNow);   // JAM-6   // JAM-3: every sounding note passes the Help
  setListenOwn(()=>ownPcs);   // a microphone hears Jam too: its own notes are taken out of what is heard (JAM-2)
  lightSheetAdd('listen', 'jam.listen', buildSheet);
  lightOnManualPick(()=>{ if(!prefs.follow) return; prefs.follow=false; pending=null; prefsSave(); paint(); if(listenKind()!=='off') toast(t('jam.paused')); });
  learnJamSet(jamLearnLook);   // JAM-8
  onHeard(ev=>{ if(ev.start && !PROBE && listenKind()!=='off' && !learnOn() && learnJamDue()) learnAt=performance.now()+JAM.learnAfterMs;
    if(ev.key || ev.mode) schedule(); if(ev.tune) tuneNow(); if(ev.chord || ev.start || ev.stop) glowSync(); paint(); });
  $('jamPill').onclick=()=>lightSheetShow('listen'); $('jamListenBtn').onclick=jamOpen;   // LIGHT-33: not listening — the card; listening — the sheet
  $('jamAskMic').onclick=()=>{ askClose(); jamListen('mic'); }; $('jamAskTab').onclick=()=>{ askClose(); jamListen('tab'); }; $('jamAskLater').onclick=askClose;
  addEventListener('keydown', e=>{ if(asking && e.key==='Escape') askClose(); });
  if(fill) for(const id of ['jamPill','jamListenBtn','jamAsk']) fill($(id));
  onLightStart(()=>{ startedAt=performance.now(); paint(); });
  onLightFrame(frame);
  onLangChange(()=>{ pillText=''; paint(); if(lightSheetKind()==='listen') lightSheetShow('listen'); });
  paint();
}
export const jamBusy=()=>asking;   // the hand-setup offer waits while the card asks
/* LIGHT-33: the door's two ways in — a tap (the card at once, or the sheet while listening) and «show the card when nothing else is open» */
export function jamOpen(){ if(listenKind()!=='off' || listenStarting()) lightSheetShow('listen'); else if(!asking){ askWanted=false; askShow(); } }
export function jamAskSoon(){ if(listenKind()==='off' && !asking) askWanted=true; }
/* probe only */
export const jamDbg=()=>({ prefs:{ ...prefs }, pending: pending && { tonic:pending.tonic, id:pending.id }, pill:$('jamPillText').textContent, hidden:$('jamPill').hidden, asking, askWanted, kind:listenKind(), sounding, look:jamLearnLook() });
export const jamPrefsDbg=p=>{ prefs={ ...prefs, ...p }; paint(); glowSync(); };
export const jamApplyDbg=()=>{ schedule(); return applyNow(); };
export const jamSnapDbg=()=>snapAt();   // JAM-6: where a note started now would wait (null: at once)
export const jamAskDbg=v=>{ if(v) askShow(); else if(asking) askClose(); return asking; };
