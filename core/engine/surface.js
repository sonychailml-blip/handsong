/* AUD1a (RUN 3, 2026-10-16; docs/core/AUD1-design.md option C): THE ENGINE'S OUTWARD SURFACE — every name core/audio.js exports, listed by
   the module that calls it (static named imports, namespace uses, makeENG's A.*, the render copy's eng.*). Data only, no imports.
   ⛳ At W0 (stage 5) this surface is re-implemented by the engine instance object and, for the Rust → WASM engine, by the worklet bridge —
   callers do not change. Static check «engine surface»: every name here is exported by audio.js, every export is here, and every module's
   imports from audio.js are listed under it (a new call into the engine is added here first). */
const SURFACE={
  'core/autosave.js':['AC'],
  'apps/light/boot.js':['initAudio', 'AC', 'setLeadInstr', 'fxSetActive', 'fxChainResplice', 'timbreIdOf', 'timbreIdx', 'FX_FACTORY', 'leadParkTick'],   // LIGHT-3: Light's own start and its profile doors
  'apps/light/clip.js':['createRecordingTap', 'outputFade', 'outputFadeLevel'],   // LIGHT-5: the clip's sound (the heard output) and the card's silence
  'apps/light/controls.js':['setLeadInstr', 'timbreIdx'],   // LIGHT-3b: the sound menu and the kept choices (LIGHT-11: per hand)
  'apps/light/timbres.js':['timbreInstall', 'setTimbreTrim', 'timbreIdx', 'setFreshLevel', 'setStrikeRamp', 'setLeanPath'],   // LIGHT-11: Light's own session timbres and level trims; CORE-31: a fresh attack sets its level
  'apps/light/engine.js':['noteOn', 'noteOff', 'leadAllOff'],   // LIGHT-3: Light's live note adapter (the engine contract, no recorder)
  'tools/probes/light/hands.js':['leadAllOff'],
  'tools/probes/light/calib.js':['leadAllOff'],
  'tools/probes/light/timbres.js':['timbreIdx', 'leadAllOff', 'leadHold', 'setFreshLevel', 'setStrikeRamp', 'AC', 'leanInfo'],   // LIGHT-11; CORE-31: the fresh-level check and its CONTROL
  'tools/probes/light/feel.js':['leadAllOff'],   // LIGHT-13
  'tools/probes/light/lab.js':['AC'],   // LIGHT-12i: the latency lab in Light (?probe&lab) starts its click in Light's own context
  'tools/probes/light/clip.js':['outputFadeLevel'],
  'tools/probes/light/perhand.js':['routeOfOwner', 'leadAllOff'],   // LIGHT-6b: the per-hand reverb row reads the router   // LIGHT-5: the clip row reads the card's silence   // LIGHT-4: the hand setup row silences its notes   // LIGHT-3: the hands row silences what each run left sounding
  'tools/probes/jam/hands.js':['leadAllOff'],   // CORE-38 (JAM-1): Jam's rows = Light's rows on Jam's files
  'tools/probes/jam/calib.js':['leadAllOff'],
  'tools/probes/jam/timbres.js':['timbreIdx', 'leadAllOff', 'leadHold', 'setFreshLevel', 'setStrikeRamp', 'AC', 'leanInfo'],
  'tools/probes/jam/feel.js':['leadAllOff'],
  'tools/probes/jam/lab.js':['AC'],
  'tools/probes/jam/clip.js':['outputFadeLevel'],
  'tools/probes/jam/perhand.js':['routeOfOwner', 'leadAllOff'],
  'apps/light/gestures.js':['fxSnapshot', 'FX_GLIDE_KEY', 'fxInstance', 'fxHandRange', 'setTrackRouteOf'],   // LIGHT-3: Light's hands (a cut copy of core's)
  'apps/jam/boot.js':['initAudio', 'AC', 'setLeadInstr', 'fxSetActive', 'fxChainResplice', 'timbreIdOf', 'timbreIdx', 'FX_FACTORY', 'leadParkTick'],   // CORE-38 (JAM-1): Jam began as a byte copy of Light — the same calls, listed for its own files
  'apps/jam/clip.js':['createRecordingTap', 'outputFade', 'outputFadeLevel'],
  'apps/jam/controls.js':['setLeadInstr', 'timbreIdx'],
  'apps/jam/timbres.js':['timbreInstall', 'setTimbreTrim', 'timbreIdx', 'setFreshLevel', 'setStrikeRamp', 'setLeanPath'],
  'apps/jam/engine.js':['noteOn', 'noteOff', 'leadAllOff'],
  'apps/jam/gestures.js':['fxSnapshot', 'FX_GLIDE_KEY', 'fxInstance', 'fxHandRange', 'setTrackRouteOf'],
  'apps/jam/listen.js':['AC'], 'tools/probes/jam/listen.js':['AC'],   // JAM-1: the music it hears goes into an analyser on the same context (never to the speakers)
  'apps/night/bed.js':['AC', 'engineCtx'],   // CORE-9: the music bed's driver (NIGHT-3 stage 4)
  'apps/night/roomswitch.js':['ambienceOn', 'ambienceInfo'],
  'apps/night/lifecycle.js':['AC'],   // NIGHT-11 part 1: the context resumed after the phone looked away   // CORE-12: the room switch's nature crossfade (NIGHT-3 stage 5 part 2)
  'apps/night/shell.js':['outputFade', 'ambienceOn', 'ambienceRetune', 'ambienceTick', 'fxInstance', 'setTimbreTrim', 'setLowPower', 'setNightStrikes', 'AC', 'leadOn', 'leadOff', 'timbreIdx', 'ambienceInfo', 'setLeanPath', 'leadParkTick'],   // RUN 8: + the device measurement's notes; RUN 9: the wind's phase
  'apps/night/audiolab.js':['AC', 'setLatencyHint', 'masterOut', 'fxInstance'],   // CORE-27 / AUDIO-3: the development audio lab
  'apps/night/film.js':['AC', 'masterOut'],   // SHARE-1: a clip's sound read on the audio thread from the master
  'apps/night/roomdoors.js':['timbreInstall', 'setTimbreTrim', 'setNightStrikes'],   // RAIN-4: a room's own timbres (Night's session records) and their levels and caps
  'apps/space/bed.js':['AC', 'engineCtx'],   // CORE-34 (SPACE-1): Space began as a byte copy of Night — the same calls, listed for its own files
  'apps/space/roomswitch.js':['ambienceOn', 'ambienceInfo'],
  'apps/space/lifecycle.js':['AC'],
  'apps/space/shell.js':['outputFade', 'ambienceOn', 'ambienceRetune', 'ambienceTick', 'fxInstance', 'setTimbreTrim', 'setLowPower', 'setNightStrikes', 'AC', 'leadOn', 'leadOff', 'timbreIdx', 'ambienceInfo', 'setLeanPath', 'leadParkTick'],
  'apps/space/audiolab.js':['AC', 'setLatencyHint', 'masterOut', 'fxInstance'],
  'apps/space/film.js':['AC', 'masterOut'],
  'apps/space/roomdoors.js':['timbreInstall', 'setTimbreTrim', 'setNightStrikes'],
  'apps/space/eq.js':['setMasterEq', 'AC'],   // SPACE-23 (CORE-37): the room's sound
  'core/clip.js':['createRecordingTap'],
  'apps/full/demo.js':['AC', 'initAudio'],
  'core/freeze/registry.js':['AC', 'frzReader', 'frzReady', 'frzStoreCount', 'frzStoreDbg', 'frzStoreDel', 'frzStorePut', 'fxSnapshot',
    'makeFrozenBus', 'voicesCut', 'xfRamp'],
  'core/frzqueue.js':['AC'],
  'core/gestures/expr.js':['applyExpr'],
  'core/gestures/fxhand.js':['FX_AMT', 'fxAimGet', 'fxAimSet', 'fxInstance'],
  'core/gestures/hands.js':['DRUM_ROWS', 'FX_GLIDE_KEY', 'applyExpr', 'fxChordBri', 'fxSnapshot'],
  'core/gestures/roles.js':['fxHandRange', 'fxInstance'],
  'core/legacy-ui/latmeter.js':['AC', 'engLoad', 'masterDelayMs'],
  'core/live/backing.js':['AC', 'droneOff'],
  'core/live/capture.js':['AC', 'fxCaptureChain', 'fxCaptureWalk', 'fxIsPerNote', 'fxParamKeysOf', 'fxPlayPath', 'fxPlaySet',
    'fxRestoreAim'],
  'core/live/eng.js':['bend', 'drone', 'hit', 'noteOff', 'noteOn', 'noteSet', 'timbreIdx'],
  'core/live/record.js':['AC', 'chordHold', 'timbreKey'],
  'core/legacy-ui/boot.js':['AC', 'initAudio'],
  'tools/probes/full/autosave.js':['masterLevel', 'setMasterLevel'],
  'tools/probes/full/cmd.js':['masterLevel', 'setMasterLevel'],
  'tools/probes/full/edit.js':['timbresOf'],
  'tools/probes/core/engine.js':['AC', 'BASS_INSTR', 'CHORD_INSTR', 'DRUM_KITS', 'LEAD_INSTR', 'bassOn', 'chordOn', 'droneOn', 'drumHit',
    'dynReady', 'engineCtx', 'frzReady', 'ksReady', 'leadOn'],
  'tools/probes/full/freeze.js':['AC', 'fxInstance', 'chainStateOf', 'chordHold', 'fxParamKeysOf', 'fxPlaySet', 'fxSnapshot', 'masterLevel', 'ownerGain',
    'ownerPan', 'routeOfOwner'],
  'tools/probes/core/fxcontract.js':['FX_FACTORY', 'engineCtx'],
  'tools/probes/core/gold.js':['CHORD_INSTR', 'timbresOf'],
  'tools/probes/core/hand.js':['FX_AMT', 'bassHold', 'chordHold', 'fxAimGet', 'fxAimSet', 'fxInstance', 'leadHold'],
  'core/handcal.js':['fxParamKeysOf'],
  'tools/probes/core/calpanel.js':['AC', 'fxParamKeysOf'],
  'tools/probes/core/handcal.js':['fxAimGet', 'fxAimSet', 'fxInstance', 'leadHold'],
  'tools/probes/core/handprint.js':['bassHold', 'chordHold', 'fxAimGet', 'fxAimSet', 'fxInstance', 'fxParamKeysOf', 'leadHold', 'leadOn'],
  'tools/probes/full/history.js':['masterLevel', 'setMasterLevel'],
  'tools/probes/full/key.js':['droneHz', 'droneUse'],
  'tools/probes/core/eng2.js':['AC', 'chordOff', 'chordOn', 'drumHit', 'engLevels', 'engLoad', 'engVoices', 'poolSizes'],
  'tools/probes/core/timbres.js':['BASS_INSTR', 'CHORD_INSTR', 'DRUM_KITS', 'LEAD_INSTR', 'leadIsKs', 'bassOn', 'chordOn', 'drumHit', 'leadOn', 'leadOff', 'applyFx', 'setNightStrikes', 'engineCtx'],   // RUN 8: + FULL untouched
  'tools/probes/full/tim3d.js':['CHORD_INSTR', 'chordOn', 'timbreForgetDbg', 'timbreIdx', 'timbreInstall', 'timbreRecord', 'timbreSnapshot', 'timbresOf'],
  'tools/probes/core/pool.js':['CHORD_INSTR', 'LEAD_INSTR', 'chordGlide', 'chordOff', 'chordOn', 'drumHit', 'leadOn', 'poolDbg', 'poolSizes'],
  'tools/probes/night/night.js':['LEAD_INSTR', 'timbreById', 'timbresOf', 'outputFadeLevel', 'timbreIdOf', 'fxInstance', 'FX_FACTORY', 'ambienceInfo', 'AC'],
  'tools/probes/night/headroom.js':['AC', 'engineCtx', 'timbreIdOf', 'fxInstance', 'setLowPower', 'offlineTapMaster', 'fxRenderPath', 'fxPlaySet', 'setTimbreTrim', 'setNightStrikes', 'applyFx', 'LEAD_INSTR', 'leadOn', 'leadOff', 'ambienceOn', 'ambienceTick', 'chordOn', 'chordOff', 'setLeanPath', 'leadParkTick', 'setPartialFloor'],   // NIGHT-1: the headroom page, dev only
  'tools/probes/night/lean.js':['AC', 'engineCtx', 'leanInfo', 'setLeanPath', 'leadParkTick', 'LEAD_INSTR', 'engVoices', 'timbreIdOf', 'fxSnapshot', 'chordOn', 'chordOff', 'setTimbreTrim', 'setNightStrikes', 'applyFx', 'leadOn', 'leadOff', 'offlineTapMaster', 'fxInstance', 'fxRenderPath', 'fxPlaySet', 'bassOn', 'bassOff', 'drumHit', 'droneOn', 'droneOff', 'setPartialFloor'],   // CORE-3
  'tools/probes/space/eq.js':['masterEq', 'masterDyn', 'engineCtx', 'AC'],   // SPACE-23 (CORE-37)
  'tools/probes/space/loud.js':['timbreIdx', 'timbreInstall', 'LEAD_INSTR'],   // SPACE-23
  'tools/probes/night/tailsw.js':['setPartialFloor'],   // CORE-4: the dev switch
  'tools/probes/night/forest.js':['fxSnapshot', 'masterLevel', 'ambienceInfo'],
  'tools/probes/core/profile.js':['timbreIdOf'],
  'tools/probes/night/nightprofile.js':['FX_FACTORY', 'timbreIdOf'],
  'tools/probes/core/run.js':['fxSnapshot', 'masterLevel'],
  'tools/probes/full/seed.js':['timbreById', 'timbreIdx', 'timbreKey', 'timbreSnapshot', 'timbresOf'],
  'tools/probes/full/songfile.js':['masterLevel', 'setMasterLevel', 'timbreSnapshot'],
  'tools/probes/core/sound.js':['AC', 'chordOff', 'chordOn', 'dynReady', 'ffInfo', 'forestData', 'makeFrozenBus', 'masterDyn',
    'masterProbeNodes', 'probeCaptureReady', 'timbreById', 'timbreIdOf', 'timbreReg', 'timbresOf'],
  'tools/probes/full/window.js':['AC', 'masterLevel', 'masterMeter', 'ownerGain', 'ownerPan', 'setMasterLevel', 'timbresOf'],
  'core/recorder.js':['timbreRecord', 'AC', 'applyFx', 'bassHold', 'bassOff', 'chordGlide', 'chordHold', 'chordOff', 'chordOn', 'droneOff', 'droneOn',
    'dronePan', 'droneRetune', 'droneUse', 'drumHit', 'fxDefaultsOf', 'fxIsPerNote', 'fxNoteField', 'fxNoteFollows',
    'fxParamKeysOf', 'fxParamMetaOf', 'fxPerm', 'fxSnapshot', 'leadAllOff', 'leadCancel', 'leadHold', 'leadOff', 'masterLevel',
    'scheduleBend', 'setLeadInstr', 'setMasterLevel', 'setTrackGainOf', 'setTrackPanOf', 'setTrackRouteOf', 'timbreIdx',
    'timbreKey', 'timbreSnapshot', 'timbresOf', 'trackGainRetune', 'trackPanRetune'],
  'core/render.js':['poolDbg', 'leadIsKs', 'engVoices', 'engLevels', 'engLoad', 'AC', 'BASS_INSTR', 'CHORD_INSTR', 'FX_FACTORY', 'LEAD_INSTR', 'LEAD_KS_FROM', 'applyExpr', 'applyFx', 'bassHold',
    'bassOff', 'bassOn', 'bendTapSet', 'chainStateOf', 'chordHold', 'chordOff', 'chordOn', 'dbgExprBypass', 'droneOff',
    'droneRetune', 'drumHit', 'frzReady', 'fxDenormOf', 'fxDipLog', 'fxGateAt', 'fxInstance', 'fxPlayPath', 'fxPlaySet',
    'fxRenderPath', 'fxRestoreAim', 'fxSnapshot', 'initAudio', 'ksReady', 'leadHold', 'leadOff', 'leadOn', 'makeFrozenBus',
    'masterLevel', 'offlineMasterDyn', 'offlineTapMaster', 'ownerGain', 'ownerPan', 'poolSizes', 'probeCapture',
    'probeCaptureReady', 'renderReset', 'renderStateOf', 'routeOfOwner', 'scheduleBend', 'setDbg', 'setOffline', 'setRnd',
    'setTrackGainOf', 'setTrackPanOf', 'timbreIdx', 'voicesCut'],
  'apps/full/songs.js':['FX_FACTORY', 'timbreKey', 'timbresOf'],
  'core/transport/clock.js':['AC'],
  'core/transport/scheduler.js':['AC', 'bassHold', 'bassOff', 'chordHold', 'chordOff', 'droneOff', 'leadHold', 'leadOff', 'metroClick',
    'voicesCut'],
  'core/legacy-ui/ui.js':['timbreInstall', 'AC', 'BASS_INSTR', 'CHORD_INSTR', 'DRUM_KITS', 'DRUM_ROWS', 'FX_FACTORY', 'LEAD_INSTR', 'droneRetune', 'fxAddableIds',
    'fxChainResplice', 'fxPerm', 'fxSetActive', 'fxVoiceIdsFor', 'masterDynSet', 'masterLevel', 'setBassInstr', 'setDrumKit',
    'setLeadInstr', 'setMasterLevel', 'timbreIdOf', 'timbreIdx', 'timbreKey', 'timbresOf'],
  'core/legacy-ui/views/common.js':['FX_AMT', 'FX_FACTORY', 'fxAimGet', 'fxInstance', 'fxPerm'],
  'core/legacy-ui/views/play.js':['DRUM_NAMES', 'bassHold', 'chordHold', 'leadHold'],
  'core/legacy-ui/views/roll.js':['DRUM_NAMES', 'DRUM_ROWS', 'FX_FACTORY'],
  'core/legacy-ui/views/strip.js':['DRUM_ROWS', 'masterLevel', 'masterMeter', 'timbresOf'],
};
/* exported but called only inside the engine (kept for probes typing in the console) */
const SURFACE_INTERNAL=['leadSet', 'bassSet', 'sympBase', 'hitOwner', 'panGains', 'fxBriOf', 'fxGlideOf'];
export { SURFACE, SURFACE_INTERNAL };
