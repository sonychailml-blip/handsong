// The Play window's hand set-up and depth settings (ENGINE-24): Light's LIGHT-4 (the playing hand held at its nearest point,
// two seconds; depth then counts from there — `handcal.js`, core's routine), LIGHT-9 (offered once, after about a minute of
// playing, when the hands leave the view and nothing else is open) and its sensitivity sheet's hand travel. Kept on this
// computer in the window's own storage: the travel and, per camera (its name hashed — never kept), the near size and the
// hold's noise. Numbers only (rule #33). Texts: Light's own, English and Russian.
import { createCalRun, calKey, calOk } from './handcal.js';
import { setDepth } from './tracker.js';

const STORE = 'handsong.studio.depth', OFFERED = 'handsong.studio.depthOffered', KEY = /^[0-9a-f]{8}$/;
export const OFFER = Object.freeze({ afterMs: 60e3, idleMs: 1500, stepMs: 100 });
const EN = Object.freeze({
  offerT: 'Set up your hand?', offer: 'One step, about 10 seconds: show the camera the hand you play with. Then the reverb follows its movement more closely.',
  set: 'Set up', skip: 'Later', near: 'The nearest point',
  wait: 'Hold your playing hand at the closest point it reaches while you play, the whole hand in the frame. From there it moves away.',
  hold: 'Good. Hold your hand still…', back: 'Your hand doesn’t fit the frame. Move it a little further from the camera.',
  closer: 'The camera can’t see your hand clearly from this far. Come closer.',
  still: 'Your hand is moving. Hold it for a couple of seconds; you can rest your elbow on a table.',
  cancel: 'Cancel', doneT: 'Done', done: 'Your hand is remembered. Nearer the camera, the sound is close and dry; farther, more reverb.',
  failT: 'Not measured', fail: 'The measurement didn’t work. Try again, holding your hand still.', again: 'Set up again',
  ok: 'Your hand is set up', none: 'Your hand isn’t set up', okBtn: 'OK',
});
const RU = Object.freeze({   // Light's own Russian rows
  offerT: 'Настроить руку?', offer: 'Один шаг, около 10 секунд: покажите камере руку, которой играете. Тогда ревер будет точнее следовать за её движением.',
  set: 'Настроить', skip: 'Потом', near: 'Ближняя точка',
  wait: 'Держите играющую руку в самой близкой к камере точке, до которой она доходит во время игры, — вся рука в кадре. Отсюда она будет отходить.',
  hold: 'Хорошо. Держите руку неподвижно…', back: 'Рука не помещается в кадр. Отодвиньте её чуть дальше от камеры.',
  closer: 'Камера плохо видит руку с такого расстояния. Подвиньтесь ближе.',
  still: 'Рука двигается. Подержите её пару секунд — можно опереться локтем о стол.',
  cancel: 'Отмена', doneT: 'Готово', done: 'Рука запомнена. Ближе к камере — звук рядом и суше; дальше — больше ревера.',
  failT: 'Не измерено', fail: 'Замер не получился. Попробуйте ещё раз и держите руку неподвижно.', again: 'Настроить заново',
  ok: 'Рука настроена', none: 'Рука не настроена', okBtn: 'OK',
});
/** The texts in the language in force (lang.js). */
export const TX = new Proxy({}, { get: (_, k) => (window.HL?.lang === 'ru' ? RU : EN)[k] });   // an empty target: a frozen one may not answer otherwise
const $ = id => document.getElementById(id);
const store = () => { try { return window.localStorage; } catch (e) { return null; } };
const clampT = v => Math.max(-1, Math.min(1, Math.round(100 * (+v || 0)) / 100));
let prefs = { travel: 0, cams: {} }, label = '', run = null, shown = null;

/** The kept settings, cleaned (a damaged part is dropped, never thrown). */
export function readPrefs(text) {
  let p = null; try { p = JSON.parse(text || 'null'); } catch (e) { p = null; }
  const out = { travel: 0, cams: {} }; if (!p || typeof p !== 'object') return out;
  out.travel = clampT(p.travel);
  for (const [k, c] of Object.entries(p.cams && typeof p.cams === 'object' ? p.cams : {})) if (KEY.test(k) && calOk(c)) out.cams[k] = { near: c.near, noise: c.noise };
  return out;
}
const save = () => { try { store()?.setItem(STORE, JSON.stringify(prefs)); } catch (e) { /* a blocked store keeps the session's */ } };
const cam = () => prefs.cams[calKey(label)] || null;
const apply = () => setDepth({ travel: prefs.travel, cal: cam() });

/** The camera that opened (its label only hashed): its own set-up, or none. */
export function initDepth(cameraLabel) { label = cameraLabel || ''; prefs = readPrefs(store()?.getItem(STORE)); apply(); }
export const travel = () => prefs.travel;
export function setTravel(v) { prefs = { ...prefs, travel: clampT(v) }; save(); apply(); return prefs.travel; }
export const calOn = () => !!cam();
export const calBusy = () => !!run;

// ---- the routine: while it runs the hands play nothing (the Play window sends no hand) ----
export function calStart(now = performance.now()) { run = createCalRun({ t: now, hand: null, farHold: true }); show('measure', null, run.state(now)); }
export function calCancel() { if (run) run.cancel(); run = null; show(null); }
/** One detected frame (the model's result) while the routine runs. */
export function calFrame(r, now = performance.now()) {
  if (!run) return;
  const st = run.frame({ t: now, hands: r?.landmarks || [], labels: (r?.handedness || r?.handednesses || []).map(h => h?.[0]?.categoryName) });
  if (st.phase === 'review') { const x = run.accept(); prefs = { ...prefs, cams: { ...prefs.cams, [calKey(label)]: { near: +x.near.toFixed(5), noise: +x.noise.toFixed(5) } } }; save(); apply(); run = null; show('done'); return; }
  if (st.phase === 'failed') { run = null; show('failed', st.reason); return; }
  show('measure', null, st);
}

// ---- the offer: once, after about a minute of playing, when the hands leave and nothing else is open ----
let played = 0, last = null, handAt = -Infinity;
const offered = () => { try { return store()?.getItem(OFFERED) === '1'; } catch (e) { return true; } };
export function offerTick(now, seen, playing, blocked) {
  const dt = last == null ? 0 : Math.max(0, Math.min(OFFER.stepMs, now - last)); last = now;
  if (seen) { handAt = now; if (playing) played += dt; }
  if (played < OFFER.afterMs || now - handAt < OFFER.idleMs || blocked || run || shown || calOn() || offered()) return false;
  try { store()?.setItem(OFFERED, '1'); } catch (e) { /* offered for this session */ }
  show('offer'); return true;
}

// ---- the screens: offer, measure (the line and the progress), done, failed ----
const ADVICE = { back: 'back', closer: 'closer', still: 'still' };
export function show(kind, reason, st) {
  shown = kind || null; const O = $('cal'); if (!O) return;
  O.hidden = !kind; O.dataset.kind = kind || ''; if (!kind) return;
  const T = $('calTitle'), P = $('calText'), bar = $('calProg'), go = $('calGo'), no = $('calNo');
  bar.parentElement.hidden = kind !== 'measure';
  if (kind === 'offer') { T.textContent = TX.offerT; P.textContent = TX.offer; go.textContent = TX.set; no.textContent = TX.skip; go.hidden = no.hidden = false; }
  else if (kind === 'measure') { T.textContent = TX.near; P.textContent = st?.advice ? TX[ADVICE[st.advice]] || TX.wait : st?.progress > 0 ? TX.hold : TX.wait;
    bar.style.width = Math.round(100 * (st ? st.progress : 0)) + '%'; go.hidden = true; no.textContent = TX.cancel; no.hidden = false; }
  else if (kind === 'done') { T.textContent = TX.doneT; P.textContent = TX.done; go.textContent = TX.okBtn; go.hidden = false; no.hidden = true; }
  else if (kind === 'failed') { T.textContent = TX.failT; P.textContent = reason === 'too-far' ? TX.closer : reason === 'not-still' ? TX.still : TX.fail;
    go.textContent = TX.again; no.textContent = TX.cancel; go.hidden = no.hidden = false; }
}
export const shownNow = () => shown;
export function wireCal(now = () => performance.now()) {
  $('calGo').onclick = () => { const k = $('cal').dataset.kind; if (k === 'offer' || k === 'failed') calStart(now()); else show(null); };
  $('calNo').onclick = () => calCancel();
}
// self-test only: the kept text, put back afterwards (the test never leaves a set-up behind)
export const keptDbg = () => [store()?.getItem(STORE) ?? null, store()?.getItem(OFFERED) ?? null];
export function restoreDbg([a, b]) {
  const s = store(); if (!s) return;
  if (a == null) s.removeItem(STORE); else s.setItem(STORE, a);
  if (b == null) s.removeItem(OFFERED); else s.setItem(OFFERED, b);
  played = 0; last = null; handAt = -Infinity; initDepth(label);
}
