// The Hands window (design variant 2, «hand at the centre»): each finger of the chosen hand has four slots — X, Y, depth
// (the hand's distance) and its pinch — and the whole hand three more (no pinch needed). Drag anything from the left onto a
// slot, or choose a slot and click it: a pinch plays layer sets (several at once), an axis moves any number of targets. The
// chosen slot's settings are on the right. Every change is one edit of the scene's hands record (`/hands`, undo/redo); the
// engine's own check refuses a wrong record in words. Talks to the engine only through the program's commands.
const inv = (c, a) => window.__TAURI__.core.invoke(c, a);
const $ = id => document.getElementById(id);
const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
// the words in the language in force (lang.js): functions, since the language is known only once the window has asked
const FINGERS = ['index', 'middle', 'ring', 'little'], NAME = () => ({ index: tr('Index', 'Указательный'), middle: tr('Middle', 'Средний'), ring: tr('Ring', 'Безымянный'), little: tr('Little', 'Мизинец'), none: tr('Whole hand', 'Вся рука') });
const AXES = () => [['x', 'X'], ['y', 'Y'], ['z', tr('depth', 'глубина')]];
const GROUPS = () => [['set', tr('SOUNDS (a pinch plays them)', 'ЗВУКИ (их играет щипок)')], ['timbre', tr('TIMBRE MACROS', 'МАКРОСЫ ТЕМБРОВ')], ['effect', tr('EFFECT PARAMETERS', 'ПАРАМЕТРЫ ЭФФЕКТОВ')], ['scene', tr('SCENE MACROS', 'МАКРОСЫ СЦЕНЫ')], ['level', tr('LEVELS', 'УРОВНИ')]];
const KEYS = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];

let HAND = 'right', REC = null, FROM = '', T = { sets: [], targets: [] }, VALUES = [], SEL = { finger: 'index', axis: 'pinch' }, MODES = null, PICK = null;
const BARS = new Map(); // control index → bar elements (moved live while the camera runs)
const mine = h => h === HAND || h === 'any';
const playOf = (rec, f) => rec?.plays.find(p => mine(p.hand) && p.finger === f);
const ctlOf = (rec, f, a) => rec?.controls.find(c => mine(c.hand) && c.finger === f && c.axis === a);
const tkey = t => ['scene_macro', 'slot', 'macro', 'fx', 'param', 'gain'].map(k => t[k] ?? '').join('|');
const tinfo = t => T.targets.find(x => tkey(x.target) === tkey(t));
const tlabel = t => tinfo(t)?.label ?? tkey(t).replace(/\|+/g, ' ').trim();
const slabel = id => T.sets.find(s => s[0] === id)?.[1] ?? id;
const say = m => { $('msg').textContent = m || ''; };
const uid = (rec, base) => { const used = new Set([...rec.plays, ...rec.controls].map(x => x.id)); let id = base, k = 2; while (used.has(id)) id = `${base}-${k++}`; return id; };
const pct = (v, lo, hi) => Math.max(0, Math.min(100, (v - lo) / ((hi - lo) || 1) * 100));

// ---- loading and saving: the record in force (the scene's own, else the basic one) ----
const load = async () => {
  const H = await inv('hands_view'); REC = H.record; FROM = H.from; VALUES = H.values;
  T = await inv('hand_targets'); MODES ??= await inv('modes'); draw();
};
const save = async rec => {
  try { await inv('edit', { path: '/hands', value: rec }); say(''); } catch (e) { say(String(e)); }
  await load();
};

// ---- what a drop does: a sound onto a pinch, a target onto an axis ----
const assign = async (item, slot) => {
  if (!REC) return; const rec = structuredClone(REC), f = slot.finger;
  if (slot.axis === 'pinch') {
    if (item.kind !== 'set') return say(tr('A pinch plays sounds: drop a sound there. Effects and macros go on X, Y or depth.', 'Щипок играет звуки: положите туда звук. Эффекты и макросы — на X, Y или глубину.'));
    let p = playOf(rec, f);
    if (!p) { const tmpl = rec.plays[0]?.field; p = { id: uid(rec, `${HAND}-${f}`), hand: HAND, finger: f, sets: [], field: tmpl ? structuredClone(tmpl) : { axis: 'x', lo: 0, hi: 24 } }; rec.plays.push(p); }
    if (!p.sets.includes(item.id)) p.sets.push(item.id);
  } else {
    if (item.kind === 'set') return say(tr('An axis moves things: drop a sound on a pinch.', 'Ось двигает параметры: звук кладите на щипок.'));
    let c = ctlOf(rec, f, slot.axis);
    if (!c) { c = { id: uid(rec, `${HAND}-${f}-${slot.axis}`), hand: HAND, finger: f, axis: slot.axis, mode: 'abs', targets: [] }; rec.controls.push(c); }
    if (!c.targets.some(t => tkey(t) === tkey(item.target))) c.targets.push({ ...item.target, from: item.min, to: item.max });
  }
  SEL = slot; await save(rec);
};
const clearSlot = async slot => {
  const rec = structuredClone(REC);
  if (slot.axis === 'pinch') { const p = playOf(rec, slot.finger); if (p) rec.plays.splice(rec.plays.indexOf(p), 1); }
  else { const c = ctlOf(rec, slot.finger, slot.axis); if (c) rec.controls.splice(rec.controls.indexOf(c), 1); }
  await save(rec);
};
// change the chosen slot's play or control (fn edits it in a copy of the record)
const withSel = async fn => {
  const rec = structuredClone(REC);
  const x = SEL.axis === 'pinch' ? playOf(rec, SEL.finger) : ctlOf(rec, SEL.finger, SEL.axis);
  if (!x) return; if (fn(x, rec) === false) return; await save(rec);
};

// ---- the left: everything that can be assigned, found by words ----
const chip = (item, text) => {
  const c = el('div', { className: `chip ${item.kind === 'set' ? 'set' : item.group}`, textContent: text, draggable: true, tabIndex: 0, title: tr('drag onto a slot, or click to put it on the chosen slot', 'перетащите на ячейку или нажмите, чтобы положить на выбранную') });
  c.ondragstart = e => { PICK = item; e.dataTransfer.setData('text/plain', text); };
  c.onclick = c.onkeydown = e => { if (e.type === 'keydown' && e.key !== 'Enter') return; assign(item, SEL); };
  return c;
};
const drawThings = () => {
  const q = $('find').value.trim().toLowerCase(), hit = s => !q || s.toLowerCase().includes(q);
  const items = [...T.sets.map(([id, name]) => ({ kind: 'set', group: 'set', id, label: name })), ...T.targets.map(t => ({ kind: 'target', ...t }))];
  $('lists').replaceChildren(...GROUPS().map(([g, title]) => {
    const xs = items.filter(i => i.group === g && hit(i.label)); if (!xs.length) return '';
    return el('div', { className: 'group' }, el('div', { className: 'head', textContent: title }), el('div', { className: 'chips' }, ...xs.map(i => chip(i, i.label))));
  }));
};

// ---- the centre: the hand and its fingers' slots ----
const slotEl = (finger, axis, label) => {
  const isP = axis === 'pinch', x = isP ? playOf(REC, finger) : ctlOf(REC, finger, axis);
  const what = !x ? tr('drop here', 'положите сюда') : isP ? x.sets.map(slabel).join(' + ') : x.targets.map(tlabel).join(', ');
  const s = el('div', { className: 'slot' + (x ? ' full' : '') + (SEL.finger === finger && SEL.axis === axis ? ' sel' : ''), tabIndex: 0 },
    el('span', { className: 'ax', textContent: label }), el('span', { className: 'what' + (x ? '' : ' empty'), textContent: what, title: what }));
  if (x && !isP) { const i = REC.controls.indexOf(x), b = el('div', { className: 'bar' }, el('i')); s.append(b); BARS.set(i, [...(BARS.get(i) || []), b.firstChild]); }
  s.onclick = s.onkeydown = e => { if (e.type === 'keydown' && e.key !== 'Enter') return; SEL = { finger, axis }; draw(); };
  s.ondragover = e => { e.preventDefault(); s.classList.add('over'); };
  s.ondragleave = () => s.classList.remove('over');
  s.ondrop = e => { e.preventDefault(); s.classList.remove('over'); if (PICK) assign(PICK, { finger, axis }); PICK = null; };
  return s;
};
const card = (finger, n) => el('div', { className: 'card' },
  el('div', { className: 'top' }, el('span', { className: 'num', textContent: n }), el('span', { textContent: NAME()[finger] })),
  ...AXES().map(([a, l]) => slotEl(finger, a, l)), slotEl(finger, 'pinch', tr('pinch', 'щипок')));
const SVGNS = 'http://www.w3.org/2000/svg';
const sv = (tag, at) => { const e = document.createElementNS(SVGNS, tag); for (const k in at) e.setAttribute(k, at[k]); return e; };
const drawHandPic = () => {
  // a right hand seen from its back (palm away, as the camera sees the person's hand on a mirrored picture); the left mirrored
  const svg = sv('svg', { width: 300, height: 410, viewBox: '0 0 340 460', role: 'img', 'aria-label': tr(`The ${HAND} hand: each fingertip is a pinch`, `${HAND === 'left' ? 'Левая' : 'Правая'} рука: каждый кончик пальца — щипок`) });
  const g = sv('g', { transform: HAND === 'left' ? 'translate(340 0) scale(-1 1)' : '' });
  const body = sv('g', { fill: 'rgba(246,241,232,.045)', stroke: 'rgba(246,241,232,.5)', 'stroke-width': 2 });
  [[70, 210, 196, 200, 78], [66, 118, 40, 140, 20], [114, 66, 44, 180, 22], [166, 44, 46, 196, 23], [220, 80, 42, 166, 21]].forEach(([x, y, w, h, r]) => body.append(sv('rect', { x, y, width: w, height: h, rx: r })));
  body.append(sv('rect', { x: 250, y: 250, width: 44, height: 130, rx: 22, transform: 'rotate(-38 272 315)' }));
  g.append(body);
  // fingertips: little, ring, middle, index from the left of a right hand
  [[86, 140, 'little'], [136, 88, 'ring'], [189, 66, 'middle'], [241, 102, 'index']].forEach(([cx, cy, f]) => {
    const t = sv('g', { class: 'tip', 'data-f': f, tabindex: 0 });
    t.append(sv('circle', { cx, cy, r: 15, fill: '#0f0d0b', stroke: '#ffb44a', 'stroke-width': 3 }));
    const tx = sv('text', { x: HAND === 'left' ? 340 - cx : cx, y: cy + 5, fill: '#ffb44a', 'font-size': 14, 'font-weight': 700, 'text-anchor': 'middle',
      transform: HAND === 'left' ? 'translate(340 0) scale(-1 1)' : '' });
    tx.textContent = FINGERS.indexOf(f) + 1; t.append(tx);
    t.onclick = () => { SEL = { finger: f, axis: 'pinch' }; draw(); };
    g.append(t);
  });
  svg.append(g); $('handPic').replaceChildren(svg);
};
const drawStage = () => {
  BARS.clear();
  const outer = ['little', 'ring'], inner = ['middle', 'index'];
  const [a, b] = HAND === 'right' ? [outer, inner] : [inner.slice().reverse(), outer.slice().reverse()];
  $('sideA').replaceChildren(...a.map(f => card(f, FINGERS.indexOf(f) + 1)));
  $('sideB').replaceChildren(...b.map(f => card(f, FINGERS.indexOf(f) + 1)));
  $('whole').replaceChildren(el('div', { className: 'card' }, el('div', { className: 'top' }, el('span', { textContent: tr('Whole hand (no pinch needed)', 'Вся рука (щипок не нужен)') })),
    ...AXES().map(([ax, l]) => slotEl('none', ax, l))));
  drawHandPic(); paintBars();
};
const paintBars = () => { for (const [i, bs] of BARS) for (const b of bs) b.style.width = `${(VALUES[i] ?? 0) * 100}%`; };

// ---- the right: the chosen slot's settings ----
const num = (label, v, at, set, step = 'any') => { const i = el('input', { type: 'number', value: +(+v).toFixed(4), step, ...at });
  i.onchange = () => set(+i.value); return el('div', { className: 'row' }, el('label', { textContent: label }), i); };
const range = (label, v, lo, hi, step, fmt, set) => { const out = el('span', { className: 'quiet', textContent: fmt(v) });
  const i = el('input', { type: 'range', min: lo, max: hi, step, value: v }); i.oninput = () => { out.textContent = fmt(+i.value); }; i.onchange = () => set(+i.value);
  return el('div', { className: 'row' }, el('label', { textContent: label }), i, out); };
const pick = (label, opts, v, set) => { const s = el('select', {}, ...opts.map(([k, n]) => new Option(n, k, false, k === v))); s.onchange = () => set(s.value);
  return el('div', { className: 'row' }, el('label', { textContent: label }), s); };
const btns = (...bs) => el('div', { className: 'btns' }, ...bs.map(([t, f, on]) => { const b = el('button', { textContent: t, className: on ? 'on' : '' }); b.onclick = f; return b; }));
const inspectCtl = c => {
  const i = REC.controls.indexOf(c), box = [];
  box.push(el('div', { className: 'row' }, el('label', { textContent: tr('Now', 'Сейчас') }), el('div', { className: 'bar' }, el('i', { style: `width:${(VALUES[i] ?? 0) * 100}%` }))));
  BARS.set(i, [...(BARS.get(i) || []), box[0].querySelector('i')]);
  for (const [k, t] of c.targets.entries()) {
    const inf = tinfo(t), lo = inf?.min ?? 0, hi = inf?.max ?? 1;
    box.push(el('div', { className: 'tg' }, el('div', { className: 'row' }, el('b', { textContent: tlabel(t) }), el('span', { className: 'grow' }),
      btns(['×', () => withSel((x, rec) => { x.targets.splice(k, 1); if (!x.targets.length) rec.controls.splice(rec.controls.indexOf(x), 1); })])),
      el('div', { className: 'quiet', textContent: tr(`range ${pct(t.from, lo, hi).toFixed(0)} % to ${pct(t.to, lo, hi).toFixed(0)} % of ${lo}..${hi}`, `диапазон от ${pct(t.from, lo, hi).toFixed(0)} % до ${pct(t.to, lo, hi).toFixed(0)} % из ${lo}..${hi}`) }),
      num(tr('from', 'от'), t.from, { min: lo, max: hi, 'data-k': k, 'data-end': 'from' }, v => withSel(x => { x.targets[k].from = v; })),
      num(tr('to', 'до'), t.to, { min: lo, max: hi, 'data-k': k, 'data-end': 'to' }, v => withSel(x => { x.targets[k].to = v; }))));
  }
  const grab = c.mode === 'rel';
  box.push(btns([tr('Follow', 'Следовать'), () => withSel(x => { x.mode = 'abs'; }), !grab], ...(c.finger !== 'none' ? [[tr('Grab', 'Взять'), () => withSel(x => { x.mode = 'rel'; }), grab]] : [])),
    el('div', { className: 'quiet', textContent: grab ? tr('Grab: pinch to take hold; the value moves with the hand from where it stands.', 'Взять: щипком берёте значение, и оно движется с рукой от того места, где стоит.') : c.finger === 'none' ? tr('Follow: the value is where the hand is.', 'Следовать: значение там, где рука.') : tr('Follow: while the pinch holds, the value is where the hand is.', 'Следовать: пока щипок держится, значение там, где рука.') }),
    range(tr('Smoothing', 'Сглаживание'), c.smooth_ms ?? 30, 0, 500, 5, v => `${v} ms`, v => withSel(x => { x.smooth_ms = v; })),
    range(tr('Dead zone', 'Мёртвая зона'), (c.dead ?? 0) * 100, 0, 45, 1, v => `${v} %`, v => withSel(x => { x.dead = v / 100; })),
    range(tr('Curve', 'Кривая'), c.curve ?? 0, -4, 4, 0.25, v => v === 0 ? tr('straight', 'прямая') : v > 0 ? tr(`slow start ${v}`, `медленный старт ${v}`) : tr(`fast start ${-v}`, `быстрый старт ${-v}`), v => withSel(x => { x.curve = v; })),
    range(tr('Starts at', 'Начинается с'), (c.start ?? 0) * 100, 0, 100, 1, v => `${v} %`, v => withSel(x => { x.start = v / 100; })),
    ...(!grab && c.finger !== 'none' ? [btns([tr('Stays when let go', 'Остаётся, когда отпустили'), () => withSel(x => { delete x.rest; }), c.rest == null], [tr('Goes back to its start', 'Возвращается к началу'), () => withSel(x => { x.rest = x.start ?? 0; }), c.rest != null])] : []),
    btns([tr('Invert', 'Перевернуть'), () => withSel(x => { for (const t of x.targets) [t.from, t.to] = [t.to, t.from]; })], [tr('Clear', 'Очистить'), () => clearSlot(SEL)]),
    el('div', { className: 'quiet', textContent: tr('The bar moves as you move the hand: you see what the hand sends before you hear it.', 'Полоска движется вместе с рукой: видно, что рука посылает, ещё до того, как это слышно.') }));
  return box;
};
const inspectPlay = async p => {
  const box = [], m = p.field.mode, md = m && MODES.find(x => x.id === m.id);
  box.push(el('div', { className: 'chips' }, ...p.sets.map((id, k) => { const c = el('div', { className: 'chip set', textContent: slabel(id) });
    c.append(el('span', { className: 'x', textContent: '×', onclick: () => withSel((x, rec) => { x.sets.splice(k, 1); if (!x.sets.length) rec.plays.splice(rec.plays.indexOf(x), 1); }) })); return c; })));
  box.push(pick(tr('Notes along', 'Ноты вдоль'), [['x', tr('X (left ↔ right)', 'X (влево ↔ вправо)')], ['y', tr('Y (up ↕ down)', 'Y (вверх ↕ вниз)')], ['z', tr('depth (far ↔ near)', 'глубина (далеко ↔ близко)')]], p.field.axis, v => withSel(x => { x.field.axis = v; })));
  box.push(pick(tr('Scale', 'Лад'), [['', tr('12 equal steps', '12 равных ступеней')], ...MODES.map(x => [x.id, `${HL.nm(x.names) || x.name} · ${x.tuning}`])], m?.id ?? '', async v => {
    // a chord play stays a chord play: Full's own chord where the new scale has chords, degrees 0, 2, 4 where it has none
    const nm = MODES.find(y => y.id === v), D = nm ? await inv('mode_chords', { id: nm.id, chordMode: null }) : null;
    await withSel(x => {
      const ch = !!(x.full_chord || x.chord?.length); delete x.full_chord; x.chord = [];
      if (nm) { x.field.mode = { id: nm.id, key: m?.key ?? 0, a4: 440 }; x.field.lo = 0; x.field.hi = 2 * nm.degrees - 1; if (ch) { if (D.has) x.full_chord = { oct: 1 }; else x.chord = [2, 4]; } }
      else { delete x.field.mode; x.field.lo = 0; x.field.hi = 24; if (ch) x.chord = [4, 7]; }
    });
  }));
  if (m) box.push(pick(tr('Key', 'Тональность'), KEYS.map((k, i) => [String(i), k]), String(m.key ?? 0), v => withSel(x => { x.field.mode.key = +v; })));
  box.push(num(tr('Cells', 'Ячеек'), p.field.hi - p.field.lo + 1, { min: 1, max: 96, step: 1 }, v => withSel(x => { x.field.hi = x.field.lo + Math.max(1, Math.round(v)) - 1; }), 1));
  // chords: Full's chord in a mode with chords (a palette type, or the mode's own chord ± seventh); semitone steps elsewhere
  const C = m ? await inv('mode_chords', { id: m.id, chordMode: m.chord_mode ?? null }) : null;
  const cur = p.full_chord ? (p.full_chord.family ? `t\u0000${p.full_chord.family}\u0000${p.full_chord.label}` : p.full_chord.seventh ? 'rule7' : 'rule') : p.chord?.length ? 'steps' : 'single';
  const opts = [['single', tr('single notes', 'отдельные ноты')], ...(C?.has ? [['rule', tr('the scale\'s own chord', 'собственный аккорд лада')], ...(C.seventh ? [['rule7', tr('the scale\'s own chord + seventh', 'собственный аккорд лада + септима')]] : []),
    ...C.families.flatMap(f => f.types.map(([k, n]) => [`t\u0000${f.id}\u0000${k}`, `${f.name}: ${n}`]))] : [['steps', m ? tr('chords: degrees 0, 2, 4', 'аккорды: ступени 0, 2, 4') : tr('chords: major triad (0, 4, 7)', 'аккорды: мажорное трезвучие (0, 4, 7)')]])];
  box.push(pick(tr('Plays', 'Играет'), opts, cur, v => withSel(x => {
    delete x.full_chord; x.chord = [];
    if (v === 'steps') x.chord = m ? [2, 4] : [4, 7];
    else if (v === 'rule' || v === 'rule7') x.full_chord = { oct: 1, ...(v === 'rule7' ? { seventh: true } : {}) };
    else if (v.startsWith('t\u0000')) { const [, family, label] = v.split('\u0000'); x.full_chord = { family, label, oct: 1 }; }
  })));
  if (C?.modes?.length) box.push(pick(tr('Chords as', 'Аккорды как'), C.modes, C.mode, v => withSel(x => { x.field.mode.chord_mode = v; if (x.full_chord?.family) x.full_chord = { oct: 1 }; })));
  box.push(btns(...['off', 'step', 'glide'].map(s => [s === 'off' ? tr('Pitch stays', 'Высота стоит') : s === 'step' ? tr('Slides by steps', 'Идёт по ступеням') : tr('Glides', 'Скользит'), () => withSel(x => { x.slide = s; }), (p.slide ?? 'off') === s])));
  const va = p.vel?.axis;
  box.push(btns([tr('Fixed loudness', 'Постоянная громкость'), () => withSel(x => { x.vel = { ...(x.vel || {}), axis: null }; delete x.vel.axis; }), !va], [tr('Loudness from depth', 'Громкость от глубины'), () => withSel(x => { x.vel = { ...(x.vel || {}), axis: 'z' }; }), va === 'z']));
  if (!va) box.push(range(tr('Loudness', 'Громкость'), (p.vel?.fixed ?? 0.8) * 100, 0, 100, 1, v => `${v} %`, v => withSel(x => { x.vel = { ...(x.vel || {}), fixed: v / 100 }; })));
  box.push(btns([tr('Clear', 'Очистить'), () => clearSlot(SEL)]));
  if (md) box.push(el('div', { className: 'quiet', textContent: tr(`${md.name}: ${md.degrees} degrees, Full's own tuning and chords.`, `${HL.nm(md.names) || md.name}: ступеней ${md.degrees}, строй и аккорды Full.`) }));
  return box;
};
const drawInspect = async () => {
  const isP = SEL.axis === 'pinch', x = isP ? playOf(REC, SEL.finger) : ctlOf(REC, SEL.finger, SEL.axis);
  const title = `${NAME()[SEL.finger].toUpperCase()} · ${isP ? tr('PINCH', 'ЩИПОК') : (AXES().find(a => a[0] === SEL.axis)?.[1] ?? SEL.axis).toUpperCase()}`;
  const head = [el('h3', { textContent: title }), el('div', { className: 'big', textContent: !x ? tr('Empty', 'Пусто') : isP ? x.sets.map(slabel).join(' + ') : x.targets.map(tlabel).join(', ') })];
  if (!x) return $('inspect').replaceChildren(...head, el('p', { className: 'quiet', textContent: isP ? tr('Drop a sound here: this pinch will play it, notes along an axis.', 'Положите сюда звук: этот щипок будет его играть, ноты вдоль оси.') : SEL.finger === 'none' ? tr('Drop anything here: the whole hand moves it, no pinch needed.', 'Положите сюда что угодно: вся рука двигает это, щипок не нужен.') : tr('Drop anything here: while this pinch holds, the hand moves it.', 'Положите сюда что угодно: пока щипок держится, рука двигает это.') }));
  $('inspect').replaceChildren(...head, ...(isP ? await inspectPlay(x) : inspectCtl(x)));
  paintBars();
};

const draw = () => {
  for (const b of $('handPick').children) b.classList.toggle('on', b.dataset.hand === HAND);
  $('from').textContent = FROM === 'scene' ? tr('this scene\'s own assignments', 'назначения этой сцены') : FROM === 'basic' ? tr('the basic assignments (the scene has none of its own yet; the first change makes them its own)', 'базовые назначения (своих у сцены пока нет; первое изменение сделает их своими)') : '';
  drawThings(); drawStage(); drawInspect();
};

$('find').oninput = drawThings;
for (const b of $('handPick').children) b.onclick = () => { HAND = b.dataset.hand; draw(); };
$('undo').onclick = async () => { try { await inv('undo'); } catch (e) { say(String(e)); } load(); };
$('redo').onclick = async () => { try { await inv('redo'); } catch (e) { say(String(e)); } load(); };
// the main window's edits change the record too: look again whenever this window comes forward
addEventListener('focus', () => load());

// ---- the camera: frames to the engine, the bars and the pinched fingertips move ----
let TRACK = null;
$('cam').onclick = async () => {
  if (TRACK) { TRACK.stop(); TRACK = null; $('cam').classList.remove('on'); $('cam').textContent = tr('Try it with the camera', 'Попробовать с камерой'); $('camView').hidden = true;
    await inv('hands_frame', { t: performance.now() / 1000 + 10, hands: [0, 1].map(() => ({ seen: false, x: 0, y: 0, z: 0, pinch: [false, false, false, false] })) }); return; }
  $('camOut').textContent = tr('starting the camera and the hand model…', 'запускаются камера и модель рук…');
  try {
    const Tr = await import('./tracker.js'); const cv = $('camView'), g = cv.getContext('2d'); cv.hidden = false; const t0 = performance.now();
    const video = el('video', { muted: true, playsInline: true });
    TRACK = await Tr.start(video, f => inv('hands_frame', f).then(o => { VALUES = o.values; paintBars(); }), (r, hands) => {
      g.fillStyle = '#111'; g.fillRect(0, 0, cv.width, cv.height);
      hands.forEach((h, side) => { if (!h.seen) return;
        g.fillStyle = h.pinch.some(p => p) ? '#ffb44a' : side ? '#8ab4f8' : '#9fe6d8'; g.beginPath(); g.arc(h.x * cv.width, h.y * cv.height, 6 + 10 * h.z, 0, 7); g.fill(); });
      const h = hands[HAND === 'left' ? 0 : 1];
      for (const t of $('handPic').querySelectorAll('.tip')) t.classList.toggle('on', !!(h.seen && h.pinch[FINGERS.indexOf(t.dataset.f)]));
      const secs = (performance.now() - t0) / 1000;
      { const fps = (TRACK ? TRACK.frames() / Math.max(secs, 0.001) : 0).toFixed(0); $('camOut').textContent = tr(`${fps} frames/s · the picture stays on this computer`, `${fps} кадров/с · картинка остаётся на этом компьютере`); }
    });
    $('cam').classList.add('on'); $('cam').textContent = tr('Stop the camera', 'Остановить камеру');
  } catch (e) { $('camOut').textContent = tr('camera: ', 'камера: ') + e; TRACK = null; }
};

// ---- self-test (HS_SELFTEST, when the main window opens this one for it): the same functions a drop and the settings
// call; the record checked through the engine; a pinch sounds; the words on the cards; undo ×3 back to where it was ----
const selftest = async () => {
  const wait = ms => new Promise(r => setTimeout(r, ms));
  const p0 = await inv('project'); await load();
  const set = T.sets[0]?.[0], fx = T.targets.find(t => t.group === 'effect');
  HAND = 'left'; await assign({ kind: 'set', id: set }, { finger: 'ring', axis: 'pinch' });
  const lp = playOf(REC, 'ring'), wrong = (await assign({ kind: 'set', id: set }, { finger: 'ring', axis: 'y' }), $('msg').textContent);
  HAND = 'right'; await assign({ kind: 'target', ...fx }, { finger: 'index', axis: 'y' });
  const rc = ctlOf(REC, 'index', 'y'), mid = fx.min + (fx.max - fx.min) / 2;
  SEL = { finger: 'index', axis: 'y' }; await withSel(x => { x.targets[0].to = mid; });
  const rc2 = ctlOf(REC, 'index', 'y'); draw(); await wait(50);
  const words = $('stage').textContent;
  let ht = 400; const H = (pinch, seen = true) => ({ seen, x: 0.5, y: 0.5, z: 0.5, pinch });
  const f1 = await inv('hands_frame', { t: ht += 0.033, hands: [H([false, false, true, false]), H([false, false, false, false], false)] });
  const f2 = await inv('hands_frame', { t: ht += 0.033, hands: [H([false, false, false, false]), H([false, false, false, false], false)] });
  const fonts = await document.fonts.load('16px Inter').then(f => f.length > 0).catch(() => false);
  const u = []; for (let i = 0; i < 3; i++) u.push(await inv('undo'));
  await load();
  const back = JSON.stringify(u[2].scene) === JSON.stringify(p0.scene);
  // the languages (ENGINE-25): this window in Russian, a card's finger and the undo button; CONTROL: the same in English
  const lw = () => [$('stage').textContent.includes(NAME().index), NAME().index, $('undo').textContent];
  const en = lw(); HL.setDbg('ru'); draw(); const ru = lw(); HL.setDbg('en'); draw();
  const langs = en[0] && en[1] === 'Index' && en[2] === 'Undo' && ru[0] && ru[1] === 'Указательный' && ru[2] === 'Отменить';
  const ok = langs && !!set && !!fx && lp?.hand === 'left' && lp.sets[0] === set && /drop a sound on a pinch/.test(wrong) && rc?.targets?.[0]?.from === fx.min && rc.targets[0].to === fx.max
    && rc2?.targets?.[0]?.to === mid && words.includes(slabel(set)) && words.includes(fx.label) && f1.sounding > 0 && f2.sounding === 0 && fonts && back;
  await inv('win_report', { win: 'hands', text: ok
    ? `hands window: a sound dropped on the left ring pinch plays (${f1.sounding} voices, none after), «${fx.label}» on the right index Y with its range ${fx.min}..${fx.max} then to ${+mid.toFixed(3)}, a sound refused on an axis in words, Light's font loaded, undo ×3, the window in Russian (a finger's card, Undo; CONTROL: English): OK`
    : `hands window MISMATCH (set ${set} fx ${fx?.label} play ${JSON.stringify(lp)} wrong «${wrong}» ctl ${JSON.stringify(rc)} → ${JSON.stringify(rc2?.targets)} words ${words.includes(slabel(set))}/${words.includes(fx?.label)} sounding ${f1.sounding}/${f2.sounding} fonts ${fonts} undo ${back} languages ${JSON.stringify([en, ru])})` });
};

(async () => { await HL.ready; await load(); if (await inv('selftest')) selftest().catch(e => inv('win_report', { win: 'hands', text: `hands window ERROR ${e}` })); })();
