// Навесная тумба 600×700×200 с двумя распашными дверцами и двумя полками → .b3d.
// Запуск из папки viewer:  node tools/gen_wall.mjs out.b3d [thumb.png]
// Шаблон (версия, камера, навески 807, евровинты) берётся из samples/тумбаВан.b3d; сборка — src/maker.js.
import fs from 'fs'; import path from 'path'; import zlib from 'zlib'; import { fileURLToPath } from 'url';
import * as bz from '../src/bz.js';
import { article, seeded, trans, Mesh, S2, Q_SIDE, Q_HORIZ, Q_FRONT } from '../src/maker.js';
const { node, i, s } = bz;

const W = 600, H = 700, D = 200;
const T = 16;              // корпус и двери
const TB = 3;              // задняя стенка, ХДФ
const DOOR_Z = D - T;      // 184: передняя плоскость корпуса
const C0 = TB;             // корпус — за задней стенкой (Z 0…3)
const CD = DOOR_Z - C0;    // 181: глубина панелей корпуса
const MAT = 'ДСП EGGER Белый Премиум W1000 ST9W1000_ST9_16';
const MAT_BACK = 'ХДФ белый 3 мм';
const EDGE_THIN = { mat: 'Кромка 0,8х19 в тон', sign: '0,8х19 в тон', thick: 1, width: 19 };
const EDGE_DOOR = { mat: 'Кромка 2х19 в тон', sign: '2х19 в тон', thick: 2, width: 19 };

// изделие: одинаковые FastID при каждом запуске (своя затравка), шаблон — тумба из образцов
export async function wallCabinet(tplBytes, { thumb, saved } = {}) {
  const tpl = await bz.read(tplBytes, b => zlib.inflateSync(b));
  const A = article({ tpl, rand: seeded(20261201) });
  const panel = (name, x, y, z, q, w, h, o = {}) => A.panel({ name, x, y, z, q, w, h, thick: T, mat: MAT, ...o });

  // ---------- корпус ----------
  const model = [A.frame(W, H, D)];
  model.push(panel('Бок левый', T, 0, C0, Q_SIDE, CD, H, { edges: [[1, EDGE_THIN]] }));
  model.push(panel('Бок правый', W, 0, C0, Q_SIDE, CD, H, { edges: [[1, EDGE_THIN]] }));
  const IW = W - 2 * T;   // 568
  model.push(panel('Дно', T, 0, DOOR_Z, Q_HORIZ, IW, CD, { tex: 'h', edges: [[0, EDGE_THIN]] }));
  model.push(panel('Крыша', T, H - T, DOOR_Z, Q_HORIZ, IW, CD, { tex: 'h', edges: [[0, EDGE_THIN]] }));
  const SH_W = IW - 2, SH_D = CD - 5;     // 566 × 176: по 1 мм зазора с боков, 5 мм за дверями
  const gap = (H - 2 * T - 2 * T) / 3;    // 212 мм в свету между полками
  const shelfY = [T + gap, T + gap + T + gap];
  shelfY.forEach((y, k) => model.push(panel(`Полка ${k + 1}`, T + 1, y, C0 + SH_D, Q_HORIZ, SH_W, SH_D, { tex: 'h', edges: [[0, EDGE_THIN]] })));
  model.push(panel('Задняя стенка', 2, 2, 0, Q_FRONT, W - 4, H - 4, { thick: TB, mat: MAT_BACK }));

  // ---------- стяжки: евровинты 6,4×50 (каталожные, из шаблона) ----------
  const ROT_Y180 = [0, 1, 0, 0];
  for (const y of [T / 2, H - T / 2]) for (const z of [C0 + 50, DOOR_Z - 50]) for (const side of ['L', 'R']) {
    const e = A.takeFurn('F1476511571', true);
    const [pos, q] = side === 'L' ? [[0, y, z], Q_FRONT] : [[W, y, z], ROT_Y180];
    model.push(node('Obj', i('Type', 3001), s('Name', bz.val(e, 'Name')), i('ID', A.id()), i('Color', 0), trans(...pos, q),
      i('FastID', bz.val(e, 'FastID')), i('SalonType', 0)));
  }

  // ---------- навески 807 (каталожные) ----------
  model.push(A.copyFurn('F974999488', [T, H - T, 16], [0, S2, 0, S2], 'Навеска мебельная 807 левая'));
  model.push(A.copyFurn('F753130964', [W - T, H - T, 16], [0, -S2, 0, S2], 'Навеска мебельная 807 правая'));

  // ---------- полкодержатели ----------
  const shelfPin = side => {
    const sg = side === 'L' ? 1 : -1, m = new Mesh();
    if (sg > 0) m.cyl([-4, 0], 'x', 2.5, -10 * sg, 0); else m.cyl([-4, 0], 'x', 2.5, 0, 10);
    const [x0, x1] = sg > 0 ? [0, 12] : [-12, 0];
    m.box(x0, x1, -7, 0, -5, 5);
    return [[['Металл', m]], [[[0, -4, 0], [-sg, 0, 0], 2.5, 10, 2]]];
  };
  for (const y of shelfY) for (const z of [C0 + 35, C0 + SH_D - 35]) for (const [side, x] of [['L', T], ['R', W - T]]) {
    const [parts, holes] = shelfPin(side);
    model.push(A.hardware('Полкодержатель штыревой 5 мм', [x, y, z], parts, holes));
  }

  // ---------- двери: блоки с анимацией поворота ----------
  const DW = W / 2 - 2, DH = H - 4;   // 298 × 696: зазоры 1 мм снаружи, 2 мм между, 2 мм сверху и снизу
  // накладная петля 110°, чашка Ø35; начало — середина чашки на внутренней плоскости двери (Z = 184); sg = +1 у левой двери
  const hinge = side => {
    const sg = side === 'L' ? 1 : -1;
    const cup = new Mesh().cyl([0, 0], 'z', 17.5, 0, 11.5, 24), flange = new Mesh().box(-24, 24, -4, 4, -1.5, 0);
    const xs = -sg * (23.5 - T);   // внутренняя плоскость бока от середины чашки (у левой −7,5)
    const xa = [xs + sg * 4, xs + sg * 16].sort((a, c) => a - c), arm = new Mesh().box(xa[0], xa[1], -7.5, 7.5, -44, -1.5);
    const xp = [xs, xs + sg * 4].sort((a, c) => a - c), plate = new Mesh().box(xp[0], xp[1], -20, 20, -48, -28);
    const holes = [[[0, 0, 0], [0, 0, 1], 17.5, 12, 2], ...[-16, 16].map(dy => [[xs, dy, -37], [-sg, 0, 0], 2.5, 12, 2])];
    return [[['Сталь', cup], ['Сталь', flange], ['Сталь', arm], ['Сталь', plate]], holes];
  };
  const handle = () => {
    const m = new Mesh();
    for (const dy of [-64, 64]) m.cyl([0, dy], 'z', 5, 0, 26, 16);
    m.cyl([0, 30], 'y', 6, -80, 80, 18);
    return [[['Металл', m]], [-64, 64].map(dy => [[0, dy, 0], [0, 0, -1], 2.5, T, 1])];
  };
  const doorBlock = side => {
    const left = side === 'L', x0 = left ? 1 : W / 2 + 1, hx = left ? x0 + 22.5 : x0 + DW - 22.5;
    const objs = [panel(left ? 'Дверь левая' : 'Дверь правая', x0, 2, DOOR_Z, Q_FRONT, DW, DH, { edges: [0, 1, 2, 3].map(k => [k, EDGE_DOOR]) })];
    for (const y of [2 + 100, 2 + DH - 100]) {
      const [parts, holes] = hinge(side);
      objs.push(A.hardware('Петля накладная 110° Ø35 с монтажной планкой', [hx, y, DOOR_Z], parts, holes));
    }
    const [parts, holes] = handle();
    objs.push(A.hardware('Ручка-скоба 128 мм, металл', [left ? x0 + DW - 40 : x0 + 40, 2 + 130, D], parts, holes));
    const ax = left ? 0 : W, [a, c] = left ? [[ax, H, D], [ax, 0, D]] : [[ax, 0, D], [ax, H, D]];
    return A.block('Дверь распашная ' + (left ? 'левая' : 'правая'), objs, { anim: A.anim(1, a, c) });
  };
  model.push(doorBlock('L'), doorBlock('R'));

  return { header: A.header('Тумба навесная 600×700×200', thumb ? { thumb } : {}), doc: A.document(model, saved != null ? { saved } : {}), nFurn: A.furn.length, nObj: model.length };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const [out, thumbPath] = process.argv.slice(2);
  if (!out) { console.error('node tools/gen_wall.mjs out.b3d [thumb.png]'); process.exit(1); }
  const here = path.dirname(fileURLToPath(import.meta.url));
  const tpl = new Uint8Array(fs.readFileSync(path.join(here, '..', 'samples', 'тумбаВан.b3d')));
  const r = await wallCabinet(tpl, thumbPath ? { thumb: new Uint8Array(fs.readFileSync(thumbPath)) } : {});
  fs.writeFileSync(out, await bz.write(r, b => zlib.deflateSync(b)));
  console.log('записано', out, '— фурнитура', r.nFurn, ', объектов', r.nObj);
}
