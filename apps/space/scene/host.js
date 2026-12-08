/* THE SCENE HOST and Night's BACKGROUNDS (VIS1b, RUN 6; Night's own since CORE-8 — the shared UI reaches it through hooks.scene).
   The scene: a WebGL canvas #scene UNDER the 2D canvas, made only while a room shows, destroyed when it does not (its context released: the GPU
   goes back to the hand model); three.js r128 loaded lazily from our own origin. Levels full / reduced / minimal (minimal = no WebGL: the room's
   2D stand-in, also the fallback when WebGL is missing or lost); the room draws at its own rate and reads the bus only.
   NIGHT-3: ROOMS are registered by id (apps/night/rooms/index.js: record, 2D stand-in, scene code loaded on first open); the current room is
   the first registered, or the one set (sceneRoomSet, sceneSwitch). NIGHT-3 stage 5 part 2: every OPENING is a dark moment — hand detection
   paused (scenePausing, the boot option detectPause) and the picture veiled until the new room has rendered two frames, then it fades in; a
   failed opening drops the renderer (the room's 2D stand-in, never black), and one past OPEN_LATE_MS shows the stand-in while it goes on.
   A switch fades the picture out first and keeps the WebGL context. BACKGROUNDS: «camera» (the camera module's picture), «dark» (black, no WebGL), «forest» = the current
   room's picture (the stored value keeps its old name). The background changes only the picture: sound, note layout and crop are untouched. */
import { stackAdd, stackSet } from '../../../core/legacy-ui/views/stack.js';
import { cv } from '../../../core/palette.js';
import { ctx, canvas as cv2d, pumpStats } from '../../../core/vision.js';
import { sceneRatio, stepsOf, guardNew, guardNext } from '../pure/pixels.js';   // NIGHT-11 part 5: the pixel budget and its guard
import { BUS } from '../../../core/pure/bus.js';
import { heardMs } from '../pure/heard.js';   // NIGHT-6 slice 1: the music bed's events shown when heard
import { speedOff } from '../speed.js';   // SPEED-1: the rooms built as before SPEED when asked
import { skipDarkLights } from './lightskip.js';   // SPEED-1 step 2
import { stageDraw } from '../stage.js';   // SPACE-18 step 3
import { themeOf } from '../theme.js';
import { handLightNew, handLightStep } from '../pure/handlight.js';   // NIGHT-13: the hand's light between the thumb and the nearest finger
const READ=BUS.reader();   // RUN 9: the mood at the room's opening, read-only (the frames read the bus they are given)

export const BACKGROUNDS=Object.freeze(['forest','dark','camera','stage']);   // SPACE-18: «stage» = the look's own backdrop (stage.js), the room heard only
/* RUN 9 (slice 5): THE QUALITY LEVELS — what each draws (the room's own counts: its record's levels). The scene renders at a REDUCED
   resolution (the forest is soft): scale × CSS pixels (never above 1 device pixel per CSS pixel); high 60 fps, medium 30 fps (the «Lighter
   forest»), low = no WebGL at all (the 2D stand-in). Only high has the playing light's shadow (a point light's shadow renders the scene 6 more
   times — measured: the largest share of the forest's cost to hand detection). */
const LV={ full:{ scale:0.85, fps:60, shadow:true }, reduced:{ scale:0.6, fps:30, shadow:false }, minimal:{ scale:0, fps:0, shadow:false } };
let shadowOver=null, optOver=null;   // probe / measurement only: force the shadow on / off at the next opening (null = the level's); optOver { scale, lv } overrides
/* an app registers its rooms (id → { load() → its build function, standIn(ctx, W, H, hands, cv), three() → the library, heard(dt, hands) optional —
   NIGHT-15: what the room's sound takes from the hands while its picture is not drawn }); a page with none never loads three.js */
const ROOMS=new Map();
let threeLoad=null, roomId=null;
export const sceneRoomAdd=(id, rec)=>{ ROOMS.set(id, rec); threeLoad=rec.three; if(!roomId) roomId=id; };
/* a development room leaves again (the current room falls back to the first) */
export const sceneRoomRemove=id=>{ if(!ROOMS.delete(id)) return false; if(roomId===id) roomId=ROOMS.keys().next().value||null; return true; };
export const sceneRooms=()=>[...ROOMS.keys()];
export const sceneRoom=()=>roomId;
/* the current room without opening it (the remembered room at the start; a switch while the picture is Dark or Camera) */
export const sceneRoomSet=id=>{ if(!ROOMS.has(id)) return false; roomId=id; return true; };
const REDUCE=typeof matchMedia==='function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
/* RUN 8 (slice 4): the scene's QUALITY is a choice remembered on this device (the development switch in Night's ⓘ: high / medium / low =
   full / reduced / minimal); nothing switches by itself yet (C8 decides from measurements) */
const LEVEL_KEY='handsong.sceneLevel';
const storedLevel=()=>{ try{ const v=localStorage.getItem(LEVEL_KEY); return v && LV[v] ? v : null; }catch(e){ return null; } };
export const SCENE_LEVEL_DEFAULT='reduced';   // RUN 9 (slice 5): medium — high costs 30–40 % of hand detection on the user's laptop (measured); high stays a choice
/* NIGHT-3 stage 5 part 2: a device that reports 2 GB or less starts its rooms at medium at most (a stored «high» included) */
const LOW_MEM=typeof navigator!=='undefined' && navigator.deviceMemory>0 && navigator.deviceMemory<=2;
/* NIGHT-11 part 5: THE DETAILED CRASH GUARD — a flag kept while the room runs at Detailed with the page visible, cleared on a clean exit (pagehide),
   when the page hides, when the level changes or the room closes. Found at the next start (the page was killed at Detailed): the start opens at
   Standard (remembered) and says why once (sceneStartNote). */
const RUN_KEY='handsong.nightDetailedRun';
let runOn=false, startNote=null;
const runFlag=v=>{ runOn=!!v; try{ if(v) localStorage.setItem(RUN_KEY, '1'); else localStorage.removeItem(RUN_KEY); }catch(e){} };
const runFound=()=>{ try{ return localStorage.getItem(RUN_KEY)==='1'; }catch(e){ return false; } };
const startLevel=()=>{ const v=storedLevel()||SCENE_LEVEL_DEFAULT;
  if(v==='full' && runFound()){ runFlag(false); startNote='detailed-crash'; try{ localStorage.setItem(LEVEL_KEY, 'reduced'); }catch(e){} return 'reduced'; }
  return LOW_MEM && v==='full' ? 'reduced' : v; };
addEventListener('pagehide', ()=>{ if(runOn) runFlag(false); });
document.addEventListener('visibilitychange', ()=>{ if(document.visibilityState==='hidden' && runOn) runFlag(false); });
const heldAt=new Map();   // RUN 9: owner → when its note began (ms)
let THREE=null, loading=null, renderer=null, glCanvas=null, onLost=null, room=null, want=null, level=startLevel(), made=0, live=0, last=0, notesSeq=0, bg='camera';
/* NIGHT-14c: DETAILED HELD BACK — the player chose Detailed, but its pictures are not here without the network (the precache still topping up, or
   offline): the room opens at Standard — never a missing picture — and the choice stays (sceneLevel() still answers Detailed, the setting is not
   rewritten). Detailed comes back once its files are in: the precache says so ('night-files-in', apps/night/update.js) and the switch waits for a
   quiet moment — the page back in view — so a playing player never sees the forest rebuilt; any later opening checks again. holdOff: the probes'
   CONTROL only (opens Detailed regardless, as before) */
let held=null, holdOff=false, backDue=false;
async function holdCheck(R){
  if(held){ level=held; held=null; }
  if(level!=='full' || holdOff || !R.has) return;
  let ok=true; try{ ok=await R.has({ level:'full' }); }catch(e){}
  if(!ok){ held='full'; level='reduced'; } }
function comeBack(){
  if(!backDue || held!=='full' || document.visibilityState!=='visible') return; backDue=false;
  const R=ROOMS.get(roomId); if(!R || !R.has || bg!=='forest' || !room) return;
  R.has({ level:'full' }).then(ok=>{ if(ok && held==='full') setSceneLevel('full'); }, ()=>{}); }
addEventListener('night-files-in', ()=>{ if(held==='full'){ backDue=true; if(!room) comeBack(); } });
document.addEventListener('visibilitychange', comeBack);
/* NIGHT-6: the music bed's events (bus «bed», each at its audio time) reach the room at the page time they are heard (the bus «audioClock», the
   shell's); bedLate — probe CONTROL only: map through the current time, ignoring the output latency. OPEN_LOG — every opening of this page
   session (the first is the cold one: three.js, the files, every program compiled) */
let bedSeq=0, bedLate=false; const OPEN_LOG=[];
/* NIGHT-3 stage 5 part 2: THE OPENING in progress { id, t0, frames, late, waits }; the switch's fades (ms; --night-scene-out / -in in night.css);
   an opening past OPEN_LATE_MS shows the stand-in and lets detection run again */
let opening=null, pauseOff=false, lateMs=8000, openHook=null;
export const SCENE_FADE=Object.freeze({ out:500, in:800 }), OPEN_LATE_MS=8000;
const OPENS={ begun:0, done:0, failed:0, late:0 };
const errors=[], info={ fps:0, ms:0, frames:0, t0:0 };

/* three.js r128, once (own origin; CSP script-src 'self') */
export function loadThree(){
  return loading || (loading=threeLoad().then(()=>{ const T=globalThis.THREE;
    if(!T || T.REVISION!=='128') throw new Error('three.js r128 did not load'); THREE=T; return T; }).catch(e=>{ loading=null; throw e; }));
}
function makeRenderer(){
  try{
    const c=document.createElement('canvas'); c.id='scene'; c.className='veil'; c.setAttribute('aria-hidden','true');   // born veiled: it fades in once its room has drawn
    const r=new THREE.WebGLRenderer({ canvas:c, antialias:level==='full', powerPreference:'high-performance' });
    made++; live++;
    r.outputEncoding=THREE.sRGBEncoding; r.toneMapping=THREE.ACESFilmicToneMapping; r.toneMappingExposure=1.0; r.info.autoReset=false;   // NIGHT-6 slice 8: the frame resets it (a frame may take several passes)
    r.shadowMap.enabled=shadowOn(); r.shadowMap.type=THREE.PCFSoftShadowMap;
    onLost=e=>{ e.preventDefault(); errors.push('context lost'); lostOne(); };   // a real loss (our own close removes it first)
    c.addEventListener('webglcontextlost', onLost);
    cv2d.parentNode.insertBefore(c, cv2d); glCanvas=c;
    return r;
  }catch(e){ errors.push('no WebGL: '+(e&&e.message||e)); return null; }
}
/* NIGHT-11 part 1 (audit W6): a LOST CONTEXT — phones lose them when a page sits in the background. The room's 2D stand-in at once, then ONE reopen
   at the level it had, once the page is visible (after LOST.delayMs); a second loss in the session is final (the stand-in stays, as before). */
const LOST={ n:0, reopened:0, final:false, reopen:true, delayMs:1000, want:null, stepDown:true, stepped:0 };   // NIGHT-11 part 5: a loss at Detailed reopens at Standard
let lostT=0;
function lostOne(){ const was=level; LOST.n++; level='minimal'; dropRenderer(false); stackSet('scene', false); if(opening) openEnd(opening);
  if(!LOST.reopen || LOST.reopened>=1 || was==='minimal'){ LOST.final=true; LOST.want=null; return; }
  LOST.want=was;
  if(was==='full' && LOST.stepDown){ LOST.want='reduced'; LOST.stepped++; try{ localStorage.setItem(LEVEL_KEY, 'reduced'); }catch(e){} }   // NIGHT-11 part 5: a step down instead of losing the room
  lostWhenVisible(); }
function lostWhenVisible(){ clearTimeout(lostT); lostT=0; if(!LOST.want || document.visibilityState!=='visible') return;
  lostT=setTimeout(()=>{ lostT=0; const lv=LOST.want; LOST.want=null; if(!lv || renderer || bg!=='forest') return; LOST.reopened++;
    sceneOpen(roomId, { level:lv }).catch(e=>{ errors.push('reopen: '+String(e&&e.message||e)); level='minimal'; }); }, LOST.delayMs); }
document.addEventListener('visibilitychange', ()=>{ if(LOST.want) lostWhenVisible(); });
function dropRenderer(force){
  if(glCanvas && onLost){ glCanvas.removeEventListener('webglcontextlost', onLost); onLost=null; }
  if(renderer){ try{ renderer.dispose(); if(force) renderer.forceContextLoss(); }catch(e){} renderer=null; live=Math.max(0, live-1); }
  if(glCanvas){ glCanvas.remove(); glCanvas=null; }
}
/* NIGHT-11 part 5: THE PIXEL BUDGET (pure/pixels.js) — the ratio for this screen and level, less the guard's steps; the measurement's scale override
   keeps today's law. The guard samples the scene's frame rate and the hand detection rate once a second while the room shows (not while it opens). */
let guard=guardNew(), gT=0, gLast=null, gPeriod=1000, viewOver=null, sampleOver=null;
const view=()=>viewOver || { w:innerWidth, h:innerHeight, dpr:devicePixelRatio||1 };
/* PERF-3: the Light quality draws a room that asks at fewer pixels (the canvas is scaled up by the browser; the interface stays sharp) — the forest at
   0.75 of Standard's (measured on an HD 4000: 35 → 24 ms a frame, steady 30 fps); the rain needs none */
const LIGHT_PIX=Object.freeze({ 'room.forest':0.75 });
function ratioNow(){ if(optOver && optOver.scale) return Math.min(devicePixelRatio||1, 1)*optOver.scale; const v=view(); return sceneRatio(v.w, v.h, v.dpr, level, guard.step)*(lightOn && room && LIGHT_PIX[room.id] ? LIGHT_PIX[room.id] : 1); }
const guardReset=()=>{ guard=guardNew(); gLast=null; gT=0; };
function guardTick(t){
  if(t-gT<gPeriod) return; const P=pumpStats();
  if(gLast){ const sec=Math.max(1e-3, (t-gLast.t)/1000), x= sampleOver ? sampleOver() : { fps:info.fps, cap:LV[level].fps, det:(P.detected-gLast.det)/sec, cam:(P.snapped-gLast.snap)/sec };
    const v=view(), was=guard.step; guard=guardNext(guard, { ...x, t:t/1000 }, stepsOf(v.w, v.h, v.dpr, level)); if(guard.step!==was) resize(); }
  gT=t; gLast={ t, det:P.detected, snap:P.snapped }; }
/* a phone that starts driving another display (or a window moved to another monitor) changes its ratio without a resize */
let dprMq=null;
function dprWatch(){ try{ if(dprMq) dprMq.removeEventListener('change', dprChanged); dprMq=matchMedia(`(resolution: ${devicePixelRatio||1}dppx)`); dprMq.addEventListener('change', dprChanged); }catch(e){} }
function dprChanged(){ guardReset(); if(renderer) resize(); dprWatch(); }
dprWatch();
function resize(){
  if(!renderer || !room) return;
  renderer.setPixelRatio(ratioNow()); renderer.setSize(innerWidth, innerHeight, false);   // NIGHT-11 part 5: the pixel budget (was min(dpr, 1) × the level's scale)
  const v=new THREE.Vector2(); renderer.getDrawingBufferSize(v); room.resize(innerWidth, innerHeight, v.y);
}
addEventListener('resize', ()=>{ guardReset(); if(renderer) resize(); });
/* NIGHT-3 stage 5 part 2: the opening's dark moment — begun, ended (the veil lifts: the picture fades in), failed (the stand-in) */
const settle=op=>{ for(const f of op.waits.splice(0)) f(); };
function openBegin(id){ if(opening) settle(opening); const op={ id, t0:performance.now(), frames:0, late:false, waits:[] }; opening=op; OPENS.begun++;
  if(glCanvas) glCanvas.classList.add('veil'); if(openHook) openHook('begin', id); return op; }
function openEnd(op){ if(opening!==op) return; if(openHook) openHook('end', op.id); opening=null; OPENS.done++; if(glCanvas) glCanvas.classList.remove('veil'); settle(op); }
function openFail(op, e){ errors.push('opening '+op.id+': '+String(e&&e.message||e)); OPENS.failed++;
  if(room){ try{ room.dispose(); }catch(x){} room=null; } dropRenderer(true); stackSet('scene', false); openEnd(op); }
/* true while no camera frame may be taken (main.js passes it to boot as detectPause): an opening, until two frames or OPEN_LATE_MS */
export const scenePausing=()=> !!opening && !opening.late && !pauseOff;
/* a promise that settles when the opening of `id` (if any) has ended */
const openedP=id=> opening && opening.id===id ? new Promise(r=>opening.waits.push(r)) : Promise.resolve();
/* SPEED-1 step 12: THE ROOM'S PROGRAMS COMPILED ALL AT ONCE before three asks for them one by one — with KHR_parallel_shader_compile the browser
   compiles them side by side and the page stays free (a first opening's compile on the HD 4000: 7–9 s one by one, ≈ 5.5 s together). Their sources
   come from a throwaway context where compile and link do nothing (three's own source, every define and binding); three's compile then finds each
   program in the browser's program cache. Nothing drawn changes (three still builds every program itself). No extension, ?speedoff or parOff:
   the old path alone; a room may say parCompile:false (the rain: one program dominates, and alone it compiles faster — measured). PAR_LOG: the last opening's numbers (probes) */
let parOff=false, parMis=false, parLoose=false; const PAR_LOG={};
export const sceneParDbg=(v, mis, loose)=>{ if(v!=null) parOff=!!v; if(mis!=null) parMis=!!mis; if(loose!=null) parLoose=!!loose; return { off:parOff, mis:parMis, loose:parLoose, ...PAR_LOG }; };   // loose true = frames drawn during the compile (CONTROL: the step-12 defect)   // probes: v true = the old one-by-one compile only; mis true = each program compiled ahead one line off (CONTROL: none matches three's)
function parSources(rr, scene, camera){
  const c=document.createElement('canvas'); c.width=c.height=1; let r2=null; const out=[];
  try{ r2=new THREE.WebGLRenderer({ canvas:c, antialias:false, powerPreference:'high-performance' });
    for(const k of ['outputEncoding', 'toneMapping', 'toneMappingExposure', 'physicallyCorrectLights', 'gammaFactor']) r2[k]=rr[k];
    r2.shadowMap.enabled=rr.shadowMap.enabled; r2.shadowMap.type=rr.shadowMap.type;
    const g=r2.getContext(), src=new Map(), att=new Map(), bind=new Map(), ty=new Map(), cs=g.createShader.bind(g), ss=g.shaderSource.bind(g);
    g.createShader=t=>{ const sh=cs(t); ty.set(sh, t); return sh; }; g.shaderSource=(sh, t)=>{ src.set(sh, t); ss(sh, t); };
    g.attachShader=(pr, sh)=>{ if(!att.has(pr)) att.set(pr, []); att.get(pr).push(sh); }; g.bindAttribLocation=(pr, i, n)=>{ if(!bind.has(pr)) bind.set(pr, []); bind.get(pr).push([i, n]); };
    g.compileShader=()=>{}; g.deleteShader=()=>{}; g.getShaderParameter=()=>true; g.getShaderInfoLog=()=>''; g.getProgramInfoLog=()=>'';
    g.linkProgram=pr=>{ const sh=att.get(pr)||[], v=sh.find(x=>ty.get(x)===g.VERTEX_SHADER), f=sh.find(x=>ty.get(x)===g.FRAGMENT_SHADER); if(v && f) out.push({ vs:src.get(v), fs:src.get(f), binds:bind.get(pr)||[] }); };
    const gp=g.getProgramParameter.bind(g); g.getProgramParameter=(pr, k)=>k===g.LINK_STATUS ? true : (k===g.ACTIVE_UNIFORMS || k===g.ACTIVE_ATTRIBUTES) ? 0 : gp(pr, k);
    r2.compile(scene, camera); }
  finally{ if(r2){ try{ r2.dispose(); r2.forceContextLoss(); }catch(e){} } }
  return out; }
/* issue every program now; resolves the programs (deleted by the caller once three has compiled) when all are done, alive() turns false or 60 s pass */
async function parCompile(rr, scene, camera, alive, own=true){
  for(const k in PAR_LOG) delete PAR_LOG[k];
  PAR_LOG.room=own; if(parOff || speedOff() || !own) return []; const gl=rr.getContext(), ext=gl.getExtension('KHR_parallel_shader_compile'); PAR_LOG.ext=!!ext; if(!ext) return [];
  const r0=info.total||0, hold=parLoose ? 0 : 1; compiling+=hold; try{ return await parIssue(rr, gl, ext, scene, camera, alive); } finally{ compiling-=hold; PAR_LOG.drawn=(info.total||0)-r0; } }   // no frame meanwhile (as compileSliced): two frames would end the opening and cut the compile short (a switch while playing)
async function parIssue(rr, gl, ext, scene, camera, alive){
  const t0=performance.now(), S=parSources(rr, scene, camera); PAR_LOG.captureMs=Math.round(performance.now()-t0); PAR_LOG.programs=S.length;
  const P=S.map(q=>{ const pr=gl.createProgram(); for(const [t, x] of [[gl.VERTEX_SHADER, q.vs], [gl.FRAGMENT_SHADER, parMis ? q.fs+'\n// mis' : q.fs]]){ const sh=gl.createShader(t); gl.shaderSource(sh, x); gl.compileShader(sh); gl.attachShader(pr, sh); gl.deleteShader(sh); }
    for(const [i, n] of q.binds) gl.bindAttribLocation(pr, i, n); gl.linkProgram(pr); return pr; });
  const done=new Set(); while(done.size<P.length && alive() && performance.now()-t0<60e3){ for(const pr of P) if(!done.has(pr) && gl.getProgramParameter(pr, ext.COMPLETION_STATUS_KHR)) done.add(pr); if(done.size<P.length) await new Promise(r=>setTimeout(r, 16)); }
  PAR_LOG.ms=Math.round(performance.now()-t0); PAR_LOG.done=done.size; return P; }
const parFree=(rr, P)=>{ if(!P.length) return; try{ const gl=rr.getContext(); if(!gl.isContextLost()) for(const pr of P) gl.deleteProgram(pr); }catch(e){} };
/* NIGHT-7: compile the room's shaders a few objects at a time, the page free between them (a first opening compiles for seconds: Begin and the
   start card stay responsive). The lights stay in the scene throughout (programs are keyed by them); no frame is drawn meanwhile.
   alive(): false once this opening is superseded (a level change or a switch meanwhile) — it stops at once, the renderer may be gone */
let compiling=0;
export const COMPILE_LOG=[];   // probes: each slice's time (ms) and what it held, the last opening's
async function compileSliced(r, scene, camera, alive, step=1){ const kids=scene.children.slice(), lights=kids.filter(o=>o.isLight), rest=kids.filter(o=>!o.isLight); compiling++; COMPILE_LOG.length=0;
  try{ for(let k=0;k<rest.length && alive();k+=step){ scene.children=lights.concat(rest.slice(k, k+step)); const a=performance.now(); r.compile(scene, camera);
      COMPILE_LOG.push([Math.round(performance.now()-a), rest.slice(k, k+step).map(o=>o.type+(o.material ? ':'+(o.material.customProgramCacheKey ? String(o.material.customProgramCacheKey()).slice(0,40) : o.material.type) : '')).join('+')]); await new Promise(res=>setTimeout(res, 0)); } }
  finally { scene.children=kids; compiling--; }
  if(!alive()) return false;
  const a=performance.now(); r.compile(scene, camera); COMPILE_LOG.push([Math.round(performance.now()-a), 'all']); return true; }
/* open a room (its id, default the current room); opt.level 'full' | 'reduced' | 'minimal' → sceneInfo() */
export async function sceneOpen(id=roomId, opt={}){
  want=id; if(opt.level && LV[opt.level]){ level=opt.level; if(opt.level!=='reduced') held=null; }   // NIGHT-14c: a reopen at Standard (a lost context) keeps a held Detailed
  const R=ROOMS.get(id); if(!R) throw new Error(`no room «${id}»`);
  if(room && room.id===id && (renderer || level==='minimal') && !opening) return sceneInfo();
  const op=openBegin(id);
  let build;
  try{ await loadThree(); await holdCheck(R); build=await R.load({ level }); }   // NIGHT-6: a room may fetch only the files of the level it opens at; NIGHT-14c: Detailed held back while its files are not here
  catch(e){ if(opening===op) openFail(op, e); throw e; }
  if(want!==id || opening!==op) return sceneInfo();
  if(room){ room.dispose(); room=null; }
  if(level!=='minimal' && !renderer) renderer=makeRenderer();
  if(!renderer) level='minimal';
  if(renderer){ const tb=performance.now();
    try{ room=build(THREE, { C:cv, level, light:lightOn, w:innerWidth, h:innerHeight, reduce:REDUCE, mood:(READ.get('nightSky')||{}).mood, shadow:shadowOn(), lv:optOver && optOver.lv, speedOff:speedOff(), gl2:renderer.capabilities.isWebGL2 }); if(room.rest) room.rest(restWant); resize(); }   // NIGHT-6: gl2 — soft edges need WebGL2
    catch(e){ openFail(op, e); return sceneInfo(); }   // a failed build: the renderer goes, the room's 2D stand-in shows (never black)
    if(!speedOff()) skipDarkLights(THREE, room.scene);   // SPEED-1 step 2: dark point lights skipped, the same pixels (lightskip.js)
    if(room.light) room.light(lightOn);   // SPEED-1 step 5: a room's Light picture, after the skip (its per-vertex plants keep their own hooks) and before the compile
    last=0; info.t0=0; info.frames=0;
    /* RUN 9 (slice 5): compile every shader NOW (inside the opening, not inside a frame later: a 1–4-s frame) */
    const rm=room, rr=renderer;
    let par=[]; try{ par=await parCompile(rr, rm.scene, rm.camera, ()=>room===rm && renderer===rr && opening===op, rm.parCompile!==false); }catch(e){ errors.push('parallel compile: '+(e&&e.message||e)); }   // SPEED-1 step 12
    try{ await compileSliced(rr, rm.scene, rm.camera, ()=>room===rm && renderer===rr && opening===op); }catch(e){ errors.push('compile: '+(e&&e.message||e)); }
    parFree(rr, par);
    if(room!==rm || renderer!==rr || opening!==op) return sceneInfo();   // superseded meanwhile: the newer opening is in charge
    if(rm.light){ try{ rm.light(!lightOn); rr.compile(rm.scene, rm.camera); }catch(e){ errors.push('compile (Light): '+(e&&e.message||e)); } finally{ rm.light(lightOn); } }   // SPEED-1 step 6: the other Light picture's programs too (the per-vertex plants) — its first switch waits for nothing
    info.openMs=Math.round(performance.now()-tb);
    OPEN_LOG.push({ id, level, ms:info.openMs, programs:(renderer.info.programs||[]).length }); if(OPEN_LOG.length>24) OPEN_LOG.splice(1, 1);   // NIGHT-6 slice 0: the first stays
    bedSeq=READ.seq('bed'); }   // NIGHT-6: a new room starts with the bed's next events (older ones were heard before it)
  stackSet('scene', !!renderer);
  if(!renderer) openEnd(op);   // the stand-in: nothing to wait for
  return sceneInfo();
}
/* NIGHT-3 stage 5 part 2: SWITCH to room `id` → a promise of sceneInfo() once its picture is in. The room picture shown: it fades to black
   (SCENE_FADE.out), the new room opens in the dark moment (the context kept), then fades in (SCENE_FADE.in). Dark or Camera: only the current
   room changes. o.fast (probes): no waiting for the fades */
/* SPEED-1 step 7: the shown picture fades out (SCENE_FADE.out) before a quality rebuild — the shell's quality choice, as a room switch fades; the new
   room's canvas is born veiled and fades in once drawn. Resolves false at once when no room picture shows */
export function sceneFadeOut(){ if(!glCanvas || !room || bg!=='forest' || opening || glCanvas.classList.contains('veil')) return Promise.resolve(false);
  glCanvas.classList.add('veil'); return new Promise(r=>setTimeout(()=>r(true), SCENE_FADE.out)); }
export async function sceneSwitch(id, o={}){
  if(!ROOMS.has(id)) throw new Error(`no room «${id}»`);
  if(id===roomId && room && room.id===id && !opening) return sceneInfo();   // already shown
  roomId=id;
  if(bg!=='forest') return sceneInfo();
  if(glCanvas && !o.fast){ glCanvas.classList.add('veil'); await new Promise(r=>setTimeout(r, SCENE_FADE.out)); }
  if(roomId!==id) return sceneInfo();   // another switch meanwhile
  try{ await sceneOpen(id); }catch(e){ return sceneInfo(); }
  await openedP(id);
  if(!o.fast && roomId===id) await new Promise(r=>setTimeout(r, SCENE_FADE.in));
  return sceneInfo();
}
export function sceneClose(){ if(runOn) runFlag(false); want=null; if(opening) openEnd(opening); stackSet('scene', false); if(room){ room.dispose(); room=null; } dropRenderer(true); info.fps=0; }
/* SHARE-1: THE FRAME TAP — one listener (a clip being filmed) called with the room's canvas right after each drawn frame; null: none (the default) */
let frameTap=null;
export const sceneFrameTap=fn=>{ frameTap= typeof fn==='function' ? fn : null; return !!frameTap; };
/* the scene module (layer «scene»): the room at its own rate; a new solo note-on makes the playing light glint */
function sceneFrame(t, bus){
  if(!renderer || !room || compiling>0) return;
  const L=LV[level]; if(last && t-last < 1000/L.fps-2) return;
  const dt=last ? Math.min(0.05, (t-last)/1000) : 1/60; last=t;
  const N=bus.since('notes', notesSeq); notesSeq=N.seq; for(const it of N.items) if(it.kind==='on' && it.role==='ld') room.glint(0, it.vel);
  /* RUN 9 (slice 4): how long the playing note has been held (the flower opens on a long one); entries older than a minute are dropped */
  for(const it of N.items) if(it.role==='ld'){ if(it.kind==='on') heldAt.set(it.owner, t); else if(it.kind==='off') heldAt.delete(it.owner); }
  let hs=0; for(const [o,t0] of heldAt){ const a=(t-t0)/1000; if(a>60) heldAt.delete(o); else if(a<30) hs=Math.max(hs, a); } if(room.held) room.held(hs);
  const t0=performance.now();
  /* NIGHT-6 slice 1: the music bed's new events, each at the room time it is heard */
  { const B=bus.since('bed', bedSeq), ck=bus.get('audioClock'); bedSeq=B.seq;
    if(room.bed && ck) for(const it of B.items) if(Number.isFinite(it.at)) room.bed(it, heardMs(ck, it.at, bedLate)/1000+clockOff);
    if(room.heard && ck) room.heard(ck); }   // RAIN-3: an opt-in room takes the audio clock (its sound's events shown when heard)
  room.update(dt, t/1000+clockOff, litHands(bus.get('handsView')||[]), bus.get('nightFx'), bus.get('nightSky'));   // RUN 7 (C5): the Night effects' values; RUN 9: the mood and the sleep
  renderer.info.reset(); draw();
  if(frameTap) try{ frameTap(glCanvas, t); }catch(e){ errors.push('frame tap: '+(e&&e.message||e)); }   // SHARE-1: a clip being filmed takes the frame just drawn (its drawing buffer is valid until this task ends)
  info.calls=renderer.info.render.calls; info.tris=renderer.info.render.triangles;   // NIGHT-6 slice 0: this frame's draw calls and triangles (slice 8: every pass of it)
  if(opening && opening.id===room.id && ++opening.frames>=2) openEnd(opening);   // NIGHT-3 stage 5 part 2: two frames drawn — detection resumes, the picture fades in
  if(snapWant){ const f=snapWant; snapWant=null; f(); }   // RUN 8 probe: copy the frame JUST rendered (the drawing buffer is cleared once presented)
  const ms=performance.now()-t0; info.ms= info.ms ? info.ms*0.9+ms*0.1 : ms;
  if(level==='full' && !runOn) runFlag(true);   // NIGHT-11 part 5: the crash guard's flag while Detailed runs
  if(!opening) guardTick(t);
  info.frames++; info.total=(info.total||0)+1; if(!info.t0) info.t0=t; if(t-info.t0>=1000){ info.fps=Math.round(info.frames*1000/(t-info.t0)); info.frames=0; info.t0=t; }
}
/* NIGHT-13: THE CAMERA AT REST while the start still hands over (apps/night/still.js asks, through main.js): a room that can rest holds the pose its still
   was drawn from; let go, it comes back to life gently. Kept for a room opened later in the hand-over too */
let restWant=false;
export function sceneRest(on){ restWant=!!on; if(room && room.rest) room.rest(restWant); return restWant; }
/* NIGHT-13: the firefly the start's dot becomes — picked by the room (far, glowing, in the deep middle), then its place and size on the screen (view px) */
export const sceneFlyPick=()=> room && room.flyPick && !opening ? room.flyPick() : null;
export const sceneFlyAt=i=> room && room.flyAt && i!=null ? room.flyAt(i) : null;
export const sceneFlyLand=i=> !!(room && room.flyLand && i!=null && room.flyLand(i));   // NIGHT-13b: the firefly swells as the dot lands on it
export const sceneRestDbg=()=>({ want:restWant, room: room && room.restDbg ? room.restDbg() : null });
/* NIGHT-13: the hands as the rooms see them — each light between the thumb and its nearest finger (pure/handlight.js), with its glow; a view without
   fingertips passes as it is. Visual only: the bus's handsView is never changed (the bars, the coaching line and the sound read it as before) */
const LIT=new Map(); let litOff=false;
function litHands(hv){
  const now=performance.now(), keys=new Set(), out=[];
  for(const h of hv){ if(litOff || !Array.isArray(h.tips) || h.tips.length<5 || !(h.palm>0)){ out.push(h); continue; } keys.add(h.key);
    const L=LIT.get(h.key)||{ st:handLightNew(), t:now }, r=handLightStep(L.st, h.tips, h.palm, h.pinch ? h.finger : -1, Math.min(100, now-L.t));
    LIT.set(h.key, { st:r.st, t:now }); out.push({ ...h, x:r.x, y:r.y, glow:r.glow, pair:r.f }); }
  for(const k of [...LIT.keys()]) if(!keys.has(k)) LIT.delete(k);
  return out; }
/* probe only: the lights as last placed, and the old way (the light on the hand's play point) for a CONTROL */
export const sceneLitDbg=(o={})=>{ if('off' in o){ litOff=!!o.off; LIT.clear(); } return { off:litOff, hands:[...LIT].map(([k,L])=>({ key:k, f:L.st.f, glow:L.st.glow })) }; };
stackAdd({ kind:'visual', id:'scene', layer:'scene', cost:{ cls:'heavy', gpu:true }, frame:sceneFrame }); stackSet('scene', false);

/* the BACKDROP (layer «background»): Dark = black; the room = the 2D canvas cleared so the room shows through (or, without WebGL, the room's
   2D stand-in); Camera = nothing here (the camera module draws the picture) */
function backdrop(t, bus){
  roomHeard(t, bus);
  if(bg==='camera') return;
  const W=cv2d.width, H=cv2d.height;
  if(bg==='dark'){ ctx.fillStyle=cv('hn-dark'); ctx.fillRect(0,0,W,H); return; }
  if(bg==='stage'){ stageDraw(ctx, W, H, litHands(bus.get('handsView')||[]), themeOf(), t); return; }   // SPACE-18 step 3
  /* NIGHT-3 stage 5 part 2: an opening past OPEN_LATE_MS shows the stand-in (detection runs again); before it, the dark moment */
  if(opening && !opening.late && performance.now()-opening.t0>lateMs){ opening.late=true; OPENS.late++; }
  const late=opening && opening.late;
  if((renderer && !late) || (opening && !late)){ ctx.clearRect(0,0,W,H); return; }
  const R=ROOMS.get(roomId); if(R && R.standIn) R.standIn(ctx, W, H, litHands(bus.get('handsView')||[]), cv);
}
stackAdd({ kind:'visual', id:'backdrop', layer:'background', cost:{ cls:'light', gpu:false }, frame:backdrop });
/* NIGHT-15: a room HEARD without its picture (Dark, Camera, the stand-in, an opening, compiling): its optional heard(dt, hands) runs every page
   frame instead of the room's update, so its sound keeps following the hands (the rain's near / far focus). With the picture drawn: never called. */
let heardLast=0, heardOff=false;
function roomHeard(t, bus){
  const R=ROOMS.get(roomId), drawn= bg==='forest' && renderer && room && room.id===roomId && compiling===0;
  if(!R || !R.heard || drawn || heardOff){ heardLast=0; return; }
  const dt= heardLast ? Math.min(0.05, (t-heardLast)/1000) : 1/60; heardLast=t;
  R.heard(dt, bus.get('handsView')||[], bus.get('nightFx'), bus.get('nightSky'));   // depth and play only: the bus's own view (the lights' placing is visual); RAIN-1: the effects and the mood (the traffic's density)
}
export const sceneHeardDbg=(o={})=>{ if('off' in o) heardOff=!!o.off; return { off:heardOff }; };   // probe CONTROL: no heard step
/* choose the background → a promise of sceneInfo() (the room opens asynchronously: three.js loads once) */
export function setBackground(mode){
  if(!BACKGROUNDS.includes(mode)) mode='camera';
  const was=bg; bg=mode; stackSet('camera', mode==='camera');
  /* RUN 8: the 2D canvas is OPAQUE (vision.js: alpha:false — Full's text and picture rely on it), so its «clear» was black over the room:
     the user saw a plain black forest. On the Forest background the canvas is composited with SCREEN (style.css): its black lets the room
     through, its lights (fireflies, glow, halo) add on top. Night draws no text on the canvas. */
  document.body.classList.toggle('bg-room', mode==='forest');
  if(mode==='forest' && was==='forest' && opening && opening.id===roomId) return Promise.resolve(sceneInfo());   // NIGHT-11 part 3: already opening (from the Begin tap) — not begun again
  if(mode==='forest') return sceneOpen(roomId).catch(e=>{ errors.push(String(e&&e.message||e)); level='minimal'; return sceneInfo(); });
  sceneClose(); return Promise.resolve(sceneInfo());
}
export const backgroundOf=()=>bg;
/* choose the scene's quality → a promise of sceneInfo(); an open room is rebuilt at the new level (its WebGL context released first) */
export function setSceneLevel(v){
  if(!LV[v]) return Promise.resolve(sceneInfo());
  level=v; held=null; backDue=false; try{ localStorage.setItem(LEVEL_KEY, v); }catch(e){} guardReset(); if(v!=='full' && runOn) runFlag(false);
  if(bg!=='forest') return Promise.resolve(sceneInfo());
  if(room){ room.dispose(); room=null; } dropRenderer(true); stackSet('scene', false);
  return sceneOpen(roomId).catch(e=>{ errors.push(String(e&&e.message||e)); level='minimal'; return sceneInfo(); });
}
/* RAIN-R1: the Light quality (the shell): a room may draw less under it (its record's `light`); read at each build — the shell rebuilds through setSceneLevel.
   SPEED-1 step 6: a room that turns its Light picture on and off in place (its `light(on)`, the forest) needs no rebuild at the same level — sceneLightInPlace(v) */
let lightOn=false;
export const sceneLightInPlace=v=> bg==='forest' && !!room && !!room.light && !opening && !held && level===v && room.id===roomId;
export const setSceneLight=v=>{ const was=lightOn; lightOn=!!v; if(was!==lightOn && renderer && room){ resize(); if(room.light) room.light(lightOn); } return lightOn; };   // PERF-3: its pixel ratio follows at once; SPEED-1 step 5: a room's Light picture too (in place)
export const sceneLevel=()=>held||level;   // NIGHT-14c: the player's choice (a held Detailed included); sceneInfo().level is what is drawn
const shadowOn=()=> shadowOver!=null ? shadowOver : LV[level].shadow;
export const sceneShadowDbg=v=>{ shadowOver= v==null ? null : !!v; return shadowOver; };
export const sceneOptDbg=o=>{ optOver=o||null; return optOver; };   // measurement only (slice 5's budget passes)
export const sceneInfo=()=>({ id:room?room.id:null, room:roomId, bg, level, held,webgl:!!renderer, contextsMade:made, contextsLive:live, fps:info.fps, frameMs:Math.round(info.ms*10)/10,
  opening:opening ? { id:opening.id, frames:opening.frames, late:opening.late, ms:Math.round(performance.now()-opening.t0) } : null, opens:{ ...OPENS },
  memory:renderer ? { geometries:renderer.info.memory.geometries, textures:renderer.info.memory.textures } : null,
  pixelRatio: renderer ? renderer.getPixelRatio() : 0, guard:(()=>{ const v=view(); return { step:guard.step, steps:stepsOf(v.w, v.h, v.dpr, level), downs:guard.downs, ups:guard.ups, buffer:glCanvas ? [glCanvas.width, glCanvas.height] : null }; })(),   /* NIGHT-11 part 5 */ fpsCap:LV[level].fps, shadow: renderer ? renderer.shadowMap.enabled : false, openMs:info.openMs||0,   // RUN 9 (slice 5)
  programs: renderer ? (renderer.info.programs||[]).length : 0, rendered:info.total||0,
  lost:{ n:LOST.n, reopened:LOST.reopened, final:LOST.final, due:!!LOST.want },   // NIGHT-11
  calls:renderer ? info.calls||0 : 0, triangles:renderer ? info.tris||0 : 0, texBytes:room && room.texBytes ? room.texBytes() : 0, openings:OPEN_LOG.map(o=>({ ...o })),   // NIGHT-6 slice 0
  errors:errors.slice(-5) });
/* probes: the room object (numbers through its state()/project()); a level for the next open */
export const sceneRoomDbg=()=>room;
/* probe only: the room's next RENDERED frame, downscaled to 64 × 36 → its mean RGB sum (null without WebGL; times out after 2 s).
   RUN 9: alt(on) given → the SAME frame is rendered a second time with alt(true) applied (then alt(false)) → [first, second] — an exact
   A/B of one scene state (no time passes between the two renders); full — at the drawing buffer's own size (a 64 × 36 downscale samples
   only a few source pixels and misses a thin streak) */
let snapWant=null;
export function sceneSnapDbg(alt, full=false){
  if(!renderer || !glCanvas) return Promise.resolve(null);
  const gw=full ? glCanvas.width : 64, gh=full ? glCanvas.height : 36;
  const grab=()=>{ const t=document.createElement('canvas'); t.width=gw; t.height=gh; const g=t.getContext('2d'); g.drawImage(glCanvas,0,0,gw,gh);
    const px=g.getImageData(0,0,gw,gh).data; let sum=0; for(let i=0;i<px.length;i+=4) sum+=px[i]+px[i+1]+px[i+2]; return { mean:sum/(px.length/4), px }; };
  /* CORE-20: a pair also gives [2], the RGB bytes that differ between the two copies (exact: a mean can hide two changes that cancel) */
  const differ=(p, q)=>{ let k=0; for(let i=0;i<p.length;i+=4) k+=(p[i]!==q[i])+(p[i+1]!==q[i+1])+(p[i+2]!==q[i+2]); return k; };
  return new Promise(res=>{ const to=setTimeout(()=>{ snapWant=null; res(null); }, 2000);
    snapWant=()=>{ clearTimeout(to); const a=grab(); if(!alt){ res(a.mean); return; } try{ alt(true); renderer.info.reset(); draw(); const b=grab(); res([a.mean, b.mean, differ(a.px, b.px)]); } finally { alt(false); } }; }); }   // a new frame: three uploads changed attributes once per frame
/* NIGHT-6 slice 8: one frame on the screen — the room's own passes when it has them (the painted distance), else the scene in one */
function draw(){ if(room.render) room.render(renderer, performance.now()/1000); else renderer.render(room.scene, room.camera); }
/* NIGHT-6, capture only: the next rendered frame at full size as a PNG data URL (null without WebGL; after 2 s) */
export function sceneShotDbg(){ if(!renderer || !glCanvas) return Promise.resolve(null);
  return new Promise(res=>{ const to=setTimeout(()=>{ snapWant=null; res(null); }, 2000); snapWant=()=>{ clearTimeout(to); res(glCanvas.toDataURL('image/png')); }; }); }
/* NIGHT-11 probe only: lose the live WebGL context the way a phone does (true when it could); the reopen rule { reopen, delayMs (null = 1 s), reset } */
export function sceneLoseDbg(){ try{ const gl=renderer && renderer.getContext(), x=gl && gl.getExtension('WEBGL_lose_context'); if(!x) return false; x.loseContext(); return true; }catch(e){ return false; } }
export const sceneLostDbg=(o={})=>{ if('stepDown' in o) LOST.stepDown=!!o.stepDown; if('reopen' in o) LOST.reopen=!!o.reopen; if('delayMs' in o) LOST.delayMs=o.delayMs==null ? 1000 : +o.delayMs;
  if(o.reset){ LOST.n=0; LOST.reopened=0; LOST.final=false; LOST.want=null; clearTimeout(lostT); lostT=0; } return { ...LOST }; };
/* NIGHT-11 part 5: the start's note (once: 'detailed-crash' when the last run was killed at Detailed) */
export const sceneStartNote=()=>{ const n=startNote; startNote=null; return n; };
/* probe only: the start's level decision again (with its side effects); the pixel guard's inputs — view {w,h,dpr} (the law's screen), sample() →
   {fps,cap,det,cam}, periodMs, reset (null clears each) */
export const sceneStartLevelDbg=()=>startLevel();
/* NIGHT-14c, probes only: { off } — Detailed opens regardless of its files (the CONTROL); → { off, held, backDue } */
export const sceneHoldDbg=(o={})=>{ if('off' in o) holdOff=!!o.off; return { off:holdOff, held, backDue }; };
export const sceneGuardDbg=(o={})=>{ if('view' in o) viewOver=o.view||null; if('sample' in o) sampleOver=o.sample||null; if('periodMs' in o) gPeriod=o.periodMs==null ? 1000 : +o.periodMs;
  if(o.reset) guardReset(); if(renderer && ('view' in o || o.reset)) resize(); return { ...guard, view:view(), ratio:renderer ? renderer.getPixelRatio() : 0 }; };
export const sceneLevelDbg=v=>{ if(LV[v]) level=v; return level; };
/* RUN 9 probe only: how long a playing note (by owner) has been held, as the host sees it (null: not held) */
export const sceneHeldDbg=owner=>heldAt.has(owner) ? (performance.now()-heldAt.get(owner))/1000 : null;
/* RUN 9 probe only: the compiled shader programs → [{ name, ok }] (null without WebGL) — a patched or new shader that fails is caught */
export const sceneProgramsDbg=()=>renderer ? (renderer.info.programs||[]).map(p=>({ name:p.name, ok:!p.diagnostics || p.diagnostics.runnable!==false })) : null;
/* RUN 9 probe / capture only: move the room's clock so that NOW reads `sec` seconds into the night's cycle (null = back to the real clock) */
let clockOff=0;
export const sceneClockDbg=sec=>{ clockOff= sec==null ? 0 : sec-performance.now()/1000; return clockOff; };
/* NIGHT-3 stage 5 part 2, probe only: { pause:false } = the old way (no detection pause in an opening); { lateMs } = the stand-in's deadline;
   { hook(kind, id) } called at an opening's 'begin' and 'end' (before the veil lifts) — null removes it */
/* NIGHT-6 slice 1, probe only: { ignoreLatency:true } = the CONTROL mapping of the bed's events (early by the output latency) */
export const sceneBedDbg=(o={})=>{ if('ignoreLatency' in o) bedLate=!!o.ignoreLatency; return { ignoreLatency:bedLate }; };
export const sceneOpenDbg=(o={})=>{ if('pause' in o) pauseOff=o.pause===false; if('lateMs' in o) lateMs=o.lateMs==null ? OPEN_LATE_MS : o.lateMs; if('hook' in o) openHook=o.hook||null;
  return { pause:!pauseOff, lateMs, hook:!!openHook }; };
