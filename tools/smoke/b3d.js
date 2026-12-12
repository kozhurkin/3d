// Выгрузка в Базис (.b3d) (src/js/b3d.js; запись — viewer/src/bz.js, сборка изделия — viewer/src/maker.js, общие с просмотрщиком)
const zlib = require('zlib');
const { runPage, PAGES, check, matches, path, root, vm, assert } = require('./harness');

const viewer = (f) => import(path.join(root, 'viewer', 'src', f));
const inflate = (b) => new Uint8Array(zlib.inflateSync(b));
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
  const bz = await viewer('bz.js'), F = await bz.read(bytes, inflate);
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

/* ---------- шкафы комнаты → изделие (в меню «Скачать» — «3D-модель (.b3d)») ---------- */
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
// точка v, повёрнутая кватернионом q = [x, y, z, w]
const turn = ([x, y, z, w], v) => {
  const u = [x, y, z], t = cross(u, v).map((a) => 2 * a), ut = cross(u, t);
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

// пока файл собирается, у «Скачать» aria-busy: дождаться
const idle = async (p, id) => {
  const dl = p.document.getElementById(ROOMS[id].px + '-dl');
  for (let k = 0; k < 200 && dl.getAttribute('aria-busy') === 'true'; k++) await new Promise((ok) => setImmediate(ok));
};
// названия плиты и кромки декора (код со структурой, название) — как пишет выгрузка (b3dMat, b3dBand)
const named = (code, name) => ({ mat: `${code} 16 мм ДСП ${name}`, band: `${code} 19х0,8 мм КРОМКА ABS ${name}` });
const CASELLA = named('H1385 ST40', 'Дуб Каселла натуральный');
const ROOMS = {
  bath: { name: 'Санузел', px: 'b', fin: { carcass: CASELLA, front: CASELLA } },
  hall: { name: 'Прихожая', px: 'h', fin: { carcass: CASELLA, front: CASELLA } },
};
Object.entries(ROOMS).forEach(([id, R]) => check(`b3d: ${id} — «3D-модель (.b3d)»: панель на деталь, по корпусам, габарит, материал и кромка как у детали`, async () => {
  const p = runPage(PAGES.app, { hash: '#' + id }); p.tick();
  const saved = [];
  p.ctx.saveFile = (u8, name) => saved.push([new Uint8Array(u8), name]);
  const $ = (k) => p.document.getElementById(R.px + '-' + k), pick = () => { $('dl').click(); $('b3d').click(); };
  pick();
  assert.strictEqual($('dlMsg').textContent, 'Готовлю файл…');
  pick();   // (ещё раз, пока собирается: второго файла нет)
  await idle(p, id);
  assert.strictEqual(saved.length, 1, 'один файл');
  assert.strictEqual(saved[0][1], R.name + '.b3d');
  assert.strictEqual($('dlMsg').textContent, `Сохранено: ${R.name}.b3d`);

  const { parts, units } = p.run((id) => { const d = VIEWS[id].b3d(); return { parts: d.parts, units: d.units }; }, id);
  const { parseBazis, describe } = await viewer('parser.js'), file = await parseBazis(saved[0][0], inflate);
  const objs = describe(file), lo = [0, 1, 2].map((k) => Math.min(...parts.map((q) => q['xyz'[k] + '0'])));
  assert.strictEqual(file.name, R.name);
  assert.strictEqual(objs[0].type, 1001, 'сначала габаритная рамка');
  assert.deepStrictEqual(objs[0].box, [0, 1, 2].map((k) => Math.max(...parts.map((q) => q['xyz'[k] + '1'])) - lo[k]), 'рамка — по габариту деталей');
  const used = units.filter(([u]) => parts.some((q) => q.u === u));
  assert.deepStrictEqual(objs.slice(1).map((o) => [o.type, o.name]), used.map(([, n]) => [1005, n]), 'блок на корпус, с его именем из «Раскладки»');
  const want = used.flatMap(([u]) => parts.filter((q) => q.u === u)), got = leaves(objs, 4002).map(({ n }) => n);
  // TexDir панелей по порядку (в разборе просмотрщика его нет): 1 — рисунок вдоль ширины контура, 2 — вдоль высоты
  const bz = await viewer('bz.js'), F = await bz.read(saved[0][0], inflate), tex = [];
  const walk = (o) => { if (bz.val(o, 'Type') === 4002) tex.push(bz.val(o, 'TexDir')); const c = bz.kid(o, 'Objs'); if (c) c.v.forEach(walk); };
  bz.kid(F.doc, 'Model').v.forEach(walk);
  assert.strictEqual(got.length, parts.length, 'панелей столько же, сколько деталей');
  got.forEach((n, j) => {
    const q = want[j], box = [0, 1, 2].flatMap((k) => [q['xyz'[k] + '0'] - lo[k], q['xyz'[k] + '1'] - lo[k]]), s = [0, 2, 4].map((k) => box[k + 1] - box[k]);
    assert.deepStrictEqual([n.type, n.name], [4002, q.name]);
    assert.deepStrictEqual(panelBox(n), box, `габарит панели — деталь после сдвига: ${q.name}`);
    assert.strictEqual(n.thick, Math.min(...s), q.name);
    assert.strictEqual(n.mat, R.fin[q.mat].mat, `материал: ${q.name}`);
    // рисунок — как в приложении: у фасада (не цоколя) вверх, у остальных вдоль длинной стороны; ширина контура — вдоль отрезка 0
    const grain = q.mat === 'front' && !/Цоколь/.test(q.name) ? 1 : s.indexOf(Math.max(...s));
    const a = place(n, [...n.segs[0].a, 0]), b = place(n, [...n.segs[0].b, 0]), wAx = [0, 1, 2].find((k) => a[k] !== b[k]);
    assert.strictEqual(tex[j], grain === wAx ? 1 : 2, `направление рисунка: ${q.name}`);
    assert.deepStrictEqual(n.butts.map((b) => segEdge(n, n.segs[b.elem], box)).sort(), [...q.band].sort(), `кромка на тех же торцах: ${q.name}`);
    n.butts.forEach((b) => assert.deepStrictEqual([b.mat, b.sign, b.thick, b.width], [R.fin[q.mat].band, '0,8х19', 1, 19], q.name));   // Thick 1.0 у 0,8, как у Базиса
  });
}));

// названия плиты и кромки — как в базе производства: «код структура толщина мм ДСП название», «код структура ширинахтолщина мм КРОМКА ABS название»
check('b3d: названия материалов — как в базе: декор (заглушка — по своему коду), однотонный цвет; декор без кода — ошибка выгрузки', () => {
  const p = runPage(PAGES.app);
  const names = p.run(() => [[{ type: 'wood', decor: 'C1385' }, 16], [{ type: 'wood', decor: 'H1385' }, 16], [{ type: 'wood', decor: 'H1180' }, 18],
    [basicFinOf('W1000 ST9'), 16],
    [eggerFinishOf('U699_ST9'), 16], [eggerFinishOf('H3154_ST36'), 18]].map(([f, t]) => [b3dMat(f, 'carcass', t), b3dBand(f, 0.8, t).mat, b3dBand(f, 0.8, t).sign]));
  assert.deepStrictEqual(names, [
    ['H1385 ST40 16 мм ДСП Дуб Каселла натуральный', 'H1385 ST40 19х0,8 мм КРОМКА ABS Дуб Каселла натуральный', '0,8х19'],
    ['H1385 ST40 16 мм ДСП Дуб Каселла натуральный', 'H1385 ST40 19х0,8 мм КРОМКА ABS Дуб Каселла натуральный', '0,8х19'],
    ['H1180 ST37 18 мм ДСП Дуб Галифакс натуральный', 'H1180 ST37 22х0,8 мм КРОМКА ABS Дуб Галифакс натуральный', '0,8х22'],
    ['W1000 ST9 16 мм ДСП Белый Премиум', 'W1000 ST9 19х0,8 мм КРОМКА ABS Белый Премиум', '0,8х19'],
    ['AU/U699 ST9 16 мм ДСП Зелёный еловый', 'AU/U699 ST9 19х0,8 мм КРОМКА ABS Зелёный еловый', '0,8х19'],
    ['H3154 ST36 18 мм ДСП Дуб Чарльстон тёмно-коричневый', 'H3154 ST36 22х0,8 мм КРОМКА ABS Дуб Чарльстон тёмно-коричневый', '0,8х22']]);
  assert.strictEqual(p.run(() => { try { return b3dMat({ type: 'uni', color: '#123456', name: 'Свой' }, 'carcass', 16); } catch (e) { return e.message; } }),
    'Нет кода декора для названия материала: Свой');
});

check('b3d: каталог не загрузился — базовые декоры условные, а выгружаются по своему коду', () => {
  const p = runPage(PAGES.app, { parentWin: { EGGER_CATALOG: undefined } });
  assert.deepStrictEqual(p.run(() => [EGGER, BASIC_DECORS.map((b) => finName(basicFin(b)))]), [null,
    ['Древесный светлый', 'Древесный натуральный', 'Древесный коричневый', 'Монотонный белый', 'Монотонный бежевый', 'Монотонный серый']]);
  assert.deepStrictEqual(p.run(() => BASIC_DECORS.map((b) => b3dMat(basicFin(b), 'carcass', 16))), [
    'H1367 ST40 16 мм ДСП Дуб Каселла натуральный светлый', 'H1385 ST40 16 мм ДСП Дуб Каселла натуральный', 'H1386 ST40 16 мм ДСП Дуб Каселла коричневый',
    'W1000 ST9 16 мм ДСП Белый Премиум', 'U702 ST9 16 мм ДСП Кашемир серый', 'U732 ST9 16 мм ДСП Серый асфальт']);
});

check('b3d: отделка RAL Classic — выгружается как «RAL xxxx <толщина> мм МДФ эмаль <название>» без кромки ABS', async () => {
  const p = runPage(PAGES.app, { hash: '#bath' }); p.tick();
  assert.deepStrictEqual(p.run(() => {
    const f1 = ralFinishOf('RAL_7016'), f2 = ralFinishOf('RAL_9003');
    return [b3dMat(f1, 'front', 16), b3dMat(f2, 'carcass', 18), b3dBand(f1, 0.8, 16)];
  }), ['RAL 7016 16 мм МДФ эмаль Антрацитово-серый', 'RAL 9003 18 мм МДФ эмаль Сигнальный белый', null]);
  // paint bathroom fronts in RAL 7016 (keeping EGGER carcass), export .b3d and inspect parsed panels
  const bq = (s) => p.document.querySelector('[data-panel="bath"]').querySelector(s);
  const dm = p.document.getElementById('decorModal');
  bq('[data-catalog="ral"]').click();
  dm.querySelector('[data-dm-ral="7"]').click();
  dm.querySelector('[data-dm-where="front"]').click();
  dm.querySelector('[data-dm-id="RAL_7016"]').click();
  const bytes = new Uint8Array(await later(p, (id) => b3dRoom(id), 'bath'));
  const { parseBazis, describe } = await viewer('parser.js'), objs = describe(await parseBazis(bytes, inflate));
  const panels = leaves(objs, 4002).map(({ n }) => n);
  const ralPanels = panels.filter((n) => n.mat === 'RAL 7016 16 мм МДФ эмаль Антрацитово-серый');
  const ldspPanels = panels.filter((n) => n.mat === CASELLA.mat);
  assert.ok(ralPanels.length > 0 && ldspPanels.length > 0 && ralPanels.length + ldspPanels.length === panels.length, 'фасады — МДФ эмаль RAL, корпус — ЛДСП');
  assert.ok(ralPanels.every((n) => n.butts.length === 0), 'у крашеного МДФ нет кромки ABS');
  assert.ok(ldspPanels.some((n) => n.butts.length > 0), 'у корпуса ЛДСП кромка ABS сохранилась');
});

/* ---------- крепёж: экземпляр FITTINGS → фурнитура 3001 с отверстиями ---------- */
Object.keys(ROOMS).forEach((id) => check(`b3d: ${id} — крепёж: штук по именам как в fittingCount, каждое отверстие деталей — в своём крепеже файла, в блоке его корпуса`, async () => {
  const p = runPage(PAGES.app, { hash: '#' + id }); p.tick();
  const bytes = new Uint8Array(await later(p, (id) => b3dRoom(id), id));
  const { parts, count, plates, plate, bare } = p.run((id) => {
    const { parts: ps, fits } = VIEWS[id].b3d(), hs = ps.flatMap((q) => q.holes || []), mate = new Set(fits.flatMap((f) => f.mates));
    // (ответное ли отверстие — по списку крепежа шкафа: в JSON отверстия этого нет)
    return { parts: ps.map((q) => ({ ...q, mates: (q.holes || []).map((h) => mate.has(h)) })), count: fittingCount(fits), plates: hs.filter((h) => h.k === 'plate').length / 2,
      plate: FITTINGS.hinge.plate, bare: fits.filter((f) => !f.holes.length && !f.mates.length).map((f) => ({ at: f.at, u: f.part.u })) };   // (a glide: no holes)
  }, id);
  const { parseBazis, describe } = await viewer('parser.js');
  const objs = describe(await parseBazis(bytes, inflate)), lo = [0, 1, 2].map((k) => Math.min(...parts.map((q) => q['xyz'[k] + '0'])));
  const hw = leaves(objs, 3001);
  assert.ok(objs.slice(1).every((o) => o.type === 1005), 'весь крепёж — в блоках корпусов');
  const byName = {};
  hw.forEach(({ n }) => { byName[n.name] = (byName[n.name] || 0) + 1; });
  assert.deepStrictEqual(byName, { ...count, ...(plates ? { [plate]: plates } : {}) }, 'штук по именам (петля — чашка и планка отдельно, пока)');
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
    // (one with no holes — a glide: by its point, the board placeFeet gave it)
    if (!n.holes.length) { const b = bare.find((f) => f.at.every((v, j) => Math.abs(v - lo[j] - [n.trans.x, n.trans.y, n.trans.z][j]) < 1e-3));
      assert.ok(b && unitName[b.u] === block.name, `${n.name} без отверстий: в блоке «${block.name}», а его плита — в ${b && unitName[b.u]}`); return; }
    const mine = (w) => n.holes.some((h) => w.k === key(h.p.map((v, j) => v + [n.trans.x, n.trans.y, n.trans.z][j]), h.d, h.r, h.depth));
    // (a hinge's plate: its screws — the hinge's mates — alone; its board: theirs)
    const ws = want.filter(mine), us = new Set((ws.some((w) => !w.mate) ? ws.filter((w) => !w.mate) : ws).map(({ q }) => unitName[q.u]));
    assert.deepStrictEqual([...us], [block.name], `${n.name}: в блоке «${block.name}», а плита, которой он дан, — в ${[...us]}`);
  });

  // DrillMode: 1 — сквозное, 2 — глухое; имя без артикула — одно имя
  const bz = await viewer('bz.js'), F = await bz.read(bytes, inflate), dm = { 1: 0, 2: 0 };
  // (one with no holes — a glide — has no Holes)
  bz.kid(F.doc, 'FurnList').v.forEach((e) => { const H = bz.kid(e, 'Holes'); if (H) bz.kids(H, 'Hole').forEach((h) => { dm[bz.val(h, 'DrillMode')]++; }); });
  const through = parts.flatMap((q) => q.holes || []).filter((h) => h.through).length;
  assert.deepStrictEqual(dm, { 1: through, 2: want.length - through });
  assert.strictEqual(bz.kid(F.doc, 'FurnList').v.length, hw.length, 'запись FurnList на каждый крепёж, FastID у каждого свой');
}));

/* ---------- двери и миниатюра ---------- */
// выбрать «3D-модель (.b3d)» в меню «Скачать» вкладки и дождаться файла → [байты, имя]
// (item — пункт меню: 'b3d' или 'b3dCut' — «Для раскроя (.b3d)»)
const press = async (p, id, item = 'b3d') => {
  const $ = (k) => p.document.getElementById(ROOMS[id].px + '-' + k), saved = [];
  p.ctx.saveFile = (u8, name) => saved.push([new Uint8Array(u8), name]);
  $('dl').click(); $(item).click();
  await idle(p, id);
  assert.strictEqual(saved.length, 1, 'один файл');
  return saved[0];
};

Object.keys(ROOMS).forEach((id) => check(`b3d: ${id} — двери блоками с поворотом: ось на кромке двери по её высоте, открывается наружу, чашки петель в блоке двери`, async () => {
  const p = runPage(PAGES.app, { hash: '#' + id }); p.tick();
  const [bytes] = await press(p, id);
  const doors = p.run((id) => { const { parts, fits } = VIEWS[id].b3d();
    return parts.filter((q) => q.hinge || q.pivot).map((q) => ({ name: q.name, cups: fits.filter((f) => f.id === 'hinge' && f.part === q).map(fittingName) })); }, id);
  const { parseBazis, describe, animAt, animMove } = await viewer('parser.js');
  const objs = describe(await parseBazis(bytes, inflate));
  const blocks = objs.slice(1).flatMap((o) => o.children.filter((n) => n.type === 1005));
  assert.ok(doors.length >= 3, 'дверей ' + doors.length);
  assert.deepStrictEqual(blocks.map((n) => n.name), doors.map((d) => d.name), 'блок на каждую дверь, по порядку деталей');
  blocks.forEach((n, j) => {
    const [panel, ...rest] = n.children;
    assert.deepStrictEqual([panel.type, panel.name], [4002, doors[j].name], 'сначала панель двери');
    assert.deepStrictEqual(rest.map((c) => c.name), doors[j].cups, 'дальше — чашки её петель, по их типу');
    assert.deepStrictEqual([n.trans.x, n.trans.y, n.trans.z, n.trans.qw], [0, 0, 0, 1], 'блок двери не сдвинут');
    assert.ok(n.anim && n.anim.type === 1, 'поворот');
    const box = panelBox(panel), { a, b } = n.anim;
    assert.ok(a[0] === b[0] && a[2] === b[2], 'ось вертикальна');
    assert.deepStrictEqual([Math.min(a[1], b[1]), Math.max(a[1], b[1])], [box[2], box[3]], 'по высоте двери');
    assert.ok([box[0], box[1]].includes(a[0]) && [box[4], box[5]].includes(a[2]), `на вертикальной кромке двери: ${a} — ${box}`);
    // наружу — к той грани двери (по её толщине), на которой ось; открывает её просмотрщик (animAt: правило правой руки вокруг b − a)
    const s = [box[1] - box[0], 0, box[5] - box[4]], t = s[0] < s[2] ? 0 : 2, c = [(box[0] + box[1]) / 2, (box[2] + box[3]) / 2, (box[4] + box[5]) / 2];
    const m = animMove(animAt(n.anim, 0.1), c), out = Math.sign(a[t] - c[t]);
    assert.ok((m[t] - c[t]) * out > 0, `дверь «${n.name}» открывается наружу`);
  });
}));

/* ---------- для раскроя (CUTTING.md, шаг 1): блоки разрушены ---------- */
Object.entries(ROOMS).forEach(([id, R]) => check(`b3d: ${id} — «Для раскроя (.b3d)»: без блоков, те же панели и крепёж по порядку, на тех же местах`, async () => {
  const p = runPage(PAGES.app, { hash: '#' + id }); p.tick();
  const { parseBazis, describe } = await viewer('parser.js'), read = async ([bytes]) => describe(await parseBazis(bytes, inflate));
  const cut = await press(p, id, 'b3dCut');
  assert.strictEqual(cut[1], R.name + ' — раскрой.b3d', 'имя файла');
  assert.strictEqual(p.document.getElementById(R.px + '-dlMsg').textContent, `Сохранено: ${R.name} — раскрой.b3d`);
  const flat = await read(cut), full = await read(await press(p, id));
  assert.strictEqual(flat[0].type, 1001, 'сначала габаритная рамка');
  assert.deepStrictEqual(flat[0].box, full[0].box, 'та же рамка');
  assert.ok(flat.every((o) => o.type !== 1005 && !(o.children || []).length), 'ни одного блока, всё прямо в модели');
  // то же, что в обычном файле, в его порядке: панели и крепёж корпусов, панель двери и её чашки — там, где был блок двери
  const order = (objs) => objs.flatMap((o) => o.type === 1005 ? order(o.children) : [o]);
  const sum = (o) => o.type === 4002 ? [o.type, o.name, panelBox(o), o.mat, o.butts.length]
    : [o.type, o.name, [o.trans.x, o.trans.y, o.trans.z].map(r3), o.holes.map((h) => [h.r, h.depth])];
  const want = order(full.slice(1)).map(sum);
  assert.ok(want.filter((x) => x[0] === 4002).length > 20 && want.some((x) => x[0] === 3001), 'есть панели и крепёж');
  assert.deepStrictEqual(flat.slice(1).map(sum), want);
}));

check('b3d: миниатюра — все доски шкафа с ракурса, с которого открывается вкладка (b3dThumb: boardSnap), сцена затем ' +
  'перерисована; без картинки (нет WebGL) — серая заглушка', async () => {
  const bz = await viewer('bz.js'), thumbOf = async (bytes) => [...bz.val((await bz.read(bytes, inflate)).header, 'Thumbnail')];
  const png = [...Buffer.from('89504e470d0a1a0a0000000d4948445200000100000001000802000000', 'hex')];
  const p = runPage(PAGES.app, { hash: '#hall' }); p.tick();
  const stub = p.run(() => [...bzFile.val(B3D_TPL.header, 'Thumbnail')]);
  assert.deepStrictEqual(await thumbOf((await press(p, 'hall'))[0]), stub, 'в Node картинки нет — заглушка');
  // a canvas's picture: png; what is drawn — the picture's scene (its boards, its camera) and after it
  p.run((b64) => { const mk = document.createElement; window.drawn = [];
    document.createElement = (t) => { const e = mk(t); if (t === 'canvas') e.toDataURL = () => 'data:image/png;base64,' + b64; return e; };
    const r = renderer.render; renderer.render = (s, c) => { window.drawn.push(s === scene ? 'scene' : { boards: s.children[0].children.length, at: c.position.clone() }); return r(s, c); };
    }, Buffer.from(png).toString('base64'));
  assert.deepStrictEqual(await thumbOf((await press(p, 'hall'))[0]), png, 'картинка — в файле');
  const [shot, after, want] = p.run(() => { const ps = VIEWS.hall.b3d().parts, k = window.drawn.findIndex((d) => d !== 'scene'), d = window.drawn[k];
    const [way, look] = tt.snap(d.at, ps, 'hall');
    return [{ boards: d.boards, way }, window.drawn.slice(k + 1), { boards: ps.length, way: look }]; });
  assert.deepStrictEqual([shot, after.length > 0 && after.every((d) => d === 'scene')], [want, true]);
});

/* ---------- кнопка «Скачать» наверху панели и её меню ---------- */
Object.entries(ROOMS).forEach(([id, R]) => check(`b3d: ${id} — кнопка «Скачать» наверху панели (в санузле квадратная, в прихожей со словом у «Шкаф»), в меню: .b3d, для раскроя, .csv`, () => {
  const px = R.px, html = PAGES.app, h1 = html.indexOf(`<h1>${R.name}</h1>`), top = html.slice(h1, html.indexOf('<h2>Вид</h2>', h1));
  ['dl', 'dlMenu', 'b3d', 'b3dCut', 'csvFile', 'dlMsg'].forEach((k) => assert.ok(top.includes(`id="${px}-${k}"`), `${k} — в первом блоке панели, до «Вида»`));
  const at = (k) => top.indexOf(`id="${px}-${k}"`);
  assert.ok(at('b3d') < at('b3dCut') && at('b3dCut') < at('csvFile'), 'Базис первым, за ним — для раскроя');
  ['b3d', 'b3dCut', 'csvFile'].forEach((k) => assert.strictEqual((html.match(new RegExp(`id="${px}-${k}"`, 'g')) || []).length, 1, k + ' один'));
  const p = runPage(PAGES.app, { hash: '#' + id }); p.tick();
  const $ = (k) => p.document.getElementById(px + '-' + k), dl = $('dl'), menu = $('dlMenu');
  if (id === 'hall') {   // в прихожей — со словом «Скачать», в строке заголовка «Шкаф», справа от него
    const head = dl.parentElement.parentElement;
    assert.ok(matches(head, '.dl-head') && head.children[0].tagName === 'H2' && head.children[1] === dl.parentElement, 'справа от «Шкаф»');
    assert.ok(top.includes('<h2 class="item">Шкаф</h2>'), '«Шкаф»');
    assert.deepStrictEqual([dl.attrs.class, dl.attrs['aria-haspopup']], ['dl-btn wide', 'menu']);
    assert.ok(/id="h-dl"[^>]*>[\s\S]*?<span>Скачать<\/span><\/button>/.test(top), 'слово «Скачать» на кнопке');
  } else {   // в санузле — квадратная, в углу первого блока
    assert.ok(matches(dl.parentElement.parentElement, '.has-dl'), 'в углу первого блока');
    assert.deepStrictEqual([dl.attrs.class, dl.attrs['aria-haspopup'], dl.attrs['aria-label']], ['dl-btn', 'menu', 'Скачать']);
  }
  ['3D-модель (.b3d)', 'Для раскроя (.b3d)', 'Деталировка (.csv)'].forEach((t) => assert.ok(top.includes('>' + t + '</button>'), 'пункт меню ' + t));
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

/* ---------- двери всех видов (doorAxis): откидная, подъёмная, посудомойки, выдвижной ящик — тоже в файл ---------- */
check('b3d: дверь любого вида — блок с Anim по doorAxis: распашные, откидные, подъёмные — поворот наружу, ящик — выдвижение на ход',
  async () => {
  const p = runPage(PAGES.app, { hash: '#hall' }); p.tick();
  p.ctx.nodeDeflate = (b) => zlib.deflateSync(b);
  // (P — на оси у правой кромки, как дверь верхнего шкафа санузла)
  const kinds = { L: {}, R: {}, F: {}, U: {}, B: {}, S: { slide: 'a', travel: 350 }, P: { pivot: { x: 4100, z: 316, s: 1 } } };
  const bytes = new Uint8Array(await later(p, (kinds) => {
    const parts = Object.entries(kinds).map(([h, o], i) => Object.assign({ name: 'Фасад ' + h, mat: 'front', x0: 600 * i, x1: 600 * i + 500,
      y0: 100, y1: 700, z0: 300, z1: 316, u: 'c', holes: [] }, h === 'P' ? {} : { hinge: h }, o));
    return b3dFile('Двери', (A) => b3dModel(A, { parts, fits: [], units: [['c', 'Корпус']], FIN: VIEWS.hall.b3d().FIN, band: 0 }), { deflate: nodeDeflate });
  }, kinds));
  const { parseBazis, describe, animAt, animMove } = await viewer('parser.js'), objs = describe(await parseBazis(bytes, inflate));
  const doors = objs[1].children;
  assert.deepStrictEqual(doors.map((n) => [n.type, n.name, n.anim && n.anim.type]),
    Object.keys(kinds).map((h) => [1005, 'Фасад ' + h, h === 'S' ? 2 : 1]), 'блок на каждую дверь: поворот, у ящика — выдвижение');
  doors.forEach((n) => {
    const box = panelBox(n.children[0]), c = [0, 2, 4].map((k) => (box[k] + box[k + 1]) / 2), { a, b } = n.anim, d = b.map((v, k) => v - a[k]);
    if (n.name.endsWith('S')) return assert.deepStrictEqual([d, a[2], animMove(animAt(n.anim, 1), c).map((v, k) => v - c[k])], [[0, 0, 350], box[5], [0, 0, 350]],
      'ящик — вперёд на свой ход, от лицевой грани (и в просмотрщике)');
    assert.strictEqual(d.filter((v) => v).length, 1, `ось вдоль одной оси: ${n.name}`);
    // открывает её просмотрщик (animAt: правило правой руки вокруг b − a): середина фасада уходит вперёд (+z), от корпуса
    const m = animMove(animAt(n.anim, 0.1), c);
    assert.ok(m[2] > c[2], `${n.name}: открывается наружу — ${m}`);
  });
});

/* ---------- крепёж и отверстия не сходятся — ошибка выгрузки, а не молча неполный файл (b3dFittings) ---------- */
check('b3d: отверстие детали не из списка крепежа, крепёж ни в одной детали — ошибка выгрузки', () => {
  const p = runPage(PAGES.app, { hash: '#bath' }); p.tick();
  const make = (k) => p.run((k) => {
    const d = VIEWS.bath.b3d(), q = d.parts[0], h = { k: 'dowel', at: [0, 0, 0], ax: 'x', s: 1, d: 8, depth: 22 };
    const fits = k === 'fit' ? [...d.fits, { id: 'dowel', at: [1, 2, 3], n: ['x', 1], holes: [h], mates: [] }] : d.fits;
    if (k === 'hole') q.holes.push(h);
    try { b3dTree('Проба', (A) => b3dModel(A, { ...d, fits })); return 'ok'; } catch (e) { return e.message; } finally { if (k === 'hole') q.holes.pop(); }
  }, k);
  const first = p.run(() => VIEWS.bath.b3d().parts[0].name);
  assert.deepStrictEqual(['none', 'hole', 'fit'].map(make),
    ['ok', `Отверстие без крепежа: ${first}, dowel в точке 0,0,0`, 'Шкант в точке 1,2,3: ни в одной детали']);
});
