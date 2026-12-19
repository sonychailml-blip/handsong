// The Studio window's page: on-screen keys; the project (its name, new / open / save as); the sound — macros, layers,
// every timbre with all its settings (from the timbre passport), the effect chains; undo/redo — each change is in the
// project's journal at once. Talks to the engine only through Tauri commands (inside this program; no network).
const inv = (c, a) => window.__TAURI__.core.invoke(c, a);
const $ = id => document.getElementById(id);
const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
const steps = [0, 2, 4, 5, 7, 9, 11, 12], keys = 'asdfghjk', held = new Map();
const typing = () => ['INPUT', 'SELECT'].includes(document.activeElement?.tagName) && document.activeElement.type !== 'range';
const on = k => { if (held.has(k)) return; const id = 1000 + k; held.set(k, id); $('keys').children[k].classList.add('on'); inv('note_on', { id, key: 60 + steps[k], vel: 0.8 }); };
const off = k => { const id = held.get(k); if (id === undefined) return; held.delete(k); $('keys').children[k].classList.remove('on'); inv('note_off', { id }); };
steps.forEach((_, k) => { const b = el('button', { textContent: keys[k].toUpperCase() });
  b.onpointerdown = () => on(k); b.onpointerup = b.onpointerleave = () => off(k); $('keys').append(b); });
// during the tap test a key taps (no note): how late after its click it comes is the recording delay
let TESTING = false;
const tap = async () => { const { n } = await inv('latency_tap'); const o = $('latOut'); if (o) o.textContent = ` ${n} taps`; if (n >= 14) $('latBtn')?.click(); };
addEventListener('keydown', e => { if (typing() || e.ctrlKey) return; if (TESTING) { if (!e.repeat && (keys.includes(e.key) || e.key === ' ')) { e.preventDefault(); tap(); } return; } const k = keys.indexOf(e.key); if (k >= 0 && !e.repeat) on(k); });
addEventListener('keyup', e => { const k = keys.indexOf(e.key); if (k >= 0) off(k); });
const measure = async () => {
  const t = []; for (let i = 0; i < 500; i++) { const a = performance.now(); await inv('ping', { t: a }); t.push(performance.now() - a); }
  t.sort((a, b) => a - b); const q = p => t[Math.floor(p * (t.length - 1))].toFixed(2);
  return `round trip: median ${q(0.5)} ms · 95 % ${q(0.95)} ms · worst ${q(1)} ms`;
};

let DIV = []; // note values, from the view

// ---- the song: transport, loop, record, export; its tracks; its notes over time (click: play from there) ----
let SONG = null, REC = '', NOW = { beat: 0, playing: false };
const PAL = ['#ecc878', '#8ab4f8', '#9ad79a', '#f08a8a', '#c9a0f0', '#7fd6d0'];
const tname = x => x.name?.en || x.id;
const drawSong = V => {
  const S = V.scene, g = S.song; SONG = g || null; SCENE_BPM = S.tempo ?? 120; const tr = g?.tracks || [];
  if (REC && !tr.some(x => x.id === REC)) REC = '';
  const rec = el('select', { title: Tr('record the keys into a track (the take is written when playing stops)', 'записывать клавиши в дорожку (дубль пишется, когда игра остановится)') },
    new Option(Tr('record: off', 'запись: выкл.'), ''), ...tr.map(x => new Option(Tr(`record into «${tname(x)}»`, `писать в «${tname(x)}»`), x.id)));
  rec.value = REC; rec.onchange = () => { REC = rec.value; quiet(inv('rec_arm', { track: REC || null })); };
  const br = g?.brace || { from: 0, to: 16, on: false };
  const loop = el('input', { type: 'checkbox', checked: !!br.on, disabled: !g, title: Tr('loop between the two beats', 'повтор между двумя долями') });
  const nb = v => el('input', { type: 'number', value: v, step: 1, min: 0, style: 'width:4em', disabled: !g });
  const from = nb(br.from), to = nb(br.to);
  loop.onchange = from.onchange = to.onchange = () => quiet(inv('edit', { path: '/song/brace', value: { from: +from.value, to: +to.value, on: loop.checked } }));
  const fmtSel = el('select', {}, new Option('24-bit', '24'), new Option('16-bit', '16'), new Option('32-bit float', '32f'));
  const out = el('span', { id: 'exportOut' });
  const exp = btn(Tr('Export WAV', 'Экспорт WAV'), Tr('render the song offline into the project folder', 'просчитать песню в папку проекта'), async () => { out.textContent = Tr(' rendering...', ' просчёт...');
    try { const x = await inv('song_export', { format: fmtSel.value }); out.textContent = ` ${x.path}: ${x.secs.toFixed(1)} s, ${x.lufs} LUFS, true peak ${x.true_peak} dBTP`; }
    catch (e) { out.textContent = ' ' + e; } }, '');
  const clk = el('input', { type: 'checkbox', checked: !!NOW.click, title: Tr('a click on every beat while playing (heard here only, never in an export)', 'щелчок на каждой доле во время игры (слышен только здесь, в экспорт не попадает)') });
  clk.onchange = () => inv('click', { on: clk.checked });
  const latOut = el('span', { id: 'latOut' });
  const latBtn = el('button', { id: 'latBtn', textContent: TESTING ? Tr('Done', 'Готово') : Tr('Measure', 'Измерить'), title: Tr('tap A..K or the space bar with the click (14 taps); the delay is kept for this output', 'стучите A..K или пробелом вместе со щелчком (14 ударов); задержка запоминается для этого выхода') });
  latBtn.onclick = async () => {
    if (!TESTING) { await inv('latency_test', { cmd: 'start' }); TESTING = true; latBtn.textContent = Tr('Done', 'Готово'); latOut.textContent = Tr(' tap with the click...', ' стучите со щелчком...'); return; }
    TESTING = false; latBtn.textContent = Tr('Measure', 'Измерить');
    try { const x = await inv('latency_test', { cmd: 'stop' }); latOut.textContent = ` measured ${x.ms} ms (spread ${x.spread_ms} ms, ${x.taps} taps)`; latIn.value = x.ms; }
    catch (e) { latOut.textContent = ' ' + e; } };
  const latIn = el('input', { type: 'number', min: 0, max: 500, step: 1, value: NOW.rec_latency_ms ?? 0, style: 'width:4.5em', title: Tr('the recording delay in ms (a take is moved this much earlier)', 'задержка записи в мс (дубль сдвигается на столько раньше)') });
  latIn.onchange = () => inv('latency_set', { ms: +latIn.value }).catch(e => { latOut.textContent = ' ' + e; });
  const mexp = btn(Tr('Export MIDI', 'Экспорт MIDI'), Tr('the playing note tracks as a MIDI file (tuned notes as pitch bends) in the project folder', 'нотные дорожки как MIDI-файл (настроенные ноты — питч-бендами) в папку проекта'), async () => {
    try { const x = await inv('midi_export'); out.textContent = ` ${x.path}: ${x.words.join('; ')}`; } catch (e) { out.textContent = ' ' + e; } }, '');
  $('transport').replaceChildren(btn(Tr('Play', 'Играть'), Tr('play the song', 'играть песню'), () => quiet(inv('transport', { cmd: 'play' })), ''),
    btn(Tr('Stop', 'Стоп'), Tr('stop (a take being recorded is written)', 'стоп (записываемый дубль сохраняется)'), () => quiet(inv('transport', { cmd: 'stop' })), ''),
    btn(Tr('To start', 'В начало'), Tr('back to beat 0', 'назад к доле 0'), () => quiet(inv('transport', { cmd: 'seek', beat: 0 })), ''),
    ' ', el('span', { id: 'pos' }), ' ', rec, Tr(' · loop ', ' · повтор '), loop, Tr(' beats ', ' доли '), from, Tr(' to ', ' до '), to, Tr(' · click ', ' · щелчок '), clk, ' · ', fmtSel, exp, mexp, out,
    el('div', {}, Tr('recording delay ', 'задержка записи '), latIn, ' ms ', latBtn, latOut, el('span', { id: 'outLat' })));
  const add = el('select', { title: Tr('the layer set the new track plays', 'набор слоёв, который играет новая дорожка') }, ...S.sets.map(x => new Option(Tr(`+ track playing «${x.id}»`, `+ дорожка с «${x.id}»`), x.id)));
  const addBtn = btn(Tr('Add', 'Добавить'), Tr('a new note track', 'новая нотная дорожка'), () => quiet(inv('song_track_add', { set: add.value, name: '' })));
  const file = el('input', { placeholder: Tr('path to a .wav or .mid file', 'путь к файлу .wav или .mid'), size: 40, title: Tr('the file is copied into the project; the original is never touched', 'файл копируется в проект; оригинал не трогается') });
  const imp = btn('Import WAV', 'a new audio track playing this file from the start', () => quiet(inv('audio_import', { path: file.value })));
  const mimp = btn('Import MIDI', 'note tracks from a MIDI file, playing the chosen layer set (an empty song takes its tempo too)', async () => { let w = null;
    await quiet(inv('midi_import', { path: file.value, set: add.value }).then(x => { w = x.words; return x.view; }));
    if (w) $('songOut').textContent = ' ' + w.join('; '); });
  $('tracks').replaceChildren(...tr.map((x, i) => {
    const base = `/song/tracks/${x.id}`;
    if (x.kind === 'audio') {
      const bus = el('select', {}, ...['master', ...S.buses.map(b => b.id)].map(b => new Option(b, b, false, b === (x.bus || 'master'))));
      bus.onchange = () => quiet(inv('edit', { path: `${base}/bus`, value: bus.value === 'master' ? '' : bus.value }));
      const lv = el('input', { type: 'number', min: 0, max: 4, step: 0.05, value: x.gain ?? 1, style: 'width:4.5em', title: 'level (1 = as recorded)' });
      lv.onchange = () => quiet(inv('edit', { path: `${base}/gain`, value: +lv.value }));
      const chk = (k, t) => { const c = el('input', { type: 'checkbox', checked: !!x[k], title: t }); c.onchange = () => quiet(inv('edit', { path: `${base}/${k}`, value: c.checked })); return el('label', {}, c, ' ' + k); };
      return el('div', { className: 'track' }, el('span', { className: 'sw', style: `background:${PAL[i % PAL.length]}` }), el('b', { textContent: tname(x) }),
        'audio into', bus, 'level', lv, chk('mute', 'silent'), chk('solo', 'only the solo tracks play'),
        el('span', { textContent: `${(x.clips || []).length} clip${(x.clips || []).length === 1 ? '' : 's'}` }),
        btn('×', 'remove this track (its media file stays in the project)', () => quiet(inv('change', { edit: { op: 'remove', path: '/song/tracks', at: i } }))));
    }
    const set = el('select', {}, ...S.sets.map(s => new Option(s.id, s.id, false, s.id === x.set))); set.onchange = () => quiet(inv('edit', { path: `${base}/set`, value: set.value }));
    const chk = (k, t) => { const c = el('input', { type: 'checkbox', checked: !!x[k], title: t }); c.onchange = () => quiet(inv('edit', { path: `${base}/${k}`, value: c.checked })); return el('label', {}, c, ' ' + k); };
    return el('div', { className: 'track' }, el('span', { className: 'sw', style: `background:${PAL[i % PAL.length]}` }), el('b', { textContent: tname(x) }),
      'plays', set, chk('mute', 'silent'), chk('solo', 'only the solo tracks play'), el('span', { textContent: `${(x.notes || []).length} notes` }),
      btn('clear', 'remove every note of this track (one step)', () => quiet(inv('edit', { path: `${base}/notes`, value: [] }))),
      btn('×', 'remove this track', () => quiet(inv('change', { edit: { op: 'remove', path: '/song/tracks', at: i } }))));
  }), el('div', {}, add, addBtn, ' · ', file, imp, mimp, el('span', { id: 'songOut' })));
  paintRoll();
};
// the notes of every track over beats (pitch upwards), the loop brace, the play position
// a clip's length is in seconds (audio is not stretched); drawn in beats at the song's first tempo
const clipBeats = c => c.len * ((SONG?.tempo?.[0]?.bpm) ?? SCENE_BPM) / 60;
let SCENE_BPM = 120;
const rollSpan = () => { const e = SONG ? Math.max(0, ...SONG.tracks.flatMap(t => [...(t.notes || []).map(n => n.beat + n.len), ...(t.clips || []).map(c => c.beat + clipBeats(c))])) : 0;
  return Math.max(16, Math.ceil((e + 2) / 4) * 4); };
const paintRoll = () => {
  const c = $('roll'), g = c.getContext('2d'), W = c.width, H = c.height; g.clearRect(0, 0, W, H);
  const span = rollSpan(), x = b => b / span * W; const ns = SONG ? SONG.tracks.flatMap((t, i) => (t.notes || []).map(n => [i, n])) : [];
  const cs = SONG ? SONG.tracks.flatMap((t, i) => (t.clips || []).map(c => [i, c])) : [];
  g.fillStyle = '#262a36'; for (let b = 0; b <= span; b += 4) g.fillRect(Math.round(x(b)), 0, 1, H);
  const br = SONG?.brace; if (br?.on) { g.fillStyle = 'rgba(236,200,120,.08)'; g.fillRect(x(br.from), 0, x(br.to) - x(br.from), H); }
  if (ns.length) {
    const ls = ns.map(([, n]) => Math.log2(n.hz)), lo = Math.min(...ls) - 0.2, hi = Math.max(...ls) + 0.2, y = h => H - (Math.log2(h) - lo) / (hi - lo) * H;
    for (const [i, n] of ns) { g.fillStyle = PAL[i % PAL.length]; g.globalAlpha = SONG.tracks[i].mute ? 0.25 : 0.55 + 0.45 * n.vel; g.fillRect(x(n.beat), y(n.hz) - 2, Math.max(2, x(n.len)), 4); }
    g.globalAlpha = 1;
  }
  cs.forEach(([i, c], k) => { g.fillStyle = PAL[i % PAL.length]; g.globalAlpha = SONG.tracks[i].mute ? 0.2 : 0.45; g.fillRect(x(c.beat), H - 10 - (k % 3) * 9, Math.max(2, x(clipBeats(c))), 7); g.globalAlpha = 1; });
  if (!ns.length && !cs.length) { g.fillStyle = '#667'; g.font = '13px system-ui'; g.fillText(SONG ? 'no notes yet: choose «record into…», press Play and play the keys' : 'no song yet: add a track below', 12, H / 2); }
  g.fillStyle = NOW.playing ? '#ecc878' : '#889'; g.fillRect(Math.round(x(NOW.beat)), 0, 2, H);
};
$('roll').onclick = e => { const r = $('roll').getBoundingClientRect(); quiet(inv('transport', { cmd: 'seek', beat: Math.round((e.clientX - r.left) / r.width * rollSpan() * 4) / 4 })); };
setInterval(async () => {
  const s = await inv('stats'); const moved = s.playing || s.beat !== NOW.beat; NOW = s;
  const p = $('pos'); if (p) p.textContent = Tr(`bar ${s.bar} beat ${(s.in_bar + 1).toFixed(2)} · ${s.bpm.toFixed(1)} bpm${s.recording ? ` · recording (${s.take})` : ''}`, `такт ${s.bar} доля ${(s.in_bar + 1).toFixed(2)} · ${s.bpm.toFixed(1)} уд/мин${s.recording ? ` · запись (${s.take})` : ''}`);
  const ol = $('outLat'); if (ol) ol.textContent = Tr(` · the output «${s.device}» reports ${s.out_latency_ms.toFixed(1)} ms`, ` · выход «${s.device}» сообщает ${s.out_latency_ms.toFixed(1)} мс`);
  if (moved) paintRoll();
}, 80);
// ---- controls: a slider is heard while it moves (preview) and written once when let go (edit) ----
const fmt = (v, unit) => (Math.abs(v) >= 100 ? v.toFixed(0) : Math.abs(v) >= 10 ? v.toFixed(1) : v.toFixed(2)) + (unit ? ' ' + unit : '');
// a «log» control moves in ratios (from 0: a cube curve); the slider runs 0..1000
const toPos = (v, k) => k.log ? (k.min > 0 ? Math.log(v / k.min) / Math.log(k.max / k.min) : Math.cbrt(Math.max(0, v - k.min) / (k.max - k.min))) * 1000 : v;
const fromPos = (x, k) => { let v = k.log ? (k.min > 0 ? k.min * (k.max / k.min) ** (x / 1000) : k.min + (k.max - k.min) * (x / 1000) ** 3) : +x;
  if (k.int) v = Math.round(v); return +v.toPrecision(5); };
const num = (name, k, value, path) => {
  // a note value (delay / tremolo sync): a menu of divisions, «off» = the free setting
  if (k.unit === 'div' && DIV.length) { const s = el('select', {}, ...DIV.map((d, i) => new Option(d, i, false, i === Math.round(value))));
    s.onchange = () => act(inv('edit', { path, value: +s.value })); return el('div', { className: 'ctl' }, el('span', { textContent: name }), s, el('span')); }
  const r = el('input', { type: 'range', min: k.log ? 0 : k.min, max: k.log ? 1000 : k.max, step: k.int ? 1 : k.log ? 1 : (k.max - k.min) / 400, value: toPos(value, k) });
  const out = el('span', { textContent: fmt(value, k.unit) });
  r.oninput = () => { const v = fromPos(r.value, k); out.textContent = fmt(v, k.unit); inv('preview', { path, value: v }).catch(() => {}); };
  r.onchange = () => act(inv('edit', { path, value: fromPos(r.value, k) }));
  return el('div', { className: 'ctl' }, el('span', { textContent: name }), r, out);
};
const choice = (name, of, value, path) => {
  const s = el('select', {}, ...of.map(o => new Option(o, o, false, o === value)));
  s.onchange = () => act(inv('edit', { path, value: s.value }));
  return el('div', { className: 'ctl' }, el('span', { textContent: name }), s, el('span'));
};
const bool = (name, value, path) => {
  const c = el('input', { type: 'checkbox', checked: !!value }); c.onchange = () => act(inv('edit', { path, value: c.checked }));
  return el('div', { className: 'ctl' }, el('span', { textContent: name }), c, el('span'));
};
const field = (f, value, path) => f.kind.type === 'num' ? num(f.key, f.kind, value ?? f.kind.min, path)
  : f.kind.type === 'choice' ? choice(f.key, f.kind.of, value, path) : bool(f.key, value, path);
// the words in the language in force (lang.js; HL.tr: this file has a local `tr`)
const Tr = (en, ru) => HL.tr(en, ru);
const btn = (t, title, fn, cls = 'small') => { const x = el('button', { className: cls, textContent: t, title }); x.onclick = fn; return x; };
const change = edit => act(inv('change', { edit }));

// ---- an own wave: harmonic bars per frame (drag to draw; one stroke = one change); morph moves between the frames ----
const ownWave = (h, [nf, nh], path) => {
  const fr = Array.from({ length: nf }, (_, f) => Array.from({ length: nh }, (_, k) => (h[f] ?? h[0] ?? [1])[k] ?? 0));
  const W = 6, H = 48, box = el('div', { className: 'own' });
  fr.forEach((bars, f) => {
    const c = el('canvas', { width: nh * W, height: H, title: `frame ${f + 1}: harmonic amplitudes (drag)` }), g = c.getContext('2d');
    const paint = () => { g.clearRect(0, 0, c.width, H); g.fillStyle = '#8ab'; bars.forEach((a, k) => g.fillRect(k * W + 1, H * (1 - a), W - 2, H * a)); };
    const at = e => { const r = c.getBoundingClientRect(); const k = Math.floor((e.clientX - r.left) / r.width * nh);
      if (k >= 0 && k < nh) { bars[k] = Math.round(Math.min(1, Math.max(0, 1 - (e.clientY - r.top) / r.height)) * 100) / 100; paint(); } };
    let down = false;
    c.onpointerdown = e => { down = true; c.setPointerCapture(e.pointerId); at(e); };
    c.onpointermove = e => { if (down) at(e); };
    c.onpointerup = () => { if (!down) return; down = false; act(inv('edit', { path, value: fr })); };
    paint(); box.append(el('span', { textContent: `frame ${f + 1} ` }), c, ' ');
  });
  return box;
};

// ---- one timbre, every setting, drawn from the passport ----
const NEW = { osc: { shape: 'saw' }, filters: { kind: 'lp' }, env: {}, lfo: {}, mods: { src: 'lfo1', dst: 'f1.cutoff', depth: 0 }, macros: { value: 0 } };
const TITLE = { voice: 'Voice', osc: 'Oscillator', noise: 'Noise', filters: 'Filter', amp: 'Amp', env: 'Envelope', lfo: 'LFO', mods: 'Modulation', macros: 'Macro' };
const timbreEditor = (t, V) => {
  const base = `/timbres/${t.id}`, box = el('div', { className: 'timbre' });
  for (const sec of V.passport) {
    const val = t[sec.key];
    if (!sec.max) { box.append(el('div', { className: 'sec' }, el('b', { textContent: TITLE[sec.key] }),
      ...sec.fields.map(f => field(f, val[f.key], `${base}/${sec.key}/${f.key}`)))); continue; }
    val.forEach((item, i) => {
      const h = el('b', { textContent: `${TITLE[sec.key]} ${i + 1}${sec.key === 'env' && i === 0 ? ' (volume)' : ''} ` },
        btn('×', 'remove', () => change({ op: 'remove', path: `${base}/${sec.key}`, at: i })));
      box.append(el('div', { className: 'sec' }, h, ...sec.fields.map(f => field(f, item[f.key], `${base}/${sec.key}/${i}/${f.key}`)),
        ...(sec.key === 'osc' && item.shape === 'table' && item.table === 'own' ? [ownWave(item.harmonics, V.own, `${base}/osc/${i}/harmonics`)] : [])));
    });
    if (val.length < sec.max) box.append(el('div', { className: 'sec add' },
      btn(`+ ${TITLE[sec.key].toLowerCase()}`, 'add', () => change({ op: 'insert', path: `${base}/${sec.key}`, at: val.length, value: NEW[sec.key] }), '')));
  }
  box.append(el('div', { className: 'sec' }, el('b', { textContent: 'Filters' }), field(V.routing, t.routing, `${base}/routing`)));
  return box;
};

// ---- the hands: what each pinch and axis does, in words (the tracker comes next; the new window draws this later) ----
const FING = { index: 'index', middle: 'middle', ring: 'ring', little: 'little' };
const drawHands = async () => {
  const H = await inv('hands_view'); const R = H.record;
  $('handsFrom').textContent = H.from === 'scene' ? '· this scene\'s own' : H.from === 'basic' ? '· basic (the scene has none of its own)' : '';
  const line = t => el('div', { textContent: t });
  const tgt = t => t.scene_macro ? `macro «${t.scene_macro}»` : t.macro !== undefined ? `timbre macro ${t.macro + 1} of «${t.slot}»` : t.fx ? `${t.param} of ${t.fx}` : `level of ${t.gain}`;
  const rows = [];
  const fc = c => c.family ? `Full's chord ${c.family} ${c.label}` : `the mode's own chord${c.seventh ? ' with the seventh' : ''}`;
  for (const p of R?.plays || []) rows.push(line(`${p.hand} hand, thumb + ${FING[p.finger]}: plays «${p.sets.join('» + «')}»` + (p.full_chord ? `, ${fc(p.full_chord)}` : p.chord?.length ? `, chords (steps 0, ${p.chord.join(', ')})` : ', single notes')
    + ` · ${p.field.hi - p.field.lo + 1} cells along ${p.field.axis}` + (p.slide !== 'off' ? `, slide: ${p.slide}` : '') + (p.expr?.length ? ` · ${p.expr.map(x => `${x.axis} → expression ${x.dim}`).join(', ')}` : '')));
  for (const [i, c] of (R?.controls || []).entries()) rows.push(line(`${c.hand} hand` + (c.finger !== 'none' ? `, thumb + ${FING[c.finger]}` : '') + `, ${c.axis} (${c.mode === 'rel' ? 'grab' : 'follow'}) → `
    + c.targets.map(tgt).join(', ') + (H.values[i] !== undefined ? ` · now ${H.values[i].toFixed(2)}` : '')));
  for (const w of H.words) rows.push(el('div', { className: 'warn', textContent: w }));
  // the field's mode and key (Full's modes): every play takes them; two periods across. A chord play plays Full's chord
  // there (a palette type, or the mode's own rule with or without the seventh; the chord mode where the mode has them);
  // a mode without chords: degrees 0, 2, 4; no mode: semitones 0, 4, 7
  MODES ??= await inv('modes');
  const cur = R?.plays?.[0]?.field?.mode, ms = el('select', {}, new Option(Tr('12 equal steps (no mode)', '12 равных ступеней (без лада)'), ''), ...MODES.map(m => new Option(`${HL.nm(m.names) || m.name} · ${m.tuning}`, m.id, false, m.id === cur?.id)));
  const ks = el('select', {}, ...['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'].map((n, i) => new Option(n, i, false, i === (cur?.key ?? 0))));
  const chordy = p => !!(p.chord?.length || p.full_chord);
  const C = cur ? await inv('mode_chords', { id: cur.id, chordMode: cur.chord_mode ?? null }) : null;
  const curC = R?.plays?.find(p => p.full_chord)?.full_chord;
  const cms = el('select', {}, ...(C?.modes || []).map(([id, n]) => new Option(n, id, false, id === C.mode)));
  const cs = el('select', {}, new Option(Tr('the mode\'s own chord', 'собственный аккорд лада'), 'rule'), ...(C?.seventh ? [new Option(Tr('the mode\'s own chord + seventh', 'собственный аккорд лада + септима'), 'rule7')] : []),
    ...(C?.families || []).flatMap(f => f.types.map(([k, n]) => new Option(`${f.name}: ${n}`, `${f.id}\u0000${k}`))));
  cs.value = !curC ? 'rule' : curC.family ? `${curC.family}\u0000${curC.label}` : curC.seventh ? 'rule7' : 'rule';
  const put = async (keepChord) => { if (!R) return; const m = MODES.find(x => x.id === ms.value); const rec = structuredClone(R);
    const cm = m && m.id === cur?.id && C?.modes.length ? cms.value : undefined;
    const D = m ? await inv('mode_chords', { id: m.id, chordMode: cm ?? null }) : null;
    let want = { oct: 1 };
    const known = v => v === 'rule' || (v === 'rule7' && D.seventh) || D.families.some(f => f.types.some(([k]) => `${f.id}\u0000${k}` === v));
    if (D?.has) { const v = keepChord && known(cs.value) ? cs.value : (D.families[0] ? `${D.families[0].id}\u0000${D.families[0].types[0][0]}` : 'rule');
      if (v === 'rule7') want.seventh = true; else if (v !== 'rule') { const [family, label] = v.split('\u0000'); want = { family, label, oct: 1 }; } }
    for (const p of rec.plays) { const ch = chordy(p); delete p.full_chord;
      if (m) { p.field = { ...p.field, mode: { id: m.id, key: +ks.value, a4: 440, ...(cm ? { chord_mode: cm } : {}) }, lo: 0, hi: 2 * m.degrees - 1 };
               if (ch) { if (D.has) { p.chord = []; p.full_chord = want; } else p.chord = [2, 4]; } }
      else { delete p.field.mode; p.field.lo = 0; p.field.hi = 24; if (ch) p.chord = [4, 7]; } }
    act(inv('edit', { path: '/hands', value: rec })); };
  ms.onchange = () => put(false); ks.onchange = cs.onchange = cms.onchange = () => put(true);
  rows.unshift(el('div', {}, Tr('Mode for the hands: ', 'Лад для рук: '), ms, Tr(' key ', ' тональность '), ks,
    ...(C?.has && R?.plays?.some(chordy) ? [Tr(' chords ', ' аккорды '), cs, ...(C.modes.length ? [Tr(' as ', ' как '), cms] : [])] : [])));
  $('hands').replaceChildren(...rows);
};
let MODES = null;

$('handsWin').onclick = () => inv('open_window', { name: 'hands' }).catch(e => { $('handsOut').textContent = 'hands window: ' + e; });
$('soundWin').onclick = () => inv('open_window', { name: 'sound' }).catch(e => { $('handsOut').textContent = 'sound window: ' + e; });
$('playWin').onclick = () => inv('open_window', { name: 'play' }).catch(e => { $('handsOut').textContent = 'play window: ' + e; });
// ---- the page from a view ----
const open = new Set(); // timbre panels the person opened (kept across redraws)
const draw = V => {
  const S = V.scene; DIV = V.divisions;
  $('tempo').value = S.tempo ?? 120; $('tempo').onchange = () => act(inv('edit', { path: '/tempo', value: +$('tempo').value }));
  $('lat').textContent = V.latency ? `· engine delay ${V.latency} samples (oversampling; every path waits for it)` : '';
  drawSong(V); drawHands();
  $('undo').disabled = !V.can_undo; $('redo').disabled = !V.can_redo;
  $('projHow').textContent = V.how ? `· last change: ${V.how}` : '';
  $('projDir').textContent = Tr(`folder: ${V.dir}`, `папка: ${V.dir}`) + (V.notes.length ? ` — ${V.notes.join('; ')}` : '');
  const ps = $('projects'); ps.replaceChildren(...V.projects.map(p => new Option(p, p, false, p === V.project)));
  ps.onchange = () => act(inv('project_open', { name: ps.value }));
  $('newFrom').replaceChildren(...V.scenes.map(s => new Option(s.name, s.id)));
  $('macros').replaceChildren(...S.macros.map((m, i) => num(m.name.en || `Macro ${i + 1}`, { min: 0, max: 1, unit: '' }, m.value, `/macros/${i}/value`)));
  const libOpts = sel => [...V.library.filter(t => !t.mine).map(t => new Option(t.name, t.id, false, t.id === sel)),
                          ...V.library.filter(t => t.mine).map(t => new Option('★ ' + t.name, t.id, false, t.id === sel))];
  // layers: every set, each layer's timbre slot, transpose, level and pan
  $('layers').replaceChildren(...S.sets.map(st => {
    const d = el('div', { className: 'chain' }, el('h3', { textContent: `set «${st.id}» — one key sounds every layer` }));
    st.layers.forEach((ly, i) => {
      const p = `/sets/${st.id}/layers/${i}`;
      const s = el('select', {}, ...S.slots.map(x => new Option(x.id, x.id, false, x.id === ly.slot)));
      s.onchange = () => act(inv('edit', { path: p + '/slot', value: s.value }));
      d.append(el('div', { className: 'fx' }, el('b', { textContent: `layer ${i + 1} ` }, s, btn('×', 'remove the layer', () => change({ op: 'remove', path: `/sets/${st.id}/layers`, at: i }))),
        num('octave', { min: -3, max: 3, int: true, unit: '' }, ly.octave, p + '/octave'), num('semitones', { min: -12, max: 12, int: true, unit: 'st' }, ly.semi, p + '/semi'),
        num('cents', { min: -100, max: 100, unit: 'ct' }, ly.cents, p + '/cents'), num('level', { min: 0, max: 1, unit: '' }, ly.level, p + '/level'),
        num('pan', { min: -1, max: 1, unit: '' }, ly.pan, p + '/pan')));
    });
    if (st.layers.length < 8) { const a = el('select', {}, new Option(Tr('+ layer', '+ слой'), ''), ...S.slots.map(x => new Option(x.id, x.id)));
      a.onchange = () => { if (a.value) change({ op: 'insert', path: `/sets/${st.id}/layers`, at: st.layers.length, value: { slot: a.value } }); }; d.append(el('div', {}, a)); }
    return d;
  }));
  // timbres: each slot's timbre (choose, keep as mine, remove), its level, and every setting of its sound
  $('timbres').replaceChildren(...S.slots.map(sl => {
    const t = S.timbres.find(x => x.id === sl.timbre);
    const pick = el('select', {}, ...libOpts(sl.timbre)); pick.onchange = () => act(inv('slot_timbre', { slot: sl.id, timbre: pick.value }));
    const nm = el('input', { placeholder: 'name', size: 12 });
    const keep = btn(Tr('Keep as my timbre', 'Сохранить как мой тембр'), Tr('save this sound under a name of your own', 'сохранить этот звук под своим именем'), () => act(inv('timbre_save_as', { slot: sl.id, name: nm.value })), '');
    const det = el('details', { open: open.has(sl.id) }, el('summary', { textContent: Tr('Sound settings', 'Настройки звука') }), t ? timbreEditor(t, V) : el('p', { textContent: Tr('not carried', 'не загружен') }));
    det.ontoggle = () => det.open ? open.add(sl.id) : open.delete(sl.id);
    return el('div', { className: 'chain' }, el('h3', {}, `«${sl.id}» `, pick, ' ', btn('×', 'remove this timbre and its layers', () => act(inv('slot_remove', { slot: sl.id })))),
      num('level', { min: 0, max: 1.5, unit: '' }, sl.gain, `/slots/${sl.id}/gain`), el('div', {}, nm, keep), det);
  }));
  const add = el('select', {}, new Option(Tr('+ timbre', '+ тембр'), ''), ...libOpts(''));
  add.onchange = () => { if (add.value) act(inv('slot_add', { timbre: add.value })); }; $('timbres').append(add);
  // effect chains; a split's branches are lists of their own, drawn inside it (splits nest two deep)
  const addFx = (list, n, depth) => {
    const a = el('select', {}, new Option(Tr('+ effect', '+ эффект'), ''), ...V.kinds.filter(k => depth < 2 || k !== 'split').map(k => new Option(k, k)));
    a.onchange = () => { if (a.value) change({ op: 'insert', path: list, at: n, value: a.value === 'split' ? { kind: 'split', branches: [[], []] } : { kind: a.value } }); };
    // a preset's effects added at the end; this list kept as a preset of one's own (name typed in place, Enter saves)
    const pr = el('select', { title: Tr('add the effects of a chain preset', 'добавить эффекты из готовой цепи') }, new Option(Tr('+ preset', '+ готовая цепь'), ''),
      ...V.chain_presets.map(c => new Option((c.mine ? '★ ' : '') + c.name, c.id)));
    pr.onchange = () => { if (pr.value) act(inv('chain_insert', { list, at: n, preset: pr.value })); };
    const keep = btn('keep as preset', 'save these effects as a chain preset of your own', () => {
      const name = el('input', { placeholder: 'preset name', size: 14 });
      name.onkeydown = e => { if (e.key === 'Enter') act(inv('chain_save_as', { list, name: name.value })); if (e.key === 'Escape') name.replaceWith(keep); };
      keep.replaceWith(name); name.focus();
    });
    return el('span', {}, a, ' ', pr, ...(n ? [' ', keep] : []));
  };
  const fxList = (fxs, own, depth) => fxs.map((f, i) => {
    const b = el('b', { textContent: f.kind + ' ' });
    if (i > 0) b.append(btn('↑', 'earlier in the chain', () => act(inv('move_fx', { list: f.list, from: i, to: i - 1 }))));
    b.append(btn('×', 'remove', () => change({ op: 'remove', path: f.list, at: i })));
    if (f.keyed) { // side-chain: listen to another bus instead of this one (ducking)
      const k = el('select', { title: Tr('side-chain: the bus this effect listens to', 'сайдчейн: шина, которую слушает этот эффект') }, new Option(Tr('listens to itself', 'слушает себя'), '', false, !f.key),
        ...S.buses.filter(x => x.id !== own).map(x => new Option(Tr(`listens to «${x.id}»`, `слушает «${x.id}»`), x.id, false, x.id === f.key)));
      k.onchange = () => act(inv('edit', { path: `${f.list}/${i}/key`, value: k.value })); b.append(' ', k);
    }
    const d = el('div', { className: 'fx' }, b, ...f.params.map(p => num(p.key, p, p.value, p.path)));
    if (f.kind === 'split') { // parallel branches, summed; an empty branch = the clean signal
      const at = `${f.list}/${i}/branches`;
      d.append(btn('+ branch', 'another parallel branch (clean until you add effects)', () =>
        change(f.branches.length ? { op: 'insert', path: at, at: f.branches.length, value: [] } : { op: 'set', path: at, value: [[]] })));
      f.branches.forEach((br, bi) => d.append(el('div', { className: 'branch' },
        el('i', {}, `branch ${bi + 1}${br.length ? '' : ' (clean)'} `, addFx(`${at}/${bi}`, br.length, depth + 1), ' ',
          btn('× branch', 'remove this branch', () => change({ op: 'remove', path: at, at: bi }))),
        ...fxList(br, own, depth + 1))));
    }
    return d;
  });
  $('chains').replaceChildren(...V.chains.map(c => el('div', { className: 'chain' }, el('h3', {}, c.label + ' ', addFx(c.base + '/chain', c.fx.length, 0)),
    ...fxList(c.fx, c.base.split('/')[2], 0))));
  return V;
};
const act = p => p.then(draw).then(v => { $('projMsg').textContent = ''; return v; }).catch(e => { $('projMsg').textContent = String(e); throw e; });
const quiet = p => act(p).catch(() => {});
$('undo').onclick = () => quiet(inv('undo')); $('redo').onclick = () => quiet(inv('redo')); $('save').onclick = () => quiet(inv('save'));
$('newBtn').onclick = () => quiet(inv('project_new', { name: $('projName').value, scene: $('newFrom').value }));
$('saveAs').onclick = () => quiet(inv('project_save_as', { name: $('projName').value }));
addEventListener('keydown', e => { if (typing()) return; if (e.ctrlKey && e.key === 'z') { e.preventDefault(); $('undo').click(); } if (e.ctrlKey && (e.key === 'y' || e.key === 'Z')) { e.preventDefault(); $('redo').click(); } });
addEventListener('unhandledrejection', e => e.preventDefault()); // errors are shown beside the buttons
HL.ready.then(() => inv('project')).then(draw);
$('langBtn').onclick = () => HL.set(HL.lang === 'ru' ? 'en' : 'ru');
$('ping').onclick = async () => { $('pingOut').textContent = await measure(); };

// ---- self-test (HS_SELFTEST=1): measure, play muted, edit, read back, report and close ----
(async () => {
  if (!(await inv('selftest'))) return;
  const wait = ms => new Promise(r => setTimeout(r, ms));
  const ping = await measure();
  [0, 4, 7].forEach((st, i) => inv('note_on', { id: 9000 + i, key: 60 + st, vel: 0.8 }));
  await wait(1500); const s = await inv('stats');
  [0, 1, 2].forEach(i => inv('note_off', { id: 9000 + i }));
  let jr = 'journal: ';
  try {
    // a parameter edit (live), a macro edit (live), undo both, redo one — read back each time
    const v0 = await inv('project'); const p0 = v0.chains[0].fx[0].params.find(p => p.key === 'mix');
    const a = await inv('edit', { path: p0.path, value: 0.123 }); const m = await inv('edit', { path: '/macros/1/value', value: 0.9 });
    const got = a.chains[0].fx[0].params.find(p => p.key === 'mix').value;
    const u1 = await inv('undo'); const u2 = await inv('undo'); const r1 = await inv('redo');
    const back = u2.chains[0].fx[0].params.find(p => p.key === 'mix').value, again = r1.chains[0].fx[0].params.find(p => p.key === 'mix').value;
    const ok = Math.abs(got - 0.123) < 1e-6 && a.how === 'live' && m.how === 'live' && Math.abs(back - p0.value) < 1e-6 && Math.abs(again - 0.123) < 1e-6 && u1.scene.macros[1].value === v0.scene.macros[1].value;
    jr += ok ? `edit live, macro live, undo ×2 back to ${back}, redo → ${again}: OK` : `MISMATCH (${got}, ${a.how}, ${m.how}, ${back}, ${again})`;
    await inv('undo');
    // structure: add an effect (a rebuild), move it, undo both — the chain is back as it was
    const keysC = v0.chains.find(c => c.base === '/slots/keys'), n0 = keysC.fx.length, w0 = (await inv('stats')).swaps;
    const s1 = await inv('change', { edit: { op: 'insert', path: '/slots/keys/chain', at: n0, value: { kind: 'eq' } } });
    const s2 = await inv('change', { edit: { op: 'insert', path: '/slots/keys/chain', at: n0 + 1, value: { kind: 'utility' } } });
    const s3 = await inv('move_fx', { list: '/slots/keys/chain', from: n0 + 1, to: n0 });
    const order = s3.chains.find(c => c.base === '/slots/keys').fx.map(f => f.kind).join(',');
    const t1 = await inv('undo'); await inv('undo'); const t3 = await inv('undo');
    const n3 = t3.chains.find(c => c.base === '/slots/keys').fx.length;
    const sok = s1.how === 'rebuilt' && s2.how === 'rebuilt' && s3.how === 'rebuilt' && order.endsWith('utility,eq') && t1.chains.find(c => c.base === '/slots/keys').fx.map(f => f.kind).join(',').endsWith('eq,utility') && n3 === n0;
    inv('note_on', { id: 9100, key: 64, vel: 0.8 }); await wait(400); const st = await inv('stats'); inv('note_off', { id: 9100 });
    const swaps = st.swaps - w0; // six rebuilds = six engines taken over by the audio thread (the exact proof)
    jr += sok && st.voices === 3 && swaps === 6 ? `; structure: add ×2, move, undo ×3 — ${swaps} engines taken over, a note in the newest: ${st.voices} voices: OK` : `; structure MISMATCH (${s1.how} ${order} ${n3}/${n0}, voices ${st.voices}, swaps ${swaps})`;
    await wait(1500);

    // timbres and layers: every step read back; programs and engines taken over are counted exactly
    const start = JSON.stringify((await inv('project')).scene); const c0 = await inv('stats');
    const tid = (await inv('project')).scene.slots.find(x => x.id === 'pad').timbre;
    const e1 = await inv('edit', { path: `/timbres/${tid}/filters/0/cutoff`, value: 1500 });
    const e2 = await inv('change', { edit: { op: 'insert', path: `/timbres/${tid}/osc`, at: 2, value: { shape: 'sine', level: 0.3 } } });
    await wait(200); const c1 = await inv('stats');
    const e3 = await inv('edit', { path: `/timbres/${tid}/voice/polyphony`, value: 6 });
    const e4 = await inv('edit', { path: '/sets/main/layers/1/level', value: 0.2 });
    await wait(200); const c2 = await inv('stats');
    const tok = e1.how === 'live' && e2.how === 'live' && c1.progs - c0.progs === 2 && c1.swaps === c0.swaps && e3.how === 'rebuilt' && e4.how === 'live' && c2.swaps - c1.swaps === 1
      && e2.scene.timbres.find(x => x.id === tid).osc.length === 3 && Math.abs(e4.scene.sets[0].layers[1].level - 0.2) < 1e-6;
    jr += tok ? `; timbre: cutoff live, + oscillator live (2 programs taken over, 0 engines), polyphony rebuilt (1 engine), layer level live: OK`
              : `; timbre MISMATCH (${e1.how} ${e2.how} progs ${c1.progs - c0.progs} swaps ${c1.swaps - c0.swaps}/${c2.swaps - c1.swaps} ${e3.how} ${e4.how})`;
    // a slot added (4 voices per note), removed (3), the pad kept as «My pad» (a new u. id, in the library)
    const f1 = await inv('slot_add', { timbre: 'bass.round' }); const nid = f1.scene.slots[f1.scene.slots.length - 1].id;
    inv('note_on', { id: 9200, key: 60, vel: 0.8 }); await wait(400); const vA = (await inv('stats')).voices; inv('note_off', { id: 9200 }); await wait(1500);
    const f2 = await inv('slot_remove', { slot: nid });
    inv('note_on', { id: 9201, key: 60, vel: 0.8 }); await wait(400); const vB = (await inv('stats')).voices; inv('note_off', { id: 9201 });
    const f3 = await inv('timbre_save_as', { slot: 'pad', name: 'My pad' }); const mine = f3.scene.slots.find(x => x.id === 'pad').timbre;
    const fok = vA === 4 && vB === 3 && !f2.scene.slots.some(x => x.id === nid) && mine.startsWith('u.') && f3.library.some(t => t.id === mine && t.name === 'My pad' && t.mine);
    jr += fok ? `; slots: + bass → ${vA} voices, removed → ${vB}, kept as «My pad» (${mine.slice(0, 6)}…): OK` : `; slots MISMATCH (${vA} ${vB} ${mine})`;
    // seven steps undone: the scene is exactly what it was
    for (let i = 0; i < 7; i++) await inv('undo');
    const same = JSON.stringify((await inv('project')).scene) === start;
    jr += same ? '; undo ×7: the scene is exactly as before: OK' : '; undo ×7 MISMATCH';
    // projects: save as, new from a factory scene, open the first again — each one's own scene
    const first = (await inv('project')).project;
    const g1 = await inv('project_save_as', { name: 'second' }); const g2 = await inv('project_new', { name: 'third', scene: 'demo.layers' });
    const g3 = await inv('project_open', { name: first });
    let bad = ''; try { await inv('project_new', { name: '..\\evil', scene: 'demo.layers' }); bad = 'accepted'; } catch (e) { bad = 'refused'; }
    const pok = g1.project === 'second' && JSON.stringify(g1.scene) === start && g2.project === 'third' && g2.scene.id === 'demo.layers'
      && g3.project === first && JSON.stringify(g3.scene) === start && g3.projects.includes('second') && g3.projects.includes('third') && bad === 'refused';
    jr += pok ? `; projects: save as «second», new «third» (demo.layers), open «${first}» again — each its own scene; a bad name refused: OK`
              : `; projects MISMATCH (${g1.project} ${g2.project} ${g2.scene.id} ${g3.project} ${bad})`;
    // side-chain: a compressor on the master keyed by the bus «layers» (rebuilt); a key against the bus order is refused
    const k0 = await inv('project'); const nm = k0.scene.master.chain.length;
    const k1 = await inv('change', { edit: { op: 'insert', path: '/master/chain', at: nm, value: { kind: 'compressor' } } });
    const k2 = await inv('edit', { path: `/master/chain/${nm}/key`, value: 'layers' });
    let refused = ''; try { await inv('change', { edit: { op: 'insert', path: '/buses/layers/chain', at: 0, value: { kind: 'gate', key: 'verb' } } }); } catch (e) { refused = String(e); }
    await inv('undo'); const k3 = await inv('undo');
    const kok = k1.how === 'rebuilt' && k2.how === 'rebuilt' && k2.chains.find(c => c.base === '/master').fx[nm].key === 'layers' && /loop/.test(refused)
      && JSON.stringify(k3.scene) === JSON.stringify(k0.scene);
    jr += kok ? '; side-chain: master compressor keyed by «layers», a key against the bus order refused, undo ×2: OK' : `; side-chain MISMATCH (${k1.how} ${k2.how} «${refused}»)`;
    // wavetables: the pad's first oscillator becomes a table (organ, morph), then an own wave drawn as bars — every step live; undo ×5
    const v0w = await inv('project'), wt = v0w.scene.slots.find(x => x.id === 'pad').timbre, wo = `/timbres/${wt}/osc/0`;
    const wa = [await inv('edit', { path: `${wo}/shape`, value: 'table' }), await inv('edit', { path: `${wo}/table`, value: 'organ' }),
      await inv('edit', { path: `${wo}/morph`, value: 0.7 }), await inv('edit', { path: `${wo}/table`, value: 'own' }),
      await inv('edit', { path: `${wo}/harmonics`, value: [[1, 0.5, 0.33, 0.25], [0, 1, 0, 0.5]] })];
    inv('note_on', { id: 9300, key: 62, vel: 0.8 }); await wait(400); const wv = (await inv('stats')).voices; inv('note_off', { id: 9300 }); await wait(1200);
    let wbad = ''; try { await inv('edit', { path: `${wo}/table`, value: 'nonsense' }); } catch (e) { wbad = String(e); }
    for (let i = 0; i < 4; i++) await inv('undo'); const w6 = await inv('undo');
    const wok = wa.every(x => x.how === 'live') && wv === 3 && wbad !== '' && JSON.stringify(w6.scene) === JSON.stringify(v0w.scene)
      && wa[4].scene.timbres.find(x => x.id === wt).osc[0].harmonics.length === 2;
    jr += wok ? `; wavetables: table, organ, morph, own, drawn harmonics — 5 live, a note: ${wv} voices, a bad set refused, undo ×5: OK`
              : `; wavetables MISMATCH (${wa.map(x => x.how).join(',')} voices ${wv} «${wbad}»)`;
    // split: on the master two branches (clean + saturate), its level live, a branch parameter rebuilt, three deep refused; undo ×4
    const q0 = await inv('project'); const qn = q0.scene.master.chain.length, qb = `/master/chain/${qn}`;
    const q1 = await inv('change', { edit: { op: 'insert', path: '/master/chain', at: qn, value: { kind: 'split', branches: [[], []] } } });
    const q2 = await inv('change', { edit: { op: 'insert', path: `${qb}/branches/1`, at: 0, value: { kind: 'saturate' } } });
    const q3 = await inv('edit', { path: `${qb}/set/out`, value: -3 });
    const q4 = await inv('edit', { path: `${qb}/branches/1/0/set/drive`, value: 12 });
    let qbad = ''; try { await inv('change', { edit: { op: 'insert', path: `${qb}/branches/0`, at: 0,
      value: { kind: 'split', branches: [[{ kind: 'split', branches: [[]] }]] } } }); } catch (e) { qbad = String(e); }
    inv('note_on', { id: 9400, key: 60, vel: 0.8 }); await wait(400); const qv = (await inv('stats')).voices; inv('note_off', { id: 9400 }); await wait(1200);
    for (let i = 0; i < 3; i++) await inv('undo'); const q5 = await inv('undo');
    const qf = q4.chains.find(c => c.base === '/master').fx[qn];
    const qok = q1.how === 'rebuilt' && q2.how === 'rebuilt' && q3.how === 'live' && q4.how === 'rebuilt' && /two deep/.test(qbad) && qv === 3
      && qf.branches.length === 2 && qf.branches[1][0].kind === 'saturate' && qf.branches[1][0].list === `${qb}/branches/1` && JSON.stringify(q5.scene) === JSON.stringify(q0.scene);
    jr += qok ? `; split: two branches (clean + saturate), level live, branch parameter rebuilt, three deep refused, a note: ${qv} voices, undo ×4: OK`
              : `; split MISMATCH (${q1.how} ${q2.how} ${q3.how} ${q4.how} «${qbad}» voices ${qv})`;
    {
    // chain presets: a factory one onto the master (+2 effects), kept as one's own (keys stripped), that one into a bus; undo ×2
    const r0 = await inv('project'); const rm = r0.scene.master.chain.length, rb = r0.scene.buses.find(b => b.id === 'layers').chain.length;
    const r1 = await inv('chain_insert', { list: '/master/chain', at: rm, preset: 'chain.glue' });
    const r2 = await inv('chain_save_as', { list: '/master/chain', name: 'My glue' });
    const mine = r2.chain_presets.find(c => c.mine && c.name === 'My glue');
    const r3 = mine ? await inv('chain_insert', { list: '/buses/layers/chain', at: rb, preset: mine.id }) : null;
    await inv('undo'); const r4 = await inv('undo');
    const rok = r1.how === 'rebuilt' && r1.scene.master.chain.length === rm + 2 && r1.scene.master.chain[rm].kind === 'compressor' && mine && r3
      && r3.scene.buses.find(b => b.id === 'layers').chain.length === rb + rm + 2 && JSON.stringify(r4.scene) === JSON.stringify(r0.scene);
    jr += rok ? `; chain presets: «Glue and safety» on the master (+2), kept as «My glue», put on a bus (+${rm + 2}), undo ×2: OK`
              : `; chain presets MISMATCH (${r1.how} ${!!mine} ${r3 && r3.how})`;
    }
    { // tempo (live), a delay synced to a quarter (rebuilt), a 4× saturation: the engine's delay 79 samples; undo ×4
      const t0 = await inv('project'); const tm = t0.scene.master.chain.length;
      const t1 = await inv('edit', { path: '/tempo', value: 90 });
      const t2 = await inv('change', { edit: { op: 'insert', path: '/master/chain', at: tm, value: { kind: 'delay', set: { sync_l: 9, mix: 0.2 } } } });
      const t3 = await inv('change', { edit: { op: 'insert', path: '/master/chain', at: tm + 1, value: { kind: 'saturate', set: { quality: 1 } } } });
      const t4 = await inv('edit', { path: `/master/chain/${tm + 1}/set/quality`, value: 0 });
      for (let i = 0; i < 3; i++) await inv('undo'); const t5 = await inv('undo');
      const tok = t1.how === 'live' && t1.scene.tempo === 90 && t2.how === 'rebuilt' && t3.latency === t0.latency + 79 && t4.how === 'rebuilt' && t4.latency === t0.latency + 31
        && JSON.stringify(t5.scene) === JSON.stringify(t0.scene);
      jr += tok ? `; tempo: 90 bpm live, a synced delay, a 4× saturation (delay +79 samples, back to 2×: +31, rebuilt), undo ×4: OK`
                : `; tempo MISMATCH (${t1.how} ${t2.how} lat ${t0.latency}→${t3.latency}→${t4.latency} ${t4.how})`;
    }
    { // the song: a track (the song is made), armed, played, three notes recorded as one take; a song edit rebuilds nothing;
      // exported to WAV with its loudness; undo ×3 = the scene as it was
      const z0 = await inv('project'); const c0 = await inv('stats');
      const a1 = await inv('song_track_add', { set: z0.scene.sets[0].id, name: 'Take' }); const tid = a1.scene.song.tracks.at(-1).id;
      await inv('rec_arm', { track: tid }); await inv('transport', { cmd: 'seek', beat: 0 }); await inv('transport', { cmd: 'play' });
      await wait(300);
      for (const [i, k] of [60, 64, 67].entries()) { inv('note_on', { id: 9500 + i, key: k, vel: 0.7 }); await wait(200); inv('note_off', { id: 9500 + i }); await wait(100); }
      const sp = await inv('stats');
      const a2 = await inv('transport', { cmd: 'stop' }); const tk = a2.scene.song.tracks.find(t => t.id === tid).notes;
      const hz = [60, 64, 67].map(k => 440 * 2 ** ((k - 69) / 12));
      // 200 ms held at 120 bpm = 0.4 beats; the timers and one audio buffer move it a little
      const nok = tk.length === 3 && tk.every((n, i) => Math.abs(n.hz - hz[i]) < 1e-6 && n.len > 0.2 && n.len < 0.8 && (i === 0 || n.beat > tk[i - 1].beat + 0.4));
      const ex = await inv('song_export', { format: '24' });
      const a3 = await inv('edit', { path: `/song/tracks/${tid}/mute`, value: true });
      // the audio thread takes a song at its next buffer: wait for the third, at most 1 s (then the check below fails)
      let c1 = await inv('stats'); for (let i = 0; i < 50 && c1.songs - c0.songs < 3; i++) { await wait(20); c1 = await inv('stats'); }
      await inv('undo'); await inv('undo'); const a4 = await inv('undo');
      const zok = nok && sp.playing && sp.beat > 1.5 && a1.how === 'song' && a2.how === 'song' && a3.how === 'song' && c1.swaps === c0.swaps && c1.songs - c0.songs >= 3
        && Number.isFinite(ex.lufs) && ex.lufs > -60 && ex.lufs < 0 && /exports/.test(ex.path) && JSON.stringify(a4.scene) === JSON.stringify(z0.scene);
      jr += zok ? `; song: a track, a take of 3 notes (beats ${tk.map(n => n.beat.toFixed(2)).join(', ')}), played to beat ${sp.beat.toFixed(1)}, song edits rebuilt nothing (${c1.songs - c0.songs} songs taken over), exported ${ex.secs.toFixed(1)} s at ${ex.lufs} LUFS, undo ×3: OK`
                : `; song MISMATCH (${tk.length} notes ${JSON.stringify(tk.map(n => [n.beat, n.len]))} playing ${sp.playing} beat ${sp.beat} ${a1.how} ${a2.how} ${a3.how} swaps ${c1.swaps - c0.swaps} songs ${c1.songs - c0.songs} lufs ${ex.lufs})`;
      // the export comes back as an audio track: copied into the project, heard while playing, exported again at the same loudness
      const b1 = await inv('audio_import', { path: ex.path }); const at = b1.scene.song.tracks.at(-1);
      await inv('transport', { cmd: 'seek', beat: 0 }); await inv('transport', { cmd: 'play' }); await wait(500);
      let pk = 0; for (let i = 0; i < 10; i++) { pk = Math.max(pk, (await inv('stats')).peak); await wait(30); }
      await inv('transport', { cmd: 'stop' });
      const ex2 = await inv('song_export', { format: '16' }); const b2 = await inv('undo');
      const aok = b1.how === 'song' && at.kind === 'audio' && at.clips.length === 1 && Math.abs(at.clips[0].len - ex.secs) < 0.01 && /^[\w-]+-\d+\.wav$/.test(at.clips[0].media) && !ex.path.endsWith(at.clips[0].media)
        && pk > 0.01 && Math.abs(ex2.lufs - ex.lufs) < 0.1 && JSON.stringify(b2.scene) === JSON.stringify(z0.scene);
      jr += aok ? `; audio: the export imported as an audio track (${at.clips[0].len.toFixed(2)} s), heard (peak ${pk.toFixed(3)}), exported again at ${ex2.lufs} LUFS (was ${ex.lufs}), undo: OK`
                : `; audio MISMATCH (${b1.how} ${at.kind} ${at.clips?.length} len ${at.clips?.[0]?.len} vs ${ex.secs} peak ${pk} lufs ${ex2.lufs} vs ${ex.lufs})`;
      // a tuned track out as a MIDI file and back: beats exact, pitch within half a 14-bit bend step at +/-2 semitones
      const set0 = z0.scene.sets[0].id, m1 = await inv('song_track_add', { set: set0, name: 'Tuned' }); const mt = m1.scene.song.tracks.at(-1).id;
      const mn = [{ id: 'a', beat: 0, len: 1, hz: 261.6255653, vel: 100 / 127 }, { id: 'b', beat: 1, len: 1, hz: 261.6255653 * 2 ** (10 / 31), vel: 0.5 },
                  { id: 'c', beat: 1.5, len: 2, hz: 261.6255653 * 2 ** (18 / 31), vel: 0.9, bend: [[0.5, 25]] }];
      await inv('edit', { path: `/song/tracks/${mt}/notes`, value: mn });
      const mx = await inv('midi_export'); const mi = await inv('midi_import', { path: mx.path, set: set0 });
      const back = mi.view.scene.song.tracks.at(-1), bn = [...(back.notes || [])].sort((p, q) => p.beat - q.beat);
      const cents = (x, y) => Math.abs(1200 * Math.log2(x / y));
      const mok = mx.path.endsWith('.mid') && mx.notes === 3 && back.id !== mt && back.set === set0 && bn.length === 3
        && bn.every((n, i) => n.beat === mn[i].beat && n.len === mn[i].len && cents(n.hz, mn[i].hz) <= 200 / 16384 + 1e-9 && Math.round(n.vel * 127) === Math.round(mn[i].vel * 127))
        && bn[2].bend?.length === 1 && bn[2].bend[0][0] === 0.5 && Math.abs(bn[2].bend[0][1] - 25) <= 200 / 8192 + 1e-9
        && mi.words.some(w => /keeps its own tempo/.test(w));
      const mu = []; for (let i = 0; i < 3; i++) mu.push(await inv('undo'));
      const muk = JSON.stringify(mu[2].scene) === JSON.stringify(z0.scene);
      jr += mok && muk ? `; midi: a tuned track (31 to the octave, a bend) written (${mx.words[0]}), read back as «${back.name.en}»: beats exact, pitch within ${Math.max(...bn.map((n, i) => cents(n.hz, mn[i].hz))).toFixed(4)} cents, undo ×3: OK`
                       : `; midi MISMATCH (${mx.notes} ${JSON.stringify(bn.map(n => [n.beat, n.len, n.hz, n.vel, n.bend]))} words ${mi.words.join(' / ')} undo ${muk})`;
      // the click: heard while playing an empty track, silent when off
      const l1 = await inv('song_track_add', { set: set0, name: 'Delay' }); const lt = l1.scene.song.tracks.at(-1).id;
      // the loudest sample over a stretch, every buffer counted (a look now and then could fall between two clicks)
      const peakFor = async ms => { await inv('peak_take'); await wait(ms); return inv('peak_take'); };
      await inv('click', { on: true }); await inv('transport', { cmd: 'seek', beat: 0 }); await inv('transport', { cmd: 'play' }); const pkOn = await peakFor(700);
      await inv('click', { on: false }); await wait(60); const pkOff = await peakFor(700); await inv('transport', { cmd: 'stop' });
      // the tap test: one tap finds where the click lies, then 13 taps 40 ms after the clicks; CONTROL: taps 150 ms either side are refused
      const taps = async late => {
        await inv('latency_test', { cmd: 'start' }); await wait(400);
        const first = await inv('latency_tap'); const t0 = performance.now() - first.ms; // a click's time on this clock
        for (let i = 1; i <= 13; i++) { const at = t0 + i * 600 + late(i); while (performance.now() < at) await wait(Math.min(5, at - performance.now())); await inv('latency_tap'); }
        return inv('latency_test', { cmd: 'stop' }).then(x => x, e => ({ err: String(e) }));
      };
      const even = await taps(() => 40), uneven = await taps(i => 40 + (i % 2 ? 150 : -150));
      // a take moves back by the delay: the same playing with 0 and 100 ms (0.2 beats at 120 bpm)
      await inv('rec_arm', { track: lt });
      const take = async ms => { await inv('latency_set', { ms }); await inv('transport', { cmd: 'seek', beat: 0 }); await inv('transport', { cmd: 'play' }); await wait(400);
        inv('note_on', { id: 9600, key: 62, vel: 0.7 }); await wait(150); inv('note_off', { id: 9600 }); await wait(100); const v = await inv('transport', { cmd: 'stop' });
        return v.scene.song.tracks.find(t => t.id === lt).notes.at(-1).beat; };
      const bA = await take(0), bB = await take(100); await inv('latency_set', { ms: 0 }); await inv('rec_arm', { track: null });
      const lu = []; for (let i = 0; i < 3; i++) lu.push(await inv('undo'));
      const lok = pkOn > 0.05 && pkOff < 0.01 && !even.err && Math.abs(even.ms - 40) < 25 && even.spread_ms < 30 && /uneven/.test(uneven.err || '')
        && Math.abs(bA - bB - 0.2) < 0.1 && JSON.stringify(lu[2].scene) === JSON.stringify(z0.scene);
      jr += lok ? `; latency: the click heard (peak ${pkOn.toFixed(3)}, off ${pkOff.toFixed(3)}), taps 40 ms late read ${even.ms} ms (spread ${even.spread_ms}), uneven taps refused, a take with 100 ms moved ${(bA - bB).toFixed(3)} beats earlier, undo ×3: OK`
                : `; latency MISMATCH (click ${pkOn} / ${pkOff}, even ${JSON.stringify(even)}, uneven ${JSON.stringify(uneven)}, takes ${bA} ${bB}, undo ${JSON.stringify(lu[2].scene) === JSON.stringify(z0.scene)})`;
    }
    { // the hands (basic assignments, as Light plays: the scene has none): the right index pinch at mid-height plays band 3's
      // first note through every layer; index + middle together record two notes at Full's frequencies of C major (degrees 4
      // and 5 of register 1), no chord group; a left-hand grab moved UP raises the first macro by the motion; the scene's own
      // record replaces the basic one without a new engine; a wrong set is refused; undo ×3
      const H = (x, y, fs = [], seen = true) => ({ seen, x, y, z: 0.5, pinch: [0, 1, 2, 3].map(i => fs.includes(i)) }), N = H(0, 0, [], false);
      let ht = 0; const fr = (l, r) => { ht += 0.033; return inv('hands_frame', { t: ht, hands: [l, r] }); };
      const h0 = await inv('project'), hv = await inv('hands_view'); await wait(1500); const v0 = (await inv('stats')).voices;
      const f1 = await fr(N, H(0.5, 0.5, [0])); await wait(300); const v1 = (await inv('stats')).voices; await fr(N, H(0.5, 0.5)); await wait(1500); const v2 = (await inv('stats')).voices;
      const g0 = (await inv('hands_view')).values[0];
      await fr(H(0.3, 0.5, [0]), N); for (let i = 0; i < 12; i++) await fr(H(0.3, 0.2, [0]), N); await fr(H(0.3, 0.2), N); const gv = await fr(H(0.3, 0.9), N); // released: frozen
      const hs = await inv('song_track_add', { set: h0.scene.sets[0].id, name: 'Hands' }); const htid = hs.scene.song.tracks.at(-1).id;
      await inv('rec_arm', { track: htid }); await inv('transport', { cmd: 'seek', beat: 0 }); await inv('transport', { cmd: 'play' }); await wait(300);
      await fr(N, H(0.5, 0.5, [0, 1])); await wait(300); await fr(N, H(0.5, 0.5)); await wait(100);
      const hr = await inv('transport', { cmd: 'stop' }); await inv('rec_arm', { track: null });
      const hn = (hr.scene.song.tracks.find(t => t.id === htid).notes || []).map(n => n.hz).sort((a, b) => a - b);
      const cmaj = { id: 'major', key: 0, a4: 440 }, want = [await inv('mode_hz', { field: cmaj, step: 11 }), await inv('mode_hz', { field: cmaj, step: 12 })];
      const hgroups = (hr.scene.song.tracks.find(t => t.id === htid).notes || []).map(n => n.group || 0);
      const w0 = (await inv('stats')).swaps;
      const he = await inv('edit', { path: '/hands', value: hv.record }); const hv2 = await inv('hands_view');
      let hbad = ''; try { await inv('edit', { path: '/hands/plays/0/sets', value: ['nope'] }); } catch (e) { hbad = String(e); }
      const w1 = (await inv('stats')).swaps;
      const hu = []; for (let i = 0; i < 3; i++) hu.push(await inv('undo'));
      const hok = hv.from === 'basic' && hv.record.plays.length === 4 && hv.record.plays.every(p => p.field.layout === 'bands') && hv.record.controls.length === 2
        && f1.sounding === 1 && v1 - v0 === 3 && v2 === v0 && Math.abs(g0 - gv.values[0] - 0.3) < 2e-3
        && hn.length === 2 && hn[0] === want[0] && hn[1] === want[1] && hgroups.every(g => g === 0)
        && he.how === 'hands' && hv2.from === 'scene' && /no layer set «nope»/.test(hbad) && w1 === w0 && JSON.stringify(hu[2].scene) === JSON.stringify(h0.scene);
      jr += hok ? `; hands (as Light): a pinch ${v1 - v0} voices, index + middle at mid-height recorded at Full's ${want.map(x => x.toFixed(2)).join(' and ')} Hz (C major, band 3), a grab moved up raised «${hv.record.controls[0].targets[0].scene_macro}» by ${(g0 - gv.values[0]).toFixed(3)}, the scene's own record without a new engine, a wrong set refused, undo ×3: OK`
                : `; hands MISMATCH (${hv.from} ${hv.record?.plays?.length}/${hv.record?.controls?.length} sounding ${f1.sounding} voices ${v0} ${v1} ${v2} grab ${g0}→${gv.values[0]} take ${JSON.stringify(hn)} want ${JSON.stringify(want)} groups ${hgroups} ${he.how} ${hv2.from} «${hbad}» swaps ${w1 - w0} undo ${JSON.stringify(hu[2].scene) === JSON.stringify(h0.scene)})`;
    }
    { // Full's modes for the hands: 77 of them; the field set to Pythagorean in C tuned from G (a hands-only edit), a pinch on cell 3
      // recorded at exactly Full's frequency for that step; undo ×3
      const H = (x, y, f = -1, seen = true) => ({ seen, x, y, z: 0.5, pinch: [0, 1, 2, 3].map(i => i === f) }), N = H(0, 0, -1, false);
      let ht = 100; const fr = (l, r) => { ht += 0.033; return inv('hands_frame', { t: ht, hands: [l, r] }); };
      const ml = await inv('modes'), p0 = await inv('project'), hv = await inv('hands_view'), py = ml.find(m => m.id === 'pythagorean');
      const field = { id: 'pythagorean', key: 0, tuned_from: 7, a4: 440 }, rec = structuredClone(hv.record);
      for (const p of rec.plays) p.field = { ...p.field, mode: field, lo: 0, hi: 2 * py.degrees - 1, layout: 'line', axis: 'x' };
      const e1 = await inv('edit', { path: '/hands', value: rec });
      const t1 = await inv('song_track_add', { set: p0.scene.sets[0].id, name: 'Mode' }); const mt = t1.scene.song.tracks.at(-1).id;
      await inv('rec_arm', { track: mt }); await inv('transport', { cmd: 'seek', beat: 0 }); await inv('transport', { cmd: 'play' }); await wait(200);
      const cells = 2 * py.degrees; await fr(N, H((3.5) / cells, 0.5, 0)); await wait(250); await fr(N, H(3.5 / cells, 0.5)); await wait(100);
      const st = await inv('transport', { cmd: 'stop' }); await inv('rec_arm', { track: null });
      const got = st.scene.song.tracks.find(t => t.id === mt).notes?.[0]?.hz, want = await inv('mode_hz', { field, step: 3 }), fromC = await inv('mode_hz', { field: { ...field, tuned_from: null }, step: 3 });
      const mu = []; for (let i = 0; i < 3; i++) mu.push(await inv('undo'));
      const mok = ml.length === 77 && py.tunable && e1.how === 'hands' && got === want && Math.abs(want / fromC - 1) > 1e-4 && JSON.stringify(mu[2].scene) === JSON.stringify(p0.scene);
      jr += mok ? `; modes: ${ml.length} of Full's modes for the hands, Pythagorean in C tuned from G: a pinch on step 3 recorded at ${want.toFixed(4)} Hz (Full's law; from C it would be ${fromC.toFixed(4)}), undo ×3: OK`
                : `; modes MISMATCH (${ml.length} ${py?.tunable} ${e1.how} got ${got} want ${want} fromC ${fromC} undo ${JSON.stringify(mu[2].scene) === JSON.stringify(p0.scene)})`;
    }
    { // Full's chords by hand: the chromatic mode in C, the chord play set to Full's maj7 (a hands-only edit), a pinch on
      // cell 4 records four notes in one group at exactly Full's frequencies; CONTROL: the m7 there differs; the panel's
      // words for the chords; undo ×3
      const H = (x, y, f = -1, seen = true) => ({ seen, x, y, z: 0.5, pinch: [0, 1, 2, 3].map(i => i === f) }), N = H(0, 0, -1, false);
      let ht = 200; const fr = (l, r) => { ht += 0.033; return inv('hands_frame', { t: ht, hands: [l, r] }); };
      const p0 = await inv('project'), hv = await inv('hands_view'), rec = structuredClone(hv.record);
      const field = { id: 'chromatic', key: 0, a4: 440 }, maj7 = { family: 'maj', label: 'maj7', oct: 1 };
      const cp = rec.plays.find(p => p.finger === 'middle'), fing = ['index', 'middle', 'ring', 'little'].indexOf(cp.finger);
      for (const p of rec.plays) { p.field = { ...p.field, mode: field, lo: 0, hi: 23, layout: 'line', axis: 'x' }; if (p === cp) { p.chord = []; p.full_chord = maj7; } }
      const e1 = await inv('edit', { path: '/hands', value: rec });
      const C = await inv('mode_chords', { id: 'chromatic', chordMode: null });
      const t1 = await inv('song_track_add', { set: p0.scene.sets[0].id, name: 'Chords' }); const ct = t1.scene.song.tracks.at(-1).id;
      await inv('rec_arm', { track: ct }); await inv('transport', { cmd: 'seek', beat: 0 }); await inv('transport', { cmd: 'play' }); await wait(200);
      await fr(N, H(4.5 / 24, 0.5, fing)); await wait(250); await fr(N, H(4.5 / 24, 0.5)); await wait(100);
      const st = await inv('transport', { cmd: 'stop' }); await inv('rec_arm', { track: null });
      const got = (st.scene.song.tracks.find(t => t.id === ct).notes || []).map(n => [n.hz, n.group]);
      const want = await inv('mode_chord_hz', { field, chord: maj7, step: 4 }), m7 = await inv('mode_chord_hz', { field, chord: { ...maj7, family: 'min', label: 'm7' }, step: 4 });
      const srt = a => [...a].sort((x, y) => x - y), same = (a, b) => a.length === b.length && a.every((x, i) => x === b[i]);
      await drawHands(); const words = $('hands').textContent;
      const names = await inv('mode_labels', { field, lo: 0, hi: 4 }), nok = names.join(' ') === 'C C# D D# E';
      const cu = []; for (let i = 0; i < 3; i++) cu.push(await inv('undo'));
      const cok = e1.how === 'hands' && got.length === 4 && got.every(g => g[1] && g[1] === got[0][1]) && same(srt(got.map(g => g[0])), srt(want)) && !same(srt(want), srt(m7))
        && C.has && C.families.length === 4 && /Full's chord maj maj7/.test(words) && nok && JSON.stringify(cu[2].scene) === JSON.stringify(p0.scene);
      jr += cok ? `; chords: Full's maj7 on C's step 4 by hand = 4 notes in group «${got[0][1]}» at Full's frequencies (${want.map(x => x.toFixed(2)).join(', ')} Hz; m7 would differ), 4 families in the panel, cells named ${names.join(' ')}, undo ×3: OK`
                : `; chords MISMATCH (${e1.how} got ${JSON.stringify(got)} want ${JSON.stringify(want)} m7 ${JSON.stringify(m7)} has ${C.has} fams ${C.families.length} names ${names} words «${words.slice(0, 200)}» undo ${JSON.stringify(cu[2].scene) === JSON.stringify(p0.scene)})`;
    }
    { // the Hands window (design variant 2): opened, it runs its own test through the same functions its drops and settings
      // call and hands the result back here (at most 60 s)
      await inv('win_report_take', { win: 'hands' }); await inv('open_window', { name: 'hands' }); let hr = null; const h0 = performance.now();
      while (!hr && performance.now() - h0 < 60000) { await wait(250); hr = await inv('win_report_take', { win: 'hands' }); }
      jr += '; ' + (hr ?? 'hands window TIMEOUT (no report within 60 s)');
    }
    { // the Sound window (design variant 1): blocks added, set, moved and removed through its own pedals' edits, a timbre card
      // drawn from the timbre's own sound and kept; the result handed back here (at most 60 s)
      await inv('win_report_take', { win: 'sound' }); await inv('open_window', { name: 'sound' }); let sr = null; const s0 = performance.now();
      while (!sr && performance.now() - s0 < 60000) { await wait(250); sr = await inv('win_report_take', { win: 'sound' }); }
      jr += '; ' + (sr ?? 'sound window TIMEOUT (no report within 60 s)');
    }
    { // the Play window: the drawing, the crop and the held notes checked on synthetic frames; its result handed back here
      await inv('win_report_take', { win: 'play' }); await inv('open_window', { name: 'play' }); let pr = null; const p0 = performance.now();
      while (!pr && performance.now() - p0 < 60000) { await wait(250); pr = await inv('win_report_take', { win: 'play' }); }
      jr += '; ' + (pr ?? 'play window TIMEOUT (no report within 60 s)');
    }
    { // the hand model loads from inside the program (no camera in a self-test): a blank picture has no hands; the pinch
      // maths (Light's distances): a pinch at 0.20 of the palm, held at 0.28 (between 0.25 and 0.31) only when it was already held
      const T = await import('./tracker.js'); const m0 = performance.now();
      const { FilesetResolver, HandLandmarker } = await import('http://hsv.localhost/mediapipe/vision_bundle.mjs');
      const fs = await FilesetResolver.forVisionTasks('http://hsv.localhost/mediapipe/wasm');
      const hl = await HandLandmarker.createFromOptions(fs, { baseOptions: { modelAssetPath: 'http://hsv.localhost/mediapipe/hand_landmarker.task', delegate: 'CPU' }, runningMode: 'IMAGE', numHands: 2 });
      const blank = el('canvas', { width: 320, height: 240 }); const bx = blank.getContext('2d'); bx.fillStyle = '#777'; bx.fillRect(0, 0, 320, 240);
      const res = hl.detect(blank); const mms = performance.now() - m0; hl.close();
      let outside = ''; try { const r = await fetch('http://hsv.localhost/mediapipe/..%2f..%2fCargo.toml'); outside = String(r.status); } catch (e) { outside = 'refused'; }
      const lm = r => { const p = Array.from({ length: 21 }, () => ({ x: 0.5, y: 0.5, z: 0 })); p[0] = { x: 0.5, y: 0.8, z: 0 }; p[5] = { x: 0.5, y: 0.6, z: 0 }; p[9] = { x: 0.5, y: 0.58, z: 0 };
        p[4] = { x: 0.3, y: 0.4, z: 0 }; [8, 12, 16, 20].forEach(t => { p[t] = { x: 0.9, y: 0.4, z: 0 }; }); p[8] = { x: 0.3 + 0.2 * r, y: 0.4, z: 0 }; return p; };
      const a = T.features(lm(0.20)), b = T.features(lm(0.28), [true, false, false, false]), c = T.features(lm(0.28), null);
      const tok = res.landmarks.length === 0 && a.pinch[0] && !a.pinch[1] && b.pinch[0] && !c.pinch[0] && Math.abs(a.x - 0.7) < 1e-9 && outside !== '200';
      jr += tok ? `; hand model: loaded from inside the program in ${(mms / 1000).toFixed(1)} s, a blank picture has no hands, pinch 0.20 on / 0.28 held only when held (Light's distances), a path out of its folder refused (${outside}): OK`
                : `; hand model MISMATCH (${res.landmarks.length} hands, pinch ${a.pinch} ${b.pinch} ${c.pinch}, x ${a.x}, outside ${outside})`;
    }
  } catch (e) { jr += 'ERROR ' + e + ' at ' + (e.stack || '').split('\n').slice(1, 3).join(' | '); }
  inv('report', { text: `[studio selftest] ${ping}; chord: ${s.voices} voices sounding (expect 9 = 3 notes × 3 timbres), engine ${s.sr} Hz, ${s.frames}-frame buffers, load ${s.load.toFixed(1)} %; ${jr}; WebView ${navigator.userAgent.match(/Edg\/[\d.]+/)?.[0] || '?'}` });
})();
$('cam').onclick = async () => {
  try {
    const s = await navigator.mediaDevices.getUserMedia({ video: { width: 640, height: 480 } }); $('video').srcObject = s;
    let n = 0; const t0 = performance.now(); const tick = () => { n++; if (performance.now() - t0 < 3000) $('video').requestVideoFrameCallback(tick); else $('camOut').textContent = `camera: ${(n / 3).toFixed(0)} frames/s`; };
    $('video').requestVideoFrameCallback(tick);
  } catch (e) { $('camOut').textContent = 'camera: ' + e.name; }
};
setInterval(async () => { const s = await inv('stats'); $('stat').textContent = Tr(`engine: ${s.sr} Hz, ${s.frames}-frame buffers, load ${s.load.toFixed(1)} %, voices ${s.voices}`, `движок: ${s.sr} Гц, буфер ${s.frames} кадров, нагрузка ${s.load.toFixed(1)} %, голосов ${s.voices}`); }, 500);
