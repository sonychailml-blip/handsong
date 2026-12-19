// The Play window (Light's laws on the Studio's assignments): the camera picture fills the window, mirrored; the note field
// of the hands record over it, drawn in the SAME crop the engine reads positions in (the picture covers the window, the
// hands' x and y are remapped into the visible part); the hands as points (no lines, the tips larger), every pinched
// fingertip ringed (amber when it plays notes, its finger's colour when it moves an effect); the controls' bars at the
// edges of their hand's side (levels are heard, not drawn); while no hand is in view the controls appear. The picture and
// the points are one camera frame: drawn in the frame callback right after that frame's detection.
import * as T from './tracker.js';
const inv = (c, a) => window.__TAURI__.core.invoke(c, a);
const $ = id => document.getElementById(id);
const cv = $('cv'), g = cv.getContext('2d');
const FX = ['#5aa9ff', '#a68bff', '#5fd39a', '#ffd84a'], AMBER = '#ffb44a', CREAM = a => `rgba(246,241,232,${a})`;
const FING = ['index', 'middle', 'ring', 'little'], TIPS = [8, 12, 16, 20], KEYS = ['C', 'C♯', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'A♭', 'A', 'B♭', 'B'];
let REC = null, FIELD = null, FV = null, MODES = [], OUT = { values: [], sounding: 0, held: [] }, SEEN = 0, TRACK = null, VIDEO = null, SHOWN = [];

// ---- the crop (Full's coverView, config.js): the video covers the window without distortion, and 12 % of the frame on
// every side stays OUTSIDE the picture (CAM_MARGIN) — a hand on the edge band of the field is still whole in the camera's
// frame and the model keeps it. The engine reads positions inside the visible part; a hand in the margin reads past 0..1
// (not clamped here: only the resulting choice saturates). ----
export const CAM_MARGIN = 0.12;
export const crop = (vw, vh, W, H, M = CAM_MARGIN) => {
  const va = vw / vh, ca = W / H, k = 1 - 2 * M;
  let fw, fh; if (ca >= va) { fw = 1; fh = va / ca; } else { fw = ca / va; fh = 1; }
  fw *= k; fh *= k; return { fw, fh, ox: (1 - fw) / 2, oy: (1 - fh) / 2 };
};
const remap = (C, x, y) => [(x - C.ox) / C.fw, (y - C.oy) / C.fh];
let CROP = { fw: 1, fh: 1, ox: 0, oy: 0 };

const fit = () => { const d = devicePixelRatio || 1; cv.width = innerWidth * d; cv.height = innerHeight * d; g.setTransform(d, 0, 0, d, 0, 0); };
addEventListener('resize', () => { fit(); paint(); });

// the play whose field is drawn: the right hand's first, else any
const pickField = () => { const ps = REC?.plays || []; return (ps.find(p => p.hand === 'right') || ps.find(p => p.hand === 'any') || ps[0])?.field ?? null; };
const load = async () => {
  REC = (await inv('hands_view')).record; FIELD = pickField();
  FV = FIELD ? await inv('field_view', { field: FIELD }) : null;
  if (!MODES.length) MODES = await inv('modes').catch(() => []);
  const m = FIELD?.mode, md = m && MODES.find(x => x.id === m.id);
  $('key').textContent = m ? KEYS[((m.key % 12) + 12) % 12] + (m.key_cents ? ` ${m.key_cents > 0 ? '+' : ''}${m.key_cents}¢` : '') : 'no notes';
  $('sub').textContent = md ? `${md.name} · ${md.degrees} notes · A4 = ${m.a4 ?? 440}` : FIELD ? `${FIELD.steps.length} steps a period` : 'the hands play nothing';
  paint();
};
addEventListener('focus', () => load());

// ---- drawing ----
const field = (W, H) => {
  if (!FV) return;
  const lit = new Set(OUT.held.map(h => FV.layout === 'bands' ? h.band : Math.round(h.cell - FIELD.lo)));
  g.textBaseline = 'middle';
  if (FV.layout === 'bands') {
    const seg = H / FV.bands;
    for (let b = 0; b < FV.bands; b++) {
      const y = H - (b + 1) * seg;
      if (b % 2) { g.fillStyle = CREAM(.035); g.fillRect(0, y, W, seg); }
      g.fillStyle = CREAM(.10); g.fillRect(0, Math.round(y), W, 1);
      g.font = `${lit.has(b) ? 600 : 500} ${Math.min(17, seg * .34)}px Inter, sans-serif`; g.fillStyle = lit.has(b) ? AMBER : CREAM(.62);
      g.fillText(FV.names[b].join('   '), 14, y + seg / 2);
      if (lit.has(b)) { g.strokeStyle = AMBER; g.lineWidth = 2; g.strokeRect(1, y + 1, W - 2, seg - 2); }
    }
  } else {
    const n = FV.cells.length, ax = FIELD.axis === 'x';
    for (let i = 0; i < n; i++) {
      const j = FIELD.flip ? n - 1 - i : i, a = j / n, s = 1 / n;
      const [x, y, w, h] = ax ? [a * W, 0, s * W, H] : [0, a * H, W, s * H];
      if (i % 2) { g.fillStyle = CREAM(.035); g.fillRect(x, y, w, h); }
      g.font = `${lit.has(i) ? 600 : 500} 15px Inter, sans-serif`; g.fillStyle = lit.has(i) ? AMBER : CREAM(.6);
      ax ? g.fillText(FV.cells[i], x + 6, H - 18) : g.fillText(FV.cells[i], 14, y + h / 2);
      if (lit.has(i)) { g.strokeStyle = AMBER; g.lineWidth = 2; g.strokeRect(x + 1, y + 1, w - 2, h - 2); }
    }
  }
};
// the bars: each named control that moves an effect or a macro, at its hand's edge; lit while its gate is open
const bars = (W, H, hands) => {
  const ctls = (REC?.controls || []).map((c, i) => ({ c, i })).filter(({ c }) => c.targets.every(t => !t.gain));
  const side = { left: [], right: [] };
  for (const x of ctls) (x.c.hand === 'left' ? side.left : side.right).push(x);
  for (const [s, list] of Object.entries(side)) list.forEach(({ c, i }, k) => {
    const h = hands[s === 'left' ? 0 : 1]; if (!h) return;
    const fi = FING.indexOf(c.finger), on = fi < 0 ? true : h.pinch[fi];
    const v = OUT.values[i] ?? c.start, t = c.targets[0], amt = t.from <= t.to ? v : 1 - v;
    const x = s === 'left' ? 34 + k * 34 : W - 34 - k * 34, top = H * .18, hh = H * .62, y = top + hh * (1 - amt), col = fi < 0 ? AMBER : FX[fi];
    g.fillStyle = 'rgba(16,15,14,.55)'; rr(x - 9, top, 18, hh, 9); g.fill();
    g.globalAlpha = on ? 1 : .5; g.fillStyle = col; rr(x - 9, y, 18, top + hh - y, 9); g.fill(); g.globalAlpha = 1;
    g.font = '600 11px Inter, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'top'; g.fillStyle = on ? col : CREAM(.6);
    g.fillText(c.name?.en || c.id, x, top + hh + 8); g.textAlign = 'left';
  });
};
const rr = (x, y, w, h, r) => { r = Math.max(0, Math.min(r, w / 2, h / 2)); g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); };
// a finger plays notes on this hand / moves a control on this hand
const plays = (side, fi) => (REC?.plays || []).some(p => (p.hand === side || p.hand === 'any') && p.finger === FING[fi]);
const moves = (side, fi) => (REC?.controls || []).some(c => (c.hand === side || c.hand === 'any') && c.finger === FING[fi]);
const points = (W, H, hands) => hands.forEach((h, si) => {
  if (!h?.lm) return; const side = si ? 'right' : 'left';
  const P = h.lm.map(p => { const [x, y] = remap(CROP, 1 - p.x, p.y); return [x * W, y * H]; });
  P.forEach(([x, y], i) => { const tip = [4, 8, 12, 16, 20].includes(i); g.fillStyle = CREAM(tip ? .95 : .55); g.beginPath(); g.arc(x, y, tip ? 5.5 : 3, 0, 7); g.fill(); });
  h.pinch.forEach((on, fi) => { if (!on) return;
    const [x, y] = P[TIPS[fi]], col = plays(side, fi) ? AMBER : moves(side, fi) ? FX[fi] : CREAM(.7);
    g.strokeStyle = col; g.lineWidth = 2.5; g.beginPath(); g.arc(x, y, 13, 0, 7); g.stroke();
    g.globalAlpha = .45; g.beginPath(); g.arc(x, y, 26, 0, 7); g.stroke(); g.globalAlpha = 1;
    g.fillStyle = col; g.beginPath(); g.arc(x, y, 6, 0, 7); g.fill(); });
});
// one frame: the picture (or a dark ground without a camera), the field, the bars, the points
function paint(video = VIDEO, hands = SHOWN) {
  const W = innerWidth, H = innerHeight;
  if (video?.videoWidth) {
    CROP = crop(video.videoWidth, video.videoHeight, W, H);
    g.save(); g.translate(W, 0); g.scale(-1, 1);
    g.drawImage(video, CROP.ox * video.videoWidth, CROP.oy * video.videoHeight, CROP.fw * video.videoWidth, CROP.fh * video.videoHeight, 0, 0, W, H);
    g.restore(); g.fillStyle = 'rgba(8,7,6,.30)'; g.fillRect(0, 0, W, H);
  } else { const bg = g.createRadialGradient(W / 2, H * .4, 10, W / 2, H / 2, W * .75); bg.addColorStop(0, '#2a221a'); bg.addColorStop(1, '#0c0a08'); g.fillStyle = bg; g.fillRect(0, 0, W, H); }
  field(W, H); bars(W, H, hands); points(W, H, hands);
}

// ---- the camera: positions remapped into the visible crop before the engine reads them ----
const side = (r, i) => (r.handedness || r.handednesses)?.[i]?.[0]?.categoryName === 'Left' ? 1 : 0;
const start = async () => {
  $('msg').textContent = 'starting the camera and the hand model…';
  try {
    VIDEO = Object.assign(document.createElement('video'), { muted: true, playsInline: true });
    TRACK = await T.start(VIDEO, f => {
      for (const h of f.hands) if (h.seen) { [h.x, h.y] = remap(CROP, h.x, h.y); }
      if (f.hands.some(h => h.seen)) SEEN = performance.now();
      return inv('hands_frame', f).then(o => { OUT = o; });
    }, (r, hs) => {
      const sh = [null, null]; (r.landmarks || []).forEach((lm, i) => { const s = side(r, i); if (!sh[s]) sh[s] = { lm, pinch: hs[s].pinch }; });
      SHOWN = sh; paint(VIDEO, sh);
    });
    $('msg').textContent = '';
  } catch (e) { $('msg').textContent = `the camera did not start: ${e}`; }
};
// the controls: shown while no hand has been seen for 1.2 s
setInterval(() => { const away = performance.now() - SEEN > 1200; $('ctl').classList.toggle('off', !away);
  if (TRACK) $('info').textContent = `the hand model: ${TRACK.speed().toFixed(1)} ms a frame · ${OUT.sounding} notes`; }, 200);

$('handsWin').onclick = () => inv('open_window', { name: 'hands' });
$('soundWin').onclick = () => inv('open_window', { name: 'sound' });
$('light').onclick = async () => {
  try { await inv('project_new', { name: 'like-light', scene: 'scene.light' }); }
  catch { try { await inv('project_open', { name: 'like-light' }); } catch (e) { $('msg').textContent = String(e); } }
  await load();
};

// ---- self-test (HS_SELFTEST: no camera; the drawing and the crop checked on synthetic frames) ----
const selftest = async () => {
  // Full's numbers: a 4:3 frame in a 16:9 window shows 0.76 of the width and 0.57 of the height; the picture's top edge
  // is frame y 0.215; CONTROL: without the margin the whole width would show
  const bad = [], C = crop(640, 480, 1600, 900), [cx, cy] = remap(C, .5, .5), [, ty] = remap(C, .3, .215), C0 = crop(640, 480, 1600, 900, 0);
  if (!(Math.abs(C.fw - .76) < 1e-12 && Math.abs(C.fh - .57) < 1e-12 && cx === .5 && cy === .5 && Math.abs(ty) < 1e-12 && C0.fw === 1)) bad.push(`crop ${JSON.stringify(C)} ${cx} ${cy} ${ty}`);
  const major = { axis: 'y', layout: 'bands', mode: { id: 'major', key: 0, key_cents: 0, a4: 440 }, base_hz: 261.6255653005986, period_cents: 1200, steps: [0, 100, 200, 300, 400, 500, 600, 700, 800, 900, 1000, 1100], lo: 0, hi: 12, rows: 1, row_axis: 'y', row_shift: 12 };
  const fv = await inv('field_view', { field: major }), f31 = await inv('field_view', { field: { ...major, mode: { ...major.mode, id: 'edo31-full' } } });
  if (!(fv.bands === 8 && fv.k === 4 && fv.names[0].join(' ') === 'C D E F' && fv.names[1].join(' ') === 'G A B C')) bad.push(`major bands ${JSON.stringify(fv.names.slice(0, 2))}`);
  if (!(f31.reg_bands === 1 && f31.bands === 9 && f31.names[0][0] === 'register')) bad.push(`31 bands ${f31.bands} ${f31.reg_bands}`);
  // the lit band: band 2 outlined in amber; CONTROL: with band 5 held, band 2's edge is not
  // a fully amber device pixel within ±3 device pixels of (x, y) (a 2-px line falls between pixels on a scaled screen)
  const amberAt = (x, y) => { const k = devicePixelRatio || 1, d = g.getImageData(Math.round(x * k) - 3, Math.round(y * k) - 3, 7, 7).data;
    for (let i = 0; i < d.length; i += 4) if (d[i] > 200 && d[i + 1] > 140 && d[i + 1] < 200 && d[i + 2] < 110) return true; return false; };
  const W = innerWidth, H = innerHeight, seg = H / 8, edge = H - 3 * seg + 1;
  const keep = [FIELD, FV, OUT]; FIELD = major; FV = fv;
  OUT = { values: [], sounding: 0, held: [{ play: 't', hand: 1, band: 2, cell: 0 }] }; paint(null, []); const lit = amberAt(W / 2, edge);
  OUT = { values: [], sounding: 0, held: [{ play: 't', hand: 1, band: 5, cell: 0 }] }; paint(null, []); const ctl = amberAt(W / 2, edge);
  if (!lit || ctl) bad.push(`lit band ${lit} control ${ctl}`);
  // a pinching fingertip of a hand that plays is ringed in amber
  const lm = Array.from({ length: 21 }, () => ({ x: .5, y: .5, z: 0 })); lm[8] = { x: .4, y: .3, z: 0 };
  REC = { ...(REC || {}), plays: [{ hand: 'right', finger: 'index', field: major }], controls: [] };
  CROP = { fw: 1, fh: 1, ox: 0, oy: 0 }; paint(null, [null, { lm, pinch: [true, false, false, false] }]);
  const ring = amberAt((1 - .4) * W + 13, .3 * H);
  if (!ring) bad.push('no amber ring at the pinch');
  [FIELD, FV, OUT] = keep; await load();
  // the engine's held notes: the record in force plays on a right-hand pinch and ends on release
  const pinch = on => ({ t: performance.now() / 1000, hands: [{ seen: false, x: 0, y: 0, z: 0, pinch: [false, false, false, false] }, { seen: true, x: .5, y: .5, z: .5, pinch: [on, false, false, false] }] });
  const o1 = await inv('hands_frame', pinch(true)), o2 = await inv('hands_frame', pinch(false));
  if (!(o1.held.length >= 1 && o1.held[0].hand === 1 && o1.sounding > 0 && o2.held.length === 0)) bad.push(`held ${JSON.stringify(o1.held)} → ${JSON.stringify(o2.held)}`);
  const fonts = await document.fonts.load('16px Inter').then(f => f.length > 0).catch(() => false); if (!fonts) bad.push('font');
  await inv('win_report', { win: 'play', text: bad.length ? `play window MISMATCH (${bad.join('; ')})`
    : `play window: Full's crop of a 4:3 camera in a 16:9 window (12 % of the frame outside the picture on every side: 0.76 × 0.57 shown, the visible part read back to 0..1), Full's bands of C major named C D E F / G A B C and 31 equal over a register band, the held band lit in amber (a held other band leaves it unlit), a pinching fingertip that plays ringed in amber, the engine's held note on a pinch and none after, Light's font: OK` });
};

fit();
(async () => { await load(); if (await inv('selftest')) return selftest().catch(e => inv('win_report', { win: 'play', text: `play window ERROR ${e}` })); start(); })();
