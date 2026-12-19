// Mock-up drawing for the play-screen variants (no camera, no sound): a dim «camera picture» of a person, the note field
// (Full's rectangles: bands bottom to top, four notes a band, one per finger), the hands as points (Light: no lines, the
// tips larger, every sounding finger lit with rings), the bars at the screen's edges. Everything here is a picture only.
const AMBER = '#ffb44a', CREAM = 'rgba(246,241,232,', FX = ['#5aa9ff', '#a68bff', '#5fd39a', '#ffd84a'];
const NAMES = ['C', 'D', 'E', 'F', 'G', 'A', 'B'];
// one hand's 21 points: wrist at (x, y), size s, tilt a, `side` 1 = the right hand on screen (thumb to the left),
// `pinch` = the fingers whose tips meet the thumb
function handPts(x, y, s, a, side, pinch = []) {
  const P = [[0, 0], [-.28, -.18], [-.45, -.38], [-.58, -.55], [-.68, -.7],
    [-.2, -.75], [-.22, -1.05], [-.23, -1.25], [-.24, -1.42], [0, -.8], [0, -1.12], [0, -1.34], [0, -1.52],
    [.18, -.75], [.2, -1.03], [.21, -1.22], [.22, -1.37], [.34, -.66], [.38, -.88], [.4, -1.02], [.41, -1.14]];
  const thumb = P[4], tips = [8, 12, 16, 20];
  pinch.forEach(f => { const t = tips[f]; const m = [(P[t][0] + thumb[0]) / 2, (P[t][1] + thumb[1]) / 2 - 0.05];
    P[t] = m; P[t - 1] = [(P[t - 1][0] + m[0]) / 2 + .05, (P[t - 1][1] + m[1]) / 2]; });
  if (pinch.length) P[4] = [(P[4][0] + P[tips[pinch[0]]][0]) / 2, (P[4][1] + P[tips[pinch[0]]][1]) / 2];
  const c = Math.cos(a), sn = Math.sin(a);
  return P.map(([px, py]) => { px *= -side; return [x + s * (px * c - py * sn), y + s * (px * sn + py * c)]; });
}
// the camera picture: a dim warm room, a person, the arms to the hands
function picture(g, W, H, hands) {
  const bg = g.createRadialGradient(W * .5, H * .38, 10, W * .5, H * .5, W * .75);
  bg.addColorStop(0, '#3a2f25'); bg.addColorStop(.55, '#1d1813'); bg.addColorStop(1, '#0c0a08'); g.fillStyle = bg; g.fillRect(0, 0, W, H);
  g.fillStyle = 'rgba(255,220,170,.05)'; g.fillRect(W * .07, H * .08, W * .2, H * .5); // a window far behind
  g.save(); g.filter = 'blur(6px)';
  g.fillStyle = '#4a3a2e'; g.beginPath(); g.ellipse(W * .5, H * .36, W * .055, H * .12, 0, 0, 7); g.fill();
  g.fillStyle = '#2f3440'; g.beginPath(); g.moveTo(W * .3, H); g.quadraticCurveTo(W * .32, H * .55, W * .5, H * .53); g.quadraticCurveTo(W * .68, H * .55, W * .7, H); g.fill();
  g.strokeStyle = '#2f3440'; g.lineCap = 'round'; g.lineWidth = W * .05;
  for (const h of hands) { const [wx, wy] = h.pts[0]; g.beginPath(); g.moveTo(wx < W / 2 ? W * .36 : W * .64, H * .64); g.quadraticCurveTo(wx < W / 2 ? W * .3 : W * .7, (H * .64 + wy) / 2 + H * .1, wx, wy + H * .02); g.stroke(); }
  g.fillStyle = '#6b5544'; for (const h of hands) { g.beginPath(); h.pts.forEach(([px, py], i) => i ? g.lineTo(px, py) : g.moveTo(px, py)); g.closePath(); g.fill(); g.beginPath(); g.arc(h.pts[9][0], (h.pts[0][1] + h.pts[9][1]) / 2, h.s * .42, 0, 7); g.fill(); }
  g.restore();
  g.fillStyle = 'rgba(8,7,6,.32)'; g.fillRect(0, 0, W, H);
}
// the note field over [x0, x1]: `bands` bands, four notes each, the names at the left edge; `on` = the sounding band
function field(g, x0, x1, H, o) {
  const { bands = 8, on = -1, scale = NAMES, start = 0, label = 'notes', chords = null, four = true } = o;
  const seg = H / bands;
  for (let b = 0; b < bands; b++) {
    const y = H - (b + 1) * seg;
    g.fillStyle = b % 2 ? 'rgba(246,241,232,.035)' : 'rgba(246,241,232,.0)'; g.fillRect(x0, y, x1 - x0, seg);
    g.strokeStyle = CREAM + '.10)'; g.lineWidth = 1; g.beginPath(); g.moveTo(x0, y + .5); g.lineTo(x1, y + .5); g.stroke();
    // Full's law for a 7-note scale: four notes a band, the block's top note doubled (C D E F | G A B C)
    const names = o.names ? o.names(b) : chords ? [chords[b % chords.length]] : four ? [0, 1, 2, 3].map(f => { const g = b * 4 + f, d = g % 8; return d === 7 ? scale[0] : scale[d]; }) : [scale[(start + b) % scale.length]];
    g.font = `${b === on ? 600 : 500} ${Math.min(17, seg * .34)}px Inter, sans-serif`; g.textBaseline = 'middle';
    g.fillStyle = b === on ? AMBER : CREAM + '.62)'; g.fillText(names.join('   '), x0 + 14, y + seg / 2);
    if (b === on) { g.strokeStyle = AMBER; g.lineWidth = 2; g.strokeRect(x0 + 1, y + 1, x1 - x0 - 2, seg - 2); }
  }
  g.font = '600 11px Inter, sans-serif'; g.fillStyle = CREAM + '.38)'; g.textBaseline = 'top'; g.fillText(label.toUpperCase(), x0 + 14, 10);
}
// a hand as points; every sounding fingertip lit with two rings (amber for notes, the effect's colour for an effects finger)
function points(g, h) {
  const tips = [8, 12, 16, 20];
  h.pts.forEach(([px, py], i) => { const tip = [4, 8, 12, 16, 20].includes(i); g.fillStyle = CREAM + (tip ? '.95)' : '.55)'); g.beginPath(); g.arc(px, py, tip ? 5.5 : 3, 0, 7); g.fill(); });
  for (const f of h.pinch || []) {
    const [px, py] = h.pts[tips[f]], col = h.fx ? FX[f] : AMBER, r = h.fx ? 22 + 20 * (h.amt?.[f] ?? .5) : 22 + 18 * (h.rev ?? .4);
    g.strokeStyle = col; g.lineWidth = 2.5; g.beginPath(); g.arc(px, py, 13, 0, 7); g.stroke();
    g.globalAlpha = .45; g.beginPath(); g.arc(px, py, r, 0, 7); g.stroke(); g.globalAlpha = 1;
    g.fillStyle = col; g.beginPath(); g.arc(px, py, 6, 0, 7); g.fill();
  }
}
// a set of vertical bars at an edge: [{lab, v, col, lit}]
function bars(g, x, H, set, dir = 1) {
  set.forEach((b, i) => {
    const bx = x + dir * i * 34, top = H * .18, h = H * .62, y = top + h * (1 - b.v);
    g.fillStyle = 'rgba(16,15,14,.55)'; roundRect(g, bx - 9, top, 18, h, 9); g.fill();
    g.fillStyle = b.col; g.globalAlpha = b.lit ? 1 : .55; roundRect(g, bx - 9, y, 18, top + h - y, 9); g.fill(); g.globalAlpha = 1;
    if (b.lit) { g.shadowColor = b.col; g.shadowBlur = 16; g.fillRect(bx - 3, y, 6, 2); g.shadowBlur = 0; }
    g.font = '600 11px Inter, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'top'; g.fillStyle = b.lit ? b.col : CREAM + '.6)'; g.fillText(b.lab, bx, top + h + 8); g.textAlign = 'left';
  });
}
function roundRect(g, x, y, w, h, r) { r = Math.min(r, w / 2, h / 2); g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
// a canvas that fills its box and redraws on resize: paint(g, W, H)
function stage(cv, paint) {
  const go = () => { const r = cv.getBoundingClientRect(), d = devicePixelRatio || 1; cv.width = r.width * d; cv.height = r.height * d; const g = cv.getContext('2d'); g.setTransform(d, 0, 0, d, 0, 0); paint(g, r.width, r.height); };
  addEventListener('resize', go); document.fonts.ready.then(go); go();
}
// the band under a hand's pinch (the first pinched finger's tip)
const bandAt = (h, H, bands, top = 0) => Math.max(0, Math.min(bands - 1, Math.floor((H - h.pts[[8, 12, 16, 20][h.pinch?.[0] ?? 0]][1]) / ((H - top) / bands))));
window.Mock = { bandAt, handPts, picture, field, points, bars, stage, roundRect, AMBER, FX, NAMES };
