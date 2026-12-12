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

/* every door hung on a cabinet put up (timeline.js: at's hang; pose.js: hung), its segment: carried open (ASM.hang.fly = 0.55 of it) no higher
   than its place or than it is carried at (its bottom edge ASM.hang.lift = 100 over the floor), never into the floor, over that only on the last
   quarter of its way to IN = 150 out from its place open (along its go) — never let down onto it from above; in, open as in the room (DMAX),
   by 0.75; then shut, on its place */
check('сборка: дверцы на петлях навешиваются открытыми — подносятся к месту (не сверху, не в пол), вдвигаются на петли, закрываются', () => {
  const doors = (v, prep, label) => {
    const p = runPage(PAGES.app, { parentWin: { appView: v } }); p.tick(); if (prep) prep(p);
    p.document.querySelector(`[data-panel="${v}"]`).querySelector(`#${v[0]}-layout`).click(); p.tick(200);
    const ds = p.run((v) => { const c = tt.fur(v).current, tl = assembly.timeline(assembly.of(c));
      return c.parts.map((q, n) => [q, n, tl.at.get(q)]).filter(([, , a]) => a && a.hang)
        .map(([q, n, a]) => ({ n, name: q.name, i: a.i, go: a.go, e: [(q.x0 + q.x1) / 2, (q.y0 + q.y1) / 2, (q.z0 + q.z1) / 2], c: (q.y1 - q.y0) / 2 + 100 })); }, v);
    assert.ok(ds.length, `${label}: дверцы есть`);
    // at e of its segment: its middle (mm), its lowest point, how far it is turned (rad)
    const at = (d, e) => { p.run((v, t) => VIEWS[v].assembly.seek(t), v, d.i + e); p.tick(1);
      return p.run((v, n) => { const q = tt.fur(v).current.parts[n], o = tt.boards(v).find((b) => b.userData.part === q), Q = o.quaternion;
        const h = [q.x1 - q.x0, q.y1 - q.y0, q.z1 - q.z0].map((s) => s / 2), r = [2 * (Q.x * Q.y + Q.z * Q.w), 1 - 2 * (Q.x * Q.x + Q.z * Q.z), 2 * (Q.y * Q.z - Q.x * Q.w)];
        const c = ['x', 'y', 'z'].map((j) => o.position[j] / MM);
        return { c, low: c[1] - h.reduce((s, v, j) => s + v * Math.abs(r[j]), 0), th: 2 * Math.acos(Math.min(1, Math.abs(Q.w))) }; }, v, d.n); };
    const DMAX = p.run(() => DMAX);
    ds.forEach((d) => {
      const nm = `${label}, «${d.name}» (${d.n})`, open = at(d, 0.75), j = 'xyz'.indexOf(d.go[0]), w = open.c.slice(); w[j] -= d.go[1] * 150;
      assert.ok(Math.abs(open.th - DMAX) < 1e-6 && Math.abs(open.c[1] - d.e[1]) < 0.5, `${nm}: на петлях не открыта на месте — ${open.th}, ${open.c}`);
      assert.ok((open.c[j] - d.e[j]) * d.go[1] < -50, `${nm}: открыта не наружу — ${Math.round(open.c[j])} при месте ${d.e[j]}`);
      const s0 = at(d, 1e-4).c, far = Math.hypot(s0[0] - w[0], s0[2] - w[2]);
      for (let k = 1; k <= 20; k++) {
        const s = at(d, k / 20 * 0.55), m = `${nm}, перенос ${k}/20`;
        assert.ok(s.c[1] <= Math.max(d.e[1], d.c) + 1, `${m}: на ${Math.round(s.c[1])} мм — выше места ${d.e[1]} и переноса ${d.c}`);
        assert.ok(s.low >= -1, `${m}: в полу на ${Math.round(-s.low)} мм`);
        const off = Math.hypot(s.c[0] - w[0], s.c[2] - w[2]);
        if (s.c[1] > d.c + 1) assert.ok(off <= far / 4 + 1, `${m}: выше переноса за ${Math.round(off)} мм от места из ${Math.round(far)}`);
      }
      let th = DMAX;
      for (let k = 1; k <= 10; k++) {
        const s = at(d, 0.75 + k / 10 * 0.25), m = `${nm}, закрывается ${k}/10`;
        assert.ok(s.th <= th + 1e-9 && Math.abs(s.c[1] - d.e[1]) < 0.5, `${m}: ${s.th} после ${th}, на ${s.c[1]} мм`); th = s.th;
      }
      const end = at(d, 1);
      assert.ok(end.th < 1e-6 && Math.hypot(...end.c.map((x, j) => x - d.e[j])) < 0.5, `${nm}: в конце не закрыта на месте — ${end.th}, ${end.c}`);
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
