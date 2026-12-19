// The hand tracker of the Studio window: the camera → MediaPipe's hand model (the very files Handsong's apps ship, served by
// this program from inside itself — nothing goes over a network, no image leaves the computer) → per hand x, y, z and four
// pinches → the engine's resolver (`hands_frame`). Pinch maths as in Handsong: the thumb-to-fingertip distance over the
// palm's length (wrist → index base), with Light's distances (LIGHT-13, the founder: «hard to bring all four fingers to
// the thumb»): on below 0.25 / 0.25 / 0.27 / 0.29, off above 0.31 / 0.31 / 0.33 / 0.35 (index … little).
import { zOf } from './handcal.js';
const V = 'http://hsv.localhost/mediapipe/';
const TIPS = [8, 12, 16, 20], ON = [0.25, 0.25, 0.27, 0.29], OFF = [0.31, 0.31, 0.33, 0.35];
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const clamp01 = v => Math.max(0, Math.min(1, v));
// the depth law (ENGINE-24, Light's sensitivity): travel −1 … 1 and the hand set-up of this camera ({near, noise} or null);
// travel 0 without a set-up is the plain law below, to the bit
let DEPTH = { travel: 0, cal: null };
export const setDepth = d => { DEPTH = { travel: Math.max(-1, Math.min(1, +d?.travel || 0)), cal: d?.cal || null }; };
export const depthNow = () => ({ ...DEPTH });

/** One hand's landmarks → {x, y, z, pinch[4]} (pinch with hysteresis from `prev`; `z` given = the depth law's). The picture is
 *  a mirror: x = 1 − raw x. */
export function features(lm, prev, z) {
  const palm = dist(lm[0], lm[5]) || 1e-6;
  const pinch = TIPS.map((t, i) => { const r = dist(lm[4], lm[t]) / palm; return prev && prev[i] ? r <= OFF[i] : r < ON[i]; });
  const size = dist(lm[0], lm[9]); // the hand's size on the picture: far ≈ 0.08, near ≈ 0.27
  return { seen: true, x: clamp01(1 - lm[4].x), y: clamp01(lm[4].y), z: z ?? clamp01((size - 0.08) / 0.19), pinch };
}

/** The frame pump (as Handsong's core, vision.js LAT2a, rule #8): every new camera frame is snapshotted ONCE (an ImageBitmap)
 *  and detected at most once; the picture drawn is the very snapshot whose hands are drawn, so the points never trail the
 *  fingers. A snapshot that resolves after a newer one is dropped; a newer one replaces the one waiting; the snapshot shown
 *  stays open until the next is shown. `detect(bmp, ts)` → result; `deliver(result, bmp)`. `live` = CONTROL only: the picture
 *  handed over is the live source at drawing time, not the detected snapshot (the old bug: drawImage(video) after detection). */
export function pump(detect, deliver, { live = null } = {}) {
  let busy = false, pend = null, shown = null, done = 0, lastTs = 0, stopped = false;
  const st = { offered: 0, dropped: 0, detected: 0 };
  const run = () => {
    if (busy || !pend || stopped) return;
    busy = true; const { id, bmp } = pend; pend = null; done = id;
    try {
      const ts = lastTs = Math.max(performance.now(), lastTs + 1);
      const r = detect(bmp, ts); st.detected++;
      const pic = live ? live() : bmp;
      deliver(r, pic);
      if (shown && shown !== pic) shown.close?.(); shown = pic;
    } catch (e) { bmp.close?.(); throw e; }
    finally { busy = false; }
    if (pend) run();
  };
  return {
    offer(id, bmp) {
      st.offered++; if (stopped || id <= done || (pend && pend.id > id)) { st.dropped++; bmp.close?.(); return; }
      if (pend) { st.dropped++; pend.bmp.close?.(); }
      pend = { id, bmp }; run();
    },
    stats: () => ({ ...st }),
    stop() { stopped = true; pend?.bmp.close?.(); pend = null; shown?.close?.(); shown = null; },
  };
}

/** Start the camera and the model; `send(frame)` gets {t, hands:[left, right]} for every processed camera frame;
 *  `draw(result, hands, picture)` gets the very snapshot (an ImageBitmap) the hands were found on — open until the next call. */
export async function start(video, send, draw) {
  const { FilesetResolver, HandLandmarker } = await import(V + 'vision_bundle.mjs');
  const fs = await FilesetResolver.forVisionTasks(V + 'wasm');
  const hl = await HandLandmarker.createFromOptions(fs, { baseOptions: { modelAssetPath: V + 'hand_landmarker.task', delegate: 'GPU' }, runningMode: 'VIDEO', numHands: 2 });
  const stream = await navigator.mediaDevices.getUserMedia({ video: { width: 640, height: 480, frameRate: 30 } });
  video.srcObject = stream; await video.play();
  const prev = [null, null], dst = [{}, {}]; let stop = false, seq = 0, n = 0, ms = 0;
  const P = pump((bmp, ts) => { const a = performance.now(); const r = hl.detectForVideo(bmp, ts); ms += performance.now() - a; n++; return r; }, (r, bmp) => {
    const hands = [{ seen: false, x: 0, y: 0, z: 0, pinch: [false, false, false, false] }, { seen: false, x: 0, y: 0, z: 0, pinch: [false, false, false, false] }];
    (r.landmarks || []).forEach((lm, i) => {
      // the model names hands as on a mirrored picture; the camera's own picture is not mirrored: «Left» is the person's right
      const side = (r.handedness || r.handednesses)?.[i]?.[0]?.categoryName === 'Left' ? 1 : 0;
      if (hands[side].seen) return;
      hands[side] = features(lm, prev[side], zOf(lm, dst[side], performance.now(), DEPTH));
    });
    prev[0] = hands[0].seen ? hands[0].pinch : null; prev[1] = hands[1].seen ? hands[1].pinch : null;
    send({ t: performance.now() / 1000, hands }); draw?.(r, hands, bmp);
  });
  const onFrame = () => {
    if (stop) return; video.requestVideoFrameCallback(onFrame);
    const id = ++seq; createImageBitmap(video).then(b => P.offer(id, b), () => {});   // the frame on screen now = this callback's frame
  };
  video.requestVideoFrameCallback(onFrame);
  const label = stream.getVideoTracks()[0]?.label || '';   // only hashed (the set-up's key), never kept or sent
  return { stop: () => { stop = true; P.stop(); stream.getTracks().forEach(t => t.stop()); hl.close(); }, speed: () => n ? ms / n : 0, frames: () => n, stats: P.stats, label };
}
