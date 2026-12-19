// Timbre cards (the founder's decision): each timbre's own picture, drawn from its portrait — the engine plays one note of
// the timbre alone, offline, and measures its spectrum over time, its loudness and its brightness (hs-session::portrait) —
// and kept as a PNG in the Studio home (`cards/<id>-<hash>.png`): an edited timbre gets a new card. The drawing is
// deterministic: the same portrait, the same picture. Colour from brightness (teal = dark, amber = bright), the glowing
// strips are the spectrum over time (low at the bottom), the light line its loudness.
const Cards = (() => {
  const inv = (c, a) => window.__TAURI__.core.invoke(c, a);
  const W = 320, H = 200;
  const hueOf = c => { const t = Math.max(0, Math.min(1, Math.log2(Math.max(c, 100) / 200) / Math.log2(40))); return 185 - 150 * t; };
  const draw = (cv, P) => {
    const g = cv.getContext('2d'), w = cv.width, h = cv.height, hue = hueOf(P.centroid);
    const bg = g.createLinearGradient(0, 0, w, h); bg.addColorStop(0, `hsl(${hue} 28% 12%)`); bg.addColorStop(1, `hsl(${hue + 25} 22% 6%)`);
    g.fillStyle = bg; g.fillRect(0, 0, w, h);
    if (P.silent) { g.fillStyle = 'rgba(246,241,232,.4)'; g.font = '600 28px Inter, sans-serif'; g.textAlign = 'center'; g.fillText('silent', w / 2, h / 2 + 10); return; }
    const F = P.bands.length, B = P.bands[0].length, cw = w / F, ch = h / B;
    g.filter = 'blur(3px)';
    for (let f = 0; f < F; f++) for (let b = 0; b < B; b++) {
      const v = P.bands[f][b]; if (v < 0.03) continue;
      g.fillStyle = `hsla(${hue - 20 + 40 * b / B} 85% ${32 + 38 * v}% / ${Math.pow(v, 1.8).toFixed(3)})`;
      g.fillRect(f * cw, h - (b + 1) * ch, cw + 1, ch + 1);
    }
    g.filter = 'none';
    g.strokeStyle = 'rgba(246,241,232,.78)'; g.lineWidth = 2; g.lineJoin = 'round'; g.beginPath();
    P.env.forEach((e, f) => { const x = (f + 0.5) * cw, y = h * (0.94 - 0.8 * e); f ? g.lineTo(x, y) : g.moveTo(x, y); }); g.stroke();
  };
  const urls = new Map(); // id → object URL, for this window until `forget`
  const png = cv => new Promise(r => cv.toBlob(async b => r(Array.from(new Uint8Array(await b.arrayBuffer()))), 'image/png'));
  /** The card's picture: kept, else drawn now from the portrait and kept. → an object URL. */
  const url = async id => {
    if (urls.has(id)) return urls.get(id);
    let b = await inv('timbre_card', { id });
    if (!b) { const P = await inv('timbre_portrait', { id }); const cv = Object.assign(document.createElement('canvas'), { width: W, height: H }); draw(cv, P); b = await png(cv); await inv('timbre_card_save', { id, png: b }); }
    const u = URL.createObjectURL(new Blob([new Uint8Array(b)], { type: 'image/png' })); urls.set(id, u); return u;
  };
  const forget = () => { for (const u of urls.values()) URL.revokeObjectURL(u); urls.clear(); };
  /** An <img> that fills in when the card is ready. */
  const img = (id, cls = 'card-img') => { const i = Object.assign(document.createElement('img'), { className: cls, alt: '' }); url(id).then(u => { i.src = u; }).catch(() => i.classList.add('none')); return i; };
  return { draw, url, img, forget, png, W, H };
})();
