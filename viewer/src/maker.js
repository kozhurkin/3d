// Сборка изделия Базиса из своих деталей — для Node и браузера: панели, кромка, фурнитура (сетка и отверстия), блоки, документ и заголовок.
// Устройство файла — B3D_FORMAT.md §3–§8, запись — src/bz.js. Размеры в мм, оси Базиса: Y вверх, +Z — лицевая сторона.
import { N, node, i, f, s, b, flag, date, kid, val, delphiDate } from './bz.js';

// ---------- положение ----------
export const S2 = Math.sqrt(0.5);
export const Q_SIDE = [0, -S2, 0, S2];    // бок: локальная x → +Z, y → +Y, толщина → −X
export const Q_HORIZ = [-S2, 0, 0, S2];   // горизонталь: x → +X, y → −Z, толщина → +Y
export const Q_FRONT = [0, 0, 0, 1];      // фронталь: x → +X, y → +Y, толщина → +Z
export const trans = (x, y, z, q = Q_FRONT) => node('Trans', f('X', x), f('Y', y), f('Z', z), f('Rx', q[0]), f('Ry', q[1]), f('Rz', q[2]), f('Rw', q[3]));
export const xyz = (k, p) => node(k, f('x', p[0]), f('y', p[1]), f('z', p[2]));

// ---------- двоичные блоки ----------
class Bin {
  constructor() { this.a = []; this.n = 0; }
  put(size, fn) { const u = new Uint8Array(size); fn(new DataView(u.buffer)); this.a.push(u); this.n += size; return this; }
  u8(v) { return this.put(1, d => d.setUint8(0, v)); }
  u32(...v) { return this.put(4 * v.length, d => v.forEach((x, j) => d.setUint32(4 * j, x, true))); }
  f32(...v) { return this.put(4 * v.length, d => v.forEach((x, j) => d.setFloat32(4 * j, x, true))); }
  f64(...v) { return this.put(8 * v.length, d => v.forEach((x, j) => d.setFloat64(8 * j, x, true))); }
  u16s(str) { return this.put(2 * str.length, d => { for (let j = 0; j < str.length; j++) d.setUint16(2 * j, str.charCodeAt(j), true); }); }
  out() { const u = new Uint8Array(this.n); let p = 0; this.a.forEach(x => { u.set(x, p); p += x.length; }); return u; }
}

// прямоугольный контур w × h: отрезки 0 — низ (y = 0), 1 — право (x = w), 2 — верх (y = h), 3 — лево (x = 0); кромка ссылается на номер
export function rectContour(w, h) {
  const pts = [[0, 0], [w, 0], [w, h], [0, h]], o = new Bin().u32(4);
  for (let k = 0; k < 4; k++) { const a = pts[k], c = pts[(k + 1) % 4]; o.u8(0x10).f64(a[0], a[1], c[0], c[1]); }
  return o.out();
}

// кромка: e = {mat, sign, thick, width}, elem — номер отрезка контура
export const butt = (elem, e) => node('Butt', s('Mat', e.mat), f('Thick', e.thick), f('Width', e.width), i('Elem', elem),
  s('Sign', e.sign), f('Overhung', 20), f('Allowance', 0.5), flag('Clip', false));

// ---------- сетки фурнитуры ----------
const sub = (a, c) => a.map((x, k) => x - c[k]);
const cross = (a, c) => [a[1] * c[2] - a[2] * c[1], a[2] * c[0] - a[0] * c[2], a[0] * c[1] - a[1] * c[0]];
const dot = (a, c) => 0 + a[0] * c[0] + a[1] * c[1] + a[2] * c[2];
const norm = v => { const l = Math.sqrt(dot(v, v)) || 1; return v.map(x => x / l); };

// треугольники из выпуклых кусков (коробка, цилиндр): каждый повёрнут наружу от середины своего куска
export class Mesh {
  constructor() { this.tris = []; this.ctr = [0, 0, 0]; }
  tri(a, c, d) {
    const n = cross(sub(c, a), sub(d, a)), m = [0, 1, 2].map(k => (a[k] + c[k] + d[k]) / 3);
    if (dot(n, sub(m, this.ctr)) < 0) [a, d] = [d, a];
    this.tris.push([a, c, d]);
  }
  quad(a, c, d, e) { this.tri(a, c, d); this.tri(a, d, e); }
  box(x0, x1, y0, y1, z0, z1) {
    this.ctr = [(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2];
    const p = (X, Y, Z) => [X, Y, Z];
    this.quad(p(x0, y0, z1), p(x1, y0, z1), p(x1, y1, z1), p(x0, y1, z1));
    this.quad(p(x1, y0, z0), p(x0, y0, z0), p(x0, y1, z0), p(x1, y1, z0));
    this.quad(p(x0, y0, z0), p(x0, y0, z1), p(x0, y1, z1), p(x0, y1, z0));
    this.quad(p(x1, y0, z1), p(x1, y0, z0), p(x1, y1, z0), p(x1, y1, z1));
    this.quad(p(x0, y1, z1), p(x1, y1, z1), p(x1, y1, z0), p(x0, y1, z0));
    this.quad(p(x0, y0, z0), p(x1, y0, z0), p(x1, y0, z1), p(x0, y0, z1));
    return this;
  }
  // цилиндр по оси axis ('x' | 'y' | 'z') от h0 до h1, c — середина по двум другим осям, n граней
  cyl(c, axis, r, h0, h1, n = 20) {
    const P = (ang, h) => {
      const u = r * Math.cos(ang), v = r * Math.sin(ang);
      return axis === 'x' ? [h, c[0] + u, c[1] + v] : axis === 'y' ? [c[0] + v, h, c[1] + u] : [c[0] + u, c[1] + v, h];
    };
    const C = h => axis === 'x' ? [h, c[0], c[1]] : axis === 'y' ? [c[0], h, c[1]] : [c[0], c[1], h];
    this.ctr = C((h0 + h1) / 2);
    for (let k = 0; k < n; k++) {
      const a0 = 2 * Math.PI * k / n, a1 = 2 * Math.PI * (k + 1) / n;
      this.quad(P(a0, h0), P(a1, h0), P(a1, h1), P(a0, h1));
      this.tri(C(h1), P(a0, h1), P(a1, h1));
      this.tri(C(h0), P(a1, h0), P(a0, h0));
    }
    return this;
  }
}

// round(x, 4) как у Python: рёбра пишутся по округлённым концам
const r4 = x => (Object.is(x, -0) ? -0 : Number(x.toFixed(4)));
const SHARP = Math.cos(25 * (Math.PI / 180));   // ребро видно, если грани сходятся круче 25°
const cmpPt = (a, c) => a[0] - c[0] || a[1] - c[1] || a[2] - c[2];

// parts: [[материал, Mesh]] → {tri: TriData, edges: Edges, nEdges, min, max} (§7.1, §7.2)
export function triBlob(parts) {
  const o = new Bin().u32(parts.length), eb = [], all = [];
  for (const [name, m] of parts) {
    o.u32(name.length).u16s(name).f64(1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1).u8(0).u32(m.tris.length);
    const emap = new Map(), fn = [];
    const r4p = p => p.map(r4);   // ребро — пара округлённых концов по порядку; ключ — их запись (−0 и 0 — одно, как у Python)
    const edge = (p, q) => { const e = [r4p(p), r4p(q)].sort(cmpPt); return [e, e.map(x => x.join(',')).join(';')]; };
    for (const t of m.tris) {
      const n = norm(cross(sub(t[1], t[0]), sub(t[2], t[0]))); fn.push(n);
      for (let k = 0; k < 3; k++) {
        const [e, key] = edge(t[k], t[(k + 1) % 3]);
        if (!emap.has(key)) emap.set(key, { e, ns: [] });
        emap.get(key).ns.push(n);
      }
    }
    const visible = key => { const ns = emap.get(key).ns; return ns.length < 2 || dot(ns[0], ns[1]) < SHARP; };
    m.tris.forEach((t, j) => {
      let flags = 0;
      for (let k = 0; k < 3; k++) if (visible(edge(t[k], t[(k + 1) % 3])[1])) flags |= 1 << k;
      const n = fn[j];
      o.f32(...t[0], ...t[1], ...t[2], ...n, ...n, ...n, ...n, 0, 0, 0, 0, 0, 0).u32(flags);
      all.push(...t);
    });
    for (const [key, { e }] of emap) if (visible(key)) eb.push(e);
  }
  const ed = new Bin().u32(eb.length);
  eb.forEach(([a, c]) => ed.u32(1, 2).f64(...a, ...c));
  const min = [0, 1, 2].map(k => Math.min(...all.map(p => p[k]))), max = [0, 1, 2].map(k => Math.max(...all.map(p => p[k])));
  return { tri: o.out(), edges: ed.out(), nEdges: eb.length, min, max };
}

// ---------- изделие ----------
// случайные числа с затравкой (mulberry32): одинаковые FastID при каждом запуске
export function seeded(seed) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

/* Изделие. tpl — прочитанный файл Базиса (bz.read): из него версия, смета, камера, HardwareKey, AppVersion, миниатюра и каталожная
   фурнитура. rand — случайные числа для FastID. Номера объектов (ID) идут подряд с firstId в порядке вызовов. */
export function article({ tpl, rand = Math.random, firstId = 105 }) {
  const sdoc = tpl.doc, furn = [], used = new Set(kid(sdoc, 'FurnList').v.map(e => val(e, 'FastID')));
  let next = firstId;
  const id = () => next++;
  const fastId = () => { let v; do v = 100000000 + Math.floor(rand() * 2000000000); while (used.has(v)); used.add(v); return v; };

  // панель 4002: контур w × h в своей плоскости, выдавленный на thick; tex: 'h' — текстура поперёк (горизонтальные), иначе вдоль; edges: [[отрезок, кромка]]
  function panel({ name, x, y, z, q, w, h, thick, mat, tex, edges = [] }) {
    const k = [i('Type', 4002), s('Name', name), i('ID', id()), trans(x, y, z, q), node('Params'), s('Mat', mat), f('Thick', thick)];
    k.push(...(tex === 'h' ? [i('TexDir', 1), f('TexAngle', 1.5707963705062866)] : [i('TexDir', 2)]));
    k.push(b('Contour', rectContour(w, h)));
    if (edges.length) k.push(node('Butts', ...edges.map(([el, e]) => butt(el, e))));
    return node('Obj', ...k);
  }

  /* фурнитура 3001 со своей записью в FurnList: parts — [[материал, Mesh]] (можно пусто: только отверстия), holes — [[точка, направление,
     радиус, глубина, DrillMode]] (1 — сквозное, 2 — глухое); всё в своих осях от pos */
  function hardware(name, pos, parts, holes, { color } = {}) {
    const fid = fastId(), k = [s('Name', name), i('FastID', fid), i('DatumMode', 1), f('ParamOffset', 0)];
    if (color != null) k.push(i('Color', color));
    let t = null, mn, mx;
    if (parts.length) { t = triBlob(parts); mn = t.min; mx = t.max; }
    else { const ps = holes.map(h => h[0]); mn = [0, 1, 2].map(j => Math.min(...ps.map(p => p[j])) - 3); mx = [0, 1, 2].map(j => Math.max(...ps.map(p => p[j])) + 3); }
    'XYZ'.split('').forEach((a, j) => k.push(f('Min' + a, mn[j])));
    'XYZ'.split('').forEach((a, j) => k.push(f('Max' + a, mx[j])));
    if (holes.length) k.push(node('Holes', ...holes.map(([p, d, r, dep, dm]) => node('Hole', f('X', p[0]), f('Y', p[1]), f('Z', p[2]),
      f('DirX', d[0]), f('DirY', d[1]), f('DirZ', d[2]), f('Radius', r), f('Depth', dep), i('DrillMode', dm)))));
    if (t) k.push(b('TriData', t.tri), b('Edges', t.edges), i('RotTriIndex', parts.length), i('RotHoleIndex', holes.length), i('RotEdgeIndex', t.nEdges));
    else k.push(i('RotHoleIndex', -1), i('RotEdgeIndex', -1));
    furn.push(N('F' + fid, 0, k));
    const o = [i('Type', 3001), s('Name', name), i('ID', id())];
    if (color != null) o.push(i('Color', color));
    o.push(trans(...pos), node('Params'), i('FastID', fid), i('SalonType', 0));
    return node('Obj', ...o);
  }

  // каталожная запись FurnList из шаблона (key — 'F<FastID>'), копией; fresh — под новым FastID (у Базиса у каждого экземпляра своя)
  function takeFurn(key, fresh = false) {
    const e = structuredClone(kid(sdoc, 'FurnList').v.find(x => x.k === key));
    if (!e) throw new Error(`В шаблоне нет фурнитуры ${key}`);
    if (fresh) { const fid = fastId(); e.k = 'F' + fid; kid(e, 'FastID').v = fid; }
    furn.push(e);
    return e;
  }
  // каталожная фурнитура из шаблона как есть (тот же FastID)
  function copyFurn(key, pos, q, name) {
    const e = takeFurn(key);
    return node('Obj', i('Type', 3001), s('Name', name), i('ID', id()), trans(...pos, q), node('Params'), i('FastID', val(e, 'FastID')), i('SalonType', 0));
  }

  // габаритная рамка 1001 изделия: от (0, 0, 0) до (w, h, d)
  const frame = (w, h, d, name = 'Габаритная рамка') => node('Obj', i('Type', 1001), s('Name', name), i('ID', id()), i('Color', 65280),
    f('Width', w), f('Height', h), f('Depth', d), f('GridSize', 0), f('LDistance', 200));
  // анимация блока: 1 — поворот вокруг оси a → c, 2 — выдвижение вдоль неё (§5)
  const anim = (type, a, c) => node('Anim', i('AnimType', type), xyz('AxisStart', a), xyz('AxisEnd', c));
  // блок 1005 из готовых объектов (его ID — после них, как у Базиса в порядке сборки)
  const block = (name, objs, { anim: an, pos = [0, 0, 0], q } = {}) => node('Obj', i('Type', 1005), s('Name', name), i('ID', id()),
    trans(...pos, q), node('Params'), ...(an ? [an] : []), f('JointLength', 0), node('Objs', ...objs));

  // документ: модель и вся фурнитура; история правок пустая
  const document = (model, { saved = delphiDate(), startName = 'Новая модель' } = {}) => {
    const d = node(null, kid(sdoc, 'VersionMajor'), kid(sdoc, 'VersionMinor'), kid(sdoc, 'Estimate'), node('FurnList', ...furn), node('Model', ...model),
      node('ModelParams', s('Name', 'Model')), structuredClone(kid(sdoc, 'Camera')),
      node('Undo', i('ActiveIndex', 0), s('StartName', startName), node('Operations')), kid(sdoc, 'HardwareKey'), kid(sdoc, 'AppVersion'), date('DateTimeLastSaved', saved));
    d.k = 'Document';
    return d;
  };
  // заголовок: имя изделия, миниатюра (PNG; по умолчанию — шаблона), fileType 1 — изделие, 3 — фрагмент
  const header = (name, { thumb = val(tpl.header, 'Thumbnail'), fileType = 1 } = {}) => node('Header', i('Version', 15), b('Thumbnail', thumb),
    node('Article', s('Name', name), i('ID', 5), f('LDistance', 0), f('LDistance.Min', 0), f('LDistance.Max', 0), flag('Furniture', true),
      i('FileType', fileType), node('ExtraInfo'), node('RotationList')));

  return { id, fastId, furn, panel, hardware, takeFurn, copyFurn, frame, anim, block, document, header };
}
