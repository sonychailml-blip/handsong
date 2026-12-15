# NAME INDEX — code names by module (GENERATED — do not edit by hand)

_Generated from `core/`, `apps/`, `tools/probes/` by `node tools/name-index.mjs --write`; checked by the data runner (row «NAME-INDEX current»). Consult by grep.
Kinds: fn, const, let, class, «→ ./x.js» a re-export. Meaning of a name: the code and `archive/CLAUDE-history.md`. The hand-written index
before this tool: `archive/NAME-INDEX-before-RUN5.md`. Removed names: the end of this file (kept by hand in `docs/core/STALE-NAMES.md`)._

## apps/full/demo.js
===================================================================== ДЕМО «ПУТЕШЕСТВИЕ ПО СТРОЯМ» (прототип, side-experiment) --------------------------------------------------------------------- …
- exports: none

## apps/full/main.js
SPLIT-2: the Full app's entry.
- exports: none

## apps/full/songs.js
⛳ ДЕМО-ПЕСНИ — КОНСОЛЬНЫЙ ЗАГРУЗЧИК, НЕ ЧАСТЬ ИГРЫ.
- const (1): `songNames`
- fn (2): `loadSong`, `songBuild`

## apps/full/tutor.js
================= ОБУЧЕНИЕ (список уроков + интерактивные шаги) ================= «Обучение» открывает СПИСОК коротких уроков (меню возможностей инструмента).
- fn (2): `wireStarter`, `openLessons`

## apps/jam/boot.js
LIGHT-3 — LIGHT'S OWN START AND FRAME LOOP (option B: no shared legacy UI).
- const (8): `PROFILE`, `onLightFrame`, `onLightStart`, `lightStarted`, `setLightFace`, `lightBootDbg`, `lightDrawAlwaysDbg`, `lightHandsShownDbg`
- fn (4): `lightFit`, `flare`, `lightPlay`, `lightBoot`

## apps/jam/calib.js
LIGHT-4 — THE HAND SETUP, as in Night (the founder): the playing hand held at the nearest point it reaches while playing, the whole hand in the frame; depth then counts from that point (0 near … 1 …
- const (8): `lightCalOn`, `setLightCalTravel`, `lightCalBusy`, `lightCalProbeSet`, `CAL_OFFER`, `lightCalOfferResetDbg`, `lightCalCamera`, `lightCalDbg`
- fn (8): `lightCalFrameProbe`, `lightCalFrame`, `lightCalStart`, `lightCalCancel`, `lightCalOffer`, `lightCalOfferTick`, `lightCalWire`, `lightCalForgetDbg`

## apps/jam/cards.js
LIGHT-5b/22 — ONE CARD: how to add Handsong to the iPhone's home screen (install.js opens it; Safari has no full screen and no install prompt).
- const (3): `homeCardOpen`, `homeCardDbg`, `homeCardCloseDbg`
- fn (2): `homeCardShow`, `homeCardWire`

## apps/jam/clip.js
LIGHT-5 — THE CLIP.
- const (7): `CLIP`, `REC_FPS`, `MIME_ORDER`, `IOS`, `clipBusy`, `clipCanShare`, `lightClipDbg`
- fn (6): `clipType`, `paintBars`, `paintMark`, `lightClipWire`, `lightClipRecordDbg`, `lightClipCloseDbg`

## apps/jam/controls.js
LIGHT-3b — THE CONTROLS WHEN THE HANDS LEAVE (variant B, the founder's choice at LIGHT-1) and their menus.
- const (15): `scaleName`, `CTL_IDLE_MS`, `keyName`, `lightTimbreOf`, `songOffer`, `octRange`, `lightSheetAdd`, `lightSheetShow`, `lightSheetKind`, `lightSheetHide`, `lightOnManualPick`, `lightControlsDbg`, `lightCamFlipDbg`, `lightSheetOpen`, `lightControlsOpenDbg`
- fn (11): `setScale`, `setKey`, `setA4`, `setTimbre`, `setHand`, `setField`, `setOct`, `applySong`, `setSens`, `lightControlsWire`, `applyHeard`

## apps/jam/draw.js
LIGHT-3 — LIGHT'S CANVAS: the camera picture (the cover crop: the same rectangle remaps the hands — rule #12; the front camera mirrored — rule #13, through core mirrored()), the note field and the …
- const (7): `setLightGlow`, `lightGlowV`, `setLightDim`, `setLightPulse`, `RING_FADE_MS`, `lightDrawAnimating`, `lightDrawClockDbg`
- fn (3): `lightSyncViewRect`, `litFingers`, `lightDrawFrame`

## apps/jam/engine.js
LIGHT-3 — Light's LIVE NOTE ADAPTER: the hands' solo notes straight into the engine contract (core/audio.js noteOn / noteOff), priced as the shared live path prices them (core/live/eng.js ENG.leadO…
- const (3): `lightNoteSnapSet`, `lightNoteTapSet`, `lightNoteHelpSet`
- fn (3): `lightNoteOn`, `lightNoteOff`, `lightAllOff`

## apps/jam/fullscreen.js
LIGHT-8 — FULL SCREEN, the way Night does it (apps/night/fullscreen.js, NIGHT-7c/8b/11; apps never import each other, so Light keeps its own copy).
- const (8): `fsApi`, `fsOn`, `fsStandalone`, `FS_RETRIES`, `fsStarted`, `fsOnChange`, `fsCanToggle`, `fsDbg`
- fn (3): `fsBegin`, `fsCamera`, `fsToggle`

## apps/jam/gestures.js
LIGHT-3 — LIGHT'S HANDS: core/gestures/hands.js and roles.js COPIED and cut to what Light offers (option B, the founder 2026-11-27): one role, the solo; each hand's function note / hold / theremin …
- const (12): `setLightFxSens`, `setLightDepthLaw`, `setLightTravel`, `setLightOctShift`, `lightOctShift`, `lightTrackKey`, `lightChainOfHand`, `setLightMirrorVolume`, `LIGHT_PINCH`, `setLightCoreLaws`, `setLightInstOf`, `setLightTrackFx`
- fn (9): `setLightPerHandReverb`, `volX`, `lightMirrorFx`, `lightVoiceModeReset`, `lightHandsReset`, `lightHandsProbe`, `lightProcessHandsProbe`, `lightProcessHands`, `lightHandsView`

## apps/jam/hear-worker.js
JAM-10 — THE HEARING, OFF THE MAIN THREAD (a module worker; the founder: only if it never slows the hands or a note's start — the main thread runs both, and the hands' detection runs there too).
- exports: none

## apps/jam/help.js
JAM-3 — THE HELP, LIVE: engine.js asks it about every sounding note, every frame (the note's owner, its degree and octave, its Hz); it answers with a pitch to sound instead (a slide in progress, or…
- const (2): `helpLevel`, `setHelpLevel`
- fn (3): `helpChord`, `helpNote`, `helpOff`

## apps/jam/icons.js
LIGHT-3b — LIGHT'S OWN DRAWN ICONS (our own work, rule #32; the shapes of the founder's approved drawing, tools/.out/light-ui/), added to the shared table through core's door (core/icons.js svgIcon…
- const (1): `LIGHT_ICONS`

## apps/jam/install.js
LIGHT-22 — INSTALL HANDSONG (the founder: «people should be able to put it on their phone or computer straight from the site»).
- const (2): `lightInstallDbg`, `lightInstallTapDbg`
- fn (2): `lightInstallWire`, `lightInstallOfferDbg`

## apps/jam/jam.js
JAM-1 — JAM'S LISTENING, ON THE SCREEN AND IN THE FIELD.
- const (12): `JAM`, `FIELD_SCALES`, `SAFE`, `RHYTHM`, `scaleFor`, `fieldFor`, `jamBusy`, `jamDbg`, `jamPrefsDbg`, `jamApplyDbg`, `jamSnapDbg`, `jamAskDbg`
- fn (6): `keyLabel`, `heardHome`, `modeLabel`, `chordLabel`, `jamListen`, `jamWire`

## apps/jam/jamtexts.js
JAM-1 — JAM'S OWN TEXTS (the listening: the card, the pill, the sheet, the messages), in Jam's eight languages (Light's: en, ru, es, pt, de, fr, it, ka; the Georgian awaits a native reader's check,…
- const (1): `JAM_TEXT_KEYS`

## apps/jam/lang.js
LIGHT-9 — THE LANGUAGE BY HAND: a native picker on the start card listing Light's eight languages by their own names (core LANG_LABEL); a choice goes through core's door (setLang: kept on this devi…
- const (1): `lightLangDbg`
- fn (1): `lightLangWire`

## apps/jam/learn.js
LIGHT-30/31 — THE IN-PLAY LESSON (the founder, 2026-12-02: the cards before the first sound teach little; teach over the live screen instead).
- const (6): `learnJamSet`, `learnJamDue`, `learnWant`, `learnDue`, `learnOn`, `learnDbg`
- fn (3): `learnBegin`, `learnEnd`, `learnWire`

## apps/jam/learnhand.js
LIGHT-30 — THE SHOWING HAND of the in-play lesson (learn.js): a soft light silhouette that shows a movement once.
- const (1): `ease`
- fn (3): `ghostPoints`, `drawGhost`, `spark`

## apps/jam/learnlaw.js
LIGHT-30 — THE IN-PLAY LESSON'S LAW (pure, no DOM): steps the person does with their own hands while Light plays as always.
- const (2): `LEARN`, `learnNew`
- fn (1): `learnStep`

## apps/jam/listen.js
JAM-1 — WHAT JAM HEARS: a microphone, or a browser tab's sound (Chrome and Edge on a computer: the person picks the tab and ticks «Share tab audio»).
- const (25): `LISTEN`, `onHeard`, `listenKind`, `listenPlays`, `setListenClipMusic`, `listenBpm`, `listenNow`, `listenBeatFeedDbg`, `listenBeatResetDbg`, `setListenOwn`, `setListenLock`, `listenTuned`, `tabAudioOffered`, `micOffered`, `listenCostDbg`, `listenDogDbg`, `listenHiddenDbg`, `listenWorkerDbg`, `listenWorkerSet`, `listenWorkerDumpDbg`, `listenWorkerCtlDbg`, `listenStarting`, `listenResetDbg`, `listenTabDbg`, `listenPlaysDbg`
- fn (10): `setListenAhead`, `setListenMusicVol`, `listenClipAudio`, `setListenDuck`, `setListenRhythm`, `listenBeatAt`, `listenSourceDbg`, `listenStart`, `listenStop`, `listenFeedDbg`

## apps/jam/main.js
LIGHT-3 — Handsong's entry (code id light).
- exports: none

## apps/jam/modenames.js
LIGHT-6 — THE MODE AND GROUP NAMES in Light's six added languages (es, pt, de, fr, it, ka).
- const (3): `LIGHT_MODE_IDS`, `modeNameOf`, `groupNameOf`

## apps/jam/names.js
LIGHT-23 — Light's note names, spelled by theory (spelling.js) for the scale and key in play: the field's labels (draw.js), the key and its menu, the hands' octave ranges (controls.js), the clips' …
- const (1): `spellOf`
- fn (4): `degName`, `keyNameIn`, `pcName`, `noteNameAt`

## apps/jam/pure/beat.js
JAM-6 — THE BEAT (pure; runs in node): where the music's beats fall, from an onset strength sampled about a hundred times a second.
- const (3): `BEAT`, `beatReset`, `beatBpm`
- fn (6): `fluxOf`, `beatNew`, `tempoOf`, `phaseOf`, `beatStep`, `nextBeat`

## apps/jam/pure/fft.js
JAM-10 — THE SPECTRUM, AS THE BROWSER'S ANALYSER GIVES IT (pure: no DOM, no Web Audio; runs in node and in Jam's hearing worker).
- fn (1): `spectrumDb`

## apps/jam/pure/hear.js
JAM-1 — HEARING THE MUSIC (pure: no DOM, no Web Audio, no state of its own; runs in node — data row «JAM hearing»).
- const (10): `HEAR`, `KEY_PROFILE`, `CHORDS`, `MODES`, `keyPcs`, `chordPcs`, `sameKey`, `keyDistance`, `relativeOf`, `modePcs`
- fn (9): `frameOf`, `hearNew`, `keyScores`, `bassTrust`, `chordOf`, `hearStep`, `modeScores`, `hearTuned`, `hearReset`

## apps/jam/pure/help.js
JAM-3 — THE HELP (pure: no DOM, no Web Audio, no state of its own; runs in node — data row «JAM hearing»).
- const (2): `HELP`, `HELP_LEVELS`
- fn (4): `noteClass`, `toChord`, `helpTarget`, `dimmedPcs`

## apps/jam/scalepick.js
LIGHT-3 — only the modes Light plays: the page profile's moods (Full's «Familiar» section) and what they name.
- exports: none

## apps/jam/shell.js
LIGHT-3 — LIGHT'S BARS, as in Night but by the founder's rule (LIGHT-1/2): one bar per effect finger — DLY VIB TRM BRT on the effects hand's side, shown from the moment an effects pinch starts unti…
- const (7): `BAR_FX_MS`, `FX_BARS`, `shownAt`, `drivenIndex`, `lightShellFrameDbg`, `lightShellPokeDbg`, `lightShellDbg`
- fn (2): `sideOf`, `lightShellWire`

## apps/jam/songs.js
LIGHT-19 / LIGHT-21 — SONG LINKS.
- const (6): `SONG_FORMAT`, `SONG_BASE`, `SONGS`, `PUBLISHED`, `ALIASES`, `songTitle`
- fn (6): `aliasOf`, `songIdOf`, `songFromUrl`, `songUrlForget`, `resolveSong`, `validateSongs`

## apps/jam/spelling.js
LIGHT-23 — NOTE NAMES AS MUSIC THEORY WRITES THEM (the founder: «every note named correctly»).
- const (1): `accStr`
- fn (2): `spellScale`, `octaveOf`

## apps/jam/texts.js
LIGHT-2 — LIGHT'S OWN TEXTS.
- const (1): `LIGHT_TEXTS`

## apps/jam/timbres.js
LIGHT-11 — LIGHT'S TIMBRES (the founder: few but good, from different families; a lead is the heart of Light; 2–3 basses; a timbre per hand).
- const (7): `LIGHT_RECORDS`, `LIGHT_GROUPS`, `LIGHT_TIMBRES`, `timbreName`, `timbreGroupName`, `timbreEntry`, `lightTimbresAvailable`
- fn (1): `lightTimbresInstall`

## apps/jam/update.js
LIGHT-10 — OFFLINE AND «A NEW VERSION IS READY» (Night's way, apps/night/update.js, Light's own copy).
- const (2): `UPDATE`, `lightUpdateDbg`
- fn (2): `lightOfflineNow`, `lightUpdateWire`

## apps/jam/worklets/hear-tap-worklet.js
JAM-10 — THE HEARING'S TAP on the audio thread: the heard source's samples (mono: the channels' mean), handed in chunks of 1024 straight to Jam's hearing worker through a MessagePort the page passe…
- exports: none

## apps/light/boot.js
LIGHT-3 — LIGHT'S OWN START AND FRAME LOOP (option B: no shared legacy UI).
- const (7): `PROFILE`, `onLightFrame`, `onLightStart`, `lightStarted`, `setLightFace`, `lightBootDbg`, `lightDrawAlwaysDbg`
- fn (4): `lightFit`, `flare`, `lightPlay`, `lightBoot`

## apps/light/calib.js
LIGHT-4 — THE HAND SETUP, as in Night (the founder): the playing hand held at the nearest point it reaches while playing, the whole hand in the frame; depth then counts from that point (0 near … 1 …
- const (8): `lightCalOn`, `setLightCalTravel`, `lightCalBusy`, `lightCalProbeSet`, `CAL_OFFER`, `lightCalOfferResetDbg`, `lightCalCamera`, `lightCalDbg`
- fn (8): `lightCalFrameProbe`, `lightCalFrame`, `lightCalStart`, `lightCalCancel`, `lightCalOffer`, `lightCalOfferTick`, `lightCalWire`, `lightCalForgetDbg`

## apps/light/cards.js
LIGHT-5b/22 — ONE CARD: how to add Handsong to the iPhone's home screen (install.js opens it; Safari has no full screen and no install prompt).
- const (3): `homeCardOpen`, `homeCardDbg`, `homeCardCloseDbg`
- fn (2): `homeCardShow`, `homeCardWire`

## apps/light/clip.js
LIGHT-5 — THE CLIP.
- const (7): `CLIP`, `REC_FPS`, `MIME_ORDER`, `IOS`, `clipBusy`, `clipCanShare`, `lightClipDbg`
- fn (6): `clipType`, `paintBars`, `paintMark`, `lightClipWire`, `lightClipRecordDbg`, `lightClipCloseDbg`

## apps/light/controls.js
LIGHT-3b — THE CONTROLS WHEN THE HANDS LEAVE (variant B, the founder's choice at LIGHT-1) and their menus.
- const (10): `scaleName`, `CTL_IDLE_MS`, `keyName`, `lightTimbreOf`, `songOffer`, `octRange`, `lightControlsDbg`, `lightCamFlipDbg`, `lightSheetOpen`, `lightControlsOpenDbg`
- fn (10): `setScale`, `setKey`, `setA4`, `setTimbre`, `setHand`, `setField`, `setOct`, `applySong`, `setSens`, `lightControlsWire`

## apps/light/draw.js
LIGHT-3 — LIGHT'S CANVAS: the camera picture (the cover crop: the same rectangle remaps the hands — rule #12; the front camera mirrored — rule #13, through core mirrored()), the note field and the …
- const (3): `RING_FADE_MS`, `lightDrawAnimating`, `lightDrawClockDbg`
- fn (3): `lightSyncViewRect`, `litFingers`, `lightDrawFrame`

## apps/light/engine.js
LIGHT-3 — Light's LIVE NOTE ADAPTER: the hands' solo notes straight into the engine contract (core/audio.js noteOn / noteOff), priced as the shared live path prices them (core/live/eng.js ENG.leadO…
- const (1): `lightNoteTapSet`
- fn (3): `lightNoteOn`, `lightNoteOff`, `lightAllOff`

## apps/light/fullscreen.js
LIGHT-8 — FULL SCREEN, the way Night does it (apps/night/fullscreen.js, NIGHT-7c/8b/11; apps never import each other, so Light keeps its own copy).
- const (8): `fsApi`, `fsOn`, `fsStandalone`, `FS_RETRIES`, `fsStarted`, `fsOnChange`, `fsCanToggle`, `fsDbg`
- fn (3): `fsBegin`, `fsCamera`, `fsToggle`

## apps/light/gestures.js
LIGHT-3 — LIGHT'S HANDS: core/gestures/hands.js and roles.js COPIED and cut to what Light offers (option B, the founder 2026-11-27): one role, the solo; each hand's function note / hold / theremin …
- const (12): `setLightFxSens`, `setLightDepthLaw`, `setLightTravel`, `setLightOctShift`, `lightOctShift`, `lightTrackKey`, `lightChainOfHand`, `setLightMirrorVolume`, `LIGHT_PINCH`, `setLightCoreLaws`, `setLightInstOf`, `setLightTrackFx`
- fn (9): `setLightPerHandReverb`, `volX`, `lightMirrorFx`, `lightVoiceModeReset`, `lightHandsReset`, `lightHandsProbe`, `lightProcessHandsProbe`, `lightProcessHands`, `lightHandsView`

## apps/light/icons.js
LIGHT-3b — LIGHT'S OWN DRAWN ICONS (our own work, rule #32; the shapes of the founder's approved drawing, tools/.out/light-ui/), added to the shared table through core's door (core/icons.js svgIcon…
- const (1): `LIGHT_ICONS`

## apps/light/install.js
LIGHT-22 — INSTALL HANDSONG (the founder: «people should be able to put it on their phone or computer straight from the site»).
- const (2): `lightInstallDbg`, `lightInstallTapDbg`
- fn (2): `lightInstallWire`, `lightInstallOfferDbg`

## apps/light/lang.js
LIGHT-9 — THE LANGUAGE BY HAND: a native picker on the start card listing Light's eight languages by their own names (core LANG_LABEL); a choice goes through core's door (setLang: kept on this devi…
- const (1): `lightLangDbg`
- fn (1): `lightLangWire`

## apps/light/learn.js
LIGHT-30/31 — THE IN-PLAY LESSON (the founder, 2026-12-02: the cards before the first sound teach little; teach over the live screen instead).
- const (4): `learnWant`, `learnDue`, `learnOn`, `learnDbg`
- fn (3): `learnBegin`, `learnEnd`, `learnWire`

## apps/light/learnhand.js
LIGHT-30 — THE SHOWING HAND of the in-play lesson (learn.js): a soft light silhouette that shows a movement once.
- const (1): `ease`
- fn (3): `ghostPoints`, `drawGhost`, `spark`

## apps/light/learnlaw.js
LIGHT-30 — THE IN-PLAY LESSON'S LAW (pure, no DOM): steps the person does with their own hands while Light plays as always.
- const (2): `LEARN`, `learnNew`
- fn (1): `learnStep`

## apps/light/main.js
LIGHT-3 — Handsong's entry (code id light).
- exports: none

## apps/light/modenames.js
LIGHT-6 — THE MODE AND GROUP NAMES in Light's six added languages (es, pt, de, fr, it, ka).
- const (3): `LIGHT_MODE_IDS`, `modeNameOf`, `groupNameOf`

## apps/light/names.js
LIGHT-23 — Light's note names, spelled by theory (spelling.js) for the scale and key in play: the field's labels (draw.js), the key and its menu, the hands' octave ranges (controls.js), the clips' …
- const (1): `spellOf`
- fn (4): `degName`, `keyNameIn`, `pcName`, `noteNameAt`

## apps/light/scalepick.js
LIGHT-3 — only the modes Light plays: the page profile's moods (Full's «Familiar» section) and what they name.
- exports: none

## apps/light/shell.js
LIGHT-3 — LIGHT'S BARS, as in Night but by the founder's rule (LIGHT-1/2): one bar per effect finger — DLY VIB TRM BRT on the effects hand's side, shown from the moment an effects pinch starts unti…
- const (7): `BAR_FX_MS`, `FX_BARS`, `shownAt`, `drivenIndex`, `lightShellFrameDbg`, `lightShellPokeDbg`, `lightShellDbg`
- fn (2): `sideOf`, `lightShellWire`

## apps/light/songs.js
LIGHT-19 / LIGHT-21 — SONG LINKS.
- const (6): `SONG_FORMAT`, `SONG_BASE`, `SONGS`, `PUBLISHED`, `ALIASES`, `songTitle`
- fn (6): `aliasOf`, `songIdOf`, `songFromUrl`, `songUrlForget`, `resolveSong`, `validateSongs`

## apps/light/spelling.js
LIGHT-23 — NOTE NAMES AS MUSIC THEORY WRITES THEM (the founder: «every note named correctly»).
- const (1): `accStr`
- fn (2): `spellScale`, `octaveOf`

## apps/light/texts.js
LIGHT-2 — LIGHT'S OWN TEXTS.
- const (1): `LIGHT_TEXTS`

## apps/light/timbres.js
LIGHT-11 — LIGHT'S TIMBRES (the founder: few but good, from different families; a lead is the heart of Light; 2–3 basses; a timbre per hand).
- const (7): `LIGHT_RECORDS`, `LIGHT_GROUPS`, `LIGHT_TIMBRES`, `timbreName`, `timbreGroupName`, `timbreEntry`, `lightTimbresAvailable`
- fn (1): `lightTimbresInstall`

## apps/light/update.js
LIGHT-10 — OFFLINE AND «A NEW VERSION IS READY» (Night's way, apps/night/update.js, Light's own copy).
- const (2): `UPDATE`, `lightUpdateDbg`
- fn (2): `lightOfflineNow`, `lightUpdateWire`

## apps/night/audiolab.js
AUDIO-3 — THE AUDIO LAB (development edition only; the founder hunts the rain's dropouts).
- const (4): `LAB_LATENCY`, `labDbg`, `labWavDbg`, `labRecNodeDbg`
- fn (2): `labOpen`, `labWire`

## apps/night/bed.js
NIGHT-3 stage 4: THE MUSIC BED's DOOR AND ITS v1 DRIVER (live) — the state the Music button and the settings set (off / still / drift / glimmer, the volume, the response switch, all remembered by t…
- const (11): `BED_SEED`, `BED_ENGINES`, `bedEngineReady`, `bedTakesDrone`, `bedModeOf`, `bedVolumeOf`, `bedAnswerOf`, `bedEngineOf`, `bedPaletteOf`, `bedLightOf`, `bedDbg`
- fn (11): `bedViewOver`, `bedSetMode`, `bedSetVolume`, `bedSetAnswer`, `bedSetEngine`, `bedSetPalette`, `bedSetLight`, `bedHold`, `bedResume`, `bedTick`, `bedPlan`

## apps/night/bed2.js
NIGHT-4: THE MUSIC BED v2's DRIVER (live and offline).
- const (18): `BED2_AHEAD`, `LOFI_AHEAD`, `bed2LofiEngine`, `lofiAheadDbg`, `bedBrushDbg`, `jazzMoodOf`, `bedJazzDbg`, `bed2LofiSet`, `bed2BuskSet`, `bed2LofiMissed`, `bed2LofiDbg`, `bed2ViewOver`, `bed2Failed`, `bed2SamplerSet`, `bed2Dbg`, `bed2StatsLive`, `bed2NodeDbg`, `bed2ViewDbg`
- fn (6): `bed2Load`, `bed2On`, `bed2Off`, `bed2Volume`, `bed2Tick`, `bed2Plan`
- → ./sound/bed2.js (1): `bed2Stats`

## apps/night/calib.js
NIGHT-2 stage 2: the hand's calibration screens over CORE-1's engine (core/handcal.js; design docs/night/design/NIGHT-2-calibration/DESIGN.md).
- const (8): `CAL_KEY`, `CAL_OPEN`, `travelS`, `travelPos`, `fxV`, `fxPos`, `calActive`, `calDbg`
- fn (11): `calWire`, `calOfferIfNew`, `calDueNow`, `calOffered`, `calStep`, `calSideApply`, `calSideSet`, `calResetAll`, `calAbort`, `calSettingsRender`, `calTick`

## apps/night/camera.js
NIGHT-10 — CHOOSING THE CAMERA (Settings → Camera).
- const (3): `CAM_KEY`, `camEnvDbg`, `camDbg`
- fn (3): `camRestore`, `camWire`, `camRender`

## apps/night/cards.js
NIGHT-7 — THE FIRST CARDS: after the calibration offer on a first start (and from Settings → «How to play»), four short cards with simple drawn pictures, written from the real gestures (core/gestur…
- const (7): `cardsEnvNow`, `CARDS_KEY`, `cardsDue`, `cardsDone`, `cardsOpen`, `cardsDbg`, `cardsEnvDbg`
- fn (2): `cardsShow`, `cardsWire`

## apps/night/coach.js
NIGHT-11 part 4 — PLAY FIRST, TEACH INSIDE: the DOM side of the one coaching line (the law: pure/coach.js).
- const (4): `coachTextOf`, `coachShown`, `coachDbg`, `coachSpeedDbg`
- fn (6): `coachBegin`, `coachTick`, `coachWire`, `coachSeeAdd`, `coachShowDbg`, `coachResetDbg`

## apps/night/contact.js
STATS-1 — «WRITE TO US» in Settings: the address as selectable text, a copy button and a mail link (a convenience: many players have no mail app set up, so the address itself comes first).
- const (1): `contactDbg`
- fn (1): `contactWire`

## apps/night/early.js
CORE-20 (audit P1) — MEDIAPIPE'S BINARY EARLY, NEVER AGAINST THE PAGE'S OWN FILES.
- exports: none

## apps/night/edition.js
NIGHT-7b — NIGHT'S EDITION: the build's (core/edition.js: 'release' in a players' build) or, on any page, «?release» in the address — so the players' settings can be checked on Live Server without …
- const (2): `NIGHT_EDITION`, `devItems`

## apps/night/film.js
SHARE-1 — FILMING A CLIP WHILE PLAYING (way A, the founder 2026-11-26: start and stop by the person, the screen's shape, 60 s at most, the mark on the whole clip; docs/night/SHARE-PLAN.md).
- const (4): `FILM`, `FILM_Q`, `filmWayDbg`, `filmState`
- fn (6): `filmSupport`, `filmStart`, `filmStop`, `filmCanShare`, `filmShare`, `filmSave`

## apps/night/filmbars.js
SHARE-2 — THE BARS IN A CLIP: the depth bar and the three effects bars are page markup (shell.js sets them), so a clip filmed from the canvases would not show what the hands change.
- fn (1): `filmBars`

## apps/night/filmlab.js
SHARE-1 — THE CLIP TEST (development edition only; the founder checks way A before the players' record button is built).
- const (1): `filmLabDbg`
- fn (2): `filmLabOpen`, `filmLabWire`

## apps/night/filmui.js
SHARE-3 — THE PLAYERS' CLIP BUTTON (the founder's choices: docs/night/SHARE-PLAN.md «The players' interface», «The look: Counter inside»).
- const (6): `CLIP`, `filmBusy`, `filmCardOpen`, `filmUiDbg`, `filmUiTapDbg`, `filmUiBlobDbg`
- fn (4): `filmTip`, `filmUiTick`, `filmUiWire`, `filmUiSetDbg`

## apps/night/forestlabel.js
FOREST-2 (the founder: «so I can see what is drawn»): a small label in the corner, ONLY when the address carries a forest switch (?forest=…) — «level: Detailed · forest: roots», the level the room …
- fn (1): `forestLabelWire`

## apps/night/fullscreen.js
NIGHT-7c — FULL SCREEN on computers and Android (Chrome, Edge, Firefox; iPadOS Safari through its prefixed door).
- const (10): `fsApi`, `fsOn`, `fsStandalone`, `FS_RETRIES`, `fsStarted`, `fsOnChange`, `fsAsking`, `fsCanToggle`, `fsDbg`, `fsAskAlwaysDbg`
- fn (3): `fsBegin`, `fsCamera`, `fsToggle`

## apps/night/guard.js
NIGHT-11 part 2 (audit P2, W5) — AN HONEST START, before any module runs.
- exports: none

## apps/night/icons.js
NIGHT-7c — NIGHT'S OWN DRAWN ICONS (our own work, rule #32), added to the shared table through core's door (CORE-15) before the page's markup is filled (main.js imports this right after the texts).
- const (1): `NIGHT_ICONS`

## apps/night/lang/de.js
LANG-1 — Night's texts in German (informal «du»).
- default (1): `default`

## apps/night/lang/es.js
LANG-1 — Night's texts in Spanish (informal «tú»).
- default (1): `default`

## apps/night/lang/fr.js
LANG-1 — Night's texts in French («vous»).
- default (1): `default`

## apps/night/lang/it.js
LANG-1 — Night's texts in Italian (informal «tu»).
- default (1): `default`

## apps/night/lang/ka.js
LANG-1 — Night's texts in Georgian (the polite plural, თქვენ).
- default (1): `default`

## apps/night/lang/pt.js
LANG-1 — Night's texts in Portuguese («você», neutral wording close to Brazil's).
- default (1): `default`

## apps/night/learn.js
NIGHT-17 stage 3 — THE IN-PLAY LESSON (Light's LIGHT-30/31/32 lesson, Night's own copy: apps never import each other).
- const (6): `learnWant`, `learnDue`, `learnOn`, `learnMenu`, `learnDbg`, `learnAutoDbg`
- fn (4): `learnBegin`, `learnEnd`, `learnFrame`, `learnWire`

## apps/night/learnhand.js
NIGHT-17 (a copy of Light's LIGHT-30 file: apps never import each other; + a soft glow) — THE SHOWING HAND of the in-play lesson (learn.js): a soft light silhouette that shows a movement once.
- const (1): `ease`
- fn (3): `ghostPoints`, `drawGhost`, `spark`

## apps/night/learnlaw.js
NIGHT-17 (a copy of Light's LIGHT-30/31 law; part 2's «reverb» is Night's «depth») — THE IN-PLAY LESSON'S LAW (pure, no DOM): steps the person does with their own hands while Night plays as always.
- const (2): `LEARN`, `learnNew`
- fn (1): `learnStep`

## apps/night/lifecycle.js
NIGHT-11 part 1 — WHEN THE PHONE LOOKS AWAY (audit W1, W2, W3).
- const (3): `lifeDbg`, `lifeLockDropDbg`, `lifeOldDbg`
- fn (1): `lifeStart`

## apps/night/main.js
SPLIT-2: the Night app's entry: its shell, its rooms, its profile (NIGHT-7b: the ghost light is gone — the first cards replace it).
- const (2): `START_ROOM_MS`, `startRoomDbg`

## apps/night/migrate.js
SPLIT-2: one-time move of this app's old setting names, on one origin only (plan §5.3).
- const (1): `OLD_PREFIX`
- fn (1): `migrateKeys`

## apps/night/notice.js
NIGHT-11 — ONE NOTICE LINE for what needs the person's tap now: the sound stopped by the phone («Tap to continue»), the camera that stopped (part 1), a start problem shown in the forest.
- const (3): `NOTICE_PRI`, `noticeOf`, `noticeDbg`
- fn (3): `noticeShow`, `noticeHide`, `noticeWire`

## apps/night/persist.js
NIGHT-15: ASK ONCE TO KEEP NIGHT'S FILES (pure/persist.js decides).
- const (1): `persistDbg`
- fn (3): `persistAsk`, `persistSoon`, `persistInfo`

## apps/night/pure/ambience.js
THE AMBIENCE'S SEEDED LAWS (RUN 7, C4c; docs/night/QUALITY.md points 1, 5, 8; Night's own since CORE-7): pure (rule #36), node-tested (data row «NIGHT cricket schedule (app)»).
- const (1): `NATURE_CRICKETS`
- fn (3): `windNoise`, `cricketStream`, `chirpShape`

## apps/night/pure/bed.js
NIGHT-3 stage 4: THE MUSIC BED's LAW — what plays and when, as numbers (pure, rule #36; data row «NIGHT music bed law (app)»).
- const (5): `BED_OFF`, `BED_ANSWER`, `bedNext`, `padRange`, `chordPcs`
- fn (5): `voiceLead`, `rootWeights`, `bedInit`, `bedSoon`, `bedStep`

## apps/night/pure/bed2.js
NIGHT-4: THE MUSIC BED v2's LAW — what plays and when, as numbers (pure, rule #36; data row «NIGHT music bed v2 law (app)»).
- const (4): `BED2_SEED`, `bed2Reg`, `BED2_WORK`, `BED2_TABLE`
- fn (9): `bed2Fold`, `bed2Density`, `bed2Init`, `bed2Soon`, `bed2LoopReg`, `bed2Voice`, `bed2Step`, `bed2Work`, `bed2Tables`

## apps/night/pure/bedjazz.js
RAIN-4: THE JAZZ BED's LAW — late-night jazz in the rain, as numbers (pure, rule #36; data row «RAIN jazz bed (app)»).
- const (4): `JAZZ_SEED`, `JAZZ_N`, `JAZZ_REG`, `jazzDegrees`
- fn (4): `jazzVoicing`, `jazzBassStep`, `jazzInit`, `jazzStep`

## apps/night/pure/bedscore.js
RAIN-4b: A COMPOSED PIECE PLAYED FROM ITS SCORE (pure, rule #36; data row «RAIN jazz bed (app)»).
- const (4): `SCORE_FORMAT`, `scoreBars`, `scoreChords`, `scoreSeconds`
- fn (3): `scoreCheck`, `scoreInit`, `scoreStep`

## apps/night/pure/brook.js
NIGHT-8: THE STREAM'S MURMUR — the law and the synthesis, pure (rule #36; data row «NIGHT stream sound (app)»), run unchanged by the nature worklet (apps/night/worklets/nature-worklet.js) and by th…
- const (2): `BROOK`, `brookStats`
- fn (4): `checkBrookVoices`, `brookNew`, `brookRender`, `brookOut`

## apps/night/pure/brookrec.js
NIGHT-8b: THE STREAM FROM A RECORDING — the law, pure (rule #36; data row «NIGHT stream recording (app)»), run unchanged by the nature worklet (apps/night/worklets/nature-worklet.js) and by the lis…
- const (3): `BROOK_REC`, `recMinLen`, `recStats`
- fn (2): `recNew`, `recOut`

## apps/night/pure/camera.js
NIGHT-10 — THE CAMERAS AS THE PERSON READS THEM (pure, rule #36; data row «NIGHT camera names (app)»).
- const (2): `cleanCamName`, `camMobile`
- fn (1): `cameraNames`

## apps/night/pure/coach.js
NIGHT-11 part 4 — PLAY FIRST, TEACH INSIDE (REVIEW-1 wow-gap §1).
- const (4): `COACH`, `COACH_IDS`, `COACH_KEY`, `coachNew`
- fn (3): `coachSeen`, `coachStep`, `coachOrderOk`

## apps/night/pure/cycle.js
RUN 9 — THE NIGHT over the forest, as numbers.
- const (7): `NIGHT`, `CLOUD_PASSES`, `sleepProgress`, `MOOD_TC`, `RARE`, `EMBLEM_AT`, `emblemPoints`
- fn (4): `nightAt`, `nightDeep`, `rareInit`, `rareStep`

## apps/night/pure/fsicons.js
NIGHT-8b — THE FULL-SCREEN SIGN, pure data (apps/night/icons.js draws it filled): the plain standard sign, four separate corner brackets with square corners (thin round-joined strokes read as a pin…
- const (2): `FS_ENTER`, `FS_EXIT`

## apps/night/pure/handlight.js
NIGHT-13 — THE HAND'S LIGHT: WHERE IT SITS AND HOW BRIGHT (pure, rule #36; data row «NIGHT hand light anchor (app)»).
- const (4): `HANDLIGHT`, `handLightK`, `HANDLIGHT_GLOW_OLD`, `handLightNew`
- fn (3): `handLightGlow`, `handLightRatios`, `handLightStep`

## apps/night/pure/heard.js
NIGHT-6 slice 1 — WHEN A SOUND IS HEARD, on the page's clock.
- const (1): `heardMs`

## apps/night/pure/homehint.js
NIGHT-7c — WHO GETS THE «ADD TO HOME SCREEN» CARD (pure: the data row and the cards row feed it made-up devices).
- fn (1): `homeHintFor`

## apps/night/pure/inapp.js
NIGHT-11 part 2 — LINKS OPENED INSIDE A MESSENGER (audit W4).
- const (3): `IN_APPS`, `QUICK_DENY_MS`, `quickDeny`
- fn (1): `inAppOf`

## apps/night/pure/layers.js
RAIN-3: A ROOM's LAYERED RECORDINGS — near and far, crossfaded by the focus — and its EVENT SOUNDS on a seeded schedule (pure, rule #36; data row «RAIN nature (app)»), run unchanged by the nature w…
- const (3): `LAYERS`, `layerMinLen`, `layersStats`
- fn (11): `layersEvents`, `layersNew`, `layersRec`, `layersPasses`, `layersTrams`, `layersDensity`, `layersFocus`, `layersRain`, `layersSkip`, `layersOn`, `layersOut`

## apps/night/pure/lofi.js
RAIN-4c / RAIN-4d: THE ROOM'S MUSIC AS LO-FI (pure, rule #36; data row «RAIN lo-fi bed (app)»).
- const (8): `LOFI_FORMAT`, `LOFI_DRUMS`, `LOFI_LAYERS`, `LOFI_LEVELS`, `LOFI_REG`, `LOFI_GEN`, `lofiBarSec`, `lofiChords`
- fn (12): `lofiCheck`, `lofiVoice`, `lofiComp`, `passStep`, `lofiSafe`, `lofiInit`, `lofiBarAt`, `lofiGain`, `lofiLevel`, `lofiStop`, `lofiFadeIn`, `lofiStep`

## apps/night/pure/mp4.js
SHARE-1 — THE MP4 WRITER (ISO/IEC 14496-12 base media file format + 14496-15 for H.264 and 14496-3/-14 for AAC; written from the standards, our own code — rule #32).
- fn (2): `mp4Write`, `mp4Read`

## apps/night/pure/passes.js
RAIN-1: PASSING VEHICLES — one law for the picture and the sound (pure, rule #36; data row «RAIN car passes (app)»).
- const (1): `passBook`
- fn (8): `passBookSet`, `passBookAt`, `passTraffic`, `passTramEvents`, `passEvents`, `stopVisit`, `stopAt`, `stopSounds`

## apps/night/pure/persist.js
NIGHT-15: KEEP NIGHT'S FILES — whether to ask the browser for persistent storage (navigator.storage.persist), so a browser short of space does not drop the precache.
- const (2): `PERSIST_KEY`, `promptsFor`
- fn (2): `persistPlan`, `persistLine`

## apps/night/pure/pixels.js
NIGHT-11 part 5 — THE SCENE'S PIXEL BUDGET (audit P4).
- const (6): `PIX_LEVELS`, `PIX_STEP`, `GUARD`, `ratioOld`, `bufferOf`, `guardNew`
- fn (3): `sceneRatio`, `stepsOf`, `guardNext`

## apps/night/pure/quality.js
NIGHT-16 — THE QUALITY CHOICE: one control, heaviest to lightest.
- const (4): `QUALITIES`, `qualityFrom`, `qualityState`, `firstQualityOf`
- fn (1): `weakGpu`

## apps/night/pure/room.js
NIGHT-3: THE ROOM RECORD's shape and validator (pure, rule #36; data row «NIGHT room records» with controls).
- const (11): `ROOM_FORMAT`, `STILL_LIFE`, `ROOM_IDS`, `ROOM_LEVELS`, `ROOM_ACOUSTICS`, `TINT_INK`, `contrastOf`, `roomLook`, `roomModes`, `roomFov`, `ROOM_DAMAGES`
- fn (1): `checkRoom`

## apps/night/pure/startdrops.js
RAIN-R1 — THE RAIN'S START SCREEN IS ALIVE: a few drops slide down the glass over the start still (the forest has its fireflies).
- const (1): `START_DROPS`
- fn (2): `startDrops`, `startDropAt`

## apps/night/pure/still.js
DESIGN-1 part D: THE START SCREEN'S STILL AND THE REVEAL — the law (pure, rule #36; data row «NIGHT start still (app)»).
- const (9): `STILL`, `STILL_PHASES`, `stillEase`, `stillDot`, `stillFile`, `stillTan`, `stillWidest`, `stillVeilMax`, `DOT`
- fn (7): `stillPhase`, `stillLook`, `stillFit`, `stillVeil`, `dotFlare`, `dotGate`, `dotFlight`

## apps/night/roomdoors.js
RAIN-4: A ROOM'S OWN MUSIC — the shell's doors (core/legacy-ui/ui.js shellDoors) seen through the current room.
- const (1): `roomDoorsDbg`
- fn (4): `roomTimbresInstall`, `roomDoors`, `roomMusicApply`, `roomMusicNote`

## apps/night/rooms/forest/forest-answers.js
NIGHT-6 slice 1 — THE FOREST ANSWERS (parts of the night forest room; forest.js builds them; the numbers are ./pure/answers.js): - DEW: points on the low leaves in view, one draw; each twinkles on …
- fn (1): `buildAnswers`

## apps/night/rooms/forest/forest-canopy.js
NIGHT-6 slice 7 — THE CANOPY AND THE MOON'S WINDOW (a part of the night forest room; forest.js builds it; the numbers are ./pure/canopy.js): - CROWNS on the trees and the UNDERSTOREY (young trees, …
- fn (2): `buildCanopy`, `patchDapple`

## apps/night/rooms/forest/forest-cull.js
FOREST-2e — THE CULL (FOREST-2f: the default; ?forest=nocull without it): objects the player NEVER sees from the fixed view — on every screen shape, through the camera's breathing and its widest le…
- fn (2): `cullTargets`, `cullApply`

## apps/night/rooms/forest/forest-detail.js
RUN 9 (slice 3) — THE FOREST'S DETAIL.
- const (1): `DETAIL`
- fn (1): `buildDetail`

## apps/night/rooms/forest/forest-floor.js
NIGHT-6 slice 3 — THE FOREST FLOOR (parts of the night forest room; forest.js builds them; the places are ./pure/floor.js): the herb layer — wood sorrel, broad-leaved herbs, bilberry, wood anemones…
- fn (2): `plantMaterial`, `buildFloor`

## apps/night/rooms/forest/forest-ground.js
NIGHT-8 — THE BARE GROUND'S LARGE SCALE (a part of the night forest room; forest.js applies it to the ground's material, after the ground waves and the wet banks).
- const (1): `GROUND_GRADE`
- fn (2): `patchGroundMacro`, `patchGroundNight`

## apps/night/rooms/forest/forest-gust.js
NIGHT-6 slice 6 — THE EFFECTS HAND MOVES THE FOREST (a part of the night forest room; forest.js builds it; the numbers are ./pure/gust.js).
- fn (1): `buildGust`

## apps/night/rooms/forest/forest-hidden.js
NIGHT-6 slice 9 — HIDDEN THINGS THE LIGHT FINDS (a part of the night forest room; forest.js builds it; the numbers are ./pure/hidden.js).
- fn (2): `foxUniforms`, `buildHidden`

## apps/night/rooms/forest/forest-life.js
RUN 9 (slice 2) — THE FOREST ANSWERS THE PLAYING, softly (never busy).
- const (1): `WATER_GL`
- fn (5): `patchGroundWaves`, `patchSway`, `patchWetGround`, `patchSoftEdges`, `buildLife`

## apps/night/rooms/forest/forest-light.js
SPEED-1 step 5 — THE LIGHT QUALITY'S FOREST (the founder chose all three after looking live, 2026-11-24).
- const (1): `THIN_MIN`
- fn (1): `buildLightParts`

## apps/night/rooms/forest/forest-memo.js
SPEED-1 step 6 — THE FOREST'S PLACES REMEMBERED FOR THE SESSION.
- const (5): `PLACES_FORMAT`, `PLACES_ONCE`, `PLACES_SKIP`, `WORLDS_KEPT`, `forestMemoDbg`
- fn (4): `placesKey`, `memoSeed`, `memoExport`, `placeMemo`

## apps/night/rooms/forest/forest-mirror.js
NIGHT-9 — THE WATER'S MIRROR (a part of the night forest room; forest.js builds it after the paint pass).
- const (2): `MIRROR_LAYER`, `MIRROR_LOOK`
- fn (1): `buildMirror`

## apps/night/rooms/forest/forest-natural.js
FOREST-2 — THE FOREST'S OBJECTS MADE NATURAL (parts of the night forest room, only with the address word ?forest=new; forest.js NEW).
- const (8): `NATURAL_TEX`, `NATURAL_NEED`, `naturalFilesDbg`, `NAT_UNI`, `NAT_HEAD`, `NAT_PRE`, `NAT_SPOTS`, `NAT_NORMAL`
- fn (8): `naturalAssets`, `naturalHas`, `naturalTextures`, `cushionGeo2`, `cushionRock`, `natStump`, `natSnag`, `natRock`

## apps/night/rooms/forest/forest-paint.js
NIGHT-6 slice 8 — THE PAINTED DISTANCE AND THE FILM (the night forest room's picture pass; forest.js builds it; the numbers are ./pure/paint.js).
- fn (1): `buildPaint`

## apps/night/rooms/forest/forest-rare.js
RUN 9 (slice 4) — THE FOREST'S RARE EVENTS (every few minutes, never the same kind twice in a row; the schedule is apps/night/pure/cycle.js rareStep, seeded): a FALLING STAR streaks across the sky …
- const (1): `RARE_LOOK`
- fn (1): `buildRare`

## apps/night/rooms/forest/forest-stream.js
NIGHT-6 slice 4 — THE STREAM'S SURROUNDINGS (parts of the night forest room; forest.js builds them; the water's own shader is in forest-life.js; the numbers are ./pure/stream.js): - WET MOSSY ROCKS…
- fn (1): `buildStream`

## apps/night/rooms/forest/forest-wood.js
NIGHT-6 slice 5 — MOSS, ROOTS AND FALLEN WOOD (parts of the night forest room; forest.js builds them; the places are ./pure/wood.js): - THE WOOD: roots of the near trees, a log on the bank, a log a…
- const (3): `gnd7Src`, `lookSrc`, `patchBark`
- fn (6): `woodUniforms`, `barkAttrs`, `trunkGeo`, `limbGeo`, `buildWood`, `patchShade`

## apps/night/rooms/forest/forest.js
VIS1c (RUN 6, Night plan §3) — THE NIGHT FOREST ROOM's picture: a scene module built with three.js r128 (vendored, loaded by the scene host apps/night/scene/host.js).
- const (15): `FOREST_LEVELS`, `FOREST_BOUNDS`, `GROUND_ALBEDO`, `FOREST_TEX`, `forestGroundDbg`, `FOREST_PARTS`, `FOREST_DEFAULT`, `forestNewDbg`, `forestNewAssets`, `forestCullDbg`, `forestCullListDbg`, `forestApartDbg`, `NIGHT_PRECACHE_PREFIX`, `forestAssetsDbg`, `SPEED_BEFORE`
- fn (3): `forestAssets`, `forestHas`, `buildForest`
- → ./pure/layout.js (1): `FOREST_SEED`

## apps/night/rooms/forest/pure/answers.js
NIGHT-6 slice 1 — THE FOREST ANSWERS, as numbers.
- const (3): `ANSWERS`, `dewLight`, `webLight`
- fn (5): `dewPlaces`, `webPlaces`, `noteRingAmp`, `swellAt`, `bedClusters`

## apps/night/rooms/forest/pure/canopy.js
NIGHT-6 slice 7 — THE CANOPY AND THE MOON'S WINDOW, as numbers.
- const (3): `CANOPY`, `CROWN_ATLAS`, `MOON_VIEW`
- fn (5): `crownCellUv`, `viewAngles`, `inGap`, `youngLeaf`, `canopyPlaces`

## apps/night/rooms/forest/pure/cull.js
FOREST-2e — THE CULL LIST, GENERATED by tools/forest-cull.mjs (never by hand): per level, per static instanced mesh, the instances no view ever shows (../forest-cull.js applies it behind ?forest=cu…
- const (1): `FOREST_CULL`

## apps/night/rooms/forest/pure/fireflies.js
VIS1c (RUN 6, Night plan §3.1) — the night forest's WILD FIREFLIES and its ground, as numbers.
- const (4): `FOREST_FLIES`, `holdK`, `RELIEF`, `FOREST_DEPTH`
- fn (6): `rateK`, `forestGround`, `fliesInit`, `fliesStep`, `fliesDart`, `depthDistance`

## apps/night/rooms/forest/pure/floor.js
NIGHT-6 slice 3 — THE FOREST FLOOR, as numbers.
- const (7): `FLOOR_ATLAS`, `HERBS`, `FLOOR`, `fbm`, `moistAt`, `lightAt`, `SIZE`
- fn (2): `cellUv`, `floorPlaces`

## apps/night/rooms/forest/pure/forestlife.js
RUN 9 — THE FOREST'S LIFE, as numbers.
- const (7): `STREAM`, `STREAM_LINE`, `CARVE`, `LIFE`, `pulseOf`, `RINGS`, `ringsNew`
- fn (6): `streamAt`, `streamNear`, `bankGround`, `lifePlaces`, `ringAdd`, `ringsAge`

## apps/night/rooms/forest/pure/ground.js
NIGHT-8 — THE BARE GROUND'S LARGE SCALE and its SMALL THINGS, as numbers.
- const (2): `MACRO`, `LITTER`
- fn (2): `macroAt`, `litterPlaces`

## apps/night/rooms/forest/pure/gust.js
NIGHT-6 slice 6 — THE EFFECTS HAND MOVES THE FOREST, as numbers.
- const (2): `GUST`, `gustNew`
- fn (5): `gustStep`, `gustBend`, `leafSpawn`, `leafAt`, `wakeOf`

## apps/night/rooms/forest/pure/hidden.js
NIGHT-6 slice 9 — HIDDEN THINGS THE LIGHT FINDS, as numbers.
- const (3): `FOX`, `FLOWERS`, `foxTrail`
- fn (4): `foxTrailStep`, `foxAt`, `flowerPlaces`, `flowerStep`

## apps/night/rooms/forest/pure/layout.js
NIGHT-6 slice 5 — TODAY'S FOREST'S PLACES, as numbers (pure, rule #36), for whoever needs them outside the room: the bake tool paints the contact shadows under the trunks and rocks (tools/forest-ba…
- const (3): `FOREST_SEED`, `PAINT_DRAWS`, `ROCKS_TODAY`
- fn (2): `forestTrunks`, `forestTrunkYaws`

## apps/night/rooms/forest/pure/natural.js
FOREST-2 — THE FOREST'S OBJECTS MADE NATURAL, as numbers (pure, rule #36; data row «FOREST natural (app)», browser row «FOREST plants clear of solids»).
- const (8): `NATURAL`, `GROWERS`, `flareLobes`, `ROOT_RINGS`, `stumpShape`, `stumpRadius`, `EYE_Y`, `fernSpot`
- fn (20): `rootGround`, `rootsOrganic`, `rootTopAt`, `solidsOf`, `solidHit`, `clearSpot`, `rootHit`, `stumpHit`, `shroomsFree`, `growersOn`, `sightBlock`, `keepSize`, `solids3Of`, `inSolid3`, `withCones`, `frondPoints`, `fineFrondPoints`, `herbPoints`, `cardSpot`, `spraysClear`

## apps/night/rooms/forest/pure/paint.js
NIGHT-6 slice 8 — THE PAINTED DISTANCE AND THE FILM, as numbers.
- const (3): `PAINT`, `strokeR`, `breathAt`
- fn (2): `strokeTaps`, `vignetteAt`

## apps/night/rooms/forest/pure/relief.js
NIGHT-9 — THE GROUND'S ROOT BULGES AND OCCLUSION, as numbers (pure, rule #36; data row «FOREST relief (app)»).
- const (2): `ROOTS`, `AO`
- fn (2): `groundRoots`, `groundOcclusion`

## apps/night/rooms/forest/pure/room.js
NIGHT-3: THE FOREST ROOM'S RECORD — what the room is, as data (pure, rule #36; checked by apps/night/pure/room.js, data row «NIGHT room records»).
- const (1): `FOREST_ROOM`

## apps/night/rooms/forest/pure/sil.js
NIGHT-13: THE FOREGROUND SILHOUETTES — dark fronds and a branch held in the corners of the view (pure, rule #36).
- const (2): `SIL_TALL`, `FOREST_SIL`
- fn (1): `silScreen`

## apps/night/rooms/forest/pure/spacing.js
FOREST-2e — PLANTS APART (the founder: a young spruce and a big fern grew from almost the same spot, their textures merged).
- const (3): `SPACING`, `spruceBase`, `LEFT_PAIR`
- fn (5): `spruceReach`, `inSpruce`, `sprucesMerge`, `fernInSpruces`, `mergedPairs`

## apps/night/rooms/forest/pure/spruce.js
FOREST-2b «spruce» — FOREST-1's YOUNG SPRUCES, brought back (the founder liked them on captures but never saw them in the app: the level bug).
- const (4): `SPRUCES`, `FOLIAGE_ATLAS`, `LOWER`, `SPRUCE`
- fn (7): `foliageCellUv`, `viewAt`, `inMiddle`, `cardBasis`, `youngSpruces`, `sprucesAt`, `spruceBlocks`

## apps/night/rooms/forest/pure/stream.js
NIGHT-6 slice 4 — THE STREAM'S LIFE, as numbers.
- const (3): `STREAM_LIFE`, `streamLength`, `STREAM_SOUND`
- fn (7): `outOfWater`, `streamRocks`, `streamPebbles`, `floatersInit`, `floatAt`, `mistStrips`, `streamVoices`

## apps/night/rooms/forest/pure/trunkbase.js
FOREST-2c «roots» — A TRUNK AND ITS ROOTS AS ONE SURFACE (pure, rule #36).
- const (1): `TRUNK_BASE`
- fn (4): `seenTrunks`, `inv4`, `trunkLocal`, `trunkBase`

## apps/night/rooms/forest/pure/water.js
NIGHT-9 — THE STREAM'S FLOW, as numbers (pure, rule #36; data row «FOREST water flow (app)»).
- const (1): `WATER_FLOW`
- fn (2): `waterWidth`, `waterSpeed`

## apps/night/rooms/forest/pure/wood.js
NIGHT-6 slice 5 — MOSS, ROOTS AND FALLEN WOOD, as numbers.
- const (6): `WOOD`, `trunkRadius`, `trunkOuter`, `barkUvGap`, `barkMossUnit`, `blobDark`
- fn (8): `flareAt`, `barkMoss`, `barkUv`, `woodPieces`, `nearTrees`, `twigShape`, `woodPlaces`, `shadeBlobs`

## apps/night/rooms/forest/standin.js
NIGHT-3: the forest's 2D STAND-IN — the «low» level and the fallback without WebGL (or after a lost context): the night's two colours and a soft glow at each hand (the playing hand lime, the effect…
- fn (1): `standInForest`

## apps/night/rooms/index.js
NIGHT-3: THE ROOMS — the order a player meets them (ids, rule #37) and each room's parts: its record (data), its 2D stand-in, and its scene code, loaded only when the room is first opened.
- const (5): `ROOMS`, `roomsAll`, `roomById`, `roomAdd`, `roomRemove`

## apps/night/rooms/rain/ep-worklet.js
AUDIO-4 — THE BED'S ELECTRIC PIANO IN ONE NODE («rain-ep»; loaded by rooms/rain/lofi.js).
- exports: none

## apps/night/rooms/rain/heard.js
NIGHT-15: THE RAIN ROOM HEARD WITHOUT ITS PICTURE (Dark, Camera, the 2D stand-in, an opening).
- const (1): `RAIN_FOCUS`
- fn (1): `rainHeard`

## apps/night/rooms/rain/install.js
RAIN-R1: THE RAIN ROOM, A REAL ROOM (the founder: the free part is the forest AND the rain).
- const (1): `RAIN`
- fn (1): `rainSetup`

## apps/night/rooms/rain/lofi.js
RAIN-4c / RAIN-4d: THE LO-FI BED'S SOUND (the rain room's; the player is apps/night/pure/lofi.js, the driver apps/night/bed2.js).
- const (3): `LOFI_MIX`, `NYLON`, `EP_LONG`
- fn (2): `nylonBuffer`, `lofiEngine`

## apps/night/rooms/rain/pure/busker.js
RAIN-7: THE STREET MUSICIAN under the café's awning, playing along with our music — a pure seeded law (rule #36; data row «RAIN street law (app)»).
- const (2): `BUSK`, `buskOn`
- fn (1): `buskNotes`

## apps/night/rooms/rain/pure/city.js
RAIN-0b: THE VIEW LAW — the eye on the 8th floor, looking slightly down and diagonally along the boulevard (concept §3), as ONE pure projection used by the painting, the depth map, the lights, the …
- const (22): `CAM`, `STREET`, `BEND`, `bendX`, `BAKE_EXT`, `BLOCKS`, `FLOOR`, `FAR`, `camBasis`, `project`, `vanishing`, `DEPTH`, `hillsAt`, `RAIN_CITY_SEED`, `LAMP_ROWS`, `NEAR_TREES`, `TRAFFIC`, `DENS_MARGIN`, `RAIN_TRAFFIC`, `EAR`, `trafficAt`, `trafficDensity`
- fn (9): `projectXYZ`, `projectTo`, `rayOf`, `depthOf`, `sceneAt`, `cityWindows`, `cityLamps`, `lampLitAt`, `cityTrees`

## apps/night/rooms/rain/pure/drops.js
RAIN-0b: THE DROPS ON THE PANE — a stateful simulation, so drops see each other (pure, rule #36; data row «RAIN glass law (app)»).
- const (4): `DROPS`, `PANE_EXT`, `dropsLedger`, `dropStretch`
- fn (6): `dropsNew`, `dropsRegion`, `dropAdd`, `dropsStep`, `laneStep`, `laneAt`

## apps/night/rooms/rain/pure/far.js
RAIN-5d: LIFE AT EVERY DISTANCE — a pure seeded law of time (rule #36; data row «RAIN far life (app)»).
- const (6): `FAR_LIFE`, `slope`, `roadLen`, `blink`, `twinkle`, `LAMP_FLICKER`
- fn (8): `hillTop`, `roadAt`, `farCars`, `cableAt`, `farEvents`, `farEventAt`, `smokerGlow`, `lampFlickerAt`

## apps/night/rooms/rain/pure/focus.js
RAIN-0: DEPTH IS FOCUS — the law (pure, rule #36; data row «RAIN focus law (app)»).
- const (6): `FOCUS`, `LAYER_DEPTH`, `focusDepth`, `focusPlateau`, `blurAt`, `focusBlur`
- fn (2): `focusTarget`, `focusStep`

## apps/night/rooms/rain/pure/fxlaw.js
RAIN-6 (item 7): THE EFFECTS HAND IN THE RAIN — pure (rule #36; data row «RAIN effects hand (app)»).
- const (9): `RAIN_FX`, `rainOf`, `streakOf`, `soundOf`, `lampOf`, `neonOf`, `windowsOf`, `tintOf`, `easeTo`

## apps/night/rooms/rain/pure/glass.js
RAIN-0: THE GLASS's law (pure, rule #36; data row «RAIN glass law (app)») — THE WIPE MAP: a grid over the pane (view-angle units, as the windows) holding how much of the MIST (inside, on the room's…
- const (4): `GLASS`, `midAt`, `wipeStamp`, `wipeAt`
- fn (4): `wipeNew`, `wipeStroke`, `wipeStep`, `wipeCell`

## apps/night/rooms/rain/pure/life.js
RAIN-5 / RAIN-5b: LIFE ON THE STREET — who is out in the rain, as a pure seeded law of time (rule #36; data row «RAIN life law (app)»).
- const (14): `LK`, `ACC`, `SIGNS`, `UMB`, `WEAR`, `WEAR_MIN`, `wearCode`, `wearParts`, `LIFE`, `CAT`, `STREAMS`, `streamK`, `GUST`, `PEOPLE`
- fn (9): `wearFor`, `outfitOf`, `catAt`, `streamSegs`, `gustFlip`, `lifePeople`, `stayAt`, `lifeAt`, `lifeCyclists`

## apps/night/rooms/rain/pure/lofi/after-the-rain.js
RAIN-4d: «After the rain» — warm lo-fi in C Mixolydian, 76 bpm, 16th swing 0.57.
- default (1): `default`

## apps/night/rooms/rain/pure/lofi/evening-boulevard.js
RAIN-4d: «Evening boulevard» — the most groove, C Dorian, 82 bpm, 16th swing 0.58.
- default (1): `default`

## apps/night/rooms/rain/pure/lofi/late-night.js
RAIN-4d: «Late night» — dreamy lo-fi in C Lydian, 70 bpm, a light 16th swing (0.55), sparse.
- default (1): `default`

## apps/night/rooms/rain/pure/room.js
RAIN-0: THE RAIN ROOM'S RECORD (docs/night/design/RAIN/CONCEPT.md, PLAN.md) — what the room is, as data (pure, rule #36; checked by apps/night/pure/room.js).
- const (1): `RAIN_ROOM`

## apps/night/rooms/rain/pure/scores/after-the-rain.js
RAIN-4b: «After the rain» — an easy, lightly swung groove in C Mixolydian (swing 0.56), 66 bpm, 32 bars: intro 4, A 8, B 8, A 8, ending 4 (the room loops A B A).
- default (1): `default`

## apps/night/rooms/rain/pure/scores/evening-boulevard.js
RAIN-4b: «Evening boulevard» — a medium swing in C Dorian, swung eighths (0.64), 72 bpm, 32 bars: intro 4, A 8, B 8, A 8, ending 4 (the room loops A B A).
- default (1): `default`

## apps/night/rooms/rain/pure/scores/late-night.js
RAIN-4b: «Late night» — a slow ballad in C Lydian, straight eighths, 64 bpm, 32 bars: intro 4, A 8, B 8, A 8, ending 4 (the room loops A B A).
- default (1): `default`

## apps/night/rooms/rain/pure/shown.js
RAIN-5: THE MUSIC SHOWN WHEN HEARD (PLAN slice 8; pure, rule #36; data row «RAIN life law (app)» proves the timing).
- const (3): `SHOWN`, `flashOf`, `breathOf`
- fn (1): `showDue`

## apps/night/rooms/rain/pure/sky.js
RAIN-5c: THE SKY OVER THE CITY — a pure seeded law of time (rule #36; data row «RAIN sky law (app)»).
- const (1): `SKY`
- fn (2): `skyEvents`, `skyAt`

## apps/night/rooms/rain/pure/sleep.js
RAIN-6b (8): THE CITY FALLS ASLEEP WITH YOU — the sleep timer in the rain, a pure law (rule #36; data row «RAIN sleep (app)»).
- const (4): `SLEEP_CITY`, `sleepWinKeep`, `sleepTraffic`, `sleepPerson`
- fn (2): `sleepWinAt`, `sleepMine`

## apps/night/rooms/rain/pure/vehicles.js
RAIN-6b (1, 3): THE VEHICLES' BODIES and THE TAXI — a pure seeded law (rule #36; data row «RAIN vehicles (app)»).
- const (6): `VK`, `VEH`, `vehColour`, `sheenAt`, `taxiAt`, `SWEEP`
- fn (3): `vehType`, `vehicleItems`, `sweepAt`

## apps/night/rooms/rain/pure/vehmesh.js
RELEASE-1 (B): THE VEHICLES IN 3D — low-poly bodies as plain arrays (rule #36: pure, no Web Audio, no DOM, no WebGL): a car of each type (pure/vehicles.js VEH.types: sedan, hatchback, estate, small…
- const (4): `VEH3`, `carLamps`, `VEH_PAINT`, `TAXI_PAINT`
- fn (3): `carMesh`, `tramMesh`, `streamMesh`

## apps/night/rooms/rain/pure/windows.js
RAIN-0: THE WINDOWS — their places, which one a note lights, and how a lit window fades (pure, rule #36; data rows «RAIN window pick (app)», «RAIN window fade (app)»).
- const (13): `RAIN_SEED`, `windowsLayout`, `winQuad`, `winCover`, `PICK_REACH`, `TRACE`, `AMB_LEVEL`, `windowLight`, `WINLIFE`, `winGarland`, `winOnOff`, `FLY_SHAPES`, `WIN_VIS`
- fn (9): `winQuadSd`, `farLights`, `windowPick`, `traceLevel`, `winEvents`, `winEventAt`, `flyCommon`, `flyWindow`, `winVisOf`

## apps/night/rooms/rain/rain-city.js
RAIN-0b: THE STAND-IN CITY's prepared picture and its DEPTH MAP, painted ONCE on the GPU (an opening, a resize, a mood): one ray per pixel through the view law (pure/city.js — this shader is its po…
- const (3): `FAR_SOFT`, `BAKED_F`, `CITY_F`
- fn (1): `cityUniforms`

## apps/night/rooms/rain/rain-glass.js
RAIN-0: THE RAIN ROOM'S SHADERS (our own, written from the physics: a drop is a small strong lens that shows the view upside down and wide, darker at its rim; a running drop leaves a wet lane and b…
- const (17): `QUAD_V`, `BLUR_F`, `DOWN_F`, `VIEW_F`, `WIN_V`, `WIN_F`, `LIGHT_V`, `LIGHT_F`, `DROP_V`, `DROP_F`, `glassShader`, `LIFE_DN`, `LIFE_V`, `LIFE_F`, `VEH_V`, `VEH_F`, `VEHCOMP_F`

## apps/night/rooms/rain/rain.js
RAIN-0 — THE RAIN ROOM's picture (docs/night/design/RAIN/CONCEPT.md; the plan and what is still a placeholder: PLAN.md).
- const (3): `RAIN_LEVELS`, `FINGER_GAP`, `BOKEH`
- fn (3): `rainAssets`, `rainHas`, `buildRain`

## apps/night/rooms/rain/sampled.js
RAIN-4b: THE RECORDED VERSION of the rain room's pieces — the score's events played on CC0 recordings (rooms/rain/samples/: VSCO-2 CE's contrabass pizzicato, VCSL's TX81Z FM piano and soft-mallet v…
- const (1): `SAMPLED`
- fn (2): `sampledLoad`, `sampledPlay`

## apps/night/rooms/rain/standin.js
RAIN-0: the rain room's 2D STAND-IN — the «low» level and the fallback without WebGL (or after a lost context): the night sky over the city's warm glow, and a soft glow at each hand (the playing ha…
- fn (1): `standInRain`

## apps/night/roomswitch.js
NIGHT-3 stage 5 part 2: THE ROOM SWITCH — one door for everything a room change touches, in this order: the music bed fades out and holds (it takes the new room's recipes while silent); the picture…
- const (10): `ROOM_KEY`, `ROOM_NAME_MS`, `roomCurrent`, `roomNature`, `natureModule`, `natureLayersDbg`, `glowFollowDbg`, `roomNext`, `roomSwitchDbg`, `natureAmbDbg`
- fn (11): `natureLoad`, `natureRecOf`, `natureRecPcm`, `natureRecStereo`, `natureDensity`, `natureFocus`, `natureSkip`, `natureRain`, `natureLight`, `roomRestore`, `roomSwitch`

## apps/night/scalepick.js
CORE-20: Night fetches only the modes it plays — every room's moods and the page profile's moods (core/scalepick.js reads the profile) — and what they need.
- exports: none

## apps/night/scene/host.js
THE SCENE HOST and Night's BACKGROUNDS (VIS1b, RUN 6; Night's own since CORE-8 — the shared UI reaches it through hooks.scene).
- const (37): `BACKGROUNDS`, `sceneRoomAdd`, `sceneRoomRemove`, `sceneRooms`, `sceneRoom`, `sceneRoomSet`, `SCENE_LEVEL_DEFAULT`, `SCENE_FADE`, `scenePausing`, `sceneParDbg`, `COMPILE_LOG`, `sceneFrameTap`, `sceneFlyPick`, `sceneFlyAt`, `sceneFlyLand`, `sceneRestDbg`, `sceneLitDbg`, `sceneHeardDbg`, `backgroundOf`, `sceneLightInPlace`, `setSceneLight`, `sceneLevel`, `sceneShadowDbg`, `sceneOptDbg`, `sceneInfo`, `sceneRoomDbg`, `sceneLostDbg`, `sceneStartNote`, `sceneStartLevelDbg`, `sceneHoldDbg`, `sceneGuardDbg`, `sceneLevelDbg`, `sceneHeldDbg`, `sceneProgramsDbg`, `sceneClockDbg`, `sceneBedDbg`, `sceneOpenDbg`
- fn (11): `loadThree`, `sceneOpen`, `sceneFadeOut`, `sceneSwitch`, `sceneClose`, `sceneRest`, `setBackground`, `setSceneLevel`, `sceneSnapDbg`, `sceneShotDbg`, `sceneLoseDbg`

## apps/night/scene/lightskip.js
SPEED-1 step 2 — DARK POINT LIGHTS SKIPPED (the host applies it to every room at its opening; `?speedoff` leaves it out).
- const (2): `SKIP`, `lightSkipDbg`
- fn (2): `skipDarkLights`, `lightSkipInfo`

## apps/night/settabs.js
DESIGN-1 part C: THE SETTINGS IN THREE SHORT TABS — Sound · Picture · Hands (the markup in index.html: #nightSetTabs, the panes [data-pane]).
- const (2): `SET_TABS`, `setTabOf`
- fn (2): `setTab`, `setTabsWire`

## apps/night/shell.js
RUN 7 (C6 + C11, Night plan §5; docs/night/QUALITY.md points 4, 5, 6, 9, 10) — THE NIGHT SHELL (DOM side; the logic is core/nightui.js).
- const (11): `LEAN_PATH`, `MUSIC_KEYS`, `musicModeOf`, `firstGpu`, `REACH`, `nightAudioSessionDbg`, `nightEarlyDbg`, `qualityOf`, `nightClockDbg`, `nightShellDbg`, `nightSleepDbg`
- fn (5): `nightShellWire`, `nightShellFace`, `nightMusicHoldDbg`, `qualitySet`, `nightLabelsDbg`

## apps/night/sound/ambience.js
THE ROOMS' AMBIENCE (RUN 7, C4c; Night's own since CORE-7): drone + wind + distant crickets + one soft echo (NIGHT-8: + the stream), built from a room's NATURE recipe (the forest's: apps/night/room…
- const (4): `NATURE_WORKLET`, `BROOK_SLEEP_S`, `AMB_SWAP`, `LAYERS_WORKLET`
- fn (15): `buildAmbience`, `ambienceSchedule`, `ambienceTune`, `ambienceSet`, `ambienceRoom`, `ambienceBrook`, `ambienceBrookLight`, `ambienceBrookStats`, `ambienceBrookRec`, `ambienceLayers`, `ambienceLayersDensity`, `ambienceLayersRec`, `ambienceLayersFocus`, `ambienceLayersStats`, `ambienceLayersRain`

## apps/night/sound/bed.js
NIGHT-3 stage 4: THE MUSIC BED's SOUND — built once on the first On into the master's input (the sleep fade and the limiter cover it; live sound, never a track — rule #31), from a room's bed recipe B.
- const (1): `BED_POOL`
- fn (8): `buildBed`, `bedVoice`, `bedVoicePark`, `bedFilter`, `bedGround`, `bedGlim`, `bedLevel`, `bedPark`

## apps/night/sound/bed2.js
NIGHT-4: THE MUSIC BED v2's NODE — one AudioWorkletNode («night-bed», apps/night/worklets/bed-worklet.js) into the master's input (the sleep fade and the limiter cover it; live sound, never a track…
- const (3): `BED2_WORKLET`, `BED2_POOLS`, `BED2_DIV`
- fn (4): `buildBed2`, `bed2Post`, `bed2Park`, `bed2Stats`

## apps/night/speed.js
SPEED (the founder, 2026-11-23): every speed change can be undone at once.
- const (3): `speedOff`, `speedOffDbg`, `ONE_HAND_SEARCH`

## apps/night/start.js
NIGHT-11 part 2 — THE START'S OWN WORDS (audit W4, W9).
- const (5): `START_OLD`, `FLOW_OLD`, `startEnv`, `startEnvDbg`, `startDbg`
- fn (4): `inAppShow`, `startWire`, `startFailText`, `startSay`

## apps/night/still.js
DESIGN-1 part D: THE START SCREEN'S STILL, ITS LIGHTS AND THE REVEAL (the law: pure/still.js).
- fn (3): `stillRoomSet`, `stillWire`, `stillDbg`

## apps/night/texts.js
NIGHT-7 — NIGHT'S OWN TEXTS, both languages.
- const (2): `NIGHT_TEXTS`, `NIGHT_LANGS`

## apps/night/tint.js
DESIGN-1 part B: THE ROOM'S TINT ON THE INTERFACE — the current room's record names its `tint` token (its light colour in night.css; the data row «NIGHT room tint» checks dark ink on it and it on t…
- const (1): `tintNow`
- fn (1): `tintApply`

## apps/night/update.js
NIGHT-14 — «A NEW VERSION IS READY».
- const (1): `updateDbg`
- fn (1): `updateWire`

## apps/night/worklets/bed-worklet.js
NIGHT-4: THE MUSIC BED v2 — one AudioWorklet processor «night-bed» holding every voice of the bed and its own reverb (design: docs/night/design/NIGHT-3-rooms/PLAN.md §4b; the law apps/night/pure/be…
- exports: none

## apps/night/worklets/film-worklet.js
SHARE-1 — «night-film-tap»: the heard sound for a clip, read ON THE AUDIO THREAD (the main thread's long tasks — the hands' detection — made a main-thread capture drop whole buffers).
- exports: none

## apps/night/worklets/lab-worklet.js
AUDIO-3 — THE AUDIO LAB's two processors (development edition only; loaded by apps/night/audiolab.js when the founder opens the lab): «night-glitch»: no input, no output (an automatically pulled no…
- exports: none

## apps/night/worklets/nature-worklet.js
NIGHT-8: THE NATURE WORKLET «night-nature» — the stream's murmur (the law and the synthesis: apps/night/pure/brook.js, imported unchanged, so the listening render tools/brook-render.mjs hears exact…
- exports: none

## apps/site/site.js
handsong.app (SITE-1): the language.
- exports: none

## apps/site/space.js
handsong.app — the Space pages (SITE-19): the hero's light follows the pointer as the stand's room answers a hand (a drifting "ghost hand" when nobody moves); a soft note per pitch band, only after…
- exports: none

## apps/site/va.js
SITE-9: the page-view counter's queue (Vercel Web Analytics; register entry «vercel-web-analytics», decision Q14): calls made before /_vercel/insights/script.js loads are queued.
- exports: none

## apps/space/admin.js
SPACE-31 — THE FOUNDER'S KEYS PAGE (admin.html).
- const (2): `ADMIN_PAGE`, `adminDbg`
- fn (1): `adminPostDbg`

## apps/space/audiolab.js
AUDIO-3 — THE AUDIO LAB (development edition only; the founder hunts the rain's dropouts).
- const (4): `LAB_LATENCY`, `labDbg`, `labWavDbg`, `labRecNodeDbg`
- fn (2): `labOpen`, `labWire`

## apps/space/autostart.js
SPACE-22: the stand starts by itself — only when the page is opened with ?autostart (the stand launcher's address) AND this browser lets sound play without a press (the launcher's --autoplay-policy…
- const (3): `autostartDbg`, `NIGHTLY`, `nightlyDbg`
- fn (1): `nightlyDue`

## apps/space/bed.js
NIGHT-3 stage 4: THE MUSIC BED's DOOR AND ITS v1 DRIVER (live) — the state the Music button and the settings set (off / still / drift / glimmer, the volume, the response switch, all remembered by t…
- const (11): `BED_SEED`, `BED_ENGINES`, `bedEngineReady`, `bedTakesDrone`, `bedModeOf`, `bedVolumeOf`, `bedAnswerOf`, `bedEngineOf`, `bedPaletteOf`, `bedLightOf`, `bedDbg`
- fn (11): `bedViewOver`, `bedSetMode`, `bedSetVolume`, `bedSetAnswer`, `bedSetEngine`, `bedSetPalette`, `bedSetLight`, `bedHold`, `bedResume`, `bedTick`, `bedPlan`

## apps/space/bed2.js
NIGHT-4: THE MUSIC BED v2's DRIVER (live and offline).
- const (18): `BED2_AHEAD`, `LOFI_AHEAD`, `bed2LofiEngine`, `lofiAheadDbg`, `bedBrushDbg`, `jazzMoodOf`, `bedJazzDbg`, `bed2LofiSet`, `bed2BuskSet`, `bed2LofiMissed`, `bed2LofiDbg`, `bed2ViewOver`, `bed2Failed`, `bed2SamplerSet`, `bed2Dbg`, `bed2StatsLive`, `bed2NodeDbg`, `bed2ViewDbg`
- fn (6): `bed2Load`, `bed2On`, `bed2Off`, `bed2Volume`, `bed2Tick`, `bed2Plan`
- → ./sound/bed2.js (1): `bed2Stats`

## apps/space/brand.js
SPACE-28 — THE CLIENT'S OWN COLOUR AND WORDS (the operator's panel, Screen page; the founder, 2026-12-09).
- const (11): `BRAND`, `lumOf`, `contrastOf`, `mixHex`, `brandInk`, `brandOnChange`, `brandOf`, `brandShown`, `brandStage`, `brandWords`, `brandDbg`
- fn (4): `brandLift`, `brandSet`, `brandWordsSet`, `brandWire`

## apps/space/calib.js
NIGHT-2 stage 2: the hand's calibration screens over CORE-1's engine (core/handcal.js; design docs/night/design/NIGHT-2-calibration/DESIGN.md).
- const (8): `CAL_KEY`, `CAL_OPEN`, `travelS`, `travelPos`, `fxV`, `fxPos`, `calActive`, `calDbg`
- fn (11): `calWire`, `calOfferIfNew`, `calDueNow`, `calOffered`, `calStep`, `calSideApply`, `calSideSet`, `calResetAll`, `calAbort`, `calSettingsRender`, `calTick`

## apps/space/camera.js
NIGHT-10 — CHOOSING THE CAMERA (Settings → Camera).
- const (3): `CAM_KEY`, `camEnvDbg`, `camDbg`
- fn (3): `camRestore`, `camWire`, `camRender`

## apps/space/cards.js
NIGHT-7 — THE FIRST CARDS: after the calibration offer on a first start (and from Settings → «How to play»), four short cards with simple drawn pictures, written from the real gestures (core/gestur…
- const (7): `cardsEnvNow`, `CARDS_KEY`, `cardsDue`, `cardsDone`, `cardsOpen`, `cardsDbg`, `cardsEnvDbg`
- fn (2): `cardsShow`, `cardsWire`

## apps/space/check.js
SPACE-28 — THE CHECK BEFORE OPENING (the operator's «Now» page; the founder, 2026-12-09).
- const (5): `CHECK`, `checkBusy`, `checkLast`, `checkSoundDoor`, `checkDbg`
- fn (2): `checkJudge`, `checkRun`

## apps/space/clips.js
SPACE-29 — THE PLAYER'S CLIP BY QR (the founder, 2026-12-09: variant B — each play recorded whole; the organiser chooses where the clips live).
- const (7): `CLIPS`, `clipsOnChange`, `clipsSettings`, `clipPage`, `clipsCounts`, `clipsCardDbg`, `clipsDbg`
- fn (7): `clipsBase`, `clipsSet`, `clipsWhyNot`, `clipsDrawQr`, `clipsMode`, `clipsPing`, `clipsWire`

## apps/space/coach.js
NIGHT-11 part 4 — PLAY FIRST, TEACH INSIDE: the DOM side of the one coaching line (the law: pure/coach.js).
- const (4): `coachTextOf`, `coachShown`, `coachDbg`, `coachSpeedDbg`
- fn (6): `coachBegin`, `coachTick`, `coachWire`, `coachSeeAdd`, `coachShowDbg`, `coachResetDbg`

## apps/space/contact.js
STATS-1 — «WRITE TO US» in Settings: the address as selectable text, a copy button and a mail link (a convenience: many players have no mail app set up, so the address itself comes first).
- const (1): `contactDbg`
- fn (1): `contactWire`

## apps/space/control.js
SPACE-33 — THE STAND RUN FROM A PHONE (the founder, 2026-12-11: «the operator does not walk up to the laptop; we prepare the remote control ourselves, and there is internet»).
- const (6): `CONTROL`, `controlOnChange`, `controlSettings`, `controlLink`, `controlCounts`, `controlDbg`
- fn (7): `controlSnapshot`, `controlPull`, `controlWire`, `controlSet`, `controlNewKey`, `controlPostDbg`, `controlStoreDbg`

## apps/space/count.js
SPACE-11 — THE STAND'S COUNTER (its law: pure/count.js).
- const (5): `COUNT_KEY`, `dayOf`, `countToday`, `countPlaying`, `countDbg`
- fn (6): `countBegin`, `countFrame`, `countEnd`, `countSave`, `countClear`, `countWire`

## apps/space/demo.js
SPACE-4 — THE DEMO PLAY, the page's side (the law: pure/demo.js).
- const (6): `demoGhost`, `demoReal`, `demoNow`, `demoEnabled`, `demoPointsDbg`, `demoDbg`
- fn (4): `demoFilter`, `demoTick`, `demoEnable`, `demoStartDbg`

## apps/space/drift.js
SPACE-21 — EVERY DRIFT ON ONE CLOCK.
- const (1): `driftDbg`
- fn (1): `driftPin`

## apps/space/early.js
CORE-20 (audit P1) — MEDIAPIPE'S BINARY EARLY, NEVER AGAINST THE PAGE'S OWN FILES.
- exports: none

## apps/space/edition.js
NIGHT-7b — NIGHT'S EDITION: the build's (core/edition.js: 'release' in a players' build) or, on any page, «?release» in the address — so the players' settings can be checked on Live Server without …
- const (2): `NIGHT_EDITION`, `devItems`

## apps/space/eq.js
SPACE-23 — THE ROOM'S SOUND.
- const (4): `EQ`, `eqNow`, `eqPresetOf`, `eqPresets`
- fn (6): `eqStored`, `eqApply`, `eqSet`, `eqRender`, `eqWire`, `eqDbg`

## apps/space/film.js
SHARE-1 — FILMING A CLIP WHILE PLAYING (way A, the founder 2026-11-26: start and stop by the person, the screen's shape, 60 s at most, the mark on the whole clip; docs/night/SHARE-PLAN.md).
- const (4): `FILM`, `FILM_Q`, `filmWayDbg`, `filmState`
- fn (6): `filmSupport`, `filmStart`, `filmStop`, `filmCanShare`, `filmShare`, `filmSave`

## apps/space/filmbars.js
SHARE-2 — THE BARS IN A CLIP: the depth bar and the three effects bars are page markup (shell.js sets them), so a clip filmed from the canvases would not show what the hands change.
- fn (1): `filmBars`

## apps/space/filmlab.js
SHARE-1 — THE CLIP TEST (development edition only; the founder checks way A before the players' record button is built).
- const (1): `filmLabDbg`
- fn (2): `filmLabOpen`, `filmLabWire`

## apps/space/filmui.js
SHARE-3 — THE PLAYERS' CLIP BUTTON (the founder's choices: docs/night/SHARE-PLAN.md «The players' interface», «The look: Counter inside»).
- const (6): `CLIP`, `filmBusy`, `filmCardOpen`, `filmUiDbg`, `filmUiTapDbg`, `filmUiBlobDbg`
- fn (4): `filmTip`, `filmUiTick`, `filmUiWire`, `filmUiSetDbg`

## apps/space/forestlabel.js
FOREST-2 (the founder: «so I can see what is drawn»): a small label in the corner, ONLY when the address carries a forest switch (?forest=…) — «level: Detailed · forest: roots», the level the room …
- fn (1): `forestLabelWire`

## apps/space/fullscreen.js
NIGHT-7c — FULL SCREEN on computers and Android (Chrome, Edge, Firefox; iPadOS Safari through its prefixed door).
- const (10): `fsApi`, `fsOn`, `fsStandalone`, `FS_RETRIES`, `fsStarted`, `fsOnChange`, `fsAsking`, `fsCanToggle`, `fsDbg`, `fsAskAlwaysDbg`
- fn (3): `fsBegin`, `fsCamera`, `fsToggle`

## apps/space/guard.js
NIGHT-11 part 2 (audit P2, W5) — AN HONEST START, before any module runs.
- exports: none

## apps/space/handorder.js
SPACE-15 — WHICH HAND PLAYS, the page's side (the law: pure/handorder.js).
- const (3): `handSides`, `nearNow`, `handOrderDbg`
- fn (2): `handOrder`, `handOrderReset`

## apps/space/health.js
SPACE-26 — WHAT THE OPERATOR SHOULD KNOW, NEVER ON THE PLAYERS' SCREEN (the founder, 2026-12-09).
- const (2): `healthDbg`, `healthClearDbg`
- fn (4): `healthItems`, `healthRender`, `onHealth`, `healthWire`

## apps/space/icons.js
NIGHT-7c — NIGHT'S OWN DRAWN ICONS (our own work, rule #32), added to the shared table through core's door (CORE-15) before the page's markup is filled (main.js imports this right after the texts).
- const (1): `NIGHT_ICONS`

## apps/space/lang/de.js
LANG-1 — Night's texts in German (informal «du»).
- default (1): `default`

## apps/space/lang/es.js
LANG-1 — Night's texts in Spanish (informal «tú»).
- default (1): `default`

## apps/space/lang/fr.js
LANG-1 — Night's texts in French («vous»).
- default (1): `default`

## apps/space/lang/it.js
LANG-1 — Night's texts in Italian (informal «tu»).
- default (1): `default`

## apps/space/lang/ka.js
LANG-1 — Night's texts in Georgian (the polite plural, თქვენ).
- default (1): `default`

## apps/space/lang/pt.js
LANG-1 — Night's texts in Portuguese («você», neutral wording close to Brazil's).
- default (1): `default`

## apps/space/learn.js
NIGHT-17 stage 3 — THE IN-PLAY LESSON (Light's LIGHT-30/31/32 lesson, Night's own copy: apps never import each other).
- const (7): `learnWant`, `learnDue`, `learnOn`, `learnMenu`, `learnStand`, `learnDbg`, `learnAutoDbg`
- fn (4): `learnBegin`, `learnEnd`, `learnFrame`, `learnWire`

## apps/space/learnhand.js
NIGHT-17 (a copy of Light's LIGHT-30 file: apps never import each other; + a soft glow) — THE SHOWING HAND of the in-play lesson (learn.js): a soft light silhouette that shows a movement once.
- const (1): `ease`
- fn (3): `ghostPoints`, `drawGhost`, `spark`

## apps/space/learnlaw.js
NIGHT-17 (a copy of Light's LIGHT-30/31 law; part 2's «reverb» is Night's «depth») — THE IN-PLAY LESSON'S LAW (pure, no DOM): steps the person does with their own hands while Night plays as always.
- const (3): `LEARN`, `learnNew`, `standPlan`
- fn (1): `learnStep`

## apps/space/licence.js
SPACE-31 — THE STAND OPENS WITH A KEY.
- const (5): `LICENCE`, `licReady`, `licOk`, `licDbg`, `licTickDbg`
- fn (8): `licMode`, `licInfo`, `licRelease`, `licForget`, `licWire`, `licPostDbg`, `licRecheckDbg`, `licStoreDbg`

## apps/space/lifecycle.js
NIGHT-11 part 1 — WHEN THE PHONE LOOKS AWAY (audit W1, W2, W3).
- const (4): `lifeSoundOn`, `lifeDbg`, `lifeLockDropDbg`, `lifeOldDbg`
- fn (2): `lifeStart`, `lifeHold`

## apps/space/logo.js
SPACE-10 — THE CLIENT'S LOGO: a picture the operator chooses on this device (the operator's panel), shown in the top-right corner — large on the waiting screen, smaller while someone plays.
- const (2): `LOGO`, `logoOf`
- fn (3): `logoApply`, `logoFromFile`, `logoClear`

## apps/space/main.js
SPLIT-2: the Night app's entry: its shell, its rooms, its profile (NIGHT-7b: the ghost light is gone — the first cards replace it).
- const (2): `START_ROOM_MS`, `startRoomDbg`

## apps/space/mark.js
SPACE-18 — SPACE'S OWN MARK (our own drawing, rule #32): an open ring — the circle a guest steps into — with the brand's dot in its gap, then «space» and a small «hand·song».
- exports: none

## apps/space/notice.js
NIGHT-11 — ONE NOTICE LINE for what needs a tap now: the sound stopped by the browser, the camera that stopped, a new version.
- const (4): `NOTICE_PRI`, `noticeOf`, `noticeList`, `noticeDbg`
- fn (5): `noticeShow`, `noticeHide`, `noticeRun`, `onNotice`, `noticeWire`

## apps/space/ops.js
SPACE-9 — THE OPERATOR'S PANEL.
- const (11): `OPS_TABS`, `OPS`, `opsFlag`, `opsFlagSet`, `OPS_PLAYERS_KEY`, `opsPlayers`, `opsPlayersSet`, `opsOpen`, `opsRefresh`, `opsOnClose`, `opsDbg`
- fn (5): `opsShow`, `opsTab`, `opsSpan`, `opsState`, `opsWire`

## apps/space/persist.js
NIGHT-15: ASK ONCE TO KEEP NIGHT'S FILES (pure/persist.js decides).
- const (1): `persistDbg`
- fn (3): `persistAsk`, `persistSoon`, `persistInfo`

## apps/space/phone.js
SPACE-33 — A STAND RUN FROM A PHONE (phone.html; the founder, 2026-12-11: «the operator does not walk up to the laptop»).
- const (2): `PHONE`, `phoneDbg`
- fn (1): `phonePostDbg`

## apps/space/pin.js
SPACE-28 — A PIN FOR THE OPERATOR'S PANEL (optional; the founder, 2026-12-09).
- const (5): `PIN`, `pinValid`, `pinOn`, `pinDbg`, `pinUnlockDbg`
- fn (4): `pinSet`, `pinClose`, `pinAsk`, `pinWire`

## apps/space/prep.js
SPACE-32 — THE STAND OPENS AT ITS QUALITY (the founder: «it must open at high at once; a loading bar, so a person sees it is getting ready»).
- const (4): `PREP`, `prepReady`, `prepOk`, `prepDbg`
- fn (5): `prepOffline`, `prepWire`, `prepFilesDbg`, `prepForceDbg`, `prepRestartDbg`

## apps/space/pure/ambience.js
THE AMBIENCE'S SEEDED LAWS (RUN 7, C4c; docs/night/QUALITY.md points 1, 5, 8; Night's own since CORE-7): pure (rule #36), node-tested (data row «NIGHT cricket schedule (app)»).
- const (1): `NATURE_CRICKETS`
- fn (3): `windNoise`, `cricketStream`, `chirpShape`

## apps/space/pure/bed.js
NIGHT-3 stage 4: THE MUSIC BED's LAW — what plays and when, as numbers (pure, rule #36; data row «NIGHT music bed law (app)»).
- const (5): `BED_OFF`, `BED_ANSWER`, `bedNext`, `padRange`, `chordPcs`
- fn (5): `voiceLead`, `rootWeights`, `bedInit`, `bedSoon`, `bedStep`

## apps/space/pure/bed2.js
NIGHT-4: THE MUSIC BED v2's LAW — what plays and when, as numbers (pure, rule #36; data row «NIGHT music bed v2 law (app)»).
- const (4): `BED2_SEED`, `bed2Reg`, `BED2_WORK`, `BED2_TABLE`
- fn (9): `bed2Fold`, `bed2Density`, `bed2Init`, `bed2Soon`, `bed2LoopReg`, `bed2Voice`, `bed2Step`, `bed2Work`, `bed2Tables`

## apps/space/pure/bedjazz.js
RAIN-4: THE JAZZ BED's LAW — late-night jazz in the rain, as numbers (pure, rule #36; data row «RAIN jazz bed (app)»).
- const (4): `JAZZ_SEED`, `JAZZ_N`, `JAZZ_REG`, `jazzDegrees`
- fn (4): `jazzVoicing`, `jazzBassStep`, `jazzInit`, `jazzStep`

## apps/space/pure/bedscore.js
RAIN-4b: A COMPOSED PIECE PLAYED FROM ITS SCORE (pure, rule #36; data row «RAIN jazz bed (app)»).
- const (4): `SCORE_FORMAT`, `scoreBars`, `scoreChords`, `scoreSeconds`
- fn (3): `scoreCheck`, `scoreInit`, `scoreStep`

## apps/space/pure/brook.js
NIGHT-8: THE STREAM'S MURMUR — the law and the synthesis, pure (rule #36; data row «NIGHT stream sound (app)»), run unchanged by the nature worklet (apps/night/worklets/nature-worklet.js) and by th…
- const (2): `BROOK`, `brookStats`
- fn (4): `checkBrookVoices`, `brookNew`, `brookRender`, `brookOut`

## apps/space/pure/brookrec.js
NIGHT-8b: THE STREAM FROM A RECORDING — the law, pure (rule #36; data row «NIGHT stream recording (app)»), run unchanged by the nature worklet (apps/night/worklets/nature-worklet.js) and by the lis…
- const (3): `BROOK_REC`, `recMinLen`, `recStats`
- fn (2): `recNew`, `recOut`

## apps/space/pure/camera.js
NIGHT-10 — THE CAMERAS AS THE PERSON READS THEM (pure, rule #36; data row «NIGHT camera names (app)»).
- const (2): `cleanCamName`, `camMobile`
- fn (1): `cameraNames`

## apps/space/pure/coach.js
NIGHT-11 part 4 — PLAY FIRST, TEACH INSIDE (REVIEW-1 wow-gap §1).
- const (4): `COACH`, `COACH_IDS`, `COACH_KEY`, `coachNew`
- fn (3): `coachSeen`, `coachStep`, `coachOrderOk`

## apps/space/pure/control.js
SPACE-33 — THE STAND RUN FROM A PHONE: the laws shared by the stand (apps/space/control.js), the phone page (apps/space/phone.js) and the server (api/control.mjs keeps a copy of them; tools/space-c…
- const (8): `CTL`, `CTL_PICKS`, `CTL_FLAGS`, `CTL_ACTS`, `CTL_MODES`, `ctlPublic`, `ctlSteady`, `ctlDue`
- fn (3): `ctlCmd`, `ctlSnap`, `ctlPush`

## apps/space/pure/count.js
SPACE-11 — THE STAND'S COUNTS (pure; the data row «SPACE counter (app)»).
- const (2): `COUNT`, `countNew`
- fn (5): `countAdd`, `countTrim`, `countParse`, `countDay`, `countCsv`

## apps/space/pure/cycle.js
RUN 9 — THE NIGHT over the forest, as numbers.
- const (7): `NIGHT`, `CLOUD_PASSES`, `sleepProgress`, `MOOD_TC`, `RARE`, `EMBLEM_AT`, `emblemPoints`
- fn (4): `nightAt`, `nightDeep`, `rareInit`, `rareStep`

## apps/space/pure/demo.js
SPACE-4 — THE DEMO PLAY (pure; the data row «SPACE demo play (app)»): while nobody is there, a short phrase played by a drawn hand, through the same path as a camera's hand (apps/space/demo.js puts…
- const (5): `DEMO`, `DEMO_PLAY_MS`, `DEMO_MS`, `demoDue`, `MOTION`
- fn (2): `demoPose`, `demoHand`

## apps/space/pure/fsicons.js
NIGHT-8b — THE FULL-SCREEN SIGN, pure data (apps/night/icons.js draws it filled): the plain standard sign, four separate corner brackets with square corners (thin round-joined strokes read as a pin…
- const (2): `FS_ENTER`, `FS_EXIT`

## apps/space/pure/handlight.js
NIGHT-13 — THE HAND'S LIGHT: WHERE IT SITS AND HOW BRIGHT (pure, rule #36; data row «NIGHT hand light anchor (app)»).
- const (4): `HANDLIGHT`, `handLightK`, `HANDLIGHT_GLOW_OLD`, `handLightNew`
- fn (3): `handLightGlow`, `handLightRatios`, `handLightStep`

## apps/space/pure/handorder.js
SPACE-15 — WHICH HAND PLAYS, AND HOW NEAR (pure; the data row «SPACE hand order (app)»).
- const (7): `ORDER`, `orderNew`, `orderLead`, `orderReset`, `NEAR`, `nearNew`, `nearReset`
- fn (3): `orderStep`, `orderSides`, `nearStep`

## apps/space/pure/heard.js
NIGHT-6 slice 1 — WHEN A SOUND IS HEARD, on the page's clock.
- const (1): `heardMs`

## apps/space/pure/homehint.js
NIGHT-7c — WHO GETS THE «ADD TO HOME SCREEN» CARD (pure: the data row and the cards row feed it made-up devices).
- fn (1): `homeHintFor`

## apps/space/pure/inapp.js
NIGHT-11 part 2 — LINKS OPENED INSIDE A MESSENGER (audit W4).
- const (3): `IN_APPS`, `QUICK_DENY_MS`, `quickDeny`
- fn (1): `inAppOf`

## apps/space/pure/layers.js
RAIN-3: A ROOM's LAYERED RECORDINGS — near and far, crossfaded by the focus — and its EVENT SOUNDS on a seeded schedule (pure, rule #36; data row «RAIN nature (app)»), run unchanged by the nature w…
- const (3): `LAYERS`, `layerMinLen`, `layersStats`
- fn (11): `layersEvents`, `layersNew`, `layersRec`, `layersPasses`, `layersTrams`, `layersDensity`, `layersFocus`, `layersRain`, `layersSkip`, `layersOn`, `layersOut`

## apps/space/pure/licence.js
SPACE-31 — THE STAND'S LICENCE, its laws (pure: no DOM, no network, no crypto; shared by the stand and api/licence.mjs).
- const (6): `LIC`, `LIC_KINDS`, `keyOk`, `kindOf`, `payloadText`, `ticketStale`
- fn (8): `keyNorm`, `keyMake`, `osOf`, `b64uOf`, `bytesOfB64u`, `ticketPayload`, `ticketSplit`, `ticketJudge`

## apps/space/pure/lickey.js
SPACE-31: the PUBLIC half of the key that signs the stands' tickets (its private half lives only in Vercel, env SPACE_TICKET_KEY).
- const (1): `LIC_PUB`

## apps/space/pure/lofi.js
RAIN-4c / RAIN-4d: THE ROOM'S MUSIC AS LO-FI (pure, rule #36; data row «RAIN lo-fi bed (app)»).
- const (8): `LOFI_FORMAT`, `LOFI_DRUMS`, `LOFI_LAYERS`, `LOFI_LEVELS`, `LOFI_REG`, `LOFI_GEN`, `lofiBarSec`, `lofiChords`
- fn (12): `lofiCheck`, `lofiVoice`, `lofiComp`, `passStep`, `lofiSafe`, `lofiInit`, `lofiBarAt`, `lofiGain`, `lofiLevel`, `lofiStop`, `lofiFadeIn`, `lofiStep`

## apps/space/pure/mp4.js
SHARE-1 — THE MP4 WRITER (ISO/IEC 14496-12 base media file format + 14496-15 for H.264 and 14496-3/-14 for AAC; written from the standards, our own code — rule #32).
- fn (2): `mp4Write`, `mp4Read`

## apps/space/pure/passes.js
RAIN-1: PASSING VEHICLES — one law for the picture and the sound (pure, rule #36; data row «RAIN car passes (app)»).
- const (1): `passBook`
- fn (8): `passBookSet`, `passBookAt`, `passTraffic`, `passTramEvents`, `passEvents`, `stopVisit`, `stopAt`, `stopSounds`

## apps/space/pure/persist.js
NIGHT-15: KEEP NIGHT'S FILES — whether to ask the browser for persistent storage (navigator.storage.persist), so a browser short of space does not drop the precache.
- const (2): `PERSIST_KEY`, `promptsFor`
- fn (2): `persistPlan`, `persistLine`

## apps/space/pure/pixels.js
NIGHT-11 part 5 — THE SCENE'S PIXEL BUDGET (audit P4).
- const (6): `PIX_LEVELS`, `PIX_STEP`, `GUARD`, `ratioOld`, `bufferOf`, `guardNew`
- fn (3): `sceneRatio`, `stepsOf`, `guardNext`

## apps/space/pure/player.js
SPACE-3 — ONE PLAYER (pure; the data row «SPACE one player (app)»): of the hands the camera found, keep those of the person in front — a hand at least `ratio` of the largest one's size (the player'…
- const (2): `PLAYER`, `handSizeOf`
- fn (2): `playerKeep`, `playerFilter`

## apps/space/pure/qr.js
SPACE-29 — A QR CODE, OUR OWN (written from the published standard, ISO/IEC 18004: byte mode, error correction level M, versions 1–10 — up to 213 bytes, enough for a clip's address).
- const (3): `QR`, `qrFormatBits`, `qrVersionBits`
- fn (5): `rsEcc`, `qrVersionFor`, `qrCodewords`, `qrPenalty`, `qrMatrix`

## apps/space/pure/quality.js
NIGHT-16 — THE QUALITY CHOICE: one control, heaviest to lightest.
- const (4): `QUALITIES`, `qualityFrom`, `qualityState`, `firstQualityOf`
- fn (1): `weakGpu`

## apps/space/pure/room.js
NIGHT-3: THE ROOM RECORD's shape and validator (pure, rule #36; data row «NIGHT room records» with controls).
- const (11): `ROOM_FORMAT`, `STILL_LIFE`, `ROOM_IDS`, `ROOM_LEVELS`, `ROOM_ACOUSTICS`, `TINT_INK`, `contrastOf`, `roomLook`, `roomModes`, `roomFov`, `ROOM_DAMAGES`
- fn (1): `checkRoom`

## apps/space/pure/shuffle.js
SPACE-19 — A SHUFFLED CIRCLE: the choices in a random order, each once, then a new order; never the one playing now, so the same choice never comes twice in a row.
- fn (1): `bagNext`

## apps/space/pure/stand.js
SPACE-2 — THE STAND'S LAW (pure; the data row «SPACE stand loop (app)»): waiting ↔ play by the hands in view, with its own clock (dt).
- const (3): `STAND`, `standRest`, `standNew`
- fn (1): `standStep`

## apps/space/pure/startdrops.js
RAIN-R1 — THE RAIN'S START SCREEN IS ALIVE: a few drops slide down the glass over the start still (the forest has its fireflies).
- const (1): `START_DROPS`
- fn (2): `startDrops`, `startDropAt`

## apps/space/pure/still.js
DESIGN-1 part D: THE START SCREEN'S STILL AND THE REVEAL — the law (pure, rule #36; data row «NIGHT start still (app)»).
- const (9): `STILL`, `STILL_PHASES`, `stillEase`, `stillDot`, `stillFile`, `stillTan`, `stillWidest`, `stillVeilMax`, `DOT`
- fn (7): `stillPhase`, `stillLook`, `stillFit`, `stillVeil`, `dotFlare`, `dotGate`, `dotFlight`

## apps/space/remote.js
SPACE-30 — THE STAND LOOKED AFTER FROM AFAR (the founder, 2026-12-09).
- const (7): `REMOTE`, `remoteOnChange`, `remoteSettings`, `remotePage`, `remoteCounts`, `remoteDbg`, `remotePosterDbg`
- fn (6): `remoteSnapshot`, `remoteSend`, `remoteSet`, `remoteNewCode`, `remoteStart`, `remoteId`

## apps/space/roomdoors.js
RAIN-4: A ROOM'S OWN MUSIC — the shell's doors (core/legacy-ui/ui.js shellDoors) seen through the current room.
- const (1): `roomDoorsDbg`
- fn (4): `roomTimbresInstall`, `roomDoors`, `roomMusicApply`, `roomMusicNote`

## apps/space/rooms/forest/forest-answers.js
NIGHT-6 slice 1 — THE FOREST ANSWERS (parts of the night forest room; forest.js builds them; the numbers are ./pure/answers.js): - DEW: points on the low leaves in view, one draw; each twinkles on …
- fn (1): `buildAnswers`

## apps/space/rooms/forest/forest-canopy.js
NIGHT-6 slice 7 — THE CANOPY AND THE MOON'S WINDOW (a part of the night forest room; forest.js builds it; the numbers are ./pure/canopy.js): - CROWNS on the trees and the UNDERSTOREY (young trees, …
- fn (2): `buildCanopy`, `patchDapple`

## apps/space/rooms/forest/forest-cull.js
FOREST-2e — THE CULL (FOREST-2f: the default; ?forest=nocull without it): objects the player NEVER sees from the fixed view — on every screen shape, through the camera's breathing and its widest le…
- fn (2): `cullTargets`, `cullApply`

## apps/space/rooms/forest/forest-detail.js
RUN 9 (slice 3) — THE FOREST'S DETAIL.
- const (1): `DETAIL`
- fn (1): `buildDetail`

## apps/space/rooms/forest/forest-floor.js
NIGHT-6 slice 3 — THE FOREST FLOOR (parts of the night forest room; forest.js builds them; the places are ./pure/floor.js): the herb layer — wood sorrel, broad-leaved herbs, bilberry, wood anemones…
- fn (2): `plantMaterial`, `buildFloor`

## apps/space/rooms/forest/forest-ground.js
NIGHT-8 — THE BARE GROUND'S LARGE SCALE (a part of the night forest room; forest.js applies it to the ground's material, after the ground waves and the wet banks).
- const (1): `GROUND_GRADE`
- fn (2): `patchGroundMacro`, `patchGroundNight`

## apps/space/rooms/forest/forest-gust.js
NIGHT-6 slice 6 — THE EFFECTS HAND MOVES THE FOREST (a part of the night forest room; forest.js builds it; the numbers are ./pure/gust.js).
- fn (1): `buildGust`

## apps/space/rooms/forest/forest-hidden.js
NIGHT-6 slice 9 — HIDDEN THINGS THE LIGHT FINDS (a part of the night forest room; forest.js builds it; the numbers are ./pure/hidden.js).
- fn (2): `foxUniforms`, `buildHidden`

## apps/space/rooms/forest/forest-life.js
RUN 9 (slice 2) — THE FOREST ANSWERS THE PLAYING, softly (never busy).
- const (1): `WATER_GL`
- fn (5): `patchGroundWaves`, `patchSway`, `patchWetGround`, `patchSoftEdges`, `buildLife`

## apps/space/rooms/forest/forest-light.js
SPEED-1 step 5 — THE LIGHT QUALITY'S FOREST (the founder chose all three after looking live, 2026-11-24).
- const (1): `THIN_MIN`
- fn (1): `buildLightParts`

## apps/space/rooms/forest/forest-memo.js
SPEED-1 step 6 — THE FOREST'S PLACES REMEMBERED FOR THE SESSION.
- const (5): `PLACES_FORMAT`, `PLACES_ONCE`, `PLACES_SKIP`, `WORLDS_KEPT`, `forestMemoDbg`
- fn (4): `placesKey`, `memoSeed`, `memoExport`, `placeMemo`

## apps/space/rooms/forest/forest-mirror.js
NIGHT-9 — THE WATER'S MIRROR (a part of the night forest room; forest.js builds it after the paint pass).
- const (2): `MIRROR_LAYER`, `MIRROR_LOOK`
- fn (1): `buildMirror`

## apps/space/rooms/forest/forest-natural.js
FOREST-2 — THE FOREST'S OBJECTS MADE NATURAL (parts of the night forest room, only with the address word ?forest=new; forest.js NEW).
- const (8): `NATURAL_TEX`, `NATURAL_NEED`, `naturalFilesDbg`, `NAT_UNI`, `NAT_HEAD`, `NAT_PRE`, `NAT_SPOTS`, `NAT_NORMAL`
- fn (8): `naturalAssets`, `naturalHas`, `naturalTextures`, `cushionGeo2`, `cushionRock`, `natStump`, `natSnag`, `natRock`

## apps/space/rooms/forest/forest-paint.js
NIGHT-6 slice 8 — THE PAINTED DISTANCE AND THE FILM (the night forest room's picture pass; forest.js builds it; the numbers are ./pure/paint.js).
- fn (1): `buildPaint`

## apps/space/rooms/forest/forest-rare.js
RUN 9 (slice 4) — THE FOREST'S RARE EVENTS (every few minutes, never the same kind twice in a row; the schedule is apps/night/pure/cycle.js rareStep, seeded): a FALLING STAR streaks across the sky …
- const (1): `RARE_LOOK`
- fn (1): `buildRare`

## apps/space/rooms/forest/forest-stream.js
NIGHT-6 slice 4 — THE STREAM'S SURROUNDINGS (parts of the night forest room; forest.js builds them; the water's own shader is in forest-life.js; the numbers are ./pure/stream.js): - WET MOSSY ROCKS…
- fn (1): `buildStream`

## apps/space/rooms/forest/forest-wood.js
NIGHT-6 slice 5 — MOSS, ROOTS AND FALLEN WOOD (parts of the night forest room; forest.js builds them; the places are ./pure/wood.js): - THE WOOD: roots of the near trees, a log on the bank, a log a…
- const (3): `gnd7Src`, `lookSrc`, `patchBark`
- fn (6): `woodUniforms`, `barkAttrs`, `trunkGeo`, `limbGeo`, `buildWood`, `patchShade`

## apps/space/rooms/forest/forest.js
VIS1c (RUN 6, Night plan §3) — THE NIGHT FOREST ROOM's picture: a scene module built with three.js r128 (vendored, loaded by the scene host apps/night/scene/host.js).
- const (15): `FOREST_LEVELS`, `FOREST_BOUNDS`, `GROUND_ALBEDO`, `FOREST_TEX`, `forestGroundDbg`, `FOREST_PARTS`, `FOREST_DEFAULT`, `forestNewDbg`, `forestNewAssets`, `forestCullDbg`, `forestCullListDbg`, `forestApartDbg`, `NIGHT_PRECACHE_PREFIX`, `forestAssetsDbg`, `SPEED_BEFORE`
- fn (3): `forestAssets`, `forestHas`, `buildForest`
- → ./pure/layout.js (1): `FOREST_SEED`

## apps/space/rooms/forest/pure/answers.js
NIGHT-6 slice 1 — THE FOREST ANSWERS, as numbers.
- const (3): `ANSWERS`, `dewLight`, `webLight`
- fn (5): `dewPlaces`, `webPlaces`, `noteRingAmp`, `swellAt`, `bedClusters`

## apps/space/rooms/forest/pure/canopy.js
NIGHT-6 slice 7 — THE CANOPY AND THE MOON'S WINDOW, as numbers.
- const (3): `CANOPY`, `CROWN_ATLAS`, `MOON_VIEW`
- fn (5): `crownCellUv`, `viewAngles`, `inGap`, `youngLeaf`, `canopyPlaces`

## apps/space/rooms/forest/pure/cull.js
FOREST-2e — THE CULL LIST, GENERATED by tools/forest-cull.mjs (never by hand): per level, per static instanced mesh, the instances no view ever shows (../forest-cull.js applies it behind ?forest=cu…
- const (1): `FOREST_CULL`

## apps/space/rooms/forest/pure/fireflies.js
VIS1c (RUN 6, Night plan §3.1) — the night forest's WILD FIREFLIES and its ground, as numbers.
- const (4): `FOREST_FLIES`, `holdK`, `RELIEF`, `FOREST_DEPTH`
- fn (6): `rateK`, `forestGround`, `fliesInit`, `fliesStep`, `fliesDart`, `depthDistance`

## apps/space/rooms/forest/pure/floor.js
NIGHT-6 slice 3 — THE FOREST FLOOR, as numbers.
- const (7): `FLOOR_ATLAS`, `HERBS`, `FLOOR`, `fbm`, `moistAt`, `lightAt`, `SIZE`
- fn (2): `cellUv`, `floorPlaces`

## apps/space/rooms/forest/pure/forestlife.js
RUN 9 — THE FOREST'S LIFE, as numbers.
- const (7): `STREAM`, `STREAM_LINE`, `CARVE`, `LIFE`, `pulseOf`, `RINGS`, `ringsNew`
- fn (6): `streamAt`, `streamNear`, `bankGround`, `lifePlaces`, `ringAdd`, `ringsAge`

## apps/space/rooms/forest/pure/ground.js
NIGHT-8 — THE BARE GROUND'S LARGE SCALE and its SMALL THINGS, as numbers.
- const (2): `MACRO`, `LITTER`
- fn (2): `macroAt`, `litterPlaces`

## apps/space/rooms/forest/pure/gust.js
NIGHT-6 slice 6 — THE EFFECTS HAND MOVES THE FOREST, as numbers.
- const (2): `GUST`, `gustNew`
- fn (5): `gustStep`, `gustBend`, `leafSpawn`, `leafAt`, `wakeOf`

## apps/space/rooms/forest/pure/hidden.js
NIGHT-6 slice 9 — HIDDEN THINGS THE LIGHT FINDS, as numbers.
- const (3): `FOX`, `FLOWERS`, `foxTrail`
- fn (4): `foxTrailStep`, `foxAt`, `flowerPlaces`, `flowerStep`

## apps/space/rooms/forest/pure/layout.js
NIGHT-6 slice 5 — TODAY'S FOREST'S PLACES, as numbers (pure, rule #36), for whoever needs them outside the room: the bake tool paints the contact shadows under the trunks and rocks (tools/forest-ba…
- const (3): `FOREST_SEED`, `PAINT_DRAWS`, `ROCKS_TODAY`
- fn (2): `forestTrunks`, `forestTrunkYaws`

## apps/space/rooms/forest/pure/natural.js
FOREST-2 — THE FOREST'S OBJECTS MADE NATURAL, as numbers (pure, rule #36; data row «FOREST natural (app)», browser row «FOREST plants clear of solids»).
- const (8): `NATURAL`, `GROWERS`, `flareLobes`, `ROOT_RINGS`, `stumpShape`, `stumpRadius`, `EYE_Y`, `fernSpot`
- fn (20): `rootGround`, `rootsOrganic`, `rootTopAt`, `solidsOf`, `solidHit`, `clearSpot`, `rootHit`, `stumpHit`, `shroomsFree`, `growersOn`, `sightBlock`, `keepSize`, `solids3Of`, `inSolid3`, `withCones`, `frondPoints`, `fineFrondPoints`, `herbPoints`, `cardSpot`, `spraysClear`

## apps/space/rooms/forest/pure/paint.js
NIGHT-6 slice 8 — THE PAINTED DISTANCE AND THE FILM, as numbers.
- const (3): `PAINT`, `strokeR`, `breathAt`
- fn (2): `strokeTaps`, `vignetteAt`

## apps/space/rooms/forest/pure/relief.js
NIGHT-9 — THE GROUND'S ROOT BULGES AND OCCLUSION, as numbers (pure, rule #36; data row «FOREST relief (app)»).
- const (2): `ROOTS`, `AO`
- fn (2): `groundRoots`, `groundOcclusion`

## apps/space/rooms/forest/pure/room.js
NIGHT-3: THE FOREST ROOM'S RECORD — what the room is, as data (pure, rule #36; checked by apps/night/pure/room.js, data row «NIGHT room records»).
- const (1): `FOREST_ROOM`

## apps/space/rooms/forest/pure/sil.js
NIGHT-13: THE FOREGROUND SILHOUETTES — dark fronds and a branch held in the corners of the view (pure, rule #36).
- const (2): `SIL_TALL`, `FOREST_SIL`
- fn (1): `silScreen`

## apps/space/rooms/forest/pure/spacing.js
FOREST-2e — PLANTS APART (the founder: a young spruce and a big fern grew from almost the same spot, their textures merged).
- const (3): `SPACING`, `spruceBase`, `LEFT_PAIR`
- fn (5): `spruceReach`, `inSpruce`, `sprucesMerge`, `fernInSpruces`, `mergedPairs`

## apps/space/rooms/forest/pure/spruce.js
FOREST-2b «spruce» — FOREST-1's YOUNG SPRUCES, brought back (the founder liked them on captures but never saw them in the app: the level bug).
- const (4): `SPRUCES`, `FOLIAGE_ATLAS`, `LOWER`, `SPRUCE`
- fn (7): `foliageCellUv`, `viewAt`, `inMiddle`, `cardBasis`, `youngSpruces`, `sprucesAt`, `spruceBlocks`

## apps/space/rooms/forest/pure/stream.js
NIGHT-6 slice 4 — THE STREAM'S LIFE, as numbers.
- const (3): `STREAM_LIFE`, `streamLength`, `STREAM_SOUND`
- fn (7): `outOfWater`, `streamRocks`, `streamPebbles`, `floatersInit`, `floatAt`, `mistStrips`, `streamVoices`

## apps/space/rooms/forest/pure/trunkbase.js
FOREST-2c «roots» — A TRUNK AND ITS ROOTS AS ONE SURFACE (pure, rule #36).
- const (1): `TRUNK_BASE`
- fn (4): `seenTrunks`, `inv4`, `trunkLocal`, `trunkBase`

## apps/space/rooms/forest/pure/water.js
NIGHT-9 — THE STREAM'S FLOW, as numbers (pure, rule #36; data row «FOREST water flow (app)»).
- const (1): `WATER_FLOW`
- fn (2): `waterWidth`, `waterSpeed`

## apps/space/rooms/forest/pure/wood.js
NIGHT-6 slice 5 — MOSS, ROOTS AND FALLEN WOOD, as numbers.
- const (6): `WOOD`, `trunkRadius`, `trunkOuter`, `barkUvGap`, `barkMossUnit`, `blobDark`
- fn (8): `flareAt`, `barkMoss`, `barkUv`, `woodPieces`, `nearTrees`, `twigShape`, `woodPlaces`, `shadeBlobs`

## apps/space/rooms/forest/standin.js
NIGHT-3: the forest's 2D STAND-IN — the «low» level and the fallback without WebGL (or after a lost context): the night's two colours and a soft glow at each hand (the playing hand lime, the effect…
- fn (1): `standInForest`

## apps/space/rooms/index.js
NIGHT-3: THE ROOMS — the order a player meets them (ids, rule #37) and each room's parts: its record (data), its 2D stand-in, and its scene code, loaded only when the room is first opened.
- const (5): `ROOMS`, `roomsAll`, `roomById`, `roomAdd`, `roomRemove`

## apps/space/rooms/rain/ep-worklet.js
AUDIO-4 — THE BED'S ELECTRIC PIANO IN ONE NODE («rain-ep»; loaded by rooms/rain/lofi.js).
- exports: none

## apps/space/rooms/rain/heard.js
NIGHT-15: THE RAIN ROOM HEARD WITHOUT ITS PICTURE (Dark, Camera, the 2D stand-in, an opening).
- const (1): `RAIN_FOCUS`
- fn (1): `rainHeard`

## apps/space/rooms/rain/install.js
RAIN-R1: THE RAIN ROOM, A REAL ROOM (the founder: the free part is the forest AND the rain).
- const (1): `RAIN`
- fn (1): `rainSetup`

## apps/space/rooms/rain/lofi.js
RAIN-4c / RAIN-4d: THE LO-FI BED'S SOUND (the rain room's; the player is apps/night/pure/lofi.js, the driver apps/night/bed2.js).
- const (3): `LOFI_MIX`, `NYLON`, `EP_LONG`
- fn (2): `nylonBuffer`, `lofiEngine`

## apps/space/rooms/rain/pure/busker.js
RAIN-7: THE STREET MUSICIAN under the café's awning, playing along with our music — a pure seeded law (rule #36; data row «RAIN street law (app)»).
- const (2): `BUSK`, `buskOn`
- fn (1): `buskNotes`

## apps/space/rooms/rain/pure/city.js
RAIN-0b: THE VIEW LAW — the eye on the 8th floor, looking slightly down and diagonally along the boulevard (concept §3), as ONE pure projection used by the painting, the depth map, the lights, the …
- const (22): `CAM`, `STREET`, `BEND`, `bendX`, `BAKE_EXT`, `BLOCKS`, `FLOOR`, `FAR`, `camBasis`, `project`, `vanishing`, `DEPTH`, `hillsAt`, `RAIN_CITY_SEED`, `LAMP_ROWS`, `NEAR_TREES`, `TRAFFIC`, `DENS_MARGIN`, `RAIN_TRAFFIC`, `EAR`, `trafficAt`, `trafficDensity`
- fn (9): `projectXYZ`, `projectTo`, `rayOf`, `depthOf`, `sceneAt`, `cityWindows`, `cityLamps`, `lampLitAt`, `cityTrees`

## apps/space/rooms/rain/pure/drops.js
RAIN-0b: THE DROPS ON THE PANE — a stateful simulation, so drops see each other (pure, rule #36; data row «RAIN glass law (app)»).
- const (4): `DROPS`, `PANE_EXT`, `dropsLedger`, `dropStretch`
- fn (6): `dropsNew`, `dropsRegion`, `dropAdd`, `dropsStep`, `laneStep`, `laneAt`

## apps/space/rooms/rain/pure/far.js
RAIN-5d: LIFE AT EVERY DISTANCE — a pure seeded law of time (rule #36; data row «RAIN far life (app)»).
- const (6): `FAR_LIFE`, `slope`, `roadLen`, `blink`, `twinkle`, `LAMP_FLICKER`
- fn (8): `hillTop`, `roadAt`, `farCars`, `cableAt`, `farEvents`, `farEventAt`, `smokerGlow`, `lampFlickerAt`

## apps/space/rooms/rain/pure/focus.js
RAIN-0: DEPTH IS FOCUS — the law (pure, rule #36; data row «RAIN focus law (app)»).
- const (6): `FOCUS`, `LAYER_DEPTH`, `focusDepth`, `focusPlateau`, `blurAt`, `focusBlur`
- fn (2): `focusTarget`, `focusStep`

## apps/space/rooms/rain/pure/fxlaw.js
RAIN-6 (item 7): THE EFFECTS HAND IN THE RAIN — pure (rule #36; data row «RAIN effects hand (app)»).
- const (9): `RAIN_FX`, `rainOf`, `streakOf`, `soundOf`, `lampOf`, `neonOf`, `windowsOf`, `tintOf`, `easeTo`

## apps/space/rooms/rain/pure/glass.js
RAIN-0: THE GLASS's law (pure, rule #36; data row «RAIN glass law (app)») — THE WIPE MAP: a grid over the pane (view-angle units, as the windows) holding how much of the MIST (inside, on the room's…
- const (4): `GLASS`, `midAt`, `wipeStamp`, `wipeAt`
- fn (4): `wipeNew`, `wipeStroke`, `wipeStep`, `wipeCell`

## apps/space/rooms/rain/pure/life.js
RAIN-5 / RAIN-5b: LIFE ON THE STREET — who is out in the rain, as a pure seeded law of time (rule #36; data row «RAIN life law (app)»).
- const (14): `LK`, `ACC`, `SIGNS`, `UMB`, `WEAR`, `WEAR_MIN`, `wearCode`, `wearParts`, `LIFE`, `CAT`, `STREAMS`, `streamK`, `GUST`, `PEOPLE`
- fn (9): `wearFor`, `outfitOf`, `catAt`, `streamSegs`, `gustFlip`, `lifePeople`, `stayAt`, `lifeAt`, `lifeCyclists`

## apps/space/rooms/rain/pure/lofi/after-the-rain.js
RAIN-4d: «After the rain» — warm lo-fi in C Mixolydian, 76 bpm, 16th swing 0.57.
- default (1): `default`

## apps/space/rooms/rain/pure/lofi/evening-boulevard.js
RAIN-4d: «Evening boulevard» — the most groove, C Dorian, 82 bpm, 16th swing 0.58.
- default (1): `default`

## apps/space/rooms/rain/pure/lofi/late-night.js
RAIN-4d: «Late night» — dreamy lo-fi in C Lydian, 70 bpm, a light 16th swing (0.55), sparse.
- default (1): `default`

## apps/space/rooms/rain/pure/room.js
RAIN-0: THE RAIN ROOM'S RECORD (docs/night/design/RAIN/CONCEPT.md, PLAN.md) — what the room is, as data (pure, rule #36; checked by apps/night/pure/room.js).
- const (1): `RAIN_ROOM`

## apps/space/rooms/rain/pure/scores/after-the-rain.js
RAIN-4b: «After the rain» — an easy, lightly swung groove in C Mixolydian (swing 0.56), 66 bpm, 32 bars: intro 4, A 8, B 8, A 8, ending 4 (the room loops A B A).
- default (1): `default`

## apps/space/rooms/rain/pure/scores/evening-boulevard.js
RAIN-4b: «Evening boulevard» — a medium swing in C Dorian, swung eighths (0.64), 72 bpm, 32 bars: intro 4, A 8, B 8, A 8, ending 4 (the room loops A B A).
- default (1): `default`

## apps/space/rooms/rain/pure/scores/late-night.js
RAIN-4b: «Late night» — a slow ballad in C Lydian, straight eighths, 64 bpm, 32 bars: intro 4, A 8, B 8, A 8, ending 4 (the room loops A B A).
- default (1): `default`

## apps/space/rooms/rain/pure/shown.js
RAIN-5: THE MUSIC SHOWN WHEN HEARD (PLAN slice 8; pure, rule #36; data row «RAIN life law (app)» proves the timing).
- const (3): `SHOWN`, `flashOf`, `breathOf`
- fn (1): `showDue`

## apps/space/rooms/rain/pure/sky.js
RAIN-5c: THE SKY OVER THE CITY — a pure seeded law of time (rule #36; data row «RAIN sky law (app)»).
- const (1): `SKY`
- fn (2): `skyEvents`, `skyAt`

## apps/space/rooms/rain/pure/sleep.js
RAIN-6b (8): THE CITY FALLS ASLEEP WITH YOU — the sleep timer in the rain, a pure law (rule #36; data row «RAIN sleep (app)»).
- const (4): `SLEEP_CITY`, `sleepWinKeep`, `sleepTraffic`, `sleepPerson`
- fn (2): `sleepWinAt`, `sleepMine`

## apps/space/rooms/rain/pure/vehicles.js
RAIN-6b (1, 3): THE VEHICLES' BODIES and THE TAXI — a pure seeded law (rule #36; data row «RAIN vehicles (app)»).
- const (6): `VK`, `VEH`, `vehColour`, `sheenAt`, `taxiAt`, `SWEEP`
- fn (3): `vehType`, `vehicleItems`, `sweepAt`

## apps/space/rooms/rain/pure/vehmesh.js
RELEASE-1 (B): THE VEHICLES IN 3D — low-poly bodies as plain arrays (rule #36: pure, no Web Audio, no DOM, no WebGL): a car of each type (pure/vehicles.js VEH.types: sedan, hatchback, estate, small…
- const (4): `VEH3`, `carLamps`, `VEH_PAINT`, `TAXI_PAINT`
- fn (3): `carMesh`, `tramMesh`, `streamMesh`

## apps/space/rooms/rain/pure/windows.js
RAIN-0: THE WINDOWS — their places, which one a note lights, and how a lit window fades (pure, rule #36; data rows «RAIN window pick (app)», «RAIN window fade (app)»).
- const (13): `RAIN_SEED`, `windowsLayout`, `winQuad`, `winCover`, `PICK_REACH`, `TRACE`, `AMB_LEVEL`, `windowLight`, `WINLIFE`, `winGarland`, `winOnOff`, `FLY_SHAPES`, `WIN_VIS`
- fn (9): `winQuadSd`, `farLights`, `windowPick`, `traceLevel`, `winEvents`, `winEventAt`, `flyCommon`, `flyWindow`, `winVisOf`

## apps/space/rooms/rain/rain-city.js
RAIN-0b: THE STAND-IN CITY's prepared picture and its DEPTH MAP, painted ONCE on the GPU (an opening, a resize, a mood): one ray per pixel through the view law (pure/city.js — this shader is its po…
- const (3): `FAR_SOFT`, `BAKED_F`, `CITY_F`
- fn (1): `cityUniforms`

## apps/space/rooms/rain/rain-glass.js
RAIN-0: THE RAIN ROOM'S SHADERS (our own, written from the physics: a drop is a small strong lens that shows the view upside down and wide, darker at its rim; a running drop leaves a wet lane and b…
- const (17): `QUAD_V`, `BLUR_F`, `DOWN_F`, `VIEW_F`, `WIN_V`, `WIN_F`, `LIGHT_V`, `LIGHT_F`, `DROP_V`, `DROP_F`, `glassShader`, `LIFE_DN`, `LIFE_V`, `LIFE_F`, `VEH_V`, `VEH_F`, `VEHCOMP_F`

## apps/space/rooms/rain/rain.js
RAIN-0 — THE RAIN ROOM's picture (docs/night/design/RAIN/CONCEPT.md; the plan and what is still a placeholder: PLAN.md).
- const (3): `RAIN_LEVELS`, `FINGER_GAP`, `BOKEH`
- fn (3): `rainAssets`, `rainHas`, `buildRain`

## apps/space/rooms/rain/sampled.js
RAIN-4b: THE RECORDED VERSION of the rain room's pieces — the score's events played on CC0 recordings (rooms/rain/samples/: VSCO-2 CE's contrabass pizzicato, VCSL's TX81Z FM piano and soft-mallet v…
- const (1): `SAMPLED`
- fn (2): `sampledLoad`, `sampledPlay`

## apps/space/rooms/rain/standin.js
RAIN-0: the rain room's 2D STAND-IN — the «low» level and the fallback without WebGL (or after a lost context): the night sky over the city's warm glow, and a soft glow at each hand (the playing ha…
- fn (1): `standInRain`

## apps/space/roomswitch.js
NIGHT-3 stage 5 part 2: THE ROOM SWITCH — one door for everything a room change touches, in this order: the music bed fades out and holds (it takes the new room's recipes while silent); the picture…
- const (11): `ROOM_KEY`, `ROOM_NAME_MS`, `roomCurrent`, `roomNature`, `natureModule`, `natureLayersDbg`, `ROOM_STAND_KEY`, `glowFollowDbg`, `roomNext`, `roomSwitchDbg`, `natureAmbDbg`
- fn (11): `natureLoad`, `natureRecOf`, `natureRecPcm`, `natureRecStereo`, `natureDensity`, `natureFocus`, `natureSkip`, `natureRain`, `natureLight`, `roomRestore`, `roomSwitch`

## apps/space/scalepick.js
CORE-20: Night fetches only the modes it plays — every room's moods and the page profile's moods (core/scalepick.js reads the profile) — and what they need.
- exports: none

## apps/space/scene/host.js
THE SCENE HOST and Night's BACKGROUNDS (VIS1b, RUN 6; Night's own since CORE-8 — the shared UI reaches it through hooks.scene).
- const (38): `BACKGROUNDS`, `sceneRoomAdd`, `sceneRoomRemove`, `sceneRooms`, `sceneRoom`, `sceneRoomSet`, `SCENE_LEVEL_DEFAULT`, `sceneFilesIn`, `SCENE_FADE`, `scenePausing`, `sceneParDbg`, `COMPILE_LOG`, `sceneFrameTap`, `sceneSleep`, `sceneFlyPick`, `sceneFlyAt`, `sceneFlyLand`, `sceneRestDbg`, `sceneLitDbg`, `sceneHeardDbg`, `backgroundOf`, `sceneLightInPlace`, `setSceneLight`, `sceneLevel`, `sceneShadowDbg`, `sceneOptDbg`, `sceneInfo`, `sceneRoomDbg`, `sceneLostDbg`, `sceneStartLevelDbg`, `sceneHoldDbg`, `sceneGuardDbg`, `sceneLevelDbg`, `sceneHeldDbg`, `sceneProgramsDbg`, `sceneClockDbg`, `sceneBedDbg`, `sceneOpenDbg`
- fn (11): `loadThree`, `sceneOpen`, `sceneFadeOut`, `sceneSwitch`, `sceneClose`, `sceneRest`, `setBackground`, `setSceneLevel`, `sceneSnapDbg`, `sceneShotDbg`, `sceneLoseDbg`

## apps/space/scene/lightskip.js
SPEED-1 step 2 — DARK POINT LIGHTS SKIPPED (the host applies it to every room at its opening; `?speedoff` leaves it out).
- const (2): `SKIP`, `lightSkipDbg`
- fn (2): `skipDarkLights`, `lightSkipInfo`

## apps/space/settabs.js
DESIGN-1 part C: THE SETTINGS IN THREE SHORT TABS — Sound · Picture · Hands (the markup in index.html: #nightSetTabs, the panes [data-pane]).
- const (2): `SET_TABS`, `setTabOf`
- fn (2): `setTab`, `setTabsWire`

## apps/space/shell.js
RUN 7 (C6 + C11, Night plan §5; docs/night/QUALITY.md points 4, 5, 6, 9, 10) — THE NIGHT SHELL (DOM side; the logic is core/nightui.js).
- const (14): `LEAN_PATH`, `MUSIC_KEYS`, `musicModeOf`, `firstGpu`, `REACH`, `spaceLessonDbg`, `spaceTimbreDbg`, `spaceMusicDbg`, `nightAudioSessionDbg`, `nightEarlyDbg`, `qualityOf`, `nightClockDbg`, `nightShellDbg`, `nightSleepDbg`
- fn (6): `nightShellWire`, `nightShellFace`, `spaceMixDbg`, `nightMusicHoldDbg`, `qualitySet`, `nightLabelsDbg`

## apps/space/sleep.js
SPACE-28 — THE STAND'S HOURS (the operator's panel, Screen page; the founder, 2026-12-09: «works from 9:00 to 21:00»).
- const (10): `SLEEP`, `minOf`, `sleepOnChange`, `sleepHours`, `sleepOn`, `sleepWokenUntil`, `sleepOpenNow`, `sleepDbg`, `sleepClockDbg`, `sleepResetDbg`
- fn (6): `hoursInside`, `sleepSet`, `sleepWake`, `sleepNow`, `sleepCancel`, `sleepStart`

## apps/space/sound/ambience.js
THE ROOMS' AMBIENCE (RUN 7, C4c; Night's own since CORE-7): drone + wind + distant crickets + one soft echo (NIGHT-8: + the stream), built from a room's NATURE recipe (the forest's: apps/night/room…
- const (4): `NATURE_WORKLET`, `BROOK_SLEEP_S`, `AMB_SWAP`, `LAYERS_WORKLET`
- fn (15): `buildAmbience`, `ambienceSchedule`, `ambienceTune`, `ambienceSet`, `ambienceRoom`, `ambienceBrook`, `ambienceBrookLight`, `ambienceBrookStats`, `ambienceBrookRec`, `ambienceLayers`, `ambienceLayersDensity`, `ambienceLayersRec`, `ambienceLayersFocus`, `ambienceLayersStats`, `ambienceLayersRain`

## apps/space/sound/bed.js
NIGHT-3 stage 4: THE MUSIC BED's SOUND — built once on the first On into the master's input (the sleep fade and the limiter cover it; live sound, never a track — rule #31), from a room's bed recipe B.
- const (1): `BED_POOL`
- fn (8): `buildBed`, `bedVoice`, `bedVoicePark`, `bedFilter`, `bedGround`, `bedGlim`, `bedLevel`, `bedPark`

## apps/space/sound/bed2.js
NIGHT-4: THE MUSIC BED v2's NODE — one AudioWorkletNode («night-bed», apps/night/worklets/bed-worklet.js) into the master's input (the sleep fade and the limiter cover it; live sound, never a track…
- const (3): `BED2_WORKLET`, `BED2_POOLS`, `BED2_DIV`
- fn (4): `buildBed2`, `bed2Post`, `bed2Park`, `bed2Stats`

## apps/space/speed.js
SPEED (the founder, 2026-11-23): every speed change can be undone at once.
- const (3): `speedOff`, `speedOffDbg`, `ONE_HAND_SEARCH`

## apps/space/stage.js
SPACE-18 step 3 — THE LOOKS' OWN BACKDROPS (no WebGL; drawn by the scene host's backdrop on the 2D canvas while the background is «stage»).
- const (1): `STAGE`
- fn (2): `stageLayout`, `stageDraw`

## apps/space/stand.js
SPACE-2 — THE STAND LOOP: the waiting screen, the play, the return.
- const (15): `STAND`, `standOnReset`, `standOnPlayer`, `standOnMode`, `standIdle`, `standWaiting`, `standMode`, `standDbg`, `standOps`, `standOnOps`, `standOpsShow`, `standResetDbg`, `standOpsDbg`, `standHandsDbg`, `standAwayDbg`
- fn (3): `standStart`, `standFrame`, `standWire`

## apps/space/start.js
NIGHT-11 part 2 — THE START'S OWN WORDS (audit W4, W9).
- const (5): `START_OLD`, `FLOW_OLD`, `startEnv`, `startEnvDbg`, `startDbg`
- fn (4): `inAppShow`, `startWire`, `startFailText`, `startSay`

## apps/space/startbg.js
SPACE-18 step 5 — THE START PAGE'S OWN PICTURE: the look's light (Beam: a stage light on a ring on the floor; Gallery: a dark hall) behind the start card, drawn by stage.js into a canvas of the sta…
- const (1): `startBgDbg`

## apps/space/status.js
SPACE-30 — THE STANDS' STATUS PAGE (status.html; opened on the operator's phone).
- const (2): `STATUS`, `statusDbg`
- fn (1): `standView`

## apps/space/still.js
DESIGN-1 part D: THE START SCREEN'S STILL, ITS LIGHTS AND THE REVEAL (the law: pure/still.js).
- fn (3): `stillRoomSet`, `stillWire`, `stillDbg`

## apps/space/texts.js
NIGHT-7 — NIGHT'S OWN TEXTS, both languages.
- const (2): `NIGHT_TEXTS`, `NIGHT_LANGS`

## apps/space/theme.js
SPACE-18 — THE STAND'S LOOK AND ITS BACKGROUND (the operator's panel, Stand tab).
- const (5): `THEMES`, `THEME_KEY`, `themeOnChange`, `themeOf`, `themeBg`
- fn (2): `themeSet`, `backdropSet`

## apps/space/tint.js
DESIGN-1 part B: THE ROOM'S TINT ON THE INTERFACE — the current room's record names its `tint` token (its light colour in night.css; the data row «NIGHT room tint» checks dark ink on it and it on t…
- const (1): `tintNow`
- fn (1): `tintApply`

## apps/space/update.js
NIGHT-14 — «A NEW VERSION IS READY».
- const (1): `updateDbg`
- fn (2): `updateWire`, `updateTake`

## apps/space/worklets/bed-worklet.js
NIGHT-4: THE MUSIC BED v2 — one AudioWorklet processor «night-bed» holding every voice of the bed and its own reverb (design: docs/night/design/NIGHT-3-rooms/PLAN.md §4b; the law apps/night/pure/be…
- exports: none

## apps/space/worklets/film-worklet.js
SHARE-1 — «night-film-tap»: the heard sound for a clip, read ON THE AUDIO THREAD (the main thread's long tasks — the hands' detection — made a main-thread capture drop whole buffers).
- exports: none

## apps/space/worklets/lab-worklet.js
AUDIO-3 — THE AUDIO LAB's two processors (development edition only; loaded by apps/night/audiolab.js when the founder opens the lab): «night-glitch»: no input, no output (an automatically pulled no…
- exports: none

## apps/space/worklets/nature-worklet.js
NIGHT-8: THE NATURE WORKLET «night-nature» — the stream's murmur (the law and the synthesis: apps/night/pure/brook.js, imported unchanged, so the listening render tools/brook-render.mjs hears exact…
- exports: none

## core/arrange.js
Размер такта (metre) приходит через ctx.metre из loop.metre — модуль остаётся чистым (без импорта состояния).
- const (8): `PROGRESSIONS`, `HARMONIES`, `RHYTHMS`, `subOf`, `gridOk`, `rhythmFits`, `rhythmsForMetre`, `BASS_MODES`
- fn (1): `buildArrangement`

## core/audio.js
(no head comment)
- const (59): `outputFadeLevel`, `setLowPower`, `leanInfo`, `setPartialFloor`, `setFreshLevel`, `setStrikeRamp`, `ambienceInfo`, `bendTapSet`, `leadHold`, `chordHold`, `bassHold`, `droneHz`, `sympBase`, `LEAD_INSTR`, `CHORD_INSTR`, `BASS_INSTR`, `DRUM_NAMES`, `DRUM_ROWS`, `DRUM_KITS`, `hitOwner`, `masterLevel`, `renderStateOf`, `timbresOf`, `timbreIdOf`, `timbreById`, `timbreReg`, `timbreKey`, `timbreIdx`, `timbreSnapshot`, `timbreRecord`, `timbreForgetDbg`, `FX_FACTORY`, `fxPerm`, `fxHandRange`, `fxIsPerNote`, `fxNoteField`, `fxNoteFollows`, `fxVoiceIdsFor`, `fxAddableIds`, `FX_AMT`, `fxBriOf`, `FX_GLIDE_KEY`, `fxDipLog`, `frzStoreDel`, `frzStoreDbg`, `poolDbg`, `poolSizes`, `setTrackRouteOf`, `routeOfOwner`, `LEAD_KS_FROM`, `leadIsKs`, `masterEq`, `masterDyn`, `ffInfo`, `masterDelayMs`, `masterProbeNodes`, `setLatencyHint`, `masterOut`, `engineCtx`
- fn (90): `outputFade`, `setTimbreTrim`, `setNightStrikes`, `setLeanPath`, `leadParkTick`, `ambienceOn`, `ambienceRetune`, `ambienceTick`, `initAudio`, `setLeadInstr`, `applyFx`, `applyExpr`, `scheduleBend`, `leadCancel`, `metroClick`, `leadOn`, `leadSet`, `leadOff`, `leadAllOff`, `chordOn`, `chordGlide`, `chordOff`, `setBassInstr`, `bassOn`, `bassSet`, `bassOff`, `drumHit`, `setDrumKit`, `droneOn`, `droneOff`, `droneRetune`, `droneUse`, `createRecordingTap`, `setTrackGainOf`, `ownerGain`, `trackGainRetune`, `setMasterLevel`, `masterMeter`, `setTrackPanOf`, `ownerPan`, `trackPanRetune`, `dronePan`, `renderReset`, `timbreInstall`, `fxInstance`, `fxSetActive`, `fxChainResplice`, `fxSnapshot`, `fxChordBri`, `fxCaptureChain`, `fxCaptureWalk`, `fxPlaySet`, `fxPlayPath`, `fxParamKeysOf`, `fxRestoreAim`, `fxParamMetaOf`, `fxDefaultsOf`, `fxAimSet`, `fxAimGet`, `makeFrozenBus`, `fxRenderPath`, `fxGateAt`, `setDbg`, `dbgExprBypass`, `fxGlideOf`, `probeCapture`, `probeCaptureReady`, `xfRamp`, `voicesCut`, `frzStorePut`, `frzReader`, `frzStoreCount`, `fxDenormOf`, `offlineTapMaster`, `engVoices`, `engLevels`, `engLoad`, `setOffline`, `setRnd`, `chainStateOf`, `setMasterEq`, `masterDynSet`, `offlineMasterDyn`, `forestData`, `noteOn`, `noteSet`, `noteOff`, `bend`, `hit`, `drone`
- let (4): `AC`, `frzReady`, `ksReady`, `dynReady`
- → ./modules/timbres/stages.js (1): `panGains`

## core/autosave.js
AUTOSAVE1 (RUN 3, 2026-10-16) — THE CURRENT SONG KEPT ON THIS DEVICE BY ITSELF.
- const (7): `AS`, `AS_KEEP`, `asWire`, `asInfo`, `asEnabled`, `asPause`, `asDbgState`
- fn (12): `asPut`, `asStart`, `asTick`, `asWrite`, `asAdopt`, `asFresh`, `asFlush`, `asList`, `asGet`, `asSetEnabled`, `asDbg`, `asDrop`

## core/clip.js
================= ЗАПИСЬ КЛИПА / АУДИО ================= ОДИН движок на два вида записи (не два модуля): • 'video' — кадр ХОЛСТА (canvas.captureStream) + звук → один файл С картинкой И звуком; • 'a…
- const (2): `activeKind`, `onClipChange`
- fn (3): `captureFrame`, `startClip`, `stopClip`

## core/config.js
================= КОНФИГ: зоны, метаданные, пороги =================
- const (55): `FINGER_TIPS`, `FX_META`, `CAM_MARGIN`, `remapAxis`, `coverView`, `PINCH_ON`, `PINCH_HOLD`, `PINCH_OFF`, `REV_NEAR`, `CLEAR_HOLD_MS`, `LOOPER_MSG_MS`, `ROW_HYST`, `WATCHDOG_MS`, `SCHED_AHEAD`, `SCHED_TICK_MS`, `FX_BAR_W`, `FX_BAR_GAP`, `FX_BAR_MAX`, `CH_PAL_W`, `CH_PAL_PAD`, `CH_PAL_GAP`, `CH_PAL_HEAD_H`, `PAL_HYST_X`, `PAL_HYST_Y`, `palColX`, `palRowY`, `palSplitX`, `rectBandY`, `volAmp`, `volFromOld`, `volVel`, `BEATS_PER_BAR`, `REC_VOL_EPS`, `REC_REV_EPS`, `REC_FX_EPS`, `REC_FINE_EPS`, `REC_AVG_S`, `REC_JUMP_EPS`, `REC_HIST_S`, `REC_PAUSE_S`, `REC_KNEE_F`, `AUT_RAMP_BEAT`, `AUT_RAMP_EPS`, `BEND_EPS_CENTS`, `CURVE_A`, `curveU`, `curveK`, `bendSeg`, `BEND_GLIDE_STEP_S`, `CHORD_POOL_N`, `CHORD_POOL_FIRST`, `BASS_POOL_N`, `LEAD_POOL_N`, `LEAD_POOL_KS`, `FX_VOL`
- fn (3): `bendAt`, `bendSplit`, `bendPlan`

## core/edition.js
The edition: 'dev' in the repository and in ordinary builds (Night's ⓘ card shows its development items).
- const (1): `EDITION`

## core/engine/fdn.js
AUD2a (RUN 3, 2026-10-16) — THE FDN REVERB: allpass diffusers, four delay lines with damping and Householder mixing, decay (RT60) and tone — the JS reference the WASM reverb (W1) is tested against.
- const (2): `REV_A`, `RENDER_QUANTUM`
- fn (4): `apStage`, `buildFDN`, `setRevDecay`, `setRevTone`

## core/engine/surface.js
AUD1a (RUN 3, 2026-10-16; docs/core/AUD1-design.md option C): THE ENGINE'S OUTWARD SURFACE — every name core/audio.js exports, listed by the module that calls it (static named imports, namespace us…
- const (2): `SURFACE`, `SURFACE_INTERNAL`

## core/engine/worklets/dyn-worklet.js
SND-F1 — DYNAMICS on the audio thread: one processor 'dyn', two modes (processorOptions.mode).
- exports: none

## core/engine/worklets/frz-worklet.js
====================================================================== ЗАМОРОЖЕННЫЕ ДОРОЖКИ В 16 БИТАХ — ХРАНИЛИЩЕ И ЧТЕЦ НА ПОТОКЕ ЗВУКА (слайс AF6b) ----------------------------------------------…
- exports: none

## core/engine/worklets/ks-worklet.js
====================================================================== Карплюс–Стронг (щипковая струна) как АУДИО-ВОРКЛЕТ — третий способ построить голос, рядом с субтрактивным и FM (не вместо них).
- exports: none

## core/engine/worklets/probe-cap-worklet.js
====================================================================== СЪЁМ МАСТЕРА ДЛЯ ПРОБ — НА ПОТОКЕ ЗВУКА, С НОМЕРАМИ КАДРОВ (только пробы; приложение его не грузит) --------------------------…
- exports: none

## core/freeze/registry.js
REC5 (stage 3) — FROZEN TRACKS: the registry by lane id, the signature and its state (F5), what the auto-freeze watcher reads (AF3), install / pending readers (AF6b-fix), the 16-bit store (AF6b), t…
- const (26): `freezeWire`, `frzWatchBump`, `frzPend`, `frozen`, `frozenOn`, `frzLayer`, `frzHas`, `frzBufNow`, `frzChaseSkip`, `frzGlobalKey`, `frzSigMemo`, `frzSigTonicDbg`, `frzBytesOf`, `frzReadersAlive`, `frzSwapDbg`, `FRZ_CHUNK`, `frzStoreMode`, `frzChunkDbg`, `frzNodesInfo`, `frzSwapCancelAll`, `frzSwapInfo`, `unfreezeLayer`, `frozenLayers`, `frozenInfo`, `frzGainAll`, `frzBusGain`
- fn (26): `freezeSig`, `freezeState`, `freezePinCaptures`, `frzWatchKey`, `frzRetuneOnly`, `laneHasChain`, `frzBytesTotal`, `songPinChains`, `freezeTicket`, `freezeSet`, `frzPendCancel`, `frzWhenReady`, `frzPackAsync`, `frzPlanSwap`, `frzSwapCut`, `frzLeadAhead`, `frzLeadRecut`, `frzSwapCancel`, `frzLeave`, `frzSkipNear`, `frzNearDone`, `freezeDrop`, `frzGain`, `frzStopOne`, `frzStopAll`, `frzArm`
- let (1): `frzWatchVer`

## core/frzqueue.js
═══════════════ ⛳ AUTO-FREEZE — the WATCHER (AF3) and the QUEUE (AF1) ═══════════════ Tracks freeze themselves, unnoticed.
- const (15): `setRunner`, `afPaused`, `afIdle`, `afBusy`, `afActive`, `AF_DELAY`, `AF_REFREEZE_ON_RETUNE`, `AF_BUDGET_MB`, `qBegin`, `qEnd`, `qRunning`, `qState`, `qCostSet`, `qCostOf`, `QF`
- fn (11): `autoFreeze`, `freezeQueue`, `afPause`, `afRowState`, `afBegin`, `afEnd`, `afTick`, `afHint`, `qStep`, `qAdd`, `qRank`

## core/gestures.js
GES1 (DAY run 2026-10-16): gestures.js is the FACADE of the gesture layer — importers (main, draw, ui, frzqueue, probes) keep their import lines.
- → ./gestures/features.js (2): `degRaw`, `pinchDbg`
- → ./gestures/fxhand.js (1): `fxParamsOf`
- → ./gestures/hands.js (6): `HANDS`, `processHands`, `voiceModeReset`, `handsProbe`, `processHandsProbe`, `handsView`
- → ./gestures/roles.js (1): `ACTIONS`

## core/gestures/expr.js
GES1 part 2 (stage 3) — THE EXPRESSION HAND (solo, function 'expr'): features off RAW landmarks, the middle layer (pump-and-decay, springs on a fixed sub-step, engage), the four axes (rules #22, #2…
- const (4): `exprWire`, `EXPR_CFG`, `EXPR`, `exprPrevSet`
- fn (2): `exprFeatures`, `tickExpr`
- let (1): `exprPrevT`

## core/gestures/features.js
GES1 part 1 (stage 3) — THE PURE GESTURE MATH: pinch ratios normalised by hand size, the touched fingers with their hysteresis, the one-step smoothing, smoothstep with a dead zone, degree / axis / …
- const (4): `pinchDbg`, `clamp01`, `clamp`, `dist`
- fn (8): `pinchRatios`, `minFinger`, `touchedFingers`, `emaS`, `smoothstep`, `degRaw`, `degHyst`, `cellHyst`

## core/gestures/fxhand.js
GES1 part 2 (stage 3) — THE EFFECTS HAND: which parameters a hand's fingers aim at (fxParamsOf — the aim's single door, rule #29) and the capture of a finger's parameter (captureFx) — moved from ge…
- const (1): `fxParamsOf`
- fn (1): `captureFx`

## core/gestures/hands.js
GES1: the GESTURE STATE MACHINE — the hands table, latch / lead owners, endPinch, the HAND1 probe clock and processHands (one camera frame → W* calls).
- const (1): `HANDS`
- fn (5): `processHands`, `voiceModeReset`, `handsProbe`, `processHandsProbe`, `handsView`

## core/gestures/looper.js
GES1 part 2 (stage 3) — THE LOOPER HAND (function 'loop'): one command per pinch edge (rule #21) — record / play-pause / undo / the 3-s clear with its countdown — and its named confirmations — move…
- const (1): `looperWire`
- fn (2): `doLooper`, `fireLooperCmd`

## core/gestures/pose.js
RUN 7 (C7): THE POSE GENERATOR (moved from probes/hand.js, HAND1 — the probe now imports it from here): a pose → the 21 landmarks of one hand in the camera's RAW coordinates (through the live crop …
- fn (1): `pose`

## core/gestures/roles.js
GES1: the hand ROLES and OWNER KEYS — stateless helpers of the gesture machine (gestures/hands.js): depth, voice-mode zones, live owner keys, sound + record by role, the finger-action registry, whi…
- const (10): `depthN`, `melodicZone`, `polyZone`, `leadZone`, `liveKey`, `monoKey`, `wOn`, `wOff`, `ACTIONS`, `paletteFinger`
- fn (4): `depthOf`, `handHalfRole`, `noteHandRole`, `noteVolOf`

## core/hand-worker.js
LAT2b — hand detection OFF the main thread (a CLASSIC worker: MediaPipe starts each model by importScripts of its loader, which a module worker cannot do; our modules come in by dynamic import).
- exports: none

## core/handcal.js
CORE-1: the live calibration service, thin over core/pure/handcal.js: the record and store, the camera's key, the running routine and withholding hands while it runs.
- const (7): `handCalSetDepthSens`, `calBusy`, `calOn`, `calDepthAt`, `calSens`, `calProbeSet`, `calSig`
- fn (16): `handCalOpen`, `handCalRead`, `handCalSetSens`, `handCalSetDir`, `handCalReset`, `handCalStart`, `handCalCancel`, `handCalAccept`, `handCalState`, `onHandCal`, `calFrame`, `calDepthN`, `calDepthView`, `calInv`, `calStartProbe`, `calKeep`

## core/handdet.js
LAT2 — the hand DETECTOR: MediaPipe's hand model, worker-safe (no DOM — it runs inside core/hand-worker.js and, as the fallback, on the main thread through vision.js).
- const (6): `MP_VER`, `MP_WASM`, `MP_MODEL`, `MP_SOURCES`, `mpFilesOf`, `EMPTY_RESULT`
- fn (2): `plainResult`, `createDetector`

## core/hooks.js
tutor — обучающий слой (UI) подписывается СЮДА: нижние слои (gestures) шлют события через hooks.tutor, не трогая DOM (правило #5).
- const (1): `hooks`

## core/i18n.js
================= ИНТЕРНАЦИОНАЛИЗАЦИЯ (i18n) — ЭТАП 0: только каркас ================= English по умолчанию + Русский; форма механизма РАССЧИТАНА на четыре языка (en/ru/es/de), но словари es/de пок…
- const (5): `store`, `LANGS`, `LANG_LABEL`, `DICTS`, `onLangChange`
- fn (6): `t`, `L`, `applyI18n`, `withLang`, `langsAdd`, `setLang`
- let (1): `lang`

## core/icons.js
UI1b (DAY run 2026-10-16): THE ICON COMPONENT — every interface glyph is rendered through here, by a NAME of its meaning.
- const (4): `ICONS`, `icon`, `iconText`, `SVG_ICONS`
- fn (4): `applyIcons`, `svgIcon`, `svgEmblem`, `svgIconAdd`

## core/legacy-ui/boot.js
(no head comment)
- fn (2): `boot`, `startFail`

## core/legacy-ui/draw.js
DRAW1 (DAY run 2026-10-16): draw.js is the FACADE of the canvas — importers keep their import lines.
- → ./views/camera.js (2): `drawVideoBackground`, `syncViewRect`
- → ./views/common.js (2): `loopBarBottom`, `setEmptyTpOld`
- → ./views/play.js (1): `drawOverlays`
- → ./views/roll.js (21): `fxTitleOf`, `rollAutDrive`, `rollAutSnapV`, `rollAutValAt`, `rollAxisHasDim`, `rollAxisNow`, `rollBendAt`, `rollBendProbe`, `rollBoxHits`, `rollDefaultRow0For`, `rollDragTarget`, `rollGeom`, `rollHit`, `rollRow0Across`, `rollRowPitch`, `rollRowsProbe`, `rollSelectable`, `rollShiftPit`, `rollSnap`, `rollSnapBeat`, `rollTrackView`
- → ./views/stack.js (3): `stackFrame`, `stackSet`, `stackList`
- → ./views/strip.js (9): `arrGeom`, `laneCol`, `laneDefName`, `laneTitle`, `loopBeatAt`, `loopHit`, `loopScroll`, `loopViewProbe`, `stripProbe`

## core/legacy-ui/latmeter.js
LAT1 — the latency meter, browser side.
- const (4): `latShown`, `darkHideDbg`, `latLostDbg`, `latCount`
- fn (12): `latFrame`, `latHands`, `latIdle`, `latStart`, `latReport`, `latText`, `latConsole`, `latShow`, `latSwSync`, `latSwitch`, `darkDbg`, `latPauseDbg`

## core/legacy-ui/ui.js
(no head comment)
- ? (1): `$`
- const (5): `arrApi`, `undoUiDbg`, `canSplit`, `shellDoors`, `setFaceHook`
- fn (13): `tutorReset`, `tutorClearLoop`, `tutorSetScale`, `tutorResetHandFn`, `songSaveText`, `songOpenText`, `songKeep`, `songKeepTimbres`, `asRestoreId`, `songResumeOffer`, `tutorSplitInit`, `revealBar`, `tutorSyncBar`

## core/legacy-ui/views/camera.js
DRAW1 (DAY run 2026-10-16): the camera picture: the cover crop (syncViewRect) and the video background — moved from draw.js verbatim (draw.js is the facade).
- fn (2): `drawVideoBackground`, `syncViewRect`

## core/legacy-ui/views/common.js
DRAW1 (DAY run 2026-10-16): shared canvas helpers (FX bar layout, status and transport sync, colour mixing, the ONE note label noteLbl, the time axis and the editor row geometry, the editor bar hei…
- const (16): `setEmptyTpOld`, `FX_EDGE`, `FX_STEP`, `LOOP_EMPTY_TOP`, `ROLL_BAR_H`, `ROLL_TP_H`, `fxBarItems`, `fxBarsBox`, `fxBarsY`, `fxParamOnFinger`, `laneBeatAt`, `laneBeatX`, `noteLbl`, `rollRowAt`, `rollRowY`, `statusEl`
- fn (3): `hexA`, `mixHex`, `syncLoopTransport`
- let (2): `emptyTpOld`, `loopBarBottom`

## core/legacy-ui/views/play.js
DRAW1 (DAY run 2026-10-16): the play screen: overlays per frame (drawOverlays), roles, grids, hands, palette, effect bars, status — moved from draw.js verbatim (draw.js is the facade).
- const (3): `nightTipsDbg`, `fieldColDbg`, `glowJointsDbg`
- fn (2): `nightTipsDrawDbg`, `drawOverlays`

## core/legacy-ui/views/roll.js
DRAW1 (DAY run 2026-10-16): the track editor (drawRoll, rollView, the pitch axis, the automation lane, hit tests) — moved from draw.js verbatim (draw.js is the facade).
- const (5): `rollAutValAt`, `rollBendProbe`, `rollSnapBeat`, `rollAutSnapV`, `rollRowsProbe`
- fn (17): `fxTitleOf`, `rollBendAt`, `rollSnap`, `rollAutDrive`, `rollHit`, `rollShiftPit`, `rollBoxHits`, `rollSelectable`, `rollGeom`, `rollTrackView`, `rollRowPitch`, `rollAxisHasDim`, `rollDefaultRow0For`, `rollAxisNow`, `rollRow0Across`, `rollDragTarget`, `drawRoll`

## core/legacy-ui/views/stack.js
VIS1a (RUN 6, docs/core/VIS1-design.md §4) — THE COMPOSITOR: visual modules drawn in LAYER order, bottom to top — scene (the WebGL room, VIS1b) · background (the camera picture) · instrument (the p…
- const (2): `LAYERS`, `stackList`
- fn (3): `stackAdd`, `stackSet`, `stackFrame`

## core/legacy-ui/views/strip.js
DRAW1 (DAY run 2026-10-16): the play strip, the arrangement window and the mixer (drawLooper, loopView, their hit tests and probes) — moved from draw.js verbatim (draw.js is the facade).
- const (4): `laneCol`, `laneTitle`, `loopViewProbe`, `loopViewClear`
- fn (7): `laneDefName`, `loopHit`, `loopBeatAt`, `stripProbe`, `loopScroll`, `arrGeom`, `drawLooper`

## core/live/backing.js
REC5 (stage 3) — THE BACKING: loading an arrangement or a jam as backing tracks (one event funnel backingEvent, each layer its own take, one history step), and clearing it — moved from recorder.js …
- const (2): `backingWire`, `loadJam`
- fn (3): `loadArrangement`, `backingEvent`, `clearJam`

## core/live/capture.js
REC5 (stage 3) — WHAT A TAKE CAPTURES AND HOW RECORDINGS DRIVE THE CHAINS: the capture sampling (takeCapStart / takeCapSample, O-2), the fine-recording automaton (fineStep / fineKnee), the playback…
- const (6): `capReset`, `pnSnap`, `fxPlayDriving`, `fxIsDriven`, `setLiveIsolation`, `playKeyOf`
- fn (9): `takeCapStart`, `capRecordNow`, `fineNew`, `fineReset`, `fineStep`, `takeCapSample`, `fxLaneMerge`, `fxPlayDrive`, `fxPlayStop`
- let (1): `liveIso`

## core/live/eng.js
REC5 (stage 3) — THE ENGINE TABLE: makeENG (one dispatch table for live play, replay and the render copy), the live ENG, and the event pricing at play time (evHz, evTi, evReg) — moved from recorder…
- const (3): `evHzDbg`, `makeENG`, `ENG`
- fn (2): `evHz`, `evReg`

## core/live/record.js
REC5 (stage 3) — LIVE RECORDING: the recording state and the take's per-track state, routing a note to its track by SOURCE (T2/T3), push (the only writer of live events), per-note value recording, …
- ? (1): `recWinReset`
- const (21): `gridFor`, `recWire`, `recBass`, `takeSt`, `takeSrc`, `recLayers`, `isRecLayer`, `curTakeSet`, `inPB`, `noteSource`, `noInst`, `wTapSet`, `WleadOn`, `WleadOff`, `liveChClear`, `WchOn`, `WchSet`, `WchOff`, `WbassOn`, `WbassOff`, `WdrumHit`
- fn (13): `takeJoin`, `nextFreeLayer`, `storeTi`, `storeTim`, `push`, `recLeadReset`, `recFoldRoll`, `recAllOff`, `recDrop`, `recLatchOpen`, `setRecording`, `recStop`, `onRec`
- let (4): `recording`, `pushLy`, `curTake`, `latchOpenAt`

## core/modules/effects/bright.js
AUD2a (RUN 3, 2026-10-16) — the effect «Brightness» (a voice module read by each voice).
- const (1): `BRIGHT_PARAMS`
- fn (1): `makeBrightFx`

## core/modules/effects/delay.js
AUD2a (RUN 3, 2026-10-16) — the effect «Delay» (a bus insert with its own dry/wet).
- const (2): `DLY_A`, `DLY_PARAMS`
- fn (1): `makeDelayFx`

## core/modules/effects/forest.js
AUD2a (RUN 3, 2026-10-16) — the effect «Night forest» (a seeded convolution room, SND-F1).
- const (1): `FOREST_PARAMS`
- fn (2): `forestBuffer`, `makeForestFx`

## core/modules/effects/forestdepth.js
RUN 7 (C4b, Night plan §4.2; the user's choice «Night gets its own wider range, Full unchanged»; RUN 8: LOUDNESS KEPT) — the effect «Forest depth»: Night's room.
- const (2): `FDEPTH_LIGHT`, `FDEPTH_PARAMS`
- fn (1): `makeForestDepthFx`

## core/modules/effects/glide.js
AUD2a (RUN 3, 2026-10-16) — the effect «Glide» (a voice module; the pitch glide time).
- const (1): `GLIDE_PARAMS`
- fn (1): `makeGlideFx`

## core/modules/effects/glue.js
AUD2a (RUN 3, 2026-10-16) — the dynamics «Glue» (our compressor in the dyn worklet) and the dynamics node builder (also the master's Glue and Limiter).
- const (1): `GLUE_PARAMS`
- fn (2): `dynNode`, `makeGlueFx`

## core/modules/effects/night-fx.js
RUN 7 (C5, Night plan §4.3; docs/night/QUALITY.md points 1, 4, 8) — THE NIGHT EFFECTS HAND: three effects, ONE amount each (a vertical drag of its finger; it stays where it is left).
- const (4): `NIGHT_FX`, `CECHO_PARAMS`, `CTONE_PARAMS`, `CWAVE_PARAMS`
- fn (3): `makeNightEchoFx`, `makeNightToneFx`, `makeNightWaveFx`

## core/modules/effects/param.js
AUD2a (RUN 3, 2026-10-16) — an effect parameter's normalised value (0..1 ↔ its units) and the wrapper every declared parameter goes through (setNorm, cur).
- const (2): `fxNorm`, `fxDenorm`
- fn (1): `fxWrapParam`

## core/modules/effects/reverb.js
AUD2a (RUN 3, 2026-10-16) — the effect «Reverb» (a bus module on the FDN): its declaration and its instance.
- const (1): `REV_PARAMS`
- fn (1): `makeReverbFx`

## core/modules/effects/trem-mix.js
AUD2a (RUN 3, 2026-10-16) — the effect «Tremolo (mix)» (a bus insert).
- const (2): `TRMIX_A`, `TRMIX_PARAMS`
- fn (1): `makeTremMixFx`

## core/modules/effects/volume.js
AUD2a (RUN 3, 2026-10-16) — the effect «Volume» (the permanent voice module, rule #30).
- const (1): `VOL_PARAMS`
- fn (1): `makeVolFx`

## core/modules/timbres/bass-voice.js
AUD1c (RUN 3, 2026-10-16) — the bass pool voices.
- fn (1): `buildBassPool`

## core/modules/timbres/breath.js
RUN 7 (Night sound pass) — the BREATH engine type: sustained, breathing sounds (a breathy flute, a soft vocal / bowed pad).
- fn (1): `buildBreathBank`

## core/modules/timbres/chord-voice.js
AUD1c (RUN 3, 2026-10-16) — the chord pool voice (two filters, rule #19), the pool, and the Firefly strike (one-shot tine, SND-F1).
- const (2): `FIREFLY`, `FF_END`
- fn (3): `newChordVoice`, `buildChordPool`, `ffStrike`

## core/modules/timbres/drumkits.js
AUD1c (RUN 3, 2026-10-16) — the five kits' per-hit synths (Standard, Darbuka, Tabla, Gamelan, Taiko) and the hit voice.
- fn (11): `dNoise`, `dTek`, `dDum`, `tabBaya`, `tabNa`, `tabTick`, `gmlFM`, `taikoDrum`, `taikoKa`, `noiseEdge`, `drumVoice`

## core/modules/timbres/fm.js
AUD1c (RUN 3, 2026-10-16) — the FM solo bank (modulator → carrier frequency, index envelope).
- fn (1): `buildFMBank`

## core/modules/timbres/ks.js
AUD1c (RUN 3, 2026-10-16) — the Karplus–Strong solo banks (worklet `ks-string`) and the subtractive fallback plucks.
- fn (2): `buildKSBank`, `buildKSFallback`

## core/modules/timbres/modal.js
RUN 7 (Night sound pass) — the MODAL engine type: struck instruments (handpan, singing bowl, kalimba, a richer Firefly) by modal synthesis.
- fn (1): `buildModalBank`

## core/modules/timbres/stages.js
AUD1c (RUN 3, 2026-10-16) — shared voice stages: track route, pan, brightness, saturation curves, the brightness ranges, the solo glide time, the filter strike.
- const (12): `BASS_GLIDE_TC`, `CHORD_GLIDE_TC`, `freezeDeep`, `BRI_HZ`, `BRI_OPEN`, `briHzOf`, `CHORD_LP_MAX`, `CHORD_LP_MIN`, `briToHz`, `HUM_CENTS`, `LEAD_GLIDE_TC`, `fstrike`
- fn (6): `makePanStage`, `voiceRoute`, `panGains`, `makeBriStage`, `makeSatCurve`, `makeHardCurve`

## core/modules/timbres/strikes.js
RUN 8 (the Night crackle) — THE STRIKE CAP of the struck solo engines (tine, modal), NIGHT ONLY.
- const (1): `LOW_CAP`
- fn (1): `strikeAdmit`

## core/modules/timbres/subtractive.js
AUD1c (RUN 3) / TIM3b (RUN 4) — the solo bank of a voice from its timbre RECORD: the subtractive engine type here; FM and KS dispatched.
- fn (2): `buildLeadBank`, `buildSubtractive`

## core/modules/timbres/tine.js
C4a (RUN 6, Night plan §4.1) — the TINE engine type as a SOLO bank: «Firefly» for the solo hand.
- fn (1): `buildTineBank`

## core/modules/timbres/voice.js
AUD1c (RUN 3, 2026-10-16) — starting a voice's oscillators (phase scatter, the pair start) and the solo oscillator with its detune taps.
- const (1): `voiceBuild`
- fn (3): `voiceStart`, `voiceStartPair`, `mkOsc`

## core/palette.js
DRAW1b (RUN 3, 2026-10-16) — THE CANVAS PALETTE, read from the design tokens (tokens.css, section «canvas»: --cv-*).
- const (2): `ROLE_COL`, `noRoleCol`
- fn (1): `cv`

## core/profile.js
C0 (RUN 6): PROFILES.
- const (9): `profileWire`, `profileCurrent`, `profileOf`, `profileList`, `profileLoadReport`, `onProfile`, `profileDropDbg`, `profileSavedDbg`, `profileDoorsDbg`
- fn (2): `profileApply`, `profileAddDbg`

## core/pure/bus.js
VIS1a (RUN 6, docs/core/VIS1-design.md §3) — THE EVENT BUS for visuals.
- const (2): `RING_N`, `BUS`
- fn (1): `createBus`

## core/pure/camlight.js
LAT3 — low light.
- const (16): `LOW_MODES`, `LOW_TARGET`, `LOW_EXPOSURE_S`, `LOW_SETTLE_MS`, `exposureSupported`, `HEAL_MODES`, `AUTO_OF`, `DEV_KEYS`, `devSnap`, `healList`, `autoLeft`, `DARK_FPS`, `darkNew`, `LOST_MS`, `lostNew`, `TEST_REC_KEY`
- fn (11): `exposureUnits`, `lowConstraints`, `restoreAdvanced`, `restoreConstraints`, `lowVerdict`, `darkStep`, `lostStep`, `capsText`, `testRecNext`, `testRecRepair`, `camErrKind`

## core/pure/canon.js
CMD1a (RUN 5) — CANONICAL JSON and its hash (pure core, rule #36; data row «CMD1 canonical values (core)»).
- const (1): `canonHash`
- fn (2): `canonJSON`, `fnv`

## core/pure/dsp.js
SND-F1 — pure DSP formulas shared by the engine (audio.js), the dynamics worklet (dyn-worklet.js) and the probes.
- const (9): `FOREST`, `NIGHT_DEPTH`, `forestRoom`, `compGainDb`, `DYN_GLUE`, `DYN_LIMIT`, `DYN_MASTER`, `MASTER_MAKEUP_DB`, `dynCoef`
- fn (6): `seeded`, `nightDepth`, `forestIR`, `irNormScale`, `f32Hash`, `compCurveDb`

## core/pure/engclass.js
ENG2 (RUN 4) — the engine's PROVISIONAL power class and the dropout rate.
- const (4): `ENG_CLASS_PROVISIONAL`, `ENG_THRESH`, `ENG_BENCH_KEY`, `benchText`
- fn (3): `engClass`, `benchOf`, `dropRate`

## core/pure/format.js
FMT1 (stage 3) — THE FILE FORMAT CORE: the envelope every data file carries ({ format:'handsong/<kind>', version, id, … }), the current version of each kind, the migration steps (one pure function …
- class (1): `Bad`
- const (5): `F`, `FORMAT_VERSION`, `MIGRATIONS`, `kindOfFormat`, `CM_MAX`
- fn (7): `upgrade`, `checkManifest`, `checkMenu`, `checkTuning`, `checkPalette`, `checkChordModes`, `checkMode`

## core/pure/handcal.js
CORE-1: the playing hand's depth calibration and the sensitivity settings, pure (rule #36; rows CAL1-CAL3).
- const (14): `CAL`, `REASONS`, `calSize`, `calFarRatio`, `calFarBase`, `calBand`, `calEndPull`, `calInverted`, `calDirValue`, `calFx`, `calEmpty`, `calText`, `calCameraKey`, `calStoreKey`
- fn (12): `calDepth`, `calFilter`, `calHold`, `calSensOf`, `robust`, `calClean`, `calParse`, `calReset`, `calLoad`, `calSave`, `calWipe`, `createCalRun`

## core/pure/handsched.js
LAT2a — the SEARCH SCHEDULE for hand detection.
- const (4): `HAND_SEARCH_EVERY`, `HAND_POLICIES`, `schedNew`, `schedRetry`
- fn (3): `schedPlan`, `schedAfter`, `schedRun`

## core/pure/latency.js
LAT1 — latency bookkeeping.
- const (10): `LAT_N`, `BT_MS`, `BT_LABEL`, `frameWaitMs`, `withFrameWait`, `perMinute`, `STARTUP_MS`, `MP_LINE`, `SOFT_GL`, `isSoftwareGL`
- fn (6): `makeMeter`, `statsOf`, `handToSound`, `looksBluetooth`, `rateOf`, `splitLongTasks`

## core/pure/nightui.js
RUN 7 (C6, Night plan §5; docs/night/QUALITY.md points 5, 8, 9) — the Night shell's LOGIC.
- const (1): `NIGHT_UI`
- fn (4): `showStep`, `nextOf`, `sleepLevel`, `glowAlpha`

## core/pure/pack.js
PACK1 (RUN 3, 2026-10-16; stage-3 plan slice 33; user decision: build it now, no UI) — PACKS AND OFFLINE LICENCE KEYS.
- const (5): `PACK_FORMAT`, `PACK_VERSION`, `KEY_PREFIX`, `KEY_FORMAT`, `PACK_PUBKEYS`
- fn (5): `packCheck`, `keySign`, `keyVerify`, `createPackGate`, `packUnlock`

## core/pure/profile.js
C0 (RUN 6, Night plan §2) — THE PROFILE RECORD and its validator.
- const (7): `PROFILE_FORMAT`, `PROFILE_IDS`, `PROFILE_ROLES`, `BACKGROUNDS`, `LEVEL_DB`, `HAND_FNS`, `PROFILE_DAMAGES`
- fn (1): `checkProfile`

## core/pure/registry.js
FMT1 (stage 3) — PERMANENT IDS AND A REGISTRY OF RECORDS (timbres, tunings, modes, effect presets, expression mappings … as they arrive).
- const (4): `USER_ID`, `BUILTIN_ID`, `PACK_ID`, `idSpace`
- fn (2): `newUserId`, `createRegistry`

## core/pure/songfile.js
SAVE1 (DAY run 2026-10-16) — THE SONG FILE, pure part: reading a «.handsong» text safely, the version rules of the kind 'song' (FMT1: format.js takes SONG_VERSION and SONG_MIGRATIONS from here) and…
- const (5): `SONG_FORMAT`, `SONG_VERSION`, `SONG_MAX_BYTES`, `SONG_MIGRATIONS`, `TIM1_POSITIONS`
- fn (3): `songParse`, `songUpgrade`, `songCheck`

## core/pure/timbre.js
TIM3a (RUN 4) — THE TIMBRE RECORD and its validator.
- const (10): `TIMBRE_FORMAT`, `TIMBRE_FAMILIES`, `WAVES`, `TB`, `KIT_SYNTHS`, `ENGINES`, `POLICY_KEYS`, `timbreNodes`, `BUNDLE_FORMAT`, `TIMBRE_DAMAGES`
- fn (1): `checkTimbre`

## core/recorder.js
(no head comment)
- const (13): `loopChordDeg`, `loopChordOct`, `editIsOpen`, `editLayer`, `editUndo`, `editRedo`, `songMark`, `songDirty`, `cmdNote`, `droneViewNow`, `setLiveLeakDbg`, `editHistPeek`, `droneAudible`
- fn (23): `softAllOff`, `panic`, `onLoop`, `onUndo`, `clearRec`, `toggleLaneMute`, `toggleLaneSolo`, `editOpen`, `editClose`, `editSetLayer`, `setLaneLevel`, `setLanePan`, `laneVerKeep`, `clearSong`, `songSaveRec`, `songOpenApply`, `cmdSet`, `seedTake`, `probeTake`, `liveAllOff`, `backingFollowKey`, `hlOf`, `editRevert`
- → ./freeze/registry.js (28): `frzBusGain`, `frzSigTonicDbg`, `freezeSig`, `frzSwapInfo`, `frzSwapDbg`, `frzPackAsync`, `frzStoreMode`, `frzChunkDbg`, `frzNodesInfo`, `FRZ_CHUNK`, `frzWhenReady`, `frzReadersAlive`, `frzGlobalKey`, `frzWatchKey`, `frzRetuneOnly`, `laneHasChain`, `frzBytesTotal`, `frzBytesOf`, `songPinChains`, `freezeTicket`, `freezeSet`, `unfreezeLayer`, `frozenLayers`, `frozenInfo`, `freezeState`, `frzHas`, `freezePinCaptures`, `frzLayer`
- → ./live/backing.js (4): `loadArrangement`, `loadJam`, `clearJam`, `backingEvent`
- → ./live/capture.js (5): `fxIsDriven`, `fxLaneMerge`, `playKeyOf`, `setLiveIsolation`, `fxPlayDriving`
- → ./live/eng.js (4): `evHz`, `evHzDbg`, `evReg`, `makeENG`
- → ./live/record.js (14): `WleadOn`, `WleadOff`, `WchOn`, `WchSet`, `WchOff`, `WbassOn`, `WbassOff`, `WdrumHit`, `wTapSet`, `inPB`, `recording`, `onRec`, `recLayers`, `isRecLayer`
- → ./song/automation.js (18): `pnBars`, `editVolSel`, `editBendPoint`, `bendDbg`, `editBendShape`, `bendEdited`, `takeFxDump`, `autAddrs`, `autPoints`, `autMovePoint`, `autDeletePoint`, `autAddPoint`, `autShapePoint`, `autCurvePoint`, `autChainOf`, `autChainAdd`, `autChainRemove`, `autChainMove`
- → ./song/capture.js (5): `laneRoleOf`, `captureInfoOf`, `fxLaneExpand`, `FX_CHAIN`, `setAutRecSmooth`
- → ./song/clipboard.js (5): `editCopySel`, `editPaste`, `editDuplicateSel`, `editPasteWhy`, `editClipInfo`
- → ./song/edit-chords.js (3): `editDeleteChordNote`, `editMoveChordNote`, `editResizeChordNote`
- → ./song/edit-group.js (2): `editMoveSel`, `editDeleteSel`
- → ./song/edit-insert.js (6): `editInsertHit`, `editInsertBass`, `editInsertChord`, `editInsertLead`, `laneTimbreOf`, `editSetTimbre`
- → ./song/edit-notes.js (11): `editMoveHit`, `editDeleteHit`, `editCanUndo`, `editCanRedo`, `editBackingOpen`, `editMoveSeg`, `editDeleteSeg`, `editResizeSeg`, `tiePartners`, `chordMoveTy`, `segChordNotes`
- → ./song/file.js (1): `songPlan`
- → ./song/history.js (14): `histUndo`, `histRedo`, `histCanUndo`, `histCanRedo`, `histLen`, `histReset`, `histTab`, `histMaster`, `laneNameStep`, `moveLaneStep`, `histHash`, `histDbg`, `histTopLabel`, `onApplied`
- → ./song/lanes.js (22): `laneMuted`, `laneSoloed`, `laneSoloOn`, `toggleArm`, `armedLayer`, `laneDelTap`, `laneDelCancel`, `laneDelPendingLayer`, `laneAudible`, `laneLevelOf`, `laneNameOf`, `setLaneName`, `laneOrder`, `moveLane`, `laneLook`, `laneShowKeep`, `lanePanOf`, `layerOfOwner`, `laneEditVerOf`, `laneLenOf`, `laneIdOf`, `laneLayerOf`
- → ./song/notes.js (7): `songNotes`, `songSegs`, `viewAudit`, `editViewCheck`, `ldKey`, `chOwnerKey`, `bassOwnerKey`
- → ./song/quantise.js (1): `editQuantSel`
- → ./song/sections.js (12): `sections`, `secAdd`, `secRename`, `secDelete`, `songEdit`, `songEditWhy`, `songUndo`, `songRedo`, `songCanUndo`, `songCanRedo`, `secDbg`, `songHistReset`
- → ./song/store.js (2): `events`, `evRole`
- → ./song/transpose.js (10): `editDegreeSel`, `editDegreeWhy`, `editTrackMode`, `editTrackModeWhy`, `trackViewOfLayer`, `editTranspose`, `editTransposeWhy`, `songTranspose`, `songTransposeWhy`, `trDbg`
- → ./transport/clock.js (23): `secPerBeat`, `beatNow`, `timeAt`, `secOf`, `beatsOf`, `setLoopBars`, `setLoopMetre`, `METRES`, `setLoopSub`, `SUBS`, `beatLevel`, `setLoopQuant`, `setLoopBpm`, `loop`, `loopPos`, `songBeats`, `setRegionOn`, `regionOn`, `cycling`, `braceTap`, `braceMove`, `braceSet`, `braceProbe`
- → ./transport/scheduler.js (3): `seekTo`, `chaseFor`, `chaseNote`

## core/render.js
⛔ ЗАВИСИМОСТИ ЭТОГО МОДУЛЯ — ЧИТАТЬ ПЕРЕД ЛЮБЫМ ПЕРЕИМЕНОВАНИЕМ В recorder / audio / state.
- const (8): `latency`, `seedOfLane`, `unfreeze`, `frozen`, `layoutCost`, `renderKsLazy`, `capStats`, `renderQueue`
- fn (20): `engineProbe`, `probe`, `renderTrack`, `freeze`, `aud`, `live`, `stop`, `recSteps`, `droneBP`, `bendTrace`, `reuseCheck`, `goldRender`, `engBench`, `engine`, `renderPoolDbg`, `copyState`, `revAgree`, `liveCheck`, `swapCheck`, `chunkCheck`
- → ./frzqueue.js (2): `autoFreeze`, `freezeQueue`

## core/scaleload.js
═══ ⛳ ЗАГРУЗЧИК ДАННЫХ ЛАДОВ (слайс F5 плана «СТРОИ И ЛАДЫ ФАЙЛАМИ», HANDOFF) ═══ Данные ладов — ФАЙЛЫ в data/ (форма v1: index.json — манифест, menu.json, по файлу на строй, лад, палитру и набор р…
- const (3): `loadReport`, `KINDS`, `kindOfRecord`
- fn (6): `loadScaleSubset`, `builtinRest`, `loadScaleData`, `idHolder`, `checkRecord`, `checkRecordList`
- → ./pure/format.js (1): `CM_MAX`
- → ./pure/registry.js (1): `USER_ID`

## core/scalepick.js
CORE-20 (opt-in) — ONLY THE MODES A PAGE PLAYS.
- const (3): `scalesOnly`, `scalesOnlyOf`, `pageProfileOf`
- fn (1): `pageProfileRead`

## core/scales.js
(no head comment)
- const (61): `NOTE_NAMES`, `ROMAN`, `OCT_ROMAN`, `range`, `TRADITIONS`, `GRP`, `TUNINGS`, `CHORD_FAM_SETS`, `chordModeName`, `chordModeHint`, `SCALES`, `scaleById`, `resolveScaleId`, `anchorHints`, `scaleData`, `scalesOfTrad`, `tradOfScale`, `CUR`, `IVX`, `keyFollowsDbg`, `viewKey`, `keyCDbg`, `viewKeyC`, `baseF`, `keyByOneOne`, `historicalKeyOf`, `viewKeyIdOf`, `keyOf`, `cFix`, `tonicFreq`, `periodOf`, `regWord`, `regWordFull`, `supportsProgressions`, `backingRhythmOf`, `supportsChords`, `typedChords`, `REG_N`, `rectEligible`, `rectGrid`, `rectDefault`, `rectRows`, `rectNotes`, `rectRowsFull`, `rectBase`, `rectBaseMax`, `rectNoteAt`, `rectSlotOf`, `thereminSpan`, `thereminHz`, `chordFams`, `rootName`, `fifthStep`, `modesLikeView`, `centsOf`, `DRONE_TOL`, `droneNonOct`, `setDroneNonOct`, `listLbl`, `SEV`, `chordNotesStr`
- fn (47): `viewOfId`, `applyScaleId`, `userRecordsOf`, `dependentsOf`, `unregisterRecord`, `registerRecord`, `scalesLoadRest`, `menuOf`, `chordModeOf`, `scaleView`, `viewIdOf`, `namingOf`, `tuningStatus`, `rectLayout`, `seventhAddsNote`, `ruleChordSteps`, `pitchHz`, `tuningOf`, `tuningIndexOf`, `leadFreqTi`, `bassFreqTi`, `chordReadsTi`, `chordNotesAt`, `chordRowFreqAt`, `modeSlotOfTi`, `shiftDegrees`, `mapDegrees`, `chordFreqsAt`, `leadFreq`, `bassFreq`, `chordFreqs`, `chordUnit`, `chordBuildOf`, `chordAtRoot`, `chordTypeFits`, `chordRowFreq`, `chordNotes`, `name24`, `stepName`, `rowLabel`, `degCentsExact`, `droneDegree`, `droneSecondHz`, `chordPitchHz`, `listName`, `qual`, `chordLabel`
- → ./scaleload.js (1): `loadReport`

## core/song/automation.js
REC3 part 2 (stage 3) — THE AUTOMATION LANE AND THE PER-NOTE LANES (O-4, V4b, VOL-3, ED5), THE BEND CURVE (OWN2, BEND-CURVE) and the TRACK'S CHAIN edits (S1) with their history kinds — moved from r…
- const (4): `bendDbg`, `BEND_EPS`, `takeFxDump`, `autEarliest`
- fn (18): `autTakesOf`, `autAddrs`, `bendEdited`, `editBendPoint`, `editBendShape`, `pnBars`, `editVolSel`, `autPoints`, `autCaps`, `autMovePoint`, `autDeletePoint`, `autAddPoint`, `autShapePoint`, `autCurvePoint`, `autChainOf`, `autChainAdd`, `autChainRemove`, `autChainMove`

## core/song/capture.js
REC3 part 2 (stage 3) — THE CAPTURE RECORDS (what a take played on its chains: snapshot + lane, by take number), their version, the take counter, the ONE law of a lane segment's shape (autSmoothOf …
- const (9): `takeNext`, `takeSeqFloor`, `takeFx`, `takeFxTouch`, `laneIdFloor`, `FX_CHAIN`, `setAutRecSmooth`, `fxLaneSmooth`, `laneChainKey`
- fn (6): `laneIdFill`, `autSmoothOf`, `fxLaneAt`, `fxLaneExpand`, `laneRoleOf`, `captureInfoOf`
- let (1): `takeFxVer`

## core/song/clipboard.js
REC3 part 2 (stage 3) — COPY, PASTE, DUPLICATE (ED2) — moved from recorder.js (which re-exports them — a facade).
- const (3): `editClipInfo`, `editPasteWhy`, `editPaste`
- fn (2): `editCopySel`, `editDuplicateSel`

## core/song/commands.js
CMD1c (RUN 5) — EVERY HISTORY STEP A COMMAND, SERIALISED BY IDS (plan docs/core/CMD1-design.md §3.4).
- const (2): `HIST_FORMAT`, `cmdDbg`
- fn (3): `histToJSON`, `histFromJSON`, `histRoundTrip`

## core/song/edit-chords.js
REC3 (stage 3) — CHORD-NOTE EDITS (U2–U4: a chord dissolves into one-note chords when one of its notes is deleted, moved or resized), moved from recorder.js (which re-exports these names — a facade).
- fn (3): `editDeleteChordNote`, `editMoveChordNote`, `editResizeChordNote`

## core/song/edit-group.js
REC3 (stage 3) — GROUP EDITS (ED1: several notes moved or deleted as ONE history entry), moved from recorder.js (which re-exports these names — a facade).
- fn (4): `editDeleteSel`, `editGroup`, `editMoveSel`, `selGroups`

## core/song/edit-insert.js
REC3 part 2 (stage 3) — INSERTS of the track editor (bass, solo, chords, drum hits; the session take; the pinned chain of a new track) and the TIMBRE REPLACEMENT (T5) — moved from recorder.js (whic…
- ? (1): `editTakeNow`
- const (2): `editDefVol`, `editTakeReset`
- fn (7): `editInsPush`, `editInsertBass`, `editInsertLead`, `editInsertChord`, `editInsertHit`, `laneTimbreOf`, `editSetTimbre`
- let (1): `editTake`

## core/song/edit-notes.js
REC3 (stage 3) — THE EDITOR'S EDIT CORE AND NOTE EDITS (guard, commit, batch, tie pairs, key clash, detach; move / resize / delete of notes and drum hits), moved from recorder.js (which re-exports …
- const (12): `EDIT_GAP`, `EDIT_MIN_LEN`, `EDIT_ROLE`, `editBackingOpen`, `editCanRedo`, `editCanUndo`, `editIsOpen`, `editLayer`, `editPush`, `editRoleOf`, `editWire`, `noTie`
- fn (19): `bendTrim`, `chordMoveTy`, `commitDetach`, `detachPlan`, `editBatch`, `editCommit`, `editDeleteHit`, `editDeleteSeg`, `editGuard`, `editMoveHit`, `editMoveSeg`, `editResizeSeg`, `keyClash`, `segChordNotes`, `segEvs`, `segPitchPt`, `slotPt`, `tiePartners`, `untieAcross`

## core/song/env.js
REC3 part 2 (stage 3) — THE SONG LAYER'S ENVIRONMENT: what pure song/ modules need from above — the transport (REC4's clock answers these later), the engine's effect DECLARATIONS (the FX_FACTORY re…
- const (2): `ENV`, `envWire`

## core/song/file.js
SAVE1 (DAY run 2026-10-16) — THE SONG ↔ ITS FILE RECORD (song layer: no DOM, no Web Audio; folder rule).
- const (1): `fileDbg`
- fn (6): `songData`, `songPlan`, `songNeeds`, `songTimbreNeeds`, `viewRec`, `viewOfRec`

## core/song/history.js
REC2 (stage 3) — THE ONE HISTORY (ED7), moved from recorder.js (which re-exports these names — a facade).
- const (17): `onApplied`, `histNote`, `histWire`, `histKindFields`, `histLists`, `histSeal`, `histReset`, `histCanUndo`, `histCanRedo`, `histLen`, `histTopLabel`, `histSince`, `histPeek`, `histOffAdd`, `histOffNow`, `histDbg`, `histDbgO`
- fn (14): `histKind`, `histInstall`, `histHashObj`, `histApply`, `histTouched`, `histPush`, `histHash`, `histUndo`, `histRedo`, `histTab`, `histMaster`, `laneNameStep`, `moveLaneStep`, `histGroup`

## core/song/lanes.js
REC1 (stage 3) — THE TRACK TABLES, moved verbatim from recorder.js (which re-exports these names — a facade).
- const (27): `laneWire`, `laneId`, `laneMute`, `laneSolo`, `laneLevel`, `lanePan`, `laneName`, `laneRank`, `laneLen`, `laneLenOf`, `laneEditVer`, `laneVerBump`, `laneEditVerOf`, `laneOf`, `laneForget`, `laneTablesClear`, `armedLayer`, `laneAudible`, `laneGated`, `laneLevelOf`, `laneGainOf`, `lanePanOf`, `laneNameOf`, `laneMuted`, `laneSoloed`, `laneSoloOn`, `laneRow`
- fn (13): `laneNew`, `laneLayerOf`, `toggleArm`, `laneDelTap`, `laneDelCancel`, `laneDelPendingLayer`, `layerOfOwner`, `setLaneName`, `laneOrder`, `moveLane`, `laneShowKeep`, `laneLook`, `laneRowSet`

## core/song/notes.js
REC2 (stage 3) — THE SONG AS NOTES, moved from recorder.js (which re-exports these names — a facade).
- const (7): `chOwnerKey`, `bassOwnerKey`, `ldKey`, `chaseKind`, `chaseKey`, `notesReset`, `ldTherm`
- fn (7): `layerSlotTop`, `layerTakeTop`, `songNotes`, `viewAudit`, `editViewCheck`, `trackViewCheck`, `songSegs`

## core/song/quantise.js
REC3 part 2 (stage 3) — QUANTISE AFTER RECORDING (ED3) — moved from recorder.js (which re-exports them — a facade).
- fn (1): `editQuantSel`

## core/song/sections.js
REC3 part 2 (stage 3) — SECTIONS (ED6): named bar markers; insert, cut or duplicate BARS in every track at once, with their history kinds (brace, marks, lanelen) — moved from recorder.js (which re-…
- const (9): `secDbg`, `secMarksSet`, `secCopy`, `sections`, `songCanUndo`, `songCanRedo`, `songUndo`, `songRedo`, `songHistReset`
- fn (5): `songEditWhy`, `songEdit`, `secAdd`, `secRename`, `secDelete`
- let (1): `secMarks`

## core/song/store.js
REC1 (stage 3) — THE SONG'S EVENT STORE, moved verbatim from recorder.js (which re-exports these names — a facade).
- const (11): `events`, `onInvalidate`, `sortedLen`, `evSeq`, `evSeqPut`, `evOrder`, `evIdFloor`, `maxLayer`, `evRole`, `chaseRole`, `isNoteStart`
- fn (4): `schedInvalidate`, `compactEvents`, `evSeqFill`, `evIdFill`
- let (1): `evGen`

## core/song/transpose.js
REC3 part 2 (stage 3) — TRANSPOSE BY DEGREES (ED4), A TRACK INTO ANOTHER MODE (OWN1), TRANSPOSE BY SEMITONES (TF3, TF3b) — moved from recorder.js (which re-exports them — a facade).
- const (6): `editDegreeWhy`, `trackViewOfLayer`, `editTrackModeWhy`, `trDbg`, `editTransposeWhy`, `songTransposeWhy`
- fn (4): `editTrackMode`, `editTranspose`, `songTranspose`, `editDegreeSel`

## core/soundmods.js
CORE-7: THE DOOR FOR AN APP'S SOUND MODULES.
- const (1): `soundModOf`
- fn (1): `soundModAdd`

## core/state.js
(no head comment)
- const (103): `fx`, `fxIsScalar`, `CHAIN_ROLE`, `chainKeyOf`, `CHAIN_SOLO`, `CHAIN_TRACK`, `trackChainKeyOf`, `chainOwners`, `fxChainOf`, `fxVolReset`, `setFxParamAddr`, `setFxParamMode`, `setFxParamFixed`, `fxChainAdd`, `fxChainRemove`, `fxChainMove`, `setHandFn`, `handSide`, `setOwnPerHand`, `handOwn`, `handFnOf`, `roleHasTherm`, `roleHasFx`, `roleHasExpr`, `playsNotes`, `roleHasNotes`, `handActsOf`, `handActOf`, `setHandAct`, `setRectPref`, `setPinchFingers`, `VOICE_MODE_DEF`, `voiceMode`, `setVoiceMode`, `isLeadMode`, `setSplitRole`, `phoneHalves`, `setScaleId`, `setTonic`, `KEY_CENTS_MAX`, `setTonicCents`, `setARef`, `setTunedFrom`, `setChordMode`, `setChordModeSel`, `setSeventh`, `setLeadIdx`, `setChIdx`, `setBassIdx`, `setDrumKitIdx`, `setExprDisp`, `setChFitDeg`, `setExprBrightDisp`, `setLooperMsg`, `setLooperClear`, `setLatchDeg`, `setLatchOct`, `setChordFam`, `setChordVar`, `setLatchTy`, `setPhoneInstr`, `setCamFacing`, `setVideoRec`, `mirrored`, `flipX`, `setViewRect`, `sx`, `sy`, `setSplitOn`, `setOctReg`, `setBassOctReg`, `setChordOctReg`, `setRollOpen`, `setArrOpen`, `setArrFace`, `setRollWin`, `setRollSel`, `setRollSelNote`, `setRollSelMany`, `setRollPick`, `setRollBox`, `setRollDrag`, `setRollIns`, `setLaneRow0`, `setLaneDrag`, `ROLL_EDITABLE`, `setRollRole`, `setRollRow0`, `setRollRowsAll`, `setRollAut`, `setRollAutSel`, `setRollAutDrag`, `setRollBendSel`, `setRollBendDrag`, `setSecSel`, `setRollVolBars`, `rectOctReg`, `setRectOctReg`, `setVolFloor`, `setHoldFollows`, `setNightView`, `setGlowTint`, `setFxChain`
- let (52): `scaleId`, `aRef`, `tunedFrom`, `chordModeSel`, `chordModeVer`, `seventh`, `fxChains`, `exprDisp`, `chFitDeg`, `exprBrightDisp`, `looperMsg`, `looperClear`, `latchDeg`, `latchOct`, `chordFam`, `latchTy`, `phoneInstr`, `handFn`, `handActs`, `rectPref`, `pinchFingers`, `camFacing`, `videoRec`, `splitOn`, `SPLIT_ROLES`, `octReg`, `bassOctReg`, `chordOctReg`, `tonicCents`, `viewRect`, `rollOpen`, `rollBeat0`, `rollSpan`, `rollSel`, `arrOpen`, `arrFace`, `rollSelNote`, `rollSelMany`, `rollPick`, `rollDrag`, `rollRole`, `laneRow0`, `laneDrag`, `rollRowsAll`, `rollAut`, `rollBendSel`, `secSel`, `rollVolBars`, `volFloor`, `holdFollows`, `nightView`, `glowTint`
- → ./config.js (1): `FX_VOL`

## core/storens.js
CORE-11: THE PAGE'S STORAGE NAMESPACE.
- const (3): `STORE_NS`, `nsKey`, `nsDb`

## core/timbreload.js
TIM3a (RUN 4) — THE TIMBRE RECORDS, loaded ONCE when the module starts (top-level await, the scales.js pattern) from the generated bundle data/timbres.bundle.json (tools/timbre-bundle.mjs; the sour…
- const (5): `TIMBRE_RECORDS`, `timbreAll`, `timbreCheckDbg`, `timbreKnownId`, `timbreLoadReport`
- fn (1): `timbreAddSession`

## core/transport/clock.js
REC4 (stage 3) — THE TRANSPORT CLOCK: the transport state `loop` (tempo, metre, t0, playhead, the brace `rgn`), the song length, the brace math (songAt, rgnReps, braceClamp, rgnApply …), the metre …
- const (16): `clockWire`, `secPerBeat`, `beatNow`, `timeAt`, `secOf`, `beatsOf`, `songLenGrow`, `loop`, `songBeats`, `rgnLen`, `cycling`, `rgnReps`, `songAt`, `regionOn`, `METRES`, `SUBS`
- fn (15): `songLenRecalc`, `rgnApply`, `rgnSync`, `braceProbe`, `setRegionOn`, `braceTap`, `braceMove`, `braceSet`, `beatLevel`, `loopPos`, `setLoopBars`, `setLoopMetre`, `setLoopQuant`, `setLoopSub`, `setLoopBpm`
- let (1): `songLen`

## core/transport/scheduler.js
REC4 (stage 3) — THE SCHEDULER: replay cursors over the sorted prefix, the look-ahead window (scheduleLayers), releases at seams, the chase, «almost now» firing of solo and drone (fireNear), the me…
- const (2): `schedWire`, `chaseReset`
- fn (7): `clearPump`, `releaseLoopLayersAt`, `chaseFor`, `chaseNote`, `chasePlay`, `startTransport`, `seekTo`

## core/userstore.js
═══ ⛳ ХРАНИЛИЩЕ ФАЙЛОВ ПОЛЬЗОВАТЕЛЯ (слайс F6 плана «СТРОИ И ЛАДЫ ФАЙЛАМИ», HANDOFF) ═══ Строи, лады, палитры и наборы режимов аккордов, сделанные человеком, — записи формы v1 (те же, что в data/),…
- fn (3): `userAll`, `userPut`, `userDel`
- let (1): `backend`

## core/va-stub.js
Vercel Web Analytics queue stub — a classic script, not a module: calls made before the counter's script loads are queued.
- exports: none

## core/vision.js
(no head comment)
- const (18): `video`, `canvas`, `ctx`, `handFilesOf`, `handsMax`, `camHoldInfo`, `camLabel`, `modelInfo`, `visionOpts`, `VISION_DEF`, `lowInfo`, `pathInfo`, `pumpStats`, `setIdleSearchEvery`, `setOneHandSearchEvery`, `searchCadence`, `camStats`, `setCameraPick`
- fn (26): `initVision`, `initDetector`, `camHoldOf`, `startCamera`, `switchCamera`, `setHandsSink`, `pollFrame`, `camInfo`, `setHandsTracked`, `setModelDelegate`, `setCamFps`, `setDetectPath`, `setLowLight`, `pumpDbg`, `pumpStepDbg`, `detRunDbg`, `lowDbg`, `camSimDbg`, `camOpenDbg`, `camStatsDbg`, `cameraSwitch`, `cameraList`, `cameraPickInfo`, `cameraWatch`, `cameraWatchRetry`, `cameraWatchDbg`

## tools/probes/core/calpanel.js
CORE-1 CP4: a development panel for the calibration, no app UI and no console needed: run it, set the sliders, measure the wrist.
- fn (1): `mountCalPanel`

## tools/probes/core/data.js
PROBE1: the data rows — run by P.all in the browser AND by tools/probe-data.mjs in node (flag node).
- exports: none

## tools/probes/core/detect.js
LAT2 — hand detection: each camera frame once, the search schedule, the worker path.
- fn (3): `checkFrameOnce`, `checkSchedule`, `checkWorker`

## tools/probes/core/eng2.js
ENG2 (RUN 4): row «ENG2 engine readouts» (quick and all; reads only, ≈ 3 s).
- const (1): `engFeatures`
- fn (1): `checkEngReadouts`

## tools/probes/core/engine.js
AUD1a (RUN 3, 2026-10-16; docs/core/AUD1-design.md option C, review R1): THE ENGINE CONTEXT `E` and THE NODE CENSUS.
- fn (3): `checkEngineCtx`, `dumpCensus`, `checkCensus`

## tools/probes/core/files.js
PROBE1: Tunings-as-files probes: the F0 snapshot, naming, snapshot renewal, user files, Just intonation merge, bare modes, root alone.
- const (1): `SNAPSHOT_CHANGES`
- fn (9): `dumpScales`, `checkFiles`, `checkNames`, `renewSnapshot`, `checkUserDelete`, `checkUserChordModes`, `checkMerge`, `checkBare`, `checkRootAlone`

## tools/probes/core/fxcontract.js
AUD2b (RUN 3, 2026-10-16; docs/core/AUD1-design.md §7): GENERATED CONTRACT ROWS — one per effect of audio.FX_FACTORY (its keys, its order), each effect built ALONE by its own factory (`make(E)`) on…
- fn (1): `checkFx`

## tools/probes/core/gold.js
GOLD1: GOLDEN RENDERS — every built-in timbre (23 solo, 16 chord, 7 bass, 5 kits × 6 rows), the drone and the six effects at three settings, each rendered alone through the engine copy (render.gold…
- fn (4): `goldFeats`, `goldCmp`, `dumpGold`, `checkGold`

## tools/probes/core/guard.js
PROBE1: The console guard: window.P = api() — one probe at a time; its self-test runs inside row «write path (funnels)».
- const (1): `guardWire`
- fn (2): `api`, `guardSelfTest`

## tools/probes/core/hand.js
HAND1: SYNTHETIC HANDS → GESTURE FINGERPRINT.
- const (1): `GESTURE_ENV`
- fn (5): `dumpGesture`, `checkGesture`, `gestureEnvKeep`, `gestureEnvSet`, `gestureFxKeep`

## tools/probes/core/handcal.js
CORE-1 CP3: the live calibration service through the REAL processHands on the probe clock.
- fn (1): `checkHandCal`

## tools/probes/core/handprint.js
CORE-1 CP4: a performance that MOVES DEPTH, printed per app.
- fn (3): `dumpHandPrint`, `checkHandPrint`, `checkHandMap`

## tools/probes/core/handstats-calc.js
CORE-1 CP1: the sums of the guided measuring page (handstats.html).
- const (2): `WIN_MS`, `median`
- fn (8): `quant`, `robustSigma`, `handOf`, `emaSeries`, `tauSeries`, `windows`, `analyse`, `report`

## tools/probes/core/handstats.js
CORE-1 CP1: the guided hand measuring page.
- exports: none

## tools/probes/core/kit.js
PROBE1: Shared probe helpers: frames with a fallback timer, measures, the quick flag, the short render window, window keep/restore.
- const (7): `measReset`, `meas`, `frame`, `waitMs`, `PROBE_SHORT`, `setQuick`, `winKeep`
- fn (1): `winRestore`
- let (3): `MEAS`, `frameStalls`, `QUICK`

## tools/probes/core/lat.js
PROBE1: LAT1 latency meter probe.
- fn (5): `checkLatency`, `checkLatSwitches`, `checkLowLight`, `checkCamRestore`, `checkCamStart`

## tools/probes/core/pack.js
PACK1 (RUN 3, 2026-10-16): packs and offline licence keys IN THE PAGE (Chrome's WebCrypto — the node row «PACK1 packs and licence keys (core)» checks the same code in node): the committed TEST keys…
- fn (1): `checkPack`

## tools/probes/core/pool.js
POOL1 (RUN 4, ENG2 review E2): the chord pool grows on demand.
- fn (1): `checkPool`

## tools/probes/core/probedata.js
⛳ ПРОБЫ ДАННЫХ — ЧАСТЬ ПРОБЫ, КОТОРОЙ НЕ НУЖНЫ НИ БРАУЗЕР, НИ КАМЕРА, НИ ЗВУК (слайс «быстрые пробы»).
- const (21): `keyless`, `isUserId`, `SCALES`, `TUNINGS`, `CHORD_FAM_SETS`, `userCount`, `tagOf`, `isTert`, `legacyChordNotesStr`, `preF3RegWord`, `preF3RegWordFull`, `preF3RootName`, `preF3ChordNotesStr`, `preF3NoteLbl`, `PRE_T7_SETS`, `preT7ChordUnit`, `A4_SET`, `PRINT_MAX`, `OLD`, `allViews`, `KEEP_MAX`
- fn (25): `check`, `checkData`, `checkPitch`, `checkView`, `drone`, `checkUntyped`, `checkStack`, `checkBehaviour`, `checkDegrees`, `checkModeMap`, `legacyChordLabel`, `legacyChordNotesRef`, `preF3StepName`, `preF3RowLabel`, `preF3ChordLabel`, `preF3AxisLbl`, `preF4Status`, `preT7ChordNotesAt`, `preT7ChordNotes`, `legacyLeadFreq`, `legacyBassFreq`, `legacyChordNotes`, `sweep`, `canon`, `snapViews`

## tools/probes/core/profile.js
C0 (RUN 6): row «C0 profile round trip» (quick and all; no sound, no capture).
- fn (1): `checkProfile`

## tools/probes/core/rows.js
PROBE1: the ROW REGISTRY — every probe row registers itself next to its probe; P.all / P.quick (probes/run.js) and the node data runner (tools/probe-data.mjs, rows flagged node) list them from here.
- fn (5): `row`, `family`, `rows`, `rowProblems`, `rowCheck`

## tools/probes/core/run.js
PROBE1: P.all / P.quick / P.orderCheck — runs every registered row (probes/rows.js) in order, with the state guard between rows.
- const (1): `runWire`
- fn (6): `material`, `songPrint`, `all`, `quick`, `night`, `orderCheck`

## tools/probes/core/sound.js
SND-F1: probes of the Night prototype's sounds — the Firefly timbre, the Night forest room, our dynamics (Glue, safety Limiter).
- fn (7): `checkFirefly`, `checkForest`, `checkDynamics`, `checkMasterPath`, `checkDynLive`, `checkFreezeParity`, `checkTimbreIds`

## tools/probes/core/timbres.js
TIM3 (RUN 4): timbres as data — the proof that nothing changes.
- const (1): `PRINT_RATE`
- fn (5): `timbreSnapshotAll`, `dumpTimbres`, `checkTimbresBefore`, `checkTimbreRecords`, `checkFullUntouched`

## tools/probes/core/userfiles.js
═══ ⛳ ФАЙЛЫ ПОЛЬЗОВАТЕЛЯ — КОНСОЛЬ (слайс F6 плана «СТРОИ И ЛАДЫ ФАЙЛАМИ», HANDOFF) ═══ Строи, лады, палитры и наборы режимов аккордов, сделанные человеком, ставятся и снимаются из консоли (интерфе…
- fn (10): `install`, `list`, `remove`, `exportFile`, `storeUnchecked`, `example`, `brokenExample`, `chordModesExample`, `installChordModesExample`, `installExample`

## tools/probes/core/vis.js
VIS1a (RUN 6, docs/core/VIS1-design.md §7): row «VIS1a stack and bus» (quick and all; no sound).
- fn (1): `checkVisStack`

## tools/probes/full.js
⛳ ПРОБА УНИВЕРСАЛЬНОЙ МОДЕЛИ СТРОЯ — консольный инструмент (как ухо-проба render.js: R.aud/R.live), НЕ часть приложения.
- fn (1): `install`
- → ./core/detect.js (3): `checkFrameOnce`, `checkSchedule`, `checkWorker`
- → ./core/eng2.js (1): `checkEngReadouts`
- → ./core/engine.js (3): `checkEngineCtx`, `checkCensus`, `dumpCensus`
- → ./core/files.js (10): `dumpScales`, `checkFiles`, `checkNames`, `SNAPSHOT_CHANGES`, `renewSnapshot`, `checkUserDelete`, `checkUserChordModes`, `checkMerge`, `checkBare`, `checkRootAlone`
- → ./core/fxcontract.js (1): `checkFx`
- → ./core/gold.js (2): `dumpGold`, `checkGold`
- → ./core/guard.js (1): `api`
- → ./core/hand.js (2): `dumpGesture`, `checkGesture`
- → ./core/handcal.js (1): `checkHandCal`
- → ./core/handprint.js (3): `dumpHandPrint`, `checkHandPrint`, `checkHandMap`
- → ./core/lat.js (5): `checkLatency`, `checkLatSwitches`, `checkLowLight`, `checkCamRestore`, `checkCamStart`
- → ./core/pack.js (1): `checkPack`
- → ./core/pool.js (1): `checkPool`
- → ./core/probedata.js (10): `check`, `checkData`, `checkPitch`, `checkView`, `drone`, `checkUntyped`, `checkStack`, `checkBehaviour`, `checkDegreesData`, `checkModeMap`
- → ./core/profile.js (1): `checkProfile`
- → ./core/run.js (4): `material`, `all`, `quick`, `orderCheck`
- → ./core/sound.js (7): `checkTimbreIds`, `checkFirefly`, `checkForest`, `checkDynamics`, `checkDynLive`, `checkFreezeParity`, `checkMasterPath`
- → ./core/timbres.js (3): `checkTimbresBefore`, `dumpTimbres`, `checkTimbreRecords`
- → ./core/vis.js (1): `checkVisStack`
- → ./full/autosave.js (1): `checkAutosave`
- → ./full/cmd.js (3): `checkValueTripwire`, `checkCommands`, `checkJournal`
- → ./full/edit.js (9): `checkSoloEdit`, `checkSelect`, `checkPaste`, `checkQuant`, `checkDegrees`, `checkBend`, `checkBendCurve`, `checkTrackMode`, `checkVolBars`
- → ./full/freeze.js (9): `checkRepeat`, `checkQueue`, `checkFreezeQueue`, `checkAutoFreeze`, `checkLiveIsolation`, `freezeCost`, `checkRevAgree`, `checkChunks`, `checkSwap`
- → ./full/history.js (3): `checkUndoClear`, `checkHistory`, `checkSections`
- → ./full/ids.js (1): `checkEventIds`
- → ./full/key.js (5): `dumpSongPrint`, `checkSongPrint`, `checkKeyKeep`, `checkOneOne`, `checkTranspose`
- → ./full/seed.js (5): `checkWrite`, `checkSeed`, `checkFrozen`, `seed`, `song`
- → ./full/song1.js (1): `checkSongRecords`
- → ./full/song2.js (2): `checkSongFile2`, `dumpSong`
- → ./full/songfile.js (2): `checkSongFile`, `checkSongOpenUndo`
- → ./full/tim3d.js (1): `checkOwnTimbres`
- → ./full/tuning.js (13): `checkSound`, `checkRows`, `checkRowFix`, `checkHl`, `tracks`, `checkRules`, `checkScroll`, `checkLabels`, `checkSong`, `checkTypes`, `checkModes`, `checkPure`, `checkOut`
- → ./full/window.js (5): `checkMixer`, `checkPan`, `checkArrange`, `checkTrackLook`, `checkTracks`

## tools/probes/full/autosave.js
AUTOSAVE1 (RUN 3, 2026-10-16): the song kept on this device by itself — through the real scheduler (autosave.asTick on the probe's clock, written at once instead of in an idle moment), the real but…
- fn (1): `checkAutosave`

## tools/probes/full/cmd.js
CMD1 (RUN 5): the history's tripwire compares VALUES (CMD1a), tracks keep their ids through the song file (CMD1b, v7), every history step is a command serialised by ids and parsed back (CMD1c), app…
- fn (3): `checkValueTripwire`, `checkCommands`, `checkJournal`

## tools/probes/full/edit.js
PROBE1: Track-editor probes: solo editing, several notes, paste, quantise, degrees, bend curve and shapes, track into another mode, volume bars.
- fn (10): `checkSoloEdit`, `checkSelect`, `checkPaste`, `edKit`, `checkQuant`, `checkDegrees`, `checkBend`, `checkBendCurve`, `checkTrackMode`, `checkVolBars`

## tools/probes/full/freeze.js
PROBE1: Render and freeze probes: repeatability, the render queue, AF1, AF3, AF5, LR1, AF6b, AF2, freeze cost.
- fn (9): `checkRepeat`, `checkQueue`, `checkFreezeQueue`, `checkAutoFreeze`, `checkLiveIsolation`, `freezeCost`, `checkRevAgree`, `checkChunks`, `checkSwap`

## tools/probes/full/history.js
PROBE1: Song-edit probes: sections (ED6), the one history (ED7), undo after clear (ED7-fix2).
- fn (3): `checkUndoClear`, `checkHistory`, `checkSections`

## tools/probes/full/ids.js
IDS1 (RUN 3, 2026-10-16): every event of the song has a PERMANENT id (song/store.js evIdFill; rule #37) — unique, a positive integer, kept by edits that keep the object, by ↶ / ↷ (the same objects …
- fn (1): `checkEventIds`

## tools/probes/full/key.js
PROBE1: Tonic-freeze probes: the song sound fingerprint (TF0), keys kept (TF2), transpose (TF3), the 1/1 anchor (TF5).
- const (1): `liveEnv`
- fn (5): `dumpSongPrint`, `checkSongPrint`, `checkKeyKeep`, `checkOneOne`, `checkTranspose`

## tools/probes/full/seed.js
PROBE1: The test song (P.seed), the demo song (P.song), and the rows that check what they wrote (write path, seed notes, frozen seed bass).
- const (2): `SEED_FROZEN_EXPECT`, `seedFrozenSamples`
- fn (5): `checkWrite`, `checkSeed`, `checkFrozen`, `seed`, `song`
- let (1): `SEED_REC`

## tools/probes/full/song1.js
SONG1 (RUN 3, 2026-10-16): a song carries copies of the person's own tunings / modes it uses (rule #37) — so it opens on any device.
- fn (1): `checkSongRecords`

## tools/probes/full/song2.js
SONG2 (RUN 3, 2026-10-16): the demo song is a FILE (data/songs/triphop.json) and P.song opens it; the code generator stays a probe tool.
- fn (2): `dumpSong`, `checkSongFile2`

## tools/probes/full/songfile.js
SAVE1 (DAY run 2026-10-16): Save → Open of a song file, through the real ui doors (ui.songSaveText / ui.songOpenText — the same code the buttons run, minus the browser's download and file picker).
- fn (2): `checkSongFile`, `checkSongOpenUndo`

## tools/probes/full/tim3d.js
TIM3d (RUN 4): row «TIM3d own timbres and song copies» (quick and all).
- fn (1): `checkOwnTimbres`

## tools/probes/full/tuning.js
PROBE1: Tuning and editor-row probes: pitch from the tuning index, editor rows, highlights, chord rules and labels, out-of-mode pitches, song integrity, chord types and modes.
- fn (13): `checkSound`, `checkRows`, `checkRowFix`, `checkHl`, `tracks`, `checkRules`, `checkScroll`, `checkLabels`, `checkSong`, `checkTypes`, `checkModes`, `checkPure`, `checkOut`

## tools/probes/full/window.js
PROBE1: Arrangement-window and mixer probes: every track reachable, AR1, MX1, MX2, AR2.
- fn (5): `checkMixer`, `checkPan`, `checkArrange`, `checkTrackLook`, `checkTracks`

## tools/probes/jam.js
LIGHT-2/3: the probe entry of the Light page (?probe): its own rows behind its own small lock (core's console guard imports the auto-freeze and autosave, Full's code — Light's page must load none, …
- const (2): `all`, `api`
- fn (2): `light`, `install`
- → ./jam/alone.js (1): `checkLightAlone`
- → ./jam/bars.js (1): `checkLightBars`
- → ./jam/calib.js (1): `checkLightCalib`
- → ./jam/cards.js (1): `checkLightCards`
- → ./jam/clip.js (1): `checkLightClip`
- → ./jam/controls.js (1): `checkLightControls`
- → ./jam/feel.js (1): `checkLightFeel`
- → ./jam/hands.js (1): `checkLightHands`
- → ./jam/install.js (1): `checkLightInstall`
- → ./jam/learn.js (1): `checkLightLearn`
- → ./jam/listen.js (1): `checkJamListen`
- → ./jam/perhand.js (1): `checkLightPerHand`
- → ./jam/songs.js (1): `checkLightSongs`
- → ./jam/spelling.js (1): `checkLightNames`
- → ./jam/start.js (1): `checkLightStart`
- → ./jam/texts.js (1): `checkLightTexts`
- → ./jam/timbres.js (1): `checkLightTimbres`

## tools/probes/jam/alone.js
LIGHT-3 row «LIGHT on its own» (the founder: «only what it really has; nothing hidden, nothing unused loaded»), measured in the running page — runs FIRST, before any row that imports core's gesture…
- fn (1): `checkLightAlone`

## tools/probes/jam/bars.js
LIGHT-3 row «LIGHT bars and one axis»: the four effect bars (DLY VIB TRM BRT, one per finger, in the chain's order) and REV exist and rest hidden with no hand in view; ONE axis per effect in the li…
- fn (1): `checkLightBars`

## tools/probes/jam/calib.js
LIGHT-4 row «LIGHT hand setup»: (1) offered once — with no setup kept and never offered, the offer shows; a second call does not; (2) the routine on a synthetic hand held still at its nearest point…
- fn (1): `checkLightCalib`

## tools/probes/jam/cards.js
LIGHT-5b row «LIGHT cards, flare, bars in the clip»: (1) the iPhone's home-screen card has its title, text and drawn picture; the privacy line stands on the start page (LIGHT-32: the teaching cards…
- fn (1): `checkLightCards`

## tools/probes/jam/clip.js
LIGHT-5 row «LIGHT clip»: (1) the format — MP4 first (the founder): where the browser records MP4 the clip is MP4; the order puts every MP4 ahead of WebM (CONTROL: a list with WebM first would not)…
- fn (1): `checkLightClip`

## tools/probes/jam/controls.js
LIGHT-3b row «LIGHT controls and menus»: with no hand in view the controls show (variant B) and read the live state (the key and A4, the scale, the sound); each sheet holds what it must (12 keys an…
- fn (1): `checkLightControls`

## tools/probes/jam/feel.js
LIGHT-13 row «LIGHT rings, pinch, pads, scales»: (1) the pinch distances: a right hand whose ring finger stands 0.26 and little finger 0.28 from the thumb (in Full's palm units) sounds both — CONTR…
- fn (1): `checkLightFeel`

## tools/probes/jam/hands.js
LIGHT-3 row «LIGHT hands = core hands»: Light's hands (apps/jam/gestures.js, a cut copy of core's) must make EXACTLY the note calls core's gesture machine makes on the same synthetic hands — the so…
- fn (1): `checkLightHands`

## tools/probes/jam/install.js
LIGHT-22 row «LIGHT install»: (1) without the browser's offer (and not an iPhone) the button stays hidden; (2) with an offer it shows, named in the language; (3) a dismissed offer saves nothing; an…
- fn (1): `checkLightInstall`

## tools/probes/jam/learn.js
LIGHT-30 row «LIGHT in-play lesson»: (1) the law on an acted hand with its own clock: the four steps pass in order and end; nothing passes without the action (CONTROL: an idle hand sees no step pas…
- fn (1): `checkLightLearn`

## tools/probes/jam/listen.js
JAM-1 row «JAM listening»: the app's own path from a heard spectrum to the note field, without a microphone — spectra built here (a C major progression, then A minor), fed through listen.js's step …
- const (3): `C_MAJ`, `A_MIN`, `D_DOR`
- fn (3): `spectrum`, `feed`, `checkJamListen`

## tools/probes/jam/perhand.js
LIGHT-6b row «LIGHT each hand its own reverb»: with both hands playing notes, (1) the left hand's voices go to the second solo head and the right hand's to the live one (the engine's router at each…
- fn (1): `checkLightPerHand`

## tools/probes/jam/songs.js
LIGHT-19 / LIGHT-21 row «LIGHT song links»: (0) the format's rules hold (validateSongs against what Light offers: every published id opens, every sound and scale offered, groups offered, no alias c…
- fn (1): `checkLightSongs`

## tools/probes/jam/spelling.js
LIGHT-23 row «LIGHT note names»: every scale Light offers in all 12 keys, spelled by theory (apps/jam/spelling.js via names.js): (1) every name sounds as its note (letter + accidentals = the pitch …
- fn (1): `checkLightNames`

## tools/probes/jam/start.js
LIGHT-2/3 row «LIGHT start and profile»: after ▶ the page runs in Light's profile through Light's own doors — its first mood (minor pentatonic), its one timbre (SuperSaw), key A, the playing hand r…
- fn (1): `checkLightStart`

## tools/probes/jam/texts.js
LIGHT-6 row «LIGHT eight languages»: (1) every Light text key has a text in each of the eight languages, and so do the shared start messages on Light's page; (2) every key the page names ([data-i18…
- fn (1): `checkLightTexts`

## tools/probes/jam/timbres.js
LIGHT-11 row «LIGHT timbres»: (1) fourteen timbres to pick, Light's six own records installed for the session (pack ids «light/…», none refused by core's bounds); (2) every timbre and group named i…
- fn (1): `checkLightTimbres`

## tools/probes/light.js
LIGHT-2/3: the probe entry of the Light page (?probe): its own rows behind its own small lock (core's console guard imports the auto-freeze and autosave, Full's code — Light's page must load none, …
- const (2): `all`, `api`
- fn (2): `light`, `install`
- → ./light/alone.js (1): `checkLightAlone`
- → ./light/bars.js (1): `checkLightBars`
- → ./light/calib.js (1): `checkLightCalib`
- → ./light/cards.js (1): `checkLightCards`
- → ./light/clip.js (1): `checkLightClip`
- → ./light/controls.js (1): `checkLightControls`
- → ./light/feel.js (1): `checkLightFeel`
- → ./light/hands.js (1): `checkLightHands`
- → ./light/install.js (1): `checkLightInstall`
- → ./light/learn.js (1): `checkLightLearn`
- → ./light/perhand.js (1): `checkLightPerHand`
- → ./light/songs.js (1): `checkLightSongs`
- → ./light/spelling.js (1): `checkLightNames`
- → ./light/start.js (1): `checkLightStart`
- → ./light/texts.js (1): `checkLightTexts`
- → ./light/timbres.js (1): `checkLightTimbres`

## tools/probes/light/alone.js
LIGHT-3 row «LIGHT on its own» (the founder: «only what it really has; nothing hidden, nothing unused loaded»), measured in the running page — runs FIRST, before any row that imports core's gesture…
- fn (1): `checkLightAlone`

## tools/probes/light/bars.js
LIGHT-3 row «LIGHT bars and one axis»: the four effect bars (DLY VIB TRM BRT, one per finger, in the chain's order) and REV exist and rest hidden with no hand in view; ONE axis per effect in the li…
- fn (1): `checkLightBars`

## tools/probes/light/calib.js
LIGHT-4 row «LIGHT hand setup»: (1) offered once — with no setup kept and never offered, the offer shows; a second call does not; (2) the routine on a synthetic hand held still at its nearest point…
- fn (1): `checkLightCalib`

## tools/probes/light/cards.js
LIGHT-5b row «LIGHT cards, flare, bars in the clip»: (1) the iPhone's home-screen card has its title, text and drawn picture; the privacy line stands on the start page (LIGHT-32: the teaching cards…
- fn (1): `checkLightCards`

## tools/probes/light/clip.js
LIGHT-5 row «LIGHT clip»: (1) the format — MP4 first (the founder): where the browser records MP4 the clip is MP4; the order puts every MP4 ahead of WebM (CONTROL: a list with WebM first would not)…
- fn (1): `checkLightClip`

## tools/probes/light/controls.js
LIGHT-3b row «LIGHT controls and menus»: with no hand in view the controls show (variant B) and read the live state (the key and A4, the scale, the sound); each sheet holds what it must (12 keys an…
- fn (1): `checkLightControls`

## tools/probes/light/feel.js
LIGHT-13 row «LIGHT rings, pinch, pads, scales»: (1) the pinch distances: a right hand whose ring finger stands 0.26 and little finger 0.28 from the thumb (in Full's palm units) sounds both — CONTR…
- fn (1): `checkLightFeel`

## tools/probes/light/hands.js
LIGHT-3 row «LIGHT hands = core hands»: Light's hands (apps/light/gestures.js, a cut copy of core's) must make EXACTLY the note calls core's gesture machine makes on the same synthetic hands — the …
- fn (1): `checkLightHands`

## tools/probes/light/install.js
LIGHT-22 row «LIGHT install»: (1) without the browser's offer (and not an iPhone) the button stays hidden; (2) with an offer it shows, named in the language; (3) a dismissed offer saves nothing; an…
- fn (1): `checkLightInstall`

## tools/probes/light/lab-analyse.js
(no head comment)
- const (8): `AN`, `palm`, `handSize`, `CLAP`, `TAP`, `lowY`, `pinchRatio`, `median`
- fn (12): `makeClick`, `findClick`, `medianAbs`, `findClap`, `clickHeard`, `analyse`, `clapNew`, `clapStep`, `tapNew`, `tapStep`, `pinchNew`, `pinchStep`
- → ../../../core/config.js (2): `PINCH_ON`, `PINCH_OFF`

## tools/probes/light/lab-tap-worklet.js
LATENCY LAB — the microphone tap: blocks of 1024 samples with the frame of their first sample (the context's clock, the same clock the click is started on).
- exports: none

## tools/probes/light/lab.js
LIGHT-12i — THE LATENCY LAB INSIDE LIGHT (address ?probe&lab; development only — a shipped page has no probes).
- const (1): `labDbg`
- fn (1): `labInstall`

## tools/probes/light/learn.js
LIGHT-30 row «LIGHT in-play lesson»: (1) the law on an acted hand with its own clock: the four steps pass in order and end; nothing passes without the action (CONTROL: an idle hand sees no step pas…
- fn (1): `checkLightLearn`

## tools/probes/light/perhand.js
LIGHT-6b row «LIGHT each hand its own reverb»: with both hands playing notes, (1) the left hand's voices go to the second solo head and the right hand's to the live one (the engine's router at each…
- fn (1): `checkLightPerHand`

## tools/probes/light/songs.js
LIGHT-19 / LIGHT-21 row «LIGHT song links»: (0) the format's rules hold (validateSongs against what Light offers: every published id opens, every sound and scale offered, groups offered, no alias c…
- fn (1): `checkLightSongs`

## tools/probes/light/spelling.js
LIGHT-23 row «LIGHT note names»: every scale Light offers in all 12 keys, spelled by theory (apps/light/spelling.js via names.js): (1) every name sounds as its note (letter + accidentals = the pitc…
- fn (1): `checkLightNames`

## tools/probes/light/start.js
LIGHT-2/3 row «LIGHT start and profile»: after ▶ the page runs in Light's profile through Light's own doors — its first mood (minor pentatonic), its one timbre (SuperSaw), key A, the playing hand r…
- fn (1): `checkLightStart`

## tools/probes/light/texts.js
LIGHT-6 row «LIGHT eight languages»: (1) every Light text key has a text in each of the eight languages, and so do the shared start messages on Light's page; (2) every key the page names ([data-i18…
- fn (1): `checkLightTexts`

## tools/probes/light/timbres.js
LIGHT-11 row «LIGHT timbres»: (1) fourteen timbres to pick, Light's six own records installed for the session (pack ids «light/…», none refused by core's bounds); (2) every timbre and group named i…
- fn (1): `checkLightTimbres`

## tools/probes/night.js
SPLIT-2: the probe entry of the Night page: its own rows and the core rows flagged for both pages.
- const (2): `night`, `api`
- fn (1): `install`
- → ./core/engine.js (3): `checkEngineCtx`, `checkCensus`, `dumpCensus`
- → ./core/gold.js (2): `dumpGold`, `checkGold`
- → ./core/hand.js (2): `dumpGesture`, `checkGesture`
- → ./core/handcal.js (1): `checkHandCal`
- → ./core/handprint.js (3): `dumpHandPrint`, `checkHandPrint`, `checkHandMap`
- → ./core/profile.js (1): `checkProfile`
- → ./core/run.js (1): `material`
- → ./core/timbres.js (2): `checkTimbresBefore`, `dumpTimbres`
- → ./core/vis.js (1): `checkVisStack`
- → ./night/audio1.js (1): `checkBedNull`
- → ./night/audio2.js (1): `checkRainHands`
- → ./night/audio3.js (1): `checkNightLab`
- → ./night/audio4.js (1): `checkPianoLight`
- → ./night/bed.js (1): `checkNightBed`
- → ./night/calib.js (1): `checkNightCalib`
- → ./night/cards.js (1): `checkNightCards`
- → ./night/core25.js (1): `checkNightGlowTint`
- → ./night/forest.js (2): `checkForestRoom`, `checkBackgrounds`
- → ./night/forest2.js (5): `checkForestToday`, `checkForestFull`, `checkForestClear`, `checkForestLost`, `checkForestLevels`
- → ./night/forest2e.js (1): `checkForestApart`
- → ./night/forestcull.js (1): `checkForestCull`
- → ./night/lean.js (2): `checkNightLean`, `checkQuietFloor`
- → ./night/learn.js (1): `checkNightLearn`
- → ./night/life.js (2): `checkNightLife`, `checkNightContextLost`
- → ./night/night.js (1): `checkSoloFirefly`
- → ./night/nightguard.js (2): `checkNightUntouched`, `dumpNight`
- → ./night/nightmigrate.js (1): `checkNightMigrate`
- → ./night/nightprofile.js (1): `checkNightProfile`
- → ./night/perf2.js (1): `checkPerfInvisible`
- → ./night/pixels.js (2): `checkNightPixels`, `checkNightDetailedGuard`
- → ./night/rain10.js (1): `checkRain10`
- → ./night/rain4.js (1): `checkForestBed`
- → ./night/rain4e.js (1): `checkRainClicks`
- → ./night/rain5.js (1): `checkRainQuads`
- → ./night/rain6.js (1): `checkRainFx`
- → ./night/rain6b.js (1): `checkRainStreet`
- → ./night/rain7.js (1): `checkRain7`
- → ./night/rainnature.js (1): `checkRainNature`
- → ./night/rainroom.js (1): `checkRainRoom`
- → ./night/release1b.js (1): `checkRelease1B`
- → ./night/release1w.js (1): `checkRelease1W`
- → ./night/roomswitch.js (1): `checkNightRoomSwitch`
- → ./night/scales.js (1): `checkNightScales`
- → ./night/speed12.js (1): `checkSpeedPar`
- → ./night/stream.js (1): `checkNightStream`
- → ./night/testroom.js (3): `testRoomInstall`, `testRoomRemove`, `testRoomMode`
- → ./night/ui1.js (1): `checkNightLabels`

## tools/probes/night/audio1.js
AUDIO-1 — «RAIN bed null test» (slow): the rain's bed made cheaper BY STRUCTURE only, each change proven audibly identical offline.
- const (2): `NULL`, `nullPass`
- default (1): `default`
- fn (2): `nullOf`, `checkBedNull`

## tools/probes/night/audio2.js
AUDIO-2 — «RAIN hand events and the bed» (slow): the founder hears the rain's sound drop out, often when a hand enters or leaves the frame.
- const (1): `HAND`
- default (1): `default`
- fn (1): `checkRainHands`

## tools/probes/night/audio3.js
AUDIO-3 — «NIGHT audio lab» (slow, development edition): the founder's tools for the rain's dropouts work in the rain with its music playing: the lab opens; the render-timing probe reports; «Record…
- default (1): `default`
- fn (1): `checkNightLab`

## tools/probes/night/audio4.js
AUDIO-4 — «RAIN bed piano lighter» (slow): the founder found the dropouts with the audio lab — every part on except the bed's PIANO, and they went away.
- const (1): `A4`
- default (1): `default`
- fn (1): `checkPianoLight`

## tools/probes/night/bed.js
NIGHT-3 stage 4: row «NIGHT music bed» (P.night).
- fn (1): `checkNightBed`

## tools/probes/night/bedsw.js
NIGHT-4: the music bed's A/B switch, dev only.
- fn (1): `mountBedSwitch`

## tools/probes/night/calib.js
NIGHT-2 stage 2: row «NIGHT calibration screens» (quick; the probe clock through the REAL processHands, an injected store and camera: no real key is touched).
- fn (1): `checkNightCalib`

## tools/probes/night/cards.js
NIGHT-7: row «NIGHT first cards» — the four first cards: they open, each has its title, text and drawn picture in both languages (no left-over {name}); Next walks them and the last closes them, cal…
- fn (1): `checkNightCards`

## tools/probes/night/core25.js
CORE-25 — «NIGHT hands follow the room»: in the rain the hands' lit firefly and the note field's glow were still the forest's lime (core drew a cached token).
- fn (1): `checkNightGlowTint`

## tools/probes/night/forest.js
VIS1c (RUN 6, Night plan §10, review 2026-10-17): two rows (quick and all).
- fn (20): `checkForestRoom`, `checkBackgrounds`, `checkForestPicture`, `checkNightCycle`, `checkForestResponse`, `checkForestDetail`, `checkForestRare`, `checkForestLevels`, `checkForestAnswers`, `checkForestMelody`, `checkForestFloor`, `checkForestStream`, `checkForestWood`, `checkForestFlies`, `checkForestGust`, `checkForestCanopy`, `checkForestPaint`, `checkForestMemo`, `checkForestHidden`, `checkForestGroundWater`

## tools/probes/night/forest2.js
FOREST-2 — the forest's objects made natural behind the address word ?forest=new.
- const (7): `FOREST2_VIEWS`, `FULL_RULE`, `MOVE`, `VIS_RULE`, `ALL_BUT_GRASS`, `VARIANTS`, `forestCensusDbg`
- fn (18): `geoPrint`, `progPrint`, `vegCover`, `groundDetail`, `vegMeshes`, `forestFrames`, `forestShared`, `dumpForestToday`, `checkForestToday`, `forest1Ferns`, `checkForestFull`, `plantCuts`, `checkForestClear`, `forestCensus`, `censusCompare`, `spruceCensus`, `checkForestLost`, `checkForestLevels`

## tools/probes/night/forest2e.js
FOREST-2e — «FOREST plants apart» (drawn): the founder saw a young spruce and a big fern grow from almost the same spot on the left, their textures merged.
- default (1): `default`
- fn (1): `checkForestApart`

## tools/probes/night/forestcull.js
FOREST-2e — THE CULL'S MAP AND PROOF (a probe module; the tool tools/forest-cull.mjs runs it through forest-snap --eval, the row below a light part).
- const (5): `CULL_SHAPES`, `MARGIN`, `MAP_POSES`, `JITTER`, `CULL_NOISE`
- default (1): `default`
- fn (4): `cullPoses`, `cullMap`, `cullProof`, `checkForestCull`

## tools/probes/night/forestvis.js
FOREST-2c — THE FOREST'S VISIBILITY MAP (a probe tool, no row): what a player actually sees from the fixed camera, per object, in pixels.
- fn (1): `forestVisMap`

## tools/probes/night/headroom-calc.js
NIGHT-1: the headroom page's sums, pure (runs in node: tools/probe-data.mjs, row «NIGHT-1 headroom sums»).
- const (10): `FORMAT`, `round`, `quantumUs`, `usPerQuantum`, `loadPct`, `minOf`, `median`, `dB`, `amp`, `worst`
- fn (9): `nextBallast`, `freeRange`, `tailTimes`, `envelope`, `residualDb`, `partials`, `partialSeconds`, `prerender`, `report`

## tools/probes/night/headroom-worklet.js
NIGHT-1: the measuring page's processors, dev only.
- exports: none

## tools/probes/night/headroom.js
NIGHT-1 stage 1: Night's sound headroom, dev only.
- const (7): `stopCamera`, `openCamera`, `setBase`, `CONDS`, `PLAN`, `snapshot`, `reportOf`
- fn (16): `sharedParts`, `bedCost`, `noteCost`, `passages`, `tails`, `tailProfile`, `whatIfs`, `lab`, `prerender`, `buffers`, `calibrate`, `plainPasses`, `realtime`, `phoneOffline`, `deepOffline`, `mountHeadroom`

## tools/probes/night/lean.js
NIGHT-1 stage 2: row «NIGHT lean path» (P.night; slow: offline renders).
- fn (2): `checkNightLean`, `checkQuietFloor`

## tools/probes/night/learn.js
NIGHT-17 stage 3 — row «NIGHT in-play lesson» (Light's LIGHT-30/31 row, on Night's own copy).
- fn (1): `checkNightLearn`

## tools/probes/night/life.js
NIGHT-11 part 1 — rows «NIGHT phone lifecycle» and «NIGHT context lost» (the audit's W1, W2, W3, W6), on the running app.
- fn (2): `checkNightLife`, `checkNightContextLost`

## tools/probes/night/night.js
C4a (RUN 6, Night plan §4.1, §10): row «C4a solo Firefly» (quick and all; three short offline renders through the engine copy).
- const (2): `NIGHT_TIMBRES`, `NIGHT_SET`
- fn (15): `checkSoloFirefly`, `kLoud`, `clickOf`, `checkNightTimbres`, `checkNightShell`, `checkNightDepth`, `checkNightAmbience`, `checkNightSet`, `checkNightFx`, `checkNightFxTimbres`, `checkNightStress`, `checkNightDepthLoud`, `checkNightBars`, `checkNightLowPower`, `checkNightVolume`

## tools/probes/night/nightguard.js
SPLIT-2: row «NIGHT untouched» — the mirror of «FULL untouched»: a change elsewhere must not move this app.
- fn (2): `dumpNight`, `checkNightUntouched`

## tools/probes/night/nightmigrate.js
SPLIT-2: row «NIGHT migrate»: old setting names move to the new ones, are removed, a new value wins over an old one, a second run changes nothing.
- fn (1): `checkNightMigrate`

## tools/probes/night/nightprofile.js
SPLIT-2: row «NIGHT profile round trip» on Night's page: the checks of C0 that need Night's record, its shell and its CSS (they ran on the one page before the split, word for word).
- fn (1): `checkNightProfile`

## tools/probes/night/perf2.js
PERF-2 / PERF-4 — «PERF invisible» (drawn, slow): every optimisation applied only because it changes nothing the eye can see, proved by the host's exact A/B (sceneSnapDbg: one scene state rendered …
- default (1): `default`
- fn (1): `checkPerfInvisible`

## tools/probes/night/pixels.js
NIGHT-11 part 5 — rows «NIGHT pixel budget» and «NIGHT Detailed guard», on the running app with the forest open.
- fn (2): `checkNightPixels`, `checkNightDetailedGuard`

## tools/probes/night/rain10.js
RAIN-10 — «RAIN-10 people, cars and the tram» (drawn): the founder saw people float, look alike, a dark square fly along the street, cars as boxes, people through the trunks and crowns.
- fn (1): `checkRain10`

## tools/probes/night/rain4.js
RAIN-4 — «RAIN forest bed unchanged»: the forest's music bed v2 rendered offline (bed2Plan, the worklet for real; Still, Drift, Glimmer, 20 s at 48 kHz, the live view) equals, sample for sample, th…
- fn (1): `checkForestBed`

## tools/probes/night/rain4e.js
RAIN-4e — «RAIN bed no clicks»: the founder heard «strange short sounds on top of the bed».
- const (1): `CLICK`
- default (1): `default`
- fn (2): `clicksOf`, `checkRainClicks`

## tools/probes/night/rain5.js
RAIN-5b — «RAIN no quad edges»: the founder saw square fields round the flying scraps (a sprite's quad showing under a wide focus blur).
- fn (1): `checkRainQuads`

## tools/probes/night/rain6.js
RAIN-6 — «RAIN effects hand» (drawn): in the rain, through the REAL effect parameters the other hand moves (the Night chain's Echo amount and Warm ↔ Bright tilt; the shell publishes them each frame…
- default (1): `default`
- fn (1): `checkRainFx`

## tools/probes/night/rain6b.js
RAIN-6b — «RAIN street» (drawn): in the rain room, live.
- default (1): `default`
- fn (1): `checkRainStreet`

## tools/probes/night/rain7.js
RAIN-7 — «RAIN-7 street details» (drawn): in the rain room, live.
- default (1): `default`
- fn (1): `checkRain7`

## tools/probes/night/rainnature.js
RAIN-3: row «RAIN nature» (P.night) — the rain room's layered recordings in the real graph (apps/night/sound/ambience.js, the nature worklet's «night-layers»), rendered OFFLINE (deterministic, no r…
- fn (1): `checkRainNature`

## tools/probes/night/rainroom.js
RAIN-0: row «RAIN room» (P.night, drawn) — the rain room (apps/night/rooms/rain/, a development room: the row adds it and takes it out again).
- fn (1): `checkRainRoom`

## tools/probes/night/rainsheet.js
RAIN-10 — THE LIFE SHEET (dev tool and the rows' drawing): the room's own life shader (rooms/rain/rain-glass.js LIFE_V / LIFE_F) draws chosen items on a transparent canvas, with the room's uniforms.
- fn (3): `sheetRenderer`, `sheetDone`, `lifeSheet`

## tools/probes/night/release1b.js
RELEASE-1 (B) — «RELEASE-1 vehicles in 3D» (drawn): the founder saw the cars and the tram drive slightly sideways — flat sprites facing the screen on a road that runs slanted across it.
- fn (1): `checkRelease1B`

## tools/probes/night/release1w.js
RELEASE-1 — «RELEASE-1 windows seen sharp and soft» (drawn): the founder lit a window with a note and saw nothing in focus (its room hidden by the angle) yet a glow when the picture went soft.
- fn (1): `checkRelease1W`

## tools/probes/night/roomswitch.js
NIGHT-3 stage 5 part 2: row «NIGHT room switch» (P.night, drawn) — the switching machinery, on the test room (./testroom.js), judged on EXACT controls (the user, 2026-11-09): (1) hand detection tak…
- fn (1): `checkNightRoomSwitch`

## tools/probes/night/scales.js
CORE-20 — row «NIGHT scales (only its own)»: the page loaded by itself exactly the modes Night names — the profile's moods and every room's moods — (read when this module first ran, before the prob…
- const (2): `SCALES_AT_LOAD`, `nightScalesRest`
- fn (1): `checkNightScales`

## tools/probes/night/speed12.js
SPEED-1 step 12 — «SPEED parallel compile»: a room's programs compiled all at once before three compiles them (scene/host.js parCompile).
- fn (1): `checkSpeedPar`

## tools/probes/night/stream.js
NIGHT-8: row «NIGHT stream, water and ground» — (1) BUILT without a renderer, at each level: today's seven aisle rocks are instances of the stream's stones (no rock mesh of their own), every stone …
- fn (1): `checkNightStream`

## tools/probes/night/tailsw.js
NIGHT-1 stage 3: the dev switch for the quiet floor.
- fn (1): `mountTailSwitch`

## tools/probes/night/testroom.js
NIGHT-3 stage 5 part 2: THE TEST ROOM — a development room players never see, registered only by the row «NIGHT room switch» or by the page address ?probe&testroom (then the Room button shows: two …
- const (5): `TEST_ROOM_ID`, `TEST_ROOM`, `testRoomMode`, `testRoomInfo`, `testRoomFreeLeaks`
- fn (2): `testRoomInstall`, `testRoomRemove`

## tools/probes/night/ui1.js
UI-1 — «NIGHT labels follow the room»: the founder entered the rain and the Sound button still read «Firefly» while another timbre played.
- fn (1): `checkNightLabels`

## tools/probes/space.js
SPACE-1: the probe entry of the Space page (?probe): its own rows behind its own small lock.
- const (2): `all`, `api`
- fn (2): `space`, `install`
- → ./space/eq.js (1): `checkSpaceEq`
- → ./space/identity.js (1): `checkSpaceIdentity`
- → ./space/loud.js (1): `checkSpaceLoud`
- → ./space/stand.js (1): `checkSpaceStand`

## tools/probes/space/ctl.js
SPACE-33 — inside row «SPACE stand page»: the stand run from a phone, ready without the internet, the operator's room remembered.
- fn (1): `checkCtl`

## tools/probes/space/eq.js
SPACE-23 / CORE-37 — row «SPACE room sound (EQ)».
- fn (1): `checkSpaceEq`

## tools/probes/space/identity.js
SPACE-1 — row «SPACE is its own app»: the copy of Night runs as Space — its profile (profile.space) applied, its own storage namespace, its own name on the page and in the manifest, no Night name o…
- fn (1): `checkSpaceIdentity`

## tools/probes/space/kit.js
SPACE-28 — inside row «SPACE stand page»: the client's colour and words, the opening hours, the check before opening, the panel's PIN.
- fn (1): `checkKit`

## tools/probes/space/lic.js
SPACE-31 — inside row «SPACE stand page»: the stand opens with a key.
- fn (1): `checkLic`

## tools/probes/space/loud.js
SPACE-23 — row «SPACE loudness even».
- const (1): `LOUD_BAND`
- fn (1): `checkSpaceLoud`

## tools/probes/space/prep.js
SPACE-32 — inside row «SPACE stand page»: Start waits for the room's Detailed files with a bar.
- fn (1): `checkPrep`

## tools/probes/space/stand.js
SPACE-2 — row «SPACE stand page»: after the start the stand waits — its layer on, the line in words (no raw key), the showing hand drawn; a guest never gets Night's controls (no hand for longer tha…
- fn (1): `checkSpaceStand`

_645 modules, 5196 exported names._

# Removed (stale) code names — kept by hand; copied into the generated docs/NAME-INDEX.md by tools/name-index.mjs

## Stale names
- Stale names to ignore (removed): `backing.js`, `playRec`, `toggleRec`, `stopRec`, `recStart`, `drawChordSectors`, `sectHyst`, `S.sect`,
  `TYPED_CH_VOL`, `uiMode`, `drawPC`, `drawBar`, `zoneAt`, `zoneX`, `FXW`/`ZB`, `modeBtn`, `applyMode`, `.phone`, `#modeHint`, `#arrHint`,
  `#helpBtn`, `swapHands`, global `theremin`, `thereminBtn`, `swapBtn`, `drawThereminGrid`, `BEATS_PER_BAR` as a constant, `handRole`,
  `jamStep`/`applyJam`/`jamTo`, `jam.*` keys, `loop.first`, `setRegion`, `takeEv`, `revDisp`, `chBrightDisp`, `drawChordBright`,
  `verb`/`verbOut`/`revLead`/`revCh`, `leadOwner`, `fxAttach`/`fxRoleBus`/`fxRoleOut`, `roleXDriven`, `bassOwner`, `soloNoteHand`,
  per-voice `dlySend`/`revSend`, `RELEASE_TAILS` as a rule, `vision.setPicture`, `VISION_DEF.picture`, `swPicMatched`/`swPicLive`,
  `diag.sw.pic*` keys, latmeter report `detection.picture` (LAT3: the live-camera picture switch removed), `scaledata.js`, `R.liveReverb`, `DBG.fdnLive`, `R.powerOld`, `RECT_OCT`, `ROLL_CH_EXTRA_REG`, `NIGHT_LATENCY` (apps/night/audiolab.js, AUDIO-5: added and taken back the same day — the larger buffer did not help), `SWARA_OF`/`SHRUTI_OF`, `swaraLbl`/`swaraOfCents`, `gridNoteLbl`/`rectNoteLbl` pair as two functions, `rollGroups`, `#rollScale`, `rollSnapRow`, `soloEditBlock`, `tiAudit`/`tiRestamp`, `fxVolFix`/`setFxVolFix`, `chainXDriven`, `frzArmAll`, `setChBrightDisp`, `setRevDisp`, `setLiveRevWiring`, `modeDerive`/`TBL`/`RATIOS`/`CM`, `scaleIdx`, `sameDegrees`, `compat.tag`, `R.liveReverb`, the ScriptProcessor capture.

SPLIT-2 (2026-11; table: `tools/split-names.mjs`). The product's old name: `CALM_*`, `calm*`, `.calm-*`, `--calm-*`, `calm.*` keys, `calm-*` screens, rows `CALM x`, `P.calm`, runner `--calm` → the same with night; `calmNight` → `nightSky`; `--cv-calm-*` → `--cv-hn-*`; `calmshell.js` → `apps/night/shell.js`; `modules/effects/calm.js` → `night-fx.js`; `core/calmui.js` → `core/pure/nightui.js`; `profile.calm` → `profile.night` (the one exception of rule #37); `?calm` → the page `apps/night/`; EDITION value `calm` → `release`. The Full ↔ Night switch: `#profRow`, `#calmToFull`, `profFull`, `profCalm`, `profSep`, `profHint`, `profileBoot`. Folders: `src/` → `core/`, `src/core/` → `core/pure/`, `src/views/` → `core/legacy-ui/views/`, `data/` → `core/data/`, `src/probes/` → `tools/probes/`, `src/scaleprobe.js` → `tools/probes/full.js`, `src/main.js` → `core/legacy-ui/boot.js` + `apps/*/main.js`. Files: root `BACKLOG.md`, `WORK-LOG.md`, `NIGHT-LOG.md`, `UI-MAP.md` → `docs/<track>/` and `archive/`.

CORE-7 (2026-11-03): `core/modules/ambience/forest.js` → `apps/night/sound/ambience.js`, `core/pure/ambience.js` → `apps/night/pure/ambience.js` (the ambience is Night's, registered through `core/soundmods.js`); data row «NIGHT cricket schedule (core)» → «… (app)».

CORE-8 / NIGHT-3 stage 3 (2026-11-03; mover step `N3` in `tools/split-move.mjs`): `core/legacy-ui/views/scene/host.js` → `apps/night/scene/host.js`; `apps/night/scene/forest{,-life,-detail,-rare}.js` → `apps/night/rooms/forest/`; `apps/night/pure/{forestlife,fireflies}.js` → `apps/night/rooms/forest/pure/`. `draw.js` no longer re-exports `setBackground`, `backgroundOf`, `sceneInfo`, `BACKGROUNDS`, `setSceneLevel`, `sceneLevel`.

NIGHT-3 stage 3 (2026-11-03): `apps/night/pure/cycle.js` `MOOD_LOOKS`, `MOOD_OF`, `moodLook` → the room record's `looks` / `moods` + `apps/night/pure/room.js` `roomLook`; `apps/night/pure/ambience.js` `AMB` → the room record's `nature` (`cricketStream(C, seed, k)`, `chirpShape(C, t, pulses, amp)`, `windNoise(rate, seed, sec)` take the recipe); `--cv-forest-*` tokens moved from `core/tokens.css` to `apps/night/night.css`; body class `bg-forest` → `bg-room`; `sceneRoomAdd(id, { build, three })` → `sceneRoomAdd(id, { load, standIn, three })`; the profile's `scene` «forest» → «room.forest».

NIGHT-7b (2026-11-11): `apps/night/ghost.js` deleted (`GHOST`, `ghostArm`, `ghostStop`, `ghostOn`, `ghostAt`, `ghostFrame`; Night's `frameFilter`); row «NIGHT ghost light» removed; `#nightFirstRun`, key `night.firstRun`; keys `night.stepPhones`, `night.stepCamera`; storage `handsong.nightSeen` (no longer read; the cards' own key is `handsong.nightCards`); body class `night-seen`; ui-snap screen `night-ghost` → `night-cards`. Moved from `core/i18n.js` to `apps/night/texts.js` (reworded): `night.phones`, `night.cal.offerB`, `night.cal.doneB`.

NIGHT-7c (2026-11-11): storage `handsong.nightMusic` and `handsong.nightMusicVol` no longer read (now `handsong.nightMusicMode`, `handsong.nightMusicLevel`); the cards' version `1` → `2`; the forest icon on the Depth bar and the Lightweight switch → `depth`, `lightweight`.

NIGHT-8b (2026-11-11): `apps/night/fullscreen.js` `fsFlowTap` and `fsFlowEnd` deleted (the page's own tap listener asks for full screen once the camera runs; the flow needs no end); the full-screen icon paths moved to `apps/night/pure/fsicons.js` (`FS_ENTER`, `FS_EXIT`); the bark's program key `handsong.bark7` → `handsong.bark8`.

RAIN-0b (2026-11-14): `apps/night/rooms/rain/pure/windows.js` `HOUSES`, `HILL`, `hillAt` deleted (the placeholder houses; the windows now come from `pure/city.js cityWindows`, the far lights from `sceneAt`); `apps/night/rooms/rain/rain-glass.js` `PT_V`, `PT_F` deleted (the point lights became the instanced `LIGHT_V`/`LIGHT_F`); `buildRain`'s `depthReadDbg` became `rtReadDbg`; the rain record's levels `drops` (layers) → `drops` (the simulation's cap), `rivulets` → `fine` (procedural fine-droplet layers), + `cars`.

NIGHT-16 (2026-11-17): the Lightweight switch `#nightLightTg` deleted (Light is the third choice of `#nightQualSeg`); texts `night.set.light`, `night.set.lightNote`, `night.set.level` and the old unused `night.set.quality` ('Picture') replaced by `night.set.quality` ('Quality'), `night.q.light`, `night.q.lightNote`; storage `handsong.nightLightScene` no longer read (removed at load). RAIN-R1 (2026-11-17): `apps/night/rooms/dev.js` deleted with `devRoomWord`, `devRoomInstall`, `DEV_ROOMS` (the rain is a real room); `apps/night/rooms/rain/install.js` `rainInstall` → `rainSetup` (the one-time setup; the room is listed in `rooms/index.js`); storage `handsong.nightRoom` no longer read (a random start room every visit; removed at load); the data row «RAIN stays out of the players' edition (app)» → «NIGHT two rooms (app)».


RAIN-9 (2026-11-19): `apps/night/rooms/rain/pure/carsprites.js` moved to `archive/rain-cars-baked-RAIN8/` (not loaded) with its exports `CARS`, `BAKED_OF`, `cellOf`, `cellRC`, `CELLS`, `viewDir`, `viewAxes`, `boxOf`, `frameOf`, `binsOf`, `seenOf` (RAIN-8's baked car trial; the founder chose the cinematic cars); the rain room's probe hook `carsDbg` and uniforms `uCars`, `uCarMode`, `uCrown` deleted (one sway map `uTree`); `tools/rain-cars-bake.mjs` and `tools/design/rain/cars/` moved to the same archive folder; the data row «RAIN-8 cars (app)» and `tools/rain-snap.mjs --rain8` deleted; the musician's `BUSKER` and LIFE_F kind 29 moved to `archive/rain-busker-RAIN7-9.js`.

SPACE-39 (2026-12-16): `roomKeep` (`apps/space/roomswitch.js`) deleted — the stand no longer keeps the room; the key `handsong.space.standRoom` is dropped at start.
