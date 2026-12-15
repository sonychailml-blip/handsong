/* SPLIT-2: the Night app's entry: its shell, its rooms, its profile (NIGHT-7b: the ghost light is gone — the first cards replace it). */
import './scalepick.js';   // CORE-20 — first of all: only the modes Night plays are fetched (before core/scales.js loads its data)
import './texts.js';   // NIGHT-7: Night's own texts join the dictionaries before anything shows
import './icons.js';   // NIGHT-7c: Night's own drawn icons join the shared table before the markup is filled
import { themeBg, themeOnChange } from './theme.js';   // SPACE-18 step 2: the stand's look on the root before the first paint
import './mark.js';   // SPACE-18: Space's own mark (the ring, «space», «hand·song») drawn into its places
import './startbg.js';   // SPACE-18 step 5: the look's light behind the start card
import './drift.js';   // SPACE-21: every burn-in drift on one clock
import './autostart.js';   // SPACE-22: ?autostart + a browser that allows sound → Begin by itself
import { boot } from '../../core/legacy-ui/boot.js';
import { nsKey } from '../../core/storens.js';   // SPACE-40: the panel's «players at once» (ops.js OPS_PLAYERS_KEY), read before boot
import { shellDoors, setFaceHook } from '../../core/legacy-ui/ui.js';
import { sceneRoomAdd, setBackground, backgroundOf, sceneInfo, scenePausing, sceneRoom, sceneLevel, sceneRest, sceneFlyPick, sceneFlyAt, sceneFlyLand } from './scene/host.js';
import { hooks } from '../../core/hooks.js';
import { nightShellWire, nightShellFace } from './shell.js';
import { roomDoors, roomMusicApply } from './roomdoors.js';   // RAIN-4: a room with its own music offers its moods and timbres
import { calTick } from './calib.js';
import { ROOMS } from './rooms/index.js';
import { soundModAdd } from '../../core/soundmods.js';
import { natureModule, roomRestore, roomSwitch } from './roomswitch.js';
import { contactWire } from './contact.js';   // STATS-1
import { labWire } from './audiolab.js';
import { filmLabWire } from './filmlab.js';   // SHARE-1: the development clip test   // AUDIO-3: the development audio lab (its stored buffer choice is set before the start click)
import { camRestore } from './camera.js';   // NIGHT-10: the camera kept on this device
import { startWire, startFailText, startSay, START_OLD } from './start.js';
import { stillWire, stillRoomSet } from './still.js';   // DESIGN-1 part D: the start still waits for the live room
import { updateWire } from './update.js';   // NIGHT-14: «A new version is ready» (a build's precache)
import { QUICK_DENY_MS } from './pure/inapp.js';   // CORE-23: the model's build holds while a camera request is younger than this
import { persistSoon } from './persist.js';   // NIGHT-15: ask once to keep the files, after the first successful start
import { forestLabelWire } from './forestlabel.js';   // FOREST-2: «level · forest» in the corner, only with ?forest=…
import { fsCamera } from './fullscreen.js';   // NIGHT-11 part 3: full screen when the camera runs, while the Begin tap still counts   // NIGHT-11 part 2: the start's own words
import { playerFilter } from './pure/player.js';   // SPACE-3
import { handOrder } from './handorder.js';   // SPACE-15
import { video } from '../../core/vision.js';
import { setOwnPerHand } from '../../core/state.js';   // SPACE-17
import { demoFilter } from './demo.js';   // SPACE-4
import { sleepOn } from './sleep.js';   // SPACE-28
import { prepWire } from './prep.js';   // SPACE-32

for(const R of ROOMS) sceneRoomAdd(R.record.id, { load:R.load, has:R.has, standIn:R.standIn, heard:R.heard, three:()=>import('./vendor/three-r128/three.min.js') });   // NIGHT-3: the rooms, by id (RAIN-R1: the rain's heard)
roomRestore(); prepWire();   // SPACE-32: Start waits for the room's Detailed files (after the room is known)   // RAIN-R1: the visit's start room (guard.js chose it: random, or the address's), before the first picture
forestLabelWire();   // FOREST-2: only with ?forest=… in the address (otherwise it does nothing)
camRestore();   // NIGHT-10: before the start — the start opens the kept camera (the default when it is gone)
/* NIGHT-6 (the user): the current room's code and the files of its level are fetched while the start card shows, so the first opening finds them ready */
setTimeout(()=>{ const R=ROOMS.find(r=>r.record.id===sceneRoom()); if(R && R.prefetch && sceneLevel()!=='minimal') R.prefetch({ level:sceneLevel() }).catch(()=>{}); }, 0);
/* SPACE-18: the room's picture asked becomes the plain light when chosen (themeBg); read back as «forest», so the settings show the choice made */
let bgAsked='forest';
hooks.scene={ set:m=>{ bgAsked=m; return setBackground(themeBg(m)); }, of:()=>{ const b=backgroundOf(); return b==='stage' ? 'forest' : b; }, info:sceneInfo };
themeOnChange(()=>{ if(themeBg(bgAsked)!==backgroundOf()) hooks.scene.set(bgAsked); });   // only a background change reopens anything   // CORE-8: the shared UI (backgrounds, the latency meter's scene line) reaches the host through this door
/* CORE-7: the ambience enters the engine through the core door (both engine instances find it); NIGHT-3: built from the room's nature recipe.
   NIGHT-3 stage 5 part 2: two nature slots (the second parked); each set plays the CURRENT room's recipe — after a switch the slots crossfade */
{ const N=ROOMS[0].record.nature;
  const why=soundModAdd('ambience', N.id, natureModule(N));   // NIGHT-3 stage 4: the live drone steps aside while the music bed plays (a render copy keeps it)
  if(why) console.warn('[night] the ambience was not registered:', why); }   // eslint-disable-line no-console
nightShellWire(roomDoors(shellDoors())); setFaceHook(p=>{ nightShellFace(p); roomMusicApply(true); });
/* DESIGN-1 part D: how the live room stands for the start still (NIGHT-13: and its camera held at rest, its fireflies) — drawn and its veil lifted (ready), the 2D stand-in (no WebGL: there at once),
   still opening (wait), or another background (other: a plain fade) */
stillWire(()=>{ if(backgroundOf()!=='forest') return 'other'; const I=sceneInfo(); if(!I.webgl || I.level==='minimal') return I.opening ? 'wait' : 'stand-in';
  const c=document.getElementById('scene'); return !I.opening && I.rendered>0 && c && !c.classList.contains('veil') ? 'ready' : 'wait'; },
  { rest:sceneRest, fly:{ pick:sceneFlyPick, at:sceneFlyAt, land:sceneFlyLand } });   // NIGHT-13: the room's camera held at rest through the hand-over; the firefly the dot becomes
/* afterDraw: the calibration's picture is drawn in the loop, while the camera snapshot is still open (NIGHT-2 stage 3) */
const Q=new URLSearchParams(location.search), probeQ=Q.has('probe');
setOwnPerHand(true);   // SPACE-17: each hand its own voices (CORE-36)
if(new URLSearchParams(location.search).has('still')) document.documentElement.classList.add('space-still');   // SPACE-38: ?still — nothing drifts (a speed test on the real screen)
const HANDS_MAX=new URLSearchParams(location.search).get('hands')==='2' || (()=>{ try{ return localStorage.getItem(nsKey('handsong.standPlayers'))==='1'; }catch(e){ return false; } })() ? 2 : 4;   // SPACE-38: ?hands=2 (a speed test); SPACE-40: the panel's «one person» — no search for a 3rd and 4th hand
boot({ profile:'profile.space', maxHands:HANDS_MAX, afterDraw:()=>calTick(),   // SPACE-17: up to four hands play (CORE-36)
  frameFilter:(res, tA)=>handOrder(demoFilter(playerFilter(res, video.videoWidth && video.videoHeight ? video.videoWidth/video.videoHeight : 16/9), tA), tA),   // SPACE-3: only the player in front plays; SPACE-4: the demo play while nobody is there; SPACE-15: the first hand plays
  detectPause:()=>scenePausing() || sleepOn(),   // SPACE-28: nothing detected while the stand sleeps; CORE-12: no camera frame is taken while a room builds (NIGHT-3 stage 5 part 2)
  failText:startFailText, startSay, modelStallMs:probeQ && +Q.get('modelstall') || 0,
  parallel:!START_OLD, earlyModel:!START_OLD, onCamera:()=>{ fsCamera(); persistSoon(); }, freshRetry:true, handFiles:'own', camHold:QUICK_DENY_MS });   // CORE-22: MediaPipe's files from our own origin (the CSP names only 'self')   // CORE-20: a retry never takes a failed preload of early.js   // CORE-19: the camera beside the model, the model before the tap   // CORE-18: Night's start words; ?probe&modelstall=MS the runner's short stall
startWire();
updateWire();   // NIGHT-14
contactWire();   // STATS-1: Write to us
labWire();   // AUDIO-3
filmLabWire();   // SHARE-1
/* RAIN-R1: THE START ROOM READY BEFORE BEGIN — a room whose files are not here yet (the rain on a first visit: its files come on demand, then stay
   cached) loads while the start screen shows, and Begin keeps its loading look until they are in, START_ROOM_MS at most. They fail (offline, an error)
   or the time runs out: the forest instead (its still, tint and music) — Begin is never held for ever. The forest's files are the start set's: Begin
   never waits for them. */
export const START_ROOM_MS=25000;
async function startRoomReady(){
  const R=ROOMS.find(r=>r.record.id===sceneRoom()), lv=sceneLevel(); if(!R || R===ROOMS[0] || lv==='minimal' || !R.prefetch) return 'first';
  const got=(async ()=>{ if(R.has && await R.has({ level:lv })){ R.prefetch({ level:lv }).catch(()=>{}); return 'cached'; } return (await R.prefetch({ level:lv }))!=null ? 'loaded' : 'failed'; })().catch(()=>'failed');
  const how=await Promise.race([got, new Promise(r=>setTimeout(()=>r('late'), START_ROOM_MS))]);
  if(how==='failed' || how==='late'){ console.warn('[night] the start room '+R.record.id+' did not load ('+how+') — the forest instead');   // eslint-disable-line no-console
    await roomSwitch(ROOMS[0].record.id, { fast:true }); stillRoomSet(ROOMS[0].record.id); }
  return how; }
let startRoomHow=null;
export const startRoomDbg=()=>({ room:sceneRoom(), how:startRoomHow, limitMs:START_ROOM_MS });
/* NIGHT-11 part 2: Begin works from here — the loading look goes (apps/night/guard.js); RAIN-R1: once the start room is ready */
startRoomReady().catch(()=>'failed').then(how=>{ startRoomHow=how; if(window.__nightBoot) window.__nightBoot.ready(); });
