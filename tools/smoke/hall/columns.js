// крепёж левой и правой колонн (src/js/rooms/hall.js)
const { round, runPage, PAGES, check, twoBoxes, assert } = require('../harness');

check('прихожая: левая колонна — три ребра на шкантах, задняя стойка на конфирматах и шкантах со стяжками, бок к лицевой панели на шкантах со стяжками', () => {
  const p = runPage(PAGES.app, { parentWin: { appView: 'hall' } }); p.tick();
  twoBoxes(p);
  const r = p.run(() => {
    const f = tt.fur('hall'), ps = f.current.parts, one = (n) => ps.find((q) => q.name === n);
    return { T: 16, Lw: f.P.Lw, Dc: f.current.Dc, Hb: f.current.Hb, FL: f.current.FL,
      ribs: ps.filter((q) => /^Ребро левой/.test(q.name)).map((q) => ({ name: q.name, box: [q.x0, q.x1, q.y0, q.y1, q.z0, q.z1], holes: q.holes })),
      side: one('Боковина левой колонны').holes, front: one('Лицевая панель левой колонны').holes,
      post: (q => ({ box: [q.x0, q.x1, q.y0, q.y1, q.z0, q.z1], holes: q.holes }))(one('Задняя стойка левой колонны')),
      // in the scene: a dark cylinder for each hole of the column's board
      meshes: tt.meshes(f.model, (q) => q.holes && /левой колонны/.test(q.name)).map((m) => m.children.filter((o) => o.userData.hole).length) };
  });
  const { T, Lw, Dc, Hb, FL } = r, xs = Lw - T, xm = Math.round((4 + xs) / 2), ys = [FL, Math.round((FL + Hb - T) / 2), Hb - T];
  // the side lines the opening's reveal too: from the door frame (Rv into the opening) to the front, on the feet; no board of its own
  assert.deepStrictEqual(p.run(() => tt.box(tt.fur('hall').current.parts.filter((q) => /^Боковина левой/.test(q.name)), 'xzy')), [xs, Lw, -100, Dc, FL, Hb]);
  assert.ok(!p.run(() => tt.fur('hall').current.parts.some((q) => q.name === 'Обрамление откоса левое')));
  /* between the wall (4 mm off it) and the side: at the bottom (on the feet), in the middle, at the top — all one length, in front of the
     back post (by the bearing wall, the side's height, as wide as they are) */
  assert.deepStrictEqual(r.ribs.map((q) => [q.name, q.box]),
    ['нижнее', 'среднее', 'верхнее'].map((n, i) => ['Ребро левой колонны — ' + n, [4, xs, ys[i], ys[i] + T, T, Dc]]));
  assert.deepStrictEqual(r.post.box, [4, xs, FL, Hb, 0, T]);
  // Ø8 × 22 in the rib, 100 from its ends; Ø8 × 13 in the side (from its inner face) and in the front (from its back)
  const d = (at, ax, s, depth) => ({ k: 'dowel', at, ax, s, d: 8, depth });
  const cf = (at, ax, s) => ({ k: 'confirmat', at, ax, s, d: 5, depth: 37 }), thru = (at, ax, s) => ({ k: 'confirmat', at, ax, s, d: 8, depth: T, through: true });
  r.ribs.forEach((q, i) => assert.deepStrictEqual(q.holes, [d([xs, ys[i] + T / 2, T + 100], 'x', -1, 22), d([xs, ys[i] + T / 2, Dc - 100], 'x', -1, 22),
    // and the confirmat through the post into its back end (Ø5 × 37)
    d([xm, ys[i] + T / 2, Dc], 'z', -1, 22), cf([xm, ys[i] + T / 2, T], 'z', 1)], q.name));
  /* the post: into the side four dowels with cam fittings, 100 from its ends and two evenly between — the screw (Ø8 × 30) in its end, 34
     from it the cam (Ø15 × 13) from inside the panel (the post's front face), 32 toward its middle the dowel; through it (Ø8) the ribs' confirmats */
  const py = [0, 1, 2, 3].map((i) => FL + 100 + Math.round(i * (Hb - FL - 200) / 3)), pm = (i) => (i < 2 ? 32 : -32);
  assert.deepStrictEqual(r.post.holes, [...py.flatMap((y, i) => [{ k: 'screw', at: [xs, y, T / 2], ax: 'x', s: -1, d: 8, depth: 30 },
    { k: 'cam', at: [xs - 34, y, T], ax: 'z', s: -1, d: 15, depth: 13 }, d([xs, y + pm(i), T / 2], 'x', -1, 22)]),
    ...ys.map((y) => thru([xm, y + T / 2, T], 'z', -1))]);
  /* the side into the front by its front end: four dowels with cam fittings, 100 from its bottom and top and two evenly between —
     the screw (Ø8 × 30) in the end, 34 from it the cam (Ø15 × 13) from inside the panel, 32 toward the side's middle the dowel;
     their mates in the front: Ø5 × 13 and Ø8 × 13 */
  const xc = Lw - T / 2, cy = [0, 1, 2, 3].map((i) => FL + 100 + Math.round(i * (Hb - FL - 200) / 3)), mi = (i) => (i < 2 ? 32 : -32);
  assert.deepStrictEqual(r.side.slice(0, 12), cy.flatMap((y, i) => [{ k: 'screw', at: [xc, y, Dc], ax: 'z', s: -1, d: 8, depth: 30 },
    { k: 'cam', at: [xs, y, Dc - 34], ax: 'x', s: 1, d: 15, depth: 13 }, d([xc, y + mi(i), Dc], 'z', -1, 22)]));
  assert.deepStrictEqual(r.front.slice(0, 8), cy.flatMap((y, i) => [{ k: 'screw', at: [xc, y, Dc], ax: 'z', s: 1, d: 5, depth: 13 },
    d([xc, y + mi(i), Dc], 'z', 1, 13)]));
  /* the ribs' mates, the post's; no hole for the feet — glides (FITTINGS.glide), nailed into the side's end: theirs in the list with it, 24 in
     from the bearing wall and from its front end */
  assert.deepStrictEqual(p.run(() => tt.fur('hall').current.fits.filter((f) => f.id === 'glide' && f.part.name === 'Боковина левой колонны')
    .map((f) => [f.at, f.holes.length])), [[[Lw - 8, FL, 24], 0], [[Lw - 8, FL, Dc - 24], 0]]);
  assert.deepStrictEqual(r.side.slice(12), [...ys.flatMap((y) => [T + 100, Dc - 100].map((z) => d([xs, y + T / 2, z], 'x', 1, 13))),
    ...py.flatMap((y, i) => [{ k: 'screw', at: [xs, y, T / 2], ax: 'x', s: 1, d: 5, depth: 13 }, d([xs, y + pm(i), T / 2], 'x', 1, 13)])]);
  assert.deepStrictEqual(r.front.slice(8), ys.map((y) => d([xm, y + T / 2, Dc], 'z', 1, 13)));
  assert.deepStrictEqual(r.meshes, [26, 11, 4, 4, 4, 15]);
});

check('прихожая: крепёж правой колонны — шканты, шканты со стяжками, конфирматы и ответные отверстия', () => {
  const p = runPage(PAGES.app, { parentWin: { appView: 'hall' } }); p.tick();
  const r = p.run(() => {
    const f = tt.fur('hall'), ps = f.current.parts.filter((q) => /правой колонны/.test(q.name) && /^(Дно|Полка|Крышка|Цоколь)/.test(q.name));
    return { T: 16, rx: f.P.W - f.P.Rw, xb: f.P.W - f.P.Gw, Dc: f.current.Dc, N: f.P.N,
      parts: ps.map((q) => ({ name: q.name, y: q.y0, holes: q.holes || [] })),
      // in the scene: a dark cylinder for each hole of the column's board
      meshes: tt.meshes(f.model, (q) => q.holes && /правой колонны/.test(q.name)).map((m) => m.children.filter((o) => o.userData.hole).length) };
  });
  const { T, rx, xb, Dc } = r, x0 = rx + 50, x1 = xb - T - 50, ends = [[T, 1], [Dc, -1]];
  const shelves = r.parts.filter((q) => q.name === 'Полка правой колонны');
  assert.strictEqual(shelves.length, r.N);
  // a shelf: a dowel 50 in from the left and the right edge of its back end (on the side by the bearing wall) and of its front one (on the front side)
  shelves.forEach((q) => assert.deepStrictEqual(q.holes, ends.flatMap(([z, s]) => [x0, x1].map((x) => ({ k: 'dowel', at: [x, q.y + T / 2, z], ax: 'z', s, d: 8, depth: 22 })))));
  // the bottom and the top: at 50 the screw (Ø8 × 30), 34 from the end over it the cam (Ø15 × 13) from outside the column — the bottom's
  // from below, the top's from above; 32 toward the middle the dowel
  const cam = (q, up) => ends.flatMap(([z, s]) => [[x0, 1], [x1, -1]].flatMap(([x, i]) => [
    { k: 'screw', at: [x, q.y + T / 2, z], ax: 'z', s, d: 8, depth: 30 },
    { k: 'cam', at: [x, up ? q.y + T : q.y, z + s * 34], ax: 'y', s: up ? -1 : 1, d: 15, depth: 13 },
    { k: 'dowel', at: [x + i * 32, q.y + T / 2, z], ax: 'z', s, d: 8, depth: 22 }]));
  const [bottom, top] = ['Дно правой колонны', 'Крышка правой колонны'].map((n) => r.parts.find((q) => q.name === n));
  // and two confirmats (Ø5 × 37) in the end on the back panel, 100 from its ends
  const conf = (q) => [T + 100, Dc - 100].map((z) => ({ k: 'confirmat', at: [xb - T, q.y + T / 2, z], ax: 'x', s: -1, d: 5, depth: 37 }));
  assert.deepStrictEqual(bottom.holes.slice(0, -2), [...cam(bottom, false), ...conf(bottom)]);   // (and the plinth's mates: below)
  assert.deepStrictEqual(top.holes, [...cam(top, true), ...conf(top)]);
  // the side by the bearing wall and the front side lap over the back panel's ends alike (to the cabinet's edge), the back panel stands between them
  assert.deepStrictEqual(p.run(() => ['Задняя стенка правой колонны', 'Боковина правой колонны у несущей стены', 'Фасадная боковина правой колонны']
    .map((n) => tt.box([tt.fur('hall').current.parts.find((q) => q.name === n)], 'xz'))), [[xb - T, xb, T, Dc], [rx, xb, 0, T], [rx, xb, Dc, Dc + T]]);
  /* their mates in the side by the bearing wall (from its inner face back) and in the front side (from its inner face out): the back panel's
     cam screws (Ø5 × 13) and dowels (Ø8 × 13), then bottom up the plinth's dowels, the bottom's and the top's, the shelves' */
  const panels = p.run(() => ['Боковина правой колонны у несущей стены', 'Фасадная боковина правой колонны'].map((n) => tt.fur('hall').current.parts.find((q) => q.name === n).holes));
  const h = (k, d, at, s) => ({ k, at, ax: 'z', s, d, depth: 13 }), pq = r.parts.find((q) => /^Цоколь/.test(q.name));
  // the plinth 1 mm in from the sides' front edges (by the opening; furniture/fittings.js: PLINTH_SET), its fittings with it
  const px = rx + 1;
  assert.deepStrictEqual(p.run(() => tt.box([tt.fur('hall').current.parts.find((q) => /^Цоколь/.test(q.name))], 'xz')), [px, px + T, T, Dc]);
  // (on the feet: from FL up)
  const Hb = p.run(() => tt.fur('hall').current.Hb), FL = p.run(() => tt.fur('hall').current.FL), ym = FL + 500 + Math.round((Hb - FL - 1000) / 2),
    sy = [[FL + 500, 1], [ym - 16, 1], [Hb - 500, -1]];   // (the middle pair centred)
  const mates = (z, s) => [
    ...sy.flatMap(([y, i]) => [h('screw', 5, [xb - T / 2, y, z], s), h('dowel', 8, [xb - T / 2, y + i * 32, z], s)]),
    ...[20, 60].map((y) => h('dowel', 8, [px + T / 2, pq.y + y, z], s)),
    ...[bottom, ...shelves, top].flatMap((q) => [[x0, 1], [x1, -1]].flatMap(([x, i]) => q === bottom || q === top
      ? [h('screw', 5, [x, q.y + T / 2, z], s), h('dowel', 8, [x + i * 32, q.y + T / 2, z], s)] : [h('dowel', 8, [x, q.y + T / 2, z], s)]))];
  /* and in the side by the bearing wall, from its outer face, the right reveal's cladding's: it meets the side by its end — 150 from its
     bottom (on the feet) and top a dowel and a cam fitting, the cam (Ø15 × 13) from the opening's wall, 34 from the end, the dowel 32 toward
     the middle, and one in the middle (the pair centred, the dowel up); a dowel (Ø8 × 22) evenly between each */
  const rv = [0, 1, 2, 3, 4].map((i) => FL + 150 + Math.round(i * (Hb - FL - 300) / 4) - (i === 2 ? 16 : 0)), at0 = (y) => [rx + T / 2, y, 0],
    mi = (i) => (i === 4 ? -32 : 32);
  assert.deepStrictEqual(panels, [[...mates(T, -1), ...rv.flatMap((y, i) => (i % 2 ? [h('dowel', 8, at0(y), 1)]
    : [h('screw', 5, at0(y), 1), h('dowel', 8, at0(y + mi(i)), 1)]))], mates(Dc, 1)]);
  /* the glides nailed into the sides' ends (no holes), in the middle of them, 24 from their ends by the opening and by the right wall
     (clear of the plinth's dowels) */
  assert.deepStrictEqual(p.run(() => ['Боковина правой колонны у несущей стены', 'Фасадная боковина правой колонны'].map((n) => tt.fur('hall').current.fits
    .filter((f) => f.id === 'glide' && f.part.name === n).map((f) => f.at))), [8, Dc + 16 - 8].map((z) => [rx + 24, xb - 24].map((x) => [x, FL, z])));
  assert.deepStrictEqual(p.run(() => tt.fur('hall').current.parts.find((q) => q.name === 'Обрамление откоса правое').holes),
    rv.flatMap((y, i) => (i % 2 ? [{ k: 'dowel', at: at0(y), ax: 'z', s: -1, d: 8, depth: 22 }] : [
      { k: 'screw', at: at0(y), ax: 'z', s: -1, d: 8, depth: 30 }, { k: 'cam', at: [rx + T, y, -34], ax: 'x', s: -1, d: 15, depth: 13 },
      { k: 'dowel', at: at0(y + mi(i)), ax: 'z', s: -1, d: 8, depth: 22 }])));
  /* the back panel: into the sides three dowels with cam fittings in each end, 500 from its bottom and top (the dowel
     32 toward the middle) and one between (the pair centred), the cams from the wall's side; the confirmats go through it: Ø8, its whole thickness */
  const side = p.run(() => tt.fur('hall').current.parts.find((q) => q.name === 'Задняя стенка правой колонны').holes);
  assert.deepStrictEqual(side, [
    ...ends.flatMap(([z, s]) => sy.flatMap(([y, i]) => [
      { k: 'screw', at: [xb - T / 2, y, z], ax: 'z', s, d: 8, depth: 30 },
      { k: 'cam', at: [xb, y, z + s * 34], ax: 'x', s: -1, d: 15, depth: 13 },
      { k: 'dowel', at: [xb - T / 2, y + i * 32, z], ax: 'z', s, d: 8, depth: 22 }])),
    ...[bottom, top].flatMap((q) => [T + 100, Dc - 100].map((z) =>
      ({ k: 'confirmat', at: [xb - T, q.y + T / 2, z], ax: 'x', s: 1, d: 8, depth: T, through: true })))]);
  assert.deepStrictEqual(r.meshes, [22, 2 * r.N + 24, 2 * r.N + 16, 7, 16, ...Array(r.N).fill(4), 14]);
  // the plinth (80 high, on the feet): two dowels in each end, 20 from its top and bottom; a low one (50) — a quarter of its height in, whole mm
  const plinth = () => p.run(() => tt.fur('hall').current.parts.find((q) => /^Цоколь/.test(q.name)).holes.map((h) => [h.k, h.at[1], h.at[2], h.s, h.depth]));
  assert.deepStrictEqual(plinth().slice(0, 4), [['dowel', FL + 20, T, 1, 22], ['dowel', FL + 60, T, 1, 22], ['dowel', FL + 20, Dc, -1, 22], ['dowel', FL + 60, Dc, -1, 22]]);
  // its top into the bottom: a dowel and a cam fitting, the pair in the middle of its length, the cam behind it (from inside the column)
  const zc = (T + Dc) / 2, pTop = p.run(() => tt.fur('hall').current.parts.find((q) => /^Цоколь/.test(q.name)).holes.slice(4));
  assert.deepStrictEqual(pTop, [
    { k: 'screw', at: [px + T / 2, FL + 80, zc - 16], ax: 'y', s: -1, d: 8, depth: 30 },
    { k: 'cam', at: [px + T, FL + 46, zc - 16], ax: 'x', s: -1, d: 15, depth: 13 },
    { k: 'dowel', at: [px + T / 2, FL + 80, zc + 16], ax: 'y', s: -1, d: 8, depth: 22 }]);
  const under = p.run(() => tt.fur('hall').current.parts.find((q) => q.name === 'Дно правой колонны').holes.slice(-2));
  assert.deepStrictEqual(under.map((h) => [h.k, h.d, h.depth, h.at, h.ax, h.s]),
    [['screw', 5, 13, [px + T / 2, FL + 80, zc - 16], 'y', 1], ['dowel', 8, 13, [px + T / 2, FL + 80, zc + 16], 'y', 1]], 'its mates in the bottom, from below');
  const pls = p.document.querySelector('[data-panel="hall"]').querySelector('[data-p="Pl"]'); pls.value = '50'; pls.dispatch('input');
  assert.deepStrictEqual(plinth().slice(0, 4).map((h) => h[1]), [13, 37, 13, 37].map((y) => FL + y));
});

check('прихожая: «Секций за дверцей» — ползунок 0…N+1, из плиты каркаса (T, её отделка), утапливает закрытые полки и крышку на T + 2, не перекрывает дно над цоколем, вкладные петли слева', () => {
  const storage = new Map();
  const open = () => { const p = runPage(PAGES.app, { storage, parentWin: { appView: 'hall' } }); p.tick(); return p; };
  let p = open();
  const hq = (s) => p.document.querySelector('[data-panel="hall"]').querySelector(s);
  const set = (k, v) => { const e = hq(`[data-p="${k}"]`); e.value = String(v); e.dispatch('input'); };
  assert.deepStrictEqual([hq('#h-Nd').getAttribute('min'), hq('#h-Nd').getAttribute('max'), String(hq('[data-p-out="Nd"]').textContent)], ['0', '6', '0'], 'starts at 0, max N+1=6');
  assert.strictEqual(p.run(() => tt.fur('hall').current.parts.some((q) => q.name === 'Дверца правой колонны')), false);
  const read = () => p.run(() => {
    const f = tt.fur('hall'), { P, current: c } = f, rx = P.W - P.Rw, xb = P.W - P.Gw, Dc = c.Dc, Hb = c.Hb, T = 16, TF = P.TF || 16;
    const shelves = c.parts.filter((q) => q.name === 'Полка правой колонны').sort((a, b) => a.y0 - b.y0);
    const bot = c.parts.find((q) => q.name === 'Дно правой колонны'), lid = c.parts.find((q) => q.name === 'Крышка правой колонны');
    const door = c.parts.find((q) => q.name === 'Дверца правой колонны');
    const hinges = door ? c.fits.filter((e) => e.id === 'hinge' && e.part === door).map((e) => [e.type, e.into.name, e.at[0], e.at[2]]) : [];
    return { rx, xb, Dc, Hb, T, TF, N: P.N, Nd: P.Nd,
      bot: [bot.x0, bot.x1, bot.y0, bot.y1],
      shelves: shelves.map((s) => [s.x0, s.x1, s.y0, s.y1, s.z0, s.z1, s.band]),
      lid: [lid.x0, lid.x1, lid.y0, lid.y1, lid.z0, lid.z1, lid.band],
      door: door && [door.x0, door.x1, door.y0, door.y1, door.z0, door.z1, door.u, door.pivot, door.band],
      // its board: the carcass's (its face's material — a shelf's), in the fronts' holder («Без фасадов» takes it off)
      board: door && (() => { const m = (q) => tt.meshes(f.model, (o) => o === q)[0], dm = m(door);
        return [door.mat, dm.material[0] === m(shelves[0]).material[2], dm.parent.userData.front === true]; })(),
      hinges, nDoors: f.doors.length, faults: [...tt.joints('hall'), ...tt.shapes('hall')], asm: tt.assembly('hall') };
  });
  // Nd = 2: top 2 shelves and top lid recessed by 18 mm (16 + 2), inset door overlays them with 2 mm gap, hinged on the left (sideB)
  set('Nd', 2);
  let r = read();
  assert.deepStrictEqual(r.shelves.slice(0, -2).map((s) => s[0]), Array(r.N - 2).fill(r.rx), 'lower shelves unchanged');
  r.shelves.slice(-2).forEach((s, i) => {
    assert.deepStrictEqual(s.slice(0, 6), [r.rx + 18, r.xb - r.T, s[2], s[2] + r.T, r.T, r.Dc], `top shelf ${i + 1} 18 mm shorter`);
    assert.deepStrictEqual(s[6], ['x0'], `top shelf ${i + 1} front edge banded`);
  });
  assert.deepStrictEqual(r.lid.slice(0, 6), [r.rx + 18, r.xb - r.T, r.Hb - r.T, r.Hb, r.T, r.Dc], 'top lid recessed by 18 mm too');
  assert.deepStrictEqual(r.lid[6], ['x0'], 'recessed top lid front edge banded');
  const botShelf = r.shelves[r.N - 2];
  assert.deepStrictEqual(r.door.slice(0, 7), [r.rx, r.rx + 16, botShelf[2], r.Hb - 2, r.T + 2, r.Dc - 2, 'right'], 'door overlays top 2 shelves and lid, 2 mm under mezzanine');
  assert.strictEqual(botShelf[0] - r.door[1], 2, '2 mm gap between door back and recessed shelves');
  assert.strictEqual(r.lid[0] - r.door[1], 2, '2 mm gap between door back and recessed top lid');
  assert.deepStrictEqual(r.door[7], { x: r.rx, z: r.T + 2, s: -1 }, 'pivots on the left, opens outward');
  assert.deepStrictEqual(r.door[8], ['y0', 'y1', 'z0', 'z1'], 'door banded all round');
  assert.deepStrictEqual(r.hinges, Array(2).fill(['inset', 'Боковина правой колонны у несущей стены', r.rx + 8, r.T + 2]), 'two inset hinges on left side');
  assert.strictEqual(r.nDoors, 4, 'three mezzanine doors + right column door');
  assert.deepStrictEqual(r.board, ['carcass', true, true], 'door of the carcass board, its finish, off with the fronts');
  assert.deepStrictEqual([r.faults, r.asm], [[], []], 'Nd=2 clean');
  // Nd = N + 1 (all 6 sections closed): all 5 shelves + lid recessed, bottom over plinth stays flush and is NOT overlaid (door starts 2 mm above it)
  set('Nd', 6);
  r = read();
  assert.strictEqual(r.bot[0], r.rx, 'bottom over plinth not recessed');
  assert.deepStrictEqual(r.shelves.map((s) => s[0]), Array(5).fill(r.rx + 18), 'all 5 shelves recessed');
  assert.strictEqual(r.lid[0], r.rx + 18, 'top lid recessed');
  assert.deepStrictEqual(r.door.slice(0, 6), [r.rx, r.rx + 16, r.bot[3] + 2, r.Hb - 2, r.T + 2, r.Dc - 2], 'all sections: door 2 mm above bottom, not overlaying it');
  assert.strictEqual(r.hinges.length, 4, 'full-height door: 4 inset hinges');
  assert.deepStrictEqual([r.faults, r.asm], [[], []], 'all sections clean');
  // 18 mm fronts: the door is still the carcass's 16, the recess still 18
  hq('[data-thick="18"][data-for="TF"]').click();
  r = read();
  assert.strictEqual(r.bot[0], r.rx, 'TF 18: bottom still flush');
  assert.deepStrictEqual([r.door[1] - r.door[0], r.board[0]], [16, 'carcass'], 'TF 18: door still 16, of the carcass board');
  assert.deepStrictEqual([...r.shelves.map((s) => s[0]), r.lid[0]], Array(6).fill(r.rx + 18), 'TF 18: all shelves and lid still 18 mm shorter');
  assert.strictEqual(r.lid[0] - r.door[1], 2, 'TF 18: gap still 2 mm');
  assert.deepStrictEqual([r.faults, r.asm], [[], []], 'TF 18 clean');
  hq('[data-thick="16"][data-for="TF"]').click();
  // slider max follows N + 1, value clamps when N decreases or goes past bounds
  set('N', 3);
  assert.deepStrictEqual([hq('#h-Nd').getAttribute('max'), p.run(() => tt.fur('hall').P.Nd)], ['4', 4], 'N=3: max 4, Nd clamped from 6 to 4');
  set('Nd', 10); assert.strictEqual(p.run(() => tt.fur('hall').P.Nd), 4);
  set('Nd', -2); assert.strictEqual(p.run(() => tt.fur('hall').P.Nd), 0);
  // every shelf count 1..6 and every Nd 0..N+1: joints, shapes and assembly clean
  for (let n = 1; n <= 6; n++) {
    set('N', n);
    assert.strictEqual(hq('#h-Nd').getAttribute('max'), String(n + 1));
    for (let nd = 0; nd <= n + 1; nd++) {
      set('Nd', nd);
      const s = read();
      assert.deepStrictEqual([s.faults, s.asm], [[], []], `N=${n} Nd=${nd}`);
    }
  }
  // Pl 50/120 and D 300 with all sections closed
  [['Pl', 50], ['Pl', 120], ['D', 300]].forEach(([k, v]) => {
    set(k, v); const s = read(); assert.deepStrictEqual([s.faults, s.asm], [[], []], `all Nd ${k}=${v}`);
  });
  // remembered via «Запомнить текущие», reset via «Вернуть исходные»
  set('N', 5); set('Nd', 3); hq('#h-saveDef').click();
  p = open();
  assert.deepStrictEqual([p.run(() => tt.fur('hall').P.Nd), String(hq('[data-p-out="Nd"]').textContent)], [3, '3'], 'saved across reload');
  hq('#h-resetDef').click();
  assert.deepStrictEqual([p.run(() => tt.fur('hall').P.Nd), String(hq('[data-p-out="Nd"]').textContent)], [0, '0'], 'reset to 0');
}, { alone: true });
