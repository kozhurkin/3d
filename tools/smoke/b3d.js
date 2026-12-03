// Выгрузка в Базис (.b3d) (src/js/b3d.js; запись — viewer/src/bz.js, сборка изделия — viewer/src/maker.js, общие с просмотрщиком)
const zlib = require('zlib');
const { runPage, PAGES, check, path, root, vm, assert } = require('./harness');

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
