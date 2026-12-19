// The Sound window (design variant 1, «pedal board»): where a chain lives on the left — everything (the master), each bus,
// each timbre with its card —, that place's chain in the middle as pedals from IN to OUT (knobs: drag up or down, double-
// click to type, arrow keys; heard while moving, written once when let go), the hand that moves a knob named under it, and
// the whole path of the sound below. The same commands as the main window (`edit`, `change`, `move_fx`, `preview`): every
// change is in the project's journal (undo/redo).
const inv = (c, a) => window.__TAURI__.core.invoke(c, a);
const $ = id => document.getElementById(id);
const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
const say = m => { $('msg').textContent = m || ''; };
let V = null, PLACE = '/master', HANDS = null;
const act = async p => { try { const v = await p; say(''); await load(); return v; } catch (e) { say(String(e)); await load(); } };
const change = edit => act(inv('change', { edit }));
const chainOf = base => V.chains.find(c => c.base === base);
const tname = id => { const t = V.scene.timbres.find(x => x.id === id); return HL.nm(t?.name) || V.library.find(x => x.id === id)?.name || id; };
// an effect's kind in the language in force (the kind itself stays the id)
const KIND_RU = { delay: 'эхо', chorus: 'хорус', reverb: 'ревер', eq: 'эквалайзер', compressor: 'компрессор', saturate: 'перегруз', utility: 'утилита', flanger: 'флэнжер', phaser: 'фэйзер', tremolo: 'тремоло', gate: 'гейт', limiter: 'лимитер', split: 'разветвление' };
const kn = k => tr(k, KIND_RU[k]);
const placeName = c => { const [, kind, id] = c.base.split('/');
  return kind === 'master' ? tr('Everything', 'Всё') : kind === 'buses' ? tr(`Bus: ${id}`, `Шина: ${id}`) : tname(V.scene.slots.find(s => s.id === id)?.timbre ?? id); };
const placeKey = base => { const [, kind, id] = base.split('/'); return kind === 'master' ? 'master' : kind === 'buses' ? `bus:${id}` : `slot:${id}`; };
const blocks = n => n === 0 ? '–' : tr(n === 1 ? '1 block' : `${n} blocks`, `блоков: ${n}`);
const fmt = (v, unit) => (Math.abs(v) >= 100 ? v.toFixed(0) : Math.abs(v) >= 10 ? v.toFixed(1) : v.toFixed(2)) + (unit ? ' ' + unit : '');
const FING = () => ({ index: tr('index', 'указательный'), middle: tr('middle', 'средний'), ring: tr('ring', 'безымянный'), little: tr('little', 'мизинец'), none: tr('hand', 'рука') });

const load = async () => {
  V = await inv('project'); HANDS = (await inv('hands_view')).record; Cards.forget(); // a timbre may have changed: its card is looked up again
  if (!chainOf(PLACE)) PLACE = '/master';
  draw();
};

// ---- the edits (also what the self-test calls) ----
const addBlock = (list, at, kind) => change({ op: 'insert', path: list, at, value: kind === 'split' ? { kind: 'split', branches: [[], []] } : { kind } });
const removeBlock = (list, at) => change({ op: 'remove', path: list, at });
const moveBlock = (list, from, to) => act(inv('move_fx', { list, from, to }));
const setParam = (path, value) => act(inv('edit', { path, value }));

// ---- a knob: 270° of arc; drag up or down (200 px = the whole range), double-click to type, arrows step 1 % ----
const ARC = (v01) => { const a0 = 135 * Math.PI / 180, a = a0 + v01 * 270 * Math.PI / 180, r = 20, c = 26;
  const p = t => [c + r * Math.cos(t), c + r * Math.sin(t)], [x0, y0] = p(a0), [x1, y1] = p(a);
  return `M${x0.toFixed(2)} ${y0.toFixed(2)} A${r} ${r} 0 ${v01 * 270 > 180 ? 1 : 0} 1 ${x1.toFixed(2)} ${y1.toFixed(2)}`; };
const knob = (p, badge) => {
  if (p.unit === 'div' && V.divisions?.length) {
    const s = el('select', {}, ...V.divisions.map((d, i) => new Option(d, i, false, i === Math.round(p.value)))); s.onchange = () => setParam(p.path, +s.value);
    return el('div', { className: 'knob' }, s, el('div', { className: 'k', textContent: p.key }), ...(badge ? [el('div', { className: 'hand', textContent: badge })] : []));
  }
  const span = (p.max - p.min) || 1, f01 = v => Math.max(0, Math.min(1, (v - p.min) / span));
  let v = p.value;
  const NS = 'http://www.w3.org/2000/svg', svg = document.createElementNS(NS, 'svg'); svg.setAttribute('width', 52); svg.setAttribute('height', 52); svg.setAttribute('viewBox', '0 0 52 52');
  const bg = document.createElementNS(NS, 'path'), fg = document.createElementNS(NS, 'path');
  bg.setAttribute('d', ARC(1)); bg.setAttribute('fill', 'none'); bg.setAttribute('stroke', 'rgba(246,241,232,.14)'); bg.setAttribute('stroke-width', 4); bg.setAttribute('stroke-linecap', 'round');
  fg.setAttribute('fill', 'none'); fg.setAttribute('stroke', '#ffb44a'); fg.setAttribute('stroke-width', 4); fg.setAttribute('stroke-linecap', 'round');
  svg.append(bg, fg);
  const out = el('div', { className: 'v' });
  const show = () => { fg.setAttribute('d', ARC(Math.max(0.001, f01(v)))); out.textContent = fmt(v, p.unit); };
  const k = el('div', { className: 'knob', tabIndex: 0, title: tr(`${p.key}: drag up or down, double-click to type, arrow keys`, `${p.key}: тяните вверх или вниз, двойной щелчок — ввести, стрелки`), role: 'slider',
    ariaValueMin: p.min, ariaValueMax: p.max }, svg, out, el('div', { className: 'k', textContent: p.key }), ...(badge ? [el('div', { className: 'hand', textContent: badge })] : []));
  k.dataset.path = p.path;
  let drag = null;
  k.onpointerdown = e => { if (e.target.tagName === 'INPUT') return; drag = { y: e.clientY, v }; k.setPointerCapture(e.pointerId); };
  k.onpointermove = e => { if (!drag) return; v = Math.max(p.min, Math.min(p.max, drag.v + (drag.y - e.clientY) / 200 * span)); show(); inv('preview', { path: p.path, value: v }).catch(() => {}); };
  k.onpointerup = () => { if (!drag) return; const moved = v !== drag.v; drag = null; if (moved) setParam(p.path, +v.toPrecision(6)); };
  k.ondblclick = () => { const i = el('input', { type: 'number', value: +v.toPrecision(6), min: p.min, max: p.max, step: 'any' });
    i.onchange = () => setParam(p.path, Math.max(p.min, Math.min(p.max, +i.value))); i.onkeydown = e => { if (e.key === 'Escape') show(); };
    out.replaceChildren(i); i.focus(); i.select(); };
  k.onkeydown = e => { const d = e.key === 'ArrowUp' || e.key === 'ArrowRight' ? 1 : e.key === 'ArrowDown' || e.key === 'ArrowLeft' ? -1 : 0;
    if (!d) return; e.preventDefault(); v = Math.max(p.min, Math.min(p.max, v + d * span / 100)); show(); setParam(p.path, +v.toPrecision(6)); };
  show(); return k;
};
// which hand moves a parameter (the hands record: a control whose target is this effect's parameter)
const handsOn = (fxAddr, key) => (HANDS?.controls || []).filter(c => c.targets.some(t => t.fx === fxAddr && t.param === key))
  .map(c => `${c.hand === 'any' ? tr('either', 'любая') : c.hand === 'left' ? tr('left', 'левая') : tr('right', 'правая')} ${FING()[c.finger]} · ${c.axis === 'z' ? tr('depth', 'глубина') : c.axis.toUpperCase()}`).join(', ');

// ---- the board: IN → pedals → + → OUT; a split's branches inside it ----
const addSel = (list, n, depth) => { const a = el('select', { title: tr('add a block', 'добавить блок') }, new Option(tr('+ block', '+ блок'), ''), ...V.kinds.filter(k => depth < 2 || k !== 'split').map(k => new Option(kn(k), k)));
  a.onchange = () => { if (a.value) addBlock(list, n, a.value); }; return el('div', { className: 'add' }, a); };
const pedals = (fxs, base, depth) => fxs.flatMap((f, i) => {
  const top = f.list === base + '/chain', addr = `${placeKey(base)}/${i}`;
  const tools = el('span', { className: 'tools' },
    ...(i > 0 ? [Object.assign(el('button', { textContent: '←', title: tr('earlier', 'раньше') }), { onclick: () => moveBlock(f.list, i, i - 1) })] : []),
    ...(i < fxs.length - 1 ? [Object.assign(el('button', { textContent: '→', title: tr('later', 'позже') }), { onclick: () => moveBlock(f.list, i, i + 1) })] : []),
    Object.assign(el('button', { textContent: '×', title: tr('remove this block', 'убрать этот блок') }), { onclick: () => removeBlock(f.list, i) }));
  // side-chain (bus and master chains): listen to another bus instead of this one
  const own = base.startsWith('/buses/') ? base.split('/')[2] : '';
  const key = f.keyed ? [Object.assign(el('select', { title: tr('side-chain: the bus this block listens to', 'сайдчейн: шина, которую слушает этот блок') }, new Option(tr('listens to itself', 'слушает себя'), '', false, !f.key),
    ...V.scene.buses.filter(x => x.id !== own).map(x => new Option(tr(`listens to «${x.id}»`, `слушает «${x.id}»`), x.id, false, x.id === f.key))), { onchange: e => setParam(`${f.list}/${i}/key`, e.target.value) })] : [];
  const ped = el('div', { className: 'pedal' }, el('div', { className: 'top' }, el('span', { className: 'led' }), el('span', { textContent: kn(f.kind) }), el('span', { className: 'grow' }), tools), ...key,
    el('div', { className: 'knobs' }, ...f.params.map(p => knob(p, top ? handsOn(addr, p.key) : ''))));
  if (f.kind === 'split') {
    const at = `${f.list}/${i}/branches`;
    ped.append(el('div', { className: 'branches' }, ...f.branches.map((br, bi) => el('div', { className: 'branch' },
      el('span', { className: 'lbl', textContent: br.length ? tr(`branch ${bi + 1}`, `ветка ${bi + 1}`) : tr(`branch ${bi + 1} (clean)`, `ветка ${bi + 1} (чистая)`) }), ...pedals(br, base, depth + 1), addSel(`${at}/${bi}`, br.length, depth + 1),
      Object.assign(el('button', { className: 'ghost', textContent: '×', title: tr('remove this branch', 'убрать эту ветку') }), { onclick: () => change({ op: 'remove', path: at, at: bi }) }))),
      Object.assign(el('button', { className: 'ghost', textContent: tr('+ branch', '+ ветка') }), { onclick: () => change({ op: 'insert', path: at, at: f.branches.length, value: [] }) })));
  }
  return [el('div', { className: 'wire' }), ped];
});

// ---- the whole path: every timbre through its chain, its bus (and that bus's way out), the master, the speakers ----
const drawPath = () => {
  const S = V.scene, stop = (t, c) => el('span', { className: 'stop ' + c, textContent: t }), arrow = () => el('span', { className: 'quiet', textContent: '→' });
  const bus = id => S.buses.find(b => b.id === id);
  const lines = S.slots.map(sl => {
    const parts = [stop(tname(sl.timbre), 't'), ...sl.chain.map(f => stop(kn(f.kind), 'f'))];
    let to = sl.bus || 'master'; const seen = new Set();
    while (to !== 'master' && bus(to) && !seen.has(to)) { seen.add(to); const b = bus(to); parts.push(stop(tr(`bus ${to}`, `шина ${to}`), 'b'), ...b.chain.map(f => stop(kn(f.kind), 'f'))); to = b.out || 'master'; }
    parts.push(stop(tr('everything', 'всё'), 'b'), ...S.master.chain.map(f => stop(kn(f.kind), 'f')), stop(tr('speakers', 'динамики'), ''));
    return el('div', { className: 'line' }, ...parts.flatMap((p, i) => i ? [arrow(), p] : [p]));
  });
  const sends = S.buses.flatMap(b => (b.sends || []).map(s => el('div', { className: 'line quiet', textContent: tr(`bus ${b.id} also sends ${(s.level * 100).toFixed(0)} % → ${s.to}`, `шина ${b.id} ещё посылает ${(s.level * 100).toFixed(0)} % → ${s.to}`) })));
  $('path').replaceChildren(el('div', { className: 'head', textContent: tr('THE WHOLE PATH', 'ВЕСЬ ПУТЬ') }), ...lines, ...sends);
};

const draw = () => {
  $('proj').textContent = V.project ? `· ${V.project}` : '';
  $('places').replaceChildren(el('div', { className: 'head', textContent: tr('SOUND', 'ЗВУК') }), ...V.chains.map(c => {
    const [, kind, id] = c.base.split('/'), sl = kind === 'slots' ? V.scene.slots.find(s => s.id === id) : null;
    const b = el('button', { className: 'place' + (c.base === PLACE ? ' on' : '') },
      sl ? Cards.img(sl.timbre, '') : el('span', { className: 'dot' + (kind === 'buses' ? ' bus' : '') }),
      el('span', { className: 'nm', textContent: placeName(c) }), el('span', { className: 'n', textContent: blocks(c.fx.length) }));
    b.onclick = () => { PLACE = c.base; draw(); }; return b;
  }), el('p', { className: 'quiet', textContent: tr('A chain can live on everything, on a bus or on one timbre. Pick where; the blocks are that place\'s chain.', 'Цепь может стоять на всём, на шине или на одном тембре. Выберите где; блоки — цепь этого места.') }));
  const c = chainOf(PLACE), [, kind, id] = PLACE.split('/'), sl = kind === 'slots' ? V.scene.slots.find(s => s.id === id) : null;
  $('crumb').textContent = kind === 'master' ? tr('the master: everything passes here last', 'общий выход: всё проходит здесь последним') : kind === 'buses' ? tr(`a bus: what is sent to «${id}»`, `шина: то, что послано в «${id}»`) : tr(`one timbre (slot «${id}»)`, `один тембр (ячейка «${id}»)`);
  $('title').textContent = placeName(c);
  $('sub').textContent = blocks(c.fx.length);
  $('cardBig').replaceChildren(...(sl ? [Cards.img(sl.timbre, ''), el('p', { className: 'quiet why', textContent: tr('Its card: the picture of its own sound — one note played alone; the glow is its spectrum over time (low at the bottom), the line its loudness, the colour its brightness.', 'Его карточка — картинка его собственного звука: одна нота, сыгранная отдельно; свечение — спектр во времени (низы внизу), линия — громкость, цвет — яркость.') })] : []));
  $('board').replaceChildren(el('span', { className: 'io', textContent: tr('IN', 'ВХОД') }), ...pedals(c.fx, PLACE, 0), el('div', { className: 'wire' }), addSel(PLACE + '/chain', c.fx.length, 0), el('div', { className: 'wire' }), el('span', { className: 'io', textContent: tr('OUT', 'ВЫХОД') }));
  drawPath();
};

$('undo').onclick = () => act(inv('undo')); $('redo').onclick = () => act(inv('redo'));
$('play').onclick = () => act(inv('transport', { cmd: 'play' })); $('stop').onclick = () => act(inv('transport', { cmd: 'stop' }));
$('handsWin').onclick = () => inv('open_window', { name: 'hands' }).catch(e => say(String(e)));
addEventListener('focus', () => load());

// ---- self-test (HS_SELFTEST, when the main window opens this one for it) ----
const selftest = async () => {
  const p0 = await inv('project'); await load();
  PLACE = '/master'; draw(); const list = '/master/chain', n0 = chainOf(PLACE).fx.length; let edits = 0;
  await addBlock(list, n0, 'delay'); edits++;
  const d = chainOf(PLACE).fx[n0], mix = d?.params.find(p => p.key === 'mix'), want = mix ? +(mix.min + (mix.max - mix.min) * 0.37).toPrecision(6) : NaN;
  const knobs = [...$('board').querySelectorAll('.knob')].filter(k => k.dataset.path === mix?.path).length;
  await setParam(mix.path, want); edits++;
  const got = chainOf(PLACE).fx[n0].params.find(p => p.key === 'mix').value;
  // a second block after it, then moved in front of the delay: the order read back from the project
  await addBlock(list, n0 + 1, 'utility'); edits++;
  await moveBlock(list, n0 + 1, n0); edits++;
  const order = chainOf(PLACE).fx.slice(n0).map(f => f.kind).join(',');
  const words = $('board').textContent;
  await removeBlock(list, n0 + 1); edits++; await removeBlock(list, n0); edits++;
  const gone = chainOf(PLACE).fx.length === n0;
  const path = $('path').textContent;
  // the card of the first timbre: drawn from its portrait, kept, reused; the portrait the same twice; the picture not blank
  const tid = V.scene.slots[0]?.timbre; Cards.forget(); await Cards.url(tid);
  const b1 = await inv('timbre_card', { id: tid }), P1 = await inv('timbre_portrait', { id: tid }), P2 = await inv('timbre_portrait', { id: tid });
  Cards.forget(); await Cards.url(tid); const b2 = await inv('timbre_card', { id: tid });
  const cv = Object.assign(document.createElement('canvas'), { width: Cards.W, height: Cards.H }); Cards.draw(cv, P1);
  const px = cv.getContext('2d').getImageData(0, 0, cv.width, cv.height).data; let lit = 0;
  for (let i = 0; i < px.length; i += 4) if (px[i] + px[i + 1] + px[i + 2] > 150) lit++;
  const litPct = 100 * lit / (px.length / 4);
  const png = b1 && [137, 80, 78, 71].every((x, i) => b1[i] === x), reused = !!b2 && b2.length === b1?.length && b2.every((x, i) => x === b1[i]);
  const fonts = await document.fonts.load('16px Inter').then(f => f.length > 0).catch(() => false);
  const u = []; for (let i = 0; i < edits; i++) u.push(await inv('undo'));
  await load();
  const back = JSON.stringify(u.at(-1).scene) === JSON.stringify(p0.scene);
  // the languages (ENGINE-25): this window in Russian — the path ends at «динамики», Undo reads «Отменить», the master is «Всё»;
  // CONTROL: the same in English
  const lw = () => [/динамики/.test($('path').textContent), $('undo').textContent, placeName(chainOf('/master'))];
  const len = lw(); HL.setDbg('ru'); draw(); const lru = lw(); HL.setDbg('en'); draw();
  const langs = !len[0] && len[1] === 'Undo' && len[2] === 'Everything' && lru[0] && lru[1] === 'Отменить' && lru[2] === 'Всё';
  const ok = langs && d?.kind === 'delay' && knobs === 1 && Math.abs(got - want) < 1e-6 && order === 'utility,delay' && gone && words.includes('delay') && words.includes('utility')
    && /speakers/.test(path) && png && reused && JSON.stringify(P1) === JSON.stringify(P2) && !P1.silent && litPct > 3 && fonts && back;
  await inv('win_report', { win: 'sound', text: ok
    ? `sound window: a delay added to everything (its mix knob drawn, set to ${want} through the knob's edit), a utility added after it and moved in front (${order}), both removed; the whole path ends at the speakers; the card of «${tid}» drawn from its portrait (${litPct.toFixed(0)} % of the picture lit), kept as a PNG of ${b1.length} bytes and reused, the portrait the same twice; Light's font; undo ×${edits}; the window in Russian (the path, Undo, the master; CONTROL: English): OK`
    : `sound window MISMATCH (block ${d?.kind} knobs ${knobs} mix ${got}/${want} order ${order} gone ${gone} words ${words.includes('delay')} path ${/speakers/.test(path)} png ${png} reused ${reused} portrait same ${JSON.stringify(P1) === JSON.stringify(P2)} silent ${P1?.silent} lit ${litPct.toFixed(1)} fonts ${fonts} undo ${back} languages ${JSON.stringify([len, lru])})` });
};

(async () => { await HL.ready; await load(); if (await inv('selftest')) selftest().catch(e => inv('win_report', { win: 'sound', text: `sound window ERROR ${e}` })); })();
