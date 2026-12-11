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

check('прихожая: сборка с дверцей правой колонны — в стопке чашками вверх, без верстака; ни одна деталь не проходит сквозь другую', () => {
  [2, 6].forEach((nd) => {
    const m = clashes('hall', (p) => { const e = p.document.querySelector('[data-panel="hall"]').querySelector('[data-p="Nd"]'); e.value = String(nd); e.dispatch('input'); });
    assert.strictEqual(m.size, 0, `Nd=${nd}:\n` + [...m].map(([k, o]) => `${o.t0}–${o.t1} с, «${o.step}», ${o.deep} мм: ${k}`).join('\n'));
  });
  const p = runPage(PAGES.app, { parentWin: { appView: 'hall' } }); p.tick();
  const e = p.document.querySelector('[data-panel="hall"]').querySelector('[data-p="Nd"]'); e.value = '2'; e.dispatch('input');
  assert.deepStrictEqual(p.run(() => { const c = tt.fur('hall').current, d = c.parts.find((q) => q.name === 'Дверца правой колонны');
    const a = assembly.timeline(assembly.of(c)).at.get(d); return [a.bench, a.hang]; }), [null, true]);
}, { alone: true });

/* every door hung on a cabinet put up (timeline.js: at's hang) on its way there (ASM.fly of its segment, pose.js: hang): no higher than its
   place or than it is carried at (its bottom edge ASM.hang = 100 over the floor), never into the floor, and up or down only in front of its
   place (IN = 150 out from it, along its go) — never let down onto it from above */
check('сборка: дверцы на петлях подносятся к шкафу — не выше места и переноса, не в пол, вверх и вниз только перед местом', () => {
  const doors = (v, prep, label) => {
    const p = runPage(PAGES.app, { parentWin: { appView: v } }); p.tick(); if (prep) prep(p);
    p.document.querySelector(`[data-panel="${v}"]`).querySelector(`#${v[0]}-layout`).click(); p.tick(200);
    const ds = p.run((v) => { const c = tt.fur(v).current, tl = assembly.timeline(assembly.of(c));
      return c.parts.map((q, n) => [q, n, tl.at.get(q)]).filter(([, , a]) => a && a.hang).map(([q, n, a]) => {
        const e = [(q.x0 + q.x1) / 2, (q.y0 + q.y1) / 2, (q.z0 + q.z1) / 2];e['xyz'.indexOf(a.go[0])] -= a.go[1] * 150;
        return { n, name: q.name, i: a.i, e, c: (q.y1 - q.y0) / 2 + 100 }; }); }, v);
    assert.ok(ds.length, `${label}: дверцы есть`);
    ds.forEach((d) => {
      for (let k = 1; k <= 20; k++) {
        p.run((v, t) => VIEWS[v].assembly.seek(t), v, d.i + k / 20 * 0.7); p.tick(1);
        const [x, y, z, low] = p.run((v, n) => { const q = tt.fur(v).current.parts[n], o = tt.boards(v).find((b) => b.userData.part === q), Q = o.quaternion;
          const h = [q.x1 - q.x0, q.y1 - q.y0, q.z1 - q.z0].map((s) => s / 2), r = [2 * (Q.x * Q.y + Q.z * Q.w), 1 - 2 * (Q.x * Q.x + Q.z * Q.z), 2 * (Q.y * Q.z - Q.x * Q.w)];
          const c = ['x', 'y', 'z'].map((j) => o.position[j] / MM); return [...c, c[1] - h.reduce((s, v, j) => s + v * Math.abs(r[j]), 0)]; }, v, d.n);
        const at = `${label}, «${d.name}» (${d.n}), ${k}/20`;
        assert.ok(y <= Math.max(d.e[1], d.c) + 1, `${at}: на ${Math.round(y)} мм — выше места ${d.e[1]} и переноса ${d.c}`);
        assert.ok(low >= -1, `${at}: в полу на ${Math.round(-low)} мм`);
        if (y > d.c + 1) assert.ok(Math.hypot(x - d.e[0], z - d.e[2]) < 1, `${at}: вверх не перед местом — ${[x, z].map(Math.round)} вместо ${[d.e[0], d.e[2]]}`);
      }
    });
  };
  const nd = (v) => (p) => { const e = p.document.querySelector('[data-panel="hall"]').querySelector('[data-p="Nd"]'); e.value = String(v); e.dispatch('input'); };
  doors('hall', nd(2), 'прихожая, Nd=2');
  doors('hall', (p) => { twoBoxes(p); nd(6)(p); }, 'прихожая, две антресоли, Nd=6');
  [[3, 1], [1, 2]].forEach(([t, u]) => doors('bath', (p) => bathLay(p, t, u), `санузел ${t}/${u}`));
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
