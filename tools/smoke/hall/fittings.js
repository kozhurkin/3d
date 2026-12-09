// крепёж шкафа: петли, соединения, «Фурнитура», без фасадов (src/js/furniture/fittings.js, src/js/rooms/hall.js)
const { runPage, PAGES, check, twoBoxes, assert } = require('../harness');

check('прихожая: створки антресоли — по две петли, чашки Ø35 × 13 во внутренней стороне, в 22,5 от края у петель, в 100 от верха и низа', () => {
  const p = runPage(PAGES.app, { parentWin: { appView: 'hall' } }); p.tick();
  twoBoxes(p);
  /* each front: its hinge side and its hinges' cups — what, the way in, mm off its hinge-side edge (into it), off its bottom and its top,
     z off the columns' carcass's front edge (Dc: the door's inner face there, the mezzanine's carcass 2 behind it) */
  const cups = () => p.run(() => { const f = tt.fur('hall'), Dc = f.current.Dc;
    return f.current.parts.filter((q) => q.mat === 'front').map((q) => [q.name, q.hinge || null, (q.holes || []).filter((h) => h.k === 'cup').map((h) => {
      const e = q.hinge === 'L' ? h.at[0] - q.x0 : q.x1 - h.at[0];
      return [h.k, h.d, h.depth, h.ax, h.s, e, h.at[1] - q.y0, q.y1 - h.at[1], h.at[2] - Dc]; })]); });
  const two = (y) => [['cup', 35, 13, 'z', 1, 22.5, 100, y - 100, 0], ['cup', 35, 13, 'z', 1, 22.5, y - 100, 100, 0]];
  const H = p.run(() => { const f = tt.fur('hall'); return f.P.H - f.current.Hb - 2; });   // the door's height (2: the gap under it)
  const want = [['Фальш-панель антресоли', null, []], ['Фасад антресоли', 'L', two(H)], ['Фасад антресоли', 'R', two(H)],
    ['Фасад антресоли правый', 'R', two(H)]];
  const have = () => cups().filter(([n]) => /антресоли/.test(n));
  assert.deepStrictEqual(have(), want);
  // the mezzanine in one box: the same doors, the same hinges
  const one = p.document.querySelector('[data-panel="hall"]').querySelector('#h-tMezzOne'); one.checked = true; one.dispatch('change');
  assert.deepStrictEqual(have(), want);
  assert.deepStrictEqual(p.run(() => (({ name, holes }) => ({ name, holes }))(FITTINGS.hinge)), { name: 'Петля',
    holes: [{ k: 'cup', d: 35, depth: 13, from: 22.5 }, ...[-24, 24].map((u) => ({ k: 'cupScrew', d: 3, depth: 3, from: 28, u }))] });
});

check('прихожая: соединения сходятся — у каждого отверстия в торце ответное в прилегающей доске, под каждой ножкой своё, всё внутри своих досок и в целых мм; форма крепежа (tt.shapes)', () => {
  const p = runPage(PAGES.app, { parentWin: { appView: 'hall' } }); p.tick();
  twoBoxes(p);
  const hq = (s) => p.document.querySelector('[data-panel="hall"]').querySelector(s);
  // the faults of the cabinet's joints and of its fittings' shapes (harness.js: tt.joints, tt.shapes)
  const faults = () => p.run(() => [...tt.joints('hall'), ...tt.shapes('hall')]);
  assert.deepStrictEqual(faults(), [], 'as it starts');
  const set = (k, v) => { const e = hq(`[data-p="${k}"]`); e.value = String(v); e.dispatch('input'); };
  const one = hq('#h-tMezzOne'); one.checked = true; one.dispatch('change'); assert.deepStrictEqual(faults(), [], 'the mezzanine in one box');
  hq('[data-thick="18"][data-for="TF"]').click(); assert.deepStrictEqual(faults(), [], 'fronts 18');
  const tries = [['Pl', 50], ['Pl', 55], ['Pl', 120], ['Gc', 0], ['Gc', 7], ['Gw', 0], ['Gw', 3], ['Gw', 10], ['D', 300], ['N', 1], ['N', 6]];
  tries.forEach(([k, v]) => { set(k, v); assert.deepStrictEqual(faults(), [], `${k} ${v}`); });
  // the plinth from 50 to 120: its slider stops there, a value past them comes within
  assert.deepStrictEqual(['min', 'max'].map((a) => hq('[data-p="Pl"]').getAttribute(a)), ['50', '120']);
  set('Pl', 200); assert.strictEqual(p.run(() => tt.fur('hall').P.Pl), 120);
  set('Pl', 40); assert.strictEqual(p.run(() => tt.fur('hall').P.Pl), 50);
  // the column's shelves from 1 to 6: its slider stops there, a value past them comes within
  assert.deepStrictEqual(['min', 'max'].map((a) => hq('[data-p="N"]').getAttribute(a)), ['1', '6']);
  set('N', 12); assert.strictEqual(p.run(() => tt.fur('hall').P.N), 6);
  set('N', 0); assert.strictEqual(p.run(() => tt.fur('hall').P.N), 1);
});

check('прихожая: «Фурнитура» — по умолчанию крепёж в деталях, отверстия под ним скрыты; без неё — отверстия; остаётся после перезагрузки', () => {
  const storage = new Map();
  const open = () => { const p = runPage(PAGES.app, { storage, parentWin: { appView: 'hall' } }); p.tick(); p.run(() => showView('hall')); p.tick(100); return p; };
  let p = open();
  const box = () => p.document.querySelector('#h-tFits');
  // the cabinets' fitting meshes and holes (tt.fitSeen; the fronts on: those that go with them too), shown or not, each as many
  const seen = () => p.run(() => { const s = tt.fitSeen('hall'), u = (a, b) => [...new Set([...a, ...b])];
    return [s.n.fit > 0 && s.n.hole > 0, u(s.fit, s.offFit), u(s.hole, s.offHole), VS['hall'].fits !== false]; });
  assert.deepStrictEqual([box().checked, seen()], [true, [true, [true], [false], true]]);
  box().checked = false; box().dispatch('change'); p.tick();
  assert.deepStrictEqual(seen(), [true, [false], [true], false]);
  p = open(); assert.deepStrictEqual([box().checked, seen()], [false, [true, [false], [true], false]], 'after a reload');
  box().checked = true; box().dispatch('change'); p.tick();
  assert.deepStrictEqual(seen(), [true, [true], [false], true]);
});

check('прихожая: без фасадов — эксцентрики, что держали фасад из корпуса, сняты с ним: на их месте отверстия; шканты и прочий крепёж — на месте', () => {
  const p = runPage(PAGES.app, { parentWin: { appView: 'hall' } }); p.tick(); p.run(() => showView('hall')); p.tick(100);
  const q = (s) => p.document.querySelector('[data-panel="hall"]').querySelector(s);
  /* the cabinets' fitting meshes and holes (tt.fitSeen): those that go with a front (the cams into the fronts: their housings, 11 of them,
     their holes in the carcass boards, 22) and the rest, shown or not */
  const seen = () => p.run(() => { const s = tt.fitSeen('hall'); return [s.off, s.cams, s.n.offHole, s.offFit, s.offHole, s.fit, s.hole]; });
  const base = ['case socket wall', 11, 22];
  assert.deepStrictEqual(seen(), [...base, [true], [false], [true], [false]]);
  q('[data-door="hidden"]').click(); p.tick();
  assert.deepStrictEqual(seen(), [...base, [false], [true], [true], [false]]);
  q('[data-door="closed"]').click(); p.tick();
  assert.deepStrictEqual(seen(), [...base, [true], [false], [true], [false]]);
  // «Фурнитура» off: every hole, the fronts on or off
  const box = q('#h-tFits'); box.checked = false; box.dispatch('change'); p.tick();
  assert.deepStrictEqual(seen(), [...base, [false], [true], [false], [true]]);
  q('[data-door="hidden"]').click(); p.tick();
  assert.deepStrictEqual(seen(), [...base, [false], [true], [false], [true]]);
});

check('прихожая: петли антресоли — монтажные планки на боках или перегородке, на которых висят створки; фальш-панель на планке', () => {
  const p = runPage(PAGES.app, { parentWin: { appView: 'hall' } }); p.tick();
  twoBoxes(p);
  /* each board with plates: its name, its plates' screws [y, z] — Ø3 × 3 into its face at x, 37 behind the doors (384 − 37: they stand
     2 proud of the carcass, flush with the columns' fronts), 32 apart about the hinges */
  const plates = () => p.run(() => tt.fur('hall').current.parts.filter((q) => (q.holes || []).some((h) => h.k === 'plate'))
    .map((q) => [q.name, ...new Set(q.holes.filter((h) => h.k === 'plate').map((h) => `${h.d}×${h.depth} x${h.at[0]}${h.s > 0 ? '+' : '-'}`)),
      q.holes.filter((h) => h.k === 'plate').map((h) => [h.at[1], h.at[2]])]));
  // the doors 590 high: two hinges, 100 from the ends (2100, 2490), the shelf (2286…2302) clear of them
  const ys = [2084, 2116, 2474, 2506].map((y) => [y, 347]);
  /* two boxes: the left door on the central box's left side (72…88, from the false panel's inner edge: the door over it), its right face;
     the middle one on that box's right side (912…928), the right one on the right box's (1180…1196), their left faces */
  assert.deepStrictEqual(plates().map((q) => q.slice(0, 2)), [['Бок антресоли — центральный корпус', '3×3 x88-'], ['Бок антресоли — центральный корпус', '3×3 x912+'],
    ['Бок антресоли — правый корпус', '3×3 x1180+']]);
  assert.ok(plates().every((q) => JSON.stringify(q[2]) === JSON.stringify(ys)));
  /* the false panel on its strip (56…72, on the box's left side, 332…382: 50 deep, up to the carcass's front edge, the panel 2 off it —
     2 proud as the doors; its back edge, to the wall, bare): two connector bolts through both (the strip shorter than 1000), in the
     middle of its depth (357), 150 from its ends (2148, 2440) — clear of the left door's hinges' places (2075…2125, 2465…2515);
     the strip's front end into the false panel on three plain dowels across the 2 mm: one in the middle, one 100 from each end, their mates
     in the panel's inner face (384) */
  const strip = () => p.run(() => tt.fur('hall').current.parts.filter((q) => q.name === 'Планка фальш-панели антресоли').map((q) =>
    [q.x0, q.x1, q.y0, q.y1, q.z0, q.z1, q.band.includes('z0'), q.holes.filter((h) => h.k === 'connector').map((h) => [h.at[1], h.at[2]]),
      ...['screw', 'dowel'].map((k) => q.holes.filter((h) => h.k === k).map((h) => h.at[1]))]));
  assert.deepStrictEqual(strip(), [[56, 72, 1998, 2590, 332, 382, false, [[2148, 357], [2440, 357]], [], [2294, 2098, 2490]]]);
  const mates = () => p.run(() => tt.fur('hall').current.parts.find((q) => q.name === 'Фальш-панель антресоли').holes
    .map((h) => [h.k, h.at[1], h.at[2], h.s, h.gap]));
  assert.deepStrictEqual(mates(), [2294, 2098, 2490].map((y) => ['dowel', y, 384, 1, 2]));
  assert.deepStrictEqual(p.run(() => tt.joints('hall')), []);
  // across a gap a dowel alone (FITTINGS: gap): another fitting there won't build (fittingMates), and tt.joints finds one made so
  assert.deepStrictEqual(p.run(() => ['dowel', 'confirmat', 'cam', 'dowelCam'].map((id) => {
    try { return fittingMates(id, [0, 0, 0], { n: ['x', 1], m: ['y', 1], thick: 16, gap: 2 }).length; } catch (e) { return e.message; } })),
  [1, ...['Конфирмат', 'Эксцентриковая стяжка', 'Шкант + эксцентриковая стяжка'].map((n) => n + ': через зазор 2 мм нельзя — только шкант (FITTINGS: gap)')]);
  // the middle dowel made a cam fitting's screw (its mate too, across the gap as it was; in the cabinet's list of fittings a dowel still)
  assert.deepStrictEqual(p.run(() => { const ps = tt.fur('hall').current.parts, at = (h) => h.at[1] === 2294;
    Object.assign(ps.find((q) => q.name === 'Планка фальш-панели антресоли').holes.find((h) => h.k === 'dowel' && at(h)), { k: 'screw', depth: 30 });
    Object.assign(ps.find((q) => q.name === 'Фальш-панель антресоли').holes.find(at), { k: 'screw', d: 5 });
    return tt.joints('hall').map((s) => s.split(' — ')[0]); }), ['отверстия не по FITTINGS', 'ответные не по FITTINGS', 'через зазор 2 мм']);
  // one box: the middle door on the partition (920…936, half overlay), the right one on the box's right side
  const one = p.document.querySelector('#h-tMezzOne'); one.checked = true; one.dispatch('change');
  assert.deepStrictEqual(plates().map((q) => q.slice(0, 2)), [['Бок антресоли — единый корпус', '3×3 x88-'], ['Бок антресоли — единый корпус', '3×3 x1180+'],
    ['Перегородка антресоли', '3×3 x920+']]);
  // the strip on the bottom now (from 2014): the bolts 150 from its ends (2164, 2440), the middle dowel 2302, the lower one 2114
  assert.deepStrictEqual(strip(), [[56, 72, 2014, 2590, 332, 382, false, [[2164, 357], [2440, 357]], [], [2302, 2114, 2490]]]);
  assert.deepStrictEqual(p.run(() => tt.joints('hall')), []);
});
