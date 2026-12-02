// Проверка разбора в Node: node tools/check.mjs samples/*.b3d samples/*.fr3d
import fs from 'fs'; import zlib from 'zlib';
import { parseBazis, describe, chainLoops } from '../src/parser.js';
for (const f of process.argv.slice(2)) {
  const file = await parseBazis(new Uint8Array(fs.readFileSync(f)), b => new Uint8Array(zlib.inflateSync(b)));
  const cnt = {}, bad = [];
  const walk = n => { cnt[n.type] = (cnt[n.type] || 0) + 1; if (n.segs && chainLoops(n.segs).length === 0) bad.push(n.name); n.children.forEach(walk); };
  describe(file).forEach(walk);
  console.log(f, '—', file.name, '| FileType', file.fileType, '| Базис', file.version, '| типы', JSON.stringify(cnt), bad.length ? '| без контура: ' + bad : '');
}
