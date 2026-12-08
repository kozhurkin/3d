// крепёж по ходу сборки (src/js/assembly/fits.js)
const { check, Quat, assert, runPage, PAGES } = require('../harness');
const { laidHall } = require('./kit');

check('прихожая: крепёж в сборке — шканты в стоящей доске до подлёта следующей, винты — когда встала, петли с дверью и боком заранее', () => {
  const { p, seek } = laidHall();
  /* each fitting mesh of the laid-out boards (fits.js): its board, its bodies' kinds, when it goes in (none: all along), shown, mm off its place */
  const ms = () => p.run(() => tt.boards('hall').flatMap((o) => o.children.filter((e) => e.userData.fits)
    .map((e) => ({ q: o.userData.part.name, ks: e.userData.fits.map((b) => b.k), at: e.userData.fitAt && e.userData.fitAt.i0, on: e.visible,
      off: ['x', 'y', 'z'].map((k) => tt.mm(e.position[k])) }))));
  // every body of the cabinet's fittings is in one (a glide's puck and nail too: in the scene drawn apart)
  assert.strictEqual(ms().reduce((s, m) => s + m.ks.length, 0), 608);
  /* a cross on a head (a connector's, a cam's housing's cap: dark, a mesh of its own) comes with its head — in the same board, at the same
     time, from as far the same way, on its axis: [how many, how many not so] (a cam's screw's head's too: with the screw, as a pin) */
  assert.deepStrictEqual(p.run(() => { const r = [];
    tt.boards('hall').forEach((o) => { const es = o.children.filter((e) => e.userData.fitAt), A = (b) => 'xyz'.indexOf(b.ax);
      es.forEach((e) => e.userData.fits.filter((b) => b.arm).forEach((x) => r.push(es.some((h) => h !== e && h.userData.fitAt.i0 === e.userData.fitAt.i0
        && h.userData.fitAt.v.join() === e.userData.fitAt.v.join() && h.userData.fits.some((b) => b.cross && b.ax === x.ax
          && b.at.every((v, j) => j === A(b) || Math.abs(v - x.at[j]) < 1e-6))))));
    }); return [r.length, r.filter((x) => !x).length]; }), [4 + 2 * 37, 0]);
  // at the start: none (the feet go in as their carcass lies put together, the hinges as the doors are hung); at the end: all, in place
  const kinds = (xs) => [...new Set(xs.flatMap((m) => m.ks))].sort();
  assert.deepStrictEqual(kinds(ms().filter((m) => m.on)), []);
  assert.ok(ms().filter((m) => m.at == null).every((m) => m.on) && ms().filter((m) => m.at != null).every((m) => !m.on));
  seek(101); assert.ok(ms().every((m) => m.on && m.off.every((v) => v === 0)), 'all in at the end');
  /* each in the step of the board it comes with (not there before): its own, a sub-assembly's coming in as one with it, its carcass's
     onto its place; the steps named by their boards (heads), none «Крепёж» — its pins' segment first in it */
  const own = p.run(() => { const tl = assembly.timeline(assembly.of(tt.fur('hall').current)), bad = [];
    tl.fits.forEach((a, f) => { if (FITTINGS[f.id].feet) return; const q = a.there === f.part ? f.into : f.part, b = tl.at.get(q), x = tl.units.get(q.u);
      const mine = new Set([b.i, ...b.moves.map((m) => m.i), ...x && x.put >= 0 ? [x.put] : []].map((i) => tl.lead[Math.floor(i)]));
      ['pin', 'screw'].forEach((k) => { if (a[k] && !mine.has(tl.lead[Math.floor(a[k].i)])) bad.push(`${k} ${f.id} ${q.name} ${a[k].i}`); }); });
    const hs = tl.heads.filter((h, i) => tl.lead[i] === i);
    return [bad, hs.filter((h) => h === 'Крепёж'), hs.length, tl.heads.slice(0, 5)]; });
  assert.deepStrictEqual(own, [[], [], 35, ['Боковина правой колонны у несущей стены', 'Задняя стенка правой колонны', null, null, 'Дно правой колонны']]);
  /* each fitting of a step (timeline: fits): a dowel in the board there before the coming one, a cam's screw in the board its thread is in;
     in segments of their own («Крепёж») — the pins right before the coming board's, the rest right after it */
  const r = p.run(() => { const tl = assembly.timeline(assembly.of(tt.fur('hall').current)), bad = [], ids = {};
    tl.fits.forEach((a, f) => { ids[f.id] = (ids[f.id] || 0) + 1; if (FITTINGS[f.id].feet) return; const A = tl.at.get(a.there), B = tl.at.get(a.there === f.part ? f.into : f.part);
      if (!A || !B) { bad.push('нет на шкале — ' + f.id); return; } if (A.i > B.i) bad.push('«там» позже — ' + f.id);
      if (!!a.pin !== (f.id !== 'confirmat' && f.id !== 'connector') || !!a.screw !== (f.id === 'cam' || f.id === 'confirmat' || f.id === 'connector'))
        bad.push('шкант и винт — ' + f.id);
      const j = B.moves.length ? B.moves[B.moves.length - 1].i : B.i;   // (the coming board's segment, its carcass's onto its place: below)
      [a.pin, a.screw].filter(Boolean).forEach((w) => { if (tl.names[Math.floor(w.i)] !== 'Крепёж') bad.push('не в отрезке крепежа — ' + f.id); });
      if (a.pin && Math.floor(a.pin.i) >= j && f.id !== 'connector') bad.push('шкант не до доски — ' + f.id);
      if (a.screw && a.screw.i < j + 1 && !B.moves.length) bad.push('винт не после доски — ' + f.id); });
    return { bad, ids, js: tl.names.map((n, j) => (n === 'Крепёж' || n === 'Опоры' ? j : -1)).filter((j) => j >= 0) }; });
  assert.deepStrictEqual(r.bad, []);
  assert.deepStrictEqual(Object.keys(r.ids).sort(), ['cam', 'confirmat', 'connector', 'dowel', 'glide', 'hinge']);
  // one after another: no board moves in a fittings' segment (its start and its end the same)
  const js = r.js;
  const where = () => p.run(() => tt.boards('hall').map((o) => ['x', 'y', 'z'].map((k) => tt.mm(o.position[k])).join()).join(';'));
  assert.ok(js.length > 10 && js.every((j) => { seek(j); const a = where(); seek(j + .999); return a === where(); }), 'boards still: ' + js);
  /* the right column's back (segment 2) onto its side (the base, 0) on dowels with cam fittings: the dowels and the cams' screws into the
     side in the segment before (1, its board still in its heap), from 40 out along their axes (from the side's face, toward the back) over
     0.8 of it, the back slides onto them; the cams' housings into the back in the one after (3; the bottom next, with the plinth: a sub-assembly — its pins before it comes in as one) */
  const at1 = () => ms().filter((m) => m.at === 1);
  const heapOf = (n) => p.run((n) => { const o = tt.board('hall', n); return o.position.distanceTo(o.userData.lay.to) < 1e-6; }, n);
  assert.deepStrictEqual([...new Set(at1().map((m) => m.q + ': ' + m.ks.join(' ')))], [
    'Боковина правой колонны у несущей стены: thread collar rod head thread collar rod head thread collar rod head',
    'Боковина правой колонны у несущей стены: sleeve sleeve sleeve', 'Боковина правой колонны у несущей стены: headSocket headSocket headSocket',
    'Боковина правой колонны у несущей стены: dowel dowel dowel']);
  seek(.99); assert.ok(at1().every((m) => !m.on));
  seek(1.4); assert.ok(at1().every((m) => m.on && m.off.filter((v) => v).length === 1 && Math.abs(m.off.find((v) => v)) === 20) && heapOf('Задняя стенка правой колонны'),
    JSON.stringify(at1()));
  seek(1.8); assert.ok(at1().every((m) => m.on && m.off.every((v) => v === 0)));
  /* their axes while they go in (1…1.8): one line object for all that goes in together (of whatever meshes), a line along each part — over
     its way and 10 more each side (a dowel 30 long from 40 out: 90; a cam's screw, its bodies of three materials one part, 12 + 33.5 long:
     105.5), seen through the boards; not before, not after */
  const axes = () => p.run(() => { const o = tt.board('hall', 'Боковина правой колонны у несущей стены');
    return o.children.filter((e) => e.userData.fitAxis && e.userData.fitAxis.i0 === 1).map((e) => { const a = e.geometry.attributes.position.array, n = a.length / 6;
      const len = [...Array(n)].map((_, i) => Math.round(Math.hypot(...[0, 1, 2].map((j) => a[i * 6 + 3 + j] - a[i * 6 + j])) / MM));
      return { on: e.visible, len, over: e.material.depthTest === false }; }); });
  assert.deepStrictEqual(axes().map((x) => x.on), [false]);
  seek(1.4); assert.deepStrictEqual(axes().map((x) => [x.on, x.over, [...x.len].sort((a, b) => a - b)]), [[true, true, [90, 90, 90, 106, 106, 106]]]);
  seek(.99); assert.ok(axes().every((x) => !x.on));
  const sc = () => ms().filter((m) => m.at === 3 && m.ks.includes('case'));
  assert.deepStrictEqual(sc().map((m) => m.q + ': ' + m.ks.join(' ')), ['Задняя стенка правой колонны: case wall case wall case wall']);
  seek(2.99); assert.ok(sc().every((m) => !m.on)); seek(3.8); assert.ok(sc().every((m) => m.on && m.off.every((v) => v === 0)) && heapOf('Дно правой колонны'));
  /* none from below (as a hand puts them in: seen, from above or from the side) — each one's way in as its board is turned then: a board
     taking a cam's screws of its own (the front side, the face panel) lies on the bench by its carcass for them, the side they go in from up */
  const below = [];
  [...new Set(ms().filter((m) => m.at != null).map((m) => m.at))].forEach((t) => {
    seek(t + .1); p.run(() => tt.boards('hall').flatMap((o) => o.children.filter((e) => e.userData.fitAt && e.visible && e.userData.fitAt.i0 <= VIEWS.hall.assembly.state().t
      && VIEWS.hall.assembly.state().t < e.userData.fitAt.i0 + e.userData.fitAt.d).map((e) => [o.userData.part.name, [o.quaternion.x, o.quaternion.y, o.quaternion.z, o.quaternion.w],
      e.userData.fitAt.v]))).forEach(([n, q, v]) => { if (new Quat(...q).rot(v)[1] < -1) below.push(t + ' ' + n); });
  });
  assert.deepStrictEqual(below, []);
  /* the bench: the front side flies onto it (20), lies there flat to the carcass's right in its strip while its screws go in (21), then the dowels
     into the carcass's ends (22, one plane — one segment: after its screws, not with them), then onto its place (23) */
  const fs = (t) => { seek(t); return p.run(() => { const o = tt.board('hall', 'Фасадная боковина правой колонны');
    const R = tt.boards('hall').filter((x) => x.userData.part.u === 'right' && x !== o && x.position.distanceTo(x.userData.lay.to) > 1e-6);
    return { y: tt.mm(o.position.y), x: tt.mm(o.position.x), heap: o.position.distanceTo(o.userData.lay.to) < 1e-6, right: Math.max(...R.map((x) => tt.mm(x.position.x))),
      studs: o.children.filter((e) => e.userData.fitAt && e.visible).length }; }); };
  const [b0, b1, b2] = [19.99, 21.5, 23.99].map(fs);
  assert.deepStrictEqual([b0.heap, b0.studs, b1.heap, b1.y, b1.x > b1.right, b1.studs > 0, b2.x === b1.x], [true, 0, false, 8, true, true, false], JSON.stringify([b0, b1, b2]));
  /* one after another (timeline.js: fseg): in a fittings' segment all go in one way (from one side, along one axis), into the board on its
     bench or into the rest — not both: segments not so (none); the front side's screws (21) in before the dowels into the ends (22) */
  const mixed = p.run(() => { const tl = assembly.timeline(assembly.of(tt.fur('hall').current)), by = new Map();
    tt.boards('hall').forEach((o) => { const b = tl.at.get(o.userData.part).bench, i = tl.at.get(o.userData.part).i;
      o.children.filter((e) => e.userData.fitAt && e.userData.fitAt.v.some((x) => x)).forEach((e) => { const j = e.userData.fitAt.i0, w = by.get(j) || by.set(j, new Set()).get(j);
        if (tl.names[j] === 'Крепёж') w.add(e.userData.fitAt.v.map(Math.sign).join() + (b && b.i < j && j < i ? ' стол' : '')); }); });
    return [...by].filter(([, w]) => w.size > 1).map(([j, w]) => j + ': ' + [...w].join(' | ')); });
  assert.deepStrictEqual(mixed, []);
  const went = (t) => { seek(t); return p.run(() => tt.boards('hall').filter((o) => o.userData.part.u === 'right').flatMap((o) => o.children
    .filter((e) => e.userData.fitAt && [21, 22].includes(e.userData.fitAt.i0)).map((e) => [e.userData.fitAt.i0, e.visible, e.position.length() < 1e-9]))); };
  assert.deepStrictEqual([21.5, 22.5].map((t) => [...new Set(went(t).map((x) => x.join()))].sort()), [['21,true,false', '22,false,false'], ['21,true,true', '22,true,false']]);
  // the bench right by its carcass: ASM.bench (100) off its right as it is then (lying; whole mm: up to 20 more)
  const gapAt = (t, n, u) => { seek(t); return p.run((u) => tt.boards('hall').filter((o) => o.userData.part.u === u && o.position.distanceTo(o.userData.lay.to) > 1e-6)
    .map((o) => { const q = o.userData.part, Q = o.quaternion; return [q.name, o.position.x / MM, [Q.x, Q.y, Q.z, Q.w], [q.x1 - q.x0, q.y1 - q.y0, q.z1 - q.z0]]; }), u)
    .map(([nm, c, q, sz]) => { const Q = new Quat(...q), e = sz.reduce((t, v, i) => t + v / 2 * Math.abs(Q.rot([0, 1, 2].map((m) => +(m === i)))[0]), 0); return [nm, c - e, c + e]; })
    .reduce((g, e, _, all) => (e[0] === n ? e[1] - Math.max(...all.filter((x) => x[0] !== n).map((x) => x[2])) : g), null); };
  const gaps = [[21.5, 'Фасадная боковина правой колонны', 'right'], [38.5, 'Лицевая панель левой колонны', 'left']].map((a) => gapAt(...a));
  assert.ok(gaps.every((g) => g >= 100 - 1e-6 && g <= 120), JSON.stringify(gaps));
  /* the hinges as each door is hung: the door turned over in its own spot in its heap (its cups' side up), its cups into it and the plates
     onto the side after them, then it goes on (the left door: 89 — its spot, 90 — the cups, 91 — the plates, 92 — on) */
  const door = (t) => { seek(t); return p.run(() => { const o = tt.board('hall', 'Фасад антресоли');
    return { spot: ['x', 'z'].map((k) => tt.mm(o.position[k] - o.userData.lay.to[k])).join(), y: tt.mm(o.position.y), hinge: o.children.filter((e) => e.userData.fitAt && e.visible).length }; }); };
  assert.deepStrictEqual([88.99, 90.5, 91.99].map(door).map((d) => [d.spot, d.hinge > 0]), [['0,0', false], ['0,0', true], ['0,0', true]]);
  assert.ok(door(92.99).spot !== '0,0', 'hung');
  /* the feet: each carcass's in its «Опоры» (a step of its own), its boards all there, right before it stands up — the right column's
     (in its sides: the one by the wall, the front one) at 27, the left one's at 46; each — a glide (its puck and nail) — into its board's end from 40 out */
  const fa = p.run(() => { const tl = assembly.timeline(assembly.of(tt.fur('hall').current));
    return [...tl.fits].filter(([f]) => f.id === 'glide').map(([f, a]) => { const i = Math.floor(a.screw.i), b = tl.at.get(f.part);
      return [f.part.u, i, tl.names[i], tl.names[i + 1], tl.lead[i] === i, b.i < i]; }); });
  assert.deepStrictEqual([...new Set(fa.map((x) => x.join()))].sort(), ['left,46,Опоры,Поднять стоймя,true,true', 'right,27,Опоры,Поднять стоймя,true,true']);
  assert.deepStrictEqual(fa.map((x) => x[0]).sort(), ['left', 'left', 'right', 'right', 'right', 'right']);
  const feet = () => ms().filter((m) => m.at === 27);
  assert.deepStrictEqual([...new Set(feet().flatMap((m) => m.ks))].sort(), ['nail', 'puck']);
  seek(26.99); assert.ok(feet().every((m) => !m.on)); seek(27.4); assert.ok(feet().every((m) => m.on && m.off.filter((v) => v).length === 1));
  seek(27.9); assert.ok(feet().every((m) => m.on && m.off.every((v) => v === 0)));
  /* the fittings' heaps (fits.js: fitHeaps) in their carcasses' heaps of boards: one of a kind for each that goes in (all its stages'
     heaps of it), each gone as it starts going in; under the cursor its name for many, its stage, how many are left */
  const heaps = () => p.run(() => { const o = {}; (tt.lay('hall').userData.fitHeaps || []).forEach((h) => { const x = (o[h.id] = o[h.id] || [h.id, 0, 0]);
    x[1] += h.n; x[2] += h.items.filter((x) => x.it.visible).length; }); return Object.values(o); });
  const want = Object.entries(r.ids).sort();
  seek(0); assert.deepStrictEqual(heaps().map(([id, n, k]) => [id, n, k]).sort(), want.map(([id, n]) => [id, n, n]));
  assert.ok(p.run(() => tt.lay('hall').userData.fitHeaps.every((h) => h.items.every((x) => x.it.position.y === 0))), 'on the floor');
  /* by the stage they go in: each stage's kinds side by side (60 apart), in its carcass's heap (the fronts' — the mezzanine's: after its
     own, 200 off): 100 in front of its boards (LAY.fit), in its middle, its name in front of them */
  const st = p.run(() => { const tl = assembly.timeline(assembly.of(tt.fur('hall').current)), hs = tt.lay('hall').userData.fitHeaps, out = {};
    hs.forEach((h) => { const g = tl.stages.find((g) => g.name === h.stage), o = (out[h.stage] = out[h.stage] || { ids: [], in: true, x: [] });
      o.ids.push(h.id); o.in = o.in && h.units.every(([, t]) => t >= g.t0 && t < g.t1); o.x.push([h.x0, h.w]); }); return out; });
  assert.deepStrictEqual(Object.entries(st).map(([n, o]) => [n, o.ids.join(' '), o.in, o.x.every(([x, w], i) => !i || x === o.x[i - 1][0] + o.x[i - 1][1] + 60)]),
    [['Левая колонна', 'dowel cam confirmat glide', true, true], ['Правая колонна', 'dowel cam confirmat glide', true, true],
      ['Антресоль', 'dowel cam confirmat', true, true], ['Фасады антресоли', 'dowel hinge connector', true, true]]);
  const inHeap = p.run(() => { const g = tt.lay('hall'), by = {};
    tt.boards('hall').forEach((o) => { const u = o.userData.part.u, L = o.userData.lay.to, s = o.userData.size, b = (by[u] = by[u] || [Infinity, -Infinity]);
      b[0] = Math.min(b[0], L.x / MM - s.B / 2); b[1] = Math.max(b[1], L.z / MM + s.L / 2); });
    const U = { 'Левая колонна': 'left', 'Правая колонна': 'right', 'Антресоль': 'mezz', 'Фасады антресоли': 'mezz' };
    return g.userData.labels.map((s) => { const hs = g.userData.fitHeaps.filter((h) => U[h.stage] === s.userData.u);
      const x0 = Math.min(...hs.map((h) => h.x0)), x1 = Math.max(...hs.map((h) => h.x0 + h.w)), z1 = Math.max(...hs.map((h) => h.z0 + h.d));
      return [s.userData.name, Math.abs((x0 + x1) / 2 - s.position.x / MM) <= 1, hs.every((h) => Math.abs(h.z0 - by[s.userData.u][1] - 100) < 1e-6), s.position.z / MM > z1]; }); });
  assert.deepStrictEqual(inHeap, [['Левая колонна', true, true, true], ['Правая колонна', true, true, true], ['Антресоль', true, true, true]]);
  const mz = st['Антресоль'].x, me = mz[mz.length - 1][0] + mz[mz.length - 1][1];
  assert.strictEqual(st['Фасады антресоли'].x[0][0], me + 200, 'the fronts after the mezzanine');
  /* each one in its heap — its own bodies (fittingShape: of the same kinds and sizes, none lost; a glide's puck and nail too), put
     together as in its place (each body as far from each other as there), laid flat on the floor within its cell (whole mm) */
  const sig = (b) => b.k + (b.kind === 'cyl' ? ` Ø${b.d} L${b.len.toFixed(2)}` : ' ' + b.box.map((r) => (r[1] - r[0]).toFixed(2)).sort().join('×'));
  const units = p.run(() => tt.lay('hall').userData.fitHeaps.flatMap((h) => h.units.map(([f, , pc]) => ({ id: f.id, cw: h.cw, cl: h.cl, bs: pc.bs,
    own: fittingShape(f, []), box: pc.bs.map((b) => (b.kind === 'box' ? b.box : holeBox({ ...b, depth: b.len }))),
    ownBox: fittingShape(f, []).map((b) => (b.kind === 'box' ? b.box : holeBox({ ...b, depth: b.len }))) }))));
  // (between the middles of each two bodies: the same distance)
  const mid = (r) => r.map(([a, b]) => (a + b) / 2), far = (rs) => rs.flatMap((a, i) => rs.slice(i + 1).map((b) => Math.hypot(...mid(a).map((v, j) => v - mid(b)[j])).toFixed(2)));
  const off = units.filter((u) => JSON.stringify(u.bs.map(sig)) !== JSON.stringify(u.own.map(sig)) || JSON.stringify(far(u.box)) !== JSON.stringify(far(u.ownBox))
    || !Number.isInteger(u.cw) || !Number.isInteger(u.cl) || Math.abs(Math.min(...u.box.map((r) => r[1][0]))) > 1e-6
    || u.box.some((r) => r[0][0] < -u.cw / 2 || r[0][1] > u.cw / 2 || r[2][0] < -u.cl / 2 || r[2][1] > u.cl / 2));
  assert.deepStrictEqual(off.map((u) => u.id), []);
  /* each of a kind (of the same sizes) lies the same way, by its holes: a confirmat's head toward the front (+z), a cam's housing open up
     (from its mouth down), the hinge's plate screws down (into the side) */
  const laid = (u) => JSON.stringify(u.bs.map((b) => [b.k, b.ax, b.s, ...(b.kind === 'cyl' ? b.at : b.box.flat()).map((v) => +v.toFixed(2))]));
  const ways = {}; units.forEach((u) => { const k = u.id + JSON.stringify(u.own.map(sig)); (ways[k] = ways[k] || new Set()).add(laid(u)); });
  assert.deepStrictEqual(Object.entries(ways).filter(([, v]) => v.size > 1).map(([k]) => k.split('[')[0]), []);
  const body = (id, k) => units.find((u) => u.id === id).bs.filter((b) => b.k === k);
  assert.deepStrictEqual([body('confirmat', 'head')[0].at[2] > body('confirmat', 'thread')[0].at[2], [body('cam', 'case')[0].ax, body('cam', 'case')[0].s],
    body('hinge', 'screw').filter((b) => b.ax === 'y').map((b) => b.s)], [true, ['y', -1], [-1, -1]]);
  const one = (id) => units.find((u) => u.id === id).bs.map(sig).sort();
  assert.deepStrictEqual([one('confirmat'), one('connector'), one('cam')], [['head Ø10 L2.50', 'neck Ø7 L13.50', 'socket Ø4.618802153517006 L1.00', 'thread Ø7 L34.00'],
    ['head Ø10 L2.00', 'knurl Ø5 L4.00', 'screw Ø4 L12.00', 'screwHead Ø10 L2.00', 'sleeve Ø5 L24.00', 'socket Ø5 L1.00', 'socket Ø5 L1.00'],
    ['case Ø15 L3.00', 'collar Ø7.5 L0.80', 'head Ø6.4 L3.50', 'headSocket Ø3 L0.60', 'rod Ø3.1 L29.20', 'sleeve Ø7 L17.60', 'socket Ø8 L1.00', 'thread Ø6 L12.00',
      'wall Ø15 L9.00']]);
  assert.deepStrictEqual([...new Set(one('hinge').map((s) => s.split(' ')[0]))], ['arm', 'boss', 'cup', 'flange', 'rail', 'screw', 'wings']);
  const leftAt = (t) => p.run((t) => { const tl = assembly.timeline(assembly.of(tt.fur('hall').current)), n = {};
    tl.fits.forEach((a, f) => { if (Math.min(...[a.pin, a.screw].filter(Boolean).map((w) => w.i)) >= t - 1e-9) n[f.id] = (n[f.id] || 0) + 1; }); return n; }, t);
  [3.5, 27, 50, 89].forEach((t) => { seek(t); const n = leftAt(t); assert.deepStrictEqual(heaps().map(([id, , k]) => [id, k]).sort(), want.map(([id]) => [id, n[id] || 0]), 't ' + t); });
  seek(101); assert.ok(heaps().every(([, , k]) => k === 0), 'all gone');
  // under the cursor: as a board — a line more on its carcass's heap's name: «Шканты», how many left of how many; off it — none
  const c = p.document.getElementById('c'), move = () => c.dispatch('pointermove', { pointerId: 1, clientX: 300, clientY: 200, pointerType: 'mouse' });
  const dl = (t) => p.run((t) => { const h = tt.lay('hall').userData.fitHeaps.find((h) => h.id === 'dowel' && h.stage === 'Правая колонна');
    return [h.units.filter(([, u]) => u >= t - 1e-9).length, h.n]; }, t);
  seek(3); const nd = dl(3);
  p.run(() => { const h = tt.lay('hall').userData.fitHeaps.find((h) => h.id === 'dowel' && h.stage === 'Правая колонна'), m = h.items[0].it.children[0];
    m.isLine = m.isSprite = false;
    ray.intersectObjects = () => [{ object: m, point: m.position }]; });
  move(); p.tick(1);
  const lab = () => p.run(() => tt.lay('hall').userData.labels.filter((s) => s.userData.note).map((s) => [s.userData.text, s.userData.note]));
  assert.deepStrictEqual(lab(), [['Правая колонна', `Шканты: ${nd[0]} из ${nd[1]} шт`]]);
  // going on under it: as many as are left then
  seek(15); p.tick(1); assert.deepStrictEqual([lab(), nd[0] > dl(15)[0], dl(15)[0] < nd[1]], [[['Правая колонна', `Шканты: ${dl(15)[0]} из ${nd[1]} шт`]], true, true]);
  // the fronts' in the mezzanine's heap: with their stage
  p.run(() => { const h = tt.lay('hall').userData.fitHeaps.find((h) => h.id === 'hinge'), m = h.items[0].it.children[0]; m.isLine = m.isSprite = false;
    ray.intersectObjects = () => [{ object: m, point: m.position }]; });
  move(); p.tick(1); assert.deepStrictEqual(lab(), [['Антресоль', 'Петли · Фасады антресоли: 6 из 6 шт']]);
  p.run(() => { ray.intersectObjects = () => []; }); move(); p.tick(1); assert.deepStrictEqual(lab(), []);
  // put away and laid out again: anew, from the start
  p.document.querySelector('[data-panel="hall"]').querySelector('#h-layout').click(); p.tick(100);
  p.document.querySelector('[data-panel="hall"]').querySelector('#h-layout').click(); p.tick(100);
  assert.ok(ms().filter((m) => m.at != null).every((m) => !m.on) && ms().length > 0);
});

check('прихожая: отверстие в «Раскладке» прячется, когда в него входит крепёж (не мерцает с ним), — шкант в стоящую доску, доска на шкант', () => {
  const { p, seek } = laidHall();
  // the hole meshes of the laid-out boards (partMesh): board, kind, when hidden (fits.js: holesOff), shown ('всегда': all along)
  const hs = () => p.run(() => tt.boards('hall').flatMap((o) => o.children.filter((e) => e.userData.hole)
    .map((e) => ({ q: o.userData.part.name, k: e.userData.hole.k, off: e.userData.holeOff === -Infinity ? 'всегда' : e.userData.holeOff, on: e.visible }))));
  // each hole has its fitting's body come into it; at the start all shown, at the end none (the feet — glides — have none: nailed)
  const n = p.run(() => VIEWS.hall.assembly.state().n);
  assert.deepStrictEqual(hs().filter((h) => h.off === undefined || h.off === 'всегда'), []);
  seek(0); assert.deepStrictEqual(hs().filter((h) => !h.on), []);
  assert.deepStrictEqual(hs().filter((h) => h.k === 'foot'), []);
  seek(n); assert.deepStrictEqual(hs().filter((h) => h.on), []);
  /* the right column's side takes dowels at 1…1.8 (40 out → in): its holes hidden as each dowel's end reaches the mouth, not before;
     the back (segment 2: flies for .7, slides in from 150 out) — its holes as it comes onto the dowels, before it is in */
  const side = 'Боковина правой колонны у несущей стены', back = 'Задняя стенка правой колонны';
  // (their dowels: of the others joints those boards have — later)
  const dw = (q, lo, hi) => hs().filter((h) => h.q === q && h.k === 'dowel' && h.off > lo && h.off < hi).map((h) => h.on);
  assert.deepStrictEqual([dw(side, 1, 1.8).length, dw(back, 2.7, 3).length], [3, 3]);
  seek(1.05); assert.ok(dw(side, 1, 1.8).every(Boolean)); seek(1.8); assert.ok(dw(side, 1, 1.8).every((v) => !v));
  assert.ok(dw(back, 2.7, 3).every(Boolean)); seek(3); assert.ok(dw(back, 2.7, 3).every((v) => !v));
  /* the front side on its bench takes the cams' screws (21), comes onto the back on their rods (23): its Ø5 holes hidden as the threads go in,
     the back's Ø8 ones only as it comes onto them, not with the threads (the rods are with it, far off) */
  const hk = (q, k, lo, hi) => hs().filter((h) => h.q === q && h.k === k && h.off > lo && h.off < hi).map((h) => h.on);
  const fsd = 'Фасадная боковина правой колонны';
  assert.deepStrictEqual([hk(fsd, 'screw', 21, 22).length, hk(back, 'screw', 23.7, 24).length], [7, 3]);   // (its Ø5: of all its joints)
  seek(21.9); assert.deepStrictEqual([hk(fsd, 'screw', 21, 22).some(Boolean), hk(back, 'screw', 23.7, 24)], [false, [true, true, true]]);
  seek(24); assert.deepStrictEqual(hk(back, 'screw', 23.7, 24), [false, false, false]);
  // every fitting mesh in, at its place: none of the holes it is in shown with it (in its own board)
  const ends = [...new Set(p.run(() => tt.boards('hall').flatMap((o) => o.children.filter((e) => e.userData.fitAt)
    .map((e) => e.userData.fitAt.i0 + e.userData.fitAt.d))))].sort((a, b) => a - b);
  const bad = ends.flatMap((t) => { seek(t + 1e-3); return p.run((t) => tt.boards('hall').flatMap((o) => {
    const hs = o.children.filter((e) => e.userData.hole && e.visible).map((e) => e.userData.hole), sp = (p, s, l) => [p, p + s * l].sort((x, y) => x - y);
    const inHole = (b, h) => { const j = 'xyz'.indexOf(h.ax); if (b.kind !== 'cyl' || b.ax !== h.ax || b.at.some((v, i) => i !== j && Math.abs(v - h.at[i]) > .01)) return 0;
      const [a0, a1] = sp(b.at[j], b.s, b.len), [h0, h1] = sp(h.at[j], h.s, h.depth); return Math.min(a1, h1) - Math.max(a0, h0); };
    return o.children.filter((e) => e.userData.fitAt && e.userData.fitAt.i0 + e.userData.fitAt.d <= t)
      .flatMap((e) => hs.filter((h) => e.userData.fits.some((b) => inHole(b, h) > .01)).map((h) => t.toFixed(2) + ' ' + o.userData.part.name + ': ' + h.k)); }), t); });
  assert.deepStrictEqual(bad, []);
});

check('прихожая: стяжка межсекционная — отверстие в доске, куда входит винт, прячется с винтом, а не со втулкой из другой доски', () => {
  const { p, seek } = laidHall();
  /* each connector: its boards' windows (the sleeve's board, the screw's), when its hole in each is hidden (holesOff); the sleeve goes into
     the other board short of its far face — the hole's mouth there seen till the screw comes */
  const cs = p.run(() => { const tl = assembly.timeline(assembly.of(tt.fur('hall').current)), off = (h) => tt.boards('hall').flatMap((o) =>
    o.children.filter((e) => e.userData.hole === h).map((e) => e.userData.holeOff));
    return tt.fur('hall').current.fits.filter((f) => f.id === 'connector').map((f) => { const a = tl.fits.get(f), w = (q) => a.by.get(q).screw;
      return { sleeve: [w(f.part).i, w(f.part).d], screw: [w(f.into).i, w(f.into).d], part: off(f.holes[0]), into: off(f.mates[0]) }; }); });
  assert.ok(cs.length > 0);
  // the sleeve's hole: as the sleeve comes; the other: as the screw does (after the sleeve's)
  const inW = ([i, d], ts) => ts.length === 1 && ts[0] > i && ts[0] < i + d;
  assert.deepStrictEqual(cs.filter((c) => !inW(c.sleeve, c.part) || !inW(c.screw, c.into) || c.screw[0] < c.sleeve[0] + c.sleeve[1]), []);
  // the sleeve in, the screw not yet: its hole hidden, the other still shown; the screw in — both hidden
  const c = cs[0], seen = (t) => p.run((t) => tt.boards('hall').flatMap((o) => o.children.filter((e) => e.userData.hole && e.userData.holeOff === t)
    .map((e) => e.visible)), t), now = () => [c.part[0], c.into[0]].map((t) => [...new Set(seen(t))]);   // (its twins at the same times: alike)
  seek(c.sleeve[0] + c.sleeve[1]); assert.deepStrictEqual(now(), [[false], [true]]);
  seek(c.screw[0] + c.screw[1]); assert.deepStrictEqual(now(), [[false], [false]]);
});

check('санузел: отверстие в другом изделии прячется, когда изделия состыкованы, — не когда крепёж входит в своё (ниша и шкаф над инсталляцией)', () => {
  const p = runPage(PAGES.app, { parentWin: { appView: 'bath' } }); p.tick();
  p.document.querySelector('[data-panel="bath"]').querySelector('#b-layout').click(); p.tick(200);
  const seek = (t) => { p.run((t) => VIEWS.bath.assembly.seek(t), t); p.tick(1); };
  /* the holes of the fittings between the niche and the upper cabinet (a dowel with a cam fitting from each niche board up into the upper
     one): «board | kind Ø» → [when hidden…], shown now; the upper one's join onto the niche (its segment) */
  const hs = () => p.run(() => { const c = tt.fur('bath').current, mine = new Set(c.fits.filter((f) => f.into && f.part.u === 'niche' && f.into.u === 'upper')
    .flatMap((f) => [...f.holes, ...f.mates])), out = {};
    tt.boards('bath').forEach((o) => o.children.forEach((e) => { const h = e.userData.hole; if (!h || !mine.has(h)) return;
      const k = `${o.userData.part.name} | ${h.k} Ø${h.d}`, w = out[k] || (out[k] = { off: [], on: [] }); w.off.push(e.userData.holeOff); w.on.push(e.visible); }));
    return out; });
  const J = p.run(() => assembly.timeline(assembly.of(tt.fur('bath').current)).units.get('upper').join.i), h = hs();
  // the studs into the upper one's Ø5 before the join, the dowels into the niche's before it; their holes in the other one — at its end
  const when = (k) => h[k].off.map((t) => (t < J ? 'до' : t === J + 1 ? 'стык' : t > J + 1 ? 'после' : t));
  assert.deepStrictEqual(['Бок верхнего шкафа | screw Ø5', 'Дно верхнего шкафа | screw Ø5', 'Бок ниши над инсталляцией | dowel Ø8',
    'Задняя стенка ниши над инсталляцией | dowel Ø8'].flatMap(when), Array(6).fill('до'));
  assert.deepStrictEqual(['Бок ниши над инсталляцией | screw Ø8', 'Задняя стенка ниши над инсталляцией | screw Ø8', 'Бок верхнего шкафа | dowel Ø8',
    'Дно верхнего шкафа | dowel Ø8'].flatMap(when), Array(6).fill('стык'));
  // halfway onto the niche: the niche's for the studs and the upper one's for the dowels still shown; on it — hidden
  const other = () => ['Бок ниши над инсталляцией | screw Ø8', 'Задняя стенка ниши над инсталляцией | screw Ø8', 'Бок верхнего шкафа | dowel Ø8',
    'Дно верхнего шкафа | dowel Ø8'].flatMap((k) => hs()[k].on);
  seek(J + 0.5); assert.deepStrictEqual(other(), Array(6).fill(true));
  seek(J + 1); assert.deepStrictEqual(other(), Array(6).fill(false));
});
