// Проверка в Node: разбор просмотрщиком и запись обратно (src/bz.js) — node tools/check.mjs samples/*.b3d samples/*.fr3d
import fs from 'fs'; import zlib from 'zlib';
import { parseBazis, describe, chainLoops } from '../src/parser.js';
import * as bz from '../src/bz.js';
const inflate = b => new Uint8Array(zlib.inflateSync(b));
const same = (a, b) => a.length === b.length && a.every((v, j) => v === b[j]);
let fail = 0;
for (const f of process.argv.slice(2)) {
  const u8 = new Uint8Array(fs.readFileSync(f));
  const file = await parseBazis(u8, inflate);
  const cnt = {}, bad = [];
  const walk = n => { cnt[n.type] = (cnt[n.type] || 0) + 1; if (n.segs && chainLoops(n.segs).length === 0) bad.push(n.name); n.children.forEach(walk); };
  describe(file).forEach(walk);
  console.log(f, '—', file.name, '| FileType', file.fileType, '| Базис', file.version, '| типы', JSON.stringify(cnt), bad.length ? '| без контура: ' + bad : '');
  // запись: заголовок и тело до сжатия — байт в байт, порядок ключей — свой (sortKeys), не прочитанный; файл заново читается тем же
  const F = await bz.read(u8, inflate), hb = bz.encTree(F.header);
  const head = same(hb, u8.subarray(9, 9 + hb.length)), body = same(bz.encTree(F.doc), F.body);
  const keys = JSON.stringify(bz.sortKeys(F.dkeys)) === JSON.stringify(F.dkeys) && JSON.stringify(bz.sortKeys(F.hkeys)) === JSON.stringify(F.hkeys);
  const out = await bz.write(F, b => zlib.deflateSync(b)), again = await bz.read(out, inflate);
  const back = same(bz.encTree(again.doc), F.body) && same(bz.encTree(again.header), hb);
  const ok = head && body && keys && back;
  if (!ok) fail++;
  console.log('  запись:', ok ? 'совпадает' : 'НЕ СОВПАДАЕТ', `(заголовок ${head}, тело ${body}, ключи ${keys}, перечитан ${back})`,
    '| файл целиком', same(out, u8) ? 'байт в байт' : `другое сжатие: ${out.length} против ${u8.length} байт`);
}
process.exit(fail ? 1 : 0);
