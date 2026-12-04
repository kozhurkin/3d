// Проверка в Node: разбор просмотрщиком и запись обратно (src/bz.js) — node tools/check.mjs samples/*.b3d samples/*.fr3d
import fs from 'fs'; import zlib from 'zlib';
import { parseBazis, describe, chainLoops, animAt, animMove } from '../src/parser.js';
import * as bz from '../src/bz.js';
const inflate = b => new Uint8Array(zlib.inflateSync(b));
const same = (a, b) => a.length === b.length && a.every((v, j) => v === b[j]);
// a point of node n's own axes in its parent's: turned by its quaternion, moved by its Trans
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const up = (n, p) => { const { qx, qy, qz, qw, x, y, z } = n.trans, u = [qx, qy, qz], t = cross(u, p).map((v) => 2 * v), ut = cross(u, t);
  return p.map((v, k) => v + qw * t[k] + ut[k] + [x, y, z][k]); };
// the middle of each panel a block holds (nested blocks too), in the block's own axes
const mids = (n) => n.children.flatMap((c) => c.type === 4002 && c.segs.length ? [up(c, (() => {
  const xs = c.segs.flatMap((s) => [s.a[0], s.b[0]]), ys = c.segs.flatMap((s) => [s.a[1], s.b[1]]);
  return [(Math.min(...xs) + Math.max(...xs)) / 2, (Math.min(...ys) + Math.max(...ys)) / 2, c.thick / 2]; })())]
  : c.type === 1005 ? mids(c).map((p) => up(c, p)) : []);
/* the doors and drawers (a block with Anim: 1 turns, else slides) as the viewer opens them (animAt): each opens out — toward the article's
   face (+Z: the samples' face it). → the names of those that go the other way */
const doorsIn = (objs) => { const bad = []; let n = 0;
  const walk = (o, path) => { o.children.forEach((c) => walk(c, [...path, o]));
    if (o.type !== 1005 || !o.anim) return; n++;
    const ps = mids(o), c = [0, 1, 2].map((k) => ps.reduce((s, p) => s + p[k], 0) / ps.length), m = animMove(animAt(o.anim, 0.1), c);
    const world = (p) => [o, ...path.slice().reverse()].reduce((q, b) => up(b, q), p);
    if (!(world(m)[2] > world(c)[2])) bad.push(o.name); };
  objs.forEach((o) => walk(o, [])); return { n, bad }; };
let fail = 0;
for (const f of process.argv.slice(2)) {
  const u8 = new Uint8Array(fs.readFileSync(f));
  const file = await parseBazis(u8, inflate);
  const cnt = {}, bad = [];
  const walk = n => { cnt[n.type] = (cnt[n.type] || 0) + 1; if (n.segs && chainLoops(n.segs).length === 0) bad.push(n.name); n.children.forEach(walk); };
  describe(file).forEach(walk);
  console.log(f, '—', file.name, '| FileType', file.fileType, '| Базис', file.version, '| типы', JSON.stringify(cnt), bad.length ? '| без контура: ' + bad : '');
  const dr = doorsIn(describe(file));
  if (dr.n) console.log('  двери и ящики:', dr.n, dr.bad.length ? 'ВНУТРЬ: ' + dr.bad.join(', ') : '— открываются наружу');
  if (dr.bad.length) fail++;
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
