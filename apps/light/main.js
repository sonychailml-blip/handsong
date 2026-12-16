/* LIGHT-3 — Handsong's entry (code id light). Option B (the founder, 2026-11-27): Light runs on its own start, frame loop, drawing and hands, and
   imports only the clean parts of core (the sound engine, timbres, effects, scales, the camera and the hand model, state, the pure laws) — none of
   Full's recorder, songs, arrangement or menus. Order: the modes it plays (before core/scales.js loads), its texts, then the page. */
import './scalepick.js';
import './texts.js';
import './icons.js';   // LIGHT-3b: Light's drawn icons join the shared table before the markup is filled
import { applyI18n } from '../../core/i18n.js';
import { lightBoot, lightPlay } from './boot.js';
import { lightShellWire } from './shell.js';
import { lightControlsWire } from './controls.js';
import { onLightStart } from './boot.js';
import { lightCalWire, lightCalOfferTick, lightCalCamera } from './calib.js';   // LIGHT-4: the hand setup
import { lightClipWire, clipBusy } from './clip.js';   // LIGHT-5: the clip
import { lightLangWire } from './lang.js';   // LIGHT-9: the language by hand
import { lightUpdateWire } from './update.js';   // LIGHT-10: offline and «a new version is ready»
import { lightInstallWire } from './install.js';   // LIGHT-22: «Install Handsong»
import { onLightFrame } from './boot.js';
import { lightSheetOpen } from './controls.js';
import { homeCardWire, homeCardOpen } from './cards.js';   // the iPhone's «Add to Home Screen» card
import { learnWire, learnDue, learnWant, learnBegin, learnOn } from './learn.js';   // LIGHT-30: the in-play lesson
import { nsKey } from '../../core/storens.js';
import { jamDoorWire, jamBusy, jamAskSoon } from './jamdoor.js';   // LIGHT-33: playing along with music (Jam's listening), loaded when asked

applyI18n();   // the page's [data-i18n] texts and drawn icons (the emblem, the buttons) in the chosen language
lightLangWire();   // LIGHT-9
lightShellWire();   // the bars, once per screen frame
lightControlsWire(root=>applyI18n(root));   // LIGHT-3b: the controls when the hands leave and their sheets (the sheets' icons filled the same way)
jamDoorWire(root=>applyI18n(root));   // LIGHT-33: «Play along with music»
lightCalWire(()=>{});   // LIGHT-4: the kept setup applied (per camera); its screens' buttons
onLightStart(lightCalCamera);   // LIGHT-18: read again once the camera is open — at load its name is unknown, so a setup kept under it was never applied
homeCardWire();
learnWire(onLightFrame, nsKey);   // LIGHT-30
onLightStart(()=>{ if(learnDue()) learnBegin(); });   // LIGHT-32: the first start (once), or «How to play»
/* LIGHT-9: the hand-setup offer after about a minute of playing, when the hands leave and nothing else is open (once) */
onLightFrame((now, hands)=>{ lightCalOfferTick(now, hands, homeCardOpen() || lightSheetOpen() || clipBusy() || learnOn() || jamBusy()); });
lightClipWire(root=>applyI18n(root));   // LIGHT-5: the clip button, its countdown and card
lightBoot();
lightUpdateWire();   // LIGHT-10: the worker after the start (at once when already installed)
lightInstallWire();   // LIGHT-22: the install button, the whole download once installed
/* LIGHT-32 (the founder): «How to play» starts playing with the lesson; Play alone does not ask for it */
document.getElementById('lightHowBtn').onclick=()=>{ learnWant(true); lightPlay(); };
document.getElementById('startBtn').addEventListener('click', ()=>learnWant(false));
/* LIGHT-33: the start card's «Play along with music» — plays (the tap's synchronous part, rule #1), then asks what to listen to */
document.getElementById('lightJamBtn').onclick=()=>{ learnWant(false); lightPlay(); jamAskSoon(); };
