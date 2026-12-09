// детали не проходят друг сквозь друга (src/js/assembly/pose.js, lift.js)
const { runPage, PAGES, check, twoBoxes, assert } = require('../harness');
const { clashes, bathLay, LAYS } = require('./kit');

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

check('прихожая: сборка с дверцей правой колонны — подлетает снизу под антресоль (не выше своего уровня), ни одна деталь не проходит сквозь другую', () => {
  [2, 6].forEach((nd) => {
    const m = clashes('hall', (p) => { const e = p.document.querySelector('[data-panel="hall"]').querySelector('[data-p="Nd"]'); e.value = String(nd); e.dispatch('input'); });
    assert.strictEqual(m.size, 0, `Nd=${nd}:\n` + [...m].map(([k, o]) => `${o.t0}–${o.t1} с, «${o.step}», ${o.deep} мм: ${k}`).join('\n'));
    const p = runPage(PAGES.app, { parentWin: { appView: 'hall' } }); p.tick();
    const hq = (s) => p.document.querySelector('[data-panel="hall"]').querySelector(s);
    const e = hq('[data-p="Nd"]'); e.value = String(nd); e.dispatch('input');
    hq('#h-layout').click(); p.tick(200);
    const seg = p.run(() => { const f = tt.fur('hall'), tl = assembly.timeline(assembly.of(f.current)), d = f.current.parts.find((q) => q.name === 'Дверца правой колонны');
      const a = tl.at.get(d); return { i: a.i, bench: a.bench, midY: Math.round((d.y0 + d.y1) / 2) }; });
    assert.strictEqual(seg.bench, null, `Nd=${nd}: already cup-side up in heap, no empty bench jump`);
    let maxY = 0;
    for (let k = 0; k <= 14; k++) {
      p.run((t) => VIEWS.hall.assembly.seek(t), seg.i + k / 14 * 0.7); p.tick(1);
      maxY = Math.max(maxY, p.run(() => Math.round(tt.board('hall', 'Дверца правой колонны').position.y / MM)));
    }
    assert.strictEqual(maxY, seg.midY, `Nd=${nd}: never rises above its mounting height`);
  });
}, { alone: true });

check('санузел: сборка в «Раскладке» — шкаф над инсталляцией на нишу сверху, потом вместе на место; в конце всё на месте; ни одна деталь не проходит сквозь другую', () => {
  const p = runPage(PAGES.app, { parentWin: { appView: 'bath' } }); p.tick();
  const bq = (s) => p.document.querySelector('[data-panel="bath"]').querySelector(s), api = (k, ...a) => p.run((k, a) => VIEWS.bath.assembly[k](...a), k, a);
  bq('#b-layout').click(); p.tick(200);
  assert.deepStrictEqual(api('stages').map((g) => g.name), ['Нижний корпус пенала', 'Верхний корпус пенала', 'Облицовка короба', 'Фасады пенала',
    'Ниша над инсталляцией', 'Шкаф над инсталляцией', 'Установка ниши и шкафа над инсталляцией', 'Фасады шкафа над инсталляцией']);
  assert.ok(!bq('#b-asm').hidden && !!bq('#b-asm .asm-play'), 'its buttons in the panel');
  const at = () => p.run(() => tt.boards('bath').map((o) => { const L = o.userData.lay, eq = (a, b) => ['x', 'y', 'z'].every((k) => Math.abs(a[k] - b[k]) < 1e-6);
    return [eq(o.position, L.from), eq(o.position, tt.heapAt(o))]; }));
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
