// шкафы санузла (src/js/rooms/bath/cabinets.js): по нише с «Планировки», сборка, пенал и отступ над инсталляцией, размер между полками, целые мм,
// зазоры, «Раскладка», «Рентген», «Фурнитура», кромка, крепёж, опоры, петли
const { round, matches, runPage, PAGES, check, slide, assert } = require('../harness');

check('санузел: шкафы по нише с «Планировки»', () => {
  // the niche's width and depth, the riser box: the plan's, the cabinets up to its ceiling (no gaps to start with); the module's own starting sizes are these too
  const p = runPage(PAGES.app, { parentWin: { appView: 'bath' } }); p.tick();
  assert.deepStrictEqual(p.run('(f=>[f.P.W,f.P.L,f.P.H,f.P.Rx,f.P.Rz,f.current.parts.length])(tt.fur("bath"))'), [1250, 1100, 2600, 250, 250, 42]);
  assert.match(PAGES.app.slice(PAGES.app.indexOf('«Санузел» view')), /^const P=\{W:1250,H:2600,Gc:0,Gw:0,Rx:250,Rz:250,/m);
  // the tall cabinet's own plinth: between its sides, under its bottom, across the front 1 mm in from the sides' front edges (furniture/fittings.js: PLINTH_SET)
  const pl = p.run(() => (f => ['Цоколь пенала', 'Цоколь пенала и короба (заподлицо с фасадами)']
    .map((n) => f.current.parts.filter((q) => q.name === n).map((q) => [q.mat, q.x0, q.x1, q.y0, q.y1, q.z0, q.z1])))(tt.fur('bath')));
  assert.deepStrictEqual(pl, [[['carcass', 466, 1234, 10, 90, 265, 281]], [['front', 451, 1249, 10, 90, 284, 300]]],
    'sides 450…466 and 1234…1250, 282 deep (2 behind the fronts); the bottom at 90; on the feet 10 high; the fronts\' plinth only under the tall cabinet, 1 in from its ends as its doors');
});

check('санузел: шкафы, инсталляция и унитаз собираются, панель их меняет', () => {
  const p = runPage(PAGES.app, { parentWin: { appView: 'bath' } }); p.tick();
  const bq = (s) => p.document.querySelector('[data-panel="bath"]').querySelector(s);
  const nDoors = p.run('tt.fur("bath").current.parts.filter(x=>x.mat==="front"&&(x.hinge||x.pivot)).length');
  // the installation box, its flush plate, the toilet (the machine, the tray, the shower rack and its curtain have checks of their own): the last group of the bathroom
  const b = () => p.run('(f=>({doors:f.doors.length, parts:f.current.parts.map(x=>x.name), feet:f.current.FL?f.current.feet.length:0, visible:f.model&&f.model.visible, sani:f.sani.children.filter(m=>m.userData.wash!==true&&m.userData.tray!==true&&m.userData.rack!=="wall"&&m.userData.rack!=="over"&&m.userData.curtain!==true).map(m=>m.position.y), P:f.P}))(tt.fur("bath"))');
  let r = b();
  assert.deepStrictEqual([r.doors, r.parts.length, r.visible], [nDoors + 5, 42, true],
    'built on screen, every door on a hinge, and the washing machine\'s, the two of the cabinet over the sink, the shower curtain and the toilet\'s lid');
  assert.strictEqual(nDoors, 6, 'four tall cabinet doors, two upper cabinet doors');
  assert.deepStrictEqual(r.sani.map((y) => round(y, 4)), [0.6, 1.0025, 0.065]);
  // the panel: sizes, the niche and the ceiling from the plan, what is between the shelves
  assert.strictEqual(bq('[data-p-out="Hi"]').textContent, '1200 мм');
  assert.deepStrictEqual(['#b-W', '#b-L', '#b-H', '#b-R'].map((s) => bq(s).textContent), ['1250 мм', '1100 мм', '2600 мм', '250 × 250 мм']);
  assert.strictEqual(bq('#b-gapB').textContent, 'Высота дверей 1110 мм · между полками 348–349 мм');
  assert.strictEqual(bq('#b-gapM').textContent, 'Высота внутри 268 мм');
  // a higher installation: the box and the bowl's flush plate go up with it
  const hi = bq('[data-p="Hi"]'); hi.value = '1300'; hi.dispatch('input');
  r = b(); assert.deepStrictEqual([r.P.Hi, round(r.sani[0], 3)], [1300, 0.65]);
  // the tall cabinet is never wider than the niche past the riser box, less the gap to the right wall and the cladding's strip (16)
  const wc = bq('[data-p="Wc"]'); wc.value = '1400'; wc.dispatch('input');
  assert.strictEqual(b().P.Wc, 984); assert.strictEqual(wc.value, 984);
  // the niche over the installation has no switch of its own: only the upper cabinet's layout 2 takes it away; feet under the tall cabinet
  assert.ok(r.parts.includes('Бок ниши над инсталляцией')); assert.strictEqual(bq('#b-tMid'), null);
  /* the feet, always (no switch): four, at the corners of the tall cabinet (984 wide now: its left side the cladding's strip off the riser
     box, its right one at the right wall; none under the strip); 24 from the sides' back edges, 32 from their front ones (holes there),
     the pucks along the boards */
  assert.strictEqual(bq('#b-tFeet'), null);
  assert.deepStrictEqual(p.run(() => tt.fur('bath').current.feet), [[274, 24, 0], [274, 250, 0], [1242, 24, 0], [1242, 250, 0]]);
  // the carcass 16, always: no switch for it (the fronts' thickness has one)
  assert.deepStrictEqual([bq('[data-for="T"]'), !!bq('[data-for="TF"]'), 'T' in b().P], [null, true, false]);
});

check('санузел: пенал из двух корпусов — нижний до верха инсталляции, верхний до потолка (за вычетом зазора)', () => {
  const p = runPage(PAGES.app, { parentWin: { appView: 'bath' } }); p.tick();
  const r = p.run(() => {
    const f = tt.fur('bath'), of = (n) => f.current.parts.filter((q) => q.name === n);
    const one = (c) => ['Бок', 'Дно', 'Крышка', 'Ребро жёсткости', 'Полка'].map((w) => of(`${w} ${c} корпуса пенала`).map((q) => [q.y0, q.y1]));
    return { lo: one('нижнего'), hi: one('верхнего'), divider: f.current.parts.some((q) => /разделитель/.test(q.name)) };
  });
  // the lower one on the feet (10) and the plinth (80) up to 1200, the upper one from there to the ceiling; each with its own bottom, top and ribs (60), no divider
  assert.deepStrictEqual(r.lo.slice(0, 4), [[[10, 1200], [10, 1200]], [[90, 106]], [[1184, 1200]], [[106, 166], [1124, 1184]]]);
  assert.deepStrictEqual(r.hi.slice(0, 4), [[[1200, 2600], [1200, 2600]], [[1200, 1216]], [[2584, 2600]], [[1216, 1276], [2524, 2584]]]);
  assert.deepStrictEqual([r.lo[4].length, r.hi[4].length, r.divider], [2, 3, false], 'the shelves below and above, as the panel has them');
});

check('санузел: ширина пенала и отступ над инсталляцией возвращаются вслед за нишей и потолком', () => {
  const storage = new Map();
  const p = runPage(PAGES.app, { storage, parentWin: { appView: 'bath' } }); p.tick();
  const bq = (s) => p.document.querySelector('[data-panel="bath"]').querySelector(s);
  const P = () => p.run('(f=>[f.P.Wc,f.P.Gap])(tt.fur("bath"))');
  // a narrower niche on the plan cuts the tall cabinet (to the niche past the riser box, less the gap to the right wall and the cladding's
  // strip); back to its width, the cabinet is as it was
  slide(p, 'bNiche', 700); p.tick();
  assert.strictEqual(P()[0], 434);
  slide(p, 'bNiche', 1200); p.tick();
  assert.strictEqual(P()[0], 800);
  // the gap over the installation: no more than 400 (its slider's end)
  const gap = bq('[data-p="Gap"]'); gap.value = '800'; gap.dispatch('input');
  assert.strictEqual(P()[1], 400);
  /* the lowest ceiling the plan takes (2070, under its slider's end) with the installation 1500 high leaves the upper cabinet its 200 mm:
     the gap gives way (370) and comes back */
  const hi = bq('[data-p="Hi"]'); hi.value = '1500'; hi.dispatch('input');
  slide(p, 'H', 2000); p.tick();
  assert.strictEqual(P()[1], 370);
  slide(p, 'H', 2600); p.tick();
  assert.strictEqual(P()[1], 400);
  // the saved settings keep the sizes as chosen
  slide(p, 'bNiche', 700); slide(p, 'H', 2000); p.tick();
  bq('#b-saveDef').click();
  assert.deepStrictEqual((s => [s.P.Wc, s.P.Gap])(JSON.parse(storage.get('apt-bath-v2'))), [800, 400]);
});

check('санузел: размер между полками — один на отделение, в целых мм, за дверцами и корпусом не виден', () => {
  const p = runPage(PAGES.app, { parentWin: { appView: 'bath' } }); p.tick();
  const bq = (s) => p.document.querySelector('[data-panel="bath"]').querySelector(s);
  const gaps = () => p.run('tt.fur("bath").dims.userData.gaps');
  // the tall cabinet below the divider, above it, the upper cabinet: between two shelves in the middle
  assert.deepStrictEqual(gaps(), ['348', '330', '346']);
  // the room's dimensions are seen through everything, the ones between the shelves only where nothing covers them
  assert.deepStrictEqual(p.run('(d=>d.children.map(o=>o.material.depthTest===true))(tt.fur("bath").dims)'), [...Array(26).fill(false), ...Array(6).fill(true)]);
  const set = (k, v) => { const s = bq(`[data-p="${k}"]`); s.value = String(v); s.dispatch('input'); };
  // each in the middle of the width and depth its boards share (bath mm): the tall cabinet across x, the upper one (along the left wall) across z
  const at = p.run(() => tt.fur('bath').dims.children.slice(26).filter((o, i) => i % 2).map((s) => ['x', 'y', 'z'].map((k) => Math.round(s.position[k] / MM))));
  assert.deepStrictEqual(at, [[850, 645, 136], [850, 1727, 136], [86, 2050, 700]]);
  set('Nb', 0); set('Nu', 0);
  assert.deepStrictEqual(gaps(), ['330'], 'only the section that has shelves');
  set('Nh', 0);
  assert.deepStrictEqual(gaps(), []);
});

check('санузел: компоновка 2 — ниши нет, верхний шкаф на инсталляции с вкладными фасадами, открытая секция у короба', () => {
  const p = runPage(PAGES.app, { parentWin: { appView: 'bath' } }); p.tick();
  const bq = (s) => p.document.querySelector('[data-panel="bath"]').querySelector(s);
  bq('[data-lay="2"][data-for="LayU"]').click(); bq('[data-lay="2"][data-for="LayT"]').click();
  const r = p.run(() => {
    const f = tt.fur('bath'), up = (n) => f.current.parts.filter((q) => q.name === n);
    return { lay: [f.P.LayU, f.P.LayT], yb: f.current.yb, niche: f.current.parts.some((q) => /ниши/.test(q.name)),
      side: up('Бок верхнего шкафа').map((q) => [q.x0, q.x1, q.y0, q.y1, q.z0, q.z1]), bottom: up('Дно верхнего шкафа').map((q) => [q.x1, q.y0]),
      fronts: up('Фасад верхнего шкафа').map((q) => [q.x0, q.x1, q.y0, q.y1, q.z0, q.z1, q.pivot.z]) };
  });
  // the cabinet from the installation's top to the ceiling and the niche end (no gaps to start with), its boards the whole 200 mm; the doors
  // inside them, 2 mm all round, their joint at whole mm
  assert.deepStrictEqual([r.lay, r.yb, r.niche], [[2, 2], 1200, false]);
  assert.deepStrictEqual(r.side, [[0, 200, 1200, 2600, 300, 316], [0, 200, 1200, 2600, 1084, 1100]]);
  assert.deepStrictEqual(r.bottom, [[200, 1200]]);
  assert.deepStrictEqual(r.fronts, [[184, 200, 1218, 2582, 318, 699, 318], [184, 200, 1218, 2582, 701, 1082, 1082]]);
  // the panel: the buttons, the niche and the gap over the installation are off
  assert.deepStrictEqual([...p.document.querySelectorAll('[data-panel="bath"] [data-lay]')].map((b) => b.getAttribute('aria-pressed')), ['false', 'true', 'false', 'true', 'false']);
  assert.deepStrictEqual([bq('#b-Gap').disabled, bq('#b-Dm').disabled], [true, true]);
  assert.strictEqual(bq('#b-gapU').textContent, 'Высота шкафа 1400 мм · между полками 445–446 мм');
  // the open section between the riser box and the tall cabinet: 200 wide, as deep as the run (300), its own back; the cladding only over
  // the box. Two carcasses as the tall cabinet's: the lower one up to the installation's top with 2 shelves, the upper one to the ceiling with 3
  const s = p.run(() => {
    const f = tt.fur('bath'), of = (n) => f.current.parts.filter((q) => q.name === n), os = (w, c) => of(`${w} ${c} корпуса секции у короба`);
    const one = (c) => ({ sides: os('Бок', c).map((q) => [q.x0, q.x1, q.y0, q.y1, q.z1]), shelves: os('Полка', c).map((q) => Math.round(q.y0)), top: os('Крышка', c).length,
      back: os('Задняя стенка', c).map((q) => [q.y0, q.y1, q.z0, q.z1]) });
    return { box: tt.box(f.current.parts.filter((q) => /секции у короба/.test(q.name)), 'xzy'), lo: one('нижнего'), hi: one('верхнего'),
      clad: of('Облицовка короба, нижняя (фасад, глухой)').map((q) => [q.x0, q.x1, q.y0, q.z1]),
      plinth: of('Цоколь пенала и короба (заподлицо с фасадами)').map((q) => [q.x0, q.x1]),
      sPlinth: of('Цоколь секции у короба').map((q) => [q.x0, q.x1, q.mat]), gaps: f.dims.userData.gaps };
  });
  assert.deepStrictEqual(s.box, [250, 450, 0, 300, 10, 2600], 'on the feet 10 high');
  // the feet at the corners of both carcasses on the floor, 24 from the sides' edges (the tall cabinet's front ones 32): the tall cabinet's
  // (282 deep), the section's (300);
  // by the tall cabinet the section's side by its side, their pucks flat to flat
  assert.deepStrictEqual(p.run(() => tt.fur('bath').current.feet.map((f) => f.slice(0, 2))),
    [[458, 24], [458, 250], [1242, 24], [1242, 250], [258, 24], [258, 276], [442, 24], [442, 276]]);
  // the lower one has no top: the upper one's bottom closes it, one board at the joint; its shelves evenly up to that bottom
  assert.deepStrictEqual(s.lo, { sides: [[250, 266, 10, 1200, 300], [434, 450, 10, 1200, 300]], shelves: [460, 830], top: 0, back: [[90, 1200, 0, 16]] });
  assert.deepStrictEqual(s.hi, { sides: [[250, 266, 1200, 2600, 300], [434, 450, 1200, 2600, 300]], shelves: [1546, 1892, 2238], top: 1, back: [[1200, 2600, 0, 16]] });
  assert.deepStrictEqual(s.clad, [[150, 250, 10, 300]], 'the cladding 100 wide (50 of it behind the installation box), down to the feet\'s height');
  assert.deepStrictEqual(s.plinth, [[451, 1249]], 'the fronts\' plinth only under the tall cabinet');
  assert.deepStrictEqual(s.sPlinth, [[266, 434, 'carcass']], 'the section\'s own, between its sides, in its colour');
  assert.deepStrictEqual(s.gaps.slice(-2), ['354', '330'], 'between the section\'s shelves, in each carcass');
  // back to layout 1: the niche and the overlay doors again
  bq('[data-lay="1"][data-for="LayU"]').click(); bq('[data-lay="1"][data-for="LayT"]').click();
  assert.deepStrictEqual(p.run(() => (f => [f.current.yb, f.current.parts.length])(tt.fur('bath'))), [1500, 42]);
});

check('санузел: секция у короба не уже 150 мм — пенал сужается, в варианте 1 снова прежний', () => {
  const p = runPage(PAGES.app, { parentWin: { appView: 'bath' } }); p.tick();
  const bq = (s) => p.document.querySelector('[data-panel="bath"]').querySelector(s), wc = bq('[data-p="Wc"]');
  const lay = (t) => bq(`[data-for="LayT"][data-lay="${t}"]`).click();
  const r = () => p.run(() => (f => [f.P.Wc, tt.box(f.current.parts.filter((q) => /секции у короба/.test(q.name)), 'x')])(tt.fur('bath')));
  // layout 1, the tall cabinet up to the cladding's strip by the riser box: the niche past it 1000 (1250 − 250) less the strip 16
  wc.value = '1400'; wc.dispatch('input'); assert.strictEqual(p.run(() => tt.fur('bath').P.Wc), 984);
  // layouts 2 and 3: the section 150, the tall cabinet the rest (its slider follows); back in 1 it is as chosen
  [2, 3].forEach((t) => { lay(t); assert.deepStrictEqual([...r(), wc.value], [850, [250, 400], 850], `layout ${t}`); });
  lay(1); assert.deepStrictEqual([p.run(() => tt.fur('bath').P.Wc), wc.value], [984, 984]);
  // a narrower tall cabinet leaves the section wider
  lay(2); wc.value = '700'; wc.dispatch('input'); assert.deepStrictEqual(r(), [700, [250, 550]]);
});

check('санузел: пенал, вариант 3 — верхний корпус секции у короба за дверцей, у нижнего своя крышка', () => {
  const p = runPage(PAGES.app, { parentWin: { appView: 'bath' } }); p.tick();
  const n0 = p.run(() => tt.fur('bath').doors.length);
  p.document.querySelector('[data-panel="bath"] [data-for="LayT"][data-lay="3"]').click();
  const r = p.run(() => {
    const f = tt.fur('bath'), of = (n) => f.current.parts.filter((q) => q.name === n), os = (w, c) => of(`${w} ${c} корпуса секции у короба`);
    return { door: of('Фасад секции у короба').map((q) => [q.x0, q.x1, q.y0, q.y1, q.z0, q.z1, q.hinge]),
      hiSide: os('Бок', 'верхнего').map((q) => q.z1), hiShelf: os('Полка', 'верхнего').map((q) => q.z1), hiBack: os('Задняя стенка', 'верхнего').length,
      loTop: os('Крышка', 'нижнего').map((q) => [q.y0, q.y1, q.z1]), loShelf: os('Полка', 'нижнего').map((q) => q.z1),
      doors: f.doors.length, gaps: f.dims.userData.gaps, clad: of('Облицовка короба, нижняя (фасад, глухой)').map((q) => [q.x0, q.y0]) };
  });
  /* the door flush with the tall cabinet's, 2 mm off its neighbours and 2 mm in front of the carcass, hinged at the riser box; the upper carcass behind it, its shelves 10
     short — but its left side, as deep as the run (the upper cladding goes into it): the door inset by it, from 267 (250 + 16 + 1) */
  assert.deepStrictEqual(r.door, [[267, 449, 1202, 2600, 284, 300, 'L']]);
  assert.deepStrictEqual([r.hiSide, r.hiShelf, r.hiBack], [[300, 282], [272, 272, 272], 1]);
  assert.strictEqual(r.doors, n0 + 1, 'it opens');
  // the lower carcass open as in layout 2, flush in front, with its own top now
  assert.deepStrictEqual([r.loTop, r.loShelf], [[[1184, 1200, 300]], [300, 300]]);
  assert.deepStrictEqual(r.gaps.slice(-2), ['348', '330']);
  assert.deepStrictEqual(r.clad, [[150, 10]], 'the cladding as in layout 2');
  assert.deepStrictEqual([...p.document.querySelectorAll('[data-panel="bath"] [data-for="LayT"]')].map((b) => b.getAttribute('aria-pressed')),
    ['false', 'false', 'true']);
});

check('санузел: у каждого шкафа своя компоновка, обе остаются после перезагрузки', () => {
  const storage = new Map();
  const open = () => { const p = runPage(PAGES.app, { storage, parentWin: { appView: 'bath' } }); p.tick(); return p; };
  const lay = (p) => p.run(() => (f => [f.P.LayU, f.P.LayT, f.current.yb, f.current.parts.some((q) => /ниши/.test(q.name)),
    f.current.parts.some((q) => /секции у короба/.test(q.name))])(tt.fur('bath')));
  const btn = (p, k, v) => p.document.querySelector(`[data-panel="bath"] [data-for="${k}"][data-lay="${v}"]`);
  let p = open();
  // the tall cabinet with the open section, the upper cabinet still over the niche
  btn(p, 'LayT', 2).click();
  assert.deepStrictEqual(lay(p), [1, 2, 1500, true, true]);
  p = open();
  assert.deepStrictEqual(lay(p), [1, 2, 1500, true, true], 'kept, built at once');
  assert.deepStrictEqual([btn(p, 'LayU', 1), btn(p, 'LayT', 2)].map((b) => b.getAttribute('aria-pressed')), ['true', 'true']);
  // and the other way round
  btn(p, 'LayU', 2).click(); btn(p, 'LayT', 1).click();
  assert.deepStrictEqual(lay(open()), [2, 1, 1200, false, false]);
  // back to the defaults: both 1, and they are the ones kept
  p = open(); p.document.querySelector('#b-resetDef').click();
  assert.deepStrictEqual(lay(open()), [1, 1, 1500, true, false]);
});

check('санузел: ножки под пеналом — всегда, 10 мм', () => {
  const p = runPage(PAGES.app, { parentWin: { appView: 'bath' } }); p.tick();
  assert.deepStrictEqual(p.run(() => (f => ['Feet' in f.P, f.current.FL, f.current.feet.length])(tt.fur('bath'))), [false, 10, 4]);
  // each one a black hexagonal puck 16 across the flats, 5 high, on the floor, and its pin (threaded: its triangles; userData.foot) up into the side
  assert.deepStrictEqual(p.run(() => tt.fur('bath').model.children.filter((o) => o.geometry && o.geometry.kind === 'THREE.CylinderGeometry')
    .map((o) => (([r, , h, n]) => [tt.mm(2 * r * (n === 6 ? Math.cos(Math.PI / 6) : 1)), tt.mm(h), n])(o.geometry.args))), Array(4).fill([16, 5, 6]),
    'the puck: 16 across the flats, 5 high, six sides');
  assert.strictEqual(p.run(() => tt.fur('bath').model.children.filter((o) => o.userData.foot === 'pin' && o.geometry.kind === 'THREE.BufferGeometry').length), 4);
});

check('санузел: выбранный цвет остаётся после перезагрузки, «Вернуть исходные» возвращает исходный', () => {
  const storage = new Map();
  const open = () => { const p = runPage(PAGES.app, { storage, parentWin: { appView: 'bath' } }); p.tick(); return p; };
  let p = open();
  const bq = (s) => p.document.querySelector('[data-panel="bath"]').querySelector(s);
  assert.strictEqual(p.run(() => VS.bath.fin), undefined, 'nothing kept before a choice');
  bq('[data-catalog="egger"]').click();
  const dm = p.document.getElementById('decorModal');
  dm.querySelector('[data-dm-cat="uni"]').click();
  dm.querySelector('[data-dm-id="U702_ST9"]').click();
  const chosen = p.run(() => VS.bath.fin.front);
  assert.strictEqual(chosen.decor, 'U702_ST9');
  // a reload: the same browser storage, the bath's carcass and fronts in the colour chosen, the panel shows it
  p = open();
  const q = (s) => p.document.querySelector('[data-panel="bath"]').querySelector(s);
  assert.deepStrictEqual(p.run(() => [VS.bath.fin.carcass, VS.bath.fin.front]), [chosen, chosen]);
  assert.ok(q('#bSub').textContent.endsWith(chosen.name), 'the room\'s line names it');
  assert.strictEqual(q('[data-basic="U702_ST9"]').getAttribute('aria-pressed'), 'true');
  // back to the defaults: the factory finish, and it is the one kept
  q('#b-resetDef').click();
  p = open();
  assert.deepStrictEqual(p.run(() => VS.bath.fin.front), { type: 'wood', decor: 'H1385_ST40' });
});

check('санузел: «Раскладка» — детали на полу по изделиям в два ряда, стены и инсталляция на месте, остальное убрано, панель без лишнего; «Рентген»; повторное нажатие собирает', () => {
  const p = runPage(PAGES.app, { parentWin: { appView: 'bath' } }); p.tick();
  const bp = p.document.querySelector('[data-panel="bath"]'), q = (s) => bp.querySelector(s), btn = q('#b-layout');
  // what is on screen: the cabinets' own boards, the layout, the walls, the sanitary ware, the dimensions
  const seen = () => p.run(() => {
    const f = tt.fur('bath'), m = f.model, g = tt.lay('bath');
    return { cab: m.children.filter((o) => o !== f.extra && o !== f.dims && o !== f.foot && o !== g).some((o) => o.visible), lay: !!g,
      walls: wallGroup.visible, sani: f.extra.visible, dims: f.dims.visible };
  });
  // the heaps' names, how many boards lie, how many there are
  const heaps = () => p.run(() => { const f = tt.fur('bath'), g = tt.lay('bath');
    return [g.userData.labels.map((s) => s.userData.name), g.children.filter((o) => o.userData.lay).length, f.current.parts.length]; });
  btn.click(); p.tick(100);
  assert.deepStrictEqual(seen(), { cab: false, lay: true, walls: true, sani: true, dims: false });
  let [names, n, all] = heaps();
  assert.deepStrictEqual(names, ['Пенал, нижний корпус', 'Пенал, верхний корпус', 'Облицовка короба', 'Ниша над инсталляцией', 'Шкаф над инсталляцией']);
  assert.strictEqual(n, all, 'every board');
  /* in two rows: the heaps' names (on the floor in front of each) by the row they are in — the back one by the wall, the front one
     past the back row's deepest heap and LAY.row (450) */
  const rows = () => p.run(() => {
    const g = tt.lay('bath'), hs = g.userData.labels.map((s) => [s.userData.name, tt.mm(s.position.z)]);
    const zs = [...new Set(hs.map((h) => h[1]))].sort((a, b) => a - b), gaps = zs.slice(1).map((z, i) => z - zs[i]), cut = zs[gaps.indexOf(Math.max(...gaps)) + 1];
    return [hs.filter((h) => h[1] < cut).map((h) => h[0]), hs.filter((h) => h[1] >= cut).map((h) => h[0])];
  });
  assert.deepStrictEqual(rows(), [['Пенал, нижний корпус', 'Пенал, верхний корпус'], ['Облицовка короба', 'Ниша над инсталляцией', 'Шкаф над инсталляцией']]);
  // the plinths and the doors with their carcass, the cladding (no section) a heap of its own
  const un = (ns) => p.run((ns) => Object.fromEntries(ns.map((nm) => [nm, [...new Set(tt.fur('bath').current.parts.filter((x) => x.name === nm).map((x) => x.u))]])), ns);
  assert.deepStrictEqual(un(['Цоколь пенала', 'Цоколь пенала и короба (заподлицо с фасадами)', 'Фасад пенала', 'Облицовка короба, нижняя (фасад, глухой)',
    'Бок ниши над инсталляцией', 'Фасад верхнего шкафа']), { 'Цоколь пенала': ['tallB'], 'Цоколь пенала и короба (заподлицо с фасадами)': ['tallB'],
    'Фасад пенала': ['tallB', 'tallU'], 'Облицовка короба, нижняя (фасад, глухой)': ['clad'], 'Бок ниши над инсталляцией': ['niche'], 'Фасад верхнего шкафа': ['upper'] });
  // the panel without what the layout has no use for
  const off = (s) => matches(q(s), '[data-laid] .lay-off ' + s);
  assert.deepStrictEqual([['[data-door]', '#b-tWall', '[data-wm]', '#bFrameL', '[data-cams]', '#wcs'].filter((s) => !off(s)),
    ['#b-layout', '#b-xray', '[data-lay]', '#b-Hi', '#Laz'].filter(off)], [[], []]);
  // the section at the riser box (layout 3): its carcasses, the door with the upper one, the cladding with the carcass of its level
  q('[data-for="LayT"][data-lay="3"]').click(); p.tick(100);
  [names, n, all] = heaps();
  assert.deepStrictEqual(names, ['Пенал, нижний корпус', 'Пенал, верхний корпус', 'Секция у короба, нижний корпус', 'Секция у короба, верхний корпус',
    'Ниша над инсталляцией', 'Шкаф над инсталляцией']);
  assert.deepStrictEqual(un(['Облицовка короба, нижняя (фасад, глухой)', 'Облицовка короба, верхняя (фасад, глухой)']),
    { 'Облицовка короба, нижняя (фасад, глухой)': ['secB'], 'Облицовка короба, верхняя (фасад, глухой)': ['secU'] });
  assert.strictEqual(n, all);
  assert.deepStrictEqual(rows()[0], ['Пенал, нижний корпус', 'Пенал, верхний корпус']);
  // no board over another
  const over = p.run(() => { const g = tt.lay('bath'), ms = g.children.filter((o) => o.userData.lay);
    const r = ms.map((o) => { const s = o.userData.size, c = o.userData.lay.to; return [tt.mm(c.x) - s.B / 2, tt.mm(c.x) + s.B / 2, tt.mm(c.z) - s.L / 2, tt.mm(c.z) + s.L / 2]; });
    return r.filter((a, i) => r.some((b, j) => j !== i && a[0] < b[1] - 1 && b[0] < a[1] - 1 && a[2] < b[3] - 1 && b[2] < a[3] - 1)).length; });
  assert.strictEqual(over, 0, 'no board over another');
  assert.deepStrictEqual(un(['Цоколь секции у короба', 'Фасад секции у короба']), { 'Цоколь секции у короба': ['secB'], 'Фасад секции у короба': ['secU'] });
  // «Рентген»: every board see-through, laid out or on the spot; kept with the view
  // the cabinets' own boards (not the sanitary ware's, the sink's cabinet's): any, how many solid, how many see-through
  const see = () => p.run(() => { const f = tt.fur('bath'), bs = [], walk = (o) => { if (o === f.extra) return; if (o.userData.part && o.material) bs.push(o); o.children.forEach(walk); };
    walk(f.model); const n = bs.filter((o) => o.userData.solid).length; return [bs.length > 0, bs.length - n, n]; });
  q('#b-xray').click(); p.tick();
  assert.deepStrictEqual([see().slice(0, 2), q('#b-xray').getAttribute('aria-pressed'), p.run(() => VS.bath.xray)], [[true, 0], 'true', true]);
  // again: the cabinets come back, the panel whole; see-through still, until «Рентген» is off
  btn.click(); p.tick(100);
  assert.deepStrictEqual(seen(), { cab: true, lay: false, walls: true, sani: true, dims: true });
  assert.deepStrictEqual([bp.hasAttribute('data-laid'), see().slice(0, 2)], [false, [true, 0]]);
  q('#b-xray').click(); p.tick();
  assert.strictEqual(see()[2], 0, 'solid again');
  // the sanitary ware and the sink's cabinet stay as they are under «Рентген»
  q('#b-xray').click(); p.tick();
  assert.strictEqual(p.run(() => { let n = 0; const walk = (o) => { if (o.userData.solid) n++; o.children.forEach(walk); }; walk(tt.fur('bath').extra); return n; }), 0);
});

check('санузел: зазоры до потолка и до боковых стен — 0…10, по умолчанию 0; к задней стене и стене инсталляции вплотную; сохраняется зазор, а не высота', () => {
  const storage = new Map();
  const p = runPage(PAGES.app, { storage, parentWin: { appView: 'bath' } }); p.tick();
  const bq = (s) => p.document.querySelector('[data-panel="bath"]').querySelector(s), set = (k, v) => { const e = bq(`[data-p="${k}"]`); e.value = String(v); e.dispatch('input'); };
  // the cabinets' top, the tall cabinet's right side, the cladding's left edge, the niche's and the upper cabinet's end; what is against the
  // back wall and the left wall (their least z and x). The cladding starts 50 behind the installation box (200 deep): the gap is not its
  const at = () => p.run(() => { const f = tt.fur('bath'), ps = f.current.parts;
    return { H: f.P.H, top: Math.max(...ps.map((q) => q.y1)), right: Math.max(...ps.filter((q) => /пенала/.test(q.name)).map((q) => q.x1)),
      clad: Math.min(...ps.filter((q) => /^Облицовка короба/.test(q.name)).map((q) => q.x0)),
      end: Math.max(...ps.filter((q) => /ниши|верхнего шкафа/.test(q.name)).map((q) => q.z1)), back: Math.min(...ps.map((q) => q.z0)),
      left: Math.min(...ps.filter((q) => /верхнего шкафа/.test(q.name)).map((q) => q.x0)) }; });
  assert.deepStrictEqual(['Gc', 'Gw'].map((k) => ['min', 'max'].map((a) => bq(`[data-p="${k}"]`).getAttribute(a))), [['0', '10'], ['0', '10']]);
  // the ceiling 2600, the niche 1250 × 1100: no gaps to start with, then 5
  assert.deepStrictEqual(at(), { H: 2600, top: 2600, right: 1250, clad: 150, end: 1100, back: 0, left: 0 });
  set('Gc', 5); set('Gw', 5);
  assert.deepStrictEqual(at(), { H: 2595, top: 2595, right: 1245, clad: 150, end: 1095, back: 0, left: 0 });
  assert.deepStrictEqual(['#b-H', '#b-Hc'].map((s) => bq(s).textContent), ['2600 мм', '2595 мм']);
  /* the dimension chains over the cabinets (bath mm): along the back wall — the riser box, the filler (or the section), the tall cabinet; along
     the left wall — the riser box, to the run's front, the upper cabinet: the cabinets as they are, the gaps left out of the chain */
  const chains = () => p.run(() => { const f = tt.fur('bath'), y = f.P.H + 120, ls = f.dims.children.filter((o) => o.userData.text != null);
    const on = (k) => ls.filter((s) => tt.mm(s.position.y) === y && tt.mm(s.position[k]) === 0).map((s) => s.userData.text);
    return [on('z'), on('x')]; });
  assert.deepStrictEqual(chains(), [['250', '195', '800'], ['250', '50', '795']]);
  set('Gc', 10); set('Gw', 0);
  assert.deepStrictEqual(at(), { H: 2590, top: 2590, right: 1250, clad: 150, end: 1100, back: 0, left: 0 });
  assert.deepStrictEqual(chains(), [['250', '200', '800'], ['250', '50', '800']], 'the filler and the upper cabinet grow back');
  assert.strictEqual(bq('#b-Hc').textContent, '2590 мм');
  set('Gc', 30); set('Gw', -2);
  assert.deepStrictEqual(p.run(() => [tt.fur('bath').P.Gc, tt.fur('bath').P.Gw]), [10, 0], 'within 0…10');
  // the section at the riser box: the cladding over the box only, starting where it did
  set('Gw', 8); bq('[data-for="LayT"][data-lay="2"]').click();
  assert.deepStrictEqual([at().right, at().clad], [1242, 150]);
  // saved: the gaps, not the height
  bq('#b-saveDef').click();
  const saved = JSON.parse(storage.get('apt-bath-v2')).P;
  assert.deepStrictEqual([saved.Gc, saved.Gw, 'H' in saved], [10, 8, false]);
});

check('санузел: детали — в целых мм при любых размерах и компоновках, полки с ровным шагом', () => {
  const p = runPage(PAGES.app, { parentWin: { appView: 'bath' } }); p.tick();
  const bq = (s) => p.document.querySelector('[data-panel="bath"]').querySelector(s), set = (k, v) => { const e = bq(`[data-p="${k}"]`); e.value = String(v); e.dispatch('input'); };
  // the parts with a coordinate not at whole mm
  const odd = () => p.run(() => tt.fur('bath').current.parts.filter((q) => !['x0', 'x1', 'y0', 'y1', 'z0', 'z1'].every((k) => Number.isInteger(q[k]))).map((q) => q.name));
  // the gaps between the boards of each shelf stack: no two more than 1 mm apart
  const uneven = () => p.run(() => {
    const ps = tt.fur('bath').current.parts, nms = [...new Set(ps.filter((q) => /^Полка /.test(q.name)).map((q) => q.name.slice(6)))];
    return nms.filter((nm) => { const bs = ps.filter((q) => ['Дно', 'Полка', 'Крышка'].some((w) => q.name === w + ' ' + nm)).sort((a, b) => a.y0 - b.y0);
      const gs = bs.slice(1).map((q, i) => q.y0 - bs[i].y1); return bs.length > 2 && Math.max(...gs) - Math.min(...gs) > 1; });
  });
  assert.deepStrictEqual([odd(), uneven()], [[], []], 'as it starts');
  const tries = [['Gw', 3], ['Gc', 7], ['Wc', 1400], ['Wc', 710], ['Nb', 4], ['Nh', 4], ['Nu', 3], ['Pl', 55], ['Hi', 1130], ['Gap', 270], ['Du', 330], ['Dt', 410]];
  tries.forEach(([k, v]) => { set(k, v); assert.deepStrictEqual([odd(), uneven()], [[], []], `${k} ${v}`); });
  [['LayT', 2], ['LayT', 3], ['LayU', 2]].forEach(([k, v]) => { bq(`[data-for="${k}"][data-lay="${v}"]`).click();
    assert.deepStrictEqual([odd(), uneven()], [[], []], `${k} ${v}`); });
});

// what goes into what and on what: «board → the board its fittings go into: fittings» (a dowel with a cam fitting: «стяжка» and «шкант»)
const joins = (p) => p.run(() => {
  const ps = tt.fur('bath').current.parts, W = { confirmat: 'конфирмат', screw: 'стяжка', dowel: 'шкант' }, n = {};
  ps.forEach((q) => q.holes.filter((h) => W[h.k] && h.depth > 13 && !h.through).forEach((h) => {
    const i = 'xyz'.indexOf(h.ax);
    const to = ps.find((r) => r !== q && r.holes.some((o) => o.k === h.k && o.ax === h.ax && o.s === -h.s
      && o.at.every((v, j) => v === h.at[j] - (j === i ? h.s * (o.gap || 0) : 0))));
    const key = `${q.name} → ${to ? to.name : '?'}`; n[key] = n[key] || {}; n[key][W[h.k]] = (n[key][W[h.k]] || 0) + 1;
  }));
  return Object.entries(n).map(([k, o]) => k + ': ' + Object.entries(o).map(([a, b]) => a + ' ' + b).join(', ')).sort();
});

check('санузел: крепёж корпусов — дно, крышка, полки, рёбра и задние стенки на конфирматах, облицовка на шкантах со стяжками', () => {
  const p = runPage(PAGES.app, { parentWin: { appView: 'bath' } }); p.tick();
  const bq = (s) => p.document.querySelector('[data-panel="bath"]').querySelector(s);
  // a carcass with ribs (the tall cabinet's two, the upper cabinet): the bottom, the top, the shelves and the ribs into the sides on
  // confirmats, the bottom and the top into the ribs on confirmats too; the tall cabinet's plinth on confirmats into the sides, on a pair into the
  // bottom; the fronts' plinth on the sides' front ends, two dowels in each
  // (e: the bottom's and the top's confirmats an end into the sides — over the installation one, by the front edge)
  const ribbed = (nm, shelves, plinth, e = 2) => [`Дно ${nm} → Бок ${nm}: конфирмат ${2 * e}`, `Крышка ${nm} → Бок ${nm}: конфирмат ${2 * e}`,
    ...['Бок', 'Дно', 'Крышка'].map((w, i) => `Ребро жёсткости ${nm} → ${w} ${nm}: конфирмат ${i ? 2 : 4}`),
    `Полка ${nm} → Бок ${nm}: конфирмат ${4 * shelves}`, ...(plinth ? [`Цоколь пенала → Бок ${nm}: конфирмат 2`, `Цоколь пенала → Дно ${nm}: стяжка 1, шкант 1`,
      `Бок ${nm} → Цоколь пенала и короба (заподлицо с фасадами): шкант 4`] : [])];
  // one with an LDSP back: the back into the sides on confirmats (n an end: 1110 and 1400 high — three and four, 100 from its ends, no nearer than 400), the bottom and the top into the sides
  // on confirmats and into it on one, in the middle (the section is 168 inside: narrow)
  const backed = (nm, top, shelves, n) => [`Дно ${nm} → Бок ${nm}: конфирмат 4`, `Дно ${nm} → Задняя стенка ${nm}: конфирмат 1`,
    ...(top ? [`Крышка ${nm} → Бок ${nm}: конфирмат 4`, `Крышка ${nm} → Задняя стенка ${nm}: конфирмат 1`] : []),
    `Задняя стенка ${nm} → Бок ${nm}: конфирмат ${2 * n}`, ...(shelves ? [`Полка ${nm} → Бок ${nm}: конфирмат ${4 * shelves}`] : [])];
  const tall = [...ribbed('нижнего корпуса пенала', 2, true), ...ribbed('верхнего корпуса пенала', 3)], upper = ribbed('верхнего шкафа', 2, false, 1);
  // the niche: its bottom and top across the left wall, into its sides on one an end (by the front edge), into its back on two (768 long),
  // its back against the wall (two an end: it is 300 high)
  const niche = ['Дно', 'Крышка'].flatMap((w) => [`${w} ниши над инсталляцией → Бок ниши над инсталляцией: конфирмат 2`,
    `${w} ниши над инсталляцией → Задняя стенка ниши над инсталляцией: конфирмат 2`]).concat('Задняя стенка ниши над инсталляцией → Бок ниши над инсталляцией: конфирмат 4');
  // the upper cabinet on the niche: a dowel with a cam fitting from each niche side's top end up into the upper one, one from its back's into the bottom
  niche.push('Бок ниши над инсталляцией → Бок верхнего шкафа: стяжка 2, шкант 2', 'Задняя стенка ниши над инсталляцией → Дно верхнего шкафа: стяжка 1, шкант 1');
  // layout 1: the strip on the tall cabinet behind the cladding, by its front end into it across the 2 mm gap: three plain dowels
  const side = ['нижняя', 'верхняя'].map((w) => `Планка облицовки короба, ${w} → Облицовка короба, ${w} (фасад, глухой): шкант 3`);
  assert.deepStrictEqual(joins(p), [...tall, ...niche, ...upper, ...side].sort());
  // layout 2: the open section — its lower carcass without a top, its plinth on dowels only (1 mm under the bottom); the cladding into
  // the section's left side, on two pairs and a dowel, each piece into the carcass of its level
  bq('[data-lay="2"][data-for="LayU"]').click(); bq('[data-lay="2"][data-for="LayT"]').click();
  const lo = 'нижнего корпуса секции у короба', hi = 'верхнего корпуса секции у короба';
  const sec = [...backed(lo, false, 2, 3), `Цоколь секции у короба → Бок ${lo}: конфирмат 2`, `Цоколь секции у короба → Дно ${lo}: шкант 1`, ...backed(hi, true, 3, 4)];
  const clad = [`Облицовка короба, нижняя (фасад, глухой) → Бок ${lo}: стяжка 2, шкант 3`, `Облицовка короба, верхняя (фасад, глухой) → Бок ${hi}: стяжка 2, шкант 3`];
  assert.deepStrictEqual(joins(p), [...tall, ...sec, ...clad, ...upper].sort());
  // layout 3: the upper carcass behind its door, its left side as deep as the run — both claddings go into the section as in 2; the lower one has its top
  bq('[data-lay="3"][data-for="LayT"]').click();
  const j = joins(p);
  assert.deepStrictEqual(j.filter((s) => /^Облицовка/.test(s)), [...clad].sort());
  assert.ok(j.includes(`Крышка ${lo} → Задняя стенка ${lo}: конфирмат 1`));
});

check('санузел: верхний корпус на нижнем — межсекционные стяжки сквозь крышку нижнего и дно верхнего, в открытой секции нет', () => {
  const p = runPage(PAGES.app, { parentWin: { appView: 'bath' } }); p.tick();
  const bq = (s) => p.document.querySelector('[data-panel="bath"]').querySelector(s);
  // the upper carcass slides in from the front (up to the ceiling): nothing stands out of the joint — no dowels, no screws across it
  const across = () => p.run(() => tt.fur('bath').current.parts.flatMap((q) => q.holes.filter((h) => h.ax === 'y' && h.at[1] === 1200 && h.k !== 'connector')
    .map((h) => q.name + ': ' + h.k)));
  // [board, its bolts' points (x, z) at the installation's top, depth × the way]: the upper bottom's from it up, the lower top's from it down
  const r = (re) => p.run((re) => tt.fur('bath').current.parts.filter((q) => new RegExp(re).test(q.name)).map((q) =>
    [q.name.split(' корпуса')[0], q.holes.filter((h) => h.k === 'connector').map((h) => [h.at[0], h.at[2], h.at[1], h.s * h.depth])]), re);
  // in the corners: 10 from the sides (466…1234 inside), the ribs (16) and the front edge (282) — the head (Ø10) 5 mm off them
  const pts = (xs, zs, s) => xs.flatMap((x) => zs.map((z) => [x, z, 1200, s]));
  assert.deepStrictEqual(r('^(Дно верхнего|Крышка нижнего) корпуса пенала$'),
    [['Крышка нижнего', pts([476, 1224], [26, 272], -16)], ['Дно верхнего', pts([476, 1224], [26, 272], 16)]]);
  assert.deepStrictEqual(across(), []);
  // layout 2: the open section's lower carcass has no top — no bolts (it holds on the tall cabinet)
  bq('[data-lay="2"][data-for="LayT"]').click();
  assert.deepStrictEqual(r('^(Дно верхнего|Крышка нижнего) корпуса секции').map(([n, h]) => [n, h.length]), [['Дно верхнего', 0]]);
  // layout 3: it has its top — in its corners too: 10 from the sides (266…434 inside), the back panel (16) and the upper carcass's front (282)
  bq('[data-lay="3"][data-for="LayT"]').click();
  assert.deepStrictEqual(r('^(Дно верхнего|Крышка нижнего) корпуса секции'), [['Крышка нижнего', pts([276, 424], [26, 272], -16)], ['Дно верхнего', pts([276, 424], [26, 272], 16)]]);
  assert.deepStrictEqual([across(), p.run(() => tt.joints('bath'))], [[], []]);
});

check('санузел: секция у короба на пенале — по две межсекционные стяжки на корпус сквозь бока, посередине глубины', () => {
  const p = runPage(PAGES.app, { parentWin: { appView: 'bath' } }); p.tick();
  const bq = (s) => p.document.querySelector('[data-panel="bath"]').querySelector(s);
  const bolts = () => p.run(() => tt.fur('bath').current.parts.filter((q) => q.holes.some((h) => h.k === 'connector' && h.ax === 'x'))
    .map((q) => [q.name, q.holes.filter((h) => h.k === 'connector' && h.ax === 'x').map((h) => [...h.at, h.s])]));
  /* the joint at x 450 (the section's right side 434…450, the tall cabinet's left one 450…466), in the middle of the depth both have
     (282: 141); 100 from each carcass's bottom and top, the lowest one up off the bottoms (90…106): its head 3 mm off — 114 */
  const b = (ys, s) => ys.map((y) => [450, y, 141, s]);
  const both = [['Бок нижнего корпуса пенала', b([114, 1100], 1)], ['Бок верхнего корпуса пенала', b([1300, 2500], 1)],
    ['Бок нижнего корпуса секции у короба', b([114, 1100], -1)], ['Бок верхнего корпуса секции у короба', b([1300, 2500], -1)]];
  [2, 3].forEach((t) => { bq(`[data-for="LayT"][data-lay="${t}"]`).click(); assert.deepStrictEqual(bolts(), both, `layout ${t}`); });
  assert.deepStrictEqual(p.run(() => tt.joints('bath')), []);
  // layout 1: no section, no bolts but the strip's
  bq('[data-for="LayT"][data-lay="1"]').click(); assert.deepStrictEqual(bolts().map(([n]) => n).filter((n) => /секции/.test(n)), []);
});

check('санузел: петли — монтажные планки на боках, место петли свободно от полок и шляпок стяжек (tt.joints ловит)', () => {
  const p = runPage(PAGES.app, { parentWin: { appView: 'bath' } }); p.tick();
  const bq = (s) => p.document.querySelector('[data-panel="bath"]').querySelector(s);
  const set = (k, v) => { const e = bq(`[data-p="${k}"]`); e.value = String(v); e.dispatch('input'); };
  // a plate's screws: Ø3 × 3 in the side's inner face, 37 behind the door (284 − 37), 32 apart about the hinge (the cup's height in the door)
  const plates = (nm) => p.run((nm) => tt.fur('bath').current.parts.filter((q) => q.name === nm).map((q) => q.holes.filter((h) => h.k === 'plate')
    .map((h) => [h.d, h.depth, ...h.at, h.ax + h.s])), nm);
  assert.deepStrictEqual(plates('Бок нижнего корпуса пенала'), [[176, 208, 630, 662, 1084, 1116].map((y) => [3, 3, 466, y, 247, 'x-1']),
    [176, 208, 630, 662, 1084, 1116].map((y) => [3, 3, 1234, y, 247, 'x1'])]);
  const cups = (nm) => p.run((nm) => tt.fur('bath').current.parts.filter((q) => q.name === nm).map((q) => q.holes.filter((h) => h.k === 'cup').map((h) => h.at[1])), nm);
  /* three on a door from 900 high (1108, 1398): the middle one between the outer ones — 646; 1901 would sit on the middle shelf (1892…1908):
     off it the nearest way — 1936 */
  assert.deepStrictEqual(cups('Фасад пенала'), [[192, 646, 1100], [192, 646, 1100], [1302, 1936, 2500], [1302, 1936, 2500]]);
  /* the upper cabinet as low as the sliders go: the ceiling 2200, the installation 1500, the gap 400 — 300 high (1901…2200), two shelves
     (1995…2011, 2089…2105): the hinges a quarter of the door from its ends (1976, 2125) would sit on them — each goes the nearest way off
     them, its place (50 high) 3 mm off: 1967, 2133; the cups with them */
  slide(p, 'H', 2200); set('Hi', 1500); set('Gap', 400);
  assert.deepStrictEqual(cups('Фасад верхнего шкафа'), [[1967, 2133], [1967, 2133]]);
  assert.deepStrictEqual(plates('Бок верхнего шкафа')[0].map((h) => h[3]), [1951, 1983, 2117, 2149]);
  assert.deepStrictEqual(p.run(() => tt.joints('bath')), []);
  // what tt.joints finds: a shelf on a hinge's place; a bolt's head on one (the strip's at 1133 moved to the hinge at 1100)
  bq('#b-resetDef').click();
  assert.deepStrictEqual(p.run(() => { const ps = tt.fur('bath').current.parts, sh = ps.find((q) => q.name === 'Полка нижнего корпуса пенала');
    sh.y0 = 1080; sh.y1 = 1096; sh.holes = []; ps.filter((q) => q.name === 'Бок нижнего корпуса пенала')
      .forEach((q) => { q.holes = q.holes.filter((h) => !(h.k === 'confirmat' && h.at[1] > 400 && h.at[1] < 500)); });
    return tt.joints('bath').map((s) => s.split(' — ')[0]); }), Array(2).fill('доска «Полка нижнего корпуса пенала» на месте петли'));
  bq('#b-resetDef').click();
  assert.deepStrictEqual(p.run(() => { tt.fur('bath').current.parts.forEach((q) => q.holes.filter((h) => h.k === 'connector' && h.at[1] === 1133)
    .forEach((h) => { h.at = [h.at[0], 1100, h.at[2]]; }));
    return tt.joints('bath').map((s) => s.split(' — ')[0]); }), ['шляпка на месте петли']);
  // a cup with no plate and a plate with no cup: the left tall door's middle plate (646) left at 701, its cup without the plate; a cup gone
  bq('#b-resetDef').click();
  const lost = () => p.run(() => tt.joints('bath').map((s) => s.split(' — ')[0]));
  p.run(() => tt.fur('bath').current.parts.find((q) => q.name === 'Бок нижнего корпуса пенала').holes.filter((h) => h.k === 'plate' && Math.abs(h.at[1] - 646) === 16)
    .forEach((h) => { h.at = [h.at[0], h.at[1] + 55, h.at[2]]; h.pad = [h.pad[0], [676, 726], h.pad[2]]; }));
  assert.deepStrictEqual(lost(), ['монтажных планок у чашки: 0', 'чашек у монтажной планки: 0', 'монтажная планка не у своей чашки']);
  bq('#b-resetDef').click();
  p.run(() => { const d = tt.fur('bath').current.parts.find((q) => q.name === 'Фасад пенала'); d.holes = d.holes.filter((h) => h.at[1] !== 646); });
  assert.deepStrictEqual(lost(), ['чашек у монтажной планки: 0']);
  /* a confirmat's head on a hinge's place: flush, under the plate all the same — one through the left side of the tall cabinet's lower box
     (450…466) from its outer face, its head on the inner one (466) at the middle hinge (646, 247); its end's hole aside (and no fitting of it in
     the cabinet's list: made by hand) */
  bq('#b-resetDef').click();
  assert.deepStrictEqual(p.run(() => { tt.fur('bath').current.parts.find((q) => q.name === 'Бок нижнего корпуса пенала').holes
    .push({ k: 'confirmat', at: [450, 646, 247], ax: 'x', s: 1, d: 8, depth: 16, through: true });
    return tt.joints('bath').map((s) => s.split(' — ')[0]);
  }), ['не в списке крепежа', 'ответное без отверстия в торце', 'шляпка на месте петли']);
  /* a hole by a cam, a cup by a cup (round: by its circle): a confirmat's (Ø5 × 37, down to 53) 12 off the plinth's cam (834, 56: Ø15 —
     2 mm left between them), 5.5 off the cam's own screw (838 vs 843.5: that pair is fine); a dowel there (22 deep: down to 68) would
     stay 4.5 off the cam. The door's middle cup moved 37 off its lower one (Ø35: 2 mm left; and onto that one's upper screw) */
  bq('#b-resetDef').click();
  const clash = () => p.run(() => tt.joints('bath').filter((s) => s.startsWith('пересекаются')).map((s) => s.split(' — ')[1]));
  const add = (k, d, depth) => p.run((k, d, depth) => tt.fur('bath').current.parts.find((q) => q.name === 'Цоколь пенала').holes
    .push({ k, at: [846, 90, 273], ax: 'y', s: -1, d, depth }), k, d, depth);
  add('confirmat', 5, 37);
  assert.deepStrictEqual(clash(), ['Цоколь пенала: cam Ø15 в [834,56,265] и confirmat Ø5 в [846,90,273]']);
  bq('#b-resetDef').click(); add('dowel', 8, 22);
  assert.deepStrictEqual(clash(), []);
  bq('#b-resetDef').click();
  p.run(() => { const c = tt.fur('bath').current.parts.find((q) => q.name === 'Фасад пенала').holes.find((h) => h.k === 'cup' && h.at[1] === 646); c.at = [c.at[0], 229, c.at[2]]; });
  assert.deepStrictEqual(clash().map((s) => s.replace(/ в \[[^\]]*\]/g, '')), ['Фасад пенала: cup Ø35 и cup Ø35', 'Фасад пенала: cupScrew Ø3 и cup Ø35']);
});

check('санузел: ниша над инсталляцией — дно и крышка в заднюю стенку по длинной кромке в 100 мм от концов, в боковины — по одному в 50 от передней кромки', () => {
  const p = runPage(PAGES.app, { parentWin: { appView: 'bath' } }); p.tick();
  // each board's confirmats: along its long edge into the back (x), along its ends into the sides (z) — from the start of that edge or end
  const r = p.run(() => ['Дно', 'Крышка'].map((w) => { const q = tt.fur('bath').current.parts.find((b) => b.name === w + ' ниши над инсталляцией');
    const at = (ax, i, o) => q.holes.filter((h) => h.k === 'confirmat' && h.ax === ax).map((h) => Math.round(h.at[i] - o));
    return { len: q.z1 - q.z0, back: at('x', 2, q.z0), sides: at('z', 0, 0) }; }));
  // 768 long: two (a third from 1000 on); into the sides one an end, 50 from the front edge (the back end held by the back)
  r.forEach((q) => assert.deepStrictEqual(q, { len: 768, back: [100, 668], sides: [150, 150] }));
  assert.deepStrictEqual(p.run(() => tt.joints('bath')), []);
});

check('санузел: верхний шкаф на нише — боковины и дно на задней стенке ниши на паре «шкант + эксцентрик», эксцентрик снаружи ниши, мимо конфирматов', () => {
  const p = runPage(PAGES.app, { parentWin: { appView: 'bath' } }); p.tick();
  const bq = (s) => p.document.querySelector('[data-panel="bath"]').querySelector(s);
  const set = (k, v) => { const e = bq(`[data-p="${k}"]`); e.value = String(v); e.dispatch('input'); };
  /* each side's pair: from the niche side's top end (1500, down) — the cam's screw (30), its dowel (22) — and their mates up in the upper
     side over it (13): [x, the way, how deep]; the cam's mouth — on the niche side's outer face (the first's at its z0, the second's at its z1) */
  const pins = () => p.run(() => tt.fur('bath').current.parts.filter((q) => /^Бок (верхнего шкафа|ниши над инсталляцией)$/.test(q.name)).map((q) => [q.name,
    q.holes.filter((h) => /^(dowel|screw)$/.test(h.k) && h.ax === 'y').map((h) => [h.k, h.at[0], h.at[1], h.ax + h.s, h.depth]),
    q.holes.filter((h) => h.k === 'cam').map((h) => [h.at[0], h.at[1], h.ax + h.s, h.at[2] === q.z0 ? 'z0' : h.at[2] === q.z1 ? 'z1' : h.at[2]])]));
  const want = (x) => [['Бок ниши над инсталляцией', [['screw', x, 1500, 'y-1', 30], ['dowel', x - 32, 1500, 'y-1', 22]], [[x, 1466, 'z1', 'z0']]],
    ['Бок ниши над инсталляцией', [['screw', x, 1500, 'y-1', 30], ['dowel', x - 32, 1500, 'y-1', 22]], [[x, 1466, 'z-1', 'z1']]],
    ...[0, 1].map(() => ['Бок верхнего шкафа', [['screw', x, 1500, 'y1', 13], ['dowel', x - 32, 1500, 'y1', 13]], []])];
  const got = () => pins().sort((a, b) => (a[0] < b[0] ? 1 : a[0] > b[0] ? -1 : 0));
  // the depth both have 182 (the niche 200, the upper cabinet 182 with its doors 200): the cam in its middle, 91, its dowel toward the wall, 59 — clear of the confirmats (132; 150)
  assert.deepStrictEqual(got(), want(91));
  /* the niche's back (316…1084, 768 long) under the upper cabinet's bottom: a pair from its top end (1500, down) in the middle of its
     thickness, centred on its length (684, 716: clear of the confirmats at 416, 984), its cam from the wall's side, the mates up into the bottom */
  const back = () => p.run(() => tt.fur('bath').current.parts.filter((q) => /^(Задняя стенка ниши над инсталляцией|Дно верхнего шкафа)$/.test(q.name))
    .map((q) => [q.name, q.holes.filter((h) => /^(dowel|screw|cam)$/.test(h.k)).map((h) => [h.k, ...h.at, h.ax + h.s, h.depth])]));
  assert.deepStrictEqual(back(), [['Задняя стенка ниши над инсталляцией', [['screw', 8, 1500, 684, 'y-1', 30], ['cam', 0, 1466, 684, 'x1', 13],
    ['dowel', 8, 1500, 716, 'y-1', 22]]], ['Дно верхнего шкафа', [['screw', 8, 1500, 684, 'y1', 13], ['dowel', 8, 1500, 716, 'y1', 13]]]]);
  assert.deepStrictEqual(p.run(() => tt.joints('bath')), []);
  // deeper (the niche 300, the cabinet 250: 232 in common): 116
  set('Dm', 300); set('Du', 250);
  assert.deepStrictEqual(got(), want(116));
  assert.deepStrictEqual(p.run(() => tt.joints('bath')), []);
  /* the shallowest cabinet (150: 132 deep, its bottom's confirmat in the middle of the end, 66 — where the cam would be): the pair moved to
     the nearest place 3 mm clear of it, the cam at 76, its dowel 44 */
  set('Dm', 200); set('Du', 150);
  assert.deepStrictEqual(got(), want(76));
  assert.deepStrictEqual(p.run(() => tt.joints('bath')), []);
  // no niche (the cabinet on the installation, layout 2; or the gap over it too low): none
  const none = [[['Бок верхнего шкафа', [], []], ['Бок верхнего шкафа', [], []]], [['Дно верхнего шкафа', []]]];
  bq('[data-for="LayU"][data-lay="2"]').click();
  assert.deepStrictEqual([pins(), back()], none);
  bq('[data-for="LayU"][data-lay="1"]').click(); set('Gap', 0);
  assert.deepStrictEqual([pins(), back()], none);
});

check('санузел: задние стенки — в бока и дно с крышкой в них по длинной стороне в 100 мм от концов не чаще 400, по короткой — в 50', () => {
  const p = runPage(PAGES.app, { parentWin: { appView: 'bath' } }); p.tick();
  p.document.querySelector('[data-panel="bath"] [data-for="LayT"][data-lay="2"]').click();
  // each back: its height, its confirmats into one side (the first end) from its bottom
  const r = p.run(() => tt.fur('bath').current.parts.filter((q) => /^Задняя стенка /.test(q.name)).map((q) => {
    const hs = q.holes.filter((h) => h.k === 'confirmat' && h.ax === q.holes[0].ax && h.s === q.holes[0].s);
    return [q.name.slice(14), q.y1 - q.y0, hs.map((h) => Math.round(h.at[1] - q.y0))]; }));
  // the section's (170 wide): their ends are their long sides — 1110 high: three, 1400: four 400 apart; the niche's (768 wide): its short sides
  assert.deepStrictEqual(r, [['нижнего корпуса секции у короба', 1110, [100, 555, 1010]], ['верхнего корпуса секции у короба', 1400, [100, 500, 900, 1300]],
    ['ниши над инсталляцией', 300, [50, 250]]]);
  // the section wider (the tall cabinet 600: the section 400, 368 inside): its bottom and top into the back on two, 100 from their ends
  const wc = p.document.querySelector('[data-panel="bath"] [data-p="Wc"]'); wc.value = '600'; wc.dispatch('input');
  assert.deepStrictEqual(p.run(() => tt.fur('bath').current.parts.filter((q) => /^(Дно|Крышка) .*секции у короба$/.test(q.name)).map((q) =>
    q.holes.filter((h) => h.k === 'confirmat' && h.ax === 'z').map((h) => Math.round(h.at[0] - q.x0)))), [[100, 268], [100, 268], [100, 268]]);
  assert.deepStrictEqual(p.run(() => tt.joints('bath')), []);
});

check('санузел: верхний шкаф — дно и крышка в рёбра на конфирматах по длинной кромке, в 100 мм от концов', () => {
  const p = runPage(PAGES.app, { parentWin: { appView: 'bath' } }); p.tick();
  const bq = (s) => p.document.querySelector('[data-panel="bath"]').querySelector(s);
  // each rib: its height, its holes from the bottom or the top (in its long edge: up or down) — what, from its start along the wall, how deep
  const r = () => p.run(() => tt.fur('bath').current.parts.filter((q) => q.name === 'Ребро жёсткости верхнего шкафа').map((q) =>
    [q.y1 - q.y0, q.holes.filter((h) => h.ax === 'y').map((h) => [h.k, Math.round(h.at[2] - q.z0), h.depth])]));
  // 768 long: two, no dowels left
  const two = [['confirmat', 100, 37], ['confirmat', 668, 37]];
  assert.deepStrictEqual(r(), [[60, two], [60, two]]);
  // the cabinet as low as it goes (200: the lowest ceiling the plan takes, 2070; the installation 1500): the ribs 56 high, the confirmats still fit, the joints meet
  const hi = bq('[data-p="Hi"]'); hi.value = '1500'; hi.dispatch('input'); const gap = bq('[data-p="Gap"]'); gap.value = '400'; gap.dispatch('input');
  slide(p, 'H', 2000); p.tick();
  assert.deepStrictEqual(r(), [[56, two], [56, two]]);
  assert.deepStrictEqual(p.run(() => tt.joints('bath')), []);
});

check('санузел: крепёж пенала — конфирматы в 50 мм от краёв, в рёбра — в 100 от концов, цоколь на конфирматах и на стяжке', () => {
  const p = runPage(PAGES.app, { parentWin: { appView: 'bath' } }); p.tick();
  // the lower carcass: 466…1234 between its sides, 282 deep (2 behind the fronts); the bottom at 90, the rib on it, the plinth under its front edge
  const holes = (n) => p.run((n) => tt.fur('bath').current.parts.find((q) => q.name === n).holes.map((h) => [h.k, h.d, h.depth, ...h.at, h.ax, h.s]), n);
  const c = (x, y, z, s) => ['confirmat', 5, 37, x, y, z, 'x', s];
  // the bottom: two confirmats in each end, 50 from its back and front edges; then its own into the rib (through it, Ø8, from below)
  // and the mates (Ø5 × 13, Ø8 × 13) of the plinth's pair from below
  assert.deepStrictEqual(holes('Дно нижнего корпуса пенала'), [c(466, 98, 50, 1), c(466, 98, 232, 1), c(1234, 98, 50, -1), c(1234, 98, 232, -1),
    ['confirmat', 8, 16, 566, 106, 8, 'y', -1], ['confirmat', 8, 16, 1134, 106, 8, 'y', -1], ['screw', 5, 13, 834, 90, 273, 'y', 1], ['dowel', 8, 13, 866, 90, 273, 'y', 1]]);
  // the rib on it (60 high, at the back): a confirmat in the middle of each end; the bottom's two in its lower edge, 100 from its ends (768 long)
  assert.deepStrictEqual(holes('Ребро жёсткости нижнего корпуса пенала').slice(0, 4), [c(466, 136, 8, 1), c(1234, 136, 8, -1),
    ['confirmat', 5, 37, 566, 106, 8, 'y', 1], ['confirmat', 5, 37, 1134, 106, 8, 'y', 1]]);
  // the plinth (80 high, on the feet 10): a confirmat in the middle of each end (shorter than 140); from its top a cam fitting and a dowel
  // 32 apart, centred, the cam (Ø15 × 13, 34 down) from behind it
  assert.deepStrictEqual(holes('Цоколь пенала'), [c(466, 50, 273, 1), c(1234, 50, 273, -1),
    ['screw', 8, 30, 834, 90, 273, 'y', -1], ['cam', 15, 13, 834, 56, 265, 'z', 1], ['dowel', 8, 22, 866, 90, 273, 'y', -1]]);
  // the fronts' plinth (on the feet 10, 80 high) on the sides' front ends across the 2 mm gap: two dowels in each, 32 apart, centred on its height — their mates
  // (Ø8 × 13, gap 2) in its back face
  assert.deepStrictEqual(holes('Цоколь пенала и короба (заподлицо с фасадами)'), [458, 1242].flatMap((x) => [34, 66].map((y) => ['dowel', 8, 13, x, y, 284, 'z', 1])));
  assert.deepStrictEqual(p.run(() => tt.fur('bath').current.parts.find((q) => q.name === 'Цоколь пенала и короба (заподлицо с фасадами)').holes.map((h) => h.gap)), [2, 2, 2, 2]);
  // the shelves from the wall, 10 short of the carcass's front edge (0…272): 50 in from both edges
  assert.deepStrictEqual(holes('Полка нижнего корпуса пенала').map((h) => h[5]), [50, 222, 50, 222]);
  // the plinth from 50 (the cam) to 120 (as the hall's): its slider stops there, a value kept from before comes within
  const pl = p.document.querySelector('[data-panel="bath"] [data-p="Pl"]');
  assert.deepStrictEqual(['min', 'max'].map((a) => pl.getAttribute(a)), ['50', '120']);
  pl.value = '20'; pl.dispatch('input'); assert.strictEqual(p.run(() => tt.fur('bath').P.Pl), 50);
  pl.value = '200'; pl.dispatch('input'); assert.strictEqual(p.run(() => tt.fur('bath').P.Pl), 120);
});

check('санузел: полки без задней стенки — от стены, у ребра — перед ним; с задней стенкой — от неё', () => {
  const p = runPage(PAGES.app, { parentWin: { appView: 'bath' } }); p.tick();
  const bq = (s) => p.document.querySelector('[data-panel="bath"]').querySelector(s);
  const set = (k, v) => { const s = bq(`[data-p="${k}"]`); s.value = String(v); s.dispatch('input'); };
  // each shelf of a carcass: where it starts from the wall (z for the tall cabinet and the section, x for the upper cabinet) and whether
  // a rib of that carcass is at its height
  const shelves = () => p.run(() => {
    const ps = tt.fur('bath').current.parts, x = (nm) => nm === 'верхнего шкафа';
    return [...new Set(ps.filter((q) => /^Полка /.test(q.name)).map((q) => q.name.slice(6)))].flatMap((nm) => {
      const ribs = ps.filter((q) => q.name === 'Ребро жёсткости ' + nm), back = ps.some((q) => q.name === 'Задняя стенка ' + nm);
      return ps.filter((q) => q.name === 'Полка ' + nm).map((q) => [nm, x(nm) ? q.x0 : q.z0, back, ribs.some((r) => q.y0 < r.y1 && r.y0 < q.y1)]);
    });
  });
  const ok = (r) => r.forEach(([nm, w, back, rib]) => assert.strictEqual(w, back || rib ? 16 : 0, nm));
  // layout 1: the tall cabinet and the upper cabinet on ribs, the shelves at the wall
  let r = shelves(); ok(r);
  assert.deepStrictEqual([...new Set(r.map((q) => q[1]))], [0]);
  /* the upper cabinet 240 high (a ceiling 2140, lower than the plan's slider; the installation 1500, the gap 400) with 4 shelves asked:
     two fit (a hinge's place, 56, between them) — 58 apart, at the ribs' height (60), in front of them; 200 high: one; higher again — the 4 asked */
  const nu = () => p.run(() => tt.fur('bath').P.Nu);
  set('Nu', 4); set('Hi', 1500); set('Gap', 400); slide(p, 'H', 2140); p.tick(); r = shelves().filter((q) => q[0] === 'верхнего шкафа'); ok(r);
  assert.deepStrictEqual(r.map((q) => q[1]), [16, 16]);
  slide(p, 'H', 2100); p.tick(); assert.strictEqual(nu(), 1); slide(p, 'H', 2600); p.tick(); assert.strictEqual(nu(), 4);
  slide(p, 'H', 2140); p.tick();
  // layout 2: the section's carcasses with their back panels, the shelves against them
  bq('[data-for="LayT"][data-lay="2"]').click(); r = shelves(); ok(r);
  assert.ok(r.some((q) => q[2]), 'the section has shelves');
  // the cabinet over the sink: its shelves at the wall too (its ribs at the bottom and the top)
  assert.deepStrictEqual(p.run(() => tt.parts(tt.item('wash', 'bath'), (q) => q.name === 'Полка шкафчика над раковиной').map((q) => q.z0)), [0, 0]);
  assert.deepStrictEqual(p.run(() => tt.joints('bath')), []);
});

check('санузел: без крепежа — ни одной детали; в варианте 1 пенал не ближе к коробу, чем планка облицовки (её держит она)', () => {
  const p = runPage(PAGES.app, { parentWin: { appView: 'bath' } }); p.tick();
  const bq = (s) => p.document.querySelector('[data-panel="bath"]').querySelector(s);
  // the boards with no holes of their own nor mates (the doors have their hinges' cups)
  const bare = () => p.run(() => [...new Set(tt.fur('bath').current.parts.filter((q) => !q.holes.length).map((q) => q.name))]);
  assert.deepStrictEqual(bare(), []);
  bq('[data-lay="2"][data-for="LayT"]').click(); assert.deepStrictEqual(bare(), []);
  bq('[data-lay="3"][data-for="LayT"]').click(); assert.deepStrictEqual(bare(), []);
  bq('[data-lay="1"][data-for="LayT"]').click(); const wc = bq('[data-p="Wc"]'); wc.value = '1400'; wc.dispatch('input');
  assert.deepStrictEqual([bare(), p.run(() => tt.fur('bath').current.parts.filter((q) => q.name.startsWith('Планка облицовки')).length)], [[], 2]);
});

check('санузел: опоры — по углам корпусов, в 24 мм от краёв боков (передние пенала — 32), шайбой вдоль плиты, втулка Ø10 × 16 над каждой, мимо отверстий и соседних опор', () => {
  const p = runPage(PAGES.app, { parentWin: { appView: 'bath' } }); p.tick();
  const bq = (s) => p.document.querySelector('[data-panel="bath"]').querySelector(s);
  const set = (k, v) => { const e = bq(`[data-p="${k}"]`); e.value = String(v); e.dispatch('input'); };
  // the feet [x, z, the puck's turn] and the inserts over them: in the end of the side standing on each, up from the feet's height
  const r = () => p.run(() => { const c = tt.fur('bath').current;
    return { feet: c.feet, ins: c.parts.flatMap((q) => q.holes.filter((h) => h.k === 'foot').map((h) => [q.name, h.d, h.depth, ...h.at, h.ax, h.s])) }; });
  /* the tall cabinet (450…1250, 282 deep): in the middle of its sides, 24 from their back edges, 32 from the front ones (by them the fronts'
     plinth's dowels and the plinth's confirmats), the pucks along the boards (turn 0:
     flats to the boards' faces, 16 across — as the boards: at the right wall too, no gap, none goes into it). The cladding's strip hangs on the
     tall cabinet: no feet */
  const side = (w) => `Бок ${w}`, lo = 'нижнего корпуса пенала';
  assert.deepStrictEqual(r(), { feet: [[458, 24, 0], [458, 250, 0], [1242, 24, 0], [1242, 250, 0]],
    ins: [[side(lo), 10, 16, 458, 10, 24, 'y', 1], [side(lo), 10, 16, 458, 10, 250, 'y', 1], [side(lo), 10, 16, 1242, 10, 24, 'y', 1], [side(lo), 10, 16, 1242, 10, 250, 'y', 1]] });
  // 5 off the wall: the same, 5 to the left
  set('Gw', 5); assert.deepStrictEqual(r().feet, [[453, 24, 0], [453, 250, 0], [1237, 24, 0], [1237, 250, 0]]);
  /* layout 2, the open section (250…445, 300 deep): the same, its left side at the riser box (the pucks under it, clear of the box); its right
     side by the tall cabinet's left one, their pucks flat to flat (16 apart) */
  bq('[data-lay="2"][data-for="LayT"]').click();
  assert.deepStrictEqual(r().feet, [[453, 24, 0], [453, 250, 0], [1237, 24, 0], [1237, 250, 0], [258, 24, 0], [258, 276, 0], [437, 24, 0], [437, 276, 0]]);
  assert.deepStrictEqual(r().ins.slice(4).map((h) => h[0]), Array(4).fill(side('нижнего корпуса секции у короба')));
  // a puck: 16 across the flats, 18.5 across the corners
  assert.deepStrictEqual(p.run(() => [2 * FOOT_FLAT, Math.round(FOOT_R * 20) / 10]), [16, 18.5]);
});

check('санузел: «Фурнитура» — по умолчанию крепёж в деталях, отверстия под ним скрыты; без неё — отверстия; остаётся после перезагрузки', () => {
  const storage = new Map();
  const open = () => { const p = runPage(PAGES.app, { storage, parentWin: { appView: 'bath' } }); p.tick(); p.run(() => showView('bath')); p.tick(100); return p; };
  let p = open();
  const box = () => p.document.querySelector('#b-tFits');
  // the cabinets' fitting meshes and holes (tt.fitSeen; the fronts on: those that go with them too), shown or not, each as many
  const seen = () => p.run(() => { const s = tt.fitSeen('bath'), u = (a, b) => [...new Set([...a, ...b])];
    return [s.n.fit > 0 && s.n.hole > 0, u(s.fit, s.offFit), u(s.hole, s.offHole), VS['bath'].fits !== false]; });
  assert.deepStrictEqual([box().checked, seen()], [true, [true, [true], [false], true]]);
  box().checked = false; box().dispatch('change'); p.tick();
  assert.deepStrictEqual(seen(), [true, [false], [true], false]);
  p = open(); assert.deepStrictEqual([box().checked, seen()], [false, [true, [false], [true], false]], 'after a reload');
  box().checked = true; box().dispatch('change'); p.tick();
  assert.deepStrictEqual(seen(), [true, [true], [false], true]);
});

check('санузел: без фасадов — шканты (через зазор 2 мм) и прочий крепёж корпусов остаются на месте (эксцентриков из корпуса в фасад нет)', () => {
  const p = runPage(PAGES.app, { parentWin: { appView: 'bath' } }); p.tick(); p.run(() => showView('bath')); p.tick(100);
  const q = (s) => p.document.querySelector('[data-panel="bath"]').querySelector(s);
  /* the cabinets' fitting meshes and holes (tt.fitSeen): with the 2 mm gap only glued dowels go from carcass boards into fronts (plinth and
     cladding strips), so nothing goes off with the fronts — every carcass fitting stays on, every hole hidden; with «Фурнитура» off — holes */
  const seen = () => p.run(() => { const s = tt.fitSeen('bath'); return [s.off, s.cams, s.n.offHole, s.offFit, s.offHole, s.fit, s.hole]; });
  const base = ['', 0, 0, [], []];
  assert.deepStrictEqual(seen(), [...base, [true], [false]]);
  q('[data-door="hidden"]').click(); p.tick();
  assert.deepStrictEqual(seen(), [...base, [true], [false]]);
  q('[data-door="closed"]').click(); p.tick();
  assert.deepStrictEqual(seen(), [...base, [true], [false]]);
  // «Фурнитура» off: every hole, the fronts on or off
  const box = q('#b-tFits'); box.checked = false; box.dispatch('change'); p.tick();
  assert.deepStrictEqual(seen(), [...base, [false], [true]]);
  q('[data-door="hidden"]').click(); p.tick();
  assert.deepStrictEqual(seen(), [...base, [false], [true]]);
});

check('санузел: створки — петли (от 900 мм — три, выше 1600 — четыре), чашки Ø35 × 13 во внутренней стороне, в 22,5 от края, крайние в 100 от верха и низа; ' +
  'шурупы чашки Ø3 × 3 — в 28 от края, ±24', () => {
  const p = runPage(PAGES.app, { parentWin: { appView: 'bath' } }); p.tick();
  const bq = (s) => p.document.querySelector('[data-panel="bath"]').querySelector(s);
  /* each door: its holes — what, the way in, mm off its hinge-side edge, off its bottom and its top, whether on its inner face. The tall
     cabinet's and the section's doors face the room (hinge L/R: the edge at x0/x1, the inner face at z0); the upper cabinet's face it
     across the left wall (pivot: the edge at its side, the inner face toward the wall, at x0) */
  const cups = () => p.run(() => tt.fur('bath').current.parts.filter((q) => q.hinge || q.pivot).map((q) => {
    const [i, e] = q.pivot ? [2, q.pivot.s > 0 ? q.z0 : q.z1] : [0, q.hinge === 'L' ? q.x0 : q.x1], [j, f] = q.pivot ? [0, q.x0] : [2, q.z0];
    return [q.name, q.holes.map((h) => [h.k, h.d, h.depth, h.ax, h.s, Math.abs(h.at[i] - e), h.at[1] - q.y0, q.y1 - h.at[1], h.at[j] === f])];
  }));
  // the cups at these heights off the door's bottom (H high), each with its two screws 24 below and above it
  const at = (ax, H, ys) => ys.flatMap((y) => [['cup', 35, 13, ax, 1, 22.5, y, H - y, true],
    ...[-24, 24].map((u) => ['cupScrew', 3, 3, ax, 1, 28, y + u, H - y - u, true])]);
  /* the tall cabinet's (1108 and 1398 high: on the plinth up to the installation's top, from there to the ceiling), the upper cabinet's (1099):
     all from 900 — three, the middle one between the outer ones (554, 550); on the tall cabinet's upper one that is on its middle shelf
     (1892…1908: 690…706 off its bottom) — off it, 734 */
  const tall = [...Array(2).fill(['Фасад пенала', at('z', 1108, [100, 554, 1008])]), ...Array(2).fill(['Фасад пенала', at('z', 1398, [100, 734, 1298])])];
  assert.deepStrictEqual(cups(), [...tall, ...Array(2).fill(['Фасад верхнего шкафа', at('x', 1099, [100, 550, 999])])]);
  // the upper cabinet on the installation, its doors inset (1364 high); the section's door in layout 3 (1398, its shelves as the tall cabinet's)
  bq('[data-lay="2"][data-for="LayU"]').click(); bq('[data-lay="3"][data-for="LayT"]').click();
  assert.deepStrictEqual(cups(), [['Фасад секции у короба', at('z', 1398, [100, 734, 1298])], ...tall, ...Array(2).fill(['Фасад верхнего шкафа', at('x', 1364, [100, 682, 1264])])]);
  // thicker fronts: the same, on their inner faces
  bq('[data-thick="18"][data-for="TF"]').click();
  assert.deepStrictEqual(cups().map(([, h]) => h.every((o) => o[5] === (o[0] === 'cup' ? 22.5 : 28) && o[8])), Array(7).fill(true));
});

check('санузел: тип петли — по месту чашки: накладные, у верхнего шкафа на инсталляции (вкладные двери) — вкладные', () => {
  const p = runPage(PAGES.app, { parentWin: { appView: 'bath' } }); p.tick();
  const hinges = () => p.run(() => Object.fromEntries(Object.entries(fittingCount(tt.fur('bath').current.fits)).filter(([k]) => /^Петля/.test(k))));
  assert.deepStrictEqual(hinges(), { 'Петля накладная': 18 });
  p.document.querySelector('[data-panel="bath"]').querySelector('[data-for="LayU"][data-lay="2"]').click(); p.tick();
  assert.deepStrictEqual(hinges(), { 'Петля накладная': 12, 'Петля вкладная': 6 });
});

check('санузел: соединения сходятся (tt.joints), крепёж формой в своих отверстиях (tt.shapes) — при любых компоновках, размерах и толщине фасадов', () => {
  const p = runPage(PAGES.app, { parentWin: { appView: 'bath' } }); p.tick();
  const bq = (s) => p.document.querySelector('[data-panel="bath"]').querySelector(s), set = (k, v) => { const e = bq(`[data-p="${k}"]`); e.value = String(v); e.dispatch('input'); };
  const faults = () => p.run(() => [...tt.joints('bath'), ...tt.shapes('bath')]);
  assert.deepStrictEqual(faults(), [], 'as it starts');
  // each layout of both cabinets, the sliders at their ends (and between), the fronts 18; back to the defaults after each layout
  const tries = [['Pl', 50], ['Pl', 55], ['Pl', 120], ['Gap', 60], ['Gap', 400], ['Du', 150], ['Du', 450], ['Dm', 100], ['Dm', 400], ['Dt', 200], ['Dt', 600],
    ['Wc', 400], ['Wc', 1400], ['Nb', 4], ['Nh', 4], ['Nu', 4], ['Hi', 800], ['Hi', 1500], ['Di', 100], ['Di', 400], ['Gw', 10], ['Gc', 10]];
  [[1, 1], [1, 2], [1, 3], [2, 1], [2, 2], [2, 3]].forEach(([u, t]) => {
    bq(`[data-for="LayU"][data-lay="${u}"]`).click(); bq(`[data-for="LayT"][data-lay="${t}"]`).click();
    assert.deepStrictEqual(faults(), [], `layouts ${u}, ${t}`);
    tries.forEach(([k, v]) => { set(k, v); assert.deepStrictEqual(faults(), [], `layouts ${u}, ${t}: ${k} ${v}`); });
    bq('[data-thick="18"][data-for="TF"]').click(); assert.deepStrictEqual(faults(), [], `layouts ${u}, ${t}: fronts 18`);
    bq('#b-resetDef').click();
  });
  /* a bolt's head on a board (the strip's bolt moved onto the bottom) — found too; and the bolt 2.5 mm off the head (Ø10) of the bottom's
     confirmat (98, 234) */
  bq('[data-for="LayT"][data-lay="1"]').click();
  assert.deepStrictEqual(p.run(() => { const ps = tt.fur('bath').current.parts, at = (q) => q.holes.find((h) => h.k === 'connector').at;
    [ps.find((q) => q.name === 'Бок нижнего корпуса пенала' && q.holes.some((h) => h.k === 'connector')), ps.find((q) => q.name === 'Планка облицовки короба, нижняя')]
      .forEach((q) => { at(q)[1] = 100; });
    return tt.joints('bath').map((s) => s.split(' — ')[0]); }), ['шляпка ложится на «Дно нижнего корпуса пенала»', 'пересекаются или ближе 3 мм']);
  bq('#b-resetDef').click();
  /* and it finds what is wrong: a side without the mates of a shelf's confirmats, a side with no holes (the strip's bolts alone then, its
     door's cups without plates), a hole off whole mm */
  assert.deepStrictEqual(p.run(() => { const ps = tt.fur('bath').current.parts, one = (n) => ps.find((q) => q.name === n);
    one('Бок нижнего корпуса пенала').holes = one('Бок нижнего корпуса пенала').holes.filter((h) => !(h.k === 'confirmat' && h.at[1] > 300 && h.at[1] < 600));
    one('Бок верхнего корпуса пенала').holes = [];
    const h = one('Дно верхнего шкафа').holes[0]; h.at = [h.at[0], h.at[1] + 0.5, h.at[2]];
    return [...new Set(tt.joints('bath').map((s) => s.split(' — ')[0]))].sort(); }),
  ['монтажных планок у чашки: 0', 'не в целых мм', 'ответное без отверстия в торце', 'ответных 0', 'сквозь вторую доску: 0']);
}, { alone: true });

check('санузел: пенал, вариант 1 — облицовка от короба инсталляции до дверцы пенала, до пола, за ней планка на пенале на межсекционных стяжках', () => {
  const p = runPage(PAGES.app, { parentWin: { appView: 'bath' } }); p.tick();
  const set = (k, v) => { const e = p.document.querySelector(`[data-panel="bath"] [data-p="${k}"]`); e.value = String(v); e.dispatch('input'); };
  const r = () => p.run(() => { const ps = tt.fur('bath').current.parts, box = (re) => ps.filter((q) => re.test(q.name)).map((q) => [q.mat, q.x0, q.x1, q.y0, q.y1, q.z0, q.z1, q.u]);
    return { side: box(/^Планка облицовки/), clad: box(/^Облицовка короба/), plinth: box(/^Цоколь пенала и короба/) }; });
  /* the cladding from where it starts in 2 and 3 (100 left of the riser box: 50 behind the installation box) up to the tall cabinet's door,
     2 mm off it and 2 mm in front of the carcass, the lower one down to the feet's height; the strip behind it, against the tall cabinet's left side (450),
     100 deep with it (200…282: up to the carcass's front edge), two pieces split at the installation's top; both with the cladding;
     the fronts' plinth only under the tall cabinet */
  assert.deepStrictEqual(r(), {
    side: [['carcass', 434, 450, 10, 1200, 200, 282, 'clad'], ['carcass', 434, 450, 1200, 2600, 200, 282, 'clad']],
    clad: [['front', 150, 449, 10, 1200, 284, 300, 'clad'], ['front', 150, 449, 1202, 2600, 284, 300, 'clad']],
    plinth: [['front', 451, 1249, 10, 90, 284, 300, 'tallB']] });
  // each strip into its cladding on three plain dowels across the 2 mm gap (no cam): middle and 100 from ends, mates in cladding's back face (284)
  assert.deepStrictEqual(p.run(() => tt.fur('bath').current.parts.filter((q) => /^Облицовка короба/.test(q.name))
    .map((q) => q.holes.map((h) => [h.k, h.at[1], h.at[2], h.s, h.gap]))),
  [[605, 110, 1100].map((y) => ['dowel', y, 284, 1, 2]), [1900, 1300, 2500].map((y) => ['dowel', y, 284, 1, 2])]);
  /* each piece on the tall cabinet's side of its level: three connector bolts (Ø5, through both), 100 from its bottom and top and one
     between, 60 in from the side's front edge (282 − 60 = 222). Inside the carcass
     their heads (Ø10) keep 3 mm off the boards against the side: the lowest one up off the bottom (to 106) — 114; the middle upper one
     would sit on the middle shelf (1892…1908) — off it and off the hinges' places on the side (50 high about the hinges, 70 deep from
     the door's inner face: 1100, 1302, 1936, 2500) — 1133, 1269, 1884, 2533 */
  const bolts = () => p.run(() => tt.fur('bath').current.parts.filter((q) => q.holes.some((h) => h.k === 'connector' && h.ax === 'x'))
    .map((q) => [q.name, q.holes.filter((h) => h.k === 'connector' && h.ax === 'x').map((h) => [h.d, h.depth, ...h.at, h.ax, h.s])]));
  const b = (ys, s) => ys.map((y) => [5, 16, 450, y, 222, 'x', s]);
  assert.deepStrictEqual(bolts(), [['Бок нижнего корпуса пенала', b([114, 605, 1133], 1)], ['Бок верхнего корпуса пенала', b([1269, 1884, 2533], 1)],
    ['Планка облицовки короба, нижняя', b([114, 605, 1133], -1)], ['Планка облицовки короба, верхняя', b([1269, 1884, 2533], -1)]]);
  // other shelves, other places: 2 above (1661, 2123) — the middle hinge at 1901 now (off no shelf): the bolt under its place, 1868
  set('Nh', 2);
  assert.deepStrictEqual(bolts().slice(0, 2).map(([, h]) => h.map((o) => o[3])), [[114, 605, 1133], [1269, 1868, 2533]]);
  assert.deepStrictEqual(p.run(() => FITTINGS.connector.name), 'Стяжка межсекционная');
  // or from the shallowest of the installation box, the upper cabinet, the niche, when it is shallower
  set('Di', 120); assert.deepStrictEqual(r().clad.map((q) => q[1]), [120, 120]);
  // a wider tall cabinet (960: from 290): the strip 274…290, the cladding over it up to the door
  set('Wc', 960); assert.deepStrictEqual([r().side.map((q) => q.slice(1, 3)), r().clad.map((q) => q.slice(1, 3))], [[[274, 290], [274, 290]], [[120, 289], [120, 289]]]);
  /* the widest it goes (984): up to the strip at the riser box (250…266) — the tall cabinet not nearer, the strip holds the cladding (its
     dowels in it) */
  set('Wc', 1000);
  assert.deepStrictEqual([r().side.map((q) => q.slice(1, 3)), r().clad.map((q) => q.slice(1, 3)),
    p.run(() => tt.fur('bath').current.parts.filter((q) => /^Облицовка/.test(q.name)).map((q) => q.holes.length > 0))],
  [[[250, 266], [250, 266]], [[120, 265], [120, 265]], [true, true]]);
});

check('санузел: ЛДСП-детали шкафов и шкафчика над раковиной в кромке 0,8 по торцам, не закрытым другой ЛДСП-деталью, боковины корпусов — по всем — ' +
  'в размер детали; «Рентген» просвечивает и её', () => {
  const p = runPage(PAGES.app, { parentWin: { appView: 'bath' } }); p.tick();
  assert.deepStrictEqual(p.run(() => tt.bands(tt.fur('bath').model)), []);
  assert.ok(p.run(() => tt.meshes(tt.item('wash', 'bath'), (q) => q.mat === 'carcass' || q.mat === 'front').length) > 0, 'the sink cabinet\'s boards among them');
  /* the edges banded (furniture/parts.js: bandEdges): all but those hidden all over by other LDSP boards — the walls, the floor, the installation's
     box hide none. The tall cabinet's lower side: underneath, in front and behind, on top too (bandAdd: under the upper one's side); the niche's side over the installation: all four (the upper
     cabinet's side on it 18 shallower); its back: underneath (on the box), on top too (bandAdd: under the upper cabinet's bottom);
     the upper cabinet's door: all four; the sink cabinet's side: all four;
     the fronts' plinth: all four (bandSet), its left end by the section's side too (layout 2) */
  const band = (n, g) => p.run((n, g) => tt.parts(g ? tt.item(g, 'bath') : tt.fur('bath').model, (q) => q.name === n)[0].band, n, g);
  assert.deepStrictEqual([band('Бок нижнего корпуса пенала'), band('Бок ниши над инсталляцией'), band('Задняя стенка ниши над инсталляцией'),
    band('Фасад верхнего шкафа'), band('Бок шкафчика над раковиной', 'wash'), band('Цоколь пенала и короба (заподлицо с фасадами)')],
    [['y0', 'y1', 'z0', 'z1'], ['x0', 'x1', 'y0', 'y1'], ['y0', 'y1'], ['y0', 'y1', 'z0', 'z1'], ['y0', 'y1', 'z0', 'z1'], ['x0', 'x1', 'y0', 'y1']]);
  /* the sides at the joint of two carcasses banded there too (bandAdd), all four ends: the tall cabinet's upper ones underneath, the upper
     cabinet's over the niche, the section's at the riser box (layouts 2, 3) on top and underneath */
  const sides = () => p.run(() => tt.fur('bath').current.parts.filter((q) => /^Бок (верхнего|нижнего)/.test(q.name)).map((q) => q.name + ': ' + q.band.join(' ')));
  const all = () => sides().filter((s) => !s.endsWith('y0 y1 z0 z1') && !s.endsWith('x0 x1 y0 y1'));
  assert.deepStrictEqual([sides().length, all()], [6, []]);
  p.document.querySelector('[data-panel="bath"] [data-for="LayT"][data-lay="2"]').click(); p.tick();
  assert.deepStrictEqual(band('Цоколь пенала и короба (заподлицо с фасадами)'), ['x0', 'x1', 'y0', 'y1']);
  assert.deepStrictEqual([sides().length, all()], [10, []]);
  // the section's backs at the joint too (bandAdd): the lower one's top, the upper one's bottom; their other ends by the rule
  const backs = () => ['нижнего', 'верхнего'].map((k) => band(`Задняя стенка ${k} корпуса секции у короба`));
  assert.deepStrictEqual(backs(), [['y0', 'y1'], ['y0', 'y1']]);
  p.document.querySelector('[data-panel="bath"] [data-for="LayT"][data-lay="3"]').click(); p.tick();
  assert.deepStrictEqual([sides().length, all()], [10, []]);
  assert.deepStrictEqual(backs(), [['y0', 'y1'], ['y0', 'y1']]);
  p.document.querySelector('[data-panel="bath"] [data-for="LayT"][data-lay="1"]').click(); p.tick();
  // the cabinets' own boards' strips (not the sink cabinet's: «Рентген» leaves the room's items as they are)
  const see = () => p.run(() => (f => tt.meshes(f.model, (q, o) => q.mat === 'carcass' && !tt.find(f.extra, (x) => x === o))
    .map((o) => o.children.find((c) => c.userData.band === true)).filter(Boolean).every((b) => b.material[0].transparent === true))(tt.fur('bath')));
  assert.strictEqual(see(), false);
  p.document.querySelector('#b-xray').click(); p.tick();
  assert.strictEqual(see(), true);
});

check('санузел: фасады отстоят от корпусов на 2 мм (вкладные — заподлицо) и выровнены по стыкам корпусов (90, 1200, H)', () => {
  const p = runPage(PAGES.app, { parentWin: { appView: 'bath' } }); p.tick();
  const bq = (s) => p.document.querySelector('[data-panel="bath"]').querySelector(s);
  const ext = (re, ax) => p.run((re, ax) => [...new Set(tt.fur('bath').current.parts.filter((q) => new RegExp(re).test(q.name))
    .map((q) => `${q[ax + '0']}..${q[ax + '1']}`))], re, ax);
  // default (LayU=1, LayT=1, Dt=300, Du=200, TF=16): carcasses 2 mm behind overlay fronts, total depth unchanged
  assert.deepStrictEqual([ext('^Бок .* пенала$', 'z'), ext('^Фасад пенала$', 'z'), ext('^Цоколь пенала и короба', 'z'),
    ext('^Планка облицовки', 'z'), ext('^Облицовка короба', 'z')],
  [['0..282'], ['284..300'], ['284..300'], ['200..282'], ['284..300']]);
  // vertical alignment: plinth flush with carcass bottom (90), lower fronts flush with 1200, upper fronts flush with H (2600), 2 mm gaps between tiers
  assert.deepStrictEqual([ext('^Цоколь пенала и короба', 'y'), ext('^Фасад пенала$', 'y'), ext('^Облицовка короба', 'y')],
    [['10..90'], ['92..1200', '1202..2600'], ['10..1200', '1202..2600']]);
  assert.deepStrictEqual([ext('^Бок верхнего шкафа$', 'x'), ext('^Полка верхнего шкафа$', 'x'), ext('^Фасад верхнего шкафа$', 'x'), ext('^Фасад верхнего шкафа$', 'y')],
    [['0..182'], ['0..172'], ['184..200'], ['1501..2600']]);
  // LayU=2 (inset doors): upper cabinet carcass goes the whole 200 mm, doors inset 184..200, shelves 10 behind doors (174)
  bq('[data-for="LayU"][data-lay="2"]').click();
  assert.deepStrictEqual([ext('^Бок верхнего шкафа$', 'x'), ext('^Полка верхнего шкафа$', 'x'), ext('^Фасад верхнего шкафа$', 'x')],
    [['0..200'], ['0..174'], ['184..200']]);
  // LayT=3 (section upper carcass behind door): right side 282, left side 300 (door inset by it), door 284..300 and 1202..2600
  bq('[data-for="LayT"][data-lay="3"]').click();
  assert.deepStrictEqual([ext('^Бок верхнего корпуса секции', 'z'), ext('^Дно верхнего корпуса секции', 'z'),
    ext('^Фасад секции у короба$', 'z'), ext('^Фасад секции у короба$', 'y')],
  [['0..300', '0..282'], ['16..282'], ['284..300'], ['1202..2600']]);
  // TF=18: fronts 282..300 and 182..200, carcasses 2 mm behind (280 and 180 in LayU=1)
  bq('[data-for="LayU"][data-lay="1"]').click(); bq('[data-for="LayT"][data-lay="1"]').click();
  bq('[data-thick="18"][data-for="TF"]').click();
  assert.deepStrictEqual([ext('^Бок .* пенала$', 'z'), ext('^Фасад пенала$', 'z'), ext('^Бок верхнего шкафа$', 'x'), ext('^Фасад верхнего шкафа$', 'x')],
    [['0..280'], ['282..300'], ['0..180'], ['182..200']]);
});
