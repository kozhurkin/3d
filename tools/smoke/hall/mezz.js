// крепёж антресоли и обрамления откоса (src/js/rooms/hall.js)
const { round, runPage, PAGES, check, twoBoxes, assert } = require('../harness');

check('прихожая: антресоль — дно, крышка и полки на конфирматах (правая к перегородке — на шкантах), рёбра на конфирматах и шкантах, перегородка на стяжках и конфирматах', () => {
  /* the bottom and the top two confirmats in each end, 100 from the edges, the shelves 50 (one box: the right one 100 at both ends, on dowels into the partition); the rails
     one in each end, in the middle, and dowels into the bottom or the top (one box: three, where the two boxes' are); the partition on
     dowels with cams into the bottom, on confirmats into the top and the rails */
  const p = runPage(PAGES.app, { parentWin: { appView: 'hall' } }); p.tick();
  twoBoxes(p);
  // each board between the sides: its holes, the boards its ends meet (by x) and, a rail's, the bottom or the top it is on
  const boards = () => p.run(() => {
    const f = tt.fur('hall'), mz = f.current.parts.filter((q) => /антресоли/.test(q.name) && q.mat === 'carcass');
    const meet = (q, s) => (s.x1 === q.x0 || s.x0 === q.x1) && s.y0 < q.y1 && q.y0 < s.y1 && s.z0 < q.z1 && q.z0 < s.z1;
    return { H: f.P.H, Hb: f.current.Hb, bs: mz.filter((q) => /^(Ребро жёсткости|Дно|Крышка|Полка) антресоли/.test(q.name)).map((q) => {
      const on = mz.find((s) => /^(Дно|Крышка)/.test(s.name) && (s.y1 === q.y0 || s.y0 === q.y1) && s.x0 <= q.x0 && s.x1 >= q.x1);
      return { name: q.name, q: [q.x0, q.x1, q.y0, q.y1, q.z0, q.z1], h: q.holes, on: on && on.holes,
        ends: mz.filter((s) => /^(Бок|Перегородка) антресоли/.test(s.name) && meet(q, s)).sort((a, b) => a.x0 - b.x0).map((s) => ({ name: s.name, h: s.holes })) };
    }) };
  });
  const c = (at, s) => ({ k: 'confirmat', at, ax: 'x', s, d: 5, depth: 37 }), cm = (at, s) => ({ k: 'confirmat', at, ax: 'x', s, d: 8, depth: 16, through: true });
  const dw = (at, s, depth) => ({ k: 'dowel', at, ax: 'y', s, d: 8, depth }), same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  // → the rails' dowels (x); where they are: xsOf(x0, x1) of the rail's box, the rule of the two boxes if none
  const look = ({ H, Hb, bs }, xsOf) => bs.map(({ name, q: [x0, x1, y0, y1, , z1], h, on, ends }) => {
    const kind = name.split(' ')[0], my = (y0 + y1) / 2;
    assert.ok(Number.isInteger(y0), name);
    /* its confirmats: a rail's one in each end, in its middle; the others' two from the front and the back: the bottom's and the
       top's 100, a shelf's 50; the one box's right shelf 100 at both ends: into the partition (the left one's confirmats there) on dowels,
       into the right side on confirmats (the side is let down onto its cams, it could not close over dowels) */
    const right = /правая секция/.test(name), dow = (j) => right && !j, e = () => (kind !== 'Полка' || right ? 100 : 50);
    const pts = (j) => (kind === 'Ребро' ? [[my, 8]] : [e(j), z1 - e(j)].map((z) => [my, z]));
    const at = (j) => pts(j).map(([y, z]) => [j ? x1 : x0, y, z]);
    const fx = (a, s, j) => (dow(j) ? { k: 'dowel', at: a, ax: 'x', s, d: 8, depth: 22 } : c(a, s));
    const mx = (a, s, j) => (dow(j) ? { k: 'dowel', at: a, ax: 'x', s, d: 8, depth: 13 } : cm(a, s));
    assert.deepStrictEqual(h.filter((o) => o.ax === 'x' && !o.through), [...at(0).map((a) => fx(a, 1, 0)), ...at(1).map((a) => fx(a, -1, 1))], name);
    // their mates in the boards the ends meet, from the inside (a confirmat's right through)
    assert.strictEqual(ends.length, 2, name);
    ends.forEach((e, j) => at(j).forEach((a) => assert.ok(e.h.some((m) => same(m, mx(a, j ? 1 : -1, j))), `${name} → ${e.name}: [${a}]`)));
    if (kind !== 'Ребро') return null;
    /* a rail: 80 high at the back, on the bottom or under the top; dowels into it from there, their mates in it: two 200 from the ends
       of a rail 600 or longer, one in the middle of a shorter one (the one box's: where the two boxes' are). The lower rail's with cam
       fittings: the screw there, the cam in its back face (to the wall) 34 up, the dowel 32 toward its middle */
    const low = y0 === Hb + 16, y = low ? y0 : y1, s = low ? 1 : -1;
    assert.deepStrictEqual([y1 - y0, low || y1 === H - 16], [80, true]);
    const xs = xsOf ? xsOf() : x1 - x0 >= 600 ? [x0 + 200, x1 - 200] : [Math.round((x0 + x1) / 2)];
    const xd = (x) => (low ? x + (x < (x0 + x1) / 2 ? 32 : -32) : x);
    assert.deepStrictEqual(h.filter((o) => o.k === 'dowel'), xs.map((x) => dw([xd(x), y, 8], s, 22)), name);
    xs.forEach((x) => assert.ok(on.some((m) => same(m, dw([xd(x), y, 8], -s, 13))), `${name}: the dowel's mate at ${x}`));
    if (low) {
      assert.deepStrictEqual(h.filter((o) => o.k === 'screw' || o.k === 'cam'), xs.flatMap((x) => [{ k: 'screw', at: [x, y, 8], ax: 'y', s: 1, d: 8, depth: 30 },
        { k: 'cam', at: [x, y + 34, 0], ax: 'z', s: 1, d: 15, depth: 13 }]), name);
      xs.forEach((x) => assert.ok(on.some((m) => same(m, { k: 'screw', at: [x, y, 8], ax: 'y', s: -1, d: 5, depth: 13 })), `${name}: the screw's mate at ${x}`));
    } else assert.deepStrictEqual(h.filter((o) => o.k === 'screw' || o.k === 'cam'), [], name);
    return xs;
  }).filter((xs) => xs != null);
  const kinds = (r) => ['Ребро', 'Дно', 'Крышка', 'Полка'].map((k) => r.bs.filter((b) => b.name.startsWith(k)).length);
  let r = boards(); assert.deepStrictEqual(kinds(r), [4, 2, 2, 2]);
  const two = look(r);
  assert.deepStrictEqual(two.map((xs) => xs.length), [2, 2, 1, 1], 'the central box\'s rails long, the right one\'s short');
  const one = p.document.querySelector('[data-panel="hall"]').querySelector('#h-tMezzOne'); one.checked = true; one.dispatch('change');
  r = boards(); assert.deepStrictEqual(kinds(r), [2, 1, 1, 2], 'one box');
  // (its bottom under the sides, not between them: below)
  const under = r.bs.find((b) => b.name.startsWith('Дно')); r.bs = r.bs.filter((b) => b !== under);
  assert.deepStrictEqual(look(r, () => [...two[0], ...two[2]]).map((xs) => xs.length), [3, 3], 'three dowels, where the two boxes\' are');
  /* one box: the bottom under it all (56…1196), no holes in its ends; each side stands on it, into it on two dowels with cam fittings
     100 from its front and back (the screw down its end, the cam in its outer face 34 up — the void behind the false panel, the wall —
     the dowel 32 toward the middle) */
  assert.deepStrictEqual([under.q.slice(0, 4), under.h.filter((o) => o.ax === 'x')], [[56, 1196, 1998, 2014], []]);
  const sides = p.run(() => tt.fur('hall').current.parts.filter((q) => q.name === 'Бок антресоли — единый корпус').map((q) =>
    q.holes.filter((o) => o.at[1] >= 2014 && o.at[1] <= 2048 && /screw|cam|dowel/.test(o.k)).map((o) => [o.k, ...o.at, o.ax + o.s])));
  const pr = (x, f, cx) => [100, 282].flatMap((z, i) => [['screw', x, 2014, z, 'y1'], ['cam', cx, 2048, z, f], ['dowel', x, 2014, z + (i ? -32 : 32), 'y1']]);
  assert.deepStrictEqual(sides, [pr(80, 'x1', 72), pr(1188, 'x-1', 1196)]);
  /* over the left column's side (56…72) the bottom on two confirmats down into its top end: in the middle of the bottom's depth (191) and
     60 from its front (322: its head, Ø10, 5 off the strip over it, from 332) — clear of the top rib's dowels there (116, 284); through the bottom Ø8 */
  const ledge = p.run(() => { const ps = tt.fur('hall').current.parts, f = (n) => ps.find((q) => q.name.startsWith(n));
    const at = (q, k) => q.holes.filter((h) => h.k === k && h.ax === 'y' && h.at[0] === 64);
    return [at(f('Боковина левой колонны'), 'confirmat').map((h) => [...h.at, h.d, h.depth, h.s]), at(f('Дно антресоли'), 'confirmat').map((h) => [...h.at, h.d, h.through, h.s])]; });
  assert.deepStrictEqual(ledge, [[191, 322].map((z) => [64, 1998, z, 5, 37, -1]), [191, 322].map((z) => [64, 1998, z, 8, true, 1])]);
  assert.deepStrictEqual(p.run(() => tt.joints('hall')), []);
  /* the partition, 100 from its front and back: into the bottom on a dowel and a cam fitting (the screw up its end, the cam in its
     right face 34 up — the smaller section —, the dowel 32 toward the middle, as the sides'; their mates in the bottom); the top's confirmats down into it (right through the
     top); each rail's through it into the partition's back end, in the rail's middle */
  const pt = p.run(() => { const ps = tt.fur('hall').current.parts, f = (re) => ps.find((q) => re.test(q.name));
    const q = f(/^Перегородка антресоли/), b = f(/^Дно антресоли/), t = f(/^Крышка антресоли/), on = (o) => o.at[0] === (q.x0 + q.x1) / 2;
    return { q: [q.x0, q.x1, q.y0, q.y1, q.z0, q.z1], h: q.holes.filter((o) => o.ax !== 'x' || o.k === 'cam'), b: b.holes.filter(on), t: t.holes.filter(on),
      rails: ps.filter((r) => /^Ребро жёсткости антресоли/.test(r.name)).map((r) => [(r.y0 + r.y1) / 2, r.holes.filter((o) => o.ax === 'z' && o.k === 'confirmat')]) }; });
  const [px0, px1, py0, py1, pz0, pz1] = pt.q, x = (px0 + px1) / 2, zs = [[pz0 + 100, 1], [pz1 - 100, -1]];
  const hole = (k, at, ax, s, d, depth, through) => Object.assign({ k, at, ax, s, d, depth }, through ? { through } : {});
  assert.deepStrictEqual(pt.h, [...zs.flatMap(([z, m]) => [hole('screw', [x, py0, z], 'y', 1, 8, 30), hole('cam', [px1, py0 + 34, z], 'x', -1, 15, 13),
    hole('dowel', [x, py0, z + 32 * m], 'y', 1, 8, 22)]),
    ...zs.map(([z]) => hole('confirmat', [x, py1, z], 'y', -1, 5, 37)), ...pt.rails.map(([y]) => hole('confirmat', [x, y, pz0], 'z', 1, 5, 37))]);
  assert.deepStrictEqual(pt.b.filter((o) => o.ax === 'y'), zs.flatMap(([z, m]) => [hole('screw', [x, py0, z], 'y', -1, 5, 13), hole('dowel', [x, py0, z + 32 * m], 'y', -1, 8, 13)]));
  assert.deepStrictEqual(pt.t.filter((o) => o.ax === 'y'), zs.map(([z]) => hole('confirmat', [x, py1, z], 'y', 1, 8, 16, true)));
  assert.deepStrictEqual(pt.rails, pt.rails.map(([y]) => [y, [hole('confirmat', [x, y, pz0], 'z', -1, 8, 16, true)]]), 'right through each rail');
});

check('прихожая: верхнее обрамление откоса — в заднюю кромку дна антресоли на шкантах со стяжками, снизу крепежа не видно', () => {
  /* the cladding (56…944: 2 off the reveals) by its end into the bottom's back edge: a dowel and a cam fitting 150 from its ends (the screw Ø8 × 30 in its end,
     the cam Ø15 × 13 in its top face 34 in — against the lintel —, the dowel 32 toward the middle), a dowel in the middle; their mates
     in the bottom (Ø5 / Ø8 × 13); nothing in its underside */
  const p = runPage(PAGES.app, { parentWin: { appView: 'hall' } }); p.tick();
  twoBoxes(p);
  const got = () => p.run(() => { const ps = tt.fur('hall').current.parts, c = ps.find((q) => q.name === 'Обрамление откоса верхнее');
    const b = ps.find((q) => q.name.startsWith('Дно антресоли'));
    return [c.holes.map((h) => [h.k, ...h.at, h.ax + h.s]), b.holes.filter((h) => h.ax === 'z').map((h) => [h.k, ...h.at, h.d, h.depth]), tt.joints('hall')]; });
  const want = (xs) => {
    const pair = (x, m) => [['screw', x, 2006, 0, 'z-1'], ['cam', x, 2014, -34, 'y-1'], ['dowel', x + m * 32, 2006, 0, 'z-1']];
    return [[...pair(xs[0], 1), ['dowel', xs[1], 2006, 0, 'z-1'], ...pair(xs[2], -1)],
      [['screw', xs[0], 2006, 0, 5, 13], ['dowel', xs[0] + 32, 2006, 0, 8, 13], ['dowel', xs[1], 2006, 0, 8, 13],
        ['screw', xs[2], 2006, 0, 5, 13], ['dowel', xs[2] - 32, 2006, 0, 8, 13]], []];
  };
  assert.deepStrictEqual(got(), want([206, 500, 794]), 'two boxes: into the bigger one\'s bottom');
  const one = p.document.querySelector('#h-tMezzOne'); one.checked = true; one.dispatch('change');
  assert.deepStrictEqual(got(), want([206, 500, 794]), 'one box');
  /* the narrowest opening (600): the box's lower rail has one fitting, in its middle (354, the screw's mate in the bottom), so the
     cladding's middle dowel (354 too: 206…502) moves along off it, 3 mm clear: 364 */
  p.run(() => { setModel({ eD0: 54, eD1: 654 }); }); p.tick();
  assert.deepStrictEqual(got(), want([206, 364, 502]), 'one box, opening 600');
  one.checked = false; one.dispatch('change');
  assert.deepStrictEqual(got(), want([206, 364, 502]), 'two boxes, opening 600');
});

check('прихожая: два корпуса антресоли стянуты двумя межсекционными стяжками сквозь соседние бока — над полкой, в 100 от их краёв', () => {
  /* the big box's right side (912…928) and the small one's left side (928…944): two bolts through both at the joint (928), over the shelf
     in the middle of its compartment — between the shelf's top (2302) and the top's underside (2574): 2438 —, 100 from the sides' back and
     front (100, 282: the carcass 382 deep, 2 shallower than the columns'); none in one box (its partition) */
  const p = runPage(PAGES.app, { parentWin: { appView: 'hall' } }); p.tick();
  twoBoxes(p);
  const hq = (s) => p.document.querySelector('[data-panel="hall"]').querySelector(s);
  // (the big box's left side, 72…88, has the false panel strip's bolts: not these)
  const bolts = () => p.run(() => tt.fur('hall').current.parts.filter((q) => q.name.startsWith('Бок антресоли') && q.x0 > 88 && q.holes.some((h) => h.k === 'connector'))
    .map((q) => [q.name, q.x0, q.x1, q.holes.filter((h) => h.k === 'connector').map((h) => [...h.at, h.ax + h.s, h.d, h.depth])]));
  const want = (zs) => [['Бок антресоли — центральный корпус', 912, 928, zs.map((z) => [928, 2438, z, 'x-1', 5, 16])],
    ['Бок антресоли — правый корпус', 928, 944, zs.map((z) => [928, 2438, z, 'x1', 5, 16])]];
  assert.deepStrictEqual(bolts(), want([100, 282]));
  assert.deepStrictEqual(p.run(() => tt.joints('hall')), []);
  // a shallower cabinet: 100 from its sides' edges still (D 300: the carcass 282 deep)
  const d = hq('[data-p="D"]'); d.value = '300'; d.dispatch('input');
  assert.deepStrictEqual(bolts(), want([100, 182]));
  assert.deepStrictEqual(p.run(() => tt.joints('hall')), []);
  const one = hq('#h-tMezzOne'); one.checked = true; one.dispatch('change');
  assert.deepStrictEqual(bolts(), []);
});
