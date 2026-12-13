/* ⛳ ПРОБЫ ДАННЫХ В NODE — без браузера, камеры и звука (слайс «быстрые пробы»).
   Гоняет ТЕ ЖЕ функции, что строки P.all() T0 / T1 / T2 / T6b / «стопка» / F4: они живут в tools/probes/core/probedata.js, который импортирует только
   scales/state/i18n (и через них config, scaleload, userstore, hooks) — ни draw, ни ui, ни audio, ни recorder. В P.all() эти строки
   остаются: браузерный прогон — полный барьер, этот — быстрый ответ до передачи работы.
   Запуск из корня репозитория:  node tools/probe-data.mjs        (вывод всех строк проб: node tools/probe-data.mjs --verbose)
   Код выхода: 0 — PASS, 1 — есть расхождения, ошибка или сломанный файл данных.
   ⛳ ВЕРДИКТ ПЕЧАТАЕТСЯ ВСЕГДА (AR2): прежде вывод проб глушился на время строки, а таблица печаталась только в конце — ~40 с на экране
   стояла одна строка загрузчика (а на загруженной машине T2 один идёт до 2 минут), и прогон выглядел зависшим (его прерывали, не дождавшись вердикта). Теперь: заголовок с числом строк,
   строка «pass/FAIL · случаи · расхождения · мс» СРАЗУ по завершении каждой пробы, итоговая таблица и итог. Падение импорта или любое
   необработанное исключение — тоже вердикт «NOT A PASS» с причиной (а не немой выход); выход без итога ловит process.on('exit').
   ⚠️ ЧТО ПОДМЕНЕНО И ПОЧЕМУ. Загрузчик ладов (core/scaleload.js) читает data/ через fetch по адресу file:// (база — import.meta.url); fetch
   в node file:// не знает — ниже он читает такие адреса с диска, всё прочее отдаёт настоящему fetch. Больше ничего не подменяется:
   localStorage в node нет (i18n и userstore падают на память — как в приватном окне), IndexedDB нет (файлов пользователя нет —
   пробы и так покрывают только встроенные данные), язык — по navigator node (en), как у браузера без сохранённого выбора. */
import { readFile } from 'node:fs/promises';

const out=s=>process.stdout.write(s+'\n');          // мимо console.*: его глушим на время пробы
let verdictDone=false;
function verdict(pass, line){ verdictDone=true; out(`[probe-data] ${pass?'PASS':'NOT A PASS'} — ${line}`); process.exitCode= pass ? 0 : 1; }
process.on('exit', ()=>{ if(!verdictDone){ out('[probe-data] NOT A PASS — the run ended before a verdict (see the lines above)'); process.exitCode=1; } });
process.on('uncaughtException', e=>{ out('[probe-data] ERROR '+String(e&&e.stack||e)); if(!verdictDone) verdict(false,'uncaught exception'); process.exit(1); });
process.on('unhandledRejection', e=>{ out('[probe-data] ERROR '+String(e&&e.stack||e)); if(!verdictDone) verdict(false,'unhandled rejection'); process.exit(1); });

const nativeFetch=globalThis.fetch;
globalThis.fetch=async (u,o)=>{
  const url=new URL(String(u));
  if(url.protocol!=='file:') return nativeFetch(u,o);
  try{ const txt=await readFile(url,'utf8'); return { ok:true, status:200, json:async()=>JSON.parse(txt), text:async()=>txt }; }
  catch(e){ return { ok:false, status:404, json:async()=>{ throw e; }, text:async()=>'' }; }
};

const verbose=process.argv.includes('--verbose');
const ONLY=(i=>i>=0 ? process.argv[i+1] : null)(process.argv.indexOf('--only'));   // LANG-1: --only WORD — only the rows whose names hold it (iteration mode; never a full pass)
const T00=performance.now();
let P, loadReport, LIC, NIX, LAT, DSP, HS, CL, FMT, IDR, GF, CFG, SONGF;
/* LAT1: the latency core's arithmetic, exactly — statistics, the ring window, the hand → sound sum, the Bluetooth heuristic */
function latCore(){
  const d=[], eq=(name,got,want)=>{ if(JSON.stringify(got)!==JSON.stringify(want)) d.push(`${name}: ${JSON.stringify(got)} ≠ ${JSON.stringify(want)}`); };
  const s=LAT.statsOf(Array.from({ length:100 },(_,i)=>i+1));
  eq('statsOf 1..100', [s.n,s.mean,s.p5,s.p50,s.p95,s.jitter,s.max], [100,50.5,5,50,95,90,100]);
  eq('statsOf []', Number.isNaN(LAT.statsOf([]).mean), true);
  const M=LAT.makeMeter(4); for(const x of [1,2,3,4,5,6]) M.add('a',x); M.add('a',NaN);
  const m=M.stats('a'); eq('ring of 4 after 6 (+ one NaN ignored)', [m.n,m.kept,m.mean,m.max,M.count('a')], [6,4,4.5,6,6]);
  eq('unknown stage', [M.count('b'), M.stats('b').kept], [0,0]);
  eq('hand → sound, all parts', LAT.handToSound({ camera:40, detect:12, gestures:1, quantumWait:1.5, graph:6, base:10, output:20 }), { ms:90.5, missing:[] });
  eq('hand → sound, camera unknown', LAT.handToSound({ camera:NaN, detect:12, gestures:1, quantumWait:1.5, graph:0, base:10, output:20 }), { ms:44.5, missing:['camera'] });
  eq('delivered rate from frame counters', [LAT.rateOf([[0,100],[2000,160]]), Number.isNaN(LAT.rateOf([[0,1]]))], [30, true]);
  const bt=[[{ outputMs:180 },true],[{ outputMs:99.9 },false],[{ outputMs:100 },true],[{ outputMs:20, label:'Default - Headphones (AirPods Pro)' },true],
    [{ outputMs:20, label:'Headset (WH-1000XM4 Hands-Free AG Audio)' },true],[{ outputMs:20, label:'Speakers (Realtek(R) Audio)' },false],[{},false]];
  for(const [a,w] of bt) eq(`looksBluetooth ${JSON.stringify(a)}`, LAT.looksBluetooth(a), w);
  /* LAT1b: the frame wait, the second total, duplicates per minute, startup / playing long tasks, software graphics */
  eq('frame wait at 20 fps', LAT.frameWaitMs(20), 25);
  eq('frame wait unknown', [Number.isNaN(LAT.frameWaitMs(NaN)), Number.isNaN(LAT.frameWaitMs(0))], [true,true]);
  eq('total incl. frame wait', LAT.withFrameWait(84.5, 25), 109.5);
  eq('per minute', LAT.perMinute([1000, 30000, 65000, 66000, 120000, 125000, 125001], 125000), 3);
  const lt=[{ t:500, ms:880, cause:'script (main.js)' }, { t:9000, ms:120, cause:'' }, { t:12000, ms:60, cause:'' }, { t:70000, ms:300, cause:'self' }, { t:75000, ms:90, cause:'' }];
  eq('long tasks split', LAT.splitLongTasks(lt, 1000, 80000), { startup:{ n:2, maxMs:880, cause:'script (main.js)' }, playing:{ n:2, maxMs:300, cause:'self' } });
  eq('long tasks, no camera yet', LAT.splitLongTasks(lt, NaN, 80000).startup.n, 0);
  eq('software graphics', [LAT.isSoftwareGL('ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (Subzero)), SwiftShader driver)'), LAT.isSoftwareGL('ANGLE (NVIDIA, NVIDIA GeForce GTX 1060 Direct3D11 vs_5_0 ps_5_0, D3D11)'),
    LAT.isSoftwareGL('ANGLE (Intel, Intel(R) UHD Graphics 620 Direct3D11 vs_5_0 ps_5_0, D3D11)', true), LAT.isSoftwareGL('llvmpipe (LLVM 15.0.7, 256 bits)')], [true,false,true,true]);
  /* CONTROL: a wrong split (startup cut at the camera start itself, no 10-s window) must be caught by the same comparison */
  const bad=LAT.splitLongTasks(lt, 1000-LAT.STARTUP_MS, 80000), dn=d.length;
  eq('CONTROL (must differ)', bad, { startup:{ n:2, maxMs:880, cause:'script (main.js)' }, playing:{ n:2, maxMs:300, cause:'self' } });
  if(d.length===dn) d.push('CONTROL: a long-task split without the 10-s startup window matched the expected one — the check cannot fail'); else d.length=dn;
  return { cases:18+bt.length, total:d.length, differences:d };
}
/* LAT2: the search schedule of the pure core (core/pure/handsched.js), exactly — action sequences for hands in view per frame, the retry
   of a lost hand, the policies, and the hand → sound sum with the worker's transfer part. CONTROL: a schedule run with a second hand that
   never reaches L2 (policy '1') must differ from the two-hand expectation. */
function schedCore(){
  const d=[], eq=(name,got,want)=>{ if(JSON.stringify(got)!==JSON.stringify(want)) d.push(`${name}: ${JSON.stringify(got)} ≠ ${JSON.stringify(want)}`); }; let n=0;
  const run=(c,o)=>HS.schedRun(c,o).join(' ');
  n++; eq('every', HS.HAND_SEARCH_EVERY, 3);
  n++; eq('no hand: search every 3rd frame, nothing between', run([0,0,0,0,0,0,0]), 'search skip skip search skip skip search');
  n++; eq('one hand: track between the searches', run([1,1,1,1,1,1,1]), 'search track1 track1 search track1 track1 search');
  n++; eq('both hands: tracked on every frame after the first search', run([2,2,2,2,2]), 'search track2 track2 track2 track2');
  n++; eq('second hand appears at frame 2: found by the next search, both tracked from the next frame', run([1,1,2,2,2,2,2,2]), 'search track1 track1 search track2 track2 track2 track2');
  n++; eq('second hand appears right after a search', run([1,1,1,1,2,2,2,2,2]), 'search track1 track1 search track1 track1 search track2 track2');
  n++; eq('one of two hands leaves: a search on the next frame, then every 3rd', run([2,2,2,1,1,1,1,1,1]), 'search track2 track2 track2 search track1 track1 search track1');
  n++; eq('both leave: the tracking frame that lost them searches at once, then every 3rd', run([2,2,0,0,0,0,0]), 'search track2 track2>search skip skip search skip');
  n++; eq('a hand lost by tracking (fast move) is searched for on the same frame', run([1,1,1,1,1,1,1],{ lost:[4] }), 'search track1 track1 search track1>search track1 track1');
  n++; eq('a hand that enters with nothing tracked waits for the next search (≤ 2 frames)', run([0,1,1,1,1]), 'search skip skip search track1');
  n++; eq('policy 2 (the app before LAT2): L2 on every frame', run([1,1,1,2,2],{ policy:'2' }), 'search search search search track2');
  n++; eq('policy 1: L1 on every frame, never retried', run([2,2,0,1],{ policy:'1' }), 'track1 track1 track1 track1');
  n++; eq('hand → sound with the worker trip', LAT.handToSound({ camera:20, detect:50, transfer:5, gestures:1, quantumWait:1.5, graph:0, base:10, output:20 }), { ms:107.5, missing:[] });
  n++; eq('hand → sound, the trip unknown on the worker path', LAT.handToSound({ camera:20, detect:50, transfer:NaN, gestures:1, quantumWait:1.5, graph:0, base:10, output:20 }), { ms:102.5, missing:['transfer'] });
  n++; { const dn=d.length; eq('CONTROL (must differ)', run([1,1,2,2,2,2,2,2],{ policy:'1' }), 'search track1 track1 search track2 track2 track2 track2');
    if(d.length===dn) d.push('CONTROL: a schedule that never tracks two hands matched — the check cannot fail'); else d.length=dn; }
  return { cases:n, total:d.length, differences:d };
}
/* LAT3: low light in the pure core (core/pure/camlight.js), exactly — the «Too dark» hint from frame times (shown once, at the right
   frame; never for a camera granted < 24, never when the rate recovers in time, once per session, waits for «allowed»), the hands-lost
   counter, the low-light constraint sets and verdicts, the capabilities line; CAM-FIX: the restore set, heal list and verification of the
   webcam's own settings. CONTROLS: a hint without its 3-s wait, a counter without its 1-s limit, and the pre-fix Off (which leaves a camera
   in manual exposure), must each differ from the expectation. */
function lowCore(){
  const d=[], eq=(name,got,want)=>{ if(JSON.stringify(got)!==JSON.stringify(want)) d.push(`${name}: ${JSON.stringify(got)} ≠ ${JSON.stringify(want)}`); }; let n=0;
  const frames=(segs)=>{ const ts=[]; let t=0; for(const [fps,ms] of segs){ const end=t+ms; for(;t<end;t+=1000/fps) ts.push(+t.toFixed(6)); } return ts; };
  const hint=(ts, granted, allowed=()=>true, cfg)=>{ const st=CL.darkNew(cfg), at=[]; ts.forEach((x,i)=>{ if(CL.darkStep(st, x, { granted, allowed:allowed(x) })) at.push(i); }); return at; };
  const dark=frames([[6.3,10000]]);
  /* expected frame: the first whose time is more than 3000 ms after the first frame at which the 1-s window was full (t ≥ 1000) */
  const full=dark.find(x=>x>=1000), exp=dark.findIndex(x=>x-full>3000);
  n++; eq('dark 10 s at 6.3 fps, granted 30: shown once, at the frame past 3 s', hint(dark, 30), [exp]);
  n++; eq('granted 20 fps (< 24): never', hint(dark, 20), []);
  n++; eq('granted unknown: never', hint(dark, NaN), []);
  n++; eq('bright 30 fps: never', hint(frames([[30,10000]]), 30), []);
  n++; eq('12 fps exactly is not «below 12»', hint(frames([[12.5,10000]]), 30), []);
  n++; eq('dark 2.5 s, then 30 fps: never (recovered in time)', hint(frames([[30,2000],[6,2500],[30,6000]]), 30), []);
  n++; { const ts=frames([[30,2000],[6,5000],[30,3000],[6,6000]]), at=hint(ts, 30);
    eq('dark twice: shown once per session', at.length, 1); }
  n++; { const ts=frames([[6,10000]]), at=hint(ts, 30, x=>x>6000);   // e.g. a recording until 6 s
    eq('due while not allowed: shown at the first allowed frame', at, [ts.findIndex(x=>x>6000)]); }
  n++; eq('not allowed until it recovered: never', hint(frames([[6,5000],[30,5000]]), 30, x=>x>6000), []);
  n++; { const dn=d.length; eq('CONTROL (must differ)', hint(frames([[30,2000],[6,2500],[30,6000]]), 30, undefined, { ms:0 }), []);
    if(d.length===dn) d.push('CONTROL: a hint without its 3-s wait stayed silent on a 2.5-s dip — the check cannot fail'); else d.length=dn; }
  /* hands lost — 30 fps frames, n hands per frame */
  const lost=(seq, cfg)=>{ const st=CL.lostNew(cfg); seq.forEach((k,i)=>CL.lostStep(st, i*1000/30, k)); return st.n; };
  const Z=k=>Array(k).fill(0);
  n++; eq('1·1·0·0·1: one loss', lost([1,1,0,0,1,1]), 1);
  n++; eq('a hand away 1.33 s left: none', lost([1,1,...Z(40),1,1]), 0);
  n++; eq('2·2·1·2: one', lost([2,2,1,2,2]), 1);
  n++; eq('2·1·0·2 inside one gap: one', lost([2,2,1,0,0,2]), 1);
  n++; eq('a hand that enters: none', lost([0,0,0,1,1,2,2]), 0);
  n++; eq('1·0·1·0·1: two', lost([1,0,1,0,1]), 2);
  n++; eq('two hands, one away 1.33 s and back: none', lost([2,2,...Array(40).fill(1),2]), 0);
  n++; eq('lost at 29 frames (0.97 s) still counts', lost([1,...Z(29),1]), 1);
  n++; { const dn=d.length; eq('CONTROL (must differ)', lost([1,1,...Z(40),1,1],{ ms:Infinity }), 0);
    if(d.length===dn) d.push('CONTROL: a counter without the 1-s limit counted no loss for a hand away 1.33 s — the check cannot fail'); else d.length=dn; }
  /* constraint sets and verdicts */
  const base={ width:{ ideal:640 }, height:{ ideal:480 } };
  const caps={ exposureMode:['continuous','manual'], exposureTime:{ min:1, max:10000, step:1 }, frameRate:{ min:1, max:30 } };
  n++; eq('15 fps', CL.lowConstraints('fps15', caps, base), { width:{ ideal:640 }, height:{ ideal:480 }, frameRate:{ min:15, ideal:30 } });
  n++; eq('24 fps with the 60-fps test request', CL.lowConstraints('fps24', caps, { ...base, frameRate:{ ideal:60 } }), { width:{ ideal:640 }, height:{ ideal:480 }, frameRate:{ min:24, ideal:60 } });
  n++; eq('short exposure = 1/40 s in 100-µs units', CL.lowConstraints('exposure', caps, base), { ...base, advanced:[{ exposureMode:'manual', exposureTime:250 }] });
  n++; eq('exposure clamped and snapped', [CL.exposureUnits({ exposureTime:{ min:300, max:900, step:0 } }), CL.exposureUnits({ exposureTime:{ min:1.22, max:5000, step:2.44 } })], [300, 250.1]);   // 1.22 + round(248.78 / 2.44)·2.44 = 1.22 + 102·2.44
  n++; eq('no manual exposure: not offered', [CL.exposureSupported({ exposureMode:['continuous'] }), CL.lowConstraints('exposure', { exposureMode:['continuous'] }, base), CL.exposureSupported(caps)], [false, null, true]);
  n++; eq('Off after exposure hands it back', CL.lowConstraints('off', caps, base, 'exposure'), { ...base, advanced:[{ exposureMode:'continuous' }] });
  n++; eq('Off after 15 fps = today\'s request', CL.lowConstraints('off', caps, base, 'fps15'), base);
  n++; eq('verdicts', [CL.lowVerdict({ mode:'fps15', before:6.3, after:6.5 }).why, CL.lowVerdict({ mode:'fps15', before:6.3, after:14 }).ok, CL.lowVerdict({ mode:'fps24', before:6, after:9 }).why,
    CL.lowVerdict({ mode:'exposure', before:6, after:30, settings:{ exposureMode:'continuous' } }).why, CL.lowVerdict({ mode:'exposure', before:6, after:30, settings:{ exposureMode:'manual' } }).ok,
    CL.lowVerdict({ mode:'fps24', before:20, after:NaN }).why], ['noeffect', true, 'partly', 'manual', true, 'unmeasured']);
  n++; eq('capabilities line', CL.capsText({ frameRate:{ min:1, max:30 }, width:{ min:1, max:1280, step:1 }, exposureMode:['continuous','manual'], exposureTime:{ min:1.2207, max:5000, step:1.2207 }, iso:{ min:100, max:800 } },
    { frameRate:30, exposureMode:'continuous', width:640 }),
    'frameRate 1–30 = 30 · width 1–1280 (1) = 640 · exposureMode continuous/manual = continuous · exposureTime 1.221–5000 (1.221) · iso 100–800');
  n++; eq('no capabilities', [CL.capsText(null), CL.capsText({})], ['', '']);
  /* CAM-FIX: restoring the webcam's own settings — capabilities and originals of the user's ASUS webcam (from his meter) */
  const cA={ exposureMode:['continuous','manual'], exposureTime:{ min:39.063, max:1250, step:39.063 }, whiteBalanceMode:['continuous','manual'],
    colorTemperature:{ min:2800, max:6500 }, brightness:{ min:-64, max:64 } };
  const oA={ exposureMode:'continuous', exposureTime:156.25, whiteBalanceMode:'continuous', colorTemperature:4600, brightness:0, contrast:16 };
  const autoBoth=[{ exposureMode:'continuous' },{ whiteBalanceMode:'continuous' }];
  n++; eq('short exposure on the ASUS webcam = 23.44 ms (1/40 s snapped to its step)', CL.lowConstraints('exposure', cA, base).advanced, [{ exposureMode:'manual', exposureTime:234.378 }]);
  n++; eq('restore after short exposure: both automatic modes, no exposure time', CL.restoreConstraints(cA, base, oA, ['exposureMode','exposureTime']), { ...base, advanced:autoBoth });
  n++; eq('restore with nothing touched (an fps test): both automatic modes', CL.restoreConstraints(cA, base, oA, []), { ...base, advanced:autoBoth });
  n++; eq('restore of a touched value without an automatic mode: its original', CL.restoreAdvanced(cA, oA, ['exposureMode','brightness']), [...autoBoth, { brightness:0 }]);
  n++; eq('a camera without automatic exposure: originals back', CL.restoreAdvanced({ exposureMode:['manual'], exposureTime:{ min:1, max:100 } }, { exposureMode:'manual', exposureTime:50 }, ['exposureMode','exposureTime']),
    [{ exposureMode:'manual' },{ exposureTime:50 }]);
  n++; eq("the runner's camera (no white balance): exposure only", CL.restoreAdvanced({ exposureMode:['manual','continuous'] }, {}, ['exposureMode']), [{ exposureMode:'continuous' }]);
  n++; eq('originals = device controls only', CL.devSnap({ width:640, frameRate:30, ...oA, deviceId:'x' }), oA);
  n++; eq('heal at open', [CL.healList(cA, { exposureMode:'manual', whiteBalanceMode:'manual' }), CL.healList(cA, oA), CL.healList({ exposureMode:['manual'] }, { exposureMode:'manual' })],
    [['exposureMode','whiteBalanceMode'], [], []]);
  n++; eq('still manual after asking automatic', [CL.autoLeft(autoBoth, { exposureMode:'manual', whiteBalanceMode:'continuous' }), CL.autoLeft([...autoBoth, { brightness:0 }], oA)], [['exposureMode'], []]);
  /* the user's path: short exposure, then a frame-rate test, then Off — through a minimal UVC device whose controls persist */
  const uvc=()=>({ ...oA }), put=(dev, set)=>{ for(const e of set.advanced||[]){ if(!Object.keys(e).every(k=>k in cA)) continue; Object.assign(dev, e); if('exposureTime' in e && !('exposureMode' in e)) dev.exposureMode='manual'; } return dev; };
  const path=offSet=>{ const dev=uvc(); put(dev, CL.lowConstraints('exposure', cA, base)); put(dev, CL.lowConstraints('fps15', cA, base)); put(dev, offSet); return dev.exposureMode; };
  n++; eq('short exposure → 15 fps → Off: automatic again', path(CL.restoreConstraints(cA, base, oA, ['exposureMode','exposureTime'])), 'continuous');
  n++; { const dn=d.length; eq('CONTROL (must differ)', path(CL.lowConstraints('off', cA, base, 'fps15')), 'continuous');
    if(d.length===dn) d.push('CONTROL: the pre-fix Off brought the simulated camera back to automatic — the check cannot fail'); else d.length=dn; }
  /* 0a: our own test record — originals of the first change kept, touched keys united; repair only for this camera's record */
  const r1=CL.testRecNext(null, { label:'ASUS', dev:'d1', orig:oA, touched:['exposureMode','exposureTime'] }), r2=CL.testRecNext(r1, { label:'x', dev:'d2', orig:{ exposureMode:'manual' }, touched:['brightness'] });
  n++; eq('test record: first originals kept, touched united', [r2.label, r2.dev, r2.orig, r2.touched], ['ASUS', 'd1', oA, ['exposureMode','exposureTime','brightness']]);
  n++; eq('repair from our record = the restore set', CL.testRecRepair(cA, r1, { deviceId:'d1' }), autoBoth);
  n++; eq('no record / a broken one / another camera: nothing', [CL.testRecRepair(cA, null, {}), CL.testRecRepair(cA, { v:1 }, {}), CL.testRecRepair(cA, r1, { deviceId:'d9' })], [null, null, null]);
  n++; { const dn=d.length; eq('CONTROL (must differ)', CL.testRecRepair(cA, r1, { deviceId:'d9' }), autoBoth);
    if(d.length===dn) d.push('CONTROL: a record of another camera was applied — the device check cannot fail'); else d.length=dn; }
  /* 0b: why a camera did not start */
  const ek=(name,message='')=>CL.camErrKind({ name, message });
  n++; eq('camera error kinds', [ek('NotReadableError'), ek('AbortError','Timeout starting video source'), ek('TimeoutError'), ek('TrackStartError'),
    ek('NotFoundError','Requested device not found'), ek('DevicesNotFoundError'), ek('OverconstrainedError'), ek('NotAllowedError'), ek('PermissionDeniedError'),
    ek('SecurityError'), ek('TypeError'), ek('Error','Could not start video source'), CL.camErrKind(null)],
    ['busy','busy','busy','busy','notfound','notfound','notfound','denied','denied','denied','other','busy','other']);
  return { cases:n, total:d.length, differences:d };
}
/* SND-F1: the Night forest IR of the pure core — the same twice and pinned per rate (44.1 / 48 kHz), its length, its envelope sample by
   sample against an independent writing of the recipe, the spec's normalisation arithmetic. CONTROLS: exponent 2.5 and another seed differ. */
const FOREST_HASH={ 44100:{ 3.4:'e3971e11', 1.7:'5f0c78e3', 0.85:'c28f730d' }, 48000:{ 3.4:'68fc1b7c', 1.7:'64c9afb0', 0.85:'19381a1c' } };   // SND-F1b: per room length
function forestCore(){
  const d=[], eq=(name,got,want)=>{ if(JSON.stringify(got)!==JSON.stringify(want)) d.push(`${name}: ${JSON.stringify(got)} vs ${JSON.stringify(want)}`); }; let n=0;
  const recipe=(rate,pow,seeds,sec=3.4)=>{ const len=Math.round(rate*sec); return seeds.map(sd=>{ const r=DSP.seeded(sd), a=new Float32Array(len); for(let i=0;i<len;i++) a[i]=(r()*2-1)*Math.pow(1-i/len,pow); return a; }); };
  for(const rate of [44100,48000]){
    const a=DSP.forestIR(rate), b=DSP.forestIR(rate);
    n++; eq(`${rate}: generated twice`, DSP.f32Hash(a), DSP.f32Hash(b));
    n++; eq(`${rate}: pinned hash`, DSP.f32Hash(a), FOREST_HASH[rate][3.4]);
    n++; eq(`${rate}: stereo, 3.4 s`, [a.length, a[0].length, a[1].length], [2, Math.round(rate*3.4), Math.round(rate*3.4)]);
    n++; eq(`${rate}: envelope (1 − i/len)^2.6 sample by sample`, DSP.f32Hash(recipe(rate,2.6,DSP.FOREST.seeds)), DSP.f32Hash(a));
    n++; eq(`${rate}: channels independent`, DSP.f32Hash([a[0]])!==DSP.f32Hash([a[1]]), true);
    n++; if(DSP.f32Hash(recipe(rate,2.5,DSP.FOREST.seeds))===DSP.f32Hash(a)) d.push(`CONTROL ${rate}: exponent 2.5 gave the same IR — the envelope check cannot fail`);
    n++; if(DSP.f32Hash(recipe(rate,2.6,DSP.FOREST.seeds.map(x=>x+1)))===DSP.f32Hash(a)) d.push(`CONTROL ${rate}: another seed gave the same IR — the hash cannot fail`);
    for(const sec of DSP.FOREST.rooms){ const r=DSP.forestIR(rate,sec);   // SND-F1b: every room length — pinned, its own envelope (not a cut tail)
      n++; eq(`${rate}: ${sec}-s room pinned hash`, DSP.f32Hash(r), FOREST_HASH[rate][sec]);
      n++; eq(`${rate}: ${sec}-s room envelope over its own length`, DSP.f32Hash(recipe(rate,2.6,DSP.FOREST.seeds,sec)), DSP.f32Hash(r)); }
    n++; { const L=DSP.forestIR(rate,3.4), S=DSP.forestIR(rate,0.85); if(DSP.f32Hash([S[0]])===DSP.f32Hash([L[0].subarray(0,S[0].length)])) d.push(`CONTROL ${rate}: the Short room equals a cut of the Long one — it must be recomputed`); }
  }
  n++; eq('room snapping', [DSP.forestRoom(0.5), DSP.forestRoom(1.3), DSP.forestRoom(2.6), DSP.forestRoom(9)], [0.85, 1.7, 3.4, 3.4]);
  const k=[new Float32Array(1000).fill(0.5), new Float32Array(1000).fill(0.5)];
  n++; eq('normalisation at 44.1 kHz (power 0.5 → 0.00125 / 0.5)', +DSP.irNormScale(k,44100).toPrecision(12), +(0.00125/0.5).toPrecision(12));
  n++; eq('normalisation at 48 kHz (× 44100 / 48000)', +DSP.irNormScale(k,48000).toPrecision(12), +(0.00125/0.5*44100/48000).toPrecision(12));
  n++; eq('compressor curve below / in / above the knee', [DSP.compCurveDb(-40,-12,3,6), DSP.compCurveDb(-12,-12,3,6), DSP.compCurveDb(0,-12,3,6)], [-40, -12.5, -8]);
  return { cases:n, total:d.length, differences:d };
}
/* NIGHT-1: the headroom page's sums (tools/probes/night/headroom-calc.js). CONTROLS: a device with less room must end lower; a moved envelope must move the tail. */
async function headroomCalc(){
  const C=await import(new URL('./probes/night/headroom-calc.js', import.meta.url).href), d=[]; let n=0;
  const near=(what,a,b,tol=1e-9)=>{ n++; if(!(Math.abs(a-b)<=tol)) d.push(`${what}: ${a}, expected ${b}`); };
  const search=(room,depth)=>{ const t=[]; let f; while((f=C.nextBallast(t,depth))!=null) t.push({ f, ok:f<=room }); return { tries:t.length, ...C.freeRange(t) }; };
  { const s=search(0.6,3); near('free share, 3 tries (low)',s.lo,0.5); near('free share, 3 tries (high)',s.hi,0.75); near('tries',s.tries,3); }
  { const s=search(0.6,4); near('free share, 4 tries (low)',s.lo,0.5); near('free share, 4 tries (high)',s.hi,0.625); }
  { const t=[{ f:0, ok:false }]; n++; if(C.nextBallast(t)!==null) d.push('a device that drops out with no ballast must end the search'); near('no room: low stays empty',C.freeRange(t).lo===null?0:1,0); }
  near('budget of a quantum at 48 kHz, µs',C.quantumUs(48000),2666.6666666666665,1e-6); near('render time to work per quantum',C.usPerQuantum(1000,1,48000),2666.6666666666665,1e-6); near('a real-time render is 100 %',C.loadPct(C.quantumUs(44100),44100),100,1e-9);
  { const x=new Float32Array(48000); for(let i=0;i<48000;i++) x[i]=Math.pow(10,-(i/48000)*100/20); const T=C.tailTimes(C.envelope(x,48000),0.05); near('a fall of 100 dB/s reaches −60 dBFS at 0.6 s',T[-60],0.6,0.051); near('and −90 at 0.9 s',T[-90],0.9,0.051); n++; if(C.tailTimes(C.envelope(x.map(v=>v*0.1),48000),0.05)[-60]>=T[-60]) d.push('CONTROL: a tail 20 dB quieter did not end sooner'); }
  { const rec={ engine:'modal', recipe:{ dk:0, att:0.002, vb:0, modes:[{ r:1, g:1, d:6.907755 },{ r:2, g:0.01, d:6.907755 }] } }, L=C.partials(rec,220,1,1,-60); near('a loud partial (T60 6.91 s): heard 60 dB down, 6.91 s',L[0].audible,6.91,0.01); near('its stop at its own −70 dB',L[0].stop,8.08,0.01); near('a partial 40 dB down: heard for the last 20 dB, 2.3 s',L[1].audible,2.3,0.01); n++; if(C.partialSeconds(L).wasted<=0) d.push('CONTROL: a partial stopping after it fades shows no waste'); }
  { const p=C.prerender(10,48000,20,3); near('one 10-s note in float',p.noteMbFloat,1.83,0.01); near('the set, 16 bit',p.totalMb16,55,1); }
  { const a=new Float32Array([1,1,1,1]), b=new Float32Array([1,1,1,0.9]); n++; if(!(C.residualDb(a,b)<-20 && C.residualDb(a,a)===-Infinity)) d.push('the residual misreads'); }
  n++; if(C.report({},{}).format!==C.FORMAT) d.push('the report lost its format');
  return { cases:n, total:d.length, differences:d };
}
/* CORE-1 CP1: the guided measuring page's sums (tools/probes/core/handstats-calc.js) on known series. CONTROLS: a moved median sample and a moving hand must show. */
async function handStatsCalc(){
  const C=await import(new URL('./probes/core/handstats-calc.js', import.meta.url).href);
  const d=[]; let n=0; const near=(what,a,b,tol=1e-9)=>{ n++; if(!(Math.abs(a-b)<=tol)) d.push(`${what}: ${a}, expected ${b}`); };
  const hand=(size,wx=0.5)=>({ size, wx, wy:0.5, pinch:1, out:false });
  const still=(z,fps=30,sec=5)=>Array.from({ length:fps*sec+1 },(_,i)=>({ t:i*1000/fps, hand:hand(z+(i%2 ? 0.002 : -0.002)) }));
  near('median of an even list', C.median([4,1,3,2]), 2.5);
  near('robust sigma ignores an outlier', C.robustSigma([1,2,3,4,100]), 1.4826);
  const a=C.analyse(still(0.2));
  near('frame rate', a.fps, 30, 0.05); near('size', a.size, 0.198, 1e-9); near('spread of a still hand', a.spreadP95, 0.02, 0.001); near('still at 4%', a.still['0.04'], 1); near('largest gap', a.gapMs, 33, 1);
  { const s=still(0.2); for(let i=60;i<72;i++) s[i].hand=null; const g=C.analyse(s); near('a 400 ms gap is seen', g.gapMs, 433, 1); near('seen frames', g.seen, s.length-12); }
  { const ts=[], xs=[]; for(let i=0;i<=6;i++){ ts.push(i*1000/6); xs.push(i ? 1 : 0); }
    near('the time filter at 6 fps, 1 s', C.tauSeries(ts,xs).at(-1), 1-Math.exp(-1/C.TAU_S), 1e-9); near('the per-frame filter at 6 fps, 1 s', C.emaSeries(xs).at(-1), 1-0.85**6, 1e-9);
    const t30=[], x30=[]; for(let i=0;i<=30;i++){ t30.push(i*1000/30); x30.push(i ? 1 : 0); } near('the filters agree at 30 fps', C.tauSeries(t30,x30).at(-1), C.emaSeries(x30).at(-1), 0.002); }
  { const lm=s=>{ const p=Array.from({ length:21 },()=>({ x:0.5, y:0.5 })); p[9]={ x:0.5, y:0.5-s }; return p; }, big=lm(0.3); big[17]={ x:1.2, y:0.5 };
    const h=C.handOf([lm(0.1),big]); near('the largest hand is taken', h.size, 0.3); n++; if(!h.out) d.push('a palm landmark outside the frame was not seen'); n++; if(C.handOf([])!==null) d.push('no hand must give null'); }
  { const r=C.report({ near:still(0.2), far:still(0.125), pinch:still(0.15), open:still(0.16), move:still(0.16) }, { w:640 });
    near('span', r.derived.span, 0.075, 0.003); near('ratio', r.derived.ratio, 0.625, 0.02); near('gain', r.derived.gain, 2.53, 0.1); near('pinch shift', r.derived.pinchShift, -0.0625, 0.02);
    n++; if(r.format!==C.FORMAT || JSON.parse(JSON.stringify(r)).steps.near.n!==151) d.push('the report does not survive the text round trip'); }
  n++; if(C.median([1,2,3])===C.median([1,9,3])) d.push('CONTROL: a moved median sample left the median unchanged');
  { const mv=Array.from({ length:151 },(_,i)=>({ t:i*1000/30, hand:hand(0.2-0.03*i/30) })); n++; if(C.analyse(mv).still['0.04']!==0) d.push('CONTROL: a moving hand still reads as still at 4%'); }
  return { cases:n, total:d.length, differences:d };
}
/* CORE-1 CP2: scripted hands for CAL3. A vertical open hand centred so every landmark is in the frame; seeded jitter at the measured noise. */
function calScript(){
  const seeded=seed=>{ let s=seed>>>0; return ()=>(s=Math.imul(s,1664525)+1013904223>>>0)/4294967296; };
  const gauss=rnd=>Math.sqrt(-2*Math.log(rnd()||1e-9))*Math.cos(2*Math.PI*rnd());
  const hand=(size,{ cx=0.5, cy=null }={})=>{ const c=cy??0.5+0.475*size, lm=Array.from({ length:21 },()=>({ x:cx, y:c }));
    lm[0]={ x:cx, y:c+size/2 }; lm[9]={ x:cx, y:c-size/2 }; for(const i of [4,8,12,16,20]) lm[i]={ x:cx, y:c-size/2-0.95*size }; return lm; };
  /* the measured gaps: desktop about 16 fps with 117 ms the largest, Poco about 7 fps with 392 ms the largest */
  const GAPS={ desktop:[62,58,65,117,60,63,59,61], poco:[120,130,392,110,140,125,265,130,120,135,150,110] };
  const clock=function*(gaps,from=0){ let t=from, i=0; for(;;){ yield t; t+=gaps[i++%gaps.length]; } };
  /* drive a run until it leaves its active phases or the time ends; each frame's hands come from at(t, i) */
  const drive=(run,gaps,at,until=20000)=>{ const c=clock(gaps); let i=0, s=run.state(0), t=0; for(;;){ t=c.next().value; if(t>until) break; const f=at(t,i++); s=run.frame({ t, ...f }); if(s.phase!=='waitHand'&&s.phase!=='holdNear') break; } return { ...s, t }; };
  return { seeded, gauss, hand, GAPS, drive };
}
async function handCalCore(){
  const H=await import(new URL('../core/pure/handcal.js', import.meta.url).href), S=calScript();
  const d=[]; let n=0; const ok=(what,c)=>{ n++; if(!c) d.push(what); };
  const near=(what,a,b,tol=1e-9)=>{ n++; if(!(Math.abs(a-b)<=tol)) d.push(`${what}: ${a}, expected ${b}`); };
  const clamp01=v=>Math.max(0,Math.min(1,v));
  /* CAL1 laws */
  const NOISE=0.0065, r0=1-H.calEndPull(NOISE);
  ok('the near point is exactly 0', Object.is(H.calDepth(r0,NOISE),0)); ok('the player\'s near size is exactly 0', Object.is(H.calDepth(1,NOISE),0)); ok('closer than near clamps to 0', H.calDepth(1.4,NOISE)===0);
  for(const s of [0.7,1,2]){ ok(`far end exactly 1 at ${s}x`, H.calDepth(H.calFarRatio(s),NOISE,s)===1); ok(`past the far end clamps at ${s}x`, H.calDepth(H.calFarRatio(s)*0.5,NOISE,s)===1); }
  near('far ratio 0.7x', H.calFarRatio(0.7), 0.3364, 1e-4); near('far ratio 1x', H.calFarRatio(1), 0.42, 1e-12); near('far ratio 2x', H.calFarRatio(2), 0.5915, 1e-4);
  near('far distance 0.7x', 1/H.calFarRatio(0.7), 2.973, 1e-3); near('far distance 2x', 1/H.calFarRatio(2), 1.690, 1e-3);
  { const f=(hs,N)=>H.calDepth(hs/N,NOISE); near('the ratio ignores hand size and camera', f(0.2,0.4), f(0.1,0.2), 1e-15); near('...at another scale', f(0.2,0.4), f(0.3,0.6), 1e-12); }
  { let m=true, last=-1; for(let r=1.05;r>=0.2;r-=0.01){ const v=H.calDepth(r,NOISE); if(v<last) m=false; last=v; } ok('monotonic over a sweep', m); }
  ok('the band has its floor', H.calBand(0)===H.CAL.band); near('the band follows the noise', H.calBand(0.0065), 0.0195, 1e-12); ok('the band has its cap', H.calBand(1)===H.CAL.bandMax); near('the end pull has its floor', H.calEndPull(0), 1.25*H.CAL.band, 1e-12); near('the end pull is capped', H.calEndPull(1), Math.max(H.CAL.marginMax,1.25*H.CAL.bandMax), 1e-12);
  { let reach=true; for(let z=0;z<=0.05;z+=0.0005) if(H.calEndPull(z)<H.calBand(z)) reach=false; ok('the end pull always covers the band, so the near end stays reachable', reach); }
  { /* both ends reached through the hold band */
    const st={}; let v=0; for(let r=1;r>=0.2;r-=0.005) v=H.calDepth(H.calHold(st,r),NOISE); ok('the far end is reached through the band', v===1);
    for(let r=0.2;r<=1.0001;r+=0.005) v=H.calDepth(H.calHold(st,r),NOISE); ok('the near end is reached through the band', v===0); }
  { /* a still hand, jittered at the largest filtered sigma: the held ratio stays put in mid-range */
    const rnd=S.seeded(7), st={}; let moved=0; H.calHold(st,0.7); const held=st.r; for(let i=0;i<3000;i++){ const r=H.calHold(st,0.7+0.002*S.gauss(rnd)); if(r!==held) moved++; } ok('the band holds a still hand', moved===0);
    const raw={}; let rawMoved=0; H.calHold(raw,0.7,0); const h0=raw.r; const rnd2=S.seeded(7); for(let i=0;i<300;i++){ if(H.calHold(raw,0.7+0.002*S.gauss(rnd2),0)!==h0) rawMoved++; } ok('CONTROL: no band must move', rawMoved>100); }
  ok('near0', H.calDirValue(0.25,'near0',true)===0.25); ok('near100', H.calDirValue(0.25,'near100',false)===0.75); ok('no dir follows inv', H.calDirValue(0.25,undefined,true)===0.75 && H.calDirValue(0.25,undefined,false)===0.25);
  { const rec=H.calEmpty('t'); rec.global.fx=1.4; rec.global.depth=0.7; rec.controls['a|b:c']={ sens:2 }; rec.controls['a|d:e']={ dir:'near0' };
    ok('an override replaces the global', H.calSensOf(rec,'fx','a|b:c')===2); ok('no override: global', H.calSensOf(rec,'fx','a|d:e')===1.4); ok('depth has its own global', H.calSensOf(rec,'depth','x|y:z')===0.7); rec.controls['a|l:o']={ sens:0.5 }; ok('a low override stays on the effects hand', H.calSensOf(rec,'fx','a|l:o')===0.5); ok('...and lifts to 0.7 on depth', H.calSensOf(rec,'depth','a|l:o')===H.CAL.depthMin); const g=H.calEmpty('t'); g.global.fx=0.5; ok('the effects slider keeps 0.5x', H.calClean(g,'t').status==='ok' && H.calClean(g,'t').rec.global.fx===0.5); }
  { let same=true; const grid=[0,1e-12,0.1,0.25,0.5,0.75,0.999,1]; for(const base of grid) for(const dd of [-1.5,-0.3,-1e-9,-0,0,1e-9,0.3,1.5]) for(const inv of [false,true]) if(!Object.is(H.calFx(base,dd,inv,1),clamp01(base+(inv?-dd:dd)))) same=false;
    ok('sens 1 is bit-identical to today\'s expression', same);
    let differs=false; for(const base of grid) for(const dd of [-0.3,0.3]) if(!Object.is(H.calFx(base,dd,false,1.0000001),clamp01(base+dd))) differs=true; ok('CONTROL: sens 1.0000001 must differ', differs); }
  near('sens scales the travel', H.calFx(0.1,0.2,false,2), 0.5, 1e-12); near('sens 0.5', H.calFx(0.1,0.2,false,0.5), 0.2, 1e-12);
  { /* the time filter: same time constant at any rate; equals today's EMA at 30 fps */
    const step=fps=>{ const st={}; H.calFilter(st,0,0); let t=0, y=0; while(t<1000-1e-9){ t+=1000/fps; y=H.calFilter(st,1,t); } return y; };
    const want=1-Math.exp(-1/H.CAL.tauS); near('time filter at 6.7 fps', step(6.7), 1-Math.exp(-(Math.ceil(6.7)/6.7)/H.CAL.tauS), 1e-9); near('time filter at 60 fps', step(60), want, 1e-9);
    let e=0; for(let i=0;i<30;i++) e+=0.15*(1-e); near('equals today\'s EMA at 30 fps', step(30), e, 0.002);
    let e7=0; for(let i=0;i<7;i++) e7+=0.15*(1-e7); ok('CONTROL: a per-frame filter fails at 6.7 fps', Math.abs(e7-step(6.7))>0.3);
    const st={}; H.calFilter(st,0,0); near('a 392 ms gap is not slowed', H.calFilter(st,1,392), 1-Math.exp(-0.392/H.CAL.tauS), 1e-12); }
  ok('CONTROL: dividing 1-r breaks at 0.5x', 1-(1-H.CAL.farRatio)/0.5<0);
  { /* how often a still hand would write a point, at the worst noise measured: a rate over fixed seeds, since one seed is a lottery. The value moved 0.01 (REC_FINE_EPS) from where it stood, as a 2 s mean */
    const SIGMA=0.0065, rate=(fps,sens,band)=>{ let over=0; const N=400; for(let k=0;k<N;k++){ const rnd=S.seeded(1000+k*7), st={}, ms=1000/fps, win=Math.round(2*fps), H0=[]; let start=null, t=0, worst=0;
        for(let i=0;i<60*fps;i++){ t+=ms; const r=H.calHold(st,H.calFilter(st,0.8+SIGMA*S.gauss(rnd),t),band); if(i*ms<2000) continue; const v=H.calDepth(r,SIGMA,sens); if(start==null) start=v; H0.push(v); if(H0.length>win) H0.shift(); worst=Math.max(worst,Math.abs(H0.reduce((a,b)=>a+b,0)/H0.length-start)); }
        if(worst>0.01) over++; } return over/N; }, B=H.calBand(SIGMA);
    const r30=rate(30,1,B), r71=rate(7,1,B), r72=rate(7,2,B), c=rate(7,2,0.009);
    ok(`a still hand at 30 fps, 1x, writes in under 1% of minutes (${r30})`, r30<0.01); ok(`at 7 fps, 1x, under 2.5% (${r71})`, r71<0.025); ok(`at 7 fps, 2x, under 5% (${r72})`, r72<0.05); ok(`CONTROL: the narrow band must write far more often (${c})`, c>0.3); }
  /* CAL2 record */
  const mem=()=>{ const m=new Map(); return { getItem:k=>m.has(k)?m.get(k):null, setItem:(k,v)=>m.set(k,v), removeItem:k=>m.delete(k), m }; };
  const blocked={ getItem(){ throw new Error('blocked'); }, setItem(){ throw new Error('blocked'); }, removeItem(){ throw new Error('blocked'); } };
  const CAM=H.calCameraKey('Some Camera','user');
  const full=()=>{ const r=H.calEmpty('one'); r.global={ depth:0.7, fx:1.4 }; r.controls['role:ld|fdepth:depth']={ dir:'near0', sens:2 }; r.cameras[CAM]={ near:0.334, noise:0.0065, at:1793000000000 }; return r; };
  { const r=full(), b=H.calParse(H.calText(r),'one'); ok('text round trip', b.status==='ok' && JSON.stringify(b.rec)===JSON.stringify(r)); }
  ok('camera key is a hash, never the name', /^[0-9a-f]{8}$/.test(CAM) && !H.calText(full()).includes('Some Camera'));
  ok('no label falls back to the facing', H.calCameraKey('','user')!==H.calCameraKey('','environment'));
  { const st=mem(), a=full(), b=H.calEmpty('two'); b.global.fx=0.5; H.calSave(st,a); H.calSave(st,b);
    ok('two scopes don\'t collide', H.calLoad(st,'one').rec.global.fx===1.4 && H.calLoad(st,'two').rec.global.fx===0.5);
    ok('CONTROL: a shared key would collide', H.calStoreKey('one')!==H.calStoreKey('two'));
    H.calWipe(st,'one'); ok('a wipe removes only its scope', H.calLoad(st,'one').status==='empty' && H.calLoad(st,'two').status==='ok'); }
  { const l=H.calLoad(blocked,'one'); ok('a blocked store reads as empty', l.status==='blocked' && !Object.keys(l.rec.cameras).length); ok('a blocked save returns false', H.calSave(blocked,full())===false); ok('a blocked wipe returns false', H.calWipe(blocked,'one')===false); }
  { const r=full(); let g=H.calReset(r,{ control:'role:ld|fdepth:depth' }); ok('control reset', !g.controls['role:ld|fdepth:depth'] && g.cameras[CAM] && !!r.controls['role:ld|fdepth:depth']);
    g=H.calReset(r,{ camera:CAM }); ok('camera reset', !g.cameras[CAM] && g.global.fx===1.4); g=H.calReset(r,{ all:true }); ok('full reset', JSON.stringify(g)===JSON.stringify(H.calEmpty('one'))); }
  { const st=mem(), newer=JSON.stringify({ ...full(), version:9 }); st.setItem(H.calStoreKey('one'),newer);
    ok('a newer version reads as uncalibrated', H.calLoad(st,'one').status==='newer' && !Object.keys(H.calLoad(st,'one').rec.cameras).length);
    ok('a newer version is not overwritten', H.calSave(st,full())===false && st.getItem(H.calStoreKey('one'))===newer);
    H.calWipe(st,'one'); ok('an explicit wipe frees it', H.calSave(st,full())===true); }
  { const keepV=FMT.FORMAT_VERSION.handcal, keepM=FMT.MIGRATIONS.handcal, v1=full();
    try{ FMT.FORMAT_VERSION.handcal=2; FMT.MIGRATIONS.handcal=[r=>({ ...r, global:{ ...r.global, fx:1.9 } })];
      const u=H.calClean(v1,'one'); ok('a v1 to v2 step runs', u.status==='ok' && u.rec.global.fx===1.9 && u.rec.version===2 && v1.global.fx===1.4);
      FMT.MIGRATIONS.handcal=[]; ok('CONTROL: without the step a v1 record is refused', H.calClean(v1,'one').status==='damaged');
    } finally { FMT.FORMAT_VERSION.handcal=keepV; if(keepM===undefined) delete FMT.MIGRATIONS.handcal; else FMT.MIGRATIONS.handcal=keepM; } }
  /* damage drops only the damaged part; CONTROLS: each plant must be refused */
  const damage=[
    ['a planted thumb on a camera', r=>{ r.cameras[CAM].thumb='data:image/png;base64,AAAA'; }, 'cameras.'+CAM],
    ['a planted far on a camera', r=>{ r.cameras[CAM].far=0.2; }, 'cameras.'+CAM],
    ['a camera name as the key', r=>{ r.cameras['Some Camera']={ near:0.3, noise:0, at:0 }; }, 'cameras.Some Camera'],
    ['near as text', r=>{ r.cameras[CAM].near='0.3'; }, 'cameras.'+CAM], ['near of zero', r=>{ r.cameras[CAM].near=0; }, 'cameras.'+CAM],
    ['a sens above 2', r=>{ r.global.fx=3; }, 'global.fx'], ['a sens below 0.5', r=>{ r.global.fx=0.1; }, 'global.fx'], ['a depth slider below 0.7', r=>{ r.global.depth=0.6; }, 'global.depth'], ['an unknown global', r=>{ r.global.other=1; }, 'global.other'],
    ['a bad direction', r=>{ r.controls['role:ld|fdepth:depth'].dir='up'; }, 'controls.role:ld|fdepth:depth'], ['a text on a control', r=>{ r.controls['role:ld|fdepth:depth'].note='x'; }, 'controls.role:ld|fdepth:depth'],
    ['a planted top-level field', r=>{ r.picture='x'; }, 'picture'],
  ];
  for(const [what,plant,path] of damage){ const r=full(); plant(r); const c=H.calClean(r,'one'); ok('refused: '+what, c.status==='partial' && c.dropped.includes(path) && !H.calText(c.rec).includes('data:image') && !('picture' in c.rec)); }
  { const r=full(); r.cameras[CAM].thumb='x'; r.global.fx=1.2; const c=H.calClean(r,'one'); ok('other parts survive damage', c.rec.global.fx===1.2 && c.rec.global.depth===0.7); }
  for(const [what,text] of [['not JSON','{oops'],['another format',JSON.stringify({ format:'handsong/tuning', version:1 })],['another scope',H.calText({ ...full(), scope:'two' })],['no version',JSON.stringify({ format:'handsong/handcal' })]])
    ok('damaged: '+what, H.calParse(text,'one').status==='damaged');
  { let threw=false; try{ H.calStoreKey('Bad Scope'); }catch(e){ threw=true; } ok('a bad scope is refused', threw); }
  /* CAL3 routine */
  const NEAR=0.334, still=(seed,size=NEAR,sig=0.0065)=>{ const rnd=S.seeded(seed); return ()=>({ hands:[S.hand(size*(1+sig*S.gauss(rnd)))] }); };
  const run=(opts={})=>H.createCalRun({ t:0, ...opts });
  for(const [name,gaps] of Object.entries(S.GAPS)){ const r=run(), s=S.drive(r,gaps,still(11));
    ok(`${name}: reaches review`, s.phase==='review'); near(`${name}: the near size`, s.result&&s.result.near, NEAR, 0.006); ok(`${name}: noise is small`, s.result&&s.result.noise<0.02);
    ok(`${name}: about 2 s`, s.t>=2000 && s.t<=2000+Math.max(...gaps)*2); near(`${name}: progress is whole`, s.progress, 1); const a=r.accept(); ok(`${name}: accept returns the result`, a&&a.near===s.result.near && r.state(s.t).phase==='saved'); }
  { const ends=[], sizes=[]; for(const fps of [5,7,16,30]){ const s=S.drive(run(),[1000/fps],still(23)); ends.push({ fps, t:s.t, ok:s.phase==='review' }); sizes.push(s.result&&s.result.near); }
    for(const e of ends){ ok(`${e.fps} fps reaches review`, e.ok); ok(`${e.fps} fps finishes on time (${e.t})`, e.t>=2000 && e.t<=2000+1000/e.fps+1e-6); } for(const z of sizes) near('the rate doesn\'t move the size', z, NEAR, 0.006); }
  { const rnd=S.seeded(5), r=run(), series=[]; const s=S.drive(r,S.GAPS.poco,(t,i)=>{ const z=i%7===3 ? NEAR*1.3 : NEAR*(1+0.0065*S.gauss(rnd)); series.push(z); return { hands:[S.hand(z)] }; });   // one sample in 7, about 15%
    ok('spikes: reaches review', s.phase==='review'); near('spikes: the median holds', s.result&&s.result.near, NEAR, 0.006);
    const mean=series.reduce((a,b)=>a+b,0)/series.length; ok('CONTROL: a mean must miss the tolerance', Math.abs(mean-NEAR)>0.006); }
  { const moving=(t)=>({ hands:[S.hand(NEAR*(1-0.135*t/1000),{ cy:0.66 })] });
    const s=S.drive(run(),S.GAPS.desktop,t=>moving(t%4000)); ok('a slowly moving hand is refused', s.phase==='failed' && s.reason==='not-still');
    const c=S.drive(run({ C:{ ...H.CAL, stillSize:Infinity, stillWrist:Infinity } }),S.GAPS.desktop,moving); ok('CONTROL: stillness off accepts a moving hand', c.phase==='review'); }
  { /* wrist waving sideways */ const s=S.drive(run(),S.GAPS.desktop,t=>({ hands:[S.hand(NEAR,{ cx:0.5+0.15*Math.sin(t/300) })] })); ok('a waving hand is refused', s.reason==='not-still'); }
  { /* a fingertip out while the palm is inside */ const out=()=>({ hands:[S.hand(0.33,{ cy:0.45 })] });
    ok('(the script: palm inside, fingertip outside)', S.hand(0.33,{ cy:0.45 })[12].y<0 && [0,5,9,13,17].every(i=>S.hand(0.33,{ cy:0.45 })[i].y>=0));
    const r=run(); r.frame({ t:0, ...out() }); const a=r.frame({ t:100, ...out() }); ok('a fingertip out asks to move back', a.advice==='back' && a.progress===0);
    const s=S.drive(run(),S.GAPS.desktop,out); ok('out of frame fails at the timeout', s.phase==='failed' && s.reason==='out-of-frame' && s.t>=H.CAL.holdLimitMs);
    const c=S.drive(run({ C:{ ...H.CAL, frameLm:[0,5,9,13,17] } }),S.GAPS.desktop,out); ok('CONTROL: a palm-only check misses the fingertip', c.phase==='review');
    const back=(t,i)=> t<1500 ? out() : { hands:[S.hand(NEAR)] }, m=S.drive(run(),S.GAPS.desktop,back); ok('moving back restarts and finishes', m.phase==='review' && m.t>=3500); }
  { const s=S.drive(run(),S.GAPS.desktop,still(3,0.2)); ok('too small a near fails', s.phase==='failed' && s.reason==='too-far');
    const r=run(); let last; for(let t=0;t<=2500;t+=60) last=r.frame({ t, hands:[S.hand(0.2)] }); ok('too small asks to come closer', last.advice==='closer'); }
  { /* CORE-6 farHold (opt-in): a far steady hand is accepted down to sizeMin/rFarMax, below that too-far; a shaking one stays refused; the 1x far end stays at sizeMin */
    const lim=H.CAL.sizeMin/H.CAL.rFarMax, a=S.drive(run({ farHold:true }),S.GAPS.desktop,still(3,0.2));
    ok('farHold: a near of 0.2 is accepted', a.phase==='review'); near('farHold: its near size', a.result&&a.result.near, 0.2, 0.004);
    ok('farHold: just above the floor is accepted (Poco gaps)', S.drive(run({ farHold:true }),S.GAPS.poco,still(5,lim*1.15)).phase==='review');
    { const c=S.drive(run({ farHold:true }),S.GAPS.desktop,still(3,lim*0.85)); ok('farHold: below the floor fails as too far', c.phase==='failed' && c.reason==='too-far'); }
    { const e=S.drive(run({ farHold:true }),S.GAPS.desktop,still(7,0.1,0.04)); ok('farHold: a shaking far hand is refused', e.phase==='failed' && e.reason==='not-still'); }
    ok('the far base is 0.42 from near 0.143 up', H.calFarBase(0.25)===H.CAL.farRatio && H.calFarBase(H.CAL.sizeMin/H.CAL.farRatio+1e-9)===H.CAL.farRatio);
    for(const nr of [lim,0.1,0.12]) near(`farHold: the 1x far end sits at sizeMin (near ${nr})`, nr*H.calFarRatio(1,H.calFarBase(nr)), H.CAL.sizeMin, 1e-12);
    { let same=true; for(const nr of [0.143,0.25,0.334,0.44]) for(const s of [0.7,1,2]) for(let r=1.05;r>=0.2;r-=0.01) if(!Object.is(H.calDepth(r,NOISE,s,H.calFarBase(nr)),H.calDepth(r,NOISE,s))) same=false;
      ok('every near from 0.143 up keeps the CORE-1 law bit for bit', same); }
    { let reach=true; const b=H.calFarBase(lim); for(const s of [0.7,1,2]) for(const z of [0,0.0065,0.03]) if(!(H.calDepth(H.calFarRatio(s,b),z,s,b)===1 && H.calDepth(1,z,s,b)===0 && 1-H.calEndPull(z)>H.calFarRatio(s,b))) reach=false;
      ok('farHold: at the floor both ends stay reachable', reach); }
    ok('CONTROL: a near below the floor would leave no travel at 2x', 1-H.calEndPull(0.03)<=H.calFarRatio(2,H.calFarBase(lim*0.7))); }
  { const s=S.drive(run(),[100],()=>({ hands:[] })); ok('nobody there: no-hand', s.phase==='failed' && s.reason==='no-hand' && s.t>=H.CAL.waitMs); }
  { const s=S.drive(run(),[100],(t)=>({ hands:t<500 ? [S.hand(NEAR)] : [] })); ok('a hand gone: hand-lost', s.phase==='failed' && s.reason==='hand-lost'); }
  { const s=S.drive(run(),[600],still(9)); ok('2 samples per 1.2 s: low-rate', s.phase==='failed' && s.reason==='low-rate' && s.t>=H.CAL.holdMaxMs && s.t<=H.CAL.holdMaxMs+600); }
  { const s=S.drive(run(),[60],(t)=>({ hands:(t>=600&&t<1300) ? [] : [S.hand(NEAR)] })); ok('a 700 ms blink is tolerated', s.phase==='review' && s.t<2200); }
  { const seq=(C)=>S.drive(run({ C }),[60],(t)=>({ hands:(t>=600&&t<1100) ? [] : [S.hand(NEAR)] })); ok('a 500 ms gap passes at 800 ms', seq(H.CAL).t<2200); ok('CONTROL: a 500 ms gap restarts under 400 ms', seq({ ...H.CAL, blinkMs:400 }).t>=3000); }
  { const big=S.hand(0.45,{ cx:0.8 }); const s=S.drive(run(),S.GAPS.desktop,(t)=>({ hands:t<300 ? [S.hand(NEAR,{ cx:0.2 })] : [big,S.hand(NEAR,{ cx:0.2 })] })); near('the locked hand is followed', s.result&&s.result.near, NEAR, 1e-6);
    const two=S.drive(run(),S.GAPS.desktop,()=>({ hands:[S.hand(0.3,{ cx:0.2 }),S.hand(NEAR,{ cx:0.8 })] })); near('two hands: the largest', two.result&&two.result.near, NEAR, 1e-6);
    let flip=0; const lab=S.drive(run({ hand:'Left' }),S.GAPS.desktop,()=>({ hands:[S.hand(0.3,{ cx:0.2 }),S.hand(NEAR,{ cx:0.8 })], labels:flip++%2 ? ['Right','Left'] : ['Left','Right'] })); near('a label flip keeps the hand named at the lock', lab.result&&lab.result.near, 0.3, 1e-6); }
  { const mark=lm=>{ lm.synthetic=true; return lm; };
    const a=S.drive(run(),[60],()=>({ hands:[mark(S.hand(NEAR))] })); ok('a marked hand fails at once', a.reason==='synthetic' && a.t===0);
    const b=S.drive(run(),[60],(t)=>({ hands:t>=900 ? [S.hand(NEAR),mark(S.hand(0.3,{ cx:0.2 }))] : [S.hand(NEAR)] })); ok('a marked hand mid-run fails it', b.reason==='synthetic' && b.t>=900 && b.t<1000); }
  for(const [what,at] of [['waitHand',0],['holdNear',500],['review',2600]]){ const r=run(), f=still(3); let t=0; while(t<at){ r.frame({ t, ...f() }); t+=60; } r.cancel(); const s=r.state(t); ok(`cancel in ${what}`, s.phase==='cancelled' && s.reason==='cancelled' && s.result===null && r.accept()===null); }
  { const r=run(); r.fail('camera-changed'); ok('the service\'s reasons', r.state(0).reason==='camera-changed'); const q=run(); q.fail('busy'); ok('busy', q.state(0).reason==='busy'); let threw=false; try{ run().fail('nonsense'); }catch(e){ threw=true; } ok('an unknown reason is refused', threw); }
  { const once=()=>JSON.stringify(S.drive(run(),S.GAPS.poco,still(31))); ok('the same script gives the same result', once()===once()); }
  { const r=run(), s=S.drive(r,S.GAPS.desktop,still(3)); r.frame({ t:s.t+60, hands:[] }); ok('review ignores further frames', r.state(s.t).phase==='review'); }
  return { cases:n, total:d.length, differences:d };
}
/* FMT1: the file-format core (envelope versions, migrations) and the permanent-id registry (core/pure/format.js, core/pure/registry.js),
   exactly. CONTROLS: a registry that destroys a built-in, and a version check that lets a newer file through, must be caught. */
async function fmtCore(){
  const d=[]; let n=0; const eq=(what,a,b)=>{ n++; if(JSON.stringify(a)!==JSON.stringify(b)) d.push(`${what}: ${JSON.stringify(a)} ≠ ${JSON.stringify(b)}`); };
  const throwsWith=(f,re)=>{ try{ f(); return 'no refusal'; }catch(e){ return re.test(String(e&&e.message)) ? 'ok' : String(e&&e.message); } };
  const rec=JSON.parse(await readFile(new URL('../core/data/tunings/edo12.json', import.meta.url),'utf8'));
  eq('a v1 tuning passes', throwsWith(()=>FMT.checkTuning(rec,'edo12'),/./), 'no refusal');
  eq('a NEWER version is refused in words', throwsWith(()=>FMT.checkTuning({...rec, version:2},'edo12'),/newer Handsong \(file version 2; this one reads up to 1\)/), 'ok');
  eq('version 0 keeps the old words', throwsWith(()=>FMT.checkTuning({...rec, version:0},'edo12'),/^version must be 1$/), 'ok');
  eq('upgrade of a current record is the same object', FMT.upgrade(rec)===rec, true);
  eq('upgrade of a newer record leaves it', FMT.upgrade({...rec, version:5}).version, 5);
  { const keepV=FMT.FORMAT_VERSION.tuning, keepM=FMT.MIGRATIONS.tuning;   // the migration mechanism, with a test step (restored)
    try{ FMT.FORMAT_VERSION.tuning=2; FMT.MIGRATIONS.tuning=[r=>({ ...r, migrated:true })];
      const u=FMT.upgrade(rec); eq('a v1 → v2 step runs on a copy', [u.version, u.migrated, rec.version, rec.migrated], [2, true, 1, undefined]);
      FMT.MIGRATIONS.tuning=[]; eq('a missing step leaves the record (the validator words it)', FMT.upgrade(rec)===rec, true);
      eq('CONTROL: with v2 current, a v1 file without a step is refused', throwsWith(()=>FMT.checkTuning(rec,'edo12'),/version must be 2/), 'ok');
    } finally { FMT.FORMAT_VERSION.tuning=keepV; FMT.MIGRATIONS.tuning=keepM; } }
  eq('id spaces', ['firefly','solo.supersaw','u.1b4e28ba-2fa1-41d2-883f-0016d3cca427','mypack/warm-pad','Firefly','u.x',''].map(IDR.idSpace),
     ['builtin','builtin','user','pack',null,null,null]);
  { let k=0; const id=IDR.newUserId(()=>Uint8Array.from({length:16},()=>(k+=37)&255)); eq('a generated user id is in the user space', IDR.idSpace(id), 'user'); }
  eq('crypto user ids differ', IDR.newUserId()!==IDR.newUserId(), true);
  /* the ID model as assertions over any registry (run on the real one, then on a defective one that must fail) */
  const suite=R=>{ const f=[]; const ok=(c,w)=>{ if(!c) f.push(w); };
    ok(R.add({id:'firefly', name:'Firefly'},{builtin:true})===null,'add a built-in');
    ok(R.add({id:'warm-pad', name:'Warm pad'},{builtin:true})===null,'add a second built-in');
    ok(R.add({id:'u.1b4e28ba-2fa1-41d2-883f-0016d3cca427', name:'Mine'})===null,'add a user record');
    ok(R.add({id:'firefly'},{builtin:true})!==null,'a duplicate id is refused');
    ok(R.add({id:'u.1b4e28ba-2fa1-41d2-883f-0016d3cca427'},{builtin:true})!==null,'a built-in with a user id is refused');
    ok(R.add({id:'my-own'})!==null,'a user record with a built-in id is refused');
    ok(R.remove('firefly')!==null && R.has('firefly'),'a built-in is never removed');
    ok(R.hide('firefly')===null && R.has('firefly') && R.get('firefly').name==='Firefly' && !R.order().includes('firefly'),'a hidden built-in stays readable');
    ok(R.rename('warm-pad','Pad')===null && R.get('warm-pad').name==='Pad' && R.order()[0]==='warm-pad','rename keeps id and place');
    ok(R.setOrder(['u.1b4e28ba-2fa1-41d2-883f-0016d3cca427','nope'])===null && JSON.stringify(R.order())===JSON.stringify(['u.1b4e28ba-2fa1-41d2-883f-0016d3cca427','warm-pad']),'the order is the person\'s list (unknown ids dropped)');
    ok(R.remove('u.1b4e28ba-2fa1-41d2-883f-0016d3cca427')===null && !R.has('u.1b4e28ba-2fa1-41d2-883f-0016d3cca427'),'a user record can be removed');
    ok(R.show('firefly')===null && R.order().includes('firefly'),'show brings a hidden one back');
    return f; };
  const real=suite(IDR.createRegistry('timbre')); n+=12; for(const w of real) d.push('registry: '+w);
  { const B=IDR.createRegistry('timbre'), base=B.remove.bind(B); B.remove=id=>B.isBuiltin(id) ? (B.hide(id), null) : base(id);   // CONTROL: «removing» a built-in silently (reports done)
    n++; if(!suite(B).length) d.push('CONTROL: a registry that answers «removed» for a built-in passed — the suite cannot fail'); }
  return { cases:n, total:d.length, differences:d };
}
/* GES1: the pure gesture math (core/gestures/features.js), exactly, against the config thresholds. CONTROLS: the hysteresis switched off
   (an empty previous set) must drop a held finger; the HAND1 pinch control (+0.03) must let a value between PINCH_ON and +0.03 in. */
function gesCore(){
  const d=[]; let n=0; const eq=(what,a,b)=>{ n++; if(JSON.stringify(a)!==JSON.stringify(b)) d.push(`${what}: ${JSON.stringify(a)} vs ${JSON.stringify(b)}`); };
  const { PINCH_ON, PINCH_OFF, FINGER_TIPS, ROW_HYST, PAL_HYST_X, PAL_HYST_Y }=CFG;
  /* a hand of 21 points: wrist (0) at the origin, index base (5) at distance 0.1 — the palm size; thumb tip (4) at (0.5, 0.5);
     finger tips placed so that their ratio to the palm size is exactly r[i] */
  const hand=r=>{ const lm=Array.from({length:21},()=>({x:0.9,y:0.9})); lm[0]={x:0,y:0}; lm[5]={x:0.1,y:0}; lm[4]={x:0.5,y:0.5};
    FINGER_TIPS.forEach((f,i)=>{ lm[f]={ x:0.5+r[i]*0.1, y:0.5 }; }); return lm; };
  const R=[PINCH_ON*0.25, PINCH_ON-0.01, (PINCH_ON+PINCH_OFF)/2, PINCH_OFF+0.05], pr=GF.pinchRatios(hand(R));
  eq('pinch ratios = tip distance / palm size', FINGER_TIPS.map(f=>+pr[f].toFixed(9)), R.map(x=>+x.toFixed(9)));
  eq('nearest finger', GF.minFinger(pr), [FINGER_TIPS[0], pr[FINGER_TIPS[0]]]);
  eq('touched from nothing: below PINCH_ON only', [...GF.touchedFingers(pr,new Set())].sort(), [0,1]);
  eq('held between ON and OFF stays (hysteresis)', [...GF.touchedFingers(pr,new Set([0,1,2,3]))].sort(), [0,1,2]);
  { const held=GF.touchedFingers(pr,new Set([2])), none=GF.touchedFingers(pr,new Set());
    n++; if(held.has(2)===none.has(2)) d.push('CONTROL: without the previous set the held finger 2 should drop — the hysteresis check cannot fail'); }
  GF.pinchDbg(0.03); try{ const R2=[PINCH_ON+0.02,1,1,1]; eq('CONTROL: the pinch control lets ON+0.02 in', [...GF.touchedFingers(GF.pinchRatios(hand(R2)),new Set())], [0]); }
  finally{ GF.pinchDbg(0); }
  eq('…and without it the same value stays out', [...GF.touchedFingers(GF.pinchRatios(hand([PINCH_ON+0.02,1,1,1])),new Set())], []);
  eq('smoothstep dead zones (exactly 0 / 1) and middle', [GF.smoothstep(0.2,0.6,0.1), GF.smoothstep(0.2,0.6,0.2), +GF.smoothstep(0.2,0.6,0.4).toFixed(12), GF.smoothstep(0.2,0.6,0.7), GF.smoothstep(0.5,0.5,0.5)], [0,0,0.5,1,1]);
  { const S={ sm:{} }; eq('one-step smoothing', [GF.emaS(S,'k',1), GF.emaS(S,'k',0), GF.emaS(S,'k',0,0.5)], [1, 1-0.35, (1-0.35)*0.5]); }
  const H=700, rows=7, seg=H/rows;
  eq('degree rows: top is the highest degree', [GF.degRaw(0,rows,H), GF.degRaw(H-1,rows,H), GF.degRaw(-5,rows,H), GF.degRaw(H+5,rows,H)], [6,0,6,0]);
  { const b=4*seg, inside=b+seg*ROW_HYST*0.5, outside=b+seg*ROW_HYST*1.5;   // the border between degree 2 (below) and 3 (above)
    eq('degree hysteresis near a border keeps the previous degree', [GF.degHyst(inside,rows,H,3), GF.degHyst(outside,rows,H,3)], [3,2]); }
  { const fams=[{types:[1,2,3]},{types:[1]}], W=200, Hh=300;
    eq('palette cell: column then its own rows', GF.cellHyst(150,250,0,W,0,Hh,fams,-1,-1), [1,0]);
    eq('palette cell hysteresis', GF.cellHyst(100+100*PAL_HYST_X*0.5, 10, 0,W,0,Hh,fams,0,0), [0,0]);
    eq('palette row hysteresis', GF.cellHyst(10, 100+100*PAL_HYST_Y*0.5, 0,W,0,Hh,fams,0,0), [0,0]); }
  eq('clamps and distance', [GF.clamp01(-1), GF.clamp01(2), GF.clamp(5,0,3), GF.dist({x:0,y:0},{x:3,y:4})], [0,1,3,5]);
  return { cases:n, total:d.length, differences:d };
}
/* UI1b: the icon component — every «{i:name}» token in the dictionaries and every data-icon of the markup names a known icon; no
   «icon» glyph is written directly in a dictionary; t() leaves no token behind. CONTROL: an unknown name must be caught. */
async function iconCore(){
  const d=[]; let n=0; const IC=await import(new URL('../core/icons.js', import.meta.url).href), I18=await import(new URL('../core/i18n.js', import.meta.url).href);
  const fs=await import('node:fs'), reg=JSON.parse(fs.readFileSync(new URL('./licences.json', import.meta.url),'utf8'));
  const iconGlyphs=new Set(reg.glyphs.filter(g=>g.kind==='icon').map(g=>g.ch));
  const tokErr=(where,s)=>{ for(const m of String(s).matchAll(/\{i:([\w-]+)\}/g)){ n++; if(!(m[1] in IC.ICONS)) d.push(`${where}: unknown icon «${m[1]}»`); } };
  for(const L of I18.LANGS) for(const [k,v] of Object.entries(I18.DICTS[L])){ tokErr(`${L} ${k}`, v); n++;
    if([...String(v)].some(c=>iconGlyphs.has(c))) d.push(`${L} ${k}: an icon glyph written directly — use {i:name}`);
    const out=I18.withLang(L,()=>I18.t(k)); if(String(out).includes('{i:')) d.push(`${L} ${k}: t() left a token: ${out}`); }
  for(const [name,g] of Object.entries(IC.ICONS)){ n++; if(![...g].every(c=>iconGlyphs.has(c))) d.push(`icon ${name} «${g}»: not an «icon» glyph of the register`); }
  const html=fs.readFileSync(new URL('../apps/full/index.html', import.meta.url),'utf8')+fs.readFileSync(new URL('../apps/night/index.html', import.meta.url),'utf8');
  for(const m of html.matchAll(/data-icon="([^"]*)"/g)){ n++; const v=m[1]; if(v.includes('{i:')) tokErr('index.html data-icon', v); else if(!(v in IC.ICONS)) d.push(`index.html data-icon «${v}»: unknown icon`); }
  { const before=d.length; tokErr('CONTROL', '{i:no-such-icon}'); if(d.length===before) d.push('CONTROL: an unknown icon name was not caught'); else d.pop(); }
  return { cases:n, total:d.length, differences:d };
}
/* SAVE1: the song file's pure core (core/pure/songfile.js) — reading a text (size cap, JSON only, forbidden keys, nesting, version
   rules), the v1 → v2 migration (timbre positions → ids; idempotent; the input untouched) and the strict check (a minimal valid record
   passes; each damage is caught). CONTROLS: the minimal record must pass (an over-strict check cannot pass it) and each damage must fail. */
function songCore(){
  const d=[]; let n=0; const SF=SONGF, eq=(what,a,b)=>{ n++; if(JSON.stringify(a)!==JSON.stringify(b)) d.push(`${what}: ${JSON.stringify(a)} vs ${JSON.stringify(b)}`); };
  const ok={ format:SF.SONG_FORMAT, version:SF.SONG_VERSION, name:'t', settings:{ aRef:440, bpm:90, metre:4, bars:2, sub:4, quant:true, master:0.8,
      brace:{ user:false, from:0, to:4, on:false }, live:{ scaleId:'major', tonic:0, tonicCents:0, tunedFrom:'T' } },
    views:[{ mode:'major', key:0 }], timbres:{ 'chord.firefly':{ role:'ch', name:'Firefly', def:{ id:'chord.firefly' } } },
    records:{ tuning:{ 'u.5013a000-0000-4000-8000-0000000000aa':{ format:'handsong/tuning', version:1, id:'u.5013a000-0000-4000-8000-0000000000aa' } } },
    tracks:[{ layer:0 }], takes:[{ tk:1, kinds:{}, chains:{}, lane:[] }], marks:[{ id:1, beat:0, name:'A' }],
    events:[{ t:0, layer:0, fn:'chOn', a:{ ti:0, oct:1, vol:0.5, inst:'chord.firefly' }, v:0, sev:false, tk:1 }, { t:1, layer:0, fn:'chOff', a:{}, v:0, sev:false, tk:1 }] };
  const txt=JSON.stringify(ok);
  eq('a valid record parses', SF.songParse(txt).ok, true);
  eq('a valid record passes the check (CONTROL: not over-strict)', SF.songCheck(SF.songParse(txt).rec), []);
  eq('not text', SF.songParse(42).why, 'notText');
  eq('too big', SF.songParse(' '.repeat(SF.SONG_MAX_BYTES+1)).why, 'tooBig');
  eq('not JSON', SF.songParse(txt.slice(0,-3)).why, 'notJson');
  eq('a «__proto__» key', SF.songParse(txt.replace('"settings":{','"settings":{"__proto__":{"x":1},')).why, 'badKey');
  eq('a «constructor» key', SF.songParse(txt.replace('"name":"t"','"constructor":1,"name":"t"')).why, 'badKey');
  { let deep='0'; for(let i=0;i<40;i++) deep='['+deep+']'; eq('nested too deep', SF.songParse(txt.replace('"name":"t"','"name":"t","x":'+deep)).why, 'tooDeep'); }
  eq('not a song', SF.songParse(JSON.stringify({ format:'handsong/tuning', version:1 })).why, 'notSong');
  eq('no version', SF.songParse(JSON.stringify({ ...ok, version:undefined })).why, 'noVersion');
  { const r=SF.songParse(JSON.stringify({ ...ok, version:SF.SONG_VERSION+1 })); eq('a newer version is refused with its number', [r.why, r.version], ['newer', SF.SONG_VERSION+1]); }
  { const v1=JSON.parse(txt); v1.version=1; delete v1.timbres; v1.events[0].a.inst=16; v1.events.push({ t:2, layer:0, fn:'drum', a:{ row:0, vol:0.5, kit:2 }, v:-1, sev:false, tk:1 });
    const keep=JSON.stringify(v1), u=SF.songUpgrade(v1), u2=SF.songUpgrade(JSON.parse(JSON.stringify(u)));
    eq('v1 → v2: positions → ids (frozen TIM1 table)', [u.version, u.events[0].a.inst, u.events[2].a.kit], [SF.SONG_VERSION, 'chord.firefly', 'kit.tabla']);
    { const v3={ ...JSON.parse(txt), version:3 }, u3=SF.songUpgrade(v3); eq('v3 → v4 → v5 (IDS1): nothing rewritten, the version raised', [u3.version, JSON.stringify(u3.events), JSON.stringify(u3.takes)], [SF.SONG_VERSION, JSON.stringify(v3.events), JSON.stringify(v3.takes)]); }
    { const w=JSON.parse(txt); w.takes[0].lane=[{ t:0, key:'role:ch', fx:'reverb', p:'mix', v:0.2, id:1 }, { t:1, key:'role:ch', fx:'reverb', p:'mix', v:0.4, id:2 }]; eq('IDS1 part 2: lane points with fresh ids pass the check', SF.songCheck(w), []); }
    { const w=JSON.parse(txt); w.events[0].id=1; w.events[1].id=2; eq('IDS1: events with fresh ids pass the check (CONTROL: not over-strict)', SF.songCheck(w), []); }
    { const w=JSON.parse(txt); w.tracks=[{ layer:0, id:9 }]; eq('CMD1b: a track with a fresh id passes the check (CONTROL: not over-strict)', SF.songCheck(w), []); }
    { const v6={ ...JSON.parse(txt), version:6 }, keep6=JSON.stringify(v6), u6=SF.songUpgrade(v6), u6b=SF.songUpgrade(JSON.parse(JSON.stringify(u6)));
      eq('v6 → v7 (CMD1b): nothing rewritten, the version raised', [u6.version, JSON.stringify(u6.tracks), JSON.stringify(u6.events)], [7, JSON.stringify(v6.tracks), JSON.stringify(v6.events)]);
      eq('v6 → v7: idempotent, the opened record untouched', [JSON.stringify(u6b), JSON.stringify(v6)], [JSON.stringify(u6), keep6]); }
    eq('v2 → v3 (SONG1): records kept, or an empty set where an older file had none', [JSON.stringify(u.records), JSON.stringify(SF.songUpgrade({ ...JSON.parse(txt), version:2, records:undefined }).records)], [JSON.stringify(v1.records), '{}']);
    eq('the upgrade is idempotent', JSON.stringify(u2), JSON.stringify(u));
    eq('the upgrade leaves its input untouched', JSON.stringify(v1), keep);
    eq('an upgraded record passes the check', SF.songCheck(u), []);
    eq('a current record goes through unchanged (the same object)', SF.songUpgrade(ok)===ok, true); }
  eq('the frozen table holds the positions of TIM1 (chord 16 = Firefly, solo 0 = SuperSaw, kit 4 = Taiko)', [SF.TIM1_POSITIONS.ch[16], SF.TIM1_POSITIONS.ld[0], SF.TIM1_POSITIONS.dr[4]], ['chord.firefly','solo.supersaw','kit.taiko']);
  const dmg=[['an event on a missing track', r=>{ r.events[0].layer=7; }], ['a timbre stored as a number', r=>{ r.events[0].a.inst=3; }],
    ['a volume above 1', r=>{ r.events[0].a.vol=2; }], ['a view index out of range', r=>{ r.events[0].v=5; }], ['tempo 0', r=>{ r.settings.bpm=0; }],
    ['a brace that ends before it starts', r=>{ r.settings.brace.from=8; }], ['an unknown event kind', r=>{ r.events[0].fn='eval'; }],
    ['a take number 0', r=>{ r.takes[0].tk=0; }], ['A4 of 1000 Hz', r=>{ r.settings.aRef=1000; }], ['a track twice', r=>{ r.tracks.push({ layer:0 }); }],
    ['SONG1: no records set', r=>{ delete r.records; }], ['SONG1: a record kind that does not exist', r=>{ r.records.script={}; }],
    ['SONG1: a copy under a built-in id', r=>{ r.records.tuning={ edo12:{ format:'handsong/tuning', version:1, id:'edo12' } }; }],
    ['SONG1: a copy whose id differs from its key', r=>{ r.records.tuning['u.5013a000-0000-4000-8000-0000000000aa'].id='u.5013a000-0000-4000-8000-0000000000ab'; }],
    ['SONG1: a copy of the wrong kind', r=>{ r.records.tuning['u.5013a000-0000-4000-8000-0000000000aa'].format='handsong/mode'; }],
    ['IDS1: two events with one id', r=>{ r.events[0].id=7; r.events[1].id=7; }], ['IDS1: an event id that is not a positive integer', r=>{ r.events[0].id=-1; }],
    ['IDS1 part 2: two lane points with one id', r=>{ r.takes[0].lane=[{ t:0, key:'role:ch', fx:'reverb', p:'mix', v:0.2, id:3 }, { t:1, key:'role:ch', fx:'reverb', p:'mix', v:0.4, id:3 }]; }],
    ['IDS1 part 2: a lane point id that is not an integer', r=>{ r.takes[0].lane=[{ t:0, key:'role:ch', fx:'reverb', p:'mix', v:0.2, id:1.5 }]; }],
    ['CMD1b: two tracks with one id', r=>{ r.tracks=[{ layer:0, id:4 }, { layer:1, id:4 }]; }], ['CMD1b: a track id that is not a positive integer', r=>{ r.tracks[0].id=0; }]];
  for(const [what,mut] of dmg){ n++; const r=JSON.parse(txt); mut(r); if(!SF.songCheck(r).length) d.push(`damage not caught: ${what}`); }
  return { cases:n, total:d.length, differences:d };
}
/* CMD1a: canonical JSON (core/pure/canon.js) — equal values give equal text whatever the key order or object identity; −0 = 0; a number
   is written exactly; arrays keep their order; undefined is dropped. CONTROLS: a changed number, a changed array order and a changed key
   must each give another hash. */
async function canonCore(){
  const d=[]; let n=0; const C=await import(new URL('../core/pure/canon.js', import.meta.url).href);
  const eq=(what,a,b)=>{ n++; if(a!==b) d.push(`${what}: ${a} vs ${b}`); }, ne=(what,a,b)=>{ n++; if(a===b) d.push(`CONTROL: ${what} gave the same text ${a}`); };
  const A={ b:[1,2,{ y:0.1, x:-0 }], a:'s', u:undefined, n:null }, B={ n:null, a:'s', b:[1,2,{ x:0, y:0.1 }] };
  eq('key order and −0 do not matter', C.canonJSON(A), C.canonJSON(B));
  eq('the canonical text', C.canonJSON(A), '{"a":"s","b":[1,2,{"x":0,"y":0.1}],"n":null}');
  eq('a JSON round trip keeps it', C.canonJSON(JSON.parse(JSON.stringify(A))), C.canonJSON(A));
  eq('a number written exactly', C.canonJSON(0.1+0.2), '0.30000000000000004');
  eq('a non-finite number → null', C.canonJSON([NaN, Infinity]), '[null,null]');
  eq('a Map → pairs in order', C.canonJSON(new Map([[2,'b'],[1,'a']])), '[[2,"b"],[1,"a"]]');
  eq('the hash of equal values', C.canonHash(A), C.canonHash(B));
  ne('a changed number', C.canonJSON({ a:1 }), C.canonJSON({ a:1.000001 }));
  ne('a changed array order', C.canonJSON([1,2]), C.canonJSON([2,1]));
  ne('a changed key', C.canonHash({ a:1 }), C.canonHash({ b:1 }));
  return { cases:n, total:d.length, differences:d };
}
/* AUD1c + AUD2a / review R2: the timbre data and the effect declarations moved into the shared engine submodules (core/modules/, core/engine/) are PURE DATA — numbers, strings,
   booleans, plain arrays and objects (no node, buffer, port or function), deep-frozen (a write would throw in BOTH engine copies, which
   share these modules). The modules load in node: nothing at their top level touches Web Audio (rule #38). CONTROLS: a table holding a
   function and an unfrozen table must both be caught. */
async function timbreData(){
  const d=[]; let n=0;
  const imp=f=>import(new URL('../core/modules/timbres/'+f, import.meta.url).href);
  const pure=(x,path,out)=>{ if(x===null || ['number','string','boolean'].includes(typeof x)) return;
    if(typeof x!=='object'){ out.push(`${path}: a ${typeof x}`); return; }
    const pr=Object.getPrototypeOf(x); if(pr!==Object.prototype && pr!==Array.prototype){ out.push(`${path}: a ${x.constructor && x.constructor.name}`); return; }
    if(!Object.isFrozen(x)) out.push(`${path}: not frozen`);
    for(const k of Object.keys(x)) pure(x[k], path+'.'+k, out); };
  const M={}; for(const f of ['stages.js','voice.js','fm.js','ks.js','subtractive.js','chord-voice.js','bass-voice.js','drumkits.js']){ n++;
    try{ M[f]=await imp(f); }catch(e){ d.push(`${f} does not load in node (a top-level Web Audio use?): ${e && e.message}`); } }
  for(const f of ['param.js','reverb.js','delay.js','trem-mix.js','bright.js','glide.js','volume.js','forest.js','glue.js']){ n++;   // AUD2a: the effects
    try{ M['fx/'+f]=await import(new URL('../core/modules/effects/'+f, import.meta.url).href); }catch(e){ d.push(`effects/${f} does not load in node: ${e && e.message}`); } }
  n++; try{ M['fdn']=await import(new URL('../core/engine/fdn.js', import.meta.url).href); }catch(e){ d.push(`engine/fdn.js does not load in node: ${e && e.message}`); }
  for(const [f,name] of [['chord-voice.js','FIREFLY'],['stages.js','BRI_HZ'],['fdn','REV_A'],['fx/reverb.js','REV_PARAMS'],['fx/delay.js','DLY_A'],
      ['fx/delay.js','DLY_PARAMS'],['fx/trem-mix.js','TRMIX_A'],['fx/trem-mix.js','TRMIX_PARAMS'],['fx/bright.js','BRIGHT_PARAMS'],['fx/glide.js','GLIDE_PARAMS'],
      ['fx/volume.js','VOL_PARAMS'],['fx/forest.js','FOREST_PARAMS'],['fx/glue.js','GLUE_PARAMS']]){ n++; const v=M[f] && M[f][name];
    if(!v){ d.push(`${f}: ${name} missing`); continue; } const out=[]; pure(v,name,out); d.push(...out); }
  { n++; const out=[]; pure(Object.freeze([Object.freeze({ f:()=>1 })]),'ctl',out); if(!out.length) d.push('CONTROL: a function inside a table was not caught'); }
  { n++; const out=[]; pure([{ a:1 }],'ctl2',out); if(!out.length) d.push('CONTROL: an unfrozen table was not caught'); }
  return { cases:n, total:d.length, differences:d };
}
/* PACK1: packs and offline licence keys (core/pure/pack.js) — node's WebCrypto, no network. The SHIPPED test public key verifies the committed
   fixture keys (tools/pack-test-licence.json, signed by the git-ignored test private key); a fresh key pair made here signs the tamper cases:
   a changed payload, a changed signature, an unknown key id, a newer key format, an expired key, a key for another pack — each refused in
   words; malformed texts refused; the gate keeps a pack's records out of a registry's order until the pack is unlocked; a free pack opens
   without a key. CONTROLS: a valid key must PASS (a verifier refusing everything cannot pass the refusal cases); a gate that never locks
   must be caught by the «locked before unlock» case. */
/* TIM3a (RUN 4): the timbre records — every file valid; the bundle equals the files; each T5 bound refuses its damage with one line naming
   the field (CONTROLS); the tine's partial bounds; a record whose policies differ from its family's today is caught by the browser row */
async function timbreCore(){
  const d=[]; let n=0; const miss=s=>d.push(s);
  const T=await import(new URL('../core/pure/timbre.js', import.meta.url).href), B=await import(new URL('./timbre-bundle.mjs', import.meta.url).href);
  const b=await B.buildBundle(); n++; if(b.problems.length) miss('files: '+b.problems.slice(0,3).join(' · '));
  let disk=''; try{ disk=await readFile(new URL('../core/data/timbres.bundle.json', import.meta.url),'utf8'); }catch(e){}
  n++; if(disk.split(String.fromCharCode(13)).join('')!==b.text) miss('data/timbres.bundle.json is not what the files give — run node tools/timbre-bundle.mjs');
  const recs=JSON.parse(b.text).records;
  for(const r of recs){ n++; const why=T.checkTimbre(r); if(why) miss(`${r.id}: ${why}`); }
  const copy=o=>JSON.parse(JSON.stringify(o));
  for(const base of [recs.find(r=>r.engine==='chord2'), recs.find(r=>r.engine==='bass2'), recs.find(r=>r.engine==='tine')].filter(Boolean))
    for(const [name, damage] of T.TIMBRE_DAMAGES){ const r=copy(base), field=damage(r)||name; n++; const why=T.checkTimbre(r);
      if(!why) miss(`CONTROL ${base.id} «${field}»: a damaged record was accepted`);
      else if(field!=='NaN' && !why.includes(field.split(':')[0])) miss(`CONTROL ${base.id} «${field}»: refused, but the line does not name it: ${why}`); }
  const tine=recs.find(r=>r.engine==='tine');
  if(tine) for(const [what, dmg] of [['partials', r=>{ r.recipe.partials=Array(9).fill([1,0.1,0.5,'sine']); }], ['gains sum', r=>{ r.recipe.partials=r.recipe.partials.map(p=>[p[0],1,p[2],p[3]]); }],
      ['decay', r=>{ r.recipe.partials[0][2]=99; }], ['mult', r=>{ r.recipe.partials[0][0]=100; }]]){ const r=copy(tine); dmg(r); n++; if(!T.checkTimbre(r)) miss(`CONTROL tine «${what}»: accepted`); }
  /* TIM3b: the solo engines' own bounds (each damage must be refused, naming its field) */
  const byE=e=>recs.find(r=>r.engine===e && (e!=='ks' || r.recipe.symp) && (e!=='subtractive' || r.recipe.filter) && (e!=='fm2' || !r.recipe.fixed) && (e!=='drumkit' || r.recipe.rows[0].f0!=null) && (e!=='modal' || (r.recipe.body && r.recipe.jit)) && (e!=='breath' || (r.recipe.noise && r.recipe.vib)));
  const SOLO=[['subtractive','recipe.oscs', r=>{ r.recipe.oscs=Array(9).fill({ wave:'sine', mult:1, gain:0.1 }); }], ['subtractive','gains sum', r=>{ r.recipe.oscs=r.recipe.oscs.map(o=>({ ...o, gain:1 })); r.recipe.oscs.push({ wave:'sine', mult:1, gain:1 }); }],
    ['subtractive','recipe.filter.Q', r=>{ r.recipe.filter.Q=500; }], ['subtractive','recipe.oscs[0].mult', r=>{ r.recipe.oscs[0].mult=100; }], ['subtractive','recipe.oscs[0].detune', r=>{ r.recipe.oscs[0].detune=900; }],
    ['subtractive','recipe.strike', r=>{ r.recipe.filter.freq=12000; r.recipe.strike.open=4; }], ['subtractive','recipe.hum', r=>{ r.recipe.hum=2; }], ['subtractive','recipe: unknown', r=>{ r.recipe.worklet='x'; }],
    ['fm2','recipe.sus', r=>{ r.recipe.sus=500; }], ['fm2','recipe.ratio', r=>{ r.recipe.ratio=0; }], ['fm2','recipe.tau', r=>{ r.recipe.tau=0; }], ['fm2','recipe: a fixed index', r=>{ r.recipe.fixed=true; }],
    ['ks','recipe.fb', r=>{ r.recipe.fb=1.0; }], ['ks','recipe.symp.ratios', r=>{ r.recipe.symp.ratios=Array(12).fill(1); }], ['ks','recipe.symp.gain', r=>{ r.recipe.symp.gain=3; }],
    ['ks','recipe.symp.Q', r=>{ r.recipe.symp.Q=5000; }],
    ['drumkit','recipe.rows', r=>{ r.recipe.rows.pop(); }], ['drumkit','recipe.rows[0].synth', r=>{ r.recipe.rows[0].synth='sampler'; }], ['drumkit','recipe.rows[1].vm', r=>{ r.recipe.rows[1].vm=9; }],
    ['drumkit','recipe.rows[0].f0', r=>{ r.recipe.rows[0].f0=99999; }], ['drumkit','recipe.rows[0].d', r=>{ r.recipe.rows[0].d=60; }], ['drumkit','recipe.rows[0]: unknown', r=>{ r.recipe.rows[0].url='x'; }],
    ['drumkit','env: a kit', r=>{ r.env={ att:0.01, rel:0.1 }; }], ['ks','recipe.nl', r=>{ r.recipe.nl=50; }], ['ks','recipe.body', r=>{ r.recipe.body={ hz:3400, Q:1, db:60 }; }],
    /* RUN 7: the modal and breath engines (Night's sound pass) */
    ['modal','recipe.modes', r=>{ r.recipe.modes=Array(17).fill({ r:1, g:0.05, d:1 }); }], ['modal','gains sum', r=>{ r.recipe.modes=r.recipe.modes.map(m=>({ ...m, g:1 })); }],
    ['modal','recipe.modes[0].d', r=>{ r.recipe.modes[0].d=99; }], ['modal','recipe.modes[0].r', r=>{ r.recipe.modes[0].r=100; }], ['modal','recipe.modes[0].w', r=>{ r.recipe.modes[0].w='custom'; }],
    ['modal','recipe.lp', r=>{ r.recipe.lp=40000; }], ['modal','recipe.noise.q', r=>{ r.recipe.noise.q=500; }], ['modal','recipe.body: needs', r=>{ delete r.recipe.noise; }],
    ['modal','recipe.jit.r', r=>{ r.recipe.jit.r=0.5; }], ['modal','recipe.modes[0]: unknown', r=>{ r.recipe.modes[0].url='x'; }],
    ['breath','recipe.harm', r=>{ r.recipe.harm=Array(9).fill({ m:1, g:0.1 }); }], ['breath','gains sum', r=>{ r.recipe.harm=r.recipe.harm.map(h=>({ ...h, g:1 })); }],
    ['breath','recipe.vib.cents', r=>{ r.recipe.vib.cents=500; }], ['breath','recipe.chiff.g', r=>{ r.recipe.chiff={ g:5, m:2, q:3, d:0.1 }; }],
    ['breath','recipe.breathe.cut', r=>{ r.recipe.breathe={ rate:0.1, lvl:0.1, cut:2 }; }], ['breath','recipe.formants', r=>{ r.recipe.formants=Array(5).fill({ hz:500, q:2, g:0.5 }); }],
    ['modal','recipe.lvl', r=>{ r.recipe.lvl=3; }], ['breath','recipe.lvl', r=>{ r.recipe.lvl=3; }],
    ['breath','recipe.noise.on', r=>{ r.recipe.noise.on=50; }], ['breath','recipe: unknown', r=>{ r.recipe.worklet='x'; }], ['breath','recipe.hum', r=>{ r.recipe.hum=2; }]];
  for(const [e, field, dmg] of SOLO){ const base=byE(e); if(!base){ miss('no '+e+' record to damage'); continue; } const r=copy(base); dmg(r); n++; const why=T.checkTimbre(r);
    if(!why) miss(`CONTROL ${base.id} «${field}»: a damaged record was accepted`); else if(!why.includes(field.split(' ')[0].replace(/:$/,''))) miss(`CONTROL ${base.id} «${field}»: refused, but the line does not name it: ${why}`); }
  n++; if(T.checkTimbre(recs[0])!==null) miss('the first record is refused');
  return { cases:n, total:d.length, differences:d };
}
/* SPLIT-2 (plan §5.2): the old product name is gone from the code, the docs and the live logs. Exempt: archive/ (history), tools/prints (byte-identity is the proof), vendor, the one migration file, the split tools,
   STALE-NAMES (its job) and the generated NAME-INDEX (made from the scanned code + that list); in a log the plan's one note line (§8) is allowed, nothing else.
   Built from parts, so this file passes its own scan. CONTROL: a planted word in each spelling must be caught, in a log too; the note alone must not be. */
/* NIGHT-3: tools/design/room-demos/ holds verbatim copies of the strategy chat's pages (old name kept on purpose), skipped like split-baseline */
async function oldNameGone(){
  const fs=await import('node:fs'), root=new URL('../', import.meta.url), d=[]; let n=0;
  const WORD=new RegExp('ca'+'lm','i'), RU=new RegExp('Спо'+'койн'), EXEMPT=/^(tools\/split-[^/]*|apps\/night\/migrate\.js|docs\/core\/STALE-NAMES\.md|docs\/core\/NAME-INDEX\.md)$/,
    NOTE='> 2026-11 (SPLIT-2): the product "'+'Ca'+'lm" was renamed "Handsong Night" (code id `night`). Everything before this line uses the old name; nothing after it does.';
  const scan=(name,text0,out)=>{ const text=text0.split(NOTE).join(''); if(WORD.test(text)||RU.test(text)) out.push(name+': holds the old name'); };
  const walk=rel=>fs.readdirSync(new URL(rel, root),{ withFileTypes:true }).flatMap(e=>{ const p=rel+e.name; if(e.isDirectory()) return (e.name==='vendor'||e.name==='prints'||e.name==='node_modules'||e.name==='split-baseline'||p==='tools/design/room-demos'||e.name.startsWith('.')) ? [] : walk(p+'/'); return /\.(js|mjs|css|html|json|md)$/.test(e.name) ? [p] : []; });
  for(const f of ['core/','apps/','tools/','docs/'].flatMap(walk).concat(['index.html','CLAUDE.md','HANDOFF.md','THIRD-PARTY-LICENSES.md'])){ if(EXEMPT.test(f)) continue; n++; scan(f, fs.readFileSync(new URL(f, root),'utf8'), d); }
  for(const planted of ['a Ca'+'lm word','--ca'+'lm-x','CA'+'LM_X','«Спо'+'койный»']){ const o=[]; n++; scan('x',planted,o); if(!o.length) d.push('CONTROL: a planted old name was not caught: '+planted); }
  { const o=[]; n++; scan('x',NOTE,o); if(o.length) d.push('CONTROL: the note line alone was caught'); }
  { const o=[]; n++; scan('x',NOTE+' and a Ca'+'lm word',o); if(!o.length) d.push('CONTROL: an old name beside the note was not caught'); }
  { const o=[]; n++; scan('x','спокойно, by the way',o); if(o.length) d.push('CONTROL: the ordinary Russian adverb was caught'); }
  return { cases:n, total:d.length, differences:d };
}
/* C0 (RUN 6): the profile records — every file in data/profiles/ valid against this app's modes, timbres and effects; ids = the pinned
   list; Full offers everything and narrows nothing; CONTROLS: each damage of PROFILE_DAMAGES refused with a line naming its field */
async function profileCore(){
  const d=[]; let n=0; const miss=s=>d.push(s);
  const P=await import(new URL('../core/pure/profile.js', import.meta.url).href);
  const rd=async f=>JSON.parse(await readFile(new URL('../core/data/'+f, import.meta.url),'utf8'));
  const ix=await rd('index.json'), tix=await rd('timbres/index.json');
  const known={ modes:ix.modes, timbres:tix.order, effects:['reverb','bright','glide','dly','trmMix','forest','glue','vib','drv','trm','fdepth','cecho','ctone','cwave'] };   // RUN 7: + Night's own effects
  { const RV=await import(new URL('../apps/night/pure/room.js', import.meta.url).href), F=(await import(new URL('../apps/night/rooms/forest/pure/room.js', import.meta.url).href)).FOREST_ROOM;
    known.rooms=[...RV.ROOM_IDS]; known.ambiences=[F.nature.id]; }   // CORE-8: the app's rooms and ambiences (Night's catalogue)
  const recs=[];
  for(const name of ['apps/full/data/full.json','apps/night/data/night.json','apps/light/data/light.json','apps/space/data/space.json','apps/jam/data/jam.json']){ n++; let r; try{ r=JSON.parse(await readFile(new URL('../'+name, import.meta.url),'utf8')); }catch(e){ miss(name+': '+e.message); continue; }
   // CORE-34: + Space
    recs.push(r); const why=P.checkProfile(r, known); if(why) miss(`${r.id||name}: ${why}`); }
  n++; if(JSON.stringify(recs.map(r=>r.id))!==JSON.stringify([...P.PROFILE_IDS])) miss('profile ids '+JSON.stringify(recs.map(r=>r.id))+' ≠ the pinned '+JSON.stringify(P.PROFILE_IDS));
  const full=recs.find(r=>r.id==='profile.full'), night=recs.find(r=>r.id==='profile.night');
  n++; if(!full || ['handFn','noteModes','key','moods','timbres','effects','scene','ambience'].some(k=>full[k]!==null) || full.roles.length!==4 || full.shell!=='full' || full.labels!=='full' || !full.recording)
    miss('profile.full must offer everything and narrow nothing');
  n++; if(!night || night.roles.join()!=='ld' || night.recording || night.labels!=='plain' || night.key.tonic!==9 || night.noteModes.join()!=='note,hold') miss('profile.night: solo only, nothing recorded, plain labels, key A, modes note / hold');
  /* CORE-30 / LIGHT-2: Light — solo only, nothing recorded, the camera only, Full's «Familiar» section exactly (every 12-note equal mode of
     tradition «common», nothing else), one timbre (Full's default solo, the first solo record), its chain: Volume on the playing hand's
     horizontal, reverb on its depth, delay / vibrato / tremolo / brightness on the effects hand's four fingers (y) */
  const light=recs.find(r=>r.id==='profile.light');
  { const modeOf=async id=>JSON.parse(await readFile(new URL('../core/data/modes/'+id+'.json', import.meta.url),'utf8')), common=[];
    for(const id of ix.modes){ const m=await modeOf(id); if(m.menu && m.menu.tradition==='common') common.push({ id, edo12:m.tuning==='edo12' }); }
    const firstSolo=tix.order.find(id=>id.startsWith('solo.')), fing=light && light.chain ? light.chain.slice(2).map(e=>e.fxId+':'+e.params[0].finger+e.params[0].axis).join() : '';
    n++; if(!light || light.roles.join()!=='ld' || light.recording || light.backgrounds.join()!=='camera' || light.scene!==null) miss('profile.light: solo only, nothing recorded, the camera only');
    /* LIGHT-13b (the founder): Light offers 19 of Full's «Familiar» section; the twelve it dropped stay in core's data and in Full's section */
    { const DROPPED=['octatonic-wh','octatonic-hw','messiaen-3','enigmatic','prometheus','egyptian','hungarian-penta','scriabin-penta','major-blues','lydian-penta','dorian-hexa','mixolydian-hexa'], ids=common.map(c=>c.id);
      n++; if(!light || common.some(c=>!c.edo12) || light.moods.length!==19 || light.moods.some(id=>!ids.includes(id)) || DROPPED.some(id=>light.moods.includes(id)) || [...light.moods, ...DROPPED].sort().join()!==[...ids].sort().join())
        miss('profile.light: the moods must be Full\'s «Familiar» section (all 12-note equal) without the twelve dropped at LIGHT-13b, which stay in that section'); }
    n++; if(!light || light.timbres[0]!==firstSolo || light.timbres.length!==8 || light.timbres.some(id=>!id.startsWith('solo.')) || new Set(light.timbres).size!==8) miss(`profile.light: eight built-in solo timbres (LIGHT-11; LIGHT-13b: the pad in, the warm pad out — Light adds its own nine for the session, three short pads among them), Full's default solo «${firstSolo}» first`);
    /* LIGHT-3b (the founder: the reverb barely grew): the depth drives the reverb's MIX — its third parameter (core/modules/effects/reverb.js
       REV_PARAMS: decay, tone, mix); the tail is fixed longer (v01 0.7 ≈ 1.8 s). Before, the depth drove the decay with the mix left at 0.25. */
    const rv=light && light.chain && light.chain[1], rvMix=rv && rv.params[2], rvTail=rv && rv.params[0];
    n++; if(!rv || rv.fxId!=='reverb' || !rvMix || rvMix.mode!=='drive' || rvMix.hand!=='play' || rvMix.axis!=='z' || !rvTail || rvTail.mode!=='fixed' || !(rvTail.v01>=0.5) || fing!=='dly:0y,vib:1y,trm:2y,bright:3y')
      miss('profile.light: the reverb\'s mix on the playing hand\'s depth with a long fixed tail; delay, vibrato, tremolo, brightness on fingers 0…3 (y): '+fing); }
  const copy=o=>JSON.parse(JSON.stringify(o));
  if(night) for(const [field, dmg] of P.PROFILE_DAMAGES){ const r=copy(night); dmg(r); n++; const why=P.checkProfile(r, known);
    if(!why) miss(`CONTROL «${field}»: a damaged profile was accepted`);
    else if(!why.includes(field.split(' ')[0])) miss(`CONTROL «${field}»: refused, but the line does not name it: ${why}`); }
  /* CORE-8: without the app's lists only the shape is checked — a room id passes, a bare name does not */
  if(night){ const shape={ ...known }; delete shape.rooms; delete shape.ambiences; n+=3;
    if(P.checkProfile({ ...copy(night), scene:'room.monastery', ambience:'ambience.sea' }, shape)) miss('a profile with well-shaped room and ambience ids was refused without the lists');
    if(!P.checkProfile({ ...copy(night), scene:'forest' }, shape)) miss('CONTROL: the bare scene «forest» passed the shape check');
    if(!P.checkProfile({ ...copy(night), ambience:'forest' }, shape)) miss('CONTROL: the bare ambience «forest» passed the shape check'); }
  return { cases:n, total:d.length, differences:d };
}
/* VIS1a (RUN 6): the event bus — state topics versioned; the ring keeps order, overflows by losing the oldest (counted), never more
   than its length; a reader reads and cannot write (CONTROL: a reader write must throw; a lost count that cannot be non-zero is caught by
   the overflow case) */
async function busCore(){
  const d=[]; let n=0; const eq=(what,a,b)=>{ n++; if(JSON.stringify(a)!==JSON.stringify(b)) d.push(`${what}: ${JSON.stringify(a)} vs ${JSON.stringify(b)}`); };
  const B=await import(new URL('../core/pure/bus.js', import.meta.url).href), bus=B.createBus({ ring:4 });
  eq('unset state', [bus.get('hands'), bus.version('hands')], [undefined, 0]);
  bus.set('hands', { a:1 }); bus.set('hands', { a:2 });
  eq('state latest + version', [bus.get('hands'), bus.version('hands')], [{ a:2 }, 2]);
  for(let i=1;i<=3;i++) bus.push('notes', { i });
  eq('ring in order', bus.since('notes', 0), { items:[{ i:1 },{ i:2 },{ i:3 }], seq:3, lost:0 });
  eq('ring since 2', bus.since('notes', 2).items, [{ i:3 }]);
  for(let i=4;i<=7;i++) bus.push('notes', { i });
  eq('ring overflow: the oldest lost', bus.since('notes', 1), { items:[{ i:4 },{ i:5 },{ i:6 },{ i:7 }], seq:7, lost:2 });
  eq('ring caught up', bus.since('notes', 7), { items:[], seq:7, lost:0 });
  eq('unknown ring', bus.since('levels', 0), { items:[], seq:0, lost:0 });
  const r=bus.reader();
  eq('reader reads', [r.get('hands'), r.version('hands'), r.seq('notes')], [{ a:2 }, 2, 7]);
  for(const w of ['set','push']){ n++; let threw=false; try{ r[w]('hands', 1); }catch(e){ threw=true; } if(!threw) d.push(`CONTROL: a reader ${w} did not throw`); }
  n++; if(!Object.isFrozen(r)) d.push('the reader object is not frozen');
  eq('the app bus exists and starts empty', [typeof B.BUS.set, B.BUS.version('picture')], ['function', 0]);
  return { cases:n, total:d.length, differences:d };
}
/* RUN 7 (C6): the Night shell's logic — controls shown only after 1.5 s without hands and hidden at once when a hand is back; a round button
   cycles its list; the sleep timer holds full level until its last 90 s, fades smoothly (monotone, no step) to silence, then sleeps; the
   glow is brightest at the hand and gone beyond its reach. CONTROLS: a shell that ignores the hands, and a fade with a step, must be caught. */
/* RUN 7 (C4b) → RUN 8: the depth → forest curve keeps the LOUDNESS (the user: depth changes the amount of forest, never the loudness): the dry
   part alone never drops more than 1.5 dB (dry ≥ 10^(−1.5/20) at every d — a struck note's loudness follows it), the forest's send rises
   (far ≥ 3× near), the room darkens; clamped outside 0…1; monotone; CONTROL: RUN 7's prototype curve (dry 1 − 0.55·d) must fail the floor.
   The loudness itself is the browser row «NIGHT depth loudness». CORE-28 (the founder: the far forest clearly heard, growing smoothly): the
   send's rise in dB is even along the depth (each 1/20 step within ±5 % of the others) and near is exactly 0.5 / 1 / 8900 Hz as before;
   CONTROL: RUN 8's straight line (0.5 + 2·d: 1.6 dB first step, 0.4 dB last) must fail the evenness. */
async function nightDepthCore(){
  const d=[]; let n=0; const miss=s=>d.push(s);
  const D=await import(new URL('../core/pure/dsp.js', import.meta.url).href), f=D.nightDepth, FLOOR=Math.pow(10,-1.5/20);
  for(let k=0;k<=20;k++){ const c=f(k/20); n++; if(!(c.dry>=FLOOR)) miss(`d = ${k/20}: dry ${c.dry} (≥ ${FLOOR.toFixed(4)} expected)`); }
  n+=2; if(!(f(1).send>=3*f(0).send)) miss(`the forest grows too little: send ${f(0).send} → ${f(1).send}`);
  if(JSON.stringify([f(-1), f(2)])!==JSON.stringify([f(0), f(1)])) miss('not clamped outside 0…1');
  { let ok=true, p=f(0); for(let k=1;k<=100;k++){ const c=f(k/100); if(!(c.send>p.send && c.dry<p.dry && c.lp<p.lp)) ok=false; p=c; } n++; if(!ok) miss('the curve is not monotone'); }
  { const old=x=>({ dry:1-0.55*x }); n++; if(!([0,0.5,1].some(x=>!(old(x).dry>=FLOOR)))) miss('CONTROL: the RUN 7 prototype curve passed the dry floor — the check cannot fail'); }
  const even=g=>{ const st=[]; for(let k=0;k<20;k++) st.push(20*Math.log10(g((k+1)/20)/g(k/20))); return Math.max(...st)<=1.05*Math.min(...st) && Math.min(...st)>0; };
  n++; if(!even(x=>f(x).send)) miss('the forest does not grow evenly in dB along the depth');
  n++; if(even(x=>0.5+2*x)) miss('CONTROL: the RUN 8 straight line passed the evenness — the check cannot fail');
  n++; { const c=f(0); if(!(c.send===0.5 && c.dry===1 && c.lp===8900)) miss('near changed: '+JSON.stringify(c)); }
  return { cases:n, total:d.length, differences:d };
}
/* RUN 7 (C4c): the crickets' SEEDED schedule — the same seed gives the same chirps (exact); another seed differs (CONTROL); each chirp's gap
   within 0.6–1.8 s after its pulses, 3–5 pulses, a pitch in 4.3–4.9 kHz; a chirp's envelope is soft (3-ms rise) and ends at 0; the wind loop
   is seeded too (repeatable, another seed differs) */
async function nightCricketsCore(){
  const d=[]; let n=0; const miss=s=>d.push(s);
  const A=await import(new URL('../apps/night/pure/ambience.js', import.meta.url).href), N=(await import(new URL('../apps/night/rooms/forest/pure/room.js', import.meta.url).href)).FOREST_ROOM.nature, C=N.crickets;   // NIGHT-3: the forest's recipe
  const take=(seed,k,m)=>{ const s=A.cricketStream(C,seed,k), out=[s.freq]; for(let i=0;i<m;i++) out.push(s.next()); return out; };
  for(let k=0;k<C.n;k++){ const a=take(C.seed,k,200), b=take(C.seed,k,200); n++; if(JSON.stringify(a)!==JSON.stringify(b)) miss('cricket '+k+': the same seed gave other chirps');
    n++; if(!(a[0]>=C.fLo && a[0]<=C.fHi)) miss('cricket '+k+': pitch '+a[0]);
    for(let i=1;i<a.length;i++){ const c=a[i]; if(!(c.pulses>=C.pulsesLo && c.pulses<=C.pulsesHi)){ miss('cricket '+k+' chirp '+i+': '+c.pulses+' pulses'); break; }
      if(i>1){ const gap=c.t-a[i-1].t-a[i-1].pulses*(C.pulse+C.gap); if(!(gap>=C.every[0]-1e-9 && gap<=C.every[1]+1e-9)){ miss('cricket '+k+' chirp '+i+': gap '+gap.toFixed(3)); break; } } }
    n+=2; }
  n++; if(JSON.stringify(take(C.seed,0,20))===JSON.stringify(take(C.seed+1,0,20))) miss('CONTROL: another seed gave the same chirps');
  n++; if(JSON.stringify(take(C.seed,0,20))===JSON.stringify(take(C.seed,1,20))) miss('two crickets chirp alike');
  const sh=A.chirpShape(C, 1, 3, 0.8); n++; if(!(sh.length===9 && sh[0][1]===0 && sh[1][0]-sh[0][0]>=0.003-1e-12 && sh[8][1]===0)) miss('a chirp envelope is not soft or does not end at 0: '+JSON.stringify(sh.slice(0,3)));
  const W=N.wind, w1=A.windNoise(8000, W.seed, W.sec), w2=A.windNoise(8000, W.seed, W.sec), w3=A.windNoise(8000, W.seed+1, W.sec); n+=2;
  if(w1.some((v,i)=>v!==w2[i])) miss('the wind loop is not repeatable');
  if(!w1.some((v,i)=>v!==w3[i])) miss('CONTROL: the wind with another seed is the same');
  return { cases:n, total:d.length, differences:d };
}
async function nightShellCore(){
  const d=[]; let n=0; const eq=(what,a,b)=>{ n++; if(JSON.stringify(a)!==JSON.stringify(b)) d.push(what+': '+JSON.stringify(a)+' vs '+JSON.stringify(b)); };
  const C=await import(new URL('../core/pure/nightui.js', import.meta.url).href), U=C.NIGHT_UI;
  let st=C.showStep(null, 0, 0); eq('no hand yet → shown', st.shown, true);
  st=C.showStep(st, 1, 1000); eq('a hand → hidden', st.shown, false);
  st=C.showStep(st, 0, 1000+U.idleMs-1); eq('gone 1.499 s → still hidden', st.shown, false);
  st=C.showStep(st, 0, 1000+U.idleMs); eq('gone 1.5 s → shown', st.shown, true);
  st=C.showStep(st, 2, 1000+U.idleMs+16); eq('hands back → hidden at once', st.shown, false);
  { const bad=(s,h,now)=>({ shown:true, seen:now }); n++; if(bad(st,1,0).shown===C.showStep(st,1,0).shown) d.push('CONTROL: a shell ignoring the hands matched'); }
  eq('cycle', [C.nextOf(['a','b','c'],'a'), C.nextOf(['a','b','c'],'c'), C.nextOf(['a','b'],'zz')], ['b','a','a']);
  eq('sleep off', C.sleepLevel(0, 0, 1e9), { level:1, left:Infinity, asleep:false });
  const T=15*60e3, F=U.sleepFadeMs;
  eq('sleep: full before the fade', C.sleepLevel(0,15,T-F-1).level, 1);
  eq('sleep: asleep at the end', C.sleepLevel(0,15,T), { level:0, left:0, asleep:true });
  { let prev=1, maxStep=0, mono=true; for(let k=0;k<=900;k++){ const L=C.sleepLevel(0,15,T-F+k*F/900).level; if(L>prev+1e-12) mono=false; maxStep=Math.max(maxStep, prev-L); prev=L; }
    n+=2; if(!mono) d.push('sleep fade is not monotone'); if(!(maxStep<0.005)) d.push('sleep fade has a step of '+maxStep.toFixed(4)+' per 0.1 s (abrupt)');
    const stepped=k=>k<450 ? 1 : 0.5; let ms=0, p=1; for(let k=0;k<=900;k++){ ms=Math.max(ms,p-stepped(k)); p=stepped(k); } n++; if(!(ms>=0.005)) d.push('CONTROL: a stepped fade passed'); }
  eq('glow at the hand', +C.glowAlpha(0,1000).toFixed(6), U.glowMax);
  eq('glow beyond its reach', C.glowAlpha(U.glowReach*1000+1,1000), 0);
  n++; if(!(C.glowAlpha(100,1000)>C.glowAlpha(300,1000))) d.push('glow does not fall with distance');
  return { cases:n, total:d.length, differences:d };
}
/* VIS1c (RUN 6): the forest's wild fireflies, ground and depth as numbers — the same seed gives the same flies (exact) and the same
   positions after 900 steps (15 s, exact, twice); a light gathers them (flies within 2.5 of it after 15 s; CONTROL: with the light off far fewer are — a pull that does nothing is caught); the depth bands: d 0 → near, 1 → far, monotonic, flat in a band */
async function fliesCore(){
  const d=[]; let n=0; const miss=s=>d.push(s);
  const F=await import(new URL('../apps/night/rooms/forest/pure/fireflies.js', import.meta.url).href);
  const h=A=>{ let x=0x811c9dc5; for(const f of A) for(const v of [...f.p, ...f.v, f.glow]){ x^=Math.round(v*1e9)|0; x=Math.imul(x,0x01000193); } return (x>>>0).toString(16); };
  const run=(light)=>{ const A=F.fliesInit(); for(let i=0;i<900;i++) F.fliesStep(A, [{ x:0, y:1.6, z:-3, on:light?1:0 }], 1/60, i/60); return A; };
  n++; if(h(F.fliesInit())!==h(F.fliesInit())) miss('two inits from one seed differ');
  n++; if(h(F.fliesInit(70,1))===h(F.fliesInit())) miss('CONTROL: another seed gave the same flies');
  const a=run(true), b=run(true); n++; if(h(a)!==h(b)) miss('900 steps twice differ');
  const near=(A)=>A.filter(f=>Math.hypot(f.p[0]-0, f.p[1]-1.6, f.p[2]+3)<2.5).length;   // gathered around the light
  const on=near(a), off=near(run(false)); n++;
  if(!(on>=5 && on>=3*Math.max(1,off))) miss(`a light gathers ${on} flies within 2.5 (without it ${off}) — expected ≥ 5 and ≥ 3×`);
  n++; if(F.depthDistance(0)!==F.FOREST_DEPTH.near || F.depthDistance(1)!==F.FOREST_DEPTH.far) miss('depth ends: '+F.depthDistance(0)+' / '+F.depthDistance(1));
  let mono=true, prev=-1; for(let i=0;i<=100;i++){ const v=F.depthDistance(i/100); if(v<prev-1e-12) mono=false; prev=v; } n++; if(!mono) miss('depth is not monotonic');
  n++; if(F.depthDistance(0.30)!==F.depthDistance(0.36)) miss('depth is not flat inside a band (0.30 vs 0.36)');
  n++; if(Math.abs(F.forestGround(0,0)-0)>0.2 || F.forestGround(3,-5)===F.forestGround(8,-5)) miss('ground heights unexpected');
  return { cases:n, total:d.length, differences:d };
}
/* RUN 9 (slice 1): THE NIGHT's cycle (core/night.js) — SEAMLESS (every value at t equals t + period, CONTROL: a 1.5-cycle term differs),
   CONTINUOUS (no jump anywhere, the seam included), the first minutes clear, clouds dim the moon and it returns, the moon drifts, the mist
   layers move each its own way; the sleep's depth (exact ends, monotone); every Night mood has a look whose tokens exist in tokens.css */
async function nightCore(){
  const d=[]; let n=0; const miss=s=>d.push(s);
  const N=await import(new URL('../apps/night/pure/cycle.js', import.meta.url).href), P=N.NIGHT.period;
  const flat=o=>[o.phase%1, ...o.moon, o.cover, o.moonLight, ...o.mist, ...o.rise, ...o.clouds.flatMap(c=>[c.u, c.dens, c.y])];
  const diff=(a,b)=>Math.max(...a.map((v,i)=>Math.abs(v-b[i])));
  let worst=0; for(let i=0;i<240;i++){ const t=i*P/240+0.37; worst=Math.max(worst, diff(flat(N.nightAt(t)).slice(1), flat(N.nightAt(t+P)).slice(1)), diff(flat(N.nightAt(t)).slice(1), flat(N.nightAt(t+3*P)).slice(1))); }
  n++; if(worst>1e-9) miss('not seamless: t vs t + period differ by '+worst);
  const ctl=t=>0.5-0.5*Math.cos(1.5*2*Math.PI*t/P); n++; if(!(Math.abs(ctl(100)-ctl(100+P))>0.1)) miss('CONTROL: a 1.5-cycle term matched across the period (the seam test cannot fail)');
  let jump=0, prev=flat(N.nightAt(-0.5)); const series=[];
  for(let t=0;t<=P;t+=0.5){ const o=N.nightAt(t), f=flat(o); jump=Math.max(jump, diff(f.slice(1,9+4), prev.slice(1,9+4))); prev=f; series.push(o); }
  n++; if(jump>0.03) miss('a jump of '+jump.toFixed(4)+' in 0.5 s (moon, light or mist)');
  n++; if(series.slice(0, N.NIGHT.clouds.clear*2).some(o=>o.cover>0)) miss('a cloud in the first '+N.NIGHT.clouds.clear+' s');
  const ml=series.map(o=>o.moonLight), mn=Math.min(...ml); let dims=0; for(let i=1;i<series.length;i++) if(series[i].cover>0.3 && series[i-1].cover<=0.3) dims++;
  n+=3; if(!(mn<=0.45)) miss('the clouds never dim the moon below 0.45 ('+mn.toFixed(3)+')'); if(Math.max(...ml)!==1) miss('the moon never clears fully');
  if(!(dims>=5)) miss('only '+dims+' cloud passes over the moon per night (≥ 5 expected)');
  const xs=series.map(o=>o.moon[0]); n++; if(!(Math.max(...xs)-Math.min(...xs)>=8)) miss('the moon drifts only '+(Math.max(...xs)-Math.min(...xs)).toFixed(2)+' units');
  const L=N.NIGHT.mist.cycles.length, col=k=>series.map(o=>o.mist[k]), mean=a=>a.reduce((x,y)=>x+y,0)/a.length;
  const corr=(a,b)=>{ const ma=mean(a), mb=mean(b); let s=0, sa=0, sb=0; a.forEach((v,i)=>{ s+=(v-ma)*(b[i]-mb); sa+=(v-ma)**2; sb+=(b[i]-mb)**2; }); return s/Math.sqrt(sa*sb); };
  for(let k=0;k<L;k++){ const c=col(k); n++; if(!(Math.max(...c)-Math.min(...c)>=0.6)) miss('mist layer '+k+' moves only '+(Math.max(...c)-Math.min(...c)).toFixed(2)); }
  for(let a=0;a<L;a++) for(let b=a+1;b<L;b++){ n++; const r=corr(col(a),col(b)); if(r>0.95) miss(`mist layers ${a} and ${b} move together (r ${r.toFixed(3)})`); }
  const D0=N.nightDeep(0), D1=N.nightDeep(1); n+=2;
  if(D0.light!==1||D0.flies!==1||D0.motion!==1||D0.mist!==1||D0.sway!==1) miss('sleep 0 changes the night: '+JSON.stringify(D0));
  if(Math.abs(D1.light-0.45)>1e-12||Math.abs(D1.flies-0.4)>1e-12||Math.abs(D1.motion-0.5)>1e-12||Math.abs(D1.mist-1.5)>1e-12) miss('sleep 1: '+JSON.stringify(D1));
  let mono=true, pl=2; for(let i=0;i<=50;i++){ const v=N.nightDeep(i/50).light; if(v>pl+1e-12) mono=false; pl=v; } n++; if(!mono) miss("the sleep depth is not monotone");
  n+=3; if(N.sleepProgress(0,0,5e5)!==0) miss('no timer: progress ≠ 0'); if(N.sleepProgress(0,10,3e5)!==0.5) miss('half of a 10-min timer ≠ 0.5'); if(N.sleepProgress(0,10,9e5)!==1) miss('past the end ≠ 1');
  /* NIGHT-3: the moods' looks are each room's now — row «NIGHT room records» */
  return { cases:n, total:d.length, differences:d };
}
/* NIGHT-3 stage 4: THE MUSIC BED's LAW (apps/night/pure/bed.js) over the forest's recipe, for scales of 5, 6 and 7 degrees, an hour each:
   repeatable, another seed differs (CONTROL); every chord = the preset's voices stacked every other degree, distinct steps, inside the pad range
   (below the tonic, where the playing starts); gaps between chords, glimmer and drift within the recipe; glimmer only in its preset; the Music
   button's cycle; RESPONSE: with the switch OFF your notes change nothing (exact); ON, the chords change at the SAME moments (only which chord —
   never when), and the chords hold more of your notes than with it off (CONTROL: off, the same share as with no notes) */
async function nightBedLaw(){
  const d=[]; let n=0; const miss=s=>d.push(s);
  const L=await import(new URL('../apps/night/pure/bed.js', import.meta.url).href), B=(await import(new URL('../apps/night/rooms/forest/pure/room.js', import.meta.url).href)).FOREST_ROOM.bed;
  const run=(preset, N, seed, played=[], answer=false, sec=3600)=>L.bedStep(L.bedInit(seed), B, B.presets[preset], N, sec, played, answer);
  n++; if(['off','still','drift','glimmer','off'].map((x,i,a)=>i ? L.bedNext(a[i-1])===x : true).some(x=>!x)) miss('the Music button does not cycle off → still → drift → glimmer → off');
  for(const N of [5,6,7]) for(const preset of L.BED_PRESETS){ const P=B.presets[preset], { lo, hi }=L.padRange(B, N), tag=`${preset}, ${N} degrees`;
    const a=run(preset,N,7), b=run(preset,N,7), c=run(preset,N,8); n+=2;
    if(JSON.stringify(a)!==JSON.stringify(b)) miss(tag+': the same seed gave another bed');
    if(JSON.stringify(a)===JSON.stringify(c)) miss('CONTROL '+tag+': another seed gave the same bed');
    const ch=a.filter(e=>e.kind==='chord'), gl=a.filter(e=>e.kind==='glim'), dr=a.filter(e=>e.kind==='drift'); n+=5;
    if(ch.length<3600/P.every[1]-2) miss(`${tag}: only ${ch.length} chords in an hour`);
    for(const e of ch){ const pcs=e.steps.map(x=>((x%N)+N)%N), r=pcs.find(p=>L.chordPcs(p,P.voices,N).every(q=>pcs.includes(q)));
      if(e.steps.length!==P.voices || new Set(e.steps).size!==e.steps.length || e.steps.some(x=>x<lo || x>hi) || r==null){ miss(`${tag}: chord ${JSON.stringify(e.steps)} at ${e.t.toFixed(1)} s (range ${lo}…${hi})`); break; } }
    for(let i=1;i<ch.length;i++){ const g=ch[i].t-ch[i-1].t; if(g<P.every[0]-1e-9 || g>P.every[1]+1e-9){ miss(`${tag}: a gap of ${g.toFixed(2)} s between chords`); break; } }
    if(P.glim ? gl.length<3600/P.glim.every[1]-2 : gl.length) miss(`${tag}: ${gl.length} glimmer notes`);
    if(dr.some(e=>Math.abs(e.k-1)>P.drift.depth+1e-12 || e.v<0 || e.v>=P.voices)) miss(tag+': a drift outside the recipe');
    if(gl.some(e=>!(e.amp>=0.55 && e.amp<=1) || Math.abs(e.pan)>0.7)) miss(tag+': a glimmer note outside its amp / pan'); }
  /* the response */
  { const N=5, mine=[1,3,1,3,1], times=ev=>ev.filter(e=>e.kind==='chord').map(e=>e.t);
    const off0=run('drift',N,11), offP=run('drift',N,11,mine,false), onP=run('drift',N,11,mine,true); n+=2;
    if(JSON.stringify(off0)!==JSON.stringify(offP)) miss('with the response off, your notes changed the bed');
    if(JSON.stringify(times(onP))!==JSON.stringify(times(off0))) miss('with the response on, the chords moved in time — it must change only which chord, never when');
    const share=(answer, pl)=>{ let hit=0, all=0; for(let sd=1; sd<=60; sd++) for(const e of run('drift',N,sd,pl,answer,600)) if(e.kind==='chord'){ const pcs=e.steps.map(x=>((x%N)+N)%N); hit+=mine.filter(p=>pcs.includes(p)).length; all+=mine.length; } return hit/all; };
    const sOn=share(true,mine), sOff=share(false,mine), sNone=share(false,[]); n+=2;
    if(!(sOn>sOff+0.05)) miss(`the response does not lean: your notes are in ${(100*sOn).toFixed(1)} % of the chords' notes with it on, ${(100*sOff).toFixed(1)} % off`);
    if(Math.abs(sOff-sNone)>1e-12) miss('CONTROL: with the response off the share depends on your notes'); }
  return { cases:n, total:d.length, differences:d };
}
/* NIGHT-4: THE MUSIC BED v2's LAW (apps/night/pure/bed2.js) over the forest's recipe, for scales of 5, 6 and 7 degrees, an hour each: repeatable,
   another seed differs (CONTROL); LOOPS — the lengths differ, each voice repeats its own phrase (most loop notes repeat the last cycle's offset and
   step), phrases change now and then (15–55 % of a voice's loops), notes are long and soft and inside the loop register; the COMBINATION never
   repeats (no two 60-s windows hold the same loop notes; CONTROL: equal lengths and no changes must repeat); PAD chords are the scale's own
   degrees rising from the root, inside the pad register, no two tones a step apart; on 5-degree scales (Night's moods) open: a mean span of
   1.2 octaves or more and 75 % of the 3-tone chords at least an octave wide (in 6 or 7 degrees every other degree climbs in thirds); glass and air only where the preset has them; BREATH 5–7.5 swells a minute; the ARC starts sparse, its periods 300–600 s, loops
   sound more where it is full; PRESETS differ (Still lowest and sparsest, no glass or air; Glimmer the most glass); LIGHTER: at most two loop
   voices, no air, at most ¾ of the glass, its voices at their heavy moments (the census' 95th percentile, without the node and its room) at most
   75 % of the full bed's; THE WORK CENSUS's peak
   under its budget (5 % of the laptop's quantum); RESPONSE as v1 (off: your notes
   change nothing; on: every time identical, your notes more often in phrases and chords; CONTROL); a scale-size change keeps the phrases; the
   WAVETABLES are band-limited (CONTROL: one harmonic too many is caught) */
async function nightBed2Law(){
  const d=[]; let n=0; const miss=s=>d.push(s);
  const L=await import(new URL('../apps/night/pure/bed2.js', import.meta.url).href), V1=await import(new URL('../apps/night/pure/bed.js', import.meta.url).href);
  /* BUDGET: the census (laptop µs per quantum, from the measured part costs) at 5 % of the 2,667-µs quantum */
  const R=(await import(new URL('../apps/night/rooms/forest/pure/room.js', import.meta.url).href)).FOREST_ROOM.bed2, BUDGET=133;
  const mod=(s,N)=>((s%N)+N)%N;
  const run=(preset, N, seed, o={})=>{ const P=o.P||R.presets[preset], st=L.bed2Init(seed, o.R||R, P); const ev=L.bed2Step(st, o.R||R, P, N, o.sec||3600, o.played||[], !!o.answer, !!o.light); return { st, ev, P }; };
  const work={};
  for(const N of [5,6,7]) for(const preset of ['still','drift','glimmer']){ const tag=`${preset}, ${N} degrees`, P=R.presets[preset];
    const A=run(preset,N,7), B=run(preset,N,7), C=run(preset,N,8); n+=2;
    if(JSON.stringify(A.ev)!==JSON.stringify(B.ev)) miss(tag+': the same seed gave another bed');
    if(JSON.stringify(A.ev)===JSON.stringify(C.ev)) miss('CONTROL '+tag+': another seed gave the same bed');
    const ev=A.ev, loops=ev.filter(e=>e.kind==='loop'), ch=ev.filter(e=>e.kind==='chord'), gl=ev.filter(e=>e.kind==='glass'), air=ev.filter(e=>e.kind==='air'), br=ev.filter(e=>e.kind==='breath');
    /* loops */
    n+=4; const lens=A.st.loops.map(x=>x.len); if(new Set(lens).size!==lens.length) miss(`${tag}: loop lengths ${lens} are not all different`);
    let rep=0, all=0; for(const Lp of A.st.loops){ const mine=loops.filter(e=>e.v===Lp.v), key=e=>Math.round(((e.t%Lp.len)+Lp.len)%Lp.len*100)+':'+e.step, byCycle=new Map();
      for(const e of mine){ const c=Math.floor(e.t/Lp.len+1e-9); if(!byCycle.has(c)) byCycle.set(c,new Set()); byCycle.get(c).add(key(e)); }
      for(const e of mine){ const c=Math.floor(e.t/Lp.len+1e-9), prev=byCycle.get(c-1); if(!prev) continue; all++; if(prev.has(key(e))) rep++; }
      const share=Lp.changes/Math.max(1,Lp.cycles-1); if(Lp.cycles>8 && (share<0.15 || share>0.55)){ miss(`${tag}: loop ${Lp.v} changed its phrase in ${(100*share).toFixed(0)} % of ${Lp.cycles} loops`); break; } }
    if(all && rep/all<0.6) miss(`${tag}: only ${(100*rep/all).toFixed(0)} % of loop notes repeat the last loop's note`);
    const reg=L.bed2Reg(P.loopReg, N); if(loops.some(e=>e.step<reg.lo || e.step>reg.hi || e.a<1 || e.a+e.h+e.r<4 || e.amp<0.7-1e-9 || e.amp>1)) miss(`${tag}: a loop note outside its register (${reg.lo}…${reg.hi}) or not long and soft`);
    { const sig=new Map(); let same=0; for(let w=0; w+60<=3600; w+=30){ const inW=loops.filter(e=>e.t>=w && e.t<w+60); if(inW.length<2) continue; const k=inW.map(e=>(e.t-w).toFixed(2)+'/'+e.v+'/'+e.step).join(); if(sig.has(k)) same++; else sig.set(k,w); }
      if(same) miss(`${tag}: ${same} 60-s windows repeat an earlier window's loop notes`); }
    /* pad */
    n+=3; const pr=L.bed2Reg(P.padReg, N); let bad=null, gapBad=null, wide=0, many=0, close=0, span=0;
    for(const e of ch){ const s=e.steps, root=mod(s[0],N), T=s.length, pcs=V1.chordPcs(root,T,N);
      if(T<P.padTones[0] || T>P.padTones[1] || s.some((x,i)=>mod(x,N)!==pcs[i]) || s.some(x=>x<pr.lo || x>pr.hi) || s.some((x,i)=>i && x<=s[i-1]) || s[0]>pr.lo+N-1){ bad=e; break; }
      span+=(s[T-1]-s[0])/N; if(T>=3){ many++; if(s[T-1]-s[0]>=N) wide++; } if(s.some((x,i)=>i && x-s[i-1]<2)) close++; }
    for(let i=1;i<ch.length;i++){ const g=ch[i].t-ch[i-1].t; if(g<P.every[0]-1e-9 || g>P.every[1]+1e-9){ gapBad=g; break; } }
    if(bad) miss(`${tag}: chord ${JSON.stringify(bad.steps)} at ${bad.t.toFixed(1)} s is not the scale's degrees, rising from the root in ${pr.lo}…${pr.hi}`);
    /* openness on Night's pentatonic moods; on any scale: no clusters */
    if((N===5 && ((many && wide/many<0.75) || span/Math.max(1,ch.length)<(P.padTones[1]>=3 ? 1.2 : 0.6))) || close/Math.max(1,ch.length)>0.05) miss(`${tag}: not open: ${wide}/${many} chords of 3+ tones span an octave, ${close} have two tones a step apart, mean span ${(span/Math.max(1,ch.length)).toFixed(2)} octaves`);
    if(gapBad!=null || ch.length<3600/P.every[1]-2) miss(`${tag}: ${ch.length} chords, a gap of ${gapBad}`);
    /* glass, air, breath, arc */
    n+=4; if(!P.glass ? gl.length : gl.length<3600/(P.glass.every[1]*1.35)) miss(`${tag}: ${gl.length} glass notes`);
    if(P.air ? !air.some(e=>e.lvl>0) : air.some(e=>e.lvl>0)) miss(`${tag}: the air does not follow the preset (${P.air})`);
    { const swells=br.length/2/60; if(swells<5 || swells>7.5) miss(`${tag}: ${swells.toFixed(2)} breaths a minute`); }
    { const ends=A.st.arc.ends, per=ends.slice(1).map((x,i)=>x-ends[i]), d0=L.bed2Density(A.st,0,P.arcDepth);
      if(Math.abs(d0-(1-P.arcDepth))>1e-9 || per.some(p=>p<300-1e-9 || p>600+1e-9)) miss(`${tag}: the arc starts at ${d0.toFixed(3)}, periods ${per.map(p=>p.toFixed(0))}`);
      const rate=hi=>{ let c=0, s=0; for(let t=0;t<3600;t+=5){ const dd=L.bed2Density(A.st,t,P.arcDepth); if((dd>=1-P.arcDepth/2)===hi){ s+=5; c+=loops.filter(e=>e.t>=t && e.t<t+5).length; } } return c/Math.max(1,s); };
      n++; if(P.loops>1 && !(rate(true)>rate(false)*1.15)) miss(`${tag}: loops do not sound more where the arc is full (${rate(true).toFixed(3)} vs ${rate(false).toFixed(3)} a second)`); }
    /* lighter and the work census */
    const Li=run(preset,N,7,{ light:true }), wf=L.bed2Work(A.ev,3600), wl=L.bed2Work(Li.ev,3600,{ light:true }); n+=3;
    if(Li.ev.some(e=>e.kind==='loop' && e.v>=R.lighter.loops) || Li.ev.some(e=>e.kind==='air' && e.lvl>0)) miss(`${tag}: Lighter keeps more than ${R.lighter.loops} loops or the air`);
    if(gl.length && Li.ev.filter(e=>e.kind==='glass').length>0.75*gl.length) miss(`${tag}: Lighter keeps ${Li.ev.filter(e=>e.kind==='glass').length} of ${gl.length} glass notes`);
    { const fx=L.BED2_WORK.fixed, vl=wl.p95-fx, vf=wf.p95-fx;   // Lighter = fewer loops and layers: its voices (the census without the node and its room) at the heavy moments
      if(!(vl<=0.75*vf) && P.loops>R.lighter.loops) miss(`${tag}: Lighter's voices at their heavy moments (95th percentile) ${vl.toFixed(1)} µs are not ≤ 75 % of ${vf.toFixed(1)}`); }
    n++; if(wf.peak>BUDGET) miss(`${tag}: the work census peaks at ${wf.peak.toFixed(0)}, over the budget ${BUDGET}`);
    if(N===5) work[preset]={ full:wf.mean.toFixed(1), p95:wf.p95.toFixed(1), peak:wf.peak.toFixed(1), light:wl.mean.toFixed(1), lightP95:wl.p95.toFixed(1), lightPeak:wl.peak.toFixed(1) }; }
  /* the presets' characters (5 degrees) */
  { const S=run('still',5,7).ev, D=run('drift',5,7).ev, G=run('glimmer',5,7).ev, mean=a=>a.reduce((x,y)=>x+y,0)/Math.max(1,a.length), lp=a=>a.filter(e=>e.kind==='loop'); n+=3;
    const hS=mean(lp(S).map(e=>e.step)), hD=mean(lp(D).map(e=>e.step)), hG=mean(lp(G).map(e=>e.step));
    if(!(hS<hD && hD<hG)) miss(`the presets' loop heights are not Still < Drift < Glimmer: ${hS.toFixed(2)} / ${hD.toFixed(2)} / ${hG.toFixed(2)}`);
    if(!(lp(S).length<lp(D).length)) miss(`Still is not sparser than Drift: ${lp(S).length} vs ${lp(D).length} loop notes an hour`);
    if(!(G.filter(e=>e.kind==='glass').length>D.filter(e=>e.kind==='glass').length)) miss('Glimmer has no more glass than Drift'); }
  /* the response */
  { const N=5, mine=[1,3,1,3,1], times=ev=>ev.map(e=>e.kind+'@'+e.t.toFixed(9)).join();
    const off0=run('drift',N,11).ev, offP=run('drift',N,11,{ played:mine }).ev, onP=run('drift',N,11,{ played:mine, answer:true }).ev; n+=2;
    if(JSON.stringify(off0)!==JSON.stringify(offP)) miss('with the response off, your notes changed the bed');
    if(times(onP)!==times(off0)) miss('with the response on, an event moved in time — it must change only which notes, never when');
    const share=(answer, pl)=>{ let hit=0, all=0; for(let sd=1; sd<=40; sd++) for(const e of run('drift',N,sd,{ played:pl, answer, sec:600 }).ev){ const st= e.kind==='loop' ? [e.step] : e.kind==='chord' ? e.steps : null; if(!st) continue; for(const s of st){ all++; if(mine.includes(mod(s,N))) hit++; } } return hit/all; };
    const sOn=share(true,mine), sOff=share(false,mine), sNone=share(false,[]); n+=2;
    if(!(sOn>sOff+0.03)) miss(`the response does not lean: your notes are ${(100*sOn).toFixed(1)} % of the bed's notes with it on, ${(100*sOff).toFixed(1)} % off`);
    if(Math.abs(sOff-sNone)>1e-12) miss('CONTROL: with the response off the share depends on your notes'); }
  /* CONTROL for the no-repeat check: equal loop lengths and no phrase changes must repeat */
  { const R2=JSON.parse(JSON.stringify(R)); R2.loops.vary=0; R2.loops.renew=0; const P2={ ...R2.presets.drift, loopLen:[20,20,20,20], arcDepth:0 };
    const ev=run('drift',5,7,{ R:R2, P:P2, sec:1200 }).ev.filter(e=>e.kind==='loop'); let same=0; const sig=new Set();
    for(let w=0; w+60<=1200; w+=20){ const k=ev.filter(e=>e.t>=w && e.t<w+60).map(e=>(e.t-w).toFixed(2)+'/'+e.v+'/'+e.step).join(); if(k && sig.has(k)) same++; sig.add(k); }
    n++; if(!same) miss('CONTROL: equal loop lengths without changes did not repeat — the no-repeat check cannot fail'); }
  /* a scale-size change keeps the phrases (5 → 7 degrees at 300 s): every loop note after it lies in its voice's 7-degree register, and a voice
     that did not change its phrase plays its stored steps, folded into that register */
  { const P=R.presets.drift, st=L.bed2Init(21, R, P); L.bed2Step(st, R, P, 5, 300); const kept=st.loops.map(x=>({ steps:x.phrase ? x.phrase.map(q=>q.step) : null, ch:x.changes }));
    const after=L.bed2Step(st, R, P, 7, 420).filter(e=>e.kind==='loop'); let bad=0, same=0;
    for(const e of after){ const reg=L.bed2LoopReg(P, e.v, 7), K=kept[e.v]; if(e.step<reg.lo || e.step>reg.hi){ bad++; continue; }
      if(K.steps && st.loops[e.v].changes===K.ch){ if(K.steps.some(s=>L.bed2Fold(s, reg.lo, reg.hi, 7)===e.step)) same++; else bad++; } }
    n++; if(bad || !same) miss(`a scale-size change: ${bad} loop notes off their phrase or register, ${same} kept`); }
  /* the wavetables: band-limited (energy above the zone's last harmonic); CONTROL: a table with harmonics past the limit is caught */
  { const T=L.bed2Tables(48000), N=T.size, over=(t, fromK)=>{ let e=0, tot=0; for(let k=1;k<200;k++){ let re=0, im=0; for(let i=0;i<N;i+=1){ re+=t[i]*Math.cos(2*Math.PI*k*i/N); im+=t[i]*Math.sin(2*Math.PI*k*i/N); } const p=re*re+im*im; tot+=p; if(k>=fromK) e+=p; } return e/tot; };
    for(const z of [3,5]){ const H=Math.max(1, Math.min(64, Math.floor(0.45*48000/T.zones[z]))); n++; if(over(T.saw[z], H+1)>1e-9) miss(`wavetable zone ${z} has energy above harmonic ${H}`); if(T.saw[z][N]!==T.saw[z][0]) miss(`wavetable zone ${z}: no guard sample`); }
    const bad=new Float32Array(N+1); for(let i=0;i<N;i++) for(let k=1;k<=30;k++) bad[i]+=Math.sin(2*Math.PI*k*i/N)/k; n++;
    if(!(over(bad, 25)>1e-4)) miss('CONTROL: a table with 30 harmonics read as band-limited at 24 — the check cannot fail'); }
  return { cases:n, total:d.length, differences:d, notes:['work census (laptop µs per quantum, 5 degrees, an hour): '+Object.entries(work).map(([k,w])=>`${k} ${w.full} (95 % ${w.p95}, peak ${w.peak}; Lighter ${w.light}, 95 % ${w.lightP95}, peak ${w.lightPeak})`).join(' · ')+`; the gate ${BUDGET} µs = 5 %`] };
}
/* NIGHT-3: THE ROOM RECORDS — every room of the catalogue is valid (apps/night/pure/room.js) against this app's modes, the ids are the pinned list,
   every look's tokens are in night.css, every Night mood has a look, an unknown mood falls back to the room's default look; CONTROLS: each damage
   of ROOM_DAMAGES is refused with a line naming its field */
async function nightRooms(){
  const d=[]; let n=0; const miss=s=>d.push(s), fs=await import('node:fs'), rd=f=>fs.readFileSync(new URL('../'+f, import.meta.url),'utf8');
  const V=await import(new URL('../apps/night/pure/room.js', import.meta.url).href), F=(await import(new URL('../apps/night/rooms/forest/pure/room.js', import.meta.url).href)).FOREST_ROOM;
  const RN=(await import(new URL('../apps/night/rooms/rain/pure/room.js', import.meta.url).href)).RAIN_ROOM;   // RAIN-R1: the rain a real room
  const known={ modes:JSON.parse(rd('core/data/index.json')).modes }, prof=JSON.parse(rd('apps/night/data/night.json')), css=rd('apps/night/night.css'), recs=[F, RN];
  n++; if(JSON.stringify(recs.map(r=>r.id))!==JSON.stringify(V.ROOM_IDS)) miss(`the rooms ${recs.map(r=>r.id)} are not the pinned ids ${V.ROOM_IDS}`);
  for(const r of recs){ n++; const why=V.checkRoom(r, known); if(why) miss(r.id+': '+why);
    for(const [k,L] of Object.entries(r.looks)) for(const tn of Object.values(L.tokens)){ n++; if(!new RegExp('--cv-'+tn+':').test(css)) miss(`${r.id} look ${k}: no token --cv-${tn} in night.css`); }
    for(const m of r.music ? Object.keys(r.moods) : prof.moods){ n++; if(!r.moods[m] || !r.looks[r.moods[m]]) miss(`${r.id}: the mood ${m} has no look`); }   // RAIN-R1: a room with its own music offers its own moods
    n++; if(V.roomLook(r,'no-such-mood')!==r.looks[r.look]) miss(`CONTROL ${r.id}: an unknown mood does not fall back to the default look`); }
  for(const [field, dmg] of V.ROOM_DAMAGES){ const r=JSON.parse(JSON.stringify(F)); dmg(r); n++; const why=V.checkRoom(r, known);
    if(!why || !why.startsWith(field)) miss(`CONTROL: the damage «${field}» was ${why ? 'refused as «'+why+'»' : 'accepted'}`); }
  return { cases:n, total:d.length, differences:d };
}
/* RUN 9 (slice 2): THE FOREST'S LIFE (core/forestlife.js + the fireflies' call / scatter) — the stream's line is smooth, crosses the aisle,
   its nearest point is right (vs a brute-force resampling); the mushrooms' and flowers' places are seeded (CONTROL another seed differs), in
   the aisle, never in the water; the pulse falls with distance; a ring list fills free slots, then replaces the OLDEST, and ages out (CONTROL
   without ageing they stay); the fireflies GATHER to a calling light (≥ 1.5× near it after 12 s) and SCATTER slowly when it stops calling
   (their mean distance grows vs a light that keeps them) — CONTROL a light without call / scatter is exactly the old step */
async function lifeCore(){
  const d=[]; let n=0; const miss=s=>d.push(s);
  const Li=await import(new URL('../apps/night/rooms/forest/pure/forestlife.js', import.meta.url).href), Fl=await import(new URL('../apps/night/rooms/forest/pure/fireflies.js', import.meta.url).href), S=Li.STREAM, L=Li.STREAM_LINE;
  n++; if(L.length!==S.seg+1) miss('stream line has '+L.length+' points');
  let gap=0; for(let i=1;i<L.length;i++) gap=Math.max(gap, Math.hypot(L[i].x-L[i-1].x, L[i].z-L[i-1].z)); n++; if(gap>0.5) miss('stream line step '+gap.toFixed(3));
  n+=2; if(Math.hypot(L[0].x-S.pts[0][0], L[0].z-S.pts[0][1])>1e-9 || Math.hypot(L[L.length-1].x-S.pts[S.pts.length-1][0], L[L.length-1].z-S.pts[S.pts.length-1][1])>1e-9) miss('stream ends are not its first / last points');
  if(!(Li.streamNear(0,0).d<1)) miss('the stream does not cross the aisle near (0, 0): '+Li.streamNear(0,0).d.toFixed(2));
  const fine=Array.from({ length:3001 }, (_,i)=>Li.streamAt(i/3000)); let worst=0;
  for(let k=0;k<60;k++){ const x=-10+k*0.37, z=3-((k*7)%16); const q=Li.streamNear(x,z), b=Math.min(...fine.map(p=>Math.hypot(p.x-x, p.z-z))); worst=Math.max(worst, Math.abs(q.d-b)); }
  n++; if(worst>0.03) miss('streamNear off by '+worst.toFixed(3)+' vs brute force');
  const P1=Li.lifePlaces(), P2=Li.lifePlaces(), P3=Li.lifePlaces(Li.LIFE.shrooms, Li.LIFE.blooms, 7); n+=3;
  if(JSON.stringify(P1)!==JSON.stringify(P2)) miss('two place sets from one seed differ'); if(JSON.stringify(P1)===JSON.stringify(P3)) miss('CONTROL: another seed gave the same places');
  if(P1.filter(p=>p.kind==='shroom').length!==Li.LIFE.shrooms || P1.filter(p=>p.kind==='bloom').length!==Li.LIFE.blooms) miss('counts '+P1.length);
  for(const p of P1){ n++; if(Li.streamNear(p.x,p.z).d<S.half+0.25 || Math.abs(p.x)>6.6 || p.z>1.1 || p.z<-13.1 || Math.hypot(p.x,p.z-5.5)<2.4) miss('a place out of bounds or in the water: '+JSON.stringify(p)); }
  n+=3; if(Li.pulseOf(1,1,1,1,0.8)!==0.8) miss('pulse at the light ≠ vel'); if(Math.abs(Li.pulseOf(Li.LIFE.reach,0,0,0,1)-Math.exp(-0.5))>1e-12) miss('pulse at reach'); if(!(Li.pulseOf(10,0,0,0,1)<1e-3)) miss('pulse far');
  const R=Li.ringsNew(3); Li.ringAdd(R,0,0,1,1); Li.ringAdd(R,1,0,2,1); Li.ringAdd(R,2,0,3,1); const s4=Li.ringAdd(R,3,0,4,1); n+=3;
  if(!(s4.x===3 && R.filter(r=>r.t0===1).length===0)) miss('a full list did not replace the oldest');
  if(Li.ringsAge(R, 5.5, 3)!==2) miss('ageing: '+R.map(r=>r.t0).join(','));
  const R2=Li.ringsNew(2); Li.ringAdd(R2,0,0,1,1); if(R2.filter(r=>r.t0>=0).length!==1) miss('CONTROL: an unaged list lost a ring');
  /* the fireflies' call and scatter */
  const near=(A,L0,r)=>A.filter(q=>Math.hypot(q.p[0]-L0.x, q.p[1]-L0.y, q.p[2]-L0.z)<r).length, mean=(A,L0)=>A.reduce((s,q)=>s+Math.hypot(q.p[0]-L0.x, q.p[1]-L0.y, q.p[2]-L0.z),0)/A.length;
  const L0={ x:0.5, y:1.4, z:-2.5, on:1 }, run=(call, n0, A=Fl.fliesInit(), t0=0)=>{ for(let i=0;i<n0;i++) Fl.fliesStep(A, [{ ...L0, ...call }], 1/60, t0+i/60); return A; };
  const a0=run({}, 720), a1=run({ call:1 }, 720), nb=near(a0,L0,3), nc=near(a1,L0,3); n++;
  if(!(nc>=Math.max(4, 1.5*nb))) miss(`a calling light gathers ${nc} within 3 (not calling ${nb}) — ≥ 1.5× expected`);
  const keep=run({ call:1 }, 600, run({ call:1 }, 720), 12), sc=run({ scatter:1 }, 600, run({ call:1 }, 720), 12), mk=mean(keep,L0), ms=mean(sc,L0); n++;
  if(!(ms>mk*1.3)) miss(`scattering: mean distance ${ms.toFixed(2)} vs kept ${mk.toFixed(2)} (≥ 1.3× expected)`);
  const h=A=>JSON.stringify(A.map(q=>q.p.map(v=>Math.round(v*1e9)))); n++; if(h(run({}, 300))!==h(run({ call:0, scatter:0 }, 300))) miss('CONTROL: call 0 / scatter 0 is not the old step');
  return { cases:n, total:d.length, differences:d };
}
/* NIGHT-6 slice 1: THE FOREST ANSWERS (apps/night/rooms/forest/pure/answers.js, apps/night/pure/heard.js). Dew: each level's count, inside its
   band, never in the stream or under the eye, repeatable (CONTROL another seed differs); its light near ≥ 5× far, glint raises it, the light off
   gives 0 (CONTROL: on gives more). Webs beside the trunks given: off the aisle, inside the band, each beside its own trunk (CONTROL a web at the
   aisle is caught); none without trunks. A note's stream ring: full at the water, fainter away, none past the reach. The envelope: 0 before and
   after, 1 at its peak, never above. The bed's clusters: disjoint, near their first, the farthest first (CONTROL r 0: one each). Heard: an event
   lands at the output time; the CONTROL that ignores the output latency is early by it, more than one 30-fps frame. */
async function forestAnswersCore(){
  const d=[], notes=[]; let n=0; const miss=s=>d.push(s);
  const A=await import(new URL('../apps/night/rooms/forest/pure/answers.js', import.meta.url).href), Li=await import(new URL('../apps/night/rooms/forest/pure/forestlife.js', import.meta.url).href);
  const H=await import(new URL('../apps/night/pure/heard.js', import.meta.url).href), FR=(await import(new URL('../apps/night/rooms/forest/pure/room.js', import.meta.url).href)).FOREST_ROOM, D=A.ANSWERS.dew, W=A.ANSWERS.webs;
  for(const lv of ['full','reduced']){ const want=FR.levels[lv].dew, p=A.dewPlaces(want); let bad=0; n+=2;
    if(p.n!==want) miss(`${lv}: ${p.n} dew points (${want} wanted)`);
    for(let i=0;i<p.n;i++){ const x=p.pos[i*3], z=p.pos[i*3+2]; if(Math.hypot(x-D.cam[0], z-D.cam[1])<D.camR || Li.streamNear(x,z).d<Li.STREAM.half+0.1 || Math.abs(x)>D.x || z>D.zNear || z<D.zFar) bad++; }
    if(bad) miss(`${lv}: ${bad} dew points out of their band, in the water or under the eye`); }
  { const a=A.dewPlaces(200), b=A.dewPlaces(200), c=A.dewPlaces(200, 7), h=x=>Array.from(x.pos).join(); n+=2; if(h(a)!==h(b)) miss('dew: one seed gave two sets'); if(h(a)===h(c)) miss('CONTROL dew: another seed gave the same set'); }
  { const near=A.dewLight(0.3,1,0,1), far=A.dewLight(3,1,0,1), gl=A.dewLight(0.3,1,1,1), off=A.dewLight(0.3,0,1,1); n+=4;
    if(!(near>=5*far)) miss(`dew: near ${near.toFixed(3)} vs far ${far.toFixed(3)}`); if(!(gl>near)) miss('dew: a glint does not raise it'); if(off!==0) miss('dew: the light off gives '+off); if(!(near>0)) miss('CONTROL dew: the light on gives nothing');
    const wn=A.webLight(0.4,1,0), wf=A.webLight(4,1,0), wo=A.webLight(0.4,0,1); n+=3; if(!(wn>=5*wf)) miss(`webs: near ${wn.toFixed(3)} vs far ${wf.toFixed(3)}`); if(wo!==0) miss('webs: the light off gives '+wo); if(!(A.webLight(0.4,1,1)>wn)) miss('webs: a glint does not raise it'); }
  { const trunks=[[-2.1,-2.2,0.34],[2.5,-4.6,0.42],[-1.3,-8.2,0.3],[3.6,0.4,0.28],[-4.2,-5,0.5],[1.1,-11.5,0.36],[-3.3,1.2,0.22],[4.6,-9,0.46],[0,-3,0.3],[9,-2,0.4],[-2,-20,0.4]];
    const ok=(w,t)=>Math.abs(w.x)>=W.aisle-1e-9 && Math.abs(w.x)<=W.xMax+1e-9 && w.z<=W.zNear+0.25 && w.z>=W.zFar-0.25 && t.some(([x,z,r])=>Math.abs(Math.abs(w.x-x)-(r+w.s/2))<=W.off[1]+1e-9 && Math.abs(Math.abs(w.x-x)-(r+w.s/2))>=W.off[0]-1e-9 && Math.abs(w.z-z)<=0.25+1e-9);
    const ws=A.webPlaces(9, trunks); n+=3; notes.push(`webs beside 11 test trunks: ${ws.length} of 9 asked`);
    if(!(ws.length>=5 && ws.length<=9)) miss(`webs: ${ws.length} placed beside 11 trunks`); const bad=ws.filter(w=>!ok(w, trunks)); if(bad.length) miss('webs off their trunk or band: '+JSON.stringify(bad[0]));
    if(ok({ x:0, z:-3, s:0.5 }, trunks)) miss('CONTROL webs: a web at the aisle passed'); n++; if(A.webPlaces(9, []).length) miss('webs without trunks'); }
  { const R=A.ANSWERS.ring; n+=4; if(Math.abs(A.noteRingAmp(0,1)-R.amp)>1e-12) miss('the stream ring at the water ≠ its amp'); if(Math.abs(A.noteRingAmp(R.reach,1)-R.amp/Math.E)>1e-12) miss('the stream ring at the reach ≠ amp / e');
    if(A.noteRingAmp(2.5*R.reach,1)!==0) miss('a stream ring far from the water'); if(A.noteRingAmp(0,0)!==0) miss('a stream ring at velocity 0'); }
  { const e=a=>A.swellAt(a, 1.5, 0.5, 4); n+=4; if(e(-0.1)!==0 || e(6.01)!==0) miss('the envelope is not 0 outside'); if(Math.abs(e(1.5)-1)>1e-12 || Math.abs(e(1.9)-1)>1e-12) miss('the envelope is not 1 at its peak');
    let mono=true, prev=-1, mx=0; for(let a=0;a<=1.5;a+=0.01){ const v=e(a); if(v<prev-1e-12) mono=false; prev=v; } for(let a=0;a<=6;a+=0.01) mx=Math.max(mx, e(a)); if(!mono) miss('the envelope does not rise steadily'); if(mx>1+1e-12) miss('the envelope above 1'); }
  { const P=Li.lifePlaces(), C=A.bedClusters(P), all=C.flat(); n+=4;
    if(C.length!==A.ANSWERS.bed.loop.clusters) miss(`${C.length} bed clusters (${A.ANSWERS.bed.loop.clusters} wanted)`);
    if(new Set(all).size!==all.length || all.some(i=>P[i].kind!=='shroom')) miss('the bed clusters overlap or hold a flower');
    if(C.some(c=>c.some(i=>Math.hypot(P[i].x-P[c[0]].x, P[i].z-P[c[0]].z)>A.ANSWERS.bed.loop.r+1e-9))) miss('a cluster member is far from its first');
    const zs=C.map(c=>P[c[0]].z); if(zs.some((z,i)=>i && z<zs[i-1])) miss('the clusters are not farthest first: '+zs.map(z=>z.toFixed(2)).join(' '));
    n++; if(A.bedClusters(P, 4, 0).some(c=>c.length!==1)) miss('CONTROL: clusters of radius 0 hold more than one');
    notes.push('the bed\'s clusters: '+C.map(c=>`${c.length} at z ${P[c[0]].z.toFixed(1)}`).join(', ')); }
  { const ck={ ctx:10, perf:5000, now:10.15, nowPerf:5000 }, h=H.heardMs(ck, 10.5), c=H.heardMs(ck, 10.5, true); n+=2;
    if(Math.abs(h-5500)>1e-9) miss('heard: '+h+' ms (5500 expected)'); if(!(h-c>1000/30)) miss(`CONTROL heard: ignoring the output latency lands ${(h-c).toFixed(1)} ms early (more than one 30-fps frame expected)`); }
  return { cases:n, total:d.length, differences:d, notes };
}
/* NIGHT-6 slice 2: THE FIREFLIES FOLLOW THE MELODY (apps/night/rooms/forest/pure/fireflies.js). holdK and rateK at their marks; no melody input
   (absent, or 0) is exactly the old step; a long note (hold 1, 12 s, a calling light) brings the near flies ≥ 20 % closer, slower, their glow in
   step (spread ≤ half); fast playing (rate 1) takes them ≥ 15 % further out and quicker; CONTROL — the old law (the inputs stripped) meets
   neither; fliesDart: the n nearest within reach gain exactly speed × s outwards, nobody else moves, s 0 moves nothing. */
async function forestMelodyCore(){
  const d=[], notes=[]; let n=0; const miss=s=>d.push(s), Fl=await import(new URL('../apps/night/rooms/forest/pure/fireflies.js', import.meta.url).href), C=Fl.FOREST_FLIES, M=C.melody;
  n+=4; if(Fl.holdK(0)!==0 || Fl.holdK(M.hold.from)!==0) miss('holdK below its start is not 0'); if(Fl.holdK(M.hold.full)!==1) miss('holdK at its full is not 1');
  if(Math.abs(Fl.holdK((M.hold.from+M.hold.full)/2)-0.5)>1e-12) miss('holdK half-way is not 0.5'); if(!(Fl.holdK(10)===1)) miss('holdK above full is not 1');
  { const at=(k,t=10)=>Array.from({ length:k }, (_,i)=>t-i*(M.rate.window/k)*0.999); n+=4;
    if(Fl.rateK(at(2),10)!==0) miss('rateK of 1 note a second is not 0'); if(Fl.rateK(at(M.rate.full*M.rate.window),10)!==1) miss('rateK at its full is not 1');
    if(!(Fl.rateK(at(6),10)>0 && Fl.rateK(at(6),10)<1)) miss('rateK of 3 notes a second is not between'); if(Fl.rateK([1,2,3,4,5,6,7,8,9,9.5].map(x=>x-20),10)!==0) miss('rateK counted notes outside its window'); }
  const L0={ x:0.5, y:1.4, z:-2.5, on:1 }, run=(extra, steps, strip=false)=>{ const A=Fl.fliesInit(); for(let i=0;i<steps;i++){ const L={ ...L0, call:1, ...extra }; if(strip){ delete L.hold; delete L.rate; } Fl.fliesStep(A, [L], 1/60, i/60); } return A; };
  const near=A=>A.filter(q=>Math.hypot(q.p[0]-L0.x, q.p[1]-L0.y, q.p[2]-L0.z)<C.reach), mean=a=>a.reduce((x,y)=>x+y,0)/Math.max(1,a.length);
  const dist=A=>mean(near(A).map(q=>Math.hypot(q.p[0]-L0.x, q.p[1]-L0.y, q.p[2]-L0.z))), speed=A=>mean(near(A).map(q=>Math.hypot(...q.v))), spread=A=>{ const g=near(A).map(q=>q.glow), m=mean(g); return Math.sqrt(mean(g.map(x=>(x-m)**2))); };
  const h=A=>JSON.stringify(A.map(q=>q.p.map(v=>Math.round(v*1e9)))); n++; if(h(run({},600))!==h(run({ hold:0, rate:0 },600))) miss('hold 0 / rate 0 is not the old step');
  const B=run({},720), H=run({ hold:1 },720), R=run({ rate:1 },720), Hs=run({ hold:1 },720,true), Rs=run({ rate:1 },720,true); n+=5;
  if(!(dist(H)<=0.8*dist(B))) miss(`a long note: the near flies ${dist(H).toFixed(2)} from the light (without ${dist(B).toFixed(2)}; ≥ 20 % closer expected)`);
  if(!(speed(H)<speed(B))) miss(`a long note: the near flies move ${speed(H).toFixed(3)} (without ${speed(B).toFixed(3)}; slower expected)`);
  if(!(spread(H)<=0.5*spread(B))) miss(`a long note: their glow spreads ${spread(H).toFixed(3)} (without ${spread(B).toFixed(3)}; in step expected)`);
  if(!(dist(R)>=1.15*dist(B))) miss(`fast playing: the near flies ${dist(R).toFixed(2)} from the light (without ${dist(B).toFixed(2)}; ≥ 15 % further expected)`);
  if(!(speed(R)>speed(B))) miss(`fast playing: the near flies move ${speed(R).toFixed(3)} (without ${speed(B).toFixed(3)}; quicker expected)`);
  n+=2; if(dist(Hs)<=0.8*dist(B) || spread(Hs)<=0.5*spread(B)) miss('CONTROL: the old law (hold stripped) passed the long-note cases'); if(dist(Rs)>=1.15*dist(B)) miss('CONTROL: the old law (rate stripped) passed the fast-playing case');
  notes.push(`near flies, mean distance / speed / glow spread: plain ${dist(B).toFixed(2)} / ${speed(B).toFixed(3)} / ${spread(B).toFixed(3)} · a long note ${dist(H).toFixed(2)} / ${speed(H).toFixed(3)} / ${spread(H).toFixed(3)} · fast playing ${dist(R).toFixed(2)} / ${speed(R).toFixed(3)}`);
  { const A=run({},720), before=A.map(q=>({ p:q.p.slice(), v:q.v.slice() })), ids=Fl.fliesDart(A, L0, 1), Dd=M.dart; n+=4;
    const dl=i=>Math.hypot(before[i].p[0]-L0.x, before[i].p[1]-L0.y, before[i].p[2]-L0.z), inReach=before.map((q,i)=>i).filter(i=>dl(i)<Dd.reach);
    if(ids.length!==Math.min(Dd.n, inReach.length)) miss(`a dart moved ${ids.length} flies (${Math.min(Dd.n, inReach.length)} expected)`);
    if(inReach.some(i=>!ids.includes(i) && ids.some(j=>dl(j)>dl(i)))) miss('a dart moved a fly while a nearer one stayed');
    if(ids.some(i=>{ const u=before[i].p.map((v,a)=>(v-[L0.x,L0.y,L0.z][a])/Math.max(dl(i),0.05)), gain=A[i].v.reduce((s2,v,a)=>s2+(v-before[i].v[a])*u[a],0); return Math.abs(gain-Dd.speed)>1e-9; })) miss('a dart did not add exactly its speed outwards');
    if(A.some((q,i)=>!ids.includes(i) && q.v.some((v,a)=>v!==before[i].v[a]))) miss('a dart moved a fly it did not choose');
    const B2=run({},720), b2=h(B2), v2=JSON.stringify(B2.map(q=>q.v)); n++; if(Fl.fliesDart(B2, L0, 0).length || h(B2)!==b2 || JSON.stringify(B2.map(q=>q.v))!==v2) miss('a dart of strength 0 moved something'); }
  return { cases:n, total:d.length, differences:d, notes };
}
/* NIGHT-6 slice 3: THE FOREST FLOOR's places (apps/night/rooms/forest/pure/floor.js) at each level's counts beside the forest's fixed trunks and
   a few ferns: every species gets its count; no plant in the water (sedges on the bank only), none within 1.2 m of the eye, nettles near a
   trunk, fine ferns away from today's ferns; damp-lovers (sorrel) sit damper and light-lovers (anemone) lighter — CONTROL: the same places with
   their species shuffled show neither; repeatable, another seed differs (CONTROL); the sheet's cells inside it, apart, their uv inside 0…1. */
async function forestFloorCore(){
  const d=[], notes=[]; let n=0; const miss=s=>d.push(s), Fp=await import(new URL('../apps/night/rooms/forest/pure/floor.js', import.meta.url).href), Li=await import(new URL('../apps/night/rooms/forest/pure/forestlife.js', import.meta.url).href);
  const FR=(await import(new URL('../apps/night/rooms/forest/pure/room.js', import.meta.url).href)).FOREST_ROOM, K=Fp.FLOOR;
  const trunks=[[-2.1,-2.2,0.34],[2.5,-4.6,0.42],[-1.3,-8.2,0.3],[3.6,0.4,0.28],[-4.2,-5,0.5],[1.1,-11.5,0.36],[-3.3,1.2,0.22],[4.6,-9,0.46],[-7,-12,0.4],[8,-3,0.35],[6,-15,0.4]], ferns=[[-3,0,1],[2,-6,1],[0.5,-1.5,0.8]];
  const KEYS=[...Fp.HERBS, 'fern2'], mean=a=>a.reduce((x,y)=>x+y,0)/Math.max(1,a.length);
  for(const lv of ['full','reduced']){ const L=FR.levels[lv], want={}; for(const k of KEYS) want[k]=L[k]; const P=Fp.floorPlaces(want, trunks, ferns), by={}; for(const p of P) by[p.sp]=(by[p.sp]||0)+1;
    for(const k of KEYS){ n++; if(by[k]!==want[k]) miss(`${lv}: ${by[k]||0} ${k} placed (${want[k]} asked)`); }
    let wet=0, eye=0, net=0, fg=0; for(const p of P){ const q=Li.streamNear(p.x,p.z), b=q.d-Li.STREAM.half;
      if(p.sp==='sedge' ? b<K.sedgeBank[0]-1e-9 || b>K.sedgeBank[1]+1e-9 : b<0) wet++; if(Math.hypot(p.x-K.eye[0], p.z-K.eye[1])<K.eyeR) eye++;
      if(p.sp==='nettle' && !trunks.some(([x,z,r])=>Math.hypot(x-p.x,z-p.z)-r<K.nettleR*2)) net++; if(p.sp==='fern2' && ferns.some(([x,z])=>Math.hypot(x-p.x,z-p.z)<K.fernGap)) fg++; }
    n+=4; if(wet) miss(`${lv}: ${wet} plants in the water (or sedges off the bank)`); if(eye) miss(`${lv}: ${eye} plants under the eye`); if(net) miss(`${lv}: ${net} nettles far from every trunk`); if(fg) miss(`${lv}: ${fg} fine ferns beside today's ferns`);
    notes.push(`${lv}: `+KEYS.map(k=>`${k} ${by[k]||0}`).join(', ')+` — ${P.length} plants`);
    if(lv==='full'){ const ms=sp=>mean(P.filter(p=>p.sp===sp).map(p=>Fp.moistAt(p.x,p.z))), ls=sp=>mean(P.filter(p=>p.sp===sp).map(p=>Fp.lightAt(p.x,p.z)));
      const dm=ms('sorrel')-ms('anemone'), dl=ls('anemone')-ls('sorrel'); n+=2;
      if(!(dm>=0.04)) miss(`sorrel is not damper than anemone: ${ms('sorrel').toFixed(3)} vs ${ms('anemone').toFixed(3)}`); if(!(dl>=0.04)) miss(`anemone is not lighter than sorrel: ${ls('anemone').toFixed(3)} vs ${ls('sorrel').toFixed(3)}`);
      const R=(()=>{ let a=7; return ()=>{ a=(Math.imul(a,1103515245)+12345)>>>0; return a/4294967296; }; })(), two=P.filter(p=>p.sp==='sorrel'||p.sp==='anemone'), lab=two.map(p=>p.sp);
      for(let i=lab.length-1;i>0;i--){ const j=Math.floor(R()*(i+1)); [lab[i],lab[j]]=[lab[j],lab[i]]; }
      const sh=two.map((p,i)=>({ ...p, sp:lab[i] })), smm=sp=>mean(sh.filter(p=>p.sp===sp).map(p=>Fp.moistAt(p.x,p.z))), sll=sp=>mean(sh.filter(p=>p.sp===sp).map(p=>Fp.lightAt(p.x,p.z))); n++;
      if(smm('sorrel')-smm('anemone')>=0.04 || sll('anemone')-sll('sorrel')>=0.04) miss('CONTROL: the species shuffled still sort by damp and light — the ecology check cannot fail');
      notes.push(`damp: sorrel ${ms('sorrel').toFixed(2)} vs anemone ${ms('anemone').toFixed(2)}; light: anemone ${ls('anemone').toFixed(2)} vs sorrel ${ls('sorrel').toFixed(2)} (shuffled: ${(smm('sorrel')-smm('anemone')).toFixed(3)} / ${(sll('anemone')-sll('sorrel')).toFixed(3)})`); } }
  { const c={ sorrel:300, forb:100, bilberry:40, anemone:100, nettle:20, sedge:80, fern2:20 }, a=JSON.stringify(Fp.floorPlaces(c, trunks, ferns)), b=JSON.stringify(Fp.floorPlaces(c, trunks, ferns)), e=JSON.stringify(Fp.floorPlaces(c, trunks, ferns, 7)); n+=2;
    if(a!==b) miss('the floor: one seed gave two sets'); if(a===e) miss('CONTROL the floor: another seed gave the same set'); }
  { const A=Fp.FLOOR_ATLAS, rs=Object.entries(A.cells); n+=3;
    if(rs.some(([,[x,y,w,h]])=>x<0||y<0||x+w>A.size||y+h>A.size)) miss('a cell leaves the sheet');
    if(rs.some(([a,r1],i)=>rs.some(([b,r2],j)=>j>i && r1[0]<r2[0]+r2[2] && r2[0]<r1[0]+r1[2] && r1[1]<r2[1]+r2[3] && r2[1]<r1[1]+r1[3]))) miss('two cells overlap');
    if(rs.some(([sp])=>{ const u=Fp.cellUv(sp); return u[0]<0||u[1]<0||u[0]+u[2]>1+1e-12||u[1]+u[3]>1+1e-12; })) miss('a cell\'s uv leaves 0…1'); }
  return { cases:n, total:d.length, differences:d, notes };
}
/* NIGHT-6 slice 4: THE STREAM (apps/night/rooms/forest/pure/forestlife.js, stream.js). It flows towards the eye (its last stretch nears the eye,
   its end is the nearest point); the moon's reflection from the eye (the moon at its base place) lands on the water — CONTROL a reflection
   computed for a moon on the other side lands off it; the bed: never above the floor, the floor itself a bank away, deepest at the centre, smooth;
   the water below the bank's top; outOfWater moves a point exactly to its clearance and leaves a clear one alone; the rocks, pebbles, drifting
   leaves and mist strips: their counts, places (none under the eye; wet rocks in the water, the others on the bank), the leaves ride
   downstream and start again upstream; repeatable. */
/* NIGHT-8: row «NIGHT stream sound (app)» — the stream's murmur law (apps/night/pure/brook.js) with the forest's voices: (1) the same seed twice is
   the same sound, CONTROL another seed differs; (2) finite, its peak under −6 dBFS, its RMS in a sane window; (3) NO LOOP: the 50-ms energy
   envelope's normalised autocorrelation stays under 0.5 at every lag 1…20 s — CONTROL a render built by repeating one 6-s stretch shows ≥ 0.9;
   (4) the near water wider than the far: the inter-channel correlation of the nearest voice alone is lower than the farthest's — CONTROL the
   nearest with no spread and in the middle correlates ≥ 0.98; the voices: the nearest loudest and widest, the farthest darkest; (5) the Lighter
   mode makes ≤ 65 % of the bubbles and keeps the three nearest voices (NIGHT-15; CONTROL the old first-three pick); asleep, zeros; (6) the voices validator: the forest's pass, damaged ones are refused; (7) the worklet imports
   this very law and registers the name the sound module builds. */
async function nightStreamSound(){
  const d=[], notes=[]; let n=0; const miss=s=>d.push(s);
  const B=await import(new URL('../apps/night/pure/brook.js', import.meta.url).href), FR=(await import(new URL('../apps/night/rooms/forest/pure/room.js', import.meta.url).href)).FOREST_ROOM, S=await import(new URL('../apps/night/rooms/forest/pure/stream.js', import.meta.url).href);
  const fs=await import('node:fs'), RATE=48000, V=FR.nature.stream.voices;
  const render=(voices, sec, seed, o={})=>{ const st=B.brookNew(RATE, voices, seed); if(o.light) st.light=true; if(o.old) st.near=[0, 1, 2]; if(o.sleep) st.sleep=true; const N=Math.round(RATE*sec), L=new Float32Array(N), R=new Float32Array(N);
    for(let i=0;i<N;i+=128) B.brookOut(st, L, R, i, Math.min(128, N-i)); return { L, R, st }; };
  const rms=(x, y)=>{ let s=0; for(let i=0;i<x.length;i++) s+=x[i]*x[i]+y[i]*y[i]; return Math.sqrt(s/(2*x.length)); };
  const corr=(x, y)=>{ let a=0, b=0, c=0; for(let i=0;i<x.length;i++){ a+=x[i]*y[i]; b+=x[i]*x[i]; c+=y[i]*y[i]; } return a/Math.sqrt(b*c||1); };
  const selfSim=(L, R)=>{ const h=RATE/20, m=Math.floor(L.length/h), e=new Float64Array(m); for(let k=0;k<m;k++){ let s=0; for(let i=k*h;i<(k+1)*h;i++) s+=L[i]*L[i]+R[i]*R[i]; e[k]=Math.sqrt(s/h); }
    const mu=e.reduce((a,b)=>a+b,0)/m; for(let k=0;k<m;k++) e[k]-=mu; let best=0, at=0;
    for(let lag=20;lag<=Math.min(400, m-40);lag++){ let s=0, a=0, b=0; for(let k=0;k+lag<m;k++){ s+=e[k]*e[k+lag]; a+=e[k]*e[k]; b+=e[k+lag]*e[k+lag]; } const c=s/Math.sqrt(a*b||1); if(c>best){ best=c; at=lag/20; } } return { best, at }; };
  const t0=performance.now(), A=render(V, 40, B.BROOK.seed), ms=performance.now()-t0;
  { const A2=render(V, 4, B.BROOK.seed), C=render(V, 4, B.BROOK.seed+1); let rep=0, ctl=0; for(let i=0;i<A2.L.length;i++){ rep=Math.max(rep, Math.abs(A.L[i]-A2.L[i]), Math.abs(A.R[i]-A2.R[i])); ctl=Math.max(ctl, Math.abs(A.L[i]-C.L[i])); } n+=2;
    if(rep!==0) miss('the same seed twice differs by '+rep.toExponential(2)); if(!(ctl>1e-3)) miss('CONTROL: another seed gave the same stream'); }
  { let pk=0, bad=0; for(let i=0;i<A.L.length;i++){ const a=Math.abs(A.L[i]), b=Math.abs(A.R[i]); if(!Number.isFinite(a+b)) bad++; pk=Math.max(pk, a, b); } const r=rms(A.L, A.R), db=x=>(20*Math.log10(x)).toFixed(1); n+=2;
    if(bad || !(pk<0.5)) miss(`${bad} samples not finite, peak ${db(pk)} dBFS (under −6 wanted)`); if(!(r>0.005 && r<0.1)) miss(`RMS ${db(r)} dBFS (−46…−20 wanted)`);
    notes.push(`40 s: RMS ${db(r)} dBFS, peak ${db(pk)} dBFS, ${A.st.made} bubbles (${(A.st.made/40).toFixed(0)}/s), ${A.st.dropped} dropped; rendered in ${(ms/400).toFixed(2)} % of real time on this machine (not judged)`); }
  { const ss=selfSim(A.L, A.R); const P=Math.round(RATE*6), L2=new Float32Array(A.L.length), R2=new Float32Array(A.L.length); for(let i=0;i<L2.length;i++){ L2[i]=A.L[i%P]; R2[i]=A.R[i%P]; } const sc=selfSim(L2, R2); n+=2;
    if(!(ss.best<0.5)) miss(`the stream repeats: envelope self-similarity ${ss.best.toFixed(3)} at ${ss.at.toFixed(2)} s (under 0.5 wanted)`); if(!(sc.best>=0.9)) miss(`CONTROL: a 6-s loop reads only ${sc.best.toFixed(3)} — the measure cannot see a loop`);
    notes.push(`no loop: the longest self-similarity ${ss.best.toFixed(3)} at ${ss.at.toFixed(2)} s; CONTROL a 6-s loop ${sc.best.toFixed(3)} at ${sc.at.toFixed(2)} s`); }
  { const near=V.reduce((a,v,i)=>v.gain>V[a].gain ? i : a, 0), far=V.reduce((a,v,i)=>v.gain<V[a].gain ? i : a, 0);
    const solo=(v, o={})=>render([{ ...v, gain:1, ...o }], 6, 7), cn=corr(...Object.values(solo(V[near])).slice(0,2)), cf=corr(...Object.values(solo(V[far])).slice(0,2)), cc=corr(...Object.values(solo(V[near], { w:0, pan:0 })).slice(0,2)); n+=3;
    if(!(cn<cf)) miss(`the near water is not wider than the far: correlation near ${cn.toFixed(3)}, far ${cf.toFixed(3)}`); if(!(cc>=0.98)) miss(`CONTROL: the near voice with no spread correlates only ${cc.toFixed(3)}`);
    if(!(V[near].w>=Math.max(...V.map(v=>v.w))-1e-9 && V[far].lp<=Math.min(...V.map(v=>v.lp))+1e-9)) miss('the voices: the nearest is not the widest or the farthest not the darkest '+JSON.stringify(V.map(v=>[v.gain, v.w, v.lp])));
    notes.push(`stereo: correlation near ${cn.toFixed(3)} (CONTROL no spread ${cc.toFixed(3)}), far ${cf.toFixed(3)}; voices pan ${V.map(v=>v.pan).join(' / ')}, gain ${V.map(v=>v.gain).join(' / ')}`); }
  { const Lt=render(V, 10, 3, { light:true }), Nm=render(V, 10, 3), Z=render(V, 1, 3, { sleep:true }); n+=2;
    if(!(Lt.st.made<=0.65*Nm.st.made)) miss(`the Lighter mode made ${Lt.st.made} bubbles against ${Nm.st.made}`); if(Z.L.some(x=>x!==0) || Z.R.some(x=>x!==0)) miss('asleep, the stream still sounds');
    /* NIGHT-15: the Lighter mode keeps the NEAREST voices — exactly the three highest gains — and so stays within 4 dB of the full stream;
       CONTROL the old pick (the first three in the list, the farthest) fails both */
    const top=V.map((v, i)=>[v.gain, i]).sort((p, q)=>q[0]-p[0] || p[1]-q[1]).slice(0, B.BROOK.light.voices).map(x=>x[1]).sort((p, q)=>p-q).join(','), lv=x=>10*Math.log10(Math.pow(rms(x.L, x.R), 2)), Lold=render(V, 10, 3, { light:true, old:true }); n+=4;
    if(Lt.st.near.join(',')!==top) miss(`the Lighter voices are ${Lt.st.near.join(',')}, the three nearest are ${top}`);
    if(Lold.st.near.join(',')===top) miss('CONTROL: the old pick (the first three) reads as the nearest — the check cannot fail');
    const dn=lv(Nm)-lv(Lt), dold=lv(Nm)-lv(Lold); if(!(dn<=4)) miss(`the Lighter stream is ${dn.toFixed(2)} dB under the full one (≤ 4 wanted)`); if(!(dold>4)) miss(`CONTROL: the old pick is only ${dold.toFixed(2)} dB under — the level check cannot fail`);
    notes.push(`Lighter: voices ${Lt.st.near.join(', ')} (the nearest), ${dn.toFixed(2)} dB under the full stream, ${Lt.st.made} of ${Nm.st.made} bubbles; CONTROL the old pick ${Lold.st.near.join(', ')}: ${dold.toFixed(2)} dB under`); }
  { const bad=[['lp', v=>{ v[0]={ ...v[0], lp:50 }; }], ['f', v=>{ v[1]={ ...v[1], f:[900, 300] }; }], ['pan', v=>{ v[2]={ ...v[2], pan:2 }; }]]; n+=1+bad.length;
    if(B.checkBrookVoices(V)) miss('the forest\'s voices refused: '+B.checkBrookVoices(V));
    for(const [k, f] of bad){ const w=V.slice(); f(w); const why=B.checkBrookVoices(w); if(!why || !why.includes('.'+k)) miss(`a damaged ${k} was not refused by name: ${why}`); }
    n++; if(JSON.stringify(V)!==JSON.stringify(S.streamVoices())) miss('the record\'s voices are not the stream\'s geometry (streamVoices)'); }
  { const w=fs.readFileSync(new URL('../apps/night/worklets/nature-worklet.js', import.meta.url), 'utf8'), a=fs.readFileSync(new URL('../apps/night/sound/ambience.js', import.meta.url), 'utf8'); n+=2;
    if(!/from '\.\.\/pure\/brook\.js'/.test(w) || !/brookOut\(/.test(w)) miss('the nature worklet does not run apps/night/pure/brook.js brookOut');
    if(!/registerProcessor\('night-nature'/.test(w) || !/AudioWorkletNode\(E\.ac, 'night-nature'/.test(a)) miss('the worklet\'s name and the sound module\'s node differ'); }
  return { cases:n, total:d.length, differences:d, notes };
}
/* NIGHT-8: row «FOREST ground (app)» — the bare ground's law (apps/night/rooms/forest/pure/ground.js): (1) every macro value in 0…1; the stream's
   bed is damp; moss is thicker at the trunks' feet than 3 m away; drifts lie on the trunks' LEE side — CONTROL the same sums with the wind turned
   round favour the other side; (2) the large scale does not repeat with the floor's 6-m tile: macro(x, z) against macro(x + 6, z) correlates
   under 0.6 — CONTROL a field with that period correlates 1; the second copy's share (sel) covers both ends; (3) the litter at each level's
   counts, none in the water, none under the eye; the leaves lie where the drifts are (mean drift above that of uniform points by 0.1 — CONTROL
   uniform points against themselves 0); the twigs nearer the trunks; (4) seeded: the same twice; more leaves move no pebble. */
async function forestGroundCore(){
  const d=[], notes=[]; let n=0; const miss=s=>d.push(s);
  const G=await import(new URL('../apps/night/rooms/forest/pure/ground.js', import.meta.url).href), L=await import(new URL('../apps/night/rooms/forest/pure/forestlife.js', import.meta.url).href);
  const T=(await import(new URL('../apps/night/rooms/forest/pure/layout.js', import.meta.url).href)).forestTrunks(), FR=(await import(new URL('../apps/night/rooms/forest/pure/room.js', import.meta.url).href)).FOREST_ROOM;
  { let out=0, wetBed=0, bed=0; for(let k=0;k<900;k++){ const x=-12+(k%30)*0.8, z=-20+Math.floor(k/30)*0.85, m=G.macroAt(x, z, T); if(m.some(v=>!(v>=0 && v<=1))) out++; }
    for(let u=0.2;u<0.98;u+=0.02){ const p=L.streamAt(u); bed++; if(G.macroAt(p.x, p.z, T)[0]>0.99) wetBed++; } n+=2;
    if(out) miss(out+' macro values outside 0…1'); if(wetBed!==bed) miss(`the stream's bed is damp at ${wetBed} of ${bed} points`); }
  { const ring=(dist, wind)=>{ let moss=0, lee=0, win=0, k=0; for(const [tx, tz, r] of T.slice(0, 40)) for(let a=0;a<16;a++){ const c=Math.cos(a/16*6.283), s2=Math.sin(a/16*6.283), x=tx+c*(r+dist), z=tz+s2*(r+dist), m=G.macroAt(x, z, T); moss+=m[1]; k++;
      const side=c*wind[0]+s2*wind[1]; if(side>0.5) lee+=m[2]; else if(side<-0.5) win+=m[2]; } return { moss:moss/k, lee, win }; };
    const W=G.MACRO.wind, a=ring(0.4, W), b=ring(3, W), c=ring(0.4, [-W[0], -W[1]]); n+=3;
    if(!(a.moss>b.moss+0.15)) miss(`moss at the trunks' feet ${a.moss.toFixed(2)}, 3 m away ${b.moss.toFixed(2)}`);
    if(!(a.lee>a.win)) miss(`the drifts are not on the lee side: lee ${a.lee.toFixed(1)}, windward ${a.win.toFixed(1)}`); if(!(c.lee<c.win)) miss('CONTROL: with the wind turned round the lee side still wins — the measure cannot fail');
    notes.push(`moss at the feet ${a.moss.toFixed(2)} vs 3 m away ${b.moss.toFixed(2)}; drift lee ${a.lee.toFixed(1)} vs windward ${a.win.toFixed(1)}`); }
  { const cor=(f)=>{ const A=[], B=[]; for(let k=0;k<1600;k++){ const x=-20+(k%40)*1.03, z=-30+Math.floor(k/40)*0.91; A.push(f(x, z)); B.push(f(x+6, z)); } const ma=A.reduce((s,v)=>s+v,0)/A.length, mb=B.reduce((s,v)=>s+v,0)/B.length;
      let s=0, a=0, b=0; for(let i=0;i<A.length;i++){ s+=(A[i]-ma)*(B[i]-mb); a+=(A[i]-ma)**2; b+=(B[i]-mb)**2; } return s/Math.sqrt(a*b||1); };
    const cs=[0,1,2,3].map(c=>cor((x, z)=>G.macroAt(x, z, T)[c])), ct=cor((x, z)=>Math.sin(x/6*6.283)+Math.cos(z)); const sel=[]; for(let k=0;k<400;k++) sel.push(G.macroAt(-10+(k%20)*1.1, -15+Math.floor(k/20)*1.1, T)[3]); n+=3;
    if(cs.some(c=>!(Math.abs(c)<0.6))) miss('the large scale repeats with the 6-m tile: correlations '+cs.map(c=>c.toFixed(2)).join(' / ')); if(!(ct>0.99)) miss('CONTROL: a 6-m periodic field correlates only '+ct.toFixed(3));
    if(!(Math.min(...sel)<0.05 && Math.max(...sel)>0.95)) miss(`the second copy's share spans only ${Math.min(...sel).toFixed(2)}…${Math.max(...sel).toFixed(2)}`);
    notes.push(`against the 6-m shift: damp ${cs[0].toFixed(2)}, moss ${cs[1].toFixed(2)}, drift ${cs[2].toFixed(2)}, sel ${cs[3].toFixed(2)} (CONTROL periodic ${ct.toFixed(2)})`); }
  for(const lv of ['full','reduced']){ const V=FR.levels[lv], P=G.litterPlaces({ leaves:V.litterLeaves, pebbles:V.litterPebbles, twigs:V.litterTwigs }, T), E=G.LITTER.eye; n+=3;
    if(P.leaves.length!==V.litterLeaves || P.pebbles.length!==V.litterPebbles || P.twigs.length!==V.litterTwigs) miss(`${lv}: ${P.leaves.length} / ${P.pebbles.length} / ${P.twigs.length} placed`);
    const all=[...P.leaves, ...P.pebbles, ...P.twigs]; if(all.some(q=>L.streamNear(q.x, q.z).d<L.STREAM.half+0.08-1e-9)) miss(lv+': litter in the water'); if(all.some(q=>Math.hypot(q.x-E[0], q.z-E[1])<G.LITTER.eyeR)) miss(lv+': litter under the eye');
    if(lv==='full'){ const R=(await import(new URL('../core/pure/dsp.js', import.meta.url).href)).seeded(5), U=[], U2=[]; for(let k=0;k<600;k++){ U.push([G.LITTER.x[0]+R()*15, G.LITTER.z[0]+R()*19.6]); U2.push([G.LITTER.x[0]+R()*15, G.LITTER.z[0]+R()*19.6]); }
      const md=a=>a.reduce((s,[x,z])=>s+G.macroAt(x, z, T)[2], 0)/a.length, ml=md(P.leaves.map(q=>[q.x, q.z])), mu=md(U), mu2=md(U2), tn=a=>a.reduce((s,[x,z])=>s+Math.min(...T.map(([tx,tz,r])=>Math.hypot(x-tx, z-tz)-r)), 0)/a.length; n+=3;
      if(!(ml>mu+0.1)) miss(`the leaves do not follow the drifts: mean drift ${ml.toFixed(2)} at the leaves, ${mu.toFixed(2)} at uniform points`); if(!(Math.abs(mu-mu2)<0.1)) miss(`CONTROL: two uniform samples differ by ${Math.abs(mu-mu2).toFixed(2)}`);
      const tt=tn(P.twigs.map(q=>[q.x, q.z])), tu=tn(U); if(!(tt<tu)) miss(`the twigs are not nearer the trunks: ${tt.toFixed(2)} m vs ${tu.toFixed(2)} m`);
      notes.push(`high: ${P.leaves.length} leaves (mean drift ${ml.toFixed(2)} vs uniform ${mu.toFixed(2)} / ${mu2.toFixed(2)}), ${P.pebbles.length} pebbles, ${P.twigs.length} twigs (${tt.toFixed(2)} m from a trunk vs ${tu.toFixed(2)})`);
      const P2=G.litterPlaces({ leaves:V.litterLeaves, pebbles:V.litterPebbles, twigs:V.litterTwigs }, T), P3=G.litterPlaces({ leaves:V.litterLeaves+50, pebbles:V.litterPebbles, twigs:V.litterTwigs }, T); n+=2;
      if(JSON.stringify(P2)!==JSON.stringify(P)) miss('the litter twice differs'); if(JSON.stringify(P3.pebbles)!==JSON.stringify(P.pebbles)) miss('more leaves moved the pebbles'); } }
  return { cases:n, total:d.length, differences:d, notes };
}
async function forestStreamCore(){
  const d=[], notes=[]; let n=0; const miss=s=>d.push(s);
  const L=await import(new URL('../apps/night/rooms/forest/pure/forestlife.js', import.meta.url).href), S=await import(new URL('../apps/night/rooms/forest/pure/stream.js', import.meta.url).href);
  const Fl=await import(new URL('../apps/night/rooms/forest/pure/fireflies.js', import.meta.url).href), N=await import(new URL('../apps/night/pure/cycle.js', import.meta.url).href), FR=(await import(new URL('../apps/night/rooms/forest/pure/room.js', import.meta.url).href)).FOREST_ROOM;
  const E=[0, 1.55, 5.5], eye=(x,z)=>Math.hypot(x-E[0], z-E[2]), H=L.STREAM.half, SL=L.STREAM_LINE;
  { const a=eye(SL[Math.round(SL.length*0.6)].x, SL[Math.round(SL.length*0.6)].z), b=eye(SL[SL.length-1].x, SL[SL.length-1].z), m=Math.min(...SL.map(p=>eye(p.x,p.z))); n+=2;
    if(!(b<a)) miss(`the stream does not flow towards the eye: ${a.toFixed(2)} m at 60 %, ${b.toFixed(2)} m at its end`); if(!(m<2.5)) miss('the stream never comes within 2.5 m of the eye ('+m.toFixed(2)+' m)'); }
  const glint=M=>{ const wy=-0.04, t=(E[1]-wy)/(E[1]-wy+(M[1]-wy)); return [E[0]+(M[0]-E[0])*t, E[2]+(M[2]-E[2])*t]; };
  { const Mo=N.NIGHT.moon, g=glint([Mo.x, Mo.y, Mo.z]), q=L.streamNear(g[0], g[1]), c=glint([-Mo.x, Mo.y, Mo.z]), qc=L.streamNear(c[0], c[1]); n+=2;
    if(!(q.d<H)) miss(`the moon's reflection (${g.map(v=>v.toFixed(2)).join(', ')}) falls ${q.d.toFixed(2)} m from the stream's centre (on the water: < ${H})`);
    if(qc.d<H) miss('CONTROL: a moon on the other side also reflects on the water — the check cannot fail');
    notes.push(`the moon's reflection at ${g.map(v=>v.toFixed(2)).join(', ')}, ${q.d.toFixed(2)} m from the centre line; a mirrored moon's ${qc.d.toFixed(2)} m`); }
  { let above=0, far=0, jump=0, deep=1e9; const C=L.CARVE;
    for(let k=0;k<400;k++){ const x=-6+(k%20)*0.6, z=-20+Math.floor(k/20)*1.25, q=L.streamNear(x,z), g=L.bankGround(x,z,q.d), f=Fl.forestGround(x,z);
      if(g>f+1e-12) above++; if(q.d>=H+C.to && Math.abs(g-f)>1e-12) far++; }
    for(let u=0.2;u<0.95;u+=0.05){ const p=L.streamAt(u); let prev=null; for(let o=-2;o<=2;o+=0.02){ const x=p.x-p.tz*o, z=p.z+p.tx*o, g=L.bankGround(x,z)-Fl.forestGround(x,z); if(prev!=null) jump=Math.max(jump, Math.abs(g-prev)); prev=g; }
      deep=Math.min(deep, L.bankGround(p.x,p.z)-Fl.forestGround(p.x,p.z)); }
    n+=4; if(above) miss(above+' points of the bed above the floor'); if(far) miss(far+' points a bank away not on the floor itself'); if(jump>0.02) miss('the carve jumps '+jump.toFixed(3)+' m between two points 2 cm apart'); notes.push('the carve (bed − floor) changes at most '+(jump*1000).toFixed(1)+' mm per 2 cm');
    if(Math.abs(deep+C.depth)>0.02) miss('the bed\'s deepest '+deep.toFixed(3)+' (−'+C.depth+' expected)'); }
  { let over=0; for(let u=0.05;u<1;u+=0.05){ const p=L.streamAt(u), x=p.x-p.tz*(H+L.CARVE.to), z=p.z+p.tx*(H+L.CARVE.to); if(!(p.y<Fl.forestGround(x,z)+0.02)) over++; } n++; if(over) miss(over+' places where the water stands above the bank\'s top'); }
  { let short=0, far=0, moved=0, pushed=0; for(let k=0;k<300;k++){ const u=0.02+k/300*0.96, p=L.streamAt(u), o=((k*37)%100/100-0.5)*1.8, c=0.4+(k%7)*0.2, x0=p.x-p.tz*o, z0=p.z+p.tx*o, d0=L.streamNear(x0,z0).d, [x,z]=S.outOfWater(x0, z0, c), d=L.streamNear(x,z).d;
      if(d0>=c){ if(x!==x0 || z!==z0) moved++; continue; } pushed++; if(d<c-1e-6) short++; else if(d>c+0.15) far++; const [x2,z2]=S.outOfWater(x, z, c); if(x2!==x || z2!==z) moved++; }
    const [x3,z3]=S.outOfWater(8, 0, 1.2); n+=3; if(short) miss(short+' of '+pushed+' pushed points left closer than their clearance'); if(far) miss(far+' of '+pushed+' pushed points over 15 cm beyond it'); if(pushed<200) miss('only '+pushed+' of 300 test points started in the water');
    if(moved || x3!==8 || z3!==0) miss('outOfWater moved a clear point'); }
  for(const lv of ['full','reduced']){ const Lv=FR.levels[lv], R=S.streamRocks(Lv.rocks), P=S.streamPebbles(Lv.pebbles), M=S.mistStrips(Lv.mistStrips); n+=5;
    if(R.length!==Lv.rocks || P.length!==Lv.pebbles || M.length!==Lv.mistStrips) miss(`${lv}: rocks ${R.length}, pebbles ${P.length}, mist ${M.length}`);
    if(R.some(r=>eye(r.x,r.z)<S.STREAM_LIFE.eyeR) || P.some(r=>eye(r.x,r.z)<S.STREAM_LIFE.eyeR-0.5)) miss(lv+': a stone under the eye');
    if(R.some(r=>r.wet ? L.streamNear(r.x,r.z).d>=H : L.streamNear(r.x,r.z).d<H)) miss(lv+': a wet rock out of the water or a dry one in it');
    const w=R.filter(r=>r.wet).length/Math.max(1,R.length); if(Math.abs(w-S.STREAM_LIFE.rocks.inWater)>0.25) miss(lv+': '+(w*100).toFixed(0)+' % of the rocks in the water');
    if(M.some(m=>eye(m.x,m.z)<4)) miss(lv+': a mist strip within 4 m of the eye');
    if(lv==='full') notes.push(`high: ${R.length} rocks (${R.filter(r=>r.wet).length} in the water), ${P.length} pebbles, ${M.length} mist strips`); }
  { const F=S.floatersInit(28), Lu=S.STREAM_LIFE; let off=0, back=0, loops=0; n+=3;
    for(const f of F){ let pu=null; for(let t=0;t<120;t+=0.5){ const p=S.floatAt(f,t), q=L.streamNear(p.x,p.z); if(q.d>H*(Lu.float.across+0.05)) off++; if(pu!=null){ if(p.u<pu-0.5) loops++; else if(p.u<pu-1e-9) back++; } pu=p.u; } }
    if(off) miss(off+' leaf positions off the water'); if(back) miss(back+' steps where a leaf went upstream'); if(!loops) miss('no leaf started again upstream in two minutes'); notes.push(`28 leaves over 2 minutes: ${loops} starts again upstream`); }
  { const a=JSON.stringify(S.streamRocks(20)), b=JSON.stringify(S.streamRocks(20)), c=JSON.stringify(S.streamRocks(20, 7)); n+=2; if(a!==b) miss('rocks: one seed gave two sets'); if(a===c) miss('CONTROL rocks: another seed gave the same set'); }
  return { cases:n, total:d.length, differences:d, notes };
}
/* NIGHT-6 slice 5: MOSS, ROOTS AND FALLEN WOOD (apps/night/rooms/forest/pure/wood.js, layout.js). Today's trunks replayed (95, each out of the
   water); the foot's flare: widest at the foot, today's trunk above 3 m; the places at high: every count asked, the bridge spanning the water
   (dry ends, its underside above the water), the bank log dry and clear of trunks, nothing in the water (the bridge's mushrooms excepted)
   nor under the eye, stumps and dead trees clear of the trunks, ivy on the bark (outside it, close to it); medium a PART of high (its moss,
   mushrooms and ivy the beginning of high's; roots, logs, stumps and dead trees the same) so the one contact-shadow file serves both — the
   blobs equal at both levels; CONTROL a set with one stump fewer gives other blobs; repeatable — CONTROL another seed differs. */
async function forestWoodCore(){
  const d=[], notes=[]; let n=0; const miss=s=>d.push(s);
  const W=await import(new URL('../apps/night/rooms/forest/pure/wood.js', import.meta.url).href), Lo=await import(new URL('../apps/night/rooms/forest/pure/layout.js', import.meta.url).href);
  const L=await import(new URL('../apps/night/rooms/forest/pure/forestlife.js', import.meta.url).href), FR=(await import(new URL('../apps/night/rooms/forest/pure/room.js', import.meta.url).href)).FOREST_ROOM;
  const H=L.STREAM.half, eye=(x,z)=>Math.hypot(x-W.WOOD.eye[0], z-W.WOOD.eye[1]), T=Lo.forestTrunks();
  n+=2; if(T.length!==95) miss('trunks: '+T.length); if(T.some(([x,z,r])=>L.streamNear(x,z).d<H+r+0.35-1e-6)) miss('a trunk stands in the stream');
  { const a=W.flareAt(0), b=W.flareAt(0.5), c=W.flareAt(3); n+=3; if(!(a>b && b>c)) miss(`the flare does not narrow upwards: ${a.toFixed(3)}, ${b.toFixed(3)}, ${c.toFixed(3)}`);
    if(!(a>1.5)) miss('the foot flares only ×'+a.toFixed(2)); if(Math.abs(W.flareAt(16)-1)>0.001) miss('the flare reaches the top: ×'+W.flareAt(16).toFixed(4)); notes.push(`the flare: ×${a.toFixed(2)} at the foot, ×${b.toFixed(2)} at 0.5 m, ×${c.toFixed(3)} at 3 m`); }
  const Lv=FR.levels, P=W.woodPlaces(Lv.full, T), Q=W.woodPlaces(Lv.reduced, T), want=Lv.full;
  { n+=2; const got={ stumps:P.stumps.length, snags:P.snags.length, twigs:P.twigs.length, moss:P.moss.length, woodShrooms:P.shrooms.length, logs:P.logs.length };
    for(const k of Object.keys(got)) if(got[k]!==want[k]) miss(`high: ${k} ${got[k]} of ${want[k]}`);
    const trees=new Set(P.ivy.map(v=>v.tree)).size; if(!(trees>=Math.min(want.ivy, 8) && trees<=want.ivy)) miss('ivy on '+trees+' trees');
    notes.push(`high: ${P.roots.length} roots, ${P.logs.length} logs, ${P.stumps.length} stumps, ${P.snags.length} dead trees, ${P.twigs.length} branches, ${P.moss.length} moss cushions, ivy ${P.ivy.length} cards on ${trees} trees, ${P.shrooms.length} mushrooms, ${P.brackets.length} bracket fungi`); }
  { const B=P.logs.find(l=>l.bridge), K=P.logs.find(l=>!l.bridge); n+=4;
    if(!B){ miss('no bridge'); } else { let wet=0, lo=Infinity; for(let t=0;t<=1.0001;t+=0.02){ const x=B.a[0]+(B.b[0]-B.a[0])*t, z=B.a[2]+(B.b[2]-B.a[2])*t, q=L.streamNear(x,z);
        if(q.d<H){ wet++; lo=Math.min(lo, B.a[1]+(B.b[1]-B.a[1])*t-(B.r0+(B.r1-B.r0)*t)-L.streamAt(q.u).y); } }
      if(!wet) miss('the bridge does not cross the water'); if(!(lo>=0.03)) miss('the bridge dips to '+lo.toFixed(3)+' m over the water');
      if([B.a, B.b].some(e=>L.streamNear(e[0], e[2]).d<H+0.3)) miss('a bridge end stands in the water'); notes.push(`the bridge spans ${(wet*0.02*Math.hypot(B.b[0]-B.a[0], B.b[2]-B.a[2])).toFixed(2)} m of water, its underside ${(lo*100).toFixed(1)} cm above it`); }
    if(!K) miss('no bank log'); else { let bad=0; for(let t=0;t<=1.0001;t+=0.05){ const x=K.a[0]+(K.b[0]-K.a[0])*t, z=K.a[2]+(K.b[2]-K.a[2])*t; if(L.streamNear(x,z).d<H+K.r0) bad++; if(T.some(([tx,tz,r])=>Math.hypot(x-tx,z-tz)<W.trunkOuter(r,0.2)+K.r0)) bad++; } if(bad) miss(bad+' points of the bank log in the water or in a trunk'); } }
  { let wet=0, near=0, inTrunk=0; const dry=(x,z,m=0.1)=>L.streamNear(x,z).d>=H+m;
    for(const rt of P.roots) for(const [x,,z] of rt.pts) if(!dry(x,z)) wet++;
    for(const S of P.stumps){ if(!dry(S.x,S.z,0.9+S.r)) wet++; if(eye(S.x,S.z)<3.6) near++; if(T.some(([x,z,r])=>Math.hypot(S.x-x,S.z-z)<W.trunkOuter(r,0.2)+S.r)) inTrunk++; }
    for(const S of P.snags){ if(!dry(S.x,S.z,2)) wet++; if(eye(S.x,S.z)<7) near++; if(T.some(([x,z,r])=>Math.hypot(S.x-x,S.z-z)<W.trunkOuter(r,0.2)+W.trunkOuter(S.s,0.2))) inTrunk++; }
    for(const t of P.twigs){ if(!dry(t.x,t.z,0.3)) wet++; if(eye(t.x,t.z)<3.2) near++; }
    for(const m of P.moss){ if(!dry(m.x,m.z)) wet++; if(eye(m.x,m.z)<2.6) near++; }
    for(const m of P.shrooms) if(m.on!=='log' && !dry(m.x,m.z,0)) wet++;
    n+=3; if(wet) miss(wet+' things in the water'); if(near) miss(near+' things under the eye'); if(inTrunk) miss(inTrunk+' stumps or dead trees inside a trunk'); }
  { let off=0; for(const v of P.ivy){ const [x,z,r]=T[v.tree], hb=v.y-(L.bankGround(x,z,99)-0)-W.WOOD.trunk.foot, dd=Math.hypot(v.x-x, v.z-z); if(dd<W.trunkRadius(r, hb)+0.02 || dd>W.trunkOuter(r, hb)+0.06) off++; }
    n++; if(off) miss(off+' ivy cards inside the bark or off it'); }
  { const pre=(a,b)=>JSON.stringify(b)===JSON.stringify(a.slice(0, b.length)); n+=4;
    if(!pre(P.moss, Q.moss) || Q.moss.length!==Lv.reduced.moss) miss('medium\'s moss is not the beginning of high\'s'); if(!pre(P.shrooms, Q.shrooms)) miss('medium\'s mushrooms are not the beginning of high\'s'); if(!pre(P.ivy, Q.ivy)) miss('medium\'s ivy is not the beginning of high\'s');
    if(JSON.stringify([P.roots,P.logs,P.stumps,P.snags])!==JSON.stringify([Q.roots,Q.logs,Q.stumps,Q.snags])) miss('roots, logs, stumps or dead trees differ between the levels');
    const R=W.woodPlaces(Lv.reduced, T, 12345); n++; if(pre(P.moss, R.moss)) miss('CONTROL: another seed\'s moss is also high\'s beginning — the check cannot fail'); }
  { const bf=W.shadeBlobs(T, P), bm=W.shadeBlobs(T, Q), bc=W.shadeBlobs(T, { ...Q, stumps:Q.stumps.slice(1) }); n+=3;
    if(JSON.stringify(bf)!==JSON.stringify(bm)) miss('the contact shadows differ between the levels (one file must serve both)'); if(JSON.stringify(bc)===JSON.stringify(bm)) miss('CONTROL: a stump fewer leaves the shadows the same');
    if(!(W.blobDark(0)===1 && W.blobDark(1)===0 && W.blobDark(0.5)>W.blobDark(0.7))) miss('blobDark is not 1 → 0, falling'); notes.push(bf.length+' contact-shadow blobs, the same at both levels'); }
  { const a=JSON.stringify(W.woodPlaces(Lv.full, T)), b=JSON.stringify(W.woodPlaces(Lv.full, T)), c=JSON.stringify(W.woodPlaces(Lv.full, T, 7)); n+=2; if(a!==b) miss('one seed gave two sets'); if(a===c) miss('CONTROL: another seed gave the same set'); }
  return { cases:n, total:d.length, differences:d, notes };
}
/* RAIN-2: THE DEFOCUSED WINDOW KEEPS ITS QUAD (apps/night/rooms/rain/pure/windows.js winQuad, winQuadSd, winCover; the shader rain-glass.js QUAD_SD).
   The baked map gives every window its four projected corners, their bounds its rectangle; the law's distance is negative inside, the corners' own
   distance zero; out of focus (a blur radius R) the cover's height at the quad's left and right ends follows the quad's own edges — a trapezoid along
   the street — CONTROL the same window as a screen-facing rectangle (the RAIN-1 shape) has equal heights and fails; the shader is built on the quad. */
async function rainWindowQuads(){
  const d=[], notes=[]; let n=0; const miss=s=>d.push(s), fs=await import('node:fs');
  const W=await import(new URL('../apps/night/rooms/rain/pure/windows.js', import.meta.url).href), G=fs.readFileSync(new URL('../apps/night/rooms/rain/rain-glass.js', import.meta.url), 'utf8'), RJ=fs.readFileSync(new URL('../apps/night/rooms/rain/rain.js', import.meta.url), 'utf8');
  const map=JSON.parse(fs.readFileSync(new URL('../apps/night/rooms/rain/city/windows.json', import.meta.url), 'utf8'));
  { let noQ=0, off=0; for(const w of map){ if(!Array.isArray(w.q) || w.q.length!==4){ noQ++; continue; } const xs=w.q.map(p=>p[0]), ys=w.q.map(p=>p[1]);
      if(Math.abs((Math.min(...xs)+Math.max(...xs))/2-w.x)>2e-4 || Math.abs((Math.max(...xs)-Math.min(...xs))/2-w.hw)>2e-4 || Math.abs((Math.max(...ys)-Math.min(...ys))/2-w.hh)>2e-4) off++; }
    n+=2; if(noQ) miss(noQ+' windows of the baked map without their four corners'); if(off) miss(off+' windows whose corners are not their rectangle\'s bounds'); }
  { const q=[[0, 0], [1, 0.2], [1, 0.8], [0, 1]]; n+=3; if(!(W.winQuadSd([0.5, 0.5], q)<0)) miss('the centre is not inside'); if(Math.abs(W.winQuadSd([1, 0.2], q))>1e-12) miss('a corner is not on the edge');
    if(Math.abs(W.winQuadSd([2, 0.5], q)-1)>1e-9) miss('a point 1 out of the right edge is not 1 away: '+W.winQuadSd([2, 0.5], q)); }
  /* the shape out of focus: the top of the cover at the quad's two ends follows the slant of the quad's own top edge (the facade's perspective along
     the street: the window's top and bottom run towards the vanishing point) — the radius moves a straight edge's offset line parallel, so the slant
     stays; a screen-facing rectangle's top is level */
  /* windows at least 0.008 wide (a few pixels: a sliver seen edge-on has no shape to judge); each blurred by a radius 0.3 × its half width (blur far larger than the window turns any shape into a disc — nothing to judge) */
  const topAt=(q, x, R)=>{ const ys=q.map(p=>p[1]), y0=Math.min(...ys)-2*R, y1=Math.max(...ys)+2*R; let hi=-Infinity; for(let y=y0;y<=y1;y+=(y1-y0)/1200) if(W.winCover([x, y], q, R)>0.5) hi=y; return hi; };
  const topEdge=(q, x)=>{ const [p, r]=[q[2], q[3]]; return p[1]+(r[1]-p[1])*(x-p[0])/(r[0]-p[0]); };
  { const slant=w=>{ const q=w.q, dx=q[3][0]-q[2][0]; return Math.abs(dx)>1e-6 ? (q[3][1]-q[2][1])/dx : 0; };
    const pers=map.filter(w=>Array.isArray(w.q)).filter(w=>w.hw>=0.008 && Math.abs(slant(w))>0.12).sort((p, r)=>Math.abs(slant(r))-Math.abs(slant(p))).slice(0, 16);
    let bad=0, badC=0, worst=0; for(const w of pers){ const lo=Math.min(w.q[2][0], w.q[3][0]), hi=Math.max(w.q[2][0], w.q[3][0]), xl=lo+0.3*(hi-lo), xr=hi-0.3*(hi-lo), R=0.3*w.hw;   // along the top edge's own span
      const want=topEdge(w.q, xl)-topEdge(w.q, xr), got=topAt(w.q, xl, R)-topAt(w.q, xr, R), rect=W.winQuad({ x:w.x, y:w.y, hw:w.hw, hh:w.hh }), gotC=topAt(rect, xl, R)-topAt(rect, xr, R);
      worst=Math.max(worst, Math.abs(got-want)/Math.abs(want)); if(!(Math.abs(got-want)<=Math.abs(want)*0.25)) bad++; if(Math.abs(gotC-want)<=Math.abs(want)*0.25) badC++; }
    n+=3; if(pers.length<6) miss('only '+pers.length+' windows with a visible slant in the map'); if(bad) miss(bad+' of '+pers.length+' defocused windows whose top does not follow their quad\'s slant');
    if(badC) miss(`CONTROL: ${badC} screen-facing rectangles passed as their quads — the check cannot fail`);
    notes.push(`${map.length} windows, each with its quad; the ${pers.length} most slanted (top edge ${pers.length ? slant(pers[0]).toFixed(2) : '—'} per unit across): out of focus (R = 0.3 × its half width) each top follows its slant (worst ${(worst*100).toFixed(1)} % off); as screen-facing rectangles all ${pers.length} fail`); }
  n+=2; if(!/sdQ\(vV, vQ0\.xy/.test(G) || !/attribute vec4 aRect, aQ0, aQ1/.test(G)) miss('the window shader is not built on the quad'); if(!/winQuad/.test(RJ) || !/'aQ0'/.test(RJ)) miss('the room does not give the shader the quads');
  return { cases:n, total:d.length, differences:d, notes };
}
/* RAIN-2: A WAVE CHANGE NEVER MAKES A CAR APPEAR OR VANISH WHILE ITS SOUND PLAYS (apps/night/pure/passes.js passBook). 40 minutes, the density changed
   at random (Wave and the mood) every 3–20 s, booked a margin ahead; the picture draws from the whole book at 30 frames a second; the sound schedules
   ahead (its lead) knowing only the changes booked so far. Every car the sound scheduled is in the picture under the window at its moment, every car
   the picture shows passing under the window was scheduled, no car appears mid-road or vanishes before the far end — CONTROL the old law (the
   density now, a number) fails all three. */
async function rainWaveMidPass(){
  const d=[], notes=[]; let n=0; const miss=s=>d.push(s);
  const PS=await import(new URL('../apps/night/pure/passes.js', import.meta.url).href), C=await import(new URL('../apps/night/rooms/rain/pure/city.js', import.meta.url).href), RR=(await import(new URL('../apps/night/rooms/rain/pure/room.js', import.meta.url).href));
  const P=C.RAIN_TRAFFIC, E=C.EAR, lead=((RR.RAIN_ROOM.nature.layers||{}).passes||{}).lead||9, margin=C.DENS_MARGIN; n+=2;
  if(!(P.commit>=lead+margin)) miss(`the commit time ${P.commit} s is shorter than the sound's lead ${lead} s + the margin ${margin} s`); if(!(margin>0)) miss('no margin for the message');
  /* one run, judged ONLINE as the room runs (the book is read at the present only — it forgets changes older than 10 min): 30 frames a second; the
     sound schedules every 0.1 s up to its lead ahead from what it knows; a car crossing the listener's z between two frames must have been scheduled
     at that moment, every scheduled pass must find its car there; a car first seen away from its lane's start appeared, one lost before its end vanished */
  const sim=old=>{ let seed=12345; const R=()=>{ seed=(Math.imul(seed, 1103515245)+12345)>>>0; return seed/4294967296; };
    const book=PS.passBook(0.7), known=PS.passBook(0.7), changes=[], heard=new Map(), seen=new Map(), H=2400, dt=1/30; let tNext=5, dens=0.7, ki=0, nextSched=0, unheard=0, phantom=0, popIn=0, popOut=0, passes=0;
    const densNow=t=>{ let v=0.7; for(let i=changes.length-1;i>=0;i--) if(changes[i][0]<=t){ v=changes[i][1]; break; } return v; };
    for(let f=0;f*dt<=H;f++){ const t=f*dt;
      while(t>=tNext){ dens=Math.round((0.3+R()*1.3)*20)/20; changes.push([tNext+margin, dens]); PS.passBookSet(book, tNext+margin, dens); tNext+=3+R()*17; }
      while(ki<changes.length && changes[ki][0]-margin<=t){ PS.passBookSet(known, changes[ki][0], changes[ki][1]); ki++; }   // the sound knows a change once it is made
      if(t>=nextSched){ nextSched+=0.1; for(const e of PS.passEvents(P, E, t, t+lead, old ? dens : known)){ const k=e.lane+':'+e.slot; if(!heard.has(k)) heard.set(k, e.t); } }
      const cars=PS.passTraffic(P, t, old ? densNow(t) : book).filter(c=>c.kind==='car'), here=new Set(), judged=t>60 && t<H-60;
      for(const c of cars){ const k=c.lane+':'+c.slot; here.add(k); const prev=seen.get(k);
        if(!prev){ const fromStart= c.dir>0 ? c.z-P.zFrom : P.len-c.z; if(judged && fromStart>c.v*dt*1.5+1e-6) popIn++; }
        else if((prev.z-E.z)*(c.z-E.z)<=0 && prev.z!==c.z && judged){ passes++; const tp=heard.get(k); if(tp==null || Math.abs(tp-t)>dt*1.5) unheard++; }   // it crossed the listener's z between the frames
        seen.set(k, { z:c.z, c }); }
      for(const [k, s] of seen) if(!here.has(k)){ const toEnd= s.c.dir>0 ? P.len-s.z : s.z-P.zFrom; if(judged && toEnd>s.c.v*dt*1.5+1e-6) popOut++; seen.delete(k); }
      for(const [k, tp] of heard) if(tp<=t && tp>t-dt){ if(!judged) continue; const c=cars.find(q=>q.lane+':'+q.slot===k); if(!c || Math.abs(c.z-E.z)>c.v*dt*1.5) phantom++; } }
    return { unheard, phantom, popIn, popOut, cars:passes, passes:heard.size, changes:changes.length }; };
  const A=sim(false), B=sim(true); n+=5;
  if(A.unheard) miss(A.unheard+' cars passed under the window unheard'); if(A.phantom) miss(A.phantom+' passes heard with no car under the window'); if(A.popIn || A.popOut) miss(`${A.popIn} cars appeared mid-road, ${A.popOut} vanished before the end`);
  if(!(A.cars>150 && A.changes>100)) miss(`too little traffic or change to judge: ${A.cars} cars, ${A.changes} changes`);
  if(!(B.phantom+B.unheard>0 && B.popIn+B.popOut>0)) miss('CONTROL: the old law (the density now) shows no mismatch — the check cannot fail: '+JSON.stringify(B));
  notes.push(`40 min, ${A.changes} density changes: ${A.cars} cars passed under the window, ${A.passes} passes scheduled — ${A.unheard} unheard, ${A.phantom} phantom, ${A.popIn} appeared, ${A.popOut} vanished; the old law: ${B.unheard} unheard, ${B.phantom} phantom, ${B.popIn} appeared, ${B.popOut} vanished`);
  { const b=PS.passBook(1); n+=3; PS.passBookSet(b, 10, 0.5); if(PS.passBookSet(b, 5, 2)) miss('a change booked back in time was taken'); if(PS.passBookAt(b, 9.99)!==1 || PS.passBookAt(b, 10)!==0.5) miss('the book reads wrong around a change');
    if(JSON.stringify(PS.passTraffic(P, 100, 1))!==JSON.stringify(PS.passTraffic(P, 100, PS.passBook(1)))) miss('a constant book is not the old law at the same density'); }
  return { cases:n, total:d.length, differences:d, notes };
}
/* RAIN-2: THE CITY'S HOUSES AND TREES (tools/design/rain/bake/city.json, written by the bake): each house its own — every floor count 3…7, all four
   styles, all three roofs, widths and setbacks varied, no two neighbours alike (style, floors and roof) — CONTROL a row of one house fails; the
   nearest plane-tree crowns cover at most CROWN_MAX of an upright phone's lower half — CONTROL RAIN-1's sphere crowns, measured in the same bake. */
const CROWN_MAX=0.15;   // a guess between RAIN-1 (26 %, the founder: «they fill the lower half») and RAIN-2 (7 %)
async function rainCityKit(){
  const d=[], notes=[]; let n=0; const miss=s=>d.push(s), fs=await import('node:fs');
  const J=JSON.parse(fs.readFileSync(new URL('./design/rain/bake/city.json', import.meta.url), 'utf8')), H=J.houses||[];
  const judge=H=>{ const out=[]; const fl=new Set(H.map(h=>h.floors)), st=new Set(H.map(h=>h.style)), rf=new Set(H.map(h=>h.roof)), ws=H.map(h=>h.z1-h.z0);
    if(![3, 4, 5, 6, 7].every(k=>fl.has(k))) out.push('floors seen: '+[...fl].sort().join(', ')); if(st.size<4) out.push('styles: '+[...st].join(', ')); if(rf.size<3) out.push('roofs: '+[...rf].join(', '));
    if(!(Math.max(...ws)-Math.min(...ws)>6)) out.push('widths '+Math.min(...ws).toFixed(1)+'…'+Math.max(...ws).toFixed(1)); if(!(H.filter(h=>h.setback>0).length>=3)) out.push('setbacks: '+H.filter(h=>h.setback>0).length);
    let same=0; for(let i=1;i<H.length;i++) if(H[i].side===H[i-1].side && H[i].style===H[i-1].style && H[i].floors===H[i-1].floors && H[i].roof===H[i-1].roof) same++; if(same) out.push(same+' neighbours alike');
    return out; };
  n+=2; const j=judge(H); d.push(...j.map(s=>'houses: '+s)); if(!judge(H.map(h=>({ ...H[0], side:h.side, z0:h.z0, z1:h.z1 }))).length) miss('CONTROL: a row of one house passes');
  notes.push(`${H.length} houses: floors ${[3, 4, 5, 6, 7].map(k=>k+'×'+H.filter(h=>h.floors===k).length).join(' ')}, ${[...new Set(H.map(h=>h.style))].map(s=>s+' '+H.filter(h=>h.style===s).length).join(', ')}, roofs ${[...new Set(H.map(h=>h.roof))].map(s=>s+' '+H.filter(h=>h.roof===s).length).join(', ')}, ${H.filter(h=>h.setback>0).length} set back`);
  const C=J.crowns||{}; n+=2; if(!(C.now>=0 && C.now<=CROWN_MAX)) miss(`the nearest crowns cover ${(C.now*100).toFixed(1)} % of an upright phone's lower half (at most ${CROWN_MAX*100} %)`);
  if(!(C.old>CROWN_MAX)) miss(`CONTROL: RAIN-1's crowns cover only ${(C.old*100).toFixed(1)} % — the check cannot fail`);
  notes.push(`an upright phone's lower half: crowns ${(C.now*100).toFixed(1)} % (RAIN-1's ${(C.old*100).toFixed(1)} %)`);
  return { cases:n, total:d.length, differences:d, notes };
}
/* NIGHT-6 slice 6: THE GUST (apps/night/rooms/forest/pure/gust.js). No hand and a still or slow hand: the strength exactly 0 and every bend
   exactly [0, 0]; a sweep: a gust along it, centred near the hand, bending plants along the sweep (and away from its centre), most at the
   centre and at the top, none a radius away or at a plant's foot; it dies away to exactly 0 once the hand stops; it FOLLOWS THE HAND'S PLACE —
   a second sweep elsewhere moves it there, CONTROL the hand held still there makes none; loose leaves fly along the sweep and settle on the
   ground, then are done; the wake only where the gust crosses the stream (CONTROL far from it: none); repeatable. */
async function forestGustCore(){
  const d=[], notes=[]; let n=0; const miss=s=>d.push(s);
  const G=await import(new URL('../apps/night/rooms/forest/pure/gust.js', import.meta.url).href), L=await import(new URL('../apps/night/rooms/forest/pure/forestlife.js', import.meta.url).href);
  const dt=1/60, run=(g, sec, at)=>{ for(let i=0;i<Math.round(sec/dt);i++){ const p=at(i*dt); G.gustStep(g, dt, p, p ? 1 : 0); } return g; };
  { const a=run(G.gustNew(), 3, ()=>null), b=run(G.gustNew(), 3, ()=>[2, -3]), c=run(G.gustNew(), 3, t=>[2+0.2*t, -3]); n+=4;
    if(a.k!==0 || b.k!==0 || c.k!==0) miss(`no hand ${a.k}, a still hand ${b.k}, a slow hand (0.2 m/s) ${c.k}: not exactly 0`);
    const z=G.gustBend(b, 2, -3, 1); if(z[0]!==0 || z[1]!==0) miss('a still hand bends a plant: '+z);
    const e=G.gustBend({ ...b, k:0.7 }, 2, -3, 0); if(e[0]!==0 || e[1]!==0) miss('a plant\'s foot bends: '+e);
    if(G.gustBend({ ...b, k:0.7 }, 2, -3, 1)[0]===0) miss('CONTROL: a gust bends nothing — the check cannot fail'); }
  const sweep=run(G.gustNew(), 1.2, t=>[-2+3*t, -3]);
  { n+=3; if(!(sweep.k>0.5)) miss('a sweep at 3 m/s makes a gust of only '+sweep.k.toFixed(3)); if(!(sweep.dx>0.95)) miss('the gust does not point along the sweep: '+sweep.dx.toFixed(3));
    const hx=-2+3*1.2; if(Math.hypot(sweep.x-hx, sweep.z+3)>0.6) miss(`the gust's centre ${sweep.x.toFixed(2)}, ${sweep.z.toFixed(2)} is far from the hand ${hx.toFixed(2)}, -3`);
    notes.push(`a 3 m/s sweep: strength ${sweep.k.toFixed(2)}, direction ${sweep.dx.toFixed(2)}, ${sweep.dz.toFixed(2)}, centre ${Math.hypot(sweep.x-hx, sweep.z+3).toFixed(2)} m behind the hand`); }
  { let back=0; for(let a=0;a<8;a++){ const x=sweep.x+Math.cos(a*Math.PI/4)*0.8, z=sweep.z+Math.sin(a*Math.PI/4)*0.8, [bx,bz]=G.gustBend(sweep, x, z, 0.8); if(!(bx*sweep.dx+bz*sweep.dz>0)) back++; }
    const top=G.gustBend(sweep, sweep.x, sweep.z, 1)[0], low=G.gustBend(sweep, sweep.x, sweep.z, 0.2)[0], far=Math.hypot(...G.gustBend(sweep, sweep.x+G.GUST.R*2.2, sweep.z, 1));
    n+=3; if(back) miss(back+' of 8 plants round the gust bend against the sweep'); if(!(top>low && low>0)) miss(`the top bends ${top.toFixed(3)}, low down ${low.toFixed(3)}`); if(far!==0) miss('the gust reaches '+(G.GUST.R*2.2).toFixed(1)+' m: '+far);
    notes.push(`the bend at the centre: ${(top*100).toFixed(1)} cm at 1 m up, ${(low*100).toFixed(1)} cm at 0.2 m; ${(G.GUST.R*2.2).toFixed(1)} m away exactly ${far}`); }
  { const g=run({ ...sweep }, 6, ()=>null); n++; if(g.k!==0) miss('six seconds after the sweep the gust is '+g.k); }
  { const g=run(run(G.gustNew(), 1, t=>[-2+3*t, -3]), 1, t=>[1-3*t, -3]); n++; if(!(g.dx<-0.95)) miss('a sweep straight back does not reverse the gust: '+g.dx.toFixed(3)); }   // slice 8: the blend of opposite directions could not turn
  { const g=run(run({ ...sweep }, 4, ()=>null), 1.2, t=>[4, 2-3*t]), c=run(run({ ...sweep }, 4, ()=>null), 1.2, ()=>[4, 2]); n+=2;
    if(!(g.k>0.5 && Math.hypot(g.x-4, g.z-(2-3.6))<0.6)) miss(`a second sweep elsewhere: strength ${g.k.toFixed(2)} at ${g.x.toFixed(2)}, ${g.z.toFixed(2)}`);
    if(c.k!==0) miss('CONTROL: a hand held still at the new place makes a gust of '+c.k); }
  { const ls=[0,1,2,3,4,5].map(i=>G.leafSpawn(sweep, i, 0)); let back=0, under=0, late=0;
    for(const l of ls){ const p=G.leafAt(l, 1.5), e=G.leafAt(l, G.GUST.leaves.life+0.01); if((p.x-l.x)*sweep.dx+(p.z-l.z)*sweep.dz<=0) back++; if(p.y<L.bankGround(p.x,p.z)) under++; if(!e.done) late++;
      for(let t=0;t<3;t+=0.25){ const q=G.leafAt(l, t); if(q.y<L.bankGround(q.x,q.z)) under++; } }
    n+=3; if(back) miss(back+' leaves fly against the sweep'); if(under) miss(under+' leaf positions under the ground'); if(late) miss(late+' leaves never done');
    if(JSON.stringify(G.leafSpawn(sweep, 3, 0))!==JSON.stringify(G.leafSpawn(sweep, 3, 0))) miss('a leaf is not repeatable'); }
  { const p=L.streamAt(0.6), on={ ...sweep, x:p.x, z:p.z }, off={ ...sweep, x:p.x-p.tz*4, z:p.z+p.tx*4 }, w=G.wakeOf(on); n+=2;
    if(!w || !(w.k>0.4)) miss('a gust over the stream makes no wake'); if(G.wakeOf(off)) miss('CONTROL: a gust 4 m from the stream makes a wake'); }
  return { cases:n, total:d.length, differences:d, notes };
}
/* NIGHT-6 slice 7: THE CANOPY (apps/night/rooms/forest/pure/canopy.js). The moon's window: rays from the eye to 64 points of the moon's path
   meet no leaf (a leaf a sphere of half its size) — CONTROL the same leaves placed without the gap block some; the view down the stream: rays
   to its far reach meet no leaf; the light stays visible: of a grid over the light's whole reach, the understorey's leaves block under 4 % —
   CONTROL a sapling in the middle of the view blocks more; the counts (stars exactly, each on the dome; crowns on every trunk; the understorey
   at least 70 % of what is asked); medium's leaves all among high's; the understorey by ecology (young trees and saplings lighter, shrubs damper
   than free floor points); none in the water, the aisle or under the eye; the gust stays low (nothing from 4.5 m up); repeatable. */
async function forestCanopyCore(){
  const d=[], notes=[]; let n=0; const miss=s=>d.push(s);
  const Cn=await import(new URL('../apps/night/rooms/forest/pure/canopy.js', import.meta.url).href), Lo=await import(new URL('../apps/night/rooms/forest/pure/layout.js', import.meta.url).href);
  const L=await import(new URL('../apps/night/rooms/forest/pure/forestlife.js', import.meta.url).href), Fl=await import(new URL('../apps/night/rooms/forest/pure/floor.js', import.meta.url).href);
  const N=(await import(new URL('../apps/night/pure/cycle.js', import.meta.url).href)).NIGHT, G=await import(new URL('../apps/night/rooms/forest/pure/gust.js', import.meta.url).href);
  const FR=(await import(new URL('../apps/night/rooms/forest/pure/room.js', import.meta.url).href)).FOREST_ROOM, B=(await import(new URL('../apps/night/rooms/forest/forest.js', import.meta.url).href).catch(()=>null));
  const T=Lo.forestTrunks(), Lv=FR.levels, E=Cn.CANOPY.eye, P=Cn.canopyPlaces(Lv.full, T), Q=Cn.canopyPlaces(Lv.reduced, T), X=Cn.canopyPlaces(Lv.full, T, Cn.CANOPY.seed, true);
  /* a ray from the eye to (x, y, z): the leaves (spheres) it passes through, up to `far` */
  const blocks=(sprays, x, y, z, k=0.5)=>{ const dx=x-E[0], dy=y-E[1], dz=z-E[2], l=Math.hypot(dx,dy,dz), ux=dx/l, uy=dy/l, uz=dz/l; let c=0;
    for(const s of sprays){ const px=s.x-E[0], py=s.y-E[1], pz=s.z-E[2], t=px*ux+py*uy+pz*uz; if(t<0 || t>l) continue; if(Math.hypot(px-ux*t, py-uy*t, pz-uz*t)<s.s*k) c++; } return c; };
  { const M=N.moon; let hit=0, hitX=0; for(let k=0;k<64;k++){ const th=k/64*2*Math.PI, x=M.x+M.ax*Math.sin(th), y=M.y+M.ay*Math.sin(2*th+0.7); hit+=blocks(P.sprays, x, y, M.z)>0; hitX+=blocks(X.sprays, x, y, M.z)>0; }
    n+=2; if(hit) miss(hit+' of 64 rays to the moon\'s path meet a leaf'); if(!hitX) miss('CONTROL: the leaves without the gap block no ray to the moon — the check cannot fail');
    notes.push(`the moon's window: 0 of 64 rays blocked (without the gap ${hitX}); seen from the eye the path spans azimuth ${Cn.MOON_VIEW.az.map(v=>v.toFixed(1)).join('…')}°, elevation ${Cn.MOON_VIEW.el.map(v=>v.toFixed(1)).join('…')}°`); }
  { let hit=0; for(let u=0;u<=0.3;u+=0.03){ const p=L.streamAt(u); for(const h of [0.6, 1.5, 2.5]) hit+=blocks(P.sprays, p.x, h, p.z)>0; } n++; if(hit) miss(hit+' rays down the stream meet a leaf'); }
  { const und=s=>s.filter(p=>p.of!=='crown'), grid=[]; for(let x=-6;x<=6;x+=1) for(let y=0.3;y<=4.2;y+=0.65) for(let z=-15;z<=3.8;z+=1.2) grid.push([x,y,z]);
    const frac=sp=>grid.filter(([x,y,z])=>blocks(sp, x, y, z, 0.4)>0).length/grid.length, f=frac(und(P.sprays)), fc=frac(und(P.sprays).concat([{ x:0, y:1.6, z:1, s:1.2 }, { x:0.6, y:2.2, z:-1, s:1.2 }]));
    n+=2; if(!(f<0.04)) miss(`the understorey hides ${(f*100).toFixed(1)} % of the light's reach`); if(!(fc>f)) miss('CONTROL: two saplings in the middle of the view hide no more');
    notes.push(`the light's reach hidden by the understorey: ${(f*100).toFixed(2)} % of ${grid.length} places (two saplings in the view: ${(fc*100).toFixed(2)} %)`); }
  { const by=o=>P.sprays.filter(s=>s.of===o).length; n+=5;
    if(P.stars.length!==Lv.full.stars || Q.stars.length!==Lv.reduced.stars) miss(`stars ${P.stars.length} / ${Q.stars.length}`);
    if(P.stars.some(s=>Math.abs(Math.hypot(s[0]-E[0], s[1]-E[1], s[2]-E[2])-Cn.CANOPY.stars.r)>1e-6 || Cn.viewAngles(s[0], s[1], s[2])[1]<Cn.CANOPY.stars.el[0]-1e-6)) miss('a star off the dome or below it');
    const trees=new Set(P.limbs.map(l=>Math.round(l[0]*10)+','+Math.round(l[2]*10))).size; if(!(by('crown')>1500)) miss('only '+by('crown')+' crown sprays');
    for(const k of ['young','shrubs','saplings']) if(P[k].length<Math.ceil(Lv.full[k]*0.7) || P[k].length>Lv.full[k]) miss(`${k}: ${P[k].length} of ${Lv.full[k]}`);
    const key=s=>[s.x,s.y,s.z].map(v=>v.toFixed(6)).join(), high=new Set(P.sprays.map(key)); if(Q.sprays.some(s=>s.of==='crown' && !high.has(key(s)))) miss('a medium crown spray not among high\'s');
    notes.push(`high: ${by('crown')} crown sprays, ${P.young.length} young trees (${by('young')}), ${P.shrubs.length} shrubs (${by('shrub')}), ${P.saplings.length} saplings (${by('sapling')}), ${P.limbs.length} limbs, ${P.stars.length} stars; medium ${Q.sprays.length} sprays`); }
  { /* each kind against free floor where IT may grow (the same rules but light and damp): young trees and shrubs outside the light's reach
       (shrubs not in the view down the stream), saplings at the sides near the viewer */
    const R=(await import(new URL('../core/pure/dsp.js', import.meta.url).href)).seeded(77), C=Cn.CANOPY, out=(x,z)=>Math.abs(x)>C.reach.x || z<C.reach.z;
    const free=(ok, gx, gz0, gz1)=>{ const a=[]; for(let g=0; a.length<300 && g<200000; g++){ const x=(R()*2-1)*gx, z=gz0-R()*(gz0-gz1); if(L.streamNear(x,z).d>L.STREAM.half+0.6 && Math.hypot(x-E[0], z-E[2])>3.4 && ok(x,z)) a.push([x,z]); } return a; };
    const mean=(a,f)=>a.reduce((s,p)=>s+f(p),0)/a.length, fy=free(out, 16, 2, -26), fs=free((x,z)=>out(x,z) && !Cn.inGap(x, 1.2, z), 14, 3, -23), fp=free((x,z)=>Math.abs(x)>=C.reach.sapX && Math.hypot(x-E[0], z-E[2])<=C.saplings.eye[1] && z<E[2], 9, 5.5, -4);
    const ly=mean(P.young, p=>Fl.lightAt(p.x,p.z)), ls=mean(P.saplings, p=>Fl.lightAt(p.x,p.z)), ms=mean(P.shrubs, p=>Fl.moistAt(p.x,p.z)), lfy=mean(fy, ([x,z])=>Fl.lightAt(x,z)), lfp=mean(fp, ([x,z])=>Fl.lightAt(x,z)), mfs=mean(fs, ([x,z])=>Fl.moistAt(x,z)); n+=3;
    if(!(ly>lfy)) miss(`young trees not lighter: ${ly.toFixed(2)} vs ${lfy.toFixed(2)}`); if(!(ls>lfp)) miss(`saplings not lighter: ${ls.toFixed(2)} vs ${lfp.toFixed(2)}`); if(!(ms>mfs)) miss(`shrubs not damper: ${ms.toFixed(2)} vs ${mfs.toFixed(2)}`);
    notes.push(`light: young trees ${ly.toFixed(2)} vs ${lfy.toFixed(2)}, saplings ${ls.toFixed(2)} vs ${lfp.toFixed(2)}; damp: shrubs ${ms.toFixed(2)} vs ${mfs.toFixed(2)} (free floor where each may grow)`); }
  { let bad=0; for(const p of [...P.young, ...P.shrubs, ...P.saplings]){ if(L.streamNear(p.x,p.z).d<L.STREAM.half+0.4) bad++; if(Math.hypot(p.x-E[0], p.z-E[2])<3.4) bad++; if(Math.abs(p.x)<Cn.CANOPY.aisle && p.z>-8) bad++; } n++; if(bad) miss(bad+' understorey places in the water, under the eye or in the aisle'); }
  { const g={ x:0, z:0, dx:1, dz:0, k:1 }; n+=2; if(G.gustBend(g, 0.3, 0, 1, 4.5)[0]!==0) miss('the gust reaches a crown at 4.5 m'); if(!(G.gustBend(g, 0.3, 0, 1, 0)[0]>0)) miss('the gust lost the ground plants'); }
  { const a=JSON.stringify(Cn.canopyPlaces(Lv.reduced, T)), b=JSON.stringify(Cn.canopyPlaces(Lv.reduced, T)), c=JSON.stringify(Cn.canopyPlaces(Lv.reduced, T, 99)); n+=2; if(a!==b) miss('one seed gave two canopies'); if(a===c) miss('CONTROL: another seed gave the same'); }
  void B; return { cases:n, total:d.length, differences:d, notes };
}
/* NIGHT-6 slice 8: THE PAINTED DISTANCE AND THE FILM (apps/night/rooms/forest/pure/paint.js). The strokes' taps: inside the disc, symmetric, the
   centre feeding every sector equally, each other tap at most three sectors, every sector fed — CONTROL a disc of 0 has only the centre; the
   stroke radius: 0 up to PAINT.near, the full radius from PAINT.far, rising between; the vignette 1 in the middle, 1 − k at the ellipse's edge,
   falling outwards; the breath: bounded, not still, its mean over ten minutes near 0; the levels: painting at both, the grain at high only. */
async function forestPaintCore(){
  const d=[], notes=[]; let n=0; const miss=s=>d.push(s);
  const Pp=await import(new URL('../apps/night/rooms/forest/pure/paint.js', import.meta.url).href), FR=(await import(new URL('../apps/night/rooms/forest/pure/room.js', import.meta.url).href)).FOREST_ROOM, P=Pp.PAINT;
  for(const R of [3, 2.5]){ const T=Pp.strokeTaps(R), key=t=>t.i+','+t.j, has=new Set(T.map(key)); n+=5;
    if(T.some(t=>t.d2>R*R+0.5)) miss(`R ${R}: a tap outside the disc`); if(T.some(t=>!has.has((-t.i)+','+(-t.j)))) miss(`R ${R}: the taps are not symmetric`);
    const c=T.find(t=>!t.d2); if(!c || c.w.length!==P.sectors || Math.abs(c.w.reduce((a,[,w])=>a+w,0)-1)>1e-12) miss(`R ${R}: the centre does not feed every sector equally`);
    if(T.some(t=>t.d2 && (t.w.length<1 || t.w.length>3))) miss(`R ${R}: a tap feeds ${Math.max(...T.map(t=>t.w.length))} sectors`);
    const fed=new Set(T.filter(t=>t.d2).flatMap(t=>t.w.map(([k])=>k))); if(fed.size!==P.sectors) miss(`R ${R}: only ${fed.size} sectors fed`);
    notes.push(`R ${R}: ${T.length} taps, ${T.reduce((a,t)=>a+t.w.length,0)} sector feeds (the sketch's loop: 81 × 8)`); }
  { n++; if(Pp.strokeTaps(0).length!==1) miss('CONTROL: a disc of 0 has '+Pp.strokeTaps(0).length+' taps'); }
  { const a=Pp.strokeR(P.near, 3), b=Pp.strokeR(P.far, 3), c=Pp.strokeR((P.near+P.far)/2, 3), e=Pp.strokeR(2, 3); n+=2; if(a!==0 || e!==0 || b!==3) miss(`the stroke radius: ${e} at 2 m, ${a} at ${P.near} m, ${b} at ${P.far} m`); if(!(c>0 && c<3)) miss('the radius does not rise between'); }
  { const m=Pp.vignetteAt(0.5, 1-P.vignette.cy), e=Pp.vignetteAt(0, 0), q=Pp.vignetteAt(0.95, 0.15); n+=2;
    if(m!==1) miss('the vignette dims the middle: '+m); if(!(e<=1-P.vignette.k+1e-9 && q<1 && q>e)) miss(`the vignette: corner ${e.toFixed(3)}, between ${q.toFixed(3)}`);
    notes.push(`the vignette: 1 in the middle, ${q.toFixed(2)} near the lower right, ${e.toFixed(2)} in the corner`); }
  { let mx=0, sum=0, k=0; for(let t=0;t<600;t+=0.1){ const b=Pp.breathAt(t); mx=Math.max(mx, Math.abs(b)); sum+=b; k++; } n+=2;
    if(!(mx>0.01 && mx<=P.breath.ax+P.breath.bx+1e-12)) miss('the breath reaches '+mx.toFixed(4)+' m'); if(Math.abs(sum/k)>0.005) miss('the breath drifts: mean '+(sum/k).toFixed(4));
    notes.push(`the breath: at most ${(mx*100).toFixed(1)} cm sideways, mean ${(sum/k*1000).toFixed(2)} mm over ten minutes`); }
  { const L=FR.levels; n++; if(!L.full.paint || !L.reduced.paint || !L.full.grain || L.reduced.grain || !(L.full.paintR>L.reduced.paintR)) miss('the levels: '+JSON.stringify({ full:[L.full.paint, L.full.paintR, L.full.grain], reduced:[L.reduced.paint, L.reduced.paintR, L.reduced.grain] })); }
  return { cases:n, total:d.length, differences:d, notes };
}
/* NIGHT-6 slice 9: HIDDEN THINGS THE LIGHT FINDS (apps/night/rooms/forest/pure/hidden.js). Foxfire: no light, no trail point and exactly 0
   glow; a moving light leaves points a step apart, the ring keeps the newest; at a point just made the glow is exactly 1, it holds 8–12 s
   (the patch's own hold — CONTROL holdK 0 and 1 differ at 10 s), then fades to exactly 0; it falls with distance. Night flowers: in view and in
   the light's reach, beside a herb, never in the water, apart; never found exactly closed; the light within reach opens one, it stays open
   FLOWERS.stay s after, then closes — CONTROL a light 1.5 m away, or too high, opens none. */
async function forestHiddenCore(){
  const d=[], notes=[]; let n=0; const miss=s=>d.push(s);
  const Hd=await import(new URL('../apps/night/rooms/forest/pure/hidden.js', import.meta.url).href), Fl=await import(new URL('../apps/night/rooms/forest/pure/floor.js', import.meta.url).href);
  const L=await import(new URL('../apps/night/rooms/forest/pure/forestlife.js', import.meta.url).href), Lo=await import(new URL('../apps/night/rooms/forest/pure/layout.js', import.meta.url).href);
  const FR=(await import(new URL('../apps/night/rooms/forest/pure/room.js', import.meta.url).href)).FOREST_ROOM, X=Hd.FOX, FL=Hd.FLOWERS;
  { const tr=Hd.foxTrail(12); for(let t=0;t<5;t+=0.1) Hd.foxTrailStep(tr, t, null); n+=2; if(tr.pts.some(p=>p.t>=0)) miss('an unlit light left a trail'); if(Hd.foxAt(tr, 0, 0, 0, 5)!==0) miss('no trail but a glow'); }
  const tr=Hd.foxTrail(12); for(let k=0;k<=40;k++) Hd.foxTrailStep(tr, k*0.1, [k*0.1, 0.5, 0]);   // 4 m in 4 s
  { const pts=tr.pts.filter(p=>p.t>=0).sort((a,b)=>a.t-b.t); n+=2; let gap=Infinity; for(let i=1;i<pts.length;i++) gap=Math.min(gap, Math.hypot(pts[i].x-pts[i-1].x, pts[i].z-pts[i-1].z));
    if(pts.length!==Math.min(12, Math.floor(4/X.step)+1)) miss(pts.length+' trail points'); if(!(gap>=X.step-1e-9)) miss('trail points '+gap.toFixed(3)+' m apart');
    notes.push(`a 4-m pass in 4 s leaves ${pts.length} points ${X.step} m apart`); }
  { const last=tr.last, at=(t, k=0.5, dx=0)=>Hd.foxAt(tr, last.x+dx, last.y, last.z, t, k); n+=5;
    if(at(last.t)!==1) miss('the glow at a point just made is '+at(last.t)); if(!(at(last.t+7)>0.99)) miss('the glow fades before 8 s');
    if(at(last.t+X.hold[1]+X.fade+0.01)!==0) miss('the glow lasts past its hold and fade: '+at(last.t+X.hold[1]+X.fade+0.01));
    if(!(at(last.t+10, 0)<at(last.t+10, 1))) miss('CONTROL: the patch\'s own hold changes nothing at 10 s');
    if(!(at(last.t, 0.5, 2.4)<0.05 && at(last.t, 0.5, 0.6)>at(last.t, 0.5, 1.2))) miss('the glow does not fall with distance');
    notes.push(`the glow: 1 at the point, ${at(last.t, 0.5, 1.2).toFixed(2)} 1.2 m away; at 10 s ${at(last.t+10, 0).toFixed(2)} (hold 8 s) vs ${at(last.t+10, 1).toFixed(2)} (12 s); gone by ${(X.hold[1]+X.fade).toFixed(1)} s`); }
  const herbs=Fl.floorPlaces(Object.fromEntries([...Fl.HERBS, 'fern2'].map(k=>[k, FR.levels.full[k]])), Lo.forestTrunks(), []), F=Hd.flowerPlaces(FR.levels.full.flowers, herbs);
  { let bad=0; for(const f of F){ const az=Math.abs(Math.atan2(f.x, 5.5-f.z))*180/Math.PI, e=Math.hypot(f.x, f.z-5.5);
      if(az>FL.az+1e-9 || Math.abs(f.x)>FL.box.x || f.z<FL.box.z || e<FL.eye[0] || e>FL.eye[1] || L.streamNear(f.x,f.z).d<L.STREAM.half+0.25) bad++;
      if(!herbs.some(h=>Math.hypot(h.x-f.x, h.z-f.z)<0.13)) bad++; if(F.some(o=>o!==f && Math.hypot(o.x-f.x, o.z-f.z)<FL.gap)) bad++; }
    n+=2; if(F.length!==FR.levels.full.flowers) miss(F.length+' flowers of '+FR.levels.full.flowers); if(bad) miss(bad+' flowers out of view, out of reach, in the water, crowded or by no herb'); }
  { const f0=F[0], run=(f, sec, light, t0=0)=>{ let t=t0; for(let i=0;i<Math.round(sec*60);i++){ t+=1/60; Hd.flowerStep(f, 1/60, t, light ? light(t) : null); } return t; };
    const a={ ...f0, open:0, seen:null }; run(a, 30, null); n++; if(a.open!==0) miss('a flower never found opened: '+a.open);
    const b={ ...f0, open:0, seen:null }; let t=run(b, 1, ()=>[f0.x+0.5, f0.y+0.6, f0.z]); const o1=b.open; t=run(b, FL.stay-2, null, t); const o2=b.open; t=run(b, 6, null, t); const o3=b.open; n+=3;
    if(o1!==1) miss('the light at the flower opens it to '+o1); if(o2!==1) miss('it closed before '+FL.stay+' s: '+o2); if(o3!==0) miss('it stays open long after: '+o3);
    const c={ ...f0, open:0, seen:null }, e={ ...f0, open:0, seen:null }; run(c, 3, ()=>[f0.x+1.5, f0.y+0.6, f0.z]); run(e, 3, ()=>[f0.x, f0.y+FL.lift+0.2, f0.z]); n++;
    if(c.open!==0 || e.open!==0) miss(`CONTROL: a light 1.5 m away (${c.open}) or too high (${e.open}) opened it`);
    notes.push(`${F.length} flowers (${[...new Set(F.map(f=>f.by))].join(', ')}); a flower found opens in ${(1/FL.open).toFixed(2)} s, stays ${FL.stay} s, closes in ${(1/FL.close).toFixed(1)} s`); }
  return { cases:n, total:d.length, differences:d, notes };
}
/* NIGHT-7: every Night text in BOTH languages. The keys the Night page uses (data-i18n, data-i18n-title) and the keys its code writes as t('…')
   (apps/night/**), with Night's own texts (apps/night/texts.js) joined: each has an English and a Russian text, every «night.*» key is in both
   dictionaries, the Russian ones are Russian; no element of the Night page's own parts shows words without a key (the brand mark and the
   development items excepted). CONTROL: a made-up key is reported missing. NIGHT-7b: no «night.*» text names a room or its things (forest, trees,
   moon, fireflies, mushrooms; both languages) — CONTROL: the old words are caught and look-alike words are not. */
async function nightTextsCore(){
  const d=[], notes=[]; let n=0; const miss=s=>d.push(s);
  const fs=await import('node:fs'), path=await import('node:path'), ROOT=new URL('..', import.meta.url).pathname.replace(/^\/(\w:)/,'$1');
  const I=await import(new URL('../core/i18n.js', import.meta.url).href); await import(new URL('../apps/night/texts.js', import.meta.url).href);
  const html=fs.readFileSync(path.join(ROOT, 'apps/night/index.html'), 'utf8'), keys=new Set(), from={};
  for(const m of html.matchAll(/data-i18n(?:-title)?="([^"]+)"/g)){ keys.add(m[1]); from[m[1]]='index.html'; }
  const walk=dir=>{ for(const e of fs.readdirSync(dir, { withFileTypes:true })){ const p=path.join(dir, e.name); if(e.isDirectory()){ if(!/vendor|fonts|icons|tex/.test(e.name)) walk(p); } else if(p.endsWith('.js'))
      for(const m of fs.readFileSync(p, 'utf8').matchAll(/\bt\(\s*'([a-zA-Z0-9_.\-]+)'/g)){ keys.add(m[1]); from[m[1]]=path.relative(ROOT, p).replace(/\\/g,'/'); } } };
  walk(path.join(ROOT, 'apps/night'));
  const en=I.DICTS.en, ru=I.DICTS.ru, has=(L,k)=>Object.prototype.hasOwnProperty.call(L,k), CYR=/[а-яё]/i;
  const pre=[...keys].filter(k=>k.endsWith('.')); for(const k of pre) keys.delete(k);   // t('night.music.'+mode): a prefix — some key under it in both languages
  { n++; const bad=pre.filter(p=>!Object.keys(en).some(k=>k.startsWith(p)) || !Object.keys(ru).some(k=>k.startsWith(p))); if(bad.length) miss('prefixes with no key under them: '+bad.join(', ')); }
  const noEn=[...keys].filter(k=>!has(en,k)), noRu=[...keys].filter(k=>!has(ru,k)); n+=2;
  if(noEn.length) miss(noEn.length+' keys with no English: '+noEn.slice(0,8).map(k=>k+' ('+from[k]+')').join(', '));
  if(noRu.length) miss(noRu.length+' keys with no Russian: '+noRu.slice(0,8).map(k=>k+' ('+from[k]+')').join(', '));
  const night=[...new Set([...Object.keys(en), ...Object.keys(ru)])].filter(k=>k.startsWith('night.')), half=night.filter(k=>!has(en,k) || !has(ru,k)), latin=night.filter(k=>has(ru,k) && !CYR.test(ru[k]) && /[a-z]{4}/i.test(ru[k]) && !/^(Handsong|Night)/.test(ru[k])); n+=2;
  if(half.length) miss('night keys in one language only: '+half.join(', ')); if(latin.length) miss('Russian texts that are not Russian: '+latin.slice(0,8).join(', '));
  { const own=[...html.matchAll(/<(button|p|span|h2|label|div|summary|li)\b([^>]*)>([^<]+)</g)].filter(([, , a, txt])=>/class="[^"]*\bnight-/.test(a) && !/data-i18n=/.test(a) && /[A-Za-zА-Яа-я]{3}/.test(txt)
      && !/night-word|night-sub|night-dev|night-measure/.test(a)); n++;
    if(own.length) miss(own.length+' Night elements with words but no key: '+own.slice(0,6).map(m=>m[3].trim().slice(0,30)).join(' | ')); }
  { n++; if(has(en,'night.__control')) miss('CONTROL: a made-up key exists'); const k2=new Set(keys); k2.add('night.__control'); if(![...k2].some(k=>!has(en,k))) miss('CONTROL: a made-up key is not reported missing'); }
  /* NIGHT-7b (the user): the shared Night texts never name a room or its things — a room's own words live in its record */
  { const ROOMW=/\bforest|\btrees?\b|\bmoon|firefl|mushroom|(^|[^а-яё])лес|дерев|(^|[^а-яё])лун[аеуыо]|светляч|гриб/i, named=new Set(); n+=2;
    for(const k of night) for(const L of [en,ru]) if(has(L,k) && ROOMW.test(L[k])) named.add(k);
    if(named.size) miss('shared texts that name a room or its things: '+[...named].join(', '));
    if(!ROOMW.test('Дальше — эхо леса глубже') || !ROOMW.test('then the forest will follow') || ROOMW.test('Облегчённый режим: полезно, чудесно')) miss('CONTROL: the room words are not told from other words'); }
  notes.push(`${keys.size} keys used by the Night page and its code, ${night.length} «night.*» keys: all in English and Russian, none names a room`);
  return { cases:n, total:d.length, differences:d, notes };
}
/* NIGHT-7c: THE HOME SCREEN. (1) The «Add to Home Screen» card's law (apps/night/pure/homehint.js) on made-up devices: only Safari on an
   iPhone / iPad without a full-screen door, outside the home-screen app (CONTROL: a law without the home-screen test would give it there).
   (2) The page and the manifest make a home-screen app without browser bars: the manifest's name, full-screen display, landscape, dark colours,
   its icons on disk; the page's iOS tags (capable, black-translucent status bar, title, touch icon on disk) and viewport-fit=cover
   (CONTROL: a manifest with display «browser» is caught). */
async function nightHomeScreen(){
  const d=[], notes=[]; let n=0; const ok=(what, c)=>{ n++; if(!c) d.push(what); };
  const fs=await import('node:fs'), path=await import('node:path'), ROOT=new URL('..', import.meta.url).pathname.replace(/^\/(\w:)/,'$1');
  const { homeHintFor }=await import(new URL('../apps/night/pure/homehint.js', import.meta.url).href);
  const SAF='Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1';
  const MAC='Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Safari/605.1.15';
  const AND='Mozilla/5.0 (Linux; Android 14; 22111317PG) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Mobile Safari/537.36';
  const CASES=[['iPhone Safari', { ua:SAF, platform:'iPhone', touch:5 }, true], ['iPad Safari (reports a Mac with touch)', { ua:MAC, platform:'MacIntel', touch:5 }, true],
    ['iPad Safari with a full-screen door', { ua:MAC, platform:'MacIntel', touch:5, fsApi:true }, false], ['iPhone, opened from the Home Screen', { ua:SAF, platform:'iPhone', touch:5, standalone:true }, false],
    ['Chrome on iPhone', { ua:SAF.replace('Version/17.5', 'CriOS/126.0'), platform:'iPhone', touch:5 }, false], ['Firefox on iPhone', { ua:SAF.replace('Version/17.5', 'FxiOS/127.0'), platform:'iPhone', touch:5 }, false],
    ['an in-app browser on iPhone', { ua:SAF+' Instagram 300.0', platform:'iPhone', touch:5 }, false], ['Android Chrome', { ua:AND, platform:'Linux armv8l', touch:5, fsApi:true }, false],
    ['a Mac (no touch)', { ua:MAC, platform:'MacIntel', touch:0, fsApi:true }, false], ['nothing known', {}, false]];
  for(const [name, env, want] of CASES) ok(`${name}: the card ${want ? 'missing' : 'shown'}`, homeHintFor(env)===want);
  { const noStandalone=e=>homeHintFor({ ...e, standalone:false }); ok('CONTROL: a law without the home-screen test gives the same answer there', noStandalone(CASES[3][1])!==homeHintFor(CASES[3][1])); }
  const dir=path.join(ROOT, 'apps/night'), M=JSON.parse(fs.readFileSync(path.join(dir, 'manifest.json'), 'utf8')), html=fs.readFileSync(path.join(dir, 'index.html'), 'utf8');
  const manifestOk=m=>m.name==='Handsong Night' && m.short_name==='Handsong Night' && ['fullscreen','standalone'].includes(m.display) && /^landscape/.test(m.orientation||'') && /^#0/.test(m.background_color||'') && /^#0/.test(m.theme_color||'');
  ok('the manifest: name, display, landscape or dark colours', manifestOk(M)); ok('CONTROL: a manifest with display «browser» passes', !manifestOk({ ...M, display:'browser' }));
  for(const ic of M.icons||[]) ok('the manifest icon is missing: '+ic.src, fs.existsSync(path.join(dir, ic.src)));
  const meta=name=>{ const m=new RegExp(`<meta name="${name}" content="([^"]*)"`).exec(html); return m ? m[1] : null; };
  ok('iOS: apple-mobile-web-app-capable', meta('apple-mobile-web-app-capable')==='yes'); ok('Android: mobile-web-app-capable', meta('mobile-web-app-capable')==='yes');
  ok('iOS: the status bar style', meta('apple-mobile-web-app-status-bar-style')==='black-translucent'); ok('iOS: the title', meta('apple-mobile-web-app-title')==='Handsong Night');
  { const m=/<link rel="apple-touch-icon" href="([^"]+)"/.exec(html); ok('iOS: the touch icon', !!m && fs.existsSync(path.join(dir, m[1]))); }
  ok('the viewport does not cover the notch (viewport-fit=cover)', /viewport-fit=cover/.test(meta('viewport')||''));
  notes.push(`${CASES.length} made-up devices: the card on ${CASES.filter(c=>c[2]).map(c=>c[0]).join(' and ')} only; manifest ${M.display}, ${M.orientation}, ${M.icons.length} icons; iOS tags in place`);
  return { cases:n, total:d.length, differences:d, notes };
}
/* NIGHT-6: THE FOREST'S FILES (tools/forest-bake.mjs). Every prepared file matches what the tool draws now, pixel for pixel (CONTROL a changed
   pixel is caught); the PNG writer and reader round-trip; the forest's files stay inside the user's budget (CONTROL 16 MB is over it). The
   sizes are printed every run (the user's rule: report the size in every slice). */
async function nightForestFiles(){
  const d=[], notes=[]; let n=0; const miss=s=>d.push(s), B=await import(new URL('./forest-bake.mjs', import.meta.url).href);
  const baked=B.bakeAll(), r=B.check(baked); n+=r.cases; d.push(...r.differences);   // drawn once (the masters take seconds)
  { const b=baked.map((f,i)=>i ? f : { ...f, px:f.px.slice() }); b[0].px[1000]^=0x40; const c=B.check(b); n++; if(!c.differences.length) miss('CONTROL: a changed pixel was not caught'); }
  for(const f of baked){ const g=B.pngRead(B.pngOf(f)); n++; if(g.w!==f.w || g.h!==f.h || g.px.some((v,i)=>v!==f.px[i])) miss(f.name+': the PNG round trip differs'); }
  const S=B.forestSizes(), over=t=>t>B.FOREST_BUDGET, MB=x=>(x/1048576).toFixed(2)+' MB', KB=x=>(x/1024).toFixed(1)+' KB'; n+=2;
  if(over(S.total)) miss(`the forest's files are ${MB(S.total)}, over the budget of ${MB(B.FOREST_BUDGET)}`); if(!over(31*1048576)) miss('CONTROL: 31 MB is not over the budget');
  notes.push(`the forest's files: ${MB(S.total)} of ${MB(B.FOREST_BUDGET)} — code ${KB(S.code)}, prepared files ${KB(S.files)} (${S.list.filter(([f])=>!f.endsWith('.js')).map(([f,b])=>f.split('/').pop()+' '+KB(b)).join(', ')})`);
  notes.push(`per level (code + that level's files): high ${MB(S.levels.high)}, medium ${MB(S.levels.medium)}, low ${MB(S.levels.low)}`);
  return { cases:n, total:d.length, differences:d, notes };
}
/* RUN 9 (slice 4): THE RARE EVENTS' schedule (core/night.js rareStep) over 8 simulated hours with a long-held note now and then: the same
   seed gives the same night; never the same kind twice in a row (CONTROL: without the rule a repeat appears); a timed event never comes
   sooner than gapLo after the last, a flower never sooner than bloomGap and only while a note is held >= hold; every few minutes (10…30 an
   hour); all three kinds happen; the first in 100…170 s; without held notes no flower ever; the emblem's five points (an arc, the middle
   one highest, symmetric) */
async function rareCore(){
  const d=[]; let n=0; const miss=s=>d.push(s);
  const N=await import(new URL('../apps/night/pure/cycle.js', import.meta.url).href), K=N.RARE, H=8*3600;
  const sim=(opt={}, plays=true)=>{ const st=N.rareInit(K.seed, 0, opt), ev=[], Rp=(()=>{ let a=12345; return ()=>{ a=(Math.imul(a,1103515245)+12345)>>>0; return a/4294967296; }; })(); let hs=-1, he=-1;
    for(let t=0;t<=H;t++){ if(plays && t>he+30 && Rp()<0.012){ hs=t; he=t+3+Math.floor(Rp()*5); } const held= t>=hs && t<he ? t-hs : 0; const k=N.rareStep(st, t, held); if(k) ev.push({ k, t, held }); }
    return ev; };
  const A=sim(), B=sim(); n++; if(JSON.stringify(A)!==JSON.stringify(B)) miss('two nights from one seed differ');
  let rep=0, early=0, badBloom=0; for(let i=1;i<A.length;i++){ if(A[i].k===A[i-1].k) rep++; const gap=A[i].t-A[i-1].t;
    if(A[i].k==='bloom' ? gap<K.bloomGap : gap<K.gapLo) early++; } for(const e of A) if(e.k==='bloom' && e.held<K.hold) badBloom++;
  n+=3; if(rep) miss(rep+' repeats in a row'); if(early) miss(early+' events too soon after the last'); if(badBloom) miss(badBloom+' flowers without a long-held note');
  const perH=A.length/8, kinds=new Set(A.map(e=>e.k)); n+=3; if(!(perH>=10 && perH<=30)) miss(perH.toFixed(1)+' events an hour'); if(kinds.size!==3) miss('kinds seen: '+[...kinds].join(', '));
  const Q=sim({}, false); n++;
  if(!(Q[0].t>=K.first[0] && Q[0].t<=K.first[1]+1)) miss('the first timed event at '+Q[0].t+' s');   // a held note may open a flower sooner (a minute in)
  n++; if(Q.some(e=>e.k==='bloom')) miss('a flower without any held note');
  const C=sim({ repeat:true }); let rc=0; for(let i=1;i<C.length;i++) if(C[i].k===C[i-1].k) rc++; n++; if(!rc) miss('CONTROL: without the rule no repeat appeared (the rule check cannot fail)');
  const P=N.emblemPoints(); n+=2; if(P.length!==5 || P[2][1]!==Math.max(...P.map(p=>p[1]))) miss('emblem points: '+JSON.stringify(P));
  if(Math.abs(P[0][0]+P[4][0])>1e-12 || Math.abs(P[0][1]-P[4][1])>1e-12 || Math.abs(P[1][0]+P[3][0])>1e-12) miss('the emblem is not symmetric');
  return { cases:n, total:d.length, differences:d };
}
/* ENG2 (RUN 4): the provisional power class and the dropout rate — exact values; CONTROLS: a factor over the threshold must give
   'low'; a rate from too short a window must be null (never a guess) */
async function engCore(){
  const d=[]; let n=0; const eq=(what,a,b)=>{ n++; if(JSON.stringify(a)!==JSON.stringify(b)) d.push(`${what}: ${JSON.stringify(a)} vs ${JSON.stringify(b)}`); };
  const K=await import(new URL('../core/pure/engclass.js', import.meta.url).href), T=K.ENG_THRESH;
  eq('no benchmark → unknown', K.engClass({}).cls, 'unknown');
  eq('fast audio, fast detection → high', K.engClass({ factor:0.5, detectMs:20 }).cls, 'high');
  eq('fast audio, no detection yet → high', K.engClass({ factor:0.5 }).cls, 'high');
  eq('between → mid', K.engClass({ factor:1.5, detectMs:50 }).cls, 'mid');
  eq('CONTROL: a factor over the low threshold → low', K.engClass({ factor:T.factor.low+0.01, detectMs:20 }).cls, 'low');
  eq('slow detection → low', K.engClass({ factor:0.5, detectMs:T.detect.low+1 }).cls, 'low');
  eq('software graphics → low', K.engClass({ factor:0.5, softwareGL:true }).cls, 'low');
  eq('the thresholds are frozen', Object.isFrozen(T) && Object.isFrozen(T.factor), true);
  eq('the class is marked provisional', K.ENG_CLASS_PROVISIONAL, true);
  const ua='UA/1', tx=K.benchText(0.42, ua, '2026-10-17T00:00:00.000Z');
  eq('the benchmark cache round trip', K.benchOf(tx, ua), { factor:0.42, at:'2026-10-17T00:00:00.000Z' });
  eq('another user agent → re-measure', K.benchOf(tx, 'UA/2'), null);
  eq('a broken cache → re-measure', K.benchOf('{', ua), null);
  eq('dropouts: 3 events in 30 s → 6 per minute', K.dropRate([[0,10],[15e3,11],[30e3,13]], 30e3), 6);
  eq('dropouts: only the last 60 s count (3 events in the window)', K.dropRate([[0,0],[30e3,100],[60e3,100],[90e3,103]], 90e3), 3);
  eq('CONTROL: a window under 10 s → null (never guessed)', K.dropRate([[0,0],[5e3,4]], 5e3), null);
  eq('no samples → null', K.dropRate([], 0), null);
  eq('a counter that restarted (new context) restarts the window', K.dropRate([[0,50],[20e3,60],[30e3,2],[45e3,5]], 45e3), 12);
  return { cases:n, total:d.length, differences:d };
}
async function packCore(){
  const d=[]; let n=0; const eq=(what,a,b)=>{ n++; if(JSON.stringify(a)!==JSON.stringify(b)) d.push(`${what}: ${JSON.stringify(a)} vs ${JSON.stringify(b)}`); };
  const K=await import(new URL('../core/pure/pack.js', import.meta.url).href), REG=await import(new URL('../core/pure/registry.js', import.meta.url).href);
  const F=JSON.parse(await readFile(new URL('./pack-test-licence.json', import.meta.url),'utf8')), today='2026-10-16';
  eq('the fixture pack passes the check', K.packCheck(F.pack), []);
  eq('a newer pack version is refused in words', K.packCheck({ ...F.pack, version:2 }).some(x=>/newer Handsong/.test(x)), true);
  eq('an item outside its pack is refused', K.packCheck({ ...F.pack, items:[{ kind:'timbre', id:'other/x' }] }).length>0, true);
  eq('an item named twice is refused', K.packCheck({ ...F.pack, items:[F.pack.items[0], F.pack.items[0]] }).length>0, true);
  /* the shipped TEST public key verifies the fixture keys */
  { const v=await K.keyVerify(F.key,{ today }); eq('the fixture key verifies with the shipped test key (CONTROL: a valid key passes)', [v.ok, v.pack], [true, 'test-pack']); }
  eq('the fixture key for another pack verifies — for that pack', (await K.keyVerify(F.otherPackKey,{ today })).pack, 'other-pack');
  eq('an expired fixture key is refused', (await K.keyVerify(F.expiredKey,{ today })).why, 'expired');
  /* a fresh pair for tamper cases */
  const kp=await crypto.subtle.generateKey({ name:'ECDSA', namedCurve:'P-256' }, true, ['sign','verify']);
  const spki=Buffer.from(await crypto.subtle.exportKey('spki', kp.publicKey)).toString('base64'), pub={ t:spki };
  const base={ v:K.KEY_FORMAT, kid:'t', pack:'test-pack', key:'k-1', issued:'2026-10-16' };
  const good=await K.keySign(base, kp.privateKey);
  eq('a fresh key verifies with its public key', (await K.keyVerify(good,{ pubkeys:pub, today })).ok, true);
  eq('a key signed by another issuer under the test key id is refused by the shipped key', (await K.keyVerify(await K.keySign({ ...base, kid:'test' }, kp.privateKey),{ today })).why, 'signature');
  { const [h,p,s]=good.split('.'); const P=JSON.parse(Buffer.from(p.replace(/-/g,'+').replace(/_/g,'/'),'base64').toString()); P.pack='free-loot';
    const p2=Buffer.from(JSON.stringify(P)).toString('base64').replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
    eq('a changed payload is refused (signature)', (await K.keyVerify(`${h}.${p2}.${s}`,{ pubkeys:pub, today })).why, 'signature');
    const s2=(s[0]==='A'?'B':'A')+s.slice(1);
    eq('a changed signature is refused (signature)', (await K.keyVerify(`${h}.${p}.${s2}`,{ pubkeys:pub, today })).why, 'signature'); }
  eq('an unknown key id is refused', (await K.keyVerify(await K.keySign({ ...base, kid:'nobody' }, kp.privateKey),{ pubkeys:pub, today })).why, 'unknownKey');
  eq('a newer key format is refused', (await K.keyVerify(await K.keySign({ ...base, v:2 }, kp.privateKey),{ pubkeys:pub, today })).why, 'format');
  eq('another key prefix is refused (format)', (await K.keyVerify(good.replace(/^HS1/,'HS2'),{ pubkeys:pub, today })).why, 'format');
  eq('an expired key is refused', (await K.keyVerify(await K.keySign({ ...base, until:'2026-10-15' }, kp.privateKey),{ pubkeys:pub, today })).why, 'expired');
  eq('a key valid until today passes', (await K.keyVerify(await K.keySign({ ...base, until:'2026-10-16' }, kp.privateKey),{ pubkeys:pub, today })).ok, true);
  for(const [w,t] of [['empty',''],['garbage','hello'],['two parts','HS1.abc'],['bad base64','HS1.@@@.###'],['not JSON',`HS1.${Buffer.from('nope').toString('base64')}.${good.split('.')[2]}`]])
    eq(`malformed (${w}) is refused`, (await K.keyVerify(t,{ pubkeys:pub, today })).why, 'malformed');
  /* the gate and the registry */
  const G=K.createPackGate(), R=REG.createRegistry('timbre',{ gate:G });
  R.add({ id:'solo.supersaw' },{ builtin:true }); R.add({ id:'test-pack/glass-bell' });
  eq('a pack record is out of the order while its pack is locked', [R.order(), R.isLocked('test-pack/glass-bell'), !!R.get('test-pack/glass-bell')], [['solo.supersaw'], true, true]);
  eq('a key for another pack does not unlock it', (await K.packUnlock(G, F.pack, F.otherPackKey,{ today })).why, 'wrongPack');
  eq('a tampered key does not unlock it', (await K.packUnlock(G, F.pack, F.key.slice(0,-2)+(F.key.endsWith('A')?'BB':'AA'),{ today })).ok, false);
  eq('the right key unlocks it', [(await K.packUnlock(G, F.pack, F.key,{ today })).ok, R.order(), R.isLocked('test-pack/glass-bell')], [true, ['solo.supersaw','test-pack/glass-bell'], false]);
  { const G2=K.createPackGate(); eq('a free pack opens without a key', [(await K.packUnlock(G2, { ...F.pack, licence:false }, null)).ok, G2.unlocked('test-pack')], [true, true]); }
  /* CONTROL: a gate that never locks must be caught by the locked case */
  { const R2=REG.createRegistry('timbre',{ gate:{ usable:()=>true } }); R2.add({ id:'test-pack/glass-bell' }); n++;
    if(!R2.order().includes('test-pack/glass-bell')) d.push('CONTROL: a gate that never locks hid the record — the locked check cannot tell'); }
  return { cases:n, total:d.length, differences:d };
}
let REG;
try{
  P=await import(new URL('../tools/probes/core/probedata.js', import.meta.url).href);
  await import(new URL('../tools/probes/core/data.js', import.meta.url).href);   // PROBE1: the data rows register themselves (flag node)
  REG=await import(new URL('../tools/probes/core/rows.js', import.meta.url).href);
  ({ loadReport }=await import(new URL('../core/scaleload.js', import.meta.url).href));
  LIC=await import(new URL('./check-licences.mjs', import.meta.url).href);   // LIC1: the licence register (text only, no app code)
  NIX=await import(new URL('./name-index.mjs', import.meta.url).href);   // DOC1 leftover: docs/core/NAME-INDEX.md generated from the code (text only)
  LAT=await import(new URL('../core/pure/latency.js', import.meta.url).href);
  HS=await import(new URL('../core/pure/handsched.js', import.meta.url).href);   // LAT2: the search schedule (pure core)
  CL=await import(new URL('../core/pure/camlight.js', import.meta.url).href);    // LAT3: low light (pure core)
  GF=await import(new URL('../core/gestures/features.js', import.meta.url).href);   // GES1: the pure gesture math
  CFG=await import(new URL('../core/config.js', import.meta.url).href);
  FMT=await import(new URL('../core/pure/format.js', import.meta.url).href);    // FMT1: the file-format core
  IDR=await import(new URL('../core/pure/registry.js', import.meta.url).href);  // FMT1: permanent ids and the registry
  SONGF=await import(new URL('../core/pure/songfile.js', import.meta.url).href);   // SAVE1: the song file's pure core
  DSP=await import(new URL('../core/pure/dsp.js', import.meta.url).href);   // SND-F1: the pure DSP core (Night forest IR, dynamics curve)   // LAT1: the pure core (no DOM, no Web Audio — runs in node)
}catch(e){ out('[probe-data] ERROR loading the data modules: '+String(e&&e.stack||e)); verdict(false,'the data modules did not load'); process.exit(1); }
const loadMs=Math.round(performance.now()-T00);

// PROBE1: the browser's data rows come from the registry (same names, runs and reads as P.all, in its order); then the node-only rows
/* NIGHT-8b: THE FULL-SCREEN ICONS (apps/night/pure/fsicons.js FS_ENTER, FS_EXIT) — the user saw a pinwheel. Each is four separate filled L brackets
   (closed axis-aligned outlines of six corners, one per quarter, at least 4 units apart), the whole drawing mirror-symmetric left ↔ right and
   top ↔ bottom (a pinwheel is turned, never mirrored); «in»: each bracket's corner at the outer corner, «out»: towards the middle. CONTROL a
   pinwheel (one uneven L turned four times round the middle) fails the mirror test. */
/* CORE-20: NIGHT LOADS ONLY ITS OWN MODES — core/scaleload.js loadScaleSubset (the very loader the page runs, reading core/data/ from disk) with Night's
   rooms (apps/night/rooms/index.js, through pure/room.js roomModes) and its profile's moods (apps/night/data/night.json): every mode Night names is
   loaded with what it needs, nothing else, no problem; the files asked are the index, the menu, those modes and what they name; each record equals
   the full loader's value for value. CONTROLS: (A) a room naming a mode the loading never saw (the first such built-in; RAIN-R1) fails the «named ⊆ loaded» check; (B) the
   same room given to the loading gets it (adding a mode = naming it in a room); (C) a room naming a mode that does not exist fails; (D) a profile
   mood alone gets its mode loaded. */
async function nightScalesLoad(){
  const d=[], notes=[]; let n=0; const miss=s=>d.push(s), U=f=>new URL(f, import.meta.url).href;
  const SL=await import(U('../core/scaleload.js')), RI=await import(U('../apps/night/rooms/index.js')), PR=await import(U('../apps/night/pure/room.js'));
  const prof=JSON.parse(await readFile(new URL('../apps/night/data/night.json', import.meta.url), 'utf8'));
  const recs=RI.ROOMS.map(R=>R.record), roomIds=PR.roomModes(recs), named=ids=>[...new Set([...prof.moods, ...ids])];
  const load=async (ids, rec)=>{ const problems=[]; const r=await SL.loadScaleSubset(ids, Promise.resolve({ rec }), problems); return { ...r, problems }; };
  const lacks=(want, L)=>want.filter(id=>!L.D.manifest.modes.includes(id));
  const L=await load(roomIds, prof), want=named(roomIds);
  n+=4; const lk=lacks(want, L);
  if(lk.length) miss('named by Night but not loaded: '+lk.join(', '));
  if(L.D.manifest.modes.length!==want.length) miss(`loaded ${L.D.manifest.modes.join(', ')} — Night names ${want.join(', ')}`);
  if(L.problems.length) miss('problems: '+L.problems.map(p=>p.file+': '+p.why).join('; '));
  if(SL.loadReport.emergency) miss('the emergency pair was used');
  /* the files asked: exactly the index, the menu, the modes and what each names */
  { n++; const need=new Set(['index.json','menu.json']); for(const id of want){ const m=L.D.modes[id]; if(!m) continue; need.add(`modes/${id}.json`); need.add(`tunings/${m.tuning}.json`);
      const ch=m.chords||{}; if(ch.palette) need.add(`palettes/${ch.palette}.json`); if(ch.modes){ need.add(`chordmodes/${ch.modes}.json`); for(const x of (L.D.chordModeSets[ch.modes]||{ modes:[] }).modes) if(x.set && x.set.palette) need.add(`palettes/${x.set.palette}.json`); } }
    const extra=L.files.filter(f=>!need.has(f)), short=[...need].filter(f=>!L.files.includes(f));
    if(extra.length || short.length) miss(`files asked: extra ${extra.join(', ')||'none'}, missing ${short.join(', ')||'none'}`);
    notes.push(`Night: ${want.length} modes (${want.join(', ')}) from ${L.files.length} files (${L.files.join(', ')}) instead of every built-in`); }
  /* each record equals the full loader's */
  { const F=await SL.loadScaleData(); for(const [sect, ids] of [['modes', L.D.manifest.modes], ['tunings', L.D.manifest.tunings], ['chordModeSets', L.D.manifest.chordModeSets], ['palettes', L.D.manifest.palettes]]) for(const id of ids){ n++;
      if(JSON.stringify(L.D[sect][id])!==JSON.stringify(F[sect][id])) miss(`${sect} ${id}: not the full loader's record`); } }
  /* CONTROLS */
  { const all=JSON.parse(await readFile(new URL('../core/data/index.json', import.meta.url), 'utf8')).modes, unseen=all.find(id=>!L.D.manifest.modes.includes(id) && id!=='phrygian');   // RAIN-R1: the rain's moods load «dorian» (a parent): the control takes a mode never loaded
    const room={ ...recs[0], moods:{ ...recs[0].moods, [unseen]:recs[0].look } }, ri=PR.roomModes([...recs, room]);
    n++; if(!unseen || !lacks(named(ri), L).includes(unseen)) miss(`CONTROL A: a room naming a mode the loading never saw (${unseen}) passed the check`);
    n++; const B=await load(ri, prof); if(lacks(named(ri), B).length) miss('CONTROL B: a mode named in a room was not loaded: '+lacks(named(ri), B).join(', '));
    n++; const ghost={ ...recs[0], moods:{ ...recs[0].moods, 'no-such-mode':recs[0].look } }, gi=PR.roomModes([...recs, ghost]), C=await load(gi, prof);
    if(!lacks(named(gi), C).includes('no-such-mode') || !C.problems.some(p=>/no-such-mode/.test(p.file))) miss('CONTROL C: a room naming a mode that does not exist was not caught');
    n++; const Dp=await load(roomIds, { ...prof, moods:[...prof.moods, 'phrygian'] }); if(!Dp.D.manifest.modes.includes('phrygian')) miss('CONTROL D: a mood named only in the profile was not loaded');
    notes.push('CONTROLS: an unloaded room mode caught; a room mode loaded once named; a missing mode caught; a profile mood loaded'); }
  return { cases:n, total:d.length, differences:d, notes };
}
/* CORE-20: MEDIAPIPE'S BINARY EARLY, NEVER AGAINST THE PAGE'S OWN FILES — apps/night/early.js names the very files core/handdet.js loads (CORE-22:
   its own copy, MP_SOURCES.own — the wasm folder resolved from each file's own address: the SIMD loader and binary MediaPipe picks); it names no other
   host, waits for the load event and for Begin to work before it preloads, never preloads the model (the early model build already asks for it), skips
   Save-Data and the old-start / old-load CONTROLS, and the page loads it right after the guard, before any module. CONTROL: an address one character
   off is caught. */
async function nightEarlyModel(){
  const d=[], notes=[]; let n=0; const miss=s=>d.push(s), rd=f=>readFile(new URL(f, import.meta.url), 'utf8');
  const H=await rd('../core/handdet.js'), E=await rd('../apps/night/early.js'), page=await rd('../apps/night/index.html');
  const code=E.replace(/\/\*[\s\S]*?\*\//g, ' ');
  const c=(src, re)=>{ const m=re.exec(src); return m ? m[1] : null; };
  const base=new URL('../', import.meta.url), relOf=(spec, from)=>spec==null ? null : new URL(spec, new URL(from, base)).href.slice(base.href.length);
  const wasm=relOf(c(H, /own:[\s\S]*?wasm:new URL\('([^']+)'/), 'core/handdet.js'), eMP=relOf(c(code, /MP=new URL\('([^']+)'/), 'apps/night/early.js');
  const judge=mp=>{ const b=[]; if(!wasm) b.push('core/handdet.js names no own wasm folder'); else if(mp+'/wasm'!==wasm) b.push(`wasm folder ${mp}/wasm ≠ ${wasm}`); return b; };
  n++; const bad=judge(eMP); if(bad.length) miss('early.js names other files than core/handdet.js: '+bad.join('; '));
  n++; if(!judge(eMP+'x').length) miss('CONTROL: an address one character off passed');
  n++; if(/https?:\/\//.test(code)) miss('early.js names another host (CORE-22: our own origin only)');
  n++; if(!/vision_wasm_internal\.wasm/.test(code) || !/vision_wasm_internal\.js/.test(code)) miss('early.js does not name the SIMD loader and binary');
  n++; if(/hand_landmarker|mediapipe-models|modulepreload/.test(code)) miss('early.js preloads the model or the library (the early model build asks for them already: a later preload downloads twice)');
  n++; if(!/addEventListener\('load'/.test(code) || !/__nightBoot/.test(code) || !/requestIdleCallback/.test(code)) miss('early.js does not wait for the load event, Begin working and an idle moment');
  n++; if(!/saveData/.test(code) || !/oldstart/.test(code) || !/oldload/.test(code)) miss('early.js does not skip Save-Data or the old-start / old-load CONTROLS');
  n++; { const iG=page.indexOf('src="guard.js"'), iE=page.indexOf('src="early.js"'), iM=page.indexOf('type="module"'); if(!(iG>0 && iE>iG && (iM<0 || iE<iM))) miss('the page does not load early.js right after the guard, before the modules'); }
  notes.push(`early files: ${wasm}/vision_wasm_internal.{js,wasm} (our own origin), after the load event and Begin working`);
  return { cases:n, total:d.length, differences:d, notes };
}
/* CORE-22 — «MEDIAPIPE FROM OUR ORIGIN (core)»: (1) core/handdet.js's own copy (MP_SOURCES.own: the library, the wasm folder, the model, under
   core/vendor/mediapipe/<MP_VER>/) exists, and every vendored file equals the SHA-256 its README.md pins (the bytes the apps loaded from the CDN);
   (2) the default stays the CDN (an app that does not opt in: core rule 4) and both app entries opt in (handFiles 'own'), as do the probes that build a
   detector themselves; (3) both pages' CSP name no host at all — script-src 'self' 'wasm-unsafe-eval', connect-src 'self' — so the browser refuses
   MediaPipe's old hosts (the runner's CSP row proves the refusal live); (4) the register lists every vendored file as shipped. CONTROLS: a hash one
   character off, and a CSP that still names a host, are caught. */
async function coreMpOwn(){
  const d=[], notes=[]; let n=0; const miss=s=>d.push(s), fs=await import('node:fs'), { createHash }=await import('node:crypto');
  const rd=f=>readFile(new URL('../'+f, import.meta.url), 'utf8'), H=await rd('core/handdet.js');
  const ver=(/export const MP_VER='([^']+)'/.exec(H)||[])[1], dir=`core/vendor/mediapipe/${ver}/`;
  n++; if(!ver) miss('core/handdet.js has no MP_VER');
  const own=[...((/own:Object\.freeze\(\{([\s\S]*?)\}\)\s*\}\)/.exec(H)||[])[1]||'').matchAll(/new URL\('\.\/([^']+)'/g)].map(m=>'core/'+m[1]);
  n++; if(own.length!==3 || own.some(p=>!p.startsWith(dir))) miss('MP_SOURCES.own is not three addresses under '+dir+': '+JSON.stringify(own));
  for(const p of own){ n++; if(!fs.existsSync(new URL('../'+p, import.meta.url))) miss('missing: '+p); }
  const readme=await rd(dir+'README.md').catch(()=>''), pins=[...readme.matchAll(/^\| `([^`]+)` \|[^|]*\| (\d+) \| `([0-9a-f]{64})` \|$/gm)].map(m=>({ f:m[1], bytes:+m[2], sha:m[3] }));
  n++; if(pins.length<7) miss(`${dir}README.md pins ${pins.length} files (7 expected)`);
  const shaOf=p=>createHash('sha256').update(fs.readFileSync(new URL('../'+p, import.meta.url))).digest('hex');
  const judge=list=>list.filter(x=>{ try{ return shaOf(dir+x.f)!==x.sha; }catch(e){ return true; } }).map(x=>x.f);
  n++; { const bad=judge(pins); if(bad.length) miss('vendored files differ from their pinned hash: '+bad.join(', ')); }
  n++; if(pins.length && !judge([{ ...pins[0], sha:(pins[0].sha[0]==='0'?'1':'0')+pins[0].sha.slice(1) }]).length) miss('CONTROL: a hash one character off passed');
  const onDisk=fs.readdirSync(new URL('../'+dir, import.meta.url), { recursive:true, withFileTypes:true }).filter(e=>e.isFile()).map(e=>(e.parentPath||e.path).replace(/\\/g,'/').replace(/^.*\/mediapipe\/[^/]+\/?/, '')+'/'+e.name).map(x=>x.replace(/^\//,''));
  n++; { const extra=onDisk.filter(x=>x!=='README.md' && !pins.some(p=>p.f===x)); if(extra.length) miss('vendored files without a pinned hash: '+extra.join(', ')); }
  n++; if(!/files:src='cdn'/.test(H) || !/MP_SOURCES\[src==='own' \? 'own' : 'cdn'\]/.test(H)) miss('core/handdet.js: the default is no longer the CDN (core rule 4)');
  for(const [f, re] of [['apps/full/main.js', /handFiles:'own'/], ['apps/night/main.js', /handFiles:'own'/], ['tools/probes/core/handstats.js', /files:'own'/], ['tools/probes/core/detect.js', /handFilesOf\(\)==='own'/]]){ n++; if(!re.test(await rd(f))) miss(f+' does not opt in to our own copy'); }
  const cspOf=h=>(/<meta http-equiv="Content-Security-Policy" content="([^"]*)"/.exec(h)||[])[1]||'';
  const cspBad=c=>{ const b=[]; if(!c) b.push('no policy'); if(/https?:/.test(c)) b.push('names a host'); if(!/script-src 'self' 'wasm-unsafe-eval';/.test(c)) b.push('script-src is not «self + wasm»'); if(!/connect-src 'self';/.test(c)) b.push('connect-src is not «self»'); return b; };
  for(const f of ['apps/full/index.html','apps/night/index.html','tools/probes/core/handstats.html']){ n++; const b=cspBad(cspOf(await rd(f))); if(b.length) miss(`${f}: the CSP ${b.join(', ')}`); }
  n++; if(!cspBad(cspOf(await rd('apps/night/index.html')).replace("connect-src 'self';", "connect-src 'self' https://storage.googleapis.com/mediapipe-models/;")).length) miss('CONTROL: a CSP naming the old model host passed');
  const reg=JSON.parse(await rd('tools/licences.json')), listed=new Set(reg.items.filter(i=>/^mediapipe-/.test(i.id) && i.use==='shipped').flatMap(i=>i.files||[]));
  n++; { const un=onDisk.map(x=>dir+x).filter(x=>!listed.has(x)); if(un.length) miss('vendored files not in the register as shipped: '+un.join(', ')); }
  notes.push(`MediaPipe ${ver}: ${pins.length} files pinned (${(pins.reduce((s,p)=>s+p.bytes,0)/1048576).toFixed(1)} MB) and matching; both pages' CSP name only 'self'; default CDN, both apps opt in`);
  return { cases:n, total:d.length, differences:d, notes };
}
/* NIGHT-14 — «NIGHT precache list (app)»: (1) tools/precache.mjs on a made-up built tree: a tool, a development room, sw.js, a doc and a licence text
   are never listed; MediaPipe's binaries carry their group (simd / nosimd); the list round-trips through sw.js; one changed byte changes the version;
   a tree whose sw.js lost its PRECACHE line fails (CONTROL). (2) The skip list against the forest's own tables: no file a level fetches (FOREST_TEX's set
   for the level, minus the floor it does not draw — FOREST_LEVELS groundScan) is skipped, and every skipped file is one no level fetches (CONTROL: a skip
   catching a level's file is caught). (3) The repository's sw.js caches nothing (PRECACHE null, the fetch handler returns at once); the build writes the
   list for Night only (RAIN-R1: with the on-demand stage — the rain's media last, stage 2; «NIGHT two rooms» judges which files). */
async function nightPrecacheList(){
  const d=[], notes=[]; let n=0; const miss=s=>d.push(s), fs=await import('node:fs'), os=await import('node:os'), path=await import('node:path');
  const PC=await import(new URL('./precache.mjs', import.meta.url).href), rd=f=>readFile(new URL('../'+f, import.meta.url), 'utf8');
  const sw=await rd('apps/night/sw.js');
  /* (1) a made-up tree */
  const T=fs.mkdtempSync(path.join(os.tmpdir(), 'handsong-pc-')), put=(p, t)=>{ fs.mkdirSync(path.dirname(path.join(T,p)), { recursive:true }); fs.writeFileSync(path.join(T,p), t); };
  try{
    for(const p of ['index.html','manifest.json','icons/i.png','core/a.js','core/data/m.json','core/vendor/mediapipe/9/vision_bundle.mjs','core/vendor/mediapipe/9/wasm/vision_wasm_internal.wasm','core/vendor/mediapipe/9/wasm/vision_wasm_nosimd_internal.wasm',
      'core/vendor/mediapipe/9/LICENSE','core/vendor/mediapipe/9/README.md','tools/probes/x.js','apps/night/rooms/rain/r.js','apps/night/rooms/forest/tex/ground-1024.png','apps/night/rooms/forest/tex/groundm-1024.png','THIRD-PARTY-LICENSES.md',
      'apps/night/rooms/forest/sound/s.mp3','apps/night/rooms/forest/still/s.webp','apps/night/rooms/rain/still/r.webp','apps/night/rooms/rain/city/c.webp','apps/night/rooms/rain/sound/r.mp3']) put(p, p);   // NIGHT-14b: a room's still/ and sound/ (named by its record) listed; RAIN-R1: the rain's too, its city by its own pattern
    put('sw.js', sw);
    const L=PC.precachePaths(T, ['core/a.js','tools/probes/x.js','apps/night/rooms/rain/r.js','sw.js','apps/night/rooms/forest/tex/ground-1024.png','apps/night/rooms/forest/tex/groundm-1024.png','core/missing.js'], PC.NIGHT_SKIP, PC.NIGHT_INCLUDE);
    const want=['core/a.js','core/data/m.json','core/vendor/mediapipe/9/vision_bundle.mjs','core/vendor/mediapipe/9/wasm/vision_wasm_internal.wasm','core/vendor/mediapipe/9/wasm/vision_wasm_nosimd_internal.wasm','apps/night/rooms/forest/tex/groundm-1024.png','icons/i.png','index.html','manifest.json',
      'apps/night/rooms/forest/sound/s.mp3','apps/night/rooms/forest/still/s.webp','apps/night/rooms/rain/r.js','apps/night/rooms/rain/still/r.webp','apps/night/rooms/rain/city/c.webp','apps/night/rooms/rain/sound/r.mp3'].sort();
    n++; if(JSON.stringify(L)!==JSON.stringify(want)) miss('the list of a made-up tree: '+JSON.stringify(L)+' (expected '+JSON.stringify(want)+')');
    const r1=PC.writePrecache(T, L, [/^icons\//], PC.NIGHT_DEMAND), P1=PC.readPrecache(T);
    n++; if(!P1 || P1.version!==r1.version || P1.files.length!==L.length) miss('the list does not round-trip through sw.js');
    n++; { const g=Object.fromEntries(P1.files.map(f=>[f[0], f[3]])); if(g['core/vendor/mediapipe/9/wasm/vision_wasm_internal.wasm']!=='simd' || g['core/vendor/mediapipe/9/wasm/vision_wasm_nosimd_internal.wasm']!=='nosimd' || g['core/a.js']!=='') miss('MediaPipe\'s groups are wrong: '+JSON.stringify(g)); }
    /* NIGHT-14b: stage 1 = the later patterns' files, after the start files; RAIN-R1: stage 2 = on demand, last; within stage 0 MediaPipe last */
    n++; { const ord=P1.files.map(f=>f[0]), st=P1.files.map(f=>f[4]), z=st.filter(x=>x===0).length, v=ord.slice(0, z).map(p=>p.startsWith('core/vendor/')), iv=v.indexOf(true), at=p=>st[ord.indexOf(p)];
      if(at('icons/i.png')!==1 || st.filter(x=>x===1).length!==1 || at('apps/night/rooms/rain/city/c.webp')!==2 || at('apps/night/rooms/rain/sound/r.mp3')!==2 || st.filter(x=>x===2).length!==2
        || st.some((x, i)=>i && x<st[i-1]) || iv<1 || v.slice(iv).some(x=>!x) || at('apps/night/rooms/rain/r.js')!==0 || at('apps/night/rooms/rain/still/r.webp')!==0) miss('the stages or the order are wrong: '+JSON.stringify(P1.files.map(f=>[f[0], f[4]]))); }
    fs.appendFileSync(path.join(T,'core/a.js'), ' '); const r2=PC.rehashPrecache(T);
    n++; if(r2.version===r1.version) miss('one changed byte did not change the version');
    n++; { const P2=PC.readPrecache(T), f=P2 && P2.files.find(x=>x[0]==='icons/i.png'), g=P2 && P2.files.find(x=>x[0]==='apps/night/rooms/rain/city/c.webp'); if(!f || f[4]!==1 || !g || g[4]!==2) miss('a re-hash lost the stages'); }
    n++; if((fs.readFileSync(path.join(T,'sw.js'),'utf8').match(/^const PRECACHE=/gm)||[]).length!==1) miss('a re-hash left more than one PRECACHE line');
    fs.writeFileSync(path.join(T,'sw.js'), sw.replace('const PRECACHE=null;', 'const LIST=null;'));
    n++; let threw=false; try{ PC.writePrecache(T, L); }catch(e){ threw=true; } if(!threw) miss('CONTROL: a sw.js without its PRECACHE line was filled anyway'); else notes.push('CONTROL: a sw.js without its PRECACHE line fails the build');
  } finally { fs.rmSync(T, { recursive:true, force:true }); }
  /* (2) the skip list against the forest's tables */
  const F=await rd('apps/night/rooms/forest/forest.js'), R=(await import(new URL('../apps/night/rooms/forest/pure/room.js', import.meta.url).href)).FOREST_ROOM;
  const texOf=Object.fromEntries([...F.matchAll(/'([\w-]+)':new URL\('\.\/((?:tex|scan)\/[^']+)'/g)].map(m=>[m[1], 'apps/night/rooms/forest/'+m[2]]));
  const setsSrc=(/export const FOREST_TEX=Object\.freeze\(\{([\s\S]*?)\}\) \}\);/.exec(F)||[])[0]||'', sets={};
  for(const m of setsSrc.matchAll(/(\w+):Object\.freeze\(\{([^}]*)\}/g)) sets[m[1]]=Object.fromEntries([...m[2].matchAll(/(\w+):'([\w-]+)'/g)].map(x=>[x[1], x[2]]));
  const keys=re=>{ const m=re.exec(F); return m ? [...m[1].matchAll(/'(\w+)'/g)].map(x=>x[1]) : null; }, SCAN=keys(/const SCAN_KEYS=\[([^\]]*)\]/), BAKED=keys(/BAKED_KEYS=\[([^\]]*)\]/);
  n++; if(Object.keys(texOf).length<10 || !sets.full || !sets.reduced || !SCAN || !BAKED) miss('the forest\'s tables could not be read (FOREST_TEX, TEX, SCAN_KEYS, BAKED_KEYS)');
  const fetched=new Set(); for(const [lv, L] of Object.entries(R.levels)){ const set=sets[lv]; if(!set) continue; const skip=L.groundScan ? BAKED : SCAN; for(const [k, name] of Object.entries(set)) if(!skip.includes(k)) fetched.add(texOf[name]); }
  const judge=skip=>{ const b=[]; for(const p of fetched) if(skip.some(r=>r.test(p))) b.push('skips a file a level fetches: '+p); for(const p of Object.values(texOf)) if(skip.some(r=>r.test(p)) && fetched.has(p)) b.push(p); return [...new Set(b)]; };
  n++; { const b=judge(PC.NIGHT_SKIP); if(b.length) miss(b.join('; ')); }
  n++; { const skipped=Object.values(texOf).filter(p=>PC.NIGHT_SKIP.some(r=>r.test(p))); if(!skipped.length) miss('the skip list skips nothing of the forest (stale?)'); else notes.push(`skipped (no level fetches them): ${skipped.map(p=>p.split('/').pop()).join(', ')}`); }
  n++; if(!judge([...PC.NIGHT_SKIP, /groundm-1024\.png$/]).length) miss('CONTROL: a skip catching a level\'s file passed'); else notes.push('CONTROL: a skip catching a level\'s file is caught');
  /* (2b) NIGHT-14b: the later files against the Standard level (reduced, the default): nothing it fetches may wait for the top-up */
  const SF=(await import(new URL('../apps/night/pure/still.js', import.meta.url).href)).stillFile, FB='apps/night/rooms/forest/', std=new Set();
  { const Lv=R.levels.reduced, skip=Lv.groundScan ? BAKED : SCAN; for(const [k, name] of Object.entries(sets.reduced||{})) if(!skip.includes(k)) std.add(texOf[name]); }
  if(SF(R,'reduced')) std.add(FB+SF(R,'reduced')); if(R.still && R.still.over && R.still.over.sprites) std.add(FB+R.still.over.sprites);
  /* small fixes (2026-11-17): the FOREST-2 pictures (forest-natural.js NATURAL_TEX, files in forest/new/) — Standard's are start files, every level's are real */
  const NT=(await import(new URL('../apps/night/rooms/forest/forest-natural.js', import.meta.url).href)).NATURAL_TEX, newDir=fs.readdirSync(new URL('../apps/night/rooms/forest/new/', import.meta.url));
  const natFile=nm=>{ const f=newDir.find(x=>x.replace(/\.[a-z]+$/, '')===nm); return f ? FB+'new/'+f : null; }, natAll=[...new Set(Object.values(NT).flatMap(L=>Object.values(L)).map(natFile).filter(Boolean))];
  for(const nm of Object.values(NT.reduced)){ const f=natFile(nm); if(f) std.add(f); }
  const placesOf=Object.fromEntries([...F.matchAll(/(\w+):new URL\('\.\/(places\/[^']+)'/g)].map(m=>[m[1], FB+m[2]])); if(placesOf.reduced) std.add(placesOf.reduced);   // SPEED-1 step 7: each level's places file (Standard's a start file)
  const judgeLater=later=>[...std].filter(p=>later.some(r=>r.test(p)));
  n++; if(!placesOf.reduced || !placesOf.full) miss('the places files of the forest could not be read (PLACES)');
  n++; if(std.size<8 || !SF(R,'full')) miss(`the Standard level's files could not be read (${std.size})`); else { const b=judgeLater(PC.NIGHT_LATER); if(b.length) miss('the Standard level would wait for the top-up: '+b.join(', ')); else notes.push(`none of the Standard level's ${std.size} files waits for the top-up`); }
  n++; { const real=[...Object.values(texOf), FB+SF(R,'full'), FB+SF(R,'reduced'), ...natAll, ...Object.values(placesOf)], stale=PC.NIGHT_LATER.filter(r=>!r.source.startsWith('^icons') && !real.some(p=>r.test(p))); if(stale.length) miss('a later pattern matches no forest file (stale?): '+stale.map(String).join(', ')); }
  n++; if(!judgeLater([...PC.NIGHT_LATER, /litter-col-1024\.jpg$/]).length) miss('CONTROL: a later pattern catching a Standard file passed'); else notes.push('CONTROL: a later pattern catching a Standard file is caught');
  /* NIGHT-14c: every level's still is a start file (the start screen shows the chosen level's still first — a Detailed player offline included) */
  const stills=['full','reduced'].map(lv=>SF(R, lv)).filter(Boolean).map(s=>FB+s), stillLater=later=>stills.filter(p=>later.some(r=>r.test(p)));
  n++; if(stills.length!==2) miss('the stills could not be read'); else { const b=stillLater(PC.NIGHT_LATER); if(b.length) miss('a still waits for the top-up: '+b.join(', ')); else notes.push('every level\'s still is a start file'); }
  n++; if(!stillLater([...PC.NIGHT_LATER, /still-full\.webp$/]).length) miss('CONTROL: a later still passed'); else notes.push('CONTROL: a later still is caught');
  /* NIGHT-14c: the held Detailed's wiring (the behaviour itself: smoke «precache (NIGHT-14)» (6), with its CONTROL) */
  { const H=await rd('apps/night/scene/host.js'), I=await rd('apps/night/rooms/index.js'), M=await rd('apps/night/main.js'), U=await rd('apps/night/update.js');
    n++; if(!H.includes('await holdCheck(R); build=await R.load({ level });') || !/export const sceneLevel=\(\)=>held\|\|level;/.test(H) || !I.includes("has:(o={})=>import('./forest/forest.js').then(m=>m.forestHas(o.level))")
      || !M.includes('has:R.has') || !sw.includes("c.postMessage({ type:'handsong-night-files-in' })") || !U.includes("dispatchEvent(new Event('night-files-in'))") || !H.includes("addEventListener('night-files-in'"))
      miss('the held Detailed lost a link (host holdCheck / the room\'s has / main.js passing it / the worker\'s word / update.js relaying it)'); }
  /* (2c) NIGHT-14b: every media file a room record names (an address made at run time, unseen by the build's walk) is listed through NIGHT_INCLUDE */
  const roomsDir=new URL('../apps/night/rooms/', import.meta.url), named=[], tex=new Set(Object.values(texOf));
  for(const e of fs.readdirSync(roomsDir,{ withFileTypes:true })) if(e.isDirectory()){ const f=new URL(e.name+'/pure/room.js', roomsDir); if(!fs.existsSync(f)) continue;   // RAIN-R1: the rain's records too
    for(const m of fs.readFileSync(f,'utf8').matchAll(/'([\w./-]+\.(?:mp3|webp|png|jpg|wav|ogg))'/g)) named.push(`apps/night/rooms/${e.name}/${m[1]}`); }
  const judgeInc=list=>list.filter(p=>!PC.NIGHT_INCLUDE.some(r=>r.test(p)) && !tex.has(p));
  n++; if(named.length<4) miss(`the room records name ${named.length} media files (the read is stale?)`); else { const b=judgeInc(named); if(b.length) miss('named by a room record but not listed: '+b.join(', ')); else notes.push(`every media file the room records name is listed (${named.length})`); }
  n++; if(!judgeInc([...named, FB+'tex2/x.png']).length) miss('CONTROL: a room file outside the listed folders passed'); else notes.push('CONTROL: a room file outside the listed folders is caught');
  /* (3) the repository's worker and the build */
  n++; if((sw.match(/^const PRECACHE=null;/gm)||[]).length!==1 || !/if\(!PRECACHE\) return;/.test(sw)) miss('the repository\'s sw.js is not the no-cache worker (PRECACHE null, fetch passed on)');
  n++; if(!sw.includes('await fill(FILES.filter(f=>!f[4]));') || !sw.includes("for(const mode of ['force-cache', 'reload'])") || !sw.includes("t==='handsong-night-topup'") || !(await rd('apps/night/update.js')).includes("type:'handsong-night-topup'"))
    miss('the worker lost NIGHT-14b\'s install (the start files only, the browser\'s copy first, the top-up at the page\'s word)');
  const B=await rd('tools/build.mjs');
  n++; if(!/if\(NIGHTLIKE\) pc= app==='space' \? writePrecache\(OUT, precachePaths\(OUT, seen, inApp\(NIGHT_SKIP\), inApp\(NIGHT_INCLUDE\)\), inApp\(\[\.\.\.NIGHT_LATER, \.\.\.NIGHT_DEMAND\]\), \[\]\)\s*: writePrecache\(OUT, precachePaths\(OUT, seen, inApp\(NIGHT_SKIP\), inApp\(NIGHT_INCLUDE\)\), inApp\(NIGHT_LATER\), inApp\(NIGHT_DEMAND\)\)/.test(B) || !/const NIGHTLIKE=app==='night' \|\| app==='space', inApp=/.test(B)) miss('the build does not write Night\'s list (and only Night\'s and its copy Space\'s, each on its own folder; Space: the rain with the later files, nothing on demand)');   // SPACE-5; SPACE-20
  return { cases:n, total:d.length, differences:d, notes };
}
/* DESIGN-1 part B — «NIGHT room tint (app)»: every real room names a tint token whose colour (night.css --cv-<token>) is light enough for the
   interface (≥ 7 : 1 against the dark ink on it and against the night base: pure/room.js contrastOf, TINT_CONTRAST); night.css's default tint
   (--night-tint, and the registered property's initial value) is the FIRST room's, so the first paint already wears it. CONTROLS: a dark colour,
   a token missing from night.css and a default one character off must each be caught. */
async function nightRoomTint(){
  const d=[], notes=[]; let n=0; const miss=s=>d.push(s);
  const RV=await import(new URL('../apps/night/pure/room.js', import.meta.url).href), F=(await import(new URL('../apps/night/rooms/forest/pure/room.js', import.meta.url).href)).FOREST_ROOM;
  const css=(await readFile(new URL('../apps/night/night.css', import.meta.url),'utf8')).replace(/\/\*[\s\S]*?\*\//g,'');
  const tokOf=(c, name)=>{ const m=c.match(new RegExp('(?<![\\w-])--'+name+'\\s*:\\s*(#[0-9a-fA-F]{6})\\b')); return m ? m[1].toLowerCase() : null; };
  const judge=(c, rooms)=>{ const bad=[];
    for(const r of rooms){ const v=tokOf(c, 'cv-'+r.tint); if(!v){ bad.push(`${r.id}: no colour for its tint token --cv-${r.tint} in night.css`); continue; }
      const ci=RV.contrastOf(v, RV.TINT_INK), cb=RV.contrastOf(v, RV.TINT_BASE); if(ci<RV.TINT_CONTRAST || cb<RV.TINT_CONTRAST) bad.push(`${r.id}: its tint ${v} is too dark (${ci.toFixed(1)} : 1 against the ink, ${cb.toFixed(1)} : 1 against the base; at least ${RV.TINT_CONTRAST})`);
      else notes.push(`${r.id}: tint ${v} — ${ci.toFixed(1)} : 1 against the ink ${RV.TINT_INK}, ${cb.toFixed(1)} : 1 against the base ${RV.TINT_BASE}`); }
    const first=tokOf(c, 'cv-'+rooms[0].tint), def=tokOf(c, 'night-tint'), init=(c.match(/@property\s+--night-tint\s*\{[^}]*initial-value\s*:\s*(#[0-9a-fA-F]{6})/)||[])[1];
    if(!def || def!==first) bad.push(`night.css's default --night-tint ${def} is not the first room's tint ${first}`);
    if(!init || init.toLowerCase()!==first) bad.push(`the registered --night-tint's initial value ${init} is not the first room's tint ${first}`);
    if(tokOf(c, 'night-on-tint')!==RV.TINT_INK) bad.push(`night.css's --night-on-tint ${tokOf(c, 'night-on-tint')} is not the ink the contrast is judged against (${RV.TINT_INK})`);
    if(tokOf(c, 'night-base')!==RV.TINT_BASE) bad.push(`night.css's --night-base ${tokOf(c, 'night-base')} is not the base the contrast is judged against (${RV.TINT_BASE})`);
    return bad; };
  const RN=(await import(new URL('../apps/night/rooms/rain/pure/room.js', import.meta.url).href)).RAIN_ROOM, rooms=RV.ROOM_IDS.map(id=>[F, RN].find(r=>r.id===id)); n+=rooms.length;   // RAIN-R1
  if(rooms.some(r=>!r)) miss('a pinned room has no record here: '+RV.ROOM_IDS.join(', '));
  else { n+=4; for(const b of judge(css, rooms)) miss(b);
    const ctl=[['a dark tint', css.replace(/--cv-forest-tint\s*:\s*#[0-9a-fA-F]{6}/, '--cv-forest-tint:#3a4a6a'), r=>/too dark/.test(r)],
      ['a missing token', css.replace(/--cv-forest-tint\s*:\s*#[0-9a-fA-F]{6};?/, ''), r=>/no colour/.test(r)],
      ['a default one character off', css.replace(/--night-tint\s*:\s*#c8f56a/, '--night-tint:#c8f56b'), r=>/default --night-tint/.test(r)]];
    for(const [name, c, want] of ctl){ n++; const b=judge(c, rooms); if(!b.some(want)) miss(`CONTROL ${name}: not caught (${b.join('; ')||'no complaint'})`); else notes.push(`CONTROL ${name}: caught`); } }
  return { cases:n, total:d.length, differences:d, notes };
}
/* NIGHT-13 — «NIGHT hand light anchor (app)»: the hand's light (apps/night/pure/handlight.js). (1) NEAREST: the light sits between the thumb and the finger
   nearest to it (the middle finger here), exactly at their midpoint once settled; (2) THE SOUNDING PAIR: while a note is held the light sits on the pair that
   sounds, even when another finger is nearer; (3) NO FLICKER: two fingers about equally near, which is nearer swapping every frame by up to 0.12 of the palm,
   300 frames → at most one move; (4) A GLIDE: a move to another pair passes smoothly (each frame at most 0.25 of the way at 60 fps, monotonic) and arrives
   exactly within moveMs; (5) BRIGHTNESS BY DISTANCE: glow 1 at the pinch's threshold and below, 0 with the finger open, falling monotonically between, and the
   light's strength at the old glow is today's (1); a finger closing frame by frame never dims the light; (6) VISUAL ONLY: the law imports nothing, no core or
   sound module imports it, the host hands the rooms copies (the bus's handsView is never written). CONTROLS: the same law without hysteresis must flicker; the
   old anchor (always thumb and index) must fail «nearest». */
async function nightHandLight(){
  const d=[], notes=[]; let n=0; const ok=(what, c)=>{ n++; if(!c) d.push(what); };
  const L=await import(new URL('../apps/night/pure/handlight.js', import.meta.url).href), H=L.HANDLIGHT, PALM=100;
  /* a hand: the thumb at (500, 400); finger j (1…4) at a ratio r[j-1] of the palm from it, each in its own direction */
  const DIR=[[-0.2,-1],[0.15,-1],[0.5,-0.85],[0.85,-0.5]].map(([x,y])=>{ const m=Math.hypot(x,y); return [x/m, y/m]; });
  const hand=r=>[[500,400], ...r.map((q,i)=>[500+DIR[i][0]*q*PALM, 400+DIR[i][1]*q*PALM])], mid=(T,j)=>[(T[0][0]+T[j][0])/2, (T[0][1]+T[j][1])/2];
  const run=(frames, o={})=>{ let st=L.handLightNew(), out=[]; for(const [r, finger] of frames){ const T=hand(r), x=L.handLightStep(st, T, PALM, finger==null ? -1 : finger, 1000/60, o); st=x.st; out.push({ ...x, T }); } return out; };
  /* (1) nearest */
  { const R=run(Array.from({ length:30 }, ()=>[[0.9, 0.4, 1.2, 1.3]])), z=R[R.length-1], m=mid(z.T, 2);
    ok(`the light is not on the nearest pair (thumb and middle): pair ${z.f}, at ${z.x.toFixed(2)},${z.y.toFixed(2)} vs ${m.map(v=>v.toFixed(2))}`, z.f===2 && Math.abs(z.x-m[0])<1e-9 && Math.abs(z.y-m[1])<1e-9);
    const old=mid(z.T, 1); ok('CONTROL: the old anchor (thumb and index) passes «nearest» — the check cannot fail', !(Math.abs(old[0]-m[0])<1e-9 && Math.abs(old[1]-m[1])<1e-9)); }
  /* (2) the sounding pair */
  { const R=run(Array.from({ length:30 }, ()=>[[0.3, 0.9, 0.15, 1.1], 1])), z=R[R.length-1];
    ok(`a held note on the middle finger: the light on pair ${z.f}, not the middle (the ring finger is nearer)`, z.f===2); }
  /* (3) no flicker */
  const noisy=o=>{ let s=0x9e3779b9; const rnd=()=>{ s=(s*1664525+1013904223)>>>0; return s/4294967296; };
    const R=run(Array.from({ length:300 }, (_,i)=>{ const e=0.03*(rnd()*2-1), a=0.6+(i%2 ? 0.03 : -0.03)+e; return [[a, 0.6+(i%2 ? -0.03 : 0.03)-e, 1.2, 1.3]]; }), o);
    let moves=0; for(let i=1;i<R.length;i++) if(R[i].f!==R[i-1].f) moves++; return moves; };
  { const m=noisy({}), c=noisy({ hyst:0, margin:0 }); notes.push(`two fingers about equally near, 300 frames: ${m} moves (without hysteresis ${c})`);
    ok(`the light flickers between two about equally near fingers: ${m} moves in 300 frames`, m<=1);
    ok(`CONTROL: without hysteresis the light moved only ${c} times — the check cannot fail`, c>=20); }
  /* (4) a glide: the index nearest, then the middle clearly nearer */
  { const fr=[...Array.from({ length:20 }, ()=>[[0.8, 1.0, 1.2, 1.3]]), ...Array.from({ length:30 }, ()=>[[0.8, 0.3, 1.2, 1.3]])], R=run(fr);   // only the middle finger moves: the index pair stays put
    const a=mid(R[20].T, 1), b=mid(R[20].T, 2), span=Math.hypot(b[0]-a[0], b[1]-a[1]); let worst=0, back=false, prev=0, at=-1;
    for(let i=20;i<R.length;i++){ const p=[R[i].x, R[i].y], q=((p[0]-a[0])*(b[0]-a[0])+(p[1]-a[1])*(b[1]-a[1]))/(span*span), st=i>20 ? q-prev : q; worst=Math.max(worst, st); if(st< -1e-12) back=true; prev=q; if(at<0 && Math.abs(q-1)<1e-12) at=i-20; }
    notes.push(`a move to the middle finger: ${at+1} frames (moveMs ${H.moveMs}), at most ${(worst*100).toFixed(1)} % of the way in one frame`);
    ok(`the move is not smooth: ${(worst*100).toFixed(1)} % of the way in one frame (≤ 25 %), back ${back}`, worst<=0.25 && !back);
    ok(`the move did not arrive within moveMs: frame ${at}`, at>=0 && at<=Math.ceil(H.moveMs/(1000/60))); }
  /* (5) brightness by distance */
  { ok(`glow at the pinch threshold ${L.handLightGlow(H.near)} and open ${L.handLightGlow(H.far)} (1 and 0)`, L.handLightGlow(H.near)===1 && L.handLightGlow(0.05)===1 && L.handLightGlow(H.far)===0 && L.handLightGlow(1.6)===0);
    let mono=true; for(let r=H.near;r<H.far;r+=0.01) if(L.handLightGlow(r+0.01)>L.handLightGlow(r)+1e-12) mono=false; ok('the glow does not fall monotonically as the finger opens', mono);
    ok(`the strength at the old glow is ${L.handLightK(L.HANDLIGHT_GLOW_OLD)}, not today's 1`, Math.abs(L.handLightK(L.HANDLIGHT_GLOW_OLD)-1)<1e-12);
    const R=run(Array.from({ length:40 }, (_,i)=>[[1.1-0.95*i/39, 1.2, 1.3, 1.4]])); let dim=false; for(let i=1;i<R.length;i++) if(R[i].glow<R[i-1].glow-1e-12) dim=true;
    ok(`a closing finger dimmed the light, or it did not reach full at the pinch (${R[R.length-1].glow})`, !dim && R[R.length-1].glow>=0.999); }
  /* (6) visual only */
  { const fs=await import('node:fs'), src=fs.readFileSync(new URL('../apps/night/pure/handlight.js', import.meta.url), 'utf8'), host=fs.readFileSync(new URL('../apps/night/scene/host.js', import.meta.url), 'utf8');
    ok('the law imports something', !/^\s*import\s/m.test(src));
    const users=[]; const walk=dir=>{ for(const e of fs.readdirSync(dir, { withFileTypes:true })){ const f=new URL(e.name+(e.isDirectory() ? '/' : ''), dir); if(e.isDirectory()) walk(f); else if(e.name.endsWith('.js') && fs.readFileSync(f,'utf8').includes('handlight.js')) users.push(f.pathname.replace(/^.*\/(core|apps)\//, '$1/')); } };
    walk(new URL('../core/', import.meta.url)); walk(new URL('../apps/night/', import.meta.url));
    ok(`the law is read by ${users.join(', ')} (only the host and the forest may read it)`, users.every(u=>/apps\/night\/(scene\/host|rooms\/forest\/forest)\.js$/.test(u)) && users.some(u=>/host\.js$/.test(u)));
    ok('the host does not hand the rooms copies of the hands (out.push({ ...h, … }))', /out\.push\(\{ \.\.\.h, x:r\.x, y:r\.y/.test(host) && !/handsView'\)\s*\.\s*(forEach|map)\(\s*h\s*=>\s*\{?\s*h\.x\s*=/.test(host)); }
  return { cases:n, total:d.length, differences:d, notes };
}
/* RAIN-0 — the rain room's laws (apps/night/rooms/rain/pure/; docs/night/design/RAIN/PLAN.md §7). «RAIN focus law (app)»: the focus from the playing
   hand's depth — exactly 0 near and 1 far (dead zones), monotone; the glide never overshoots, never moves faster than its limit (a target flipping
   every frame cannot make it jump), is the same at 30 and 60 frames a second; without a hand it drifts slowly to the rest focus. RAIN-0b: THE FOCUS
   HAS MANY DEPTHS — each layer's blur is (|its depth − the focus depth| − the plateau) × K (RAIN-5e): near, the glass sharp and the house opposite fully soft;
   far, the whole street to the hills sharp at once and the glass soft; a hand in the middle: the street (near and far) sharper than the glass AND the hills; the depth law (pure/city.js
   depthOf) is monotone and lands on its anchors. CONTROLS: an un-eased law breaks the speed limit; a two-plane focus (one blur for the whole city)
   fails the middle. */
/* NIGHT-16 — «NIGHT quality (app)»: ONE quality choice, heaviest to lightest (Detailed · Standard · Light); the stored pair (the old Lightweight flag,
   the scene level) reads on — Lightweight on = Light whatever the level, an unknown level = Standard, nothing stored (a first visit) = Standard; every
   choice round-trips; Light draws Standard's picture. The page: the segment holds exactly the three choices in that order, the old Lightweight switch
   is gone, the three texts exist in English and Russian. CONTROLS: the old two-control reading (the level alone) fails «Lightweight on = Light»;
   a page with the old switch planted is caught. */
async function nightQuality(){
  const d=[], notes=[]; let n=0; const ok=(what, c)=>{ n++; if(!c) d.push(what); };
  const Q=await import(new URL('../apps/night/pure/quality.js', import.meta.url).href), fs=await import('node:fs');
  ok('the order is not heaviest to lightest: '+Q.QUALITIES.join(','), Q.QUALITIES.join(',')==='full,reduced,light');
  for(const q of Q.QUALITIES){ const S=Q.qualityState(q); ok(`${q} does not round-trip (${JSON.stringify(S)})`, Q.qualityFrom(S.light, S.level)===q); }
  ok('Light does not draw the Standard picture', Q.qualityState('light').level==='reduced' && Q.qualityState('light').light==='1');
  const MIG=[[['1','reduced'],'light'], [['1','full'],'light'], [['0','full'],'full'], [['0','reduced'],'reduced'], [[null,null],'reduced'], [['maybe','full'],'full'], [['0','ultra'],'reduced'], [[null,'full'],'full']];
  const judge=f=>MIG.filter(([a, w])=>f(...a)!==w).map(([a, w])=>`${JSON.stringify(a)} → ${f(...a)} (${w} wanted)`);
  { const bad=judge(Q.qualityFrom); ok('saved settings misread: '+bad.join('; '), !bad.length); }
  { const bad=judge((light, level)=>level==='full' ? 'full' : 'reduced'); ok('CONTROL: the old two-control reading passes the migration — the check cannot fail', bad.length>0); notes.push(`CONTROL the old reading: ${bad.length} saved setting(s) misread (${bad[0]})`); }
  const html=fs.readFileSync(new URL('../apps/night/index.html', import.meta.url),'utf8'), tx=fs.readFileSync(new URL('../apps/night/texts.js', import.meta.url),'utf8');
  const page=h=>{ const m=h.match(/<div id="nightQualSeg"[^>]*>([\s\S]*?)<\/div>/), qs=m ? [...m[1].matchAll(/data-q="([^"]+)"/g)].map(x=>x[1]) : []; return { qs, old:/id="nightLightTg"/.test(h) }; };
  { const P=page(html); ok(`the page's quality choices ${P.qs.join(',')} (wanted ${Q.QUALITIES.join(',')})`, P.qs.join(',')===Q.QUALITIES.join(',')); ok('the old Lightweight switch is still on the page', !P.old); }
  ok('CONTROL: a page with the old switch planted is not caught', page(html.replace('<div id="nightQualSeg"', '<button id="nightLightTg"></button><div id="nightQualSeg"')).old);
  { const qNotes=h=>[...h.matchAll(/class="night-row-note"[^>]*data-i18n="(night\.q\.[^"]+)"/g)].map(m=>m[1]);   // UI-1: the names are enough — no explanatory line under the levels
    ok('the quality row still has explanatory lines: '+qNotes(html).join(', '), !qNotes(html).length);
    ok('CONTROL: a planted line under the levels passed', qNotes(html.replace('<div id="nightQualSeg"', '<p class="night-row-note" data-i18n="night.q.heavy">x</p><div id="nightQualSeg"')).length===1); }
  for(const k of ['night.set.quality', 'night.q.light', 'night.q.standard', 'night.q.detailedShort']){ const c=tx.split(`'${k}':`).length-1; ok(`the text ${k} appears ${c} time(s) (English and Russian: 2)`, c===2); }
  /* PERF-4: a weak GPU starts at Light on the first visit only (renderer names as browsers report them); CONTROL: «every Intel is weak» fails */
  { const G=[['ANGLE (Intel, Intel(R) HD Graphics 4000 Direct3D11 vs_5_0 ps_5_0, D3D11)', true], ['Intel HD Graphics 4000 OpenGL Engine', true], ['ANGLE (Intel, Intel(R) HD Graphics Direct3D11 vs_5_0 ps_5_0, D3D11)', true],
      ['ANGLE (Intel, Intel(R) HD Graphics 4600 Direct3D11 vs_5_0 ps_5_0, D3D11)', true], ['ANGLE (Intel, Intel(R) HD Graphics Family Direct3D11 vs_5_0 ps_5_0)', true], ['Mesa DRI Intel(R) HD Graphics 3000 (SNB GT2)', true], ['Mali-450 MP', true], ['Mali-T720', true], ['Adreno (TM) 306', true], ['PowerVR SGX 544MP', true],
      ['ANGLE (Intel, Intel(R) HD Graphics 520 Direct3D11 vs_5_0 ps_5_0, D3D11)', false], ['ANGLE (Intel, Intel(R) UHD Graphics 620 Direct3D11 vs_5_0 ps_5_0, D3D11)', false], ['ANGLE (Intel, Intel(R) Iris(R) Xe Graphics Direct3D11 vs_5_0 ps_5_0, D3D11)', false], ['Intel(R) HD Graphics 5500', false],
      ['Mali-G57 MC2', false], ['Adreno (TM) 619', false], ['Apple GPU', false], ['ANGLE (NVIDIA, NVIDIA GeForce RTX 3060 Direct3D11 vs_5_0 ps_5_0, D3D11)', false], ['WebKit WebGL', false], ['ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (Subzero)), SwiftShader driver)', false], ['', false]];
    const bad=f=>G.filter(([g, w])=>!!f(g)!==w).map(([g, w])=>`«${g}» → ${!w}`);
    { const b=bad(Q.weakGpu); ok('weak GPUs misjudged: '+b.join('; '), !b.length); }
    { const b=bad(g=>/intel/i.test(g)); ok('CONTROL: «every Intel is weak» passes — the check cannot fail', b.length>0); notes.push(`weak GPU: ${G.filter(x=>x[1]).length} weak, ${G.filter(x=>!x[1]).length} not; CONTROL «every Intel is weak» misjudges ${b.length}`); }
    const HD='ANGLE (Intel, Intel(R) HD Graphics 4000 Direct3D11 vs_5_0 ps_5_0, D3D11)';
    ok('a first visit on an HD 4000 does not start at Light', Q.firstQualityOf(null, null, HD)==='light');
    ok('a later visit on an HD 4000 overrides the player\'s choice', Q.firstQualityOf('0', null, HD)===null && Q.firstQualityOf(null, 'reduced', HD)===null && Q.firstQualityOf(null, 'full', HD)===null);
    ok('a first visit on a strong GPU leaves Standard', Q.firstQualityOf(null, null, 'Mali-G57 MC2')===null);
    { const sh=fs.readFileSync(new URL('../apps/night/shell.js', import.meta.url),'utf8'); ok('the shell does not apply the first visit\'s choice', /firstQualityOf\(null, null, name\)/.test(sh) && /if\(load\(KEY\.light\)!=null \|\| load\('handsong\.sceneLevel'\)!=null\) return null/.test(sh)); } }
  notes.push('Detailed · Standard · Light; saved settings: '+MIG.map(([a, w])=>`${a.join('/')}→${w}`).join(', '));
  return { cases:n, total:d.length, differences:d, notes };
}
/* STATS-1 — «NIGHT visits and Write to us (app)»: the visit counter (Vercel Web Analytics, cookieless) is the same-origin script after its queue stub,
   deferred, no new host in the page's CSP (connect-src / script-src stay 'self'); the privacy notice names it in Night's words in every language;
   the service worker answers only its precache list (the counter's path never in it: offline play never waits for it). Write to us: the button and
   its box on the page, the address put together by contact.js (hello@handsong.app) and never written in the page's source. CONTROLS: a page without
   the counter, and a page with the address in its source, are caught. */
async function nightVisits(){
  const d=[], notes=[]; let n=0; const ok=(what, c)=>{ n++; if(!c) d.push(what); };
  const fs=await import('node:fs'), rd=f=>fs.readFileSync(new URL(f, import.meta.url),'utf8');
  const html=rd('../apps/night/index.html'), tx=rd('../apps/night/texts.js'), ct=rd('../apps/night/contact.js'), sw=rd('../apps/night/sw.js');
  const counter=h=>{ const st=h.indexOf('<script src="../../core/va-stub.js"></script>'), sc=h.search(/<script defer src="\/_vercel\/insights\/script\.js"><\/script>/); return st>=0 && sc>st; };
  ok('the counter is not the deferred same-origin script after its stub', counter(html));
  ok('CONTROL: a page without the counter passes', !counter(html.replace('<script defer src="/_vercel/insights/script.js"></script>', '')));
  { const csp=(html.match(/http-equiv="Content-Security-Policy" content="([^"]+)"/)||[])[1]||''; ok(`the CSP names another host: ${csp}`, !!csp && !/https?:/.test(csp) && /connect-src 'self'/.test(csp)); }
  ok('the privacy notice does not read Night’s counter line', /<p data-i18n="night.privacyCount">/.test(html));
  const langs=(tx.match(/^ {2}([a-z]{2}):Object\.freeze\(\{/gm)||[]).map(x=>x.trim().slice(0,2));
  { const c=k=>tx.split(`'${k}':`).length-1; for(const k of ['night.privacyCount', 'night.write', 'night.write.copy', 'night.write.copied', 'night.write.mail']) ok(`the text ${k} appears ${c(k)} time(s) (one per language: ${langs.length})`, c(k)===langs.length); }
  ok('the service worker answers more than its list (the counter could be caught offline)', /const f=LIST\.get\(p\); if\(!f \|\| !wanted\(f\)\) return;/.test(sw));
  ok('Write to us: the button or its box is missing', /id="nightWrite"/.test(html) && /id="nightWriteBox"[^>]*hidden/.test(html) && /id="nightWriteAddr"/.test(html) && /id="nightWriteCopy"/.test(html) && /id="nightWriteMail"/.test(html));
  const addr=(()=>{ const m=ct.match(/ADDR=\[([^\]]+)\]\.join\('@'\)/); return m ? m[1].split(',').map(x=>x.trim().replace(/^'|'$/g,'')).join('@') : null; })();
  ok(`the address is ${addr}, not hello@handsong.app`, addr==='hello@handsong.app');
  const inSrc=h=>h.includes('hello@handsong.app'); ok('the address is written in the page’s source', !inSrc(html)); ok('CONTROL: the address planted in the page passes', inSrc(html.replace('</body>', 'hello@handsong.app</body>')));
  notes.push(`counter after its stub, CSP 'self' only; ${langs.length} languages; Write to us → ${addr}`);
  return { cases:n, total:d.length, differences:d, notes };
}
/* LANG-1 — «NIGHT texts in every language (app)»: Night carries eight languages (en, ru + es, pt, de, fr, it, ka; core langsAdd). Each of the six files
   holds the same keys: every player-facing key the Night page and its code use (the night.* keys but the development items, and the shared keys the
   start card shows), Night's own timbre names (tname.<id>) for every timbre Night offers; every key also exists in English (no stray key); each text
   keeps the English text's placeholders ({begin}, {n}, {i:…}); Georgian texts are written in Georgian letters; no long text left in English. The room
   records name every room, mood and music level in all eight; the language menu lists the eight in the dictionaries' order; the start guard has all
   eight. CONTROLS: a dropped key, a dropped placeholder and a Georgian text in Latin letters are caught. */
async function nightTextsAll(){
  const d=[], notes=[]; let n=0; const ok=(what, c)=>{ n++; if(!c) d.push(what); };
  const fs=await import('node:fs'), path=await import('node:path'), ROOT=new URL('..', import.meta.url).pathname.replace(/^\/(\w:)/,'$1');
  const I=await import(new URL('../core/i18n.js', import.meta.url).href), TX=await import(new URL('../apps/night/texts.js', import.meta.url).href);
  const html=fs.readFileSync(path.join(ROOT, 'apps/night/index.html'), 'utf8'), keys=new Set();
  for(const m of html.matchAll(/data-i18n(?:-title)?="([^"]+)"/g)) keys.add(m[1]);
  const walk=dir=>{ for(const e of fs.readdirSync(dir, { withFileTypes:true })){ const p=path.join(dir, e.name); if(e.isDirectory()){ if(!/vendor|fonts|icons|tex|lang/.test(e.name)) walk(p); } else if(p.endsWith('.js'))
      for(const m of fs.readFileSync(p, 'utf8').matchAll(/\bt\(\s*'([a-zA-Z0-9_.\-]+)'/g)) keys.add(m[1]); } };
  walk(path.join(ROOT, 'apps/night'));
  const en=I.DICTS.en, DEV=/^night\.(cal\.votes|measure|measured|measuring|scene|toSound)/, SHARED=['privacy.title', 'prof.bgDark', 'prof.bgCamera', 'start.retry', 'install.btn', 'install.title'];
  for(const p of [...keys].filter(k=>k.endsWith('.'))){ keys.delete(p); for(const k of Object.keys(en)) if(k.startsWith(p)) keys.add(k); }
  const player=[...keys].filter(k=>k in en && ((k.startsWith('night.') && !DEV.test(k)) || SHARED.includes(k))).sort();
  const NEW=Object.keys(TX.NIGHT_LANGS), want=['en','ru',...NEW];
  ok(`the languages are ${I.LANGS.join(',')}, not ${want.join(',')}`, I.LANGS.join(',')===want.join(','));
  const prof=JSON.parse(fs.readFileSync(path.join(ROOT, 'apps/night/data/night.json'), 'utf8')), rainSrc=fs.readFileSync(path.join(ROOT, 'apps/night/rooms/rain/pure/room.js'), 'utf8');
  const timbres=[...(prof.timbres||[]), ...[...rainSrc.matchAll(/id:'(rain\/[a-z-]+)'/g)].map(m=>m[1])], tnames=timbres.map(id=>'tname.'+id);
  const ph=s=>[...String(s).matchAll(/\{[a-z:\-]+\}/gi)].map(m=>m[0]).sort().join(' ');
  const GEO=/[\u10A0-\u10FF\u1C90-\u1CBF]/, LAT=/[A-Za-z]{3}/;
  const judge=(code, T)=>{ const bad=[];
    for(const k of [...player, ...tnames]) if(!(k in T)) bad.push(`${code}: no ${k}`);
    for(const k of Object.keys(T)) if(!k.startsWith('tname.') && !(k in en)) bad.push(`${code}: ${k} has no English`);
    for(const k of Object.keys(T)) if(k in en && ph(T[k])!==ph(en[k])) bad.push(`${code}: ${k} placeholders «${ph(T[k])}», English «${ph(en[k])}»`);
    if(code==='ka') for(const [k, v] of Object.entries(T)){ const plain=String(v).replace(/\{[^}]*\}|Handsong( Night)?|Zoom|Chrome|Safari|iPhone|iPad|cookie|%/g, ''); if(LAT.test(plain) || (/[^\s\d{}\/.%:·—–-]/.test(plain) && !GEO.test(plain))) bad.push(`ka: ${k} is not in Georgian letters («${v}»)`); }
    const same=Object.entries(T).filter(([k, v])=>k in en && String(v).length>12 && v===en[k] && !/^Handsong/.test(v)).map(([k])=>k); if(same.length) bad.push(`${code}: left in English — ${same.slice(0,5).join(', ')}`);
    return bad; };
  for(const code of NEW){ const b=judge(code, TX.NIGHT_LANGS[code]); n++; if(b.length) d.push(...b.slice(0,6)); }
  { const T={ ...TX.NIGHT_LANGS.es }; delete T['night.begin']; ok('CONTROL: a dropped key is not caught', judge('es', T).some(x=>/no night\.begin/.test(x))); }
  { const T={ ...TX.NIGHT_LANGS.de, 'night.cam.busy.pc':'Die Kamera ist belegt.' }; ok('CONTROL: a dropped placeholder is not caught', judge('de', T).some(x=>/placeholders/.test(x))); }
  { const T={ ...TX.NIGHT_LANGS.ka, 'night.begin':'Dacqeba' }; ok('CONTROL: Georgian in Latin letters is not caught', judge('ka', T).some(x=>/Georgian letters/.test(x))); }
  /* the room records: every name in all eight */
  const recs=[(await import(new URL('../apps/night/rooms/forest/pure/room.js', import.meta.url).href)).FOREST_ROOM, (await import(new URL('../apps/night/rooms/rain/pure/room.js', import.meta.url).href)).RAIN_ROOM].filter(Boolean);
  { const miss=[]; for(const r of recs){ const fields=[['name', r.name], ...Object.entries((r.music && r.music.names)||{}).map(([k, v])=>['music.names.'+k, v]), ...Object.entries((r.music && r.music.bedNames)||{}).map(([k, v])=>['music.bedNames.'+k, v])];
      for(const [f, v] of fields) for(const c of want) if(!v || typeof v[c]!=='string' || !v[c]) miss.push(`${r.id} ${f}.${c}`); }
    n++; if(recs.length<2) d.push(`the room records were not read (${recs.length})`); if(miss.length) d.push('room names missing: '+miss.slice(0,8).join(', ')); }
  { const sel=(html.match(/<select id="langSel"[^>]*>([\s\S]*?)<\/select>/)||[])[1]||'', opts=[...sel.matchAll(/value="([a-z]{2})"/g)].map(m=>m[1]); ok(`the language menu lists ${opts.join(',')}`, opts.join(',')===want.join(','));
    const labs=[...sel.matchAll(/value="([a-z]{2})">([^<]+)</g)]; ok('the menu\u2019s names are not the endonyms', labs.every(([, c, l])=>I.LANG_LABEL[c]===l)); }
  { const g=fs.readFileSync(path.join(ROOT, 'apps/night/guard.js'), 'utf8'); ok('the start guard lacks a language: '+want.filter(c=>!g.includes(' '+c+':{ slow:')).join(','), want.every(c=>g.includes(' '+c+':{ slow:'))); }
  notes.push(`${want.length} languages; ${player.length} player keys + ${tnames.length} timbre names in each of ${NEW.join(', ')}; ${recs.length} room records named in all`);
  return { cases:n, total:d.length, differences:d, notes };
}
/* RAIN-6b — «RAIN street law (app)»: the street's new pure laws. (8) THE SLEEP (rooms/rain/pure/sleep.js): every factor exactly 1 at e = 0, every window out
   and the traffic ×0.1 and every person home at e = 1, the windows out one by one (no two at one moment), the windows you lit last and the newest of
   them the very last; CONTROL a law ignoring yours fails. (1) THE BODIES (pure/vehicles.js): every car has a type and the same car always the same,
   all seven types seen, the taxi's colour its own, the sheen brightest under a lamp; a tram gives three carriages and a pantograph. (3) THE TAXI: it
   comes, stops, its door opens after the stop, the person is gone into it before it pulls away, and its sounds (brake, door, shut, go) sit on the
   picture's moments; CONTROL a door before the stop is caught. (2) THE TRAMS' MOMENTS (pure/passes.js passTramEvents): each pass when the picture's
   tram's middle is under the window (±0.05 s); the layers with `trams` sound around a tram's pass (the far output louder there) and WITHOUT `trams`
   they are sample for sample as before (opt-in). (5) WALKING: no step slides (the phase follows the distance), the pace drifts within ±along. */
async function rainStreetLaw(){
  const d=[], notes=[]; let n=0; const ok=(what, c)=>{ n++; if(!c) d.push(what); return !!c; }, U=f=>import(new URL(f, import.meta.url).href);
  const SL=await U('../apps/night/rooms/rain/pure/sleep.js'), V=await U('../apps/night/rooms/rain/pure/vehicles.js'), PA=await U('../apps/night/pure/passes.js'), CT=await U('../apps/night/rooms/rain/pure/city.js'), LY=await U('../apps/night/pure/layers.js'), RR=(await U('../apps/night/rooms/rain/pure/room.js')).RAIN_ROOM, LF=await U('../apps/night/rooms/rain/pure/life.js');
  /* (8) the sleep */
  ok('the sleep is not exactly nothing at e = 0', SL.sleepWinKeep(0.3, 0)===1 && SL.sleepTraffic(0.8, 0)===0.8 && SL.sleepPerson(0, 0)===1 && SL.sleepPerson(1, 0)===1);
  ok('at e = 1 something is still awake', SL.sleepWinKeep(0.985, 1)===0 && Math.abs(SL.sleepTraffic(1, 1)-0.1)<1e-9 && SL.sleepPerson(1, 1)===0);
  { let jump=0; for(let e=0;e<0.999;e+=0.001){ const a=SL.sleepPerson(0, e), b=SL.sleepPerson(0, e+0.001); if(a-b>0.1) jump++; } ok(`a person vanishes at once (${jump} steps)`, jump===0); }
  const lit=new Float64Array(400).fill(-1e9); lit[17]=10; lit[230]=50; lit[99]=30; const M=SL.sleepMine(lit), at=i=>SL.sleepWinAt(i, M.has(i) ? M.get(i) : -1, M.size), U0=[...Array(400).keys()].map(at);
  { const order=[...U0.keys()].sort((a, b)=>U0[b]-U0[a]); ok(`the last window out is not the newest you lit (${order[0]})`, order[0]===230); ok('the windows you lit are not the last three', [230, 99, 17].every(i=>order.slice(0, 3).includes(i)));
    const ss=U0.slice().sort((a, b)=>a-b); let same=0; for(let i=1;i<ss.length;i++) if(ss[i]-ss[i-1]<1e-6) same++; ok(`${same} windows go out at the same moment`, same===0);
    const bad=[...Array(400).keys()].map(i=>SL.sleepWinAt(i, -1, 0)), worst=[...bad.keys()].sort((a, b)=>bad[b]-bad[a])[0]; ok('CONTROL: a law ignoring your windows still ends on yours', worst!==230); }
  /* (1) the bodies */
  { const seen=new Set(); let same=true; for(let lane=0;lane<2;lane++) for(let k=0;k<400;k++){ const t=V.vehType(lane, k); seen.add(t); if(V.vehType(lane, k)!==t || V.vehColour(lane, k)!==V.vehColour(lane, k)) same=false; }
    ok(`not every type is seen (${[...seen].join(',')})`, seen.size===V.VEH.types.length); ok('a car changes its body', same);
    const lampZ=V.VEH.lampZ0+V.VEH.lampEvery*3; ok('the roof is not brightest under a lamp', V.sheenAt(lampZ)>0.95 && V.sheenAt(lampZ+V.VEH.lampEvery/2)<0.4);
    const I=V.vehicleItems([{ kind:'tram', dir:1, x:12.15, z:200, len:28, lane:-1, slot:3 }, { kind:'car', dir:-1, x:2.6, z:80, len:4.4, lane:0, slot:5 }], 10);
    ok(`a tram is not three carriages and a pantograph (${I.map(q=>q.kind).join(',')})`, I.filter(q=>q.kind===V.VK.tram).length===3 && I.filter(q=>q.kind===V.VK.panto).length===1);
    ok('a car body is not under its lights (x, z)', I.some(q=>q.kind===V.VK.car && q.x===2.6 && q.z===80)); }
  /* (3) the taxi */
  { const S=CT.RAIN_TRAFFIC.stop, Vk=PA.stopVisit(S, 3), at=t=>PA.stopAt(S, t); let okSeq=true, why='';
    const a=at(Vk.t0+1), b=at(Vk.tStop+0.5), c=at(Vk.tDoor+0.6), e=at(Vk.tIn+0.7), f=at(Vk.tGo+3);
    if(!(a && a.phase==='come' && a.v>0)){ okSeq=false; why='it does not come'; } else if(!(b && b.phase==='stop' && b.v===0 && b.door===0)){ okSeq=false; why='it does not stop shut'; }
    else if(!(c && c.door===1 && c.person && c.person.a===1)){ okSeq=false; why='the door is not open with the person there'; } else if(!(e && !e.person)){ okSeq=false; why='the person is not inside'; } else if(!(f && f.phase==='go' && f.z<S.stop)){ okSeq=false; why='it does not pull away'; }
    ok('the taxi\'s order is wrong: '+why, okSeq);
    const snd=PA.stopSounds(S, Vk.t0, Vk.tGo+1).map(x=>x.kind+'@'+x.t.toFixed(2)).join(' '), want=['brake@'+(Vk.t0+Vk.cruise/S.v).toFixed(2), 'door@'+Vk.tDoor.toFixed(2), 'shut@'+Vk.tShut.toFixed(2), 'go@'+Vk.tGo.toFixed(2)].join(' ');
    ok(`the taxi's sounds are not on the picture's moments: ${snd} vs ${want}`, snd===want);
    const shutWhileMoving=f=>{ for(let t=Vk.t0;t<Vk.tStop;t+=0.25){ const r=f(t); if(r && r.door>0) return false; } for(let t=Vk.tGo+0.1;t<Vk.tGo+20;t+=0.25){ const r=f(t); if(r && r.door>0) return false; } return true; };
    ok('the taxi door opens while it moves', shutWhileMoving(at));
    ok('CONTROL: a door opening as it brakes passes', !shutWhileMoving(t=>{ const r=at(t); return r && t>Vk.tStop-1.5 && t<Vk.tStop ? { ...r, door:0.5 } : r; })); notes.push(`the taxi's 4th visit: enters ${Vk.t0.toFixed(1)} s, stops ${Vk.tStop.toFixed(1)}, door ${Vk.tDoor.toFixed(1)}, away ${Vk.tGo.toFixed(1)}; sounds ${snd}`); }
  /* (2) the trams' moments and their sound */
  { const P=RR.nature.layers.passes, ev=PA.passTramEvents(P.traffic, P.ear, 0, 1200, 1).filter(e=>e.kind==='pass'); let worst=0;
    for(const e of ev){ const tr=PA.passTraffic(P.traffic, e.t, 1).find(c=>c.kind==='tram' && c.slot===e.slot), mid= tr ? tr.z-tr.dir*tr.len/2 : 1e9; worst=Math.max(worst, Math.abs(mid-P.ear.z)/tr.v); }
    ok(`no tram passes in 20 minutes (${ev.length})`, ev.length>=4); ok(`a tram's sound is off its picture by ${worst.toFixed(3)} s`, worst<0.05);
    const bells=PA.passTramEvents(P.traffic, P.ear, 0, 1200, 1).filter(e=>e.kind==='bell').length; notes.push(`20 minutes: ${ev.length} trams under the window, ${bells} bells; the sound on the picture's moment within ${worst.toFixed(4)} s`);
    const L0={ ...RR.nature.layers }; delete L0.trams; const run=(L, t0, sec)=>{ const st=LY.layersNew(16000, L, 5); LY.layersOn(st, true); LY.layersFocus(st, 0.7); const N=sec*16000, o=[0, 1, 2, 3].map(()=>new Float32Array(N)); for(let k=0;k<N;k+=1600) LY.layersOut(st, t0+k/16000, o[0], o[1], o[2], o[3], k, 1600); return o; };
    const e0=ev[0], A=run(L0, e0.t-6, 12), B=run(RR.nature.layers, e0.t-6, 12), C=run(L0, e0.t-6, 12);
    ok('without trams the layers are not as before (sample for sample)', A.every((ch, i)=>ch.every((v, j)=>v===C[i][j])));
    const en=(o, a, b)=>{ let s=0; for(let j=a;j<b;j++) s+=o[2][j]**2+o[3][j]**2; return s; }, dE=en(B, 4*16000, 8*16000)-en(A, 4*16000, 8*16000);
    ok(`the tram is not heard at its pass (far energy +${dE.toExponential(2)})`, dE>1e-4); }
  /* (5) walking */
  { const A=LF.lifeAt(100, 'evening'), B=LF.lifeAt(100.5, 'evening'); let slide=0; for(const p of A){ if(p.kind!==LF.LK.walk) continue; const q=B.find(x=>x.kind===p.kind && x.lane===p.lane && Math.abs(x.z-p.z)<3); if(!q) continue; const dz=Math.abs(q.z-p.z), dph=((q.ph%1)-(p.ph%1)+1)%1; if(Math.abs(dz/(2*p.step)-dph)>0.02 && Math.abs(dz/(2*p.step)-dph-1)>0.02 && Math.abs(dz/(2*p.step)-dph+1)>0.02) slide++; }
    ok(`${slide} walkers slide their feet`, slide===0); }
  return { cases:n, total:d.length, differences:d, notes };
}
/* SAFARI-1 — «NIGHT silent switch (app)»: an iPhone plays Night's sound with the ringer switch on silent — in the Begin tap, FIRST the session becomes a
   player (navigator.audioSession.type = 'playback', Safari 16.4+; an older iOS plays our own silent clip, a WAV made in memory, media-src allows blob:),
   THEN the start makes the AudioContext, THEN the context is resumed in the same tap; the clip only on iOS. A browser without Web Audio gets Night's
   own words (night.load.noAudio). CONTROL: a tap that makes the context before the session switch fails. */
async function nightSilentSwitch(){ const d=[], notes=[]; let n=0; const ok=(what, c)=>{ n++; if(!c) d.push(what); };
  const fs=await import('node:fs'), sh=fs.readFileSync(new URL('../apps/night/shell.js', import.meta.url), 'utf8'), st=fs.readFileSync(new URL('../apps/night/start.js', import.meta.url), 'utf8'), html=fs.readFileSync(new URL('../apps/night/index.html', import.meta.url), 'utf8');
  const order=src=>{ const m=src.match(/\$\('nightBegin'\)\.onclick=\(\)=>\{(.*)/); if(!m) return null; const b=m[1], a=b.indexOf('audioSessionPlayback()'), g=b.indexOf('go()'), r=b.indexOf('resumeInTap()'); return a>=0 && g>a && r>g; };
  ok('the Begin tap does not switch the session, start, then resume — in that order', order(sh)===true);
  ok('CONTROL: a tap starting before the session switch passed', order(sh.replace("audioSessionPlayback(); if(go) go();", "if(go) go(); audioSessionPlayback();"))===false);
  ok('the session is not set to playback', /a\.type!=='playback'\) a\.type='playback'/.test(sh));
  ok('the older iOS fallback (our silent clip, only on iOS) is missing', /if\(!how && IOS\)/.test(sh) && /new Audio\(silentClip\(\)\)/.test(sh) && /playsinline/.test(sh));
  ok('the page does not allow a media blob (the silent clip)', /media-src 'self' blob:/.test(html));
  ok('a browser without Web Audio does not get the own words of Night', /night\.load\.noAudio/.test(st));
  notes.push('the Begin tap: audioSession playback (or the silent clip on an older iOS) → the AudioContext → resume');
  return { cases:n, total:d.length, differences:d, notes }; }
/* RAIN-7 — «RAIN-7 law (app)»: the street musician (rooms/rain/pure/busker.js) plays ONLY the bar's chord tones, on its beats inside the bar, rests
   between sets (some bars silent, some sets silent) — CONTROL a note a step off the chord is caught; a turning car's sweep (pure/vehicles.js) stays on
   the facade's span, brightest in its middle, its sweeps at least the shortest gap apart. */
/* RAIN-10 — «RAIN-10 gait and clothes (app)»: the founder saw people float. The law (rooms/rain/pure/life.js): every walker's step phase advances
   EXACTLY with the distance walked — Δph ≡ Δs / (2 × step) (mod 1), Δs read from their own z each 0.1 s over a minute, every walker, every mood — and
   advances at all (whole steps taken); the walkers wear at least six of the eight clothes colours and four umbrella colours. CONTROLS: a walker whose
   phase is frozen is caught; a street where everyone wears one colour is caught. + the street lamp that flickers now and then (its schedule; CONTROL). (The drawing — feet, domes, colours on screen — is P.night's
   «RAIN-10 people, cars and the tram».) */
async function rain10Gait(){
  const d=[], notes=[]; let n=0; const ok=(what, c)=>{ n++; if(!c) d.push(what); return !!c; }, U=f=>import(new URL(f, import.meta.url).href);
  const { lifeAt, LK }=await U('../apps/night/rooms/rain/pure/life.js'), WALK=[LK.walk, LK.couple, LK.dog, LK.child, LK.old, LK.group];
  const judge=(look, frozen)=>{ let pairs=0, bad=0, cyc=0, dist=0; let prev=lifeAt(100, look).filter(q=>WALK.includes(q.kind) && typeof q.lane==='number');
    for(let k=1;k<=600;k++){ const t=100+k*0.1, cur=lifeAt(t, look).filter(q=>WALK.includes(q.kind) && typeof q.lane==='number');
      for(const q of cur){ let best=null, bd=1e9; for(const p of prev) if(p.lane===q.lane && Math.abs(p.z-q.z)<bd){ bd=Math.abs(p.z-q.z); best=p; } if(!best || bd>1) continue;
        const ph1= frozen ? best.ph : q.ph, dph=((ph1-best.ph)%1+1)%1, want=((bd/(2*q.step))%1+1)%1, e=Math.min(Math.abs(dph-want), 1-Math.abs(dph-want)); pairs++; if(e>1e-6) bad++; cyc+=bd/(2*q.step); dist+=bd; }
      prev=cur; }
    return { pairs, bad, cyc, dist }; };
  for(const look of ['evening', 'after', 'late']){ const J=judge(look, false); ok(`${look}: a walker's step does not follow the distance walked (${J.bad} of ${J.pairs})`, J.pairs>50 && J.bad===0); ok(`${look}: the walkers take no steps (${J.cyc.toFixed(1)} strides over ${J.dist.toFixed(0)} m)`, J.cyc>J.pairs*0.03);
    if(look==='evening') notes.push(`Evening: ${J.pairs} step pairs over a minute, every phase = distance / stride (${J.cyc.toFixed(0)} strides, ${J.dist.toFixed(0)} m walked)`); }
  { const J=judge('evening', true); ok('CONTROL: walkers with a frozen phase passed', J.bad>J.pairs*0.5); notes.push(`CONTROL: a frozen phase caught (${J.bad} of ${J.pairs} pairs wrong)`); }
  const spread=W=>({ clothes:new Set(W.map(q=>q.c%8)).size, umb:new Set(W.filter(q=>Math.floor(q.c/8)%8===1 || Math.floor(q.c/8)%8===3).map(q=>Math.floor(q.c/64)%4)).size });
  { const W=lifeAt(10, 'evening').filter(q=>WALK.includes(q.kind)), S=spread(W); ok(`the walkers wear too few colours (${S.clothes} clothes, ${S.umb} umbrella colours; 6 and 4 wanted)`, S.clothes>=6 && S.umb>=4);
    const C=spread(W.map(q=>({ ...q, c:q.c-(q.c%8)-64*(Math.floor(q.c/64)%4) }))); ok('CONTROL: everyone in one colour passed', !(C.clothes>=6 && C.umb>=4));
    notes.push(`Evening: ${S.clothes} of 8 clothes colours, ${S.umb} of 4 umbrella colours; CONTROL one colour caught (${C.clothes}, ${C.umb})`); }
  /* the street lamp that flickers now and then (pure/far.js lampFlickerAt): one lamp at a time, each stutter ≤ its duration, at least 50 s apart,
     about every one to two minutes, its light back to full at its end; CONTROL a schedule with two stutters 10 s apart is caught */
  { const FL=await U('../apps/night/rooms/rain/pure/far.js'); let n0=0, last=-1e9, gap=1e9, longest=0, run=0, prev=null, endFull=true; const gaps=list=>{ let g=1e9; for(let i=1;i<list.length;i++) g=Math.min(g, list[i]-list[i-1]); return g; }, starts=[];
    for(let t=0;t<7200;t+=0.05){ const f=FL.lampFlickerAt(t, 8); if(f){ if(!prev){ n0++; starts.push(t); run=0; } run+=0.05; longest=Math.max(longest, run); if(f.j<0 || f.j>=8 || !(f.k>=0 && f.k<=1)) endFull=false; } else if(prev && prev.k!==1) endFull=false; prev=f; }
    ok(`the lamp's stutters are wrong (${n0} in 2 h, longest ${longest.toFixed(2)} s, nearest ${gaps(starts).toFixed(0)} s apart)`, n0>=50 && n0<=140 && longest<=FL.LAMP_FLICKER.dur+0.06 && gaps(starts)>=50);
    ok('a stutter does not end with the lamp at full', endFull); ok('CONTROL: two stutters 10 s apart passed', !(gaps([100, 110])>=50));
    notes.push(`the flickering lamp: ${n0} stutters in 2 h, each ≤ ${FL.LAMP_FLICKER.dur} s, at least ${gaps(starts).toFixed(0)} s apart`); }
  return { cases:n, total:d.length, differences:d, notes };
}
/* RELEASE-1 (A) — «RELEASE-1 people clothes (app)»: the founder saw every figure in one colour since RAIN-10. The law (rooms/rain/pure/life.js outfitOf):
   (1) WITHIN each figure — every person out at Evening, After the rain and Late night — the coat, the trousers or skirt, the hat / scarf / hood and the bag
   stand apart (RGB distance ≥ WEAR_MIN) and the shoes apart from the trousers; (2) ACROSS figures the palettes spread: Evening's people wear ≥ 6 coat,
   6 trousers, 5 hat-and-scarf, 3 bag, 5 hair, 4 skin colours, ≥ 20 distinct outfits; (3) the palettes are believable for a rainy night: no part brighter
   than 0.75 or more saturated than 0.75 (no rainbow; the pale trainers and the cream scarf are the lightest); (4) a couple's or a group's figures wear
   different coats. CONTROL: one colour per figure (every part the coat's) is caught. (On screen: P.night «RAIN-10 people, cars and the tram» (4b).) */
async function release1Clothes(){
  const d=[], notes=[]; let n=0; const ok=(what, c)=>{ n++; if(!c) d.push(what); return !!c; }, U=f=>import(new URL(f, import.meta.url).href);
  const L=await U('../apps/night/rooms/rain/pure/life.js'), dist=(a, b)=>Math.hypot(a[0]-b[0], a[1]-b[1], a[2]-b[2]), M=L.WEAR_MIN;
  const apart=(o, one)=>{ const q= one ? { ...o, legs:o.coat, shoes:o.coat, acc:o.coat, bag:o.coat } : o; return dist(q.legs, q.coat)>=M.legs-1e-9 && dist(q.acc, q.coat)>=M.acc-1e-9 && dist(q.bag, q.coat)>=M.bag-1e-9 && dist(q.shoes, q.legs)>=M.shoes-1e-9; };
  let all=0, bad=0, ctl=0; const who=[]; const ppl=look=>L.lifeAt(10, look).filter(q=>L.PEOPLE.includes(q.kind));
  for(const look of ['evening', 'after', 'late']) for(const q of ppl(look)){ all++; if(q.wear==null){ bad++; continue; } const o=L.outfitOf(q.c, q.wear); if(!apart(o)){ bad++; who.push(`${look} kind ${q.kind} lane ${q.lane}`); } if(apart(o, true)) ctl++; }
  ok(`a figure's parts share a colour (${bad} of ${all} people: ${who.slice(0, 4).join('; ')})`, all>40 && bad===0); ok(`CONTROL: one colour per figure passed (${ctl} of ${all})`, ctl===0);
  const E=ppl('evening').map(q=>L.outfitOf(q.c, q.wear)), key=a=>a.map(v=>v.toFixed(3)).join(','), cnt=f=>new Set(E.map(o=>key(f(o)))).size;
  const S={ coat:cnt(o=>o.coat), legs:cnt(o=>o.legs), acc:cnt(o=>o.acc), bag:cnt(o=>o.bag), hair:cnt(o=>o.hair), skin:cnt(o=>o.skin), outfits:new Set(E.map(o=>key([...o.coat, ...o.legs, ...o.acc, ...o.shoes]))).size };
  ok(`the palettes do not spread across figures (${JSON.stringify(S)})`, S.coat>=6 && S.legs>=6 && S.acc>=5 && S.bag>=3 && S.hair>=5 && S.skin>=4 && S.outfits>=20);
  const sat=c=>{ const mx=Math.max(...c), mn=Math.min(...c); return mx>0 ? (mx-mn)/mx : 0; }; let loud=[];
  for(const [k, list] of Object.entries(L.WEAR)) list.forEach((h, i)=>{ const c=[0, 2, 4].map(j=>parseInt(h.slice(j, j+2), 16)/255); if(Math.max(...c)>0.75 || sat(c)>0.75) loud.push(`${k}[${i}] ${h}`); });
  ok(`a palette colour is too loud for a rainy night: ${loud.join(', ')}`, loud.length===0);
  { const c=ppl('evening').find(q=>q.kind===L.LK.couple), g=ppl('evening').find(q=>q.kind===L.LK.group); for(const q of [c, g].filter(Boolean)){ const a=L.outfitOf(q.c, q.wear, 0), b=L.outfitOf(q.c, q.wear, 1); ok(`a ${q.kind===L.LK.couple ? 'couple' : 'group'} wears one coat`, dist(a.coat, b.coat)>0.05); } }
  notes.push(`${all} people over three moods, every figure's parts apart; Evening: ${S.coat} coats, ${S.legs} trousers, ${S.acc} hats / scarves, ${S.bag} bags, ${S.hair} hair, ${S.skin} skin colours, ${S.outfits} distinct outfits; CONTROL one colour per figure caught (${all-ctl} of ${all})`);
  return { cases:n, total:d.length, differences:d, notes };
}
/* RELEASE-1 (A) — «RELEASE-1 people come and go (app)»: the founder saw too many people standing still for ever. Over ten minutes of Evening every waiting or
   talking person (lanes 'stand', 'talk') stands at most 65 s at a time, walks every few minutes (arriving, then leaving along their pavement), and while they
   walk their step's phase follows the distance (no sliding: Δph ≡ Δs / (2 × step)); they fade only at the two ends of their visit. CONTROL: the street
   without the rhythm (L.stay absent: RAIN-5's standing for ever) is caught. */
async function release1Stay(){
  const d=[], notes=[]; let n=0; const ok=(what, c)=>{ n++; if(!c) d.push(what); return !!c; }, U=f=>import(new URL(f, import.meta.url).href);
  const L=await U('../apps/night/rooms/rain/pure/life.js');
  const judge=(LL)=>{ const st=new Map(); let slide=0, pairs=0, prev=null;
    for(let t=0;t<=600;t+=0.5){ const A=L.lifeAt(t, 'evening', [], 0, L.LIFE.seed, LL).filter(q=>q.lane==='stand' || q.lane==='talk'), cur=new Map();
      A.forEach(q=>{ const id=q.lane+':'+q.x+':'+q.h.toFixed(3); cur.set(id, q); const s=st.get(id)||{ run:0, longest:0, walks:0, was:'' }; const mode=q.kind===L.LK.walk ? 'walk' : 'stand';
        if(mode==='stand'){ s.run+=0.5; s.longest=Math.max(s.longest, s.run); } else { s.run=0; if(s.was!=='walk') s.walks++; }
        if(mode==='walk' && prev && prev.has(id) && prev.get(id).kind===L.LK.walk){ const p=prev.get(id), ds=Math.abs(q.z-p.z); if(ds<2){ pairs++; const want=((ds/(2*q.step))%1+1)%1, got=((q.ph-p.ph)%1+1)%1, e=Math.min(Math.abs(got-want), 1-Math.abs(got-want)); if(e>1e-6) slide++; } }
        s.was=mode; st.set(id, s); });
      for(const [id, s] of st) if(!cur.has(id)){ s.run=0; s.was=''; } prev=cur; }
    return { st:[...st.values()], slide, pairs }; };
  const J=judge(L.LIFE), longest=Math.max(...J.st.map(s=>s.longest)), fewest=Math.min(...J.st.map(s=>s.walks));
  ok(`someone stands too long (${longest.toFixed(0)} s at a time)`, J.st.length>=5 && longest<=65); ok(`someone never walks in ten minutes (${fewest} walks)`, fewest>=2); ok(`a waiting person slides while walking (${J.slide} of ${J.pairs})`, J.pairs>50 && J.slide===0);
  const C=judge({ ...L.LIFE, stay:null }), cl=Math.max(...C.st.map(s=>s.longest)); ok(`CONTROL: standing for ever passed (${cl.toFixed(0)} s)`, cl>65);
  notes.push(`${J.st.length} waiting and talking people over ten minutes: at most ${longest.toFixed(0)} s standing at a time, each walked ≥ ${fewest} times, ${J.pairs} step pairs without sliding; CONTROL standing for ever caught (${cl.toFixed(0)} s)`);
  return { cases:n, total:d.length, differences:d, notes };
}
/* RELEASE-1 (B) — «RELEASE-1 vehicle bodies (app)»: the 3D bodies (rooms/rain/pure/vehmesh.js) are the law's sizes — each car type's body (without its shadow)
   within its VEH.types length, width and height (±6 cm; the taxi's sign and the bus's roof units above), its nose at s = len and its tail at s = 0, every
   normal a unit vector, no empty or broken triangle; the lamps (carLamps) lie on the nose and tail faces (within 3 cm of the body's end at their height);
   the tram 28 m (the traffic law's), two sections with the bellows between them, its pantograph's head at the wire (6.2 m, ±10 cm); the paints muted
   (no channel above 0.8). CONTROL: a body shifted 0.5 m along itself is caught. */
async function release1Bodies(){
  const d=[], notes=[]; let n=0; const ok=(what, c)=>{ n++; if(!c) d.push(what); return !!c; }, U=f=>import(new URL(f, import.meta.url).href);
  const M=await U('../apps/night/rooms/rain/pure/vehmesh.js'), V=await U('../apps/night/rooms/rain/pure/vehicles.js'), C=await U('../apps/night/rooms/rain/pure/city.js');
  const bounds=(B, sh=0, skip=new Set([9]))=>{ const b={ x0:1e9, x1:-1e9, y0:1e9, y1:-1e9, s0:1e9, s1:-1e9 }; for(let i=0;i<B.n;i++){ if(skip.has(B.part[i])) continue; const x=B.pos[i*3], y=B.pos[i*3+1], s=B.pos[i*3+2]+sh; b.x0=Math.min(b.x0, x); b.x1=Math.max(b.x1, x); b.y0=Math.min(b.y0, y); b.y1=Math.max(b.y1, y); b.s0=Math.min(b.s0, s); b.s1=Math.max(b.s1, s); } return b; };
  const sane=B=>{ let bad=0; for(let i=0;i<B.n;i++){ const l=Math.hypot(B.nrm[i*3], B.nrm[i*3+1], B.nrm[i*3+2]); if(!(Math.abs(l-1)<1e-4) || !isFinite(B.pos[i*3]+B.pos[i*3+1]+B.pos[i*3+2])) bad++; } return bad===0 && B.n%3===0 && B.n>=60; };
  const fits=(B, T, sh)=>{ const b=bounds(B, sh, new Set([9, 6, 13])); return Math.abs(b.s1-T.len)<0.06 && Math.abs(b.s0)<0.06 && Math.abs((b.x1-b.x0)-T.w)<0.06 && Math.abs(b.y1-T.h)<0.06; };
  const lampOn=(B, ty)=>{ const Lm=M.carLamps(ty); let front=-1e9, rear=1e9; for(let t=0;t<B.n;t+=3){ if(B.part[t]!==0) continue; for(let e=0;e<3;e++){ const i=t+e, j=t+(e+1)%3, ya=B.pos[i*3+1], yb=B.pos[j*3+1]; if((ya-Lm.y)*(yb-Lm.y)>0 || ya===yb) continue; const u=(Lm.y-ya)/(yb-ya), sv=B.pos[i*3+2]+(B.pos[j*3+2]-B.pos[i*3+2])*u; front=Math.max(front, sv); rear=Math.min(rear, sv); } }   /* the body's ends at the lamps' height (its faces cut there) */
    return Lm.len-front<0.03 && rear<0.03 && Lm.x<V.VEH.types[ty].w/2; };
  const rows=[];
  V.VEH.types.forEach((T, ty)=>{ const B=M.carMesh(ty); ok(`${T.id}: broken triangles or normals`, sane(B)); ok(`${T.id}: the body is not the law's size (${JSON.stringify(bounds(B, 0, new Set([9, 6, 13])))})`, fits(B, T, 0)); ok(`${T.id}: its lamps are not on its ends`, lampOn(B, ty)); rows.push(`${T.id} ${B.n/3}`); });
  ok('CONTROL: a body shifted 0.5 m passed', !fits(M.carMesh(0), V.VEH.types[0], 0.5));
  { const B=M.tramMesh(), R=M.VEH3.tram, b=bounds(B), pan=bounds(B, 0, new Set([0, 1, 2, 5, 6, 9, 10, 11, 13])), bel=bounds(B, 0, new Set([0, 1, 2, 5, 6, 9, 10, 12, 13]));
    ok('the tram: broken triangles or normals', sane(B)); ok(`the tram is not the traffic law's length (${b.s1.toFixed(2)} m vs ${C.TRAFFIC.tramLen})`, Math.abs(b.s1-C.TRAFFIC.tramLen)<0.45 && b.s0>-0.05 && R.len===C.TRAFFIC.tramLen);
    ok(`the pantograph does not reach the wire (${pan.y1.toFixed(2)} m vs ${C.STREET.wire})`, Math.abs(pan.y1-C.STREET.wire)<0.1); ok('no bellows between the sections', bel.s0>=R.sec[1]-0.01 && bel.s1<=R.sec[1]+R.gap+0.01);
    rows.push(`tram ${B.n/3}`); }
  { const loud=M.VEH_PAINT.filter(h=>[0, 2, 4].some(i=>parseInt(h.slice(i, i+2), 16)/255>0.8)); ok(`a paint too loud: ${loud.join(', ')}`, loud.length===0); }
  notes.push(`triangles: ${rows.join(', ')}; every body the law's size, lamps on its ends; the tram ${C.TRAFFIC.tramLen} m, pantograph at the wire; CONTROL a shifted body caught`);
  return { cases:n, total:d.length, differences:d, notes };
}
/* RELEASE-1 (C) — «RELEASE-1 no vehicle through another (app)»: the founder saw cars drive through each other when the taxi stops. Over half an hour of the
   street, every 0.25 s (the busiest density, 1.6), each vehicle's footprint (its body's width and length: pure/vehicles.js types, the tram's
   VEH3.tram) — every car, every tram and the taxi (the kerb law: approaching, stopped, pulling away) — overlaps no other, no kerb lamp post (x, r 0.1) and
   (RELEASE-1, night) no wire mast (STREET.mastX, r 0.11; CONTROL the masts at RAIN-10's 12.6 m).
   CONTROL: RAIN-10's places (the near lane at 2.6, the taxi at 1.25, the tram 2.65 wide) are caught. */
async function release1NoOverlap(){
  const d=[], notes=[]; let n=0; const ok=(what, c)=>{ n++; if(!c) d.push(what); return !!c; }, U=f=>import(new URL(f, import.meta.url).href);
  const C=await U('../apps/night/rooms/rain/pure/city.js'), V=await U('../apps/night/rooms/rain/pure/vehicles.js'), M=await U('../apps/night/rooms/rain/pure/vehmesh.js'), PS=await U('../apps/night/pure/passes.js');
  const posts=C.cityLamps().filter(l=>Math.abs(l.p[0]-C.LAMP_ROWS[0][0])<1e-6).map(l=>l.p[2]), masts=[]; for(let z=10;z<C.STREET.len*0.7;z+=30) masts.push(z);   // RELEASE-1 (night): + the wire masts
  const run=(lanes, stopX, tramW, track=C.RAIN_TRAFFIC.tram.track, mastX=C.STREET.mastX)=>{ const P={ ...C.RAIN_TRAFFIC, lanes, tram:{ ...C.RAIN_TRAFFIC.tram, track } }, S={ ...C.RAIN_TRAFFIC.stop, x:stopX }; let hits=0, first=null, seen=0;
    for(let t=0;t<1800;t+=0.25){ const A=PS.passTraffic(P, t, 1.6).map(c=>{ if(c.kind==='tram'){ const near= c.dir>0 ? c.z-c.len : c.z; return { x0:c.x-tramW/2, x1:c.x+tramW/2, z0:near, z1:near+c.len, k:'tram' }; }
        const T=V.VEH.types[V.vehType(c.lane, c.slot)]; return { x0:c.x-T.w/2, x1:c.x+T.w/2, z0:c.z, z1:c.z+T.len, k:'car' }; });
      const tx=PS.stopAt(S, t); if(tx){ const T=V.VEH.types[4]; A.push({ x0:S.x-T.w/2, x1:S.x+T.w/2, z0:tx.z, z1:tx.z+T.len, k:'taxi' }); seen++; }
      for(let i=0;i<A.length;i++){ const a=A[i]; for(let j=i+1;j<A.length;j++){ const b=A[j]; if(a.x0<b.x1 && b.x0<a.x1 && a.z0<b.z1 && b.z0<a.z1){ hits++; if(!first) first=`${a.k} and ${b.k} at t ${t}`; } }
        for(const z of posts) if(C.LAMP_ROWS[0][0]+0.1>a.x0 && C.LAMP_ROWS[0][0]-0.1<a.x1 && z+0.1>a.z0 && z-0.1<a.z1){ hits++; if(!first) first=`${a.k} through the lamp post at z ${z}`; }
        for(const z of masts) if(mastX+0.11>a.x0 && mastX-0.11<a.x1 && z+0.11>a.z0 && z-0.11<a.z1){ hits++; if(!first) first=`${a.k} through the wire mast at z ${z}`; } } }
    return { hits, first, seen }; };
  const G=run(C.STREET.lanes, C.RAIN_TRAFFIC.stop.x, M.VEH3.tram.w);
  ok(`vehicles overlap: ${G.hits} times (first: ${G.first})`, G.hits===0 && G.seen>100);
  const B=run([{ ...C.STREET.lanes[0], x:2.6 }, C.STREET.lanes[1]], 1.25, 2.65, [9.65, 12.15], 12.6); ok(`CONTROL: RAIN-10's places passed (${B.hits})`, B.hits>0);
  { const M2=run(C.STREET.lanes, C.RAIN_TRAFFIC.stop.x, M.VEH3.tram.w, C.RAIN_TRAFFIC.tram.track, 12.6); ok(`CONTROL: the masts at RAIN-10's place passed (${M2.hits})`, M2.hits>0); }
  notes.push(`half an hour at density 1.6: no vehicle through another or a lamp post (the taxi seen ${G.seen} times); CONTROL RAIN-10's places: ${B.hits} overlaps (first ${B.first})`);
  return { cases:n, total:d.length, differences:d, notes };
}
/* RELEASE-1 (C) — «RELEASE-1 small life (app)» (rooms/rain/pure/life.js): (1) THE CAT on its sill keeps changing — over two hours every state (sit, wash, walk, lie)
   and going in, no state longer than 140 s, out at least 60 % of the time, always within the sill (|at| ≤ 1), a walk ending where the next state starts —
   CONTROL a cat that only sits is caught; (2) THE KERBS' STREAMS follow the rain: none dry, more and stronger in Evening's rain (0.65) than after it (0.14)
   — CONTROL streams ignoring the rain caught; (3) A GUST TURNS AN UMBRELLA INSIDE OUT only with a strong Wave (none in an hour at Wave 0.5 or less), now
   and then at Wave 1 (2…12 in ten minutes), each 4.6 s, one at a time, and the walker chosen carries a black or coloured umbrella — CONTROL a flip at Wave 0
   is caught. */
async function release1Small(){
  const d=[], notes=[]; let n=0; const ok=(what, c)=>{ n++; if(!c) d.push(what); return !!c; }, U=f=>import(new URL(f, import.meta.url).href);
  const L=await U('../apps/night/rooms/rain/pure/life.js');
  { const judge=f=>{ const seen=new Set(), run={ st:null, t:0 }; let longest=0, out=0, all=0, bad=0, prev=null;
      for(let t=0;t<7200;t+=0.5){ const c=f(t); all++; const st=c ? c.state : 'inside'; seen.add(st); if(c){ out++; if(!(Math.abs(c.at)<=1)) bad++; } if(st===run.st){ longest=Math.max(longest, t-run.t); } else { run.st=st; run.t=t; }
        if(prev && c && prev.state==='walk' && c.state!=='walk' && Math.abs(c.at-prev.at)>0.06) bad++; prev=c; } return { seen, longest, out:out/all, bad }; };
    const J=judge(t=>L.catAt(t)); ok(`the cat does not change enough (${[...J.seen].join(', ')}, longest ${J.longest.toFixed(0)} s, out ${(J.out*100).toFixed(0)} %, ${J.bad} off the sill or jumping)`, J.seen.size===5 && J.longest<=140 && J.out>=0.6 && J.bad===0);
    const C=judge(t=>({ state:'sit', at:0, u:0, look:0, dir:1 })); ok('CONTROL: a cat that only sits passed', !(C.seen.size===5 && C.longest<=140));
    notes.push(`the cat: ${[...J.seen].join(', ')}; longest ${J.longest.toFixed(0)} s; out ${(J.out*100).toFixed(0)} % of two hours`); }
  { const follows=K=>{ const wet=K(0.65), after=K(0.14), dry=K(0); return { ok:dry===0 && after>0 && wet>after*2 && wet<=1, wet, after, dry }; };   /* RELEASE-1 (night): the streams are ribbons now — their strength by the rain, their pieces along both kerbs */
    const G=follows(L.streamK), segs=L.streamSegs(), kerbs=new Set(segs.map(q=>q.x)), gaps=segs.filter((q, i)=>i && segs[i-1].x===q.x && Math.abs(segs[i-1].z0+segs[i-1].len-q.z0)>1e-6).length;
    ok(`the streams do not follow the rain (dry ${G.dry}, after ${G.after.toFixed(2)}, rain ${G.wet.toFixed(2)})`, G.ok); ok(`the streams' ribbons leave gaps or miss a kerb (${kerbs.size} kerbs, ${gaps} gaps)`, kerbs.size===2 && gaps===0 && segs.length>=40);
    ok('CONTROL: streams ignoring the rain passed', !follows(()=>0.6).ok);
    notes.push(`the streams: strength ${G.wet.toFixed(2)} in Evening's rain, ${G.after.toFixed(2)} after it, 0 dry; ${segs.length} ribbon pieces along both kerbs`); }
  { const countBy=(law, w, T)=>{ let k=0, prev=null, longest=0, run=0; for(let t=0;t<T;t+=0.25){ const g=law(t, w); if(g){ run+=0.25; if(!prev || prev.slot!==g.slot) k++; } else { longest=Math.max(longest, run); run=0; } prev=g; } return { k, longest }; }, count=(w, T)=>countBy(L.gustFlip, w, T);
    let low=0; for(const w of [0, 0.3, 0.5]) low+=count(w, 3600).k; const hi=count(1, 600);
    ok(`the umbrellas flip without a strong Wave (${low} in an hour at ≤ 0.5)`, low===0); ok(`at Wave 1 the flips are wrong (${hi.k} in ten minutes, the longest ${hi.longest.toFixed(1)} s)`, hi.k>=2 && hi.k<=12 && hi.longest<=L.GUST.dur+0.3);
    const W=L.lifeAt(L.GUST.every*3, 'evening', [], 1).filter(q=>q.flip!=null), bad=W.filter(q=>Math.floor((q.c%2048)/8)%8>1);
    let any=0; for(let t=0;t<600 && !any;t+=0.5) any+=L.lifeAt(t, 'evening', [], 1).filter(q=>q.flip!=null).length; ok(`a flipped umbrella is not a black or coloured one (${bad.length}) or none is ever drawn`, bad.length===0 && any>0);
    { let lowC=0; for(const w of [0, 0.3, 0.5]) lowC+=countBy((t)=>L.gustFlip(t, 1), w, 3600).k; ok(`CONTROL: a gust law blind to the Wave passed (${lowC} flips at ≤ 0.5)`, lowC>0); }
    notes.push(`gusts: none at Wave ≤ 0.5 in an hour; ${hi.k} umbrellas inside out in ten minutes at Wave 1, each ≤ ${hi.longest.toFixed(1)} s`); }
  return { cases:n, total:d.length, differences:d, notes };
}
async function rain7Law(){
  const d=[], notes=[]; let n=0; const ok=(what, c)=>{ n++; if(!c) d.push(what); return !!c; }, U=f=>import(new URL(f, import.meta.url).href);
  const B=await U('../apps/night/rooms/rain/pure/busker.js'), V=await U('../apps/night/rooms/rain/pure/vehicles.js');
  const beat=0.75, evs=[...Array(400).keys()].map(k=>({ t:k*4*beat, n:k, steps:[k%7, (k%7)+2, (k%7)+4, (k%7)+7] }));
  const inChord=(ev, N)=>N.every(x=>ev.steps.includes(x.step) && x.t>=ev.t && x.t<ev.t+4*beat);
  let played=0, all=true; for(const ev of evs){ const N=B.buskNotes(ev, beat); if(N.length) played++; if(!inChord(ev, N)) all=false; }
  ok('the musician plays a note outside the bar or its chord', all); ok(`he never rests or never plays (${played} of 400 bars)`, played>80 && played<360);
  { const ev=evs.find(e=>B.buskNotes(e, beat).length), N=B.buskNotes(ev, beat).map((x, i)=>i ? x : { ...x, step:x.step+1 }); ok('CONTROL: a note a step off the chord passes', !inChord(ev, N)); }
  notes.push(`the musician plays ${played} of 400 bars, ${B.BUSK.pattern.length} notes a bar, only the chord's tones`);
  { let prev=-1e9, gap=1e9, out=0, mid=0, last=null; for(let t=0;t<3600;t+=0.05){ const s=V.sweepAt(t); if(!s) { last=null; continue; } if(!last){ gap=Math.min(gap, t-prev); prev=t; } last=s; if(s.z<V.SWEEP.z[0]-1e-9 || s.z>V.SWEEP.z[1]+1e-9) out++; if(Math.abs(s.u-0.5)<0.03) mid=Math.max(mid, s.k); }
    ok(`a sweep leaves the facade (${out})`, out===0); ok(`the sweeps come too close (${gap.toFixed(1)} s)`, gap>=V.SWEEP.every[0]-1e-6); ok('a sweep is not brightest in its middle', mid>0.95); }
  return { cases:n, total:d.length, differences:d, notes };
}
/* RAIN-6 (item 7) — «RAIN effects hand (app)»: the effects hand in the rain (rooms/rain/pure/fxlaw.js). At the hand's rest (Echo 0, Warm ↔ Bright 0.5,
   Wave 0) every law is EXACTLY neutral — the rain is the mood's own, no falling streaks, the rain's sound gains 1, the city light's colour [1, 1, 1] —
   so the room is today's until the hand moves; Echo raises the rain, the streaks and the sound monotonically; warm (0) reddens, bright (1) blues the
   light. The nature layers (pure/layers.js): without the Echo message the output equals the output with gains 1 (sample for sample), louder with 2.
   CONTROL: a law with a 0.01 offset at rest is caught. */
async function rainFxLaw(){
  const d=[], notes=[]; let n=0; const ok=(what, c)=>{ n++; if(!c) d.push(what); };
  const X=await import(new URL('../apps/night/rooms/rain/pure/fxlaw.js', import.meta.url).href), LY=await import(new URL('../apps/night/pure/layers.js', import.meta.url).href);
  const neutral=(rain, sound, tint, streak)=>[0, 0.1, 0.4, 0.65, 1].every(b=>rain(b, 0)===b) && sound(0).near===1 && sound(0).far===1 && tint(0.5).every(v=>v===1) && streak(0, 0).amount===0;
  ok('a law is not exactly neutral at the hand’s rest', neutral(X.rainOf, X.soundOf, X.tintOf, X.streakOf));
  ok('CONTROL: a rain law 0.01 above the mood at rest passes', !neutral((b, e)=>X.rainOf(b, e)+0.01, X.soundOf, X.tintOf, X.streakOf));
  { let mono=true; for(const b of [0.1, 0.4, 0.65]) for(let e=0;e<1;e+=0.05) if(!(X.rainOf(b, e+0.05)>X.rainOf(b, e) && X.rainOf(b, e+0.05)<=1)) mono=false;
    ok('the rain does not rise with Echo (or passes 1)', mono); }
  ok('the streaks and the sound do not rise with Echo', X.streakOf(1, 0).amount>X.streakOf(0.5, 0).amount && X.soundOf(1).near>X.soundOf(0.5).near && X.soundOf(1).far>X.soundOf(0.5).far);
  ok('Wave does not slant the streaks more', X.streakOf(1, 1).slant>X.streakOf(1, 0).slant);
  /* RAIN-6c: Warm ↔ Bright works on the LIGHT SOURCES (lampOf, neonOf, windowsOf), never as a tint of the whole picture */
  ok('the light sources are not exactly as they are at rest', X.lampOf(0.5)===0 && X.neonOf(0)===1 && X.windowsOf(0)===0);
  ok(`warm / bright tones wrong: ${X.lampOf(0)} / ${X.lampOf(1)}, neon ${X.neonOf(-1)} / ${X.neonOf(1)}, windows ${X.windowsOf(-1)} / ${X.windowsOf(1)}`, X.lampOf(0)===-1 && X.lampOf(1)===1 && X.neonOf(-1)<1 && X.neonOf(1)>1 && X.windowsOf(-1)===0 && X.windowsOf(1)>0);
  ok('the wind (Wave) does not show the rain', X.streakOf(0, 1).amount>0.3 && X.streakOf(0, 0).amount===0);
  { const fs=await import('node:fs'), G=fs.readFileSync(new URL('../apps/night/rooms/rain/rain-glass.js', import.meta.url), 'utf8'), view=src=>(src.match(/export const VIEW_F=`([\s\S]*?)`;/)||[])[1]||'', whole=v=>/c\s*\*=\s*u[A-Z]\w*Tint/.test(v);
    ok('the view still tints the whole picture', !!view(G) && !whole(view(G)) && /uniform float uLamp/.test(G));
    ok('CONTROL: the old whole-picture tint planted back is not caught', whole(view(G).replace('if(dep>0.995)', 'c*=uCityTint; if(dep>0.995)'))); }
  { const mk=()=>{ const st=LY.layersNew(48000, { near:{ gain:0.5 }, far:{ gain:0.4 } }, 77); LY.layersOn(st, true); LY.layersFocus(st, 0.5); return st; }, out=st=>{ const a=[0, 1, 2, 3].map(()=>new Float32Array(4800)); LY.layersOut(st, 0, a[0], a[1], a[2], a[3]); return a; };
    const A=out(mk()), s1=mk(); LY.layersRain(s1, 1, 1); const B=out(s1), s2=mk(); LY.layersRain(s2, 2, 2); const C=out(s2), en=a=>a.reduce((x, ch)=>x+ch.reduce((y, v)=>y+v*v, 0), 0);
    ok('the layers with gains 1 differ from without the Echo message', A.every((ch, i)=>ch.every((v, j)=>v===B[i][j])));
    ok(`the layers are not louder with gains 2 (${en(C).toFixed(4)} vs ${en(A).toFixed(4)})`, en(C)>en(A)*3.5); }
  notes.push(`at rest: rain = the mood's, gains 1, light [1, 1, 1]; full Echo: rain ${X.rainOf(0.4, 1).toFixed(2)} (mood 0.40), streaks ${X.streakOf(1, 0).amount}, sound ×${X.soundOf(1).near} near / ×${X.soundOf(1).far} far; the lights warm −1 (neon ×${X.neonOf(-1)}), bright +1 (neon ×${X.neonOf(1)}, +${X.windowsOf(1)} of the windows lit); the wind alone: streaks ${X.streakOf(0, 1).amount}`);
  return { cases:n, total:d.length, differences:d, notes };
}
/* CORE-27 — «CORE-27 idle search cadence (core)»: schedPlan's third argument sets the palm search's cadence only while NO hand is tracked (every
   n-th frame); one hand keeps HAND_SEARCH_EVERY; absent = exactly the old schedule. CONTROL: the default must not search every 6th frame. */
async function idleSearch(){ const d=[], notes=[]; let n=0; const ok=(what, c)=>{ n++; if(!c) d.push(what); };
  const S=await import(new URL('../core/pure/handsched.js', import.meta.url).href);
  const run=(mode, every, k)=>{ const s={ mode, since:0 }, out=[]; for(let i=0;i<k;i++){ const a= every==null ? S.schedPlan(s, '2s') : S.schedPlan(s, '2s', every); out.push(a); s.since= a==='search' ? 0 : s.since+1; } return out; };
  const idx=a=>a.map((x, i)=>x==='search' ? i : -1).filter(i=>i>=0);
  ok('no hand, every 6: not every 6th frame — '+idx(run('none', 6, 18)), JSON.stringify(idx(run('none', 6, 18)))==='[5,11,17]');
  ok('one hand changed with every 6: '+idx(run('one', 6, 9)), JSON.stringify(run('one', 6, 9))===JSON.stringify(run('one', undefined, 9)));
  ok('the default changed: '+idx(run('none', undefined, 9)), JSON.stringify(idx(run('none', undefined, 9)))==='[2,5,8]');
  ok('CONTROL: the default searches every 6th frame', JSON.stringify(idx(run('none', undefined, 18)))!=='[5,11,17]');
  notes.push('no hand: every 3rd frame by default, every 6th / 10th by choice; one hand unchanged');
  return { cases:n, total:d.length, differences:d, notes }; }
/* CORE-29 — «CORE-29 one-hand search cadence (core)»: schedPlan's fourth argument sets the second hand's search cadence only while ONE hand is
   tracked (track1 in between); no hand keeps its own (idleEvery); absent = exactly the old schedule. CONTROL: the default must not search every 5th frame. */
async function oneSearch(){ const d=[], notes=[]; let n=0; const ok=(what, c)=>{ n++; if(!c) d.push(what); };
  const S=await import(new URL('../core/pure/handsched.js', import.meta.url).href);
  const run=(mode, k, ...a)=>{ const s={ mode, since:0 }, out=[]; for(let i=0;i<k;i++){ const x=S.schedPlan(s, '2s', ...a); out.push(x); s.since= x==='search' ? 0 : s.since+1; } return out; };
  const idx=a=>JSON.stringify(a.map((x, i)=>x==='search' ? i : -1).filter(i=>i>=0)), same=(a, b)=>JSON.stringify(a)===JSON.stringify(b);
  ok('one hand, every 5: not every 5th frame — '+idx(run('one', 15, undefined, 5)), idx(run('one', 15, undefined, 5))==='[4,9,14]');
  ok('one hand, every 5: something else than track1 between the searches', run('one', 15, undefined, 5).every(x=>x==='search' || x==='track1'));
  ok('no hand changed by the one-hand cadence', same(run('none', 18, undefined, 5), run('none', 18)));
  ok('no hand every 6 with one hand every 5: '+idx(run('none', 18, 6, 5))+' / '+idx(run('one', 15, 6, 5)), idx(run('none', 18, 6, 5))==='[5,11,17]' && idx(run('one', 15, 6, 5))==='[4,9,14]');
  ok('two hands changed by the one-hand cadence', same(run('two', 9, undefined, 5), run('two', 9)));
  ok('the default changed: '+idx(run('one', 9)), idx(run('one', 9))==='[2,5,8]' && same(run('one', 9), run('one', 9, 3, 3)));
  ok('CONTROL: the default searches every 5th frame with one hand', idx(run('one', 15))!=='[4,9,14]');
  notes.push('one hand: the second hand searched every 3rd frame by default, every 5th by choice (Night, SPEED-1); no hand and two hands unchanged');
  return { cases:n, total:d.length, differences:d, notes }; }
/* CORE-36 — «CORE-36 more hands (core)»: schedPlan / schedAfter / schedRun's max. Absent (2): every action exactly as before, for every
   count pattern and policy. max 4: two hands tracked search for more every oneEvery-th frame; three or four → 'trackN' every frame (no search);
   'trackN' that loses every hand retries a search; a search sees up to four. CONTROL: with max 2 a third hand never makes 'many'. */
async function moreHands(){ const d=[], notes=[]; let n=0; const ok=(what, c)=>{ n++; if(!c) d.push(what); };
  const S=await import(new URL('../core/pure/handsched.js', import.meta.url).href), j=a=>a.join(' ');
  const pats=[[0,0,1,1,2,2,2,1,0,0,2,2,0], [2,2,2,2,2,2,1,1,1,1,0,0,0,3,3,4,4,2], [1,0,1,0,1,2,0,2,1,1,1,1,1,1], [3,3,3,4,4,4,1,0,0,0,0,4]];
  let same=true; for(const c of pats) for(const policy of S.HAND_POLICIES){ const a=j(S.schedRun(c, { policy })), b=j(S.schedRun(c, { policy, max:2 })); if(a!==b) same=false; }
  ok('max 2 = the old schedule (every pattern, every policy)', same);
  { let st=S.schedNew(); for(const [act,k] of [['search',3],['track2',2],['trackN',4]]) st=S.schedAfter(st, act, k); ok('the default keeps 3 or 4 hands as «two»: '+st.mode, st.mode==='two'); }
  const R=S.schedRun([0,0,2,2,2,2,2,2,2,3,3,3,4,4,2,2,2,0,0], { max:4 });
  ok('max 4, two hands: track2 with a search every 3rd frame — '+j(R.slice(3,10)), j(R.slice(3,10))==='search track2 track2 search track2 track2 search');
  ok('max 4, three and four hands: trackN every frame — '+j(R.slice(9,14)), R.slice(10,14).every(x=>x==='trackN'));
  ok('max 4, back to two: track2 again — '+j(R.slice(14,17)), R.slice(15,17).includes('track2') && !R.slice(15,17).includes('trackN'));
  const L=S.schedRun([3,3,3,3], { max:4, lost:[2] });
  ok('trackN that loses every hand retries a search: '+j(L), L[2]==='trackN>search' && L[3]==='trackN');
  { let st=S.schedNew(); st=S.schedAfter(st, 'search', 4, 4); ok('a search finding four: «many» → trackN', st.mode==='many' && S.schedPlan(st, '2s', 3, 3, 4)==='trackN'); }
  ok('policy 1 and 2 ignore max: '+j(S.schedRun([3,3,2], { policy:'1', max:4 }))+' / '+j(S.schedRun([0,2,2], { policy:'2', max:4 })), j(S.schedRun([3,3,2], { policy:'1', max:4 }))==='track1 track1 track1' && j(S.schedRun([0,2,2], { policy:'2', max:4 }))==='search search track2');
  { let st=S.schedNew(); st=S.schedAfter(st, 'search', 3, 2); ok('CONTROL: with max 2 three hands stay «two» (no trackN)', st.mode==='two' && S.schedPlan(st)==='track2'); }
  notes.push('Space asks for four hands (SPACE-17); Full, Night and Light pass nothing and keep two');
  return { cases:n, total:d.length, differences:d, notes }; }
async function rainFocus(){
  const d=[], notes=[]; let n=0; const ok=(what, c)=>{ n++; if(!c) d.push(what); };
  const F=await import(new URL('../apps/night/rooms/rain/pure/focus.js', import.meta.url).href), C=F.FOCUS, CT=await import(new URL('../apps/night/rooms/rain/pure/city.js', import.meta.url).href);
  ok('the target is not exactly 0 near and 1 far', F.focusTarget(0)===0 && F.focusTarget(C.near)===0 && F.focusTarget(C.far)===1 && F.focusTarget(1)===1);
  { let mono=true; for(let x=0;x<1;x+=0.01) if(F.focusTarget(x+0.01)<F.focusTarget(x)-1e-12) mono=false; ok('the target is not monotone in the depth', mono); }
  const judge=step=>{ const bad=[];
    for(const fps of [30, 60]){ const dt=1/fps; let f=0, prev=0, at95=null; for(let i=1;i<=fps*3;i++){ f=step(f, 1, dt, true); if(f<prev-1e-12) bad.push(`back at ${fps} fps`); if(f>1+1e-12) bad.push(`overshoot at ${fps} fps`);
        if(f-prev>C.maxRate*dt+1e-9){ bad.push(`a step of ${(f-prev).toFixed(3)} in one frame at ${fps} fps (limit ${(C.maxRate*dt).toFixed(3)})`); break; } if(at95==null && f>=0.95) at95=i*dt; prev=f; }
      if(!(at95!=null && at95<=1.5)) bad.push(`95 % reached after ${at95} s at ${fps} fps (≤ 1.5)`); }
    { let f=0.5, worst=0; for(let i=0;i<120;i++){ const p=f; f=step(f, i%2, 1/60, true); worst=Math.max(worst, Math.abs(f-p)); } if(worst>C.maxRate/60+1e-9) bad.push(`a flipping target moves the focus ${worst.toFixed(3)} in a frame`); }
    return bad; };
  n+=6; for(const b of judge(F.focusStep)) d.push(b);
  { const run=fps=>{ let f=0; for(let i=0;i<fps;i++) f=F.focusStep(f, 1, 1/fps, true); return f; }, a=run(30), b=run(60); notes.push(`one second towards the city: ${a.toFixed(4)} at 30 fps, ${b.toFixed(4)} at 60 fps`);
    ok(`the glide depends on the frame rate: ${a} vs ${b}`, Math.abs(a-b)<=0.01); }
  { let f=1; for(let i=0;i<60;i++) f=F.focusStep(f, C.rest, 1/60, false); const one=f; for(let i=0;i<60*15;i++) f=F.focusStep(f, C.rest, 1/60, false);
    ok(`without a hand the focus does not drift slowly to rest: ${one.toFixed(3)} after 1 s, ${f.toFixed(3)} after 16 s (rest ${C.rest})`, one>0.5 && Math.abs(f-C.rest)<0.01); }
  /* many depths */
  const LD=F.LAYER_DEPTH, near=F.focusBlur(0), far=F.focusBlur(1);
  ok('near: the glass is not sharp or the house opposite not fully soft: '+JSON.stringify(near), near.glass===0 && near.facade===1 && near.hills===1);
  /* RAIN-5e: the plateau — far, the WHOLE STREET sharp at once (the street near … the hills), the glass still soft; near, the whole glass sharp.
     CONTROL: the old narrow law (|Δ| × 1.8, no plateau, span 0.95) fails «the street sharp at once» */
  const atOnce=blur=>['streetNear', 'street', 'streetFar', 'facade', 'roofs', 'hills'].filter(k=>blur(LD[k])>0.02);
  { const f1=atOnce(dp=>F.blurAt(dp, 1)); ok(`far: not the whole street sharp at once — soft: ${f1.join(', ')}`, !f1.length); ok('far: the glass is not soft: '+far.glass.toFixed(2), far.glass>=0.6);
    ok('near: the glass or the frame not sharp: '+JSON.stringify(near), near.glass===0 && near.frame===0);
    n++; const old=atOnce(dp=>Math.min(1, Math.abs(dp-0.95)*1.8)); if(!old.length) d.push('CONTROL: the old narrow band passed «the street sharp at once» — the check cannot fail'); else notes.push('CONTROL: the old narrow band leaves soft: '+old.join(', '));
    notes.push(`far: the plateau ±${F.focusPlateau(1).toFixed(2)} round depth ${F.focusDepth(1).toFixed(2)}; the glass ${far.glass.toFixed(2)}`); }
  { let mono=true; for(let x=0;x<1;x+=0.02){ const p=F.focusBlur(x), q=F.focusBlur(x+0.02); if(q.glass<p.glass-1e-12 || q.hills>p.hills+1e-12) mono=false; } ok('the glass does not soften, or the hills sharpen, steadily as the focus goes out', mono); }
  const mid=0.5/C.span, judgeMid=blur=>{ const g=blur(LD.glass), h=blur(LD.hills), s=[LD.streetNear, LD.street, LD.streetFar].map(blur); return s.every(v=>v<g-0.2 && v<h-0.2) ? null : { glass:g, hills:h, street:s }; };
  { const why=judgeMid(dp=>F.blurAt(dp, mid)); ok('a hand in the middle: the street is not sharper than both the glass and the hills: '+JSON.stringify(why), !why);
    notes.push(`the blurs, focus in the middle (depth ${F.focusDepth(mid).toFixed(2)}): `+Object.entries(F.focusBlur(mid)).map(([k, v])=>`${k} ${v.toFixed(2)}`).join(', ')); }
  { const two=dp=> dp<=LD.frame ? Math.pow(mid, C.gamma) : Math.pow(1-mid, C.gamma), why=judgeMid(two); n++;
    if(!why) d.push('CONTROL: a two-plane focus passed the middle — the check cannot fail'); else notes.push('CONTROL: a two-plane focus is caught (street = hills = '+why.hills.toFixed(2)+')'); }
  { const A=CT.DEPTH.anchors; let mono=true; for(let x=1;x<6000;x*=1.05) if(CT.depthOf(x*1.05)<CT.depthOf(x)-1e-12) mono=false;
    ok('the depth law is not monotone in the distance, or misses its anchors', mono && A.every(([dist, v])=>Math.abs(CT.depthOf(dist)-v)<1e-12) && CT.depthOf(0)===0);
    notes.push('depth by distance: '+[20, 40, 60, 110, 450, 3200].map(x=>`${x} m ${CT.depthOf(x).toFixed(2)}`).join(', ')); }
  { const c=judge((f, t)=>t); n++; if(!c.length) d.push('CONTROL: an un-eased law passed the speed limit — the check cannot fail'); else notes.push('CONTROL: an un-eased focus is caught ('+c[0]+')'); }
  return { cases:n, total:d.length, differences:d, notes };
}
/* RAIN-0b — «RAIN view law (app)»: the eye on the 8th floor (pure/city.js). (1) The projection equals an independent pinhole (the point turned by the
   yaw and the pitch, then divided) for seeded points; (2) the boulevard's vanishing point lies inside the narrowest crop (an upright phone), left of
   the middle, the horizon above it; (3) on every screen shape (0.46 … 2.4 : 1, the room's lens law) the street fills the lower middle of the frame
   and the house opposite is in view; (4) the windows: seeded, none overlapping, each one's centre seen on its own row by the ray cast; (5) the
   traffic: seeded, cars on their lanes, no two cars of a lane inside each other over ten minutes. CONTROL: a mirrored projection fails (1) and (2). */
async function rainView(){
  const d=[], notes=[]; let n=0; const ok=(what, c)=>{ n++; if(!c) d.push(what); };
  const CT=await import(new URL('../apps/night/rooms/rain/pure/city.js', import.meta.url).href), RV=await import(new URL('../apps/night/pure/room.js', import.meta.url).href), RR=(await import(new URL('../apps/night/rooms/rain/pure/room.js', import.meta.url).href)).RAIN_ROOM;
  const { seeded }=await import(new URL('../core/pure/dsp.js', import.meta.url).href), c=CT.CAM, R=seeded(0x56494557);
  const pin=P=>{ const y=c.yaw*Math.PI/180, p=-c.pitch*Math.PI/180; let x=P[0]-c.x, yy=P[1]-c.y, z=P[2]-c.z;
    const x1=x*Math.cos(y)-z*Math.sin(y), z1=x*Math.sin(y)+z*Math.cos(y), y2=yy*Math.cos(p)+z1*Math.sin(p), z2=-yy*Math.sin(p)+z1*Math.cos(p); return [x1/z2, y2/z2]; };
  const pts=Array.from({ length:200 }, ()=>[-30+120*R(), 60*R(), 5+500*R()]);
  const worst=proj=>Math.max(...pts.map(P=>{ const q=proj(P), w=pin(P); return Math.max(Math.abs(q.x-w[0]), Math.abs(q.y-w[1])); }));
  { const e=worst(CT.project); ok(`the projection differs from a pinhole by ${e}`, e<1e-9); }
  const shapes=[[390, 844], [600, 800], [800, 800], [1280, 800], [844, 390], [1920, 800]], th=s=>Math.tan(RV.roomFov(RR.view, s[0], s[1])*Math.PI/360), V=CT.vanishing();
  const vpIn=(v, s)=>{ const t=th(s), w=t*s[0]/s[1]; return v.x>-w && v.x<0 && v.y>0 && v.y<t; };
  ok(`the boulevard's vanishing point (${V.x.toFixed(3)}, ${V.y.toFixed(3)}) is not inside an upright phone's crop, left of the middle, above the centre`, vpIn(V, shapes[0]));
  for(const s of shapes){ const t=th(s), w=t*s[0]/s[1]; let street=0, all=0, opp=0;
    for(let i=0;i<24;i++) for(let j=0;j<8;j++){ const x=-w*0.5+w*(i+0.5)/24, y=-t+t*0.6*(j+0.5)/8; all++; if(CT.sceneAt(x, y).kind==='street') street++; }
    for(let i=0;i<40;i++) for(let j=0;j<20;j++) if(CT.sceneAt(-w+2*w*(i+0.5)/40, -t+2*t*(j+0.5)/20).kind==='opp') opp++;
    ok(`${s[0]} × ${s[1]}: the street is ${(100*street/all).toFixed(0)} % of the lower middle (≥ 60 %), the house opposite in ${opp} of 800 samples`, street/all>=0.6 && opp>=20);
    notes.push(`${s[0]}×${s[1]}: street ${(100*street/all).toFixed(0)} % of the lower middle, house opposite ${(100*opp/800).toFixed(0)} % of the frame`); }
  const W=CT.cityWindows();
  ok('the windows are not seeded (two calls differ)', JSON.stringify(W)===JSON.stringify(CT.cityWindows()));
  { let over=0, wrong=0; for(let i=0;i<W.length;i++){ const a=W[i]; if(CT.sceneAt(a.x, a.y).kind!==a.side) wrong++;
      for(let j=i+1;j<W.length;j++){ const b=W[j]; if(Math.abs(a.x-b.x)<a.hw+b.hw && Math.abs(a.y-b.y)<a.hh+b.hh) over++; } }
    ok(`${over} pairs of windows overlap; ${wrong} of ${W.length} windows are not seen on their own row`, !over && wrong<=W.length*0.03); notes.push(`${W.length} windows (${W.filter(w=>w.side==='opp').length} on the house opposite), ${wrong} hidden by a nearer house`); }
  { let bad=0, cars=0; const A=JSON.stringify(CT.trafficAt(123.4)), B=JSON.stringify(CT.trafficAt(123.4));
    for(let t=0;t<600;t+=0.5){ const L=CT.trafficAt(t); for(const a of L){ if(a.kind==='car'){ cars++; if(!CT.STREET.lanes.some(l=>l.x===a.x && l.dir===a.dir)) bad++; }
        for(const b of L) if(a!==b && a.lane===b.lane && a.lane>=0 && Math.abs(a.z-b.z)<a.len) bad++; } }
    ok(`the traffic: ${bad} cars off their lanes or inside each other, or not seeded`, !bad && A===B && cars>0); notes.push(`${(cars/1200).toFixed(1)} cars on the boulevard on average`); }
  { const mir=P=>{ const q=CT.project(P); return { x:-q.x, y:q.y }; }, e=worst(mir), v={ x:-V.x, y:V.y }; n++;
    if(e<1e-9 || vpIn(v, shapes[0])) d.push('CONTROL: a mirrored projection passed — the check cannot fail'); else notes.push(`CONTROL: a mirrored projection is caught (${e.toFixed(2)} off, its vanishing point right of the middle)`); }
  return { cases:n, total:d.length, differences:d, notes };
}
/* «RAIN window pick (app)»: which window a note lights — the light at a window's centre picks that window (every one); just beside a window, that window;
   between two neighbours, the nearer; in the sky, none. RAIN-0b: the windows are the view law's (both rows, projected). CONTROL: a mirrored law. */
async function rainPick(){
  const d=[], notes=[]; let n=0; const ok=(what, c)=>{ n++; if(!c) d.push(what); };
  const Wn=await import(new URL('../apps/night/rooms/rain/pure/windows.js', import.meta.url).href), fs=await import('node:fs'), CT=await import(new URL('../apps/night/rooms/rain/pure/city.js', import.meta.url).href);
  /* RAIN-1: the BAKED window map (tools/rain-bake.mjs --city) — the windows the room lights; each inside the facades' depth band and at its own
     distance's depth, none overlapping, the bake's windows where the law sees the houses */
  const W=JSON.parse(fs.readFileSync(new URL('../apps/night/rooms/rain/city/windows.json', import.meta.url), 'utf8'));
  ok(`the baked window map is too small (${W.length} windows; ≥ 100)`, W.length>=100);
  { const lo=CT.depthOf(15), hi=CT.depthOf(600);   // the facades' band: the nearest house the eye sees (15 m) to the far end of the boulevard
    let over=0, band=0, law=0, side=0; for(let i=0;i<W.length;i++){ const a=W[i]; if(!(a.depth>=lo && a.depth<=hi) || Math.abs(a.depth-CT.depthOf(a.dist))>0.002) band++; const k=CT.sceneAt(a.x, a.y).kind; if(k===a.side) law++; else if(k==='opp' || k==='left') side++;
      for(let j=i+1;j<W.length;j++){ const b=W[j]; if(Math.abs(a.x-b.x)<a.hw+b.hw && Math.abs(a.y-b.y)<a.hh+b.hh) over++; } }
    ok(`${over} pairs of baked windows overlap; ${band} outside the facades' depth band or off their distance's depth`, !over && !band);
    ok(`only ${law} of ${W.length} baked windows lie where the law sees their own row (≥ 85 %; ${side} on the other row)`, law>=0.85*W.length && side===0);
    notes.push(`the baked window map: ${W.length} windows (${W.filter(w=>w.side==='opp').length} on the house opposite), ${law} where the law sees their row`); }
  const self=pick=>W.filter((w, i)=>pick(W, w.x, w.y)!==i).length;
  ok(`${self(Wn.windowPick)} windows are not picked at their own centre`, self(Wn.windowPick)===0);
  /* a large window of the house opposite, and its right-hand neighbour on the same floor */
  const right=(q, i)=>W.map((o, j)=>[o, j]).filter(([o, j])=>j!==i && o.side===q.side && o.floor===q.floor && o.x>q.x && Math.abs(o.y-q.y)<q.hh).sort((a, b)=>a[0].x-b[0].x)[0];
  const big=W.map((w, i)=>[w, i]).filter(([w, i])=>w.side==='opp' && right(w, i)).sort((a, b)=>b[0].hh-a[0].hh)[0], k=big[1], w=big[0];
  { const i=Wn.windowPick(W, w.x+w.hw+0.002, w.y); ok(`a point just beside window ${k} picks ${i}`, i===k); }
  { const nb=right(w, k);
    if(!nb) d.push('no neighbour on the same floor for the between check');
    else { n++; const mid=(w.x+w.hw+nb[0].x-nb[0].hw)/2, e=(nb[0].x-nb[0].hw-w.x-w.hw)/4; if(Wn.windowPick(W, mid-e, w.y)!==k || Wn.windowPick(W, mid+e, w.y)!==nb[1]) d.push('between two neighbours the nearer is not picked'); } }
  ok('the sky picks a window', Wn.windowPick(W, 0, 0.62)===-1 && Wn.windowPick(W, -0.2, 0.5)===-1);
  { const c=self((L, x, y)=>Wn.windowPick(L, -x, y)); n++; if(!c) d.push('CONTROL: a mirrored pick passed — the check cannot fail'); else notes.push(`CONTROL: a mirrored pick misses ${c} of ${W.length} windows`); }
  return { cases:n, total:d.length, differences:d, notes };
}
/* «RAIN window fade (app)»: the trace — nothing before the note, on within a third of a second, full while held, then down slowly: never up, never a jump
   (≤ 0.01 in half a second), still visible after ten minutes, gone within the hour; a window's light is the brighter of the city's own and the trace.
   CONTROL: a law that switches off at the hold's end jumps. */
async function rainFade(){
  const d=[], notes=[]; let n=0; const ok=(what, c)=>{ n++; if(!c) d.push(what); };
  const Wn=await import(new URL('../apps/night/rooms/rain/pure/windows.js', import.meta.url).href), T=Wn.TRACE;
  const judge=L=>{ const bad=[]; if(L(-1)!==0 || L(0)!==0) bad.push('lit before its note'); if(!(L(0.3)>=0.95)) bad.push(`only ${L(0.3).toFixed(2)} after 0.3 s`);
    for(let a=1;a<=T.hold;a+=0.5) if(!(L(a)>=0.99 && L(a)<=1)){ bad.push(`not full while held (${L(a)} at ${a} s)`); break; }
    let prev=L(T.hold), jump=0, up=false; for(let a=T.hold+0.5;a<=3600;a+=0.5){ const v=L(a); if(v>prev+1e-12) up=true; jump=Math.max(jump, prev-v); prev=v; }
    if(up) bad.push('the light rises again after its hold'); if(jump>0.01) bad.push(`a jump of ${jump.toFixed(3)} in half a second`);
    if(!(L(600)>=0.1)) bad.push(`after ten minutes only ${L(600).toFixed(3)} is left (≥ 0.1)`); if(!(L(3600)<=0.02)) bad.push(`after an hour ${L(3600).toFixed(3)} is still lit (≤ 0.02)`); return bad; };
  n+=7; for(const b of judge(Wn.traceLevel)) d.push(b);
  notes.push('the trace at 1 s, 30 s, 1 min, 2 min, 10 min, 30 min: '+[1, 30, 60, 120, 600, 1800].map(a=>Wn.traceLevel(a).toFixed(2)).join(', '));
  { const w={ amb:0.05, warm:1 }, dark={ amb:0.9, warm:0 };
    ok('the city\'s own light, or the brighter of it and a note, is wrong', Wn.windowLight(w, 0.1, -1)===Wn.AMB_LEVEL && Wn.windowLight(w, 0.1, 1)===Wn.traceLevel(1) && Wn.windowLight(dark, 0.1, -1)===0 && Wn.windowLight(dark, 0, 5)===Wn.traceLevel(5)); }
  { const c=judge(a=> a>T.hold ? 0 : Wn.traceLevel(a)); n++; if(!c.some(x=>/jump/.test(x))) d.push('CONTROL: an instant switch-off passed — the check cannot fail'); else notes.push('CONTROL: an instant switch-off is caught'); }
  return { cases:n, total:d.length, differences:d, notes };
}
/* «RAIN glass law (app)»: RAIN-0b — THE MIST (the wipe map): a stamp clears its place and nothing beyond its radius; a weaker stamp never brings mist back;
   a place off the pane changes nothing; A HELD STROKE clears a continuous lane however fast the finger moves (CONTROL: stamps at the frames' places
   leave gaps); the mist returns UNEVENLY but BOUNDED — slowly (half or more still clear after 20 s), mostly back by 75 s, all by three minutes, its
   cells spread (σ), the edges of a lane first, never a cell rising without a stroke, a long frame ≈ short ones; after the first wipe the middle's
   floor eases in (no jump) and holds the middle at most 70 % misted. THE DROPS (the simulation): two touching drops become one with the summed
   area exactly; drops apart stay two; A RUNNING DROP NEVER PASSES THROUGH A RESTING ONE without merging (every step of half a minute of heavy rain, the
   runner's swept path against every resting drop that survives the step); a drop placed in a runner's path is eaten; every bead takes its area
   from its runner exactly; the water is booked (drops + ran off + evaporated = fell); the cap holds; the same seed gives the same rain; a runner's
   lane is cleared of fine droplets and they grow back. CONTROLS: a stamp-only wipe, a simulation that never merges. */
async function rainGlass(){
  const d=[], notes=[]; let n=0; const ok=(what, c)=>{ n++; if(!c) d.push(what); };
  const G=await import(new URL('../apps/night/rooms/rain/pure/glass.js', import.meta.url).href), K=G.GLASS, DR=await import(new URL('../apps/night/rooms/rain/pure/drops.js', import.meta.url).href), DC=DR.DROPS;
  /* the mist */
  { const g=G.wipeNew(); ok('a new pane is not all mist', !g.live && !g.wiped && g.a.every(v=>v===0) && G.wipeAt(g, 0, 0)===0);
    const k=G.wipeStamp(g, 0.1, -0.05, 1); ok(`a stamp cleared ${k} cells, its place reads ${G.wipeAt(g, 0.1, -0.05)}`, k>0 && g.live && G.wipeCell(g, 0.1, -0.05)>0.95);
    { const e=G.wipeNew(), cx=((40+0.5)/K.cols*2-1)*K.ext[0], cy=((20+0.5)/K.rows*2-1)*K.ext[1]; G.wipeStamp(e, cx, cy, 0.7); ok(`a stamp on a cell's centre reads ${G.wipeCell(e, cx, cy)} there, not exactly its amount 0.7`, Math.abs(G.wipeCell(e, cx, cy)-Math.fround(0.7))<1e-12); }
    const cell=Math.max(2*K.ext[0]/K.cols, 2*K.ext[1]/K.rows); let far=0; for(let a=0;a<6.28;a+=0.3) far=Math.max(far, G.wipeCell(g, 0.1+(K.spot+2*cell)*Math.cos(a), -0.05+(K.spot+2*cell)*Math.sin(a)));
    ok(`the stamp reaches beyond its radius (${far})`, far===0);
    const before=G.wipeCell(g, 0.1, -0.05); G.wipeStamp(g, 0.1, -0.05, 0.3); ok('a weaker stamp brought mist back', G.wipeCell(g, 0.1, -0.05)===before);
    ok('a place off the pane changed it or threw', G.wipeStamp(g, 9, 9, 1)===0); }
  /* a held stroke: the finger 0.09 units a frame (a fast swipe) — every point of its path is clear; the CONTROL stamps only at the frames' places */
  const path=[]; for(let i=0;i<=10;i++) path.push([-0.45+0.09*i, 0.12*Math.sin(i*0.7)]);
  const along=g=>{ let m=1; for(let i=0;i<path.length-1;i++) for(let s=0;s<=20;s++){ const t=s/20; m=Math.min(m, G.wipeCell(g, path[i][0]+(path[i+1][0]-path[i][0])*t, path[i][1]+(path[i+1][1]-path[i][1])*t)); } return m; };
  { const g=G.wipeNew(); for(let i=1;i<path.length;i++) G.wipeStroke(g, ...path[i-1], ...path[i], 1); const m=along(g); ok(`a held stroke leaves a gap: ${m.toFixed(3)} at its clearest-missing point`, m>=0.99);
    const c=G.wipeNew(); for(const p of path) G.wipeStamp(c, p[0], p[1], 1, K.stroke); const mc=along(c); n++;
    if(mc>=0.5) d.push(`CONTROL: stamps at the frames' places passed continuity (${mc.toFixed(3)}) — the check cannot fail`); else notes.push(`a held stroke is continuous (${m.toFixed(2)} everywhere); CONTROL: stamps only at the frames leave gaps (${mc.toFixed(2)})`); }
  /* the mist returns: a stroke across the middle */
  { const g=G.wipeNew(), lane=[], edge=[], core=[]; G.wipeStroke(g, -0.4, 0.05, 0.4, -0.05, 1);
    for(let x=-0.34;x<=0.34;x+=0.01){ const yc=0.05-(x+0.4)*0.125; for(let dy=-0.022;dy<=0.0221;dy+=0.002){ lane.push([x, yc+dy]); (Math.abs(dy)>0.014 ? edge : Math.abs(dy)<0.006 ? core : []).push([x, yc+dy]); } }
    const mean=P=>P.reduce((a, [x, y])=>a+G.wipeCell(g, x, y), 0)/P.length, sd=P=>{ const m=mean(P); return Math.sqrt(P.reduce((a, [x, y])=>a+(G.wipeCell(g, x, y)-m)**2, 0)/P.length); };
    let t=0, rose=0, prev=Float32Array.from(g.a), floorJump=0, prevF=g.floorK; const at={};
    const run=T=>{ while(t<T-1e-9){ G.wipeStep(g, 0.1); t+=0.1; for(let i=0;i<g.a.length;i++){ if(g.a[i]>prev[i]+1e-7) rose++; } prev.set(g.a); floorJump=Math.max(floorJump, g.floorK-prevF); prevF=g.floorK; } };
    run(20); at[20]=mean(lane); run(25); at.edge=mean(edge); at.core=mean(core); run(40); at[40]=mean(lane); at.sd=sd(lane); run(75); at[75]=mean(lane); run(180); at[180]=g.live;
    ok(`the mist returns too fast: ${at[20].toFixed(2)} of the lane still clear after 20 s (≥ 0.5)`, at[20]>=0.5);
    ok(`the mist is not mostly back by 75 s: ${at[75].toFixed(2)} still clear (≤ 0.25)`, at[75]<=0.25);
    ok('three minutes later something is still cleared', at[180]===false);
    ok(`the mist returns evenly: σ ${at.sd.toFixed(3)} across the lane at 40 s (≥ 0.04)`, at.sd>=0.04);
    ok(`the lane's edges do not mist first: edge ${at.edge.toFixed(2)}, core ${at.core.toFixed(2)} at 25 s`, at.edge<at.core-0.05);
    ok(`${rose} cells rose without a stroke`, rose===0);
    ok(`the floor jumps (${floorJump.toFixed(3)} in 0.1 s)`, floorJump<=0.05);
    const mid=G.wipeAt(g, 0, 0), out=G.wipeAt(g, 0.9, 0.5); ok(`after the first wipe the middle is not held at most 70 % misted (clear ${mid.toFixed(3)}), or the floor reaches the edge (${out})`, mid>=0.29 && out===0);
    notes.push(`the lane still clear: ${at[20].toFixed(2)} at 20 s, ${at[40].toFixed(2)} at 40 s (σ ${at.sd.toFixed(2)}), ${at[75].toFixed(2)} at 75 s; edges ${at.edge.toFixed(2)} vs core ${at.core.toFixed(2)} at 25 s; the middle's floor ${mid.toFixed(2)}`); }
  { const a=G.wipeNew(), b=G.wipeNew(); G.wipeStamp(a, 0, 0, 1); G.wipeStamp(b, 0, 0, 1); for(let i=0;i<300;i++) G.wipeStep(a, 1/15); for(let i=0;i<1200;i++) G.wipeStep(b, 1/60);
    let e=0; for(let i=0;i<a.a.length;i++) e=Math.max(e, Math.abs(a.a[i]-b.a[i])); ok(`the return depends on the frame length (${e.toFixed(4)} apart after 20 s)`, e<=0.02); }
  /* the drops */
  { const S=DR.dropsNew(1); DR.dropAdd(S, 0, 0, 0.006); DR.dropAdd(S, 0.009, 0, 0.004); const A=0.006**2+0.004**2;
    ok(`two touching drops did not become one with the summed area (${S.list.length} drops, area ${S.list[0] && S.list[0].r**2} vs ${A})`, S.list.length===1 && Math.abs(S.list[0].r**2-A)<=1e-18);
    const T=DR.dropsNew(1); DR.dropAdd(T, 0, 0, 0.006); DR.dropAdd(T, 0.0105, 0, 0.004); ok('two drops apart merged', T.list.length===2); }
  const heavy=(merge, secs)=>{ const S=DR.dropsNew(0x52414931, { cap:320, merge, log:true }); DR.dropsRegion(S, 0.83, 0.52); let pass=0, steps=0, worstLedger=0, overCap=0;
    for(let i=0;i<secs*60;i++){ const before=new Map(S.list.map(q=>[q.id, { x:q.x, y:q.y, r:q.r, mv:q.mv }])); DR.dropsStep(S, DC.step, 0.85); steps++;
      const after=new Map(S.list.map(q=>[q.id, q])); if(S.list.length>S.cap) overCap++; worstLedger=Math.max(worstLedger, Math.abs(DR.dropsLedger(S)));
      for(const [id, b] of before){ if(!b.mv) continue; const a=after.get(id); if(!a) continue;
        const vx=a.x-b.x, vy=a.y-b.y, L=vx*vx+vy*vy;
        for(const [oid, ob] of before){ if(oid===id || ob.mv) continue; const oa=after.get(oid); if(!oa || oa.mv || oa.x!==ob.x || oa.y!==ob.y) continue;
          const t= L>0 ? Math.max(0, Math.min(1, ((ob.x-b.x)*vx+(ob.y-b.y)*vy)/L)) : 0, ex=ob.x-(b.x+t*vx), ey=ob.y-(b.y+t*vy), rr=(b.r+ob.r)*DC.touch;
          if(ex*ex+ey*ey<rr*rr*(1-1e-9)) pass++; } } }
    return { S, pass, steps, worstLedger, overCap }; };
  { const H=heavy(true, 30), beads=H.S.log.filter(e=>e.k==='bead'), merges=H.S.log.filter(e=>e.k==='merge');
    ok(`a running drop passed through ${H.pass} resting drops without merging (${H.steps} steps of heavy rain)`, H.pass===0);
    const badBead=beads.filter(e=>Math.abs(e.before-(e.after+e.bead))>1e-15*e.before).length; ok(`${badBead} of ${beads.length} beads did not take their area from the runner exactly`, beads.length>20 && badBead===0);
    const badMerge=merges.filter(e=>Math.abs(e.after-(e.A+e.B))>1e-15*e.after).length; ok(`${badMerge} of ${merges.length} merges did not sum the areas`, merges.length>50 && badMerge===0);
    ok(`the water is not booked: ${H.worstLedger.toExponential(2)} off (fell ${H.S.fell.toExponential(2)})`, H.worstLedger<=1e-12);
    ok(`the cap was exceeded in ${H.overCap} steps`, H.overCap===0);
    const R2=heavy(true, 5).S, R3=heavy(true, 5).S; ok('the same seed gave a different rain', JSON.stringify(R2.list.map(q=>[q.x, q.y, q.r]))===JSON.stringify(R3.list.map(q=>[q.x, q.y, q.r])));
    notes.push(`half a minute of heavy rain: ${H.S.list.length} drops (${H.S.list.filter(q=>q.mv).length} running), ${merges.length} merges, ${beads.length} beads; ran off ${(100*H.S.ranOff/H.S.fell).toFixed(0)} %, evaporated under the cap ${(100*H.S.evaporated/H.S.fell).toFixed(0)} %`);
    const C0=heavy(false, 20); n++; if(C0.pass===0) d.push('CONTROL: a simulation that never merges passed — the check cannot fail'); else notes.push(`CONTROL: a simulation that never merges lets runners through ${C0.pass} resting drops`); }
  { const S=DR.dropsNew(5, { log:true }); const big=DR.dropAdd(S, 0, 0.3, 0.014); big.mv=true; big.v=DC.vMax*0.6; const small=DR.dropAdd(S, 0.0005, 0.05, 0.003); const A0=big.r**2+small.r**2;
    for(let i=0;i<120;i++) DR.dropsStep(S, DC.step, 0); const ate=S.log.some(e=>e.k==='merge' && e.from===small.id);
    ok('a drop in a runner\'s path was not eaten', ate && !S.list.some(q=>q.id===small.id)); ok(`the water of that run is not booked (${DR.dropsLedger(S).toExponential(2)})`, Math.abs(DR.dropsLedger(S))<=1e-15 && A0>0);
    ok(`the runner's lane is not cleared of fine droplets (${DR.laneAt(S, 0, 0.2).toFixed(2)})`, DR.laneAt(S, 0, 0.2)>0.5);
    for(let i=0;i<150;i++) DR.laneStep(S, 1); ok('the fine droplets never grow back into the lane', !S.laneLive && DR.laneAt(S, 0, 0.2)===0); }
  return { cases:n, total:d.length, differences:d, notes };
}
/* RAIN-1 — «RAIN files (app)»: the rain room's files (apps/night/rooms/rain/**: code, sounds, the baked city) stay within the room's budget of 15 MB
   (PLAN.md §3); prints the size per folder. CONTROL: the same files and 15 MB more fail. */
async function rainFiles(){
  const d=[], notes=[]; let n=0; const fs=await import('node:fs'), path=await import('node:path'), root=new URL('../apps/night/rooms/rain/', import.meta.url);
  const walk=dir=>fs.readdirSync(dir, { withFileTypes:true }).flatMap(e=>e.isDirectory() ? walk(path.join(dir, e.name)) : [path.join(dir, e.name)]), base=path.resolve(decodeURIComponent(root.pathname.replace(/^\/([A-Za-z]:)/, '$1')));
  const files=walk(base), per={}; let total=0; for(const f of files){ const b=fs.statSync(f).size, k=path.relative(base, f).split(path.sep).slice(0, 2).join('/'); per[k.includes('.') ? path.relative(base, f).split(path.sep)[0] : k]=(per[k.includes('.') ? path.relative(base, f).split(path.sep)[0] : k]||0)+b; total+=b; }
  const LIMIT=15*1048576, judge=t=>t<=LIMIT; n+=2;
  if(!judge(total)) d.push(`the rain room's files are ${(total/1048576).toFixed(2)} MB (≤ 15 MB)`);
  if(judge(total+LIMIT)) d.push('CONTROL: 15 MB more still passed — the budget check cannot fail');
  notes.push(`${files.length} files, ${(total/1048576).toFixed(2)} MB of 15: `+Object.entries(per).sort((a, b)=>b[1]-a[1]).map(([k, b])=>`${k} ${(b/1048576).toFixed(2)}`).join(', '));
  { const city=files.filter(f=>/[\\/]city[\\/]/.test(f)); n++; if(!city.some(f=>/windows\.json$/.test(f)) || !['full', 'reduced'].every(lv=>['late.webp', 'evening.webp', 'after.webp', 'lit.webp', 'depth.png'].every(x=>city.some(f=>f.endsWith(path.join(lv, x)))))) d.push('the baked city\'s files are not all there (city/<full|reduced>/<late|evening|after|lit>.webp, depth.png, city/windows.json)'); }
  return { cases:n, total:d.length, differences:d, notes };
}
/* RAIN-1 — «RAIN car passes (app)»: every car the picture draws is heard as it passes and every pass heard has its car (pure/passes.js, read by the
   picture through city.js trafficAt and by the sound through the room's recipe). (1) The recipe's traffic and listener ARE the picture's (the same
   objects); (2) over 40 minutes at the moods' and Wave's densities: each heard pass (passEvents) has a car of its lane in the picture within one frame
   (1/30 s of driving) of the listener, and every car the picture moves past the listener (sampled at 30 frames a second) has its pass within one
   frame; (3) the sound law itself: the layers' renderer fed one-shots with a click at their peaks puts each click on its pass's moment (± 1 ms);
   (4) pan by the side, louder for the nearer lane, the rate by the speed; (5) the cars never outnumber the picture's cap. CONTROLS: a free-running car
   sound (a pass every 9 s on its own clock) fails (2); one-shots whose peak is read wrong fail (3). */
async function rainPasses(){
  const d=[], notes=[]; let n=0; const ok=(what, c)=>{ n++; if(!c) d.push(what); };
  const PS=await import(new URL('../apps/night/pure/passes.js', import.meta.url).href), CT=await import(new URL('../apps/night/rooms/rain/pure/city.js', import.meta.url).href), RR=(await import(new URL('../apps/night/rooms/rain/pure/room.js', import.meta.url).href)).RAIN_ROOM;
  const LY=await import(new URL('../apps/night/pure/layers.js', import.meta.url).href), P=RR.nature.layers.passes, FR=1/30;
  ok('the sound\'s traffic and listener are not the picture\'s (the same objects)', P && P.traffic===CT.RAIN_TRAFFIC && P.ear===CT.EAR);
  const judge=(events, dens, T0, T1)=>{ let miss1=0, miss2=0;
    for(const e of events){ const cars=CT.trafficAt(e.t, dens).filter(c=>c.kind==='car' && c.lane===e.lane); if(!cars.some(c=>Math.abs(c.z-P.ear.z)<=c.v*FR+1e-9)) miss1++; }
    for(let t=T0;t<T1;t+=FR){ const a=CT.trafficAt(t, dens), b=CT.trafficAt(t+FR, dens);
      for(const c of a){ if(c.kind!=='car') continue; const c2=b.find(q=>q.kind==='car' && q.lane===c.lane && q.slot===c.slot); if(!c2 || (c.z-P.ear.z)*(c2.z-P.ear.z)>0) continue;
        const tc=t+Math.abs(c.z-P.ear.z)/c.v; if(!events.some(e=>e.lane===c.lane && Math.abs(e.t-tc)<=FR)) miss2++; } }
    return { miss1, miss2 }; };
  for(const dens of [CT.trafficDensity(0.4, 0), CT.trafficDensity(1.15, 0), CT.trafficDensity(1.15, 1)]){ const T0=1000, T1=1000+2400, ev=PS.passEvents(P.traffic, P.ear, T0, T1, dens), j=judge(ev, dens, T0, T1);
    ok(`density ${dens}: ${j.miss1} of ${ev.length} heard passes have no car at the window within a frame; ${j.miss2} cars pass the window unheard`, ev.length>0 && !j.miss1 && !j.miss2);
    notes.push(`density ${dens}: ${ev.length} passes in 40 min (one every ${(2400/ev.length).toFixed(1)} s), each with its car within a frame`); }
  { const T0=1000, T1=1600, fake=Array.from({ length:66 }, (_, k)=>({ t:T0+k*9, lane:k%2 })), j=judge(fake, 1, T0, T1); n++;
    if(!(j.miss1>0)) d.push('CONTROL: a free-running car sound passed — the check cannot fail'); else notes.push(`CONTROL: a free-running car sound (every 9 s): ${j.miss1} of ${fake.length} passes without a car, ${j.miss2} cars unheard — caught`); }
  /* (3) the renderer: one-shots with a click at each peak, played through layersOut over 120 s; the clicks found on the far output against the law's moments */
  const render=(peakShift)=>{ const FS=48000, L={ near:{ gain:0 }, far:{ gain:0 }, passes:{ ...P, rate:[1, 1], vRef:1 } }, st=LY.layersNew(FS, L), len=Math.ceil(Math.max(...P.segs.map(([a, b])=>a+b))*FS)+FS, Y=new Float32Array(len);
    for(const [a, , pk] of P.segs) Y[Math.round((a+pk+peakShift)*FS)]=1;
    LY.layersPasses(st, Y, 1); LY.layersOn(st, true); LY.layersFocus(st, 1); st.fs=1; st.g=1; LY.layersDensity(st, 1);
    const t0=2000, N=FS*120, B=128, fL=new Float32Array(B), fR=new Float32Array(B), nL=new Float32Array(B), nR=new Float32Array(B), hits=[];
    for(let i=0;i<N;i+=B){ LY.layersOut(st, t0+i/FS, nL, nR, fL, fR, 0, B); for(let k=0;k<B;k++){ const v=Math.abs(fL[k])+Math.abs(fR[k]); if(v>0.05 && (!hits.length || (i+k)/FS+t0-hits[hits.length-1]>0.2)) hits.push(t0+(i+k)/FS); } }
    const want=PS.passEvents(P.traffic, P.ear, t0+P.lead, t0+120-1, 1).map(e=>e.t); let worst=0, found=0; for(const w of want){ const h=hits.reduce((a, x)=>Math.abs(x-w)<Math.abs(a-w) ? x : a, Infinity); if(Math.abs(h-w)<0.5){ found++; worst=Math.max(worst, Math.abs(h-w)); } }
    return { want:want.length, found, worst }; };
  { const r=render(0); ok(`the sound law: ${r.found} of ${r.want} passes have their click, the worst off by ${(r.worst*1000).toFixed(2)} ms (≤ 1 ms)`, r.want>0 && r.found===r.want && r.worst<=0.001);
    notes.push(`the sound law puts every pass's peak on its car's moment: ${r.found} of ${r.want}, worst ${(r.worst*1000).toFixed(3)} ms`);
    const c=render(0.12); n++; if(c.found===c.want && c.worst<=0.001) d.push('CONTROL: one-shots read 120 ms off their peak passed — the timing check cannot fail'); else notes.push(`CONTROL: a peak read 120 ms wrong is caught (worst ${(c.worst*1000).toFixed(0)} ms)`); }
  /* (4) pan, loudness, rate */
  { const ev=PS.passEvents(P.traffic, P.ear, 0, 3000, 1), byLane=l=>ev.find(e=>e.lane===l), a=byLane(0), b=byLane(1);
    ok('pan, loudness or rate do not follow the car: '+JSON.stringify({ a, b }), a && b && Math.sign(a.pan)===Math.sign(a.x-P.ear.x) && Math.sign(b.pan)===Math.sign(b.x-P.ear.x) && (a.dist<b.dist)===(Math.abs(a.x-P.ear.x)<Math.abs(b.x-P.ear.x))
      && P.rate[0]<=a.v/P.vRef && a.v/P.vRef<=P.rate[1]+0.2); }
  /* (5) the cap: the most cars at once at the highest density never exceeds the picture's */
  { let most=0; const dmax=CT.trafficDensity(Math.max(...Object.values(RR.looks).map(L=>L.traffic)), 1); for(let t=0;t<7200;t+=0.5) most=Math.max(most, CT.trafficAt(t, dmax).filter(c=>c.kind==='car').length);
    ok(`up to ${most} cars at once at density ${dmax}, above the picture's cap ${Math.min(RR.levels.full.cars, RR.levels.reduced.cars)}`, most<=Math.min(RR.levels.full.cars, RR.levels.reduced.cars)); notes.push(`the most cars at once: ${most} (cap ${Math.min(RR.levels.full.cars, RR.levels.reduced.cars)})`); }
  return { cases:n, total:d.length, differences:d, notes };
}
/* RAIN-3 — «RAIN nature (app)»: a room's layered recordings and event sounds (apps/night/pure/layers.js), the law alone (the browser row «RAIN nature»
   renders the graph). (1) THE BALANCE: near × cos, far × sin of the focus — equal power at every focus, exactly; at f = 0 the far output is exactly 0,
   at f = 1 the near layer is (events off); (2) NO CLICK: a start, a stop and a focus jumping 0 → 1 change the gains at most by their ramps a sample
   (the wake fade, the focus's τ); CONTROL an instant swap (no ramps) jumps; (3) asleep: zeros and nothing computed; (4) THE GRAINS never read across a
   file's ends and never loop: a recording with a click at both ends renders no click, and 120 s show no repeating envelope (self-similarity);
   (5) THE EVENTS: seeded (two calls equal), the same over one window as over two halves, at their recipe's rate (±35 % over ten minutes), drips panned,
   none in a recipe without events; (6) THE RECIPE: the rain room's validates and its files exist; the validator refuses each damage; the forest
   has no layers (its sound builds nothing new). */
async function rainNature(){
  const d=[], notes=[]; let n=0; const ok=(what, c)=>{ n++; if(!c) d.push(what); }, fs=await import('node:fs');
  const LY=await import(new URL('../apps/night/pure/layers.js', import.meta.url).href), K=LY.LAYERS, RATE=48000;
  const RV=await import(new URL('../apps/night/pure/room.js', import.meta.url).href), RR=(await import(new URL('../apps/night/rooms/rain/pure/room.js', import.meta.url).href)).RAIN_ROOM, FR=(await import(new URL('../apps/night/rooms/forest/pure/room.js', import.meta.url).href)).FOREST_ROOM;
  const noise=(len, seed)=>{ let s=seed>>>0||1; const a=new Float32Array(len); for(let i=0;i<len;i++){ s^=s<<13; s>>>=0; s^=s>>>17; s^=s<<5; s>>>=0; a[i]=(s/4294967296-0.5)*0.5; } return a; };
  const mk=(L0={ near:{ gain:1 }, far:{ gain:1 } }, len=RATE*20)=>{ const st=LY.layersNew(RATE, L0); LY.layersRec(st, 'near', noise(len, 3), noise(len, 4), 1); LY.layersRec(st, 'far', noise(len, 5), noise(len, 6), 1); return st; };
  const run=(st, sec, f, on=true, t0=0)=>{ const N=Math.round(RATE*sec), o={ nL:new Float32Array(N), nR:new Float32Array(N), fL:new Float32Array(N), fR:new Float32Array(N) };
    for(let i=0;i<N;i+=128){ if(typeof f==='function') LY.layersFocus(st, f(t0+i/RATE)); LY.layersOn(st, typeof on==='function' ? on(t0+i/RATE) : on); LY.layersOut(st, t0+i/RATE, o.nL, o.nR, o.fL, o.fR, i, Math.min(128, N-i)); } return o; };
  const rms=a=>Math.sqrt(a.reduce((s, v)=>s+v*v, 0)/a.length);
  /* (1) the balance */
  { const s0=mk(); s0.fs=0; s0.g=1; s0.on=true; s0.sleep=false; const a=run(s0, 1, ()=>0); const s1=mk(); LY.layersFocus(s1, 1); s1.fs=1; s1.g=1; s1.on=true; s1.sleep=false; const b=run(s1, 1, ()=>1);
    ok(`at the focus on the glass the far output is not exactly 0 (${rms(a.fL)})`, a.fL.every(v=>v===0) && rms(a.nL)>0.05);
    ok(`with the focus far the near layer is not ~0 (${rms(b.nL).toExponential(1)})`, rms(b.nL)<1e-9 && rms(b.fL)>0.05);
    let worst=0; for(let f=0;f<=1;f+=0.01){ const q=f*Math.PI/2; worst=Math.max(worst, Math.abs(Math.cos(q)**2+Math.sin(q)**2-1)); } ok(`the balance is not equal power (${worst})`, worst<1e-12);
    const st=mk(); st.g=1; st.on=true; st.sleep=false; st.fs=0.5; st.f=0.5; const c=run(st, 2, ()=>0.5), pn=rms(c.nL)**2+rms(c.nR)**2, pf=rms(c.fL)**2+rms(c.fR)**2;
    notes.push(`the middle (f = 0.5): near ${(10*Math.log10(pn)).toFixed(1)} dB, far ${(10*Math.log10(pf)).toFixed(1)} dB (equal noise in both)`); ok(`in the middle the two layers are not equal within 1 dB (${(10*Math.log10(pn/pf)).toFixed(2)})`, Math.abs(10*Math.log10(pn/pf))<1); }
  /* (2) no click: the per-sample gain step at a start, a stop, a focus jump — against the ramps; CONTROL instant */
  const steps=(st, sec, f, on)=>{ const N=Math.round(RATE*sec); let worst=0, prevN=null, prevF=null; const z=new Float32Array(128);
    for(let i=0;i<N;i+=128){ LY.layersFocus(st, f(i/RATE)); LY.layersOn(st, on(i/RATE)); LY.layersOut(st, i/RATE, z, z.slice(), z.slice(), z.slice(), 0, 128);
      if(st.sleep && !st.gn) continue; const gn= st.sleep ? z : st.gn, gf= st.sleep ? z : st.gf; for(let j=0;j<128;j++){ if(prevN!=null) worst=Math.max(worst, Math.abs(gn[j]-prevN), Math.abs(gf[j]-prevF)); prevN=gn[j]; prevF=gf[j]; } } return worst; };
  { const lim=Math.max(1/(K.wake*RATE)*1.5, (1-Math.exp(-1/(K.focusTc*RATE)))*Math.PI/2*1.01), w=steps(mk(), 3, t=>t<1.2 ? 0 : 1, t=>t>0.1 && t<2.2);
    ok(`a start, a focus jump or a stop clicks: a gain step of ${w.toExponential(2)} a sample (the ramps allow ${lim.toExponential(2)})`, w<=lim);
    const c=mk(); c.dg=1; c.kf=1; const wc=steps(c, 3, t=>t<1.2 ? 0 : 1, t=>t>0.1 && t<2.2); n++;
    if(wc<=lim) d.push('CONTROL: an instant swap passed the click check — the check cannot fail'); else notes.push(`no click: the largest gain step ${w.toExponential(2)} a sample; CONTROL an instant swap steps ${wc.toFixed(2)}`); }
  /* (3) asleep */
  { const st=mk(); const a=run(st, 1, ()=>0, false); ok('asleep, the layers are not silent or still compute', a.nL.every(v=>v===0) && a.fL.every(v=>v===0) && st.frames===0); }
  /* (4) the grains: a file with a loud click at both ends — never heard; no repeating envelope over 120 s */
  { const len=RATE*12, L=noise(len, 9), R=noise(len, 10); for(let i=0;i<200;i++){ L[i]=R[i]=1; L[len-1-i]=R[len-1-i]=1; }
    const st=LY.layersNew(RATE, { near:{ gain:1 } }); LY.layersRec(st, 'near', L, R, 1); st.g=1; st.on=true; st.sleep=false; const a=run(st, 60, ()=>0); let peak=0; for(const v of a.nL) peak=Math.max(peak, Math.abs(v));
    ok(`a grain read across the file's ends (peak ${peak.toFixed(2)})`, peak<0.6); ok(`the file was refused or played no grains (${st.grains})`, st.grains>=7); notes.push(`a 12-s file with clicks at both ends: 60 s in ${st.grains} grains, peak ${peak.toFixed(2)} (the click is 1.0)`);
    ok('a recording shorter than a grain and its edges was taken', !LY.layersRec(LY.layersNew(RATE, {}), 'near', noise(RATE*5, 1), null, 1)); }
  /* (5) the events */
  { const E=RR.nature.layers.events, A=LY.layersEvents(E, 7, 0, 600), B=LY.layersEvents(E, 7, 0, 600), C=[...LY.layersEvents(E, 7, 0, 300), ...LY.layersEvents(E, 7, 300, 600)];
    ok('the events are not seeded (two calls differ)', JSON.stringify(A)===JSON.stringify(B)); ok('one window and its two halves give different events', JSON.stringify(A)===JSON.stringify(C));
    for(const [kind, P] of [['drip', E.drips], ['tick', E.tick]]){ const m=A.filter(e=>e.kind===kind).length, want=600/P.every; ok(`${m} ${kind}s in ten minutes, the recipe asks about ${want.toFixed(0)}`, Math.abs(m/want-1)<=0.35); notes.push(`${m} ${kind}s in ten minutes (about ${want.toFixed(0)} asked)`); }
    ok('the drips are not panned', A.filter(e=>e.kind==='drip').some(e=>e.pan<-0.3) && A.filter(e=>e.kind==='drip').some(e=>e.pan>0.3));
    ok('a recipe without events makes events', LY.layersEvents(null, 7, 0, 600).length===0 && LY.layersEvents({}, 7, 0, 600).length===0); }
  /* (6) the recipe */
  { ok('the rain room\'s record with its layers is refused: '+RV.checkRoom(RR, { ids:[RR.id] }), RV.checkRoom(RR, { ids:[RR.id] })===null);
    for(const k of ['near', 'far']){ const f=new URL('../apps/night/rooms/rain/'+RR.nature.layers[k].file, import.meta.url); ok(`the ${k} layer's file ${RR.nature.layers[k].file} is missing`, fs.existsSync(f)); }
    const dmg=[['layers', r=>{ r.nature.layers=5; }], ['layers.near.file', r=>{ r.nature.layers.near.file='../x.wav'; }], ['layers.far.gain', r=>{ r.nature.layers.far.gain=3; }], ['layers.far.send', r=>{ r.nature.layers.far.send=-1; }],
      ['layers.events.drips.every', r=>{ r.nature.layers.events.drips.every=0; }], ['layers.events.tick.gain', r=>{ r.nature.layers.events.tick.gain=2; }], ['layers.near.norm', r=>{ r.nature.layers.near.norm=0; }]];
    for(const [name, f]of dmg){ const r=JSON.parse(JSON.stringify(RR)); f(r); ok(`the damage ${name} is not refused`, RV.checkRoom(r, { ids:[RR.id] })!==null); }
    ok('the forest has a layers part (its sound would build new nodes)', !('layers' in FR.nature)); }
  return { cases:n, total:d.length, differences:d, notes };
}
/* RAIN-R1 — «NIGHT two rooms (app)»: the forest AND the rain are real rooms (the founder). (1) ROOM_IDS pins both, ROOMS lists their records in that order,
   each passes as a real room. (2) The rain's SCENE (rain.js, install.js and what they load) is loaded only by import() from rooms/index.js — its record,
   stand-in and small laws may be static (the start set's 0.04 MB); CONTROL: a static import of rain.js is caught. (3) THE VISIT'S START ROOM (guard.js
   startRoom, run here on made-up addresses): the address's word wins; an automated browser starts in the forest unless asked «room=random»; otherwise the
   draw — both rooms reachable; CONTROL: a draw that always gives the forest fails «both reachable». (4) The first paint: night.css shows the rain's two
   stills under html[data-room="room.rain"] exactly as its record names them. (5) Begin waits for the start room with an upper limit and falls back to
   the first room. (6) The players' build keeps the rain whole (RELEASE-1: its music's recordings too); its media are stage 2 «on demand», its code and stills
   not; CONTROL: a demand pattern catching a still is caught. (7) THE DOT'S WINDOW (pure/windows.js flyWindow): on the house opposite, inside the view
   of every screen shape 9 : 19.5 … 2.4 : 1 by the lens law, dark in the first look; CONTROL: a pick that ignores the shared view (the house opposite's
   nearest dark window) is outside a phone upright's view. (8) The start drops (pure/startdrops.js): seeded, inside the screen's band, each holding still
   and slipping (stick-slip); CONTROL: a law that never holds fails. (9) The rain's tint is readable, every look token defined; CONTROL a dark tint.
   (10) The rain's texts (name, cards, coaching) in both languages, the cards and lines following the room; CONTROL a made-up text is missing. */
async function nightTwoRooms(){
  const d=[], notes=[]; let n=0; const ok=(what, c)=>{ n++; if(!c) d.push(what); }, fs=await import('node:fs'), rd=f=>readFile(new URL('../'+f, import.meta.url), 'utf8');
  const RV=await import(new URL('../apps/night/pure/room.js', import.meta.url).href), RR=(await import(new URL('../apps/night/rooms/rain/pure/room.js', import.meta.url).href)).RAIN_ROOM;
  const RI=await import(new URL('../apps/night/rooms/index.js', import.meta.url).href), allModes=JSON.parse(await rd('core/data/index.json')).modes;
  /* (1) */
  ok('the pinned ids are not the forest and the rain: '+RV.ROOM_IDS.join(','), RV.ROOM_IDS.join(',')==='room.forest,room.rain');
  ok('ROOMS do not list the pinned rooms in order: '+RI.ROOMS.map(R=>R.record.id).join(','), RI.ROOMS.map(R=>R.record.id).join(',')===RV.ROOM_IDS.join(','));
  for(const R of RI.ROOMS){ const why=RV.checkRoom(R.record, { modes:allModes }); ok(`${R.record.id} is refused as a real room: ${why}`, why===null); }
  ok('the rain entry lacks a door (ready, load, prefetch, has, heard)', ['ready','load','prefetch','has','heard'].every(k=>typeof (RI.roomById('room.rain')||{})[k]==='function'));
  /* (2) */
  { const strip=t=>t.replace(/\/\*[\s\S]*?\*\//g, ' ').replace(/^\s*\/\/[^\n]*$/gm, ' '), SCENE=/\/rain\/(rain|install|lofi|rain-glass|rain-city|sampled)\.js/, users=[];
    const scan=t=>{ const c=strip(t); let st=false, dy=false; for(const m of c.matchAll(/(?:\bfrom|\bimport)\s*['"]([^'"\n]+)['"]/g)) if(SCENE.test(m[1])) st=true; for(const m of c.matchAll(/\bimport\s*\(\s*['"]([^'"\n]+)['"]\s*\)/g)) if(SCENE.test(m[1])) dy=true; return st ? 'static' : dy ? 'dynamic' : null; };
    const walk=dir=>{ for(const e of fs.readdirSync(dir, { withFileTypes:true })){ const f=new URL(e.name+(e.isDirectory() ? '/' : ''), dir); if(e.isDirectory()){ if(!/\/(vendor|rooms\/rain)\/$/.test(f.pathname)) walk(f); }
      else if(e.name.endsWith('.js')){ const k=scan(fs.readFileSync(f, 'utf8')); if(k) users.push([f.pathname.replace(/^.*\/(core|apps)\//, '$1/'), k]); } } };
    walk(new URL('../core/', import.meta.url)); walk(new URL('../apps/night/', import.meta.url)); walk(new URL('../apps/full/', import.meta.url));
    ok('the rain\'s scene is imported by '+JSON.stringify(users)+' (only rooms/index.js, by import())', users.length>=1 && users.every(u=>u[0]==='apps/night/rooms/index.js' && u[1]==='dynamic'));
    ok('CONTROL: a static import of rain.js is not seen — the check cannot fail', scan("import { buildRain } from './rain/rain.js';")==='static'); }
  /* (3) */
  { const G=await rd('apps/night/guard.js'), fn=(/function startRoom\(\)\{[\s\S]*?\n    return r<0\.5 \? ROOMS\.forest : ROOMS\.rain; \}/.exec(G)||[])[0], rooms=(/var ROOMS=(\{[^}]*\});/.exec(G)||[])[1];
    ok('guard.js has no startRoom or no room list', !!fn && !!rooms);
    if(fn && rooms){ const make=src=>(q, wd, rnd)=>{ const M={ random:()=>rnd }; return new Function('q', 'navigator', 'Math', 'var ROOMS='+rooms+'; '+src+' return startRoom();')(q, { webdriver:wd }, M); }, SR=make(fn);
      ok('guard.js names other rooms than the pinned ones: '+rooms, JSON.stringify(Object.values(new Function('return '+rooms)()))===JSON.stringify(RV.ROOM_IDS));
      const cases=[['?room=rain', true, 0.1, 'room.rain'], ['?room=forest', false, 0.9, 'room.forest'], ['?probe', true, 0.9, 'room.forest'], ['', true, 0.9, 'room.forest'], ['?probe&room=random&rnd=0.8', true, 0.1, 'room.rain'], ['?probe&room=random&rnd=0.2', true, 0.9, 'room.forest'], ['?room=cave', false, 0.2, 'room.forest']];
      const bad=cases.filter(([q, wd, r, w])=>SR(q, wd, r)!==w).map(([q, wd, r, w])=>`${q||'(none)'} webdriver ${wd} draw ${r} → ${SR(q, wd, r)} (${w} wanted)`); ok('the start room: '+bad.join('; '), !bad.length);
      const reach=f=>new Set([0.05, 0.3, 0.49, 0.5, 0.7, 0.95].map(r=>f('', false, r)));
      ok('a player\'s visit does not reach both rooms: '+[...reach(SR)].join(','), reach(SR).size===2);
      ok('CONTROL: a draw that always gives the forest passes «both reachable»', reach(make(fn.replace("return r<0.5 ? ROOMS.forest : ROOMS.rain;", "return ROOMS.forest;"))).size===1);
      notes.push('the start room: the address\'s word, the forest for an automated browser, else the draw (both reachable)'); } }
  /* (4) */
  { const css=(await rd('apps/night/night.css')).replace(/\/\*[\s\S]*?\*\//g, '');
    ok('night.css lacks the rain\'s Standard still as its record names it', css.includes(`html[data-room="room.rain"] .night-still{ background-image:linear-gradient(transparent, transparent), url(rooms/rain/${RR.still.reduced}); }`));
    ok('night.css lacks the rain\'s Detailed still as its record names it', css.includes(`html[data-room="room.rain"][data-still="full"] .night-still{ background-image:linear-gradient(transparent, transparent), url(rooms/rain/${RR.still.full}); }`));
    for(const lv of ['full', 'reduced']){ const f=new URL('../apps/night/rooms/rain/'+RR.still[lv], import.meta.url); ok(`the rain's ${lv} still is missing or over 100 KB`, fs.existsSync(f) && fs.statSync(f).size<=100*1024); } }
  /* (5) */
  { const M=(await rd('apps/night/main.js')).replace(/\/\*[\s\S]*?\*\//g, ' '), lim=+((/export const START_ROOM_MS=(\d+);/.exec(M)||[])[1]);
    ok(`Begin's wait for the start room has no upper limit (${lim})`, lim>0 && lim<=60000 && /setTimeout\(\(\)=>r\('late'\), START_ROOM_MS\)/.test(M));
    ok('a start room that fails or is late does not fall back to the first room', /if\(how==='failed' \|\| how==='late'\)\{[^\n]*\n\s*await roomSwitch\(ROOMS\[0\]\.record\.id, \{ fast:true \}\); stillRoomSet\(ROOMS\[0\]\.record\.id\); \}/.test(M));
    ok('Begin works before the start room is settled', /startRoomReady\(\)\.catch\(\(\)=>'failed'\)\.then\(how=>\{ startRoomHow=how; if\(window\.__nightBoot\) window\.__nightBoot\.ready\(\); \}\);/.test(M)); }
  /* (6) */
  { const B=await rd('tools/build.mjs'), PC=await import(new URL('./precache.mjs', import.meta.url).href);
    ok('the players\' build does not keep the rain whole (RELEASE-1: its music recordings removed, or the rain)', !/rmSync\(path\.join\(OUT,'apps\/night\/rooms\/rain/.test(B) && /a players' build lacks the rain room's/.test(B) && /a players' build lacks the rain music's recordings/.test(B));
    ok('the build does not write the on-demand stage', /writePrecache\(OUT, precachePaths\(OUT, seen, inApp\(NIGHT_SKIP\), inApp\(NIGHT_INCLUDE\)\), inApp\(NIGHT_LATER\), inApp\(NIGHT_DEMAND\)\)/.test(B));   // SPACE-5: the lists moved to the app's own folder
    const R='apps/night/rooms/rain/', judge=pats=>{ const dem=p=>pats.some(r=>r.test(p)); const bad=[];
      for(const p of [R+'city/reduced/late.webp', R+'city/windows.json', R+'sound/pane.mp3', R+'timbres/e-piano.json', R+'samples/samples.json', R+'samples/bass-A1.mp3']) if(!dem(p)) bad.push(p+' is not on demand');
      for(const p of [R+'rain.js', R+'pure/room.js', R+'still/still-reduced.webp', R+'still/still-full.webp', 'apps/night/rooms/forest/still/still-reduced.webp', 'apps/night/rooms/forest/tex/floor-1024.png']) if(dem(p)) bad.push(p+' is on demand (a start file)');
      return bad; };
    { const b=judge(PC.NIGHT_DEMAND); ok('the on-demand stage: '+b.join('; '), !b.length); }
    ok('CONTROL: a demand pattern catching a still passed', judge([...PC.NIGHT_DEMAND, /\/still\//]).length>0);
    ok('the rain\'s city and timbres are not listed (their addresses are made at run time)', PC.NIGHT_INCLUDE.some(r=>r.test(R+'city/full/lit.webp')) && PC.NIGHT_INCLUDE.some(r=>r.test(R+'timbres/nylon.json')));
    const sw=await rd('apps/night/sw.js'); ok('the worker tops up or installs the on-demand files, or does not keep them when fetched', sw.includes('fill(FILES.filter(f=>f[4]!==2), { strict:false })') && sw.includes('if(f[4]!==2) return fetch(q);') && /c\.put\(url, new Response\(body/.test(sw)); }
  /* (7) */
  { const W=await import(new URL('../apps/night/rooms/rain/pure/windows.js', import.meta.url).href), WIN=JSON.parse(await rd('apps/night/rooms/rain/city/windows.json'));
    const first=RV.roomLook(RR, Object.keys(RR.moods)[0]), dark=i=>WIN[i].amb>=first.lit, k=W.flyWindow(WIN, RR.view, dark), w=WIN[k];
    const shown=(w, a)=>{ const th=Math.tan(RV.roomFov(RR.view, a, 1)*Math.PI/360), tw=th*a; return Math.abs(w.x)+w.hw<tw && Math.abs(w.y)+w.hh<th; };
    const shapes=[]; for(let a=9/19.5;a<=2.4+1e-9;a+=0.01) shapes.push(a);
    ok('the dot\'s window: none', k>=0);
    if(k>=0){ ok(`the dot's window is not on the house opposite (${w.side})`, w.side==='opp'); ok('the dot\'s window is lit at the start', dark(k));
      const out=shapes.filter(a=>!shown(w, a)); ok(`the dot's window is not seen on ${out.length} screen shapes (first ${out[0] && out[0].toFixed(2)})`, !out.length);
      notes.push(`the dot's window: #${w.id}, house opposite, floor ${w.floor}, at (${w.x.toFixed(3)}, ${w.y.toFixed(3)}) — seen from 9 : 19.5 to 2.4 : 1`); }
    { let best=-1; WIN.forEach((q, i)=>{ if(q.side==='opp' && dark(i) && (best<0 || q.dist<WIN[best].dist)) best=i; });   // CONTROL: the house opposite's nearest dark window, the shared view ignored
      ok('CONTROL: a pick that ignores the shared view is seen on a phone upright — the check cannot fail', best>=0 && !shown(WIN[best], 9/19.5)); notes.push(`CONTROL a pick ignoring the shared view (#${best>=0 ? WIN[best].id : '—'}) is outside a phone upright's view`); } }
  /* (8) */
  { const SD=await import(new URL('../apps/night/pure/startdrops.js', import.meta.url).href), A=SD.startDrops(), B=SD.startDrops(), C=SD.START_DROPS;
    ok('the start drops differ between two calls', JSON.stringify(A)===JSON.stringify(B)); ok(`the start drops are ${A.length}, not ${C.n}`, A.length===C.n);
    const judgeDrops=at=>{ let holds=0, slips=0, out=0; for(const dr of A){ let prev=null; for(let t=0;t<30;t+=0.05){ const q=at(dr, t); if(q.y<-C.over-1e-9 || q.y>1+C.over+1e-9 || q.x<0 || q.x>1) out++; if(prev){ const dy=q.y-prev.y; if(Math.abs(dy)<1e-12) holds++; else if(dy>0) slips++; } prev=q; } } return { holds, slips, out }; };
    { const J=judgeDrops(SD.startDropAt); ok(`the drops leave the band ${J.out} time(s)`, !J.out); ok(`the drops do not hold and slip (${J.holds} holds, ${J.slips} slips)`, J.holds>J.slips && J.slips>0); }
    { const J=judgeDrops((dr, t)=>({ x:dr.x, y:((dr.y0+t*0.05)%1.16)-0.08 })); ok('CONTROL: drops that never hold passed «hold and slip»', !(J.holds>J.slips && J.slips>0)); } }
  /* (9) */
  { const css=(await rd('apps/night/night.css')).replace(/\/\*[\s\S]*?\*\//g, ''), tok=name=>{ const m=css.match(new RegExp('(?<![\\w-])--cv-'+name+'\\s*:\\s*(#[0-9a-fA-F]{6})\\b')); return m ? m[1].toLowerCase() : null; };
    const light=v=>!!v && RV.contrastOf(v, RV.TINT_INK)>=RV.TINT_CONTRAST && RV.contrastOf(v, RV.TINT_BASE)>=RV.TINT_CONTRAST, t=tok(RR.tint);
    ok(`the rain's tint ${t} is missing or too dark for the interface`, light(t));
    const miss=[...new Set(Object.values(RR.looks).flatMap(L=>Object.values(L.tokens)))].filter(x=>!tok(x)); ok('tokens the looks name are not defined in night.css: '+miss.join(', '), !miss.length);
    ok('CONTROL: a dark tint passed — the check cannot fail', !light('#3a4a6a')); }
  /* (10) the rain's texts: its name, its cards (near: wipe the mist; far: light the windows; the other hand) and coaching lines, in English and Russian */
  { const tx=await rd('apps/night/texts.js'), cards=await rd('apps/night/cards.js'), coach=await rd('apps/night/coach.js');
    const keys=['night.card.rainNear.t', 'night.card.rainNear.b', 'night.card.rainFar.t', 'night.card.rainFar.b', 'night.card.rainFx.t', 'night.card.rainFx.b', 'night.rain.coach.depth', 'night.rain.fxHint'];
    const missing=list=>list.filter(k=>tx.split(`'${k}':`).length-1!==2);
    ok('the rain texts are not in both languages: '+missing(keys).join(', '), !missing(keys).length);
    ok('CONTROL: a made-up text passed', missing([...keys, 'night.card.rainNone.t']).length===1);
    ok('the rain name is not in English and Russian', RR.name.en==='Rain' && RR.name.ru==='Дождь');
    ok('the cards do not follow the room (the rain list)', /RAIN_CARDS=\['play','rainNear','rainFar','rainFx','music'\]/.test(cards) && /sceneRoom\(\)==='room\.rain' \? RAIN_CARDS : BASE/.test(cards));
    ok('the coaching lines do not follow the room', /TEXT_RAIN=\{ depth:'night\.rain\.coach\.depth', fx:'night\.rain\.fxHint' \}/.test(coach)); }
  return { cases:n, total:d.length, differences:d, notes };
}
/* DESIGN-1 part D — «NIGHT start still (app)»: (1) THE FILES — every real room names a still per level, each a WebP in its folder of at most 100 KB
   (STILL_BUDGET); (2) THE FIRST PAINT — night.css shows the first room's two stills (the default and html[data-still="full"]) exactly as its record names
   them, and guard.js sets data-still to one of the levels from the stored picture level; (3) THE LAW (pure/still.js) — before the start ends: the still;
   with the room's picture: no reveal before the room is ready AND its fade-in (= the host's SCENE_FADE.in) is over, «wait» while it is not ready (a late
   room keeps the still), then the reveal over revealMs; reduced motion or another background: a plain fade; the old way (none): gone at the start's end;
   the look covers everything at 0 and nothing at 1, clearing monotonically; the dot starts at the emblem, ends in the picture, faded. CONTROLS: a law that
   reveals as soon as the room is ready (no fade-in wait), a file over the budget and a CSS default one character off must each be caught. */
const STILL_BUDGET=100*1024;
async function nightStartStill(){
  const d=[], notes=[]; let n=0; const miss=s=>d.push(s), fs=await import('node:fs');
  const RV=await import(new URL('../apps/night/pure/room.js', import.meta.url).href), SL=await import(new URL('../apps/night/pure/still.js', import.meta.url).href);
  const RI=await import(new URL('../apps/night/rooms/index.js', import.meta.url).href);
  const rooms=RV.ROOM_IDS.map(id=>RI.roomById(id)); if(rooms.some(r=>!r)) return { cases:1, total:1, differences:['a pinned room is not in the registry'], notes };
  const sizeOf=f=>{ try{ const b=fs.readFileSync(f); return { n:b.length, webp:b.slice(0,4).toString()==='RIFF' && b.slice(8,12).toString()==='WEBP' }; }catch(e){ return null; } };
  const files=(sz)=>{ const bad=[];
    for(const R of rooms) for(const lv of RV.ROOM_LEVELS){ const rel=SL.stillFile(R.record, lv); if(!rel){ bad.push(`${R.record.id}: no still for «${lv}»`); continue; }
      const f=new URL(rel, R.base), s=sz ? sz(f) : sizeOf(f); if(!s){ bad.push(`${R.record.id} ${lv}: ${rel} is missing`); continue; }
      if(!s.webp) bad.push(`${R.record.id} ${lv}: ${rel} is not a WebP`); if(s.n>STILL_BUDGET) bad.push(`${R.record.id} ${lv}: ${rel} is ${s.n} bytes (at most ${STILL_BUDGET})`);
      if(!sz) notes.push(`${R.record.id} ${lv}: ${rel}, ${(s.n/1024).toFixed(1)} KB`); }
    return bad; };
  n+=rooms.length*RV.ROOM_LEVELS.length; for(const b of files()) miss(b);
  /* the first paint */
  const css=(await readFile(new URL('../apps/night/night.css', import.meta.url),'utf8')).replace(/\/\*[\s\S]*?\*\//g,''), guard=await readFile(new URL('../apps/night/guard.js', import.meta.url),'utf8');
  const first=rooms[0], folder=new URL(first.base).pathname.replace(/^.*\/apps\/night\//, '');
  const paint=c=>{ const bad=[], def=(c.match(/\.night-still\{[^}]*url\(([^)]+)\)/)||[])[1], full=(c.match(/html\[data-still="full"\]\s*\.night-still\{[^}]*url\(([^)]+)\)/)||[])[1];
    if(def!==folder+first.record.still.reduced) bad.push(`night.css's default still is «${def}», the first room's reduced one is «${folder+first.record.still.reduced}»`);
    if(full!==folder+first.record.still.full) bad.push(`night.css's still at Detailed is «${full}», the first room's full one is «${folder+first.record.still.full}»`);
    return bad; };
  n+=3; for(const b of paint(css)) miss(b);
  if(!/setAttribute\('data-still', localStorage\.getItem\('handsong\.sceneLevel'\)==='full' \? 'full' : 'reduced'\)/.test(guard) || !RV.ROOM_LEVELS.every(l=>guard.includes(`'${l}'`))) miss('guard.js does not set data-still to a level from the stored picture level');
  /* the law */
  const host=await readFile(new URL('../apps/night/scene/host.js', import.meta.url),'utf8'), fadeIn=+((host.match(/SCENE_FADE=Object\.freeze\(\{\s*out:\s*\d+,\s*in:\s*(\d+)/)||[])[1]);
  n++; if(SL.STILL.sceneInMs!==fadeIn) miss(`the still waits ${SL.STILL.sceneInMs} ms for the room's fade-in, the host fades in over ${fadeIn} ms`);
  const law=phase=>{ const bad=[], E=1000;
    if(phase({ ended:null, readyAt:null, room:true }, 5e3).phase!=='start') bad.push('before the start ends it is not the start');
    for(const ready of [null, 400, 3000, 9000]) for(let t=E;t<E+16e3;t+=50){ const P=phase({ ended:E, readyAt:ready, room:true }, t);
      if(ready==null || t<ready+SL.STILL.sceneInMs){ if(P.phase!=='wait'){ bad.push(`room ready at ${ready}: «${P.phase}» at ${t} — the still went before the room was drawn and faded in`); break; } } }
    { const P=phase({ ended:E, readyAt:200, room:true }, E+SL.STILL.revealMs/2); if(P.phase!=='reveal' || Math.abs(P.p-0.5)>1e-9) bad.push('a room ready long before: the reveal does not start at the start\'s end ('+JSON.stringify(P)+')'); }
    { const P=phase({ ended:E, readyAt:200, room:true, plain:true }, E+SL.STILL.fadeMs/2); if(P.phase!=='reveal' || Math.abs(P.p-0.5)>1e-9) bad.push('reduced motion: not a plain fade over fadeMs'); }
    { const P=phase({ ended:E, readyAt:null, room:false }, E+SL.STILL.fadeMs+1); if(P.phase!=='done') bad.push('another background: not gone after the plain fade'); }
    { const P=phase({ ended:E, readyAt:null, room:true, none:true }, E); if(P.phase!=='done') bad.push('the old way (none) keeps the still'); }
    return bad; };
  n+=6; for(const b of law(SL.stillPhase)) miss(b);
  { n+=4; const L0=SL.stillLook(0, false), L1=SL.stillLook(1, false); let prev=-Infinity, mono=true; for(let p=0;p<=1;p+=0.01){ const c=SL.stillLook(p, false).clear; if(c<prev-1e-12) mono=false; prev=c; }
    if(!(L0.clear<=0 && L0.opacity===1)) miss('at the reveal\'s start the still does not cover everything: '+JSON.stringify(L0));
    if(!(L1.clear-SL.STILL.soft>=1 && L1.mist<1e-9)) miss('at the reveal\'s end something of the still is left: '+JSON.stringify(L1));
    if(!mono) miss('the clearing goes back');
    const P=SL.stillLook(0.5, true); if(P.clear>0 || Math.abs(P.opacity-0.5)>1e-9) miss('reduced motion: not a plain opacity fade'); }
  { n+=2; const a=SL.stillDot(0, 75, 40, 1280, 800), b=SL.stillDot(1, 75, 40, 1280, 800);
    if(Math.abs(a.x-75)>1e-9 || Math.abs(a.y-40)>1e-9 || a.a!==1) miss('the dot does not start at the emblem: '+JSON.stringify(a));
    if(Math.abs(b.x-SL.STILL.dotTo[0]*1280)>1e-9 || Math.abs(b.y-SL.STILL.dotTo[1]*800)>1e-9 || b.a!==0) miss('the dot does not end in the picture, faded: '+JSON.stringify(b));
    /* NIGHT-13: the flight to a firefly — from the emblem's place, radius and held glow to the firefly's place and size, faded there, inside the reveal */
    n+=3; const A={ x:75, y:40, r:5 }, B={ x:700, y:380, r:1.2 }, f0=SL.dotFlight(0, A, B, 800), f1=SL.dotFlight(1, A, B, 800);
    if(f0.x!==75 || f0.y!==40 || f0.r!==5 || f0.glow!==SL.DOT.glowHeld || f0.halo!==SL.DOT.haloHeld) miss('the flight does not start at the emblem in its held look: '+JSON.stringify(f0));
    if(f1.x!==700 || f1.y!==380 || Math.abs(f1.r-1.2)>1e-12 || f1.a!==0 || Math.abs(f1.glow-SL.DOT.glowEnd)>1e-12) miss('the flight does not end on the firefly, at its size, faded: '+JSON.stringify(f1));
    /* NIGHT-13b: the flare 0.6–0.8 s, several times brighter (≥ 3×) with a large halo (≥ 4×), back to the held glow; the flight 3–4 s; visible until the landing */
    n+=6; const D=SL.DOT; if(!(D.flareMs>=600 && D.flareMs<=800)) miss(`the flare takes ${D.flareMs} ms (0.6–0.8 s wanted)`);
    if(!(D.flyMs>=3000 && D.flyMs<=4000)) miss(`the flight takes ${D.flyMs} ms (3–4 s wanted)`);
    { let pk=0, ph=0; for(let t=0;t<=D.flareMs;t+=10){ const F=SL.dotFlare(t); pk=Math.max(pk, F.glow); ph=Math.max(ph, F.halo); } const e=SL.dotFlare(D.flareMs), z=SL.dotFlare(0);
      if(!(pk>=3 && ph>=4)) miss(`the flare peaks at ${pk.toFixed(2)}× bright, a ${ph.toFixed(2)}× halo (≥ 3× and ≥ 4× wanted)`);
      if(Math.abs(e.glow-D.glowHeld)>1e-9 || Math.abs(z.glow-D.glowHeld)>1e-9) miss('the flare does not start and end at the held glow'); }
    { let low=Infinity; for(let q=0;q<D.landFrom;q+=0.01) low=Math.min(low, SL.dotFlight(q, A, B, 800).a); if(low<1) miss(`the dot fades before its landing (${low} at q < ${D.landFrom})`); }
    /* the gate: a full-screen request in flight waits; quiet for quietMs after the last change goes; never longer than gateMaxMs; one frame after the tap at least */
    { const judge=G=>[G({ tapAt:0, now:300, lastChange:null, asking:true })===false, G({ tapAt:0, now:500, lastChange:400, asking:false })===false, G({ tapAt:0, now:400+D.quietMs, lastChange:400, asking:false })===true,
        G({ tapAt:0, now:D.gateMaxMs, lastChange:D.gateMaxMs-10, asking:true })===true, G({ tapAt:0, now:D.quietMs, lastChange:null, asking:false })===true, G({ tapAt:0, now:16, lastChange:null, asking:false })===false];
      const ok=judge(SL.dotGate); if(ok.some(x=>!x)) miss('the gate: '+JSON.stringify(ok));
      if(!judge(()=>true).some(x=>!x)) miss('CONTROL: a gate that never waits passed the gate checks'); else notes.push('CONTROL: a gate that never waits (a full screen in flight, a resize) is caught'); } }
  /* NIGHT-13: THE GEOMETRY — the still as placed (stillFit) shows every world direction where the live camera shows it, on every screen shape (portrait and
     landscape phones, laptops, full screens, a screen just under 4 : 5, the widest it covers); the corner silhouettes' 2D law = the 3D placement's projection;
     the files' own aspect = the record's; night.css's first paint = the law (the heights, the two screen limits, the vignette veil). CONTROL: DESIGN-1's fit
     (a 55° 1.6 : 1 frame covering at 42 %) misplaces them by more than 2 % on a 1920 × 1080 screen. */
  const R0=first.record, ST=R0.still, RVf=RV.roomFov, T=SL.stillTan, SIL=await import(new URL('../apps/night/rooms/forest/pure/sil.js', import.meta.url).href);
  const SCREENS=[[1280,800],[1536,730],[1920,1080],[390,844],[844,390],[873,393],[2400,1080],[800,800],[1000,1260],[1600,1000]];
  const miss1=(bw, bh, F)=>{ const fov=RVf(R0.view, bw, bh), Tl=T(fov), Ts=T(ST.fov), Hs=1000, Ws=Hs*ST.aspect; let worst=0;
    for(const tx of [-0.9,-0.4,0,0.3,0.85]) for(const ty of [-0.8,-0.2,0,0.5,0.9]){ const ax=tx*Tl*bw/bh, ay=ty*Tl;   // a direction inside the live view (tan units)
      const X=bw/2+ax*(bh/2)/Tl, Y=bh/2-ay*(bh/2)/Tl, u=Ws/2+ax*(Hs/2)/Ts, v=Hs/2-ay*(Hs/2)/Ts, X2=F.x+u*F.w/Ws, Y2=F.y+v*F.h/Hs; worst=Math.max(worst, Math.hypot(X-X2, Y-Y2)/bh); }
    return worst; };
  for(const [bw,bh] of SCREENS){ n++; const F=SL.stillFit(ST, RVf(R0.view, bw, bh), bw, bh, bw, bh), m=miss1(bw, bh, F);
    if(F.cover || m>1e-9) miss(`${bw}×${bh}: the still is off the live picture by ${(m*100).toExponential(2)} % of the height${F.cover ? ' (scaled to cover)' : ''}`); }
  { const w=SL.stillWidest(ST, R0.view.fov); n++; notes.push(`the still covers every screen up to ${w.toFixed(4)} : 1 exactly (${SCREENS.length} shapes checked to 1e-9)`); if(w<2.4) miss(`the still covers screens only up to ${w.toFixed(3)} : 1 (2.4 wanted)`); }
  { n++; const bw=1920, bh=1080, s=Math.max(bw/1280, bh/800), W0=1280*s, H0=800*s, h=H0*T(ST.fov)/T(R0.view.fov), w=h*ST.aspect, F={ w, h, x:(bw-W0)*0.5+W0/2-w/2, y:(bh-H0)*0.42+H0/2-h/2 }, m=miss1(bw, bh, F);
    if(m<0.02) miss(`CONTROL: DESIGN-1's fit is off by only ${(m*100).toFixed(2)} % at 1920 × 1080 — the geometry check cannot fail`); else notes.push(`CONTROL: DESIGN-1's fit is off by ${(m*100).toFixed(1)} % of the height at 1920 × 1080`); }
  /* the silhouettes: a pinhole camera of the live lens at the rest pose sees each plane (parallel to the picture at depth d, h of the view's height) where silScreen draws it */
  for(const [bw,bh] of [[1280,800],[390,844]]){ const fov=RVf(R0.view, bw, bh), f=(bh/2)/T(fov);
    for(const o of ST.over.sil){ n++; const P=SIL.silScreen(o, bw, bh, bw/bh), k=bw/bh<SIL.SIL_TALL ? SIL.SIL_TALL : 1, hw=2*o.d*T(fov)*o.h*k, wx=o.nx*T(fov)*bw/bh*o.d, wy=o.ny*T(fov)*o.d, X=bw/2+wx*f/o.d, Y=bh/2-wy*f/o.d;
      if(Math.abs(P.h-hw*f/o.d)>1e-9 || Math.abs(P.x-X)>1e-9 || Math.abs(P.y-Y)>1e-9 || Math.abs(P.w-P.h*o.gw)>1e-9) miss(`${bw}×${bh}: the ${o.kind} silhouette's 2D place differs from its projection (${JSON.stringify(P)})`); } }
  /* the files' own size (WebP: VP8 / VP8L / VP8X) */
  const dims=f=>{ try{ const b=fs.readFileSync(f), t=b.slice(12,16).toString();
    if(t==='VP8X') return [1+b.readUIntLE(24,3), 1+b.readUIntLE(27,3)]; if(t==='VP8 ') return [b.readUInt16LE(26)&0x3fff, b.readUInt16LE(28)&0x3fff];
    if(t==='VP8L'){ const v=b.readUInt32LE(21); return [1+(v&0x3fff), 1+((v>>14)&0x3fff)]; } }catch(e){} return null; };
  for(const lv of RV.ROOM_LEVELS){ n++; const D=dims(new URL(ST[lv], first.base)); if(!D || Math.abs(D[0]/D[1]-ST.aspect)/ST.aspect>2e-3) miss(`the ${lv} still is ${D ? D.join('×') : 'unreadable'}: its aspect is not the record's ${ST.aspect}`); else notes.push(`${lv} still ${D.join('×')}`); }
  { n++; const D=dims(new URL(ST.over.sprites, first.base)), need=Object.values(ST.over.rects).reduce((m,q)=>[Math.max(m[0], q[0]+q[2]), Math.max(m[1], q[1]+q[3])], [0,0]);
    if(!D || D[0]<need[0] || D[1]<need[1]) miss(`the silhouettes' shapes are ${D ? D.join('×') : 'unreadable'}, the rects need ${need.join('×')}`); }
  /* night.css's first paint */
  { const rule=(css.match(/\.night-still\{[^}]*\}/)||[''])[0], pct=(rule.match(/background-size:100% 100%, auto ([\d.]+)%/)||[])[1], tall=(css.match(/@media not all and \(min-aspect-ratio: 4\/5\)\{ \.night-still\{ background-size:100% 100%, auto ([\d.]+)%; \} \}/)||[])[1];
    const wide=(css.match(/@media \(min-aspect-ratio: (\d+)\/(\d+)\)\{ \.night-still\{ background-size:100% 100%, 100% auto; \} \}/)||[]), want=100*T(ST.fov)/T(R0.view.fov), wantT=100*T(ST.fov)/T(R0.view.tallFov);
    n+=4; if(!(Math.abs(+pct-want)<1e-3)) miss(`night.css shows the still at ${pct} % of the height, the law ${want.toFixed(4)} %`);
    if(!(Math.abs(+tall-wantT)<1e-3)) miss(`night.css's tall screens: ${tall} %, the law ${wantT.toFixed(4)} %`);
    if(!(wide.length===3 && Math.abs(wide[1]/wide[2]-SL.stillWidest(ST, R0.view.fov))<1e-3)) miss(`night.css fills the width from ${wide[1]}/${wide[2]}, the still covers up to ${SL.stillWidest(ST, R0.view.fov).toFixed(4)}`);
    if(!/^\.night-still\{ position:fixed; left:0; top:0; width:100vw; height:100vh;/.test(rule)) miss('the box of the still is not that of the live canvas (100vw × 100vh at 0, 0)');
    const veil=(css.match(/--night-still-veil:radial-gradient\(([\d.]+)% ([\d.]+)% at ([\d.]+)% ([\d.]+)%, ([^;]+)\);/)||[]), V=ST.over.vignette; n+=2;
    if(veil.length!==6 || [V.rx, V.ry, V.cx, V.cy].some((v,i)=>Math.abs(+veil[i+1]-100*v)>1e-6)) miss('the vignette veil of night.css is not the ellipse of the paint pass');
    else { let worst=0; const sm=x=>{ x=Math.max(0, Math.min(1, (x-V.from)/(1-V.from))); return x*x*(3-2*x); }, st=[...veil[5].matchAll(/rgba\(0,0,0,([\d.]+)\) ([\d.]+)%/g)].map(m=>[+m[2]/100, +m[1]]);
      for(let e=0;e<=1.0000001;e+=0.005){ let a=st[st.length-1][1]; for(let i=1;i<st.length;i++) if(e<=st[i][0]){ const [e0,a0]=st[i-1], [e1,a1]=st[i]; a=a0+(a1-a0)*(e-e0)/((e1-e0)||1); break; } worst=Math.max(worst, Math.abs(a-V.k*sm(e))); }
      notes.push(`the vignette veil: at most ${worst.toFixed(4)} off the paint pass's law (k ${V.k})`); if(worst>0.003) miss(`the vignette veil of night.css is ${worst.toFixed(4)} off the law`); } }
  /* the CONTROLS */
  { n++; const eager=(s, now)=> s.ended!=null && s.room && s.readyAt!=null && now>=Math.max(s.ended, s.readyAt) ? { phase:'reveal', p:0, t0:Math.max(s.ended, s.readyAt) } : SL.stillPhase(s, now);
    if(!law(eager).length) miss('CONTROL: a law revealing as soon as the room is ready passed — the fade-in wait cannot fail'); else notes.push('CONTROL: a law revealing without the fade-in wait is caught'); }
  { n++; const b=files(()=>({ n:STILL_BUDGET+1, webp:true })); if(!b.some(x=>/at most/.test(x))) miss('CONTROL: a file over the budget was not caught'); else notes.push('CONTROL: a file over the budget is caught'); }
  { n++; const b=paint(css.replace('still-reduced.webp', 'still-reduced.webq')); if(!b.length) miss('CONTROL: a CSS default one character off was not caught'); else notes.push('CONTROL: a CSS default one character off is caught'); }
  return { cases:n, total:d.length, differences:d, notes };
}
async function nightFsIcons(){
  const d=[], notes=[]; let n=0; const miss=s=>d.push(s), I=await import(new URL('../apps/night/pure/fsicons.js', import.meta.url).href).catch(e=>({ err:e }));
  if(I.err){ return { cases:1, total:1, differences:['apps/night/pure/fsicons.js does not load in node: '+I.err.message], notes }; }
  const pieces=p=>p.split('Z').map(x=>x.trim()).filter(Boolean).map(sp=>{ const pts=[]; let x=0, y=0; for(const m of sp.matchAll(/([MHV])\s*([\d.]+)(?:\s+([\d.]+))?/g)){ if(m[1]==='M'){ x=+m[2]; y=+m[3]; } else if(m[1]==='H') x=+m[2]; else y=+m[2]; pts.push([x,y]); } return pts; });
  const key=a=>a.map(([x,y])=>x.toFixed(3)+','+y.toFixed(3)).sort().join(' ');
  const mirror=(P, f)=>key(P.flat())===key(P.flat().map(f));
  const judge=(path, out)=>{ const P=pieces(path); n+=5; const bad=[];
    if(P.length!==4) bad.push(P.length+' pieces');
    if(P.some(q=>q.length!==6 || q.some((p,i)=>{ const r=q[(i+1)%q.length]; return p[0]!==r[0] && p[1]!==r[1]; }))) bad.push('a piece is not a six-corner axis-aligned outline');
    if(!mirror(P, ([x,y])=>[24-x,y])) bad.push('not mirrored left ↔ right'); if(!mirror(P, ([x,y])=>[x,24-y])) bad.push('not mirrored top ↔ bottom');
    const box=q=>[Math.min(...q.map(p=>p[0])), Math.min(...q.map(p=>p[1])), Math.max(...q.map(p=>p[0])), Math.max(...q.map(p=>p[1]))], B=P.map(box);
    const quads=new Set(B.map(b=>((b[0]+b[2])/2<12 ? 'l' : 'r')+((b[1]+b[3])/2<12 ? 't' : 'b'))); if(quads.size!==4) bad.push('not one piece per quarter');
    let gap=Infinity; for(let i=0;i<B.length;i++) for(let j=i+1;j<B.length;j++){ const a=B[i], b=B[j]; gap=Math.min(gap, Math.max(b[0]-a[2], a[0]-b[2], b[1]-a[3], a[1]-b[3])); }
    if(!(gap>=4)) bad.push('pieces only '+gap+' apart');
    /* the bracket's corner: (in) its bounding box's outer corner is a vertex and the inner one is not; (out) the other way round */
    for(let i=0;i<P.length;i++){ const b=B[i], cx=(b[0]+b[2])/2<12 ? b[0] : b[2], cy=(b[1]+b[3])/2<12 ? b[1] : b[3], ix=cx===b[0] ? b[2] : b[0], iy=cy===b[1] ? b[3] : b[1];
      const has=(x,y)=>P[i].some(p=>p[0]===x && p[1]===y), outer=has(cx,cy), inner=has(ix,iy);
      if(out ? !(outer && !inner) : !(inner && !outer)){ bad.push(`piece ${i+1}: its corner is not ${out ? 'at the outer corner' : 'towards the middle'}`); break; } }
    return bad; };
  for(const [name, path, out] of [['in (corners out)', I.FS_ENTER, true], ['out (corners in)', I.FS_EXIT, false]]){ const b=judge(path, out); if(b.length) miss(name+': '+b.join('; ')); }
  { const rot=(pts,k)=>pts.map(([x,y])=>{ let X=x-12, Y=y-12; for(let i=0;i<k;i++) [X,Y]=[-Y,X]; return [X+12,Y+12]; }), base=pieces('M3.5 3.5H10V5.5H5.5V7H3.5Z')[0], wheel=[0,1,2,3].map(k=>rot(base,k)); n++;   // the uneven L: arms 6.5 and 3.5
    if(mirror(wheel, ([x,y])=>[24-x,y])) miss('CONTROL: a pinwheel passes the mirror test'); else notes.push('CONTROL: a pinwheel (one uneven L turned four times) fails the mirror test'); }
  notes.push('in: four corner brackets pointing out; out: four pointing in; both mirror-symmetric on both axes, filled, pieces ≥ 4 units apart');
  return { cases:n, total:d.length, differences:d, notes };
}
/* NIGHT-8b: THE STREAM FROM A RECORDING (apps/night/pure/brookrec.js) on a made-up recording (seeded noise, 30 s at 48 kHz; node cannot decode
   the shipped MP3 — the browser row decodes it): (1) repeatable — CONTROL another seed differs; (2) never across the file's ends — the first and
   last `edge` seconds hold NaN, the output stays finite — CONTROL a NaN inside the body is caught; (3) EQUAL-POWER joins — on a constant
   recording the output rises to exactly √2 of its plain level in the middle of a join (cos + sin) — CONTROL a hard cut (the phasor frozen)
   does not; (4) grains of 4.5–8 s: about one join per stream every 3–6.4 s; (5) asleep: zeros, nothing computed; (6) the Lighter mode plays
   the three loudest (nearest) voices; (7) a recording shorter than one grain and its edges is refused; (8) the room's recipe names a file that
   exists in its folder, under 1.5 MB. */
async function nightStreamRec(){
  const d=[], notes=[]; let n=0; const miss=s=>d.push(s), RC=await import(new URL('../apps/night/pure/brookrec.js', import.meta.url).href);
  const FR=(await import(new URL('../apps/night/rooms/forest/pure/room.js', import.meta.url).href)).FOREST_ROOM, V=FR.nature.stream.voices, FS=48000, B=RC.BROOK_REC;
  const noise=(sec, seed)=>{ let s=seed>>>0||1; const x=new Float32Array(FS*sec); for(let i=0;i<x.length;i++){ s^=s<<13; s>>>=0; s^=s>>>17; s^=s<<5; s>>>=0; x[i]=s/4294967296*2-1; } return x; };
  const run=(st, pcm, sec)=>{ const N=FS*sec, L=new Float32Array(N), R=new Float32Array(N); for(let o=0;o<N;o+=128) RC.recOut(st, pcm, L, R, o, Math.min(128, N-o)); return [L, R]; };
  const pcm=noise(30, 7);
  { const a=run(RC.recNew(FS, V, pcm.length, 1), pcm, 6), b=run(RC.recNew(FS, V, pcm.length, 1), pcm, 6), c=run(RC.recNew(FS, V, pcm.length, 1, B.seed+1), pcm, 6); n+=2;
    if(a[0].some((v,i)=>v!==b[0][i]) || a[1].some((v,i)=>v!==b[1][i])) miss('two renders with the same seed differ'); if(a[0].every((v,i)=>v===c[0][i])) miss('CONTROL: another seed gives the same sound'); }
  { const e=Math.round(B.edge*FS), p=pcm.slice(); for(let i=0;i<e;i++){ p[i]=NaN; p[p.length-1-i]=NaN; } const [L, R]=run(RC.recNew(FS, V, p.length, 1), p, 60); n+=2;
    if(L.some(v=>!Number.isFinite(v)) || R.some(v=>!Number.isFinite(v))) miss('a grain read the file\'s edges (across its ends)');
    const q=pcm.slice(); for(let i=e;i<q.length-e;i+=FS) q[i]=NaN; const [L2]=run(RC.recNew(FS, V, q.length, 1), q, 60); if(L2.every(v=>Number.isFinite(v))) miss('CONTROL: NaN inside the body was not caught'); }
  { const one=new Float32Array(FS*30).fill(0.5), V1=[{ pan:0, w:0, gain:1, lp:20000, rate:1, f:[400,2000], rush:0 }], rest=2*0.5*Math.SQRT1_2*Math.SQRT1_2;   // one voice = two streams at the middle, each 0.5 · ½√2 (its gain) · ½√2 (the pan)
    const peakOf=st=>{ const [L]=run(st, one, 20); let mx=0; for(let i=FS;i<L.length;i++) mx=Math.max(mx, L[i]); return mx; };
    const solo=o=>{ o.vs=o.vs.slice(0, 1); return o; }, rest1=rest/2;   // one stream alone: its joins never overlap another's
    const ratio=peakOf(solo(RC.recNew(FS, V1, one.length, 1)))/rest1; n+=2;
    if(Math.abs(ratio-Math.SQRT2)>0.003) miss(`a join peaks at ${ratio.toFixed(4)} × the plain level (√2 = 1.4142 for equal power)`);
    const hc=solo(RC.recNew(FS, V1, one.length, 1)); hc.cd=1; hc.sd=0; const r2=peakOf(hc)/rest1; if(Math.abs(r2-Math.SQRT2)<=0.003) miss('CONTROL: a hard cut passed the equal-power judgement');
    notes.push(`joins: peak ${ratio.toFixed(4)} × the plain level on a constant recording (√2 wanted); CONTROL hard cut ${r2.toFixed(4)}`); }
  { const st=RC.recNew(FS, V, pcm.length, 1), g0=st.grains; run(st, pcm, 60); const per=(st.grains-g0)/st.vs.length; n++;
    if(!(per>=60/6.4-1.5 && per<=60/2.9+1.5)) miss(`${per.toFixed(1)} joins per stream in 60 s (grains ${B.grain.join('–')} s with ${B.fade}-s joins)`); notes.push(`${per.toFixed(1)} joins per stream a minute, ${st.vs.length} streams (${V.length} voices × 2)`); }
  { const st=RC.recNew(FS, V, pcm.length, 1); st.sleep=true; const [L]=run(st, pcm, 1); n++; if(L.some(v=>v!==0) || st.frames!==0) miss('asleep, the stream still sounds or computes'); }
  { const st=RC.recNew(FS, V, pcm.length, 1), want=V.map((v,i)=>[v.gain,i]).sort((a,b)=>b[0]-a[0]).slice(0, B.light).map(x=>x[1]).sort((a,b)=>a-b); n+=2;
    if(JSON.stringify(st.near)!==JSON.stringify(want)) miss(`the Lighter mode keeps voices ${st.near} (the loudest ${want} wanted)`);
    if(JSON.stringify(want)===JSON.stringify([0,1,2])) miss('CONTROL: the loudest voices are the first three — the check cannot tell'); }
  { n++; if(RC.recNew(FS, V, RC.recMinLen(FS)-1, 1)!==null || RC.recNew(FS, V, RC.recMinLen(FS), 1)===null) miss('a recording too short is not refused (or one just long enough is)'); }
  { const fs=await import('node:fs'), f=new URL('../apps/night/rooms/forest/'+FR.nature.stream.rec.file, import.meta.url); n+=2;
    if(!fs.existsSync(f)) miss('the recipe names a file that is not there: '+FR.nature.stream.rec.file);
    else { const sz=fs.statSync(f).size; if(sz>1.5*1048576) miss(`the recording is ${(sz/1048576).toFixed(2)} MB (1.5 at most)`); notes.push(`the shipped file: ${FR.nature.stream.rec.file}, ${(sz/1024).toFixed(0)} KB, level ×${FR.nature.stream.rec.norm}`); } }
  return { cases:n, total:d.length, differences:d, notes };
}
/* NIGHT-8b: THE BARK'S MOSS PER TRUNK (apps/night/rooms/forest/pure/wood.js barkMoss) — the user saw the same moss on two big trunks. For today's
   95 trunks: every two differ by at least WOOD.bark.minGap in the five parameters (unit cube); the two big trunks on the right (forestTrunks 1
   and 7) differ in at least three of them by 0.15; each parameter spans most of its range; repeatable — CONTROL another seed differs; CONTROL
   one moss for every trunk (the old law) fails the gap judgement. */
async function forestBarkMoss(){
  const d=[], notes=[]; let n=0; const miss=s=>d.push(s), W=await import(new URL('../apps/night/rooms/forest/pure/wood.js', import.meta.url).href), Lo=await import(new URL('../apps/night/rooms/forest/pure/layout.js', import.meta.url).href);
  const T=Lo.forestTrunks(), M=W.barkMoss(T.length), U=M.map(W.barkMossUnit), gapOf=U2=>{ let g=Infinity, at=null; for(let i=0;i<U2.length;i++) for(let j=i+1;j<U2.length;j++){ const x=Math.hypot(...U2[i].map((v,k)=>v-U2[j][k])); if(x<g){ g=x; at=[i,j]; } } return [g, at]; };
  const [g, at]=gapOf(U); n+=4;
  if(!(g>=W.WOOD.bark.minGap)) miss(`trunks ${at} have nearly the same moss (gap ${g.toFixed(3)}, ${W.WOOD.bark.minGap} wanted)`);
  { const a=U[1], b=U[7], far=a.filter((v,k)=>Math.abs(v-b[k])>=0.15).length; if(far<3) miss(`the two big trunks on the right differ in ${far} of 5 moss parameters`);
    notes.push(`the two big trunks on the right (${T[1].slice(0,2)}, ${T[7].slice(0,2)}): reach ${M[1][0].toFixed(2)} / ${M[7][0].toFixed(2)} m, side ${M[1][1].toFixed(2)} / ${M[7][1].toFixed(2)} rad, cover ${M[1][2].toFixed(2)} / ${M[7][2].toFixed(2)}, patchiness ${M[1][3].toFixed(2)} / ${M[7][3].toFixed(2)}, tint ${M[1][4].toFixed(2)} / ${M[7][4].toFixed(2)} (${far} of 5 apart)`); }
  for(let k=0;k<5;k++){ const v=U.map(u=>u[k]), sp=Math.max(...v)-Math.min(...v); if(sp<0.85){ miss(`moss parameter ${k} spans only ${sp.toFixed(2)} of its range`); break; } }
  if(JSON.stringify(W.barkMoss(T.length))!==JSON.stringify(M)) miss('two draws differ');
  { n+=2; if(JSON.stringify(W.barkMoss(T.length, W.WOOD.bark.seed+1))===JSON.stringify(M)) miss('CONTROL: another seed gives the same moss');
    if(gapOf(U.map(()=>U[0]))[0]>=W.WOOD.bark.minGap) miss('CONTROL: one moss for every trunk passes the gap judgement'); }
  notes.push(`${T.length} trunks, the smallest gap ${g.toFixed(3)} (trunks ${at}; ${W.WOOD.bark.minGap} wanted); CONTROL one moss for all: gap 0`);
  return { cases:n, total:d.length, differences:d, notes };
}
/* NIGHT-8c: EVERY TRUNK ITS OWN BARK LAYOUT, MOSS AND LICHEN (apps/night/rooms/forest/pure/wood.js barkUv, woodPieces; forest-wood.js lookSrc) —
   the user: two big trunks in the light showed the same pale oval blotches in the same layout, and 8b's moss did not change them. They were the
   LICHEN: one formula for every trunk (the world normal's angle and the height through one thresholded noise: tall ovals 0.8–5.5 m up, the same
   size, band, cover and colour on all) — and the bark texture's height layout was the same on every trunk. Checks: (1) today's 95 trunks' bark
   mappings differ pairwise by ≥ WOOD.bark.uvGap (turn and lift circular, scale, spiral), the two trunks in the light (0, 1) and the big pair on the
   right (1, 7) in turn or lift by ≥ 0.15, each number spans ≥ 0.85 of its range, repeatable; CONTROL one mapping for all → gap 0. (2) Exact: every
   two trunks' noise regions at least one cell apart and the look's hash without a near-repeat at any shift between them (< 0.5 over 24 × 24 cells);
   CONTROL a weak hash's near-repeat is caught, CONTROL the same numbers share a region. (3) The merged wood's pieces (woodPlaces at Detailed) each have their own moss and
   mapping rows (none shared with a trunk, the lists long enough); CONTROL the limbs' list is not the wood's. (4) The look's source: moss and
   lichen read the piece's own numbers on both paths (no bark-only branch), no world-angle coordinate, the lichen from vp8; CONTROL the old
   lichen line fails that judgement. */
/* FOREST-2: row «FOREST natural (app)» — the laws of ?forest=new (apps/night/rooms/forest/pure/natural.js) and its files: (1) the organic roots keep today's
   main count per near tree (forks extra, every point out of the water, seeded: two draws equal); CONTROL a law giving one root more per tree is caught. (2) clearSpot
   never returns a place a solid touches, never moves a clear plant, draws nothing random (the same answer twice), keeps out of the water and the aisle;
   CONTROL a solid laid on a clear plant moves it. (3) fernSpot: a fern whose fronds cut a rock moves to where none does; CONTROL the same fern without the rock
   stays. (4) spraysClear: no understorey spray within its reach of a trunk at its height, crowns untouched; CONTROL the unpushed list fails. (5) growersOn:
   the counts asked, mushrooms beside the roots, sprouts on the logs' tops. (6) the files: tools/forest-natural.mjs --check's laws (sources' SHA-1s, files there);
   none in a player's start set (tools/precache.mjs NIGHT_SKIP skips them; CONTROL a path outside is not skipped). */
async function forestNatural(){
  const d=[], notes=[]; let n=0; const miss=s=>d.push(s), base='../apps/night/rooms/forest/pure/', I=f=>import(new URL(base+f, import.meta.url).href);
  const N=await I('natural.js'), W=await I('wood.js'), Lo=await I('layout.js'), St=await I('stream.js'), FR=(await I('room.js')).FOREST_ROOM, FL=await I('forestlife.js'), Ff=await I('fireflies.js');
  const T=Lo.forestTrunks();
  for(const lvn of ['reduced', 'full']){ const lv=FR.levels[lvn], old=W.woodPlaces(lv, T), nw=W.woodPlaces(lv, T, undefined, { roots:N.rootsOrganic });
    /* (1) roots */
    const per=P=>{ const m={}; for(const r of P.roots) if(!r.fork) m[r.tree]=(m[r.tree]||0)+1; return m; }, a=per(old), b=per(nw);
    const same=(x, y)=>[...new Set([...Object.keys(x), ...Object.keys(y)])].every(k=>(x[k]||0)===(y[k]||0));
    n++; if(!same(a, b)) miss(`${lvn}: the organic roots' count per tree differs from today's (${JSON.stringify(b)} / ${JSON.stringify(a)})`);
    /* each shaped root follows its own root of today: every point on today's path (within 1 mm), in today's order; the forks after every main root */
    const onPath=(q, P)=>{ let best=Infinity; for(let k=1;k<P.length;k++){ const A=P[k-1], B=P[k], vx=B[0]-A[0], vz=B[2]-A[2], t=Math.max(0, Math.min(1, ((q[0]-A[0])*vx+(q[2]-A[2])*vz)/(vx*vx+vz*vz||1))); best=Math.min(best, Math.hypot(q[0]-A[0]-vx*t, q[2]-A[2]-vz*t)); } return best; };
    const mains=nw.roots.filter(x=>!x.fork), offPath=(L, T0)=>L.reduce((m, rt, i)=>Math.max(m, ...rt.pts.map(q=>onPath(q, T0[i].pts))), 0);
    n+=2; { const dev=offPath(mains, old.roots); if(!(dev<0.03)) miss(`${lvn}: a smooth root leaves today's path by ${dev.toFixed(4)} m (3 cm allowed: the curve through today's points, the founder's FOREST-2b)`); }
    if(nw.roots.findIndex(x=>x.fork)>=0 && nw.roots.slice(nw.roots.findIndex(x=>x.fork)).some(x=>!x.fork)) miss(`${lvn}: a main root comes after a fork`);
    n++; { const shifted=mains.map(rt=>({ ...rt, pts:rt.pts.map(q=>[q[0]+0.1, q[1], q[2], q[3]]) })); if(offPath(shifted, old.roots)<0.03) miss(`CONTROL ${lvn}: a root moved 10 cm stayed on today's path`); }
    /* inside today's outline (FOREST-2: a shaped root hides nothing today's did not): its ridge no higher, its half width no wider than today's root there */
    { const outOf=L=>{ let worst=0; L.forEach((rt, i)=>{ const T0=old.roots[i].pts; rt.pts.forEach((q, j)=>{ let best=null, bd=Infinity; for(let k=1;k<T0.length;k++){ const A=T0[k-1], B=T0[k], vx=B[0]-A[0], vz=B[2]-A[2], L2=vx*vx+vz*vz||1, t=Math.max(0, Math.min(1, ((q[0]-A[0])*vx+(q[2]-A[2])*vz)/L2)), dd=Math.hypot(q[0]-A[0]-vx*t, q[2]-A[2]-vz*t); if(dd<bd){ bd=dd; best=[A[1]+A[3]+(B[1]+B[3]-A[1]-A[3])*t, A[3]+(B[3]-A[3])*t]; } }
        worst=Math.max(worst, rt.top[j]-best[0]-0.011, q[3]-best[1]-1e-9); }); }); return worst; };
      n+=2; const w=outOf(mains); if(w>0) miss(`${lvn}: a shaped root leaves today's outline by ${w.toFixed(4)} m`);
      if(outOf(mains.map(rt=>({ ...rt, pts:rt.pts.map(q=>[q[0], q[1], q[2], q[3]*1.1]) })))<=0) miss(`CONTROL ${lvn}: a root 10 % wider stayed inside today's outline`); }
    const forks=nw.roots.filter(r=>r.fork).length; notes.push(`${lvn}: roots today ${old.roots.length}, organic ${nw.roots.length-forks} + ${forks} forks`);
    n++; if(nw.roots.some(r=>r.pts.some(p=>FL.streamNear(p[0], p[2]).d<FL.STREAM.half+0.1))) miss(`${lvn}: an organic root lies in the water`);
    n++; if(JSON.stringify(W.woodPlaces(lv, T, undefined, { roots:N.rootsOrganic }).roots)!==JSON.stringify(nw.roots)) miss(`${lvn}: two draws of the organic roots differ`);
    n++; { const plus=(t, p, R, near, today)=>{ const r=N.rootsOrganic(t, p, R, near, today); return r.concat(r.filter(x=>!x.fork).slice(0, 1).map(x=>({ ...x }))); };
      if(same(a, per(W.woodPlaces(lv, T, undefined, { roots:plus })))) miss(`CONTROL ${lvn}: one root more was not seen by the count`); }
    /* (2) clearSpot */
    const sol=N.solidsOf({ trunks:T, wood:nw, rocks:St.streamRocks(lv.rocks), aisle:Lo.ROCKS_TODAY }); let bad=0, still=0, k=0; const Rq=(()=>{ let s=12345; return ()=>((s=(s*1103515245+12345)>>>0)/4294967296); })();
    for(let i=0;i<400;i++){ const x=(Rq()*2-1)*10, z=2-Rq()*18, reach=0.1+Rq()*0.5; if(FL.streamNear(x, z).d<FL.STREAM.half+0.2 || Math.hypot(x, z-5.5)<2.6) continue; k++;
      const r=N.clearSpot(x, z, reach, sol, {}); if(r[2] && N.solidHit(r[0], r[1], reach, sol)) bad++; if(!N.solidHit(x, z, reach, sol) && r[2]) still++;
      if(r[2] && (FL.streamNear(r[0], r[1]).d<FL.STREAM.half+0.2 || Math.hypot(r[0], r[1]-5.5)<2.6)) bad++;
      const r2=N.clearSpot(x, z, reach, sol, {}); if(r2[0]!==r[0] || r2[1]!==r[1]) bad++; }
    n+=3; if(bad) miss(`${lvn}: clearSpot gave ${bad} place(s) touched by a solid, in the water, under the eye, or not repeatable`); if(still) miss(`${lvn}: clearSpot moved ${still} clear plant(s)`); notes.push(`${lvn}: clearSpot over ${k} random plants, ${sol.length} solids`);
    n++; { const q=[0.3, -9.7], s2=[{ kind:'rock', x:q[0], z:q[1], r:0.5 }], r=N.clearSpot(q[0], q[1], 0.3, s2, { water:-99 }); if(!r[2]) miss(`CONTROL ${lvn}: a rock laid on a clear plant did not move it`); }
    /* (4) spraysClear */
    const stems=T.map(([x, z, r])=>({ x, z, r, y0:Ff.forestGround(x, z)+W.WOOD.trunk.foot })), raw=[{ of:'young', x:T[0][0]+0.05, y:Ff.forestGround(T[0][0], T[0][1])+3, z:T[0][1], s:0.6 }, { of:'crown', x:T[0][0], y:Ff.forestGround(T[0][0], T[0][1])+9, z:T[0][1], s:0.6 }];
    const cut=L=>L.some(p=>p.of!=='crown' && stems.some(t=>{ const hb=p.y-t.y0; return hb>=0 && hb<16 && Math.hypot(p.x-t.x, p.z-t.z)<W.trunkRadius(t.r, hb)+0.62*p.s; }));
    const cl=N.spraysClear(raw, stems); n+=3; if(cut(cl)) miss(`${lvn}: a pushed spray still cuts a trunk`); if(cl[1]!==raw[1]) miss(`${lvn}: a crown's spray was moved`); if(!cut(raw)) miss(`CONTROL ${lvn}: the unpushed spray did not cut the trunk`);
    /* (5) growers */
    const G=N.growersOn(nw, N.NATURAL.growers[lvn], undefined, T); n+=4;
    if(G.shrooms.some(p=>N.rootHit(p.x, p.y+p.s, p.z, nw.roots) || N.rootHit(p.x, p.y+p.s*2.2, p.z, nw.roots))) miss(`${lvn}: an added mushroom is inside a root`);
    if(G.shrooms.length>N.NATURAL.growers[lvn].shrooms || G.sprouts.length>N.NATURAL.growers[lvn].sprouts || G.sprouts.some(sp=>nw.shrooms.some(q=>q.on==='log' && Math.hypot(q.x-sp.x, q.z-sp.z)<0.45))) miss(`${lvn}: growers ${G.shrooms.length} mushrooms / ${G.sprouts.length} sprouts, asked ${JSON.stringify(N.NATURAL.growers[lvn])}`);
    if(G.sprouts.some(p=>!nw.logs.some(L=>{ const vx=L.b[0]-L.a[0], vz=L.b[2]-L.a[2], t=Math.max(0, Math.min(1, ((p.x-L.a[0])*vx+(p.z-L.a[2])*vz)/(vx*vx+vz*vz))); return Math.hypot(p.x-L.a[0]-vx*t, p.z-L.a[2]-vz*t)<Math.max(L.r0, L.r1)+0.01 && p.y>L.a[1]+(L.b[1]-L.a[1])*t; }))) miss(`${lvn}: a sprout is not on a log's top`);
    if(G.shrooms.some(p=>!nw.roots.some(r=>r.pts.some(q=>Math.hypot(q[0]-p.x, q[2]-p.z)<q[3]+0.2)))) miss(`${lvn}: a mushroom is not beside a root`);
    notes.push(`${lvn}: growers ${G.shrooms.length} mushrooms at root bases, ${G.sprouts.length} sprouts on the logs`); }
  /* (3) fernSpot */
  { const g=(x, z)=>0, rock=N.solids3Of({ rocks:[{ x:0.2, z:-10, s:0.4, y:0 }], ground:g }), none=N.solids3Of({ ground:g }), fr=Array.from({ length:7 }, (_,j)=>({ tilt:1.0, yaw:j*0.9, sx:1, sy:1 }));
    const r=N.fernSpot(0, -10, fr, rock, g, { water:-99, eye:0 }); n+=3; if(!r[2]) miss('fernSpot: a fern in a rock did not move'); else if(N.frondPoints(r[0], -0.02, r[1], fr).some(p=>N.inSolid3(p[0], p[1], p[2], rock))) miss('fernSpot: the moved fern still cuts the rock');
    if(N.fernSpot(0, -10, fr, none, g, { water:-99, eye:0 })[2]) miss('CONTROL: fernSpot moved a fern with no solid near'); }
  /* (6) files */
  { const FN=await import(new URL('./forest-natural.mjs', import.meta.url).href), r=FN.naturalCheck(); n+=r.cases; for(const x of r.differences) miss('files: '+x);
    const PC=await import(new URL('./precache.mjs', import.meta.url).href); n+=3; for(const f of FN.NATURAL_FILES){ const skip=PC.NIGHT_SKIP.some(q=>q.test('apps/night/rooms/forest/new/'+f)), rock=/^(rock|bark|foliage)-/.test(f); if(rock && skip) miss(`apps/night/rooms/forest/new/${f}: rocks, bark and the spruces are the default (FOREST-2b/2c/2d) — it must be in the start set`); if(!rock && !skip) miss(`apps/night/rooms/forest/new/${f} would be in a player's start set`); }
    if(PC.NIGHT_SKIP.some(q=>q.test('apps/night/rooms/forest/tex/floor-1024.png'))) miss('CONTROL: the skip list skips a start file of the forest');
    const { statSync }=await import('node:fs'), sz=FN.NATURAL_FILES.reduce((a, f)=>a+statSync(new URL('../apps/night/rooms/forest/new/'+f, import.meta.url)).size, 0); notes.push(`the new forest's files: ${(sz/1024).toFixed(0)} KB (only with ?forest=new; the start set unchanged)`); }
  /* FOREST-2c «roots»: a seen trunk and its roots as ONE surface (pure/trunkbase.js). (a) above the flare's own reach every skirt vertex is under the
     soil or inside today's root (its path, 1.05 × its radius, its top + the smooth join's 2.2 cm): no new shape hides a mushroom; CONTROL roots built 30 %
     wider are caught. (b) the uv runs on without a seam: along every column u moves < 0.02 a row; CONTROL the skirt's u shifted by 0.1 is caught.
     (c) every root tip and the skirt's rim end under the soil; CONTROL a root whose tip stays 10 cm up is caught. (d) seenTrunks: the near trunks in
     view, not one behind the eye (CONTROL). */
  { const TB=await import(new URL('../apps/night/rooms/forest/pure/trunkbase.js', import.meta.url).href), FL=await import(new URL('../apps/night/rooms/forest/pure/forestlife.js', import.meta.url).href), g=FL.bankGround;
    const tx=3.6, tz=0.4, r=0.28, yaw=1.1, c=Math.cos(yaw), sn=Math.sin(yaw), M=[c*r, 0, -sn*r, 0, 0, 1, 0, 0, sn*r, 0, c*r, 0, tx, g(tx, tz)+7.8, tz, 1];
    const rootAt=(a, L, lift=0)=>{ const pts=[]; for(let j=0;j<9;j++){ const t=j/8, dd=r*0.6+L*t, x=tx+Math.cos(a)*dd, z=tz+Math.sin(a)*dd; pts.push([x, g(x, z)+0.11*Math.pow(1-t, 2.2)+0.04*(1-t)-0.06*t+(j===8 ? lift : 0), z, (0.05+r*0.12)*(1-0.78*t)]); } return pts; };
    const roots=[rootAt(0.3, 1.1), rootAt(2.4, 0.9), rootAt(4.4, 1.3)];
    const judge=(tb, R0)=>{ const bad={ above:0, seam:0, tip:0 }, P=tb.pos, U=tb.uv, cols=tb.cols, w=i=>{ const x=P[i*3], y=P[i*3+1], z=P[i*3+2]; return [M[0]*x+M[4]*y+M[8]*z+M[12], M[1]*x+M[5]*y+M[9]*z+M[13], M[2]*x+M[6]*y+M[10]*z+M[14]]; };
      const cx=tx, cz=tz, d0=r*1.25;
      for(let i=tb.join; i<P.length/3; i++){ const [x, y, z]=w(i), d=Math.hypot(x-cx, z-cz); if(d<d0+0.35 || y<=g(x, z)+0.002) continue;
        const inRoot=R0.some(pts=>{ for(let j=1;j<pts.length;j++){ const A=pts[j-1], B=pts[j], ax=B[0]-A[0], az=B[2]-A[2], L2=ax*ax+az*az||1, t=Math.max(0, Math.min(1, ((x-A[0])*ax+(z-A[2])*az)/L2)), rr=A[3]+(B[3]-A[3])*t, yc=A[1]+(B[1]-A[1])*t;
          if(Math.hypot(x-A[0]-ax*t, z-A[2]-az*t)<=rr*1.05*1.05+0.01 && y<=yc+rr+0.022) return true; } return false; }); if(!inRoot) bad.above++; }
      for(let y=0;y<tb.rows-1;y++) for(let k=1;k<cols-1;k++){ const a=y*cols+k, b=a+cols; if(Math.abs(U[b*2]-U[a*2])>=0.02) bad.seam++; }
      for(let k=0;k<cols;k++){ const [x, y, z]=w((tb.rows-1)*cols+k); if(y>g(x, z)+0.005) bad.tip++; }
      const tips=R0.map(pts=>pts[pts.length-1]); for(let i=tb.join; i<P.length/3; i++){ const [x, y, z]=w(i); if(tips.some(q=>Math.hypot(x-q[0], z-q[2])<0.06) && y>g(x, z)+0.005) bad.tip++; } return bad; };   // the rim and every root's own tip
    const tb=TB.trunkBase(M, roots, g, 'full'), b0=judge(tb, roots); n+=3;
    if(b0.above) miss(`the trunk's skirt stands above the soil outside today's roots at ${b0.above} vertices`); if(b0.seam) miss(`the trunk's uv jumps along a column at ${b0.seam} places (a seam)`); if(b0.tip) miss(`${b0.tip} vertices of the skirt's rim stay above the soil`);
    n+=3; { const wide=roots.map(pts=>pts.map(q=>[q[0], q[1], q[2], q[3]*1.3])), b1=judge(TB.trunkBase(M, wide, g, 'full'), roots); if(!b1.above) miss('CONTROL: roots built 30 % wider passed «inside the roots of today»'); }
    { const t2=TB.trunkBase(M, roots, g, 'full'), U=t2.uv; for(let i=t2.join+t2.cols; i<U.length/2; i++) U[i*2]+=0.1; if(!judge(t2, roots).seam) miss('CONTROL: a skirt with its u shifted by 0.1 passed «no seam»'); }
    { const up=[rootAt(0.3, 1.1, 0.16), roots[1], roots[2]], b3=judge(TB.trunkBase(M, up, g, 'full'), up); if(!b3.tip) miss('CONTROL: a root tip 10 cm above the soil passed «ends under the soil»'); }
    const Lo=await import(new URL('../apps/night/rooms/forest/pure/layout.js', import.meta.url).href), TR=Lo.forestTrunks(), all=new Set(TR.map((q, i)=>i)), seen=TB.seenTrunks(TR, all); n+=2;
    if(!seen.includes(0) || !seen.includes(3)) miss(`seenTrunks leaves out the near trunks 0 / 3 (${seen.join(', ')})`); if(TB.seenTrunks([[0, 7.5, 0.4]], new Set([0])).length) miss('CONTROL: a trunk behind the eye was taken as seen');
    notes.push(`trunk and roots as one surface: ${tb.pos.length/3} vertices (Detailed), skirt above the soil only inside today's roots, no seam, rims under the soil; seen trunks of the layout: ${seen.join(', ')}`); }
  return { cases:n, total:d.length, differences:d, notes };
}
/* RAIN-4 — «RAIN timbres (app)»: the rain room's own timbres for the playing hand (Night's session records, apps/night/rooms/rain/timbres/): each
   record passes core's checkTimbre, its id is «rain/<file>», it is one the room lists, struck or plucked by an existing engine (tine, modal, ks)
   — RELEASE-1: plus AT MOST ONE sustained voice (breath; the founder: a held voice like the forest's flute) —,
   and the room gives it a level ≤ 0 dB and a strike cap of 1…6 (a fast phrase stays gentle on a phone). CONTROLS: a record with its level out of
   bounds is refused; a room entry without a cap is caught; two sustained voices are caught. Full never sees them (no core file names them). */
async function rainTimbres(){ const d=[], notes=[]; let n=0; const miss=x=>d.push(x), fs=await import('node:fs');
  const TM=await import(new URL('../core/pure/timbre.js', import.meta.url).href), RR=(await import(new URL('../apps/night/rooms/rain/pure/room.js', import.meta.url).href)).RAIN_ROOM;
  const dir=new URL('../apps/night/rooms/rain/timbres/', import.meta.url), files=fs.readdirSync(dir).filter(f=>f.endsWith('.json')), M=RR.music;
  const STRUCK=['tine', 'modal', 'ks'], HELD=['breath'], heldOver=engs=>engs.filter(e=>HELD.includes(e)).length>1;
  const capOk=T=>T && Number.isFinite(T.level) && T.level<=0 && Number.isInteger(T.voices) && T.voices>=1 && T.voices<=6;
  const engs=[]; for(const f of files){ const rec=JSON.parse(fs.readFileSync(new URL(f, dir), 'utf8')), why=TM.checkTimbre(rec), T=M.timbres.find(x=>x.id===rec.id); n+=4;
    if(why) miss(`${f}: ${why}`); if(rec.id!=='rain/'+f.replace(/\.json$/, '')) miss(`${f}: its id «${rec.id}» is not rain/<file>`);
    engs.push(rec.engine); if(!STRUCK.includes(rec.engine) && !HELD.includes(rec.engine)) miss(`${f}: engine ${rec.engine} (struck, plucked or one held voice wanted)`); if(!capOk(T)) miss(`${f}: the room gives it no level ≤ 0 dB and cap 1…6 (${JSON.stringify(T)})`); }
  n++; if(M.timbres.length!==files.length) miss(`the room lists ${M.timbres.length} timbres, ${files.length} files`);
  n++; if(heldOver(engs)) miss(`more than one sustained voice: ${engs.join(', ')}`);
  n++; if(!heldOver([...engs, 'breath', 'breath'])) miss('CONTROL: two sustained voices passed');
  n+=2; { const r=JSON.parse(fs.readFileSync(new URL(files[0], dir), 'utf8')); r.recipe.lvl=5; if(!TM.checkTimbre(r)) miss('CONTROL: a record with its level out of bounds passed'); if(capOk({ level:-3 })) miss('CONTROL: an entry without a cap passed'); }
  notes.push(`the rain room's timbres: ${M.timbres.map(T=>`${T.id} ${T.level} dB, cap ${T.voices}`).join(' · ')}`);
  return { cases:n, total:d.length, differences:d, notes }; }
/* RAIN-4 — «RAIN jazz bed (app)»: for each mood of the rain room — (1) its mode file exists in core/data and is a subset of its bed's PARENT mode;
   (2) no melody note is a semitone above a tone of any of its chords (the bass root included) unless it is itself a chord tone: the playing hand
   has no wrong note; (3) 10 minutes of the law (every preset, the brushes on) — every comped step is a tone of the chord sounding, every chord
   in the parent's degrees, the bass always inside its register and below the playing register, the glints in theirs, tempo 60…76, walking
   only at Evening. CONTROLS: Lydian's set with its G is caught; a chord tone outside the mode (degree 7) is caught; a bass register reaching
   the playing register is caught. */
/* small fixes (2026-11-17) — «RAIN piano comping (app)»: the bed's electric piano comps like a pianist, not the same chord struck the same way. Over 10 minutes
   of every piece (pure/lofi.js lofiStep + lofiComp): (1) the rhythm stays — every hit on a step of its bar's rhythm (or the push at 14, a passing note on
   the step after the last hit); (2) the hits of a bar differ (voicing, roll or velocity) in most bars; (3) the top line moves inside bars now and then and
   the voicings are led smoothly between chords (each voice moves ≤ 2 steps on average); (4) each roll ≤ 30 ms, not all notes together in most hits;
   (5) every note its own velocity, the top the loudest; (6) hits are skipped now and then (never the first of a bar); (7) passing notes are safe over their
   chord and anticipations happen; (8) every other note is a tone of its bar's chord (or the next one's, for the push). Thresholds: my guesses.
   CONTROL: the player with no chance at all (lofiInit fixed — the probes' control) fails «the hits of a bar differ». */
async function rainComp(){ const d=[], notes=[]; let n=0; const ok=(what, c)=>{ n++; if(!c) d.push(what); }, fs=await import('node:fs');
  const LF=await import(new URL('../apps/night/pure/lofi.js', import.meta.url).href), RR=(await import(new URL('../apps/night/rooms/rain/pure/room.js', import.meta.url).href)).RAIN_ROOM, L=RR.bed2.lofi;
  const mode=id=>JSON.parse(fs.readFileSync(new URL('../core/data/modes/'+id+'.json', import.meta.url), 'utf8')), m7=x=>((x%7)+7)%7;
  const judge=(Pc, Pd, fixed)=>{ const st=LF.lofiInit(Pc, 'quiet', { at:0.1, pc:Pd, fixed }), evs=LF.lofiStep(st, 0, 600), B=LF.lofiBarSec(Pc), s16=B/16, bars=new Map(), chordOf=new Map(), J={ bad:[], bars:0, multi:0, differ:0, moves:0, skips:0, pass:0, push:0, rolls:0, together:0, lead:[] };
    for(const e of evs){ if(e.kind==='chord') chordOf.set(e.n, { ch:Pc.chords[Pc.progs[e.prog][e.bar]], steps:e.steps }); if(e.kind==='ep') (bars.get(e.n)||bars.set(e.n, []).get(e.n)).push(e); }
    const pos=e=>{ const T=0.1+e.n*B, x=(e.t-T)/s16; let best=0, bd=Infinity; for(let p=0;p<16;p++){ const e2=Math.floor(p/2)*2, odd=p-e2, tp=(e2+(odd ? 2*Pc.swing*odd : 0)); if(Math.abs(tp-x)<bd){ bd=Math.abs(tp-x); best=p; } } return best; };
    let prevVoice=null;
    for(const [bar, H] of bars){ const c=chordOf.get(bar); if(!c) continue; J.bars++; const main=H.filter(e=>!e.push && !e.pass), rh=main.length ? Pc.ep[main[0].rh] : null;
      if(!rh || main.some(e=>e.rh!==main[0].rh || !rh.some(h=>h[0]===pos(e)))) J.bad.push(`bar ${bar}: a hit off its rhythm (${main.map(pos).join(',')})`);
      else if(main.length<rh.length){ J.skips++; if(pos(main[0])!==rh[0][0]) J.bad.push(`bar ${bar}: its first hit was skipped`); }
      const sig=e=>JSON.stringify([e.steps, (e.offs||[]).map(x=>Math.round(x*1000)), (e.vels||[]).map(x=>Math.round(x/e.vel*100))]); if(main.length>1){ J.multi++; if(new Set(main.map(sig)).size>1) J.differ++; }
      if(new Set(main.map(e=>e.steps[e.steps.length-1])).size>1) J.moves++;
      const tones=new Set([c.ch.root, ...c.ch.tones].map(m7));
      for(const e of H){ if(e.push){ J.push++; continue; }
        if(e.pass){ J.pass++; if(!LF.lofiSafe(c.ch, Pd).includes(m7(e.steps[0]))) J.bad.push(`bar ${bar}: a passing note ${e.steps[0]} is not safe`); continue; }
        if(e.steps.some(x=>!tones.has(m7(x)))) J.bad.push(`bar ${bar}: a note outside its chord (${e.steps})`);
        const offs=e.offs||[], vels=e.vels||[]; if(offs.length!==e.steps.length || vels.length!==e.steps.length){ J.bad.push(`bar ${bar}: a hit without its roll or velocities`); continue; }
        if(Math.max(...offs)>0.0305) J.bad.push(`bar ${bar}: a roll of ${Math.round(Math.max(...offs)*1000)} ms`); if(Math.max(...offs)-Math.min(...offs)<0.003) J.together++; J.rolls++;
        if(vels.length>1 && vels[vels.length-1]<Math.max(...vels)-1e-12) J.bad.push(`bar ${bar}: the top is not the loudest`); if(new Set(vels.map(v=>v.toFixed(4))).size<Math.min(2, vels.length)) J.bad.push(`bar ${bar}: one velocity for every note`); }
      if(prevVoice && c.steps.length===prevVoice.length) J.lead.push(c.steps.reduce((a, s2, i)=>a+Math.abs(s2-prevVoice[i]), 0)/c.steps.length); prevVoice=c.steps; }
    return J; };
  for(const [id] of Object.entries(RR.moods)){ const Pc=L.pieces[id]; if(!Pc){ ok(`${id}: no lo-fi piece`, false); continue; } const Pd=mode(Pc.parent).degrees, J=judge(Pc, Pd, false), lead=J.lead.reduce((a, b)=>a+b, 0)/Math.max(1, J.lead.length);
    ok(`${id}: ${J.bad.length} problem(s): ${J.bad.slice(0, 3).join('; ')}`, !J.bad.length);
    ok(`${id}: the hits of a bar differ in ${J.differ} of ${J.multi} bars with two hits or more`, J.differ>=0.6*J.multi);
    ok(`${id}: the top line moves in ${J.moves} bars`, J.moves>=0.15*J.bars); ok(`${id}: the voicings move ${lead.toFixed(2)} steps a voice between chords`, lead<=2);
    ok(`${id}: ${J.together} of ${J.rolls} hits struck together`, J.together<=0.4*J.rolls); ok(`${id}: ${J.skips} skipped hit(s)`, J.skips>0); ok(`${id}: ${J.pass} passing note(s), ${J.push} anticipation(s)`, J.pass>0 && J.push>0);
    notes.push(`${id}: ${J.bars} bars — hits differ in ${J.differ} of ${J.multi}, the top moves in ${J.moves}, ${J.skips} skipped, ${J.pass} passing, ${J.push} pushed, rolled ${J.rolls-J.together}/${J.rolls}, leading ${lead.toFixed(2)} steps`); }
  { const id=Object.keys(RR.moods).find(k=>L.pieces[k] && L.pieces[k].ep[0].length>1), Pc=L.pieces[id], J=judge(Pc, mode(Pc.parent).degrees, true);   // a piece whose fixed rhythm has two hits or more
    ok(`CONTROL: the player with no chance at all passes «the hits differ» (${id}: ${J.differ} of ${J.multi})`, J.multi>0 && J.differ<0.6*J.multi); notes.push(`CONTROL no chance: hits differ in ${J.differ} of ${J.multi} bars with two hits or more`); }
  return { cases:n, total:d.length, differences:d, notes };
}
/* RAIN-4c / RAIN-4d — «RAIN lo-fi bed (app)»: the rain room's lo-fi pieces (apps/night/rooms/rain/pure/lofi/, the generative player apps/night/pure/lofi.js)
   — each valid (lofiCheck: 2–4 progressions with their flow, grooves, lines, rhythms, motifs), one per mood; EVERY CHORD WITHIN ITS MODE (degrees of the
   parent, the mood's notes a subset) and safe under the playing hand (no melody note a semitone above a chord tone unless it is one); over ten minutes
   every generated vibraphone and guitar note safe over its bar's chord and inside its register, the bass inside its register and under the hand; two
   plays the same; NEVER THE SAME TWICE: no two consecutive 16-bar spans identical (every bar's events compared), more than one progression and section
   kind heard; LEVEL AND PIECE CHANGES ONLY ON BAR LINES (40 seeded moments; a stop exactly on a bar line, no note after it). CONTROLS: a fixed loop (no
   chance) fails «never the same twice»; a mid-bar cut is caught; Lydian's iii is caught; a degree outside the mode is refused */
async function rainLofi(){ const d=[], notes=[]; let n=0; const miss=x=>d.push(x), fs=await import('node:fs');
  const LF=await import(new URL('../apps/night/pure/lofi.js', import.meta.url).href), RR=(await import(new URL('../apps/night/rooms/rain/pure/room.js', import.meta.url).href)).RAIN_ROOM, L=RR.bed2.lofi;
  const mode=id=>{ try{ return JSON.parse(fs.readFileSync(new URL('../core/data/modes/'+id+'.json', import.meta.url), 'utf8')); }catch(e){ return null; } }, mod7=x=>((x%7)+7)%7;
  const semi=(m, pcs)=>!pcs.includes(m) && pcs.some(q=>((m-q)%12+12)%12===1);
  const avoid=(mel, chords, P)=>{ const bad=[]; for(const c of chords){ const pcs=[c.root, ...c.tones].map(k=>P[k]); for(const m of mel) if(semi(m, pcs)) bad.push(m); } return [...new Set(bad)]; };
  const phrases=(Pc, P, evs)=>{ const bad=[], byBar=new Map(); for(const e of evs) if(e.kind==='chord') byBar.set(e.n, Pc.chords[Pc.progs[e.prog][e.bar]]);
    for(const e of evs){ const ch=byBar.get(e.n); if((e.kind==='vib' || e.kind==='gtr') && ch){ const pcs=[ch.root, ...ch.tones].map(k=>P[k]), m=P[mod7(e.step)], R=LF.LOFI_REG[e.kind]; if(semi(m, pcs)) bad.push(`${e.kind} step ${e.step} over ${JSON.stringify(ch.tones)}`); if(e.step<R[0] || e.step>R[1]) bad.push(`${e.kind} step ${e.step} outside ${R}`); } }
    return [...new Set(bad)]; };
  /* each bar's events as a signature (kinds, steps, drums, positions to the 16th) → the first k where bars [k, k+16) equal [k+16, k+32) */
  const repeats=(Pc, o={})=>{ const st=LF.lofiInit(Pc, 'full', { at:0.1, pc:o.pc, fixed:o.fixed }), evs=LF.lofiStep(st, 0, 600), B=LF.lofiBarSec(Pc), sig=[];
    for(const e of evs){ if(e.n==null) continue; (sig[e.n]=sig[e.n]||[]).push([e.kind, e.drum||'', JSON.stringify(e.steps||e.step||''), Math.round((e.t-0.1-e.n*B)/B*16)].join(':')); }
    const S=sig.map(x=>(x||[]).sort().join('|')); for(let k=0;k+32<=S.length;k++){ let same=true; for(let j=0;j<16 && same;j++) if(S[k+j]!==S[k+16+j]) same=false; if(same) return k; } return -1; };
  const onBar=(st0, t)=>{ const B=LF.lofiBarSec(st0.P), k=(t-0.1)/B; return Math.abs(k-Math.round(k))<1e-6; };
  const changesOk=(Pc, cut=false)=>{ const bad=[]; let r=0x51; const rnd=()=>((r=Math.imul(r^(r>>>15), 2246822507)>>>0)/4294967296);
    for(let i=0;i<40;i++){ const st=LF.lofiInit(Pc, 'quiet', { at:0.1 }), t=1+rnd()*60, lv=['groove', 'full', 'quiet'][i%3]; LF.lofiStep(st, 0, t+0.6); const before=LF.lofiGain(st, 'beat', t);
      const out= cut ? (()=>{ for(const L0 of LF.LOFI_LAYERS){ st.g[L0]=st.g[L0].concat([[t, LF.LOFI_LEVELS[lv].includes(L0) ? 1 : 0]]); } return [{ t, kind:'layer', layer:'beat' }]; })() : LF.lofiLevel(st, lv, t);
      for(const L0 of LF.LOFI_LAYERS){ const G=st.g[L0], start=G.length>=2 ? G[G.length-2][0] : 0; if(G.length>1 && !onBar(st, start)) bad.push(`${L0}: a change at ${start.toFixed(3)} s, not on a bar line`); }
      for(const e of out) if(!onBar(st, e.t)) bad.push(`a layer message at ${e.t.toFixed(3)} s`);
      if(!cut && Math.abs(LF.lofiGain(st, 'beat', t)-before)>1e-9) bad.push('a gain changed before the bar line'); }
    const st=LF.lofiInit(Pc, 'full', { at:0.1 }), stop=LF.lofiStop(st, 33.3), evs=LF.lofiStep(st, 0, 200); if(!onBar(st, stop)) bad.push('a piece stops off its bar line'); if(evs.some(e=>e.t>=stop-1e-9 && e.kind!=='chord')) bad.push('a note at or after the stop');
    return [...new Set(bad)]; };
  for(const [id] of Object.entries(RR.moods)){ const Pc=L.pieces[id]; n+=9; if(!Pc){ miss(`${id}: no lo-fi piece`); continue; } const why=LF.lofiCheck(Pc); if(why){ miss(`${id}: ${why}`); continue; }
    const mf=mode(id), P=mode(Pc.parent); if(!mf || !P || Pc.mood!==id){ miss(`${id}: its mode, its parent «${Pc.parent}» or its mood field`); continue; } const Pd=P.degrees;
    if(!mf.degrees.every(x=>Pd.includes(x))) miss(`${id}: the mood's notes are not all in ${Pc.parent}`);
    const ch=LF.lofiChords(Pc); if(ch.some(c=>[c.root, ...c.tones].some(k=>!(Number.isInteger(k) && k>=0 && k<7)))) miss(`${id}: a chord outside its mode`);
    const av=avoid(mf.degrees, ch, Pd); if(av.length) miss(`${id}: melody notes ${av} sit a semitone above a chord tone`);
    const e1=LF.lofiStep(LF.lofiInit(Pc, 'full', { at:0.1, pc:Pd }), 0, 600), e2=LF.lofiStep(LF.lofiInit(Pc, 'full', { at:0.1, pc:Pd }), 0, 600); if(JSON.stringify(e1)!==JSON.stringify(e2)) miss(`${id}: two plays differ`);
    const ph=phrases(Pc, Pd, e1); if(ph.length) miss(`${id}: ${ph.slice(0, 4).join('; ')}`);
    const bb=e1.filter(e=>e.kind==='bass' && (e.step<LF.LOFI_REG.bass[0] || e.step>LF.LOFI_REG.bass[1] || e.step>=7)).length; if(bb) miss(`${id}: ${bb} bass notes outside the bass register`);
    const rp=repeats(Pc, { pc:Pd }); if(rp>=0) miss(`${id}: bars ${rp}–${rp+15} repeat as ${rp+16}–${rp+31}`);
    const progs=new Set(e1.filter(e=>e.kind==='chord').map(e=>e.prog)), secs=new Set(e1.filter(e=>e.kind==='chord').map(e=>e.sec)); if(progs.size<2 || secs.size<2) miss(`${id}: ten minutes hear ${progs.size} progression(s), ${secs.size} section kind(s)`);
    const cg=changesOk(Pc); if(cg.length) miss(`${id}: ${cg.slice(0, 4).join('; ')}`);
    const by={}; for(const e of e1) by[e.kind]=(by[e.kind]||0)+1;
    notes.push(`${id}: ${Pc.title.en}, ${Pc.parent}, ${Pc.bpm} bpm, swing ${Pc.swing}, progressions ${Object.keys(Pc.progs).join(' ')} (heard ${[...progs].join('')}), sections ${[...secs].join(', ')}, chords ${ch.map(c=>c.name).join(' ')}; ten minutes: ${Object.entries(by).map(([k, v])=>k+' '+v).join(', ')}`); }
  n+=5; { const Pc=L.pieces['lydian-penta'], P=mode('lydian').degrees;
    if(repeats(Pc, { pc:P, fixed:true })<0) miss('CONTROL: a fixed loop passed «never the same twice»');
    if(!changesOk(Pc, true).length) miss('CONTROL: a mid-bar cut passed «changes only on bar lines»');
    const bad={ ...Pc, chords:{ ...Pc.chords, iii:{ root:2, tones:[4, 6, 1] } }, progs:{ ...Pc.progs, A:['iii', ...Pc.progs.A.slice(1)] } }; if(!avoid(mode('lydian-penta').degrees, LF.lofiChords(bad), P).length) miss('CONTROL: a piece with Lydian iii passed «safe under the melody»');
    if(!LF.lofiCheck({ ...Pc, chords:{ ...Pc.chords, Imaj9:{ root:0, tones:[2, 7, 6] } } })) miss('CONTROL: a chord degree outside the mode passed');
    const sf=LF.lofiSafe(Pc.chords['II9'], P); if(sf.includes(4)) miss('CONTROL: the safe notes over II9 include G (a semitone above F#)'); }
  return { cases:n, total:d.length, differences:d, notes }; }
async function rainJazz(){ const d=[], notes=[]; let n=0; const miss=x=>d.push(x), fs=await import('node:fs');
  const J=await import(new URL('../apps/night/pure/bedjazz.js', import.meta.url).href), RR=(await import(new URL('../apps/night/rooms/rain/pure/room.js', import.meta.url).href)).RAIN_ROOM, JZ=RR.bed2.jazz;
  const mode=id=>{ try{ return JSON.parse(fs.readFileSync(new URL('../core/data/modes/'+id+'.json', import.meta.url), 'utf8')); }catch(e){ return null; } }, idx=JSON.parse(fs.readFileSync(new URL('../core/data/index.json', import.meta.url), 'utf8')).modes;
  const avoid=(mel, chords, P)=>{ const bad=[]; for(const c of chords){ const pcs=[c.root, ...c.tones].map(k=>P[k]); for(const m of mel) if(!pcs.includes(m) && pcs.some(q=>((m-q)%12+12)%12===1)) bad.push(m); } return [...new Set(bad)]; };
  const run=(M, reg=J.JAZZ_REG)=>{ const bad=[]; for(const preset of Object.keys(JZ.presets)){ const st=J.jazzInit(J.JAZZ_SEED, M, JZ.presets[preset], true), evs=J.jazzStep(st, 0, 600); let chord=null;
      for(const e of evs){ if(e.kind==='chord'){ chord=M.chords.find(c=>c.root===e.root) || null; if(!chord) bad.push('a chord on root '+e.root+' not in the recipe'); }
        else if(e.kind==='comp'){ for(const sx of e.steps) if(!chord || !chord.tones.includes(((sx%7)+7)%7)) bad.push('a comped step '+sx+' outside its chord'); }
        else if(e.kind==='bass'){ if(e.step<reg.bass[0] || e.step>reg.bass[1] || e.step>=reg.play) bad.push('a bass step '+e.step); }
        else if(e.kind==='vib'){ if(e.step<reg.vib[0] || e.step>reg.vib[1]) bad.push('a glint step '+e.step); } } } return [...new Set(bad)]; };
  for(const [id, look] of Object.entries(RR.moods)){ const M=JZ.moods[id], mf=mode(id), P=M && mode(M.parent); n+=5;
    if(!M || !mf || !P || !idx.includes(id)){ miss(`${id}: the mood, its mode file, its parent or its index entry is missing`); continue; }
    const Pd=P.degrees, sub=mf.degrees.every(x=>Pd.includes(x)); if(!sub) miss(`${id}: its notes ${mf.degrees} are not all in ${M.parent}`);
    if(J.jazzDegrees(M).some(k=>k<0 || k>6)) miss(`${id}: a chord degree outside the parent's seven`);
    const av=avoid(mf.degrees, M.chords, Pd); if(av.length) miss(`${id}: melody notes ${av} sit a semitone above a chord tone`);
    if(!(M.bpm>=60 && M.bpm<=76) || (M.bass==='walk')!==(look==='evening')) miss(`${id}: tempo ${M.bpm} or bass ${M.bass} (walking only at Evening)`);
    const b=run(M); if(b.length) miss(`${id}: ${b.slice(0, 4).join('; ')}`);
    notes.push(`${id} (${look}): parent ${M.parent}, melody ${mf.degrees.join(' ')}, ${M.chords.length} chords, ${M.bpm} bpm, bass ${M.bass}`); }
  n+=3; { const L=JZ.moods['lydian-penta'], P=mode('lydian').degrees; if(!avoid([...mode('lydian-penta').degrees, 7], L.chords, P).length) miss('CONTROL: Lydian with its G passed «no wrong note»');
    const bad={ ...L, chords:[{ root:0, tones:[2, 7, 6] }] }; if(!J.jazzDegrees(bad).some(k=>k>6)) miss('CONTROL: a chord tone outside the mode passed');
    if(!run(L, { ...J.JAZZ_REG, play:-6 }).length) miss('CONTROL: a playing register reaching down into the bass passed'); }
  /* RAIN-4b: the composed pieces — each score valid (32…64 bars, its sections and parts named), played twice the same, every chord of its form
     safe under the melody (the same rule), the bass inside its register and under the playing hand; the recorded version's samples all there, each
     note with its pitch, the room's folder within its 40 MB. CONTROLS: a score with Lydian's iii (a clash with C) is caught; a score naming a missing
     section is refused; a missing sample file is caught */
  { const BS=await import(new URL('../apps/night/pure/bedscore.js', import.meta.url).href), SC=JZ.scores||{};
    for(const [id, Sc] of Object.entries(SC)){ n+=4; const why=BS.scoreCheck(Sc); if(why){ miss(`score ${id}: ${why}`); continue; }
      const P=JZ.scorePresets.glimmer, e1=BS.scoreStep(BS.scoreInit(Sc, P, true), 0, 1e4), e2=BS.scoreStep(BS.scoreInit(Sc, P, true), 0, 1e4); if(JSON.stringify(e1)!==JSON.stringify(e2)) miss(`score ${id}: two plays differ`);
      const Pd=mode(Sc.parent).degrees, mel=mode(id).degrees, av=avoid(mel, BS.scoreChords(Sc), Pd); if(av.length) miss(`score ${id}: melody notes ${av} sit a semitone above a chord tone`);
      const bad=e1.filter(e=>e.kind==='bass' && (e.step<J.JAZZ_REG.bass[0] || e.step>J.JAZZ_REG.bass[1] || e.step>=J.JAZZ_REG.play)).length; if(bad) miss(`score ${id}: ${bad} bass notes outside the bass register`);
      notes.push(`score ${id}: ${BS.scoreBars(Sc).length} bars, ${Sc.bpm} bpm ${Sc.feel}, ${BS.scoreChords(Sc).length} chords (${BS.scoreChords(Sc).map(c=>c.name).join(' ')}), ${e1.length} events`); }
    n++; if(Object.keys(SC).sort().join()!==Object.keys(RR.moods).sort().join()) miss('the pieces do not cover the three moods');
    n+=2; { const L=SC['lydian-penta'], bad={ ...L, chords:{ ...L.chords, iii:{ root:2, tones:[4, 6, 1] } }, sections:{ ...L.sections, A:{ ...L.sections.A, bars:['iii', ...L.sections.A.bars.slice(1)] } } };
      if(!avoid(mode('lydian-penta').degrees, BS.scoreChords(bad), mode('lydian').degrees).length) miss('CONTROL: a score with Lydian iii passed «safe under the melody»');
      if(!BS.scoreCheck({ ...L, form:[...L.form, 'coda'] })) miss('CONTROL: a score naming a missing section passed'); }
    const smp=new URL('../apps/night/rooms/rain/samples/', import.meta.url), M=JSON.parse(fs.readFileSync(new URL('samples.json', smp), 'utf8')), files=Object.values(M.files), here=f=>fs.existsSync(new URL(f.file, smp));
    n+=3; const gone=files.filter(f=>!here(f)); if(gone.length) miss(`samples missing: ${gone.map(f=>f.file).join(', ')}`);
    if(files.filter(f=>/^(ep|bass|vib)-/.test(f.file) && !(f.hz>20)).length) miss('a pitched sample without its pitch');
    if(here({ file:'nope.mp3' }) || !files.some(f=>!here({ file:f.file+'.x' }))) miss('CONTROL: a missing sample was not caught');
    const size=dir=>fs.readdirSync(dir, { withFileTypes:true }).reduce((a, e)=>a+(e.isDirectory() ? size(new URL(e.name+'/', dir)) : fs.statSync(new URL(e.name, dir)).size), 0), room=size(new URL('../apps/night/rooms/rain/', import.meta.url));
    n++; if(room>40*1024*1024) miss(`the rain room's folder is ${(room/1048576).toFixed(1)} MB (40 MB at most)`); notes.push(`the recorded version: ${files.length} samples; the rain room's folder ${(room/1048576).toFixed(1)} MB of 40`); }
  return { cases:n, total:d.length, differences:d, notes }; }
/* RAIN-5 — «RAIN life law (app)»: (1) the same time, the same street (seeded); (2) each mood's people as its recipe, Evening busiest, Late night
   fewest; (3) over 10 minutes (every 0.5 s, every mood, Wave on): no two movers closer than their sizes, none in a plane tree, a lamp, a bench,
   the kiosk or a café table (the sitters at their tables excepted); (4) the music shown in the FIRST frame that reaches its heard moment, never
   early, never a frame late (frames of 8…40 ms); (5) the street's end never seen: the road beyond the last houses (1.3–1.6 km) hidden from the eye
   behind the bent row opposite. CONTROLS: two walkers met head-on on one lane are caught; a lane through the lamp line is caught; a queue three
   frames late is caught; the boulevard without its bend shows its end. */
async function rainLife(){ const d=[], notes=[]; let n=0; const miss=x=>d.push(x);
  const LF=await import(new URL('../apps/night/rooms/rain/pure/life.js', import.meta.url).href), C=await import(new URL('../apps/night/rooms/rain/pure/city.js', import.meta.url).href), SH=await import(new URL('../apps/night/rooms/rain/pure/shown.js', import.meta.url).href);
  const { LIFE, LK, UMB, lifeAt, PEOPLE }=LF, S=C.STREET, trees=C.cityTrees(), lamps=C.cityLamps();
  const benches=[]; for(let z=18;z<S.len*0.5;z+=19) benches.push([S.treeRows[1]+1.5, z]);
  const seats=[]; for(const [a, b] of LIFE.tables.cafes) for(let z=a+1.5;z<b-1.5;z+=LIFE.tables.every) seats.push(z);
  const solid=q=>q.lane!=='sit' && q.lane!=='air' && q.lane!=='ground' && q.lane!=='wire' && q.lane!=='tram' && q.lane!=='cat' && PEOPLE.includes(q.kind);
  const hits=(L, look, wave, hist=null)=>{ const bad=new Set(); for(let t=0;t<600;t+=0.5){ const A=lifeAt(t, look, [], wave, LIFE.seed, L, hist).filter(solid);
      for(let i=0;i<A.length;i++){ const p=A[i], r=p.r||LIFE.r;
        for(let j=i+1;j<A.length;j++){ const q=A[j]; if(p.lane==='talk' && q.lane==='talk') continue; if(Math.hypot(p.x-q.x, p.z-q.z)<r+(q.r||LIFE.r)) bad.add(`${look}: two people meet at z ${p.z.toFixed(1)} (t ${t})`); }
        for(const T of trees) if(Math.hypot(p.x-T.p[0], p.z-T.p[2])<r+0.32) bad.add(`${look}: someone in a plane tree at z ${T.p[2].toFixed(1)}`);
        for(const l of lamps) if(Math.hypot(p.x-l.p[0], p.z-l.p[2])<r+0.11) bad.add(`${look}: someone in a lamp at x ${l.p[0]}`);
        for(const [bx, bz] of benches) if(Math.abs(p.x-bx)<r+0.3 && Math.abs(p.z-bz)<r+0.9) bad.add(`${look}: someone in a bench at z ${bz}`);
        if(Math.abs(p.x-24)<r+1.2 && Math.abs(p.z-58)<r+1.0) bad.add(`${look}: someone in the kiosk`);
        for(const z of seats) if(Math.hypot(p.x-LIFE.tables.x, p.z-z)<r+0.35) bad.add(`${look}: someone in a café table at z ${z.toFixed(1)}`); } }
    return [...bad]; };
  /* (1) the same time, the same street */
  n++; if(JSON.stringify(lifeAt(123.4, 'evening'))!==JSON.stringify(lifeAt(123.4, 'evening'))) miss('the same time gave two streets');
  /* (2) the moods' crowds (nested, evening busiest) and the variety of the people */
  const ppl=look=>lifeAt(10, look).filter(q=>PEOPLE.includes(q.kind)), Cn={ late:ppl('late').length, after:ppl('after').length, evening:ppl('evening').length };
  n++; if(!(Cn.evening>Cn.after && Cn.after>Cn.late)) miss(`the moods' crowds: evening ${Cn.evening}, after ${Cn.after}, late ${Cn.late}`);
  { const E=lifeAt(10, 'evening'), W=E.filter(q=>[LK.walk, LK.couple, LK.dog, LK.child, LK.old].includes(q.kind)), clothes=new Set(W.map(q=>q.c%8)), umb=new Set(W.map(q=>Math.floor(q.c/8)%8)), hs=W.map(q=>q.h);
    const kinds=new Set(E.map(q=>q.kind)); for(let t=0;t<=300;t+=3) for(const q of lifeAt(t, 'evening')) kinds.add(q.kind);   /* RELEASE-1 (A): the waiting and the talking come and go — seen within five minutes */
    const none=W.filter(q=>Math.floor(q.c/8)%8>=UMB.hood).length; n+=5;
    if(clothes.size<6) miss(`only ${clothes.size} clothes colours among the walkers (6 wanted)`); if(umb.size<5 || !none) miss(`umbrella kinds ${umb.size}, without one ${none} (5 kinds and some without wanted)`);
    if(Math.max(...hs)-Math.min(...hs)<0.25) miss(`heights span only ${(Math.max(...hs)-Math.min(...hs)).toFixed(2)} m`);
    for(const [k, nm] of [[LK.child, 'a child holding a hand'], [LK.old, 'an older walker'], [LK.dog, 'a dog walker'], [LK.couple, 'a couple'], [LK.stand, 'someone standing (waiting, on a phone)'], [LK.talk, 'two talking']]) if(!kinds.has(k)) miss(`no ${nm} at Evening (within five minutes)`);
    const speeds=new Set(LIFE.lanes.map(l=>l.v)); if(speeds.size<5) miss('fewer than five walking paces');
    notes.push(`Evening: ${W.length} walkers, ${clothes.size} clothes colours, ${umb.size} umbrella kinds (${none} without), heights ${Math.min(...hs).toFixed(2)}–${Math.max(...hs).toFixed(2)} m, ${speeds.size} paces`); }
  /* (3) no collisions, every mood, and across a mood change */
  for(const look of ['late', 'evening', 'after']){ n++; const h=hits(LIFE, look, 1); if(h.length) miss(h.slice(0, 3).join('; ')); }
  n++; { const h=hits(LIFE, 'evening', 0, [[-1e9, 'late'], [100, 'evening'], [400, 'after']]); if(h.length) miss('across the moods: '+h.slice(0, 3).join('; ')); }
  n+=2; { const L2={ ...LIFE, lanes:LIFE.lanes.concat([{ ...LIFE.lanes[2], dir:-LIFE.lanes[2].dir }]) }; if(!hits(L2, 'evening', 0).some(x=>/two people meet/.test(x))) miss('CONTROL: two walkers head-on on one lane passed');
    if(!hits({ ...LIFE, lanes:LIFE.lanes.map((l, i)=>i===2 ? { ...l, x:16.1 } : l) }, 'evening', 0).some(x=>/lamp|tree/.test(x))) miss('CONTROL: a lane through the lamp line passed'); }
  /* (3b) gradual: late → evening at 100 s, evening → late at 400 s; people counted each second (alpha > 0.5) — never more than 3 more or fewer in a
     second, most of the change over 25…75 s; CONTROL the same with an instant switch */
  const ease=(L)=>{ const hist=[[-1e9, 'late'], [100, 'evening'], [400, 'late']], c=t=>lifeAt(t, 'late', [], 0, LIFE.seed, L, hist).filter(q=>PEOPLE.includes(q.kind) && q.a>0.5).length, seq=[]; for(let t=90;t<=560;t++) seq.push(c(t));
    let jump=0; for(let i=1;i<seq.length;i++) jump=Math.max(jump, Math.abs(seq[i]-seq[i-1])); const lo=seq[0], hi=Math.max(...seq), t90=seq.findIndex(v=>v>=lo+0.9*(hi-lo)); return { jump, lo, hi, t90:t90+90-100 }; };
  n+=3; { const g=ease(LIFE); if(g.jump>3) miss(`a mood change makes ${g.jump} people appear or vanish in one second`); if(!(g.t90>=20 && g.t90<=80)) miss(`90 % of the arrivals after ${g.t90} s (20…80 wanted)`);
    if(ease({ ...LIFE, instant:true }).jump<=3) miss('CONTROL: an instant switch passed «gradual»'); notes.push(`a mood change late → evening: ${g.lo} → ${g.hi} people, 90 % after ${g.t90} s, never more than ${g.jump} a second`); }
  /* (4) */
  const frames=(lag)=>{ const r=(()=>{ let s=7; return ()=>(s=(s*16807)%2147483647)/2147483647; })(), q=[], late=[]; for(let i=0;i<400;i++) q.push({ when:0.5+i*0.137+r()*0.05, kind:'chord' });
    let t=0; const seen=[]; while(t<60){ const dt=0.008+r()*0.032; t+=dt; seen.push(t); for(const e of SH.showDue(q, t-lag*0.016)){ const k=seen.findIndex(f=>f>=e.when); if(k<0 || seen.length-1!==k) late.push(e.when); } } return late.length; };
  n+=2; { const L0=frames(0); if(L0) miss(`${L0} music moments shown later than the first frame that reached them`); if(!frames(3)) miss('CONTROL: a queue three frames late passed «within one frame»'); }
  /* (5) the road beyond the last houses, hidden behind the row opposite (bent) */
  const hidden=bend=>{ const cam=[C.CAM.x, C.CAM.y, C.CAM.z], seen=[];
    for(const ze of [1300, 1400, 1500, 1600]) for(const xe of [S.kerbA+1, (S.kerbA+S.kerbB)/2, S.kerbB-1]){ const E=[xe+bend(ze), 0.5, ze]; let cov=false;
      for(let k=1;k<600 && !cov;k++){ const u=k/600, x=cam[0]+(E[0]-cam[0])*u, y=cam[1]+(E[1]-cam[1])*u, z=cam[2]+(E[2]-cam[2])*u;
        for(const [z0, z1, eaves] of C.BLOCKS.opp) if(z>=z0 && z<=z1 && z0<=S.len*0.75 && y<eaves && x>=S.opp+bend(z) && x<=S.opp+bend(z)+14){ cov=true; break; } }
      if(!cov) seen.push(`${xe.toFixed(1)}@${ze}`); } return seen; };
  n+=2; { const v=hidden(C.bendX); if(v.length) miss(`the street's end is seen at ${v.join(', ')}`); if(!hidden(()=>0).length) miss('CONTROL: the boulevard without its bend hid its end too'); }
  /* (6) RAIN-5c: a cyclist faces its way — riding away (z growing) its back, coming towards us its front, never side-on; its rear light blinks.
     CONTROL: a cyclist drawn side-on fails */
  const faces=(list)=>{ const bad=[]; for(const t of [10, 60, 200]){ const a=list(t), b=list(t+0.5); a.forEach((c, i)=>{ const dz=b[i] ? b[i].z-c.z : 0, way= Math.abs(dz)>10 ? -Math.sign(dz) : Math.sign(dz);   /* a loop's wrap seen as a big jump */
      if(c.view!==(way>0 ? 'back' : 'front')) bad.push(`a cyclist at z ${c.z.toFixed(1)} moving ${way>0 ? 'away' : 'towards us'} shows its ${c.view}`); }); } return bad; };
  n+=3; { const f=faces(t=>LF.lifeCyclists(t, 'evening')); if(f.length) miss(f.slice(0, 3).join('; ')); if(!faces(t=>LF.lifeCyclists(t, 'evening').map(c=>({ ...c, view:'side' }))).length) miss('CONTROL: a side-on cyclist passed «faces its way»');
    const bl=new Set(); for(let t=0;t<3;t+=0.05) for(const c of LF.lifeCyclists(t, 'evening')) if(c.view==='back') bl.add(c.blink); if(bl.size<2) miss('the rear light does not blink'); }
  /* (7) RAIN-5c: the step matches the speed (longer when faster: step / height grows with the lane's pace, a cadence of 1.4–2.2 steps a second — my guess: a slow tall walker near 1.5); what they
     carry and wear varies (5+ kinds, a hat or cap only without an umbrella); small groups walk together at Evening. CONTROL: one stride for every pace fails */
  const strideOk=(L)=>{ const W=lifeAt(10, 'evening', [], 0, LIFE.seed, L).filter(q=>q.kind===LK.walk && q.step), bad=[]; const byV=new Map(); for(const q of W) byV.set(q.v, (byV.get(q.v)||[]).concat([q.step/q.h]));
    const vs=[...byV.keys()].sort((a, b)=>a-b); for(let i=1;i<vs.length;i++){ const a=Math.max(...byV.get(vs[i-1])), b=Math.min(...byV.get(vs[i])); if(!(b>a-1e-9)) bad.push(`step/height ${a.toFixed(3)} at ${vs[i-1]} m/s ≥ ${b.toFixed(3)} at ${vs[i]} m/s`); }
    for(const q of W){ const cad=q.v/q.step; if(cad<1.4 || cad>2.2) bad.push(`a cadence of ${cad.toFixed(2)} steps a second`); } return [...new Set(bad)]; };
  n+=4; { const st=strideOk(LIFE); if(st.length) miss(st.slice(0, 3).join('; ')); if(!strideOk({ ...LIFE, stride:[0.42, 0] }).length) miss('CONTROL: one stride for every pace passed «the step matches the speed»');
    const W=lifeAt(10, 'evening').filter(q=>q.kind===LK.walk && q.step), acc=new Set(W.map(q=>Math.floor(q.c/256))), hatU=W.filter(q=>[3, 6].includes(Math.floor(q.c/256)) && Math.floor(q.c/8)%8<UMB.hood).length;
    if(acc.size<5) miss(`only ${acc.size} kinds of things carried or worn`); if(hatU) miss(`${hatU} walkers wear a hat under an umbrella`); if(!lifeAt(10, 'evening').some(q=>q.kind===LK.group)) miss('no small group walking together at Evening');
    notes.push(`gait: step/height ${Math.min(...W.map(q=>q.step/q.h)).toFixed(3)}–${Math.max(...W.map(q=>q.step/q.h)).toFixed(3)} with the pace; carried and worn: ${acc.size} kinds; groups at Evening: ${lifeAt(10, 'evening').filter(q=>q.kind===LK.group).length}`); }
  /* (8) RAIN-5c: the street's furniture — the signs are pictograms of the known set (no text, no brand), the walkers' signal red while the cars have green */
  n+=2; { const F0=lifeAt(10, 'evening', [], 0, LIFE.seed, LIFE, null, { signal:1 }), sg=F0.filter(q=>q.kind===LK.sign); if(!sg.length || sg.some(q=>!(q.c>=0 && q.c<LF.SIGNS.length))) miss('a sign outside the pictogram set');
    const car=F0.filter(q=>q.kind===LK.signal), walk=F0.filter(q=>q.kind===LK.walksig); if(!car.length || !walk.length || car.some(q=>q.ph<0.5) || walk.some(q=>q.ph>0.5)) miss('the crossing: the cars\' green and the walkers\' red disagree');
    notes.push(`furniture: ${sg.length} lit pictograms (${[...new Set(sg.map(q=>LF.SIGNS[q.c]))].join(', ')}), ${car.length} traffic lights, ${walk.length} pedestrian signals, ${F0.filter(q=>q.kind===LK.flag).length} little flags`); }
  notes.push(`people out: late ${Cn.late}, after ${Cn.after}, evening ${Cn.evening}`);
  return { cases:n, total:d.length, differences:d, notes }; }
/* RAIN-5d — «RAIN far life (app)»: the far life's law (apps/night/rooms/rain/pure/far.js) — the hill road's cars stay on their road (every car a point of
   the road's polyline, inside the hills' band seen by the law at least a third of the time) and never overlap (each lane's cars at least road.gap apart
   along the road, at 600 moments); the blink rates are real ones (aviation red 20–60 a minute, the tower 20–60, turn signals 60–120, the cyclist's
   rear light 1–2 Hz); the rare events seeded, at least 25 s apart and never the same kind twice in a row; the smoker's draws 10–18 s apart.
   CONTROLS: a lane holding more cars than its road can space is caught overlapping; a 10 Hz strobe is caught; a schedule with a kind twice in a
   row is caught */
async function rainFar(){ const d=[], notes=[]; let n=0; const miss=x=>d.push(x);
  const FA=await import(new URL('../apps/night/rooms/rain/pure/far.js', import.meta.url).href), C=await import(new URL('../apps/night/rooms/rain/pure/city.js', import.meta.url).href), LF=await import(new URL('../apps/night/rooms/rain/pure/life.js', import.meta.url).href);
  const L=FA.FAR_LIFE, len=FA.roadLen(), hor=C.vanishing().horizon, top=u=>FA.hillTop(u, C.sceneAt, hor);
  const overlaps=(Lx, gap=L.road.gap)=>{ let bad=0; for(let t=0;t<1200;t+=2){ const cars=FA.farCars(t, Lx); for(const a of cars) for(const b of cars){ if(a===b || a.lane!==b.lane || a.k>=b.k) continue; const ds=Math.abs(a.s-b.s), dd=Math.min(ds, len-ds); if(dd<gap-1e-9) bad++; } } return bad; };
  n+=3; { const o=overlaps(L); if(o) miss(`${o} moments with two far cars closer than ${L.road.gap} on one lane`);
    const L2={ ...L, road:{ ...L.road, lanes:L.road.lanes.map(l=>({ ...l, n:20 })) } }; if(!overlaps(L2)) miss('CONTROL: more cars on a lane than its road can space passed «no overlaps»');   // 20 a lane: spaced closer than the gap
    let seen=0, all=0; for(let t=0;t<600;t+=5) for(const c of FA.farCars(t)){ all++; const p=FA.slope(c.u, c.f, top, hor); if(p && C.sceneAt(p[0], p[1]).kind==='hills') seen++; } if(seen<all/3) miss(`the far cars are on the seen hills only ${seen} of ${all} times`); notes.push(`the hill road: ${len.toFixed(2)} long, ${FA.farCars(0).length} cars, seen ${(seen/all*100).toFixed(0)} % of the time`); }
  const rate=(f)=>{ let ch=0, prev=f(0); for(let t=0.01;t<=60;t+=0.01){ const v=f(t); if(v>prev) ch++; prev=v; } return ch; };   // rises a minute
  const within=(r, lo, hi)=>r>=lo && r<=hi;
  n+=5; { const m=L.masts.map(x=>rate(t=>FA.blink(t, x.hz, x.duty, x.ph))), tw=rate(t=>FA.blink(t, L.tower.hz, L.tower.duty)), tu=rate(t=>FA.blink(t, L.turn.hz, 0.5)), cy=rate(t=>LF.lifeCyclists(t, 'evening').reduce((a, c)=>a+(c.view==='back' ? c.blink : 0), 0));
    if(!m.every(r=>within(r, 20, 60))) miss(`aviation red ${m.join(', ')} a minute (20–60)`); if(!within(tw, 20, 60)) miss(`the tower's top ${tw} a minute`); if(!within(tu, 60, 120)) miss(`turn signals ${tu} a minute (60–120)`); if(!within(cy, 60, 120)) miss(`the cyclist's rear light ${cy} a minute`);
    if(within(rate(t=>FA.blink(t, 10, 0.5)), 20, 120)) miss('CONTROL: a 10 Hz strobe passed «a real blink rate»'); notes.push(`blinks a minute: masts ${m.join(', ')}, the tower ${tw}, turn signals ${tu}, the cyclist ${cy}`); }
  const E=FA.farEvents(7200), E2=FA.farEvents(7200), rep=L0=>L0.some((e, i)=>i && e.kind===L0[i-1].kind); n+=5;
  if(JSON.stringify(E)!==JSON.stringify(E2)) miss('the far events: the same seed gave two schedules'); if(rep(E)) miss('the far events: a kind twice in a row');
  if(E.some((e, i)=>i && e.t-(E[i-1].t+E[i-1].dur)<25-1e-9)) miss('the far events: two closer than 25 s');
  { const bad=E.slice(); bad.splice(3, 0, { ...bad[2] }); if(!rep(bad)) miss('CONTROL: a kind twice in a row passed'); }
  { const draws=[]; let prev=0; for(let u=0;u<=1;u+=0.0005){ const g=FA.smokerGlow(u, L.events.dur.smoker, 0.4); if(g>0.9 && prev<=0.9) draws.push(u*L.events.dur.smoker); prev=g; } const gaps=draws.slice(1).map((x, i)=>x-draws[i]); if(!gaps.length || gaps.some(g=>g<10-1e-6 || g>18+1e-6)) miss(`the smoker draws every ${gaps.map(g=>g.toFixed(1)).join(', ')} s`); }
  const by={}; for(const e of E) by[e.kind]=(by[e.kind]||0)+1; notes.push(`rare events in 2 h: ${Object.entries(by).map(([k, v])=>k+' '+v).join(', ')}`);
  return { cases:n, total:d.length, differences:d, notes }; }
/* RAIN-5c — «RAIN sky law (app)»: the sky's rare events (pure/sky.js) and the windows' life (pure/windows.js) — each from its seeded schedule (the same
   seed the same list; another seed another), rare (the sky: gaps of 2 minutes or more, at most 5 events in 10 minutes; the windows: 22 s or more apart),
   never the same kind back to back (the windows: never the same window either); the moon by mood (Late night a crescent, After the rain fuller, Evening
   none); the searchlight and the aircraft only inside their events. CONTROLS: a list with a kind twice in a row is caught; a schedule with 30 s gaps is
   caught as not rare */
async function rainSky(){ const d=[], notes=[]; let n=0; const miss=x=>d.push(x);
  const SK=await import(new URL('../apps/night/rooms/rain/pure/sky.js', import.meta.url).href), WN=await import(new URL('../apps/night/rooms/rain/pure/windows.js', import.meta.url).href);
  const repeats=(L, key=e=>e.kind)=>L.some((e, i)=>i && key(e)===key(L[i-1])), rare=(L, gap, per10)=>{ for(let i=1;i<L.length;i++) if(L[i].t-(L[i-1].t+L[i-1].dur)<gap-1e-9) return false; for(let t=0;t<7200;t+=60) if(L.filter(e=>e.t>=t && e.t<t+600).length>per10) return false; return true; };
  const E=SK.skyEvents(7200), E2=SK.skyEvents(7200), E3=SK.skyEvents(7200, SK.SKY.seed+1); n+=4;
  if(JSON.stringify(E)!==JSON.stringify(E2)) miss('the sky: the same seed gave two schedules'); if(JSON.stringify(E)===JSON.stringify(E3)) miss('the sky: another seed gave the same schedule');
  if(repeats(E)) miss('the sky: the same kind twice in a row'); if(!rare(E, 120, 5)) miss('the sky: events closer than 2 minutes or more than 5 in 10 minutes');
  n+=2; { const bad=E.slice(); bad.splice(2, 0, { ...bad[1], t:bad[1].t+400 }); if(!repeats(bad)) miss('CONTROL: a kind twice in a row passed'); if(rare(E.map((e, i)=>({ ...e, t:i*(e.dur+30) })), 120, 5)) miss('CONTROL: a schedule with 30 s gaps passed «rare»'); }
  n+=3; { const m=k=>SK.skyAt(10, k).moon; if(!m('late') || !(m('late').phase<0.5)) miss('Late night: no crescent'); if(!m('after') || !(m('after').phase>0.5)) miss('After the rain: no fuller moon'); if(m('evening')) miss('Evening boulevard: a moon through the overcast'); }
  n++; { let off=0; for(let t=0;t<7200;t+=2){ const S=SK.skyAt(t, 'late'); if((S.beam || S.plane) && !S.ev) off++; } if(off) miss(`the searchlight or an aircraft outside an event (${off} moments)`); }
  const W=WN.winEvents(7200), W2=WN.winEvents(7200); n+=4; if(JSON.stringify(W)!==JSON.stringify(W2)) miss('the windows: the same seed gave two schedules');
  if(repeats(W)) miss('the windows: the same kind twice in a row'); if(repeats(W, e=>Math.round(e.pick*50))) miss('the windows: the same window twice in a row'); if(!rare(W, 22, 18)) miss('the windows: events closer than 22 s');
  const gar=Array.from({ length:400 }, (_, i)=>WN.winGarland(i)).filter(Boolean).length; n++; if(!(gar>=8 && gar<=40)) miss(`${gar} garland windows of 400 (about 6 % wanted)`);
  notes.push(`the sky: ${E.length} events in 2 h (${E.filter(e=>e.kind==='beam').length} searchlight, ${E.filter(e=>e.kind==='plane').length} aircraft), shortest gap ${Math.min(...E.slice(1).map((e, i)=>e.t-E[i].t-E[i].dur)).toFixed(0)} s; the windows: ${W.length} events in 2 h, ${gar} garlands of 400`);
  return { cases:n, total:d.length, differences:d, notes }; }
async function forestBarkLayouts(){
  const d=[], notes=[]; let n=0; const miss=s=>d.push(s), W=await import(new URL('../apps/night/rooms/forest/pure/wood.js', import.meta.url).href), Lo=await import(new URL('../apps/night/rooms/forest/pure/layout.js', import.meta.url).href);
  const FW=await import(new URL('../apps/night/rooms/forest/forest-wood.js', import.meta.url).href), FR=(await import(new URL('../apps/night/rooms/forest/pure/room.js', import.meta.url).href)).FOREST_ROOM;
  const T=Lo.forestTrunks(), B=W.WOOD.bark, U=W.barkUv(T.length), M=W.barkMoss(T.length);
  const gapOf=L=>{ let g=Infinity, at=null; for(let i=0;i<L.length;i++) for(let j=i+1;j<L.length;j++){ const x=W.barkUvGap(L[i], L[j]); if(x<g){ g=x; at=[i,j]; } } return [g, at]; };
  /* (1) the mapping law */
  { const [g, at]=gapOf(U); n+=4; if(!(g>=B.uvGap)) miss(`trunks ${at} have nearly the same bark layout (gap ${g.toFixed(3)}, ${B.uvGap} wanted)`);
    const circ=x=>{ const v=Math.abs(x)%1; return Math.min(v, 1-v); }, apart=(i,j)=>Math.max(circ(U[i][0]-U[j][0]), circ(U[i][1]-U[j][1]));
    for(const [i,j] of [[0,1],[1,7]]) if(apart(i,j)<0.15) miss(`trunks ${i} and ${j} turn and lift within ${apart(i,j).toFixed(2)}`);
    const span=k=>{ const v=U.map(u=>u[k]); return (Math.max(...v)-Math.min(...v))/([1, 1, B.scale[1]-B.scale[0], 2*B.spiral][k]); };
    for(let k=0;k<4;k++) if(span(k)<0.85){ miss(`bark mapping number ${k} spans only ${span(k).toFixed(2)} of its range`); break; }
    if(JSON.stringify(W.barkUv(T.length))!==JSON.stringify(U)) miss('two draws differ');
    n++; if(gapOf(U.map(()=>U[0]))[0]>=B.uvGap) miss('CONTROL: one mapping for every trunk passes the gap judgement');
    notes.push(`bark mappings: ${T.length} trunks, the smallest gap ${g.toFixed(3)} (trunks ${at}; ${B.uvGap} wanted); trunks 0 / 1 (the two in the light) turn ${U[0][0].toFixed(2)} / ${U[1][0].toFixed(2)}, lift ${U[0][1].toFixed(2)} / ${U[1][1].toFixed(2)}, scale ${U[0][2].toFixed(2)} / ${U[1][2].toFixed(2)}, spiral ${U[0][3].toFixed(2)} / ${U[1][3].toFixed(2)}; CONTROL one for all: gap 0`); }
  /* (2) no two trunks share a moss or lichen layout — exact: each piece's field is the noise at its own region (q.y + of, of = i × offStep cells);
     two regions at least one cell apart share no lattice cell, and the look's hash (forest-wood.js h28) has no near-repeat at any shift between two
     trunks (each octave's multiple of it): over a 24 × 24 window of cells the shifted hash correlates < 0.5 with the unshifted one (576 cells:
     chance stays near ±0.15). CONTROL a weak hash (one linear term per axis: 0.07217 × 97 ≈ 7.0005) at a shift of 97 cells correlates > 0.5; CONTROL two
     trunks given the same numbers share a region. */
  { const fr=x=>x-Math.floor(x), h28=(x,y)=>{ const a=25*fr(x*0.3183099+0.71), b=25*fr(y*0.3183099+0.113); return fr(a*b*(a+b)); };
    const hWeak=(x,y)=>fr(x*0.1031+y*0.07217);
    const cor=(a,b)=>{ const k=a.length, ma=a.reduce((s,v)=>s+v,0)/k, mb=b.reduce((s,v)=>s+v,0)/k; let sab=0, saa=0, sbb=0; for(let i=0;i<k;i++){ const x=a[i]-ma, y=b[i]-mb; sab+=x*y; saa+=x*x; sbb+=y*y; } return sab/Math.sqrt(saa*sbb||1); };
    const win=(h, dy)=>{ const v=[]; for(let x=0;x<24;x++) for(let y=0;y<24;y++) v.push(h(x, y+dy)); return v; }, base=win(h28, 0);
    const of=M.map(m=>m[5]); let gap=Infinity, gat=null, worst=-1, wat=null; n+=2;
    for(let i=0;i<of.length;i++) for(let j=i+1;j<of.length;j++){ const dlt=Math.abs(of[i]-of[j]); if(dlt<gap){ gap=dlt; gat=[i,j]; }
      for(const k of [1, 2, 3, 4, 6]){ const s=Math.round(dlt*k), c=cor(base, win(h28, s)); if(c>worst){ worst=c; wat=[i, j, k, s]; } } }
    if(!(gap>=1)) miss(`trunks ${gat}: their moss regions are ${gap.toFixed(2)} cells apart (≥ 1 wanted)`);
    if(!(worst<0.5)) miss(`the hash nearly repeats between trunks ${wat.slice(0,2)} (octave ×${wat[2]}, ${wat[3]} cells): correlation ${worst.toFixed(2)}`);
    const minGap=L=>{ let g=Infinity; for(let i=0;i<L.length;i++) for(let j=i+1;j<L.length;j++) g=Math.min(g, Math.abs(L[i]-L[j])); return g; }, two=of.slice(); two[1]=two[0];
    const weak97=cor(win(hWeak, 0), win(hWeak, 97)), same=minGap(two); n+=2;
    if(!(weak97>0.5)) miss(`CONTROL: a weak hash at 97 cells correlates only ${weak97.toFixed(2)} — the judgement cannot fail`);
    if(same>=1) miss('CONTROL: two trunks given the same numbers pass the region judgement');
    notes.push(`moss and lichen layouts: the trunks' regions at least ${gap.toFixed(2)} cells apart (trunks ${gat}), the two in the light ${Math.abs(of[0]-of[1]).toFixed(2)}; the hash at every shift between two trunks and its octaves (${(of.length*(of.length-1)/2)*5} shifts) correlates at most ${worst.toFixed(2)}; CONTROL a weak hash at 97 cells ${weak97.toFixed(2)}, the same numbers 0 cells apart`); }
  /* (3) the merged wood's pieces */
  { const P=W.woodPlaces(FR.levels.full, T), k=P.roots.length+P.logs.length+P.stumps.length+P.snags.length+P.twigs.length+1, WP=W.woodPieces('wood'), LP=W.woodPieces('limbs'); n+=3;
    if(k>B.pieces.n) miss(`the merged wood has ${k} pieces, the list ${B.pieces.n}`);
    const key=r=>r.map(v=>v.toFixed(6)).join(), tk=new Set(M.map(key).concat(U.map(key))), shared=[...WP.moss.slice(0,k), ...WP.uv.slice(0,k)].filter(r=>tk.has(key(r))).length;
    if(shared) miss(shared+' merged-wood rows equal a trunk\'s');
    const [g]=gapOf(WP.uv.slice(0,k)); if(!(g>0.02)) miss(`two merged-wood pieces share a bark layout (gap ${g.toFixed(3)})`);
    n++; if(key(LP.moss[0])===key(WP.moss[0]) || key(LP.uv[0])===key(WP.uv[0])) miss('CONTROL: the limbs\' list is the wood\'s');
    notes.push(`the merged wood at Detailed: ${k} pieces (roots ${P.roots.length}, logs ${P.logs.length}, stumps ${P.stumps.length}, dead trees ${P.snags.length}, branches ${P.twigs.length}, fungi 1), each its own moss and bark mapping (smallest mapping gap ${g.toFixed(3)}), none a trunk's; the limbs their own list`); }
  /* (4) what the look is made of */
  { const judge=src=>{ const why=[]; if(/#else/.test(src)) why.push('a bark-only branch'); if(/atan\(wn\.z, *wn\.x\)/.test(src)) why.push('a world-angle coordinate');
      if(!/vBk7\.x/.test(src) || !/vBk7b\.x/.test(src) || !/vMU7/.test(src)) why.push('not the piece\'s own numbers'); if(!/float lf=[^;]*vp8/.test(src) || /float lic=[^;]*vn7/.test(src)) why.push('the lichen not from vp8'); return why; };
    const w=judge(FW.lookSrc()); n++; if(w.length) miss('the look: '+w.join(', '));
    const OLD=`float lic=smoothstep(0.64, 0.76, vn7(vec2(ang*4.0+wp.x*0.5, wp.y*3.2+wp.z*0.5)))*smoothstep(0.8, 2.0, above); ang=atan(wn.z, wn.x);`;
    n++; if(!judge(OLD).length) miss('CONTROL: the old lichen line passes the look judgement');
    notes.push(`the look: moss and lichen from each piece's own numbers on the bark and the merged wood alike, no world-angle coordinate, the lichen from vp8; CONTROL the old lichen line is caught (${judge(OLD).join(', ')})`); }
  return { cases:n, total:d.length, differences:d, notes };
}
/* NIGHT-8b: THE GREEN FIREFLIES COME TO THE PLAYING LIGHT (apps/night/rooms/forest/pure/fireflies.js) — the user: they used to circle it now and
   then; only the moths did. The cause: in the nearest depth band the light stands at z ≈ 3.3, inside the flies' wrap box's near end (3.5), so
   every orbit wrapped away. The law's 35 flies (the medium level), a light at depth 0, 0.15 and 0.5 on the aisle, a note every 1.5 s (held
   0.8 s) or no notes, 100 s with forest.js's own easing: the mean number of flies seen round the light from the eye (within 25° of it, at most
   3.5 m behind it) — playing ≥ 3 at every depth, idle ≥ 1; CONTROL the old law (FOREST_FLIES.edge off) brings fewer than 3 at depth 0. */
async function forestFliesVisit(){
  const d=[], notes=[]; let n=0; const miss=s=>d.push(s), F=await import(new URL('../apps/night/rooms/forest/pure/fireflies.js', import.meta.url).href);
  const eye=[0,1.55,5.5], C=F.FOREST_FLIES;
  const visit=(d01, notesOn)=>{ const fl=F.fliesInit(35), dt=1/30, Lz=eye[2]-F.depthDistance(d01), MM=C.melody, ME=MM.ease; let music=0, gather=0, rel=0, holdE=0, rateE=0, last=-9, seen=0, frames=0; const noteT=[];
    for(let t=0;t<100;t+=dt){ let held=0; if(notesOn){ if(t-last>=1.5){ last=t; music=Math.min(1.5, music+0.21); noteT.push(t); } if(t-last<0.8) held=t-last; }
      while(noteT.length && noteT[0]<=t-MM.rate.window) noteT.shift(); const hT=F.holdK(held), rT=F.rateK(noteT, t);
      holdE+=(hT-holdE)*(1-Math.exp(-dt/(hT>holdE ? ME.holdIn : ME.holdOut))); rateE+=(rT-rateE)*(1-Math.exp(-dt/(rT>rateE ? ME.rateIn : ME.rateOut)));
      const playing=music>0.15 || holdE>0.25; gather+=((playing?1:0)-gather)*(1-Math.exp(-dt/(playing?2.5:7))); rel= playing ? gather : rel*Math.exp(-dt/10);
      const L={ x:0, y:1.5, z:Lz, on:1, call:playing ? gather : 0, scatter:playing ? 0 : rel, hold:holdE, rate:rateE }; F.fliesStep(fl, [L], dt, t, 1, null); music*=Math.exp(-dt/1.8);
      if(t>20){ const lv=[L.x-eye[0], L.y-eye[1], L.z-eye[2]], ll=Math.hypot(...lv); let k=0;
        for(const q of fl){ const v=[q.p[0]-eye[0], q.p[1]-eye[1], q.p[2]-eye[2]], vl=Math.hypot(...v); if((v[0]*lv[0]+v[1]*lv[1]+v[2]*lv[2])/(vl*ll)>Math.cos(25*Math.PI/180) && vl<ll+3.5) k++; }
        seen+=k; frames++; } }
    return seen/frames; };
  const res=[];
  for(const d01 of [0, 0.15, 0.5]){ const p=visit(d01, true), i=visit(d01, false); n+=2; res.push(`depth ${d01}: ${p.toFixed(1)} playing, ${i.toFixed(1)} idle`);
    if(!(p>=3)) miss(`depth ${d01}: only ${p.toFixed(2)} flies come round the playing light (3 wanted)`); if(!(i>=1)) miss(`depth ${d01}: only ${i.toFixed(2)} round the idle light (1 wanted)`); }
  { const keep=C.edge; let old; try{ C.edge=-1e9; old=visit(0, true); } finally{ C.edge=keep; } n++;
    if(old>=3) miss(`CONTROL: the old law brings ${old.toFixed(2)} flies to a near light — the judgement cannot fail`); else res.push(`CONTROL the old law at depth 0: ${old.toFixed(2)}`); }
  notes.push('flies seen round the light: '+res.join('; '));
  return { cases:n, total:d.length, differences:d, notes };
}

/* NIGHT-9: THE GROUND'S RELIEF (pure/fireflies.js forestGround + RELIEF, pure/relief.js) — (1) mounds and hollows: over 40 × 40 m outside
   the aisle the relief term alone spans ≥ 0.2 m with ≥ 6 local tops and ≥ 6 hollows on a 1-m grid; inside the aisle it is half as high;
   (2) the aisle's edge is smooth: walking across it in 1-cm steps no step exceeds 1 cm — CONTROL the old law (×0.35 inside a box) steps ≥ 5 cm;
   (3) forest-wood.js gnd7 carries the same constants (its text built from RELIEF); (4) root bulges: on a made-up grid round a trunk of r 0.4 the
   ground rises r·k at the foot, nothing 3 reaches away, and not at all where the stream is near; (5) occlusion: a bowl's bottom is darker than
   its rim, a flat open grid is 1 everywhere — CONTROL — a trunk darkens its foot, and nothing falls under AO.min. */
async function forestRelief(){
  const d=[], notes=[]; let n=0; const miss=s=>d.push(s), F=await import(new URL('../apps/night/rooms/forest/pure/fireflies.js', import.meta.url).href), RL=await import(new URL('../apps/night/rooms/forest/pure/relief.js', import.meta.url).href);
  const R=F.RELIEF, rel=(x,z)=>R.a*Math.sin(0.83*x+0.41*z+1.3)*Math.sin(0.57*z-0.29*x+0.4)+R.b*Math.sin(1.9*x-1.3*z+2.1)*Math.cos(1.6*z+0.7*x);
  { let lo=Infinity, hi=-Infinity, tops=0, pits=0; const g=(x,z)=>rel(x,z);
    for(let x=-30;x<=-10;x+=1) for(let z=-30;z<=10;z+=1){ const v=g(x,z); lo=Math.min(lo,v); hi=Math.max(hi,v); const nb=[g(x+1,z),g(x-1,z),g(x,z+1),g(x,z-1)]; if(nb.every(w=>w<v)) tops++; if(nb.every(w=>w>v)) pits++; }
    n+=2; if(!(hi-lo>=0.2)) miss(`the relief spans only ${(hi-lo).toFixed(3)} m`); if(tops<6 || pits<6) miss(`${tops} tops and ${pits} hollows (6 of each wanted)`);
    const inA=F.forestGround(0,-5)-(0.28*Math.sin(0)*Math.cos(-5*0.27)+0.14*Math.sin(-3))*0.35; n++; if(Math.abs(inA-rel(0,-5)*R.aisle)>1e-9) miss('the aisle does not take half the relief');
    notes.push(`relief: ${(hi-lo).toFixed(2)} m span, ${tops} tops, ${pits} hollows over 20 × 40 m (1-m grid); half as high in the aisle`); }
  { const old=(x,z)=>{ let y=0.28*Math.sin(x*0.3)*Math.cos(z*0.27)+0.14*Math.sin(x*0.9+z*0.6); if(Math.abs(x)<6 && z>-14 && z<5) y*=0.35; return y; };
    const worst=f=>{ let m=0; for(const z of [-10,-5,0,3]) for(let x=4;x<8;x+=0.01) m=Math.max(m, Math.abs(f(x+0.01,z)-f(x,z))); return m; };
    const a=worst(F.forestGround), b=worst(old); n+=2; if(!(a<=0.01)) miss(`the aisle's edge steps ${a.toFixed(3)} m in 1 cm`); if(!(b>=0.05)) miss(`CONTROL: the old law's step is only ${b.toFixed(3)} m`);
    notes.push(`the aisle's edge: the largest 1-cm step ${(a*1000).toFixed(1)} mm (CONTROL the old law ${(b*100).toFixed(1)} cm)`); }
  { const W=await import(new URL('../apps/night/rooms/forest/forest-wood.js', import.meta.url).href).catch(()=>null); n++;
    const src=W && W.gnd7Src ? W.gnd7Src() : null, f=v=>Number(v).toFixed(4);
    if(!src || ![f(R.a), f(R.b), f(-R.edge), f(1-R.aisle)].every(c=>src.includes(c)) || !/0\.65\*m/.test(src)) miss('forest-wood.js gnd7 does not carry the relief law (constants missing)'); }
  { const grid=(N, step, h)=>{ const X=[], Z=[], Y=[]; for(let r=0;r<=N;r++) for(let c=0;c<=N;c++){ X.push((c-N/2)*step); Z.push((r-N/2)*step); Y.push(h((c-N/2)*step, (r-N/2)*step)); }
      return { count:X.length, getX:i=>X[i], getZ:i=>Z[i], getY:i=>Y[i], setY:(i,v)=>{ Y[i]=v; }, Y }; };
    const g=grid(60, 0.1, ()=>0), add=RL.groundRoots(g, [[0,0,0.4]]), at=(x,z)=>{ const c=Math.round(x/0.1)+30, r=Math.round(z/0.1)+30; return g.Y[r*61+c]; }; n+=3;
    if(Math.abs(at(0,0)-0.4*RL.ROOTS.k)>1e-6) miss(`the bulge at the foot is ${at(0,0).toFixed(4)} (${(0.4*RL.ROOTS.k).toFixed(4)} wanted)`);
    if(Math.abs(at(2.9,0))>1e-3) miss('the bulge reaches 3 m out');
    const g2=grid(60, 0.1, ()=>0); RL.groundRoots(g2, [[0,0,0.4]], ()=>0.1); if(g2.Y.some(v=>v!==0)) miss('a bulge rises in the stream');
    void add; }
  { const bowl=(x,z)=>0.3*(x*x+z*z)/9, gB={ count:61*61 }; const X=[], Z=[], Y=[]; for(let r=0;r<=60;r++) for(let c=0;c<=60;c++){ X.push((c-30)*0.1); Z.push((r-30)*0.1); Y.push(-0.3*Math.exp(-(((c-30)*0.1)**2)-(((r-30)*0.1)**2))); }
    const P={ count:X.length, getX:i=>X[i], getZ:i=>Z[i], getY:i=>Y[i] }, ao=RL.groundOcclusion(P, 60, []), mid=ao[30*61+30], rim=ao[5*61+5];
    const flat={ count:X.length, getX:i=>X[i], getZ:i=>Z[i], getY:()=>0 }, af=RL.groundOcclusion(flat, 60, []), at=RL.groundOcclusion(flat, 60, [[0,0,0.4]]); n+=4;
    if(!(mid<rim-0.05)) miss(`a hollow's bottom ${mid.toFixed(3)} is not darker than its rim ${rim.toFixed(3)}`);
    if(af.some(v=>v!==1)) miss('CONTROL: a flat open ground is not 1 everywhere');
    if(!(at[30*61+35]<0.8)) miss(`a trunk's foot is not darker (${at[30*61+35].toFixed(3)})`);
    if([...ao, ...at].some(v=>v<RL.AO.min-1e-9)) miss('an occlusion under the minimum');
    notes.push(`occlusion: a hollow's bottom ${mid.toFixed(2)} against its rim ${rim.toFixed(2)}; a trunk's foot ${at[30*61+35].toFixed(2)}; flat open ground 1`); void bowl; void gB; }
  return { cases:n, total:d.length, differences:d, notes };
}
/* NIGHT-9: THE STREAM'S FLOW (pure/water.js) — the width along the stream stays in its range and is smooth (no jump over 0.01 between
   1/2000 steps), varying by ≥ 0.25; on level ground speed × width = 1 (the same water through every section) wherever the speed is within its
   bounds, so the narrows are the fast places — CONTROL a constant width would give one speed (its speed range 0); a falling bed is faster;
   repeatable. */
async function forestWaterFlow(){
  const d=[], notes=[]; let n=0; const miss=s=>d.push(s), W=await import(new URL('../apps/night/rooms/forest/pure/water.js', import.meta.url).href), WF=W.WATER_FLOW;
  let lo=Infinity, hi=-Infinity, jump=0, bad=0, prev=W.waterWidth(0), sLo=Infinity, sHi=-Infinity;
  for(let k=0;k<=2000;k++){ const u=k/2000, w=W.waterWidth(u), s=W.waterSpeed(u, 0); lo=Math.min(lo,w); hi=Math.max(hi,w); jump=Math.max(jump, Math.abs(w-prev)); prev=w; sLo=Math.min(sLo,s); sHi=Math.max(sHi,s);
    if(s>WF.speed[0] && s<WF.speed[1] && Math.abs(s*w-1)>1e-9) bad++; }
  n+=5; if(lo<WF.width[0]-1e-9 || hi>WF.width[1]+1e-9) miss(`the width leaves its range: ${lo.toFixed(3)}…${hi.toFixed(3)}`);
  if(!(hi-lo>=0.25)) miss(`the width varies only ${(hi-lo).toFixed(3)}`); if(jump>0.01) miss(`the width jumps ${jump.toFixed(4)} between neighbouring steps`);
  if(bad) miss(`${bad} places where speed × width ≠ 1 on level ground`); if(!(W.waterSpeed(0.5, 0.1)>W.waterSpeed(0.5, 0))) miss('a falling bed is not faster');
  { n++; const ctlW=1, ctl=[0,0.25,0.5,0.75,1].map(()=>1/ctlW); if(Math.max(...ctl)-Math.min(...ctl)!==0) miss('CONTROL: a constant width gave more than one speed'); if(!(sHi-sLo>0.3)) miss(`the speed varies only ${(sHi-sLo).toFixed(3)} (a constant width would give 0)`); }
  notes.push(`width ${lo.toFixed(2)}…${hi.toFixed(2)} × the half-width, speed ${sLo.toFixed(2)}…${sHi.toFixed(2)} on level ground (narrows fast, pools slow); the largest step ${jump.toFixed(4)}`);
  return { cases:n, total:d.length, differences:d, notes };
}

/* NIGHT-15: KEEP NIGHT'S FILES (apps/night/pure/persist.js) — asked once, never where it prompts: no API, already kept, asked before and Firefox
   (desktop and iOS) are skipped; Chrome, Safari and an Android phone are asked; the «Measure this device» line; the wiring (main.js asks after the
   camera first runs, shell.js prints the line). CONTROL: a law that forgets Firefox asks it. */
async function nightPersist(){
  const d=[], notes=[]; let n=0; const ok=(what, c)=>{ n++; if(!c) d.push(what); };
  const P=await import(new URL('../apps/night/pure/persist.js', import.meta.url).href), fs=await import('node:fs');
  const FF='Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:132.0) Gecko/20100101 Firefox/132.0', FFI='Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) FxiOS/132.0 Mobile/15E148 Safari/605.1.15';
  const CH='Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36', SAF='Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1';
  const AND='Mozilla/5.0 (Linux; Android 14; 22111317PG) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Mobile Safari/537.36';
  const base={ api:true, persisted:false, stored:null };
  for(const ua of [CH, SAF, AND]) ok('a browser that decides by itself is not asked: '+ua.slice(0,40), P.persistPlan({ ...base, ua }).ask===true);
  for(const ua of [FF, FFI]) ok('Firefox is asked though it would prompt: '+ua.slice(-30), P.persistPlan({ ...base, ua }).ask===false);
  ok('no API → asked', P.persistPlan({ ...base, api:false, ua:CH }).ask===false);
  ok('already kept → asked', P.persistPlan({ ...base, persisted:true, ua:CH }).ask===false);
  ok('asked before → asked again', P.persistPlan({ ...base, stored:{ at:'2026-11-15', ok:false }, ua:CH }).ask===false);
  ok('the line, granted', P.persistLine(true, { at:'2026-11-15T10:00:00Z', ok:true })==='storage kept: yes · asked 2026-11-15: granted');
  ok('the line, not asked', P.persistLine(false, null)==='storage kept: no · not asked');
  { const forgets=env=>(env.api && !env.persisted && !env.stored) ? { ask:true } : { ask:false }; n++; if(forgets({ ...base, ua:FF }).ask!==true) d.push('CONTROL: a law without the prompt rule did not ask Firefox — the Firefox case cannot fail'); else notes.push('CONTROL: a law without the prompt rule asks Firefox — caught by the Firefox cases'); }
  { const m=fs.readFileSync(new URL('../apps/night/main.js', import.meta.url), 'utf8'), sh=fs.readFileSync(new URL('../apps/night/shell.js', import.meta.url), 'utf8');
    ok('main.js does not ask after the camera first runs (onCamera → persistSoon)', /onCamera:\(\)=>\{[^}]*persistSoon\(\)/.test(m));
    ok('«Measure this device» does not print the storage line', /await persistInfo\(\)\]\.join/.test(sh)); }
  return { cases:n, total:d.length, differences:d, notes };
}
/* NIGHT-11 part 2: IN-APP BROWSERS (apps/night/pure/inapp.js) on made-up devices — the messengers' own browsers (named, or a bare web view) are
   recognised, real browsers and the home-screen app are not; the device words (phone or computer); a camera refusal faster than a person could
   answer counts as «refused without asking» (CONTROL: a law that ignores the missing «Safari/» would pass an iOS web view as Safari). */
async function nightInApp(){
  const d=[], notes=[]; let n=0; const ok=(what, c)=>{ n++; if(!c) d.push(what); };
  const { inAppOf, quickDeny, QUICK_DENY_MS }=await import(new URL('../apps/night/pure/inapp.js', import.meta.url).href);
  const SAF='Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1';
  const WKV='Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148';
  const AND='Mozilla/5.0 (Linux; Android 14; 22111317PG) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Mobile Safari/537.36';
  const AWV='Mozilla/5.0 (Linux; Android 14; 22111317PG; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/126.0.0.0 Mobile Safari/537.36';
  const WIN='Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36';
  const C=[['iPhone Safari', { ua:SAF, platform:'iPhone', touch:5 }, null, 'ios'], ['Chrome on iPhone', { ua:SAF.replace('Version/17.5','CriOS/126.0'), platform:'iPhone', touch:5 }, null, 'ios'],
    ['the home-screen app on iPhone', { ua:WKV, platform:'iPhone', touch:5, standalone:true }, null, 'ios'], ['Android Chrome', { ua:AND, touch:5 }, null, 'android'], ['Windows Chrome', { ua:WIN }, null, 'other'],
    ['Instagram on iPhone', { ua:WKV+' Instagram 300.0.0.0 (iPhone14,5; iOS 17_5)', platform:'iPhone', touch:5 }, 'instagram', 'ios'], ['Facebook on iPhone', { ua:WKV+' [FBAN/FBIOS;FBAV/450.0]', platform:'iPhone', touch:5 }, 'facebook', 'ios'],
    ['Facebook on Android', { ua:AWV+' [FB_IAB/FB4A;FBAV/450.0;]', touch:5 }, 'facebook', 'android'], ['Instagram on Android', { ua:AWV+' Instagram 300.0.0.0 Android', touch:5 }, 'instagram', 'android'],
    ['Telegram on Android', { ua:AWV+' Telegram-Android/10.14.5', touch:5 }, 'telegram', 'android'], ['WhatsApp on Android', { ua:AWV+' WhatsApp/2.24', touch:5 }, 'whatsapp', 'android'],
    ['a bare web view on Android (Telegram without its name)', { ua:AWV, touch:5 }, 'webview', 'android'], ['a bare web view on iPhone', { ua:WKV, platform:'iPhone', touch:5 }, 'webview', 'ios'],
    ['LINE', { ua:AWV+' Line/13.1.0', touch:5 }, 'line', 'android'], ['WeChat', { ua:AWV+' MicroMessenger/8.0.47', touch:5 }, 'wechat', 'android'], ['TikTok', { ua:AWV+' musical_ly_2023', touch:5 }, 'tiktok', 'android']];
  for(const [name, env, app, os] of C){ const r=inAppOf(env); ok(`${name}: ${JSON.stringify(r)} (wanted app ${app}, ${os})`, r.app===app && r.inApp===!!app && r.os===os && r.phone===(os!=='other')); }
  ok('nothing known reads as a browser', !inAppOf({}).inApp && inAppOf({}).os==='other');
  ok('a refusal at once is not «without asking»', quickDeny('NotAllowedError', 40)); ok('a refusal after 2 s counts as «without asking»', !quickDeny('NotAllowedError', 2000));
  ok('another error counts as a refusal', !quickDeny('NotReadableError', 40)); ok('an unknown time counts', !quickDeny('NotAllowedError', NaN));
  { const noSafariTest=e=>/iPhone/.test(e.ua) && /AppleWebKit/.test(e.ua); ok('CONTROL: a law without the «Safari/» test tells Safari from a web view', noSafariTest({ ua:SAF })!==!!inAppOf({ ua:SAF, platform:'iPhone', touch:5 }).inApp); }
  notes.push(`${C.length} made-up devices: ${C.filter(c=>c[2]).length} in-app browsers recognised, ${C.filter(c=>!c[2]).length} browsers left alone; «without asking» below ${QUICK_DENY_MS} ms`);
  return { cases:n, total:d.length, differences:d, notes };
}
/* NIGHT-11 part 4: THE COACHING LINE's law (apps/night/pure/coach.js) on a made-up first session with exact times: «Raise a hand» at once, «Touch
   your thumb…» 0.5 s after the hand, the first note ends it; the other fingers after 30 s of playing, near / far after 60 s, the effects hint when the
   second hand comes, the calibration offer and the home-screen hint after the first minute, one at a time with their gaps; nothing before the
   first note but the first two; a returning visit (everything seen) shows nothing; a stale stored list reads as nothing seen. The order judge
   passes this session; CONTROLS: the old order (the calibration offer and the cards before the first note) and a hint shown twice must fail it. */
async function nightCoachLaw(){
  const d=[], notes=[]; let n=0; const ok=(what, c)=>{ n++; if(!c) d.push(what); };
  const { coachNew, coachStep, coachSeen, coachOrderOk, COACH }=await import(new URL('../apps/night/pure/coach.js', import.meta.url).href);
  /* a session: from t=0 the room is ready; the hand at 3 s; the first note at 6 s; playing on; the second hand 50–58 s */
  const run=(seen, o={})=>{ let st=coachNew(seen); const log=[], DT=100; let cur=null; const mk=[];
    for(let t=0;t<=150e3;t+=DT){ const hand=t>=3000, x={ now:t, dt:DT, ready:true, hands:hand ? (t>=50e3 && t<58e3 ? 2 : 1) : 0, play:hand, second:t>=50e3 && t<58e3, note:t===6000 || (t>6000 && t%2000===0),
        calDue:o.calDue!==false, homeDue:!!o.homeDue, paused:!!(o.pauseAt && t>=o.pauseAt[0] && t<o.pauseAt[1]) };
      if(x.note) log.push({ t, kind:'note' });
      const r=coachStep(st, x); st=r.st; mk.push(...r.mark); if(r.show!==cur){ cur=r.show; if(cur) log.push({ t, kind:'show', id:cur }); } }
    return { log, shows:log.filter(e=>e.kind==='show').map(e=>`${e.id}@${e.t}`), mark:mk, st }; };
  const A=run([], { homeDue:true });
  const want=['raise@0','pinch@3500','fingers@36000','fx@50000','depth@66000','calib@77500','home@96000'];
  ok(`a first session: ${A.shows.join(' ')} (wanted ${want.join(' ')})`, A.shows.join()===want.join());
  ok('the order judge fails the law\'s own session: '+coachOrderOk(A.log).join('; '), coachOrderOk(A.log).length===0);
  ok('remembered: '+A.mark.join(), A.mark.join()==='raise,pinch,fingers,fx,depth,home');
  { const B=run(A.st.seen, { homeDue:true, calDue:false }); ok('a returning visit showed '+B.shows.join(' '), B.shows.length===0); }
  { const C=run([], { pauseAt:[60e3, 140e3] }); ok('the calibration offer while detection is paused: '+C.shows.join(' '), !C.shows.some(s=>s.startsWith('calib@') && +s.split('@')[1]<140e3)); }
  ok('a stale stored list reads as seen', coachSeen('{not json').length===0 && coachSeen('"raise"').length===0 && coachSeen('["raise","zz",7,"raise"]').join()==='raise' && coachSeen(null).length===0);
  { const old=[{ t:2000, kind:'cal' }, { t:9000, kind:'card' }, { t:30000, kind:'note' }]; ok('CONTROL: the old order (calibration and cards first) passes the judge', coachOrderOk(old).length===2); }
  { const twice=[...A.log, { t:140e3, kind:'show', id:'fingers' }]; ok('CONTROL: a hint shown twice passes the judge', coachOrderOk(twice).length===1); }
  notes.push(`first session: ${A.shows.join(' · ')} (ms); fingers after ${COACH.fingersMs/1000} s of playing, depth after ${COACH.depthMs/1000} s`);
  return { cases:n, total:d.length, differences:d, notes };
}
/* NIGHT-11 part 5: THE PIXEL BUDGET (apps/night/pure/pixels.js). The laptop (1366 × 768, one device pixel per CSS pixel) keeps today's numbers exactly at
   both levels, and so does every screen with one device pixel per CSS pixel (CONTROL); a phone in portrait (390 × 844 at 2.75) gets about 430 × 930 at
   Standard (CONTROL: today's law gives it 234 × 506); a hi-dpi laptop stays where it was; a phone driving a large display as a monitor follows that
   display; the guard's steps never go below today's law; the guard lowers after 4 s too low, raises after 20 s comfortably good, and holds after a
   raise that went bad. */
async function nightPixels(){
  const d=[], notes=[]; let n=0; const ok=(what, c)=>{ n++; if(!c) d.push(what); };
  const P=await import(new URL('../apps/night/pure/pixels.js', import.meta.url).href), B=(w,h,dpr,l,k=0)=>P.bufferOf(w,h,P.sceneRatio(w,h,dpr,l,k)).join('×');
  ok('the laptop at Standard: '+B(1366,768,1,'reduced'), B(1366,768,1,'reduced')==='819×460' && P.sceneRatio(1366,768,1,'reduced')===0.6);
  ok('the laptop at Detailed: '+B(1366,768,1,'full'), P.sceneRatio(1366,768,1,'full')===0.85);
  for(const [w,h] of [[1280,800],[1366,657],[800,600],[1920,1080],[390,844]]) for(const l of ['reduced','full']) ok(`a ${w}×${h} screen at one device pixel per CSS pixel moved (${l})`, P.sceneRatio(w,h,1,l)===P.ratioOld(1,l));
  ok('a zoomed-out screen (0.8) moved', P.sceneRatio(1366,768,0.8,'reduced')===0.8*0.6);
  const ph=B(390,844,2.75,'reduced'); ok('a phone in portrait at Standard: '+ph+' (about 430 × 930)', /^4(2\d|3\d)×9(2\d|3\d)$/.test(ph));
  ok('CONTROL: today\'s law gives the phone about 430 × 930', P.bufferOf(390,844,P.ratioOld(2.75,'reduced')).join('×')!==ph);
  notes.push(`phone 390×844 at 2.75: Standard ${ph} (before ${P.bufferOf(390,844,P.ratioOld(2.75,'reduced')).join('×')}), Detailed ${B(390,844,2.75,'full')} (before ${P.bufferOf(390,844,P.ratioOld(2.75,'full')).join('×')}); laptop ${B(1366,768,1,'reduced')} / ${B(1366,768,1,'full')}`);
  ok('a hi-dpi laptop (1440×900 at 2) moved at Standard', P.sceneRatio(1440,900,2,'reduced')===0.6);
  ok('above the device pixels', P.sceneRatio(200,300,1.5,'full')===1.5);
  ok('a phone as a monitor (1920×1080 at 1) does not follow the display', P.sceneRatio(1920,1080,1,'reduced')===0.6);
  { const k=P.stepsOf(390,844,2.75,'reduced'); ok('the guard has no steps on the phone', k>0); ok('a guard step went below today\'s law', P.sceneRatio(390,844,2.75,'reduced',k+3)===P.ratioOld(2.75,'reduced'));
    ok('the guard has steps on the laptop', P.stepsOf(1366,768,1,'reduced')===0 && P.stepsOf(1366,768,1,'full')===0); notes.push(`guard steps on the phone at Standard: ${k}`); }
  { let s=P.guardNew(); const bad={ fps:12, cap:30, det:10, cam:30 }, good={ fps:29, cap:30, det:10, cam:30 };
    for(let t=1;t<=3;t++) s=P.guardNext(s, { ...bad, t }, 3); ok('lowered before 4 s', s.step===0); s=P.guardNext(s, { ...bad, t:4 }, 3); ok('not lowered after 4 s too low', s.step===1);
    for(let t=5;t<=8;t++) s=P.guardNext(s, { fps:29, cap:30, det:2, cam:30, t }, 3); ok('slow hand detection did not lower', s.step===2);
    for(let t=9;t<=28;t++) s=P.guardNext(s, { ...good, t }, 3); ok('not raised after 20 s good', s.step===1);
    for(let t=29;t<=32;t++) s=P.guardNext(s, { ...bad, t }, 3); ok('the raise that went bad not lowered again with a hold', s.step===2 && s.holdTo>=32+100);
    for(let t=33;t<=80;t++) s=P.guardNext(s, { ...good, t }, 3); ok('raised again inside the hold', s.step===2);
    for(let t=1;t<=20;t++) s=P.guardNext(s, { ...bad, t:200+t }, 3); ok('past the steps it has', s.step===3);
    let z=P.guardNew(); for(let t=1;t<=30;t++) z=P.guardNext(z, { ...bad, t }, 0); ok('the laptop (no steps) was lowered', z.step===0); }
  return { cases:n, total:d.length, differences:d, notes };
}
/* NIGHT-10: THE CAMERAS' NAMES (apps/night/pure/camera.js) — a phone: front and back cameras read «Front» / «Back» (a second back camera
   «Back 2»), one of unknown facing by its name; a computer: device names without hardware numbers («HD Webcam (046d:0825)» → «HD Webcam»);
   labels empty before the permission → «Camera 1», «Camera 2»; never an id in a name; the phone hint from the browser (Android, iPhone, an iPad
   that says MacIntel with touch). CONTROL the same list on a computer is not called Front / Back. */
async function nightCameraNames(){
  const d=[], notes=[]; let n=0; const miss=s=>d.push(s), C=await import(new URL('../apps/night/pure/camera.js', import.meta.url).href);
  const L=[{ deviceId:'a1', label:'camera2 1, facing front', facing:'user' }, { deviceId:'b2', label:'camera2 0, facing back', facing:'environment' }, { deviceId:'b3', label:'Back Ultra Wide Camera', facing:'environment' }, { deviceId:'c4', label:'USB2.0 HD UVC WebCam', facing:null }];
  const P=C.cameraNames(L, true), K=P.map(e=>e.kind+(e.n>1 ? e.n : '')).join(','); n++;
  if(K!=='front,back,back2,name') miss('a phone\'s cameras read '+K);
  { const Q=C.cameraNames(L, false); n++; if(Q.some(e=>e.kind==='front' || e.kind==='back')) miss('CONTROL: a computer\'s list was called Front / Back'); }
  { const Q=C.cameraNames([{ deviceId:'x', label:'HD Webcam (046d:0825)' }, { deviceId:'y', label:'Integrated Camera (USB VID_04F2 PID_B6DD)' }], false); n+=2;
    if(Q[0].name!=='HD Webcam') miss(`«HD Webcam (046d:0825)» reads «${Q[0].name}»`); if(/VID|PID|\(/.test(Q[1].name)) miss(`a name keeps its hardware numbers: «${Q[1].name}»`); }
  { const Q=C.cameraNames([{ deviceId:'', label:'' }, { deviceId:'', label:'' }], true); n++; if(Q.map(e=>e.kind+e.n).join()!=='number1,number2') miss('labels before the permission: '+JSON.stringify(Q)); }
  { n+=4; if(!C.camMobile({ ua:'Mozilla/5.0 (Linux; Android 13; 22041219PG) Chrome/120 Mobile Safari/537.36' })) miss('an Android phone is not a phone');
    if(!C.camMobile({ ua:'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) Safari/605.1.15', platform:'MacIntel', touch:5 })) miss('an iPad is not a phone or tablet');
    if(C.camMobile({ ua:'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/120', platform:'Win32', touch:0 })) miss('a Windows computer counted as a phone');
    if(P.some(e=>e.name && /a1|b2|b3|c4/.test(e.name))) miss('an id shows in a name'); }
  notes.push('phone: Front, Back, Back 2, «USB2.0 HD UVC WebCam»; computer names cleaned of hardware numbers; «Camera 1/2» before the permission; CONTROL a computer list is not Front / Back');
  return { cases:n, total:d.length, differences:d, notes };
}

/* SPEED-1 step 13 — «ROOM shader copies (app)»: the GPU compiler (ANGLE → D3D on the founder's laptop) copies a GLSL function at every call, through
   its callers; the rain's life shader called figure() 14 times and dome() 6: 25 of its 33-s first compile (docs/night/ROOM-RULES.md §3). Every shader
   in a room's modules (a template literal with «void main»): a function over SHADER_BIG characters (comments out) is copied at most SHADER_COPIES times.
   CONTROLS: a big function called three times from main, and through a small wrapper called three times, are both caught. */
const SHADER_BIG=1000, SHADER_COPIES=2;
function shaderCopies(src){
  const code=src.replace(/\/\*[\s\S]*?\*\//g, ' ').replace(/\/\/[^\n]*/g, ' '), F=new Map(), re=/(?:^|[\s;}])(?:float|vec[234]|void|bool|mat[234]|int|ivec[234])\s+([A-Za-z_]\w*)\s*\(([^()]*)\)\s*\{/g; let m;
  while((m=re.exec(code))){ const i=code.indexOf('{', m.index+m[0].length-1); let d=0, j=i; for(;j<code.length;j++){ if(code[j]==='{') d++; else if(code[j]==='}'){ d--; if(!d) break; } } F.set(m[1], { a:i, b:j, size:j-i+1 }); }
  const callsIn=(G, n)=>{ let c=0, k=G.a; while((k=code.indexOf(n+'(', k))>=0 && k<G.b){ if(!/[\w.]/.test(code[k-1]||' ')) c++; k++; } return c; };
  const memo=new Map(), copies=n=>{ if(memo.has(n)) return memo.get(n); memo.set(n, 0); let c=0; for(const [g, G] of F) if(g!==n){ const x=callsIn(G, n); if(x) c+=x*(g==='main' ? 1 : copies(g)); } memo.set(n, c); return c; };
  return [...F.keys()].filter(n=>n!=='main').map(n=>({ name:n, size:F.get(n).size, copies:copies(n) })); }
async function roomShaderCopies(){
  const d=[], notes=[]; let n=0; const ok=(what, c)=>{ n++; if(!c) d.push(what); return !!c; }, { readdir }=await import('node:fs/promises');
  const over=src=>shaderCopies(src).filter(f=>f.size>SHADER_BIG && f.copies>SHADER_COPIES), root=new URL('../apps/night/rooms/', import.meta.url);
  let shaders=0, worst=null;
  for(const r of await readdir(root, { withFileTypes:true })) if(r.isDirectory()) for(const f of await readdir(new URL(r.name+'/', root))) if(f.endsWith('.js')){
    const txt=await readFile(new URL(r.name+'/'+f, root), 'utf8'), re=/`([^`]*)`/g; let m;
    while((m=re.exec(txt))) if(m[1].includes('void main')){ shaders++; for(const x of over(m[1])) ok(`${r.name}/${f}: ${x.name}() (${x.size} chars) is copied ${x.copies} times (at most ${SHADER_COPIES}: call it once with chosen arguments)`, false);
      for(const x of shaderCopies(m[1])) if(x.copies>1 && (!worst || x.size*x.copies>worst.size*worst.copies)) worst={ ...x, file:r.name+'/'+f }; } }
  ok(`too few shaders found (${shaders})`, shaders>=20);
  const big='float big(vec2 p){ float d=0.;'+' d+=sin(p.x*1.3)+cos(p.y*0.7);'.repeat(40)+' return d; }';
  ok('CONTROL: a big function called three times passed', over(`${big} void main(){ gl_FragColor=vec4(big(vec2(0.))+big(vec2(1.))+big(vec2(2.))); }`).length===1);
  ok('CONTROL: a big function through a wrapper called three times passed', over(`${big} float w(vec2 p){ return big(p); } void main(){ gl_FragColor=vec4(w(vec2(0.))+w(vec2(1.))+w(vec2(2.))); }`).length===1);
  ok('CONTROL: a big function called once failed', over(`${big} void main(){ gl_FragColor=vec4(big(vec2(0.))); }`).length===0);
  notes.push(`${shaders} shaders in the rooms; the most copied: ${worst ? `${worst.file} ${worst.name}() ${worst.size} chars × ${worst.copies}` : 'none'}; CONTROLS: three calls and a wrapper caught, one call passed`);
  return { cases:n, total:d.length, differences:d, notes }; }
/* SHARE-1: «SHARE mp4 writer (app)» — apps/night/pure/mp4.js written and read back by its own reader: the box tree closes on the file's size, the
   moov comes before the mdat, every sample's bytes sit where its table says, the video's durations follow each frame's own timestamp (a variable
   frame rate kept), the key frames, the sound's edit list (its lead and skip), the refusals. CONTROLS: one offset moved, a cut file, a box too long. */
async function shareMp4(){
  const d=[], notes=[]; let n=0; const ok=(what, c)=>{ n++; if(!c) d.push(what); return !!c; };
  const M=await import(new URL('../apps/night/pure/mp4.js', import.meta.url).href);
  const avcC=new Uint8Array([1, 0x42, 0xe0, 0x1f, 0xff, 0xe1, 0, 4, 0x67, 0x42, 0xe0, 0x1f, 1, 0, 4, 0x68, 0xce, 0x3c, 0x80]), asc=new Uint8Array([0x11, 0x90]);
  const pat=(k, i, len)=>{ const a=new Uint8Array(len); for(let j=0;j<len;j++) a[j]=(k*131+i*7+j*13)&255; return a; };
  const gaps=[33333, 23256, 41000, 16667, 33333, 50000]; const V=[]; let t=0; for(let i=0;i<120;i++){ V.push({ data:pat(1, i, 40+(i*17)%300), ts:t, key:i%30===0 }); t+=gaps[i%gaps.length]; }
  const A={ rate:48000, channels:2, asc, bitrate:160000, frame:1024, skip:300, lead:40000, samples:Array.from({ length:190 }, (_, i)=>({ data:pat(2, i, 20+(i*29)%200) })) };
  const f=M.mp4Write({ width:640, height:360, avcC, samples:V }, A); let r=null; try{ r=M.mp4Read(f); }catch(e){ ok('the reader refused our own file: '+e.message, false); return { cases:n, total:d.length, differences:d, notes }; }
  const top=r.boxes.filter(b=>b[0]===0); ok(`the top boxes close on the file (${top.reduce((a, b)=>a+b[2], 0)} of ${f.length})`, top.reduce((a, b)=>a+b[2], 0)===f.length);
  ok(`the order ftyp, moov, mdat (${top.map(b=>b[1]).join(', ')})`, top.map(b=>b[1]).join()==='ftyp,moov,mdat');
  const [vt, at]=r.tracks; ok('two tracks, video then sound', r.tracks.length===2 && vt.kind==='vide' && at.kind==='soun' && vt.entry==='avc1' && at.entry==='mp4a');
  ok(`the picture's size (${vt.width}×${vt.height})`, vt.width===640 && vt.height===360); ok(`the sound's rate and channels (${at.rate}, ${at.channels})`, at.rate===48000 && at.channels===2);
  let bad=0; vt.offsets.forEach((o, i)=>{ const s=pat(1, i, 40+(i*17)%300); if(vt.sizes[i]!==s.length || s.some((x, j)=>f[o+j]!==x)) bad++; }); at.offsets.forEach((o, i)=>{ const s=pat(2, i, 20+(i*29)%200); if(at.sizes[i]!==s.length || s.some((x, j)=>f[o+j]!==x)) bad++; });
  ok(`every sample where its table says (${bad} wrong of ${V.length+A.samples.length})`, bad===0);
  let worst=0; for(let i=0;i<V.length-1;i++) worst=Math.max(worst, Math.abs(vt.durations[i]-gaps[i%gaps.length]*90000/1e6)); ok(`each frame lasts until the next (worst ${worst.toFixed(2)} ticks of 90000)`, worst<=1);
  const vSum=vt.durations.reduce((a, b)=>a+b, 0), want=Math.round((V[V.length-1].ts-V[0].ts+Math.round((V[V.length-1].ts-V[0].ts)/(V.length-1)))*0.09); ok(`the video's length (${vSum} ticks, ${want} wanted)`, Math.abs(vSum-want)<=1);
  ok(`the key frames (${vt.keys.join(',')})`, vt.keys.join()==='1,31,61,91'); ok(`the sound's packets 1024 samples each`, at.durations.every(x=>x===1024) && at.durations.length===190);
  ok(`the sound's edit list: 40 ms lead, 300 samples skipped (${JSON.stringify(at.edits)})`, !!at.edits && at.edits.length===2 && at.edits[0][1]===-1 && at.edits[0][0]===40 && at.edits[1][1]===300);
  ok('a first frame that is not a key frame refused', (()=>{ try{ M.mp4Write({ width:64, height:64, avcC, samples:[{ data:pat(3, 0, 10), ts:0, key:false }] }); return false; }catch(e){ return true; } })());
  ok('no video samples refused', (()=>{ try{ M.mp4Write({ width:64, height:64, avcC, samples:[] }); return false; }catch(e){ return true; } })());
  { const g=M.mp4Write({ width:64, height:64, avcC, samples:[{ data:pat(4, 0, 10), ts:0, key:true }] }), q=M.mp4Read(g); ok('a silent clip: one track, no sound', q.tracks.length===1 && q.tracks[0].durations[0]===3000); }
  /* CONTROLS */
  { const g=f.slice(), p=vt.offsets[5]; const stco=(()=>{ for(let i=0;i<g.length-8;i++) if(g[i+4]===0x73 && g[i+5]===0x74 && g[i+6]===0x63 && g[i+7]===0x6f) return i; return -1; })();
    const dv=new DataView(g.buffer); dv.setUint32(stco+16+5*4, p+3); const q=M.mp4Read(g); let b2=0; q.tracks[0].offsets.forEach((o, i)=>{ const s=pat(1, i, 40+(i*17)%300); if(s.some((x, j)=>g[o+j]!==x)) b2++; });
    ok(`CONTROL one offset moved passed (${b2} wrong)`, b2===1); }
  ok('CONTROL a cut file was read', (()=>{ try{ M.mp4Read(f.slice(0, f.length-100)); return false; }catch(e){ return true; } })());
  ok('CONTROL a box too long was read', (()=>{ const g=f.slice(); new DataView(g.buffer).setUint32(0, 0xffff); try{ M.mp4Read(g); return false; }catch(e){ return true; } })());
  notes.push(`${f.length} bytes: ${V.length} frames at six frame gaps, ${A.samples.length} AAC packets with a 40-ms lead and 300 samples skipped; CONTROLS caught: a moved offset, a cut file, a box too long`);
  return { cases:n, total:d.length, differences:d, notes }; }

/* SPACE-2: the stand's law (apps/space/pure/stand.js) on its own clock: waiting at first; a hand → play; no hand → waiting again after exactly
   hintMs, one reset after exactly resetMs, none again until someone plays; a hand seen for one frame restarts the count. CONTROL: nobody ever
   plays → never play, never a reset (the played run must differ). */
async function spaceStandApp(){
  const d=[]; let n=0; const ok=(what,c)=>{ n++; if(!c) d.push(what); };
  const L=await import(new URL('../apps/space/pure/stand.js', import.meta.url).href), DT=20;
  const run=(plan, ms)=>{ let s=L.standNew(), resets=[], modes=[]; for(let t=0;t<ms;t+=DT){ const r=L.standStep(s, { dt:DT, hands:plan(t) }); s=r.st; if(r.reset) resets.push(t+DT); modes.push(s.mode); } return { s, resets, modes }; };
  ok('fresh: waiting', L.standNew().mode==='wait');
  const A=run(t=>t<5000 ? 1 : 0, 80000), at=k=>A.modes[Math.round(k/DT)-1];
  ok('a hand → play', at(1000)==='play');
  ok('still play just before hintMs: '+at(5000+L.STAND.hintMs-DT), at(5000+L.STAND.hintMs-DT)==='play');
  ok('waiting again at hintMs: '+at(5000+L.STAND.hintMs), at(5000+L.STAND.hintMs)==='wait');
  ok('one reset at resetMs: '+A.resets, A.resets.length===1 && A.resets[0]===5000+L.STAND.resetMs);
  const B=run(t=>t<5000 || (t>=15000 && t<15000+DT) ? 1 : 0, 40000);
  ok('a one-frame hand restarts the count: '+B.resets, B.resets.length===1 && B.resets[0]===15000+DT+L.STAND.resetMs);
  const RE=L.STAND.restEveryMs, RM=L.STAND.restMs;   // SPACE-12: the words rest restMs after each restEveryMs with nobody there
  ok(`the rest: every ${RE} ms for ${RM} ms`, !L.standRest(0) && !L.standRest(RE-1) && L.standRest(RE) && L.standRest(RE+RM-1) && !L.standRest(RE+RM) && L.standRest(2*RE) && !L.standRest(2*RE+RM+1));
  ok('the rest: every 5–30 min, 10–60 s, a small share', RE>=300000 && RE<=1800000 && RM>=10000 && RM<=60000 && RM<RE/10);
  const C=run(()=>0, 80000);
  ok('CONTROL: nobody played — modes '+[...new Set(C.modes)]+', resets '+C.resets.length, C.modes.every(m=>m==='wait') && !C.resets.length && A.resets.length!==C.resets.length);
  return { cases:n, total:d.length, differences:d };
}
/* SPACE-11: the stand's counts (apps/space/pure/count.js) — players add up by day and by hour, the longest kept, a touch shorter than minMs is no
   player; the store reads back; a broken store reads as none and a broken day is dropped; only keepDays days kept; the CSV's day and hour rows;
   numbers only (no field but counts). CONTROL: the same player on two days makes two day rows. */
async function spaceCountApp(){
  const d=[]; let n=0; const ok=(what,c)=>{ n++; if(!c) d.push(what); };
  const K=await import(new URL('../apps/space/pure/count.js', import.meta.url).href), DAY='2026-12-08';
  const R=[{ day:DAY, hour:10, ms:60000, notes:40 }, { day:DAY, hour:10, ms:180000, notes:90 }, { day:DAY, hour:15, ms:30000, notes:5 }, { day:DAY, hour:15, ms:500, notes:1 }];
  let C=K.countNew(); const steps=[]; for(const r of R){ C=K.countAdd(C, r); steps.push(C); }
  const s=K.countDay(C, DAY), D=C.days[DAY];
  ok('three players (a half-second touch is none): '+s.players, s.players===3);
  ok(`time ${s.ms}, longest ${s.longest}, average ${s.avg}, notes ${s.notes}, busiest ${s.busiest}`, s.ms===270000 && s.longest===180000 && s.avg===90000 && s.notes===135 && s.busiest===10);
  ok('by hour: '+[D.hours[10], D.hours[15], D.hoursMs[15]], D.hours[10]===2 && D.hours[15]===1 && D.hoursMs[15]===30000 && D.hours.reduce((a,b)=>a+b,0)===3);
  ok('the counts before a player stay as they were', steps[0].days[DAY].players===1 && steps[1].days[DAY].players===2);
  ok('a day without players: zeros', K.countDay(C, '2026-12-09').players===0 && K.countDay(C, '2026-12-09').busiest===-1);
  ok('stored and read back', JSON.stringify(K.countParse(JSON.stringify(C)))===JSON.stringify(C));
  ok('a broken store reads as none', ['{oops', null, '{"v":2,"days":{}}', '[]'].every(x=>Object.keys(K.countParse(x).days).length===0));
  const bad=JSON.parse(JSON.stringify(C)); bad.days['2026-13-xx']={}; bad.days['2026-12-07']={ players:1, hours:[1] };
  ok('broken days dropped: '+Object.keys(K.countParse(JSON.stringify(bad)).days), Object.keys(K.countParse(JSON.stringify(bad)).days).join()===DAY);
  let M=K.countNew(); for(let i=0;i<K.COUNT.keepDays+5;i++) M=K.countAdd(M, { day:new Date(Date.UTC(2026,0,1)+i*864e5).toISOString().slice(0,10), hour:12, ms:2000, notes:0 });
  ok('only keepDays days: '+Object.keys(M.days).length, Object.keys(M.days).length===K.COUNT.keepDays && !M.days['2026-01-01']);
  const L=K.countCsv(C, DAY+' 18:00').split('\r\n');
  ok('the CSV day row', L.includes(DAY+',3,4.5,1.5,3.0,135,10:00'));
  ok('the CSV hour rows', L.includes(DAY+',10:00,2,4.0') && L.includes(DAY+',15:00,1,0.5') && !L.some(l=>l.startsWith(DAY+',11:00')));
  ok('numbers only: '+Object.keys(D).sort(), Object.keys(D).sort().join()==='hours,hoursMs,longest,ms,notes,players' && JSON.stringify(D).replace(/hoursMs|hours|longest|ms|notes|players|[\d,.:\[\]{}"]/g,'')==='');
  const T=K.countAdd(K.countAdd(K.countNew(), R[0]), { ...R[0], day:'2026-12-09' });
  ok('CONTROL: two days, two day rows', K.countCsv(T, 'x').split('\r\n').filter(l=>/^2026-12-0\d,1,/.test(l)).length===2);
  return { cases:n, total:d.length, differences:d };
}
/* SPACE-29: our own QR code (apps/space/pure/qr.js) against the standard's own tables — the format words of level M for the eight masks, the
   version word of version 7, the Reed–Solomon bytes of the standard's «HELLO WORLD» 1-M example; the fixed parts in place (three finders, the
   timing rows, the dark module); the smallest version chosen; too long a text refused. Two prints pinned: matrices an independent decoder
   (jsQR 1.4.0, run once in SPACE-29, outside the repo) read back exactly — version 3 and version 10 (the version words). CONTROL: one module
   flipped changes the print. */
/* SPACE-31: the stand's licence laws (apps/space/pure/licence.js) — the key's form (typed loosely, made from random numbers), the payload text
   both ways, the judge of a held ticket: good, another computer, the clock put back, the ticket over (renew) vs the key over (ended), too many
   hours offline. CONTROL: a payload with a byte changed no longer reads as the same ticket */
async function spaceLicenceApp(){
  const d=[]; let n=0; const ok=(what,c)=>{ n++; if(!c) d.push(what); };
  const Lp=await import(new URL('../apps/space/pure/licence.js', import.meta.url).href);
  ok('a loosely typed key', Lp.keyNorm(' abcd efgh-jkmn ')==='ABCD-EFGH-JKMN');
  ok('letters outside the alphabet refused (O, I, 0, 1)', Lp.keyNorm('ABCD-EFGH-JKMO')==='' && Lp.keyNorm('ABCD-EFGH-JKM1')==='');
  let seed=7; const rnd=()=>((seed=(seed*16807)%2147483647)/2147483647); const many=new Set(); for(let i=0;i<500;i++){ const k=Lp.keyMake(rnd); if(!Lp.keyOk(k)) ok('a made key in form: '+k, false); many.add(k); }
  ok('500 made keys all differ', many.size===500);
  const rec={ key:'ABCD-EFGH-JKMN', who:'Firm', kind:'year', end:1e12+365*864e5 }, now=1e12, p=Lp.ticketPayload(rec, 'a'.repeat(20), now);
  ok('the ticket lasts 30 days within the key', p.exp===now+30*864e5 && p.end===rec.end);
  ok('a key near its end: the ticket stops with it', Lp.ticketPayload({ ...rec, end:now+5*864e5 }, 'x'.repeat(20), now).exp===now+5*864e5);
  const tx=Lp.payloadText(p), sp=Lp.ticketSplit(tx+'.AAAA');
  ok('the payload text reads back', sp && JSON.stringify(sp.p)===JSON.stringify(p));
  ok('a non-ASCII name survives', Lp.ticketSplit(Lp.payloadText({ ...p, n:'Пиксель «AI»' })+'.AA').p.n==='Пиксель «AI»');
  const J=(o)=>Lp.ticketJudge(p, { now, dev:'a'.repeat(20), ...o });
  ok('good', J({})==='');
  ok('another computer', J({ dev:'b'.repeat(20) })==='device');
  ok('the clock put back past the latest time seen', J({ seenMax:now+3600e3 })==='clock');
  ok('a few minutes back is forgiven', J({ seenMax:now+5*60e3 })==='');
  ok('the ticket over: renew', J({ now:now+31*864e5, seenMax:0 })==='renew');
  ok('the key over: ended', J({ now:rec.end+1 })==='ended');
  ok('too many hours offline', J({ runMin:721*60 })==='hours');
  ok('a stale ticket asks for a new one after a day', !Lp.ticketStale(p, now+3600e3) && Lp.ticketStale(p, now+25*3600e3));
  ok('the system word', Lp.osOf('Mozilla/5.0 (Windows NT 10.0; Win64; x64)')==='Windows' && Lp.osOf('Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X)')==='iOS');
  const t2=tx.slice(0,10)+(tx[10]==='A' ? 'B' : 'A')+tx.slice(11), sp2=Lp.ticketSplit(t2+'.AA');
  ok('CONTROL: a changed byte reads as another payload', !sp2 || JSON.stringify(sp2.p)!==JSON.stringify(p));
  return { cases:n, total:d.length, differences:d }; }
/* SPACE-33 — «SPACE phone control laws (app)»: apps/space/pure/control.js — the command law (only clean commands; a value clamped; CONTROLS: a
   command outside the law, a forged list id, a wrong type refused), the snapshot law (only its fields; markup and length cut; a forged mode read as
   'start'), the phone's view (no key hash, no licence key), the stand's due list (done and stale skipped) and the numbering (after what the stand did) */
async function spaceControlApp(){
  const d=[]; let n=0; const ok=(what,c)=>{ n++; if(!c) d.push(what); };
  const C=await import(new URL('../apps/space/pure/control.js', import.meta.url).href), now=1e12;
  ok('a room, a switch, the music level, the hours, an action pass', !!C.ctlCmd('room', 'room.rain') && !!C.ctlCmd('demo', false) && C.ctlCmd('music', 0.426).v===0.43 && !!C.ctlCmd('hours', { on:true, from:'08:30', to:'23:00' }) && !!C.ctlCmd('act', 'reload'));
  ok('the music level clamped', C.ctlCmd('music', -3).v===0 && C.ctlCmd('music', 9).v===1);
  ok('CONTROL: a command outside the law refused', C.ctlCmd('eval', 'x')===null && C.ctlCmd('act', 'format')===null);
  ok('CONTROL: a forged id refused', C.ctlCmd('room', '<script>')===null && C.ctlCmd('timbre', 'a'.repeat(65))===null);
  ok('CONTROL: a wrong type refused', C.ctlCmd('demo', 'yes')===null && C.ctlCmd('music', '1')===null && C.ctlCmd('hours', { on:true, from:'8:00', to:'22:00' })===null);
  const s=C.ctlSnap({ name:'<b>Hall</b>'+'x'.repeat(60), mode:'root', rooms:[['room.forest', 'Forest'], ['<x>', 'bad']], ctl:'f'.repeat(64), lic:'ABCD-EFGH-JKMN', extra:1, check:{ at:5, items:[{ key:'space.check.cam', ok:'ok', params:{ n:30 } }, { key:'x', ok:'ok' }] } }, now);
  ok('the snapshot keeps only its fields', !('extra' in s) && s.at===now && s.v===1);
  ok('… the name cut and without markup', s.name.length===40 && !/[<>]/.test(s.name));
  ok('… a forged mode read as start, a forged room dropped, a stray check line dropped', s.mode==='start' && s.rooms.length===1 && s.check.items.length===1);
  const v=C.ctlPublic(s); ok('the phone sees no key hash and no licence key', !('ctl' in v) && !('lic' in v) && v.name===s.name);
  ok('the steady part leaves the clock and the counts out', C.ctlSteady({ ...s, at:1, players:9 })===C.ctlSteady({ ...s, at:2, players:10 }) && C.ctlSteady({ ...s, room:'x' })!==C.ctlSteady(s));
  const doc={ cmds:[{ n:2, at:now, k:'demo', v:true }, { n:1, at:now, k:'demo', v:false }, { n:3, at:now-C.CTL.cmdMaxAgeMs-1, k:'demo', v:true }, { n:4, at:now-5, k:'room', v:'r' }] };
  ok('the stand does what it has not, in order, and nothing stale', JSON.stringify(C.ctlDue(doc, 1, now).map(c=>c.n))==='[2,4]');
  const p=C.ctlPush({ seq:2, cmds:doc.cmds }, { k:'demo', v:true }, 7, now);
  ok('a new command is numbered after what the stand did', p.seq===8 && p.cmds[p.cmds.length-1].n===8);
  let big={}; for(let i=0;i<30;i++) big=C.ctlPush(big, { k:'demo', v:true }, 0, now);
  ok('only the last '+C.CTL.keep+' kept', big.cmds.length===C.CTL.keep && big.seq===30);
  return { cases:n, total:d.length, differences:d }; }
async function spaceQrApp(){
  const d=[]; let n=0; const ok=(what,c)=>{ n++; if(!c) d.push(what); };
  const Q=await import(new URL('../apps/space/pure/qr.js', import.meta.url).href);
  const FM=['101010000010010','101000100100101','101111001111100','101101101001011','100010111111001','100000011001110','100111110010111','100101010100000'];
  FM.forEach((w,m)=>ok('format word, mask '+m, Q.qrFormatBits(m).toString(2).padStart(15,'0')===w));
  ok('version word 7: '+Q.qrVersionBits(7).toString(16), Q.qrVersionBits(7)===0x07c94);
  ok('Reed–Solomon (1-M HELLO WORLD)', Q.rsEcc([32,91,11,120,209,114,220,77,67,64,236,17,236,17,236,17],10).join()==='196,35,39,119,235,215,231,226,93,23');
  const h=a=>{ let x=2166136261; for(const c of a){ x^=c+48; x=Math.imul(x,16777619)>>>0; } return x.toString(16); };
  const A=Q.qrMatrix('https://clips.example.org/v/abc123'), B=Q.qrMatrix('https://x.example/'+'q'.repeat(190));
  ok(`versions: ${A.version} / ${B.version}`, A.version===3 && A.size===29 && B.version===10 && B.size===57 && Q.qrVersionFor(213)===10 && Q.qrVersionFor(214)===null && Q.qrMatrix('x'.repeat(214))===null);
  const finder=(q,x0,y0)=>{ for(let y=0;y<7;y++) for(let x=0;x<7;x++){ const d=Math.max(Math.abs(x-3),Math.abs(y-3)); if(q.dark(x0+x,y0+y)!==(d!==2)) return false; } return true; };
  for(const q of [A,B]){ const N=q.size; ok('finders, v'+q.version, finder(q,0,0) && finder(q,N-7,0) && finder(q,0,N-7));
    let t=true; for(let i=8;i<N-8;i++) if(q.dark(i,6)!==(i%2===0) || q.dark(6,i)!==(i%2===0)) t=false; ok('timing, v'+q.version, t); ok('the dark module, v'+q.version, q.dark(8,N-8)); }
  const pa=h(A.modules), pb=h(B.modules);
  ok('print v3: '+pa+' (mask '+A.mask+')', pa==='fdd6e303' && A.mask===3);
  ok('print v10: '+pb+' (mask '+B.mask+')', pb==='3e351fc0' && B.mask===1);
  const C=A.modules.slice(); C[100]^=1; ok('CONTROL: a flipped module kept the print', h(C)!==pa);
  return { cases:n, total:d.length, differences:d };
}
/* SPACE-3: one player (apps/space/pure/player.js) — the player's two hands stay; someone behind (smaller than ratio × the largest) and a lone
   far passer-by (below floor) are dropped; every per-hand list is filtered alike; nothing dropped = the very same result; the frame's aspect
   is used (a palm lying sideways). CONTROL: with ratio and floor 0 every hand stays (the drops above are the filter's). */
async function spacePlayerApp(){
  const d=[]; let n=0; const ok=(what,c)=>{ n++; if(!c) d.push(what); };
  const P=await import(new URL('../apps/space/pure/player.js', import.meta.url).href), A=16/9;
  const hand=(x, y, size, sideways=false)=>{ const lm=Array.from({ length:21 }, ()=>({ x, y, z:0 })); lm[9]= sideways ? { x:x+size/A, y, z:0 } : { x, y:y-size, z:0 }; return lm; };
  const keep=(hs, o)=>P.playerKeep(hs, A, o).join();
  ok('the player’s two hands: '+keep([hand(.3,.6,.10), hand(.7,.6,.08)]), keep([hand(.3,.6,.10), hand(.7,.6,.08)])==='0,1');
  ok('someone behind dropped: '+keep([hand(.3,.6,.10), hand(.7,.4,.04)]), keep([hand(.3,.6,.10), hand(.7,.4,.04)])==='0');
  ok('the one behind first in the list: '+keep([hand(.7,.4,.04), hand(.3,.6,.10)]), keep([hand(.7,.4,.04), hand(.3,.6,.10)])==='1');
  ok('a far passer-by alone: '+keep([hand(.5,.5,.02)]), keep([hand(.5,.5,.02)])==='');
  ok('a player alone at about two metres: '+keep([hand(.5,.5,.05)]), keep([hand(.5,.5,.05)])==='0');
  ok('a palm lying sideways measured with the aspect: '+P.handSizeOf(hand(.5,.5,.1,true), A).toFixed(3), Math.abs(P.handSizeOf(hand(.5,.5,.1,true), A)-0.1)<1e-9);
  const res={ landmarks:[hand(.3,.6,.10), hand(.7,.4,.04)], handedness:['R','L'], worldLandmarks:['w0','w1'], other:5 }, f=P.playerFilter(res, A);
  ok('the lists filtered alike: '+JSON.stringify([f.handedness, f.worldLandmarks, f.other, f.landmarks.length]), f.landmarks.length===1 && f.handedness.join()==='R' && f.worldLandmarks.join()==='w0' && f.other===5 && res.landmarks.length===2);
  const two={ landmarks:[hand(.3,.6,.10), hand(.7,.6,.09)], handedness:['R','L'] };
  ok('nothing dropped: the same result object', P.playerFilter(two, A)===two && P.playerFilter(null, A)===null);
  ok('CONTROL: ratio and floor 0 keep every hand', keep([hand(.3,.6,.10), hand(.7,.4,.04), hand(.5,.5,.02)], { ratio:0, floor:0 })==='0,1,2');
  return { cases:n, total:d.length, differences:d };
}
/* SPACE-6: a stand's lesson (apps/space/learnlaw.js, learnNew(step, true)) on made-up hands: a player who does each thing goes raise → pinch →
   fingers → height → effects → done → end, «done» lasting standDoneMs; one who only stands there is never held — each step passes after
   standStepMs; without an effects hand the effects step is skipped; never a step of part 2's choice (volume, depth, menu); SPACE-8: the effects hand's echo, then its other two fingers. CONTROL:
   Night's own lesson (stand off) stops at «done» after height and waits there for the choice. SPACE-16: busy hours ('short') go raise → pinch →
   echo → done, each step passing after standShortMs at most; CONTROL: the full plan's idle player takes longer than three short steps. */
async function spaceLessonApp(){
  const d=[]; let n=0; const ok=(what,c)=>{ n++; if(!c) d.push(what); };
  const { LEARN, learnNew, learnStep }=await import(new URL('../apps/space/learnlaw.js', import.meta.url).href), DT=50;
  /* one frame's input for the step now: the player does it (good) or only holds the hand up (idle); fx = an effects hand in view */
  const input=(st, t, good, fx=true)=>{ const S=st.step, ph=Math.floor(t/400)%4, on=(t%400)<300;
    const hand={ whole:true, size:0.2, note:false, fingers:[], bands:[], vol:null, depth:null };
    if(good && S!=='raise' && S!=='effects' && on){ hand.note=true; hand.fingers= S==='fingers' ? [ph] : [0]; hand.bands= S==='height' ? [ph%3] : [0]; hand.vol=.5; hand.depth=.5; }
    return { dt:DT, hand, other:false, k:4, fx: fx && good && (S==='effects' || S==='fxmore') ? { amts:{ [S==='effects' ? 0 : 1]:Math.min(1, t/4000) } } : fx ? { amts:{} } : null, nofx:!fx, any:true, ctl:false, more:false, tap:false }; };
  const run=(stand, good, fx, ms=150000)=>{ let s=learnNew('raise', stand), t0=0; const seq=[['raise',0]];
    for(let t=0;t<ms && s.step!=='end';t+=DT){ const was=s.step; s=learnStep(s, input(s, t-t0, good, fx)); if(s.step!==was){ seq.push([s.step, t+DT]); t0=t+DT; } }
    return { seq, steps:seq.map(x=>x[0]), last:s.step }; };
  const A=run(true, true, true);
  ok('a player who plays: '+A.steps.join(' → '), A.steps.join()===[...LEARN.stand, 'done', 'end'].join() && LEARN.stand.includes('effects') && LEARN.stand.includes('fxmore'));   // SPACE-8: the effects hand's three fingers
  const dA=A.seq.find(x=>x[0]==='done'), eA=A.seq.find(x=>x[0]==='end'), dur=dA && eA ? eA[1]-dA[1] : -1;
  ok('«done» lasts standDoneMs: '+dur, Math.abs(dur-LEARN.standDoneMs)<=DT);
  const B=run(true, false, true), gaps=B.seq.slice(1, LEARN.stand.length).map((x,i)=>x[1]-B.seq[i+1-1][1]);
  ok('one who only stands: '+B.steps.join(' → '), B.steps.join()===[...LEARN.stand, 'done', 'end'].join());
  ok('…each step passes after standStepMs at most: '+gaps.join(), gaps.length===LEARN.stand.length-1 && gaps.slice(1).every(g=>g<=LEARN.standStepMs+DT));
  const C=run(true, true, false);
  ok('no effects hand: '+C.steps.join(' → '), C.steps.join()===[...LEARN.stand.filter(x=>x!=='effects' && x!=='fxmore'), 'done', 'end'].join());
  const part2=['volume','depth','menu'];
  ok('never part 2\'s choice: '+[...A.steps, ...B.steps, ...C.steps].filter(x=>part2.includes(x)).join(), ![...A.steps, ...B.steps, ...C.steps].some(x=>part2.includes(x)));
  const S=run('short', true, true), Si=run('short', false, true), at=(R,k)=>(R.seq.find(x=>x[0]===k)||[0,-1])[1];
  ok('busy hours, a player who plays: '+S.steps.join(' → '), S.steps.join()===[...LEARN.standShort, 'done', 'end'].join());
  ok('busy hours, one who only stands: done at '+at(Si,'done')+' ms', Si.steps.join()===[...LEARN.standShort, 'done', 'end'].join() && at(Si,'done')<=LEARN.standShort.length*(LEARN.standShortMs+DT));
  ok('CONTROL: in the full plan an idle player is not done that soon: '+at(B,'done')+' ms', at(B,'done')>LEARN.standShort.length*(LEARN.standShortMs+DT));
  const N=run(false, true, true, 60000);
  ok('CONTROL: Night\'s own lesson stops at «done» and waits: '+N.steps.join(' → ')+' / '+N.last, N.steps.join()===[...LEARN.steps, 'done', 'end'].join() && N.seq.find(x=>x[0]==='end')[1]-N.seq.find(x=>x[0]==='done')[1]>LEARN.standDoneMs+1000 && !N.steps.includes('effects'));
  return { cases:n, total:d.length, differences:d };
}
async function spaceDemoApp(){
  const d=[]; let n=0; const ok=(what,c)=>{ n++; if(!c) d.push(what); };
  const { DEMO, DEMO_MS, DEMO_PLAY_MS, demoPose, demoDue }=await import(new URL('../apps/space/pure/demo.js', import.meta.url).href);
  ok('the phrase lasts '+DEMO_MS+' ms (10–15 s)', DEMO_MS>=10000 && DEMO_MS<=15000 && DEMO_MS===DEMO.inMs+DEMO_PLAY_MS+DEMO.outMs);
  let order=true; for(let i=1;i<DEMO.phrase.length;i++) if(DEMO.phrase[i][0]<DEMO.phrase[i-1][0]+DEMO.phrase[i-1][3]+60) order=false;
  ok('the notes in order, an open gap of 60 ms or more between two', order);
  /* walk the phrase every 10 ms: one pinched finger = the note's own; every note starts from an open hand */
  const heard=[]; let prev=-1, bad=[];
  for(let t=0;t<DEMO_MS;t+=10){ const p=demoPose(t); if(!p){ bad.push('null at '+t); break; }
    const down=p.gaps.map((g,f)=>g<0.2 ? f : -1).filter(f=>f>=0), open=p.gaps.every(g=>g>=0.5);
    if(down.length>1 || (down.length===1 && down[0]!==p.note) || (p.note<0 && !open)) bad.push(t+': '+p.gaps.join());
    if(p.note>=0 && prev<0) heard.push(p.note); prev=p.note;
    if(!(p.y>0 && p.y<1 && p.x>0 && p.x<1)) bad.push(t+': off the screen '+p.x+','+p.y); }
  ok('the hand: '+bad.slice(0,3).join(' | '), !bad.length);
  ok('the notes heard: '+heard.join(''), heard.join()===DEMO.phrase.map(q=>q[1]).join());
  ok('it rises in from below and sinks out', demoPose(0).y>=0.9 && demoPose(DEMO_MS-1).y>0.85 && demoPose(0).note===-1 && demoPose(DEMO_MS-1).note===-1);
  ok('over after the phrase', demoPose(DEMO_MS)===null && demoPose(-1)===null && demoPose(NaN)===null);
  ok('the first phrase soon', demoDue(true, DEMO.firstMs, false) && !demoDue(true, DEMO.firstMs-1, false));
  ok('then one a minute', demoDue(true, DEMO.gapMs, true) && !demoDue(true, DEMO.gapMs-1, true));
  ok('never while someone is there', !demoDue(false, 1e9, false) && !demoDue(false, 1e9, true));
  ok('CONTROL: after the first phrase the first wait no longer starts one', !demoDue(true, DEMO.firstMs, true));
  /* SPACE-15: the drawn hand's points (the showing hand's law, learnhand.js) read by the core's pinch rule (ratios to wrist → index base, on
     below 0.20, off above 0.25): the phrase's notes, each within 40 ms of its start, one finger at a time, the touch at its note's place;
     no point jumps more than 2 % of the screen's height in 5 ms. CONTROL: the old on/off fingers jump. */
  const { demoHand, MOTION }=await import(new URL('../apps/space/pure/demo.js', import.meta.url).href);
  const { ghostPoints }=await import(new URL('../apps/space/learnhand.js', import.meta.url).href);
  const W=1600, H=900, pts=(p, amt)=>ghostPoints({ side:'R', x:p.x*W, y:p.y*H, unit:p.s*H*0.9, amt:amt||p.amt, roll:p.roll });
  const ratios=P=>{ const sc=Math.hypot(P[0].x-P[5].x, P[0].y-P[5].y); return [8,12,16,20].map(i=>Math.hypot(P[4].x-P[i].x, P[4].y-P[i].y)/sc); };
  const walk=bin=>{ const on=new Set(), got=[], bad=[]; let last=null, jump=0;
    for(let t=0;t<DEMO_MS;t+=5){ const p=demoHand(t); if(!p){ bad.push('null at '+t); break; } const P=pts(p, bin ? p.amt.map(a=>a>=0.5 ? 1 : 0) : null), r=ratios(P);
      for(let f=0;f<4;f++){ if(on.has(f) ? r[f]>0.25 : r[f]>=0.20) on.delete(f); else if(!on.has(f)){ on.add(f); got.push([f, t, (P[4].x+P[[8,12,16,20][f]].x)/2/W, (P[4].y+P[[8,12,16,20][f]].y)/2/H]); } }
      if(on.size>1) bad.push(t+': two fingers down');
      if(last) for(let i=0;i<21;i++) jump=Math.max(jump, Math.hypot(P[i].x-last[i].x, P[i].y-last[i].y)/H); last=P; }
    return { got, bad, jump }; };
  const Wk=walk(false), starts=DEMO.phrase.map(q=>DEMO.inMs+q[0]);
  ok('the drawn hand: '+Wk.bad.slice(0,3).join(' | '), !Wk.bad.length);
  ok('its notes: '+Wk.got.map(g=>g[0]).join(''), Wk.got.map(g=>g[0]).join()===DEMO.phrase.map(q=>q[1]).join());
  ok('each touch within 40 ms of its note: '+Wk.got.map((g,i)=>g[1]-starts[i]).join(','), Wk.got.length===starts.length && Wk.got.every((g,i)=>Math.abs(g[1]-starts[i])<=40));
  ok('each touch at its note’s place (±0.03): '+Wk.got.map((g,i)=>Math.hypot(g[2]-DEMO.x, g[3]-DEMO.phrase[i][2]).toFixed(3)).join(','), Wk.got.every((g,i)=>Math.hypot(g[2]-DEMO.x, g[3]-DEMO.phrase[i][2])<=0.03));
  ok('no point jumps (largest step '+Wk.jump.toFixed(4)+' of the height in 5 ms)', Wk.jump<0.02);
  ok('CONTROL: fingers switched on and off jump ('+walk(true).jump.toFixed(4)+')', walk(true).jump>=0.02);
  ok('the lean sways and the hand rises in leaning more', Math.abs(demoHand(0).roll-MOTION.lean-MOTION.enterLean)<1e-9 && new Set([1500,2150,2800].map(t=>demoHand(t).roll.toFixed(3))).size===3);
  return { cases:n, total:d.length, differences:d };
}
/* SPACE-15: which hand plays (apps/space/pure/handorder.js) — the first hand in view plays, the second shapes; jobs follow each hand's place
   (MediaPipe's order and labels may flip); a hand lost briefly keeps its job; a lone effects hand takes the notes after promoteMs at rest,
   never while it pinches. Each player's near point: the play hand's largest smoothed size, the same object until it grows; through the core's
   calibrated law the depth spans 0…1 within a stand's arm travel. CONTROLS: a jump beyond `match` is a new hand; the old fixed law at a stand's
   distance is all but full already. */
async function spaceOrderApp(){
  const d=[]; let n=0; const ok=(what,c)=>{ n++; if(!c) d.push(what); };
  const K=await import(new URL('../apps/space/pure/handorder.js', import.meta.url).href), Hc=await import(new URL('../core/pure/handcal.js', import.meta.url).href);
  const hand=(x,y)=>{ const a=new Array(21).fill(null).map(()=>({ x, y, z:0 })); a[0]={ x, y:y+0.05, z:0 }; a[9]={ x, y:y-0.05, z:0 }; return a; };
  const A=hand(0.3,0.5), B=hand(0.7,0.5), O=K.orderNew(); let t=0; const step=(L, busy=false, rank)=>K.orderStep(O, L, t+=50, ()=>busy, rank).join();
  ok('one hand plays', step([A])==='play');
  ok('a second hand shapes', step([A,B])==='play,fx');
  ok('jobs follow the place, not the order found', step([B,A])==='fx,play');
  ok('a small move keeps the job', step([hand(0.72,0.52), hand(0.31,0.49)])==='fx,play');
  { let r=''; for(let i=0;i<8;i++) r=step([hand(0.72,0.52)]); ok('the play hand lost 400 ms: the other stays fx', r==='fx');
    ok('it comes back playing', step([hand(0.72,0.52), hand(0.31,0.49)])==='fx,play'); }
  { for(let i=0;i<(K.ORDER.keepMs/50|0)+2;i++) step([hand(0.72,0.52)], true);
    ok('a lone effects hand that pinches stays fx', step([hand(0.72,0.52)], true)==='fx');
    let r='', k=0; while(r!=='play' && k<40){ r=step([hand(0.72,0.52)]); k++; }
    ok('at rest it takes the notes after '+(k*50)+' ms', r==='play' && k*50>=K.ORDER.promoteMs && k*50<=K.ORDER.promoteMs+100); }
  ok('a new hand then shapes', step([hand(0.72,0.52), hand(0.2,0.5)])==='play,fx');
  ok('CONTROL: a jump beyond match is a new hand (the effects hand still kept: it plays)', step([hand(0.72,0.52), hand(0.2+K.ORDER.match+0.05,0.5)])==='play,play' && O.tracks.length===3);
  K.orderReset(O); ok('reset: the tracks gone', O.tracks.length===0);
  ok('two new hands at once: the camera’s play side first', K.orderStep(O, [A,B], t+=50, ()=>false, [1,0]).join()==='fx,play');
  { const S=K.orderNew(); let u=0; const go=(L, sd)=>K.orderStep(S, L, u+=50, ()=>false, null, sd);
    for(let i=0;i<3;i++) go([A], ['L']); go([A], ['R']);
    ok('the play hand’s side by its votes (a one-frame flip changes nothing): '+K.orderSides(S).play, K.orderSides(S).play==='L' && K.orderSides(S).fx===null);
    for(let i=0;i<3;i++) go([A,B], ['L','R']); ok('the effects hand’s side: '+K.orderSides(S).fx, K.orderSides(S).fx==='R' && K.orderSides(S).play==='L');
    const Z=K.orderNew(); K.orderStep(Z, [A], 50); ok('CONTROL: without the camera’s sides, none', K.orderSides(Z).play===null); }
  /* SPACE-17: more hands — a new hand shapes only when it looks like the lead's other hand; every other one plays */
  { const M=K.orderNew(); let u=0; const go=(L, sd)=>K.orderStep(M, L, u+=50, ()=>false, null, sd).join();
    for(let i=0;i<3;i++) go([A], ['R']);
    ok('another person’s hand on the lead’s side plays: '+go([A,B], ['R','R']), go([A,B], ['R','R'])==='play,play');
    const M2=K.orderNew(); let v=0; const go2=(L, sd)=>K.orderStep(M2, L, v+=50, ()=>false, null, sd).join();
    for(let i=0;i<3;i++) go2([A], ['R']);
    ok('CONTROL: the other side, near and alike, shapes: '+go2([A,B], ['R','L']), go2([A,B], ['R','L'])==='play,fx');
    ok('a third and a fourth hand play: '+go2([A,B,hand(0.5,0.2),hand(0.5,0.8)], ['R','L','L','R']), go2([A,B,hand(0.5,0.2),hand(0.5,0.8)], ['R','L','L','R'])==='play,fx,play,play');
    ok('each hand its own track: '+M2.hands.map(k=>k.id).join(), new Set(M2.hands.map(k=>k.id)).size===4 && K.orderLead(M2)===M2.hands[0]);
    const far=K.orderNew(); let w=0; for(let i=0;i<3;i++) K.orderStep(far, [hand(0.1,0.5)], w+=50, ()=>false, null, ['R']);
    ok('the other side but far (beyond pair hand sizes) plays', K.orderStep(far, [hand(0.1,0.5), hand(0.1+K.ORDER.pair*0.1+0.05,0.5)], w+=50, ()=>false, null, ['R','L']).join()==='play,play');
    const big=K.orderNew(); let x=0; const huge=(cx,cy)=>{ const a=hand(cx,cy); a[0]={ x:cx, y:cy+0.1, z:0 }; a[9]={ x:cx, y:cy-0.1, z:0 }; return a; };
    for(let i=0;i<3;i++) K.orderStep(big, [A], x+=50, ()=>false, null, ['R']);
    ok('the other side, near, twice the size (someone nearer) plays', K.orderStep(big, [A, huge(0.5,0.5)], x+=50, ()=>false, null, ['R','L']).join()==='play,play');
    for(let i=0;i<(K.ORDER.keepMs/50|0)+2;i++) go2([hand(0.5,0.2),hand(0.5,0.8)], ['L','R']);
    ok('the lead gone: the oldest other play hand leads, its side the play side: '+K.orderSides(M2).play, K.orderLead(M2)===M2.hands[0] && M2.hands[0].id===3 && K.orderSides(M2).play==='L'); }
  const N=K.nearNew(), c1=K.nearStep(N, 0.1), c2=K.nearStep(N, 0.099), c3=K.nearStep(N, 0.1005);
  ok('the first size is the near point', c1 && c1.near===0.1 && c1.noise===K.NEAR.noise);
  ok('the same object while it holds', c2===c1 && c3===c1);
  let c4=c1; for(let i=0;i<10;i++) c4=K.nearStep(N, 0.11); ok('it grows to a nearer reach: '+c4.near.toFixed(4), c4!==c1 && c4.near>0.105 && c4.near<=0.11);
  ok('a bad size changes nothing', K.nearStep(N, NaN)===c4 && K.nearStep(N, 0)===c4);
  K.nearReset(N); ok('reset: none', N.cam===null && K.nearStep(N, 0.08).near===0.08);
  const near=0.1, base=Hc.calFarBase(near), dz=r=>Hc.calDepth(r, K.NEAR.noise, Hc.CAL.sensMax, base);
  ok(`at a stand (near ${near}): the near reach 0, three quarters of it full (${dz(1)}, ${dz(0.74)}, half way ${dz(0.875).toFixed(2)})`, dz(1)===0 && dz(0.74)===1 && dz(0.875)>0.3 && dz(0.875)<0.7);
  ok('CONTROL: the old fixed law there is all but full already', (0.27-near)/0.19>0.85);
  return { cases:n, total:d.length, differences:d };
}
const ROWS=[
  ...REG.rows({ node:true }).map(r=>[r.name, r.run, r.read]),
  ['LIC1 licence register',     ()=>LIC.run(),          r=>({ cases:r.cases, diff:r.total, list:r.differences })],
  ['NAME-INDEX current',        ()=>NIX.run(),          r=>({ cases:r.cases, diff:r.total, list:r.differences })],
  ['LAT1 latency stats (core)', ()=>latCore(),          r=>({ cases:r.cases, diff:r.total, list:r.differences })],
  ['SND-F1 Night forest IR (core)', ()=>forestCore(),   r=>({ cases:r.cases, diff:r.total, list:r.differences })],
  ['LAT2 search schedule (core)', ()=>schedCore(),     r=>({ cases:r.cases, diff:r.total, list:r.differences })],
  ['LAT3 low light (core)',     ()=>lowCore(),          r=>({ cases:r.cases, diff:r.total, list:r.differences })],
  ['FMT1 format + registry (core)', ()=>fmtCore(),     r=>({ cases:r.cases, diff:r.total, list:r.differences })],
  ['GES1 gesture features (core)', ()=>gesCore(),      r=>({ cases:r.cases, diff:r.total, list:r.differences })],
  ['UI1b icons (core)',          ()=>iconCore(),      r=>({ cases:r.cases, diff:r.total, list:r.differences })],
  ['SAVE1 song file (core)',     ()=>songCore(),      r=>({ cases:r.cases, diff:r.total, list:r.differences })],
  ['CMD1 canonical values (core)', ()=>canonCore(),  r=>({ cases:r.cases, diff:r.total, list:r.differences })],
  ['AUD1c/AUD2a engine data pure (core)', ()=>timbreData(), r=>({ cases:r.cases, diff:r.total, list:r.differences })],
  ['PACK1 packs and licence keys (core)', ()=>packCore(), r=>({ cases:r.cases, diff:r.total, list:r.differences })],
  ['ENG2 power class (core)',  ()=>engCore(),       r=>({ cases:r.cases, diff:r.total, list:r.differences })],
  ['TIM3 timbre records (core)', ()=>timbreCore(),  r=>({ cases:r.cases, diff:r.total, list:r.differences })],
  ['C0 profile records (core)', ()=>profileCore(),  r=>({ cases:r.cases, diff:r.total, list:r.differences })],
  ['VIS1 bus (core)',           ()=>busCore(),      r=>({ cases:r.cases, diff:r.total, list:r.differences })],
  ['NIGHT shell (core)',         ()=>nightShellCore(), r=>({ cases:r.cases, diff:r.total, list:r.differences })],
  ['NIGHT depth curve (core)',   ()=>nightDepthCore(), r=>({ cases:r.cases, diff:r.total, list:r.differences })],
  ['NIGHT cricket schedule (app)', ()=>nightCricketsCore(), r=>({ cases:r.cases, diff:r.total, list:r.differences })],
  ['NIGHT room records (app)',  ()=>nightRooms(),       r=>({ cases:r.cases, diff:r.total, list:r.differences })],   // NIGHT-3
  ['NIGHT room tint (app)',     ()=>nightRoomTint(),    r=>({ cases:r.cases, diff:r.total, list:r.differences, notes:r.notes })],   // DESIGN-1 part B
  ['NIGHT start still (app)',   ()=>nightStartStill(),  r=>({ cases:r.cases, diff:r.total, list:r.differences, notes:r.notes })],   // DESIGN-1 part D
  ['NIGHT hand light anchor (app)', ()=>nightHandLight(), r=>({ cases:r.cases, diff:r.total, list:r.differences, notes:r.notes })],   // NIGHT-13
  ["NIGHT quality (app)", ()=>nightQuality(), r=>({ cases:r.cases, diff:r.total, list:r.differences, notes:r.notes })],   // NIGHT-16
  ["NIGHT visits and Write to us (app)", ()=>nightVisits(), r=>({ cases:r.cases, diff:r.total, list:r.differences, notes:r.notes })],   // STATS-1
  ["RAIN focus law (app)", ()=>rainFocus(), r=>({ cases:r.cases, diff:r.total, list:r.differences, notes:r.notes })],   // RAIN-0
  ["RAIN view law (app)", ()=>rainView(), r=>({ cases:r.cases, diff:r.total, list:r.differences, notes:r.notes })],   // RAIN-0b
  ["RAIN window pick (app)", ()=>rainPick(), r=>({ cases:r.cases, diff:r.total, list:r.differences, notes:r.notes })],   // RAIN-0
  ["RAIN window fade (app)", ()=>rainFade(), r=>({ cases:r.cases, diff:r.total, list:r.differences, notes:r.notes })],   // RAIN-0
  ["RAIN glass law (app)", ()=>rainGlass(), r=>({ cases:r.cases, diff:r.total, list:r.differences, notes:r.notes })],   // RAIN-0
  ["RAIN files (app)", ()=>rainFiles(), r=>({ cases:r.cases, diff:r.total, list:r.differences, notes:r.notes })],   // RAIN-1
  ["RAIN car passes (app)", ()=>rainPasses(), r=>({ cases:r.cases, diff:r.total, list:r.differences, notes:r.notes })],   // RAIN-1
  ["RAIN nature (app)", ()=>rainNature(), r=>({ cases:r.cases, diff:r.total, list:r.differences, notes:r.notes })],   // RAIN-3
  ["NIGHT two rooms (app)", ()=>nightTwoRooms(), r=>({ cases:r.cases, diff:r.total, list:r.differences, notes:r.notes })],   // RAIN-0
  ['NIGHT music bed law (app)', ()=>nightBedLaw(),     r=>({ cases:r.cases, diff:r.total, list:r.differences })],   // NIGHT-3 stage 4
  ['NIGHT music bed v2 law (app)', ()=>nightBed2Law(), r=>({ cases:r.cases, diff:r.total, list:r.differences, notes:r.notes })],   // NIGHT-4
  ['VIS1c fireflies (core)',    ()=>fliesCore(),    r=>({ cases:r.cases, diff:r.total, list:r.differences })],
  ['NIGHT cycle (core)',        ()=>nightCore(),    r=>({ cases:r.cases, diff:r.total, list:r.differences })],   // RUN 9
  ['FOREST life (core)',        ()=>lifeCore(),     r=>({ cases:r.cases, diff:r.total, list:r.differences })],   // RUN 9 (slice 2)
  ['FOREST answers (app)',      ()=>forestAnswersCore(), r=>({ cases:r.cases, diff:r.total, list:r.differences, notes:r.notes })],   // NIGHT-6 slice 1
  ['FOREST melody (app)',       ()=>forestMelodyCore(), r=>({ cases:r.cases, diff:r.total, list:r.differences, notes:r.notes })],   // NIGHT-6 slice 2
  ['FOREST floor (app)',        ()=>forestFloorCore(), r=>({ cases:r.cases, diff:r.total, list:r.differences, notes:r.notes })],   // NIGHT-6 slice 3
  ['FOREST stream (app)',       ()=>forestStreamCore(), r=>({ cases:r.cases, diff:r.total, list:r.differences, notes:r.notes })],   // NIGHT-6 slice 4
  ['FOREST ground (app)',       ()=>forestGroundCore(), r=>({ cases:r.cases, diff:r.total, list:r.differences, notes:r.notes })],   // NIGHT-8
  ['NIGHT stream sound (app)',  ()=>nightStreamSound(), r=>({ cases:r.cases, diff:r.total, list:r.differences, notes:r.notes })],   // NIGHT-8
  ['FOREST wood (app)',         ()=>forestWoodCore(), r=>({ cases:r.cases, diff:r.total, list:r.differences, notes:r.notes })],   // NIGHT-6 slice 5
  ['FOREST bark moss (app)',    ()=>forestBarkMoss(), r=>({ cases:r.cases, diff:r.total, list:r.differences, notes:r.notes })],   // NIGHT-8b
  ['FOREST bark layouts (app)', ()=>forestBarkLayouts(), r=>({ cases:r.cases, diff:r.total, list:r.differences, notes:r.notes })],   // NIGHT-8c
  ['FOREST natural (app)',     ()=>forestNatural(), r=>({ cases:r.cases, diff:r.total, list:r.differences, notes:r.notes })],   // FOREST-2
  ['RAIN timbres (app)',       ()=>rainTimbres(), r=>({ cases:r.cases, diff:r.total, list:r.differences, notes:r.notes })],   // RAIN-4
  ['RAIN jazz bed (app)',      ()=>rainJazz(), r=>({ cases:r.cases, diff:r.total, list:r.differences, notes:r.notes })],   // RAIN-4
  ['RAIN piano comping (app)', ()=>rainComp(), r=>({ cases:r.cases, diff:r.total, list:r.differences, notes:r.notes })],   // small fixes (2026-11-17)
  ['RAIN lo-fi bed (app)',     ()=>rainLofi(), r=>({ cases:r.cases, diff:r.total, list:r.differences, notes:r.notes })],   // RAIN-4c
  ['RAIN life law (app)',      ()=>rainLife(), r=>({ cases:r.cases, diff:r.total, list:r.differences, notes:r.notes })],   // RAIN-5
  ['RAIN sky law (app)',       ()=>rainSky(), r=>({ cases:r.cases, diff:r.total, list:r.differences, notes:r.notes })],   // RAIN-5c
  ['RAIN far life (app)',      ()=>rainFar(), r=>({ cases:r.cases, diff:r.total, list:r.differences, notes:r.notes })],   // RAIN-5d
  ['FOREST fireflies visit the light (app)', ()=>forestFliesVisit(), r=>({ cases:r.cases, diff:r.total, list:r.differences, notes:r.notes })],   // NIGHT-8b
  ['NIGHT stream recording (app)', ()=>nightStreamRec(), r=>({ cases:r.cases, diff:r.total, list:r.differences, notes:r.notes })],   // NIGHT-8b
  ['NIGHT full-screen icons (app)', ()=>nightFsIcons(), r=>({ cases:r.cases, diff:r.total, list:r.differences, notes:r.notes })],   // NIGHT-8b
  ['NIGHT scales loaded (app)', ()=>nightScalesLoad(), r=>({ cases:r.cases, diff:r.total, list:r.differences, notes:r.notes })],   // CORE-20
  ['NIGHT early model files (app)', ()=>nightEarlyModel(), r=>({ cases:r.cases, diff:r.total, list:r.differences, notes:r.notes })],   // CORE-20
  ['CORE-22 MediaPipe from our origin (core)', ()=>coreMpOwn(), r=>({ cases:r.cases, diff:r.total, list:r.differences, notes:r.notes })],   // CORE-22
  ['NIGHT precache list (app)', ()=>nightPrecacheList(), r=>({ cases:r.cases, diff:r.total, list:r.differences, notes:r.notes })],   // NIGHT-14
  ['FOREST relief (app)',       ()=>forestRelief(), r=>({ cases:r.cases, diff:r.total, list:r.differences, notes:r.notes })],   // NIGHT-9
  ['FOREST water flow (app)',   ()=>forestWaterFlow(), r=>({ cases:r.cases, diff:r.total, list:r.differences, notes:r.notes })],   // NIGHT-9
  ['NIGHT camera names (app)',  ()=>nightCameraNames(), r=>({ cases:r.cases, diff:r.total, list:r.differences, notes:r.notes })],   // NIGHT-10
  ['NIGHT storage persist (app)', ()=>nightPersist(), r=>({ cases:r.cases, diff:r.total, list:r.differences, notes:r.notes })],   // NIGHT-15
  ['NIGHT in-app browsers (app)', ()=>nightInApp(), r=>({ cases:r.cases, diff:r.total, list:r.differences, notes:r.notes })],   // NIGHT-11 part 2
  ['NIGHT coaching line (app)', ()=>nightCoachLaw(), r=>({ cases:r.cases, diff:r.total, list:r.differences, notes:r.notes })],   // NIGHT-11 part 4
  ['NIGHT pixel budget law (app)', ()=>nightPixels(), r=>({ cases:r.cases, diff:r.total, list:r.differences, notes:r.notes })],   // NIGHT-11 part 5
  ['FOREST gust (app)',         ()=>forestGustCore(), r=>({ cases:r.cases, diff:r.total, list:r.differences, notes:r.notes })],   // NIGHT-6 slice 6
  ['FOREST canopy (app)',       ()=>forestCanopyCore(), r=>({ cases:r.cases, diff:r.total, list:r.differences, notes:r.notes })],   // NIGHT-6 slice 7
  ['RAIN window quads (app)',   ()=>rainWindowQuads(), r=>({ cases:r.cases, diff:r.total, list:r.differences, notes:r.notes })],   // RAIN-2
  ['RAIN wave mid-pass (app)',  ()=>rainWaveMidPass(), r=>({ cases:r.cases, diff:r.total, list:r.differences, notes:r.notes })],   // RAIN-2
  ['RAIN city kit (app)',       ()=>rainCityKit(), r=>({ cases:r.cases, diff:r.total, list:r.differences, notes:r.notes })],   // RAIN-2
  ['FOREST paint (app)',        ()=>forestPaintCore(), r=>({ cases:r.cases, diff:r.total, list:r.differences, notes:r.notes })],   // NIGHT-6 slice 8
  ['FOREST hidden (app)',       ()=>forestHiddenCore(), r=>({ cases:r.cases, diff:r.total, list:r.differences, notes:r.notes })],   // NIGHT-6 slice 9
  ['NIGHT texts both languages (app)', ()=>nightTextsCore(), r=>({ cases:r.cases, diff:r.total, list:r.differences, notes:r.notes })],   // NIGHT-7
  ['NIGHT texts in every language (app)', ()=>nightTextsAll(), r=>({ cases:r.cases, diff:r.total, list:r.differences, notes:r.notes })],   // LANG-1
  ['CORE-27 idle search cadence (core)', ()=>idleSearch(), r=>({ cases:r.cases, diff:r.total, list:r.differences, notes:r.notes })],   // CORE-27
  ['CORE-29 one-hand search cadence (core)', ()=>oneSearch(), r=>({ cases:r.cases, diff:r.total, list:r.differences, notes:r.notes })],   // CORE-29
  ['CORE-36 more hands (core)', ()=>moreHands(), r=>({ cases:r.cases, diff:r.total, list:r.differences, notes:r.notes })],   // CORE-36
  ['RAIN effects hand (app)', ()=>rainFxLaw(), r=>({ cases:r.cases, diff:r.total, list:r.differences, notes:r.notes })],   // RAIN-6
  ['RAIN-7 law (app)', ()=>rain7Law(), r=>({ cases:r.cases, diff:r.total, list:r.differences, notes:r.notes })],   // RAIN-7
  ['RAIN-10 gait, clothes and the lamp (app)', ()=>rain10Gait(), r=>({ cases:r.cases, diff:r.total, list:r.differences, notes:r.notes })],   // RAIN-10
  ['ROOM shader copies (app)', ()=>roomShaderCopies(), r=>({ cases:r.cases, diff:r.total, list:r.differences, notes:r.notes })],   // SPEED-1 step 13
  ['SHARE mp4 writer (app)', ()=>shareMp4(), r=>({ cases:r.cases, diff:r.total, list:r.differences, notes:r.notes })],   // SHARE-1
  ['RELEASE-1 people clothes (app)', ()=>release1Clothes(), r=>({ cases:r.cases, diff:r.total, list:r.differences, notes:r.notes })],   // RELEASE-1 (A)
  ['RELEASE-1 people come and go (app)', ()=>release1Stay(), r=>({ cases:r.cases, diff:r.total, list:r.differences, notes:r.notes })],   // RELEASE-1 (A)
  ['RELEASE-1 vehicle bodies (app)', ()=>release1Bodies(), r=>({ cases:r.cases, diff:r.total, list:r.differences, notes:r.notes })],   // RELEASE-1 (B)
  ['RELEASE-1 no vehicle through another (app)', ()=>release1NoOverlap(), r=>({ cases:r.cases, diff:r.total, list:r.differences, notes:r.notes })],   // RELEASE-1 (C)
  ['RELEASE-1 small life (app)', ()=>release1Small(), r=>({ cases:r.cases, diff:r.total, list:r.differences, notes:r.notes })],   // RELEASE-1 (C)
  ['NIGHT silent switch (app)', ()=>nightSilentSwitch(), r=>({ cases:r.cases, diff:r.total, list:r.differences, notes:r.notes })],   // SAFARI-1
  ['RAIN street law (app)', ()=>rainStreetLaw(), r=>({ cases:r.cases, diff:r.total, list:r.differences, notes:r.notes })],   // RAIN-6b
  ['NIGHT home screen (app)', ()=>nightHomeScreen(), r=>({ cases:r.cases, diff:r.total, list:r.differences, notes:r.notes })],   // NIGHT-7c
  ['NIGHT forest files (app)',  ()=>nightForestFiles(), r=>({ cases:r.cases, diff:r.total, list:r.differences, notes:r.notes })],   // NIGHT-6 (the files rule, the size budget)
  ['OLD NAME gone',             ()=>oldNameGone(),  r=>({ cases:r.cases, diff:r.total, list:r.differences })],   // SPLIT-2
  ['NIGHT rare events (core)',  ()=>rareCore(),     r=>({ cases:r.cases, diff:r.total, list:r.differences })],   // RUN 9 (slice 4)
  ['NIGHT-1 headroom sums (tool)', ()=>headroomCalc(), r=>({ cases:r.cases, diff:r.total, list:r.differences })],
  ['CAL0 hand measuring (tool)', ()=>handStatsCalc(), r=>({ cases:r.cases, diff:r.total, list:r.differences })],   // CORE-1 CP1
  ['CAL1-3 hand calibration (core)', ()=>handCalCore(), r=>({ cases:r.cases, diff:r.total, list:r.differences })],   // CORE-1 CP2
  ['SPACE stand loop (app)',    ()=>spaceStandApp(), r=>({ cases:r.cases, diff:r.total, list:r.differences })],   // SPACE-2
  ['SPACE one player (app)',    ()=>spacePlayerApp(), r=>({ cases:r.cases, diff:r.total, list:r.differences })],   // SPACE-3
  ['SPACE demo play (app)',    ()=>spaceDemoApp(),   r=>({ cases:r.cases, diff:r.total, list:r.differences })],   // SPACE-4
  ['SPACE lesson per player (app)', ()=>spaceLessonApp(), r=>({ cases:r.cases, diff:r.total, list:r.differences })],   // SPACE-6
  ['SPACE counter (app)',      ()=>spaceCountApp(),  r=>({ cases:r.cases, diff:r.total, list:r.differences })],   // SPACE-11
  ['SPACE QR code (app)',      ()=>spaceQrApp(),     r=>({ cases:r.cases, diff:r.total, list:r.differences })],   // SPACE-29
  ['SPACE licence laws (app)', ()=>spaceLicenceApp(), r=>({ cases:r.cases, diff:r.total, list:r.differences })],   // SPACE-31
  ['SPACE phone control laws (app)', ()=>spaceControlApp(), r=>({ cases:r.cases, diff:r.total, list:r.differences })],   // SPACE-33
  ['SPACE hand order (app)',   ()=>spaceOrderApp(),  r=>({ cases:r.cases, diff:r.total, list:r.differences })],   // SPACE-15
  ['JAM hearing (app)',        ()=>jamHearing(),     r=>({ cases:r.cases, diff:r.total, list:r.differences, notes:r.notes })],   // JAM-1
];
/* JAM-1: the hearing (apps/jam/pure/hear.js) on synthetic music, exact (tools/jam-hear-check.mjs: keys, a modulation, chords, noise, tuning, own notes,
   borrowed chords, with CONTROLS that must fail); and Jam's profile = Light's but for its id and name (Jam is Light that listens) */
async function jamHearing(){
  const d=[], notes=[]; let n=0;
  const J=await import(new URL('./jam-hear-check.mjs', import.meta.url).href);
  for(const r of J.jamHearRows()){ n++; if(!r.ok) d.push(r.name+': '+r.msg); }
  const rd=async f=>JSON.parse(await readFile(new URL('../'+f, import.meta.url),'utf8')), L=await rd('apps/light/data/light.json'), Jp=await rd('apps/jam/data/jam.json');
  n++; const strip=r=>JSON.stringify({ ...r, id:null, name:null }); if(strip(L)!==strip(Jp) || Jp.id!=='profile.jam') d.push('profile.jam must be Light\'s profile with its own id and name');
  notes.push(n+' cases');
  return { cases:n, total:d.length, differences:d, notes };
}

out(`[probe-data] running ${ROWS.length} checks (40 s to 2 min, depending on the machine; T2 is the longest) — one line per check as it finishes`);
const keep={ log:console.log, warn:console.warn, table:console.table, info:console.info }, mute=()=>{};
const rows=[], lists=[];
for(const [name,run,read] of ROWS){
  if(ONLY && !name.includes(ONLY)) continue;
  const t0=performance.now(); let row;
  if(!verbose){ console.log=console.warn=console.table=console.info=mute; }
  try{ let res=run(); if(res && typeof res.then==='function') res=await res;
       const x=read(res); row={ check:name, cases:x.cases, differences:x.diff }; if(x.notes) Object.defineProperty(row, 'notes', { value:x.notes }); if(x.diff) lists.push([name, x.list||[]]); }
  catch(err){ row={ check:name, cases:'—', differences:'ERROR' }; lists.push([name,[String(err&&err.stack||err)]]); }
  finally{ Object.assign(console,keep); }
  row.ms=Math.round(performance.now()-t0);
  row.status= row.differences===0 ? 'pass' : 'FAIL';
  rows.push(row);
  out(`[probe-data] ${row.status==='pass'?'pass':'FAIL'} · ${name} · ${row.cases} cases · ${row.differences} differences · ${row.ms} ms`);
  for(const x of row.notes||[]) out(`[probe-data]     ${x}`);   // NIGHT-4: a row's notes (numbers worth seeing, not judged)
}
console.table(rows);
for(const [name,list] of lists){ console.warn(`[probe-data] ${name}: first differences`); list.slice(0,5).forEach(m=>console.warn('   '+m)); }
const problems=loadReport.problems||[];
if(problems.length){ console.warn(`[probe-data] data files: ${problems.length} problem(s) — a broken file is skipped by the loader`); problems.slice(0,10).forEach(m=>console.warn(`   ${m.file} — ${m.why}`)); }
if(loadReport.emergency) console.warn('[probe-data] data files: the loader fell back to the EMERGENCY PAIR — data/ could not be read');
const regBad=REG.rowProblems();   // PROBE1: duplicate names, shared places, bad shapes in the registry
if(regBad.length){ console.warn(`[probe-data] probe rows registry: ${regBad.length} problem(s)`); regBad.slice(0,5).forEach(m=>console.warn('   '+m)); }
const nDiff=regBad.length+rows.reduce((n,r)=>n+(typeof r.differences==='number'?r.differences:1),0);
const pass=nDiff===0 && !problems.length && !loadReport.emergency && !ONLY;   // --only is never a pass of the whole runner
verdict(pass, `${ONLY ? `--only «${ONLY}»: ` : ''}${rows.length} checks, ${nDiff} differences, data files ${loadReport.files} (${problems.length} problems) · load ${loadMs} ms · total ${((performance.now()-T00)/1000).toFixed(1)} s`);
