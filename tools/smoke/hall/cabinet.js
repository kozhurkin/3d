// шкаф-портал: по стенам и проёму, состав, размеры, кромка, зазоры (src/js/rooms/hall.js)
const { round, runPage, PAGES, check, slide, near, hallWalls, twoBoxes, assert } = require('../harness');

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
  /* the edges banded (furniture/parts.js: bandEdges): all but those hidden all over by other LDSP boards against them (not a door) — those to a wall,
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
