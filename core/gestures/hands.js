/* GES1: the GESTURE STATE MACHINE — the hands table, latch / lead owners, endPinch, the HAND1 probe clock and processHands (one camera
   frame → W* calls). gestures.js is its facade. */
import { FINGER_TIPS, PINCH_HOLD, REV_NEAR, REV_RANGE, WATCHDOG_MS, CH_PAL_PAD, CH_PAL_HEAD_H, palSplitX, CLEAR_HOLD_MS, LOOPER_MSG_MS } from '../config.js';
import { fx, fxChainOf, chainKeyOf, FX_VOL, flipX, setLooperMsg, setLooperClear, setExprDisp, setExprBrightDisp, setChFitDeg, leadIdx, chIdx, bassIdx, latchDeg, setLatchDeg, latchOct, setLatchOct, latchTy, setLatchTy, chordFam, setChordFam, chordVar, setChordVar, phoneInstr, handFnOf, rectOctReg, setRectOctReg, splitOn, phoneHalves, sx, sy, handSide, pinchFingers, isLeadMode , nightView, holdFollows } from '../state.js';
import { IVX, supportsChords, typedChords, chordFams, rectGrid, rectRowsFull, rectLayout, rectBase, rectNoteAt, thereminHz, chordAtRoot, tuningIndexOf, CUR } from '../scales.js';
import { WchOn, WchSet, WchOff, WdrumHit } from '../recorder.js';
import { t } from '../i18n.js';
import { hooks } from '../hooks.js';
import { DRUM_ROWS, applyExpr, fxSnapshot, fxChordBri, FX_GLIDE_KEY } from '../audio.js';
import { canvas } from '../vision.js';
import { calBusy, calFrame, calProbeSet, calOn, calDepthAt, calDepthView, calInv, calSens } from '../handcal.js';   // CORE-1
import { clamp01, clamp, pinchRatios, minFinger, touchedFingers, emaS, degRaw, degHyst, cellHyst } from './features.js';
import { fxParamsOf, captureFx } from './fxhand.js';
import { looperWire, doLooper, fireLooperCmd } from './looper.js';
import { exprWire, EXPR_CFG, EXPR, exprPrevT, exprPrevSet, exprFeatures, tickExpr } from './expr.js';
import { depthOf, depthN, melodicZone, polyZone, leadZone, liveKey, monoKey, wOn, wOff, paletteFinger, handHalfRole, noteHandRole, noteVolOf } from './roles.js';   // GES1: owner keys, voice-mode zones, hand roles, note volume

/* ЗАЦЕПКИ ОБУЧЕНИЯ (tutor). События шлём В ТОЧКАХ РЕАЛЬНОГО ДЕЙСТВИЯ (не пересчитываем параллельно):
   событие возникает ⇔ действие произошло. Обучение учит ТЕКУЩЕЙ жест-модели — при изменении жестов
   эти зацепки НАДО править вместе с ними. tutorTap — nullsafe обёртка (hooks.tutor ставит apps/full/tutor.js). */
const tutorTap=(kind,payload)=>{ if(hooks.tutor) hooks.tutor(kind,payload); };
let tutSeenT=0;   // троттлинг heartbeat 'seen' (рука в кадре) — ~1/с
/* ================= ОБРАБОТКА РУК =================
   ПАРСИНГ MEDIAPIPE: result.landmarks — массив рук; в каждой 21 точка
   с нормированными координатами (x,y ∈ 0..1, origin слева-сверху КАДРА). Детектор читает ПОЛНЫЙ кадр.
   ДВЕ РОЛИ координат, строго врозь: (1) СЫРЫЕ lm.x/lm.y — вся гест-математика (щипок pinchRatios,
   размер ладони dist(0,9), какой палец, Z-реверб, пороги): работает и когда рука наполовину за
   кадром; (2) ЭКРАННЫЕ — позиция и попадание (половина/прямоугольник/зона, X-громкость) через
   state.sx/sy: экранный x = sx(lm.x,W) = ремап flipX(lm.x) по state.viewRect ·W, аналогично y.
   sx складывает ЗЕРКАЛО (flipX: фронт зеркалим, тыл нет) и COVER-КАДРИРОВАНИЕ (viewRect из
   config.coverView, пишет drawVideoBackground каждый кадр): холст заполняется суб-прямоугольником
   кадра с соотношением холста (без растяга) + поле CAM_MARGIN внутрь, чтобы рука на крайних
   прямоугольниках ещё была в кадре. ТА ЖЕ область кадрирует картинку — рука и видео не разъедутся.
   Ключевые точки: 4 — кончик большого, 8/12/16/20 — кончики пальцев,
   0 — запястье, 9 — основание среднего (по паре 0–9 меряем «глубину» Z:
   видимый размер кисти стабильнее, чем сырая z-координата модели).
   result.handednesses[i][0].categoryName ('Left'/'Right') — стабильный
   ключ руки между кадрами: у каждой руки свой независимый автомат щипка. */
const HANDS={}; let chOwner=null;   // chOwner — рука защёлки
exprWire({ HANDS });   // GES1: the expression hand reads the hands table (one object for the session)
/* ⛳ РЕЖИМЫ ГОЛОСА (V2) — ветвимся по РЕЖИМУ мелодической роли, а не по самой роли (state.voiceMode):
     ПОЛИФОНИЧЕСКИЙ — у каждой руки свой голос пула, у каждого пальца при потолке 2+ — свой (ключ ЖИВОЙ РУКИ, liveKey);
     ВЕДУЩИЙ (моно, легато) — у РОЛИ один голос (monoKey) и одна рука-владелец (monoOwner[роль]): ПОСЛЕДНИЙ щипок забирает
       голос, голос скользит к новой высоте без атаки, отпущенный владелец отдаёт голос другой ещё зажатой руке (передача),
       пропавшая из кадра рука снимается сторожем.
   Прежде это были свойства РОЛЕЙ: соло — полифоническое, бас — моно (bassOwner и его передача). Умолчания режимов равны
   прежним ролям, поэтому при них ветки те же, что были. Ведущий режим соло — это ВОЗВРАТ моно-владельца соло, но как
   ВЫБОРА (решение пользователя), а не как свойства роли. */
const monoOwner={ ld:null, bs:null };               // ВЕДУЩИЙ режим: рука, владеющая единственным голосом роли (прежний bassOwner — теперь по роли)
/* ⛳ V3 — РЕЖИМ ГОЛОСА СМЕНЁН В ПАНЕЛИ. Звук уже погашен (ui зовёт softAllOff ДО нас: при записи тот же вызов закрыл в
   дубле всё открытое), осталось привести в порядок СОСТОЯНИЕ РУК этой роли — иначе оно описывало бы прежний режим:
     • S.snd — ключи голосов полифонического пути; голосов больше нет, а стёртый список не даст endPinch гасить чужое;
     • S.fing — ноты пальцев того же пути; следующий кадр посчитает их заново (удержание — от замороженной ступени);
     • monoOwner[роль] — владелец ведущего пути. В ведущий режим его берёт ЗАЖАТАЯ рука этой роли (если их две — любая:
       порядка щипков рука не хранит), и со следующего кадра голос звучит — ровно как после любой другой настройки
       панели, после которой зажатая рука переатакует свою ноту. Без этого зажатая при смене рука молчала бы до
       нового щипка, а в обратную сторону — звучала бы сразу: одна кнопка, два поведения.
   Не трогаем ни щипок, ни зону, ни палец: рука продолжает жест, меняется лишь то, как он звучит. */
function voiceModeReset(role){
  if(!melodicZone(role)) return;
  monoOwner[role]=null;
  for(const k in HANDS){ const S=HANDS[k]; if(!S.pinch||S.zone!==role) continue;
    S.snd=[]; S.fing={};
    if(isLeadMode(role)) monoOwner[role]=k; }
}
let latchLen=0;   // сколько нот звучит у 'latch': по нему решаем «глиссандо или переатака»
function otherPinched(key,zone){ for(const k in HANDS){ if(k!==key){ const S=HANDS[k]; if(S.pinch&&S.zone===zone) return k; } } return null; }
function endPinch(key,S){
  if(S.pinch){
    /* ⛳ V2 — ПО РЕЖИМУ ГОЛОСА РОЛИ, а не по роли.
       ПОЛИФОНИЧЕСКИЙ (соло по умолчанию): гасим КАЖДЫЙ голос этой руки по его КЛЮЧУ — рука могла держать до четырёх нот.
         S.snd хранит именно ключи (их собирает блок игры); при одном пальце это ровно один ключ руки ('lead:L/R'), как было.
       ВЕДУЩИЙ (бас по умолчанию): рука-владелец отпущена — голос ПЕРЕДАЁТСЯ другой ещё зажатой руке этой роли (она
         продолжит его со следующего кадра, голос скользит к её высоте без атаки); зажатых нет — голос гасится. */
    if(polyZone(S.zone)){ for(const kk of (S.snd||[])) wOff(S.zone,kk); }
    else if(leadZone(S.zone) && monoOwner[S.zone]===key){ const nx=otherPinched(key,S.zone);
      if(nx) monoOwner[S.zone]=nx; else{ wOff(S.zone,monoKey(S.zone)); monoOwner[S.zone]=null; } }
    /* 'ch': в ЗАЩЁЛКЕ (S.fn!=='hold') WchOff НЕ зовём — аккорд звучит и после размыкания, лишь отпускаем
       руль. В УДЕРЖАНИИ (S.fn==='hold') размыкание пальцев ГАСИТ аккорд (как соло-hold) и чистит защёлку. */
    if(S.zone==='ch'&&chOwner===key){
      if(S.fn==='hold'){ WchOff('latch'); setLatchDeg(-1); setLatchTy(null); latchLen=0; }
      // ЗАЦЕПКА ОБУЧЕНИЯ: в ЗАЩЁЛКЕ пальцы разомкнуты, а аккорд ЗВУЧИТ дальше — урок «Аккорды» ловит этот момент (в удержании — нет, там аккорд погас выше).
      else if(latchDeg>=0) tutorTap('chordLatch',{deg:latchDeg});
      chOwner=null;
    }
    if(S.zone==='loop'&&S.clearT0!=null&&!S.clearFired){   // мизинец отпущен ДО 3с → очистка ОТМЕНЕНА (ничего не делаем, гасим отсчёт)
      setLooperClear(-1); setLooperMsg({text:t('msg.clearCancelled'), until:nowMs()+LOOPER_MSG_MS, ok:true});
    }
  }
  S.pinch=false; S.adj=null; S.deg=-1; S.slot=-1; S.rect=null; S.ty=null;   // S.rect — гистерезис прямоугольника, как S.pc/S.pr у палитры; S.ty — замороженный на атаке тип аккорда
  S.snd=[]; S.fing={}; S.order=[]; S.touch=new Set();   // многопальцевое состояние: звучавшие пальцы, их ноты, порядок прижатия, гистерезис касания
  S.inert=false; S.fresh=false; S.fn=null;      // размыкание снимает инертность и функцию руки
  S.clearT0=null; S.clearFired=false;           // отсчёт очистки лупера — сброс на размыкании
}
/* ⛳ HAND1: THE PROBE CLOCK. While a probe session runs (handsProbe({t, W, H}, looperTap)), processHands takes its time and play-field
   size from the clock and ignores the app loop's own calls; the machine's state (hands, latch and lead owners, expression) is set aside
   and put back at the end; looper commands go to looperTap first (true = swallowed). With no session every line here is a no-op. */
let PRB=null, prbCall=false, prbKeep=null, looperTap=null;   // GES1: pinchD (the HAND1 pinch control) moved to gestures/features.js
const nowMs=()=> PRB ? PRB.t : performance.now();
looperWire({ nowMs:()=>nowMs(), tap:()=>looperTap });   // GES1: the looper hand reads the probe clock and the probe's tap
function handsProbe(clk, tap){
  if(clk && !PRB){ prbKeep={ hands:{...HANDS}, chOwner, mono:{...monoOwner}, latchLen, exprPrevT, expr:{...EXPR}, tutSeenT };
    for(const k in HANDS) delete HANDS[k]; chOwner=null; monoOwner.ld=monoOwner.bs=null; latchLen=0; exprPrevSet(0); for(const k in EXPR) EXPR[k]=0; tutSeenT=0; }
  else if(!clk && PRB && prbKeep){ const K=prbKeep; prbKeep=null;
    for(const k in HANDS) delete HANDS[k]; Object.assign(HANDS,K.hands); chOwner=K.chOwner; Object.assign(monoOwner,K.mono); latchLen=K.latchLen;
    exprPrevSet(K.exprPrevT); Object.assign(EXPR,K.expr); tutSeenT=K.tutSeenT;
    if(EXPR.engage<=1e-3){ applyExpr(0,0,0,0,0,EXPR_CFG.tcNode); setExprDisp(0); setExprBrightDisp(0); } }   // the probe's expression hand left the stage moving: back to neutral
  PRB=clk||null; looperTap= clk ? (tap||null) : null;
  calProbeSet(!!clk);   // CORE-1: the public calibration start refuses during a probe session
}
function processHandsProbe(res){ prbCall=true; try{ processHands(res); } finally { prbCall=false; } }
function processHands(res){
  if(PRB && !prbCall) return;   // HAND1: the app loop waits while a probe session runs
  const W=PRB?PRB.W:canvas.width, H=PRB?PRB.H:canvas.height, now=nowMs();
  if(calBusy()) res=calFrame(res,now);   // CORE-1: the routine takes the hands; this machine sees none, so pinches close and nothing plays
  const dtm=exprPrevT?clamp((now-exprPrevT)/1000,EXPR_CFG.dtMin,EXPR_CFG.dtMax):EXPR_CFG.dtMin;   // dt кадра для «смычка», КЛАМП обязателен (застрявший кадр иначе взорвал бы интеграторы)
  exprPrevSet(now);
  const seen=new Set();
  const hands=(res&&res.landmarks)?res.landmarks:[];
  const heads=(res&&(res.handednesses||res.handedness))||[];

  for(let i=0;i<hands.length;i++){
    const lm=hands[i];
    let key=(heads[i]&&heads[i][0]&&heads[i][0].categoryName)||('H'+i);
    if(seen.has(key))key+=i;
    seen.add(key);
    /* regOct — РЕГИСТР сыгранной ноты (посчитан игрой: из слота у rect-раскладки, от пальца у узких
       рядов), slot — её слот сетки. Оба нужны потому, что на многопериодной сетке ступень уже НЕ
       задаёт ни высоту целиком, ни прямоугольник подсветки. Пишутся в тех же ветках, что и S.deg. */
    const S=HANDS[key]||(HANDS[key]={pinch:false,deg:-1,oct:0,regOct:0,slot:-1,zone:null,vol:.6,adj:null,sm:{},inert:false,fresh:false,role:null,rx0:0,rx1:0,fn:null,ty:null,clearT0:null,clearFired:false,
      touch:new Set(),order:[],fing:{},snd:[],pr:null});   // МНОГОПАЛЬЦЕВОЕ: прижатые пальцы (гистерезис), порядок прижатия, нота каждого пальца, звучащие сейчас. pr — память РЯДА палитры (пара к S.pc), см. cellHyst
    S.seen=now; S.lm=lm;
    S.calF=null;   // CORE-1: the calibrated path's own memo, cleared with depthOf's
    S.hsF=null;   // VOL-4: новый кадр этой руки — глубина ещё не сглажена (единственный сброс мемо depthOf)
    /* X-диапазон роли по УМОЛЧАНИЮ (single-role, сплит выключен): вся ширина [0,W], раздел
       palSplitX(0,W)=CH_PAL_W*W (как было). При splitOn половину выводим из точки щипка и ЗАМОРАЖИВАЕМ
       на S (S.role/S.rx0/S.rx1) рядом с S.zone — чтобы чтение при игре совпало с захватом. */
    const [rx0,rx1]=[0,W], split=palSplitX(rx0,rx1);

    /* МНОГОПАЛЬЦЕВЫЙ ЩИПОК. r — отношения по ВСЕМ четырём пальцам (они и так считались), touch —
       множество прижатых. S.order хранит ПОРЯДОК прижатия: первый прижатый остаётся ГЛАВНЫМ пальцем,
       пока держится, — от него берутся позиция/зона/громкость (у руки одно положение на всех её нот),
       а остальные добавляют СВОИ ноты. Стабильный порядок важнее «ближайшего»: иначе главный палец
       перескакивал бы между кадрами и дёргал позицию.
       ⚠️ ПРИ pinchFingers===1 РАБОТАЕТ СТАРЫЙ ЗАКОН ЦЕЛИКОМ: главный = БЛИЖАЙШИЙ к большому, и его
       смена на лету по-прежнему переводит ноту (см. ветку удержания ниже). Так «одна нота» остаётся
       байт-в-байт прежней, а многоголосие — отдельный, осознанно включаемый режим. */
    const r=pinchRatios(lm), [mf0,mv]=minFinger(r);
    /* ⚠️ Здесь стояло S.pr=r (живые отношения для ВРЕМЕННОЙ диагностики щипка). Имя СТОЛКНУЛОСЬ с
       памятью гистерезиса палитры (S.pc колонка / S.pr РЯД, см. ниже): объект отношений писался
       каждый кадр ДО чтения в cellHyst, а axHyst с объектом вместо номера ряда молча проваливал
       гейт prev>=0 — гистерезис РЯДОВ палитры не работал (колонки уцелели, S.pc никто не трогал).
       Диагностика удалена вместе с этой строкой; ряды снова держатся. */
    const prevTouch=S.touch||new Set();
    const touch=touchedFingers(r,prevTouch);
    S.order=(S.order||[]).filter(f=>touch.has(f));                 // ушедшие пальцы вон
    for(let f=0;f<FINGER_TIPS.length;f++) if(touch.has(f)&&!S.order.includes(f)) S.order.push(f);   // новые — в конец
    S.touch=touch;
    const multi=pinchFingers>1;
    const pf = multi ? (S.order.length?S.order[0]:FINGER_TIPS.indexOf(mf0)) : FINGER_TIPS.indexOf(mf0);   // ГЛАВНЫЙ палец
    const mf = FINGER_TIPS[pf];

    if(!S.pinch&&touch.size){
      /* Захват щипка: палец задаёт октаву, а ЗОНА фиксируется по точке
         щипка и не меняется до отпускания — двигая руку по X ради
         громкости, нельзя случайно перескочить в соседнюю колонку. */
      S.pinch=true; S.oct=pf; S.deg=-1; S.sm={};
      S.fing={};                             // ноты ПО ПАЛЬЦАМ (палец → {deg,regOct,slot}) — новый щипок начинает с чистого листа
      S.pc=null; S.pr=null;                  // память гистерезиса палитры — на руке: новый щипок начинает с чистого листа
      S.rect=null;                           // память гистерезиса прямоугольника — тоже на руке, тем же приёмом
      S.ty=null;                             // ЗАМОРОЖЕННЫЙ тип аккорда — берётся на атаке (ниже), новый щипок начинает с чистого листа
      S.clearT0=null; S.clearFired=false;    // отсчёт очистки лупера — свежий на каждый щипок (мизинец заведёт ниже)
      {
        const py=sy((lm[4].y+lm[mf].y)/2,H);       // экранные пиксели игрового поля (поля кадра сняты); гест-математику щипка выше это не касается — там сырые lm
        const px=sx((lm[4].x+lm[mf].x)/2,W);
        if(splitOn){
          /* СПЛИТ-ЭКРАН: половину (роль + X-диапазон) выбираем ПО ТОЧКЕ ЩИПКА и ЗАМОРАЖИВАЕМ на S —
             как S.zone. Роль этой руки = роль её половины (зона=инструмент). Раздел палитра|ноты —
             palSplitX диапазона ИМЕННО этой половины. Палитра — ПО ПОЛОЖЕНИЮ (без handRole): любая
             рука с большим+указательным (S.oct===0) слева от раздела выбирает тип. Эффекты — по
             ФУНКЦИИ руки в соло (handFnOf==='fx'), только в соло-половине (h.role==='ld'): дефолт
             handFn.ld.L='fx' ДЕРИВИРУЕТ прежний хардкод «эффекты у левой», без отдельного правила. */
          const halves=phoneHalves(W), hx=clamp(px,0,W-1), h=halves.find(q=>hx>=q.rx0&&hx<q.rx1)||halves[halves.length-1];   // клампим px ТОЛЬКО для выбора половины: щипок в поле полей целится в ближнюю половину, а не в чужую
          S.role=h.role; S.rx0=h.rx0; S.rx1=h.rx1;
          const hLoop = handFnOf(key,h.role)==='loop';   // рука-ЛУПЕР: команды по пальцам, положение на экране НЕважно (октавную полосу/палитру игнорируем). ⚠️ Перечень ролей (ld/bs/ch) снят в б.4: он был ИЗБЫТОЧЕН всегда — у роли без записи handFnOf давал null, и сравнение и так было ложным; теперь 'loop' есть и у ударных, и перечень только отрезал бы их
          const hExpr = h.role==='ld' && handFnOf(key,'ld')==='expr';   // рука-ВЫРАЗИТЕЛЬНОСТЬ: щипком НИЧЕГО не играет (считается пофреймово ниже); перебивает положение, как лупер
          const hsplit=palSplitX(h.rx0,h.rx1);
          const rectRole = (h.role==='ld'||h.role==='bs'||h.role==='ch') && rectGrid();
          const octRight = !(h.role==='ch'&&typedChords()) || px>=hsplit;   // октаву прячем от палитры, а ПАЛИТРА бывает только у typedChords: без неё (диатоника и т.п.) полоса идёт во всю ширину роли, иначе левая пятая часть была бы мёртвой
          /* Октавная полоса существует ТОЛЬКО когда показан не весь диапазон (hasReg). Без этого гейта
             на многопериодной сетке нижний НОТНЫЙ прямоугольник перехватывался бы как регистровый и молчал. */
          const octBand  = rectRole && rectLayout().hasReg && octRight && degRaw(Math.min(py,H-1),rectRowsFull(),H)===0;
          const famHand  = h.role==='ch' && typedChords() && px<hsplit && paletteFinger(key,h.role,S.oct);   // ПОЛОЖЕНИЕ + ПОДПИСКА ПАЛЬЦА (слайс «д»; прежде жёсткое S.oct===0 без всякого учёта функции руки — оттого рука-эффекты и забирала указательный). Роль — h.role, ЗАМОРОЖЕННАЯ роль половины; ⛔ не phoneInstr
          S.zone = hLoop ? 'loop'
                 : hExpr ? 'expr'
                 : octBand ? 'oct'
                 : famHand ? 'chFam'
                 : handFnOf(key,h.role)==='fx' ? 'fx'   // эффекты — ФУНКЦИЯ руки В РОЛИ ЕЁ ПОЛОВИНЫ (правило #18), больше не «только соло»: слайс б.1. Дефолт handFn.ld.L='fx' по-прежнему ДЕРИВИРУЕТ «эффекты у левой в соло-половине». С б.4 запись есть у всех ролей (у ударных по умолчанию 'hit') — гейт честно ложен без отдельной проверки, пока руку не перевели на 'fx'
                 : h.role;
        }else{
          /* РОЛЬ И X-ДИАПАЗОН ЗАМОРАЖИВАЕМ И ЗДЕСЬ (слайс б.1). Прежде это делала ТОЛЬКО сплит-ветка,
             и S.role в single-role оставалась пустой — сходило с рук лишь потому, что все её читатели
             (handHalfRole, setRectOctReg, draw.drawHandsPhone) стоят под гейтом splitOn и в single-role
             берут phoneInstr. Величины ТЕ ЖЕ САМЫЕ, что эти читатели и подставляли: rx0/rx1 здесь —
             [0,W] по построению (см. объявление выше), так что заморозка НИЧЕГО не меняет для них.
             Нужна она captureFx: тому роль требуется на ОБОИХ путях, а не только в сплите. Заодно
             закрыто давнее расхождение кода с CLAUDE.md, где S.role уже описана как замороженная в обеих
             ветках. */
          S.role=phoneInstr; S.rx0=rx0; S.rx1=rx1;
          /* ── SINGLE-ROLE (сплит выключен) ──
             Особую роль рука получает там, где она есть: эффекты у соло — по ФУНКЦИИ руки (handFnOf),
             выбор семейства у типизированных аккордов — ПО ПОЛОЖЕНИЮ, ровно как в сплите (см. famHand
             ниже). Октавный прямоугольник — ПОЛОЖЕНИЕ важнее роли (полоса 0 → 'oct', даже если это
             fx-рука), стоит ПЕРВЫМ в тернаре. У аккордов октава живёт только в правой половине [SPLIT,W]. */
          const sLoop = handFnOf(key,phoneInstr)==='loop';   // рука-ЛУПЕР: команды по пальцам, положение НЕважно (октавную полосу/палитру игнорируем). Перечень ролей снят в б.4 — см. hLoop в сплит-ветке
          const sExpr = phoneInstr==='ld' && handFnOf(key,'ld')==='expr';   // рука-ВЫРАЗИТЕЛЬНОСТЬ: щипком НИЧЕГО не играет (считается пофреймово ниже)
          const rectRole = (phoneInstr==='ld'||phoneInstr==='bs'||phoneInstr==='ch') && rectGrid();   // rect-раскладка: соло, бас И аккорды
          const octRight = !(phoneInstr==='ch'&&typedChords()) || px>=split;   // см. сплит-ветку: гейт по НАЛИЧИЮ палитры (typedChords), а не по роли
          const octBand = rectRole && rectLayout().hasReg && octRight && degRaw(Math.min(py,H-1),rectRowsFull(),H)===0;   // полосы нет, когда показаны все регистры — иначе нижний НОТНЫЙ прямоугольник молчал бы
          /* Палитра типов — ПО ПОЛОЖЕНИЮ, БЕЗ привязки к руке (тот же гейт, что в сплите выше: большой+
             указательный слева от раздела). Прежде здесь стояло handRole(key)==='fx' — левая рука ВСЕГДА
             была палитрой и нот не играла, правая типов не выбирала; при вводе «Функций рук» привязку к
             руке сняли, но правку внесли только в сплит-ветку. Теперь один закон на оба пути: любая рука
             выбирает тип слева, любая играет справа, одна и та же — по очереди (аккорд звучит после
             размыкания). Цена та же, что в сплите: нотная рука, щипнувшая большим+указательным СЛЕВА,
             выберет тип, а не сыграет корень — но корни там и не рисуются (сетка живёт в [split,W]), а
             громкость слева мерилась минимумом, так что терять нечего. */
          const famHand = phoneInstr==='ch' && typedChords() && px<split && paletteFinger(key,phoneInstr,S.oct);   // ПОЛОЖЕНИЕ + ПОДПИСКА ПАЛЬЦА (слайс «д»). Роль здесь глобальная ЗАКОННО: сплита нет, роль на экране одна
          S.zone = sLoop ? 'loop'
                 : sExpr ? 'expr'
                 : octBand ? 'oct'
                 : famHand ? 'chFam'
                 : handFnOf(key,phoneInstr)==='fx' ? 'fx'   // эффекты — если ФУНКЦИЯ этой руки В ТЕКУЩЕЙ РОЛИ = fx (слайс б.1; прежде — только соло). Роль здесь глобальная ЗАКОННО: сплита нет, роль на экране одна
                 : phoneInstr;
        }
        S.fn = S.zone==='loop' ? 'loop'
             : (S.zone==='ld'||S.zone==='bs'||S.zone==='ch') ? handFnOf(key,S.zone) : null;   // функция руки: соло/бас — note/hold/therm; аккорды — latch/hold; лупер — loop; у fx/oct/chFam/ударных — null (у ударных НАМЕРЕННО и после б.4: 'hit' никому из читателей S.fn не нужен — см. шапку handFn)
        /* ⛳ V3: ВЕДУЩИЙ РЕЖИМ — НОТА ОТ БЛИЖАЙШЕГО К БОЛЬШОМУ ПАЛЬЦА С ПЕРВОГО КАДРА. Главный палец при потолке 2+ —
           «первый прижатый» (S.order[0]), а прижатые В ОДНОМ кадре идут там по номеру пальца, не по близости. Со
           второго кадра ведущий путь и так переходит на ближайший (закон смены пальца на лету, ниже), но первый кадр
           успевал атаковать ноту чужого пальца и тут же скользнуть — слышимый подъезд и лишнее ведение в записи.
           Полифонический путь не трогаем: там у каждого пальца своя нота, и «первый прижатый» держит позицию руки. */
        if(multi && leadZone(S.zone)) S.oct=FINGER_TIPS.indexOf(mf0);
        // ЗАЦЕПКА ОБУЧЕНИЯ: щипок сформирован (edge) — палец(=октава)+зона+рука. По построению раз на щипок.
        tutorTap('pinch',{finger:S.oct, zone:S.zone, hand:handSide(key)});
      }
      if(S.zone==='fx'){
        captureFx(S,FINGER_TIPS.indexOf(mf),lm,H);   // захват ПО ПАЛЬЦУ: цепь решает, какие параметры (и каких эффектов) на нём подписаны и по каким осям
      }else if(melodicZone(S.zone)){
        /* V2: ВЕДУЩИЙ режим — ПОСЛЕДНИЙ щипок забирает единственный голос роли (прежде так было только у баса). В
           полифоническом владельца назначать не нужно: у руки свой голос пула. */
        if(leadZone(S.zone)) monoOwner[S.zone]=key;
        /* ЗАЦЕПКИ ОБУЧЕНИЯ — ПО РОЛИ, как были (не по режиму): свежий щипок переизвестит урок о ноте / о басовой ноте. */
        if(S.zone==='ld') S.tutDeg=undefined; else S.tutBass=undefined;
      }else if(S.zone==='ch'){
        S.fresh=true;                        // решение о защёлке примем этот кадр, когда посчитаем ступень
      }else if(S.zone==='dr'){
        S.fresh=true;                        // удар сработает этот кадр по ряду
      }else if(S.zone==='loop'){
        fireLooperCmd(S,mf);                 // команда лупера по пальцу — РАЗ на щипок (блок захвата = edge, единичное срабатывание по построению)
      }
    }else if(S.pinch){
      if(!touch.size){ endPinch(key,S); }
      /* СМЕНА ГЛАВНОГО ПАЛЬЦА НА ЛЕТУ — прежний закон дословно: ближайший к большому побеждает (порог
         PINCH_HOLD, свободнее щипкового), и выбор ПЕРЕЕЗЖАЕТ на него.
         ⚠️ ЗАКОН ОТМЕНЁН РОВНО В ОДНОМ МЕСТЕ: у мелодической роли в ПОЛИФОНИЧЕСКОМ режиме при потолке 2+ (V2; прежде —
         «у соло»). Там второй поднесённый палец — это вторая НОТА, а не перескок, и главным остаётся первый прижатый
         (меняется лишь когда сам отпущен, S.order выше). Всем прочим зонам (эффекты, октавная полоса, палитра,
         ударные), ВЕДУЩЕМУ режиму (нота у роли одна — бас по умолчанию) и потолку 1 закон нужен как был: они
         одноголосые, и «перевести палец» там — обычный жест (нота скользит). */
      else if(!(multi&&polyZone(S.zone))&&mv<PINCH_HOLD&&FINGER_TIPS.indexOf(mf0)!==S.oct&&S.fn!=='hold'&&S.fn!=='loop'){   // 'hold'/'loop' морозят палец: у hold — октаву, у лупера — выбранную команду (мизинец не «перескочит» на безымянный)
        S.oct=FINGER_TIPS.indexOf(mf0);      // смена пальца = смена октавы на лету (по БЛИЖАЙШЕМУ, как всегда)
        if(S.zone==='fx'&&S.adj){
          captureFx(S,FINGER_TIPS.indexOf(mf0),lm,H);   // перезахват на лету: НОВЫЙ палец → ДРУГОЙ набор записей (у него своя подписка) + свежая точка отсчёта по ВСЕМ трём осям, иначе первый кадр после смены дал бы скачок
        }
        // ЗАЦЕПКА ОБУЧЕНИЯ: палец сменён на лету (=другая октава) — то же событие pinch с новым пальцем.
        tutorTap('pinch',{finger:S.oct, zone:S.zone, hand:handSide(key)});
      }
      /* Многопальцевый ПОЛИФОНИЧЕСКИЙ щипок (V2; прежде — «соло»): ГЛАВНЫЙ отпущен, но рука ещё держит другие —
         повышаем следующий по порядку прижатия. Позиция/зона/громкость читаются с главного, поэтому без повышения они
         остались бы висеть на уже отпущенном пальце. Нота при этом НЕ переезжает: у каждого пальца своя (S.fing),
         и отпущенный гаснет отдельно. */
      else if(multi&&polyZone(S.zone)&&touch.size&&S.oct!==pf) S.oct=pf;
    }
 
    if(S.pinch){
      /* Высота и громкость читаются с кончика ТОГО пальца, который
         зажат с большим (S.oct) — переключил палец, слежение мгновенно
         перешло на него. */
      const tip=lm[FINGER_TIPS[S.oct]];
      const x=emaS(S,'x',sx(tip.x,W),0.4);         // экранные пиксели игрового поля (поля кадра сняты) — позиция, громкость по X, попадание в прямоугольник/палитру
      const y=emaS(S,'y',sy(tip.y,H),0.4);
      S.x=x; S.y=y;
      /* X-диапазон роли ЭТОЙ руки при игре: при сплите — ЗАМОРОЖЕННЫЙ на захвате (S.rx0/S.rx1),
         иначе весь холст [0,W]. Раздел палитра|ноты — palSplitX того же диапазона. OFF → 0/W/split
         (байт-в-байт: диапазон от phoneInstr не зависел). */
      const prx0=splitOn?S.rx0:rx0, prx1=splitOn?S.rx1:rx1, psplit=palSplitX(prx0,prx1);

      if(S.zone==='fx'){
        /* Регулировка ОТНОСИТЕЛЬНАЯ («от точки захвата»), размах — 70% поля по каждой плоской оси;
           значение остаётся после отпускания (ЛАТЧ — оно живёт в state.fx, а S.adj гасит endPinch).
           ⚠️ ВЫРАЖЕНИЕ ПО Y ОСТАВЛЕНО ДОСЛОВНО (·H … /(H*0.7)): H в нём алгебраически сокращается,
           но сокращать его РУКАМИ нельзя — в плавающей точке это уже другой результат, а критерий
           слайса 2.1 — «неотличимо от продакшена». */
        const A=S.adj;
        if(A){
          const hs=depthOf(S,lm);   // РОВНО один шаг сглаживания за кадр (потому z и не берётся в captureFx); VOL-4 — через общий мемо руки
          if(A.p0.z==null) A.p0.z=hs;                     // точка отсчёта по глубине — первый кадр щипка, off.z там ровно 0 (как у x/y)
          const off={ x:(flipX(lm[4].x)-flipX(A.p0.x))/0.7,
                      y:(A.p0.y-lm[4].y*H)/(H*0.7),
                      z:(hs-A.p0.z)/REV_RANGE };
          /* ИДЁМ ПО ЗАХВАЧЕННЫМ ЗАПИСЯМ, а не по индексам параметров: у записи СВОЙ параметр (живая
             ссылка pa), СВОЙ сеттер и СВОЯ база — разъехаться нечему (см. captureFx). Один палец может
             вести параметры РАЗНЫХ эффектов, и все они поедут ВМЕСТЕ: это и есть «много параметров на
             одном адресе», ради чего затевался поворот. */
          for(const e of A.ent){
            const pa=e.pa;
            /* ФИЛЬТР ПО РЕЖИМУ И РУКЕ — тот же, что стоял здесь с 2.6.1, и по той же причине.
               'fixed' — палец не двигает: значение выставлено в меню и стоит на месте.
               hand!=='fx' — параметр ведёт ДРУГАЯ рука (играющая, Пласт 3.2), и лезть в него нельзя,
               иначе две руки подерутся за одну величину. Захват уже отобрал записи по этому же
               признаку, но параметр могли переключить ПОСРЕДИ щипка — тогда палец обязан его
               отпустить сразу. Всё ниже — прежняя арифметика, символ в символ. */
            if(pa.mode!=='drive' || pa.hand!=='fx') continue;
            const d=off[pa.axis]||0;
            const v=clamp01(e.base+calSens(chainKeyOf(S.role),e.fxId,e.pIdx)*(pa.inv?-d:d));   // CORE-1: sensitivity; 1 when nothing is set, and 1*x is exactly x
            e.set(v);
            // ЗАЦЕПКА ОБУЧЕНИЯ: значение реально сдвинулось от старта (>3%) — рука эффектов «крутит», не просто щипнула. Троттлинг 5%. Годится ЛЮБОЙ параметр: иначе переназначивший палец застрял бы в уроке «Основы».
            if(Math.abs(v-e.base)>0.03 && (S.tutFx==null||Math.abs(v-S.tutFx)>0.05)){ S.tutFx=v; tutorTap('fx',{k:e.fxId}); }   // fxId берём У ЗАПИСИ: на одном пальце теперь могут сидеть разные эффекты, общего A.fxId больше нет
          }
        }
      }else if(S.zone==='chFam'){
        /* Рука-ПАЛИТРА: ТОЛЬКО выбирает ячейку (семейство+вариант) ПОЛОЖЕНИЕМ и молчит.
           Ветка стоит рядом с 'fx', ДО общего блока — поэтому не считает ни ступень, ни
           громкость, не берёт chOwner и не доходит до защёлки: левая рука нот не играет.
           Два гейта, оба оставляют выбор ЛИПКИМ (ничего не трогаем):
             1. ПАЛЕЦ ИМЕЕТ ПРАВО ВЫБИРАТЬ — paletteFinger, ТОТ ЖЕ предикат, что решал на захвате
                (слайс «д»; прежде здесь стояло голое S.oct===0). ⛔ Второй копии правила быть не
                должно: разойдись захват с перепроверкой — и ведение оборвалось бы посреди жеста,
                хотя щипок не разжимали. Щипок «неуполномоченным» пальцем по-прежнему ничего не
                выбирает: случайное касание не должно сбивать заготовленную форму;
             2. только внутри палитры (S.x < psplit) — рука, ушедшая в зону нот, молчит.
           ⚠️ РОЛЬ БЕРЁТСЯ С S (S.role) — замороженная на захвате в ОБЕИХ ветках с б.1; ⛔ не phoneInstr:
           при сплите он не назовёт роль щипнувшей руки.
           Ведение непрерывное, пока щипок держат: можно дотянуть до соседней ячейки. */
        if(paletteFinger(key,S.role,S.oct) && S.x<psplit){
          const x0=prx0+CH_PAL_PAD, x1=psplit-CH_PAL_PAD, y0=CH_PAL_HEAD_H, y1=H-CH_PAL_HEAD_H;
          const [c,r]=cellHyst(clamp(S.x,x0,x1),clamp(S.y,y0,y1),x0,x1,y0,y1,chordFams(),
                               S.pc==null?-1:S.pc, S.pr==null?-1:S.pr);
          S.pc=c; S.pr=r;
          // ЗАЦЕПКА ОБУЧЕНИЯ: выбран ДРУГОЙ тип аккорда в палитре (положением) — урок «Аккорды» ловит выбор типа.
          if(c!==chordFam||r!==chordVar) tutorTap('chordType',{fam:c,var:r});
          if(c!==chordFam)setChordFam(c);
          if(r!==chordVar)setChordVar(r);
        }
      }else if(S.zone==='oct'){
        /* Октавная полоса: рука МОЛЧИТ (как палитра/эффекты) — ни ступени, ни громкости,
           ни владельца. Палец I–IV задаёт липкий регистр РОЛИ (соло→octReg, бас→bassOctReg
           через резолвер); смена пальца на лету (S.oct обновился выше) двигает регистр.
           S.oct здесь — «какой палец», как везде.
           РОЛЬ регистра: при сплите — инструмент ЭТОЙ половины (S.role, заморожен на захвате: из зоны
           'oct' роль не достать); иначе — активный phoneInstr (single-role, байт-в-байт, включая
           смену роли DOM-кнопкой на удержанном щипке — softAllOff щипок не снимает). */
        /* КЛАМП базы окна: полоса задаёт НАЧАЛО окна из rectLayout().octaves периодов, поэтому база
           не должна уводить верх окна за последний регистр (rectBase — тот же кламп, что при чтении;
           у однопериодной сетки это прежние четыре регистра 1-в-1). Палец сверх допустимого — холостой,
           как и лишние пальцы в прямоугольнике: ничего не меняет. */
        setRectOctReg(splitOn?S.role:phoneInstr, rectBase(S.oct));
      }else if(S.zone==='loop'){
        /* Рука-ЛУПЕР при удержании: команды index/middle/ring уже сработали НА ЗАХВАТЕ (edge, раз на
           щипок — здесь НЕ повторяются). Живёт лишь ОЧИСТКА (мизинец): 3с-обратный отсчёт, срабатывает
           РАЗ на отметке (гейт S.clearFired), отпускание раньше — отмена (endPinch гасит отсчёт). */
        if(S.clearT0!=null && !S.clearFired){
          const rem=CLEAR_HOLD_MS-(nowMs()-S.clearT0);
          if(rem<=0){ S.clearFired=true; setLooperClear(-1); doLooper('clear'); }
          else setLooperClear(rem);
        }
      }else if(S.zone==='expr'){
        /* Рука-ВЫРАЗИТЕЛЬНОСТЬ: щипком НИЧЕГО не играет. Её признаки считаются ПОФРЕЙМОВО (вне щипка,
           ниже по циклу, exprFeatures), поэтому здесь — ровно ничего. */
      }else{
        /* Сетка ПРЯМОУГОЛЬНИКОВ — соло, бас И аккорды. Y выбирает ПОЛОСУ; если у лада есть октавная
           полоса (RL.hasReg), она внизу и её перехватывает зона 'oct', поэтому нотный прямоугольник =
           полоса − RL.regBands (при показе ВСЕХ регистров regBands=0 и полоса === прямоугольник).
           Палец S.oct (0=указ. … 3=мизинец) выбирает ноту ВНУТРИ прямоугольника — их RL.k, а не всегда
           четыре. СЛОТ g = прямоуг*k + палец; ступень И регистр даёт ЕДИНАЯ формула rectNoteAt(g,база):
           при многопериодной сетке номер периода приходит из слота, поэтому регистр у каждой полосы
           свой. S.oct тут читается как «палец», а не «октава» — переосмысление ЛОКАЛЬНОЕ.
           У аккордов это КОРЕНЬ; тип берётся из палитры отдельно. */
        const rectPlay = (S.zone==='ld'||S.zone==='bs'||S.zone==='ch') && rectGrid();
        const noteZone = S.zone==='ld'||S.zone==='bs';
        const thereminOn = noteZone && S.fn==='therm';   // терменвокс — ФУНКЦИЯ руки, соло И бас
        const holdOn     = (noteZone||S.zone==='ch') && S.fn==='hold';   // удержание — соло/бас И аккорды: корень/октава мёрзнут одним и тем же гейтом (S.deg застыл ниже)
        const RL = rectPlay?rectLayout():null;
        /* БАЗА ОКНА: пока показан не весь диапазон, её задаёт липкий регистр роли и двигает ВСЁ окно
           (rectBase клампит, чтобы верх окна не уехал за последний регистр); когда показаны все
           регистры — база 0. У нерект-раскладки «база» = палец, как было (регистр выбирает палец). */
        const base = rectPlay ? rectBase(rectOctReg(S.zone)) : S.oct;
        /* ХОЛОСТОЙ ПАЛЕЦ: при k<4 лишние пальцы НЕ играют ничего. Молчание, а не чужая нота —
           иначе мизинец на 3-нотном прямоугольнике врал бы высотой. Владение НЕ отдаём: сдвинул
           палец на рабочий — звук вернётся тем же щипком (иначе пришлось бы перещипывать). */
        /* ПАЛЬЦЫ, КОТОРЫЕ ЗВУЧАТ (ПОЛИФОНИЧЕСКИЙ режим мелодической роли — V2; прежде «только соло»). Порядок прижатия, обрезанный потолком pinchFingers, без
           холостых (при k<4 лишние пальцы молчат — тот же закон, что и у одного пальца).
           ТЕРМЕНВОКС — ОДНА НОТА НА РУКУ, намеренно: высоту там ведёт ВЕРТИКАЛЬ РУКИ, а палец ноту не
           выбирает вовсе, поэтому у всех пальцев вышел бы один и тот же Гц — унисон-дубли. Придумывать
           им сдвиг («второй палец = ступенью выше») было бы выдумкой без физического основания, а не
           инструментом. Поэтому у терменвокса играет только главный палец. */
        const poly=polyZone(S.zone);   // V2: ПОЛИФОНИЧЕСКИЙ путь (пальцы, ключи на палец) — по РЕЖИМУ роли, а не «соло»; по умолчанию это соло, как было
        const act = !poly ? []
          : thereminOn ? [S.oct]                                             // терменвокс — только главный палец (см. выше)
          : (multi ? S.order : [S.oct])                                      // потолок 1 → ровно прежний ЕДИНСТВЕННЫЙ (ближайший) палец, а не «первый прижатый»
              .filter(f=>!rectPlay||f<RL.k).slice(0,pinchFingers);
        const idle = poly ? act.length===0 : (rectPlay && !thereminOn && S.oct>=RL.k);
        if(idle){
          S.deg=-1; S.slot=-1;                    // ни ступени, ни подсветки: draw покажет тусклое кольцо и подпись «палец не занят»
        }else if(thereminOn){
          /* Непрерывная высота: y → Гц через thereminHz (по leadFreq), интерполяция в центах между
             реальными нотами лада. БАС на 2 октавы ниже соло (bassFreq=leadFreq/4) — та же кривая ÷4.
             S.deg/S.regOct — ближайшая НОТА (подсветка И запись: формат события не меняется), S.hz —
             живые Гц в звук. Палец ноту НЕ выбирает (потому холостой палец сюда и не заходит). */
          const th=thereminHz(y,H,base); S.deg=th.deg; S.regOct=th.oct; S.slot=rectPlay?th.slot:-1;
          S.hz = S.zone==='bs' ? th.hz/4 : th.hz;
        }else if(holdOn && S.deg>=0 && !(holdFollows && poly)){   // CORE-33: with holdFollows the poly hand's place follows it; each held finger keeps its note (S.fing)
          /* УДЕРЖАНИЕ: высота (S.deg) и октава (S.oct) ЗАМОРОЖЕНЫ с ПЕРВОГО кадра щипка — рука уходит
             куда угодно, нота держится (смена пальца октаву не двигает — гейт выше). Громкость (X) ниже
             — ЖИВАЯ (свелл). Стоп — только размыканием пальцев (endPinch). deg берётся на первом кадре
             ветками ниже (тогда S.deg==-1), дальше сюда — и больше не пересчитывается. ОДИН механизм
             для соло/баса И аккордов: у аккорда S.deg — это КОРЕНЬ, значит замерзают корень+октава, тип
             тоже заморожен на атаке (S.ty, ниже), громкость свеллит — ровно как задумано «заморожен». */
        }else if(rectPlay){
          S.rect=degHyst(y,RL.bands,H,S.rect==null?-1:S.rect);          // полоса полной сетки — ОДНА на руку: все её ноты лежат в одном прямоугольнике, в этом весь смысл раскладки
          const r=clamp(S.rect-RL.regBands,0,RL.rects-1);               // нотный прямоугольник = полоса − октавная (если она есть); без мёртвой зоны
          const g=clamp(r*RL.k+S.oct, 0, RL.notes-1);                   // СЛОТ главного пальца (прямоуг*k + палец)
          const n=rectNoteAt(g,base); S.deg=n.deg; S.regOct=n.oct; S.slot=g;   // одна формула слот→(ступень,регистр) — её же читает подсветка в обратную сторону
        }else{
          const rows= S.zone==='dr' ? DRUM_ROWS : IVX().length;
          S.deg=degHyst(y,rows,H,S.deg);            // вся высота — ровно так же, как рисует draw
          S.regOct=S.oct; S.slot=-1;                // узкие ряды: регистр выбирает ПАЛЕЦ (как было)
        }
        /* НОТА КАЖДОГО ЗВУЧАЩЕГО ПАЛЬЦА. Общее у руки — ПОЛОЖЕНИЕ (прямоугольник/ряд по Y, громкость по
           X, Z-реверб); РАЗНОЕ — что палец берёт внутри него: в rect-сетке это слот прямоугольник*k+палец
           (четыре соседние ноты — аккорд пальцами), в узких рядах палец по-прежнему значит РЕГИСТР, то
           есть пальцы дают ту же ступень октавами (честное следствие того, что палец там и означает).
           УДЕРЖАНИЕ — ПО ПАЛЬЦУ: запись пальца, однажды посчитанная, не пересчитывается, поэтому каждая
           нота держит СВОЮ высоту и гаснет, когда разомкнётся ИМЕННО ЕЁ палец (см. гашение ниже). */
        if(poly&&!idle){
          for(const f of act){
            if(holdOn && S.fing[f]) continue;                            // удержание: нота этого пальца заморожена с его первого кадра
            if(rectPlay){ const g=clamp(Math.floor(S.slot/RL.k)*RL.k+f, 0, RL.notes-1), n=rectNoteAt(g,base);
              S.fing[f]={deg:n.deg,oct:n.oct,slot:g}; }
            else if(thereminOn) S.fing[f]={deg:S.deg,oct:S.regOct,slot:S.slot};
            else S.fing[f]={deg:S.deg,oct:f,slot:-1};                    // узкие ряды: ступень от Y (общая), регистр = САМ ПАЛЕЦ
          }
          for(const f of Object.keys(S.fing)) if(!act.includes(+f)) delete S.fing[f];   // палец отпущен — его записи больше нет (голос гасим ниже)
        }
        /* Типизированный аккорд: левые CH_PAL_W заняты палитрой, поэтому громкость мерится по
           ПРАВОЙ зоне [split,rx1] — иначе вся половина экрана читалась бы «тихо». Остальные роли
           (соло/бас/ударные/обычные аккорды) — по всей ширине роли [rx0,rx1]. */
        const typed = S.zone==='ch'&&typedChords();
        const[zx0,zx1]= typed ? [psplit,prx1] : [prx0,prx1];
        /* ⛳ X — ОБЩАЯ ОСЬ (VOL-2; прежде, с Пласта 3.7.3, «громкость ЛИБО эффект»). Величина хода СЧИТАЕТСЯ ОДНА И
           ТА ЖЕ (xn) — формула байт-в-байт прежняя, включая сужение зоны у типизированных аккордов, — и её получает
           КАЖДЫЙ параметр с адресом play:x: громкость (если она там — по умолчанию да) через резолвер noteVolOf, а
           прочие — циклом ниже. Они едут ВМЕСТЕ, как любые два параметра на одном адресе (решение пользователя);
           отдать ось целиком — унести громкость на другой адрес или зафиксировать её.
           ⚠️ РОЛЬ БЕРЁМ ИЗ S.zone — это роль ИМЕННО ЭТОЙ руки (в сплите она заморожена на захвате).
           Поэтому параметр на горизонтали соло не трогает громкость аккордов, баса и ударных.
           ⚠️ xn — ПОЗИЦИОННАЯ величина, как и громкость: считается из sx-координат (правила #12/#13 —
           кадрирование и зеркало учтены там же), поэтому «вправо = больше» одинаково на обеих камерах. */
        const xn=clamp01((x-zx0)/(zx1-zx0));
        /* Цепь спрашиваем по КЛЮЧУ ВЛАДЕЛЬЦА (O-0). С VOL-2 громкость тоже живёт в цепи (её запись), поэтому второго,
           ролевого адреса (прежний fxVolFix по ролям) больше нет. */
        const zk=chainKeyOf(S.zone);
        S.vol=noteVolOf(zk,xn,()=>calDepthAt(S,lm,depthN(S,lm),zk,FX_VOL,0));         // VOL-4: глубину — лениво, через мемо руки (спросит только громкость на глубине). Громкость ЭТОЙ руки — через параметр «Громкость» (VOL-1/VOL-2; резолвер и доказательство побитного совпадения — у noteVolOf)
        {   // VOL-2: цикл идёт ВСЕГДА (прежде — только при «X отдан эффекту»); без play:x-параметров он не делает ни шага
          for(const eff of fxChainOf(zk)){
            if(!eff||eff.fxId===FX_VOL) continue;         // громкость — своим путём (резолвер выше) и в общий параметр роли НЕ пишется: на горизонтали она у каждой руки своя
            let ps=null;                                   // дескрипторы берём ЛЕНИВО: у большинства записей play-параметров нет
            eff.params.forEach((pa,i)=>{
              if(pa.mode!=='drive' || pa.hand!=='play' || pa.axis!=='x') return;
              if(!ps) ps=fxParamsOf(zk,eff.fxId);
              const p=ps[i]; if(p) p.set(pa.inv ? 1-xn : xn);   // инверсия ЗЕРКАЛИТ (1−v), как у глубины: величина уже абсолютная 0..1, а не смещение
            });
          }
        }   // VOL-1: прежняя ветка «иначе S.vol=0.2+0.8*xn» ушла в резолвер noteVolOf (ветка 3, побитно та же величина)
        /* Тип берётся из ЛИПКОГО выбора палитры (любой рукой, по положению), а не из положения играющей.
           Ссылка на элемент таблицы CHORD_FAM_SETS — от этого зависят и сравнение
           ty===latchTy, и заморозка a.ty в событии лупера. Кламп: у семейств может быть
           разное число вариантов, и chordVar мог остаться от более длинного.
           ЭТО — тип для СЛЕДУЮЩЕЙ атаки. Звучащий аккорд ведётся по ЗАМОРОЖЕННОМУ S.ty (см. ниже). */
        let ty=null;
        if(typed){
          const FS=chordFams(), fam=FS[chordFam]||FS[0];
          ty=fam.types[Math.min(chordVar,fam.types.length-1)].iv;
        }
        /* Октава для аккорда: rect — из СЛОТА (S.regOct, посчитан выше единой формулой rectNoteAt);
           узкие ряды — S.oct (палец), как было. Меняется ТОЛЬКО источник октавы, логика защёлки ниже
           — без изменений. */
        const chOct = S.regOct;   // роль = S.zone (в аккордовой ветке ='ch')
        /* ⛳ V2 — МЕЛОДИЧЕСКИЕ РОЛИ ВЕТВЯТСЯ ПО РЕЖИМУ ГОЛОСА. ПОЛИФОНИЧЕСКИЙ (соло по умолчанию) стоит ПЕРВЫМ и сам
           разбирается с холостыми пальцами: нот у руки несколько, и «замолчать» — это разность множеств (ниже). ВЕДУЩИЙ
           (бас по умолчанию), аккорды и ударные одноголосые на руку — у них холостой палец идёт веткой `else if(idle)`.
           Нагрузка ноты — ПО РОЛИ и прежним порядком полей (запись кладёт её копией: события байт-в-байт прежние):
           соло {deg,oct,vol,fx,inst}, бас {deg,oct,vol,inst} — и {…,fx} ТОЛЬКО при прицепочном параметре в цепи баса (V4, ниже). */
        /* ⛳ V4: БАС НЕСЁТ КАРТУ ЭФФЕКТОВ ТОЛЬКО ТОГДА, КОГДА В ЕГО ЦЕПИ ЕСТЬ ПРИЦЕПОЧНЫЙ ПАРАМЕТР (сегодня — Скольжение): снимок
           непуст ⇔ такой параметр есть. Иначе поле не пишется вовсе — нагрузка и события баса БАЙТ-В-БАЙТ прежние. Поле встаёт
           ПОСЛЕДНИМ, за inst, чтобы прежний порядок полей не сдвинулся. Отсутствие карты значит «не задано» (см. ENG.bassOn). */
        /* ⛔ V4, КОНТРАКТ V1 — И В ЗАПИСИ: нота ТЕРМЕНВОКСА Скольжения в карте не несёт. Живьём ENG ей его и так не передаёт
           (live!=null), а записанный терменвокс-бас хранит БЛИЖАЙШИЕ СТУПЕНИ обычными ведениями высоты — с величиной в карте
           переигровка сгладила бы эти ступени долгим портаменто, и записанное зазвучало бы не как сыгранное. Без неё ступени
           идут умолчанием, ровно как до V4. Прочие ключи карты не трогаем. */
        const noteFx=m=> thereminOn && m && m[FX_GLIDE_KEY]!=null ? (({[FX_GLIDE_KEY]:_g, ...rest})=>rest)(m) : m;
        const notePayload=(deg,oct,fxSnap)=> S.zone==='ld' ? {deg,oct,vol:S.vol,fx:fxSnap,inst:leadIdx}
          : (fxSnap&&Object.keys(fxSnap).length ? {deg,oct,vol:S.vol,inst:bassIdx,fx:fxSnap} : {deg,oct,vol:S.vol,inst:bassIdx});
        /* ЗАЦЕПКИ ОБУЧЕНИЯ — ПО РОЛИ (не по режиму): нота соло — 'note' (уроки «Основы»…), бас — 'bass' (урок «Лупер»: слой
           ДРУГОЙ ролью поверх соло; урок «Две роли»: half — половина сплита). Шлём, когда сменилась ступень. */
        const tutNote=deg=>{ const half=splitOn?(S.rx0>0?1:0):null;
          if(S.zone==='ld'){ if(deg!==S.tutDeg){ S.tutDeg=deg; tutorTap('note',{deg, half}); } }
          else if(deg!==S.tutBass){ S.tutBass=deg; tutorTap('bass',{deg, half}); } };
        if(poly){
          /* КЛЮЧ ВЛАДЕЛЬЦА НОТЫ. При потолке 1 и у терменвокса — БЕЗ номера пальца: нота у руки одна, и
             ⚠️ ИМЕННО ПОЭТОМУ смена пальца на лету по-прежнему ВЕДЁТ ту же ноту глиссандо, а не
             переатакует её (ключ не меняется → тот же голос пула → прежний 20мс-глайд). С номером пальца
             тот же жест дал бы off+on — слышимый щелчок там, где раньше был плавный переезд.
             При многопальцевом — с номером: у каждого пальца свой голос. */
          const noteKey = f => (multi&&!thereminOn) ? liveKey(S.zone,key,f) : liveKey(S.zone,key);
          /* ГАШЕНИЕ — сначала и ПО КЛЮЧАМ, а не по пальцам: отпущенный (срезанный потолком, ставший
             холостым) палец должен замолчать в том же кадре, а «тот же ключ» — наоборот, продолжиться.
             S.snd — ключи, звучащие СЕЙЧАС. */
          const keys=act.map(noteKey), prevSnd=S.snd||[];
          for(const kk of prevSnd) if(!keys.includes(kk)) wOff(S.zone,kk);
          S.snd=keys;
          if(!idle){   // без гейта владельца: у КАЖДОЙ руки (и каждого её пальца) свой голос пула
            /* ⚠️ ГЛУБИНА ЗДЕСЬ БОЛЬШЕ НЕ СЧИТАЕТСЯ (Пласт 3.1): реверб ушёл с играющей руки. Прежде тут
               стояло `S.rev=clamp01((REV_NEAR-hs)/REV_RANGE); setRevDisp(S.rev)`, и emaS('hs') звался
               ради него одного — оба удалены вместе с прицелом и столбиком REV.
               ⚠️ КЛЮЧИ rev/vib/drv/trm/dly ИЗ НАГРУЗКИ УБРАНЫ (Пласт 3.7.2) и заменены КАРТОЙ a.fx.
               `rev` был МЁРТВЫМ ГРУЗОМ: писался нулём с 3.1 и не читался никем, его порог в дельта-сжатии
               (|0−0|>0.03) был ложью навсегда — снятие доказуемо ничего не меняет. Остальные четыре в
               нагрузке ЛЕЖАЛИ, но в СРАВНЕНИЕ не входили, поэтому в слой не попадали; теперь они едут
               картой и сравниваются по множеству. Карта СТРОИТСЯ ОДИН РАЗ НА КАДР (снимок цепи роли —
               величина общая для всех рук и пальцев), а не на каждый вызов: копию для записи делает push. */
            const fxSnap = noteFx(fxSnapshot(zk));   // O-0: цепь ЭТОЙ зоны по ключу. V4: и у баса — пустой снимок в нагрузку не попадёт (notePayload); у терменвокса без Скольжения (noteFx)
            for(const f of act){
              const n=S.fing[f]; if(!n)continue;
              wOn(S.zone, noteKey(f), notePayload(n.deg,n.oct,fxSnap), thereminOn?S.hz:null);   // ступень+октава, не частота: запись = намерение; в rect-раскладке октава пришла из СЛОТА (rectNoteAt), в узких рядах — от пальца. Последний арг — ЖИВОЙ override Гц (терменвокс), в запись не идёт (правило #11)
            }
            /* ЗАЦЕПКА ОБУЧЕНИЯ: нота зазвучала/сменила ступень. Считаем по ГЛАВНОМУ пальцу — урокам нужен факт «нота
               сыграна», а не каждая нота аккорда (иначе одно движение слало бы четыре). */
            const nMain=S.fing[act[0]];
            if(nMain) tutNote(nMain.deg);
          }
        }else if(idle){
          if(leadZone(S.zone)&&monoOwner[S.zone]===key) wOff(S.zone,monoKey(S.zone));   // холостой палец владельца — голос роли молчит (передачи нет: рука всё ещё держит щипок)
        }else if(leadZone(S.zone)){                         // ВЕДУЩИЙ режим: один голос роли, звучит рука-владелец (последний щипок)
          if(monoOwner[S.zone]===key){
            const fxSnap = noteFx(fxSnapshot(zk));   // V4: и у баса (см. notePayload); у терменвокса без Скольжения (noteFx)
            wOn(S.zone, monoKey(S.zone), notePayload(S.deg,S.regOct,fxSnap), thereminOn?S.hz:null);   // rect — октава из СЛОТА (rectNoteAt); последний арг — живой override Гц (терменвокс), в запись НЕ идёт (правило #11)
            tutNote(S.deg);   // тот же вызов, что дал звук
          }
        }else if(S.zone==='dr'){                            // ударные: один удар на щипок (по ряду)
          if(S.fresh){ S.fresh=false; WdrumHit(S.deg,S.vol,fxSnapshot(zk)); }   // карта удара — снимок цепи ударных (яркость и т.п.); пустая в запись не пойдёт (WdrumHit), и удар звучит как сегодня
        }else if(!supportsChords()){
          /* Макам: лестницы аккордов нет — щипок в поле аккордов не строит ничего.
             Гейт стоит ЗДЕСЬ, после разбора зоны: рука жива (зона, ступень, громкость
             посчитаны — их читает draw для подсказки), молчит только аккордовая ветка.
             Соло/бас/ударные — соседние ветки выше, их это не касается; дрон живёт
             в лупере (ENG.drone), не в руке. Переигровка идёт мимо — по замороженному sc. */
        }else{ // 'ch' — колонка аккордов (владелец голосов — постоянный ключ 'latch'); функция руки latch/hold
          const hold = S.fn==='hold';             // «удержание» vs «защёлка»
          /* Z-ЯРКОСТЬ (глубина 0 близко/ярко .. 1 далеко/глухо): тот же размер кисти dist(0,9), что ведёт
             соло-реверб. Воздух гасит верхи быстрее низов → глубина читается как «аккорд отодвинулся» — та
             же природа, что реверб у соло, с другой стороны. Высоту НЕ трогает (только тембр). Считаем ДО
             WchOn/WchSet: bri едет в событие рядом с ty (как a.rev у соло) — слой запомнит свою яркость. */
          const bd = depthN(S,lm);   // VOL-4: тот же закон, через общий мемо руки (громкость на глубине могла спросить её раньше в этом кадре — шаг фильтра всё равно один)
          /* ═══ ГЛУБИНА АККОРДОВОЙ РУКИ → ПАРАМЕТРЫ ЦЕПИ АККОРДОВ (адрес play:z, цель «а») ═══
             Форма — та же, что у горизонтали в 3.7.3: обход цепи РОЛИ, отбор ПО АДРЕСУ, инверсия
             зеркалит (величина абсолютная 0..1, а не смещение от захвата).
             ⛔ ПОЧЕМУ ЗДЕСЬ, А НЕ В ОБЩЕМ БЛОКЕ ГЛУБИНЫ (тот, что под noteHandRole): тот ведёт глубину
             КАЖДЫЙ кадр, а аккордовая рука ведёт её только под щипком — так было всегда, и умолчание (яркость
             аккордов) обязано звучать как прежде. Двойного шага фильтра с VOL-4 бояться уже нечего: его
             исключает мемо depthOf (один шаг на руку за кадр, кто бы ни спросил), — довод остался только о
             поведении. Величина уже посчитана строкой выше — переиспользуем её.
             ⛳ Побочная выгода, и она не случайна: теперь ЛЮБОЙ параметр цепи аккордов можно посадить на
             глубину руки — например подмес аккордового реверба, — а не только яркость. */
          for(const eff of fxChainOf(zk)){   // O-0: цепь ЭТОЙ зоны по ключу (в этой ветке зона — аккорды); прежде литерал 'ch' дважды
            if(!eff||eff.fxId===FX_VOL) continue;   // VOL-4: громкость на глубине — СВОЯ у руки (noteVolOf), в общий параметр роли не пишется, как и на горизонтали
            let ps=null;                                   // дескрипторы берём ЛЕНИВО: у большинства записей play-параметров нет
            eff.params.forEach((pa,i)=>{
              if(pa.mode!=='drive' || pa.hand!=='play' || pa.axis!=='z') return;
              if(!ps) ps=fxParamsOf(zk,eff.fxId);
              const p=ps[i]; if(p){ const z=calDepthAt(S,lm,bd,zk,eff.fxId,i); p.set(calInv(zk,eff.fxId,i,pa.inv) ? 1-z : z); }   // CORE-1: bd itself when not calibrated
            });
          }
          /* ЯРКОСТЬ, КОТОРУЮ УВЕЗЁТ СОБЫТИЕ, — теперь ИЗ ПАРАМЕТРА, а не из руки. Разница видна там, где
             её и ждут: зафиксировал величину в меню или увёл на другой адрес — рука перестаёт на неё
             влиять, а звук и запись слушаются параметра. Нет яркости в цепи → null → сегодняшнее
             поведение (chordOn открывает фильтр, chordGlide его не трогает). */
          const bri = fxChordBri(zk);   // O-0: чью яркость — решает ЗОВУЩИЙ (ключ цепи этой зоны), а не сама функция
          /* ⛳ T7 → F8: ТИП НА ЭТОМ КОРНЕ — ЦЕЛИКОМ В СТРОЕ? (общий тест вида chordTypeFits: сегодня ограничивает Партч «Как на инструменте» —
             каждый тон одна из 43 высот; строй пользователя с отношениями и сборкой «из строя» — так же, без частного случая.) Нет —
             ⛳ F8 (решение пользователя): ЗВУЧИТ ОДИН КОРЕНЬ — каноническая однонотная форма вида (chordUnit: корень и есть высота строя),
             и в запись идёт ровно он (однонотный аккорд). Тишина читалась поломкой инструмента; ближайший подходящий тип подменил бы
             качество аккорда; подмена тонов ближайшими высотами — ложная отональность. Ярлык руки говорит почему (S.rootOnly → draw);
             палитра по-прежнему серит недоступные типы для корня под рукой (chFitDeg). ВЫБРАННЫЙ тип не теряется: щипок морозит его (S.ty),
             и ведущаяся защёлка, вернувшись на корень, где он есть, снова звучит им. */
          const effTy=(t,d)=> chordAtRoot(t, tuningIndexOf(d,CUR(),true), CUR());   // F8: что ЗВУЧИТ на этом корне — выбранный тип или один корень (scales.chordAtRoot — одно правило с пробой)
          const sameTy=(a,b)=> a===b || (!!a && !!b && a.length===b.length && a.every((x,i)=>x===b[i]));   // однонотная форма — новый массив: по значению
          setChFitDeg(S.deg); S.rootOnly=false;   // F8: «один корень» ставят ветки ниже — для ярлыка руки
          if(S.inert){
            // стоп-щипок отработал (только защёлка): рука молчит до размыкания пальцев
          }else if(S.fresh){
            const sel=ty; ty=effTy(sel,S.deg); S.rootOnly= ty!==sel;   // F8: дальше атака идёт звучащей формой; S.ty ниже морозит ВЫБРАННУЮ (sel)
            S.fresh=false;                        // решение принимается один раз за щипок
            if(hold){
              /* УДЕРЖАНИЕ: каждый щипок — НОВАЯ атака; корень/октава уже заморожены гейтом holdOn выше
                 (S.deg застыл с первого кадра), тип берётся из палитры ЗДЕСЬ, на атаке, и тоже морозится
                 (S.ty ниже). Тумблера «тот же аккорд → выкл» тут НЕТ: выключение — это размыкание пальцев
                 (endPinch зовёт WchOff). */
              WchOn('latch',S.deg,chOct,S.vol,chIdx,ty,bri);
              S.ty=sel;                               // ЗАМОРОЗКА ТИПА на атаке (см. ведение ниже); F8 — выбранного, звучит ty
              latchLen=ty?ty.length:0;
              setLatchDeg(S.deg); setLatchOct(chOct); setLatchTy(ty); chOwner=key;   // регистр — рядом со ступенью: подсветке нужна ПАРА (одна ступень живёт в нескольких прямоугольниках)
              tutorTap('chord',{deg:S.deg, half:splitOn?(S.rx0>0?1:0):null});   // ЗАЦЕПКА ОБУЧЕНИЯ: аккорд зазвучал (свежая атака, удержание); half — половина сплита (урок «Две роли»)
            }else{
              /* Тождество защёлки: вне typedChords — ступень (как было, второй множитель
                 схлопывается в true); в typedChords — ПАРА (ступень+тип), иначе C→C7
                 читалось бы как «та же ступень» и глушило аккорд вместо переключения.
                 Цена: зона выключения сужается до конкретного сектора — это неизбежно. */
              /* ⚠️ РЕГИСТР ВХОДИТ В ТОЖДЕСТВО. Пока сетка показывала один период, ступень задавала
                 аккорд однозначно. Теперь одна и та же ступень есть в нескольких прямоугольниках, и
                 без регистра «до» из нижнего блока и «до» из верхнего читались бы как ОДИН аккорд:
                 второй щипок ГЛУШИЛ бы первый вместо перехода октавой выше. */
              const same = latchDeg>=0 && S.deg===latchDeg && S.regOct===latchOct && (!typedChords() || sameTy(ty,latchTy));   // F8: по значению (однонотная форма)
              if(same){
                WchOff('latch'); setLatchDeg(-1); setLatchTy(null); chOwner=null; S.inert=true;   // тот же аккорд → выключаем, рука инертна
              }else{
                /* Переатака нужна, когда МЕНЯЕТСЯ ЧИСЛО НОТ: chordGlide ведёт только уже
                   звучащие голоса, и 4-я нота (maj7 из трезвучия) молча не зазвучала бы
                   до следующей атаки (BACKLOG §4 — секторы делают этот баг достижимым). */
                if(latchDeg<0||(ty&&ty.length!==latchLen))WchOn('latch',S.deg,chOct,S.vol,chIdx,ty,bri);
                else WchSet('latch',S.deg,chOct,S.vol,ty,bri);          // та же плотность → глиссандо без переатаки
                S.ty=sel;                             // ЗАМОРОЗКА ТИПА на атаке (см. ведение ниже); F8 — выбранного, звучит ty
                latchLen=ty?ty.length:0;
                setLatchDeg(S.deg); setLatchOct(chOct); setLatchTy(ty); chOwner=key;      // рулит последний щипнувший; регистр — компаньон ступени для подсветки
                tutorTap('chord',{deg:S.deg, half:splitOn?(S.rx0>0?1:0):null});   // ЗАЦЕПКА ОБУЧЕНИЯ: аккорд зазвучал (свежая атака, защёлка); half — половина сплита (урок «Две роли»)
              }
            }
          }else if(chOwner===key&&latchDeg>=0){
            /* Ведение КАЖДЫЙ кадр (~60/с) → живой звук яркости плавный через chordGlide; запись прорежена
               мёртвой зоной в recChSet. В защёлке корень следует за рукой (Y); в удержании S.deg заморожен
               гейтом выше → корень СТОИТ, меняется лишь громкость (свелл) и яркость (Z).
               ТИП — ЗАМОРОЖЕННЫЙ S.ty (взят на атаке), а НЕ живой ty из палитры: аккорд выбран в момент
               смыкания пальцев и держит свой тип до размыкания. Иначе смена ячейки палитры ДРУГОЙ рукой
               перестраивала бы уже звучащий аккорд (chordGlide уводит частоты живых голосов, а при другом
               числе нот была бы ещё и переатака). Новый тип вступает в силу со СЛЕДУЮЩЕЙ атаки — ровно как
               событие лупера морозит a.ty, а слой — свой лад (sc). Корень при этом по-прежнему следует за
               рукой: заморожен ТОЛЬКО тип. */
            /* F8: на корень, где выбранного типа нет в строе, защёлка УЕЗЖАЕТ, как на любой корень, и звучит ОДНИМ КОРНЕМ (как щипок);
               вернулась на корень, где тип есть, — снова тип. Смена числа нот — переатака (ветка ниже), и запись закрывает прежний аккорд и
               открывает новый (recChOn): записанное = прозвучавшее. До F8 защёлка держала прежний корень. */
            const dty=effTy(S.ty,S.deg), rd=S.deg, ro=chOct; S.rootOnly= dty!==S.ty;
            if(dty&&dty.length!==latchLen){ WchOn('latch',rd,ro,S.vol,chIdx,dty,bri); latchLen=dty.length; }   // смена числа нот (в т.ч. F8: тип ↔ один корень); подстраховка: latchLen мог переписать щипок ДРУГОЙ руки
            else WchSet('latch',rd,ro,S.vol,dty,bri);   // ведение: Y=корень (rect) или ступень, X=громкость, Z=яркость
            setLatchDeg(rd); setLatchOct(ro); setLatchTy(dty);   // тип и регистр ведём вместе со ступенью — иначе сравнение (и подсветка) протухнут
          }else if(chOwner===key){
            chOwner=null;                         // латч сброшен извне (тоника/лад/паника) — отпускаем руль
          }
          /* ⚠️ ЗДЕСЬ ОБНОВЛЯЛСЯ ОТДЕЛЬНЫЙ ПОКАЗ ЯРКОСТИ (setChBrightDisp) — УДАЛЁН. Показывать величину
             отсюда больше не нужно и нельзя: яркость — обычный эффект цепи, и её столбик рисует общий
             обход, читая ЖИВОЕ значение у самого параметра (getNorm). Писать рядом второе, зеркальное
             (1−bri) представление значило бы держать два источника одной величины. Сам звук идёт как
             шёл — bri уезжает в WchOn/WchSet и в событие (a.bri). */
        }
      }
    }
    /* ВЫРАЗИТЕЛЬНОСТЬ считается ПОФРЕЙМОВО (БЕЗ щипка — дышат движением, не щипком), только если ЭТА рука
       назначена на 'expr' в соло (сплит — по роли её половины, правило #18). Играет НИЧЕГО, владельца не
       берёт; признаки — из СЫРЫХ lm (правило #12). */
    S.isExpr = handHalfRole(key,S,W)==='ld' && handFnOf(key,'ld')==='expr';
    if(S.isExpr){ exprFeatures(S,lm,dtm,now);
      // ЗАЦЕПКА ОБУЧЕНИЯ: рука-выразительность реально ДВИЖЕТСЯ (энергия «смычка» перешла порог) — урок «Функции рук». Гистерезис (0.35↑/0.12↓), чтобы не спамить.
      if(S.exprE>0.35 && !S.tutExpr){ S.tutExpr=true; tutorTap('exprMove'); }
      else if(S.exprE<0.12) S.tutExpr=false;
    }
    /* ═══ ГЛУБИНА ИГРАЮЩЕЙ РУКИ → ПАРАМЕТР ЭФФЕКТА (Пласт 3.2) ═══
       Здесь замыкается разделение ОДНОГО эффекта между ДВУМЯ руками: параметры со своим `hand:'fx'`
       крутит палец (цикл в ветке зоны 'fx'), а помеченные `hand:'play'` ведёт ГЛУБИНА этой руки. Эффект
       при этом ОДИН — руки адресованы ПАРАМЕТРАМ, а не копиям эффекта.
       ⚠️ ОТОБРАЖЕНИЕ АБСОЛЮТНОЕ, а не «от точки захвата», и это не мелочь: играющая рука щиплет НА
       КАЖДУЮ НОТУ, поэтому захват сбрасывал бы точку отсчёта десятки раз за фразу и положение руки
       перестало бы что-либо значить. Формула — ДОСЛОВНО прежняя ревербная (и та же, что у яркости
       аккордов): рука ближе → 0, дальше → 1. Мышечная память с до-3.1 переезжает целиком.
       ⚠️ ИНВЕРСИЯ здесь ЗЕРКАЛИТ (1-v), а не меняет знак: у fx-руки инвертируется СМЕЩЕНИЕ (−d), а тут
       величина уже абсолютная 0..1. Перепутать — получить всегда-отрицательное и вечный ноль.
       ⚠️ УДЕРЖАНИЕ ПРИ ОТСУТСТВИИ: нет нотной руки соло в кадре — НИЧЕГО НЕ ПИШЕМ, параметр стоит на
       последнем значении. Прежний revDisp в этом случае гасился в 0, но он был ПОКАЗОМ; здесь это ЗВУК,
       и щелчок в ноль на каждом моргании трекинга был бы слышен.
       ⚠️ ШАГ СГЛАЖИВАНИЯ ГЛУБИНЫ — РОВНО ОДИН НА РУКУ ЗА КАДР. Двойной вызов дважды продвинул бы фильтр (та же
       ловушка, о которой предупреждает captureFx). Прежде это держалось РАСКЛАДКОЙ читателей (fx-рука, аккордовая
       и нотная не совпадают в одной руке); с VOL-4 читателей четыре — громкость на глубине спрашивает её в блоке
       щипка, раньше этого места, — и держится МЕМО depthOf: вызов emaS(S,'hs') в файле один, сброс — один. */
    /* ⛳ ГЛУБИНА — ДЛЯ ИГРАЮЩЕЙ РУКИ ЛЮБОЙ РОЛИ, кроме аккордов (у них свой водитель в аккордовой ветке, под щипком). Прежде
       блок служил ТОЛЬКО соло: меню предлагало «Играющая рука → Глубина» и басу, и ударным, но вести этот адрес там было
       некому — пункт был мёртвым. Теперь рука, играющая бас или ударные, ведёт play:z СВОЕЙ цепи тем же законом, что и соло.
       ⚠️ Шаг сглаживания — по-прежнему РАЗ на руку за кадр (мемо depthOf, VOL-4): аккордовую руку блок не берёт (её глубину
       ведёт аккордовая ветка), а рука одной роли-половины — это одна роль. У соло всё дословно прежнее (noteHandRole вернёт 'ld' там же, где
       soloNoteHand давал true). */
    const nhRole=noteHandRole(key,S,W);
    if(nhRole){
      const vD=depthN(S,lm);   // VOL-4: через общий мемо руки (громкость на глубине спрашивала её раньше в этом кадре — шаг фильтра один)
      /* ⚠️ ЭТОТ БЛОК ПОЧТИ НЕ ИЗМЕНИЛСЯ В 3.4.2, и это показательно: он С САМОГО НАЧАЛА ходил по ВСЕЙ
         цепи и отбирал параметры ПО АДРЕСУ (hand==='play'), а не по слоту-пальцу. Пальцевая ветка
         только теперь пришла к той же форме. Пальца здесь нет по существу: у играющей руки адрес один
         — ГЛУБИНА. */
      const ck=chainKeyOf(nhRole);   // цепь РОЛИ ЭТОЙ РУКИ (у соло — CHAIN_SOLO, как было). O-0: ключ из резолвера, роль не разбирается
      for(const eff of fxChainOf(ck)){
        if(!eff||eff.fxId===FX_VOL) continue;          // VOL-4: громкость на глубине — своя у руки (noteVolOf в блоке щипка), в общий параметр роли не пишется
        let ps=null;                                   // дескрипторы эффекта берём ЛЕНИВО: у большинства записей play-параметров нет вовсе
        eff.params.forEach((pa,i)=>{
          /* ⚠️ ФИЛЬТР ПО ОСИ ОБЯЗАТЕЛЕН С 3.7.3, и раньше его тут НЕ БЫЛО — потому что у играющей руки
             адрес был РОВНО ОДИН (глубина), и проверять было нечего. Теперь их два (play:z и play:x):
             без `axis==='z'` глубина писала бы и в параметр, отданный ГОРИЗОНТАЛИ, — два источника на одну
             величину, то самое, чего мы избегаем правилом «один параметр — один адрес». */
          if(pa.mode!=='drive' || pa.hand!=='play' || pa.axis!=='z') return;
          if(!ps) ps=fxParamsOf(ck,eff.fxId);
          const p=ps[i]; if(p){ const z=calDepthAt(S,lm,vD,ck,eff.fxId,i); p.set(calInv(ck,eff.fxId,i,pa.inv) ? 1-z : z); }   // CORE-1: vD itself when not calibrated
        });
      }
    }
    /* ⚠️ ПРИЦЕЛ РЕВЕРБА ДО ЩИПКА УДАЛЁН (Пласт 3.1). Здесь по каждому кадру считалась глубина нотной
       руки соло и писалась в revDisp, чтобы можно было «прицелиться» ревербом ещё до игры. Реверб ушёл
       с играющей руки к fx-руке (параметр 'mix'), поэтому целиться стало нечем и незачем: подмес виден
       обычным столбиком своего слота. Вместе с блоком ушли soloNoteHand и revDisp. (soloNoteHand потом ВОСКРЕШЁН
     для глубины — Пласт 3.2 — и обобщён в noteHandRole, см. выше; revDisp не вернулся.) */
  }
  // ЗАЦЕПКА ОБУЧЕНИЯ (heartbeat): рука в кадре — троттлинг ~1/с. Обучение так отличит «камера не видит руку»
  // от «рука есть, но шаг не сделан» и подскажет про камеру/свет, а не про жест невидимой руке.
  if(hands.length && now-tutSeenT>1000){ tutSeenT=now; tutorTap('seen'); }
  /* Watchdog: рука пропала из кадра во время щипка → принудительный
     release через 120 мс (короткая пауза прощает мигание трекинга). */
  for(const k of Object.keys(HANDS)){
    const S=HANDS[k];
    if(!seen.has(k)&&now-S.seen>WATCHDOG_MS){ endPinch(k,S); delete HANDS[k]; }
  }
  /* ВЕДУЩИЙ режим (V2; прежде — бас): владелец голоса роли один, и если его руки больше нет — голос снимаем руками.
     В полифоническом сбрасывать нечего: голос гасит endPinch по ключу СВОЕЙ руки (его зовёт и watchdog выше). */
  for(const r in monoOwner) if(monoOwner[r]&&!HANDS[monoOwner[r]]){ wOff(r,monoKey(r)); monoOwner[r]=null; }
  /* ⚠️ СБРОС ИНДИКАТОРА РЕВЕРБА УДАЛЁН вместе с самим индикатором (Пласт 3.1): гасить в 0 стало нечего.
     Подмес реверба живёт в модуле (латч, как у длины и окраски) и НЕ должен обнуляться от того, что
     рука вышла из кадра, — комната остаётся, пока её не убавят пальцем. */
  /* НЕТ ЗВУЧАЩЕГО ЗАЩЁЛКНУТОГО АККОРДА → РУЛЬ ЗАЩЁЛКИ СВОБОДЕН. (Сброс показа яркости отсюда ушёл
     вместе с самим показом: столбик BRI берёт величину у параметра и в обнулении «по факту тишины»
     не нуждается — эффект настроен на столько, на сколько настроен.)
     ⚠️ chOwner=null ЗДЕСЬ — слайс б.3. Обычно руль отпускает ветка зоны 'ch' (её «латч сброшен извне»)
     или endPinch, но ОБЕ гейтятся S.zone==='ch'. Стоит переставить руку-защёлку на ЭФФЕКТЫ — и она в
     эту зону больше не попадает: softAllOff гасит звук и ставит latchDeg=-1, а chOwner остаётся
     показывать на руку, которая аккордов уже не берёт. Само по себе это не звенело (все читатели
     chOwner живут в той же ветке, и следующая защёлка любой руки перезаписывала владельца), но
     ИНВАРИАНТ «нет защёлки — нет владельца» держать дешевле, чем каждый раз доказывать безвредность.
     Место выбрано рядом с таким же сторожем ведущего режима выше (прежде — сторож баса) и НЕ зависит от зоны — в этом вся суть. */
  if(latchDeg<0) chOwner=null;
  tickExpr(now,dtm);                   // «смычок»: динамика + вывод в звук раз за кадр (или плавный вывод к нейтрали, когда руки-выразительности нет)
}

/* VIS1c (RUN 6): what the visuals need of each hand in view — read-only, called once per processed frame (main.onHands → the bus):
   the PLAY POINT in canvas pixels (thumb tip + the main finger, REMAPPED — the point the hit-tests use, rule #12; index finger when not
   pinched), depth 0 near … 1 far (the law of depthN, READ-ONLY: this frame's smoothed size when the processing computed it, else the raw
   size — never a step of the smoothing, which is one per frame and shapes the sound), pinch, and whether the hand plays notes in its role */
const TIPS5=[4,8,12,16,20];   // thumb, index, middle, ring, little — the landmark indices of the five fingertips
function handsView(){
  const now=nowMs(), W=canvas.width, H=canvas.height, out=[];
  for(const k in HANDS){ const S=HANDS[k], lm=S.lm; if(!lm || now-S.seen>WATCHDOG_MS) continue;
    const tip=FINGER_TIPS[S.pinch && S.oct>=0 ? S.oct : 0]||8, fn=handFnOf(k, S.role||phoneInstr);
    out.push({ key:k, x:sx((lm[4].x+lm[tip].x)/2, W), y:sy((lm[4].y+lm[tip].y)/2, H),
      d:calOn() ? calDepthView(S,lm) : clamp01((REV_NEAR-(S.hsF!=null ? S.hsF : Math.hypot(lm[0].x-lm[9].x, lm[0].y-lm[9].y)))/REV_RANGE), pinch:!!S.pinch, play:fn!=='fx' && fn!=='loop' && fn!=='expr',
      ...(nightView ? { finger: S.pinch && S.oct>=0 ? S.oct : -1, tips:TIPS5.map(i=>[sx(lm[i].x, W), sy(lm[i].y, H)]), palm:Math.hypot(sx(lm[0].x, W)-sx(lm[5].x, W), sy(lm[0].y, H)-sy(lm[5].y, H)) } : {}) }); }   // RUN 8: the finger in use and the five fingertips (remapped as the hit-tests — Night only; Full's view is RUN 7's — Night's bars and fireflies); CORE-21: palm — wrist to the index base in canvas px (the pinch's own scale), read-only
  return out;
}
export { HANDS, processHands, voiceModeReset, handsProbe, processHandsProbe, handsView };
