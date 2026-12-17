/* NIGHT-7 — NIGHT'S OWN TEXTS, both languages. NIGHT-7b: shared texts (start, calibration, cards, settings, hints) never name a room — the room's
   own words live in its record; the data row checks it. Night-only strings live in this app, not in core (core rule 3): imported first by main.js, they
   join the shared dictionaries (core/i18n.js DICTS — t() and [data-i18n] read them like any other key). Every key here has an English and a
   Russian text (data row «NIGHT texts both languages (app)» checks it, with every key the Night page and its code use). */
import { DICTS, langsAdd } from '../../core/i18n.js';
import ES from './lang/es.js';   // LANG-1: six more languages (player-facing keys; development items fall back to English)
import PT from './lang/pt.js';
import DE from './lang/de.js';
import FR from './lang/fr.js';
import IT from './lang/it.js';
import KA from './lang/ka.js';

export const NIGHT_TEXTS=Object.freeze({
  en:Object.freeze({
    'night.title':'Handsong Space',   // SPACE-1: the tab's name (core's dictionary says Night; this app's text wins)
    /* SPACE-2: the stand — its demo card and the waiting screen's line */
    'space.demo':'The screen waits. A player raises a hand and plays. When they walk away, it waits again — by itself.',
    'space.stepLight':'Light the player’s hands from the front, not from behind.',
    'space.stepStand':'The camera centred just below the screen. The player stands 1–2 m away, both hands in view.',
    'space.begin':'Start the stand',
    'space.kicker':'Stand demo',
    'space.stepScreen':'A big screen, its bottom edge at chest height.',
    'space.wait1':'Play music',
    'space.wait2':'with your hands',
    'space.waitSub':'No instrument, no lessons. Just raise your hand.',
    'space.ws1':'Raise your hand',
    'space.ws2':'Touch your thumb to a finger',
    'space.ws2b':'Each finger is a note',
    'space.ws3':'Your other hand',
    'space.ws3b':'changes the sound',
    'space.opsHint':'Stand settings: press and hold the top-left corner of the screen.', 'space.opsBtn':'Settings', 'space.opsBtnNote':'Only in the test version', 'space.ops.players':'Players at once', 'space.ops.players1':'One person', 'space.ops.players2':'Two people', 'space.ops.playersNote':'Takes effect when you close the settings: the stand restarts in a few seconds.', 'space.ops.title':'Stand settings', 'space.ops.room':'World', 'space.ops.look':'Look', 'space.ops.tab.stand':'Screen', 'space.ops.tab.sound':'Sound', 'space.ops.tab.guests':'Players', 'space.ops.tab.hands':'Hands', 'space.ops.tab.report':'Report', 'space.ops.notesStay':'Notes stay in place', 'space.theme.beam':'Beam', 'space.theme.gallery':'Gallery', 'space.ops.backdrop':'Background', 'space.backdrop.room':'Full', 'space.backdrop.stage':'Simple', 'space.ops.backdropNote':'Simple: a plain light instead of the world — lighter for a slow computer. The world is still heard.', 'space.ops.sound':'Instrument', 'space.ops.rotate':'A new mood, sound and music for each player', 'space.ops.music':'Music level', 'space.ops.lang':'Language', 'space.ops.demo':'Demo play when nobody is there', 'space.ops.lesson':'A short lesson for each player', 'space.ops.short':'Busy hours: three steps instead of six', 'space.ops.more':'More settings', 'space.ops.done':'Back to the game',   // SPACE-9: the operator's panel
    'space.learn.raise':'Raise a hand', 'space.learn.raiseOther':'Now raise your other hand', 'space.learn.effects':'Your other hand: the index finger is the echo',   // SPACE-15: a stand's lesson names no side (the first hand plays)
    'space.ops.logo':'Client logo', 'space.ops.logoPick':'Choose a picture', 'space.ops.logoOff':'Remove', 'space.ops.logoNote':'Shown in the top corner. It stays on this computer.', 'space.ops.logoBad':'This picture could not be read. Try a PNG or JPEG.',   // SPACE-10: the client's logo
    'space.ops.today':'Today', 'space.ops.stats':'Players: {n} · played {m} min · longest {l} min', 'space.ops.save':'Save the report', 'space.ops.clear':'Clear the counts', 'space.ops.clearSure':'Tap again to clear', 'space.ops.countNote':'Numbers only, kept on this computer. The report is a file for a spreadsheet.',   // SPACE-11: the counter
    'space.ops.eq':'Room sound', 'space.eq.flat':'As is', 'space.eq.hall':'Echoing hall', 'space.eq.soft':'Harsh sound', 'space.eq.small':'Small speakers', 'space.eq.low':'Bass', 'space.eq.mid':'Middle', 'space.eq.high':'Treble', 'unit.db':'{v} dB', 'space.eq.note':'Booming bass in the hall? Choose «Echoing hall» or turn the bass down. A harsh, sharp sound: «Harsh sound».',   // SPACE-23: the room's sound (the master EQ)
    'night.privacyLine':'Your camera picture never leaves this computer.',
    'night.q.standard':'Medium',
    'night.q.detailed':'High',
    'night.set.camera':'Camera', 'night.cam.front':'Front', 'night.cam.back':'Back', 'night.cam.n':'Camera {n}',   // NIGHT-10
    'night.audio.tap':'Tap to continue',   // NIGHT-11: the phone stopped the sound
    'night.update.ready':'A new version is ready. Tap to open it.',   // NIGHT-14: the precache found a new version
    'night.cam.lost':'The camera stopped. Close other apps that use it, then tap here to try again.',
    /* NIGHT-11 part 2: the start's own words — the model's progress, a failed start (phone / computer, Night's button), a messenger's browser */
    'night.load.model':'Getting the hand model ready…',
    'night.load.modelP':'Getting the hand model ready… {p} %',
    'night.load.warm':'Almost ready…',
    'night.load.camera':'Starting the camera…',
    'night.load.modelFail':'The hand model did not finish loading. Check the connection, then tap {again}.',
    'night.load.noAudio':'This browser cannot play sound, so Night cannot start here. Open this page in Safari or Chrome.',   // SAFARI-1: a browser without Web Audio
    'night.cam.denied.phone':'The camera is blocked for this page. Open this browser’s settings for the site (the icon next to the address, or the menu), allow the camera, then tap {begin} again.',
    'night.cam.denied.pc':'Camera access is blocked for this page. Click the camera or lock icon in the address bar, allow the camera, then press {begin} again.',
    'night.cam.busy.phone':'The camera is busy. Close other apps that use it, then tap {begin} again.',
    'night.cam.busy.pc':'The camera is busy or not responding. Close Zoom and other apps that use the camera, then press {begin} again.',
    'night.cam.notfound.phone':'No camera found. Check that this browser may use the camera, then tap {begin} again.',
    'night.cam.notfound.pc':'No camera found. Check that the camera is switched on (some laptops have a camera key) and connected, then press {begin} again.',
    'night.cam.inapp':'This app’s browser did not let the page use the camera.',
    'night.inapp.android':'This page is open inside an app, which may not give it the camera. Open it in Chrome: the app’s menu, then “Open in browser” — or copy the link and paste it into Chrome.',
    'night.inapp.ios':'This page is open inside an app, which may not give it the camera. Open it in Safari: the app’s menu or share button, then “Open in Safari” — or copy the link and paste it into Safari.',
    'night.inapp.other':'This page is open inside an app, which may not give it the camera. Open it in Chrome or Safari: copy the link and paste it there.',
    'night.inapp.copy':'Copy link', 'night.inapp.copied':'Link copied', 'night.load.reload':'Reload',
    /* NIGHT-11 part 4: the coaching line (one at a time, in context) */
    'night.coach.raise':'Raise a hand',
    'night.coach.pinch':'Touch your thumb to your first finger',
    'night.coach.fingers':'Try the other fingers. Raise your hand for higher notes.',
    'night.coach.depth':'Move your hand away from the camera: the sound opens.',
    'night.coach.calib':'Make the sound follow your hand more closely? About 10 seconds.',
    'night.coach.calibYes':'Set up', 'night.coach.calibNo':'Not now',
    'night.coach.home':'For full screen: tap Share, then “Add to Home Screen”.',
    /* NIGHT-11 part 5 */
    'night.howTo':'How to play', 'night.licences':'Licences',
    /* STATS-1: the visit counter in the privacy notice; Write to us */
    'night.privacyCount':'We count visits anonymously: no cookies, no camera data, no personal data.',
    'night.privacyBody':'The camera picture and the hand movements stay on this computer: hand tracking runs inside the browser and sends none of it anywhere. The stand sends Handsong only its licence key, a random number of this computer, minutes of play and the day’s numbers and settings, so the organiser can run it from a phone. If the organiser turns on clips by QR code, a clip holds only the music and the lights, never the camera picture, and goes to the organiser’s own storage.',   // LANG-1: Night's own (the shared text still names the CDN, gone since CORE-22)
    'night.write':'Write to us', 'night.write.copy':'Copy address', 'night.write.copied':'Address copied', 'night.write.mail':'Open mail app',
    /* DESIGN-1 part C: the settings' three tabs, the «More» line, short labels with their notes under them */
    'night.tab.sound':'Sound', 'night.tab.picture':'Picture', 'night.tab.hands':'Hands',
    'night.set.answer':'Music answers my notes', 'night.set.answerNote':'Its next chord leans toward what I played.',
    'night.q.detailedShort':'High',
    'night.set.quality':'Quality', 'night.q.light':'Low',   // NIGHT-16: one quality choice
    'night.card.skip':'Skip',
    'night.card.next':'Next',
    'night.card.go':'Play',
    'night.card.of':'{n} of {m}',
    'night.card.play.t':'Play',
    'night.card.play.b':'Touch your thumb to a fingertip and a note sounds — each finger has its own. Raise or lower your hand for higher or lower notes. Hold the touch and the note goes on; let go and it fades.',
    'night.card.depth.t':'Near and far',
    'night.card.depth.b':'Bring your playing hand closer to the camera or move it away. Farther: the space around the sound opens up and its echo grows deeper. Closer: the sound comes near and clear.',
    'night.card.fx.t':'Your other hand',
    'night.card.fx.b':'Your other hand shapes the sound: touch a finger to your thumb and move it up or down — index Echo, middle Warm or Bright, ring Wave. The sound stays where you leave it.',
    'night.card.music.t':'Music',
    'night.card.music.b':'The quiet music you hear plays under your notes. The Music button below changes it — {still}, {drift}, {glimmer} — or turns it off.',
    'night.card.rainNear.t':'Near: the glass',   // RAIN-R1: the rain's cards and lines
    'night.card.rainNear.b':'Bring your playing hand close to the camera: you are at the glass. Hold the touch and move — your finger wipes the mist away. Each note clears a little spot.',
    'night.card.rainFar.t':'Far: the city',
    'night.card.rainFar.b':'Move your hand away: the city comes into focus. Point at a window and play — it lights up. Farther away, you hear more of the street.',
    'night.card.rainFx.t':'Your other hand',
    'night.card.rainFx.b':'Your other hand shapes the sound: touch a finger to your thumb and move it up or down — index Echo, middle Warm or Bright, ring Wave: more cars on the street. It stays where you leave it.',
    'night.rain.coach.depth':'Close to the camera: wipe the glass. Farther away: light a window.',
    'night.rain.fxHint':'Your other hand: touch a finger to your thumb and move it — index Echo, middle Warm or Bright, ring Wave: more cars below.',
    'night.card.home.t':'Full screen',
    'night.card.home.b':'On iPhone and iPad, full screen comes from the Home Screen: tap Share, then “Add to Home Screen”. Handsong Space then opens from its own icon, without Safari’s bars.',
    'night.fs.enter':'Full screen',
    'night.fs.exit':'Leave full screen',
    'night.cal.offerB':'One step, about 10 seconds: show the camera the hand you play with. Then the sound will follow its movement more closely.',
    'night.cal.doneB':'Your hand is remembered. Closer to the camera, the sound is near and clear; farther, the space around it opens up and the echo grows.',
    /* SHARE-3: the clip button, its countdown, tips and result card */
    'night.clip.rec':'Record a clip',
    'night.clip.stop':'Stop recording',
    'night.clip.title':'Your clip',
    'night.clip.share':'Share',
    'night.clip.done':'Done',
    'night.clip.savePhotos':'Save to Photos',
    'night.clip.saved':'Saved to Downloads on this device',
    'night.clip.mute':'Sound off',
    'night.clip.unmute':'Sound on',
    'night.clip.hint':'Like how it sounds? Record a clip of up to a minute and send it to friends.',
    'night.clip.noRoom':'Stop the recording to change the room.',
    'night.clip.noCamera':'Recording is off while the camera picture is on screen.',
    'night.clip.cannot':'This browser cannot record a clip.',
    'night.clip.failed':'The clip did not work out. Please try again.',
    'night.clip.finishing':'Finishing the clip…',
    /* NIGHT-17 stage 3: the in-play lesson (learn.js) */
    'night.learn.raiseR':'Raise your right hand',
    'night.learn.raiseL':'Raise your left hand',
    'night.learn.raise.b':'Palm to the camera',
    'night.learn.pinch':'Touch your thumb to your first finger',
    'night.learn.pinch.b':'A note will sound',
    'night.learn.fingers':'Next finger, higher note',
    'night.learn.f0':'Now the index finger',
    'night.learn.f1':'Now the middle finger',
    'night.learn.f2':'Now the ring finger',
    'night.learn.f3':'Now the little finger',
    'night.learn.height':'Higher hand, higher note',
    'night.learn.height.b':'Fingers together, move up and down',
    'night.learn.ok':'Yes!',
    'night.learn.done':'You are playing!',
    'night.learn.done.b':'Shall I show the volume, the depth and the effects?',
    'night.learn.h.back':'A little farther from the camera',
    'night.learn.h.back.b':'The whole hand must be seen',
    'night.learn.h.whole':'Move your hand into the picture',
    'night.learn.h.whole.b':'The whole hand must be seen',
    'night.learn.h.closer':'A little closer to the camera',
    'night.learn.h.closer.b':'Your hand looks too small',
    'night.learn.h.other':'The other hand, please',
    'night.learn.h.other.b':'The other hand plays the notes',
    'night.learn.h.nohand':'I can’t see your hand yet',
    'night.learn.h.nohand.b':'Hold it up in front of the camera',
    'night.learn.h.near':'A little closer',
    'night.learn.h.near.b':'The fingertips must touch',
    'night.learn.volume':'Right is louder, left is softer',
    'night.learn.volume.b':'Hold a note and move your hand sideways',
    'night.learn.depth':'Farther from the camera, more space',
    'night.learn.depth.b':'Hold a note — the Depth bar shows how much',
    'night.learn.effectsL':'Left hand: the index finger is the echo',
    'night.learn.effectsR':'Right hand: the index finger is the echo',
    'night.learn.effects.b':'Touch it to your thumb and move up',
    'night.learn.fxmore':'Middle: warm or bright. Ring: wave',
    'night.learn.fxmore.b':'Move up or down — the sound keeps what you set',
    'night.learn.menu':'Take your hands away',
    'night.learn.menu.b':'The buttons will appear',
    'night.learn.menu2':'The buttons',
    'night.learn.menu2.b':'The round buttons carry their own names. Tap anywhere to finish',
    'night.learn.more':'More',
    'night.learn.play':'Play',
    /* SPACE-26: core keys in the stand's words (one word for one thing) */
    'night.fxHint':'Your other hand shapes the sound: touch a finger to your thumb and move it up or down — index Echo, middle Warm or Bright, ring Wave. It stays where you leave it.',
    'night.music.off':'Off',
    'space.ops.health':'Needs attention', 'space.health.dark':'Too little light: at {at} the camera slowed to {n} frames a second, so the sound answers later. Add light on the player’s hands.', 'space.health.bt':'The sound goes over Bluetooth: about {n} ms late (noticed at {at}). Wired speakers answer at once.', 'space.health.audio':'The browser has stopped the sound.', 'space.health.audioBtn':'Turn the sound on', 'space.health.camera':'The camera has stopped. The stand tries again by itself every 20 seconds; if it does not come back, check the cable.', 'space.health.cameraBtn':'Try now', 'space.health.update':'A new version is ready. It opens at the next start, or now:', 'space.health.updateBtn':'Update now',   // SPACE-26: what needs the operator (health.js)
    'space.ops.tab.now':'Now', 'space.ops.h.quick':'Quick', 'space.ops.h.state':'The stand', 'space.ops.h.screen':'On the screen', 'space.ops.h.computer':'This computer', 'space.ops.h.playing':'What plays', 'space.ops.h.levels':'Levels and the hall', 'space.ops.n.players':'Players', 'space.ops.n.played':'Played', 'space.ops.n.longest':'Longest', 'space.ops.hm':'{h} hr {m} min', 'space.ops.min':'{m} minutes', 'space.ops.up':'{t} · running for {d}', 'space.health.ok':'Got it', 'space.state.cam':'Camera: {n} frames a second', 'space.state.camWait':'The camera is starting', 'space.state.camOff':'The camera has stopped', 'space.state.sound':'The sound is on', 'space.state.soundOff':'The sound has stopped', 'space.state.ver':'No new version waiting', 'space.state.verNew':'A new version is waiting', 'space.state.quality':'Quality: {q}',   // SPACE-27: the operator's console
    'space.ops.h.check':'Before opening', 'space.check.go':'Check the stand', 'space.check.note':'Five seconds: the camera, the light, the picture and the sound. A short test sound plays.', 'space.check.running':'Checking…', 'space.check.again':'Check again', 'space.check.camNone':'Camera: no picture', 'space.check.camNoneTip':'Check the camera\'s cable, then choose the camera on the Hands page.', 'space.check.cam':'Camera: {n} frames a second', 'space.check.camTip':'Under 20 the sound answers later. Add light in front of the player.', 'space.check.dark':'Too little light', 'space.check.darkTip':'Light the player\'s place from the front: a lamp near the screen.', 'space.check.light':'Enough light', 'space.check.picNone':'Picture: not measured', 'space.check.picNoneTip':'Close the panel for a moment, then check again.', 'space.check.pic':'Picture: {n} frames a second', 'space.check.picTip':'The picture jerks: choose «Medium» quality on the Screen page.', 'space.check.sound':'The sound is on', 'space.check.soundOff':'The sound has stopped', 'space.check.soundOffTip':'Tap the screen once, then check again.', 'space.check.bt':'The sound goes to Bluetooth', 'space.check.btTip':'Bluetooth is late by about a quarter of a second. Connect the speakers by cable.', 'space.check.heard':'A test sound played', 'space.check.heardTip':'Didn\'t hear it? Check the speakers and the computer\'s volume.', 'space.ops.h.brand':'Colour and words', 'space.ops.brand':'Colour', 'space.ops.brandOwn':'Any colour', 'space.ops.brandPrev':'Button', 'space.ops.brandNote':'Buttons, accents and the light take this colour. The text on it is chosen by itself.', 'space.ops.brandLook':'As in the look', 'space.ops.w1':'Headline, line 1', 'space.ops.w2':'Headline, line 2 (in colour)', 'space.ops.wSub':'The line under it', 'space.ops.wNote':'Empty: the stand\'s own words, in every language. Typed words show as typed.', 'space.ops.wReset':'Back to the stand\'s words', 'space.ops.h.hours':'Opening hours', 'space.ops.hours':'Work by the clock', 'space.ops.from':'Opens at', 'space.ops.to':'Closes at', 'space.ops.hoursNote':'Outside these hours: a black screen, no sound, a light load. The stand wakes by itself. It never stops someone\'s play.', 'space.sleep.now':'Sleep now', 'space.sleep.on':'The stand is asleep. It wakes at {t}.', 'space.sleep.onNow':'The stand is asleep until the next opening.', 'space.sleep.wake':'Wake for an hour', 'space.sleep.soon':'The stand falls asleep when you close the panel.', 'space.sleep.cancel':'Don\'t sleep', 'space.sleep.woken':'Woken outside the hours until {t}.', 'space.state.hours':'Hours: {f}–{t}', 'space.ops.pin':'Panel PIN', 'space.ops.pinSet':'Set', 'space.ops.pinOff':'Remove', 'space.ops.pinOnNote':'A PIN is set: the corner hold asks for it. Forgot it? Open the stand\'s address with ?resetpin at the end.', 'space.ops.pinNone':'No PIN: the panel opens with the corner hold. Four digits keep guests out.', 'space.ops.pinSaved':'PIN saved. Remember it.', 'space.ops.pinBad':'The PIN is four digits.', 'space.pin.ask':'Enter the PIN', 'space.pin.wrong':'Wrong PIN. Try again.', 'space.pin.locked':'Too many tries. Wait {s} s.', 'space.pin.cancel':'Cancel', 'space.pin.back':'Erase',   // SPACE-28: colour, words, hours, the check, the PIN
    'space.clip.qr':'Your clip', 'space.clip.scan':'Point your phone\'s camera here', 'space.clip.privacy':'No camera image in the clip. It is kept by the organiser.', 'space.ops.h.clips':'The clip by QR', 'space.ops.clips':'A clip of each play, by QR code', 'space.ops.clipUrl':'Storage address', 'space.ops.clipKey':'Storage key', 'space.ops.clipTest':'Check the connection', 'space.ops.clipsNote':'The clip is the game\'s picture and its sound, never the camera\'s image. It goes only to the address above, the organiser\'s own storage. The storage program and how to set it up: in the operator\'s guide.', 'space.clip.pinging':'Checking the connection…', 'space.clip.pingDays':'Connected. Clips are kept {d} days.', 'space.clip.pingOk':'Connected.', 'space.clip.ping.address':'This address does not work: the storage needs a secure (https) address.', 'space.clip.ping.key':'The storage did not accept the key.', 'space.clip.ping.http':'The storage answered with an error. Check the address.', 'space.clip.ping.answer':'Something answers there, but not the clip storage.', 'space.clip.ping.reach':'No answer. Check the internet and the address.', 'space.clip.why.address':'Type the storage address.', 'space.clip.why.key':'Type the storage key.', 'space.clip.why.offline':'No internet: no clips and no QR for now.', 'space.clip.why.browser':'This browser cannot make clips. Use Chrome or Edge.', 'space.clip.why.background':'Clips need the world\'s picture: choose the «Full» background on the Screen page.', 'space.clip.counts':'Today: {m} clips made, {s} sent, {f} not sent.', 'space.state.clipsOff':'Clips by QR: not ready (see the Players page)', 'space.state.clips':'Clips by QR: {m} made, {s} sent',   // SPACE-29: the clip by QR
    'space.ops.h.remote':'Look after it from afar', 'space.ops.remote':'Send the stand\'s state', 'space.ops.remoteName':'The stand\'s name', 'space.ops.remoteCode':'The stand\'s code', 'space.ops.remoteOpen':'Scan it with your phone: the status page opens with this stand.', 'space.ops.remoteLink':'Open the status page', 'space.ops.remoteNote':'Every 5 minutes, numbers only: the camera, the sound, today\'s players, the version, what needs attention. No picture, no sound.', 'space.remote.sent':'Sent at {t}', 'space.remote.fail':'Not sent: no connection to the site', 'space.remote.never':'Nothing sent yet: the first send is in a few seconds.', 'space.st.title':'The stands', 'space.st.hint':'A stand\'s code is in its operator\'s panel, on the Report page. Codes stay on this phone.', 'space.st.codes':'Stand codes', 'space.st.show':'Add', 'space.st.none':'No word from this stand yet. Is «Send the stand\'s state» on in its panel?', 'space.st.ago':'{m} min ago', 'space.st.now':'just now', 'space.st.cam':'Camera: {n} frames a second', 'space.st.camOff':'The camera does not work', 'space.st.dark':'Too little light', 'space.st.sound':'The sound is on', 'space.st.bt':'The sound is on (Bluetooth)', 'space.st.btWarn':'Bluetooth makes the sound late: a cable is better', 'space.st.soundOff':'The sound has stopped', 'space.st.players':'Today: {n} players, {m} min', 'space.st.asleep':'Asleep by its opening hours', 'space.st.update':'A new version is waiting', 'space.st.clips':'Clips are not being sent', 'space.st.stale':'No word for a while: is the stand on?', 'space.st.remove':'Remove', 'space.st.err':'The site did not answer. Check the internet.',   // SPACE-30: looked after from afar
    'space.lic.title':'This is a Handsong Space stand', 'space.lic.body':'A music stand played with the hands, for exhibitions, museums and events. It opens with a key from Handsong.', 'space.lic.key':'Licence key', 'space.lic.go':'Open the stand', 'space.lic.more':'About Space on handsong.app', 'space.lic.write':'Write to us', 'space.lic.privacy':'Only the key, a random number of this computer, its system name and minutes of play go to Handsong: no picture, no sound.', 'space.lic.demoMark':'Demo', 'space.lic.phone':'Open this link on the laptop with a camera where the stand will be. The key starts working there, with the first play.', 'space.lic.copy':'Copy the link', 'space.lic.copied':'Copied. Send it to yourself and open it on the stand\'s laptop.', 'space.lic.copyHand':'Could not copy: press and hold the link above to copy it.', 'space.ops.licPend':'Starts with the first play on this computer', 'night.room':'World', 'night.bgRoom':'World', 'night.roomSounds':'World sounds', 'night.clip.noRoom':'Stop the recording to change the world.', 'space.lic.why.offline':'The first start needs the internet. Connect this computer and try again.', 'space.lic.why.unknown':'This key is not known. Check it, or write to us.', 'space.lic.why.revoked':'This key is switched off. Write to us.', 'space.lic.why.ended':'This key has ended. Write to us — we extend the demo or set up a full key; the stand keeps all its settings.', 'space.lic.why.busy':'This key already runs on another computer. Free it there (panel → Report → Free this computer), or write to us.', 'space.lic.why.clock':'This computer\'s clock is wrong (it went back). Set the right time and connect to the internet once.', 'space.lic.why.hours':'The stand has run a long time without the internet. Connect it once and it goes on.', 'space.lic.why.renew':'The stand needs the internet once to renew its key. Connect it and it goes on.', 'space.lic.why.server':'The key server did not answer. Try again in a minute.', 'space.lic.why.checking':'Checking the key…', 'space.lic.why.soon':'This key already moved this month. Write to us if the computer broke.', 'space.lic.why.released':'This computer is free. Open the key on the new computer.', 'space.lic.why.form':'A key is three groups of four letters and digits, like ABCD-EFGH-JKMN.', 'space.lic.kind.demo':'Demo', 'space.lic.kind.pilot':'Pilot', 'space.lic.kind.year':'A year', 'space.lic.kind.event':'One event', 'space.ops.h.lic':'Licence', 'space.ops.licFree':'Free this computer', 'space.ops.licOther':'Enter another key', 'space.ops.licSure':'Tap again to confirm', 'space.ops.licNote':'One key runs one computer. To move the stand to another computer, free this one first (with the internet; once a month), then open the key there.', 'space.ops.licKey':'Key {k}', 'space.ops.licFor':'For {n}', 'space.ops.licUntil':'until {d}', 'space.ops.licOffline':'works offline until {d}', 'space.ops.licNone':'No key on this computer yet.',   // SPACE-31
    'space.prep.text':'Preparing the high-quality picture… {p}%', 'space.prep.note':'The stand opens once everything has downloaded.',   // SPACE-32
    'space.ops.h.ctl':'Run it from a phone', 'space.ops.ctl':'Let a phone run the stand', 'space.ops.ctlOpen':'Scan with your phone: the stand\'s controls open. Keep the link to yourself: whoever has it can run the stand.', 'space.ops.ctlLink':'Open the controls', 'space.ops.ctlNew':'New link (the old one stops working)', 'space.ops.ctlState':'In touch with Handsong: {t}', 'space.ops.ctlFail':'No connection to Handsong: the phone cannot reach the stand now', 'space.ops.ctlNever':'Not in touch yet', 'space.ops.ctlNote':'Every 2 minutes the stand asks Handsong for commands (every 3 seconds while the controls are open on a phone). It sends its settings and today\'s numbers — no picture, no sound.', 'space.state.offReady':'Ready to work without the internet', 'space.state.offLoading':'Downloading for work without the internet: {p}%', 'space.state.offMissing':'Not everything has downloaded: keep the internet on', 'space.state.ctl':'Phone control: in touch', 'space.state.ctlOff':'Phone control: no connection', 'space.ph.title':'Stand controls', 'space.ph.hint':'Changes reach the stand in a few seconds.', 'space.ph.connecting':'Connecting to the stand… (up to 2 minutes)', 'space.ph.online':'In touch', 'space.ph.offline':'The stand is not in touch (last word {m} min ago)', 'space.ph.unknown':'This stand has not been in touch yet. Check that it is on and has internet.', 'space.ph.badKey':'This link no longer works: take the new one from the stand\'s panel.', 'space.ph.err':'No connection. Check the phone\'s internet.', 'space.ph.sent':'Sent, waiting for the stand…', 'space.ph.done':'Done', 'space.ph.mode.start':'On the start screen', 'space.ph.mode.wait':'Waiting for a player', 'space.ph.mode.play':'Someone is playing', 'space.ph.mode.sleep':'Asleep', 'space.ph.mode.locked':'Locked: no working licence key', 'space.ph.today':'Today: {n} players, {m} min of play', 'space.ph.h.sleep':'Sleep and opening hours', 'space.ph.h.music':'Sound and music', 'space.ph.h.guests':'Players', 'space.ph.atOnceNote':'A change restarts the stand (a few seconds).', 'space.ph.h.care':'Looking after it', 'space.ph.save':'Save the hours', 'space.ph.reload':'Restart the stand', 'space.ph.update':'Take the new version', 'space.ph.sure':'Tap again to confirm', 'space.ph.licEnd':'Licence until {d}', 'space.ph.stands':'Your stands', 'space.ph.remove':'Remove from this phone', 'space.ph.none':'No stand on this phone yet. Scan the QR code in the stand\'s panel: Report → Run it from a phone.', 'space.ph.woken':'Awake until {t}', 'space.ph.forced':'Will fall asleep as soon as nobody plays', 'space.ph.owner':'Opened from the Handsong keys page', 'space.ph.checkAt':'Last check: {t}',   // SPACE-33
  }),
  ru:Object.freeze({
    'night.title':'Handsong Space',   // SPACE-1
    'space.demo':'Экран ждёт. Игрок поднимает руку и играет. Когда он уходит, экран снова ждёт — сам.',
    'space.stepLight':'Осветите руки игрока спереди, а не сзади.',
    'space.stepStand':'Камера — по центру под экраном. Игрок стоит в 1–2 м, обе руки в кадре.',
    'space.begin':'Запустить стенд',
    'space.kicker':'Демо стенда',
    'space.stepScreen':'Большой экран, его низ — на уровне груди.',
    'space.wait1':'Музыка',
    'space.wait2':'в ваших руках',
    'space.waitSub':'Не нужен инструмент, не нужно учиться. Просто поднимите руку.',
    'space.ws1':'Поднимите руку',
    'space.ws2':'Коснитесь большим пальцем любого пальца',
    'space.ws2b':'Каждый палец — своя нота',
    'space.ws3':'Вторая рука',
    'space.ws3b':'меняет звук',
    'space.opsHint':'Настройки стенда: нажмите и подержите левый верхний угол экрана.', 'space.opsBtn':'Настройки', 'space.opsBtnNote':'Есть только в тестовой версии', 'space.ops.players':'Играют одновременно', 'space.ops.players1':'Один человек', 'space.ops.players2':'Двое', 'space.ops.playersNote':'Применится, когда вы закроете настройки: стенд перезапустится за несколько секунд.', 'space.ops.title':'Настройки стенда', 'space.ops.room':'Мир', 'space.ops.look':'Оформление', 'space.ops.tab.stand':'Экран', 'space.ops.tab.sound':'Звук', 'space.ops.tab.guests':'Игроки', 'space.ops.tab.hands':'Руки', 'space.ops.tab.report':'Отчёт', 'space.ops.notesStay':'Ноты стоят на месте', 'space.theme.beam':'Луч', 'space.theme.gallery':'Галерея', 'space.ops.backdrop':'Фон', 'space.backdrop.room':'Полный', 'space.backdrop.stage':'Простой', 'space.ops.backdropNote':'Простой: мягкий свет вместо мира — легче для слабого компьютера. Звуки мира остаются.', 'space.ops.sound':'Инструмент', 'space.ops.rotate':'Новое настроение, звук и музыка для каждого игрока', 'space.ops.music':'Громкость музыки', 'space.ops.lang':'Язык', 'space.ops.demo':'Демо-игра, когда никого нет', 'space.ops.lesson':'Короткий урок для каждого игрока', 'space.ops.short':'Час пик: три шага вместо шести', 'space.ops.more':'Ещё настройки', 'space.ops.done':'Вернуться к игре',   // SPACE-9: the operator's panel
    'space.learn.raise':'Поднимите руку', 'space.learn.raiseOther':'Теперь поднимите вторую руку', 'space.learn.effects':'Вторая рука: указательный — эхо',   // SPACE-15: a stand's lesson names no side (the first hand plays)
    'space.ops.logo':'Логотип клиента', 'space.ops.logoPick':'Выбрать картинку', 'space.ops.logoOff':'Убрать', 'space.ops.logoNote':'Видна в верхнем углу. Хранится только на этом компьютере.', 'space.ops.logoBad':'Эту картинку не удалось прочитать. Попробуйте PNG или JPEG.',   // SPACE-10: the client's logo
    'space.ops.today':'Сегодня', 'space.ops.stats':'Игроков: {n} · сыграно {m} мин · дольше всех {l} мин', 'space.ops.save':'Сохранить отчёт', 'space.ops.clear':'Сбросить счётчик', 'space.ops.clearSure':'Нажмите ещё раз, чтобы сбросить', 'space.ops.countNote':'Только числа, хранятся на этом компьютере. Отчёт — файл для таблицы.',   // SPACE-11: the counter
    'space.ops.eq':'Звук в зале', 'space.eq.flat':'Как есть', 'space.eq.hall':'Гулкий зал', 'space.eq.soft':'Резкий звук', 'space.eq.small':'Маленькие колонки', 'space.eq.low':'Низ', 'space.eq.mid':'Середина', 'space.eq.high':'Верх', 'unit.db':'{v} дБ', 'space.eq.note':'Гудит бас в зале — выберите «Гулкий зал» или убавьте низ. Звук резкий — «Резкий звук».',   // SPACE-23: the room's sound (the master EQ)
    'night.privacyLine':'Изображение с камеры никогда не покидает этот компьютер.',
    'night.q.standard':'Среднее',
    'night.q.detailed':'Высокое',
    'night.set.camera':'Камера', 'night.cam.front':'Передняя', 'night.cam.back':'Задняя', 'night.cam.n':'Камера {n}',   // NIGHT-10
    'night.audio.tap':'Коснитесь, чтобы продолжить',   // NIGHT-11
    'night.update.ready':'Готова новая версия. Коснитесь, чтобы открыть её.',   // NIGHT-14
    'night.cam.lost':'Камера остановилась. Закройте другие приложения, которые её используют, и коснитесь здесь, чтобы попробовать снова.',
    /* NIGHT-11 part 2 */
    'night.load.model':'Готовлю модель рук…',
    'night.load.modelP':'Готовлю модель рук… {p} %',
    'night.load.warm':'Почти готово…',
    'night.load.camera':'Включаю камеру…',
    'night.load.modelFail':'Модель рук не загрузилась до конца. Проверьте связь и нажмите «{again}».',
    'night.load.noAudio':'Этот браузер не умеет играть звук, поэтому Handsong Space здесь не запустится. Откройте страницу в Safari или Chrome.',
    'night.cam.denied.phone':'Камера для этой страницы запрещена. Откройте настройки сайта в браузере (значок рядом с адресом или меню), разрешите камеру и снова нажмите «{begin}».',
    'night.cam.denied.pc':'Доступ к камере для этой страницы запрещён. Нажмите значок камеры или замка в адресной строке, разрешите камеру и снова нажмите «{begin}».',
    'night.cam.busy.phone':'Камера занята. Закройте другие приложения, которые её используют, и снова нажмите «{begin}».',
    'night.cam.busy.pc':'Камера занята или не отвечает. Закройте Zoom и другие программы, которые используют камеру, и снова нажмите «{begin}».',
    'night.cam.notfound.phone':'Камера не найдена. Проверьте, что этому браузеру разрешена камера, и снова нажмите «{begin}».',
    'night.cam.notfound.pc':'Камера не найдена. Проверьте, что камера включена (на некоторых ноутбуках есть клавиша камеры) и подключена, и снова нажмите «{begin}».',
    'night.cam.inapp':'Браузер этого приложения не дал странице камеру.',
    'night.inapp.android':'Страница открыта внутри приложения, а оно может не дать ей камеру. Откройте её в Chrome: меню приложения, затем «Открыть в браузере» — или скопируйте ссылку и вставьте её в Chrome.',
    'night.inapp.ios':'Страница открыта внутри приложения, а оно может не дать ей камеру. Откройте её в Safari: меню или кнопка «Поделиться» приложения, затем «Открыть в Safari» — или скопируйте ссылку и вставьте её в Safari.',
    'night.inapp.other':'Страница открыта внутри приложения, а оно может не дать ей камеру. Откройте её в Chrome или Safari: скопируйте ссылку и вставьте её туда.',
    'night.inapp.copy':'Скопировать ссылку', 'night.inapp.copied':'Ссылка скопирована', 'night.load.reload':'Перезагрузить',
    /* NIGHT-11 part 4 */
    'night.coach.raise':'Поднимите руку',
    'night.coach.pinch':'Коснитесь большим пальцем указательного',
    'night.coach.fingers':'Попробуйте другие пальцы. Рука выше — ноты выше.',
    'night.coach.depth':'Отведите руку дальше от камеры — звук раскроется.',
    'night.coach.calib':'Настроить, чтобы звук точнее следовал за рукой? Около 10 секунд.',
    'night.coach.calibYes':'Настроить', 'night.coach.calibNo':'Не сейчас',
    'night.coach.home':'Во весь экран: «Поделиться», затем «На экран „Домой“».',
    /* NIGHT-11 part 5 */
    'night.howTo':'Как играть', 'night.licences':'Лицензии',
    'night.privacyCount':'Мы анонимно считаем посещения: без cookie, без данных камеры, без личных данных.',
    'night.privacyBody':'Изображение с камеры и движения рук остаются на этом компьютере: распознавание рук идёт внутри браузера и никуда это не отправляет. В Handsong стенд отправляет только ключ лицензии, случайный номер этого компьютера, минуты игры и цифры дня с настройками — чтобы организатор мог управлять им с телефона. Если организатор включит ролики по QR-коду, в ролике только музыка и свет, без изображения с камеры, и он уходит в хранилище самого организатора.',
    'night.write':'Написать нам', 'night.write.copy':'Скопировать адрес', 'night.write.copied':'Адрес скопирован', 'night.write.mail':'Открыть почту',
    'night.tab.sound':'Звук', 'night.tab.picture':'Картинка', 'night.tab.hands':'Руки',
    'night.set.answer':'Музыка отвечает моим нотам', 'night.set.answerNote':'Её следующий аккорд склоняется к сыгранному.',
    'night.q.detailedShort':'Высокое',
    'night.set.quality':'Качество', 'night.q.light':'Низкое',
    'night.card.skip':'Пропустить',
    'night.card.next':'Дальше',
    'night.card.go':'Играть',
    'night.card.of':'{n} из {m}',
    'night.card.play.t':'Игра',
    'night.card.play.b':'Коснитесь большим пальцем кончика другого пальца — прозвучит нота; у каждого пальца своя. Выше или ниже рука — выше или ниже ноты. Держите касание — нота звучит дальше; отпустите — она затихнет.',
    'night.card.depth.t':'Ближе и дальше',
    'night.card.depth.b':'Поднесите играющую руку ближе к камере или отведите дальше. Дальше — вокруг звука больше простора, а эхо глубже. Ближе — звук рядом и чище.',
    'night.card.fx.t':'Вторая рука',
    'night.card.fx.b':'Вторая рука меняет звук: коснитесь большим пальцем любого пальца и ведите вверх или вниз — указательный: эхо, средний: тепло или яркость, безымянный: волна. Звук остаётся таким, как вы оставили.',
    'night.card.music.t':'Музыка',
    'night.card.music.b':'Тихая музыка, которую вы слышите, звучит под вашими нотами. Кнопка «Музыка» внизу меняет её — {still}, {drift}, {glimmer} — или выключает.',
    'night.card.rainNear.t':'Близко: стекло',
    'night.card.rainNear.b':'Поднесите играющую руку ближе к камере — вы у самого стекла. Держите касание и ведите — палец стирает туман. Каждая нота протирает пятнышко.',
    'night.card.rainFar.t':'Далеко: город',
    'night.card.rainFar.b':'Отведите руку дальше — город становится резким. Наведите на окно и сыграйте — оно загорится. Чем дальше рука, тем больше слышно улицу.',
    'night.card.rainFx.t':'Вторая рука',
    'night.card.rainFx.b':'Вторая рука меняет звук: коснитесь большим пальцем любого пальца и ведите вверх или вниз — указательный: эхо, средний: тепло или яркость, безымянный: волна — больше машин на улице. Звук остаётся таким, как вы оставили.',
    'night.rain.coach.depth':'Ближе к камере — протрите стекло. Дальше — зажгите окно.',
    'night.rain.fxHint':'Вторая рука: коснитесь большим пальцем любого пальца и ведите — указательный: эхо, средний: тепло или яркость, безымянный: волна — больше машин внизу.',
    'night.card.home.t':'Во весь экран',
    'night.card.home.b':'На iPhone и iPad весь экран даёт экран «Домой»: нажмите «Поделиться», затем «На экран „Домой“». Тогда Handsong Space откроется со своего значка, без панелей Safari.',
    'night.fs.enter':'Во весь экран',
    'night.fs.exit':'Выйти из полноэкранного режима',
    'night.cal.offerB':'Один шаг, около 10 секунд: покажите камере руку, которой играете. Тогда звук будет точнее следовать за её движением.',
    'night.cal.doneB':'Рука запомнена. Ближе к камере — звук рядом и чище; дальше — вокруг него больше простора и эха.',
    /* SHARE-3: the clip button, its countdown, tips and result card */
    'night.clip.rec':'Записать ролик',
    'night.clip.stop':'Остановить запись',
    'night.clip.title':'Ваш ролик',
    'night.clip.share':'Поделиться',
    'night.clip.done':'Готово',
    'night.clip.savePhotos':'Сохранить в Фото',
    'night.clip.saved':'Сохранён в «Загрузки» на этом устройстве',
    'night.clip.mute':'Выключить звук',
    'night.clip.unmute':'Включить звук',
    'night.clip.hint':'Нравится, как звучит? Запишите ролик до минуты и отправьте друзьям.',
    'night.clip.noRoom':'Остановите запись, чтобы сменить комнату.',
    'night.clip.noCamera':'Пока на экране изображение с камеры, запись выключена.',
    'night.clip.cannot':'Этот браузер не умеет записывать ролики.',
    'night.clip.failed':'Ролик не получился. Попробуйте ещё раз.',
    'night.clip.finishing':'Ролик собирается…',
    /* NIGHT-17 stage 3: the in-play lesson (learn.js) */
    'night.learn.raiseR':'Поднимите правую руку',
    'night.learn.raiseL':'Поднимите левую руку',
    'night.learn.raise.b':'Ладонью к камере',
    'night.learn.pinch':'Коснитесь большим пальцем указательного',
    'night.learn.pinch.b':'Зазвучит нота',
    'night.learn.fingers':'Следующий палец — выше звук',
    'night.learn.f0':'Теперь указательный',
    'night.learn.f1':'Теперь средний',
    'night.learn.f2':'Теперь безымянный',
    'night.learn.f3':'Теперь мизинец',
    'night.learn.height':'Выше рука — выше нота',
    'night.learn.height.b':'Держите касание и ведите руку вверх и вниз',
    'night.learn.ok':'Получилось!',
    'night.learn.done':'Вы играете!',
    'night.learn.done.b':'Показать громкость, глубину и эффекты?',
    'night.learn.h.back':'Чуть дальше от камеры',
    'night.learn.h.back.b':'Должна быть видна вся ладонь',
    'night.learn.h.whole':'Верните руку в кадр',
    'night.learn.h.whole.b':'Должна быть видна вся ладонь',
    'night.learn.h.closer':'Чуть ближе к камере',
    'night.learn.h.closer.b':'Рука пока слишком далеко',
    'night.learn.h.other':'Вторую руку, пожалуйста',
    'night.learn.h.other.b':'Ноты играет вторая рука',
    'night.learn.h.nohand':'Пока не вижу вашу руку',
    'night.learn.h.nohand.b':'Поднимите её перед камерой',
    'night.learn.h.near':'Ещё ближе',
    'night.learn.h.near.b':'Кончики пальцев должны коснуться',
    'night.learn.volume':'Вправо — громче, влево — тише',
    'night.learn.volume.b':'Держите ноту и ведите руку в стороны',
    'night.learn.depth':'Дальше от камеры — больше простора',
    'night.learn.depth.b':'Держите ноту — полоска «Глубина» покажет, сколько',
    'night.learn.effectsL':'Левая рука: указательный — эхо',
    'night.learn.effectsR':'Правая рука: указательный — эхо',
    'night.learn.effects.b':'Коснитесь им большого и ведите вверх',
    'night.learn.fxmore':'Средний — тепло или яркость, безымянный — волна',
    'night.learn.fxmore.b':'Ведите вверх или вниз — звук сохранит, что вы поставили',
    'night.learn.menu':'Уберите руки из кадра',
    'night.learn.menu.b':'Появятся кнопки',
    'night.learn.menu2':'Это кнопки',
    'night.learn.menu2.b':'У круглых кнопок свои подписи. Коснитесь экрана, чтобы закончить',
    'night.learn.more':'Ещё',
    'night.learn.play':'Играть',
    /* SPACE-26: core keys in the stand's words (one word for one thing) */
    'night.fxHint':'Вторая рука меняет звук: коснитесь большим пальцем любого пальца и ведите вверх или вниз — указательный: эхо, средний: тепло или яркость, безымянный: волна. Звук остаётся таким, как вы оставили.',
    'night.music.off':'Выкл.',
    'space.ops.health':'Требует внимания', 'space.health.dark':'Мало света: в {at} камера замедлилась до {n} кадров в секунду, звук отзывается позже. Добавьте свет на руки игрока.', 'space.health.bt':'Звук идёт через Bluetooth: опаздывает примерно на {n} мс (замечено в {at}). Колонки по проводу отвечают сразу.', 'space.health.audio':'Браузер остановил звук.', 'space.health.audioBtn':'Включить звук', 'space.health.camera':'Камера остановилась. Стенд сам пробует снова каждые 20 секунд; если не помогает — проверьте провод.', 'space.health.cameraBtn':'Попробовать сейчас', 'space.health.update':'Готова новая версия. Она откроется при следующем запуске — или сейчас:', 'space.health.updateBtn':'Обновить сейчас',   // SPACE-26: what needs the operator (health.js)
    'space.ops.tab.now':'Сейчас', 'space.ops.h.quick':'Быстро', 'space.ops.h.state':'Стенд', 'space.ops.h.screen':'Что видно на экране', 'space.ops.h.computer':'Компьютер', 'space.ops.h.playing':'Что играет', 'space.ops.h.levels':'Громкость и звук в зале', 'space.ops.n.players':'Игроки', 'space.ops.n.played':'Сыграно', 'space.ops.n.longest':'Дольше всех', 'space.ops.hm':'{h} ч {m} мин', 'space.ops.min':'{m} мин', 'space.ops.up':'{t} · работает {d}', 'space.health.ok':'Понятно', 'space.state.cam':'Камера: кадров в секунду — {n}', 'space.state.camWait':'Камера включается', 'space.state.camOff':'Камера остановилась', 'space.state.sound':'Звук работает', 'space.state.soundOff':'Звук остановился', 'space.state.ver':'Новых версий нет', 'space.state.verNew':'Ждёт новая версия', 'space.state.quality':'Качество: {q}',   // SPACE-27: the operator's console
    'space.ops.h.check':'Перед открытием', 'space.check.go':'Проверить стенд', 'space.check.note':'Пять секунд: камера, свет, картинка и звук. Прозвучит короткий тестовый звук.', 'space.check.running':'Проверяем…', 'space.check.again':'Проверить ещё раз', 'space.check.camNone':'Камера: нет изображения', 'space.check.camNoneTip':'Проверьте кабель камеры и выберите камеру на странице «Руки».', 'space.check.cam':'Камера: {n} кадров в секунду', 'space.check.camTip':'Меньше 20 — звук отвечает с опозданием. Добавьте света перед игроком.', 'space.check.dark':'Мало света', 'space.check.darkTip':'Осветите место игрока спереди: лампа рядом с экраном.', 'space.check.light':'Света достаточно', 'space.check.picNone':'Картинка: не удалось измерить', 'space.check.picNoneTip':'Закройте панель на минуту и проверьте ещё раз.', 'space.check.pic':'Картинка: {n} кадров в секунду', 'space.check.picTip':'Картинка дёргается: выберите качество «Среднее» на странице «Экран».', 'space.check.sound':'Звук работает', 'space.check.soundOff':'Звук остановился', 'space.check.soundOffTip':'Коснитесь экрана один раз и проверьте ещё раз.', 'space.check.bt':'Звук идёт через Bluetooth', 'space.check.btTip':'Bluetooth опаздывает примерно на четверть секунды. Подключите колонки проводом.', 'space.check.heard':'Прозвучал тестовый звук', 'space.check.heardTip':'Не услышали? Проверьте колонки и громкость компьютера.', 'space.ops.h.brand':'Цвет и слова', 'space.ops.brand':'Цвет', 'space.ops.brandOwn':'Любой цвет', 'space.ops.brandPrev':'Кнопка', 'space.ops.brandNote':'В этот цвет окрасятся кнопки, акценты и свет. Цвет текста на нём подберётся сам.', 'space.ops.brandLook':'Как в оформлении', 'space.ops.w1':'Заголовок, строка 1', 'space.ops.w2':'Заголовок, строка 2 (цветом)', 'space.ops.wSub':'Строка под заголовком', 'space.ops.wNote':'Пусто — стандартные слова стенда на всех языках. Ваши слова показываются как написаны.', 'space.ops.wReset':'Вернуть стандартные слова', 'space.ops.h.hours':'Часы работы', 'space.ops.hours':'Работать по расписанию', 'space.ops.from':'Открытие', 'space.ops.to':'Закрытие', 'space.ops.hoursNote':'В другое время — чёрный экран, без звука, компьютер почти не нагружен. Стенд просыпается сам. Игру посетителя не прерывает.', 'space.sleep.now':'Усыпить сейчас', 'space.sleep.on':'Стенд спит. Проснётся в {t}.', 'space.sleep.onNow':'Стенд спит до следующего открытия.', 'space.sleep.wake':'Разбудить на час', 'space.sleep.soon':'Стенд уснёт, когда вы закроете панель.', 'space.sleep.cancel':'Не усыплять', 'space.sleep.woken':'Стенд разбужен вне часов работы до {t}.', 'space.state.hours':'Часы работы: {f}–{t}', 'space.ops.pin':'PIN панели', 'space.ops.pinSet':'Задать', 'space.ops.pinOff':'Убрать', 'space.ops.pinOnNote':'PIN задан: после удержания в углу панель спросит его. Забыли? Откройте адрес стенда с ?resetpin в конце.', 'space.ops.pinNone':'PIN не задан: панель открывается удержанием в углу. Четыре цифры защитят от гостей.', 'space.ops.pinSaved':'PIN сохранён. Запомните его.', 'space.ops.pinBad':'PIN — это четыре цифры.', 'space.pin.ask':'Введите PIN', 'space.pin.wrong':'Неверный PIN. Попробуйте ещё раз.', 'space.pin.locked':'Слишком много попыток. Подождите {s} с.', 'space.pin.cancel':'Отмена', 'space.pin.back':'Стереть',   // SPACE-28: colour, words, hours, the check, the PIN
    'space.clip.qr':'Ваш ролик', 'space.clip.scan':'Наведите сюда камеру телефона', 'space.clip.privacy':'Ролик без изображения с камеры, хранится у организатора.', 'space.ops.h.clips':'Ролик по QR-коду', 'space.ops.clips':'Ролик каждой игры по QR-коду', 'space.ops.clipUrl':'Адрес хранилища', 'space.ops.clipKey':'Ключ хранилища', 'space.ops.clipTest':'Проверить связь', 'space.ops.clipsNote':'В ролике — картинка игры и звук, без изображения с камеры. Он уходит только по адресу выше, в хранилище организатора. Программа для хранилища и как её поставить — в инструкции оператора.', 'space.clip.pinging':'Проверяем связь…', 'space.clip.pingDays':'Связь есть. Ролики хранятся {d} дн.', 'space.clip.pingOk':'Связь есть.', 'space.clip.ping.address':'Этот адрес не подходит: нужен защищённый адрес (https).', 'space.clip.ping.key':'Хранилище не приняло ключ.', 'space.clip.ping.http':'Хранилище ответило ошибкой. Проверьте адрес.', 'space.clip.ping.answer':'По этому адресу что-то отвечает, но не хранилище роликов.', 'space.clip.ping.reach':'Нет ответа. Проверьте интернет и адрес.', 'space.clip.why.address':'Введите адрес хранилища.', 'space.clip.why.key':'Введите ключ хранилища.', 'space.clip.why.offline':'Нет интернета — пока без роликов и QR.', 'space.clip.why.browser':'Этот браузер не умеет делать ролики. Откройте в Chrome или Edge.', 'space.clip.why.background':'Для роликов нужна картинка мира: выберите фон «Полный» на странице «Экран».', 'space.clip.counts':'Сегодня: снято роликов — {m}, отправлено — {s}, не отправлено — {f}.', 'space.state.clipsOff':'Ролики по QR: не готовы (см. страницу «Игроки»)', 'space.state.clips':'Ролики по QR: снято {m}, отправлено {s}',   // SPACE-29: the clip by QR
    'space.ops.h.remote':'Присмотр издалека', 'space.ops.remote':'Отправлять состояние стенда', 'space.ops.remoteName':'Название стенда', 'space.ops.remoteCode':'Код стенда', 'space.ops.remoteOpen':'Наведите телефон: откроется страница состояния с этим стендом.', 'space.ops.remoteLink':'Открыть страницу состояния', 'space.ops.remoteNote':'Раз в 5 минут — только числа: камера, звук, игроки за сегодня, версия, что требует внимания. Ни картинки, ни звука.', 'space.remote.sent':'Отправлено в {t}', 'space.remote.fail':'Не отправлено: нет связи с сайтом', 'space.remote.never':'Ещё ничего не отправлено: первая отправка через несколько секунд.', 'space.st.title':'Стенды', 'space.st.hint':'Код стенда — в панели оператора, на странице «Отчёт». Коды хранятся на этом телефоне.', 'space.st.codes':'Коды стендов', 'space.st.show':'Добавить', 'space.st.none':'От этого стенда пока нет данных. Включено ли «Отправлять состояние стенда» в его панели?', 'space.st.ago':'{m} мин назад', 'space.st.now':'только что', 'space.st.cam':'Камера: {n} кадров в секунду', 'space.st.camOff':'Камера не работает', 'space.st.dark':'Мало света', 'space.st.sound':'Звук работает', 'space.st.bt':'Звук работает (Bluetooth)', 'space.st.btWarn':'Через Bluetooth звук опаздывает: лучше провод', 'space.st.soundOff':'Звук остановился', 'space.st.players':'Сегодня: игроков {n}, {m} мин', 'space.st.asleep':'Спит по расписанию', 'space.st.update':'Ждёт новая версия', 'space.st.clips':'Ролики не отправляются', 'space.st.stale':'Давно нет связи: стенд включён?', 'space.st.remove':'Убрать', 'space.st.err':'Сайт не ответил. Проверьте интернет.',   // SPACE-30: looked after from afar
    'space.lic.title':'Это стенд Handsong Space', 'space.lic.body':'Музыкальный стенд, на котором играют руками, — для выставок, музеев и мероприятий. Открывается ключом от Handsong.', 'space.lic.key':'Ключ лицензии', 'space.lic.go':'Открыть стенд', 'space.lic.more':'О Space на handsong.app', 'space.lic.write':'Написать нам', 'space.lic.privacy':'В Handsong уходят только ключ, случайный номер этого компьютера, название его системы и минуты игры: ни картинки, ни звука.', 'space.lic.demoMark':'Демо', 'space.lic.phone':'Откройте эту ссылку на ноутбуке с камерой, где будет стоять стенд. Ключ начнёт работать там — с первой игры.', 'space.lic.copy':'Скопировать ссылку', 'space.lic.copied':'Скопировано. Отправьте ссылку себе и откройте её на ноутбуке стенда.', 'space.lic.copyHand':'Не получилось скопировать: нажмите на ссылку выше и удерживайте, чтобы скопировать.', 'space.ops.licPend':'Начнёт работать с первой игры на этом компьютере', 'night.room':'Мир', 'night.bgRoom':'Мир', 'night.roomSounds':'Звуки мира', 'night.clip.noRoom':'Остановите запись, чтобы сменить мир.', 'space.lic.why.offline':'Для первого запуска нужен интернет. Подключите компьютер и попробуйте ещё раз.', 'space.lic.why.unknown':'Такого ключа нет. Проверьте его или напишите нам.', 'space.lic.why.revoked':'Этот ключ отключён. Напишите нам.', 'space.lic.why.ended':'Срок ключа закончился. Напишите нам — продлим демо или подключим постоянный ключ; все настройки стенда сохранятся.', 'space.lic.why.busy':'Этот ключ уже работает на другом компьютере. Освободите его там (панель → Отчёт → Освободить этот компьютер) или напишите нам.', 'space.lic.why.clock':'Часы этого компьютера показывают неверное время (их перевели назад). Поставьте верное время и один раз подключитесь к интернету.', 'space.lic.why.hours':'Стенд долго работал без интернета. Подключите его один раз, и он продолжит.', 'space.lic.why.renew':'Стенду нужен интернет, чтобы продлить ключ. Подключите его, и он продолжит.', 'space.lic.why.server':'Сервер ключей не ответил. Попробуйте через минуту.', 'space.lic.why.checking':'Проверяем ключ…', 'space.lic.why.soon':'Этот ключ уже переносили в этом месяце. Если компьютер сломался, напишите нам.', 'space.lic.why.released':'Этот компьютер освобождён. Откройте ключ на новом компьютере.', 'space.lic.why.form':'Ключ — это три группы по четыре буквы и цифры, например ABCD-EFGH-JKMN.', 'space.lic.kind.demo':'Демо', 'space.lic.kind.pilot':'Пилот', 'space.lic.kind.year':'Год', 'space.lic.kind.event':'Одно мероприятие', 'space.ops.h.lic':'Лицензия', 'space.ops.licFree':'Освободить этот компьютер', 'space.ops.licOther':'Ввести другой ключ', 'space.ops.licSure':'Нажмите ещё раз, чтобы подтвердить', 'space.ops.licNote':'Один ключ — один компьютер. Чтобы перенести стенд на другой компьютер, сначала освободите этот (нужен интернет; раз в месяц), потом откройте ключ там.', 'space.ops.licKey':'Ключ {k}', 'space.ops.licFor':'Для: {n}', 'space.ops.licUntil':'до {d}', 'space.ops.licOffline':'без интернета до {d}', 'space.ops.licNone':'На этом компьютере пока нет ключа.',   // SPACE-31
    'space.prep.text':'Готовим картинку высокого качества… {p}%', 'space.prep.note':'Стенд откроется, когда всё загрузится.',   // SPACE-32
    'space.ops.h.ctl':'Управление с телефона', 'space.ops.ctl':'Управлять стендом с телефона', 'space.ops.ctlOpen':'Наведите телефон: откроется управление стендом. Не передавайте ссылку посторонним: у кого она есть, тот может управлять стендом.', 'space.ops.ctlLink':'Открыть управление', 'space.ops.ctlNew':'Новая ссылка (старая перестанет работать)', 'space.ops.ctlState':'На связи с Handsong: {t}', 'space.ops.ctlFail':'Нет связи с Handsong: сейчас телефон не достучится до стенда', 'space.ops.ctlNever':'Ещё не выходил на связь', 'space.ops.ctlNote':'Каждые 2 минуты стенд спрашивает Handsong, нет ли команд (каждые 3 секунды, пока управление открыто на телефоне). Отправляются настройки и цифры за сегодня — ни картинки, ни звука.', 'space.state.offReady':'Готов работать без интернета', 'space.state.offLoading':'Скачивается для работы без интернета: {p}%', 'space.state.offMissing':'Скачалось не всё: оставьте интернет включённым', 'space.state.ctl':'Управление с телефона: на связи', 'space.state.ctlOff':'Управление с телефона: нет связи', 'space.ph.title':'Управление стендом', 'space.ph.hint':'Изменения доходят до стенда за несколько секунд.', 'space.ph.connecting':'Подключаемся к стенду… (до 2 минут)', 'space.ph.online':'На связи', 'space.ph.offline':'Стенд не на связи (последний раз {m} мин назад)', 'space.ph.unknown':'Стенд ещё не выходил на связь. Проверьте, что он включён и у него есть интернет.', 'space.ph.badKey':'Эта ссылка больше не работает: возьмите новую в панели стенда.', 'space.ph.err':'Нет связи. Проверьте интернет на телефоне.', 'space.ph.sent':'Отправлено, ждём стенд…', 'space.ph.done':'Готово', 'space.ph.mode.start':'На стартовом экране', 'space.ph.mode.wait':'Ждёт игрока', 'space.ph.mode.play':'Сейчас играют', 'space.ph.mode.sleep':'Спит', 'space.ph.mode.locked':'Закрыт: нет рабочего ключа', 'space.ph.today':'Сегодня: игроков {n}, игры {m} мин', 'space.ph.h.sleep':'Сон и часы работы', 'space.ph.h.music':'Звук и музыка', 'space.ph.h.guests':'Игроки', 'space.ph.atOnceNote':'После смены стенд перезапустится (несколько секунд).', 'space.ph.h.care':'Обслуживание', 'space.ph.save':'Сохранить часы', 'space.ph.reload':'Перезапустить стенд', 'space.ph.update':'Установить новую версию', 'space.ph.sure':'Нажмите ещё раз, чтобы подтвердить', 'space.ph.licEnd':'Лицензия до {d}', 'space.ph.stands':'Ваши стенды', 'space.ph.remove':'Убрать с этого телефона', 'space.ph.none':'На этом телефоне ещё нет стендов. Наведите телефон на QR-код в панели стенда: «Отчёт» → «Управление с телефона».', 'space.ph.woken':'Не спит до {t}', 'space.ph.forced':'Уснёт, как только никто не будет играть', 'space.ph.owner':'Открыто со страницы ключей Handsong', 'space.ph.checkAt':'Последняя проверка: {t}',   // SPACE-33
  }),
});
for(const [lang, T] of Object.entries(NIGHT_TEXTS)) if(DICTS[lang]) Object.assign(DICTS[lang], T);
/* LANG-1: the six languages join after English and Russian (the order of the menu); the first visit then follows the device's language (core
   langsAdd reads the choice again with them); a stored choice stays */
export const NIGHT_LANGS=Object.freeze({ es:ES, pt:PT, de:DE, fr:FR, it:IT, ka:KA });
langsAdd(Object.keys(NIGHT_LANGS));
for(const [lang, T] of Object.entries(NIGHT_LANGS)) Object.assign(DICTS[lang], T);
