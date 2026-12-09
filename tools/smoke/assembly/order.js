// сценарий сборки прихожей и санузла (src/js/assembly/order.js)
const { runPage, PAGES, check, twoBoxes, Quat, assert } = require('../harness');
const { bathLay, LAYS } = require('./kit');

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
    'y-1 Ребро жёсткости антресоли — ' + one, 'y-1 Крышка антресоли — ' + one, ...trim],
  ['Установка антресоли', 'z-1', 'confirmat'], fronts]);   // (its bottom's confirmats into the left column's side)
  const box = (b) => ['Дно антресоли — ' + b, 'y-1 Ребро жёсткости антресоли — ' + b, 'x1 Бок антресоли — ' + b, 'x-1 Бок антресоли — ' + b,
    'z-1 Полка антресоли — ' + b, 'y-1 Ребро жёсткости антресоли — ' + b, 'y-1 Крышка антресоли — ' + b];
  twoBoxes(p);
  assert.deepStrictEqual(stages().slice(4), [['Большая антресоль', ...box('центральный корпус'), ...trim],
    ['Установка большой антресоли', 'z-1', ''],
    ['Малая антресоль', ...box('правый корпус')], ['Установка малой антресоли', 'z-1', 'connector'], fronts]);   // (the bolts between the boxes)
  // each carcass's own (in the order they are built); what goes in after a board is on its place: the cams' turns, the confirmats, a door's hinges
  assert.deepStrictEqual(p.run(() => { const a = assembly.of(tt.fur('hall').current), ids = (s) => [...new Set(s.screws.map((f) => f.id))].sort();
    const b = a.stages.filter((g) => g.kind === 'build');
    return [b.map((g) => g.u), ids(b[1].steps[3]), ids(b[2].steps[7]), ids(a.stages[8].steps[4]), ids(a.stages[8].steps[0])]; }),
  [['right', 'left', 'mezz', 'mezzR'], ['cam', 'confirmat'], ['cam'], ['hinge'], ['connector']]);   // (the false panel's strip: bolted to the box on its place)
  // no faults however it is made (harness.js: tt.assembly)
  const faults = () => p.run(() => tt.assembly('hall')), set = (k, v) => { const e = hq(`[data-p="${k}"]`); e.value = String(v); e.dispatch('input'); };
  [true, false].forEach((on) => {
    const m = hq('#h-tMezzOne'); m.checked = on; m.dispatch('change'); assert.deepStrictEqual(faults(), [], `одним корпусом: ${on}`);
    [['N', 1], ['Nd', 2], ['N', 6], ['Nd', 7], ['Nd', 2], ['Nd', 0], ['Pl', 50], ['Pl', 120], ['D', 300], ['Gw', 0], ['Gw', 10], ['Gc', 0]]
      .forEach(([k, v]) => { set(k, v); assert.deepStrictEqual(faults(), [], `${k} ${v}`); });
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
    ['Облицовка короба', 'place', [['Планка облицовки короба, нижняя', 'z-1', '', 'connector'], ['Облицовка короба, нижняя (фасад, глухой)', 'z-1', 'dowel', ''],
      ['Планка облицовки короба, верхняя', 'z-1', '', 'connector'], ['Облицовка короба, верхняя (фасад, глухой)', 'z-1', 'dowel', '']]],
    ['Фасады пенала', 'place', [['Цоколь пенала и короба (заподлицо с фасадами)', 'z-1', 'dowel', ''], door, door, door, door]],
    /* (the niche and the upper cabinet from their side at the tall cabinet, the other side along the wall; the niche on its front: its
       boards from behind, its back panel last — the bottom's and the top's confirmats through it from above) */
    ['Ниша над инсталляцией', 'build', [['Бок ниши над инсталляцией', '', '', ''], X('Дно ниши над инсталляцией', '', 'confirmat', 'x1'),
      X('Крышка ниши над инсталляцией', '', 'confirmat', 'x1'), X('Задняя стенка ниши над инсталляцией', '', 'confirmat', 'x1'), ['Бок ниши над инсталляцией', 'z-1', '', 'confirmat']]],
    ['Шкаф над инсталляцией', 'build', [['Бок верхнего шкафа', '', '', ''], X('Дно верхнего шкафа'), X('Крышка верхнего шкафа'), X('Ребро жёсткости верхнего шкафа ×2'),
      X('Полка верхнего шкафа ×2'), ['Бок верхнего шкафа', 'z-1', '', 'confirmat']]],
    // (the upper cabinet on the niche's dowels and cams' studs: between the two — in its pins; the cams turned as it goes up — its screws)
    ['Установка ниши и шкафа над инсталляцией', 'install', ['x-1', 'cam+dowel', 'cam']],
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

check('санузел: шкаф над инсталляцией — стержни эксцентриков в него (стоя они снизу) лёжа на спине, перед подъёмом; затем на нишу', () => {
  const p = runPage(PAGES.app, { parentWin: { appView: 'bath' } }); p.tick();
  p.document.querySelector('[data-panel="bath"]').querySelector('#b-layout').click(); p.tick(200);
  // the segment before its standing up and on: the fittings going in there (its kind, each one and the board it goes into) — seen, from where
  const r = p.run(() => { const tl = assembly.timeline(assembly.of(tt.fur('bath').current)), x = tl.units.get('upper'), i = x.up - 1, G = tl.fsegs.find((g) => g.j === i);
    const A = VIEWS.bath.assembly, sh = A.shots()[i], y = A.sight(i, sh.theta, sh.phi);
    return { names: tl.names.slice(i, i + 4), up2: x.up2, join: x.join.i - i, k: G.k, fits: G.ps.map(([f, q]) => f.id + ' ' + q.name),
      seen: [y.seen, y.n], from: y.from.map(Math.round), rise: x.rise.map((m) => m.ax) }; });
  // not rolled over: tipped up from its back (and turned about y); the dowels into the niche, onto it
  assert.deepStrictEqual(r, { names: ['Крепёж', 'Поднять стоймя', 'Крепёж', 'Состыковать'], up2: -1, join: 3, k: 'pin',
    fits: ['cam Бок верхнего шкафа', 'cam Бок верхнего шкафа', 'cam Дно верхнего шкафа'], seen: [3, 3], from: [0, 0, 1], rise: ['x', 'y'] });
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
