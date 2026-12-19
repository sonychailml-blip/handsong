// The hand tracker of the Studio window: the camera → MediaPipe's hand model (the very files Handsong's apps ship, served by
// this program from inside itself — nothing goes over a network, no image leaves the computer) → per hand x, y, z and four
// pinches → the engine's resolver (`hands_frame`). Pinch maths as in Handsong: the thumb-to-fingertip distance over the
// palm's length (wrist → index base), with Light's distances (LIGHT-13, the founder: «hard to bring all four fingers to
// the thumb»): on below 0.25 / 0.25 / 0.27 / 0.29, off above 0.31 / 0.31 / 0.33 / 0.35 (index … little).
const V = 'http://hsv.localhost/mediapipe/';
const TIPS = [8, 12, 16, 20], ON = [0.25, 0.25, 0.27, 0.29], OFF = [0.31, 0.31, 0.33, 0.35];
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const clamp01 = v => Math.max(0, Math.min(1, v));

/** One hand's landmarks → {x, y, z, pinch[4]} (pinch with hysteresis from `prev`). The picture is a mirror: x = 1 − raw x. */
export function features(lm, prev) {
  const palm = dist(lm[0], lm[5]) || 1e-6;
  const pinch = TIPS.map((t, i) => { const r = dist(lm[4], lm[t]) / palm; return prev && prev[i] ? r <= OFF[i] : r < ON[i]; });
  const size = dist(lm[0], lm[9]); // the hand's size on the picture: far ≈ 0.08, near ≈ 0.27
  return { seen: true, x: clamp01(1 - lm[4].x), y: clamp01(lm[4].y), z: clamp01((size - 0.08) / 0.19), pinch };
}

/** Start the camera and the model; `send(frame)` gets {t, hands:[left, right]} for every camera frame; `draw(result)` for the picture. */
export async function start(video, send, draw) {
  const { FilesetResolver, HandLandmarker } = await import(V + 'vision_bundle.mjs');
  const fs = await FilesetResolver.forVisionTasks(V + 'wasm');
  const hl = await HandLandmarker.createFromOptions(fs, { baseOptions: { modelAssetPath: V + 'hand_landmarker.task', delegate: 'GPU' }, runningMode: 'VIDEO', numHands: 2 });
  const stream = await navigator.mediaDevices.getUserMedia({ video: { width: 640, height: 480, frameRate: 30 } });
  video.srcObject = stream; await video.play();
  const prev = [null, null]; let stop = false, last = -1, n = 0, ms = 0;
  const tick = () => {
    if (stop) return;
    const now = performance.now();
    if (video.currentTime !== last) {
      last = video.currentTime; const a = performance.now();
      const r = hl.detectForVideo(video, now); ms += performance.now() - a; n++;
      const hands = [{ seen: false, x: 0, y: 0, z: 0, pinch: [false, false, false, false] }, { seen: false, x: 0, y: 0, z: 0, pinch: [false, false, false, false] }];
      (r.landmarks || []).forEach((lm, i) => {
        // the model names hands as on a mirrored picture; the camera's own picture is not mirrored: «Left» is the person's right
        const side = (r.handedness || r.handednesses)?.[i]?.[0]?.categoryName === 'Left' ? 1 : 0;
        if (hands[side].seen) return;
        hands[side] = features(lm, prev[side]);
      });
      prev[0] = hands[0].seen ? hands[0].pinch : null; prev[1] = hands[1].seen ? hands[1].pinch : null;
      send({ t: now / 1000, hands }); draw?.(r, hands);
    }
    video.requestVideoFrameCallback(tick);
  };
  video.requestVideoFrameCallback(tick);
  return { stop: () => { stop = true; stream.getTracks().forEach(t => t.stop()); hl.close(); }, speed: () => n ? ms / n : 0, frames: () => n };
}
