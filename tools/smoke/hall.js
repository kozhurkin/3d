// Прихожая: стены и входная дверь, детали, шкаф-портал, отделка, кромка, проём с плана.
const { round, matches, runPage, PAGES, check, slide, vec, near, hallWalls, twoBoxes, assert } = require('./harness');

check('прихожая: несущая стена с входной дверью и боковые стены, обрезанные рамкой', () => {
  const p = runPage(PAGES.app, { parentWin: { appView: 'hall' } }); p.tick();
  assert.strictEqual(p.run('view'), 'hall');
  // the bearing wall 200 from 100 left of the left wall to 200 right of the hall (the outer wall), the opening in it;
  // the side walls up to Sd = 650 from it; each hides from outside
  assert.deepStrictEqual(p.run(hallWalls), [
    { id: 'entry', r: [-100, 1400, -200, 0], fade: '-z' },
    { id: 'rightOuter', r: [1200, 1400, 0, 650], fade: '+x' },
    { id: 'hallBath', r: [-100, 0, 0, 650], fade: '-x' },
  ]);
  assert.deepStrictEqual(p.run('doors.map(d=>d.g.visible)'), [true, false], 'the entrance door of the model; the bathroom door is past the frame');
  const hp = p.document.querySelector('[data-panel="hall"]'), hq = (s) => hp.querySelector(s);
  assert.strictEqual(hp.hidden, false);
  assert.ok(matches(p.document.getElementById('shared'), '[data-panel="hall"] #shared'), 'light and wall colour moved to the hall');
  assert.strictEqual(hq('#hFrameSdOut').textContent, 650);
  // the hall as the plan has it; the cabinet: its size, its finish, the sheet area (the cut list's)
  assert.strictEqual(hq('#h-room').textContent, '1200 × 2600 мм · проём 892 × 2016 мм · слева 54 мм · справа 254 мм');
  assert.strictEqual(hq('#h-cabSize').textContent, '1192 × 2590 × 400 мм');
  assert.strictEqual(hq('#h-cab').textContent, 'Базовый коричневый декор · 33 детали · 158 ед. фурнитуры · ЛДСП 16: 6.82 м²');
  assert.ok(hq('#h-tot').innerHTML.includes('ЛДСП 16 · Базовый коричневый декор: 6.82 м²'), 'the same area as under the cut list');
  /* the fittings, each unit once (a dowel+cam pair: a dowel and a cam fitting; a connector: through two boards; a hinge: its cup and
     its plate, by its type — the door on the partition half-overlay) */
  assert.deepStrictEqual(p.run(() => fittingCount(tt.fur('hall').current.fits)), { 'Шкант': 81, 'Эксцентриковая стяжка': 36, 'Конфирмат': 27,
    'Опора регулируемая': 6, 'Петля накладная': 4, 'Петля полунакладная': 2, 'Стяжка межсекционная': 2 });
  assert.deepStrictEqual(p.run(() => [1, 2, 5, 11, 12, 21, 22, 25, 111, 112].map((n) => plural(n, 'деталь', 'детали', 'деталей'))),
    ['1 деталь', '2 детали', '5 деталей', '11 деталей', '12 деталей', '21 деталь', '22 детали', '25 деталей', '111 деталей', '112 деталей']);
  // the opening left between the claddings (2 off the reveals), said as it is; no warnings
  assert.deepStrictEqual([hq('#h-Ow').textContent, hq('#h-chips')], ['856 × 1998 мм', null]);
  // camera: «3/4» on the first visit at the cabinet; the mezzanine; the sun over the middle of the cabinet
  assert.deepStrictEqual(vec(p, 'goalT'), [0.6, 1.295, 0.16]);
  hq('[data-cam="mezz"]').click();
  assert.deepStrictEqual(vec(p, 'goalT'), [0.6, 2.294, 0.2]);
  assert.deepStrictEqual([...vec(p, 'VIEWS.hall.sun()'), p.run('sunHalf')], [0.6, 1.295, 0, 3]);
});

check('прихожая: шкаф по стенам и проёму с «Планировки»', () => {
  /* its width is the hall's, the false panel and the column reach the opening's sides (54…946, the cladding 16 into it, 2 off the
     reveal: Gr), the mezzanine sits on the opening's top (2016 less the cladding and the gap: 2590 − 1998, the cabinet 10 under the ceiling) */
  const p = runPage(PAGES.app, { parentWin: { appView: 'hall' } }); p.tick();
  assert.deepStrictEqual(p.run('(f=>[f.P.W,f.P.Lw,f.P.Rw,f.P.Ht,f.P.Rv,f.current.parts.length])(VIEWS.hall.furniture())'), [1200, 72, 272, 592, 100, 33]);
  // the module's own starting sizes are these too
  assert.match(PAGES.app.slice(PAGES.app.indexOf('«Прихожая» view')), /^const P=\{W:1200,H:2590,Gc:10,Gw:4,Gr:2,D:400,Ht:590,Lw:70,Rw:270,/m);
});

check('прихожая: шкаф-портал собирается, «Состав» и размеры его меняют, проём остаётся', () => {
  const p = runPage(PAGES.app, { parentWin: { appView: 'hall' } }); p.tick();
  const hq = (s) => p.document.querySelector('[data-panel="hall"]').querySelector(s);
  const nDoors = p.run('VIEWS.hall.furniture().current.parts.filter(x=>x.mat==="front"&&(x.hinge||x.pivot)).length');
  const h = () => p.run('(f=>({doors:f.doors.length, parts:f.current.parts.map(x=>x.name), feet:f.current.FL?f.current.feet.length:0, visible:f.model&&f.model.visible, P:f.P}))(VIEWS.hall.furniture())');
  let r = h();
  assert.deepStrictEqual([r.doors, r.parts.length, r.visible], [nDoors, 33, true], 'built on screen, every door on a hinge');
  assert.strictEqual(nDoors, 3, 'three mezzanine doors');
  // the panel: what comes from the plan, the cabinet sizes, the space between the shelves
  assert.deepStrictEqual(['W', 'Hc', 'Rv', 'Ht', 'Lw', 'Rw'].map((k) => hq('#h-' + k).textContent), ['1200 мм', '2600 мм', '100 мм', '592 мм', '68 мм', '268 мм']);
  assert.strictEqual(hq('#h-shelfGap').textContent, 'Между полками 299–300 мм · секций 6');
  assert.strictEqual(hq('#h-sizesBox').open, true, 'the sizes are open');
  /* the gaps to the ceiling (0…20) and to the side walls (0…10): the height is the ceiling's less its gap, the width the hall's less two;
     a value past them comes within */
  const gap = (k, v) => { const e = hq(`[data-p="${k}"]`); e.value = String(v); e.dispatch('input'); };
  assert.deepStrictEqual(['Gc', 'Gw', 'Gr'].map((k) => ['min', 'max'].map((a) => hq(`[data-p="${k}"]`).getAttribute(a))), [['0', '20'], ['0', '10'], ['0', '10']]);
  assert.strictEqual(hq('#h-H').textContent, '2590 мм');
  gap('Gc', 20); r = h(); assert.deepStrictEqual([r.P.H, r.P.Ht, hq('#h-H').textContent], [2580, 582, '2580 мм']);
  gap('Gc', 0); r = h(); assert.deepStrictEqual([r.P.H, r.P.Ht], [2600, 602]);
  gap('Gc', 30); r = h(); assert.deepStrictEqual([r.P.Gc, r.P.H], [20, 2580]);
  gap('Gw', 0); assert.strictEqual(hq('#h-cabSize').textContent, '1200 × 2580 × 400 мм');
  assert.deepStrictEqual(['Lw', 'Rw'].map((k) => hq('#h-' + k).textContent), ['72 мм', '272 мм']);
  assert.deepStrictEqual(p.run(() => { const ps = tt.fur('hall').current.parts; return [Math.min(...ps.map((q) => q.x0)), Math.max(...ps.map((q) => q.x1))]; }), [0, 1200]);
  gap('Gw', 10); assert.strictEqual(hq('#h-cabSize').textContent, '1180 × 2580 × 400 мм');
  gap('Gw', -3); assert.strictEqual(h().P.Gw, 0);
  gap('Gc', 10); gap('Gw', 4);
  /* the gap to the reveals (0…10, 2 to start with): the cladding that far off them — the columns that much wider, the mezzanine that
     much higher, the opening between the claddings 2 × that narrower and that lower */
  const open = () => p.run(() => { const f = tt.fur('hall'); return [f.P.Gr, f.P.Lw, f.P.Rw, f.P.Ht, f.P.W - f.P.Lw - f.P.Rw, f.P.H - f.P.Ht]; });
  assert.deepStrictEqual(open(), [2, 72, 272, 592, 856, 1998]);
  gap('Gr', 0); assert.deepStrictEqual(open(), [0, 70, 270, 590, 860, 2000]);
  gap('Gr', 10); assert.deepStrictEqual(open(), [10, 80, 280, 600, 840, 1990]);
  gap('Gr', 15); assert.strictEqual(h().P.Gr, 10);
  gap('Gr', 2);
  // the carcass 16, always: no switch for it (the fronts' thickness has one)
  assert.deepStrictEqual([hq('[data-for="T"]'), !!hq('[data-for="TF"]'), 'T' in h().P], [null, true, false]);
  r = h();
  // the reveal cladding, the plinth and the feet under both columns are always there: no switches for them
  assert.deepStrictEqual(['#h-tReveal', '#h-tPlinth', '#h-tFeet'].map((s) => hq(s)), [null, null, null]);
  assert.ok(['Обрамление откоса правое', 'Цоколь правой колонны'].every((n) => r.parts.includes(n)));
  assert.deepStrictEqual([h().feet, hq('#h-Pl').disabled], [6, false]);
  // the mezzanine in one box: one pair of sides, the bottom, the top and the rails across, a partition between the sections;
  // the fronts and the two shelves stay
  const mz = () => p.run('VIEWS.hall.furniture().current.parts.filter(x=>/антресол/i.test(x.name)&&x.mat==="carcass").map(x=>[x.name,x.x0,x.x1])');
  const one = hq('#h-tMezzOne'); assert.strictEqual(one.checked, true, 'one box to start with'); twoBoxes(p);
  assert.match(PAGES.app, /створка, навешенная на неё, — на полунакладных петлях/, 'the hinges in the assumptions');
  const two = mz(), rx = h().P.W - h().P.Rw, t = 16, W = h().P.W;
  assert.strictEqual(two.filter((x) => x[0].startsWith('Бок')).length, 4);
  one.checked = true; one.dispatch('change');
  r = h(); const m = mz();
  assert.strictEqual(r.P.mezzOne, true); assert.strictEqual(r.doors, nDoors);
  // the box from the false panel's inner edge (Lw 72: the left door's edge over its left side) to 4 mm in from the right wall (g)
  const g = 4, x0 = 72;
  assert.deepStrictEqual(m.filter((x) => x[0].startsWith('Бок')).map((x) => [x[1], x[2]]), [[x0, x0 + t], [W - g - t, W - g]]);
  ['Крышка', 'Ребро'].forEach((n) => m.filter((x) => x[0].startsWith(n)).forEach((x) => assert.deepStrictEqual([x[1], x[2]], [x0 + t, W - g - t], n)));
  // its bottom under it all, from under the false panel's strip (on the left column's side) to the right face
  assert.deepStrictEqual(m.filter((x) => x[0].startsWith('Дно')).map((x) => [x[1], x[2]]), [[x0 - t, W - g]]);
  // the partition is centred on the joint of the fronts
  const jt = p.run('VIEWS.hall.furniture().current.parts.filter(x=>x.name==="Фасад антресоли правый").map(x=>x.x0)')[0];
  // (the right door starts at the column's edge, the gap to the middle one is 2 mm)
  assert.strictEqual(jt, rx);
  assert.deepStrictEqual(m.filter((x) => x[0] === 'Перегородка антресоли').map((x) => [x[1], x[2]]), [[rx - t / 2, rx + t / 2]]);
  assert.deepStrictEqual(m.filter((x) => x[0].startsWith('Полка')).map((x) => [x[1], x[2]]), [[x0 + t, rx - t / 2], [rx + t / 2, W - g - t]]);
  // the false panel's strip on the box's left side, either way (72: 56…72)
  assert.deepStrictEqual([two, m].map((l) => l.filter((x) => x[0] === 'Планка фальш-панели антресоли').map((x) => [x[1], x[2]])), [[[x0 - t, x0]], [[x0 - t, x0]]]);
  assert.strictEqual(two.length, 15);
  assert.strictEqual(m.length, 10);
  one.checked = false; one.dispatch('change');
  assert.deepStrictEqual(mz(), two);
});

check('прихожая: ЛДСП-детали шкафа в кромке 0,8 по торцам, не закрытым другой ЛДСП-деталью — в размер детали, на ус, края скошены на 15°, без кромки — ДСП, линии стыков кромки; у кухни кромки нет', () => {
  const p = runPage(PAGES.app, { parentWin: { appView: 'hall' } }); p.tick();
  twoBoxes(p);
  assert.deepStrictEqual(p.run(() => tt.bands(tt.fur('hall').model)), []);
  assert.ok(p.run(() => tt.meshes(tt.fur('hall').model, (q) => q.mat === 'carcass' || q.mat === 'front').length) > 20);
  /* the edges banded (furniture.js: bandEdges): all but those hidden all over by other LDSP boards against them (not a door) — those to a wall,
     the floor, the ceiling, the entrance door's frame too; a door all four. The right column's shelf: to the opening (x0); the reveal's right
     cladding: set (bandSet), all four (by itself the side by the bearing wall would hide its back edge, the top cladding its top); the left false
     panel's middle rib: to the opening; the mezzanine's side: all four (the ceiling over it, the walls behind); the left false panel: all four
     (the mezzanine 2 over it); its side by the opening: set, all four (the front panel would hide its front edge); the right column's back panel
     and its side by the bearing wall: underneath by the rule (the feet; the side its ends too), the top added (bandAdd: under the mezzanine) */
  const band = (n) => p.run((n) => tt.fur('hall').current.parts.find((q) => q.name === n).band, n);
  assert.deepStrictEqual(['Полка правой колонны', 'Обрамление откоса правое', 'Ребро левой колонны — среднее', 'Бок антресоли — центральный корпус',
    'Лицевая панель левой колонны', 'Фасад антресоли', 'Боковина левой колонны', 'Задняя стенка правой колонны',
    'Боковина правой колонны у несущей стены'].map(band), [['x0'], ['y0', 'y1', 'z0', 'z1'], ['x0'], ['y0', 'y1', 'z0', 'z1'], ['x0', 'x1', 'y0', 'y1'],
    ['x0', 'x1', 'y0', 'y1'], ['y0', 'y1', 'z0', 'z1'], ['y0', 'y1'], ['x0', 'x1', 'y0', 'y1']]);
  // the mezzanine's shelves: their ends bare (bandOff) — in one box the one at the partition too (it starts 16 off the wall: the end's back open)
  const shelves = () => p.run(() => tt.fur('hall').current.parts.filter((q) => q.name.startsWith('Полка антресоли')).map((q) => q.band));
  assert.deepStrictEqual(shelves(), [['z0', 'z1'], ['z0', 'z1']]);
  const one = p.document.querySelector('#h-tMezzOne'); one.checked = true; one.dispatch('change');
  assert.deepStrictEqual(shelves(), [['z0', 'z1'], ['z0', 'z1']]);
  one.checked = false; one.dispatch('change');
  /* a board 600 × 16 × 400 lying, every edge banded: 4 strips of 5 faces (outside, two bevels, two ends), 6 vertices a face; at a corner
     outside to the board's corner 0.214 short of its faces (0.8·tan 15°), against the board 0.8 short of the corner both ways — the mitre */
  const v = p.run(() => {
    const a = bandGeo([0.6, 0.016, 0.4], 1, [[1, 1], [0, 0], [1, 1]], BAND * MM, 1).attributes.position.array, s = new Set();
    for (let j = 0; j < a.length; j += 3) s.add([a[j], a[j + 1], a[j + 2]].map((x) => Math.round(x * 1e7) / 1e4).join(' '));
    return [a.length / 3, ['300 7.7856 200', '300 -7.7856 -200', '299.2 8 199.2', '-299.2 -8 199.2', '300 8 200'].map((k) => s.has(k))];
  });
  assert.deepStrictEqual(v, [120, [true, true, true, true, false]]);
  /* the board's end faces (px, nx, py…): bare ones the chipboard — one material for every board, its own picture, not the band's nor the face's;
     those under the band the band's (far off the depth buffer mixes them with the band: of one colour, no chips flicker through) */
  assert.deepStrictEqual(p.run(() => { const ms = tt.meshes(tt.fur('hall').model, (q) => q.mat === 'carcass' || q.mat === 'front'), chip = new Set(), faces = new Set();
    let under = 0, wrong = 0;
    ms.forEach((o) => { const q = o.userData.part, s = [q.x1 - q.x0, q.y1 - q.y0, q.z1 - q.z0], t = s.indexOf(Math.min(...s));
      const b = o.children.find((c) => c.userData.band === true);
      o.material.forEach((m, i) => { if (i >> 1 === t) { faces.add(m); return; }
        const on = q.band.includes('xyz'[i >> 1] + (1 - i % 2));
        if (on) { under++; if (!b || m !== b.material[0]) wrong++; } else chip.add(m); }); });
    const [c] = chip; return [chip.size, !!c.map, faces.has(c), under > 20, wrong]; }), [1, true, false, true, 0]);
  /* its outline: the board's own edges (a banded one's under the band) — not the part's whole box, whose edges along the band hang 0.214 off
     its bevels; along the band its edges are the band's lines */
  assert.deepStrictEqual(p.run(() => tt.meshes(tt.fur('hall').model, (q) => q.mat === 'carcass' || q.mat === 'front')
    .filter((o) => !o.children.find((c) => c.geometry.kind === 'THREE.EdgesGeometry' && c.geometry.args[0] === o.geometry)).map((o) => o.userData.part.name)), []);
  // the band's lines (its strips' edges: its joints with the board, its mitres, its bevels) on every banded board, always, as the board's joint lines
  assert.deepStrictEqual(p.run(() => { const ls = [], f = tt.fur('hall'); tt.find(f.model, (o) => { if (o.userData.bandLine === true) ls.push(o); return false; });
    const ms = tt.meshes(f.model, (q, o) => o.children.some((c) => c.userData.band === true));
    return [ls.length === ms.length, ls.every((l) => l.material === l.parent.parent.children[0].material)]; }), [true, true]);
  const k = runPage(PAGES.app, { parentWin: { appView: 'kitchen' } }); k.tick();
  assert.strictEqual(k.run(() => tt.find(tt.fur('kitchen').model, (o) => o.userData.band === true)), null);
  assert.strictEqual(k.run(() => tt.fur('kitchen').current.parts.some((q) => 'band' in q)), false);
});

check('прихожая: шкаф целиком — корпуса и фасады — в 4 мм от боковых стен и в 10 от потолка', () => {
  const p = runPage(PAGES.app, { parentWin: { appView: 'hall' } }); p.tick();
  twoBoxes(p);
  // the carcasses' and the fronts' outer box, hall mm: [x0, x1, top]; then the false panel and the column below the mezzanine
  const box = () => p.run(() => {
    const ps = tt.fur('hall').current.parts;
    const ext = (q) => [Math.min(...q.map((x) => x.x0)), Math.max(...q.map((x) => x.x1)), Math.max(...q.map((x) => x.y1))];
    const all = (m) => ps.filter((x) => x.mat === m), low = (m) => all(m).filter((x) => x.y1 <= 2000);
    return [ext(all('carcass')), ext(all('front')), ext(low('carcass')).slice(0, 2), ext(low('front')).slice(0, 2)];
  });
  const at = [[4, 1196, 2590], [4, 1196, 2590], [4, 1196], [4, 1196]];
  assert.deepStrictEqual(box(), at, 'two mezzanine boxes');
  const hq = (s) => p.document.querySelector('[data-panel="hall"]').querySelector(s);
  const one = hq('#h-tMezzOne'); one.checked = true; one.dispatch('change');
  // one box: the same
  assert.deepStrictEqual(box(), at, 'one box');
  // the mezzanine's carcass from the false panel's strip (56: the box from 72), the false panel over the rest, to 4
  const up = p.run(() => { const q = tt.fur('hall').current.parts.filter((x) => x.mat === 'carcass' && x.y0 >= 2000);
    return [Math.min(...q.map((x) => x.x0)), Math.max(...q.map((x) => x.x1)), Math.max(...q.map((x) => x.y1))]; });
  assert.deepStrictEqual(up, [56, 1196, 2590]);
  // the feet too, in the middle of the boards' ends: the left column's under its side by the opening, the right column's 24 from its sides' ends
  const fx = p.run(() => tt.fur('hall').current.feet.map((f) => f[0]));
  assert.deepStrictEqual([Math.min(...fx), Math.max(...fx)], [64, 1172]);
  /* the right column's pucks (hexagons 16 across the flats, mm, the six corners): all along its sides (a flat to the bearing wall and to
     the front), so they stay within both — from the bearing wall's face to the front's; by the right wall their corners 24 − 9.2 off it */
  const pk = p.run(() => { const f = tt.fur('hall'), rx = f.P.W - f.P.Rw, xb = Math.max(...f.current.parts.map((q) => q.x1));
    const ps = f.model.children.filter((o) => o.geometry && o.geometry.args && o.geometry.args[3] === 6 && tt.mm(o.position.x) > rx);
    const c = (o, k) => [0, 1, 2, 3, 4, 5].map((i) => (o.position[k] + o.geometry.args[0] * Math.cos(Math.PI / 3 * i + o.rotation.y
      - (k === 'x' ? Math.PI / 2 : 0))) / MM);
    const far = ps.filter((o) => tt.mm(o.position.x) > (rx + xb) / 2);
    return { front: f.current.Dc + f.P.TF, xb, z: ps.map((o) => c(o, 'z')), turn: ps.map((o) => o.rotation.y), x: far.map((o) => c(o, 'x')) }; });
  assert.deepStrictEqual([pk.z.length, pk.turn], [4, Array(4).fill(Math.PI / 2)]);
  assert.ok(pk.z.every((z) => Math.min(...z) > -1e-6 && Math.max(...z) < pk.front + 1e-6), JSON.stringify(pk.z.map((z) => [Math.min(...z), Math.max(...z)])));
  assert.ok(pk.x.every((x) => Math.abs(Math.max(...x) - (pk.xb - 24 + 8 / Math.cos(Math.PI / 6))) < 1e-6), JSON.stringify(pk.x.map((x) => Math.max(...x))));
});

check('прихожая: без «Шкафов» на плане — только в своей вкладке, поднимается из пола, не выше потолка', () => {
  const storage = new Map([['apt-view-plan-v1', JSON.stringify({ furn: false })]]);
  const p = runPage(PAGES.app, { storage, parentWin: { appView: 'plan' } }); p.tick();
  assert.strictEqual(p.run('VIEWS.hall.furniture().model'), null, 'not built while the hall is not in the scene');
  p.run('showView("hall")'); p.tick(25, 17);
  const m = p.run('(f=>({y:f.model.position.y, s:presence("hall")}))(VIEWS.hall.furniture())');
  near(m.s, 0.5, 'halfway'); near(m.y, -1.345, 'halfway up out of the floor');   // half the cabinet's 2590
  p.fly();
  assert.deepStrictEqual(p.run('(f=>[f.model.visible, f.model.position.y])(VIEWS.hall.furniture())'), [true, 0]);
  p.run('showView("plan")'); p.fly();
  assert.strictEqual(p.run('VIEWS.hall.furniture().model.visible'), false, 'hidden on the plan');
  // a lower ceiling takes the cabinet down with it
  p.run('setModel({H:2500})'); p.tick();
  p.run('showView("hall")'); p.fly();
  assert.deepStrictEqual(p.run('(f=>[f.P.H, f.P.Ht])(VIEWS.hall.furniture())'), [2490, 492]);
  assert.strictEqual(p.document.getElementById('h-Hc').textContent, '2500 мм');
});

check('прихожая: отделка, фасады, «Стены и двери», размеры, деталировка, настройки по умолчанию', () => {
  const storage = new Map();
  let p = runPage(PAGES.app, { storage, parentWin: { appView: 'hall' } }); p.tick();
  let hp = p.document.querySelector('[data-panel="hall"]');
  const hq = (s) => hp.querySelector(s), sub = () => hq('#h-cabSize').textContent + ' · ' + hq('#h-cab').textContent;
  const pressed = () => hp.querySelectorAll('[data-door]').filter((b) => b.getAttribute('aria-pressed') === 'true').map((b) => b.dataset.door);
  // finishes: brown decor on both at first; the swatch menu has the carcass and the fronts only
  assert.strictEqual(hq('[data-decor="H1386"]').querySelector('.tags').innerHTML, '<b>К</b><b>Ф</b>');
  {
    const ctx = p.document.getElementById('ctx');
    hq('[data-uc="#F1F0EA"]').dispatch('contextmenu', { clientX: 100, clientY: 100 });
    assert.deepStrictEqual(ctx.querySelectorAll('[data-where]').filter((b) => !b.hidden).map((b) => b.dataset.where), ['carcass', 'front']);
    ctx.querySelector('[data-where="front"]').click();
    // two decors: the area of each, by its full name
    assert.match(sub(), /мм · корпус — Базовый коричневый декор; фасады — Белый премиум W1000 ST9 · 33 детали · 158 ед. фурнитуры · ЛДСП 16 · Базовый коричневый декор: [\d.]+ м²; ЛДСП 16 · Белый премиум W1000 ST9: [\d.]+ м²$/);
  }
  // eight dimension lines and three between the shelves (a line and a label each)
  assert.strictEqual(p.run('VIEWS.hall.furniture().dims.children.length'), 22);
  // fronts
  assert.deepStrictEqual(pressed(), ['closed']);
  hq('[data-door="open"]').click();
  assert.strictEqual(p.run('VIEWS.hall.furniture().doors.every(d=>d.t===d.max)'), true);
  hq('[data-door="hidden"]').click(); assert.deepStrictEqual(pressed(), ['hidden']);
  // no box for the entrance door (it opens by a click on it)
  assert.strictEqual(hq('#h-tEntry'), null);
  // «Стены и двери» off: the walls, the entrance door and its swing go
  const walls = hq('#h-tWall'); walls.checked = false; walls.dispatch('change'); p.tick();
  assert.deepStrictEqual(p.run('[wallGroup.visible, doorGroup.visible, arcs.visible]'), [false, false, false]);
  walls.checked = true; walls.dispatch('change'); p.tick();
  assert.deepStrictEqual(p.run('[wallGroup.visible, doorGroup.visible]'), [true, true]);
  // cut list: every part; the same as CSV
  assert.match(hq('#h-tot').innerHTML, /^<span>33 детали<\/span>/);
  const csv = hq('#h-csv').value.split('\n');
  assert.strictEqual(csv.slice(1).reduce((s, l) => s + +l.split(';')[5], 0), 33);
  // a narrower and lower opening on the plan: the opening in the light follows it
  p.run('setModel({eD0:150, eD1:900, eDH:1990})'); p.tick();
  assert.strictEqual(hq('#h-Ow').textContent, '714 × 1972 мм');
  p.run('setModel({})'); p.tick();
  // remembered: the cabinet and its finishes, without what follows the walls
  const gc = hq('[data-p="Gc"]'); gc.value = '20'; gc.dispatch('input');
  hq('[data-decor="H3154"]').click();
  hq('#h-saveDef').click();
  const saved = JSON.parse(storage.get('apt-hall-v2'));
  assert.deepStrictEqual([saved.P.Gc, ['W', 'H', 'Lw', 'Rw', 'Ht', 'Rv'].some((k) => k in saved.P), saved.FIN.front.decor], [20, false, 'H3154']);
  p = runPage(PAGES.app, { storage, parentWin: { appView: 'hall' } }); p.tick();
  hp = p.document.querySelector('[data-panel="hall"]');
  assert.deepStrictEqual(p.run('(f=>[f.P.H,f.P.Ht,f.P.Lw])(VIEWS.hall.furniture())'), [2580, 582, 72]);
  assert.match(sub(), /^1192 × 2580 × 400 мм · Дуб Чарльстон тёмно-коричневый/);
  assert.deepStrictEqual(pressed(), ['hidden'], 'the view remembers the fronts taken off');
  hq('#h-resetDef').click();
  assert.deepStrictEqual(p.run('(f=>[f.P.H,f.P.Ht])(VIEWS.hall.furniture())'), [2590, 592]);
  assert.ok(!storage.has('apt-hall-v2'));
  assert.strictEqual(sub(), '1192 × 2590 × 400 мм · Базовый коричневый декор · 33 детали · 158 ед. фурнитуры · ЛДСП 16: 6.82 м²');
});

check('прихожая: шкаф следует проёму с «Планировки», откос — размер двери, рамка боковых стен', () => {
  const storage = new Map();
  const p = runPage(PAGES.app, { storage, parentWin: { appView: 'plan' } }); p.tick();
  // the opening moves and grows on the plan: the false panel and the column reach its sides, the mezzanine sits on its top (2 off them)
  p.run('setModel({eD0:150, eD1:1000, eDH:2100})'); p.tick();
  assert.deepStrictEqual(p.run('(f=>[f.P.Lw,f.P.Rw,f.P.Ht])(VIEWS.hall.furniture())'), [168, 218, 508]);
  // the door frame sits as deep as the reveal; the plan's slider stops where the 70 mm frame leaves the 200 mm wall
  slide(p, 'eRv', 300); p.tick();
  assert.strictEqual(p.run('A.eRv'), 130);
  assert.deepStrictEqual([p.run('VIEWS.hall.furniture().P.Rv'), round(p.run('doors[0].g.position.z'), 3)], [130, -0.2]);
  // the side walls up to the kitchen wall: the whole bathroom doorway, so its door shows too
  p.run('showView("hall")'); p.fly();
  const sd = p.document.getElementById('hFrameSd'); sd.value = '1900'; sd.dispatch('input');
  assert.deepStrictEqual(p.run(hallWalls).find((x) => x.id === 'hallBath').r, [-100, 0, 0, 1900]);
  assert.deepStrictEqual(p.run('doors.map(d=>d.g.visible)'), [true, true]);
  assert.deepStrictEqual(JSON.parse(storage.get('apt-view-hall-v1')), { Wm: 'auto', Wh: 100, Sd: 1900, sizes: true, decor: true, fronts: 'closed', dims: true, walls: true, xray: false });
  // a flight to the bathroom and back
  p.run('showView("bath")'); p.fly();
  assert.strictEqual(p.run('view'), 'bath');
  p.run('showView("hall")'); p.fly();
  assert.deepStrictEqual(p.run('[view, wallLines.length]'), ['hall', 3]);
});

check('прихожая: шкаф идёт за потолком, зазор до него остаётся; сохраняется зазор, а не высота', () => {
  const storage = new Map();
  const p = runPage(PAGES.app, { storage, parentWin: { appView: 'hall' } }); p.tick();
  const hq = (s) => p.document.querySelector('[data-panel="hall"]').querySelector(s);
  const H = () => p.run(() => tt.fur('hall').P.H);
  const gc = hq('[data-p="Gc"]'); gc.value = '8'; gc.dispatch('input');
  slide(p, 'H', 2400); p.tick();
  assert.strictEqual(H(), 2392, '8 under the ceiling');
  slide(p, 'H', 2700); p.tick();
  assert.strictEqual(H(), 2692, 'up with it');
  hq('#h-saveDef').click();
  const saved = JSON.parse(storage.get('apt-hall-v2')).P;
  assert.deepStrictEqual([saved.Gc, 'H' in saved], [8, false]);
});

check('прихожая: размеры шкафа — внутри прихожей, в 60 от стен; ширины левой и правой стоек цепочкой с проёмом', () => {
  const p = runPage(PAGES.app, { parentWin: { appView: 'hall' } }); p.tick();
  // each line's label (in its middle), hall mm
  const ds = p.run(`VIEWS.hall.furniture().dims.children.slice(0,16).filter((o,i)=>i%2).map(s=>[s.position.x,s.position.y,s.position.z].map(v=>Math.round(v/MM)))`);
  const W = 1200, H = 2590, D = 400, z = D + 60, r = Math.round;   // the cabinet 10 under the ceiling
  // nothing past the cabinet's sides (0 and W: the walls)
  ds.forEach((q) => assert.ok(q[0] >= 0 && q[0] <= W, 'inside the hall: ' + q));
  // the height by the right wall, the mezzanine's by the left one, 60 in; the depth over the top by the right wall, to its fronts (400: the carcass 2 shallower)
  assert.deepStrictEqual(ds[1], [W - 60, r(H / 2), z]);
  assert.deepStrictEqual(ds[2], [60, r((1998 + H) / 2), z], 'from the mezzanine\'s bottom (the opening\'s top less its cladding and the gap)');
  assert.deepStrictEqual(ds[7], [W - 60, H + 140, D / 2]);
  // the cabinet's width over it, 4 off each wall
  assert.deepStrictEqual(ds[0], [W / 2, H + 140, z]);
  // at 260: the left column 68 (4 off the wall), the opening between the claddings 856, the right column 268 — end to end
  assert.deepStrictEqual([3, 4, 5].map((i) => ds[i]), [[38, 260, z], [72 + 428, 260, z], [(928 + W - 4) / 2, 260, z]]);
  assert.deepStrictEqual(p.run('VIEWS.hall.furniture().P.Lw + 856 + VIEWS.hall.furniture().P.Rw'), W);
});

check('прихожая: размер между полками — в правой колонне и в каждом корпусе антресоли, в целых мм, за корпусом не виден', () => {
  const p = runPage(PAGES.app, { parentWin: { appView: 'hall' } }); p.tick();
  twoBoxes(p);
  const hq = (s) => p.document.querySelector('[data-panel="hall"]').querySelector(s);
  const gaps = () => p.run(() => tt.fur('hall').dims.userData.gaps);
  // where each stands, hall mm: the middle of the width and depth its boards share
  const at = () => p.run(() => tt.fur('hall').dims.children.slice(16).filter((o, i) => i % 2).map((s) => ['x', 'y', 'z'].map((k) => Math.round(s.position[k] / MM))));
  // the column; the mezzanine's central and right boxes, under their shelf
  assert.deepStrictEqual(gaps(), ['299', '272', '272']);
  assert.deepStrictEqual(at(), [[1054, 887, 200], [500, 2150, 186], [1062, 2150, 186]]);
  assert.deepStrictEqual(p.run(() => tt.fur('hall').dims.children.map((o) => o.material.depthTest === true)), [...Array(16).fill(false), ...Array(6).fill(true)]);
  // the mezzanine in one box: its sections, on either side of the partition
  const one = hq('#h-tMezzOne'); one.checked = true; one.dispatch('change');
  assert.deepStrictEqual(gaps(), ['299', '272', '272']);
  assert.deepStrictEqual(at().slice(1), [[504, 2150, 186], [1058, 2150, 186]]);
  const n = hq('[data-p="N"]'); n.value = '2'; n.dispatch('input');
  assert.deepStrictEqual(gaps(), ['614', '272', '272']);
});

check('прихожая: ящик для инструмента STANLEY FatMax на полу в углу у прохода на кухню — 662 × 293 × 295, в своей вкладке, когда рамка дошла до него, едет за стеной', () => {
  const p = runPage(PAGES.app, { parentWin: { appView: 'hall' } }); p.tick();
  const hq = (s) => p.document.querySelector('[data-panel="hall"]').querySelector(s);
  const cs = () => p.run(`(f=>{const g=f.things.children.find(o=>o.userData.toolCase===true);
    const box=o=>{const [sx,sy,sz]=o.geometry.args,p=o.position;return [p.x-sx/2,p.x+sx/2,p.y-sy/2,p.y+sy/2,p.z-sz/2,p.z+sz/2].map(v=>Math.round(v*1000));};
    const by=k=>g.children.filter(o=>o.userData[k]===true).map(box),bs=g.children.map(box);
    return {box:[0,1,2,3,4,5].map(i=>(i%2?Math.max:Math.min)(...bs.map(q=>q[i]))),base:by('base'),body:by('body'),lid:by('lid'),grip:by('grip'),latch:by('latch'),badge:by('badge'),info:infoOf(g.children[0]),visible:g.visible};})(VIEWS.hall.furniture())`);
  let r = cs();
  // hall axes: 10 from the right wall (1200) and from the kitchen wall (1900), the latches 14 out of its front toward the hall
  assert.deepStrictEqual(r.box, [883, 1190, 0, 295, 1228, 1890]);
  assert.deepStrictEqual(r.base, [[897, 1190, 0, 40, 1228, 1890]]);
  assert.deepStrictEqual(r.body, [[901, 1186, 40, 200, 1232, 1886]], 'the grey body 4 in from the base and the lid');
  assert.deepStrictEqual(r.lid, [[897, 1190, 200, 272, 1228, 1890]]);
  assert.strictEqual(r.grip.length, 1);
  assert.deepStrictEqual(r.grip[0].slice(2), [280, 295, 1498, 1620], 'the handle folded on the lid, in its middle');
  assert.deepStrictEqual(r.latch, [[883, 887, 170, 245, 1285, 1331], [883, 887, 170, 245, 1787, 1833]], 'two latches on the front, 80 in from the ends');
  assert.deepStrictEqual(r.badge, [[894, 897, 230, 258, 1514, 1604]]);
  assert.strictEqual(r.info.title, 'Ящик для инструмента STANLEY FatMax');
  assert.strictEqual(r.info.lines[0], '662 × 293 мм, высота 295 мм; 57 л.');
  // the view's frame at first (650) does not reach it; stretched to the kitchen wall it shows
  assert.strictEqual(r.visible, false);
  const sd = hq('#hFrameSd'); sd.value = String(sd.max); sd.dispatch('input'); p.tick();
  assert.strictEqual(cs().visible, true);
  // its footprint is on the plan with the cabinet's
  assert.ok(p.run('VIEWS.hall.furniture().foot') !== null);
  // the hall grows: the box goes with the kitchen wall
  slide(p, 'hL', p.run('APT_A.hL') + 100); p.tick();
  assert.deepStrictEqual(cs().body[0].slice(4), [1332, 1986]);
});

check('входная дверь: квадратные ручки на накладках, снаружи личинка, в прихожей вертушка, ничего не выходит за откос', () => {
  const p = runPage(PAGES.app, { parentWin: { appView: 'hall' } }); p.tick();
  // the handle's parts on the leaf, in its holder's mm: [x0, x1, y0, y1, z0, z1]; the leaf is -eLw…0 along x (hinged at 0), 0…70 across (the hall at 70)
  const parts = p.run(`doors.find(d=>d.hole==="entry:0").g.children.filter(m=>typeof m.userData.whole==="number").map(m=>{const g=m.geometry.args,c=m.position;
    return [[c.x,g[0]],[c.y,g[1]],[c.z,g[2]]].flatMap(([v,s])=>[v-s/2,v+s/2].map(u=>Math.round(u*1000)));})`);
  const hall = parts.filter((b) => b[4] >= 70), out = parts.filter((b) => b[5] <= 0);
  assert.strictEqual(hall.length + out.length, parts.length);
  // neck, lever, plate on each side; the thumb-turn in the hall (base, wing), the key cylinder and its keyway outside
  assert.deepStrictEqual([hall.length, out.length], [5, 5]);
  const eLw = p.run('A.eD1-A.eD0-2*EF-6');
  assert.deepStrictEqual(hall[2], [55 - eLw, 105 - eLw, 830, 1070, 70, 80], 'the plate, 80 in from the free edge');
  assert.deepStrictEqual(hall[1], [72 - eLw, 202 - eLw, 992, 1008, 114, 130], 'the lever toward the hinge, 60 out');
  assert.deepStrictEqual(out[1], [72 - eLw, 202 - eLw, 992, 1008, -60, -44]);
  assert.deepStrictEqual(hall[4].slice(2), [885, 915, 86, 104], 'the thumb-turn\'s wing');
  assert.deepStrictEqual(out[3].slice(2), [882, 918, -13, -10], 'the key cylinder under the lever');
  // the hall's side: nothing past the reveal the door sits in (A.eRv)
  assert.ok(Math.max(...hall.map((b) => b[5])) - 70 < p.run('A.eRv'));
});

check('входная дверь навешена на правый косяк и открывается наружу, к лестнице', () => {
  const p = runPage(PAGES.app, { parentWin: { appView: 'hall' } }); p.tick();
  // the hinge 3 in from the right bar of the frame; the leaf toward the left one
  assert.strictEqual(p.run('Math.round(entranceDoor().g.position.x*1000)'), p.run('A.eD1-EF-3'));
  assert.strictEqual(p.run('Math.round((entranceDoor().g.children[0].position.x)*1000)'), p.run('-(A.eD1-A.eD0-2*EF-6)/2'));
  // opened: its free edge is out on the stairs (past the frame's outer face), by the right jamb
  p.run('(entranceDoor().t=entranceDoor().max, doorsChanged())'); for (let i = 0; i < 200; i++) p.tick();
  const [x, z] = p.run(`(()=>{const d=entranceDoor(),eLw=(A.eD1-A.eD0-2*EF-6)*MM,a=d.s*d.a;return [d.g.position.x-eLw*Math.cos(a),d.g.position.z+eLw*Math.sin(a)].map(v=>Math.round(v*1000));})()`);
  assert.ok(z < p.run('-A.eRv-ED'), 'the free edge outside');
  assert.ok(x > p.run('(A.eD0+A.eD1)/2'), 'by the right jamb');
});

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
  assert.deepStrictEqual(dims(), ['Задняя стенка правой колонны', [H, D - T].map(String), [[-(D - T) / 2 - 60, T + 2, 0], [0, T + 2, Math.round(H / 2 + 60)]]]);   // (whole mm)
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

check('прихожая: выбранный цвет остаётся после перезагрузки, «Вернуть исходные» возвращает исходный', () => {
  const storage = new Map();
  const open = () => { const p = runPage(PAGES.app, { storage, parentWin: { appView: 'hall' } }); p.tick(); return p; };
  let p = open();
  const hq = (s) => p.document.querySelector('[data-panel="hall"]').querySelector(s);
  assert.strictEqual(p.run(() => VS.hall.fin), undefined, 'nothing kept before a choice');
  const sw = hq('[data-uc]'); sw.click();
  const chosen = { type: 'uni', color: sw.dataset.uc, name: sw.dataset.un };
  // a reload: the same browser storage, the carcass and the fronts in the colour chosen, the panel shows it
  p = open();
  assert.deepStrictEqual(p.run(() => [VS.hall.fin.carcass, VS.hall.fin.front]), [chosen, chosen]);
  assert.ok(hq('#h-cab').textContent.startsWith(chosen.name + ' · '), 'the cabinet\'s line names it');
  assert.strictEqual(hq(`[data-uc="${chosen.color}"]`).getAttribute('aria-pressed'), 'true');
  // only the hall's: the bathroom keeps its own
  assert.strictEqual(p.run(() => VS.bath.fin), undefined);
  // back to the defaults: the factory finish, and it is the one kept
  hq('#h-resetDef').click();
  p = open();
  assert.deepStrictEqual(p.run(() => VS.hall.fin.front), { type: 'wood', decor: 'H1386' });
});

check('прихожая: «Антресоль одним корпусом» остаётся после перезагрузки', () => {
  const storage = new Map();
  const open = () => { const p = runPage(PAGES.app, { storage, parentWin: { appView: 'hall' } }); p.tick(); return p; };
  let p = open();
  const one = () => p.document.querySelector('#h-tMezzOne');
  // one box to start with
  assert.deepStrictEqual([one().checked, p.run(() => tt.fur('hall').P.mezzOne)], [true, true]);
  assert.ok(p.run(() => tt.fur('hall').current.parts.some((q) => q.name === 'Перегородка антресоли')));
  one().checked = false; one().dispatch('change');
  // a reload: two boxes, the switch off
  p = open();
  assert.deepStrictEqual([one().checked, p.run(() => tt.fur('hall').P.mezzOne)], [false, false]);
  assert.ok(!p.run(() => tt.fur('hall').current.parts.some((q) => q.name === 'Перегородка антресоли')));
  one().checked = true; one().dispatch('change');
  p = open();
  assert.deepStrictEqual([one().checked, p.run(() => tt.fur('hall').P.mezzOne)], [true, true]);
});

check('прихожая: створки антресоли — по две петли, чашки Ø35 × 13 во внутренней стороне, в 22,5 от края у петель, в 100 от верха и низа', () => {
  const p = runPage(PAGES.app, { parentWin: { appView: 'hall' } }); p.tick();
  twoBoxes(p);
  /* each front: its hinge side and its hinges' cups — what, the way in, mm off its hinge-side edge (into it), off its bottom and its top,
     z off the columns' carcass's front edge (Dc: the door's inner face there, the mezzanine's carcass 2 behind it) */
  const cups = () => p.run(() => { const f = tt.fur('hall'), Dc = f.current.Dc;
    return f.current.parts.filter((q) => q.mat === 'front').map((q) => [q.name, q.hinge || null, (q.holes || []).filter((h) => h.k === 'cup').map((h) => {
      const e = q.hinge === 'L' ? h.at[0] - q.x0 : q.x1 - h.at[0];
      return [h.k, h.d, h.depth, h.ax, h.s, e, h.at[1] - q.y0, q.y1 - h.at[1], h.at[2] - Dc]; })]); });
  const two = (y) => [['cup', 35, 13, 'z', 1, 22.5, 100, y - 100, 0], ['cup', 35, 13, 'z', 1, 22.5, y - 100, 100, 0]];
  const H = p.run(() => { const f = tt.fur('hall'); return f.P.H - f.current.Hb - 2; });   // the door's height (2: the gap under it)
  const want = [['Фальш-панель антресоли', null, []], ['Фасад антресоли', 'L', two(H)], ['Фасад антресоли', 'R', two(H)],
    ['Фасад антресоли правый', 'R', two(H)]];
  const have = () => cups().filter(([n]) => /антресоли/.test(n));
  assert.deepStrictEqual(have(), want);
  // the mezzanine in one box: the same doors, the same hinges
  const one = p.document.querySelector('[data-panel="hall"]').querySelector('#h-tMezzOne'); one.checked = true; one.dispatch('change');
  assert.deepStrictEqual(have(), want);
  assert.deepStrictEqual(p.run(() => (({ name, holes }) => ({ name, holes }))(FITTINGS.hinge)), { name: 'Петля',
    holes: [{ k: 'cup', d: 35, depth: 13, from: 22.5 }, ...[-24, 24].map((u) => ({ k: 'cupScrew', d: 3, depth: 3, from: 28, u }))] });
});

check('прихожая: соединения сходятся — у каждого отверстия в торце ответное в прилегающей доске, под каждой ножкой своё, всё внутри своих досок и в целых мм; форма крепежа (tt.shapes)', () => {
  const p = runPage(PAGES.app, { parentWin: { appView: 'hall' } }); p.tick();
  twoBoxes(p);
  const hq = (s) => p.document.querySelector('[data-panel="hall"]').querySelector(s);
  // the faults of the cabinet's joints and of its fittings' shapes (harness.js: tt.joints, tt.shapes)
  const faults = () => p.run(() => [...tt.joints('hall'), ...tt.shapes('hall')]);
  assert.deepStrictEqual(faults(), [], 'as it starts');
  const set = (k, v) => { const e = hq(`[data-p="${k}"]`); e.value = String(v); e.dispatch('input'); };
  const one = hq('#h-tMezzOne'); one.checked = true; one.dispatch('change'); assert.deepStrictEqual(faults(), [], 'the mezzanine in one box');
  hq('[data-thick="18"][data-for="TF"]').click(); assert.deepStrictEqual(faults(), [], 'fronts 18');
  const tries = [['Pl', 50], ['Pl', 55], ['Pl', 120], ['Gc', 0], ['Gc', 7], ['Gw', 0], ['Gw', 3], ['Gw', 10], ['D', 300], ['N', 2], ['N', 8]];
  tries.forEach(([k, v]) => { set(k, v); assert.deepStrictEqual(faults(), [], `${k} ${v}`); });
  // the plinth from 50 to 120: its slider stops there, a value past them comes within
  assert.deepStrictEqual(['min', 'max'].map((a) => hq('[data-p="Pl"]').getAttribute(a)), ['50', '120']);
  set('Pl', 200); assert.strictEqual(p.run(() => tt.fur('hall').P.Pl), 120);
  set('Pl', 40); assert.strictEqual(p.run(() => tt.fur('hall').P.Pl), 50);
  // the column's shelves up to 8: its slider stops there, a value past it comes within
  assert.strictEqual(hq('[data-p="N"]').getAttribute('max'), '8');
  set('N', 12); assert.strictEqual(p.run(() => tt.fur('hall').P.N), 8);
});

check('прихожая: крепёж формой (fittingShape) — из своих отверстий: шкант через стык, петля с изгибом по заходу двери; tt.shapes ловит лишнее', () => {
  const p = runPage(PAGES.app, { parentWin: { appView: 'hall' } }); p.tick();
  // each kind its bodies (k), in order; every fitting of the list has them
  const kinds = p.run(() => { const { fits } = tt.fur('hall').current, o = {};
    fits.forEach((f) => { o[f.id] = o[f.id] || new Set(); o[f.id].add(fittingShape(f, fits).map((b) => b.k).join(' ')); });
    return Object.fromEntries(Object.entries(o).map(([k, v]) => [k, [...v]])); });
  assert.deepStrictEqual(kinds, { cam: ['case socket wall thread collar rod sleeve head headSocket'], dowel: ['dowel'], confirmat: ['head socket neck thread'],
    hinge: ['cup screw screw flange boss wings screw screw rail arm'], connector: ['sleeve knurl head socket screw screwHead socket'], foot: ['puck pin insert'] });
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
  /* the feet drawn from their shape: a puck and a pin each (the pin threaded: its triangles, bodyTris — Ø6 at most, from the puck's top 19 up
     — the board 5 over it, 14 into the insert) */
  assert.deepStrictEqual(p.run(() => { const m = tt.fur('hall').model, ch = m.children.filter((o) => o.geometry), n = tt.fur('hall').current.feet.length;
    const pins = ch.filter((o) => o.userData.foot === 'pin').map((o) => { const a = o.geometry.attributes.position.array, y = a.filter((_, j) => j % 3 === 1);
      const c = [0, 2].map((j) => { const v = a.filter((_, q) => q % 3 === j); return (Math.min(...v) + Math.max(...v)) / 2; });
      let r = 0; for (let q = 0; q < a.length; q += 3) r = Math.max(r, Math.hypot(a[q] - c[0], a[q + 2] - c[1]));
      return [o.geometry.kind, tt.mm(2 * r), tt.mm(Math.min(...y)), tt.mm(Math.max(...y))].join(); });
    return [ch.filter((o) => o.geometry.kind === 'THREE.CylinderGeometry').length / n, pins.length / n, [...new Set(pins)]]; }),
  [1, 1, ['THREE.BufferGeometry,6,5,24']]);
  /* the thread on a foot's pin (an M6 stud: its core 4.9, a fin Ø6 every 1, edge to edge — 0.5 each way —, its tip chamfered 1, 1 short of
     the insert's far end) and on its insert (from the board's face 15 in: its core Ø9 in the hole's Ø10, its fins Ø11 every 2.5 cut their way) */
  assert.deepStrictEqual(p.run(() => { const { fits } = tt.fur('hall').current, f = fits.find((x) => x.id === 'foot'), bs = fittingShape(f, fits);
    const B = (k) => bs.find((b) => b.k === k), fins = (b, d) => b.prof.filter(([, x]) => x === d).map(([t]) => t);
    return [B('pin').len, B('pin').prof.slice(0, 4), fins(B('pin'), 6).length, B('pin').prof.slice(-2).map((x) => x.map((v) => +v.toFixed(6))), B('insert').len, B('insert').cut,
      B('insert').prof[0], fins(B('insert'), 11), B('insert').prof.slice(-1)[0]]; }),
  [19, [[0, 4.9], [0, 4.9], [0.5, 6], [1, 4.9]], 18, [[18, 4.9], [19, 2.9]], 15, 9, [0, 9], [1.25, 3.75, 6.25, 8.75, 11.25], [15, 7]]);
  assert.deepStrictEqual(p.run(() => tt.shapes('hall')), []);
  /* what it finds: a dowel longer than its holes, a puck up into the board, a kind without a shape, a confirmat's thread with its core wider
     than its hole (its fins wider: they cut their way) */
  assert.deepStrictEqual(p.run(() => { const B = FITTINGS.dowel.body.len, P = FITTINGS.foot.body.puck, C = FIT_SHAPE.connector, K = FITTINGS.confirmat.body.core;
    FITTINGS.dowel.body.len = 40; FITTINGS.foot.body.puck = 200; delete FIT_SHAPE.connector; FITTINGS.confirmat.body.core = 6;
    const r = [...new Set(tt.shapes('hall').map((s) => s.split(' — ').slice(0, 2).join(' — ').replace(/ в \[.*/, '').replace(/«.*»/, '«…»')))];
    FITTINGS.dowel.body.len = B; FITTINGS.foot.body.puck = P; FIT_SHAPE.connector = C; FITTINGS.confirmat.body.core = K; return r.sort(); }),
  ['dowel: вне отверстий — Шкант', 'pin: в доске «…» — Опора регулируемая', 'puck: в доске «…» — Опора регулируемая', 'thread: вне отверстий — Конфирмат',
    'крепёж без формы — connector']);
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
  assert.deepStrictEqual(r, { same: true, n: 593, spans: true, door: ['boss', 'cup', 'flange', 'screw'], mats: ['fitDark', 'fitPlastic', 'fitSteel', 'fitWood'], over: true, holes: 0 });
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

check('прихожая: «Фурнитура» — по умолчанию крепёж в деталях, отверстия под ним скрыты; без неё — отверстия; остаётся после перезагрузки', () => {
  const storage = new Map();
  const open = () => { const p = runPage(PAGES.app, { storage, parentWin: { appView: 'hall' } }); p.tick(); p.run(() => showView('hall')); p.tick(100); return p; };
  let p = open();
  const box = () => p.document.querySelector('#h-tFits');
  // the cabinets' fitting meshes and holes (tt.fitSeen; the fronts on: those that go with them too), shown or not, each as many
  const seen = () => p.run(() => { const s = tt.fitSeen('hall'), u = (a, b) => [...new Set([...a, ...b])];
    return [s.n.fit > 0 && s.n.hole > 0, u(s.fit, s.offFit), u(s.hole, s.offHole), VS['hall'].fits !== false]; });
  assert.deepStrictEqual([box().checked, seen()], [true, [true, [true], [false], true]]);
  box().checked = false; box().dispatch('change'); p.tick();
  assert.deepStrictEqual(seen(), [true, [false], [true], false]);
  p = open(); assert.deepStrictEqual([box().checked, seen()], [false, [true, [false], [true], false]], 'after a reload');
  box().checked = true; box().dispatch('change'); p.tick();
  assert.deepStrictEqual(seen(), [true, [true], [false], true]);
});

check('прихожая: без фасадов — эксцентрики, что держали фасад из корпуса, сняты с ним: на их месте отверстия; шканты и прочий крепёж — на месте', () => {
  const p = runPage(PAGES.app, { parentWin: { appView: 'hall' } }); p.tick(); p.run(() => showView('hall')); p.tick(100);
  const q = (s) => p.document.querySelector('[data-panel="hall"]').querySelector(s);
  /* the cabinets' fitting meshes and holes (tt.fitSeen): those that go with a front (the cams into the fronts: their housings, 11 of them,
     their holes in the carcass boards, 22) and the rest, shown or not */
  const seen = () => p.run(() => { const s = tt.fitSeen('hall'); return [s.off, s.cams, s.n.offHole, s.offFit, s.offHole, s.fit, s.hole]; });
  const base = ['case socket wall', 11, 22];
  assert.deepStrictEqual(seen(), [...base, [true], [false], [true], [false]]);
  q('[data-door="hidden"]').click(); p.tick();
  assert.deepStrictEqual(seen(), [...base, [false], [true], [true], [false]]);
  q('[data-door="closed"]').click(); p.tick();
  assert.deepStrictEqual(seen(), [...base, [true], [false], [true], [false]]);
  // «Фурнитура» off: every hole, the fronts on or off
  const box = q('#h-tFits'); box.checked = false; box.dispatch('change'); p.tick();
  assert.deepStrictEqual(seen(), [...base, [false], [true], [false], [true]]);
  q('[data-door="hidden"]').click(); p.tick();
  assert.deepStrictEqual(seen(), [...base, [false], [true], [false], [true]]);
});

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

check('прихожая: левая колонна — три ребра на шкантах, задняя стойка на конфирматах и шкантах со стяжками, бок к лицевой панели на шкантах со стяжками', () => {
  const p = runPage(PAGES.app, { parentWin: { appView: 'hall' } }); p.tick();
  twoBoxes(p);
  const r = p.run(() => {
    const f = tt.fur('hall'), ps = f.current.parts, one = (n) => ps.find((q) => q.name === n);
    return { T: 16, Lw: f.P.Lw, Dc: f.current.Dc, Hb: f.current.Hb, FL: f.current.FL,
      ribs: ps.filter((q) => /^Ребро левой/.test(q.name)).map((q) => ({ name: q.name, box: [q.x0, q.x1, q.y0, q.y1, q.z0, q.z1], holes: q.holes })),
      side: one('Боковина левой колонны').holes, front: one('Лицевая панель левой колонны').holes,
      post: (q => ({ box: [q.x0, q.x1, q.y0, q.y1, q.z0, q.z1], holes: q.holes }))(one('Задняя стойка левой колонны')),
      // in the scene: a dark cylinder for each hole of the column's board
      meshes: tt.meshes(f.model, (q) => q.holes && /левой колонны/.test(q.name)).map((m) => m.children.filter((o) => o.userData.hole).length) };
  });
  const { T, Lw, Dc, Hb, FL } = r, xs = Lw - T, xm = Math.round((4 + xs) / 2), ys = [FL, Math.round((FL + Hb - T) / 2), Hb - T];
  // the side lines the opening's reveal too: from the door frame (Rv into the opening) to the front, on the feet; no board of its own
  assert.deepStrictEqual(p.run(() => tt.box(tt.fur('hall').current.parts.filter((q) => /^Боковина левой/.test(q.name)), 'xzy')), [xs, Lw, -100, Dc, FL, Hb]);
  assert.ok(!p.run(() => tt.fur('hall').current.parts.some((q) => q.name === 'Обрамление откоса левое')));
  /* between the wall (4 mm off it) and the side: at the bottom (on the feet), in the middle, at the top — all one length, in front of the
     back post (by the bearing wall, the side's height, as wide as they are) */
  assert.deepStrictEqual(r.ribs.map((q) => [q.name, q.box]),
    ['нижнее', 'среднее', 'верхнее'].map((n, i) => ['Ребро левой колонны — ' + n, [4, xs, ys[i], ys[i] + T, T, Dc]]));
  assert.deepStrictEqual(r.post.box, [4, xs, FL, Hb, 0, T]);
  // Ø8 × 22 in the rib, 100 from its ends; Ø8 × 13 in the side (from its inner face) and in the front (from its back)
  const d = (at, ax, s, depth) => ({ k: 'dowel', at, ax, s, d: 8, depth });
  const cf = (at, ax, s) => ({ k: 'confirmat', at, ax, s, d: 5, depth: 37 }), thru = (at, ax, s) => ({ k: 'confirmat', at, ax, s, d: 8, depth: T, through: true });
  r.ribs.forEach((q, i) => assert.deepStrictEqual(q.holes, [d([xs, ys[i] + T / 2, T + 100], 'x', -1, 22), d([xs, ys[i] + T / 2, Dc - 100], 'x', -1, 22),
    // and the confirmat through the post into its back end (Ø5 × 37)
    d([xm, ys[i] + T / 2, Dc], 'z', -1, 22), cf([xm, ys[i] + T / 2, T], 'z', 1)], q.name));
  /* the post: into the side four dowels with cam fittings, 100 from its ends and two evenly between — the screw (Ø8 × 30) in its end, 34
     from it the cam (Ø15 × 13) from inside the panel (the post's front face), 32 toward its middle the dowel; through it (Ø8) the ribs' confirmats */
  const py = [0, 1, 2, 3].map((i) => FL + 100 + Math.round(i * (Hb - FL - 200) / 3)), pm = (i) => (i < 2 ? 32 : -32);
  assert.deepStrictEqual(r.post.holes, [...py.flatMap((y, i) => [{ k: 'screw', at: [xs, y, T / 2], ax: 'x', s: -1, d: 8, depth: 30 },
    { k: 'cam', at: [xs - 34, y, T], ax: 'z', s: -1, d: 15, depth: 13 }, d([xs, y + pm(i), T / 2], 'x', -1, 22)]),
    ...ys.map((y) => thru([xm, y + T / 2, T], 'z', -1))]);
  /* the side into the front by its front end: four dowels with cam fittings, 100 from its bottom and top and two evenly between —
     the screw (Ø8 × 30) in the end, 34 from it the cam (Ø15 × 13) from inside the panel, 32 toward the side's middle the dowel;
     their mates in the front: Ø5 × 13 and Ø8 × 13 */
  const xc = Lw - T / 2, cy = [0, 1, 2, 3].map((i) => FL + 100 + Math.round(i * (Hb - FL - 200) / 3)), mi = (i) => (i < 2 ? 32 : -32);
  assert.deepStrictEqual(r.side.slice(0, 12), cy.flatMap((y, i) => [{ k: 'screw', at: [xc, y, Dc], ax: 'z', s: -1, d: 8, depth: 30 },
    { k: 'cam', at: [xs, y, Dc - 34], ax: 'x', s: 1, d: 15, depth: 13 }, d([xc, y + mi(i), Dc], 'z', -1, 22)]));
  assert.deepStrictEqual(r.front.slice(0, 8), cy.flatMap((y, i) => [{ k: 'screw', at: [xc, y, Dc], ax: 'z', s: 1, d: 5, depth: 13 },
    d([xc, y + mi(i), Dc], 'z', 1, 13)]));
  // the ribs' mates, the post's; then the feet's inserts (Ø10 × 16 from below): 24 in from the bearing wall and from the side's front end
  assert.deepStrictEqual(r.side.slice(-2), [[Lw - 8, FL, 24], [Lw - 8, FL, Dc - 24]].map((at) => ({ k: 'foot', at, ax: 'y', s: 1, d: 10, depth: 16 })));
  assert.deepStrictEqual(r.side.slice(12, -2), [...ys.flatMap((y) => [T + 100, Dc - 100].map((z) => d([xs, y + T / 2, z], 'x', 1, 13))),
    ...py.flatMap((y, i) => [{ k: 'screw', at: [xs, y, T / 2], ax: 'x', s: 1, d: 5, depth: 13 }, d([xs, y + pm(i), T / 2], 'x', 1, 13)])]);
  assert.deepStrictEqual(r.front.slice(8), ys.map((y) => d([xm, y + T / 2, Dc], 'z', 1, 13)));
  assert.deepStrictEqual(r.meshes, [28, 11, 4, 4, 4, 15]);
});

check('прихожая: крепёж правой колонны — шканты, шканты со стяжками, конфирматы и ответные отверстия', () => {
  const p = runPage(PAGES.app, { parentWin: { appView: 'hall' } }); p.tick();
  const r = p.run(() => {
    const f = tt.fur('hall'), ps = f.current.parts.filter((q) => /правой колонны/.test(q.name) && /^(Дно|Полка|Крышка|Цоколь)/.test(q.name));
    return { T: 16, rx: f.P.W - f.P.Rw, xb: f.P.W - f.P.Gw, Dc: f.current.Dc, N: f.P.N,
      parts: ps.map((q) => ({ name: q.name, y: q.y0, holes: q.holes || [] })),
      // in the scene: a dark cylinder for each hole of the column's board
      meshes: tt.meshes(f.model, (q) => q.holes && /правой колонны/.test(q.name)).map((m) => m.children.filter((o) => o.userData.hole).length) };
  });
  const { T, rx, xb, Dc } = r, x0 = rx + 50, x1 = xb - T - 50, ends = [[T, 1], [Dc, -1]];
  const shelves = r.parts.filter((q) => q.name === 'Полка правой колонны');
  assert.strictEqual(shelves.length, r.N);
  // a shelf: a dowel 50 in from the left and the right edge of its back end (on the side by the bearing wall) and of its front one (on the front side)
  shelves.forEach((q) => assert.deepStrictEqual(q.holes, ends.flatMap(([z, s]) => [x0, x1].map((x) => ({ k: 'dowel', at: [x, q.y + T / 2, z], ax: 'z', s, d: 8, depth: 22 })))));
  // the bottom and the top: at 50 the screw (Ø8 × 30), 34 from the end over it the cam (Ø15 × 13) from outside the column — the bottom's
  // from below, the top's from above; 32 toward the middle the dowel
  const cam = (q, up) => ends.flatMap(([z, s]) => [[x0, 1], [x1, -1]].flatMap(([x, i]) => [
    { k: 'screw', at: [x, q.y + T / 2, z], ax: 'z', s, d: 8, depth: 30 },
    { k: 'cam', at: [x, up ? q.y + T : q.y, z + s * 34], ax: 'y', s: up ? -1 : 1, d: 15, depth: 13 },
    { k: 'dowel', at: [x + i * 32, q.y + T / 2, z], ax: 'z', s, d: 8, depth: 22 }]));
  const [bottom, top] = ['Дно правой колонны', 'Крышка правой колонны'].map((n) => r.parts.find((q) => q.name === n));
  // and two confirmats (Ø5 × 37) in the end on the back panel, 100 from its ends
  const conf = (q) => [T + 100, Dc - 100].map((z) => ({ k: 'confirmat', at: [xb - T, q.y + T / 2, z], ax: 'x', s: -1, d: 5, depth: 37 }));
  assert.deepStrictEqual(bottom.holes.slice(0, -2), [...cam(bottom, false), ...conf(bottom)]);   // (and the plinth's mates: below)
  assert.deepStrictEqual(top.holes, [...cam(top, true), ...conf(top)]);
  // the side by the bearing wall and the front side lap over the back panel's ends alike (to the cabinet's edge), the back panel stands between them
  assert.deepStrictEqual(p.run(() => ['Задняя стенка правой колонны', 'Боковина правой колонны у несущей стены', 'Фасадная боковина правой колонны']
    .map((n) => tt.box([tt.fur('hall').current.parts.find((q) => q.name === n)], 'xz'))), [[xb - T, xb, T, Dc], [rx, xb, 0, T], [rx, xb, Dc, Dc + T]]);
  /* their mates in the side by the bearing wall (from its inner face back) and in the front side (from its inner face out): the back panel's
     cam screws (Ø5 × 13) and dowels (Ø8 × 13), then bottom up the plinth's dowels, the bottom's and the top's, the shelves' */
  const panels = p.run(() => ['Боковина правой колонны у несущей стены', 'Фасадная боковина правой колонны'].map((n) => tt.fur('hall').current.parts.find((q) => q.name === n).holes));
  const h = (k, d, at, s) => ({ k, at, ax: 'z', s, d, depth: 13 }), pq = r.parts.find((q) => /^Цоколь/.test(q.name));
  // the plinth 1 mm in from the sides' front edges (by the opening; furniture.js: PLINTH_SET), its fittings with it
  const px = rx + 1;
  assert.deepStrictEqual(p.run(() => tt.box([tt.fur('hall').current.parts.find((q) => /^Цоколь/.test(q.name))], 'xz')), [px, px + T, T, Dc]);
  // (on the feet: from FL up)
  const Hb = p.run(() => tt.fur('hall').current.Hb), FL = p.run(() => tt.fur('hall').current.FL), ym = FL + 500 + Math.round((Hb - FL - 1000) / 2),
    sy = [[FL + 500, 1], [ym - 16, 1], [Hb - 500, -1]];   // (the middle pair centred)
  const mates = (z, s) => [
    ...sy.flatMap(([y, i]) => [h('screw', 5, [xb - T / 2, y, z], s), h('dowel', 8, [xb - T / 2, y + i * 32, z], s)]),
    ...[20, 60].map((y) => h('dowel', 8, [px + T / 2, pq.y + y, z], s)),
    ...[bottom, ...shelves, top].flatMap((q) => [[x0, 1], [x1, -1]].flatMap(([x, i]) => q === bottom || q === top
      ? [h('screw', 5, [x, q.y + T / 2, z], s), h('dowel', 8, [x + i * 32, q.y + T / 2, z], s)] : [h('dowel', 8, [x, q.y + T / 2, z], s)]))];
  /* and in the side by the bearing wall, from its outer face, the right reveal's cladding's: it meets the side by its end — 150 from its
     bottom (on the feet) and top a dowel and a cam fitting, the cam (Ø15 × 13) from the opening's wall, 34 from the end, the dowel 32 toward
     the middle; three dowels (Ø8 × 22) evenly between */
  const rv = [0, 1, 2, 3, 4].map((i) => FL + 150 + Math.round(i * (Hb - FL - 300) / 4)), at0 = (y) => [rx + T / 2, y, 0], mi = (i) => (i ? -32 : 32);
  assert.deepStrictEqual(panels.map((q) => q.slice(0, -2)), [[...mates(T, -1), ...rv.flatMap((y, i) => (i % 4 ? [h('dowel', 8, at0(y), 1)]
    : [h('screw', 5, at0(y), 1), h('dowel', 8, at0(y + mi(i)), 1)]))], mates(Dc, 1)]);
  /* and last the feet's inserts (Ø10 × 16 from below), in the middle of the sides' ends, 24 from their ends by the opening and by the
     right wall (clear of the plinth's dowels) */
  assert.deepStrictEqual(panels.map((q) => q.slice(-2)), [8, Dc + 16 - 8].map((z) => [rx + 24, xb - 24].map((x) =>
    ({ k: 'foot', at: [x, FL, z], ax: 'y', s: 1, d: 10, depth: 16 }))));
  assert.deepStrictEqual(p.run(() => tt.fur('hall').current.parts.find((q) => q.name === 'Обрамление откоса правое').holes),
    rv.flatMap((y, i) => (i % 4 ? [{ k: 'dowel', at: at0(y), ax: 'z', s: -1, d: 8, depth: 22 }] : [
      { k: 'screw', at: at0(y), ax: 'z', s: -1, d: 8, depth: 30 }, { k: 'cam', at: [rx + T, y, -34], ax: 'x', s: -1, d: 15, depth: 13 },
      { k: 'dowel', at: at0(y + mi(i)), ax: 'z', s: -1, d: 8, depth: 22 }])));
  /* the back panel: into the sides three dowels with cam fittings in each end, 500 from its bottom and top (the dowel
     32 toward the middle) and one between (the pair centred), the cams from the wall's side; the confirmats go through it: Ø8, its whole thickness */
  const side = p.run(() => tt.fur('hall').current.parts.find((q) => q.name === 'Задняя стенка правой колонны').holes);
  assert.deepStrictEqual(side, [
    ...ends.flatMap(([z, s]) => sy.flatMap(([y, i]) => [
      { k: 'screw', at: [xb - T / 2, y, z], ax: 'z', s, d: 8, depth: 30 },
      { k: 'cam', at: [xb, y, z + s * 34], ax: 'x', s: -1, d: 15, depth: 13 },
      { k: 'dowel', at: [xb - T / 2, y + i * 32, z], ax: 'z', s, d: 8, depth: 22 }])),
    ...[bottom, top].flatMap((q) => [T + 100, Dc - 100].map((z) =>
      ({ k: 'confirmat', at: [xb - T, q.y + T / 2, z], ax: 'x', s: 1, d: 8, depth: T, through: true })))]);
  assert.deepStrictEqual(r.meshes, [22, 2 * r.N + 25, 2 * r.N + 18, 7, 16, ...Array(r.N).fill(4), 14]);
  // the plinth (80 high, on the feet): two dowels in each end, 20 from its top and bottom; a low one (50) — a quarter of its height in, whole mm
  const plinth = () => p.run(() => tt.fur('hall').current.parts.find((q) => /^Цоколь/.test(q.name)).holes.map((h) => [h.k, h.at[1], h.at[2], h.s, h.depth]));
  assert.deepStrictEqual(plinth().slice(0, 4), [['dowel', FL + 20, T, 1, 22], ['dowel', FL + 60, T, 1, 22], ['dowel', FL + 20, Dc, -1, 22], ['dowel', FL + 60, Dc, -1, 22]]);
  // its top into the bottom: a dowel and a cam fitting, the pair in the middle of its length, the cam behind it (from inside the column)
  const zc = (T + Dc) / 2, pTop = p.run(() => tt.fur('hall').current.parts.find((q) => /^Цоколь/.test(q.name)).holes.slice(4));
  assert.deepStrictEqual(pTop, [
    { k: 'screw', at: [px + T / 2, FL + 80, zc - 16], ax: 'y', s: -1, d: 8, depth: 30 },
    { k: 'cam', at: [px + T, FL + 46, zc - 16], ax: 'x', s: -1, d: 15, depth: 13 },
    { k: 'dowel', at: [px + T / 2, FL + 80, zc + 16], ax: 'y', s: -1, d: 8, depth: 22 }]);
  const under = p.run(() => tt.fur('hall').current.parts.find((q) => q.name === 'Дно правой колонны').holes.slice(-2));
  assert.deepStrictEqual(under.map((h) => [h.k, h.d, h.depth, h.at, h.ax, h.s]),
    [['screw', 5, 13, [px + T / 2, FL + 80, zc - 16], 'y', 1], ['dowel', 8, 13, [px + T / 2, FL + 80, zc + 16], 'y', 1]], 'its mates in the bottom, from below');
  const pls = p.document.querySelector('[data-panel="hall"]').querySelector('[data-p="Pl"]'); pls.value = '50'; pls.dispatch('input');
  assert.deepStrictEqual(plinth().slice(0, 4).map((h) => h[1]), [13, 37, 13, 37].map((y) => FL + y));
});

check('прихожая: петли антресоли — монтажные планки на боках или перегородке, на которых висят створки; фальш-панель на планке', () => {
  const p = runPage(PAGES.app, { parentWin: { appView: 'hall' } }); p.tick();
  twoBoxes(p);
  /* each board with plates: its name, its plates' screws [y, z] — Ø3 × 3 into its face at x, 37 behind the doors (384 − 37: they stand
     2 proud of the carcass, flush with the columns' fronts), 32 apart about the hinges */
  const plates = () => p.run(() => tt.fur('hall').current.parts.filter((q) => (q.holes || []).some((h) => h.k === 'plate'))
    .map((q) => [q.name, ...new Set(q.holes.filter((h) => h.k === 'plate').map((h) => `${h.d}×${h.depth} x${h.at[0]}${h.s > 0 ? '+' : '-'}`)),
      q.holes.filter((h) => h.k === 'plate').map((h) => [h.at[1], h.at[2]])]));
  // the doors 590 high: two hinges, 100 from the ends (2100, 2490), the shelf (2286…2302) clear of them
  const ys = [2084, 2116, 2474, 2506].map((y) => [y, 347]);
  /* two boxes: the left door on the central box's left side (72…88, from the false panel's inner edge: the door over it), its right face;
     the middle one on that box's right side (912…928), the right one on the right box's (1180…1196), their left faces */
  assert.deepStrictEqual(plates().map((q) => q.slice(0, 2)), [['Бок антресоли — центральный корпус', '3×3 x88-'], ['Бок антресоли — центральный корпус', '3×3 x912+'],
    ['Бок антресоли — правый корпус', '3×3 x1180+']]);
  assert.ok(plates().every((q) => JSON.stringify(q[2]) === JSON.stringify(ys)));
  /* the false panel on its strip (56…72, on the box's left side, 332…382: 50 deep, up to the carcass's front edge, the panel 2 off it —
     2 proud as the doors; its back edge, to the wall, bare): two connector bolts through both (the strip shorter than 1000), in the
     middle of its depth (357), 150 from its ends (2148, 2440) — clear of the left door's hinges' places (2075…2125, 2465…2515);
     the strip's front end into the false panel on three plain dowels across the 2 mm: one in the middle, one 100 from each end, their mates
     in the panel's inner face (384) */
  const strip = () => p.run(() => tt.fur('hall').current.parts.filter((q) => q.name === 'Планка фальш-панели антресоли').map((q) =>
    [q.x0, q.x1, q.y0, q.y1, q.z0, q.z1, q.band.includes('z0'), q.holes.filter((h) => h.k === 'connector').map((h) => [h.at[1], h.at[2]]),
      ...['screw', 'dowel'].map((k) => q.holes.filter((h) => h.k === k).map((h) => h.at[1]))]));
  assert.deepStrictEqual(strip(), [[56, 72, 1998, 2590, 332, 382, false, [[2148, 357], [2440, 357]], [], [2294, 2098, 2490]]]);
  const mates = () => p.run(() => tt.fur('hall').current.parts.find((q) => q.name === 'Фальш-панель антресоли').holes
    .map((h) => [h.k, h.at[1], h.at[2], h.s, h.gap]));
  assert.deepStrictEqual(mates(), [2294, 2098, 2490].map((y) => ['dowel', y, 384, 1, 2]));
  assert.deepStrictEqual(p.run(() => tt.joints('hall')), []);
  // across a gap a dowel alone (FITTINGS: gap): another fitting there won't build (fittingMates), and tt.joints finds one made so
  assert.deepStrictEqual(p.run(() => ['dowel', 'confirmat', 'cam', 'dowelCam'].map((id) => {
    try { return fittingMates(id, [0, 0, 0], { n: ['x', 1], m: ['y', 1], thick: 16, gap: 2 }).length; } catch (e) { return e.message; } })),
  [1, ...['Конфирмат', 'Эксцентриковая стяжка', 'Шкант + эксцентриковая стяжка'].map((n) => n + ': через зазор 2 мм нельзя — только шкант (FITTINGS: gap)')]);
  // the middle dowel made a cam fitting's screw (its mate too, across the gap as it was; in the cabinet's list of fittings a dowel still)
  assert.deepStrictEqual(p.run(() => { const ps = tt.fur('hall').current.parts, at = (h) => h.at[1] === 2294;
    Object.assign(ps.find((q) => q.name === 'Планка фальш-панели антресоли').holes.find((h) => h.k === 'dowel' && at(h)), { k: 'screw', depth: 30 });
    Object.assign(ps.find((q) => q.name === 'Фальш-панель антресоли').holes.find(at), { k: 'screw', d: 5 });
    return tt.joints('hall').map((s) => s.split(' — ')[0]); }), ['отверстия не по FITTINGS', 'ответные не по FITTINGS', 'через зазор 2 мм']);
  // one box: the middle door on the partition (920…936, half overlay), the right one on the box's right side
  const one = p.document.querySelector('#h-tMezzOne'); one.checked = true; one.dispatch('change');
  assert.deepStrictEqual(plates().map((q) => q.slice(0, 2)), [['Бок антресоли — единый корпус', '3×3 x88-'], ['Бок антресоли — единый корпус', '3×3 x1180+'],
    ['Перегородка антресоли', '3×3 x920+']]);
  // the strip on the bottom now (from 2014): the bolts 150 from its ends (2164, 2440), the middle dowel 2302, the lower one 2114
  assert.deepStrictEqual(strip(), [[56, 72, 2014, 2590, 332, 382, false, [[2164, 357], [2440, 357]], [], [2302, 2114, 2490]]]);
  assert.deepStrictEqual(p.run(() => tt.joints('hall')), []);
});
