// Чтение и запись контейнера BZ85 Базис-Мебельщика (.b3d / .fr3d) с сохранением типов значений — для Node и браузера.
// Формат — B3D_FORMAT.md §1–§2. Узел — {k, t, v}: k — ключ (null — безымянный элемент списка), t — тип, v — значение
// (у типа 0 — массив детей; 1/2 — true/false; 3/4 — целое; 5/9 — число; 6 — строка или Uint8Array, если это не текст; 7 — Uint8Array).
// Запись того, что прочитано, совпадает с оригиналом байт в байт до сжатия (сжатые байты зависят от версии zlib).

const td1251 = new TextDecoder('windows-1251');
const td16 = new TextDecoder('utf-16le', { fatal: true });
// cp1251: символ → байт (TextEncoder умеет только UTF-8)
const CP1251 = new Map([...Array(256).keys()].map(b => [td1251.decode(new Uint8Array([b])), b]));
export function enc1251(s) {
  const out = new Uint8Array(s.length);
  for (let i = 0; i < s.length; i++) {
    const b = CP1251.get(s[i]);
    if (b === undefined) throw new Error(`Символа «${s[i]}» нет в cp1251 (ключ «${s}»)`);
    out[i] = b;
  }
  return out;
}

export const PRE = Uint8Array.of(1, 0, 0, 0xff, 0);     // после сигнатуры
export const FLAGS = Uint8Array.of(1, 0, 0, 0xff, 1);   // перед телом; последний байт 1 — тело сжато zlib
const NONE = 0xffffffff;

// ---------- построение узлов ----------
export const N = (k, t, v) => ({ k, t, v });
export const node = (k, ...kids) => N(k, 0, kids);
export const i = (k, v) => N(k, v >= 0 && v <= 255 ? 3 : 4, Math.trunc(v));   // Базис пишет 0…255 одним байтом
export const f = (k, v) => N(k, 5, +v);
export const s = (k, v) => N(k, 6, v);
export const b = (k, v) => N(k, 7, v instanceof Uint8Array ? v : new Uint8Array(v));
export const flag = (k, v = true) => N(k, v ? 1 : 2, !!v);
export const date = (k, v) => N(k, 9, +v);   // TDateTime: дни от 30.12.1899
// TDateTime из Date (в местном времени, как пишет Базис)
export const delphiDate = (d = new Date()) => (d.getTime() - d.getTimezoneOffset() * 60000) / 864e5 + 25569;

// ---------- доступ ----------
export const kid = (n, k) => n.v.find(c => c.k === k);
export const val = (n, k, d) => { const c = kid(n, k); return c ? c.v : d; };
export const kids = (n, k) => n.v.filter(c => c.k === k);

// ---------- чтение ----------
class Reader {
  constructor(u8, p = 0) { this.u8 = u8; this.dv = new DataView(u8.buffer, u8.byteOffset, u8.byteLength); this.p = p; }
  u32() { const v = this.dv.getUint32(this.p, true); this.p += 4; return v; }
  bytes(n) { const r = this.u8.slice(this.p, this.p + n); this.p += n; return r; }
  keys() { const n = this.u32(), k = []; for (let j = 0; j < n; j++) k.push(td1251.decode(this.bytes(this.u32()))); return k; }
  node(K) {
    const key = this.u32(), cnt = this.u32(), t = this.u8[this.p++], k = key === NONE ? null : K[key];
    if (key !== NONE && k === undefined) throw new Error(`Ключ ${key} вне таблицы (смещение ${this.p})`);
    const dv = this.dv, p = this.p;
    switch (t) {
      case 0: { const c = []; for (let j = 0; j < cnt; j++) c.push(this.node(K)); return N(k, 0, c); }
      case 1: case 2: return N(k, t, t === 1);
      case 3: this.p += 1; return N(k, t, this.u8[p]);
      case 4: this.p += 4; return N(k, t, dv.getInt32(p, true));
      case 5: case 9: this.p += 8; return N(k, t, dv.getFloat64(p, true));
      case 6: { const raw = this.bytes(2 * this.u32()); let v; try { v = td16.decode(raw); } catch { v = raw; } return N(k, t, v); }
      case 7: return N(k, t, this.bytes(this.u32()));
      default: throw new Error(`Неизвестный тип значения ${t} (поле «${k}», смещение ${p})`);
    }
  }
}

export async function inflateBrowser(u8) {
  const st = new Blob([u8]).stream().pipeThrough(new DecompressionStream('deflate'));
  return new Uint8Array(await new Response(st).arrayBuffer());
}
export async function deflateBrowser(u8) {
  const st = new Blob([u8]).stream().pipeThrough(new CompressionStream('deflate'));
  return new Uint8Array(await new Response(st).arrayBuffer());
}

// байты файла → {pre, header, flags, doc, hkeys, dkeys, body}; inflate — распаковка zlib (в Node: b => zlib.inflateSync(b))
export async function read(u8, inflate = inflateBrowser) {
  if (u8.length < 9 || td1251.decode(u8.subarray(0, 4)) !== 'BZ85') throw new Error('Это не файл Базис-Мебельщика (нет сигнатуры BZ85)');
  const r = new Reader(u8, 9), hkeys = r.keys(), header = r.node(hkeys);
  const flags = u8.slice(r.p, r.p + 5);
  let body = u8.subarray(r.p + 5);
  if (flags[4] === 1) body = new Uint8Array(await inflate(body));
  const d = new Reader(body), dkeys = d.keys(), doc = d.node(dkeys);
  if (d.p !== body.length) throw new Error(`Лишние ${body.length - d.p} байт после документа`);
  return { pre: u8.slice(4, 9), header, flags, doc, hkeys, dkeys, body };
}

// ---------- запись ----------
class Writer {
  constructor() { this.buf = new Uint8Array(1 << 16); this.dv = new DataView(this.buf.buffer); this.n = 0; }
  room(k) {
    if (this.n + k <= this.buf.length) return;
    let m = this.buf.length * 2; while (m < this.n + k) m *= 2;
    const nb = new Uint8Array(m); nb.set(this.buf.subarray(0, this.n)); this.buf = nb; this.dv = new DataView(nb.buffer);
  }
  u8(v) { this.room(1); this.buf[this.n++] = v; }
  u32(v) { this.room(4); this.dv.setUint32(this.n, v, true); this.n += 4; }
  i32(v) { this.room(4); this.dv.setInt32(this.n, v, true); this.n += 4; }
  f64(v) { this.room(8); this.dv.setFloat64(this.n, v, true); this.n += 8; }
  bytes(u8) { this.room(u8.length); this.buf.set(u8, this.n); this.n += u8.length; }
  out() { return this.buf.slice(0, this.n); }
}

const collectKeys = (n, acc) => { if (n.k != null) acc.add(n.k); if (n.t === 0) n.v.forEach(c => collectKeys(c, acc)); return acc; };
// как у Базиса: по длине в байтах cp1251, при равной длине — по байтам
const cmpBytes = (a, c) => { for (let j = 0; j < a.length; j++) if (a[j] !== c[j]) return a[j] - c[j]; return 0; };
export function sortKeys(keys) {
  return [...keys].map(k => [k, enc1251(k)]).sort(([, a], [, c]) => a.length - c.length || cmpBytes(a, c)).map(([k]) => k);
}

function encNode(w, n, idx) {
  w.u32(n.k == null ? NONE : idx.get(n.k));
  const { t, v } = n;
  w.u32(t === 0 ? v.length : 0); w.u8(t);
  switch (t) {
    case 0: v.forEach(c => encNode(w, c, idx)); break;
    case 1: case 2: break;
    case 3: w.u8(v); break;
    case 4: w.i32(v); break;
    case 5: case 9: w.f64(v); break;
    case 6: {
      let raw = v;
      if (typeof v === 'string') { raw = new Uint8Array(v.length * 2); const dv = new DataView(raw.buffer); for (let j = 0; j < v.length; j++) dv.setUint16(2 * j, v.charCodeAt(j), true); }
      w.u32(raw.length / 2); w.bytes(raw); break;
    }
    case 7: w.u32(v.length); w.bytes(v); break;
    default: throw new Error(`Неизвестный тип значения ${t} (поле «${n.k}»)`);
  }
}

// дерево → таблица ключей + узел; keys — свой порядок ключей (по умолчанию как у Базиса)
export function encTree(root, keys) {
  keys = keys || sortKeys(collectKeys(root, new Set([''])));
  const idx = new Map(keys.map((k, j) => [k, j])), w = new Writer();
  w.u32(keys.length); keys.forEach(k => { const e = enc1251(k); w.u32(e.length); w.bytes(e); });
  encNode(w, root, idx);
  return w.out();
}

// → Promise байтов файла; deflate — сжатие zlib (в Node: b => zlib.deflateSync(b))
export async function write({ header, doc, pre = PRE, flags = FLAGS, hkeys, dkeys }, deflate = deflateBrowser) {
  const h = encTree(header, hkeys), body = encTree(doc, dkeys), z = flags[4] === 1 ? new Uint8Array(await deflate(body)) : body;
  const out = new Uint8Array(4 + pre.length + h.length + flags.length + z.length);
  let p = 0; for (const part of [enc1251('BZ85'), pre, h, flags, z]) { out.set(part, p); p += part.length; }
  return out;
}

// ---------- дамп ----------
export function dump(n, ind = 0, lines = []) {
  const pad = ' '.repeat(ind);
  if (n.t === 0) { lines.push(`${pad}${n.k ?? 'None'} [0] (${n.v.length}):`); n.v.forEach(c => dump(c, ind + 2, lines)); }
  else {
    let v = n.v;
    if (v instanceof Uint8Array) v = `<${v.length} байт>`;
    else if (typeof v === 'string' && v.length > 80) v = v.slice(0, 80) + '…';
    else if (typeof v === 'boolean') v = v ? 'True' : 'False';
    else if (n.t === 5 || n.t === 9) v = pyFloat(v);
    lines.push(`${pad}${n.k ?? 'None'} [${n.t}] = ${v}`);
  }
  return lines;
}
// число как у Python (1.0, 1e-05): дамп совпадал с прежним tools/bz.py построчно
function pyFloat(x) {
  if (!Number.isFinite(x)) return x !== x ? 'nan' : x > 0 ? 'inf' : '-inf';
  if (Number.isInteger(x) && Math.abs(x) < 1e16) return (Object.is(x, -0) ? '-' : '') + x.toFixed(1);
  const a = Math.abs(x);
  if (a >= 1e-4 && a < 1e16) return String(x);
  return x.toExponential().replace(/e([+-])(\d)$/, 'e$10$2');
}
