/* LAT2 — the hand DETECTOR: MediaPipe's hand model, worker-safe (no DOM — it runs inside core/hand-worker.js and, as the fallback, on
   the main thread through vision.js). Two models built from ONE downloaded model file: L2 (numHands 2) and L1 (numHands 1); which one
   runs on a frame is chosen by the search schedule (core/handsched.js) — the caller passes the action. Results go out as PLAIN data
   ({ landmarks, handednesses }), the same shape on both paths. Frames are ImageBitmaps (a snapshot of one camera frame).
   Measured (headless, LAT2a): L2 on one hand 87 ms (it palm-searches every frame), L1 45 ms; switching numHands by setOptions ≈ 1 s per
   switch (graph rebuild, tracking lost) — hence two models. The FIRST detection of a model stalls ≈ 1.3–1.6 s (shaders): `warm` runs
   it on a blank frame before the app shows (the 1188-ms startup task of LAT1b was this first detection). */
import { schedRetry } from './pure/handsched.js';

/* CORE-22 (opt-in): where MediaPipe's files come from. 'cdn' (the default: jsDelivr + Google storage, exactly as before) or 'own' — the very
   same files (byte for byte, core/vendor/mediapipe/<MP_VER>/README.md) from our own origin, so a page's CSP can name only 'self'. The library
   is a dynamic import of the chosen address (it was a static import of the CDN's: a static import cannot choose). */
export const MP_VER='0.10.35';
export const MP_WASM="https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.35/wasm";
export const MP_MODEL="https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task";
export const MP_SOURCES=Object.freeze({
  cdn:Object.freeze({ lib:"https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.35", wasm:MP_WASM, model:MP_MODEL }),
  own:Object.freeze({ lib:new URL('./vendor/mediapipe/0.10.35/vision_bundle.mjs', import.meta.url).href, wasm:new URL('./vendor/mediapipe/0.10.35/wasm', import.meta.url).href,
    model:new URL('./vendor/mediapipe/0.10.35/hand_landmarker.task', import.meta.url).href }) });
export const mpFilesOf=src=>MP_SOURCES[src==='own' ? 'own' : 'cdn'];

/* plain copy of a result: landmarks [[{x,y,z}]] and handednesses [[{categoryName, score, index, displayName}]] */
export function plainResult(r){
  const L=(r&&r.landmarks)||[], H=(r&&(r.handednesses||r.handedness))||[];
  return { landmarks:L.map(h=>h.map(p=>({ x:p.x, y:p.y, z:p.z }))),
           handednesses:H.map(c=>c.map(k=>({ categoryName:k.categoryName, score:k.score, index:k.index, displayName:k.displayName }))) };
}
export const EMPTY_RESULT=Object.freeze({ landmarks:[], handednesses:[] });

/* build both models (sequentially: MediaPipe's loader keeps one global while it starts a model) and warm each on a blank frame.
   `blank` makes the warm-up frame (OffscreenCanvas). Runs on the main thread or in a CLASSIC worker (MediaPipe loads its WebAssembly
   loader with a script tag or importScripts; in a module worker the second model could not start). */
/* CORE-18 (opt-in; NIGHT-11 part 2, audit W9): the model file with its progress (progress(frac 0…1, or NaN without a known size, bytes)) and a stall
   timeout — no byte for stallMs fails it (an Error with modelKind 'stall' | 'net', for the app's words and «Try again») */
async function modelFetch(url, progress, stallMs, fresh=false){
  const ac=typeof AbortController!=='undefined' ? new AbortController() : null; let tm=0;
  const arm=()=>{ clearTimeout(tm); if(ac && stallMs>0) tm=setTimeout(()=>ac.abort(), stallMs); };
  arm();
  try{
    const r=await fetch(url, { ...(ac ? { signal:ac.signal } : {}), ...(fresh ? { cache:'reload' } : {}) }); if(!r.ok) throw new Error('the hand model answered '+r.status);   // CORE-20: a retry never takes a failed preloaded copy
    const total=+(r.headers.get('content-length')||0);
    if(!r.body || !r.body.getReader){ const b=new Uint8Array(await r.arrayBuffer()); progress(1, b.length); return b; }
    const rd=r.body.getReader(), parts=[]; let got=0;
    for(;;){ const { done, value }=await rd.read(); if(done) break; parts.push(value); got+=value.length; arm(); progress(total>0 ? Math.min(1, got/total) : NaN, got); }
    const out=new Uint8Array(got); let o=0; for(const p of parts){ out.set(p, o); o+=p.length; } progress(1, got); return out;
  }catch(e){
    if(ac && ac.signal.aborted) throw Object.assign(new Error(`the hand model stopped arriving (nothing for ${Math.round(stallMs/1000)} s)`), { name:'TimeoutError', modelKind:'stall' });
    throw Object.assign(e instanceof Error ? e : new Error(String(e)), { modelKind:'net' });
  } finally { clearTimeout(tm); }
}
/* CORE-20 (opt-in): fresh — a RETRY after a failed start: the model with cache 'reload' and MediaPipe's loader and binary with «?retry», so nothing
   preloaded by the page that failed is taken again (absent: exactly as before). CORE-22 (opt-in): files 'own' — MediaPipe from our origin (mpFilesOf).
   CORE-23 (opt-in): hold — an async function awaited before each heavy step (both builds, both warm-ups), so a young camera request's answer
   is not timed behind them (absent: no extra await, exactly as before) */
/* CORE-36 (opt-in): maxHands 3…4 — a third model LN (numHands maxHands) for the schedule's 'search' and 'trackN' (pure/handsched.js); 2 (the
   default): no third model, every action exactly as before */
export async function createDetector({ delegate='GPU', blank=null, step=null, progress=null, stallMs=0, fresh=false, files:src='cdn', hold=null, maxHands=2 }={}){
  const at=mpFilesOf(src), { HandLandmarker, FilesetResolver }=await import(at.lib);
  const files=await FilesetResolver.forVisionTasks(at.wasm);
  if(fresh){ files.wasmLoaderPath+='?retry'; files.wasmBinaryPath+='?retry'; }
  if(step) await step('model');
  const buf= progress ? await modelFetch(at.model, progress, stallMs, fresh) : new Uint8Array(await (await fetch(at.model, fresh ? { cache:'reload' } : undefined)).arrayBuffer());   // the model file once, for both models (CORE-18: with its progress when asked)
  const mk=n=>HandLandmarker.createFromOptions(files,{ baseOptions:{ modelAssetBuffer:buf.slice(), delegate },
    runningMode:'VIDEO', numHands:n, minHandDetectionConfidence:0.5, minTrackingConfidence:0.5 });
  if(hold) await hold();
  const L2=await mk(2);
  if(hold) await hold();
  const L1=await mk(1);
  const nMax=Math.max(2, Math.min(4, maxHands|0));
  if(nMax>2 && hold) await hold();
  const LN= nMax>2 ? await mk(nMax) : null;
  let ts=0, slowMs=0, script=null, scriptI=0, fake=false;
  const nextTs=t=>{ ts=Math.max(ts+1, Math.floor(t)); return ts; };   // VIDEO mode: strictly increasing timestamps per model
  const warmMs={};
  const warmOne=(k,L)=>{ const t0=performance.now(); L.detectForVideo(blank(), nextTs(performance.now())); warmMs[k]=performance.now()-t0; };
  const warm=()=>{ warmOne('L2',L2); warmOne('L1',L1); if(LN) warmOne('LN',LN); };
  /* at start the two warm-ups are two tasks with a yield between them (the step awaits a paint on the main thread): two shorter
     freezes behind the start card instead of one long one */
  if(blank){ if(step) await step('warm'); if(hold) await hold(); warmOne('L2',L2); if(step) await step('warm2'); if(hold) await hold(); warmOne('L1',L1);
    if(LN){ if(step) await step('warm3'); if(hold) await hold(); warmOne('LN',LN); } }
  const model=a=> a==='track1' ? L1 : LN && (a==='search' || a==='trackN') ? LN : L2;
  /* one frame: run `action` ('skip' runs nothing); a tracking action that found no hand retries a search (schedRetry). Returns the
     plain result, the action that finally ran and the model time. Probe hooks: slowMs (busy-wait, a detector slower than the camera)
     script (hand counts per run seen by the SCHEDULE — the result itself stays what the model returned) and fake (a made-up hand is
     added to every result: the worker = main-thread comparison's CONTROL) */
  function run(src, t, action, policy){
    const t0=performance.now(); let res=EMPTY_RESULT, a=action, n=0;
    const once=x=>{ if(x==='skip') return EMPTY_RESULT; return plainResult(model(x).detectForVideo(src, nextTs(t))); };
    const count=(r,x)=> script ? Math.min(script[Math.min(scriptI++, script.length-1)], x==='track1'?1: LN && x!=='track2' ? nMax : 2) : r.landmarks.length;   // the script = hands IN VIEW; L1 sees one
    res=once(a); n=count(res,a);
    const re=schedRetry(a, n, policy);
    if(re){ a=a+'>'+re; res=once(re); n=count(res,re); }
    if(fake) res={ landmarks:[...res.landmarks, Array.from({ length:21 }, (_,i)=>({ x:0.5, y:0.5+i/100, z:0 }))], handednesses:[...res.handednesses, [{ categoryName:'Left', score:1, index:0, displayName:'Left' }]] };
    if(slowMs){ const e=performance.now()+slowMs; while(performance.now()<e); }
    return { res, action:a, n, ms:performance.now()-t0 };
  }
  return {
    run, warmMs,
    /* both models move; then both warm up — the first inference after a switch stalls, and MediaPipe prints its processor line (LAT1b)
       only at that first inference: warmed here, the line lands in the switch's own window, not later under the next setting */
    async setDelegate(d){ await L2.setOptions({ baseOptions:{ delegate:d } }); await L1.setOptions({ baseOptions:{ delegate:d } }); if(LN) await LN.setOptions({ baseOptions:{ delegate:d } }); if(blank) warm(); },
    dbg(o={}){ if('slowMs' in o) slowMs=+o.slowMs||0; if('script' in o){ script=o.script||null; scriptI=0; } if('fake' in o) fake=!!o.fake; },
    close(){ try{ L2.close(); }catch(e){} try{ L1.close(); }catch(e){} if(LN) try{ LN.close(); }catch(e){} },
  };
}
