// ход сборки по этапам, ряды кучек (src/js/assembly/player.js, timeline.js)
const { runPage, PAGES, check, twoBoxes, Quat, assert } = require('../harness');

check('прихожая: сборка в «Раскладке» — весь шкаф по этапам: изделие за своей кучкой от своей основы, стоймя, к стене спереди; фасады по месту; пуск, пауза, сбросы', () => {
  const p = runPage(PAGES.app, { parentWin: { appView: 'hall' } }); p.tick();
  const hq = (s) => p.document.querySelector('[data-panel="hall"]').querySelector(s), A = (f, ...a) => p.run(f, ...a);
  const api = (k, ...a) => A((k, a) => VIEWS.hall.assembly[k](...a), k, a), st = () => api('state');
  assert.deepStrictEqual([api('seek', 1), api('stages'), st()], [false, [], { t: 0, n: 0, play: false, stage: -1, step: null }], 'not laid out: nothing to put together');
  /* laying out: each board on its own flight, one after another, arcing up — not all along one straight line at once (the assembly
     takes no board still in its heap) */
  hq('#h-layout').click(); p.tick(40);
  const fly = A(() => tt.boards('hall').map((o) => { const L = o.userData.lay, d = (k) => o.position[k] - L.from[k];
    return [+(['x', 'z'].map(d).reduce((s, v, j) => s + v * (L.to[['x', 'z'][j]] - L.from[['x', 'z'][j]]), 0) / ((L.to.x - L.from.x) ** 2 + (L.to.z - L.from.z) ** 2 || 1)).toFixed(2),
      o.position.y > Math.max(L.from.y, L.to.y) + 1e-3]; }));
  assert.ok(new Set(fly.map(([e]) => e)).size > 3 && fly.some(([, up]) => up), 'staggered, arcing: ' + JSON.stringify(fly.slice(0, 5)));
  // the fittings' heaps with the heaps' names: not while the boards fly, once they lie
  const shown = () => A(() => { const g = tt.lay('hall'); return [...new Set(g.userData.labels.map((s) => s.visible))].concat(g.userData.fitHeaps.map((h) => h.grp.visible))
    .filter((v, i, a) => a.indexOf(v) === i); });
  assert.deepStrictEqual(shown(), [false]);
  p.tick(100); assert.deepStrictEqual(shown(), [true]);
  // the stages in turn, end to end (segments: a board, a sub-assembly coming in, standing up, onto the place — its putting up the end of its stage)
  assert.deepStrictEqual(api('stages').map((g) => [g.name, g.t0, g.t1]), [['Правая колонна', 0, 33], ['Левая колонна', 33, 49], ['Антресоль', 49, 83],
    ['Фасады антресоли', 83, 100]]);
  assert.deepStrictEqual(st(), { t: 0, n: 100, play: false, stage: 0, step: 'Боковина правой колонны у несущей стены' });   // (the step about to start)
  // laid out: not cut at the walls' height (a carcass goes up standing up)
  assert.strictEqual(A(() => tt.fur('hall').clip[1].constant), 100);
  /* the camera: over the heaps; put together to the end — farther, over the strip and the cabinet's place by the wall too; back at the
     start — over the heaps again; going (or paused on the way) — on its step (shots.js; the assembly's checks of the camera) */
  const cam = () => A(() => [+goal.r.toFixed(3), +goalT.z.toFixed(3)]), c0 = cam();
  api('seek', 100); p.tick(1); const c1 = cam();
  assert.ok(c1[0] > c0[0] && c1[1] < c0[1], 'farther, toward the wall: ' + [c0, c1]);
  api('pause'); p.tick(1); assert.deepStrictEqual(cam(), c1, 'paused: stays');
  api('stop'); p.tick(1); assert.deepStrictEqual(cam(), c0, 'at the start: over the heaps');
  api('play'); p.tick(1); assert.notDeepStrictEqual(cam(), c0, 'going: on its step');
  api('stop'); p.tick(1);
  /* close in, in the middle: on the screen (−1…1 each way) the boards lying in their heaps (their corners), the heaps' names (all: the
     cabinet's top too) within LAY.cam, up as far off the middle as down (across: the heaps are wider than their boards), one way out to it */
  const scr = (all) => A((all) => {
    const T = goalT, P = [T.x, T.y + goal.r * Math.cos(goal.phi), T.z + goal.r * Math.sin(goal.phi)], c = Math.cos(goal.phi), s = Math.sin(goal.phi);
    const tv = Math.tan(camera.fov * Math.PI / 360), q = tt.fur('hall').current.parts, [x0, x1, , y1, z0, z1] = tt.box(q).map((v) => v / 1000);
    const pts = [...tt.boards('hall').flatMap((b) => { const t = b.userData.lay.to, z = b.userData.size;
      return [-1, 1].flatMap((i) => [-1, 1].map((k) => [t.x + i * z.B / 2000, 0, t.z + k * z.L / 2000])); }),
    ...tt.lay('hall').userData.labels.map((o) => [o.position.x, 0, o.position.z + LAY.name / 1000]), ...all ? [x0, x1].flatMap((x) => [[x, y1, z0], [x, y1, z1]]) : []];
    const sc = pts.map(([x, y, z]) => { const d = [x - P[0], y - P[1], z - P[2]], dp = -d[1] * c - d[2] * s;
      return [d[0] / (dp * tv * camera.aspect), (d[1] * s - d[2] * c) / (dp * tv)]; });
    return [0, 1].map((j) => [Math.min(...sc.map((v) => v[j])), Math.max(...sc.map((v) => v[j]))]).map(([a, b]) => [a, b, Math.abs(a + b)]);
  }, all);
  for (const [t, all] of [[0, false], [100, true]]) {
    api('seek', t); p.tick(1); const v = scr(all), L = A(() => LAY.cam);
    assert.ok(v.every(([a, b]) => a >= -L - .01 && b <= L + .01) && v[1][2] < .01 && v.some(([, b]) => b > L - .15), 'close in, in the middle: ' + JSON.stringify(v));
  }
  api('stop'); p.tick(1);
  /* every board: its carcass, name, where it is (mm), where it stands in the cabinet, in its heap or not, its sizes along x, y, z standing */
  const at = () => A(() => tt.boards('hall')
    .map((o) => { const L = o.userData.lay, q = o.userData.part, mm = (v) => ['x', 'y', 'z'].map((k) => tt.mm(v[k]));
      return { u: q.u, n: q.name, p: mm(o.position), from: mm(L.from), to: mm(L.to), heap: mm(o.position).join() === mm(L.to).join(),
        s: [q.x1 - q.x0, q.y1 - q.y0, q.z1 - q.z0], L: o.userData.size.L }; }));
  const seek = (t) => { assert.ok(api('seek', t)); p.tick(1); }, of = (u) => at().filter((b) => b.u === u), one = (n) => at().find((b) => b.n === n);
  const sub = (a, b) => a.map((v, j) => v - b[j]), home = (b) => b.p.join() === b.from.join(), heap = (u) => of(u).every((b) => b.heap);
  // one piece: each board's place turned (k: [axis, sign] — where its x, y, z go) less where it is, the same for all
  const piece = (bs, k) => { const d = bs.map((b) => [0, 1, 2].map((j) => b.p[j] - k[j][1] * b.from[k[j][0]]));
    return d.every((v) => v.every((x, j) => Math.abs(x - d[0][j]) <= 1)); };
  const span = (bs, j, s) => [Math.min(...bs.map((b) => b.p[j] - s(b) / 2)), Math.max(...bs.map((b) => b.p[j] + s(b) / 2))];
  seek(0); assert.ok(at().every((b) => b.heap), 'at the start: every board in its heap');
  seek(100); assert.ok(at().every(home), 'at the end: the cabinet as it stands');
  // the rows: by the wall the cabinet's place (to its front, 400), 400 (the hall's z0: room for the camera behind), the strip as deep as a carcass takes lying and standing up, LAY.strip, the heaps
  const heaps = Math.min(...at().map((b) => b.to[2] - b.L / 2)), front = A(() => tt.box(tt.fur('hall').current.parts, 'z')[1]);
  const label = (n) => A((n) => tt.mm(tt.lay('hall').userData.labels.find((s) => s.userData.name === n).position.x), n);
  /* the right column: lying on its back (its base, the side by the bearing wall, against the wall standing), its top toward the wall:
     standing x → x, y → −z, z → y; on the floor, its front at the strip's, in the middle of its heap but its bench (to its right: its front
     side's — as wide as it lies, ASM.bench off: pose.js, geo) */
  seek(28); const R = of('right').filter((b) => b.n !== 'Обрамление откоса правое');
  assert.ok(piece(R, [[0, 1], [2, 1], [1, -1]]) && one('Обрамление откоса правое').heap, 'lying as one; the cladding after');
  const zr = span(R, 2, (b) => b.s[1]), gap = zr[0] - front - 400;   // (gap: the strip deeper than it lies, each way — standing up it takes more: below)
  const cxR = (span(R, 0, (b) => b.s[0])[0] + span(R, 0, (b) => b.s[0])[1]) / 2;
  const benchR = A(() => layDims(tt.fur('hall').current.parts.find((q) => q.name === 'Фасадная боковина правой колонны')).B) + 100;   // (ASM.bench: 100)
  // (its boards' places in whole mm: an odd height lying — its middle half a mm off)
  assert.deepStrictEqual([span(R, 1, (b) => b.s[2])[0], Math.abs(zr[1] + 200 + gap - heaps) <= 0.5, gap > 0, Math.abs(cxR - (label('Правая колонна') - benchR / 2)) <= 1],
    [0, true, true, true]);
  assert.strictEqual(zr[1] - zr[0], R.reduce((m, b) => Math.max(m, b.from[1] + b.s[1] / 2), 0) - Math.min(...R.map((b) => b.from[1] - b.s[1] / 2)), 'lying: as deep as it is high');
  /* the back panel on its dowels and studs from the front (standing −z: lying, from above): 150 over its place at 0.7 of its segment, down after */
  const rel = (n, t, t2) => { seek(t); const a = one(n).p; seek(t2); return sub(a, one(n).p); };
  assert.deepStrictEqual(rel('Задняя стенка правой колонны', 2.7, 4), [0, 150, 0]);
  /* its flight there, one arc (pose.js: arc): straight up off its heap, half way 300 (ASM.hump: nothing in its way) over half way between,
     straight down onto 150 over its place */
  const bp = 'Задняя стенка правой колонны', P = (seek(2.7), one(bp).p), U = (seek(2.1), one(bp)), Mid = (seek(2.35), one(bp).p), Dn = (seek(2.6), one(bp).p);
  const on = (a, b) => [0, 2].every((j) => Math.abs(a[j] - b[j]) <= 1);   // (whole mm: ±1)
  assert.ok(on(U.p, U.to) && U.p[1] > U.to[1] && on(Dn, P) && Dn[1] > P[1], JSON.stringify([U, Dn, P]));
  assert.ok([0, 1, 2].every((j) => Math.abs(Mid[j] - (U.to[j] + P[j]) / 2 - (j === 1 ? 300 : 0)) <= 1), JSON.stringify([U.to, Mid, P]));
  seek(2.85); const d = sub(one('Задняя стенка правой колонны').p, (seek(4), one('Задняя стенка правой колонны').p));
  assert.ok(d[1] > 0 && d[1] < 150 && d[0] === 0 && d[2] === 0, 'sliding in: ' + d);
  /* the bottom with the plinth: put together 150 over its place (it comes in from the front: lying, from above), the plinth into it from
     150 toward the viewer (standing: from below); then down as one */
  assert.deepStrictEqual(rel('Дно правой колонны', 6, 10), [0, 150, 0]);
  assert.deepStrictEqual(rel('Цоколь правой колонны', 6.7, 10), [0, 150, 150]);
  assert.deepStrictEqual([rel('Дно правой колонны', 9.5, 12), rel('Цоколь правой колонны', 9.5, 12)], [[0, 75, 0], [0, 75, 0]]);
  seek(9.5); assert.deepStrictEqual([st().step, st().stage], ['Дно правой колонны (в сборе)', 0]);
  // the shelves: a caravan ({caravan}: one step, 3 segments for 5) — each off its heap 0.3 after the one before
  const shelves = (t) => (seek(t), of('right').filter((b) => b.n === 'Полка правой колонны' && !b.heap).length);
  assert.deepStrictEqual([13.2, 13.5, 13.8, 14.1, 14.4].map(shelves), [1, 2, 3, 4, 5]);
  assert.deepStrictEqual([13, 15.9, 17].map((t) => (seek(t), st().step)), ['Полка правой колонны ×5', 'Полка правой колонны ×5', 'Крышка правой колонны']);
  /* stood up where it is put together ({stand}): half way over, off the floor; up — as it stands, on the floor, where it lay; the
     cladding onto it there, on its dowels from behind (+z): 150 behind at 0.7 */
  seek(28.5); assert.ok(st().step === 'Поднять стоймя' && !piece(of('right').filter((b) => !b.heap), [[0, 1], [1, 1], [2, 1]]), 'turning');
  assert.ok(of('right').filter((b) => !b.heap).every((b) => b.p[1] > 0), 'over the floor');
  /* rolled over onto its back panel first ({stand, onto}), then tipped up: its front (−x) toward the viewer, the side by the bearing wall —
     the cladding's (from behind: +z) — to the left: x → −z, z → x; all the way on the floor (its lowest corner: every 0.05 s), its side
     the lowest, then its back panel */
  const low = () => { const bs = A(() => tt.boards('hall').filter((o) => o.userData.part.u === 'right' && o.position.y > 0
    && o.userData.part.name !== 'Обрамление откоса правое').map((o) => { const q = o.userData.part, Q = o.quaternion;
    return [q.name, o.position.y / MM, [Q.x, Q.y, Q.z, Q.w], [q.x1 - q.x0, q.y1 - q.y0, q.z1 - q.z0]]; }));
    return bs.map(([n, y, q, s]) => { const Q = new Quat(...q); return [n, Math.round(y - s.reduce((t, v, j) => t + v / 2 * Math.abs(Q.rot([0, 1, 0].map((_, k) => +(k === j)))[1]), 0))]; })
      .sort((a, b) => a[1] - b[1])[0]; };
  const lows = [...Array(21)].map((_, k) => (seek(28 + k / 20), low()));
  assert.ok(lows.every(([, y]) => Math.abs(y) <= 1) && lows[0][0] === 'Боковина правой колонны у несущей стены' && lows[12][0] === 'Задняя стенка правой колонны',
    JSON.stringify(lows));
  seek(30); const S = of('right').filter((b) => !b.heap), zs = span(S, 2, (b) => b.s[0]), xr = span(S, 0, (b) => b.s[2]), turn = (v) => [v[2], v[1], -v[0]];
  assert.ok(piece(S, [[2, 1], [1, 1], [0, -1]]) && span(S, 1, (b) => b.s[1])[0] === 0 && zs[0] > front + 100 && zs[1] < heaps - 200, 'standing in its strip');
  const cl = 'Обрамление откоса правое';
  seek(30.7); assert.deepStrictEqual(sub(one(cl).p, S[0].p), turn(sub(one(cl).from, S[0].from).map((v, j) => v - (j === 2 ? 150 : 0))));
  // its way there: from the heaps to the column's left, nothing in its way — 300 up half way (ASM.hump)
  const C0 = (seek(30.7), one(cl).p), Cm = (seek(30.35), one(cl));
  assert.ok([0, 1, 2].every((j) => Math.abs(Cm.p[j] - (Cm.to[j] + C0[j]) / 2 - (j === 1 ? 300 : 0)) <= 1) && C0[0] < xr[0], JSON.stringify([Cm, C0, xr]));
  // onto its place: up and over, turning back, to 150 in front of it at 0.7, in; the left column and the mezzanine still in their heaps
  seek(32.7); assert.ok(of('right').every((b) => sub(b.p, b.from).join() === '0,0,150') && st().stage === 0 && st().step === 'На место', 'in front of its place');
  seek(32.35); const up = of('right').map((b) => sub(b.p, b.from));
  assert.ok(up.every((v) => Math.abs(v[1] - up[0][1]) <= 1) && up[0][1] > 0 && !piece(of('right'), [[0, 1], [1, 1], [2, 1]]), 'carried as one, up, turning: ' + up[0]);
  seek(33); assert.deepStrictEqual([of('right').every(home), heap('left'), heap('mezz')], [true, true, true]);
  /* the left column: lying on its side (its base: the side by the opening, its outer face down), its top toward the wall: standing
     x → −y, y → −z, z → x; it stands up on its way to its place */
  seek(47); const L = of('left');
  assert.ok(piece(L, [[2, 1], [0, -1], [1, -1]]), 'lying as one');
  assert.deepStrictEqual([span(L, 1, (b) => b.s[0])[0], Math.round(one('Боковина левой колонны').p[1] - one('Боковина левой колонны').s[0] / 2),
    span(L, 2, (b) => b.s[1])[1] <= heaps - 200], [0, 0, true], 'on its base, on the floor, in the strip');
  /* standing up there (the right column where it is put together, the left one before it goes onto its place): all the way in its strip
     (its box: lying and at each 1/20 of standing up — timeline.js), every 0.05 s; its boards off their heaps, along z turned as they are */
  const ext = (u) => A((u) => tt.boards('hall').filter((o) => o.userData.part.u === u && o.position.distanceTo(o.userData.lay.to) > 1e-6)
    .map((o) => { const q = o.userData.part, Q = o.quaternion; return [o.position.z / MM, [Q.x, Q.y, Q.z, Q.w], [q.x1 - q.x0, q.y1 - q.y0, q.z1 - q.z0]]; }), u)
    .map(([c, q, s]) => { const Q = new Quat(...q), e = s.reduce((t, v, i) => t + v / 2 * Math.abs(Q.rot([0, 1, 2].map((m) => +(m === i)))[2]), 0); return [c - e, c + e]; })
    .reduce((r, [a, b]) => [Math.min(r[0], a), Math.max(r[1], b)], [Infinity, -Infinity]).map(Math.round);
  const out = [['right', 28], ['left', 47]].flatMap(([u, t0]) => [...Array(21)].map((_, i) => (seek(t0 + i / 20), [u, t0 + i / 20, ext(u)])))
    .filter(([, , [a, b]]) => a < front + 100 - 1 || b > heaps - 200 + 1);
  assert.deepStrictEqual(out, [], 'standing up: out of its strip (' + [front + 100, heaps - 200] + ')');
  seek(47.5); assert.deepStrictEqual([st().stage, st().step], [1, 'Поднять стоймя']);
  seek(48); assert.ok(piece(of('left'), [[0, 1], [1, 1], [2, 1]]) && span(of('left'), 1, (b) => b.s[1])[0] === 0, 'standing');
  seek(49); assert.ok(of('left').every(home) && heap('mezz'));
  /* the mezzanine: on its bottom, as it stands, in the strip; up onto the columns; its false panel with its strip and doors in their heap
     till they go on there (the strip first, from the front onto the box's side: then the panel onto it) */
  seek(81); const M = of('mezz').filter((b) => !b.heap);
  assert.ok(piece(M, [[0, 1], [1, 1], [2, 1]]) && span(M, 1, (b) => b.s[1])[0] === 0 && span(M, 2, (b) => b.s[2])[1] <= heaps - 200, 'on its bottom');
  assert.deepStrictEqual(of('mezz').filter((b) => b.heap).map((b) => b.n).sort(), ['Планка фальш-панели антресоли', 'Фальш-панель антресоли', 'Фасад антресоли', 'Фасад антресоли', 'Фасад антресоли правый']);
  seek(83); assert.ok(M.every((b) => home(one(b.n)) || b.n.startsWith('Фасад')) && one('Фальш-панель антресоли').heap && one('Планка фальш-панели антресоли').heap, 'up');
  assert.deepStrictEqual(sub((seek(83.7), one('Планка фальш-панели антресоли').p), one('Планка фальш-панели антресоли').from), [0, 0, 150]);
  assert.deepStrictEqual(sub((seek(87.7), one('Фальш-панель антресоли').p), one('Фальш-панель антресоли').from), [0, 0, 150]);
  assert.deepStrictEqual([st().stage, st().step], [3, 'Фальш-панель антресоли']);
  // the carcasses lying side by side: none over another's
  const xs = [[R, (b) => b.s[0]], [L, (b) => b.s[2]], [M, (b) => b.s[0]]].map(([bs, s]) => span(bs, 0, s)).sort((a, b) => a[0] - b[0]);
  assert.ok(xs.every((r, i) => !i || r[0] > xs[i - 1][1]), JSON.stringify(xs));
  // nothing under the floor all the way
  for (let t = 0; t <= 100; t += .25) { seek(t); assert.ok(at().every((b) => b.p[1] > 0), 't ' + t); }
  // going: ASM.s a segment; paused it stays; at the end it stops; again — from the start (the camera not following: nothing to wait for)
  A(() => { VIEWS.hall.assembly.stop(); VIEWS.hall.assembly.follow(false); VIEWS.hall.assembly.play(); }); p.tick(30);
  assert.deepStrictEqual([st().play, +st().t.toFixed(3)], [true, 0.48]);
  api('pause'); p.tick(30); assert.deepStrictEqual([st().play, +st().t.toFixed(3)], [false, 0.48]);
  api('play'); p.tick(6400); assert.deepStrictEqual([st().play, st().t, st().stage], [false, 100, 3]);
  api('play'); p.tick(1); assert.ok(st().play && st().t < .1, 'from the start');
  api('stop'); p.tick(1); assert.deepStrictEqual([st().play, st().t, at().every((b) => b.heap)], [false, 0, true]);
  api('follow', true);
  // the size under the cursor: only a board in its heap
  const c = p.document.getElementById('c'), move = () => c.dispatch('pointermove', { pointerId: 1, clientX: 300, clientY: 200, pointerType: 'mouse' });
  A(() => { const m = tt.board('hall', 'Боковина правой колонны у несущей стены');
    m.isLine = m.isSprite = false; ray.intersectObjects = () => [{ object: m, point: m.position }]; });
  const hover = () => A(() => !!tt.lay('hall').userData.hover);
  move(); assert.strictEqual(hover(), true, 'in its heap');   // (the base: its segment the first)
  seek(.5); assert.strictEqual(hover(), false, 'off it: gone'); move(); assert.strictEqual(hover(), false, 'off its heap');
  // the layout put away: the boards from where they are to their places, the assembled ones stay on them; then back to the start, cut again
  seek(36); hq('#h-layout').click(); p.tick(1);
  assert.ok(of('right').every((b) => !b.heap && sub(b.p, b.from).every((d) => Math.abs(d) <= 1)), 'on their places');
  p.tick(100); assert.deepStrictEqual(st(), { t: 0, n: 0, play: false, stage: -1, step: null });
  assert.notStrictEqual(A(() => tt.fur('hall').clip[1].constant), 100, 'cut at the walls again');
  // a rebuilt cabinet, away from the hall: back to the start
  hq('#h-layout').click(); p.tick(100); seek(5);
  const e = hq('[data-p="N"]'); e.value = '3'; e.dispatch('input'); p.tick(1); assert.strictEqual(st().t, 0, 'rebuilt');
  seek(5); A(() => showView('plan')); p.tick(); assert.deepStrictEqual(st(), { t: 0, n: 0, play: false, stage: -1, step: null }, 'away from the hall');
  // two boxes: the bigger one up, then the smaller; at the end the cabinet as it stands
  A(() => showView('hall')); p.tick(); twoBoxes(p); hq('#h-layout').click(); p.tick(100);
  assert.deepStrictEqual(api('stages').slice(2).map((g) => g.name), ['Большая антресоль', 'Малая антресоль', 'Фасады антресоли']);
  seek(st().n); assert.ok(at().every(home), 'two boxes: as it stands');
  // no motion (reduce): a board on its place once its segment is over
  const r = runPage(PAGES.app, { parentWin: { appView: 'hall' }, reduce: true }); r.tick();
  r.document.querySelector('[data-panel="hall"]').querySelector('#h-layout').click(); r.tick(2);
  const back = (t) => { r.run((t) => VIEWS.hall.assembly.seek(t), t); r.tick(1); return r.run(() => { const m = tt.board('hall', 'Обрамление откоса правое'),
    L = m.userData.lay;
    return [L.to, L.from].map((v) => ['x', 'y', 'z'].every((k) => tt.mm(m.position[k] - v[k]) === 0)); }); };
  assert.deepStrictEqual([back(30.5), back(30.99), back(31), back(33)], [[true, false], [true, false], [false, false], [false, true]]);
});

check('раскладка: в покое ряды кучек вплотную, без места под сборку между ними; ▶ — разъезжаются (сборка ждёт), ■ — съезжаются; перемотка — сразу', () => {
  const open = (v) => { const p = runPage(PAGES.app, { parentWin: { appView: v } }); p.tick();
    p.document.querySelector(`[data-panel="${v}"]`).querySelector(`#${v[0]}-layout`).click(); p.tick(200); return p; };
  const shifts = (p, v) => p.run((v) => [...tt.lay(v).userData.shift].map(([u, d]) => [u, ...['x', 'y', 'z'].map((k) => tt.mm(d[k]))]), v);
  // the hall: one row — nothing moves, nothing to wait for
  const h = open('hall');
  assert.ok(shifts(h, 'hall').every(([, ...d]) => d.every((x) => x === 0)), 'one row: as it was');
  h.run(() => { VIEWS.hall.assembly.follow(false); VIEWS.hall.assembly.play(); }); h.tick(2);   // (nor for the camera)
  assert.ok(h.run(() => VIEWS.hall.assembly.state().t) > 0, 'one row: no waiting');
  // the bathroom: its second row — nearer the first by the strip (z only), the first where it was
  const p = open('bath'), api = (k, ...a) => p.run((k, a) => VIEWS.bath.assembly[k](...a), k, a), t = () => api('state').t;
  const rows = p.run(() => { const S = tt.lay('bath').userData.shift, by = new Map();
    tt.lay('bath').userData.labels.forEach((s) => by.set(s.userData.u, tt.mm(S.get(s.userData.u).z))); return [...by]; });
  const moved = rows.filter(([, z]) => z > 0);
  assert.ok(moved.length >= 2 && moved.length < rows.length && new Set(moved.map(([, z]) => z)).size === 1 &&
    shifts(p, 'bath').every(([, x, y]) => x === 0 && y === 0), 'the second row nearer: ' + JSON.stringify(rows));
  /* how far each heap is from its place for putting together (along its shift; 0: there, 1: close), the same for its boards in it, its
     name, its fittings' heap — none off it */
  const off = () => p.run(() => { const g = tt.lay('bath'), S = g.userData.shift, r = new Set();
    const of = (o, u, at) => { const d = S.get(u), l = d.length(), w = at.clone().sub(o.position); if (l < 1e-9) return;
      r.add(+((w.x * d.x + w.y * d.y + w.z * d.z) / l / l).toFixed(3)); };
    tt.boards('bath').filter((o) => o.position.distanceTo(tt.heapAt(o)) < 1e-6).forEach((o) => of(o, o.userData.part.u, o.userData.lay.to));
    g.userData.labels.forEach((s) => of(s, s.userData.u, s.userData.base)); g.userData.fitHeaps.forEach((h) => of(h.grp, h.u, h.grp.userData.base));
    return [...r]; });
  assert.deepStrictEqual(off(), [1], 'at rest: close');
  // ▶: at the start while they spread (LAY.glide), then on — spread
  api('play'); let f = 0; while (t() === 0 && f < 100) { p.tick(1); f++; }
  assert.ok(f >= 28 && f <= 40, 'waits for them: ' + f); assert.deepStrictEqual(off(), [0], 'going: spread');
  // ■: close again, over LAY.glide; a seek off the start — spread at once
  api('stop'); p.tick(10); const mid = off(); p.tick(30);
  assert.ok(mid.length === 1 && mid[0] > 0 && mid[0] < 1, 'on their way back ' + mid); assert.deepStrictEqual(off(), [1], 'back: close');
  api('seek', 5); p.tick(1); assert.deepStrictEqual(off(), [0], 'a seek: spread at once');
});
