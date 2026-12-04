// Прихожая: стены и входная дверь, детали, шкаф-портал, отделка, кромка, проём с плана.
const { round, matches, runPage, PAGES, check, slide, vec, near, hallWalls, assert } = require('./harness');
// the mezzanine in two boxes (one is what it starts with), for what checks them
const twoBoxes = (p) => { const e = p.document.querySelector('#h-tMezzOne'); e.checked = false; e.dispatch('change'); };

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
  // the fittings, each unit once (a dowel+cam pair: a dowel and a cam fitting; a connector bolt: through two boards)
  assert.deepStrictEqual(p.run(() => fittingCount(tt.fur('hall').current.fits)),
    { 'Шкант': 81, 'Эксцентриковая стяжка': 36, 'Конфирмат': 27, 'Опора регулируемая': 6, 'Петля (чашка)': 6, 'Стяжка межсекционная': 2 });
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
  assert.ok(['Обрамление откоса правое', 'Цоколь правой колонны (со стороны проёма)'].every((n) => r.parts.includes(n)));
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
  assert.deepStrictEqual(['Полка правой колонны', 'Обрамление откоса правое', 'Ребро левой фальш-панели — среднее', 'Бок антресоли — центральный корпус',
    'Левая фальш-панель (лицевая, глухая)', 'Фасад антресоли', 'Бок левой фальш-панели (со стороны проёма)', 'Задняя стенка правой колонны',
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

check('прихожая: «Раскладка» — детали на полу по изделиям, остальное убрано; повторное нажатие и уход из вкладки собирают шкаф', () => {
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
  assert.deepStrictEqual(seen(), { cab: false, lay: true, walls: false, doors: false, box: false, dims: false });
  // the panel without what the layout has no use for: the fronts, the walls, the cameras, the walls' colour; the rest stays
  const hp = p.document.querySelector('[data-panel="hall"]'), off = (s) => matches(hp.querySelector(s), '[data-laid] .lay-off ' + s);
  const gone = ['[data-door]', '#h-tDims', '#h-tWall', '[data-wm]', '#hWh', '#hFrameSd', '[data-cams]', '#wcs', '#wEdge'];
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
    ['Левая стойка', 'Правая стойка', 'Антресоль']);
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
  // the board itself shows through (its own copies of the finish, the others' stay); off it — solid again, the same finish as before
  const look = () => p.run(() => { const g = tt.lay('hall'), ms = g.children.filter((o) => o.userData.lay);
    const m = ms.find((o) => o.userData.part.name === 'Задняя стенка правой колонны'), other = ms.find((o) => o !== m && o.userData.part.mat === 'carcass');
    return { see: m.material.every((x) => x.transparent === true && x.opacity === 0.5 && x.depthWrite === false), own: m.material.every((x) => !other.material.includes(x)),
      solid: !m.userData.solid }; });
  assert.deepStrictEqual(look(), { see: true, own: true, solid: false });
  p.run(() => { ray.intersectObjects = () => []; }); move(); assert.strictEqual(dims(), null, 'off the boards');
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
  const want = [['Фальш-панель антресоли (глухая)', null, []], ['Фасад антресоли', 'L', two(H)], ['Фасад антресоли', 'R', two(H)],
    ['Фасад антресоли правый', 'R', two(H)]];
  const have = () => cups().filter(([n]) => /антресоли/.test(n));
  assert.deepStrictEqual(have(), want);
  // the mezzanine in one box: the same doors, the same hinges
  const one = p.document.querySelector('[data-panel="hall"]').querySelector('#h-tMezzOne'); one.checked = true; one.dispatch('change');
  assert.deepStrictEqual(have(), want);
  assert.deepStrictEqual(p.run(() => FITTINGS.hingeCup), { name: 'Петля (чашка)', holes: [{ k: 'cup', d: 35, depth: 13, from: 22.5 }] });
});

check('прихожая: соединения сходятся — у каждого отверстия в торце ответное в прилегающей доске, под каждой ножкой своё, всё внутри своих досок и в целых мм', () => {
  const p = runPage(PAGES.app, { parentWin: { appView: 'hall' } }); p.tick();
  twoBoxes(p);
  const hq = (s) => p.document.querySelector('[data-panel="hall"]').querySelector(s);
  // the faults of the cabinet's joints (harness.js: tt.joints)
  const faults = () => p.run(() => tt.joints('hall'));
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

check('сборка — одним модулем (src/js/assembly/): в странице от него только assembly; санузел без него — без сборки', () => {
  const p = runPage(PAGES.app, { parentWin: { appView: 'hall' } }); p.tick();
  // its own names stay in it (a few of each file's; a global const is no window's property: typeof in the page's scope)
  assert.deepStrictEqual(p.run(() => [typeof assembly, Object.keys(assembly).sort(), ['IN', 'PIN', 'ASM', 'I3', 'rotX', 'pre', 'lowAt', 'lying', 'timeline',
    'player', 'geo', 'frame', 'pose', 'roadmap', 'slotMat', 'attach', 'asmTimeline', 'ASM_IN', 'asmLie'].filter((k) => (0, eval)('typeof ' + k) !== 'undefined')]),
  ['object', ['attach', 'of', 'scenario', 'timeline'], []]);
  // the cabinet's model has only its scenario's data; the module puts it together once for each built cabinet
  assert.deepStrictEqual(p.run(() => { const c = tt.fur('hall').current, a = assembly.of(c);
    return ['asm' in c, !!c.order && !!c.stages, a === assembly.of(c), assembly.of({ parts: [] })]; }), [false, true, true, null]);
  const e = p.document.querySelector('[data-panel="hall"]').querySelector('#h-tMezzOne'); e.checked = !e.checked; e.dispatch('change');
  assert.strictEqual(p.run(() => { const c = tt.fur('hall').current; return c.order.mezzR ? assembly.of(c).stages.length : -1; }), 9, 'rebuilt: anew (two boxes)');
  // the bathroom's layout has no extension: no player, no outlines of the boards' places
  p.run(() => showView('bath')); p.tick(100); p.document.querySelector('[data-panel="bath"]').querySelector('#b-layout').click(); p.tick(200);
  assert.deepStrictEqual(p.run(() => [!!tt.lay('bath'), 'assembly' in VIEWS.bath, tt.lay('bath').children.some((o) => o.userData.slot)]),
    [true, false, false]);
});

check('прихожая: сценарий сборки — изделие от своей основы, по детали на свои шканты и стяжки, установка по очереди, фасады по месту; без ошибок при любых размерах', () => {
  const p = runPage(PAGES.app, { parentWin: { appView: 'hall' } }); p.tick();
  const hq = (s) => p.document.querySelector('[data-panel="hall"]').querySelector(s);
  /* the stages: a carcass built — its steps (the way each board comes: its pins'; a sub-assembly: its own steps in []; the base stays;
     ↑ — stood up there), put up — its way and the screws into the carcasses there, the boards on their place — their steps */
  const stages = () => p.run(() => { const st = (s) => (s.base ? '' : s.go.join('') + ' ') + s.parts[0].name + (s.sub ? ' [' + s.sub.slice(1).map(st).join('; ') + ']' : '');
    const ids = (s) => [...new Set(s.screws.map((f) => f.id))].join(',');
    return assembly.of(tt.fur('hall').current).stages.map((g) => g.kind === 'install' ? [g.name, g.go.join(''), ids(g)]
      : [g.name, ...g.steps.map((s, i) => (g.kind === 'build' && i === g.stand ? '↑ ' : '') + st(s))]); });
  const right = ['Сборка правой стойки', 'Боковина правой колонны у несущей стены', 'z-1 Задняя стенка правой колонны',
    'z-1 Дно правой колонны [y1 Цоколь правой колонны (со стороны проёма)]', ...Array(5).fill('z-1 Полка правой колонны'), 'z-1 Крышка правой колонны',
    'z-1 Фасадная боковина правой колонны', '↑ z1 Обрамление откоса правое'];
  const left = ['Сборка левой стойки', 'Бок левой фальш-панели (со стороны проёма)', ...['нижнее', 'среднее', 'верхнее'].map((r) => 'x1 Ребро левой фальш-панели — ' + r),
    'z-1 Левая фальш-панель (лицевая, глухая)', 'x1 Задняя стойка левой фальш-панели'];
  const cols = [right, ['Установка правой стойки', 'z-1', ''], left, ['Установка левой стойки', 'z-1', '']];
  const trim = ['z-1 Планка фальш-панели антресоли', 'z1 Обрамление откоса верхнее'];
  const fronts = ['Фасады антресоли', 'z-1 Фальш-панель антресоли (глухая)', 'z-1 Фасад антресоли', 'z-1 Фасад антресоли', 'z-1 Фасад антресоли правый'];
  const one = 'единый корпус';
  assert.deepStrictEqual(stages(), [...cols, ['Сборка антресоли', 'Дно антресоли — ' + one, 'y-1 Бок антресоли — ' + one, 'y-1 Перегородка антресоли',
    'y-1 Ребро жёсткости антресоли — ' + one, 'z-1 Полка антресоли — левая секция', 'x-1 Полка антресоли — правая секция', 'y-1 Бок антресоли — ' + one,
    `y-1 Крышка антресоли — ${one} [y1 Ребро жёсткости антресоли — ${one}]`, ...trim],
  ['Установка антресоли', 'z-1', 'confirmat'], fronts]);   // (its bottom's confirmats into the left column's side)
  const box = (b) => ['Дно антресоли — ' + b, 'y-1 Ребро жёсткости антресоли — ' + b, 'x1 Бок антресоли — ' + b, 'x-1 Бок антресоли — ' + b,
    'z-1 Полка антресоли — ' + b, `y-1 Крышка антресоли — ${b} [y1 Ребро жёсткости антресоли — ${b}]`];
  twoBoxes(p);
  assert.deepStrictEqual(stages().slice(4), [['Сборка большой антресоли', ...box('центральный корпус'), ...trim], ['Установка большой антресоли', 'z-1', ''],
    ['Сборка малой антресоли', ...box('правый корпус')], ['Установка малой антресоли', 'z-1', 'connector'], fronts]);   // (the bolts between the boxes)
  // each carcass's own (in the order they are built); what goes in after a board is on its place: the cams' turns, the confirmats, a door's hinges
  assert.deepStrictEqual(p.run(() => { const a = assembly.of(tt.fur('hall').current), ids = (s) => [...new Set(s.screws.map((f) => f.id))].sort();
    const b = a.stages.filter((g) => g.kind === 'build');
    return [b.map((g) => g.u), ids(b[1].steps[5]), ids(b[2].steps[7]), ids(a.stages[8].steps[3])]; }),
  [['right', 'left', 'mezz', 'mezzR'], ['cam', 'confirmat'], ['cam'], ['hingeCup', 'hingePlate']]);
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
      e((o) => { o.right.splice(2, 1, 'Дно правой колонны', 'Цоколь правой колонны (со стороны проёма)'); }),   // the plinth after the bottom: up into it, across into the side
      e((o) => { o.right.splice(-3, 1); o.right.splice(3, 0, 'Фасадная боковина правой колонны'); }).slice(0, 2),   // the front side before the shelves
      e((o) => { o.left.splice(0, 0, o.left.splice(2, 1)[0]); o.left.splice(1, 0, o.left.pop()); }).slice(0, 1),   // the back post next to the front
      e((o) => { o.right.pop(); o.right.push('Крышка правой колонны'); }),
      e((o) => { o.right[1] = { p: o.right[1], go: '+x' }; }),
      e((o) => { o.mezz.splice(1, 0, { stand: true }); o.mezz.push({ stand: true }); }),
      e((o) => { o.foo = o.mezz; delete o.mezz; }).filter((t) => !t.startsWith('Фасады')),   // (and so the fronts have nothing to go on)
      e(null, (g) => { g.unshift(g.splice(1, 1)[0]); }),   // put up before built
      e(null, (g) => { g.push(g[1]); }),
      e(null, (g) => { g.splice(3, 1); }),
      e(null, (g) => { g[0].build = 'foo'; }).slice(0, 1),
      e(null, (g) => { g.splice(5, 0, g.pop()); }).slice(0, 2),   // the fronts before the mezzanine is up
      e(null, (g) => { g[6].steps.push({ stand: true }); }),
      e(null, (g) => { g[5].go = '+y'; }),   // the mezzanine from below: the columns in its way
    ]; }), below = bad.pop();
  const R = 'Правая стойка: ', sh = `${R}«Полка правой колонны» — `, F = 'Фасады антресоли: «Фальш-панель антресоли (глухая)» — ';
  assert.deepStrictEqual(bad, [
    [`${R}«Цоколь правой колонны (со стороны проёма)» — шканты и стяжки не в одну сторону: -z, +y`],
    [sh + 'шканты и стяжки не в одну сторону: -z, +z', sh + 'на пути «Фасадная боковина правой колонны»'],
    ['Левая стойка: «Задняя стойка левой фальш-панели» — не соединена ни с одной уже стоящей деталью'],
    [`${R}нет детали «Крышка правой колонны»`, `${R}«Обрамление откоса правое» не в порядке сборки`],
    [`${R}«Задняя стенка правой колонны» — по шкантам -z, не +x`],
    ['Антресоль: «стоймя» дважды'],
    ['Антресоль: нет порядка сборки', 'порядок сборки корпуса «foo», которого нет'],
    ['Установка правой стойки: изделие «Правая стойка» ещё не собрано', 'изделие «Правая стойка» не установлено'],
    ['изделие «Правая стойка» установлено дважды'],
    ['изделие «Левая стойка» не установлено'],
    ['Сборка правой стойки: корпуса «foo» нет'],
    [F + 'соединена с «Планка фальш-панели антресоли», которой ещё нет', F + 'не соединена ни с одной уже стоящей деталью'],
    ['Фасады антресоли: «стоймя» не в порядке корпуса'],
  ]);
  // the mezzanine from below: the columns' boards in its way, each once
  assert.ok(below.every((t) => /^Установка антресоли — на пути «.+»$/.test(t)) && new Set(below).size === below.length
    && ['Крышка правой колонны', 'Бок левой фальш-панели (со стороны проёма)'].every((r) => below.includes(`Установка антресоли — на пути «${r}»`)), below.join('\n'));
});

check('прихожая: сборка в «Раскладке» — весь шкаф по этапам: изделие за своей кучкой от своей основы, стоймя, к стене спереди; фасады по месту; пуск, пауза, сбросы', () => {
  const p = runPage(PAGES.app, { parentWin: { appView: 'hall' } }); p.tick();
  const hq = (s) => p.document.querySelector('[data-panel="hall"]').querySelector(s), A = (f, ...a) => p.run(f, ...a);
  const api = (k, ...a) => A((k, a) => VIEWS.hall.assembly[k](...a), k, a), st = () => api('state');
  assert.deepStrictEqual([api('seek', 1), api('stages'), st()], [false, [], { t: 0, n: 0, play: false, stage: -1, step: null }], 'not laid out: nothing to put together');
  /* laying out: each board on its own flight, one after another, arcing up — not all along one straight line at once (the assembly
     takes no board still in its heap) */
  hq('#h-layout').click(); p.tick(40);
  const fly = A(() => tt.lay('hall').children.filter((o) => o.userData.lay).map((o) => { const L = o.userData.lay, d = (k) => o.position[k] - L.from[k];
    return [+(['x', 'z'].map(d).reduce((s, v, j) => s + v * (L.to[['x', 'z'][j]] - L.from[['x', 'z'][j]]), 0) / ((L.to.x - L.from.x) ** 2 + (L.to.z - L.from.z) ** 2 || 1)).toFixed(2),
      o.position.y > Math.max(L.from.y, L.to.y) + 1e-3]; }));
  assert.ok(new Set(fly.map(([e]) => e)).size > 3 && fly.some(([, up]) => up), 'staggered, arcing: ' + JSON.stringify(fly.slice(0, 5)));
  p.tick(100);
  // the stages in turn, end to end (segments: a board, a sub-assembly coming in, standing up, onto the place)
  assert.deepStrictEqual(api('stages').map((g) => [g.name, g.t0, g.t1]), [['Сборка правой стойки', 0, 14], ['Установка правой стойки', 14, 15],
    ['Сборка левой стойки', 15, 21], ['Установка левой стойки', 21, 23], ['Сборка антресоли', 23, 35], ['Установка антресоли', 35, 36], ['Фасады антресоли', 36, 40]]);
  assert.deepStrictEqual(st(), { t: 0, n: 40, play: false, stage: 0, step: 'Боковина правой колонны у несущей стены' });   // (the step about to start)
  // laid out: not cut at the walls' height (a carcass goes up standing up)
  assert.strictEqual(A(() => tt.fur('hall').clip[1].constant), 100);
  /* the camera: over the heaps; put together off the start (or going) — farther, over the strip and the cabinet's place by the wall too;
     back at the start — over the heaps again */
  const cam = () => A(() => [+goal.r.toFixed(3), +goalT.z.toFixed(3)]), c0 = cam();
  api('seek', .5); p.tick(1); const c1 = cam();
  assert.ok(c1[0] > c0[0] && c1[1] < c0[1], 'farther, toward the wall: ' + [c0, c1]);
  api('pause'); p.tick(1); assert.deepStrictEqual(cam(), c1, 'paused: stays');
  api('stop'); p.tick(1); assert.deepStrictEqual(cam(), c0, 'at the start: over the heaps');
  api('play'); p.tick(1); assert.deepStrictEqual(cam(), c1, 'going: over all of it');
  api('stop'); p.tick(1);
  /* every board: its carcass, name, where it is (mm), where it stands in the cabinet, in its heap or not, its sizes along x, y, z standing */
  const at = () => A(() => tt.lay('hall').children.filter((o) => o.userData.lay)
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
  seek(40); assert.ok(at().every(home), 'at the end: the cabinet as it stands');
  // the rows: by the wall the cabinet's place (to its front, 400), LAY.z0, the strip as deep as the highest carcass lying, LAY.strip, the heaps
  const heaps = Math.min(...at().map((b) => b.to[2] - b.L / 2)), front = A(() => tt.box(tt.fur('hall').current.parts, 'z')[1]);
  const label = (n) => A((n) => tt.mm(tt.lay('hall').userData.labels.find((s) => s.userData.name === n).position.x), n);
  /* the right column: lying on its back (its base, the side by the bearing wall, against the wall standing), its top toward the wall:
     standing x → x, y → −z, z → y; on the floor, its front at the strip's, in the middle of its heap */
  seek(12); const R = of('right').filter((b) => b.n !== 'Обрамление откоса правое');
  assert.ok(piece(R, [[0, 1], [2, 1], [1, -1]]) && one('Обрамление откоса правое').heap, 'lying as one; the cladding after');
  const zr = span(R, 2, (b) => b.s[1]);
  assert.deepStrictEqual([span(R, 1, (b) => b.s[2])[0], zr[0], zr[1] + 200, Math.round((span(R, 0, (b) => b.s[0])[0] + span(R, 0, (b) => b.s[0])[1]) / 2)],
    [0, front + 100, heaps, label('Правая стойка')]);
  assert.strictEqual(zr[1] - zr[0], R.reduce((m, b) => Math.max(m, b.from[1] + b.s[1] / 2), 0) - Math.min(...R.map((b) => b.from[1] - b.s[1] / 2)), 'the strip: as deep as it is high');
  /* the back panel on its dowels and studs from the front (standing −z: lying, from above): 150 over its place at 0.7 of its segment, down after */
  const rel = (n, t, t2) => { seek(t); const a = one(n).p; seek(t2); return sub(a, one(n).p); };
  assert.deepStrictEqual(rel('Задняя стенка правой колонны', 1.7, 2), [0, 150, 0]);
  seek(1.85); const d = sub(one('Задняя стенка правой колонны').p, (seek(2), one('Задняя стенка правой колонны').p));
  assert.ok(d[1] > 0 && d[1] < 150 && d[0] === 0 && d[2] === 0, 'sliding in: ' + d);
  /* the bottom with the plinth: put together 150 over its place (it comes in from the front: lying, from above), the plinth into it from
     150 toward the viewer (standing: from below); then down as one */
  assert.deepStrictEqual(rel('Дно правой колонны', 3, 5), [0, 150, 0]);
  assert.deepStrictEqual(rel('Цоколь правой колонны (со стороны проёма)', 3.7, 5), [0, 150, 150]);
  assert.deepStrictEqual([rel('Дно правой колонны', 4.5, 5), rel('Цоколь правой колонны (со стороны проёма)', 4.5, 5)], [[0, 75, 0], [0, 75, 0]]);
  seek(4.5); assert.deepStrictEqual([st().step, st().stage], ['Дно правой колонны (в сборе)', 0]);
  /* stood up where it is put together ({stand}): half way over, off the floor; up — as it stands, on the floor, where it lay; the
     cladding onto it there, on its dowels from behind (+z): 150 behind at 0.7 */
  seek(12.5); assert.ok(st().step === 'Поднять стоймя' && !piece(of('right').filter((b) => !b.heap), [[0, 1], [1, 1], [2, 1]]), 'turning');
  assert.ok(of('right').filter((b) => !b.heap).every((b) => b.p[1] > 0), 'over the floor');
  seek(13); const S = of('right').filter((b) => !b.heap), zs = span(S, 2, (b) => b.s[2]);
  assert.ok(piece(S, [[0, 1], [1, 1], [2, 1]]) && span(S, 1, (b) => b.s[1])[0] === 0 && zs[0] > front + 100 && zs[1] < heaps - 200, 'standing in its strip');
  seek(13.7); assert.deepStrictEqual(sub(sub(one('Обрамление откоса правое').p, one('Обрамление откоса правое').from), sub(S[0].p, S[0].from)), [0, 0, -150]);
  // onto its place: up and over, to 150 in front of it at 0.7, in; the left column and the mezzanine still in their heaps
  seek(14.7); assert.ok(of('right').every((b) => sub(b.p, b.from).join() === '0,0,150') && st().stage === 1 && st().step === 'На место', 'in front of its place');
  seek(14.35); const up = of('right').map((b) => sub(b.p, b.from));
  assert.ok(up.every((v) => v.join() === up[0].join()) && up[0][1] > 0, 'carried as one, up: ' + up[0]);
  seek(15); assert.deepStrictEqual([of('right').every(home), heap('left'), heap('mezz')], [true, true, true]);
  /* the left column: lying on its side (its base: the side by the opening, its outer face down), its top toward the wall: standing
     x → −y, y → −z, z → x; it stands up on its way to its place */
  seek(21); const L = of('left');
  assert.ok(piece(L, [[2, 1], [0, -1], [1, -1]]), 'lying as one');
  assert.deepStrictEqual([span(L, 1, (b) => b.s[0])[0], Math.round(one('Бок левой фальш-панели (со стороны проёма)').p[1] - one('Бок левой фальш-панели (со стороны проёма)').s[0] / 2),
    span(L, 2, (b) => b.s[1])[1] <= heaps - 200], [0, 0, true], 'on its base, on the floor, in the strip');
  seek(21.5); assert.deepStrictEqual([st().stage, st().step], [3, 'Поднять стоймя']);
  seek(22); assert.ok(piece(of('left'), [[0, 1], [1, 1], [2, 1]]) && span(of('left'), 1, (b) => b.s[1])[0] === 0, 'standing');
  seek(23); assert.ok(of('left').every(home) && heap('mezz'));
  // the mezzanine: on its bottom, as it stands, in the strip; up onto the columns; its false panel and doors in their heap till they go on there
  seek(35); const M = of('mezz').filter((b) => !b.heap);
  assert.ok(piece(M, [[0, 1], [1, 1], [2, 1]]) && span(M, 1, (b) => b.s[1])[0] === 0 && span(M, 2, (b) => b.s[2])[1] <= heaps - 200, 'on its bottom');
  assert.deepStrictEqual(of('mezz').filter((b) => b.heap).map((b) => b.n).sort(), ['Фальш-панель антресоли (глухая)', 'Фасад антресоли', 'Фасад антресоли', 'Фасад антресоли правый']);
  seek(36); assert.ok(M.every((b) => home(one(b.n)) || b.n.startsWith('Фасад')) && one('Фальш-панель антресоли (глухая)').heap, 'up');
  assert.deepStrictEqual(sub((seek(36.7), one('Фальш-панель антресоли (глухая)').p), one('Фальш-панель антресоли (глухая)').from), [0, 0, 150]);
  assert.deepStrictEqual([st().stage, st().step], [6, 'Фальш-панель антресоли (глухая)']);
  // the carcasses lying side by side: none over another's
  const xs = [[R, (b) => b.s[0]], [L, (b) => b.s[2]], [M, (b) => b.s[0]]].map(([bs, s]) => span(bs, 0, s)).sort((a, b) => a[0] - b[0]);
  assert.ok(xs.every((r, i) => !i || r[0] > xs[i - 1][1]), JSON.stringify(xs));
  // nothing under the floor all the way
  for (let t = 0; t <= 40; t += .25) { seek(t); assert.ok(at().every((b) => b.p[1] > 0), 't ' + t); }
  // going: ASM.s a segment; paused it stays; at the end it stops; again — from the start
  A(() => { VIEWS.hall.assembly.stop(); VIEWS.hall.assembly.play(); }); p.tick(30);
  assert.deepStrictEqual([st().play, +st().t.toFixed(3)], [true, 0.48]);
  api('pause'); p.tick(30); assert.deepStrictEqual([st().play, +st().t.toFixed(3)], [false, 0.48]);
  api('play'); p.tick(3000); assert.deepStrictEqual([st().play, st().t, st().stage], [false, 40, 6]);
  api('play'); p.tick(1); assert.ok(st().play && st().t < .1, 'from the start');
  api('stop'); p.tick(1); assert.deepStrictEqual([st().play, st().t, at().every((b) => b.heap)], [false, 0, true]);
  // the size under the cursor: only a board in its heap
  const c = p.document.getElementById('c'), move = () => c.dispatch('pointermove', { pointerId: 1, clientX: 300, clientY: 200, pointerType: 'mouse' });
  A(() => { const m = tt.lay('hall').children.find((o) => o.userData.lay && o.userData.part.name === 'Боковина правой колонны у несущей стены');
    m.isLine = m.isSprite = false; ray.intersectObjects = () => [{ object: m, point: m.position }]; });
  const hover = () => A(() => !!tt.lay('hall').userData.hover);
  move(); assert.strictEqual(hover(), true, 'in its heap');   // (the base: its segment the first)
  seek(.5); assert.strictEqual(hover(), false, 'off it: gone'); move(); assert.strictEqual(hover(), false, 'off its heap');
  // the layout put away: the boards from where they are to their places, the assembled ones stay on them; then back to the start, cut again
  seek(17); hq('#h-layout').click(); p.tick(1);
  assert.ok(of('right').every((b) => !b.heap && sub(b.p, b.from).every((d) => Math.abs(d) <= 1)), 'on their places');
  p.tick(100); assert.deepStrictEqual(st(), { t: 0, n: 0, play: false, stage: -1, step: null });
  assert.notStrictEqual(A(() => tt.fur('hall').clip[1].constant), 100, 'cut at the walls again');
  // a rebuilt cabinet, away from the hall: back to the start
  hq('#h-layout').click(); p.tick(100); seek(5);
  const e = hq('[data-p="N"]'); e.value = '3'; e.dispatch('input'); p.tick(1); assert.strictEqual(st().t, 0, 'rebuilt');
  seek(5); A(() => showView('plan')); p.tick(); assert.deepStrictEqual(st(), { t: 0, n: 0, play: false, stage: -1, step: null }, 'away from the hall');
  // two boxes: the bigger one up, then the smaller; at the end the cabinet as it stands
  A(() => showView('hall')); p.tick(); twoBoxes(p); hq('#h-layout').click(); p.tick(100);
  assert.deepStrictEqual(api('stages').slice(4).map((g) => g.name), ['Сборка большой антресоли', 'Установка большой антресоли', 'Сборка малой антресоли',
    'Установка малой антресоли', 'Фасады антресоли']);
  seek(st().n); assert.ok(at().every(home), 'two boxes: as it stands');
  // no motion (reduce): a board on its place once its segment is over
  const r = runPage(PAGES.app, { parentWin: { appView: 'hall' }, reduce: true }); r.tick();
  r.document.querySelector('[data-panel="hall"]').querySelector('#h-layout').click(); r.tick(2);
  const back = (t) => { r.run((t) => VIEWS.hall.assembly.seek(t), t); r.tick(1); return r.run(() => { const m = tt.lay('hall')
    .children.find((o) => o.userData.lay && o.userData.part.name === 'Обрамление откоса правое'), L = m.userData.lay;
    return [L.to, L.from].map((v) => ['x', 'y', 'z'].every((k) => tt.mm(m.position[k] - v[k]) === 0)); }); };
  assert.deepStrictEqual([back(13.5), back(13.99), back(14), back(15)], [[true, false], [true, false], [false, false], [false, true]]);
});

check('прихожая: в «Раскладке» на месте ушедшей из кучки детали — её контур на полу', () => {
  const p = runPage(PAGES.app, { parentWin: { appView: 'hall' } }); p.tick();
  const seek = (t) => { p.run((t) => VIEWS.hall.assembly.seek(t), t); p.tick(1); };
  // the boards whose outlines show: name, the outline's place (mm) less where the board lies in its heap
  const slots = () => p.run(() => tt.lay('hall').children.filter((o) => o.userData.lay && o.userData.slot.visible)
    .map((o) => { const s = o.userData.slot.position, to = o.userData.lay.to; return [o.userData.part.name, ...['x', 'y', 'z'].map((k) => tt.mm(s[k] - (k === 'y' ? 0 : to[k])))]; }));
  p.document.querySelector('[data-panel="hall"]').querySelector('#h-layout').click(); p.tick(100);
  assert.deepStrictEqual(slots(), [], 'all in their heaps');
  seek(3); assert.deepStrictEqual(slots().sort(), [['Боковина правой колонны у несущей стены', 0, 1, 0], ['Дно правой колонны', 0, 1, 0], ['Задняя стенка правой колонны', 0, 1, 0]]);
  seek(40); assert.strictEqual(slots().length, p.run(() => tt.fur('hall').current.parts.length), 'all gone: every place outlined');
  p.run(() => VIEWS.hall.assembly.stop()); p.tick(1); assert.deepStrictEqual(slots(), [], 'back in their heaps');
  seek(40); p.document.querySelector('[data-panel="hall"]').querySelector('#h-layout').click(); p.tick(1); assert.deepStrictEqual(slots(), [], 'the layout going away');
});

check('прихожая: дорожная карта сборки в панели — ▶/⏸, ■, этапы точками на линии (к началу этапа), у каждого ползунок, под текущим — его шаги, наведение — его детали; только в «Раскладке»', () => {
  const p = runPage(PAGES.app, { parentWin: { appView: 'hall' } }); p.tick();
  const hq = (s) => p.document.querySelector('[data-panel="hall"]').querySelector(s), st = () => p.run(() => VIEWS.hall.assembly.state());
  const map = hq('#h-asm'), q = (s) => map.querySelector(s), lis = () => map.querySelectorAll('.asm-stage'), now = () => lis().findIndex((l) => l.hasAttribute('data-now'));
  const look = () => lis().map((l) => [l.hasAttribute('data-done'), l.querySelector('.asm-fill').style.height, l.querySelector('.asm-t').value]);
  assert.deepStrictEqual([map.hidden, lis().length, p.document.querySelectorAll('.asm-map').length], [true, 0, 1], 'not laid out: none (the bathroom: none)');
  hq('#h-layout').click(); p.tick(100);
  // the stages: a dot, the name, a slider as long as it is (segments); the first one's, its first step under it
  // (the names: as the sliders' labels have them — the small DOM keeps no text written as markup)
  const names = () => lis().map((l) => l.querySelector('.asm-t').getAttribute('aria-label').replace(/^Ход этапа «(.*)»$/, '$1'));
  assert.deepStrictEqual([map.hidden, map.innerHTML.startsWith('<h3>Сборка</h3>'), names().map((n, i) => [n, lis()[i].querySelector('.asm-t').getAttribute('max')])],
    [false, true, [['Сборка правой стойки', '14'], ['Установка правой стойки', '1'], ['Сборка левой стойки', '6'], ['Установка левой стойки', '2'],
      ['Сборка антресоли', '12'], ['Установка антресоли', '1'], ['Фасады антресоли', '4']]]);
  assert.strictEqual(lis()[3].querySelector('.asm-dot').getAttribute('aria-label'), 'К этапу «Установка левой стойки»');
  /* the steps: each stage's as many as its segments, shown under the one it is in only — + done, > it is in or about to start, - to come */
  const steps = () => lis().map((l) => { const o = l.querySelector('.asm-steps');
    return o.hidden ? null : o.querySelectorAll('li').map((li) => (li.hasAttribute('data-done') ? '+' : li.hasAttribute('data-now') ? '>' : '-')).join(''); });
  assert.deepStrictEqual(lis().map((l) => l.querySelectorAll('.asm-sub').length), [14, 1, 6, 2, 12, 1, 4]);
  assert.deepStrictEqual([now(), look().every(([d, h, v]) => !d && h === '0%' && v === '0'), steps()], [0, true, ['>' + '-'.repeat(13), null, null, null, null, null, null]]);
  // ▶: it goes, ⏸ on the button, the first slider and line with it; ⏸ — it waits
  q('.asm-play').click(); p.tick(20);
  assert.deepStrictEqual([st().play, map.hasAttribute('data-play'), q('.asm-play').getAttribute('aria-label')], [true, true, 'Пауза']);
  assert.ok(+lis()[0].querySelector('.asm-t').value === st().t && lis()[0].querySelector('.asm-fill').style.height === +(st().t / 14 * 100).toFixed(1) + '%');
  q('.asm-play').click(); const t0 = st().t; p.tick(20);
  assert.deepStrictEqual([st().play, st().t, map.hasAttribute('data-play'), q('.asm-play').getAttribute('aria-label')], [false, t0, false, 'Собрать']);
  // a dot: to its stage's start — the ones before done (filled, their lines full, their sliders at the end), it marked, its first step under it
  lis()[3].querySelector('.asm-dot').click(); p.tick(1);
  assert.deepStrictEqual([st().t, now(), look()], [21, 3, [[true, '100%', '14'], [true, '100%', '1'], [true, '100%', '6'], [false, '0%', '0'],
    [false, '0%', '0'], [false, '0%', '0'], [false, '0%', '0']]]);
  assert.deepStrictEqual(steps(), [null, null, null, '>-', null, null, null]);
  // a step: to its start
  lis()[3].querySelectorAll('.asm-sub')[1].click(); p.tick(1);
  assert.deepStrictEqual([st().t, st().step, now(), steps()[3]], [22, 'На место', 3, '+>']);
  lis()[3].querySelector('.asm-dot').click(); p.tick(1);
  // a slider held while it goes: it waits there; let go — on
  q('.asm-play').click(); p.tick(1);
  const s4 = lis()[4].querySelector('.asm-t'); s4.dispatch('pointerdown'); s4.value = '6'; s4.dispatch('input'); p.tick(5);
  assert.deepStrictEqual([st().t, st().play, now(), s4.value, lis()[4].querySelector('.asm-fill').style.height], [29, false, 4, '6', '50%']);
  s4.dispatch('change'); p.tick(10); assert.ok(st().play && st().t > 29, 'on again');
  // paused: a slider moved (the keys) — there, still paused
  q('.asm-play').click(); const s1 = lis()[1].querySelector('.asm-t'); s1.value = '0.5'; s1.dispatch('input'); s1.dispatch('change'); p.tick(1);
  assert.deepStrictEqual([st().t, st().play, now(), steps()], [14.5, false, 1, [null, '>', null, null, null, null, null]]);
  // ■: back to the start
  q('.asm-stop').click(); p.tick(1); assert.deepStrictEqual([st().t, now(), look().every(([d, h]) => !d && h === '0%')], [0, 0, true]);
  /* a stage under the cursor or in focus: its boards as they are, every other see-through (over «Рентген» too); off it — as before;
     a finger: nothing */
  const see = () => p.run(() => { const by = {}; tt.lay('hall').children.filter((o) => o.userData.lay)
    .forEach((o) => { const k = o.userData.part.u + (o.userData.solid ? ':see' : ''); by[k] = (by[k] || 0) + 1; }); return Object.keys(by).sort(); });
  const L = lis()[2], F = lis()[6];
  L.dispatch('pointerenter', { pointerType: 'mouse' }); p.tick(1); assert.deepStrictEqual(see(), ['left', 'mezz:see', 'right:see'], 'the left column');
  L.dispatch('pointerleave', { pointerType: 'mouse' }); p.tick(1); assert.deepStrictEqual(see(), ['left', 'mezz', 'right']);
  F.dispatch('focusin'); p.tick(1);
  assert.deepStrictEqual(p.run(() => tt.lay('hall').children
    .filter((o) => o.userData.lay && !o.userData.solid).map((o) => o.userData.part.name).sort()),
  ['Фальш-панель антресоли (глухая)', 'Фасад антресоли', 'Фасад антресоли', 'Фасад антресоли правый'], 'the fronts: only they');
  F.dispatch('focusout'); hq('#h-xray').click(); p.tick(1); assert.deepStrictEqual(see(), ['left:see', 'mezz:see', 'right:see'], '«Рентген»');
  L.dispatch('pointerenter', { pointerType: 'mouse' }); p.tick(1); assert.deepStrictEqual(see(), ['left', 'mezz:see', 'right:see'], 'over «Рентген»');
  L.dispatch('pointerleave', { pointerType: 'mouse' }); hq('#h-xray').click(); p.tick(1);
  L.dispatch('pointerenter', { pointerType: 'touch' }); p.tick(1); assert.deepStrictEqual(see(), ['left', 'mezz', 'right'], 'a finger');
  // two boxes: its own stages; the layout put away: gone
  const m = hq('#h-tMezzOne'); m.checked = false; m.dispatch('change'); p.tick(2);
  assert.deepStrictEqual(names().slice(4), ['Сборка большой антресоли', 'Установка большой антресоли',
    'Сборка малой антресоли', 'Установка малой антресоли', 'Фасады антресоли']);
  lis()[2].dispatch('pointerenter', { pointerType: 'mouse' }); hq('#h-layout').click(); p.tick(1); assert.strictEqual(map.hidden, true);
  p.tick(100); assert.strictEqual(p.run(() => tt.meshes(tt.fur('hall').model, (q, o) => !!o.userData.solid).length), 0, 'put away: nothing see-through');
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
  const c = (at, s) => ({ k: 'confirmat', at, ax: 'x', s, d: 5, depth: 40 }), cm = (at, s) => ({ k: 'confirmat', at, ax: 'x', s, d: 8, depth: 16, through: true });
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
    return [at(f('Бок левой фальш-панели'), 'confirmat').map((h) => [...h.at, h.d, h.depth, h.s]), at(f('Дно антресоли'), 'confirmat').map((h) => [...h.at, h.d, h.through, h.s])]; });
  assert.deepStrictEqual(ledge, [[191, 322].map((z) => [64, 1998, z, 5, 40, -1]), [191, 322].map((z) => [64, 1998, z, 8, true, 1])]);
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
    ...zs.map(([z]) => hole('confirmat', [x, py1, z], 'y', -1, 5, 40)), ...pt.rails.map(([y]) => hole('confirmat', [x, y, pz0], 'z', 1, 5, 40))]);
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

check('прихожая: левая стойка — три ребра на шкантах, задняя стойка на конфирматах и шкантах со стяжками, бок к лицевой панели на шкантах со стяжками', () => {
  const p = runPage(PAGES.app, { parentWin: { appView: 'hall' } }); p.tick();
  twoBoxes(p);
  const r = p.run(() => {
    const f = tt.fur('hall'), ps = f.current.parts, one = (n) => ps.find((q) => q.name === n);
    return { T: 16, Lw: f.P.Lw, Dc: f.current.Dc, Hb: f.current.Hb, FL: f.current.FL,
      ribs: ps.filter((q) => /^Ребро левой/.test(q.name)).map((q) => ({ name: q.name, box: [q.x0, q.x1, q.y0, q.y1, q.z0, q.z1], holes: q.holes })),
      side: one('Бок левой фальш-панели (со стороны проёма)').holes, front: one('Левая фальш-панель (лицевая, глухая)').holes,
      post: (q => ({ box: [q.x0, q.x1, q.y0, q.y1, q.z0, q.z1], holes: q.holes }))(one('Задняя стойка левой фальш-панели')),
      // in the scene: a dark cylinder for each hole of the column's board
      meshes: tt.meshes(f.model, (q) => q.holes && /левой фальш-панели|Левая фальш-панель/.test(q.name)).map((m) => m.children.filter((o) => o.userData.hole).length) };
  });
  const { T, Lw, Dc, Hb, FL } = r, xs = Lw - T, xm = Math.round((4 + xs) / 2), ys = [FL, Math.round((FL + Hb - T) / 2), Hb - T];
  // the side lines the opening's reveal too: from the door frame (Rv into the opening) to the front, on the feet; no board of its own
  assert.deepStrictEqual(p.run(() => tt.box(tt.fur('hall').current.parts.filter((q) => /^Бок левой/.test(q.name)), 'xzy')), [xs, Lw, -100, Dc, FL, Hb]);
  assert.ok(!p.run(() => tt.fur('hall').current.parts.some((q) => q.name === 'Обрамление откоса левое')));
  /* between the wall (4 mm off it) and the side: at the bottom (on the feet), in the middle, at the top — all one length, in front of the
     back post (by the bearing wall, the side's height, as wide as they are) */
  assert.deepStrictEqual(r.ribs.map((q) => [q.name, q.box]),
    ['нижнее', 'среднее', 'верхнее'].map((n, i) => ['Ребро левой фальш-панели — ' + n, [4, xs, ys[i], ys[i] + T, T, Dc]]));
  assert.deepStrictEqual(r.post.box, [4, xs, FL, Hb, 0, T]);
  // Ø8 × 22 in the rib, 100 from its ends; Ø8 × 13 in the side (from its inner face) and in the front (from its back)
  const d = (at, ax, s, depth) => ({ k: 'dowel', at, ax, s, d: 8, depth });
  const cf = (at, ax, s) => ({ k: 'confirmat', at, ax, s, d: 5, depth: 40 }), thru = (at, ax, s) => ({ k: 'confirmat', at, ax, s, d: 8, depth: T, through: true });
  r.ribs.forEach((q, i) => assert.deepStrictEqual(q.holes, [d([xs, ys[i] + T / 2, T + 100], 'x', -1, 22), d([xs, ys[i] + T / 2, Dc - 100], 'x', -1, 22),
    // and the confirmat through the post into its back end (Ø5 × 40)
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

check('прихожая: крепёж правой стойки — шканты, шканты со стяжками, конфирматы и ответные отверстия', () => {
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
  // and two confirmats (Ø5 × 40) in the end on the back panel, 100 from its ends
  const conf = (q) => [T + 100, Dc - 100].map((z) => ({ k: 'confirmat', at: [xb - T, q.y + T / 2, z], ax: 'x', s: -1, d: 5, depth: 40 }));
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
  /* each board with plates: its name, its plates' screws [y, z] — Ø3 × 5 into its face at x, 37 behind the doors (384 − 37: they stand
     2 proud of the carcass, flush with the columns' fronts), 32 apart about the hinges */
  const plates = () => p.run(() => tt.fur('hall').current.parts.filter((q) => (q.holes || []).some((h) => h.k === 'plate'))
    .map((q) => [q.name, ...new Set(q.holes.filter((h) => h.k === 'plate').map((h) => `${h.d}×${h.depth} x${h.at[0]}${h.s > 0 ? '+' : '-'}`)),
      q.holes.filter((h) => h.k === 'plate').map((h) => [h.at[1], h.at[2]])]));
  // the doors 590 high: two hinges, 100 from the ends (2100, 2490), the shelf (2286…2302) clear of them
  const ys = [2084, 2116, 2474, 2506].map((y) => [y, 347]);
  /* two boxes: the left door on the central box's left side (72…88, from the false panel's inner edge: the door over it), its right face;
     the middle one on that box's right side (912…928), the right one on the right box's (1180…1196), their left faces */
  assert.deepStrictEqual(plates().map((q) => q.slice(0, 2)), [['Бок антресоли — центральный корпус', '3×5 x88-'], ['Бок антресоли — центральный корпус', '3×5 x912+'],
    ['Бок антресоли — правый корпус', '3×5 x1180+']]);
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
  const mates = () => p.run(() => tt.fur('hall').current.parts.find((q) => q.name === 'Фальш-панель антресоли (глухая)').holes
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
    Object.assign(ps.find((q) => q.name === 'Фальш-панель антресоли (глухая)').holes.find(at), { k: 'screw', d: 5 });
    return tt.joints('hall').map((s) => s.split(' — ')[0]); }), ['отверстия не по FITTINGS', 'ответные не по FITTINGS', 'через зазор 2 мм']);
  // one box: the middle door on the partition (920…936, half overlay), the right one on the box's right side
  const one = p.document.querySelector('#h-tMezzOne'); one.checked = true; one.dispatch('change');
  assert.deepStrictEqual(plates().map((q) => q.slice(0, 2)), [['Бок антресоли — единый корпус', '3×5 x88-'], ['Бок антресоли — единый корпус', '3×5 x1180+'],
    ['Перегородка антресоли', '3×5 x920+']]);
  // the strip on the bottom now (from 2014): the bolts 150 from its ends (2164, 2440), the middle dowel 2302, the lower one 2114
  assert.deepStrictEqual(strip(), [[56, 72, 2014, 2590, 332, 382, false, [[2164, 357], [2440, 357]], [], [2302, 2114, 2490]]]);
  assert.deepStrictEqual(p.run(() => tt.joints('hall')), []);
});
