// форма крепежа и тела в сцене (src/js/furniture/shapes.js: fittingShape)
const { round, runPage, PAGES, check, assert } = require('../harness');

check('прихожая: крепёж формой (fittingShape) — из своих отверстий: шкант через стык, петля с изгибом по заходу двери; tt.shapes ловит лишнее', () => {
  const p = runPage(PAGES.app, { parentWin: { appView: 'hall' } }); p.tick();
  // each kind its bodies (k), in order; every fitting of the list has them
  const kinds = p.run(() => { const { fits } = tt.fur('hall').current, o = {};
    fits.forEach((f) => { o[f.id] = o[f.id] || new Set(); o[f.id].add(fittingShape(f, fits).map((b) => b.k).join(' ')); });
    return Object.fromEntries(Object.entries(o).map(([k, v]) => [k, [...v]])); });
  assert.deepStrictEqual(kinds, { cam: ['case socket wall thread collar rod sleeve head headSocket'], dowel: ['dowel'], confirmat: ['head socket neck thread'],
    hinge: ['cup screw screw flange boss wings screw screw rail arm'], connector: ['sleeve knurl head socket screw screwHead socket'], glide: ['puck nail'] });
  /* a dowel: Ø8 × 30 from 1 short of its mate's bottom, toward the end (across the gap at the false panel too); 16 flat faces, its ends
     chamfered 1 at 45° (Ø6 at the ends) */
  assert.deepStrictEqual(p.run(() => { const { fits } = tt.fur('hall').current;
    return [...new Set(fits.filter((f) => f.id === 'dowel').map((f) => { const [b] = fittingShape(f, fits), m = f.mates[0];
      return JSON.stringify([b.at, b.ax, b.s, b.len, b.d, b.n, b.flat, b.prof])
        === JSON.stringify([holeGo(m.at, [m.ax, m.s], m.depth - 1), m.ax, -m.s, 30, 8, 16, true, [[0, 6], [1, 8], [29, 8], [30, 6]]]); }))]; }), [true]);
  // its faces flat: each side's normals across it one way (none along it but at the chamfers)
  assert.deepStrictEqual(p.run(() => { const { fits } = tt.fur('hall').current, f = fits.find((x) => x.id === 'dowel'), { N } = bodyTris(fittingShape(f, fits)[0]);
    const ns = new Set();for (let i = 0; i < N.length; i += 3) ns.add([N[i], N[i + 1], N[i + 2]].map((v) => v.toFixed(3)).join());
    return ns.size; }), 2 + 16 * 3);
  /* the left door's lower hinge (the door laps 14 over the side, whose face is at 88: the cup's middle 8.5 off it). With the door: the cup at its
     hole (22.5 off the door's edge, Ø35 × 11.5), the flange on the door's inner face (384), 4 toward the edge, 8 in; the boss on it, 10 behind
     the face, from the cup across to the arm's line (16 off the side). On the side: the wings about the screws (37 behind the door: 347),
     3 off the face; the rail 16…58 behind the door, 6 off; the arm on it, 10…56 behind, 6…16 off */
  assert.deepStrictEqual(p.run(() => { const { fits } = tt.fur('hall').current, f = fits.find((f) => f.id === 'hinge');
    const bs = fittingShape(f, fits).filter((b) => b.k !== 'screw').map((b) => [b.k, b.on, b.box || [...b.at, b.ax + b.s, b.len, b.d]]);
    return [bs.filter((b) => b[1] === 'part').map(([k, , x]) => [k, x]), bs.filter((b) => b[1] === 'into').map(([k, , x]) => [k, x])]; }),
  [[['cup', [96.5, 2100, 384, 'z1', 11.5, 35]], ['flange', [[92.5, 104.5], [2073, 2127], [382.5, 384]]], ['boss', [[92.5, 104], [2092, 2108], [374, 382.5]]]],
    [['wings', [[88, 91], [2080, 2120], [341, 353]]], ['rail', [[88, 94], [2093, 2107], [326, 368]]], ['arm', [[94, 104], [2092, 2108], [328, 374]]]]]);
  /* its screws, all Ø3 × 5: the cup's two in the door 28 off its edge (5.5 farther from the side than the cup's middle), 24 below and above
     it, the plate's two in the side — each to 0.5 short of its hole's bottom (Ø3 × 3), 2.5 out of the face (over the flange, within the wings) */
  assert.deepStrictEqual(p.run(() => { const { fits } = tt.fur('hall').current, f = fits.find((f) => f.id === 'hinge');
    return fittingShape(f, fits).filter((b) => b.k === 'screw').map((b) => [b.on, ...b.at, b.ax + b.s, b.len, b.d]); }),
  [['part', 102, 2076, 381.5, 'z1', 5, 3], ['part', 102, 2124, 381.5, 'z1', 5, 3], ['into', 90.5, 2084, 347, 'x-1', 5, 3], ['into', 90.5, 2116, 347, 'x-1', 5, 3]]);
  /* the hinge's type by its cup (its middle off the side's face: 8.5, 6.5 — overlay, 6.5 off; 16.5 — half-overlay) and its crank: the boss
     from the cup out to the arm's line — an overlay door's (14, 16 over the side) little, a half-overlay one's (6, on the partition) more */
  assert.deepStrictEqual(p.run(() => { const { fits } = tt.fur('hall').current;
    return [...new Set(fits.filter((f) => f.id === 'hinge').map((f) => { const o = f.mates[0], i = 'xyz'.indexOf(o.ax), F = o.at[i], g = { n: [o.ax, o.s] };
      return f.type + ' ' + fittingShape(f, fits).find((b) => b.k === 'boss').box[i].map((x) => (x - F) * -g.n[1]).sort((a, b) => a - b).join('…'); }))].sort(); }),
  ['half 6…20.5', 'overlay 2.5…16', 'overlay 4.5…16']);
  /* a confirmat (through a board 16 thick): its head Ø10 × 1 sunk in the face, a hexagonal socket on it (4 across the flats: dark, flush
     with it — the board would cover a hollow), under it in the through hole (Ø8) a flare from that down to the neck, 1.5 long; its neck Ø7 on through the board (to the end the taper to the
     thread's core, 3 long); its thread 34 long, its core Ø4.5 (in the end's hole: Ø5), a fin Ø7 every 3 (11), its end chamfered */
  assert.deepStrictEqual(p.run(() => { const { fits } = tt.fur('hall').current, f = fits.find((f) => f.id === 'confirmat' && f.mates.length);
    const [h, k, n, t] = fittingShape(f, fits);
    return [[h.d, h.len, h.prof, h.socket], [k.k, k.mat, k.n, +(k.d * Math.cos(Math.PI / 6)).toFixed(6), k.len, k.at.join() === h.at.join()],
      [n.d, n.len, n.prof], [t.d, t.len, t.cut, t.prof.filter(([, d]) => d === 7).map(([x]) => x), t.prof.slice(-2)]]; }),
  [[10, 2.5, [[0, 10], [1, 10], [1, 8], [2.5, 7]], 4], ['socket', 'fitDark', 6, 4, 1, true], [7, 13.5, [[0, 7], [10.5, 7], [13.5, 4.5]]],
    [7, 34, 4.5, [1.5, 4.5, 7.5, 10.5, 13.5, 16.5, 19.5, 22.5, 25.5, 28.5, 31.5], [[33, 4.5], [34, 2.5]]]]);
  /* drawn: the head's face a ring in to the hexagon (its flats 2 off the axis, its corners 2/cos 30°), nothing of it deeper; the socket's
     corners on the ring's */
  assert.deepStrictEqual(p.run(() => { const { fits } = tt.fur('hall').current, f = fits.find((f) => f.id === 'confirmat' && f.mates.length);
    const [h, k] = fittingShape(f, fits), i = 'xyz'.indexOf(h.ax), pts = (b) => { const { P } = bodyTris({ ...b, at: [0, 0, 0] }), r = [];
      for (let q = 0; q < P.length; q += 3) { const p = [P[q], P[q + 1], P[q + 2]]; r.push([p[i] * b.s, Math.hypot(...p.filter((_, j) => j !== i)), p.map((v) => v.toFixed(4)).join()]); } return r; };
    const ring = pts(h).filter(([, o]) => o > 1e-6 && o < 2.4), cs = (ps) => new Set(ps.filter(([a, o]) => a < 1e-6 && o > 2.3).map(([, , x]) => x));
    return [Math.min(...ring.map((x) => x[1])), +Math.max(...ring.map((x) => x[1])).toFixed(3), [...new Set(ring.map((x) => +x[0].toFixed(3)))],
      [...cs(pts(k))].every((x) => cs(ring).has(x)) && cs(pts(k)).size === 6]; }), [2, 2.309, [0], true]);
  /* a connector: on each head (the sleeve's on its far end, the screw's on its first: both outward) a cross for a Phillips screwdriver, 5
     across its tips, its arms 1.2 wide, 1 deep — dark, flush with the head's face, with the head's board; drawn: the head's face a ring in
     to the cross (its inner corners 0.6√2 off the axis, its tips' √(2.5² + 0.6²)), the cross's corners on the ring's, its sides out (0.6
     off the axis at least, as its normals go) */
  assert.deepStrictEqual(p.run(() => { const { fits } = tt.fur('hall').current, f = fits.find((f) => f.id === 'connector' && f.mates.length);
    const bs = fittingShape(f, fits), i = 'xyz'.indexOf(bs[0].ax), end = (b, t) => b.at[i] + b.s * t;
    const pts = (b, far) => { const { P, N } = bodyTris({ ...b, at: [0, 0, 0] }), h = far ? b.len : 0, r = [];
      for (let q = 0; q < P.length; q += 3) { const p = [P[q], P[q + 1], P[q + 2]], n = [N[q], N[q + 1], N[q + 2]];
        r.push({ a: p[i] * b.s - h, o: Math.hypot(...p.filter((_, j) => j !== i)), x: p.filter((_, j) => j !== i).map((v) => v.toFixed(4)).join(), n }); }
      return r; };
    return [['head', true], ['screwHead', false]].map(([k, far]) => { const h = bs.find((b) => b.k === k), x = bs[bs.indexOf(h) + 1];
      const ring = pts(h, far).filter((p) => Math.abs(p.a) < 1e-6 && p.o < 4.9), cs = (ps) => new Set(ps.map((p) => p.x));
      const flush = +Math.abs(end(h, far ? h.len : 0) - end(x, far ? x.len : 0)).toFixed(6);
      const side = pts(x).filter((p) => Math.abs(p.n[i]) < 1e-6).every((p) => { const u = p.x.split(',').map(Number);
        const m = p.n.filter((_, j) => j !== i); return Math.abs(u[0] * m[0] + u[1] * m[1]) > .59; });
      return [x.k, x.mat, x.on === h.on, x.arm, x.d, x.len, flush, +Math.min(...ring.map((p) => p.o)).toFixed(4), +Math.max(...ring.map((p) => p.o)).toFixed(4),
        [...cs(pts(x, far).filter((p) => Math.abs(p.a) < 1e-6 && p.o > 1e-6))].every((c) => cs(ring).has(c)), side]; }); }),
  [['socket', 'fitDark', true, 1.2, 5, 1, 0, 0.8485, 2.571, true, true], ['socket', 'fitDark', true, 1.2, 5, 1, 0, 0.8485, 2.571, true, true]]);
  /* a connector's screw: an M4 (into metal) — Ø4 × 12, its core Ø3.2, a fin out to Ø4 every 0.7, edge to edge (from 0.35: 15 — the last
     wholly short of the chamfer, at 11), its end chamfered; along it the profile never goes back */
  assert.deepStrictEqual(p.run(() => { const { fits } = tt.fur('hall').current, f = fits.find((f) => f.id === 'connector' && f.mates.length);
    const b = fittingShape(f, fits).find((b) => b.k === 'screw');
    return [b.d, b.len, b.n, b.prof[0], b.prof.filter(([, d]) => d === 4).map(([x]) => +x.toFixed(6)), b.prof.slice(-2).map((q) => q.map((v) => +v.toFixed(6))),
      b.prof.every(([x], q, P) => !q || x >= P[q - 1][0])]; }),
  [4, 12, 12, [0, 3.2], [...Array(15)].map((_, i) => +(0.35 + 0.7 * i).toFixed(6)), [[11, 3.2], [12, 1.2]], true]);
  /* a cam fitting's housing: a cap Ø15 × 3 flush with the face, a dark cross on it (8 across, its arms 2 wide, 1 deep; between each two
     arms a straight line from 2.6 along one's side to 2.6 along the other's), with the cam's board — the cap's face a ring in to it (its
     corners on the ring: the arms' tips √(4² + 1²) off the axis, the lines' ends √(2.6² + 1²); none nearer than the lines, 3.6/√2); under it
     a wall (Ø15, its inside Ø12) to 12 deep, open toward the end (where the screw comes from) 7 wide: drawn — none of it in the opening,
     all of it between its inside and outside, its cut's faces parallel to that way */
  assert.deepStrictEqual(p.run(() => { const { fits } = tt.fur('hall').current;
    return [...new Set(fits.filter((f) => f.id === 'cam' && f.mates.length).map((f) => { const bs = fittingShape(f, fits), [sc, cm] = f.holes;
      const [c, x, w] = ['case', 'socket', 'wall'].map((k) => bs.find((b) => b.k === k)), i = 'xyz'.indexOf(cm.ax), o = 'xyz'.indexOf(sc.ax);
      const { P, N } = bodyTris({ ...w, at: [0, 0, 0] }), ps = [];
      for (let q = 0; q < P.length; q += 3) ps.push([[P[q], P[q + 1], P[q + 2]], [N[q], N[q + 1], N[q + 2]]]);
      const r = (p) => Math.hypot(...p.filter((_, j) => j !== i)), open = ps.filter(([p]) => p[o] * -sc.s > 0 && Math.abs(p[3 - i - o]) < 3.5 - 1e-6);
      const ring = bodyTris({ ...c, at: [0, 0, 0] }), rs = new Set();
      for (let q = 0; q < ring.P.length; q += 3) { const p = [ring.P[q], ring.P[q + 1], ring.P[q + 2]]; if (Math.abs(p[i]) < 1e-9) rs.add(+r(p).toFixed(3)); }
      const cut = ps.filter(([, n]) => Math.abs(Math.abs(n[3 - i - o]) - 1) < 1e-9).map(([p]) => +Math.abs(p[3 - i - o]).toFixed(6));
      return JSON.stringify([c.d, c.len, c.on, c.cross, c.at.join() === cm.at.join(), x.mat, x.arm, x.d, x.len, x.on, x.at.join() === cm.at.join(),
        w.d, w.tube, w.len, +(w.at[i] - cm.at[i]).toFixed(6) * cm.s, w.open.join() === [sc.ax, -sc.s, 7].join(), open.length,
        ps.every(([p]) => r(p) > 6 - 1e-6 && r(p) < 7.5 + 1e-6), [...new Set(cut)], x.diag, [4.123, 2.786].every((v) => rs.has(v)), Math.min(...rs)]); }))]; }),
  [JSON.stringify([15, 3, 'part', [8, 2, 2.6], true, 'fitDark', 2, 8, 1, 'part', true, 15, 12, 9, 3, true, 0, true, [3.5], 2.6, true, +(3.6 / Math.SQRT2).toFixed(3)])]);
  /* a cam fitting's screw, all along the end's hole, its way (it goes in as a pin: FIT.stud): its thread in the mate (Ø6, its core 3.5, a fin
     every 2; its tip chamfered, 1 short of the mate's bottom), a collar Ø7.5 × 0.8 at the joint, its rod Ø3.1 in a black plastic sleeve
     Ø7 × 17.6 (6 from the joint), its head Ø6.4 × 3.5 30 in — inside the housing's wall, its end short of the housing's middle; its edges
     rounded (under it 1, toward the rod — its face there Ø4.4 —, on top 1.2 — Ø4), on its top a dark cross (3 across, its arms 0.7 wide,
     0.6 deep), flush with it, with the screw (headSocket: it goes in with it) */
  assert.deepStrictEqual(p.run(() => { const { fits } = tt.fur('hall').current;
    return [...new Set(fits.filter((f) => f.id === 'cam' && f.mates.length).map((f) => { const bs = fittingShape(f, fits), [sc, cm] = f.holes, m = f.mates[0];
      const j = 'xyz'.indexOf(sc.ax), t = (b) => +((b.at[j] - sc.at[j]) * sc.s).toFixed(6), B = (k) => bs.find((b) => b.k === k);
      const scr = ['thread', 'collar', 'rod', 'sleeve', 'head', 'headSocket'].map(B), x = B('headSocket'), h = B('head'), c = (cm.at[j] - sc.at[j]) * sc.s;
      const ins = Math.hypot(t(h) + h.len - c, h.d / 2) <= B('wall').tube / 2 || Math.hypot(t(h) - c, h.d / 2) <= B('wall').tube / 2;
      return JSON.stringify([scr.every((b) => b.ax === sc.ax && b.s === sc.s && b.on === 'into' && b.at.every((v, q) => q === j || v === sc.at[q])),
        scr.map((b) => [b.k, t(b), b.d, +b.len.toFixed(3), b.mat]), -t(B('thread')) === m.depth - 1, B('thread').cut, B('thread').prof[0],
        B('thread').prof.slice(-1)[0], B('thread').prof.filter(([, d]) => d === 6).length, h.prof[0].map((v) => +v.toFixed(6)),
        h.prof.slice(-1)[0].map((v) => +v.toFixed(6)), Math.max(...h.prof.map(([, d]) => d)), h.cross, h.far, +(c - t(h) - h.len).toFixed(6), ins,
        x.arm, +(t(x) + x.len - t(h) - h.len).toFixed(6), x.in]); }))]; }),
  [JSON.stringify([true, [['thread', -12, 6, 12, 'fitSteel'], ['collar', 0, 7.5, 0.8, 'fitSteel'], ['rod', 0.8, 3.1, 29.2, 'fitSteel'],
    ['sleeve', 6, 7, 17.6, 'fitPlastic'], ['head', 30, 6.4, 3.5, 'fitSteel'], ['headSocket', 32.9, 3, 0.6, 'fitDark']], true, 3.5, [0, 1.5], [12, 3.5], 5,
    [0, 4.4], [3.5, 4], 6.4, [3, 0.7], true, 0.5, true, 0.7, 0, true])]);
  /* the feet — glides (a puck on a nail, FITTINGS.glide) — drawn from their shape: a puck and a nail each (both turned to their profiles: their
     triangles, bodyTris) — the puck Ø15 on the floor, 5 high (up to the boards: FL), the nail Ø2 at most from its top 15 up into the board */
  assert.deepStrictEqual(p.run(() => { const m = tt.fur('hall').model, ch = m.children.filter((o) => o.geometry), n = tt.fur('hall').current.feet.length;
    const body = (k) => ch.filter((o) => o.userData.foot === k).map((o) => { const a = o.geometry.attributes.position.array, y = a.filter((_, j) => j % 3 === 1);
      const c = [0, 2].map((j) => { const v = a.filter((_, q) => q % 3 === j); return (Math.min(...v) + Math.max(...v)) / 2; });
      let r = 0; for (let q = 0; q < a.length; q += 3) r = Math.max(r, Math.hypot(a[q] - c[0], a[q + 2] - c[1]));
      return [o.geometry.kind, tt.mm(2 * r), tt.mm(Math.min(...y)), tt.mm(Math.max(...y))].join(); });
    return [n, tt.fur('hall').current.FL, ...['puck', 'nail'].map((k) => [body(k).length / n, [...new Set(body(k))]])]; }),
  [6, 5, [1, ['THREE.BufferGeometry,15,0,5']], [1, ['THREE.BufferGeometry,2,5,20']]]);
  /* the puck: round (no sides), its lower edge rounded in — Ø13.8 on the floor to Ø15 3.5 up (a quarter of a sine), on up so; the nail: rings
     (Ø2, its core 1.7 between, every 1, edge to edge) its lower 8, on the core up to its point, 3 long (Ø0.3 at its tip); driven — no hole */
  assert.deepStrictEqual(p.run(() => { const { fits } = tt.fur('hall').current, f = fits.find((x) => x.id === 'glide'), bs = fittingShape(f, fits);
    const B = (k) => bs.find((b) => b.k === k), r6 = (x) => x.map((v) => +v.toFixed(6));
    return [f.holes.length, B('puck').n, B('puck').prof.map(r6), B('nail').len, B('nail').driven, B('nail').prof.filter(([, d]) => d === 2).map(([t]) => t),
      B('nail').prof.slice(0, 2), B('nail').prof.slice(-2)]; }),
  [0, null, [[0, 13.8], [0.875, 14.25922], [1.75, 14.648528], [2.625, 14.908655], [3.5, 15], [5, 15]], 15, true, [0.5, 1.5, 2.5, 3.5, 4.5, 5.5, 6.5, 7.5],
    [[0, 1.7], [0.5, 2]], [[12, 1.7], [15, 0.3]]]);
  assert.deepStrictEqual(p.run(() => tt.shapes('hall')), []);
  /* what it finds: a dowel longer than its holes, a puck up into the board, a nail through its board into the next, a kind without a shape,
     a confirmat's thread with its core wider than its hole (its fins wider: they cut their way) */
  assert.deepStrictEqual(p.run(() => { const B = FITTINGS.dowel.body.len, G = FITTINGS.glide.body, C = FIT_SHAPE.connector, K = FITTINGS.confirmat.body.core;
    const P = G.puck, N = G.nail.len;
    FITTINGS.dowel.body.len = 40; G.puck = 200; delete FIT_SHAPE.connector; FITTINGS.confirmat.body.core = 6;
    const sh = () => [...new Set(tt.shapes('hall').map((s) => s.replace(/«.*?»/g, '«…»').split(' — ').slice(0, 2).join(' — ').replace(/ в \[.*/, '')))];
    // (the nail on so high a puck: wherever it comes)
    const r = sh().filter((s) => !/^nail/.test(s)); G.puck = P; G.nail.len = 2000; const n = sh().filter((s) => /^nail/.test(s));
    FITTINGS.dowel.body.len = B; G.nail.len = N; FIT_SHAPE.connector = C; FITTINGS.confirmat.body.core = K; return [r.sort(), n.sort()]; }),
  [['dowel: вне отверстий — Шкант', 'puck: в доске «…» — Подпятник с гвоздиком', 'thread: вне отверстий — Конфирмат', 'крепёж без формы — connector'],
  ['nail: в доске «…» — Подпятник с гвоздиком', 'nail: в отверстии доски — Подпятник с гвоздиком']]);   // (through its board's holes into the next)
});

check('прихожая: крепёж в сцене — тела у своих досок (у петли чашка — в створке, плечо — на боку), отверстия под ним скрыты, в «Рентгене» не просвечивает; в «Раскладке» доски без крепежа', () => {
  const p = runPage(PAGES.app, { parentWin: { appView: 'hall' } }); p.tick();
  const hq = (s) => p.document.querySelector('[data-panel="hall"]').querySelector(s);
  /* every body but the feet's pucks and pins (drawn apart) in a mesh of its material in the board it goes with (on); the mesh's points —
     the bodies' own (a dowel's: its box, in the board's axes); every hole of the boards hidden */
  const r = p.run(() => {
    const f = tt.fur('hall'), c = f.current, want = new Map(), have = new Map(), fm = (m) => m.children.filter((o) => o.userData.fits);
    c.fits.forEach((x) => fittingShape(x, c.fits).filter((b) => !b.apart).forEach((b) => want.set(x[b.on], (want.get(x[b.on]) || 0) + 1)));
    const ms = tt.meshes(f.model, () => true);
    ms.forEach((m) => fm(m).forEach((o) => have.set(m.userData.part, (have.get(m.userData.part) || 0) + o.userData.fits.length)));
    /* each mesh's points span what its bodies do (a cylinder: along its axis, ±d/2 across — a hexagon's as far as its corners go: bodyTris),
       in the board's axes from its middle — a point on a face plane of the board FIT_OUT out of it (drawn over the face: no depth offset —
       far off that lets what is inside show through) */
    const half = (b, j) => { const i = 'xyz'.indexOf(b.ax), n = b.n || 16, f = j === (i + 1) % 3 ? Math.cos : Math.sin;
      return b.d / 2 * Math.max(...[...Array(n)].map((_, q) => Math.abs(f((b.turn || 0) + 2 * Math.PI * q / n)))); };
    const ext = (b) => (b.kind === 'box' ? b.box : [0, 1, 2].map((j) => (j === 'xyz'.indexOf(b.ax) ? [b.at[j], b.at[j] + b.s * b.len].sort((u, v) => u - v)
      : [b.at[j] - half(b, j), b.at[j] + half(b, j)])));
    const r2 = (v) => Math.round(v * 100) / 100, spans = ms.every((m) => fm(m).every((o) => {
      const q = m.userData.part, a = o.geometry.attributes.position.array;
      const out = (v, j) => (Math.abs(v - q['xyz'[j] + '0']) < 1e-6 ? v - FIT_OUT : Math.abs(v - q['xyz'[j] + '1']) < 1e-6 ? v + FIT_OUT : v);
      const es = o.userData.fits.map(ext).map((e) => e.map(([u, v], j) => [out(u, j), out(v, j)]));
      return [0, 1, 2].every((j) => { const c = (q['xyz'[j] + '0'] + q['xyz'[j] + '1']) / 2, vs = [...a].filter((_, i) => i % 3 === j).map((v) => r2(v * 1000 + c));
        return Math.min(...vs) === r2(Math.min(...es.map((e) => e[j][0]))) && Math.max(...vs) === r2(Math.max(...es.map((e) => e[j][1]))); }); }));
    return { same: want.size === have.size && [...want].every(([k, n]) => have.get(k) === n), n: [...have.values()].reduce((s, v) => s + v, 0),
      spans,
      door: [...new Set(ms.filter((m) => doorAxis(m.userData.part)).flatMap(fm).flatMap((o) => o.userData.fits.map((x) => x.k)))].sort(),
      // one material each mat, all a mesh's bodies of it
      mats: (() => { const of = new Map(); return ms.flatMap(fm).every((o) => { const k = o.userData.fits[0].mat; if (!of.has(k)) of.set(k, o.material);
        return of.get(k) === o.material && o.userData.fits.every((x) => x.mat === k); }) && [...of.keys()].sort(); })(),
      over: ms.flatMap(fm).every((o) => o.material.polygonOffset !== true),
      holes: ms.flatMap((m) => m.children.filter((o) => o.userData.hole)).filter((o) => o.visible).length };
  });
  assert.deepStrictEqual(r, { same: true, n: 596, spans: true, door: ['boss', 'cup', 'flange', 'screw'], mats: ['fitDark', 'fitPlastic', 'fitSteel', 'fitWood'], over: true, holes: 0 });
  // «Рентген»: the boards see-through (their own copies of the finish), the fittings as they are — their materials the same
  const fitMats = () => p.run(() => tt.meshes(tt.fur('hall').model, () => true).flatMap((m) => m.children.filter((o) => o.userData.fits)).map((o) => o.material));
  const was = fitMats();
  hq('#h-xray').click(); p.tick();
  assert.deepStrictEqual([p.run(() => tt.meshes(tt.fur('hall').model, () => true).every((m) => m.userData.solid)), fitMats().every((m, i) => m === was[i])], [true, true]);
  hq('#h-xray').click(); p.tick();
  /* laid out: the boards on the floor have their holes; no fittings on them — all come in the assembly (assembly.js): the feet as their
     carcass lies put together, the hinges as the doors are hung */
  hq('#h-layout').click(); p.tick(200);
  assert.deepStrictEqual(p.run(() => { const bs = tt.boards('hall'), fs = bs.flatMap((o) => o.children.filter((c) => c.userData.fits));
    return [[...new Set(fs.filter((c) => c.visible).flatMap((c) => c.userData.fits.map((b) => b.k)))].sort().join(' '),
      bs.some((o) => o.children.some((c) => c.userData.hole && c.visible))]; }), ['', true]);
});
