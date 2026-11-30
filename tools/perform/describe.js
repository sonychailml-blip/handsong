/* LIGHT-17 — THE CLIP'S LESSON, read from Light itself (inside Light's page, after the piece is set up): every setting in the words Light's own
   menus show (Key, Scale, Field, each hand's function, sound and octaves), in English and Russian; the steps a person takes before pressing
   record (the effects set with the effects hand, the hand setup); and each hand's notes as Light labels them on its field (a note and its
   band's octave number in the four-notes field; a note and the finger in the one-note-a-row field; the note names on the theremin's lines).
   perform.mjs adds the piece's own words (title, hook, how to play) and writes post.md beside the clip. */
import { t, lang, setLang } from '../../core/i18n.js';
import { scaleId, tonic, handFn, rectPref } from '../../core/state.js';
import { scaleById, NOTE_NAMES } from '../../core/scales.js';
import { scaleName, keyName, octRange, lightTimbreOf } from '../../apps/light/controls.js';
import { pcName } from '../../apps/light/names.js';
import { timbreName } from '../../apps/light/timbres.js';

const FN={ fx:'light.fn.fx', note:'light.fn.note', hold:'light.fn.hold', therm:'light.fn.therm' };
const FX_LABEL={ dly:'DLY', vib:'VIB', trm:'TRM', bri:'BRT' };
const W={
  en:{ settings:'Settings in Handsong', key:'Key', scale:'Scale', field:'Field', left:'Left hand', right:'Right hand', sound:'sound', oct:'octaves',
    before:'Before you press record', notes:'The notes', fingers:'(1) index, (2) middle, (3) ring, (4) little finger', slide:'slide between the notes of a phrase',
    setFx:(h, list, back)=>`Set the ${h} hand to «${t('light.fn.fx')}», pinch each effect's finger and move up or down: ${list}.${back ? ` Then set the ${h} hand back to «${back}».` : ''}`,
    lvl:v=> v<=0.02 ? 'off' : v<0.2 ? 'almost off' : v<0.45 ? 'low' : v<0.7 ? 'half' : v<0.9 ? 'high' : 'full',
    setup:()=>`(optional) «${t('light.sens')}» → «${t('light.cal.again')}», standing a little back from the camera: the hands stay smaller in the frame and the reverb follows the distance.`,
    band:'the number after a note is the octave shown at the right edge of its band',
    rec:'Record with the round button at the top right (3-2-1).' },
  ru:{ settings:'Настройки в Handsong', key:'Тональность', scale:'Лад', field:'Поле', left:'Левая рука', right:'Правая рука', sound:'звук', oct:'октавы',
    before:'До нажатия записи', notes:'Ноты', fingers:'(1) указательный, (2) средний, (3) безымянный, (4) мизинец', slide:'внутри фразы скользите от ноты к ноте',
    setFx:(h, list, back)=>`Переключите ${h} руку на «${t('light.fn.fx')}», сводите палец нужного эффекта и ведите руку вверх или вниз: ${list}.${back ? ` Затем верните ${h} руку на «${back}».` : ''}`,
    lvl:v=> v<=0.02 ? 'выключено' : v<0.2 ? 'почти выключено' : v<0.45 ? 'немного' : v<0.7 ? 'наполовину' : v<0.9 ? 'много' : 'на максимум',
    setup:()=>`(по желанию) «${t('light.sens')}» → «${t('light.cal.again')}», встав чуть дальше от камеры: руки в кадре меньше, а ревер следует за расстоянием.`,
    band:'цифра после ноты — номер октавы у правого края её полосы',
    rec:'Запись — круглая кнопка справа вверху (3-2-1).' },
};
const HAND_RU={ L:'левую', R:'правую' }, HAND_EN={ L:'left', R:'right' };

/* plan: the performer's plan (notes with band, octave label, finger); piece: the piece */
export function describe(piece, plan){
  const keep=lang, out={};
  for(const L of ['en','ru']){
    setLang(L); const w=W[L], s=scaleById(scaleId), lines=[];
    lines.push(`${w.key}: ${keyName(tonic)} · ${w.scale}: ${s ? scaleName(s) : scaleId} · ${w.field}: ${t(rectPref==='rows' ? 'light.field.rows' : 'light.field.rect')}`);
    for(const side of ['L','R']){ const fn=handFn.ld[side], plays=fn!=='fx';
      lines.push(`${side==='L' ? w.left : w.right}: «${t(FN[fn])}»${plays ? ` · ${w.sound} «${timbreName(lightTimbreOf(side))}» · ${w.oct} ${octRange(side)}` : ''}`); }
    /* before the clip: the effects as set by the effects hand (and how to get that hand when both hands play), the hand setup */
    const pre=[], fx=piece.setup.fx||{}, list=Object.keys(fx).map(k=>`${FX_LABEL[k]} ${w.lvl(fx[k])}`).join(', ');
    if(list){ const fxSide=['L','R'].find(h=>handFn.ld[h]==='fx'), side=fxSide||'L', back=fxSide ? null : t(FN[handFn.ld.L]);
      pre.push(w.setFx(L==='ru' ? HAND_RU[side] : HAND_EN[side], list, back)); }
    pre.push(w.setup()); pre.push(w.rec);
    /* the notes, as Light labels them; a new line at a rest of a beat or more */
    const notes={};
    for(const side of ['L','R']){ const fn=handFn.ld[side]; if(fn==='fx') continue;
      const ns=plan.notes.filter(n=>n.side===side && !n.fx).sort((a,b)=>a.on-b.on||a.midi-b.midi), rows=[]; let row=[], lastOff=null, lastOn=null;
      for(const n of ns){ const name=pcName(n.midi) ?? NOTE_NAMES[((Math.round(n.midi)%12)+12)%12];   // LIGHT-23: as Light names it (spelled by theory)
        const lab= fn==='therm' ? name : rectPref==='rows' ? `${name}(${n.finger+1})` : `${name}${n.octLabel}`;
        if(n.on!==lastOn && row.length && ((lastOff!=null && n.on-lastOff>plan.spb*0.9) || row.length>=8)){ rows.push(row.join(' ')); row=[]; }   // a new line at a rest, or after 8
        if(n.on===lastOn && row.length) row[row.length-1]+='+'+lab; else row.push(lab);
        lastOff=Math.max(lastOff??0, n.off); lastOn=n.on; }
      if(row.length) rows.push(row.join(' '));
      const packed=[]; for(const r of rows){ const last=packed[packed.length-1]; if(last && last.r===r) last.n++; else packed.push({ r, n:1 }); }   // a line repeated → «×n»
      notes[side]={ rows:packed.map(x=>x.n>1 ? `${x.r}  (×${x.n})` : x.r), legend: fn==='therm' ? w.slide : rectPref==='rows' ? w.fingers : w.band }; }
    out[L]={ w:{ settings:w.settings, before:w.before, notes:w.notes, left:w.left, right:w.right }, lines, pre, notes };
  }
  setLang(keep);
  return out;
}
