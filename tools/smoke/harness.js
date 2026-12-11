/* Обвязка смоук-теста: заглушка THREE, маленький DOM, runPage, собранные страницы PAGES, check и помощники проверок. */
const fs = require('fs'), path = require('path'), vm = require('vm'), assert = require('assert');

/* ---------- THREE: universal stub ---------- */
function stub(name = 'stub') {
  return new Proxy(function () {}, {
    get(t, k) {
      if (k === Symbol.toPrimitive) return () => 0;
      if (k === 'then' || k === Symbol.iterator || k === Symbol.isConcatSpreadable) return undefined;   // not a promise, not a list: [].concat(stub) keeps it whole
      if (k in t) return t[k];
      return (t[k] = stub(name + '.' + String(k)));
    },
    set(t, k, v) { t[k] = v; return true; },
    apply() { return stub(name + '()'); },
    construct(t, args) {
      const o = stub('new ' + name);
      // the camera has a real position: the cut-mode rules of the walls look at it
      if (name === 'THREE.PerspectiveCamera') Object.assign(o, { fov: args[0], aspect: args[1], position: new Vec3() });
      // the sun too, where it aims and its shadow map's size: its shadows' square in the mini view (engine.js: sunFootprint)
      if (name === 'THREE.DirectionalLight') { const t = stub(name + '.target'); t.position = new Vec3(); const s = stub(name + '.shadow'); s.mapSize = new Vec3();
        Object.assign(o, { position: new Vec3(), target: t, shadow: s }); }
      // meshes and lines keep what they were made of, so checks can see their materials
      if (['THREE.Mesh', 'THREE.LineSegments', 'THREE.Line', 'THREE.LineLoop'].includes(name)) Object.assign(o, { geometry: args[0], material: args[1] });
      // a sprite knows where it is in the scene (places up the parents): the dimension labels are sized by their distance
      // a sprite: its anchor (center) kept, as THREE has it — (.5, .5) its middle
      if (name === 'THREE.Sprite') Object.assign(o, { material: args[0], center: new Vec3(0.5, 0.5, 0),
        getWorldPosition: (v) => { v.set(0, 0, 0); for (let q = o; q && q.position instanceof Vec3; q = q.parent) v.add(q.position); return v; } });
      // a texture drawn on a canvas keeps it (image), as THREE has it
      if (name === 'THREE.CanvasTexture') o.image = args[0];
      // a material keeps whether it hides behind what stands in front (the dimensions between the shelves do, the others do not)
      if (/Material$/.test(name) && args[0] && 'depthTest' in args[0]) o.depthTest = args[0].depthTest;
      // and how metal it is (the sink is steel), how see-through (the edge lines)
      if (/Material$/.test(name) && args[0] && 'metalness' in args[0]) o.metalness = args[0].metalness;
      if (/Material$/.test(name) && args[0] && 'opacity' in args[0]) o.opacity = args[0].opacity;
      // whether it is see-through and writes the depth (the camera's x-ray in the mini view: engine.js dbgPart)
      if (/Material$/.test(name) && args[0]) ['transparent', 'depthWrite'].forEach((k) => { if (k in args[0]) o[k] = args[0][k]; });
      if (/Material$/.test(name) && args[0] && args[0].polygonOffset) Object.assign(o, { polygonOffset: true, polygonOffsetFactor: args[0].polygonOffsetFactor });
      // its colours real, so checks can see them in numbers (the edge contrast: furniture/materials.js applyContrast); white and black, as THREE's
      if (/Material$/.test(name)) Object.assign(o, { color: new Color(args[0] && args[0].color != null ? args[0].color : 0xffffff), emissive: new Color(args[0] && args[0].emissive || 0) });
      // objects of the scene have a real place and real children, so checks can see where things stand
      // a geometry keeps its sizes, so a box of a mesh can be found (Box3.setFromObject)
      if (/Geometry$/.test(name)) o.args = args, o.kind = name;
      // one built of its vertices keeps them (a board's edge banding: furniture/parts.js bandGeo), so its box can be found
      if (name === 'THREE.BufferGeometry') o.setAttribute = (k, a) => { o.attributes[k] = a; return o; };
      // and writes them (the camera's frustum in the mini view: engine.js updateDebug)
      if (name === 'THREE.Float32BufferAttribute') Object.assign(o, { array: args[0], itemSize: args[1],
        setXYZ: (i, x, y, z) => { o.array[i * 3] = x; o.array[i * 3 + 1] = y; o.array[i * 3 + 2] = z; return o; } });
      // an extruded one has its vertices (none here), so code walking them runs (the wardrobe's faceted panels shade theirs)
      if (name === 'THREE.ExtrudeGeometry') o.attributes = { position: { count: 0, getY: () => 0 } };
      if (['THREE.Mesh', 'THREE.LineSegments', 'THREE.Line', 'THREE.LineLoop', 'THREE.Sprite', 'THREE.Group', 'THREE.Scene'].includes(name)) {
        // userData plain and no parent till added, as THREE's: what is not put there is not there, and a walk up the parents ends
        Object.assign(o, { position: new Vec3(), quaternion: new Quat(), scale: new Vec3(1, 1, 1), children: [], userData: {}, parent: null });
        o.add = (...c) => { c.forEach((x) => { x.parent = o; o.children.push(x); }); return o; };
        o.remove = (...c) => { o.children = o.children.filter((x) => !c.includes(x)); c.forEach((x) => { if (x.parent === o) x.parent = null; }); return o; };
      }
      return o;
    },
  });
}
// a real vector, so camera targets and goals can be checked in numbers
class Vec3 {
  constructor(x = 0, y = 0, z = 0) { this.x = x; this.y = y; this.z = z; }
  set(x, y, z) { this.x = x; this.y = y; this.z = z; return this; }
  setScalar(s) { return this.set(s, s, s); }
  copy(v) { return this.set(+v.x, +v.y, +v.z); }
  clone() { return new Vec3(this.x, this.y, this.z); }
  add(v) { this.x += +v.x; this.y += +v.y; this.z += +v.z; return this; }
  sub(v) { this.x -= +v.x; this.y -= +v.y; this.z -= +v.z; return this; }
  subVectors(a, b) { return this.set(+a.x - b.x, +a.y - b.y, +a.z - b.z); }
  multiplyScalar(s) { this.x *= s; this.y *= s; this.z *= s; return this; }
  addScaledVector(v, s) { this.x += +v.x * s; this.y += +v.y * s; this.z += +v.z * s; return this; }
  lerp(v, k) { this.x += (+v.x - this.x) * k; this.y += (+v.y - this.y) * k; this.z += (+v.z - this.z) * k; return this; }
  length() { return Math.hypot(this.x, this.y, this.z); }
  normalize() { return this.multiplyScalar(1 / (this.length() || 1)); }
  distanceTo(v) { return Math.hypot(this.x - v.x, this.y - v.y, this.z - v.z); }
  setFromMatrixColumn() { return this; } applyMatrix4() { return this; } applyQuaternion() { return this; } project() { return this; }
}
/* a real turn, as THREE's (the methods the page uses), so checks can see how a board is turned (the assembly: no board through another);
   rot(v) — [x, y, z] turned */
class Quat {
  constructor(x = 0, y = 0, z = 0, w = 1) { this.set(x, y, z, w); }
  set(x, y, z, w) { this.x = x; this.y = y; this.z = z; this.w = w; return this; }
  identity() { return this.set(0, 0, 0, 1); }
  copy(q) { return this.set(q.x, q.y, q.z, q.w); }
  clone() { return new Quat().copy(this); }
  normalize() { const l = Math.hypot(this.x, this.y, this.z, this.w) || 1; return this.set(this.x / l, this.y / l, this.z / l, this.w / l); }
  setFromRotationMatrix(m) {
    const [a, d, g, , b, e, h, , c, f, i] = m.elements, tr = a + e + i;   // (by columns: a b c / d e f / g h i)
    if (tr > 0) { const s = 0.5 / Math.sqrt(tr + 1); return this.set((h - f) * s, (c - g) * s, (d - b) * s, 0.25 / s); }
    if (a > e && a > i) { const s = 2 * Math.sqrt(1 + a - e - i); return this.set(0.25 * s, (b + d) / s, (c + g) / s, (h - f) / s); }
    if (e > i) { const s = 2 * Math.sqrt(1 + e - a - i); return this.set((b + d) / s, 0.25 * s, (f + h) / s, (c - g) / s); }
    const s = 2 * Math.sqrt(1 + i - a - e); return this.set((c + g) / s, (f + h) / s, 0.25 * s, (d - b) / s);
  }
  setFromUnitVectors(u, v) {
    const r = u.x * v.x + u.y * v.y + u.z * v.z + 1;
    if (r < 1e-9) return Math.abs(u.x) > Math.abs(u.z) ? this.set(-u.y, u.x, 0, 0).normalize() : this.set(0, -u.z, u.y, 0).normalize();
    return this.set(u.y * v.z - u.z * v.y, u.z * v.x - u.x * v.z, u.x * v.y - u.y * v.x, r).normalize();
  }
  slerp(q, t) {
    if (t <= 0) return this; if (t >= 1) return this.copy(q);
    let c = this.w * q.w + this.x * q.x + this.y * q.y + this.z * q.z, b = [q.x, q.y, q.z, q.w];
    if (c < 0) { c = -c; b = b.map((v) => -v); }
    if (c >= 1) return this;
    const a = [this.x, this.y, this.z, this.w], h = Math.acos(Math.min(1, c)), sn = Math.sin(h);
    const [ka, kb] = sn < 1e-6 ? [1 - t, t] : [Math.sin((1 - t) * h) / sn, Math.sin(t * h) / sn];
    return this.set(...a.map((v, j) => v * ka + b[j] * kb)).normalize();
  }
  rot([px, py, pz]) {
    const { x, y, z, w } = this, ix = w * px + y * pz - z * py, iy = w * py + z * px - x * pz, iz = w * pz + x * py - y * px, iw = -x * px - y * py - z * pz;
    return [ix * w - iw * x - iy * z + iz * y, iy * w - iw * y - iz * x + ix * z, iz * w - iw * z - ix * y + iy * x];
  }
}
// a matrix as far as a turn is made of it: makeBasis (elements by columns, as THREE's)
class Mat4 {
  constructor() { this.elements = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]; }
  makeBasis(a, b, c) { this.elements = [a.x, a.y, a.z, 0, b.x, b.y, b.z, 0, c.x, c.y, c.z, 0, 0, 0, 0, 1]; return this; }
}
// a real colour, linear r, g, b as THREE's: made of a number 0xrrggbb, a '#rrggbb' string (any other string: black), a colour or r, g, b
class Color {
  constructor(r, g, b) { this.r = this.g = this.b = 0; if (r != null) this.set(r, g, b); }
  set(r, g, b) {
    if (g != null) return this.setRGB(r, g, b);
    if (r instanceof Color) return this.copy(r);
    const n = typeof r === 'number' ? r : /^#[0-9a-f]{6}$/i.test(String(r).trim()) ? parseInt(String(r).trim().slice(1), 16) : 0;
    return this.setRGB((n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255);
  }
  setRGB(r, g, b) { this.r = r; this.g = g; this.b = b; return this; }
  setScalar(s) { return this.setRGB(s, s, s); }
  setHSL(h, s, l) {
    const q = l <= 0.5 ? l * (1 + s) : l + s - l * s, p = 2 * l - q;
    const f = (t) => { t = ((t % 1) + 1) % 1; return t < 1 / 6 ? p + (q - p) * 6 * t : t < 1 / 2 ? q : t < 2 / 3 ? p + (q - p) * 6 * (2 / 3 - t) : p; };
    return this.setRGB(f(h + 1 / 3), f(h), f(h - 1 / 3));
  }
  copy(c) { return this.setRGB(c.r, c.g, c.b); }
  clone() { return new Color().copy(this); }
  multiplyScalar(s) { return this.setRGB(this.r * s, this.g * s, this.b * s); }
  addScalar(s) { return this.setRGB(this.r + s, this.g + s, this.b + s); }
  convertSRGBToLinear() { const f = (v) => (v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4)); return this.setRGB(f(this.r), f(this.g), f(this.b)); }
}
// a real box: the mini view's part of the apartment
class Box3 {
  constructor(min = new Vec3(), max = new Vec3()) { this.min = min; this.max = max; }
  getCenter(v) { return v.copy(this.min).lerp(this.max, 0.5); }
  getSize(v) { return v.copy(this.max).sub(this.min); }
  isEmpty() { return !(this.max.x >= this.min.x && this.max.y >= this.min.y && this.max.z >= this.min.z); }
  /* the box of an object in the scene: its box and cylinder meshes, with their places and scales up the parents
     (rotations are left out, but a mesh turned a quarter about x — the washing machine's door — swaps its height and depth) */
  setFromObject(obj) {
    this.min.set(Infinity, Infinity, Infinity); this.max.set(-Infinity, -Infinity, -Infinity);
    const walk = (o) => {
      const g = o.geometry;
      // its own box: [lo, hi] along x, y, z — a box's, a cylinder's, or a board's edge banding's by its vertices
      let lh = null;
      if (g && Array.isArray(g.args)) {
        const a = g.args, h = g.kind === 'THREE.BoxGeometry' ? [a[0] / 2, a[1] / 2, a[2] / 2]
          : g.kind === 'THREE.CylinderGeometry' ? [Math.max(a[0], a[1]), a[2] / 2, Math.max(a[0], a[1])] : null;
        if (h && o.rotation && Math.abs(Math.sin(+o.rotation.x || 0)) > 0.5) [h[1], h[2]] = [h[2], h[1]];
        if (h) lh = h.map((v) => [-v, v]);
      }
      const band = o.userData && o.userData.band === true && g && g.attributes.position.array;
      if (Array.isArray(band) && band.length) lh = [0, 1, 2].map((i) => { const v = band.filter((_, j) => j % 3 === i); return [Math.min(...v), Math.max(...v)]; });
      if (lh) {
        const c = [0, 0, 0], s = [1, 1, 1];
        // up the real parents only (the scene's: none)
        for (let p = o; p && p.position instanceof Vec3; p = p.parent) { ['x', 'y', 'z'].forEach((k, i) => { c[i] = c[i] * p.scale[k] + p.position[k]; s[i] *= p.scale[k]; }); }
        ['x', 'y', 'z'].forEach((k, i) => { this.min[k] = Math.min(this.min[k], c[i] + lh[i][0] * s[i]); this.max[k] = Math.max(this.max[k], c[i] + lh[i][1] * s[i]); });
      }
      if (Array.isArray(o.children)) o.children.forEach(walk);
    };
    walk(obj); return this;
  }
}
const round = (v, d = 4) => +(+v).toFixed(d);

/* ---------- a small DOM: elements parsed from the page, enough for querySelector, events and attributes ---------- */
const VOID = new Set(['area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'source', 'track', 'wbr']);
const kebab = (s) => s.replace(/[A-Z]/g, (c) => '-' + c.toLowerCase());
function parseAttrs(s) {
  const a = {}, re = /([^\s=]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+)))?/g; let m;
  while ((m = re.exec(s))) a[m[1].toLowerCase()] = m[2] ?? m[3] ?? m[4] ?? '';
  return a;
}
function el(tag, attrs = {}) {
  const e = {
    tagName: tag.toUpperCase(), attrs: { ...attrs }, children: [], parentElement: null, listeners: {}, style: {},
    textContent: '', value: attrs.value ?? '', checked: 'checked' in attrs, disabled: 'disabled' in attrs,
    clientWidth: 800, clientHeight: 600, width: 300, height: 150,
    get id() { return this.attrs.id || ''; },
    get className() { return this.attrs.class || ''; }, set className(v) { this.attrs.class = String(v); },
    focus() {}, select() {}, contains(x) { for (; x; x = x.parentElement) if (x === this) return true; return false; },
    get hidden() { return 'hidden' in this.attrs; },
    set hidden(v) { if (v) this.attrs.hidden = ''; else delete this.attrs.hidden; },
    getAttribute(k) { return k in this.attrs ? this.attrs[k] : null; },
    setAttribute(k, v) { this.attrs[k] = String(v); },
    removeAttribute(k) { delete this.attrs[k]; },
    hasAttribute(k) { return k in this.attrs; },
    toggleAttribute(k, on = !(k in this.attrs)) { if (on) this.attrs[k] = ''; else delete this.attrs[k]; return on; },
    set innerHTML(h) { this.children.forEach((c) => (c.parentElement = null)); this.children = []; this._html = String(h); parseHTML(this._html, this); },
    get innerHTML() { return this._html; },   // what was last written (enough for the checks)
    appendChild(c) {
      if (c.parentElement) c.parentElement.children = c.parentElement.children.filter((x) => x !== c);
      c.parentElement = this; this.children.push(c); return c;
    },
    remove() { const p = this.parentElement; if (p) { p.children = p.children.filter((x) => x !== this); this.parentElement = null; } },
    addEventListener(t, f) { (this.listeners[t] ||= []).push(f); },
    dispatch(t, ev = {}) { (this.listeners[t] || []).forEach((f) => f({ target: this, preventDefault() {}, ...ev })); },
    click() { this.dispatch('click'); },
    querySelector(s) { return firstIn(this, (x) => matches(x, s)); },
    querySelectorAll(s) { const r = []; walkIn(this, (x) => { if (matches(x, s)) r.push(x); }); return r; },
    classList: { toggle() {}, add() {}, remove() {}, contains() { return false; } },
    getBoundingClientRect() { return { left: 0, top: 0, width: 800, height: 600 }; },
    setPointerCapture() {},
    // a canvas's 2d: what is written on it and where (drawn: {text, x, y, align}), a text 20 px a letter wide
    getContext() { const ctx = stub('ctx'), el = this; el.drawn = [];
      ctx.measureText = (t) => ({ width: String(t).length * 20 }); ctx.fillText = (text, x, y) => el.drawn.push({ text, x, y, align: ctx.textAlign });
      return ctx; },
  };
  e.dataset = new Proxy({}, {
    get: (_, k) => e.attrs['data-' + kebab(String(k))],
    set: (_, k, v) => { e.attrs['data-' + kebab(String(k))] = String(v); return true; },
  });
  return e;
}
function parseHTML(html, root = el('#root')) {
  const stack = [root];
  const re = /<!--[\s\S]*?-->|<(\/?)([a-zA-Z][\w-]*)((?:\s+[^\s=>\/]+(?:\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+))?)*)\s*(\/?)>/g;
  let m;
  while ((m = re.exec(html))) {
    if (m[0].startsWith('<!--')) continue;
    const [whole, close, tag, attrs, self] = m, t = tag.toLowerCase();
    if (close) { for (let i = stack.length - 1; i > 0; i--) if (stack[i].tagName === t.toUpperCase()) { stack.length = i; break; } continue; }
    const e = stack[stack.length - 1].appendChild(el(t, parseAttrs(attrs)));
    if (t === 'script' || t === 'style') {   // raw text up to the closing tag
      const end = html.indexOf('</' + t, re.lastIndex);
      e.text = html.slice(m.index + whole.length, end); re.lastIndex = end;
    }
    if (!VOID.has(t) && !self) stack.push(e);
  }
  return root;
}
const all = (e) => [e, ...e.children.flatMap(all)];
// e's descendants (not e), in all's order: each to f / the first that passes f (none: null) — no list of them all made
const walkIn = (e, f) => e.children.forEach((c) => { f(c); walkIn(c, f); });
const firstIn = (e, f) => { for (const c of e.children) { if (f(c)) return c; const r = firstIn(c, f); if (r) return r; } return null; };
/* a selector's parts, parsed once (selectors are few, asked over and over): a compound one → its tests [kind, …]; a list of them
   (a, b c) → for each its compounds, outermost first */
const SEL_ONE = new Map(), SEL = new Map();
const selOne = (s) => SEL_ONE.get(s) || SEL_ONE.set(s, (s.match(/#[\w-]+|\.[\w-]+|\[[^\]]+\]|^[a-z][\w-]*/g) || []).map((p) => {
  if (p[0] === '#' || p[0] === '.') return [p[0], p.slice(1)];
  if (p[0] === '[') { const [, k, v] = p.match(/^\[([\w-]+)(?:="([^"]*)")?\]$/); return ['[', k, v]; }
  return ['t', p.toUpperCase()];
})).get(s);
function matchesOne(e, s) {
  return selOne(s).every(([q, k, v]) => {
    if (q === '#') return e.attrs.id === k;
    if (q === '.') return (e.attrs.class || '').split(/\s+/).includes(k);
    if (q === '[') return k in e.attrs && (v === undefined || e.attrs[k] === v);
    return e.tagName === k;
  });
}
function matches(e, sel) {
  const alts = SEL.get(sel) || SEL.set(sel, sel.split(',').map((one) => one.trim().split(/\s+(?![^\[]*\])/))).get(sel);
  return alts.some((parts) => {
    let n = parts.length - 1;
    if (!matchesOne(e, parts[n])) return false;
    let a = e.parentElement;
    while (n > 0 && a) { if (matchesOne(a, parts[n - 1])) n--; a = a.parentElement; }
    return n === 0;
  });
}

/* tt.joints(v): the faults of the joints of view v's cabinets as they are now (texts; none — []), independent of how they are made: what each
   hole is comes from FITTINGS — a hole in a board's end (and its mate, by kind), one from a face (the cam, a hinge's cup), or one with no mate
   (a foot's insert); across a gap — a dowel alone. Every hole within its board, at whole mm (a cup aside: 22.5 off the door's edge is the hinge's own size); each in an end
   has one mate in the board it meets; a connector through two boards has its pair and its heads are clear of other boards; a cam reaches its screw;
   under each foot its holes (an insert; a glide: none, its nail clear of the holes); no two holes of a board nearer than 3 mm; a hinge's place on a side (its plate's screws carry it: pad)
   takes no board against that face and no connector's head (3 mm off); each cup in a door has its plate on the side, each plate its cup;
   a hinge is one entry (its cup and its plate's screws), of the type its cup's place says (FITTINGS.hinge.types, 2 mm off at most).
   Each hole is one fitting's of the cabinet's list (current.fits: partList): its own in the board it is given for (part), its mates in the
   other (into); its holes as FITTINGS has them.
   Page code: it goes to the page as its text */
function joints(v) {
  const AX = 'xyz', ends = [], faces = [], solo = [], thru = [], plates = [], bad = [], eq = (a, b) => Math.abs(a - b) < 1e-6;
  Object.values(FITTINGS).filter((f) => f.holes).forEach((f) => f.holes.forEach((h) => {
    const m = (f.mate || []).find((x) => x.k === h.k);
    (h.through ? thru : h.from != null ? faces : m ? ends : solo).push(h.from == null && m && !h.through ? { h, m, gap: f.gap } : h);
  }));
  // (a hinge's plate's screws: its mates, each with the hinge's place — pad)
  Object.values(FITTINGS).forEach((f) => (f.mate || []).filter((m) => m.plate).forEach((m) => plates.push(m)));
  const isPlate = (o) => o.pad && plates.find((h) => h.k === o.k && h.d === o.d && h.depth === o.depth);
  const isEnd = (o) => ends.find((e) => e.h.k === o.k && e.h.d === o.d && e.h.depth === o.depth && !o.through);
  const isSolo = (o) => !o.pad && solo.find((h) => h.k === o.k && h.d === o.d && h.depth === o.depth && !o.through);
  const isMate = (o) => ends.find((e) => e.m.k === o.k && e.m.d === o.d && (e.m.through ? o.through : !o.through && e.m.depth === o.depth));
  const isFace = (o) => faces.find((h) => h.k === o.k && h.d === o.d && h.depth === o.depth);
  const isThru = (o) => o.through && thru.find((h) => h.k === o.k && h.d === o.d);   // boards face to face: a connector through both
  const hs = tt.fur(v).current.parts.flatMap((q) => (q.holes || []).map((o) => ({ q, o, i: AX.indexOf(o.ax) })));
  const lo = (q, i) => q[AX[i] + '0'], hi = (q, i) => q[AX[i] + '1'], name = ({ q, o }) => `${q.name}: ${o.k} Ø${o.d} в [${o.at}]`;
  // the list of fittings: every hole of the boards in one entry, of its board; an entry's holes and mates as FITTINGS' (a set: each of its own)
  const { fits } = tt.fur(v).current, owner = new Map(), fname = (f) => `${FITTINGS[f.id].name} в [${f.at}]`;
  fits.forEach((f) => {
    const F = FITTINGS[f.id];
    if (!F || F.of) { bad.push('в списке крепежа не крепёж: ' + f.id); return; }
    if (F.holes.length ? !f.holes.length || f.holes.length % F.holes.length || f.holes.some((o, j) => o.k !== F.holes[j % F.holes.length].k) : f.holes.length) {
      bad.push('отверстия не по FITTINGS — ' + fname(f)); }
    if (!F.holes.length && !f.part) bad.push('без отверстий и ни в одной доске — ' + fname(f));   // (a glide: placeFeet gives it its board)
    if (f.mates.length && (f.mates.length !== (F.mate || []).length || f.mates.some((o, j) => o.k !== F.mate[j].k))) bad.push('ответные не по FITTINGS — ' + fname(f));
    if (f.mates.length !== (f.into ? (F.mate || []).length : 0)) bad.push('ответных не столько, сколько у FITTINGS — ' + fname(f));
    [[f.holes, f.part], [f.mates, f.into]].forEach(([os, q]) => os.forEach((o) => {
      if (owner.has(o)) bad.push('отверстие в двух крепежах — ' + fname(f)); owner.set(o, [f, q]);
    }));
  });
  hs.forEach((x) => {
    const w = owner.get(x.o);
    if (!w) bad.push('не в списке крепежа — ' + name(x)); else if (w[1] !== x.q) bad.push(`в списке — у другой доски (${w[1] && w[1].name}) — ` + name(x));
  });
  hs.forEach((x) => {
    const { q, o, i } = x;
    if (!isEnd(o) && !isMate(o) && !isFace(o) && !isSolo(o) && !isThru(o) && !isPlate(o)) bad.push('не из FITTINGS — ' + name(x));
    // its mouth on the face it goes in from, the drill into the board, its whole width within it, no deeper than the board
    if (!eq(o.at[i], o.s > 0 ? lo(q, i) : hi(q, i))) bad.push('устье не на грани доски — ' + name(x));
    [0, 1, 2].filter((j) => j !== i).forEach((j) => { if (o.at[j] - o.d / 2 < lo(q, j) - 1e-6 || o.at[j] + o.d / 2 > hi(q, j) + 1e-6) bad.push('выходит за доску — ' + name(x)); });
    const size = hi(q, i) - lo(q, i);
    if (o.through ? !eq(o.depth, size) : o.depth >= size) bad.push(`глубина ${o.depth} при доске ${size} — ` + name(x));
  });
  /* a hole in an end and its mate: one each, the same point, toward each other, in another board (touching it there: both mouths on faces;
     a mate with gap: that board that far off the end, the mate as far along) */
  const pairs = new Set();
  hs.filter((x) => isEnd(x.o)).forEach((x) => {
    const e = isEnd(x.o), m = hs.filter((y) => y.q !== x.q && y.o.ax === x.o.ax && y.o.s === -x.o.s
      && y.o.at.every((v, j) => eq(v, x.o.at[j] - (j === x.i ? x.o.s * (y.o.gap || 0) : 0)))
      && y.o.k === e.m.k && y.o.d === e.m.d && (e.m.through ? y.o.through : y.o.depth === e.m.depth));
    if (m.length !== 1) bad.push(`ответных ${m.length} — ` + name(x)); else pairs.add(m[0]);
  });
  hs.filter((x) => isMate(x.o) && !pairs.has(x)).forEach((x) => bad.push('ответное без отверстия в торце — ' + name(x)));
  // a gap between the end and the other board: only a fitting that may cross one (FITTINGS: gap — a dowel)
  hs.filter((x) => x.o.gap && !(isMate(x.o) || {}).gap).forEach((x) => bad.push(`через зазор ${x.o.gap} мм — не шкант — ` + name(x)));
  // a connector through two boards face to face: in one and the other, the same point, the same line, toward each other (a pair, no more)
  hs.filter((x) => isThru(x.o)).forEach((x) => {
    const n = hs.filter((y) => y.q !== x.q && isThru(y.o) && y.o.k === x.o.k && y.o.ax === x.o.ax && y.o.s === -x.o.s && y.o.at.every((v, j) => eq(v, x.o.at[j]))).length;
    if (n !== 1) bad.push(`сквозь вторую доску: ${n} — ` + name(x));
    // its head (or its screw's) on the board's far face: no other board stands against that face over it
    const far = x.o.at[x.i] + x.o.s * x.o.depth, r = (isThru(x.o).head || x.o.d) / 2;
    tt.fur(v).current.parts.filter((b) => b !== x.q && eq(x.o.s > 0 ? lo(b, x.i) : hi(b, x.i), far)
      && [0, 1, 2].filter((j) => j !== x.i).every((j) => lo(b, j) < x.o.at[j] + r - 1e-6 && x.o.at[j] - r + 1e-6 < hi(b, j)))
      .forEach((b) => bad.push(`шляпка ложится на «${b.name}» — ` + name(x)));
  });
  /* a hinge's place (pad: a box flat on the side's face, on its axis i): no other board against that face over it, no head on that face
     over it — a connector's, or a confirmat's (flush, but under the plate all the same: the far mouth of its hole through the board) — 3 mm off */
  const near3 = (a, b) => [0, 1, 2].every((j) => a[j][0] < b[j][1] + 3 - 1e-6 && b[j][0] < a[j][1] + 3 - 1e-6);
  const padOf = new Map();
  hs.filter((x) => isPlate(x.o)).forEach((x) => padOf.set(x.q.name + JSON.stringify(x.o.pad), x));
  padOf.forEach(({ q, o, i }) => {
    const f = o.pad[i][0], pn = `место петли ${q.name} на ${o.pad[1].join('–')}`;
    tt.fur(v).current.parts.filter((b) => b !== q && (eq(lo(b, i), f) || eq(hi(b, i), f))
      && [0, 1, 2].filter((j) => j !== i).every((j) => lo(b, j) < o.pad[j][1] + 3 - 1e-6 && o.pad[j][0] < hi(b, j) + 3 - 1e-6))
      .forEach((b) => bad.push(`доска «${b.name}» на месте петли — ${pn}`));
    hs.filter((x) => (isThru(x.o) || x.o.through && isMate(x.o)) && x.o.ax === AX[i] && eq(x.o.at[i] + x.o.s * x.o.depth, f)).forEach((x) => {
      const r = ((isThru(x.o) || {}).head || (isMate(x.o) || { m: {} }).m.head || x.o.d) / 2, hb = [0, 1, 2].map((j) => (j === i ? [f, f] : [x.o.at[j] - r, x.o.at[j] + r]));
      if (near3(hb, o.pad)) bad.push(`шляпка на месте петли — ${name(x)}, ${pn}`);
    });
  });
  /* a hinge is its cup in a door and its plate on the side the door hangs on: the plate's place at the cup's height, from the door's inner
     face (the cup's mouth) into the carcass, its side's face no farther than 50 across the door from the cup (on the door's hinge edge,
     not the other one). One plate for each cup, one cup for each plate */
  const cupsOf = new Map([...padOf.values()].map((x) => [x, 0]));
  hs.filter((x) => x.o.k === 'cup' && isFace(x.o)).forEach((c) => {
    const ps = [...padOf.values()].filter(({ o, i }) => i !== c.i && i !== 1 && eq((o.pad[1][0] + o.pad[1][1]) / 2, c.o.at[1])
      && o.pad[c.i].some((v) => eq(v, c.o.at[c.i])) && Math.abs(o.pad[i][0] - c.o.at[i]) <= 50);
    if (ps.length !== 1) bad.push(`монтажных планок у чашки: ${ps.length} — ` + name(c)); else cupsOf.set(ps[0], cupsOf.get(ps[0]) + 1);
  });
  cupsOf.forEach((n, { q, o }) => { if (n !== 1) bad.push(`чашек у монтажной планки: ${n} — место петли ${q.name} на ${o.pad[1].join('–')}`); });
  /* a hinge — one entry of the list: its cup and its plate's screws, the plate at its cup as above; its type (FITTINGS.hinge.types) the
     nearest to where its cup is (its middle off the side's face), no farther than 2 (what a hinge's adjustment takes) */
  fits.filter((f) => f.id === 'hinge').forEach((f) => {
    const c = f.holes[0], o = f.mates[0];
    if (!c || !o) { bad.push(`петля без ${c ? 'монтажной планки' : 'чашки'} — ` + fname(f)); return; }
    const ci = AX.indexOf(c.ax), gi = AX.indexOf(o.ax), off = (c.at[gi] - o.pad[gi][0]) * -o.s, T = FITTINGS.hinge.types;
    if (gi === ci || gi === 1 || !eq((o.pad[1][0] + o.pad[1][1]) / 2, c.at[1]) || !o.pad[ci].some((v) => eq(v, c.at[ci])) || off <= 0 || off > 50) {
      bad.push('монтажная планка не у своей чашки — ' + fname(f)); return; }
    const k = Object.keys(T).sort((a, b) => Math.abs(T[a].cup - off) - Math.abs(T[b].cup - off))[0];
    if (Math.abs(T[k].cup - off) > 2 + 1e-6) bad.push(`петля ни одного типа: чашка в ${off} от бока — ` + fname(f));
    else if (f.type !== k) bad.push(`тип петли «${f.type}», а по чашке — «${k}» — ` + fname(f));
  });
  /* the feet: each in the list (a fitting of FITTINGS' feet right there); its holes (a foot's insert) up into the board standing on it, right
     over it, as many as its kind has (a glide: none); what it drives in with no hole (a glide's nail: footDriven) — in that board, whole
     (within its box, short of its top), FOOT_WALL off its holes */
  const { feet, FL } = tt.fur(v).current, over = (o, [fx, fz]) => o.ax === 'y' && o.s === 1 && eq(o.at[0], fx) && eq(o.at[1], FL) && eq(o.at[2], fz);
  hs.filter((x) => isSolo(x.o) && !feet.some((ft) => over(x.o, ft))).forEach((x) => bad.push('не над ножкой — ' + name(x)));
  feet.forEach((ft) => {
    const f = fits.find((f) => FITTINGS[f.id].feet && eq(f.at[0], ft[0]) && eq(f.at[1], FL) && eq(f.at[2], ft[1]));
    if (!f) { bad.push(`ножка [${ft}] не в списке крепежа`); return; }
    const n = hs.filter((x) => isSolo(x.o) && over(x.o, ft)).length;
    if (n !== FITTINGS[f.id].holes.length) bad.push(`под ножкой [${ft}] отверстий: ${n}`);
    footDriven(f.id, f.at).forEach((o) => { const q = f.part;
      if (!q || !eq(q.y0, FL) || o.at[0] - o.d / 2 < q.x0 || o.at[0] + o.d / 2 > q.x1 || o.at[2] - o.d / 2 < q.z0 || o.at[2] + o.d / 2 > q.z1
        || o.depth >= q.y1 - q.y0) bad.push(`${o.k} ножки [${ft}] не в доске над ней`);
      else if ((q.holes || []).some((h) => holesMeet(h, o, FOOT_WALL))) bad.push(`${o.k} ножки [${ft}] у отверстия — ${q.name}`);
    });
  });
  // a cam reaches its screw: across the board to the screw's axis, along it over the screw's end; one screw for each cam
  const ownScrew = new Map();
  hs.filter((x) => x.o.k === 'cam' && isFace(x.o)).forEach((c) => {
    const sc = hs.filter((x) => x.q === c.q && x.o.k === 'screw' && isEnd(x.o) && x.i !== c.i).filter((x) => {
      const k = 3 - x.i - c.i, t = (c.o.at[x.i] - x.o.at[x.i]) * x.o.s, dd = (x.o.at[c.i] - c.o.at[c.i]) * c.o.s;
      return t - c.o.d / 2 < x.o.depth && t + c.o.d / 2 > 0 && dd >= 0 && dd <= c.o.depth && Math.abs(c.o.at[k] - x.o.at[k]) <= (c.o.d - x.o.d) / 2;
    });
    if (sc.length !== 1) bad.push(`эксцентрик достаёт стяжек: ${sc.length} — ` + name(c)); else ownScrew.set(c, sc[0]);
  });
  /* no two holes of a board run into each other or leave less than 3 mm between them (as boxes d × d × depth: touching is one hole),
     but a cam and its screw. One from a face (a cam, a cup) is round: across its axis the other's box no nearer to its circle than that.
     A sunk head (a confirmat's: FITTINGS' mate head, sink) is a hole of its own there: head × head × sink at the far mouth */
  const box = ({ o, i }) => [0, 1, 2].map((j) => (j === i ? [o.at[j], o.at[j] + o.s * o.depth].sort((a, b) => a - b) : [o.at[j] - o.d / 2, o.at[j] + o.d / 2]));
  const boxes = (x) => { const m = (isMate(x.o) || { m: {} }).m, far = x.o.at[x.i] + x.o.s * x.o.depth;
    return m.sink ? [box(x), box({ i: x.i, o: { at: x.o.at.map((v, j) => (j === x.i ? far : v)), s: -x.o.s, depth: m.sink, d: m.head } })] : [box(x)]; };
  const near = (A, B, j) => A[j][0] < B[j][1] + 3 - 1e-6 && B[j][0] < A[j][1] + 3 - 1e-6;
  const nearRound = (c, B) => near(box(c), B, c.i)
    && Math.hypot(...[0, 1, 2].filter((j) => j !== c.i).map((j) => Math.max(B[j][0] - c.o.at[j], 0, c.o.at[j] - B[j][1]))) < c.o.d / 2 + 3 - 1e-6;
  hs.forEach((a, ia) => hs.forEach((b, ib) => {
    if (ib <= ia || a.q !== b.q || ownScrew.get(a) === b || ownScrew.get(b) === a) return;
    const As = boxes(a), Bs = boxes(b);
    if (isFace(a.o) ? Bs.some((B) => nearRound(a, B)) : isFace(b.o) ? As.some((A) => nearRound(b, A))
      : As.some((A) => Bs.some((B) => [0, 1, 2].every((j) => near(A, B, j)))))
      bad.push(`пересекаются или ближе 3 мм — ${name(a)} и ${b.o.k} Ø${b.o.d} в [${b.o.at}]`);
  }));
  hs.filter((x) => x.o.k !== 'cup' && !x.o.at.every(Number.isInteger)).forEach((x) => bad.push('не в целых мм — ' + name(x)));
  return bad;
}

/* tt.shapes(v): the faults of the shapes of view v's cabinets' fittings (fittingShape: furniture/shapes.js; texts, none — []): each kind of FITTINGS
   (a set aside) has its shape, each fitting of the list its bodies, each body a board of its to go with; a body that sits in the holes (in) —
   wholly within them (its holes and mates, the gap a dowel crosses, a confirmat's sunk head), any other — within them or in no board.
   Its points: a cylinder's axis and 8 round it (a hexagon's — at its flats; as its profile goes, a thread's — its core) every mm along it,
   a box's 5 × 5 × 5; the boards looked at for those out of the holes — only those their box reaches (the first of them in order, as of all).
   Page code */
function shapes(v) {
  const AX = 'xyz', e = 1e-6, bad = [], { parts, fits } = tt.fur(v).current;
  Object.keys(FITTINGS).filter((k) => !FITTINGS[k].of && !FIT_SHAPE[k]).forEach((k) => bad.push('крепёж без формы — ' + k));
  const inHole = (p, o) => { const i = AX.indexOf(o.ax), t = (p[i] - o.at[i]) * o.s;if (t < -e || t > o.depth + e) return false;
    const j = (i + 1) % 3, k = (i + 2) % 3, u = p[j] - o.at[j], w = p[k] - o.at[k], r = o.d / 2 + e; return u * u + w * w <= r * r; };
  const inBoard = (p, q) => q.x0 + e < p[0] && p[0] < q.x1 - e && q.y0 + e < p[1] && p[1] < q.y1 - e && q.z0 + e < p[2] && p[2] < q.z1 - e;
  // the boards (in order) the box of points ps reaches
  const near = (ps) => { const lo = [0, 1, 2].map((j) => Math.min(...ps.map((p) => p[j]))), hi = [0, 1, 2].map((j) => Math.max(...ps.map((p) => p[j])));
    return parts.filter((q) => [0, 1, 2].every((j) => q[AX[j] + '0'] + e < hi[j] && lo[j] < q[AX[j] + '1'] - e)); };
  const ring = [[0, 0], ...[...Array(8)].map((_, q) => [Math.cos(q * Math.PI / 4), Math.sin(q * Math.PI / 4)])];
  const pts = (b) => {
    const r = [];
    if (b.kind === 'box') { const g = ([a, c]) => [0, 0.25, 0.5, 0.75, 1].map((u) => a + (c - a) * u);
      g(b.box[0]).forEach((x) => g(b.box[1]).forEach((y) => g(b.box[2]).forEach((z) => r.push([x, y, z])))); return r; }
    const i = AX.indexOf(b.ax), [j0, j1] = [0, 1, 2].filter((j) => j !== i), k = (b.n ? Math.cos(Math.PI / b.n) : 1) * 0.99;
    // its Ø t along it: a thread's core (cut), else as its profile goes (at a step — the wider)
    const P = b.prof || [[0, b.d], [b.len, b.d]];
    const D = (t) => { if (b.cut) return b.cut; let m = 0;
      for (let q = 1; q < P.length; q++) { const [t0, d0] = P[q - 1], [t1, d1] = P[q]; if (t < t0 - e || t > t1 + e) continue;
        m = Math.max(m, t1 - t0 > e ? d0 + (d1 - d0) * Math.min(1, Math.max(0, (t - t0) / (t1 - t0))) : Math.max(d0, d1)); }
      return m; };
    const n = Math.max(2, Math.ceil(b.len));
    for (let a = 0; a <= n; a++) { const t = b.len * a / n, R = D(t) / 2 * k;
      ring.forEach(([u, w]) => { const p = [...b.at]; p[i] += b.s * t; p[j0] += u * R; p[j1] += w * R; r.push(p); }); }
    return r;
  };
  fits.forEach((f) => {
    const F = FITTINGS[f.id], fname = `${F.name} в [${f.at}]`, mate = (m) => (F.mate || []).find((x) => x.k === m.k) || {};
    const voids = [...f.holes, ...f.mates, ...f.mates.filter((m) => m.gap).map((m) => ({ at: m.at, ax: m.ax, s: -m.s, d: m.d, depth: m.gap })),
      ...f.mates.filter((m) => mate(m).sink).map((m) => ({ at: m.at.map((c, j) => (j === AX.indexOf(m.ax) ? c + m.s * m.depth : c)), ax: m.ax, s: -m.s,
        d: mate(m).head, depth: mate(m).sink }))];
    const bs = fittingShape(f, fits);
    if (!bs.length && FIT_SHAPE[f.id]) bad.push('без тел — ' + fname);
    bs.forEach((b) => {
      if (!f[b.on]) bad.push(`${b.k}: ни с какой доской (${b.on}) — ` + fname);
      const out = pts(b).filter((p) => !voids.some((o) => inHole(p, o)));
      if (b.in && out.length) { bad.push(`${b.k}: вне отверстий — ` + fname); return; }
      // (one making its own way, no hole — a glide's nail: in its own board, in none of its holes; in no other board)
      if (b.driven) { const q0 = f[b.on], hs = (q0 && q0.holes) || [];
        if (!out.some((p) => q0 && inBoard(p, q0))) bad.push(`${b.k}: не в своей доске — ` + fname);
        if (out.some((p) => hs.some((o) => inHole(p, o)))) bad.push(`${b.k}: в отверстии доски — ` + fname);
        const q = near(out).find((q) => q !== q0 && out.some((p) => inBoard(p, q))); if (q) bad.push(`${b.k}: в доске «${q.name}» — ` + fname); return; }
      const q = out.length && near(out).find((q) => out.some((p) => inBoard(p, q)));
      if (q) bad.push(`${b.k}: в доске «${q.name}» — ` + fname);
    });
  });
  return bad;
}

/* ---------- helpers in the page for checks' p.run code: tt ----------
   tt.fur(v): the furniture of view v (the kitchen by default); tt.item(k, v) / tt.items(k, v): its extra groups (kitchen appl, bath sani) with userData[k] true;
   tt.meshes(g, fn) / tt.parts(g, fn): the meshes in g's subtree that have a part q passing fn(q, o) / their parts;
   tt.find(g, fn): the first object in g's subtree that passes fn; tt.box(ps, 'xzy'): [min, max] of the parts on those axes in that order;
   tt.mm(v): metres → whole mm; tt.doors(g or [g…]): the furniture's doors on those groups; tt.joints(v), tt.shapes(v): above;
   tt.assembly(v): the faults of the order view v's cabinet is put together in (assembly.of: order.js; [] — none);
   tt.lay(v): the laid-out boards' group of view v's cabinet («Раскладка»: common.js, roomLayout; none — undefined); tt.boards(v) — its
   boards (not the fittings' heaps, outlines…), tt.board(v, name) — the one of them named so, tt.heapAt(o) — where board o lies in its
   heap now (at rest the heaps close, put together — spread: common.js, layFrame);
   tt.bands(g): what is wrong with the edge banding of g's LDSP boards (furniture/parts.js: bandGeo), [] — nothing: each has its strips, one an
   edge of its p.band (none — none), within the board and out to each banded edge,
   the board under them BAND smaller across each banded edge, the strips' outsides BAND·tan BAND_BEVEL short of its faces;
   tt.fitSeen(v): view v's cabinets' fitting meshes and holes (furniture/parts.js: buildParts — userData.fit, hole; not the layout's), shown or
   not — fit, hole: the rest's, offFit, offHole: those that go with a front's (userData.offFront), each [shown or not, once each]; n — how
   many of each; off — the kinds of those bodies that go with a front (sorted, once each), cams — how many cams' housings among them;
   tt.snap(c, ps, v): the camera c of a picture of parts ps (furniture/shot.js: boardSnap) — [the way it is from their box's middle, the
   way view v's persp() has it] (unit vectors, 6 places; the stub's matrices none: the room's axes, MM) */
const PAGE_KIT = `var tt={
  fur:(v='kitchen')=>VIEWS[v].furniture(),
  item:(k,v)=>tt.fur(v).extra.children.find(o=>o.userData[k]===true),
  items:(k,v)=>tt.fur(v).extra.children.filter(o=>o.userData[k]===true),
  meshes:(g,fn)=>{const r=[];const w=o=>{const q=o.userData&&o.userData.part;if(q&&fn(q,o))r.push(o);(o.children||[]).forEach(w);};w(g);return r;},
  parts:(g,fn)=>tt.meshes(g,fn).map(o=>o.userData.part),
  find:(g,fn)=>{let r=null;const w=o=>{if(!r&&fn(o))r=o;(o.children||[]).forEach(w);};w(g);return r;},
  box:(ps,axes='xyz')=>[...axes].flatMap(a=>[Math.min(...ps.map(q=>q[a+'0'])),Math.max(...ps.map(q=>q[a+'1']))]),
  mm:v=>Math.round(v*1000),
  snap:(c,ps,v)=>{const b=tt.box(ps),u=w=>{const n=Math.hypot(...w);return w.map(x=>+(x/n).toFixed(6));},[th,ph]=VIEWS[v].persp();
    return [u([c.x,c.y,c.z].map((x,j)=>x/MM-(b[2*j]+b[2*j+1])/2)),u([Math.sin(ph)*Math.sin(th),Math.cos(ph),Math.sin(ph)*Math.cos(th)])];},
  assembly:v=>assembly.of(tt.fur(v).current).errors,
  lay:v=>tt.fur(v).model.children.find(o=>o.userData.layout===true),
  boards:v=>tt.lay(v).children.filter(o=>o.userData.lay),
  board:(v,n)=>tt.boards(v).find(o=>o.userData.part.name===n),
  heapAt:o=>o.parent.userData.heapAt(o),
  doors:(gs,v)=>{gs=Array.isArray(gs)?gs:[gs];return tt.fur(v).doors.filter(x=>gs.includes(x.g.parent));},
  bands:(g)=>{const bad=[],r=v=>Math.round(v*1e4)/1e4;
    tt.meshes(g,q=>q.mat==='carcass'||q.mat==='front').forEach(o=>{
      const q=o.userData.part,b=o.children.find(c=>c.userData.band===true),s=[q.x1-q.x0,q.y1-q.y0,q.z1-q.z0],t=s.indexOf(Math.min(...s));
      if(q.band&&!q.band.length){if(b)bad.push('кромка на детали без кромочных торцов — '+q.name);return;}
      if(!b){bad.push('без кромки — '+q.name);return;}
      const sd=bandSides(q,t),a=b.geometry.attributes.position.array.map(v=>v*1000),ax=i=>a.filter((_,j)=>j%3===i);
      if(a.length/3!==30*(q.band||[0,0,0,0]).length)bad.push('полос кромки не столько, сколько кромочных торцов — '+q.name);
      const lo=[0,1,2].map(i=>Math.min(...ax(i))),hi=[0,1,2].map(i=>Math.max(...ax(i))),h=s.map(v=>v/2);
      if([0,1,2].some(i=>r(lo[i])<-r(h[i])||r(hi[i])>r(h[i])))bad.push('кромка за пределами детали — '+q.name);
      if([0,1,2].some(i=>i!==t&&((sd[i][0]&&r(lo[i])!==-r(h[i]))||(sd[i][1]&&r(hi[i])!==r(h[i])))))bad.push('кромка не до торца детали — '+q.name);
      if(o.geometry.args.some((v,i)=>r(v*1000)!==r(s[i]-BAND*(sd[i][0]+sd[i][1]))))bad.push('плита под кромкой не того размера — '+q.name);
      const out=[];for(let j=0;j<a.length;j+=3)if([0,1,2].some(i=>i!==t&&sd[i][a[j+i]>0?1:0]&&r(Math.abs(a[j+i]))===r(h[i])))out.push(Math.abs(a[j+t]));
      if(r(Math.max(...out))!==r(h[t]-BAND*Math.tan(BAND_BEVEL*Math.PI/180)))bad.push('скос кромки не тот — '+q.name);});
    return bad;},
  fitSeen:v=>{const o={fit:[],hole:[],offFit:[],offHole:[]},ks=new Set();let cams=0;
    tt.fur(v).model.children.filter(g=>!g.userData.layout).forEach(g=>tt.meshes(g,()=>true).forEach(b=>b.children.forEach(c=>{const u=c.userData;
      const k=u.fit?'fit':u.hole?'hole':null;if(!k)return;o[u.offFront?(u.fit?'offFit':'offHole'):k].push(c.visible);
      if(u.fit&&u.offFront)u.fits.forEach(x=>{ks.add(x.k);if(x.k==='case')cams++;});})));
    const r={n:{},off:[...ks].sort().join(' '),cams};Object.entries(o).forEach(([k,a])=>{r[k]=[...new Set(a)];r.n[k]=a.length;});return r;},
};tt.joints=${joints};tt.shapes=${shapes};`;

/* ---------- run a page's inline scripts in one context, like a browser does ---------- */
function runPage(html, { hash = '', storage = new Map(), parentWin = {}, reduce = false } = {}) {
  const doc = parseHTML(html), docEl = el('html'), frames = [], clock = { t: 0 };
  const document = {
    documentElement: docEl, fonts: undefined,
    getElementById: (id) => (doc.attrs.id === id ? doc : firstIn(doc, (x) => x.attrs.id === id)),
    querySelector: (s) => doc.querySelector(s), querySelectorAll: (s) => doc.querySelectorAll(s),
    createElement: (t) => el(t),
    listeners: {}, addEventListener(t, f) { (this.listeners[t] ||= []).push(f); },
  };
  // a key pressed or let go on the page (e.code: 'KeyW', 'Space'…), as the browser sends it to the document
  const key = (type, code, ev = {}) => (document.listeners[type] || []).forEach((f) => f({ code, key: code, target: doc, preventDefault() {}, ...ev }));
  const localStorage = {
    getItem: (k) => (storage.has(k) ? storage.get(k) : null), setItem: (k, v) => storage.set(k, String(v)),
    removeItem: (k) => storage.delete(k),
  };
  const THREE = stub('THREE'); THREE.Vector3 = Vec3; THREE.Box3 = Box3; THREE.Color = Color; THREE.Quaternion = Quat; THREE.Matrix4 = Mat4;
  // what the page writes to the console kept, not printed (the shadows' line: engine.js updateDebug); its warnings and errors printed
  const logs = [], pageConsole = { ...console, log: (...a) => logs.push(a.join(' ')) };
  const win = {
    THREE, document, localStorage, console: pageConsole, setTimeout, clearTimeout, Math, JSON,
    performance: { now: () => clock.t },   // page time moves only with tick(): 16 ms a frame
    devicePixelRatio: 1, location: { hash }, innerWidth: 1280, innerHeight: 800,
    matchMedia: (q) => ({ matches: reduce && q.includes('reduce'), addEventListener() {} }),
    getComputedStyle: () => ({ getPropertyValue: () => ' #cccccc ' }),
    requestAnimationFrame: (f) => frames.push(f),
    MutationObserver: class { observe() {} }, ResizeObserver: class { observe() {} },
    Image: class { set src(v) {} }, navigator: {},
    TextDecoder, structuredClone, Blob, Response, CompressionStream, atob,   // the .b3d writer (viewer/src/bz.js, maker.js; atob: b3dThumb)
  };
  const wl = {};
  win.addEventListener = (t, f) => (wl[t] ||= []).push(f);
  win.dispatch = (t) => (wl[t] || []).forEach((f) => f({}));
  win.window = win; win.parent = { location: { hash }, ...DECOR_PARENT, ...parentWin };   // pages take the decors from the shell
  const ctx = vm.createContext(win);
  all(doc).filter((x) => x.tagName === 'SCRIPT' && !x.attrs.src).forEach((s, i) => vm.runInContext(s.text, ctx, { filename: `script#${i}` }));
  vm.runInContext(PAGE_KIT, ctx, { filename: 'tt' });
  // n frames of ms each; a flight between views takes 0.85 s, so fly() lets it finish
  const tick = (n = 3, ms = 16) => { for (let i = 0; i < n; i++) { clock.t += ms; const q = frames.splice(0); q.forEach((f) => f()); } };
  const fly = () => tick(60);
  // run(code): an expression in the page, its value back through JSON. code — a string, or a function written as page code:
  // it goes to the page as its text, so it sees the page (tt, VIEWS…) and nothing of the check; what it needs from the check — args (JSON)
  const run = (code, ...args) => {
    const src = typeof code === 'function' ? `(${code})(...${JSON.stringify(args)})` : code;
    const s = vm.runInContext('JSON.stringify(' + src + ')', ctx); return s === undefined ? undefined : JSON.parse(s);
  };
  return { ctx, doc, document, storage, logs, tick, fly, key, run };
}

/* ---------- the built file ---------- */
const root = path.join(__dirname, '..', '..');
// the decor library the shell carries (pages read it from their parent through the bridge)
const decorsCtx = vm.createContext({});
vm.runInContext(fs.readFileSync(path.join(root, 'src/decors.js'), 'utf8'), decorsCtx);
const rawEggerCat = JSON.parse(fs.readFileSync(path.join(root, 'egger/catalog.json'), 'utf8'));
const slimEggerImgs = Object.fromEntries(Object.entries(rawEggerCat.images).map(([k, v]) => {
  const o = {};
  if (v.decor && v.decor.file) o.decor = v.decor.file;
  if (v.plate && v.plate.file) o.plate = v.plate.file;
  if (v.plate_js && v.plate_js.file) o.plateJs = v.plate_js.file;
  if (v.thumb && v.thumb.file) o.thumb = v.thumb.file;
  return [k, o];
}));
const DECOR_PARENT = Object.assign(
  Object.fromEntries(['PHOTO_GAIN', 'DECORS', 'PALETTE_WOOD', 'PALETTE_UNI'].map((k) => [k, decorsCtx[k]])),
  { EGGER_CATALOG: { ...rawEggerCat, images: slimEggerImgs } },
);
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
// the app's page comes in pieces (APP_PARTS, build.js: the shell's loading bar fills as they come), glued by the shell's main script
const PAGES = { app: [...html.matchAll(/^(?:var APP_PARTS=\[|APP_PARTS\.push\()(".*")[\])];$/gm)].map((m) => JSON.parse(m[1])).join('') };
const checks = [];
/* what smoke.js asks, set before the parts load: grep — only the checks whose name has this text (any case); dry — names only, nothing
   run (--list); time — the ms of each into times (--time); pick — only the checks of these numbers (each check's: seen, as it comes,
   any grep or pick — in a part-process its part's alone: smoke.js). found — in dry, each one's {i: its number, name, alone}.
   check(name, fn, {alone}): alone — a long one (seconds): smoke.js runs it in a process of its own, the rest of its part together.
   a check may be async (returns a Promise): smoke.js waits for all of them (pending) before it says ok */
const run = { grep: "", dry: false, time: false, pick: null, seen: 0, found: [] }, times = [], pending = [];
const check = (name, fn, o = {}) => {
  const i = run.seen++;
  if (run.grep && !name.toLowerCase().includes(run.grep)) return;
  if (run.pick && !run.pick.includes(i)) return;
  if (run.dry) run.found.push({ i, name, alone: !!o.alone });
  const t = process.hrtime.bigint(), took = () => run.time && times.push([name, Number(process.hrtime.bigint() - t) / 1e6]);
  const r = run.dry ? null : fn(); checks.push(name);
  if (r && typeof r.then === 'function') pending.push(Promise.resolve(r).then(took, (e) => { e.message = `${name}: ${e.message}`; throw e; }));
  else took();
};

// a slider of the plan's wall sizes moved to v, as the browser does it
const slide = (p, k, v) => { const s = p.document.querySelector(`[data-size="${k}"]`); s.value = String(v); s.dispatch('input'); };

const kitchenWalls = 'wallLines.map(l=>({id:l.w.id,r:l.w.r,fade:fadeSide(l.w,VIEWS.kitchen)}))';
const vec = (p, v) => p.run(`[${v}.x,${v}.y,${v}.z]`).map((x) => round(x));

// a piece of a wall in the flight: its scale and place (the first piece of that wall standing on the floor)
const piece = (p, id) => p.run(`(w=>({sx:w.m.scale.x, sy:w.m.scale.y, sz:w.m.scale.z, z:w.m.position.z, visible:w.m.visible}))(wallParts.find(w=>w.id==="${id}"&&w.b===0))`);
const near = (a, b, msg) => assert.ok(Math.abs(a - b) < 1e-3, `${msg}: ${a} ≠ ${b}`);

const bathWalls = 'wallLines.map(l=>({id:l.w.id,r:l.w.r,fade:fadeSide(l.w,VIEWS.bath)}))';
const hallWalls = 'wallLines.map(l=>({id:l.w.id,r:l.w.r,fade:fadeSide(l.w,VIEWS.hall)}))';
// the hall's mezzanine in two boxes (one is what it starts with), for what checks them (page p)
const twoBoxes = (p) => { const e = p.document.querySelector('#h-tMezzOne'); e.checked = false; e.dispatch('change'); };

module.exports = { fs, stub, Vec3, Box3, Quat, round, VOID, kebab, parseAttrs, el, parseHTML, all, matchesOne, matches, runPage, root, decorsCtx, DECOR_PARENT,
  html, PAGES, checks, check, run, times, pending, slide, kitchenWalls, vec, piece, near, bathWalls, hallWalls, twoBoxes, path, vm, assert };
