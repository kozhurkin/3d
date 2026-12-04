// Parser for Bazis-Mebelshik files (.b3d — изделие, .fr3d — фрагмент).
// Container: "BZ85" + 5 bytes, key table + header tree (thumbnail, article),
// then 5 bytes (last = 1 → zlib) and the zlib-compressed document tree.

const td16 = new TextDecoder('utf-16le');
const td1251 = new TextDecoder('windows-1251');

class Reader {
  constructor(u8) { this.u8 = u8; this.dv = new DataView(u8.buffer, u8.byteOffset, u8.byteLength); this.p = 0; }
  u8_() { return this.u8[this.p++]; }
  u32() { const v = this.dv.getUint32(this.p, true); this.p += 4; return v; }
  i32() { const v = this.dv.getInt32(this.p, true); this.p += 4; return v; }
  f64() { const v = this.dv.getFloat64(this.p, true); this.p += 8; return v; }
  bytes(n) { const b = this.u8.subarray(this.p, this.p + n); this.p += n; return b; }
  keys() {
    const n = this.u32(), k = [];
    for (let i = 0; i < n; i++) { const l = this.u32(); k.push(td1251.decode(this.bytes(l))); }
    return k;
  }
  // node: {k, v} where v is an array of child nodes for containers
  node(K) {
    const key = this.u32(), cnt = this.u32(), t = this.u8_();
    const k = key === 0xffffffff ? '' : (K[key] ?? '#' + key);
    switch (t) {
      case 0: { const c = new Array(cnt); for (let i = 0; i < cnt; i++) c[i] = this.node(K); return { k, v: c }; }
      case 1: return { k, v: true };
      case 2: return { k, v: false };
      case 3: return { k, v: this.u8_() };
      case 4: return { k, v: this.i32() };
      case 5: return { k, v: this.f64() };
      case 6: { const l = this.u32(); return { k, v: this.bytes(l * 2), w: true }; } // UTF-16 text or binary
      case 7: { const l = this.u32(); return { k, v: this.bytes(l) }; }
      case 9: return { k, v: this.f64() }; // TDateTime
      default: throw new Error(`Неизвестный тип значения ${t} (поле «${k}», смещение ${this.p})`);
    }
  }
}

export const get = (n, key) => { if (!n || !Array.isArray(n.v)) return undefined; for (const c of n.v) if (c.k === key) return c.v; };
export const getNode = (n, key) => { if (!n || !Array.isArray(n.v)) return undefined; for (const c of n.v) if (c.k === key) return c; };
export const str = v => (v instanceof Uint8Array ? td16.decode(v) : v == null ? '' : String(v));

export async function inflateBrowser(u8) {
  const ds = new DecompressionStream('deflate');
  const stream = new Blob([u8]).stream().pipeThrough(ds);
  return new Uint8Array(await new Response(stream).arrayBuffer());
}

export async function parseBazis(u8, inflate = inflateBrowser) {
  if (u8.length < 16 || td1251.decode(u8.subarray(0, 4)) !== 'BZ85')
    throw new Error('Это не файл Базис-Мебельщика (нет сигнатуры BZ85)');
  const r = new Reader(u8);
  r.p = 9;
  const header = r.node(r.keys());
  const flags = r.bytes(5);
  let body = u8.subarray(r.p);
  if (flags[4] === 1) body = await inflate(body);
  const b = new Reader(body);
  const doc = b.node(b.keys());
  const art = getNode(header, 'Article');
  const thumb = get(header, 'Thumbnail');
  return {
    header, doc,
    name: str(get(art, 'Name')),
    fileType: get(art, 'FileType'),
    thumbnail: thumb instanceof Uint8Array ? thumb : null,
    version: `${get(doc, 'VersionMajor') ?? '?'}.${get(doc, 'VersionMinor') ?? '?'}`,
  };
}

// ---------- geometry blobs ----------

// Contour: u32 n; segments: 0x10 line (x1,y1,x2,y2), 0x12 arc (cx,cy,x1,y1,x2,y2, u8 ccw)
export function decodeContour(u8) {
  const r = new Reader(u8); const n = r.u32(); const segs = [];
  for (let i = 0; i < n; i++) {
    const t = r.u8_();
    if (t === 0x10) segs.push({ t: 'L', a: [r.f64(), r.f64()], b: [r.f64(), r.f64()] });
    else if (t === 0x12) { const c = [r.f64(), r.f64()], a = [r.f64(), r.f64()], b = [r.f64(), r.f64()]; segs.push({ t: 'A', c, a, b, ccw: r.u8_() === 1 }); }
    else { segs.push({ t: '?', code: t }); break; }
  }
  return segs;
}

export function segPoints(s, step = 0.12) {
  if (s.t === 'L') return [s.a, s.b];
  const [cx, cy] = s.c, R = Math.hypot(s.a[0] - cx, s.a[1] - cy);
  let a0 = Math.atan2(s.a[1] - cy, s.a[0] - cx), a1 = Math.atan2(s.b[1] - cy, s.b[0] - cx);
  if (s.ccw) { while (a1 <= a0 + 1e-9) a1 += 2 * Math.PI; } else { while (a1 >= a0 - 1e-9) a1 -= 2 * Math.PI; }
  const sweep = a1 - a0, n = Math.max(2, Math.ceil(Math.abs(sweep) / step));
  const pts = [];
  for (let i = 0; i <= n; i++) { const a = a0 + sweep * i / n; pts.push([cx + R * Math.cos(a), cy + R * Math.sin(a)]); }
  pts[0] = s.a; pts[n] = s.b;
  return pts;
}

export const segLength = s => {
  if (s.t === 'L') return Math.hypot(s.b[0] - s.a[0], s.b[1] - s.a[1]);
  const p = segPoints(s, 0.02); let L = 0; for (let i = 1; i < p.length; i++) L += Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]); return L;
};

// Segments come unordered and in either direction: chain them into closed loops.
export function chainLoops(segs) {
  const polys = segs.filter(s => s.t !== '?').map(s => segPoints(s));
  let ext = 0; for (const p of polys) for (const q of p) ext = Math.max(ext, Math.abs(q[0]), Math.abs(q[1]));
  const tol = Math.max(0.05, ext * 1e-5);
  const near = (a, b) => Math.abs(a[0] - b[0]) < tol && Math.abs(a[1] - b[1]) < tol;
  const used = new Array(polys.length).fill(false), loops = [];
  for (let i = 0; i < polys.length; i++) {
    if (used[i]) continue;
    used[i] = true; const loop = polys[i].slice();
    for (;;) {
      const end = loop[loop.length - 1];
      if (loop.length > 2 && near(end, loop[0])) { loop.pop(); break; }
      let found = false;
      for (let j = 0; j < polys.length; j++) {
        if (used[j]) continue; const p = polys[j];
        if (near(p[0], end)) { loop.push(...p.slice(1)); used[j] = found = true; break; }
        if (near(p[p.length - 1], end)) { loop.push(...p.slice(0, -1).reverse()); used[j] = found = true; break; }
      }
      if (!found) break;
    }
    if (loop.length >= 3) loops.push(loop);
  }
  return loops;
}

export const loopArea = l => { let a = 0; for (let i = 0; i < l.length; i++) { const p = l[i], q = l[(i + 1) % l.length]; a += p[0] * q[1] - q[0] * p[1]; } return a / 2; };

// TriData: u32 nMat; per material: name(u32+utf16), 16 doubles, u8, u32 nTri,
// tri = 3 vertices(9f) + 3 normals(9f) + face normal(3f) + uv(6f) + u32 flags  (112 bytes)
export function decodeTri(u8) {
  const r = new Reader(u8); const nm = r.u32(); const mats = [];
  for (let m = 0; m < nm; m++) {
    const l = r.u32(); const name = td16.decode(r.bytes(l * 2));
    r.p += 128; r.p += 1;
    const n = r.u32(); const pos = new Float32Array(n * 9), nor = new Float32Array(n * 9);
    for (let i = 0; i < n; i++) {
      const o = r.p;
      for (let j = 0; j < 9; j++) pos[i * 9 + j] = r.dv.getFloat32(o + j * 4, true);
      for (let j = 0; j < 9; j++) nor[i * 9 + j] = r.dv.getFloat32(o + 36 + j * 4, true);
      r.p += 112;
    }
    mats.push({ name, pos, nor });
  }
  return mats;
}

// ---------- model description ----------

export const TYPE_NAMES = { 4002: 'Панель', 2004: 'Профиль', 3001: 'Фурнитура', 1005: 'Блок', 4004: 'Комплект', 1001: 'Габаритная рамка', 9000: 'Размер' };

// Convert the raw tree into a clean object tree the viewer can use.
export function describe(file) {
  const doc = file.doc;
  const furn = new Map();
  const collect = list => { for (const it of list || []) { if (/^F\d+$/.test(it.k) && Array.isArray(it.v)) { furn.set(it.k, it); collect(it.v); } } };
  collect(get(doc, 'FurnList'));
  let uid = 0;
  const conv = (o, depth) => {
    const type = get(o, 'Type');
    const tr = getNode(o, 'Trans');
    const t = tr ? { x: get(tr, 'X') || 0, y: get(tr, 'Y') || 0, z: get(tr, 'Z') || 0, qx: get(tr, 'Rx') || 0, qy: get(tr, 'Ry') || 0, qz: get(tr, 'Rz') || 0, qw: get(tr, 'Rw') ?? 1 } : null;
    const n = { uid: uid++, type, name: str(get(o, 'Name')) || TYPE_NAMES[type] || 'Объект', id: get(o, 'ID'), trans: t, children: [], depth };
    if (type === 4002 || type === 2004) {
      const c = get(o, 'Contour');
      n.segs = c instanceof Uint8Array ? decodeContour(c) : [];
      n.thick = type === 2004 ? (get(o, 'Thickness') || 1) : (get(o, 'Thick') || 16);
      n.mat = str(get(o, 'Mat'));
      n.butts = (get(o, 'Butts') || []).filter(b => b.k === 'Butt').map(b => ({ elem: get(b, 'Elem'), sign: str(get(b, 'Sign')), mat: str(get(b, 'Mat')), thick: get(b, 'Thick'), width: get(b, 'Width') }));
    } else if (type === 3001) {
      const f = furn.get('F' + (get(o, 'FastID') >>> 0)) || furn.get('F' + get(o, 'FastID'));
      n.color = get(o, 'Color') ?? (f ? get(f, 'Color') : undefined);
      if (f) {
        const tri = get(f, 'TriData');
        if (tri instanceof Uint8Array) { try { n.mesh = decodeTri(tri); } catch (e) { n.meshError = e.message; } }
        const holes = getNode(f, 'Holes');
        n.holes = holes ? holes.v.filter(h => h.k === 'Hole').map(h => ({ p: [get(h, 'X'), get(h, 'Y'), get(h, 'Z')], d: [get(h, 'DirX'), get(h, 'DirY'), get(h, 'DirZ')], r: get(h, 'Radius'), depth: get(h, 'Depth') })) : [];
      }
    } else if (type === 1001) {
      n.box = [get(o, 'Width') || 0, get(o, 'Height') || 0, get(o, 'Depth') || 0];
    }
    const anim = getNode(o, 'Anim');
    if (anim) {
      const s = getNode(anim, 'AxisStart'), e = getNode(anim, 'AxisEnd');
      const a = s && [get(s, 'x'), get(s, 'y'), get(s, 'z')], b = e && [get(e, 'x'), get(e, 'y'), get(e, 'z')];
      if (a && b && Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) > 1e-3) n.anim = { type: get(anim, 'AnimType') ?? 0, a, b };
    }
    const objs = get(o, 'Objs');
    if (Array.isArray(objs)) for (const c of objs) if (c.k === 'Obj') n.children.push(conv(c, depth + 1));
    return n;
  };
  const roots = (get(doc, 'Model') || []).filter(o => o.k === 'Obj').map(o => conv(o, 0));
  return roots;
}

/* a block's Anim (describe: n.anim {type, a, b}, in the block's own axes) open by t (0…1) → how what it holds moves: a turn (AnimType 1)
   about the line a → b by the right-hand rule (B3D_FORMAT.md §5) — whichever way the door faces — up to 95° about a vertical axis, 45°
   about another: {a, axis (unit), angle}; else a slide along a → b, as far: {shift} */
export function animAt(anim, t) {
  const d = anim.b.map((v, k) => v - anim.a[k]), len = Math.hypot(...d), axis = d.map((v) => v / len);
  if (anim.type === 1) return { a: anim.a, axis, angle: t * (Math.abs(axis[1]) > 0.7 ? 95 : 45) * Math.PI / 180 };
  return { shift: d.map((v) => v * t) };
}
// a point p (the block's axes) moved by animAt's m (Rodrigues' rotation about the axis)
export function animMove(m, p) {
  if (m.shift) return p.map((v, k) => v + m.shift[k]);
  const k = m.axis, v = p.map((x, j) => x - m.a[j]), c = Math.cos(m.angle), s = Math.sin(m.angle), kv = k[0] * v[0] + k[1] * v[1] + k[2] * v[2];
  const kx = [k[1] * v[2] - k[2] * v[1], k[2] * v[0] - k[0] * v[2], k[0] * v[1] - k[1] * v[0]];
  return v.map((x, j) => x * c + kx[j] * s + k[j] * kv * (1 - c) + m.a[j]);
}
