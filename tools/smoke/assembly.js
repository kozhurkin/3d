// Сборка шкафа в «Раскладке» (src/js/assembly/): граница модуля, сценарий прихожей, ход по этапам, контуры мест, дорожная карта.
const { runPage, PAGES, check, twoBoxes, Quat, assert } = require('./harness');

check('сборка — одним модулем (src/js/assembly/): в странице от него только assembly', () => {
  const p = runPage(PAGES.app, { parentWin: { appView: 'hall' } }); p.tick();
  // its own names stay in it (a few of each file's; a global const is no window's property: typeof in the page's scope)
  assert.deepStrictEqual(p.run(() => [typeof assembly, Object.keys(assembly).sort(), ['IN', 'PIN', 'ASM', 'I3', 'rotX', 'pre', 'lowAt', 'lying', 'standing', 'riseQ', 'putQ', 'timeline',
    'player', 'geo', 'frame', 'pose', 'arc', 'lifts', 'hump', 'corners', 'outer', 'rotZ', 'axes', 'roadmap', 'slotMat', 'attach', 'asmTimeline', 'ASM_IN',
    'asmLie', 'FIT', 'fitMeshes', 'fitPose', 'axisMat', 'axisLines', 'fitHeaps', 'fitHeapPlan', 'fitHeapsPose', 'padMat', 'fitBlocks', 'fitBlocksOf', 'fitHeapHover',
    'fitLaid', 'reach', 'inHole', 'holesOff', 'fitFrom', 'bodyAxis', 'follow', 'joinAt',
    'SHOT', 'shots', 'box8', 'apex', 'slideLook', 'close', 'marksOf', 'SIGHT', 'sights', 'layoutAt'].filter((k) => (0, eval)('typeof ' + k) !== 'undefined')]),
  ['object', ['attach', 'of', 'scenario', 'timeline'], []]);
  // the cabinet's model has only its scenario's data; the module puts it together once for each built cabinet
  assert.deepStrictEqual(p.run(() => { const c = tt.fur('hall').current, a = assembly.of(c);
    return ['asm' in c, !!c.order && !!c.stages, a === assembly.of(c), assembly.of({ parts: [] })]; }), [false, true, true, null]);
  const e = p.document.querySelector('[data-panel="hall"]').querySelector('#h-tMezzOne'); e.checked = !e.checked; e.dispatch('change');
  assert.strictEqual(p.run(() => { const c = tt.fur('hall').current; return c.order.mezzR ? assembly.of(c).stages.length : -1; }), 9, 'rebuilt: anew (two boxes)');
});

check('прихожая: сценарий сборки — изделие от своей основы, по детали на свои шканты и стяжки, установка по очереди, фасады по месту; без ошибок при любых размерах', () => {
  const p = runPage(PAGES.app, { parentWin: { appView: 'hall' } }); p.tick();
  const hq = (s) => p.document.querySelector('[data-panel="hall"]').querySelector(s);
  /* the stages: a carcass built — its steps (the way each board comes: its pins'; a sub-assembly: its own steps in []; the base stays;
     ↑ — stood up there; a caravan: ×n), put up — its way and the screws into the carcasses there, the boards on their place — their steps */
  const stages = () => p.run(() => { const st = (s) => (s.base ? '' : s.go.join('') + ' ') + s.parts[0].name + (s.caravan ? ' ×' + s.parts.length : '')
    + (s.sub ? ' [' + s.sub.slice(1).map(st).join('; ') + ']' : '');
    const ids = (s) => [...new Set(s.screws.map((f) => f.id))].join(',');
    return assembly.of(tt.fur('hall').current).stages.map((g) => g.kind === 'install' ? [g.name, g.go.join(''), ids(g)]
      : [g.name, ...g.steps.map((s, i) => (g.kind === 'build' && i === g.stand ? '↑ ' : '') + st(s))]); });
  const right = ['Правая колонна', 'Боковина правой колонны у несущей стены', 'z-1 Задняя стенка правой колонны',
    'z-1 Дно правой колонны [y1 Цоколь правой колонны]', 'z-1 Полка правой колонны ×5', 'z-1 Крышка правой колонны',
    'z-1 Фасадная боковина правой колонны', '↑ z1 Обрамление откоса правое'];
  const left = ['Левая колонна', 'Боковина левой колонны',
    'x1 Ребро левой колонны — нижнее ×3',
    'z-1 Лицевая панель левой колонны', 'x1 Задняя стойка левой колонны'];
  const cols = [right, ['Установка правой колонны', 'z-1', ''], left, ['Установка левой колонны', 'z-1', '']];
  const trim = ['z1 Обрамление откоса верхнее'];
  const fronts = ['Фасады антресоли', 'z-1 Планка фальш-панели антресоли', 'z-1 Фальш-панель антресоли', 'z-1 Фасад антресоли', 'z-1 Фасад антресоли', 'z-1 Фасад антресоли правый'];
  const one = 'единый корпус';
  assert.deepStrictEqual(stages(), [...cols, ['Антресоль', 'Дно антресоли — ' + one, 'y-1 Бок антресоли — ' + one, 'y-1 Перегородка антресоли',
    'y-1 Ребро жёсткости антресоли — ' + one, 'z-1 Полка антресоли — левая секция', 'x-1 Полка антресоли — правая секция', 'y-1 Бок антресоли — ' + one,
    `y-1 Ребро жёсткости антресоли — ${one} [y-1 Крышка антресоли — ${one}]`, ...trim],
  ['Установка антресоли', 'z-1', 'confirmat'], fronts]);   // (its bottom's confirmats into the left column's side)
  const box = (b) => ['Дно антресоли — ' + b, 'y-1 Ребро жёсткости антресоли — ' + b, 'x1 Бок антресоли — ' + b, 'x-1 Бок антресоли — ' + b,
    'z-1 Полка антресоли — ' + b, `y-1 Ребро жёсткости антресоли — ${b} [y-1 Крышка антресоли — ${b}]`];
  twoBoxes(p);
  assert.deepStrictEqual(stages().slice(4), [['Большая антресоль', ...box('центральный корпус'), ...trim],
    ['Установка большой антресоли', 'z-1', ''],
    ['Малая антресоль', ...box('правый корпус')], ['Установка малой антресоли', 'z-1', 'connector'], fronts]);   // (the bolts between the boxes)
  // each carcass's own (in the order they are built); what goes in after a board is on its place: the cams' turns, the confirmats, a door's hinges
  assert.deepStrictEqual(p.run(() => { const a = assembly.of(tt.fur('hall').current), ids = (s) => [...new Set(s.screws.map((f) => f.id))].sort();
    const b = a.stages.filter((g) => g.kind === 'build');
    return [b.map((g) => g.u), ids(b[1].steps[3]), ids(b[2].steps[6]), ids(a.stages[8].steps[4]), ids(a.stages[8].steps[0])]; }),
  [['right', 'left', 'mezz', 'mezzR'], ['cam', 'confirmat'], ['cam'], ['hinge'], ['connector']]);   // (the false panel's strip: bolted to the box on its place)
  // no faults however it is made (harness.js: tt.assembly)
  const faults = () => p.run(() => tt.assembly('hall')), set = (k, v) => { const e = hq(`[data-p="${k}"]`); e.value = String(v); e.dispatch('input'); };
  [true, false].forEach((on) => {
    const m = hq('#h-tMezzOne'); m.checked = on; m.dispatch('change'); assert.deepStrictEqual(faults(), [], `одним корпусом: ${on}`);
    [['N', 0], ['N', 8], ['Pl', 50], ['Pl', 120], ['D', 300], ['Gw', 0], ['Gw', 10], ['Gc', 0]].forEach(([k, v]) => { set(k, v); assert.deepStrictEqual(faults(), [], `${k} ${v}`); });
    hq('[data-thick="18"][data-for="TF"]').click(); assert.deepStrictEqual(faults(), [], 'фасады 18');
    hq('[data-thick="16"][data-for="TF"]').click();
  });
  // what it finds in an order or a scenario that cannot be (the cabinet's own, changed; one box)
  const m = hq('#h-tMezzOne'); m.checked = true; m.dispatch('change');
  const bad = p.run(() => { const c = tt.fur('hall').current, J = (v) => JSON.parse(JSON.stringify(v));
    const e = (o, g) => { const O = J(c.order), G = J(c.stages); (o || (() => {}))(O); (g || (() => {}))(G); return assembly.scenario(c.parts, c.fits, c.units, O, G).errors; };
    return [
      e((o) => { o.right.splice(2, 1, 'Дно правой колонны', 'Цоколь правой колонны'); }),   // the plinth after the bottom: up into it, across into the side
      e((o) => { o.right.splice(-3, 1); o.right.splice(3, 0, 'Фасадная боковина правой колонны'); }).slice(0, 2),   // the front side before the shelves
      e((o) => { o.left.splice(0, 0, o.left.splice(2, 1)[0]); o.left.splice(1, 0, o.left.pop()); }).slice(0, 1),   // the back post next to the front
      e((o) => { o.right.pop(); o.right.push('Крышка правой колонны'); }),
      e((o) => { o.right[1] = { p: o.right[1], go: '+x' }; }),
      e((o) => { o.mezz.splice(1, 0, { stand: true }); o.mezz.push({ stand: true }); }),
      e((o) => { o.right.find((s) => s.stand).onto = 'Крышка правой колонны'; }),   // its top: a roll about its long way lays it on its back or side only
      e((o) => { o.mezz.splice(3, 0, { stand: true, onto: 'Бок антресоли — единый корпус' }); }),   // standing on its bottom: rolled — on its side
      e((o) => { o.foo = o.mezz; delete o.mezz; }).filter((t) => !t.startsWith('Фасады')),   // (and so the fronts have nothing to go on)
      e(null, (g) => { g.unshift(g.splice(1, 1)[0]); }),   // put up before built
      e(null, (g) => { g.push(g[1]); }),
      e(null, (g) => { g.splice(3, 1); }),
      e(null, (g) => { g[0].build = 'foo'; }).slice(0, 1),
      e(null, (g) => { g.splice(5, 0, g.pop()); }).filter((t) => t.includes('«Планка')),   // the fronts before the mezzanine is up
      e(null, (g) => { const s = g[6].steps; s.unshift(s.splice(1, 1)[0]); }),   // the false panel before its strip (after it in its stage: no fault)
      e(null, (g) => { g[6].steps.push({ stand: true }); }),
      e((o) => { const i = o.right.findIndex((s) => s.stand); o.right.splice(i - 1, 0, o.right.splice(i, 1)[0]); }).filter((t) => t.includes('опоры')),   // the front side (its feet) onto it standing
      e(null, (g) => { g[5].go = '+y'; }),   // the mezzanine from below: the columns in its way
    ]; }), below = bad.pop();
  const R = 'Правая колонна: ', sh = `${R}«Полка правой колонны» — `, F = 'Фасады антресоли: «Фальш-панель антресоли» — ',
    S = 'Фасады антресоли: «Планка фальш-панели антресоли» — ';
  assert.deepStrictEqual(bad, [
    [`${R}«Цоколь правой колонны» — шканты и стяжки не в одну сторону: -z, +y`],
    [sh + 'шканты и стяжки не в одну сторону: -z, +z', sh + 'на пути «Фасадная боковина правой колонны»'],
    ['Левая колонна: «Задняя стойка левой колонны» — не соединена ни с одной уже стоящей деталью'],
    [`${R}нет детали «Крышка правой колонны»`, `${R}«Обрамление откоса правое» не в порядке сборки`],
    [`${R}«Задняя стенка правой колонны» — по шкантам -z, не +x`],
    ['Антресоль: «стоймя» дважды'],
    [`${R}«стоймя» на «Крышка правой колонны» — перекатом её вниз не положить`],
    ['Антресоль: поднять стоймя нельзя — встав, повёрнуто не только вокруг вертикали'],
    ['Антресоль: нет порядка сборки', 'порядок сборки корпуса «foo», которого нет'],
    ['Установка правой колонны: изделие «Правая колонна» ещё не собрано', 'изделие «Правая колонна» не установлено'],
    ['изделие «Правая колонна» установлено дважды'],
    ['изделие «Левая колонна» не установлено'],
    ['Правая колонна: корпуса «foo» нет'],
    [S + 'не соединена ни с одной уже стоящей деталью', S + 'соединена с «Бок антресоли — единый корпус», которой ещё нет'],
    [F + 'не соединена ни с одной уже стоящей деталью'],
    ['Фасады антресоли: «стоймя» не в порядке корпуса'],
    [`${R}опоры в «Фасадная боковина правой колонны» — она ставится, когда изделие уже стоит`],
  ]);
  // the mezzanine from below: the columns' boards in its way, each once
  assert.ok(below.every((t) => /^Установка антресоли — на пути «.+»$/.test(t)) && new Set(below).size === below.length
    && ['Крышка правой колонны', 'Боковина левой колонны'].every((r) => below.includes(`Установка антресоли — на пути «${r}»`)), below.join('\n'));
});

check('сборка: изделия, соединённые друг с другом, — устанавливаются разом; изделие из одних деталей по месту — без сборки и установки', () => {
  const p = runPage(PAGES.app, { parentWin: { appView: 'hall' } }); p.tick();
  const m = p.document.querySelector('[data-panel="hall"]').querySelector('#h-tMezzOne');
  /* two boxes: both built, then put up as one — their bolts between them in its screws; the smaller onto the bigger where it stands
     («Состыковать»: the bolts after it), then the bigger onto its place with it (the smaller: none of its own) */
  m.checked = false; m.dispatch('change');
  const both = p.run(() => { const c = tt.fur('hall').current, G = JSON.parse(JSON.stringify(c.stages));
    G.splice(G.findIndex((s) => s.install === 'mezz'), 1); G[G.findIndex((s) => s.install === 'mezzR')] = { name: 'Установка антресолей', install: ['mezz', 'mezzR'] };
    const a = assembly.scenario(c.parts, c.fits, c.units, c.order, G), st = a.stages.find((s) => s.name === 'Установка антресолей'), tl = assembly.timeline(a);
    const inner = st.screws.filter((f) => f.part.u !== f.into.u && f.part.u.startsWith('mezz') && f.into.u.startsWith('mezz'));
    const x = tl.units.get('mezz'), y = tl.units.get('mezzR'), segs = tl.names.slice(y.join.i, x.put + 1);
    return { errors: a.errors, u: st.u, us: st.us, inner: [...new Set(inner.map((f) => f.id))], put: [x.put > y.join.i, y.put, y.join.to, x.group],
      names: tl.stages.map((s) => s.name), segs: [segs[0], segs[segs.length - 1]],
      bolts: [...tl.fits].filter(([f]) => inner.includes(f)).every(([, v]) => v.screw.i > y.join.i && v.screw.i < x.put) }; });
  assert.deepStrictEqual(both.errors, []);
  assert.deepStrictEqual([both.u, both.us, both.inner, both.put, both.segs, both.bolts],
    [null, ['mezz', 'mezzR'], ['connector'], [true, -1, 'mezz', ['mezz', 'mezzR']], ['Состыковать', 'На место'], true]);
  assert.deepStrictEqual(both.names.slice(2, 5), ['Большая антресоль', 'Малая антресоль', 'Установка антресолей'], 'a joint putting up: a stage of its own');
  // put up together, joined to none of the others; not built; not there (the cabinet's own stages, changed: e — its scenario's errors)
  const two = p.run(() => { const c = tt.fur('hall').current, e = (g) => { const G = JSON.parse(JSON.stringify(c.stages)); g(G);
    return assembly.scenario(c.parts, c.fits, c.units, c.order, G).errors; };
  return [e((G) => { G.splice(1, 1); G[G.findIndex((s) => s.install === 'left')] = { name: 'Колонны', install: ['right', 'left'] }; }),
    e((G) => { G.splice(2, 1); G[2] = { name: 'Колонны', install: ['left', 'right'] }; }).slice(0, 2), e((G) => { G[1].install = ['right', 'foo']; })[0]]; });
  assert.deepStrictEqual(two, [['Колонны: «Правая колонна» не соединено с остальными', 'Колонны: «Левая колонна» не соединено с остальными'],
    ['Колонны: изделие «Левая колонна» ещё не собрано', 'изделие «Правая колонна» установлено дважды'], 'Установка правой колонны: корпуса «foo» нет']);
  /* one box: the left column board by board on its place, after the mezzanine (its side on the mezzanine's bottom's confirmats) — all of
     it; only some of its boards (the rest not in any order, each once); none of them — not built */
  m.checked = true; m.dispatch('change');
  const lone = p.run(() => { const c = tt.fur('hall').current, e = (k) => { const G = JSON.parse(JSON.stringify(c.stages)), O = JSON.parse(JSON.stringify(c.order));
    G.splice(2, 2); if (k) G.splice(4, 0, { name: 'Левая колонна по месту', steps: O.left.slice(0, k) }); delete O.left;
    return assembly.scenario(c.parts, c.fits, c.units, O, G); }, a = e(9), tl = assembly.timeline(a);
  return [a.errors, tl.stages.map((s) => s.name), [...tl.units.keys()], e(3).errors.filter((t) => t.includes('не в порядке')), e(0).errors]; });
  assert.deepStrictEqual(lone, [[], ['Правая колонна', 'Антресоль', 'Левая колонна по месту', 'Фасады антресоли'], ['right', 'mezz'],
    ['Левая колонна: «Задняя стойка левой колонны» не в порядке сборки'], ['изделие «Левая колонна» не собрано']]);
});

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
  assert.deepStrictEqual([span(R, 1, (b) => b.s[2])[0], zr[1] + 200 + gap, gap > 0, Math.abs(cxR - (label('Правая колонна') - benchR / 2)) <= 1], [0, heaps, true, true]);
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
  assert.ok(up.every((v) => v[1] === up[0][1]) && up[0][1] > 0 && !piece(of('right'), [[0, 1], [1, 1], [2, 1]]), 'carried as one, up, turning: ' + up[0]);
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

/* boards passing through each other all the way of the hall's assembly (one mezzanine box or two): every 0.05 s each laid-out board as
   a box turned (its middle, turn, half sizes standing, mm); a pair deeper in each other than 2 mm along every separating axis (each
   one's own three, their crosses) → Map('a × b' → {t0, t1, step: where it starts, deep: mm at most}) */
function clashes(v, prep) {
  const p = runPage(PAGES.app, { parentWin: { appView: v } }); p.tick();
  if (prep) prep(p);
  p.document.querySelector(`[data-panel="${v}"]`).querySelector(`#${v[0]}-layout`).click(); p.tick(200);
  const n = p.run((v) => VIEWS[v].assembly.state().n, v), out = new Map(), TOL = 2;
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const deep = (a, b) => {   // (how deep along the axis they go least into each other)
    const d = b.c.map((v, j) => v - a.c[j]), r = (o, L) => o.h.reduce((s, h, j) => s + h * Math.abs(dot(o.A[j], L)), 0);
    const axes = [...a.A, ...b.A, ...a.A.flatMap((u) => b.A.map((v) => cross(u, v)))].map((L) => [L, Math.hypot(...L)]).filter(([, l]) => l > 1e-6);
    let m = Infinity; for (const [L, l] of axes) { const u = L.map((v) => v / l); m = Math.min(m, r(a, u) + r(b, u) - Math.abs(dot(d, u))); if (m < TOL) break; }
    return m;
  };
  for (let i = 0; i <= n * 20; i++) {
    const t = i / 20; p.run((v, t) => VIEWS[v].assembly.seek(t), v, t); p.tick(1);
    const [step, bs] = p.run((v) => [VIEWS[v].assembly.state().step, tt.boards(v).map((o) => { const q = o.userData.part, Q = o.quaternion;
      return { n: q.name, c: ['x', 'y', 'z'].map((k) => o.position[k] / MM), q: [Q.x, Q.y, Q.z, Q.w], h: [q.x1 - q.x0, q.y1 - q.y0, q.z1 - q.z0].map((v) => v / 2) }; })], v);
    /* each one's box along the room's axes (lo, hi): two whose boxes overlap less than TOL along one of them go into each other less — deep,
       over the axes that are its least, is no more than along any way */
    bs.forEach((b) => { const Q = new Quat(...b.q); b.A = [[1, 0, 0], [0, 1, 0], [0, 0, 1]].map((v) => Q.rot(v));
      const e = [0, 1, 2].map((j) => b.A.reduce((s, u, k) => s + Math.abs(u[j]) * b.h[k], 0)); b.lo = b.c.map((v, j) => v - e[j]); b.hi = b.c.map((v, j) => v + e[j]); });
    bs.forEach((a, j) => bs.slice(j + 1).forEach((b) => {
      if (Math.min(a.hi[0], b.hi[0]) - Math.max(a.lo[0], b.lo[0]) < TOL || Math.min(a.hi[1], b.hi[1]) - Math.max(a.lo[1], b.lo[1]) < TOL
        || Math.min(a.hi[2], b.hi[2]) - Math.max(a.lo[2], b.lo[2]) < TOL) return;
      const m = deep(a, b); if (m < TOL) return;
      const k = [a.n, b.n].sort().join(' × '), o = out.get(k) || { t0: t, step, deep: 0 }; o.t1 = t; o.deep = Math.max(o.deep, Math.round(m)); out.set(k, o);
    }));
  }
  return out;
}

check('прихожая: сборка — ни одна деталь не проходит сквозь другую, обе антресоли', () => {
  [false, true].forEach((two) => {
    const m = clashes('hall', two && twoBoxes);
    assert.strictEqual(m.size, 0, (two ? 'две антресоли' : 'одна') + ':\n' + [...m].map(([k, o]) => `${o.t0}–${o.t1} с, «${o.step}», ${o.deep} мм: ${k}`).join('\n'));
  });
  // and it finds one: a shelf 30 wider than its place — into the side by 30 once in
  let shelf;
  const m = clashes('hall', (p) => { shelf = p.run(() => { const q = tt.fur('hall').current.parts.find((q) => /^Полка/.test(q.name)); q.x1 += 30; return q.name; }); });
  assert.ok([...m].some(([k, o]) => k.includes(shelf) && o.deep >= 29), [...m.keys()].join('; ') || 'ничего');
});

// the bathroom: its cabinets' layouts (LayT: the tall cabinet with the cladding or a section, LayU: the upper cabinet over a niche or not)
const bathLay = (p, t, u) => { const bq = (s) => p.document.querySelector('[data-panel="bath"]').querySelector(s);
  bq(`[data-for="LayT"][data-lay="${t}"]`).click(); bq(`[data-for="LayU"][data-lay="${u}"]`).click(); p.tick(); };
const LAYS = [[1, 1], [2, 1], [3, 1], [1, 2], [2, 2], [3, 2]];

check('санузел: сценарий сборки — корпуса на ребре (на спине, с задней стенкой — лицом вниз): конфирматы поперёк, ни один из-под пола; ниша и шкаф разом; фасады по месту', () => {
  const p = runPage(PAGES.app, { parentWin: { appView: 'bath' } }); p.tick();
  const look = () => p.run(() => { const a = assembly.of(tt.fur('bath').current), ids = (fs) => [...new Set((fs || []).map((f) => f.id))].sort().join('+');
    return { errors: a.errors, stages: a.stages.map((g) => [g.name, g.kind, g.steps ? g.steps.map((s) => [s.parts[0].name + (s.parts.length > 1 ? ' ×' + s.parts.length : ''),
      s.base ? '' : s.go.join(''), ids(s.pins), ids(s.screws)]) : [g.go.join(''), ids(g.pins), ids(g.screws)]]) }; });
  const box = (nm, ...more) => [['Бок ' + nm, '', '', ''], ['Дно ' + nm, 'z-1', '', 'confirmat'], ['Крышка ' + nm, 'z-1', '', 'confirmat'],
    ['Ребро жёсткости ' + nm + ' ×2', 'z-1', '', 'confirmat'], ...more, ['Бок ' + nm, 'x-1', '', 'confirmat']];
  const door = ['Фасад пенала', 'z-1', '', 'hinge'], X = (n, pins = '', screws = 'confirmat', go = 'x-1') => [n, go, pins, screws];
  // (a carcass's shelves: a caravan — one step)
  const shelf = (nm, n) => [['Полка ' + nm + (n > 1 ? ' ×' + n : ''), 'z-1', '', 'confirmat']];
  const a = look();
  assert.deepStrictEqual(a.errors, []);
  assert.deepStrictEqual(a.stages, [
    ['Нижний корпус пенала', 'build', box('нижнего корпуса пенала', ...shelf('нижнего корпуса пенала', 2), ['Цоколь пенала', 'y1', 'cam+dowel', 'cam+confirmat'])],
    ['Установка нижнего корпуса пенала', 'install', ['z-1', '', '']],
    ['Верхний корпус пенала', 'build', box('верхнего корпуса пенала', ...shelf('верхнего корпуса пенала', 3))],
    ['Установка верхнего корпуса пенала', 'install', ['z-1', '', 'connector']],
    ['Облицовка короба', 'place', [['Планка облицовки короба, нижняя', 'z-1', '', 'connector'], ['Облицовка короба, нижняя (фасад, глухой)', 'z-1', 'cam+dowel', 'cam'],
      ['Планка облицовки короба, верхняя', 'z-1', '', 'connector'], ['Облицовка короба, верхняя (фасад, глухой)', 'z-1', 'cam+dowel', 'cam']]],
    ['Фасады пенала', 'place', [['Цоколь пенала и короба (заподлицо с фасадами)', 'z-1', 'dowel', ''], door, door, door, door]],
    /* (the niche and the upper cabinet from their side at the tall cabinet, the other side along the wall; the niche on its front: its
       boards from behind, its back panel last — the bottom's and the top's confirmats through it from above) */
    ['Ниша над инсталляцией', 'build', [['Бок ниши над инсталляцией', '', '', ''], X('Дно ниши над инсталляцией', '', 'confirmat', 'x1'),
      X('Крышка ниши над инсталляцией', '', 'confirmat', 'x1'), X('Задняя стенка ниши над инсталляцией', '', 'confirmat', 'x1'), ['Бок ниши над инсталляцией', 'z-1', '', 'confirmat']]],
    ['Шкаф над инсталляцией', 'build', [['Бок верхнего шкафа', '', '', ''], X('Дно верхнего шкафа'), X('Крышка верхнего шкафа'), X('Ребро жёсткости верхнего шкафа ×2'),
      X('Полка верхнего шкафа ×2'), ['Бок верхнего шкафа', 'z-1', '', 'confirmat']]],
    // (the upper cabinet on the niche's dowels: between the two — in its pins)
    ['Установка ниши и шкафа над инсталляцией', 'install', ['x-1', 'dowel', '']],
    ['Фасады шкафа над инсталляцией', 'place', [X('Фасад верхнего шкафа', '', 'hinge'), X('Фасад верхнего шкафа', '', 'hinge')]]]);
  /* on its side (no down: its base's outer face on the floor) every carcass would take the confirmats of its boards through that side from
     below (each fitting's kind and board once); a down not on the base — a fault too */
  const flat = p.run(() => { const c = tt.fur('bath').current, O = JSON.parse(JSON.stringify(c.order)); Object.values(O).forEach((o) => { delete o[0].down; });
    const D = JSON.parse(JSON.stringify(c.order)); D.tallU[1] = { ...D.tallU[1], down: '-z' };
    return [assembly.scenario(c.parts, c.fits, c.units, O, c.stages).errors, assembly.scenario(c.parts, c.fits, c.units, D, c.stages).errors]; });
  assert.deepStrictEqual(flat, [['Пенал, нижний корпус: конфирмат в «Бок нижнего корпуса пенала» — снизу, из-под пола',
    // (it lies on that side already)
    'Пенал, нижний корпус: «стоймя» на «Бок нижнего корпуса пенала» — перекатом её вниз не положить',
    'Пенал, верхний корпус: конфирмат в «Бок верхнего корпуса пенала» — снизу, из-под пола', 'Ниша над инсталляцией: конфирмат в «Бок ниши над инсталляцией» — снизу, из-под пола',
    'Шкаф над инсталляцией: конфирмат в «Бок верхнего шкафа» — снизу, из-под пола'],
  ['Пенал, верхний корпус: «Дно верхнего корпуса пенала» — как лежит изделие задаёт только его основа']]);
  // the section (2: open, its lower carcass with no top; 3: its upper one behind a door — the section's door with the tall cabinet's), no niche
  bathLay(p, 3, 2);
  const s = look(), sec = (u) => s.stages.find((g) => g[0] === u)[2];
  assert.deepStrictEqual([s.errors, s.stages.map((g) => g[0])], [[], ['Нижний корпус пенала', 'Установка нижнего корпуса пенала', 'Верхний корпус пенала',
    'Установка верхнего корпуса пенала', 'Нижний корпус секции у короба', 'Установка нижнего корпуса секции', 'Верхний корпус секции у короба', 'Установка верхнего корпуса секции',
    'Фасады пенала и секции', 'Шкаф над инсталляцией', 'Установка шкафа над инсталляцией', 'Фасады шкафа над инсталляцией']]);
  // its cladding onto its left side from the left, once it stands (on its back): its dowels and cams' studs in the side
  assert.deepStrictEqual(sec('Нижний корпус секции у короба').slice(-2), [['Бок нижнего корпуса секции у короба', 'x-1', '', 'confirmat'],
    ['Облицовка короба, нижняя (фасад, глухой)', 'x1', 'cam+dowel', 'cam']]);
  assert.deepStrictEqual(sec('Установка нижнего корпуса секции'), ['z-1', '', 'connector'], 'bolted to the tall cabinet');
  assert.ok(sec('Нижний корпус секции у короба').some(([n]) => n === 'Крышка нижнего корпуса секции у короба'));
  bathLay(p, 2, 2); assert.ok(!look().stages.find((g) => g[0] === 'Нижний корпус секции у короба')[2].some(([n]) => n.startsWith('Крышка')), 'open: no top');
  // no faults in any layout, however it is made (the sliders at their ends)
  const faults = () => p.run(() => tt.assembly('bath'));
  const set = (k, v) => { const e = p.document.querySelector('[data-panel="bath"]').querySelector(`[data-p="${k}"]`); e.value = String(v); e.dispatch('input'); };
  const ends = (k) => { const e = p.document.querySelector('[data-panel="bath"]').querySelector(`[data-p="${k}"]`); return [e.getAttribute('min'), e.getAttribute('max'), e.value]; };
  LAYS.forEach(([t, u]) => { bathLay(p, t, u); assert.deepStrictEqual(faults(), [], `${t}/${u}`);
    ['Gc', 'Gw', 'Hi', 'Du', 'Nu', 'Gap', 'Dm', 'Dt', 'Pl', 'Nh', 'Nb', 'Wc'].forEach((k) => { const [lo, hi, was] = ends(k);
      [lo, hi].forEach((v) => { set(k, v); assert.deepStrictEqual(faults(), [], `${t}/${u} ${k} ${v}`); }); set(k, was); }); });
}, { alone: true });

check('санузел: пенал — на бок перед эксцентриком цоколя (лёжа на спине он снизу), закрутили — стоймя', () => {
  const p = runPage(PAGES.app, { parentWin: { appView: 'bath' } }); p.tick();
  p.document.querySelector('[data-panel="bath"]').querySelector('#b-layout').click(); p.tick(200);
  const r = p.run(() => { const tl = assembly.timeline(assembly.of(tt.fur('bath').current)), x = tl.units.get('tallB'), i = x.up, G = tl.fsegs.find((g) => g.j === i + 1);
    const A = VIEWS.bath.assembly, sh = A.shots()[i + 1], y = A.sight(i + 1, sh.theta, sh.phi);
    return { i, up2: x.up2, names: tl.names.slice(i, i + 4), fits: G && G.ps.map(([f]) => f.id + ' ' + f.part.name), seen: [y.seen, y.n], from: y.from.map(Math.round) }; });
  // the carcass's boards at t: each one's box (mm, the layout's: [lo, hi]; its middle, turn, half sizes), the first side's
  const at = (t) => { p.run((t) => VIEWS.bath.assembly.seek(t), t); p.tick(1);
    return p.run(() => tt.boards('bath').filter((o) => o.userData.part.u === 'tallB').map((o) => ({ n: o.userData.part.name, c: ['x', 'y', 'z'].map((k) => o.position[k] / MM),
      q: [o.quaternion.x, o.quaternion.y, o.quaternion.z, o.quaternion.w], h: ['x', 'y', 'z'].map((k) => (o.userData.part[k + '1'] - o.userData.part[k + '0']) / 2) }))); };
  const box = (b) => { const Q = new Quat(...b.q), A = [[1, 0, 0], [0, 1, 0], [0, 0, 1]].map((v) => Q.rot(v)), e = [0, 1, 2].map((j) => A.reduce((s, u, k) => s + Math.abs(u[j]) * b.h[k], 0));
    return [b.c.map((v, j) => Math.round(v - e[j])), b.c.map((v, j) => Math.round(v + e[j]))]; };
  const [a, m, e] = [r.i + 1, r.i + 1.5, r.i + 1.99].map(at), side = box(a.find((b) => b.n === 'Бок нижнего корпуса пенала'));
  assert.deepStrictEqual(r.names, ['Положить на бок', 'Крепёж', 'Поднять стоймя', 'На место']);
  assert.deepStrictEqual(r.fits, ['cam Цоколь пенала']);
  assert.ok(r.up2 === r.i + 2 && side[1][1] - side[0][1] === 16 && side[0][1] === Math.min(...a.map((b) => box(b)[0][1])), 'on its first side, flat: ' + JSON.stringify(side));
  assert.ok(JSON.stringify(a) === JSON.stringify(m) && JSON.stringify(m) === JSON.stringify(e), 'still while the cam goes in');
  assert.deepStrictEqual([r.seen, r.from], [[1, 1], [1, 0, 0]], 'its hole: from the right, seen');
});

check('санузел: состыковать — шканты между изделиями в деталях первого (на них опускаются остальные), сверху', () => {
  const p = runPage(PAGES.app, { parentWin: { appView: 'bath' } }); p.tick();
  p.document.querySelector('[data-panel="bath"]').querySelector('#b-layout').click(); p.tick(200);
  const r = p.run(() => { const tl = assembly.timeline(assembly.of(tt.fur('bath').current)), A = VIEWS.bath.assembly, S = A.shots(), out = [];
    tl.units.forEach((x) => { if (!x.join) return; const l = tl.lead[x.join.i];
      tl.fsegs.filter((G) => G.k === 'pin' && tl.lead[G.j] === l).forEach((G) => { const y = A.sight(G.j, S[G.j].theta, S[G.j].phi);
        out.push({ to: x.join.to, in: [...new Set(G.ps.map(([f, q]) => q.u))], from: y.from.map(Math.round), seen: y.seen === y.n }); }); });
    return out; });
  assert.deepStrictEqual(r, [{ to: 'niche', in: ['niche'], from: [0, 1, 0], seen: true }]);
});

check('санузел: сборка в «Раскладке» — шкаф над инсталляцией на нишу сверху, потом вместе на место; в конце всё на месте; ни одна деталь не проходит сквозь другую', () => {
  const p = runPage(PAGES.app, { parentWin: { appView: 'bath' } }); p.tick();
  const bq = (s) => p.document.querySelector('[data-panel="bath"]').querySelector(s), api = (k, ...a) => p.run((k, a) => VIEWS.bath.assembly[k](...a), k, a);
  bq('#b-layout').click(); p.tick(200);
  assert.deepStrictEqual(api('stages').map((g) => g.name), ['Нижний корпус пенала', 'Верхний корпус пенала', 'Облицовка короба', 'Фасады пенала',
    'Ниша над инсталляцией', 'Шкаф над инсталляцией', 'Установка ниши и шкафа над инсталляцией', 'Фасады шкафа над инсталляцией']);
  assert.ok(!bq('#b-asm').hidden && bq('#b-asm').querySelectorAll('.asm-stage').length === 8, 'the roadmap in the panel');
  const at = () => p.run(() => tt.boards('bath').map((o) => { const L = o.userData.lay, mm = (v) => ['x', 'y', 'z'].map((k) => tt.mm(v[k])).join();
    return [mm(o.position) === mm(L.from), mm(o.position) === mm(tt.heapAt(o))]; }));
  api('seek', 0); p.tick(1); assert.ok(at().every(([, heap]) => heap), 'at the start: every board in its heap');
  // the upper cabinet onto the niche where it stands: over it, then straight down; from there with it — as they stand at the end
  const j = p.run(() => assembly.timeline(assembly.of(tt.fur('bath').current)).names.indexOf('Состыковать'));
  const rel = (t) => { api('seek', t); p.tick(1); return p.run(() => { const b = (n) => tt.boards('bath').find((o) => o.userData.part.name === n);
    const a = b('Бок ниши над инсталляцией').position, c = b('Бок верхнего шкафа').position; return ['x', 'y', 'z'].map((k) => tt.mm(c[k] - a[k])); }); };
  const end = rel(api('state').n);
  assert.ok(at().every(([home]) => home), 'at the end: the cabinets as they stand');
  const down = rel(j + .9);
  assert.deepStrictEqual([rel(j + 1), rel(j + 1.5), [down[0], down[2]]], [end, end, [end[0], end[2]]]);
  assert.ok(down[1] > end[1] && rel(j + .5)[1] > down[1], 'coming down onto it');
  // every layout: no board through another
  LAYS.forEach(([t, u]) => { const m = clashes('bath', (p) => bathLay(p, t, u));
    assert.strictEqual(m.size, 0, `${t}/${u}:\n` + [...m].map(([k, o]) => `${o.t0}–${o.t1} с, «${o.step}», ${o.deep} мм: ${k}`).join('\n')); });
}, { alone: true });

// the hall laid out («Раскладка»), its seek(t): t segments in, a frame on
function laidHall() {
  const p = runPage(PAGES.app, { parentWin: { appView: 'hall' } }); p.tick();
  p.document.querySelector('[data-panel="hall"]').querySelector('#h-layout').click(); p.tick(100);
  return { p, seek: (t) => { p.run((t) => VIEWS.hall.assembly.seek(t), t); p.tick(1); } };
}

check('прихожая: в «Раскладке» на месте ушедшей из кучки детали — её контур на полу', () => {
  const { p, seek } = laidHall();
  // the boards whose outlines show: name, the outline's place (mm) less where the board lies in its heap
  const slots = () => p.run(() => tt.boards('hall').filter((o) => o.userData.slot.visible)
    .map((o) => { const s = o.userData.slot.position, to = o.userData.lay.to; return [o.userData.part.name, ...['x', 'y', 'z'].map((k) => tt.mm(s[k] - (k === 'y' ? 0 : to[k])))]; }));
  assert.deepStrictEqual(slots(), [], 'all in their heaps');
  seek(6); assert.deepStrictEqual(slots().sort(), [['Боковина правой колонны у несущей стены', 0, 1, 0], ['Дно правой колонны', 0, 1, 0], ['Задняя стенка правой колонны', 0, 1, 0]]);
  seek(100); assert.strictEqual(slots().length, p.run(() => tt.fur('hall').current.parts.length), 'all gone: every place outlined');
  p.run(() => VIEWS.hall.assembly.stop()); p.tick(1); assert.deepStrictEqual(slots(), [], 'back in their heaps');
  seek(100); p.document.querySelector('[data-panel="hall"]').querySelector('#h-layout').click(); p.tick(1); assert.deepStrictEqual(slots(), [], 'the layout going away');
});

check('прихожая: крепёж в сборке — шканты в стоящей доске до подлёта следующей, винты — когда встала, петли с дверью и боком заранее', () => {
  const { p, seek } = laidHall();
  /* each fitting mesh of the laid-out boards (fits.js): its board, its bodies' kinds, when it goes in (none: all along), shown, mm off its place */
  const ms = () => p.run(() => tt.boards('hall').flatMap((o) => o.children.filter((e) => e.userData.fits)
    .map((e) => ({ q: o.userData.part.name, ks: e.userData.fits.map((b) => b.k), at: e.userData.fitAt && e.userData.fitAt.i0, on: e.visible,
      off: ['x', 'y', 'z'].map((k) => tt.mm(e.position[k])) }))));
  // every body of the cabinet's fittings is in one (a foot's puck and pin too: in the scene drawn apart)
  assert.strictEqual(ms().reduce((s, m) => s + m.ks.length, 0), 605);
  /* a cross on a head (a connector's, a cam's housing's cap: dark, a mesh of its own) comes with its head — in the same board, at the same
     time, from as far the same way, on its axis: [how many, how many not so] (a cam's screw's head's too: with the screw, as a pin) */
  assert.deepStrictEqual(p.run(() => { const r = [];
    tt.boards('hall').forEach((o) => { const es = o.children.filter((e) => e.userData.fitAt), A = (b) => 'xyz'.indexOf(b.ax);
      es.forEach((e) => e.userData.fits.filter((b) => b.arm).forEach((x) => r.push(es.some((h) => h !== e && h.userData.fitAt.i0 === e.userData.fitAt.i0
        && h.userData.fitAt.v.join() === e.userData.fitAt.v.join() && h.userData.fits.some((b) => b.cross && b.ax === x.ax
          && b.at.every((v, j) => j === A(b) || Math.abs(v - x.at[j]) < 1e-6))))));
    }); return [r.length, r.filter((x) => !x).length]; }), [4 + 2 * 36, 0]);
  // at the start: none (the feet go in as their carcass lies put together, the hinges as the doors are hung); at the end: all, in place
  const kinds = (xs) => [...new Set(xs.flatMap((m) => m.ks))].sort();
  assert.deepStrictEqual(kinds(ms().filter((m) => m.on)), []);
  assert.ok(ms().filter((m) => m.at == null).every((m) => m.on) && ms().filter((m) => m.at != null).every((m) => !m.on));
  seek(100); assert.ok(ms().every((m) => m.on && m.off.every((v) => v === 0)), 'all in at the end');
  /* each in the step of the board it comes with (not there before): its own, a sub-assembly's coming in as one with it, its carcass's
     onto its place; the steps named by their boards (heads), none «Крепёж» — its pins' segment first in it */
  const own = p.run(() => { const tl = assembly.timeline(assembly.of(tt.fur('hall').current)), bad = [];
    tl.fits.forEach((a, f) => { if (f.id === 'foot') return; const q = a.there === f.part ? f.into : f.part, b = tl.at.get(q), x = tl.units.get(q.u);
      const mine = new Set([b.i, ...b.moves.map((m) => m.i), ...x && x.put >= 0 ? [x.put] : []].map((i) => tl.lead[Math.floor(i)]));
      ['pin', 'screw'].forEach((k) => { if (a[k] && !mine.has(tl.lead[Math.floor(a[k].i)])) bad.push(`${k} ${f.id} ${q.name} ${a[k].i}`); }); });
    const hs = tl.heads.filter((h, i) => tl.lead[i] === i);
    return [bad, hs.filter((h) => h === 'Крепёж'), hs.length, tl.heads.slice(0, 5)]; });
  assert.deepStrictEqual(own, [[], [], 36, ['Боковина правой колонны у несущей стены', 'Задняя стенка правой колонны', null, null, 'Дно правой колонны']]);
  /* each fitting of a step (timeline: fits): a dowel in the board there before the coming one, a cam's screw in the board its thread is in;
     in segments of their own («Крепёж») — the pins right before the coming board's, the rest right after it */
  const r = p.run(() => { const tl = assembly.timeline(assembly.of(tt.fur('hall').current)), bad = [], ids = {};
    tl.fits.forEach((a, f) => { ids[f.id] = (ids[f.id] || 0) + 1; if (f.id === 'foot') return; const A = tl.at.get(a.there), B = tl.at.get(a.there === f.part ? f.into : f.part);
      if (!A || !B) { bad.push('нет на шкале — ' + f.id); return; } if (A.i > B.i) bad.push('«там» позже — ' + f.id);
      if (!!a.pin !== (f.id !== 'confirmat' && f.id !== 'connector') || !!a.screw !== (f.id === 'cam' || f.id === 'confirmat' || f.id === 'connector'))
        bad.push('шкант и винт — ' + f.id);
      const j = B.moves.length ? B.moves[B.moves.length - 1].i : B.i;   // (the coming board's segment, its carcass's onto its place: below)
      [a.pin, a.screw].filter(Boolean).forEach((w) => { if (tl.names[Math.floor(w.i)] !== 'Крепёж') bad.push('не в отрезке крепежа — ' + f.id); });
      if (a.pin && Math.floor(a.pin.i) >= j && f.id !== 'connector') bad.push('шкант не до доски — ' + f.id);
      if (a.screw && a.screw.i < j + 1 && !B.moves.length) bad.push('винт не после доски — ' + f.id); });
    return { bad, ids, js: tl.names.map((n, j) => (n === 'Крепёж' || n === 'Опоры' ? j : -1)).filter((j) => j >= 0) }; });
  assert.deepStrictEqual(r.bad, []);
  assert.deepStrictEqual(Object.keys(r.ids).sort(), ['cam', 'confirmat', 'connector', 'dowel', 'foot', 'hinge']);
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
     onto the side after them, then it goes on (the left door: 88 — its spot, 89 — the cups, 90 — the plates, 91 — on) */
  const door = (t) => { seek(t); return p.run(() => { const o = tt.board('hall', 'Фасад антресоли');
    return { spot: ['x', 'z'].map((k) => tt.mm(o.position[k] - o.userData.lay.to[k])).join(), y: tt.mm(o.position.y), hinge: o.children.filter((e) => e.userData.fitAt && e.visible).length }; }); };
  assert.deepStrictEqual([87.99, 89.5, 90.99].map(door).map((d) => [d.spot, d.hinge > 0]), [['0,0', false], ['0,0', true], ['0,0', true]]);
  assert.ok(door(91.99).spot !== '0,0', 'hung');
  /* the feet: each carcass's in its «Опоры» (a step of its own), its boards all there, right before it stands up — the right column's
     (in its sides: the one by the wall, the front one) at 27, the left one's at 46; each (its insert, pin, puck) into its board's end from 40 out */
  const fa = p.run(() => { const tl = assembly.timeline(assembly.of(tt.fur('hall').current));
    return [...tl.fits].filter(([f]) => f.id === 'foot').map(([f, a]) => { const i = Math.floor(a.screw.i), b = tl.at.get(f.part);
      return [f.part.u, i, tl.names[i], tl.names[i + 1], tl.lead[i] === i, b.i < i]; }); });
  assert.deepStrictEqual([...new Set(fa.map((x) => x.join()))].sort(), ['left,46,Опоры,Поднять стоймя,true,true', 'right,27,Опоры,Поднять стоймя,true,true']);
  assert.deepStrictEqual(fa.map((x) => x[0]).sort(), ['left', 'left', 'right', 'right', 'right', 'right']);
  const feet = () => ms().filter((m) => m.at === 27);
  assert.deepStrictEqual([...new Set(feet().flatMap((m) => m.ks))].sort(), ['insert', 'pin', 'puck']);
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
    [['Левая колонна', 'dowel cam confirmat foot', true, true], ['Правая колонна', 'dowel cam confirmat foot', true, true],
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
  /* each one in its heap — its own bodies (fittingShape: of the same kinds and sizes, none lost; a foot's puck and pin too), put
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
  seek(100); assert.ok(heaps().every(([, , k]) => k === 0), 'all gone');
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
  // each hole has its fitting's body come into it; at the start all shown, at the end none; the feet's — in their carcass's «Опоры» (27, 46)
  const n = p.run(() => VIEWS.hall.assembly.state().n);
  assert.deepStrictEqual(hs().filter((h) => h.off === undefined || h.off === 'всегда'), []);
  seek(0); assert.deepStrictEqual(hs().filter((h) => !h.on), []);
  assert.deepStrictEqual(hs().filter((h) => h.k === 'foot').map((h) => Math.floor(h.off)).sort(), [27, 27, 27, 27, 46, 46]);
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

check('прихожая: дорожная карта сборки в панели — ▶/⏸, ■, этапы точками на линии (к началу этапа), у каждого ползунок, под текущим — его шаги, ' +
  'наведение ничего не подсвечивает; только в «Раскладке»', () => {
  const p = runPage(PAGES.app, { parentWin: { appView: 'hall' } }); p.tick();
  const hq = (s) => p.document.querySelector('[data-panel="hall"]').querySelector(s), st = () => p.run(() => VIEWS.hall.assembly.state());
  const map = hq('#h-asm'), q = (s) => map.querySelector(s), lis = () => map.querySelectorAll('.asm-stage'), now = () => lis().findIndex((l) => l.hasAttribute('data-now'));
  const look = () => lis().map((l) => [l.hasAttribute('data-done'), l.querySelector('.asm-fill').style.height, l.querySelector('.asm-t').value]);
  assert.deepStrictEqual([map.hidden, lis().length, p.document.querySelectorAll('.asm-map').length], [true, 0, 2], 'not laid out: none (and the bathroom\'s)');
  hq('#h-layout').click(); p.tick(100);
  p.run(() => VIEWS.hall.assembly.follow(false));   // (the camera not following: the buttons' time, nothing to wait for)
  // the stages: a dot, the name, a slider as long as it is (segments)
  // (the names: as the sliders' labels have them — the small DOM keeps no text written as markup)
  const names = () => lis().map((l) => l.querySelector('.asm-t').getAttribute('aria-label').replace(/^Ход этапа «(.*)»$/, '$1'));
  assert.deepStrictEqual([map.hidden, map.innerHTML.startsWith('<h3>Сборка</h3>'), names().map((n, i) => [n, lis()[i].querySelector('.asm-t').getAttribute('max')])],
    [false, true, [['Правая колонна', '33'], ['Левая колонна', '16'], ['Антресоль', '34'], ['Фасады антресоли', '17']]]);
  assert.strictEqual(lis()[1].querySelector('.asm-dot').getAttribute('aria-label'), 'К этапу «Левая колонна»');
  /* the steps: each stage's as many as its segments (an item's: its building, then standing up and onto its place), shown under the one
     it is in only, once opened — + done, > it is in or about to start, - to come */
  const steps = () => lis().map((l) => { const o = l.querySelector('.asm-steps');
    return o.hidden ? null : o.querySelectorAll('li').map((li) => (li.hasAttribute('data-done') ? '+' : li.hasAttribute('data-now') ? '>' : '-')).join(''); });
  assert.deepStrictEqual(lis().map((l) => l.querySelectorAll('.asm-sub').length), [12, 7, 12, 5]);
  // (the names: the small DOM keeps no text written as markup — the last two by their buttons' place on the timeline)
  assert.deepStrictEqual(lis()[1].querySelectorAll('.asm-sub').slice(-2).map((b) => p.run((k) => VIEWS.hall.assembly.seek(k) && VIEWS.hall.assembly.state().step,
    +b.dataset.k)), ['Поднять стоймя', 'На место']);
  p.run(() => VIEWS.hall.assembly.stop()); p.tick(1);
  // at the start: the first marked, none open
  assert.deepStrictEqual([now(), look().every(([d, h, v]) => !d && h === '0%' && v === '0'), steps()], [0, true, [null, null, null, null]]);
  // the first one's dot or name: open, still at the start; ■ — closed again
  lis()[0].querySelector('.asm-dot').click(); p.tick(1);
  assert.deepStrictEqual([st().t, steps()], [0, ['>' + '-'.repeat(11), null, null, null]]);
  q('.asm-stop').click(); p.tick(1); assert.deepStrictEqual(steps(), [null, null, null, null], '■: none open');
  lis()[0].querySelector('.asm-name').click(); p.tick(1); assert.deepStrictEqual([st().t, steps()[0]], [0, '>' + '-'.repeat(11)], 'its name');
  q('.asm-stop').click(); p.tick(1);
  /* ▶| — the next step: from the start the first one (the base: 0…1), it waits at its end; again — the next (the back panel: its pins,
     it, its screws: 1…4); from the middle of a step — to its end; a caravan's segments with its pins, a step of three (the bench) and its screws — one step */
  assert.deepStrictEqual(q('.asm-next').getAttribute('aria-label'), 'Следующий шаг');
  q('.asm-next').click(); p.tick(20); assert.deepStrictEqual([st().play, map.hasAttribute('data-play'), steps()[0][0]], [true, true, '>']);
  p.tick(200); assert.deepStrictEqual([st().play, st().t, st().step], [false, 1, 'Крепёж']);
  q('.asm-next').click(); p.tick(400); assert.deepStrictEqual([st().play, st().t, st().step], [false, 4, 'Дно правой колонны']);
  p.run(() => VIEWS.hall.assembly.seek(13.5)); p.tick(1); q('.asm-next').click(); p.tick(300); assert.deepStrictEqual([st().play, st().t, st().step], [false, 16, 'Крепёж']);
  p.run(() => VIEWS.hall.assembly.seek(20)); p.tick(1); q('.asm-next').click(); p.tick(500); assert.deepStrictEqual([st().play, st().t], [false, 27]);
  // ▶ after it: on to the end, as ever
  q('.asm-play').click(); p.tick(30); assert.ok(st().play && st().t > 27.4);
  q('.asm-stop').click(); p.tick(1);
  // ▶: it goes, open, ⏸ on the button, the first slider and line with it; ⏸ — it waits
  q('.asm-play').click(); p.tick(20);
  assert.deepStrictEqual([st().play, map.hasAttribute('data-play'), q('.asm-play').getAttribute('aria-label'), steps()[0]], [true, true, 'Пауза', '>' + '-'.repeat(11)]);
  assert.ok(+lis()[0].querySelector('.asm-t').value === st().t && lis()[0].querySelector('.asm-fill').style.height === +(st().t / 33 * 100).toFixed(1) + '%');
  q('.asm-play').click(); const t0 = st().t; p.tick(20);
  assert.deepStrictEqual([st().play, st().t, map.hasAttribute('data-play'), q('.asm-play').getAttribute('aria-label')], [false, t0, false, 'Собрать']);
  // a dot: to its stage's start — the ones before done (filled, their lines full, their sliders at the end), it marked, its first step under it
  lis()[1].querySelector('.asm-dot').click(); p.tick(1);
  assert.deepStrictEqual([st().t, now(), look()], [33, 1, [[true, '100%', '33'], [false, '0%', '0'], [false, '0%', '0'], [false, '0%', '0']]]);
  assert.deepStrictEqual(steps(), [null, '>' + '-'.repeat(6), null, null]);
  // a step: to its start (the left column onto its place)
  lis()[1].querySelectorAll('.asm-sub')[6].click(); p.tick(1);
  assert.deepStrictEqual([st().t, st().step, now(), steps()[1]], [48, 'На место', 1, '+'.repeat(6) + '>']);
  lis()[1].querySelector('.asm-dot').click(); p.tick(1);
  // a slider held while it goes: it waits there; let go — on
  q('.asm-play').click(); p.tick(1);
  const s2 = lis()[2].querySelector('.asm-t'); s2.dispatch('pointerdown'); s2.value = '11.5'; s2.dispatch('input'); p.tick(5);
  assert.deepStrictEqual([st().t, st().play, now(), s2.value, lis()[2].querySelector('.asm-fill').style.height], [60.5, false, 2, '11.5', '33.8%']);
  s2.dispatch('change'); p.tick(10); assert.ok(st().play && st().t > 60.5, 'on again');
  // paused: a slider moved (the keys) — there, still paused (the right column going onto its place: its stage's last step)
  q('.asm-play').click(); const s0 = lis()[0].querySelector('.asm-t'); s0.value = '32.5'; s0.dispatch('input'); s0.dispatch('change'); p.tick(1);
  assert.deepStrictEqual([st().t, st().play, now(), steps()], [32.5, false, 0, ['+'.repeat(11) + '>', null, null, null]]);
  // ■: back to the start, none open
  q('.asm-stop').click(); p.tick(1);
  assert.deepStrictEqual([st().t, now(), look().every(([d, h]) => !d && h === '0%'), steps()], [0, 0, true, [null, null, null, null]]);
  // a stage under the cursor or in focus: nothing changes on the scene (no board see-through; «Рентген» — all, as it was)
  const see = () => p.run(() => { const by = {}; tt.boards('hall')
    .forEach((o) => { const k = o.userData.part.u + (o.userData.solid ? ':see' : ''); by[k] = (by[k] || 0) + 1; }); return Object.keys(by).sort(); });
  const L = lis()[1], F = lis()[3];
  L.dispatch('pointerenter', { pointerType: 'mouse' }); p.tick(1); assert.deepStrictEqual(see(), ['left', 'mezz', 'right'], 'hovered');
  L.dispatch('pointerleave', { pointerType: 'mouse' }); F.dispatch('focusin'); p.tick(1); assert.deepStrictEqual(see(), ['left', 'mezz', 'right'], 'in focus');
  F.dispatch('focusout'); hq('#h-xray').click(); L.dispatch('pointerenter', { pointerType: 'mouse' }); p.tick(1);
  assert.deepStrictEqual(see(), ['left:see', 'mezz:see', 'right:see'], '«Рентген»');
  L.dispatch('pointerleave', { pointerType: 'mouse' }); hq('#h-xray').click(); p.tick(1);
  // two boxes: its own stages; the layout put away: gone
  const m = hq('#h-tMezzOne'); m.checked = false; m.dispatch('change'); p.tick(2);
  assert.deepStrictEqual(names().slice(2), ['Большая антресоль', 'Малая антресоль', 'Фасады антресоли']);
  hq('#h-layout').click(); p.tick(1); assert.strictEqual(map.hidden, true);
  p.tick(100); assert.strictEqual(p.run(() => tt.meshes(tt.fur('hall').model, (q, o) => !!o.userData.solid).length), 0, 'put away: nothing see-through');
});

check('сборка: план камеры на каждый сегмент — в его точках всё, что на нём движется (крепёж — его ход), крепёж — крупно; спереди и с боков', () => {
  for (const [v, set] of [['hall', null], ['hall', twoBoxes], ['bath', null]]) {
    const p = runPage(PAGES.app, { parentWin: { appView: v } }); p.tick(); if (set) set(p);
    p.document.querySelector(`[data-panel="${v}"]`).querySelector(`#${v[0]}-layout`).click(); p.tick(200);
    const S = p.run((v) => VIEWS[v].assembly.shots(), v), n = p.run((v) => VIEWS[v].assembly.state().n, v);
    assert.strictEqual(S.length, n, v);
    S.forEach((s, i) => assert.ok(s.kind && s.pts.length && Math.abs(s.theta) <= 2.1 + 1e-9 && s.phi > 0 && s.phi < Math.PI / 2, `${v} ${i}: ${JSON.stringify(s).slice(0, 200)}`));
    // where each board is (mm) at t; the boards fittings go into on segment i
    const at = (t) => { p.run((v, t) => VIEWS[v].assembly.seek(t), v, t); p.tick(1);
      return p.run((v) => tt.boards(v).map((o) => [o.userData.part.name, ...['x', 'y', 'z'].map((k) => tt.mm(o.position[k]))]), v); };
    // the fittings going in on segment i: their axes' ends (mm, the layout's; seen there at i + .5)
    const ways = (i) => { at(i + .5); return p.run((v, i) => tt.boards(v).flatMap((o) => o.children.filter((c) => c.userData.fitAxis
      && Math.floor(c.userData.fitAxis.i0 + 1e-9) === i).flatMap((c) => { const a = c.geometry.attributes.position.array, out = [];
      for (let k = 0; k < a.length; k += 3) { const w = o.quaternion.rot([a[k], a[k + 1], a[k + 2]]);
        out.push(["x", "y", "z"].map((j, n) => tt.mm(o.position[j] + w[n]))); } return out; })), v, i); };
    // (the heaps spread first — at rest they are close: from just after the start)
    p.run((v) => VIEWS[v].assembly.seek(.5), v); p.tick(60);
    const P = [...Array(2 * n + 1)].map((_, k) => at(k / 2 || 1e-6)), miss = [], size = (s) => Math.max(...[0, 1, 2].map((j) =>
      Math.max(...s.pts.map((q) => q[j])) - Math.min(...s.pts.map((q) => q[j]))));
    S.forEach((s, i) => {
      const lo = [0, 1, 2].map((j) => Math.min(...s.pts.map((q) => q[j])) - 2), hi = [0, 1, 2].map((j) => Math.max(...s.pts.map((q) => q[j])) + 2);
      const inside = (b) => [0, 1, 2].every((j) => b[j + 1] >= lo[j] && b[j + 1] <= hi[j]), [a, m, e] = [P[2 * i], P[2 * i + 1], P[2 * i + 2]];
      a.forEach((b, k) => { const moved = [m[k], e[k]].some((c) => c.join() !== b.join());
        if (moved && ![b, m[k], e[k]].every(inside)) miss.push(`${i} «${s.kind}»: ${b[0]}`); });
      if (s.kind === 'fit') ways(i).forEach((w) => { if (!inside(['', ...w])) miss.push(`${i} «fit»: ход крепежа ${w}`); });
    });
    assert.deepStrictEqual(miss, [], v + (set ? ' (две антресоли)' : ''));
    // fittings — close: the middle one of them under half the middle board's way onto its carcass; the closest — SHOT.near each way
    const mid = (xs) => xs.sort((x, y) => x - y)[xs.length >> 1], fly = S.filter((s) => s.kind === 'board').map(size);
    const near = S.filter((s) => s.kind === 'fit').map(size);
    assert.ok(near.length && mid(near) < mid(fly) / 2 && Math.min(...near) === 500, `${v}: крепёж крупно ${mid(near)} / полёт ${mid(fly)}`);
  }
}, { alone: true });

check('сборка: камера — не из-за стены (из неё, из-за неё) ни на одном сегменте; прямо сзади (у стены) — из-за неё', () => {
  for (const v of ['hall', 'bath']) {
    const p = runPage(PAGES.app, { parentWin: { appView: v } }); p.tick();
    p.document.querySelector(`[data-panel="${v}"]`).querySelector(`#${v[0]}-layout`).click(); p.tick(200);
    const r = p.run((v) => { const A = VIEWS[v].assembly, sh = A.shots();
      return { past: sh.flatMap((s, i) => A.walled(i, s.theta, s.phi) ? [i] : []), behind: sh.filter((s, i) => A.walled(i, Math.PI, 1.2)).length }; }, v);
    assert.deepStrictEqual(r.past, [], v + ': its shots');
    assert.ok(r.behind > 0, v + ': from behind ' + r.behind);
  }
});

check('сборка: камера по ходу — на каждом сегменте с ракурса его плана, всё в кадре, в середине; «Шаг» — на законченном; в начале и в конце — общий вид', () => {
  for (const v of ['hall', 'bath']) {
    const p = runPage(PAGES.app, { parentWin: { appView: v } }); p.tick();
    p.document.querySelector(`[data-panel="${v}"]`).querySelector(`#${v[0]}-layout`).click(); p.tick(200);
    const api = (k, ...a) => p.run((v, k, a) => VIEWS[v].assembly[k](...a), v, k, a), S = api('shots'), n = S.length;
    const L = p.run(() => LAY.cam);
    // the goal's angles; shot s's points on the screen (−1…1 each way) as the goal has the camera: [[min, max] across, up]
    const look = () => p.run(() => [Math.cos(goal.theta), Math.sin(goal.theta), goal.phi].map((x) => +x.toFixed(6)));
    const scr = (s) => p.run((s) => {
      const T = goalT, th = goal.theta, f = goal.phi, d = [Math.sin(f) * Math.sin(th), Math.cos(f), Math.sin(f) * Math.cos(th)];
      const P = [0, 1, 2].map((j) => [T.x, T.y, T.z][j] + goal.r * d[j]), R = [Math.cos(th), 0, -Math.sin(th)];
      const U = [d[1] * R[2] - d[2] * R[1], d[2] * R[0] - d[0] * R[2], d[0] * R[1] - d[1] * R[0]], tv = Math.tan(camera.fov * Math.PI / 360);
      const o = { x: 0, y: 0, z: 0 };   // (the layout's group: where it is in the scene — its parents moved, not turned)
      for (let g = tt.lay(view); g; g = g.parent) ['x', 'y', 'z'].forEach((k) => { o[k] += g.position[k]; });
      const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
      const sc = s.pts.map((q) => { const w = [o.x + q[0] / 1000 - P[0], o.y + q[1] / 1000 - P[1], o.z + q[2] / 1000 - P[2]], dp = -dot(w, d);
        return [dot(w, R) / (dp * tv * camera.aspect), dot(w, U) / (dp * tv)]; });
      return [0, 1].map((j) => [Math.min(...sc.map((v) => v[j])), Math.max(...sc.map((v) => v[j]))]);
    }, s);
    const want = (s) => [Math.cos(s.theta), Math.sin(s.theta), s.phi].map((x) => +x.toFixed(6));
    const steps = S.map((_, i) => i);
    steps.forEach((l) => {
      api('seek', l + .5); p.tick(60); const s = S[l], v2 = scr(s);
      assert.deepStrictEqual(look(), want(s), `${v} ${l}`);
      assert.ok(p.run(() => goal.r > 0 && goalPosition().y > .3 && goalT.y > -1e-9), `${v} ${l}: in front of them, over the floor, about what is over it`);
      assert.ok(v2.every(([a, b]) => a >= -L - .01 && b <= L + .01 && Math.abs(a + b) < .01) && v2.some(([, b]) => b > L - .02),
        `${v} ${l} «${s.kind}»: в кадре, в середине ${JSON.stringify(v2)}`);
    });
    // on its way to a step's (LAY.glide): a frame on — off where it was, not there yet; then there
    const far = steps.find((l) => Math.abs(S[l].phi - S[0].phi) > .1);
    api('seek', .5); p.tick(60); const w0 = look(); api('seek', far + .5); p.tick(1); const w1 = look(); p.tick(60);
    assert.ok(w1[2] !== w0[2] && w1[2] !== want(S[far])[2] && look().join() === want(S[far]).join(), `${v}: on its way ${[w0, w1, look()].join(' | ')}`);
    // «Шаг»: going — on it; over — stays on it, not on the next
    api('stop'); p.tick(1); const c0 = look();
    api('next'); p.tick(60); assert.deepStrictEqual(look(), want(S[0]), v + ': going');
    p.tick(400); const st = api('state'); assert.ok(!st.play && st.t > 0 && st.t < n);
    p.tick(60); assert.deepStrictEqual(look(), want(S[Math.ceil(st.t) - 1]), v + ': the step over');
    api('seek', n); p.tick(1); assert.deepStrictEqual(look().slice(0, 2), [1, 0], v + ': at the end — from the front');
    api('stop'); p.tick(1); assert.deepStrictEqual(look(), c0, v + ': at the start');
  }
}, { alone: true });

check('раскладка: в покое ряды кучек вплотную, без места под сборку между ними; ▶ — разъезжаются (сборка ждёт), ■ — съезжаются; перемотка — сразу', () => {
  const open = (v) => { const p = runPage(PAGES.app, { parentWin: { appView: v } }); p.tick();
    p.document.querySelector(`[data-panel="${v}"]`).querySelector(`#${v[0]}-layout`).click(); p.tick(200); return p; };
  const shifts = (p, v) => p.run((v) => [...tt.lay(v).userData.shift].map(([u, d]) => [u, ...['x', 'y', 'z'].map((k) => tt.mm(d[k]))]), v);
  // the hall: one row — nothing moves, nothing to wait for
  const h = open('hall');
  assert.ok(shifts(h, 'hall').every(([, ...d]) => d.every((x) => x === 0)), 'one row: as it was');
  h.run(() => { VIEWS.hall.assembly.follow(false); VIEWS.hall.assembly.play(); }); h.tick(2);   // (nor for the camera) assert.ok(h.run(() => VIEWS.hall.assembly.state().t) > 0, 'one row: no waiting');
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

check('сборка ждёт камеру: каждый сегмент — на своём начале, пока камера едет к его кадру; караван — одним кадром, без остановок; не следит или без движения (reduce) — не ждёт', () => {
  const open = (o) => { const p = runPage(PAGES.app, { parentWin: { appView: 'hall' }, ...o }); p.tick();
    p.document.querySelector('[data-panel="hall"]').querySelector('#h-layout').click(); p.tick(200); return p; };
  const p = open(), api = (k, ...a) => p.run((k, a) => VIEWS.hall.assembly[k](...a), k, a), t = () => api('state').t, n = api('state').n;
  const look = () => p.run(() => [Math.cos(goal.theta), Math.sin(goal.theta), goal.phi].map((x) => +x.toFixed(6)).join());
  // from the start: at 0 till the camera is over the first segment (LAY.glide: .5 s), then on
  api('play'); let f = 0; while (t() === 0 && f < 100) { p.tick(1); f++; }
  assert.ok(f >= 28 && f <= 34, 'the first: waits ' + f);
  /* all the way: each segment's start reached exactly; held there at most LAY.glide — where the camera moves (not where it hardly does);
     going on from there — with the camera on its shot */
  const held = new Map(), went = new Map();
  for (let k = 0; k < 20000 && api('state').play; k++) { p.tick(1); const x = t();
    if (Number.isInteger(x) && x < n) held.set(x, (held.get(x) || 0) + 1); else if (!went.has(Math.floor(x))) went.set(Math.floor(x), look()); }
  assert.strictEqual(t(), n);
  const ties = p.run(() => [...assembly.timeline(assembly.of(tt.fur('hall').current)).ties]);
  assert.ok(ties.length >= 2 && ties.every((k) => (held.get(k) || 0) <= 1), 'a caravan: not stopped ' + ties.filter((k) => held.get(k) > 1));
  const ks = [...Array(n - 1)].map((_, i) => i + 1).filter((k) => !ties.includes(k)), S = api('shots'), want = (s) => [Math.cos(s.theta), Math.sin(s.theta), s.phi].map((x) => +x.toFixed(6)).join();
  assert.deepStrictEqual(ks.filter((k) => !held.has(k)), [], 'each start reached');
  assert.ok(ks.every((k) => held.get(k) <= 33), 'at most the glide: ' + Math.max(...held.values()));
  assert.ok(ks.filter((k) => held.get(k) > 20).length > n / 4 && ks.some((k) => held.get(k) === 1), 'waits where it moves, not where it hardly does');
  assert.deepStrictEqual(ks.filter((k) => held.get(k) > 1 && went.get(k) !== want(S[k])), [], 'on from there — the camera on its shot');
  // not following; no motion — no waiting
  api('stop'); api('follow', false); p.tick(1); api('play'); p.tick(30); assert.strictEqual(+t().toFixed(3), .48, 'not following');
  const r = open({ reduce: true }); r.run(() => VIEWS.hall.assembly.play()); r.tick(30);
  assert.strictEqual(+r.run(() => VIEWS.hall.assembly.state().t).toFixed(3), .48, 'reduce');
}, { alone: true });

check('сборка: камеру повернули или приблизили — она больше не следит, до ▶, ▶| или ■; кнопка «Камера следит» — вкл/выкл; клик — не в счёт', () => {
  const p = runPage(PAGES.app, { parentWin: { appView: 'hall' } }); p.tick();
  const hq = (s) => p.document.querySelector('[data-panel="hall"]').querySelector(s), api = (k, ...a) => p.run((k, a) => VIEWS.hall.assembly[k](...a), k, a);
  const c = p.document.getElementById('c'), mouse = (type, x, y) => c.dispatch(type, { pointerId: 1, clientX: x, clientY: y, button: 0, pointerType: 'mouse' });
  const drag = (d) => { mouse('pointerdown', 300, 200); mouse('pointermove', 300 + d, 200); mouse('pointerup', 300 + d, 200); };
  p.run(() => { ray.intersectObjects = () => []; });   // (nothing under the cursor: a click opens no door)
  hq('#h-layout').click(); p.tick(100);
  const S = api('shots'), goalNow = () => p.run(() => [goal.theta, goal.phi, goal.r, goalT.x, goalT.y, goalT.z].map((v) => +v.toFixed(6)));
  const onShot = (k) => { const s = S[k]; return p.run(() => [Math.cos(goal.theta), Math.sin(goal.theta), goal.phi].map((v) => +v.toFixed(6)))
    .join() === [Math.cos(s.theta), Math.sin(s.theta), s.phi].map((v) => +v.toFixed(6)).join(); };
  const btn = () => hq('.asm-cam').getAttribute('aria-pressed'), at = (t) => { api('seek', t); p.tick(1); };
  const steps = [...new Set(p.run(() => assembly.timeline(assembly.of(tt.fur('hall').current)).lead))], far = steps.find((l) => S[l] !== S[0]);
  assert.deepStrictEqual([api('follow'), btn()], [true, 'true']);
  api('play'); p.tick(1); api('pause'); p.tick(60); assert.ok(onShot(0)); api('play');
  drag(3); p.tick(1); assert.deepStrictEqual([api('follow'), btn()], [true, 'true'], 'a click: not theirs');
  drag(40); p.tick(1); const g = goalNow(); assert.deepStrictEqual([api('follow'), btn()], [false, 'false'], 'dragged: theirs');
  api('pause'); at(far + .5); assert.deepStrictEqual(goalNow(), g, 'another step: left as it is');
  api('play'); p.tick(1); api('pause'); p.tick(60); assert.ok(api('follow') && onShot(far), '▶: following again');
  api('pause'); c.dispatch('wheel', { deltaY: -100, clientX: 300, clientY: 200 }); p.tick(1);
  assert.strictEqual(api('follow'), false, 'the wheel too');
  api('next'); p.tick(1); assert.ok(api('follow'), '▶|: following again');
  hq('.asm-cam').click(); p.tick(1); assert.deepStrictEqual([api('follow'), btn()], [false, 'false'], 'off');
  const g2 = goalNow(); at(0.5); assert.deepStrictEqual(goalNow(), g2, 'off: left as it is');
  api('play'); p.tick(1); assert.strictEqual(api('follow'), false, 'off: ▶ leaves it off'); api('pause');
  hq('.asm-cam').click(); p.tick(60); assert.ok(api('follow') && btn() === 'true' && onShot(Math.ceil(api('state').t) - 1), 'on: onto its step');
  drag(40); p.tick(1); api('stop'); p.tick(1); assert.ok(api('follow'), '■: following again');
  // the layout put away: a drag is nobody's
  hq('#h-layout').click(); p.tick(100); drag(40); hq('#h-layout').click(); p.tick(100); assert.ok(api('follow'));
});

check('сборка: что видит камера — отверстие, куда идёт крепёж: с той стороны, откуда он идёт, глядя в него; сквозь лист и вскользь — нет; у каждого сегмента крепежа есть что видеть', () => {
  for (const v of ['hall', 'bath']) {
    const p = runPage(PAGES.app, { parentWin: { appView: v } }); p.tick();
    p.document.querySelector(`[data-panel="${v}"]`).querySelector(`#${v[0]}-layout`).click(); p.tick(200);
    // each fittings' segment: its marks, how many seen from the way they come from (round, from above: as far as the camera goes), from its mirror
    const r = p.run((v) => { const A = VIEWS[v].assembly, names = assembly.timeline(assembly.of(tt.fur(v).current)).names;
      return names.map((nm, i) => i).filter((i) => names[i] === 'Крепёж' || names[i] === 'Опоры').map((i) => {
        const x = A.sight(i, 0, .6), f = x.from, th = Math.max(-1.1, Math.min(1.1, Math.atan2(f[0], f[2]))), ph = Math.max(.3, Math.min(1.3, Math.acos(f[1])));
        return { n: x.n, f: f.map(Math.round), own: A.sight(i, th, ph).seen, mirror: A.sight(i, -th, ph).seen, flat: A.sight(i, 0, 1.45).seen, at: i };
      }); }, v);
    assert.ok(r.length > 20 && r.every((x) => x.n > 0), v + ': marks');
    assert.deepStrictEqual(r.filter((x) => x.mirror > x.own).map((x) => x.at), [], v + ': from their side no fewer');
    const side = r.filter((x) => x.f[0] !== 0);
    assert.ok(side.length > 10 && side.every((x) => x.mirror === 0), v + ': across the board, not seen ' + JSON.stringify(side.filter((x) => x.mirror)));
    assert.ok(side.filter((x) => x.own === x.n).length > side.length * .8, v + ': from their side, all of them (mostly)');
    // into a board's edge from above: from above — seen, nearly level (83° off the hole's axis) — not
    const up = r.filter((x) => x.f.join() === '0,1,0');
    assert.ok(up.length > 3 && up.filter((x) => x.own > 0).length > up.length * .8 && up.every((x) => x.flat === 0),
      v + ': into it, not past it ' + JSON.stringify(up.filter((x) => x.flat || !x.own)));
  }
});

check('сборка: камера выбирает, откуда крепёж виден, — что можно увидеть хотя бы наполовину (не из-за стены), видно; дальше 63° от фронта — только ради этого', () => {
  for (const v of ['hall', 'bath']) {
    const p = runPage(PAGES.app, { parentWin: { appView: v } }); p.tick();
    p.document.querySelector(`[data-panel="${v}"]`).querySelector(`#${v[0]}-layout`).click(); p.tick(200);
    const r = p.run((v) => { const A = VIEWS[v].assembly, S = A.shots(), names = assembly.timeline(assembly.of(tt.fur(v).current)).names, out = [];
      // the most of it seen from any angle round as far as th (−th…th, from above .3…1.3) — not past a wall
      const most = (i, th) => { let b = 0; for (let t = -th; t <= th + 1e-9; t += .3) for (let f = .3; f <= 1.3 + 1e-9; f += .2)
        if (!A.walled(i, t, f)) b = Math.max(b, A.sight(i, t, f).seen); return b; };
      S.forEach((s, i) => { const x = A.sight(i, s.theta, s.phi);
        if ((names[i] === 'Крепёж' || names[i] === 'Опоры') && x.seen < x.n / 2 && most(i, 2.1) >= x.n / 2) out.push(['не видно', i, x.seen, x.n]); });
      // each time it goes round past th: what it sees there till it moves again — no angle within th sees as much of it
      S.forEach((s, i) => { if (S[i - 1] === s || Math.abs(s.theta) <= 1.1 + 1e-9) return; let e = i; while (S[e + 1] === s) e++;
        const run = [...Array(e - i + 1)].map((_, k) => i + k), seen = (t, f) => run.reduce((a, j) => a + A.sight(j, t, f).seen, 0), got = seen(s.theta, s.phi);
        for (let t = -1.1; t <= 1.1 + 1e-9; t += .1) for (let f = .3; f <= 1.3 + 1e-9; f += .1)
          if (!A.walled(i, t, f) && seen(t, f) >= got) { out.push(['зря сзади', i, e, got]); return; } });
      return [out, S.filter((s) => Math.abs(s.theta) > 1.1 + 1e-9).length]; }, v);
    assert.deepStrictEqual(r[0], [], v);
    assert.ok(r[1] > 0, v + ': round past 63° — for the fittings from behind');
  }
}, { alone: true });

check('сборка: ракурс сегмента считается, когда сегмент начинается, — от того, где камера', () => {
  const side = (t) => { const p = runPage(PAGES.app, { parentWin: { appView: 'hall' } }); p.tick();
    p.document.querySelector('[data-panel="hall"]').querySelector('#h-layout').click(); p.tick(100);
    p.run((t) => { goal.theta = t; }, t); p.run(() => VIEWS.hall.assembly.seek(.5)); p.tick(1);
    return p.run(() => VIEWS.hall.assembly.shots()[0].theta); };
  const [a, b] = [side(.8), side(-.8)];
  assert.ok(a > 0 && b < 0, 'from the right: right, from the left: left ' + [a, b]);
});
