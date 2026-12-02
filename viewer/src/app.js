import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { parseBazis, describe, chainLoops, loopArea, segPoints, segLength, TYPE_NAMES } from './parser.js';

const $ = s => document.querySelector(s);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fmt = (v, d = 0) => Number(v).toLocaleString('ru-RU', { maximumFractionDigits: d, minimumFractionDigits: d });

// ---------- colours ----------
const probe = document.createElement('i'); probe.style.display = 'none'; document.body.append(probe);
const css = n => { probe.style.color = `var(${n})`; return getComputedStyle(probe).color; };
const MAT_RULES = [
  [/бел|white|альпийск|снежн/i, '#f3f1ec'], [/антрацит|черн|графит|black/i, '#3d3f42'], [/т[её]мно-?сер/i, '#55585c'],
  [/сер|7036|grey|gray|алюмин|серебр|аноди/i, '#b9bcbf'], [/венге/i, '#4d3527'], [/орех|nut|табак/i, '#8a5c3c'],
  [/вишн/i, '#9c4b30'], [/бук/i, '#d2a272'], [/ясен/i, '#d9c4a0'], [/дуб|oak/i, '#c59c6d'], [/сосн|клен|берез/i, '#e2c99a'],
  [/хдф|двп|hdf/i, '#c9b394'], [/стал|металл|steel|хром|никел|цинк/i, '#aeb3b9'], [/бежев|крем|ваниль|слонов/i, '#e8dcc3'],
];
const PALETTE = ['#dcd8cf', '#cdd5d9', '#e3dccd', '#d3c7b3', '#c8d1c4', '#d9d0d7', '#d6cfb5'];
const hash = s => { let h = 7; for (const c of s) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h; };
const colorFor = (name, tcolor) => {
  for (const [re, c] of MAT_RULES) if (re.test(name)) return c;
  if (tcolor != null && tcolor > 0) { const r = tcolor & 255, g = (tcolor >> 8) & 255, b = (tcolor >> 16) & 255; return `rgb(${r},${g},${b})`; }
  return PALETTE[hash(name) % PALETTE.length];
};

// ---------- three setup ----------
const stage = $('#view');
const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: false });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
stage.prepend(renderer.domElement);
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(32, 1, 1, 100000);
const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true; controls.dampingFactor = 0.12; controls.screenSpacePanning = true;
scene.add(new THREE.HemisphereLight(0xffffff, 0x8a8478, 1.6));
const sun = new THREE.DirectionalLight(0xffffff, 1.5); camera.add(sun); sun.position.set(0.4, 0.8, 0.2); scene.add(camera);

const edgeMat = new THREE.LineBasicMaterial({ color: 0x1a1a1a, transparent: true, opacity: 0.55 });
const buttMat = new THREE.LineBasicMaterial({ color: 0xe4002b });
const holeMat = new THREE.MeshBasicMaterial({ color: 0xe4002b });
const frameMat = new THREE.LineDashedMaterial({ color: 0x777777, dashSize: 14, gapSize: 9 });
const selMat = new THREE.MeshStandardMaterial({ color: 0xe4002b, roughness: 0.6, emissive: 0x5a0010 });
const matCache = new Map();
const surfMat = (color, metal) => {
  const k = color + metal;
  if (!matCache.has(k)) matCache.set(k, new THREE.MeshStandardMaterial({ color: new THREE.Color(color), roughness: metal ? 0.45 : 0.82, metalness: metal ? 0.35 : 0, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1, side: THREE.DoubleSide }));
  return matCache.get(k);
};

function applyTheme() {
  frameMat.color.set(css('--mute') || '#777');
}
const themeObs = new MutationObserver(applyTheme); themeObs.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', applyTheme);

// ---------- state ----------
let model = null;            // THREE.Group
let roots = [];              // described nodes
let byUid = new Map();       // uid -> {node, group, meshes[]}
let pickables = [];
let anims = [];
let selected = null;
const opts = { panels: true, hw: true, holes: false, edges: true, butts: false, frame: false, xray: false };

// ---------- build ----------
function panelGeometry(n) {
  const loops = chainLoops(n.segs);
  if (!loops.length) return null;
  loops.sort((a, b) => Math.abs(loopArea(b)) - Math.abs(loopArea(a)));
  const shape = new THREE.Shape(loops[0].map(p => new THREE.Vector2(p[0], p[1])));
  for (const l of loops.slice(1)) shape.holes.push(new THREE.Path(l.map(p => new THREE.Vector2(p[0], p[1]))));
  const g = new THREE.ExtrudeGeometry(shape, { depth: n.thick, bevelEnabled: false, curveSegments: 1 });
  let xs = loops[0].map(p => p[0]), ys = loops[0].map(p => p[1]);
  const w = Math.max(...xs) - Math.min(...xs), h = Math.max(...ys) - Math.min(...ys);
  n.size = [Math.max(w, h), Math.min(w, h)];
  n.area = (Math.abs(loopArea(loops[0])) - loops.slice(1).reduce((s, l) => s + Math.abs(loopArea(l)), 0)) / 1e6;
  return g;
}

function buttLines(n) {
  const pts = [];
  for (const b of n.butts) {
    const s = n.segs[b.elem]; if (!s || s.t === '?') continue;
    b.length = segLength(s);
    for (const z of [0.3, n.thick - 0.3]) { const p = segPoints(s); for (let i = 1; i < p.length; i++) pts.push(p[i - 1][0], p[i - 1][1], z, p[i][0], p[i][1], z); }
  }
  if (!pts.length) return null;
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
  const l = new THREE.LineSegments(g, buttMat); l.userData.kind = 'butts'; return l;
}

function addMesh(group, geo, mat, n, kind) {
  const m = new THREE.Mesh(geo, mat); m.userData = { node: n, kind, base: mat }; group.add(m); pickables.push(m);
  const e = new THREE.LineSegments(new THREE.EdgesGeometry(geo, 28), edgeMat); e.userData.kind = 'edges'; e.raycast = () => {}; group.add(e);
  byUid.get(n.uid).meshes.push(m);
  return m;
}

function build(n, parentInfo) {
  const g = new THREE.Group();
  if (n.trans) { g.position.set(n.trans.x, n.trans.y, n.trans.z); g.quaternion.set(n.trans.qx, n.trans.qy, n.trans.qz, n.trans.qw).normalize(); }
  const info = { node: n, group: g, meshes: [], parent: parentInfo }; byUid.set(n.uid, info);
  if ((n.type === 4002 || n.type === 2004) && n.segs.length) {
    const geo = panelGeometry(n);
    if (geo) {
      n.color = colorFor(n.mat || n.name);
      addMesh(g, geo, surfMat(n.color, n.type === 2004), n, 'panels');
      const bl = n.butts.length ? buttLines(n) : null; if (bl) g.add(bl);
    }
  } else if (n.type === 3001) {
    for (const m of n.mesh || []) {
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(m.pos, 3));
      geo.setAttribute('normal', new THREE.BufferAttribute(m.nor, 3));
      const c = colorFor(m.name, n.color);
      addMesh(g, geo, surfMat(c, /стал|металл|хром/i.test(m.name)), n, 'hw');
    }
    if (n.holes?.length) {
      const hg = new THREE.Group(); hg.userData.kind = 'holes';
      for (const h of n.holes) {
        if (!(h.r > 0) || !(h.depth > 0)) continue;
        const d = new THREE.Vector3(...h.d).normalize();
        const c = new THREE.Mesh(new THREE.CylinderGeometry(h.r, h.r, h.depth, 14), holeMat);
        c.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d);
        c.position.set(...h.p).addScaledVector(d, h.depth / 2);
        c.raycast = () => {}; hg.add(c);
      }
      g.add(hg);
    }
  } else if (n.type === 1001 && n.depth === 0 && n.box && /габарит/i.test(n.name)) {
    const [W, H, D] = n.box;
    const b = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(W || 1, H || 1, D || 1)), frameMat);
    b.position.set(W / 2, H / 2, D / 2); b.computeLineDistances(); b.userData.kind = 'frame'; g.add(b);
  }
  let holder = g;
  if (n.anim) { holder = new THREE.Group(); g.add(holder); anims.push({ n, holder }); }
  for (const c of n.children) holder.add(build(c, info));
  return g;
}

function setupAnims() {
  for (const a of anims) {
    const A = new THREE.Vector3(...a.n.anim.a), B = new THREE.Vector3(...a.n.anim.b);
    a.A = A; a.axis = B.clone().sub(A); a.len = a.axis.length(); a.axis.normalize();
    if (a.n.anim.type === 1) {
      const box = new THREE.Box3().setFromObject(a.holder); const c = box.getCenter(new THREE.Vector3());
      a.holder.updateWorldMatrix(true, false);
      const local = a.holder.worldToLocal(c.clone());
      const test = local.clone().sub(A).applyAxisAngle(a.axis, 0.1).add(A);
      const parent = a.holder.parent; parent.updateWorldMatrix(true, false);
      const dz = test.clone().applyMatrix4(a.holder.matrixWorld).z - c.z;
      a.sign = dz >= 0 ? 1 : -1;
      a.max = Math.abs(a.axis.y) > 0.7 ? THREE.MathUtils.degToRad(95) : THREE.MathUtils.degToRad(45);
    }
  }
}
function setOpen(t) {
  for (const a of anims) {
    const m = new THREE.Matrix4();
    if (a.n.anim.type === 1) {
      m.makeTranslation(a.A.x, a.A.y, a.A.z).multiply(new THREE.Matrix4().makeRotationAxis(a.axis, a.sign * a.max * t)).multiply(new THREE.Matrix4().makeTranslation(-a.A.x, -a.A.y, -a.A.z));
    } else m.makeTranslation(a.axis.x * a.len * t, a.axis.y * a.len * t, a.axis.z * a.len * t);
    a.holder.matrix.copy(m); a.holder.matrixAutoUpdate = false; a.holder.matrixWorldNeedsUpdate = true;
  }
}

function applyOpts() {
  if (!model) return;
  model.traverse(o => {
    const k = o.userData.kind;
    if (k === 'edges') o.visible = opts.edges;
    else if (k === 'butts') o.visible = opts.butts;
    else if (k === 'holes') o.visible = opts.holes;
    else if (k === 'frame') o.visible = opts.frame;
    else if (k === 'panels' || k === 'hw') {
      o.visible = opts[k];
    }
  });
  for (const m of matCache.values()) { m.transparent = opts.xray; m.opacity = opts.xray ? 0.28 : 1; m.depthWrite = !opts.xray; m.needsUpdate = true; }
  for (const b of document.querySelectorAll('[data-opt]')) b.setAttribute('aria-pressed', opts[b.dataset.opt]);
}

// ---------- camera ----------
const VIEWS = { iso: [1, 0.75, 1.35], front: [0, 0, 1], top: [0, 1, 0.0001], left: [-1, 0, 0], right: [1, 0, 0], back: [0, 0, -1] };
function fit(dir = VIEWS.iso, target) {
  const box = new THREE.Box3();
  (target || model)?.traverse(o => { if (o.isMesh && o.visible) box.expandByObject(o); });
  if (box.isEmpty() && model) box.setFromObject(model);
  if (box.isEmpty()) return;
  const c = box.getCenter(new THREE.Vector3()), r = box.getSize(new THREE.Vector3()).length() / 2;
  const dist = r / Math.sin(THREE.MathUtils.degToRad(camera.fov / 2)) * (camera.aspect < 1 ? 1.25 / camera.aspect : 1.05);
  camera.near = Math.max(0.5, dist / 200); camera.far = dist * 20; camera.updateProjectionMatrix();
  camera.position.copy(c).add(new THREE.Vector3(...dir).normalize().multiplyScalar(dist));
  controls.target.copy(c); controls.update();
}

function resize() {
  const w = stage.clientWidth, h = stage.clientHeight;
  renderer.setSize(w, h, false); camera.aspect = w / Math.max(h, 1); camera.updateProjectionMatrix();
}
const ro = new ResizeObserver(resize); ro.observe(stage);
renderer.setAnimationLoop(() => { controls.update(); renderer.render(scene, camera); });

// ---------- selection ----------
function select(uid, focus) {
  if (selected != null) for (const m of collectMeshes(selected)) m.material = m.userData.base;
  selected = uid;
  document.querySelectorAll('.tree .row.on').forEach(r => r.classList.remove('on'));
  if (uid == null) { renderCard(null); return; }
  for (const m of collectMeshes(uid)) m.material = selMat;
  const row = document.querySelector(`.tree .row[data-uid="${uid}"]`);
  if (row) { let p = row.parentElement; while (p && !p.classList.contains('tree')) { if (p.tagName === 'DETAILS') p.open = true; p = p.parentElement; } row.classList.add('on'); row.scrollIntoView({ block: 'nearest' }); }
  renderCard(byUid.get(uid));
  if (focus) fit(camera.position.clone().sub(controls.target).toArray(), byUid.get(uid).group);
}
function collectMeshes(uid) {
  const out = []; const info = byUid.get(uid); if (!info) return out;
  info.group.traverse(o => { if (o.isMesh && o.userData.base) out.push(o); }); return out;
}
const ray = new THREE.Raycaster(); let down = null;
renderer.domElement.addEventListener('pointerdown', e => { down = [e.clientX, e.clientY]; });
renderer.domElement.addEventListener('pointerup', e => {
  if (!down || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 4) return;
  const r = renderer.domElement.getBoundingClientRect();
  ray.setFromCamera(new THREE.Vector2((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1), camera);
  const hit = ray.intersectObjects(pickables.filter(m => isShown(m)), false)[0];
  select(hit ? hit.object.userData.node.uid : null);
});
renderer.domElement.addEventListener('dblclick', () => { if (selected != null) select(selected, true); });
const isShown = o => { while (o) { if (!o.visible) return false; o = o.parent; } return true; };

// ---------- side panel ----------
function path(info) { const p = []; let i = info.parent; while (i) { p.unshift(i.node.name); i = i.parent; } return p; }
function renderCard(info) {
  const el = $('#card');
  if (!info) { el.innerHTML = '<p class="hint">Нажмите на деталь в модели или в списке, чтобы увидеть её размеры и материал. Двойной щелчок — приблизить.</p>'; return; }
  const n = info.node, rows = [];
  rows.push(['Тип', TYPE_NAMES[n.type] || `Объект ${n.type}`]);
  if (n.size) rows.push(['Размер', `${fmt(n.size[0], 1)} × ${fmt(n.size[1], 1)} мм`]);
  if (n.thick && n.type === 4002) rows.push(['Толщина', `${fmt(n.thick, 1)} мм`]);
  if (n.type === 2004) rows.push(['Длина', `${fmt(n.thick, 1)} мм`]);
  if (n.mat) rows.push(['Материал', n.mat]);
  if (n.area) rows.push(['Площадь', `${fmt(n.area, 3)} м²`]);
  if (n.butts?.length) {
    const g = {}; for (const b of n.butts) { const k = b.sign || b.mat || 'кромка'; g[k] = (g[k] || 0) + (b.length || 0); }
    rows.push(['Кромка', Object.entries(g).map(([k, v]) => `${k}: ${fmt(v)} мм`).join('; ') + ` (${n.butts.length} ст.)`]);
  }
  if (n.mesh) rows.push(['Сетка', `${fmt(n.mesh.reduce((s, m) => s + m.pos.length / 9, 0))} треуг., ${n.mesh.map(m => m.name).join(', ')}`]);
  if (n.holes?.length) rows.push(['Отверстия', n.holes.map(h => `⌀${fmt(h.r * 2, 1)}×${fmt(h.depth, 1)}`).join(', ')]);
  if (n.children.length) rows.push(['Состав', `${countDeep(n)} объектов`]);
  if (n.anim) rows.push(['Анимация', n.anim.type === 1 ? 'поворот' : 'выдвижение']);
  const p = path(info);
  el.innerHTML = `<h3>${esc(n.name)}</h3>${p.length ? `<p class="path">${p.map(esc).join(' › ')}</p>` : ''}<dl>${rows.map(([k, v]) => `<dt>${esc(k)}</dt><dd>${esc(v)}</dd>`).join('')}</dl>`;
}
const countDeep = n => n.children.reduce((s, c) => s + 1 + countDeep(c), 0);

function treeHTML(list, lvl) {
  return list.filter(n => n.type !== 1001 && n.type !== 9000 && !(n.type === 3001 && !n.mesh?.length)).map(n => {
    const kids = n.children.filter(c => c.type !== 1001 && c.type !== 9000);
    const label = `<span class="row${n.type === 3001 ? ' hw' : ''}" data-uid="${n.uid}"><input type="checkbox" checked aria-label="Показывать" data-vis="${n.uid}"><span class="nm">${esc(n.name)}</span>${n.type === 4002 ? `<span class="tag">${fmt(n.thick)}</span>` : ''}</span>`;
    return kids.length ? `<details${lvl < 1 ? ' open' : ''}><summary>${label}</summary><div class="kids">${treeHTML(kids, lvl + 1)}</div></details>` : `<div class="leaf">${label}</div>`;
  }).join('');
}

function spec() {
  const panels = new Map(), hw = new Map(), mats = new Map(), butts = new Map();
  const walk = n => {
    if ((n.type === 4002 || n.type === 2004) && n.size) {
      const L = n.type === 2004 ? n.thick : n.size[0], W = n.type === 2004 ? n.size[0] : n.size[1], T = n.type === 2004 ? n.size[1] : n.thick;
      const k = [n.name, fmt(L), fmt(W), fmt(T, 1), n.mat].join('|');
      const e = panels.get(k) || { name: n.name, L, W, T, mat: n.mat, color: n.color, n: 0 }; e.n++; panels.set(k, e);
      if (n.type === 4002) { const m = mats.get(n.mat) || { area: 0, n: 0, color: n.color, thick: n.thick }; m.area += n.area || 0; m.n++; mats.set(n.mat, m); }
      for (const b of n.butts || []) { const k2 = b.mat || b.sign; butts.set(k2, (butts.get(k2) || 0) + (b.length || 0)); }
    }
    if (n.type === 3001) hw.set(n.name, (hw.get(n.name) || 0) + 1);
    n.children.forEach(walk);
  };
  roots.forEach(walk);
  return { panels: [...panels.values()].sort((a, b) => b.L * b.W - a.L * a.W), hw: [...hw.entries()].sort((a, b) => b[1] - a[1]), mats: [...mats.entries()], butts: [...butts.entries()] };
}

function renderSide(file, name) {
  const s = spec();
  const frame = roots.find(n => n.type === 1001 && n.box);
  let dims;
  if (frame) dims = frame.box; else { const b = new THREE.Box3().setFromObject(model).getSize(new THREE.Vector3()); dims = [b.x, b.y, b.z]; }
  const nPanels = s.panels.reduce((a, p) => a + p.n, 0), nHw = s.hw.reduce((a, h) => a + h[1], 0);
  $('#title').textContent = file.name || name;
  $('#kind').textContent = file.fileType === 3 ? 'Фрагмент' : file.fileType === 1 ? 'Изделие' : `Тип ${file.fileType}`;
  $('#meta').textContent = `${name} · Базис ${file.version}`;
  $('#thumb').src = file.thumbnail ? URL.createObjectURL(new Blob([file.thumbnail], { type: 'image/png' })) : '';
  $('#thumb').hidden = !file.thumbnail;
  $('#dims').innerHTML = ['ширина', 'высота', 'глубина'].map((k, i) => `<div><b>${fmt(dims[i])}</b><span>${k}</span></div>`).join('');
  $('#counts').textContent = `Габариты в мм · ${nPanels} ${plural(nPanels, 'деталь', 'детали', 'деталей')} · ${nHw} ед. фурнитуры · ${fmt(s.mats.reduce((a, m) => a + m[1].area, 0), 2)} м² плиты`;
  $('#tree').innerHTML = treeHTML(roots, 0) || '<p class="hint">В модели нет объектов.</p>';
  $('#spec').innerHTML = `
    <h4>Детали</h4><div class="scroll"><table class="tbl"><thead><tr><th>Деталь</th><th>Длина</th><th>Ширина</th><th>Толщ.</th><th>Шт</th></tr></thead><tbody>
    ${s.panels.map(p => `<tr><td><i class="sw" style="background:${p.color}"></i>${esc(p.name)}<small>${esc(p.mat)}</small></td><td>${fmt(p.L)}</td><td>${fmt(p.W)}</td><td>${fmt(p.T, 1)}</td><td>${p.n}</td></tr>`).join('')}</tbody></table></div>
    <h4>Материалы</h4><div class="scroll"><table class="tbl"><thead><tr><th>Плита</th><th>Деталей</th><th>м²</th></tr></thead><tbody>
    ${s.mats.map(([k, m]) => `<tr><td><i class="sw" style="background:${m.color}"></i>${esc(k)}</td><td>${m.n}</td><td>${fmt(m.area, 3)}</td></tr>`).join('')}
    ${s.butts.map(([k, v]) => `<tr><td><i class="sw edge"></i>${esc(k)}</td><td>кромка</td><td>${fmt(v / 1000, 2)} м</td></tr>`).join('')}</tbody></table></div>
    <h4>Фурнитура</h4><div class="scroll"><table class="tbl"><thead><tr><th>Наименование</th><th>Шт</th></tr></thead><tbody>
    ${s.hw.map(([k, v]) => `<tr><td>${esc(k)}</td><td>${v}</td></tr>`).join('') || '<tr><td colspan="2">Нет</td></tr>'}</tbody></table></div>
    <button id="copy" class="btn wide" type="button">Скопировать спецификацию для Excel</button>`;
  lastSpec = s;
}
let lastSpec = null;
const plural = (n, a, b, c) => { const m = n % 10, h = n % 100; return m === 1 && h !== 11 ? a : m >= 2 && m <= 4 && (h < 10 || h >= 20) ? b : c; };

$('#side').addEventListener('change', e => {
  const uid = e.target.dataset?.vis; if (uid == null) return;
  const info = byUid.get(+uid); if (info) info.group.visible = e.target.checked;
  e.target.closest('details, .leaf')?.querySelectorAll('[data-vis]').forEach(c => { c.checked = e.target.checked; });
});
$('#side').addEventListener('click', async e => {
  if (e.target.matches('[data-vis]')) { e.stopPropagation(); return; }
  const row = e.target.closest('.row');
  if (row) { if (e.target.closest('summary') && e.detail === 1 && selected === +row.dataset.uid) return; select(+row.dataset.uid); }
  if (e.target.id === 'copy' && lastSpec) {
    const L = [['Деталь', 'Материал', 'Длина', 'Ширина', 'Толщина', 'Кол-во'].join('\t'), ...lastSpec.panels.map(p => [p.name, p.mat, Math.round(p.L), Math.round(p.W), p.T, p.n].join('\t')), '', ['Фурнитура', 'Кол-во'].join('\t'), ...lastSpec.hw.map(h => h.join('\t'))];
    try { await navigator.clipboard.writeText(L.join('\n')); e.target.textContent = 'Скопировано'; } catch { e.target.textContent = 'Браузер не дал доступ к буферу'; }
    setTimeout(() => { e.target.textContent = 'Скопировать спецификацию для Excel'; }, 1800);
  }
});
$('#side').addEventListener('dblclick', e => { const row = e.target.closest('.row'); if (row && !e.target.matches('input')) select(+row.dataset.uid, true); });
for (const t of document.querySelectorAll('[role=tab]')) t.addEventListener('click', () => {
  document.querySelectorAll('[role=tab]').forEach(x => x.setAttribute('aria-selected', x === t));
  document.querySelectorAll('[role=tabpanel]').forEach(p => { p.hidden = p.id !== t.getAttribute('aria-controls'); });
});

// ---------- toolbar ----------
document.querySelectorAll('[data-opt]').forEach(b => b.addEventListener('click', () => { opts[b.dataset.opt] = !opts[b.dataset.opt]; applyOpts(); }));
document.querySelectorAll('[data-view]').forEach(b => b.addEventListener('click', () => fit(VIEWS[b.dataset.view])));
$('#open').addEventListener('input', e => setOpen(e.target.value / 100));

// ---------- loading ----------
function clear() {
  if (model) { scene.remove(model); model.traverse(o => { if (o.geometry) o.geometry.dispose(); }); }
  model = null; byUid = new Map(); pickables = []; anims = []; selected = null;
}
async function load(u8, name) {
  $('#err').hidden = true;
  let file;
  try { file = await parseBazis(u8); roots = describe(file); }
  catch (e) { $('#err').textContent = `Не удалось прочитать «${name}»: ${e.message}`; $('#err').hidden = false; return; }
  clear();
  model = new THREE.Group(); for (const n of roots) model.add(build(n, null));
  scene.add(model); model.updateMatrixWorld(true); setupAnims();
  $('#animbox').hidden = !anims.length; $('#open').value = 0; setOpen(0);
  applyOpts(); applyTheme(); resize(); fit();
  renderSide(file, name); renderCard(null);
  document.body.classList.add('loaded');
}
async function loadFile(f) { $('#err').hidden = true; load(new Uint8Array(await f.arrayBuffer()), f.name); }
$('#file').addEventListener('change', e => { if (e.target.files[0]) loadFile(e.target.files[0]); e.target.value = ''; });
addEventListener('dragover', e => { e.preventDefault(); document.body.classList.add('drag'); });
addEventListener('dragleave', e => { if (e.target === document.documentElement || !e.relatedTarget) document.body.classList.remove('drag'); });
addEventListener('drop', e => { e.preventDefault(); document.body.classList.remove('drag'); const f = e.dataTransfer.files[0]; if (f) loadFile(f); });

const sample = document.getElementById('sample')?.textContent.trim();
if (sample) { const bin = atob(sample); const u8 = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i); load(u8, 'тумбаВан.b3d'); }
window.__viewer = { fit, select, opts, applyOpts, setOpen };
