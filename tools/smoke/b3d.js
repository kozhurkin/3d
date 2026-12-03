// Выгрузка в Базис (.b3d) (src/js/b3d.js; запись — viewer/src/bz.js, сборка изделия — viewer/src/maker.js, общие с просмотрщиком)
const zlib = require('zlib');
const { runPage, PAGES, check, matches, path, root, vm, assert } = require('./harness');

const viewer = (f) => import(path.join(root, 'viewer', 'src', f));
// page code that returns a Promise: its value as it is (p.run gives back only what JSON carries)
const later = (p, fn, ...args) => vm.runInContext(`(${fn})(...${JSON.stringify(args)})`, p.ctx);

// a small article: a frame, a block with a side (one edge banded) and a dowel with its hole
const SAMPLE = (A) => {
  const e = { mat: 'Кромка 0,8', sign: '0,8', thick: 1, width: 19 };
  return [A.frame(600, 700, 200), A.block('Корпус', [
    A.panel({ name: 'Бок', x: 16, y: 0, z: 0, q: bzMaker.Q_SIDE, w: 200, h: 700, thick: 16, mat: 'ДСП 16', edges: [[1, e]] }),
    A.hardware('Шкант 8×30', [8, 350, 100], [], [[[0, 0, 0], [1, 0, 0], 4, 30, 2]])])];
};

check('b3d: в приложении — те же модули, что у просмотрщика (bz.js, maker.js), со всем, что они экспортируют', async () => {
  const p = runPage(PAGES.app);
  for (const [f, name] of [['bz.js', 'bzFile'], ['maker.js', 'bzMaker']]) {
    const m = await viewer(f);
    assert.deepStrictEqual(p.run((n) => Object.keys(eval(n)).sort(), name), Object.keys(m).sort(), f);
  }
  assert.strictEqual((PAGES.app.match(/function encTree\(/g) || []).length, 1, 'bz.js в странице один раз');
});

check('b3d: дерево → байты → тот же файл у bz.read и у разбора просмотрщика (parseBazis)', async () => {
  const p = runPage(PAGES.app), saved = 46000.5;
  p.ctx.nodeDeflate = (b) => zlib.deflateSync(b);
  const make = `(${SAMPLE})`, tree = p.run((m, saved) => {
    const t = b3dTree('Проба', eval(m), { rand: bzMaker.seeded(7), saved });
    return { header: bzFile.dump(t.header), doc: bzFile.dump(t.doc) };
  }, make, saved);
  const bytes = new Uint8Array(await later(p, (m, saved) => b3dFile('Проба', eval(m), { rand: bzMaker.seeded(7), saved, deflate: nodeDeflate }), make, saved));
  const bz = await viewer('bz.js'), inflate = (b) => new Uint8Array(zlib.inflateSync(b)), F = await bz.read(bytes, inflate);
  assert.deepStrictEqual(bz.dump(F.header), tree.header, 'заголовок');
  assert.deepStrictEqual(bz.dump(F.doc), tree.doc, 'документ');
  ['VersionMajor', 'VersionMinor', 'Estimate', 'FurnList', 'Model', 'ModelParams', 'Camera', 'Undo', 'HardwareKey', 'AppVersion', 'DateTimeLastSaved']
    .forEach((k, j) => assert.strictEqual(F.doc.v[j].k, k, 'поля документа по порядку, как у Базиса'));
  assert.strictEqual(bz.val(F.doc, 'AppVersion'), '2023.10.30.38061');
  assert.strictEqual(bz.val(F.doc, 'DateTimeLastSaved'), saved);
  const th = bz.val(F.header, 'Thumbnail');
  assert.deepStrictEqual([...th.subarray(1, 4)], [...Buffer.from('PNG')], 'миниатюра — PNG');

  const { parseBazis, describe } = await viewer('parser.js'), file = await parseBazis(bytes, inflate), objs = describe(file);
  assert.strictEqual(file.name, 'Проба');
  assert.deepStrictEqual(objs.map((o) => o.type), [1001, 1005]);
  assert.deepStrictEqual(objs[0].box, [600, 700, 200]);
  const [side, dowel] = objs[1].children;
  assert.deepStrictEqual([side.type, side.name, side.mat, side.thick, side.segs.length], [4002, 'Бок', 'ДСП 16', 16, 4]);
  assert.deepStrictEqual(side.butts, [{ elem: 1, sign: '0,8', mat: 'Кромка 0,8', thick: 1, width: 19 }]);
  assert.deepStrictEqual([dowel.type, dowel.name, dowel.holes.length, dowel.holes[0].r, dowel.holes[0].depth], [3001, 'Шкант 8×30', 1, 4, 30]);
});

/* ---------- шкафы комнаты → изделие (кнопка «В Базис (.b3d)») ---------- */
// точка v, повёрнутая кватернионом q = [x, y, z, w]
const turn = ([x, y, z, w], v) => {
  const c = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], u = [x, y, z];
  const t = c(u, v).map((a) => 2 * a), ut = c(u, t);
  return v.map((a, k) => a + w * t[k] + ut[k]);
};
const r3 = (v) => Math.round(v * 1000) / 1000 + 0;
// панель файла в осях изделия: её точка local (контур x, y; толщина z) — по Trans; угол коробки — по углам контура и толщине
const place = (n, local) => turn([n.trans.qx, n.trans.qy, n.trans.qz, n.trans.qw], local).map((a, k) => r3(a + [n.trans.x, n.trans.y, n.trans.z][k]));
const panelBox = (n) => {
  const xs = n.segs.flatMap((s) => [s.a[0], s.b[0]]), ys = n.segs.flatMap((s) => [s.a[1], s.b[1]]);
  const pts = [Math.min(...xs), Math.max(...xs)].flatMap((x) => [Math.min(...ys), Math.max(...ys)].flatMap((y) => [0, n.thick].map((z) => place(n, [x, y, z]))));
  return [0, 1, 2].flatMap((k) => [Math.min(...pts.map((p) => p[k])), Math.max(...pts.map((p) => p[k]))]);
};
// торец коробки box ([x0, x1, y0, y1, z0, z1]), на котором лежит отрезок контура: обе его точки на одной её грани
const segEdge = (n, s, box) => {
  const a = place(n, [...s.a, n.thick / 2]), b = place(n, [...s.b, n.thick / 2]), K = 'xyz';
  return [0, 1, 2].flatMap((k) => [0, 1].filter((j) => a[k] === box[2 * k + j] && b[k] === box[2 * k + j]).map((j) => K[k] + j))[0];
};

// объекты вида type в блоках корпусов (objs[1…]), и в блоках дверей внутри них, по порядку → [{n, block: блок корпуса, door: блок двери}]
const leaves = (objs, type) => objs.slice(1).flatMap((block) => block.children.flatMap((n) => n.type === type ? [{ n, block }]
  : n.type === 1005 ? n.children.filter((c) => c.type === type).map((c) => ({ n: c, block, door: n })) : []));

const ROOMS = {
  bath: { name: 'Санузел', mats: { carcass: 'ЛДСП EGGER U963 ST9 Диамант серый 16 мм', front: 'ЛДСП EGGER H1386 ST40 16 мм' },
    bands: { carcass: 'Кромка ПВХ 0,8 U963 ST9', front: 'Кромка ПВХ 0,8 H1386 ST40' } },
  hall: { name: 'Прихожая', mats: { carcass: 'ЛДСП EGGER H1386 ST40 16 мм', front: 'ЛДСП EGGER H1386 ST40 16 мм' },
    bands: { carcass: 'Кромка ПВХ 0,8 H1386 ST40', front: 'Кромка ПВХ 0,8 H1386 ST40' } },
};
Object.entries(ROOMS).forEach(([id, R]) => check(`b3d: ${id} — кнопка «В Базис (.b3d)»: панель на деталь, по корпусам, габарит, материал и кромка как у детали`, async () => {
  const p = runPage(PAGES.app, { hash: '#' + id }); p.tick();
  const saved = [];
  p.ctx.saveFile = (u8, name) => saved.push([new Uint8Array(u8), name]);
  const px = id === 'bath' ? 'b' : 'h', btn = p.document.getElementById(px + '-b3d'), msg = p.document.getElementById(px + '-dlMsg');
  const dl = p.document.getElementById(px + '-dl');   // (собирается — у «Скачать»: aria-busy)
  dl.click(); btn.click();
  assert.strictEqual(msg.textContent, 'Готовлю файл…');
  dl.click(); btn.click();   // (ещё раз, пока собирается: второго файла нет)
  for (let k = 0; k < 200 && dl.getAttribute('aria-busy') === 'true'; k++) await new Promise((ok) => setImmediate(ok));
  assert.strictEqual(saved.length, 1, 'один файл');
  assert.strictEqual(saved[0][1], R.name + '.b3d');
  assert.strictEqual(msg.textContent, `Сохранено: ${R.name}.b3d`);

  const { parts, units } = p.run((id) => { const d = VIEWS[id].b3d(); return { parts: d.parts, units: d.units }; }, id);
  const { parseBazis, describe } = await viewer('parser.js'), file = await parseBazis(saved[0][0], (b) => new Uint8Array(zlib.inflateSync(b)));
  const objs = describe(file), lo = [0, 1, 2].map((k) => Math.min(...parts.map((q) => q['xyz'[k] + '0'])));
  assert.strictEqual(file.name, R.name);
  assert.strictEqual(objs[0].type, 1001, 'сначала габаритная рамка');
  assert.deepStrictEqual(objs[0].box, [0, 1, 2].map((k) => Math.max(...parts.map((q) => q['xyz'[k] + '1'])) - lo[k]), 'рамка — по габариту деталей');
  const used = units.filter(([u]) => parts.some((q) => q.u === u));
  assert.deepStrictEqual(objs.slice(1).map((o) => [o.type, o.name]), used.map(([, n]) => [1005, n]), 'блок на корпус, с его именем из «Раскладки»');
  const want = used.flatMap(([u]) => parts.filter((q) => q.u === u)), got = leaves(objs, 4002).map(({ n }) => n);
  // TexDir панелей по порядку (в разборе просмотрщика его нет): 1 — рисунок вдоль ширины контура, 2 — вдоль высоты
  const bz = await viewer('bz.js'), F = await bz.read(saved[0][0], (b) => new Uint8Array(zlib.inflateSync(b))), tex = [];
  const walk = (o) => { if (bz.val(o, 'Type') === 4002) tex.push(bz.val(o, 'TexDir')); const c = bz.kid(o, 'Objs'); if (c) c.v.forEach(walk); };
  bz.kid(F.doc, 'Model').v.forEach(walk);
  assert.strictEqual(got.length, parts.length, 'панелей столько же, сколько деталей');
  got.forEach((n, j) => {
    const q = want[j], box = [0, 1, 2].flatMap((k) => [q['xyz'[k] + '0'] - lo[k], q['xyz'[k] + '1'] - lo[k]]), s = [0, 2, 4].map((k) => box[k + 1] - box[k]);
    assert.deepStrictEqual([n.type, n.name], [4002, q.name]);
    assert.deepStrictEqual(panelBox(n), box, `габарит панели — деталь после сдвига: ${q.name}`);
    assert.strictEqual(n.thick, Math.min(...s), q.name);
    assert.strictEqual(n.mat, R.mats[q.mat], `материал: ${q.name}`);
    // рисунок — как в приложении: у фасада (не цоколя) вверх, у остальных вдоль длинной стороны; ширина контура — вдоль отрезка 0
    const grain = q.mat === 'front' && !/Цоколь/.test(q.name) ? 1 : s.indexOf(Math.max(...s));
    const a = place(n, [...n.segs[0].a, 0]), b = place(n, [...n.segs[0].b, 0]), wAx = [0, 1, 2].find((k) => a[k] !== b[k]);
    assert.strictEqual(tex[j], grain === wAx ? 1 : 2, `направление рисунка: ${q.name}`);
    assert.deepStrictEqual(n.butts.map((b) => segEdge(n, n.segs[b.elem], box)).sort(), [...q.band].sort(), `кромка на тех же торцах: ${q.name}`);
    n.butts.forEach((b) => assert.deepStrictEqual([b.mat, b.sign, b.thick, b.width], [R.bands[q.mat], '0,8х19', 1, 19], q.name));   // Thick 1.0 у 0,8, как у Базиса
  });
}));

/* ---------- крепёж: экземпляр FITTINGS → фурнитура 3001 с отверстиями ---------- */
Object.keys(ROOMS).forEach((id) => check(`b3d: ${id} — крепёж: штук по именам как в fittingCount, каждое отверстие деталей — в своём крепеже файла, в блоке его корпуса`, async () => {
  const p = runPage(PAGES.app, { hash: '#' + id }); p.tick();
  const bytes = new Uint8Array(await later(p, (id) => b3dRoom(id), id));
  const { parts, count, plates, names } = p.run((id) => {
    const ps = VIEWS[id].b3d().parts, hs = ps.flatMap((q) => q.holes || []);
    // (mate — свойство не перечисляемое, в JSON его нет: переносится сюда)
    return { parts: ps.map((q) => ({ ...q, mates: (q.holes || []).map((h) => !!h.mate) })), count: fittingCount(ps), plates: hs.filter((h) => h.k === 'plate').length / 2,
      names: Object.fromEntries(Object.entries(FITTINGS).map(([k, F]) => [k, F.name])) };
  }, id);
  const inflate = (b) => new Uint8Array(zlib.inflateSync(b)), { parseBazis, describe } = await viewer('parser.js');
  const objs = describe(await parseBazis(bytes, inflate)), lo = [0, 1, 2].map((k) => Math.min(...parts.map((q) => q['xyz'[k] + '0'])));
  const hw = leaves(objs, 3001);
  assert.ok(objs.slice(1).every((o) => o.type === 1005), 'весь крепёж — в блоках корпусов');
  const byName = {};
  hw.forEach(({ n }) => { byName[n.name] = (byName[n.name] || 0) + 1; });
  assert.deepStrictEqual(byName, { ...count, ...(plates ? { [names.hingePlate]: plates } : {}) }, 'штук по именам');
  assert.ok(Object.keys(count).length >= 3, 'крепёж разный: ' + Object.keys(count));
  hw.forEach(({ n }) => assert.deepStrictEqual([n.trans.qx, n.trans.qy, n.trans.qz, n.trans.qw], [0, 0, 0, 1], 'крепёж не повёрнут'));

  // отверстие в осях изделия: устье, направление, радиус, глубина
  const key = (p, d, r, depth) => JSON.stringify([...p.map(r3), ...d, r, r3(depth)]);
  const inFile = new Map();
  hw.forEach(({ n, block }) => n.holes.forEach((h) => {
    const k = key(h.p.map((v, j) => v + [n.trans.x, n.trans.y, n.trans.z][j]), h.d, h.r, h.depth);
    inFile.set(k, [...(inFile.get(k) || []), block.name]);
  }));
  const want = parts.flatMap((q) => (q.holes || []).map((h, j) => {
    const d = [0, 0, 0]; d['xyz'.indexOf(h.ax)] = h.s;
    return { q, mate: q.mates[j], k: key(h.at.map((v, j) => v - lo[j]), d, h.d / 2, h.depth) };
  }));
  assert.strictEqual(hw.reduce((a, { n }) => a + n.holes.length, 0), want.length, 'отверстий в крепеже столько же, сколько в деталях');
  want.forEach(({ q, k }) => assert.ok(inFile.has(k), `отверстие детали «${q.name}» есть в крепеже файла: ${k}`));
  // блок крепежа — корпус плиты, которой он дан (его отверстия в ней — не ответные)
  const unitName = Object.fromEntries(p.run((id) => VIEWS[id].b3d().units, id));
  hw.forEach(({ n, block }) => {
    const mine = (w) => n.holes.some((h) => w.k === key(h.p.map((v, j) => v + [n.trans.x, n.trans.y, n.trans.z][j]), h.d, h.r, h.depth));
    const us = new Set(want.filter((w) => !w.mate && mine(w)).map(({ q }) => unitName[q.u]));
    assert.deepStrictEqual([...us], [block.name], `${n.name}: в блоке «${block.name}», а плита, которой он дан, — в ${[...us]}`);
  });

  // DrillMode: 1 — сквозное, 2 — глухое; имя без артикула — одно имя
  const bz = await viewer('bz.js'), F = await bz.read(bytes, inflate), dm = { 1: 0, 2: 0 };
  bz.kid(F.doc, 'FurnList').v.forEach((e) => bz.kids(bz.kid(e, 'Holes'), 'Hole').forEach((h) => { dm[bz.val(h, 'DrillMode')]++; }));
  const through = parts.flatMap((q) => q.holes || []).filter((h) => h.through).length;
  assert.deepStrictEqual(dm, { 1: through, 2: want.length - through });
  assert.strictEqual(bz.kid(F.doc, 'FurnList').v.length, hw.length, 'запись FurnList на каждый крепёж, FastID у каждого свой');
}));

/* ---------- двери и миниатюра ---------- */
// нажать кнопку «В Базис (.b3d)» вкладки и дождаться файла → [байты, имя]
const press = async (p, id) => {
  const px = id === 'bath' ? 'b' : 'h', saved = [], btn = p.document.getElementById(px + '-b3d'), dl = p.document.getElementById(px + '-dl');
  p.ctx.saveFile = (u8, name) => saved.push([new Uint8Array(u8), name]);
  dl.click(); btn.click();
  for (let k = 0; k < 200 && dl.getAttribute('aria-busy') === 'true'; k++) await new Promise((ok) => setImmediate(ok));
  assert.strictEqual(saved.length, 1, 'один файл');
  return saved[0];
};
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

Object.keys(ROOMS).forEach((id) => check(`b3d: ${id} — двери блоками с поворотом: ось на кромке двери по её высоте, открывается наружу, чашки петель в блоке двери`, async () => {
  const p = runPage(PAGES.app, { hash: '#' + id }); p.tick();
  const [bytes] = await press(p, id);
  const doors = p.run((id) => VIEWS[id].b3d().parts.filter((q) => q.hinge || q.pivot)
    .map((q) => ({ name: q.name, cups: q.holes.filter((h) => h.k === 'cup').length })), id);
  const { parseBazis, describe } = await viewer('parser.js');
  const objs = describe(await parseBazis(bytes, (b) => new Uint8Array(zlib.inflateSync(b))));
  const blocks = objs.slice(1).flatMap((o) => o.children.filter((n) => n.type === 1005));
  assert.ok(doors.length >= 3, 'дверей ' + doors.length);
  assert.deepStrictEqual(blocks.map((n) => n.name), doors.map((d) => d.name), 'блок на каждую дверь, по порядку деталей');
  blocks.forEach((n, j) => {
    const [panel, ...rest] = n.children;
    assert.deepStrictEqual([panel.type, panel.name], [4002, doors[j].name], 'сначала панель двери');
    assert.deepStrictEqual(rest.map((c) => c.name), Array(doors[j].cups).fill('Петля (чашка)'), 'дальше — чашки её петель');
    assert.deepStrictEqual([n.trans.x, n.trans.y, n.trans.z, n.trans.qw], [0, 0, 0, 1], 'блок двери не сдвинут');
    assert.ok(n.anim && n.anim.type === 1, 'поворот');
    const box = panelBox(panel), { a, b } = n.anim;
    assert.ok(a[0] === b[0] && a[2] === b[2], 'ось вертикальна');
    assert.deepStrictEqual([Math.min(a[1], b[1]), Math.max(a[1], b[1])], [box[2], box[3]], 'по высоте двери');
    assert.ok([box[0], box[1]].includes(a[0]) && [box[4], box[5]].includes(a[2]), `на вертикальной кромке двери: ${a} — ${box}`);
    // наружу — к той грани двери (по её толщине), на которой ось; поворот по правилу правой руки вокруг b − a
    const s = [box[1] - box[0], 0, box[5] - box[4]], t = s[0] < s[2] ? 0 : 2, c = [(box[0] + box[1]) / 2, (box[2] + box[3]) / 2, (box[4] + box[5]) / 2];
    const v = cross(b.map((x, k) => x - a[k]), c.map((x, k) => x - a[k])), out = Math.sign(a[t] - c[t]);
    assert.ok(v[t] * out > 0, `дверь «${n.name}» открывается наружу`);
  });
}));

check('b3d: миниатюра — кадр вида (b3dThumb), без него (нет WebGL) — серая заглушка', async () => {
  const bz = await viewer('bz.js'), thumbOf = async (bytes) => [...bz.val((await bz.read(bytes, (b) => zlib.inflateSync(b))).header, 'Thumbnail')];
  const png = [...Buffer.from('89504e470d0a1a0a0000000d4948445200000100000001000802000000', 'hex')];
  const p = runPage(PAGES.app, { hash: '#hall' }); p.tick();
  const stub = p.run(() => [...bzFile.val(B3D_TPL.header, 'Thumbnail')]);
  assert.deepStrictEqual(await thumbOf((await press(p, 'hall'))[0]), stub, 'в Node картинки нет — заглушка');
  p.ctx.b3dThumb = () => Promise.resolve(new Uint8Array(png));
  assert.deepStrictEqual(await thumbOf((await press(p, 'hall'))[0]), png, 'кадр вида');
});

/* ---------- кнопка «Скачать» наверху панели и её меню ---------- */
Object.entries(ROOMS).forEach(([id, R]) => check(`b3d: ${id} — наверху панели кнопка «Скачать» (в санузле квадратная в углу, в прихожей со словом у «Шкаф»), в меню «3D-модель (.b3d)» и «Деталировка (.csv)» — файлом`, () => {
  const px = id === 'bath' ? 'b' : 'h', html = PAGES.app, h1 = html.indexOf(`<h1>${R.name}</h1>`), top = html.slice(h1, html.indexOf('<h2>Вид</h2>', h1));
  ['dl', 'dlMenu', 'b3d', 'csvFile', 'dlMsg'].forEach((k) => assert.ok(top.includes(`id="${px}-${k}"`), `${k} — в первом блоке панели, до «Вида»`));
  assert.ok(top.indexOf(`id="${px}-b3d"`) < top.indexOf(`id="${px}-csvFile"`), 'Базис первым');
  ['b3d', 'csvFile'].forEach((k) => assert.strictEqual((html.match(new RegExp(`id="${px}-${k}"`, 'g')) || []).length, 1, k + ' один'));
  const p = runPage(PAGES.app, { hash: '#' + id }); p.tick();
  const $ = (k) => p.document.getElementById(px + '-' + k), dl = $('dl'), menu = $('dlMenu');
  if (id === 'hall') {   // в прихожей — со словом «Скачать», в строке заголовка «Шкаф», справа от него
    const head = dl.parentElement.parentElement;
    assert.ok(matches(head, '.dl-head') && head.children[0].tagName === 'H2' && head.children[1] === dl.parentElement, 'справа от «Шкаф»');
    assert.ok(top.includes('<h2 class="item">Шкаф</h2>'), '«Шкаф»');
    assert.deepStrictEqual([dl.attrs.class, dl.attrs['aria-haspopup']], ['dl-btn wide', 'menu']);
    assert.ok(/id="h-dl"[^>]*>.*?<span>Скачать<\/span><\/button>/.test(top), 'слово «Скачать» на кнопке');
  } else {   // в санузле — квадратная, в углу первого блока
    assert.ok(matches(dl.parentElement.parentElement, '.has-dl'), 'в углу первого блока');
    assert.deepStrictEqual([dl.attrs.class, dl.attrs['aria-haspopup'], dl.attrs['aria-label']], ['dl-btn', 'menu', 'Скачать']);
  }
  ['3D-модель (.b3d)', 'Деталировка (.csv)'].forEach((t) => assert.ok(top.includes('>' + t + '</button>'), 'пункт меню ' + t));
  assert.ok(p.document.getElementById(px + '-copy'), '«Скопировать CSV» в деталировке осталась');
  // меню: открыть, закрыть той же кнопкой, Esc, нажатием мимо
  const open = () => [menu.hidden, dl.getAttribute('aria-expanded')];
  assert.deepStrictEqual(open(), [true, 'false'], 'сначала закрыто');
  dl.click(); assert.deepStrictEqual(open(), [false, 'true'], 'кнопка открывает');
  dl.click(); assert.deepStrictEqual(open(), [true, 'false'], 'и закрывает');
  dl.click(); menu.dispatch('keydown', { key: 'Escape' }); assert.deepStrictEqual(open(), [true, 'false'], 'Esc');
  dl.click(); p.key('pointerdown', '', { target: p.document.getElementById(px + '-cut') }); assert.deepStrictEqual(open(), [true, 'false'], 'нажатие мимо');
  dl.click(); p.key('pointerdown', '', { target: $('csvFile') }); assert.deepStrictEqual(open(), [false, 'true'], 'нажатие в меню его не закрывает');
  // «Деталировка (.csv)»: текст деталировки файлом, меню закрыто
  const saved = [];
  p.ctx.saveFile = (data, name, type) => saved.push([data, name, type]);
  $('csvFile').click();
  assert.deepStrictEqual(open(), [true, 'false'], 'выбор закрывает меню');
  const csv = $('csv').value;
  assert.match(csv, /^Деталь;Материал;Длина;Ширина;Толщина;Кол-во\n/);
  assert.deepStrictEqual(saved, [['\ufeff' + csv, R.name + '.csv', 'text/csv;charset=utf-8']], 'текст деталировки с BOM (Excel читает кириллицу)');
  assert.strictEqual($('dlMsg').textContent, `Сохранено: ${R.name}.csv`);
}));
