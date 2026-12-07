// «Раскладка» и «Рентген» (src/js/rooms/common.js: roomLayout)
const { round, matches, runPage, PAGES, check, vec, twoBoxes, assert } = require('../harness');

check('прихожая: «Раскладка» — детали на полу по изделиям, стены и двери на месте, остальное убрано; повторное нажатие и уход из вкладки собирают шкаф', () => {
  const p = runPage(PAGES.app, { parentWin: { appView: 'hall' } }); p.tick();
  twoBoxes(p);
  const btn = p.document.querySelector('[data-panel="hall"]').querySelector('#h-layout');
  const cam0 = vec(p, 'goalT');
  // what is on screen: the cabinet's own boards, the layout, the walls, the doors, the tool box, the dimensions
  const seen = () => p.run(() => {
    const f = tt.fur('hall'), m = f.model, g = tt.lay('hall');
    return { cab: m.children.filter((o) => o !== f.extra && o !== f.dims && o !== f.foot && o !== g).some((o) => o.visible), lay: !!g,
      walls: wallGroup.visible, doors: doorGroup.visible, box: f.extra.visible, dims: f.dims.visible };
  });
  btn.click(); p.tick(100);
  assert.strictEqual(btn.getAttribute('aria-pressed'), 'true');
  assert.deepStrictEqual(seen(), { cab: false, lay: true, walls: true, doors: true, box: true, dims: false });
  // «Стены и двери» off before it: none in it either
  const tw = p.document.querySelector('[data-panel="hall"]').querySelector('#h-tWall'); btn.click(); p.tick(100);
  tw.checked = false; tw.dispatch('change'); btn.click(); p.tick(100);
  assert.deepStrictEqual(seen(), { cab: false, lay: true, walls: false, doors: false, box: false, dims: false });
  btn.click(); p.tick(100); tw.checked = true; tw.dispatch('change'); btn.click(); p.tick(100);
  // the panel without what the layout has no use for: the fronts, the walls, the cameras, the walls' colour; the rest stays
  const hp = p.document.querySelector('[data-panel="hall"]'), off = (s) => matches(hp.querySelector(s), '[data-laid] .lay-off ' + s);
  const gone = ['[data-door]', '#h-tDims', '#h-tFits', '#h-tWall', '[data-wm]', '#hWh', '#hFrameSd', '[data-cams]', '#wcs', '#wEdge'];
  const kept = ['#h-layout', '#h-xray', '#h-tMezzOne', '#h-sizesBox', '#h-cut', '#Laz', '#wFly'];
  assert.deepStrictEqual([gone.filter((s) => !off(s)), kept.filter(off)], [[], []]);
  // every board once, lying on the floor (its thinnest side up); the heaps' names; each heap apart from the next, no board over another
  const r = p.run(() => {
    const f = tt.fur('hall'), g = tt.lay('hall'), ms = g.children.filter((o) => o.userData.lay);
    const ps = f.current.parts, foot = (o) => {
      const q = o.userData.part, d = [q.x1 - q.x0, q.y1 - q.y0, q.z1 - q.z0], ax = o.userData.lay.ax, c = o.position;
      // its size along x, z and up, from where its own sides turned
      const along = (k) => d[ax.findIndex((a) => a[k] !== 0)], w = along(0), dz = along(2);
      return { u: q.u, x0: tt.mm(c.x) - w / 2, x1: tt.mm(c.x) + w / 2, z0: tt.mm(c.z) - dz / 2, z1: tt.mm(c.z) + dz / 2, y: tt.mm(c.y), t: along(1),
        thin: Math.min(...d) === along(1), stands: d.indexOf(Math.min(...d)) !== 1, up: ax[1] };
    };
    return { n: ps.length, all: ps.every((q) => ms.some((o) => o.userData.part === q)), boards: ms.map(foot),
      labels: g.userData.labels.filter((s) => s.visible).length };
  });
  assert.strictEqual(r.boards.length, r.n); assert.ok(r.all);
  assert.ok(r.boards.every((b) => b.thin && Math.abs(b.y - b.t / 2) <= 1), 'on the floor, the thinnest side up');
  // a standing board as if the cabinet were tipped back: its up away from the viewer (−z), its bottom toward them
  assert.ok(r.boards.filter((b) => b.stands).every((b) => b.up.join() === '0,0,-1'));
  assert.ok(r.boards.filter((b) => !b.stands).every((b) => b.up.join() === '0,1,0'), 'a flat one stays face up');
  assert.deepStrictEqual([...new Set(r.boards.map((b) => b.u))], ['left', 'right', 'mezz', 'mezzR']);
  assert.strictEqual(r.labels, 4);
  // the reveals' cladding with what it lines: the right board with its column, the top one with the bigger mezzanine box (the left
  // reveal is the left column's side)
  assert.deepStrictEqual(p.run(() => tt.fur('hall').current.parts.filter((q) => /^Обрамление/.test(q.name)).map((q) => [q.name, q.u])),
    [['Обрамление откоса правое', 'right'], ['Обрамление откоса верхнее', 'mezz']]);
  const over = (a, b) => a.x0 < b.x1 - 1 && b.x0 < a.x1 - 1 && a.z0 < b.z1 - 1 && b.z0 < a.z1 - 1;
  assert.ok(r.boards.every((a, i) => r.boards.every((b, j) => i === j || !over(a, b))), 'no board over another');
  const span = (u) => { const bs = r.boards.filter((b) => b.u === u); return [Math.min(...bs.map((b) => b.x0)), Math.max(...bs.map((b) => b.x1))]; };
  const order = ['left', 'right', 'mezz', 'mezzR'].map(span);
  order.slice(1).forEach((s, i) => assert.ok(s[0] - order[i][1] >= 299, 'the heaps 300 apart'));
  assert.notDeepStrictEqual(vec(p, 'goalT'), cam0, 'the camera over the layout');
  // «Фасады» while laid out: the cabinet's fronts stay away (they are on the floor)
  ['open', 'hidden', 'closed'].forEach((k) => { p.document.querySelector('[data-panel="hall"]').querySelector(`[data-door="${k}"]`).click(); p.tick();
    assert.strictEqual(seen().cab, false, '«Фасады» ' + k); });
  // again: the boards fly back, the cabinet and the rest come back, the camera goes back
  btn.click(); p.tick(100);
  assert.deepStrictEqual(seen(), { cab: true, lay: false, walls: true, doors: true, box: true, dims: true });
  assert.deepStrictEqual(gone.filter(off), [], 'the panel whole again');
  assert.deepStrictEqual(vec(p, 'goalT'), cam0);
  // the mezzanine in one box: one heap of it
  const one = p.document.querySelector('[data-panel="hall"]').querySelector('#h-tMezzOne'); one.checked = true; one.dispatch('change');
  btn.click(); p.tick(100);
  assert.deepStrictEqual(p.run(() => tt.lay('hall').userData.labels.map((s) => s.userData.name)),
    ['Левая колонна', 'Правая колонна', 'Антресоль']);
  // the cursor over a board, once all of them lie: its name and sizes over it, as in the cut list; off it — gone
  const c = p.document.getElementById('c'), move = (type = 'pointermove', pointerType = 'mouse') => c.dispatch(type, { pointerId: 1, clientX: 300, clientY: 200, pointerType });
  // the board's name, the texts of its dimension lines and where they are: their labels, mm from the board's middle on the floor
  const dims = () => p.run(() => { const d = tt.lay('hall').userData.hover;
    if (!d) return null; const m = d.userData.of, c = m.userData.lay.to;
    return [m.userData.part.name, d.userData.texts, d.children.filter((o) => o.userData.ar).map((s) => [s.position.x - c.x, s.position.y, s.position.z - c.z].map(tt.mm))]; });
  const point = (name) => p.run((name) => { const g = tt.lay('hall');
    const m = g.children.find((o) => o.userData.lay && o.userData.part.name === name); m.isLine = m.isSprite = false;   // (the stub's mesh is anything)
    ray.intersectObjects = () => [{ object: m, point: m.position }]; }, name);
  point('Задняя стенка правой колонны'); move();
  // (the panel stands on the feet: the column's height less theirs)
  const H = p.run(() => tt.fur('hall').current.Hb - tt.fur('hall').current.FL), D = p.run(() => tt.fur('hall').current.Dc), T = 16;
  // outside it, 60 off its edges at its top's height: the length by its left edge, the width in front of it; no thickness
  // (the back panel stands between the column's sides: Dc − T wide)
  // (whole mm: half of an odd length — either way)
  const dm = dims(), zl = dm[2][1][2];
  assert.ok(Math.abs(zl - (H / 2 + 60)) <= 0.5, `the length's line ${zl}`); dm[2][1][2] = H / 2 + 60;
  assert.deepStrictEqual(dm, ['Задняя стенка правой колонны', [H, D - T].map(String), [[-(D - T) / 2 - 60, T + 2, 0], [0, T + 2, H / 2 + 60]]]);
  /* its name under its heap's: one label — the heap's, a second line (smaller, grey; its first line where it was); the other heaps'
     — their names only; another heap's board — under that one's; off the boards — none */
  const notes = () => p.run(() => tt.lay('hall').userData.labels.filter((s) => s.userData.note)
    .map((s) => [s.userData.text, s.userData.note, tt.mm(s.position.z), +(1 - s.center.y).toFixed(3)]));
  const z = p.run(() => tt.mm(tt.lay('hall').userData.labels.find((s) => s.userData.name === 'Правая колонна').position.z));
  assert.deepStrictEqual(notes(), [['Правая колонна', 'Задняя стенка правой колонны', z, 0.33]]);   // (anchored: its first line's middle, 70 / 106 down)
  /* the heap's name not moved by its board's under it (wider): across, its middle as far from the label's place as before — both lines
     in the plate's middle (canvas: what is drawn where, harness.js) */
  const mid = () => p.run(() => { const s = tt.lay('hall').userData.labels.find((l) => l.userData.name === 'Правая колонна'), c = s.material.map.image;
    return [c.drawn.length, c.drawn.find((d) => d.text === 'Правая колонна').x - c.width * s.center.x]; });   // (px of the plate: its first line as high either way)
  const m1 = mid(); p.run(() => { ray.intersectObjects = () => []; }); move(); const m0 = mid();
  assert.deepStrictEqual([m1[0], m0[0], m1[1]], [2, 1, m0[1]], 'the heap\'s name where it was');
  point('Задняя стенка правой колонны'); move();
  point('Задняя стойка левой колонны'); move();
  assert.deepStrictEqual(notes().map((n) => n.slice(0, 2)), [['Левая колонна', 'Задняя стойка левой колонны']]);
  point('Задняя стенка правой колонны'); move();
  // the board itself shows through (its own copies of the finish, the others' stay); off it — solid again, the same finish as before
  const look = () => p.run(() => { const g = tt.lay('hall'), ms = g.children.filter((o) => o.userData.lay);
    const m = ms.find((o) => o.userData.part.name === 'Задняя стенка правой колонны'), other = ms.find((o) => o !== m && o.userData.part.mat === 'carcass');
    return { see: m.material.every((x) => x.transparent === true && x.opacity === 0.5 && x.depthWrite === false), own: m.material.every((x) => !other.material.includes(x)),
      solid: !m.userData.solid }; });
  assert.deepStrictEqual(look(), { see: true, own: true, solid: false });
  p.run(() => { ray.intersectObjects = () => []; }); move(); assert.strictEqual(dims(), null, 'off the boards'); assert.deepStrictEqual(notes(), [], 'no name under the heaps');
  assert.deepStrictEqual(look(), { see: false, own: false, solid: true });
  point('Полка правой колонны'); move('pointerup', 'touch'); assert.deepStrictEqual(dims()[0], 'Полка правой колонны', 'a finger: the board tapped');
  move('pointerleave', 'touch'); assert.ok(dims(), 'a finger lifted keeps it');
  move('pointerleave'); assert.strictEqual(dims(), null, 'the cursor left the scene');
  // putting it together takes it away
  point('Задняя стенка правой колонны'); move(); btn.click(); p.tick(); assert.strictEqual(dims(), null);
  btn.click(); p.tick(100);
  // away from the hall: put together at once, the button off
  p.run(() => showView('plan')); p.tick();
  assert.strictEqual(btn.getAttribute('aria-pressed'), 'false');
  assert.strictEqual(hp.hasAttribute('data-laid'), false);
  assert.strictEqual(p.run(() => !!tt.lay('hall')), false);
  assert.strictEqual(p.run(() => wallGroup.visible), true);
  // back in the hall: the camera as it was before the layout, not over it
  p.run(() => showView('hall')); p.fly();
  assert.deepStrictEqual(vec(p, 'goalT'), cam0);
});

check('прихожая: «Раскладка» — тени солнца на всю раскладку (квадрат больше комнатного), собрали — снова комнатный', () => {
  const p = runPage(PAGES.app, { parentWin: { appView: 'hall' } }); p.tick();
  const btn = p.document.querySelector('[data-panel="hall"]').querySelector('#h-layout');
  // the square's half (mm) as aimed, the view's; the farthest corner of a laid-out board from where the sun aims
  const sun = () => p.run(() => {
    const s = VIEWS.hall.sun(), [ox, oz] = ROOMS.find((r) => r.id === 'hall').origin, c = [s.x / MM - ox, s.y / MM, s.z / MM - oz], g = tt.lay('hall');
    // (a board lying is along the room's axes: its sides turned — lay.ax; its corner farthest from the aim)
    const far = g ? Math.max(...g.children.filter((o) => o.userData.lay).map((o) => { const q = o.userData.part, h = [q.x1 - q.x0, q.y1 - q.y0, q.z1 - q.z0];
      return Math.hypot(...['x', 'y', 'z'].map((k, j) => Math.abs(tt.mm(o.position[k]) - c[j]) + o.userData.lay.ax.reduce((s, a, i) => s + Math.abs(a[j]) * h[i] / 2, 0))); })) : 0;
    return { half: Math.round(sunHalf / MM), view: Math.round(s.half / MM), far: Math.round(far) };
  });
  assert.deepStrictEqual(sun(), { half: 3000, view: 3000, far: 0 });
  btn.click(); p.tick(200);
  const s = sun();
  assert.ok(s.half === s.view && s.half > 3000 && s.far <= s.half, JSON.stringify(s));
  btn.click(); p.tick(200);
  assert.deepStrictEqual(sun(), { half: 3000, view: 3000, far: 0 });
});

check('прихожая: «Рентген» — все детали полупрозрачные на месте и в раскладке, опоры нет; запоминается, вне прихожей выключен', () => {
  const storage = new Map();
  const open = () => { const p = runPage(PAGES.app, { storage, parentWin: { appView: 'hall' } }); p.tick(); return p; };
  let p = open();
  const hq = (s) => p.document.querySelector('[data-panel="hall"]').querySelector(s);
  /* the cabinet's boards, however deep (on the spot and laid out): how many, how many see-through — their own copies of the finish,
     0.5, no depth write; the feet's pucks solid */
  const see = () => p.run(() => {
    const m = tt.fur('hall').model, bs = [], walk = (o) => { if (o.userData.part && o.material) bs.push(o); o.children.forEach(walk); }; walk(m);
    const thru = (o) => !!o.userData.solid && o.material.every((x) => x.transparent === true && x.opacity === 0.5 && x.depthWrite === false);
    return { n: bs.length, thru: bs.filter(thru).length,
      pucks: m.children.filter((o) => o.geometry && o.geometry.args && o.geometry.args[3] === 6).every((o) => o.material.transparent !== true) };
  });
  assert.strictEqual(hq('#h-xray').getAttribute('aria-pressed'), 'false');
  let r = see(); assert.deepStrictEqual([r.thru, r.pucks], [0, true], 'off at first');
  hq('#h-xray').click();
  r = see(); assert.ok(r.n > 30); assert.deepStrictEqual([r.thru, r.pucks], [r.n, true], 'every board on the spot');
  assert.deepStrictEqual([hq('#h-xray').getAttribute('aria-pressed'), JSON.parse(storage.get('apt-view-hall-v1')).xray], ['true', true]);
  // laid out: the boards on the floor too; the one under the cursor shows its sizes and stays see-through off it
  hq('#h-layout').click(); p.tick(100);
  r = see(); assert.strictEqual(r.thru, r.n, 'laid out');
  const c = p.document.getElementById('c'), move = () => c.dispatch('pointermove', { pointerId: 1, clientX: 300, clientY: 200, pointerType: 'mouse' });
  p.run(() => { const m = tt.lay('hall').children.find((o) => o.userData.lay); m.isLine = m.isSprite = false;
    ray.intersectObjects = () => [{ object: m, point: m.position }]; });
  move(); assert.ok(p.run(() => !!tt.lay('hall').userData.hover), 'its sizes');
  p.run(() => { ray.intersectObjects = () => []; }); move();
  r = see(); assert.strictEqual(r.thru, r.n, 'off it: still see-through');
  // put together: the same; away from the hall all solid, back in it see-through again
  hq('#h-layout').click(); p.tick(100);
  r = see(); assert.deepStrictEqual([r.thru === r.n, p.run(() => !!tt.lay('hall'))], [true, false]);
  p.run(() => showView('plan')); p.tick(); assert.strictEqual(see().thru, 0, 'away from the hall');
  p.run(() => showView('hall')); p.tick(); r = see(); assert.strictEqual(r.thru, r.n, 'back in the hall');
  // a reload: still on; off — every board solid with its own finish back
  p = open(); r = see();
  assert.deepStrictEqual([hq('#h-xray').getAttribute('aria-pressed'), r.thru === r.n], ['true', true], 'kept');
  hq('#h-xray').click(); assert.strictEqual(see().thru, 0, 'off');
});
