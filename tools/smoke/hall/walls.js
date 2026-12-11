// стены прихожей и входная дверь (src/js/walls.js, src/js/rooms/hall.js)
const { round, matches, runPage, PAGES, check, vec, hallWalls, assert } = require('../harness');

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
  assert.strictEqual(hq('#h-cab').textContent, 'Дуб Каселла натуральный H1385 ST40 · 33 детали · 159 ед. фурнитуры · ЛДСП 16: 6.83 м²');
  assert.ok(hq('#h-tot').innerHTML.includes('ЛДСП 16 · Дуб Каселла натуральный H1385 ST40: 6.83 м²'), 'the same area as under the cut list');
  /* the fittings, each unit once (a dowel+cam pair: a dowel and a cam fitting; a connector: through two boards; a hinge: its cup and
     its plate, by its type — the door on the partition half-overlay) */
  assert.deepStrictEqual(p.run(() => fittingCount(tt.fur('hall').current.fits)), { 'Шкант': 81, 'Эксцентриковая стяжка': 37, 'Конфирмат': 27,
    'Подпятник с гвоздиком': 6, 'Петля накладная': 4, 'Петля полунакладная': 2, 'Стяжка межсекционная': 2 });
  // the feet under the cut list: glides (FITTINGS.glide), as many as there are
  assert.ok(hq('#h-tot').innerHTML.includes('<span>Подпятники с гвоздиком Ø15×5: 6 шт</span>'));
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
