// Приложение: страницы, «Планировка», размеры стен, шкафы на плане, торцы стен, shell.
const { el, all, matches, runPage, html, PAGES, check, slide, near, assert } = require('./harness');

check('страницы в index.html', () => {
  assert.deepStrictEqual(Object.keys(PAGES), ['app']);
  Object.entries(PAGES).forEach(([k, p]) => {
    assert.ok(!/<script src="js\//.test(p), k + ': js/ module left as a link');
    assert.ok(!/<!--include /.test(p), k + ': include left in the page');
  });
});

check('приложение: на узком экране сцена во всю ширину, без скруглений', () => {
  const css = PAGES.app.match(/@media \(max-width:900px\)\{([\s\S]*?)\n\}/)[1];
  const viewer = css.match(/\.viewer\{([^}]*)\}/)[1];
  assert.match(viewer, /border-radius:0/);
  assert.match(viewer, /margin-left:calc\(-1\*max\(16px,env\(safe-area-inset-left,0px\)\)\)/, 'out over the page padding on the left');
  assert.match(viewer, /margin-right:calc\(-1\*max\(16px,env\(safe-area-inset-right,0px\)\)\)/, 'and on the right');
  assert.ok(PAGES.app.includes('padding-left:max(16px,env(safe-area-inset-left,0px));padding-right:max(16px,env(safe-area-inset-right,0px))'), 'the same padding as the page has');
});

check('приложение: «Планировка» открывается', () => {
  const p = runPage(PAGES.app, { hash: '#plan' }); p.tick();
  const r = p.run('({view, n:Object.keys(VIEWS), lines:wallLines.length, parts:wallParts.length, fade:VIEWS.plan.fade, vs:VS.plan, doors:doors.map(d=>d.g.visible)})');
  assert.strictEqual(r.view, 'plan');
  assert.deepStrictEqual(r.n, ['plan', 'kitchen', 'bath', 'hall', 'walk']);
  assert.deepStrictEqual(r.doors, [true, true], 'both doors on the plan');
  assert.strictEqual(r.lines, 13, 'all 13 walls on the plan (with the shower step)');
  assert.strictEqual(r.parts, 27, 'wall pieces (20) + window parts (7)');
  assert.deepStrictEqual(r.fade, { entry: '-z', rightOuter: '+x', leftOuter: '-x', window: '+z' });
  assert.deepStrictEqual(JSON.parse(JSON.stringify(r.vs)), { Wm: 'auto', Wh: 100, dm: 'closed', furn: true, fcut: false, dims: false, names: true, floors: true });
  const panel = p.document.querySelector('[data-panel="plan"]'), shared = p.document.getElementById('shared');
  assert.strictEqual(panel.hidden, false, 'plan panel shown');
  assert.ok(matches(shared, '[data-panel="plan"] [data-shared-slot] #shared') && !shared.hidden, 'light and wall colour in the plan panel');
  assert.strictEqual(panel.querySelector('[data-wh-out]').textContent, '100%');
});

check('приложение: виды стен «Контуры» (edges) и «Следы» (feet) во всех панелях; сохранённый режим без своей кнопки — по умолчанию', () => {
  const storage = new Map([['apt-view-plan-v1', JSON.stringify({ Wm: 'outline', Wh: 60 })], ['apt-view-bath-v1', JSON.stringify({ Wm: 'skeleton' })]]);
  const p = runPage(PAGES.app, { hash: '#plan', storage }); p.tick();
  ['plan', 'kitchen', 'bath', 'hall', 'walk'].forEach((id) => assert.ok(p.document.querySelector(`[data-panel="${id}"] [data-wm="feet"]`), `${id}: «Следы»`));
  assert.strictEqual(PAGES.app.split('<button data-wm="feet" aria-pressed="false">Следы</button>').length - 1, 5, 'signed «Следы» in all five');
  assert.strictEqual(PAGES.app.split('<button data-wm="edges" aria-pressed="false">Контуры</button>').length - 1, 5, 'signed «Контуры» in all five');
  assert.ok(!/Скелет/.test(PAGES.app), 'no «Скелет» left');
  // 'outline' («Следы» now 'feet') and 'skeleton' («Контуры» now 'edges'): no buttons for them now, the views take their defaults;
  // the rest of a saved view stays
  assert.deepStrictEqual(p.run('[VS.plan.Wm, VS.plan.Wh, VS.bath.Wm]'), ['auto', 60, 'auto']);
});

check('приложение: настройки вида и общие настройки сохраняются отдельно', () => {
  const storage = new Map();
  let p = runPage(PAGES.app, { hash: '#plan', storage }); p.tick();
  const panel = p.document.querySelector('[data-panel="plan"]');
  panel.querySelector('[data-wm="row"]').click();
  assert.strictEqual(panel.querySelector('[data-wh-out]').textContent, '10%');
  panel.querySelector('[data-dm="open"]').click();
  const dims = panel.querySelector('#pDims'); dims.checked = true; dims.dispatch('change');
  const furn = panel.querySelector('#pFurn'); furn.checked = false; furn.dispatch('change');
  p.document.querySelector('[data-wc="greige"]').click();
  const az = p.document.getElementById('Laz'); az.value = '12'; az.dispatch('input');
  p.tick();
  assert.deepStrictEqual(JSON.parse(storage.get('apt-view-plan-v1')), { Wm: 'row', Wh: 100, dm: 'open', furn: false, fcut: false, dims: true, names: true, floors: true });
  assert.deepStrictEqual(JSON.parse(storage.get('apt-shared-v1')), { wc: 'greige', light: { az: 12, el: 45, i: 100, a: 100 }, edge: true, fly: true,
    fov: { orbit: 35, walk: 62 }, open: { wc: true, light: true, cam: true } });
  assert.ok(![...storage.keys()].some((k) => k.startsWith('apt-plan-view')), 'no old plan keys written');
  // reopened: everything comes back
  p = runPage(PAGES.app, { hash: '#plan', storage }); p.tick();
  const r = p.run('({wm:VS.plan.Wm, dm:VS.plan.dm, wc:S.wc, az:S.light.az, open:doors.every(d=>d.t===d.max)})');
  assert.deepStrictEqual({ ...r }, { wm: 'row', dm: 'open', wc: 'greige', az: 12, open: true });
  assert.strictEqual(p.document.getElementById('pFurn').checked, false, 'no cabinets on the plan, as left');
});

check('приложение: кнопки камеры плана двигают камеру', () => {
  const p = runPage(PAGES.app, { hash: '#plan' }); p.tick();
  p.document.querySelector('[data-cam="top"]').click();
  const r = p.run('({theta:goal.theta, phi:goal.phi, r:goal.r})');
  assert.strictEqual(r.phi, 0.0005);
  assert.ok(Number.isFinite(r.r) && r.r > 5 && r.r < 30, 'distance ' + r.r);
});

/* the camera's checks below. frame: the camera at its goal — where it stands (C) and its axes: right (k), up (u), back (b).
   under: the camera put at its goal (r from its target, if given), a surface under the cursor at P — side to the right, up,
   depth along the view, from the camera. inFrame: P in the frame's axes, from the camera. */
const frame = (p) => {
  const g = p.run(() => { const C = goalPosition(); return { t: goal.theta, f: goal.phi, C: [C.x, C.y, C.z] }; }), { t, f } = g;
  const b = [Math.sin(f) * Math.sin(t), Math.cos(f), Math.sin(f) * Math.cos(t)], k = [Math.cos(t), 0, -Math.sin(t)];
  return { C: g.C, k, b, u: [b[1] * k[2] - b[2] * k[1], b[2] * k[0] - b[0] * k[2], b[0] * k[1] - b[1] * k[0]] };
};
const under = (p, side, up, depth, r) => {
  p.run((r) => { if (r) goal.r = r; cam.theta = goal.theta; cam.phi = goal.phi; cam.r = goal.r; cam.target.copy(goalT); }, r);
  const { C, k, u, b } = frame(p), P = [0, 1, 2].map((i) => C[i] - b[i] * depth + k[i] * side + u[i] * up);
  return p.run((P) => { const v = new THREE.Vector3(...P); ray.intersectObjects = () => [{ object: { visible: true, material: {} }, point: v }]; return v; }, P);
};
const inFrame = (p, P) => { const { C, k, u, b } = frame(p), v = [P.x - C[0], P.y - C[1], P.z - C[2]]; return [k, u, b].map((a) => a[0] * v[0] + a[1] * v[1] + a[2] * v[2]); };
const mouse = (p, type, x, y, button = 0) => p.document.getElementById('c').dispatch(type, { pointerId: 1, clientX: x, clientY: y, button, pointerType: 'mouse' });
const wheel = (p) => p.document.getElementById('c').dispatch('wheel', { deltaY: -100, clientX: 300, clientY: 200 });
const drag = (p, button = 0) => { mouse(p, 'pointerdown', 300, 200, button); mouse(p, 'pointermove', 360, 240); mouse(p, 'pointerup', 360, 240, button); };
const xyz = (a, b, msg) => ['x', 'y', 'z'].forEach((k, i) => near(Array.isArray(a) ? a[i] : a[k], Array.isArray(b) ? b[i] : b[k], msg + ', ' + k));

check('камера: вращение, как в SketchUp, — вокруг точки под курсором (она стоит на месте на экране); мимо всего — вокруг центра экрана', () => {
  const p = runPage(PAGES.app, { hash: '#plan' }); p.tick();
  const P = under(p, 0.7, -0.4, 3), g0 = p.run(() => [goal.theta, goal.phi]), s0 = inFrame(p, P);
  drag(p);
  const g1 = p.run(() => [goal.theta, goal.phi]);
  assert.ok(Math.abs(g1[0] - g0[0]) > 0.3 && Math.abs(g1[1] - g0[1]) > 0.2, 'the view turned');
  xyz(inFrame(p, P), s0, 'P in the camera\'s frame');
  // nothing under the cursor: about the target, as before
  const t0 = p.run(() => { ray.intersectObjects = () => []; return goalT.clone(); });
  drag(p);
  xyz(p.run(() => goalT), t0, 'the target stays');
});

check('камера: нажатие ставит точку камеры на ось взгляда на глубину предмета под курсором; колесо подходит к нему до 0,1 м', () => {
  const p = runPage(PAGES.app, { hash: '#plan' }); p.tick();
  const state = () => p.run(() => ({ r: goal.r, cr: cam.r, T: goalT.clone(), cT: cam.target.clone() }));
  // a press (the right button: the pan): the camera stays, r is P's depth, the camera's target with its goal's
  under(p, 0.5, -0.3, 2.5, 6);
  const C0 = frame(p).C;
  mouse(p, 'pointerdown', 300, 200, 2); mouse(p, 'pointerup', 300, 200, 2);
  const s = state();
  xyz(frame(p).C, C0, 'the camera stays');
  near(s.r, 2.5, 'the goal\'s r: P\'s depth'); near(s.cr, 2.5, 'the camera\'s r'); xyz(s.T, s.cT, 'the target with its goal\'s');
  // the wheel toward a far thing, r at its limit before: it comes nearer
  const dist = (P) => { const C = frame(p).C; return Math.hypot(C[0] - P.x, C[1] - P.y, C[2] - P.z); };
  let P = under(p, 0.4, 0.2, 4, 0.3);
  const d0 = dist(P);
  wheel(p);
  assert.ok(dist(P) < d0 - 0.3, 'nearer to the far thing: ' + d0 + ' → ' + dist(P));
  // a thing 0.25 m off: the wheel comes up to it, to 0.1 m and no nearer
  P = under(p, 0.02, 0, 0.25, 5);
  for (let i = 0; i < 30; i++) wheel(p);
  near(dist(P), 0.1, 'up to 0.1 m');
  // a thing nearer than 0.1 m: the wheel in does not push the camera back
  P = under(p, 0.02, 0, 0.06, 5);
  const e0 = dist(P);
  wheel(p);
  assert.ok(dist(P) <= e0 + 1e-9, 'not pushed back: ' + e0 + ' → ' + dist(P));
});

check('камера, отладка: точка, луч в мини-виде и «До точки» — с нажатия до отпускания (на схваченном предмете) и на миг после колеса', () => {
  const p = runPage(PAGES.app, { hash: '#plan' }); p.tick();
  p.document.getElementById('camBtn').click();
  // drag: the point, the ray and the distance; rest: the distance and a faint ray to what is under the cursor; off: none of them
  const shown = () => p.run(() => { updateDebug(); const d = /До точки/.test(distEl.innerHTML);
    const s = pivot.visible && viewLine.visible && d ? 'drag' : !pivot.visible && viewLine.visible && viewLine.material.opacity < 1 && d ? 'rest'
      : !pivot.visible && !viewLine.visible && !d ? 'off' : '?';
    return { s, at: pivot.position.clone(), opacity: viewLine.material.opacity }; });
  assert.strictEqual(shown().s, 'off', 'nothing at rest');
  [0, 2].forEach((button) => {   // the orbit, the pan
    const P = under(p, 0.6, -0.2, 2.5);
    mouse(p, 'pointerdown', 300, 200, button);
    let g = shown(); assert.strictEqual(g.s, 'drag', 'from the press, button ' + button); xyz(g.at, P, 'on the grabbed thing');
    assert.strictEqual(g.opacity, 1, 'the ray full');
    mouse(p, 'pointermove', 360, 240);
    g = shown(); assert.strictEqual(g.s, 'drag', 'while it moves, button ' + button); if (!button) xyz(g.at, P, 'the orbit\'s pivot');
    mouse(p, 'pointerup', 360, 240, button);
    assert.strictEqual(shown().s, 'rest', 'the button let go: what is under the cursor, button ' + button);
  });
  // a long press holds a door (the camera stays): nothing shown
  under(p, 0.6, -0.2, 2.5); mouse(p, 'pointerdown', 300, 200);
  p.run(() => { held = { d: doors[0], dir: 1 }; }); assert.strictEqual(shown().s, 'off', 'a door held');
  mouse(p, 'pointerup', 300, 200);
  const P = under(p, 0.4, 0.2, 4);
  wheel(p);
  const g = shown(); assert.strictEqual(g.s, 'drag', 'after the wheel'); xyz(g.at, P, 'where it zooms');
  p.tick(60); assert.strictEqual(shown().s, 'rest', 'a moment later: back to what is under the cursor');
});

check('камера, отладка: в мини-виде плоскость пола режет корпус, луч и пирамиду (выше оранжевое, ниже серое), за предметами они бледные', () => {
  const p = runPage(PAGES.app, { hash: '#plan' }); p.tick();
  p.document.getElementById('camBtn').click();
  /* each part's four (the part itself first, the rest its children): the colour, the side its shader drops (a fragment above or below
     y = 0), the same geometry, the depth test, see-through, drawn before or after, the opacity */
  const parts = () => p.run(() => { updateDebug(); return [camBody, viewLine, frus, frusFill].map((o) => o.userData.dbgAll.map((m) => {
    const sh = { vertexShader: '#include <project_vertex>', fragmentShader: 'void main() {' }; m.material.onBeforeCompile(sh);
    const c = m.material.color, drop = /if\(vFloorY([<>])0\.\)discard/.exec(sh.fragmentShader);
    return { col: [c.r, c.g, c.b].map((v) => Math.round(v * 255)).join(), drop: drop && drop[1], y: /vFloorY=\(modelMatrix\*/.test(sh.vertexShader),
      key: m.material.customProgramCacheKey(), geo: m.geometry === o.geometry, kid: m === o || m.parent === o, depth: m.material.depthTest,
      clear: !!m.material.transparent, write: m.material.depthWrite !== false, order: m.renderOrder - o.renderOrder,
      op: typeof m.material.opacity === 'number' ? m.material.opacity : 1 }; })); });   // not set: 1, as THREE's
  const orange = { col: '255,106,0', drop: '<', y: true, key: 'floorAbove', geo: true, kid: true }, grey = { ...orange, col: '140,140,140', drop: '>', key: 'floorBelow' };
  const faint = { depth: false, clear: true, write: false, order: -20 };
  const strip = (x, keep) => Object.fromEntries(Object.entries(x).filter(([k]) => keep.includes(k)));
  const floor = Object.keys(orange), fk = Object.keys(faint);
  parts().forEach((four, i) => {
    assert.deepStrictEqual(four.map((m) => strip(m, floor)), [orange, grey, orange, grey], 'part ' + i + ': the floor cuts each');
    assert.deepStrictEqual(four.slice(2).map((m) => strip(m, fk)), [faint, faint], 'part ' + i + ': the faint ones through everything, first');
    assert.deepStrictEqual(four.slice(0, 2).map((m) => [m.depth, m.order]), [[true, 0], [true, 0]], 'part ' + i + ': the seen ones hide behind things');
    assert.ok(four.every((m) => Math.abs(m.op - four[0].op * (four.indexOf(m) > 1 ? 0.25 : 1)) < 1e-9), 'part ' + i + ': the faint ones a quarter as opaque');
  });
  assert.strictEqual(parts()[3][0].op, 0.08, 'the frustum\'s fill');
  // the ray: full on a drag, fainter at rest — all four
  under(p, 0.6, -0.2, 2.5); mouse(p, 'pointerdown', 300, 200);
  assert.deepStrictEqual(parts()[1].map((m) => m.op), [1, 1, 0.25, 0.25], 'the ray full on a drag');
  mouse(p, 'pointerup', 300, 200); assert.deepStrictEqual(parts()[1].map((m) => m.op), [0.4, 0.4, 0.1, 0.1], 'fainter at rest');
});

check('мини-вид: перетаскивание по нему поворачивает только его (камера и сцена как были), двойной щелчок — как было', () => {
  const p = runPage(PAGES.app, { hash: '#plan' }); p.tick();
  p.document.getElementById('camBtn').click();
  const cv = p.document.querySelector('.inset-cv');
  const st = () => p.run(() => { updateDebug(); const d = _od.clone();   // where the mini view's camera stands, from what it frames
    return { d, theta: ov.theta, phi: ov.phi, cam: [cam.theta, cam.phi, cam.r, goal.theta, goal.phi, goal.r, goalT.x, goalT.y, goalT.z, camera.position.y] }; });
  const near = (a, b, what) => assert.ok(Math.abs(a - b) < 1e-6, what + ': ' + a + ' ≠ ' + b);
  const s0 = st(), drag = (dx, dy) => { const ev = (t, x, y) => cv.dispatch(t, { pointerId: 7, pointerType: 'mouse', button: 0, clientX: x, clientY: y });
    ev('pointerdown', 100, 100); ev('pointermove', 100 + dx, 100 + dy); ev('pointerup', 100 + dx, 100 + dy); };
  near(s0.d.y, 1.5 / Math.hypot(0.25, 1.5, 1), 'at the start: from above'); near(Math.atan2(s0.d.x, s0.d.z), Math.atan2(0.25, 1), 'from the window side');
  drag(40, 30);
  let s = st();
  near(s.theta, s0.theta - 0.4, 'turned about the vertical'); near(s.phi, s0.phi - 0.3, 'tilted');
  near(s.d.y, Math.cos(s.phi), 'the mini view\'s camera moved'); assert.deepStrictEqual(s.cam, s0.cam, 'the main camera as it was');
  drag(0, -1000); near(st().phi, Math.PI - 0.05, 'from below at most'); drag(0, 1000); near(st().phi, 0.05, 'from above at most');
  cv.dispatch('dblclick'); s = st(); near(s.theta, s0.theta, 'back'); near(s.phi, s0.phi, 'back'); assert.deepStrictEqual(s.cam, s0.cam, 'the main camera as it was');
  // a right button does not turn it
  cv.dispatch('pointerdown', { pointerId: 8, pointerType: 'mouse', button: 2, clientX: 0, clientY: 0 });
  cv.dispatch('pointermove', { pointerId: 8, pointerType: 'mouse', clientX: 50, clientY: 0 }); near(st().theta, s0.theta, 'not by the right button');
  cv.dispatch('pointerup', { pointerId: 8, pointerType: 'mouse', button: 2, clientX: 50, clientY: 0 });
  // the wheel: nearer or farther (0.2–3 of the fit's distance); a double click — back
  const far = () => p.run(() => { updateDebug(); return { d: ovCam.position.distanceTo(_oc), zoom: ov.zoom, cam: [goal.r, goalT.x, goalT.y, goalT.z] }; });
  const w0 = far(), wheel = (dy) => cv.dispatch('wheel', { deltaY: dy, clientX: 100, clientY: 100 });
  wheel(-100); let w = far();
  near(w.zoom, 0.88, 'nearer'); near(w.d / w0.d, 0.88, 'the mini view\'s camera nearer'); assert.deepStrictEqual(w.cam, w0.cam, 'the main camera as it was');
  for (let i = 0; i < 40; i++) wheel(-400); near(far().zoom, 0.2, 'no nearer than 0.2');
  for (let i = 0; i < 40; i++) wheel(400); near(far().zoom, 3, 'no farther than 3');
  cv.dispatch('dblclick'); near(far().zoom, 1, 'a double click: back');
});

check('мини-вид: квадрат теней солнца — серой линией на полу по лучам (мебель её закрывает); его сторона, рамка на полу и мм на точку карты — в консоль, когда меняются; следует за видом', () => {
  const p = runPage(PAGES.app, { hash: '#hall' }); p.tick();
  // what the page writes to the console about the shadows
  const shade = () => p.logs.filter((x) => /^Тени:/.test(x));
  assert.deepStrictEqual(shade(), [], 'the debug off: nothing');
  p.document.getElementById('camBtn').click(); p.tick();
  /* the outline: a closed line, shown, hidden by what stands in front (the depth test on); its corners on the floor (4 mm over it), each
     back up its ray onto the plane across the rays through where the sun aims — the square's corners: half × √2 from its middle, 2 half
     from the next; its sides on the floor (m: across the rays, down them), the sin of how high the sun is */
  const st = () => p.run(() => {
    updateDebug();
    const a = sunFoot.geometry.attributes.position.array, cs = [0, 1, 2, 3].map((i) => [0, 1, 2].map((k) => a[3 * i + k]));
    const T = sun.target.position, P = sun.position, f = [T.x - P.x, T.y - P.y, T.z - P.z], l = Math.hypot(...f), d = f.map((v) => v / l);
    const up = cs.map((c) => { const t = [T.x - c[0], T.y - c[1], T.z - c[2]].reduce((s, v, k) => s + v * d[k], 0); return c.map((v, k) => v + d[k] * t); });
    const r = (v) => Math.round(v * 1000) / 1000, len = (a, b) => Math.hypot(...a.map((v, k) => v - b[k]));
    return { seen: a.length === 12 && sunFoot.visible && sunFoot.material.depthTest !== false, y: [...new Set(cs.map((c) => r(c[1])))],
      mid: [...new Set(up.map((q) => r(Math.hypot(q[0] - T.x, q[1] - T.y, q[2] - T.z) / Math.SQRT2)))],
      side: [...new Set(up.map((q, j) => r(len(q, up[(j + 1) % 4]) / 2)))], half: sunHalf, floor: [len(cs[0], cs[1]), len(cs[1], cs[2])], sin: -d[1] };
  });
  // as each is: the outline round the square (h: its half, rounded), on the floor as long across the rays, 1 / sin longer down them; the line in the console
  const m = (v) => v.toFixed(1).replace('.', ','), r = (v) => Math.round(v * 1000) / 1000;
  const sure = (s, what) => {
    const h = r(s.half);
    assert.deepStrictEqual([s.seen, s.y, s.mid, s.side, r(s.floor[0]), r(s.floor[1] * s.sin)], [true, [0.004], [h], [h], 2 * h, 2 * h], what);
    assert.strictEqual(shade().pop(), `Тени: квадрат ${m(2 * s.half)} × ${m(2 * s.half)} м поперёк лучей, на полу ${m(s.floor[0])} × ${m(s.floor[1])} м; `
      + `точка карты ${m(2 * s.half * 1000 / 2048)} мм (2048²)`, what);
  };
  // the hall: 6 × 6 m round its cabinet, the line as the debug comes on — once
  let s = st(); assert.strictEqual(s.half, 3); sure(s, 'the hall'); assert.strictEqual(shade().length, 1, 'as the debug comes on');
  p.tick(10); st(); assert.strictEqual(shade().length, 1, 'not again while it is as it was');
  // laid out: over all of the layout (common.js: laySun) — the square bigger
  p.document.querySelector('[data-panel="hall"]').querySelector('#h-layout').click(); p.tick(100);
  s = st(); assert.ok(s.half > 3, 'bigger: ' + s.half); sure(s, 'laid out');
  // the plan: the whole apartment
  p.run(() => showView('plan')); p.fly(); s = st(); assert.strictEqual(s.half, 4.6); sure(s, 'the plan');
});

check('солнце: лучи под высотой с ползунка, как высоко ни целится вид (комната — на половину высоты, план — в пол)', () => {
  const p = runPage(PAGES.app, { hash: '#hall' }); p.tick();
  // how high the rays come from (degrees above the horizon), where the sun aims (its height, m)
  const st = () => p.run(() => { const T = sun.target.position, P = sun.position, d = [P.x - T.x, P.y - T.y, P.z - T.z];
    return { el: Math.round(Math.asin(d[1] / Math.hypot(...d)) * 180 / Math.PI * 1000) / 1000, y: T.y }; });
  let s = st(); assert.ok(s.y > 1, 'the hall aims up: ' + s.y); assert.strictEqual(s.el, 45);
  p.run(() => showView('plan')); p.fly(); s = st(); assert.deepStrictEqual(s, { el: 45, y: 0 });
});

check('камера, отладка: без нажатия — «До точки» и бледный луч в мини-виде до того, что под курсором мыши; пусто или курсор ушёл — нет', () => {
  const p = runPage(PAGES.app, { hash: '#plan' }); p.tick();
  p.document.getElementById('camBtn').click();
  const state = () => p.run(() => { updateDebug(); const m = /До точки<\/i><em>([\d,]+)/.exec(distEl.innerHTML);
    return { line: viewLine.visible, pivot: pivot.visible, d: m && +m[1].replace(',', '.'), cam: camera.position.clone() }; });
  const near = (a, b, what) => assert.ok(Math.abs(a - b) < 0.006, what + ': ' + a + ' ≠ ' + b);
  let P = under(p, 0.3, -0.1, 2); p.tick();
  mouse(p, 'pointermove', 300, 200);
  let s = state(); assert.ok(s.line && !s.pivot, 'the faint ray, no pivot'); near(s.d, Math.hypot(s.cam.x - P.x, s.cam.y - P.y, s.cam.z - P.z), 'the distance to it');
  // the camera moves under a still cursor: the point is looked for again
  P = under(p, 0, 0, 3.5, 6); p.tick(30);
  s = state(); near(s.d, Math.hypot(s.cam.x - P.x, s.cam.y - P.y, s.cam.z - P.z), 'after the camera moved');
  p.run(() => { ray.intersectObjects = () => []; }); p.run(() => { goal.r += 0.5; }); p.tick(30);
  s = state(); assert.ok(!s.line && s.d === null, 'nothing under the cursor');
  under(p, 0.3, -0.1, 2); mouse(p, 'pointermove', 300, 200); assert.ok(state().line, 'back over a thing');
  p.document.getElementById('c').dispatch('pointerleave', { pointerId: 1, pointerType: 'mouse' });
  s = state(); assert.ok(!s.line && s.d === null, 'the cursor left the scene');
  // a finger has no cursor
  under(p, 0.3, -0.1, 2); p.document.getElementById('c').dispatch('pointermove', { pointerId: 2, clientX: 300, clientY: 200, pointerType: 'touch' });
  assert.ok(!state().line, 'not for a finger');
});

check('«Планировка»: камера «План» — под углом со стороны окна и санузла, левая стена и стена с окном убраны разрезом', () => {
  const p = runPage(PAGES.app, { hash: '#plan' }); p.tick();
  p.document.querySelector('[data-cam="plan"]').click(); p.fly();
  const r = p.run('({theta:cam.theta, phi:cam.phi, x:cam.target.x-CX, z:cam.target.z-CZ, k:cam.r/fitR()})');
  near(r.theta, -0.96, 'angle'); near(r.phi, 0.57, 'tilt'); near(r.k, 0.94, 'distance');
  near(r.x, 0.55, 'target to the right wall'); near(r.z, -0.3, 'target to the entry');
  const vis = ['leftOuter', 'window', 'rightOuter', 'entry'].map((id) => p.run(`wallParts.find(w=>w.id==="${id}").m.visible`));
  assert.deepStrictEqual(vis, [false, false, true, true]);
});

check('«Планировка»: размеры окна у самого окна — посередине его высоты «1500 × 1200», от пола до низа окна «800»; видны вместе с окном', () => {
  const p = runPage(PAGES.app, { hash: '#plan' }); p.tick();
  const dims = p.document.querySelector('#pDims'); dims.checked = true; dims.dispatch('change');
  p.document.querySelector('[data-cam="entry"]').click(); p.fly(); p.tick();
  // the stub keeps no line points: the labels stand in the middle of their lines
  const r = p.run('({vis:winDims.visible, S:winDims.children.filter(o=>labels.includes(o)).map(s=>[s.position.x,s.position.y,s.position.z].map(v=>Math.round(v/MM))), x:winX, x0:winX-A.winW/2, z:zEnd-10})');
  assert.strictEqual(r.vis, true, 'the window is on screen from the entry');
  assert.deepStrictEqual(r.S, [[r.x, 1400, r.z], [r.x0 - 150, 400, r.z]], 'width across the middle of the window height, the sill height from the floor 150 left of it');
  assert.ok(!p.run('dimsGroup.children.some(s=>s.isSprite&&Math.abs(s.position.z-(zEnd+A.bear+130)*MM)<1e-6)'), 'no window dimension on the plan');
  p.document.querySelector('[data-cam="plan"]').click(); p.fly(); p.tick();
  assert.strictEqual(p.run('winDims.visible'), false, 'the window wall is cut away: its dimensions go with it');
});

check('«Планировка»: проём в санузел на плане — просто «600», его высота «2000» у самого проёма, от пола на стене прихожей; видна со стороны прихожей вместе с перемычкой над ним; проход — «800», без размера «1050» от кухонной стены до правой', () => {
  const p = runPage(PAGES.app, { hash: '#plan' }); p.tick();
  const dims = p.document.querySelector('#pDims'); dims.checked = true; dims.dispatch('change');
  p.document.querySelector('[data-cam="hall"]').click(); p.fly(); p.tick();
  const r = p.run('({vis:doorDims.visible, S:doorDims.children.filter(o=>labels.includes(o)).map(s=>[s.position.x,s.position.y,s.position.z].map(v=>Math.round(v/MM))), z:A.hL1+A.bDoor+150})');
  assert.strictEqual(r.vis, true, 'the doorway is on screen from the hall');
  assert.deepStrictEqual(r.S, [[10, 1000, r.z]], 'the height from the floor on the hall face, 150 past the doorway');
  const texts = p.run('(()=>{const T=[],o=dimLabel;dimLabel=(t,h)=>{T.push(t);return o(t,h);};buildDims();dimLabel=o;return T;})()');
  assert.ok(texts.includes('600') && texts.includes('800') && texts.includes('2000') && !texts.includes('1050'), texts.join(','));
  assert.ok(!texts.some((t) => /проём|проход|h\d/.test(t)), texts.join(','));
  p.document.querySelector('[data-cam="plan"]').click(); p.fly(); p.tick();
  assert.strictEqual(p.run('doorDims.visible'), false, 'from the bathroom side it would show through the wall');
  p.document.querySelector('[data-cam="hall"]').click(); p.fly(); p.tick();
  p.run('VS.plan.Wh=50'); p.tick();
  assert.strictEqual(p.run('doorDims.visible'), false, 'the walls are cut below the lintel: the height goes with it');
});

check('«Планировка»: перегородка у пенала 550 подписана по самой стенке, от задней стены до её конца; вентшахта задана глубиной 400, от проёма до неё 150', () => {
  const p = runPage(PAGES.app, { hash: '#plan' }); p.tick();
  const dims = p.document.querySelector('#pDims'); dims.checked = true; dims.dispatch('change'); p.tick();
  const r = p.run('(()=>{const T=[],o=dimLabel;dimLabel=(t,h)=>{const s=o(t,h);T.push([t,s]);return s;};buildDims();dimLabel=o;return T.filter(([t])=>t==="550").map(([,s])=>[s.position.x,s.position.z].map(v=>Math.round(v/MM)));})()');
  assert.deepStrictEqual(p.run('[APT_A.bStub, WALLS.find(w=>w.id==="bathStub").r]'), [550, [-800, -700, 0, 550]]);
  assert.deepStrictEqual(r, [[-750, 275]], 'on the partition, in its middle');
  assert.deepStrictEqual(p.run('[APT_A.vD, zV0, zV0-A.hL1-A.bDoor]'), [400, 1400, 150]);
});

check('«Планировка»: душ 1000 × 700 — ширина у кухонной стены, глубина у левой, вход 500 подписан по самой ступеньке', () => {
  const p = runPage(PAGES.app, { hash: '#plan' }); p.tick();
  const dims = p.document.querySelector('#pDims'); dims.checked = true; dims.dispatch('change'); p.tick();
  const at = t => p.run(`(()=>{const T=[],o=dimLabel;dimLabel=(t,h)=>{const s=o(t,h);T.push([t,s]);return s;};buildDims();dimLabel=o;return T.filter(([t])=>t===${JSON.stringify(t)}).map(([,s])=>[s.position.x,s.position.z].map(v=>Math.round(v/MM)));})()`);
  assert.deepStrictEqual(at('1000'), [[-1550, 1750]], 'across the shower by the kitchen wall');
  assert.deepStrictEqual(at('700'), [[-1850, 1550]], 'from the step to the kitchen wall');
  assert.deepStrictEqual(at('500'), [[-1300, 1150]], 'on the step, in its middle');
  assert.deepStrictEqual(p.run('WALLS.find(w=>w.id==="showerStep").r'), [-1550, -1050, 1100, 1200]);
});

check('подписи размеров: вблизи не выше 22 px на экране, дальше уменьшаются вместе с моделью (на плане 150 мм, в комнате 95 мм), мельче 8 px гаснут, к 6 px исчезают', () => {
  const p = runPage(PAGES.app, { hash: '#plan' }); p.tick();
  const dims = p.document.querySelector('#pDims'); dims.checked = true; dims.dispatch('change'); p.tick();
  const K = 'const k=2*Math.tan(camera.fov*Math.PI/360)/viewer.clientHeight';   // m per px at 1 m
  // the camera above a label, at the distance where the label's own height would be raw px on screen: [px on screen, opacity, keeps its proportions]
  const at = (h, raws) => p.run(`(()=>{${K},s=dimLabel('1234',${h});
    return ${JSON.stringify(raws)}.map(raw=>{const d=${h}/(raw*k);camera.position.set(0,d,0);fitLabels([s]);
      return [+(s.scale.y/(d*k)).toFixed(3),+s.material.opacity.toFixed(3),+(s.scale.x/s.scale.y-s.userData.ar).toFixed(6)];});})()`);
  const want = [[22, 1, 0], [22, 1, 0], [12, 1, 0], [8, 1, 0], [7, 0.5, 0], [6, 0, 0], [4, 0, 0]];
  assert.deepStrictEqual(at(0.15, [100, 22, 12, 8, 7, 6, 4]), want, 'a plan label');
  assert.deepStrictEqual(at(0.095, [100, 22, 12, 8, 7, 6, 4]), want, 'a room label');
  // labels are sized every frame from the camera where it stands: [own height, px on screen, what it should be]
  const seen = (list) => p.run(`(()=>{${K},v=new THREE.Vector3();
    return ${list}.filter(s=>typeof s.userData.h==='number').map(s=>{const d=s.getWorldPosition(v).distanceTo(camera.position)*k;
      return [s.userData.h, +(s.scale.y/d).toFixed(6), +Math.min(s.userData.h/d,22).toFixed(6)];});})()`);
  const r = seen('labels');
  assert.ok(r.length > 20 && r.every(([h, px, want]) => h === 0.15 && px === want), 'plan labels: 150 mm, at most 22 px');
  p.run('showView("kitchen")'); p.fly(); p.tick();
  const q = seen('VIEWS.kitchen.furniture().dims.children');
  assert.ok(q.length > 0 && q.every(([h, px, want]) => h === 0.095 && px === want), 'room labels: 95 mm, at most 22 px');
});

check('размеры стен: ползунок меняет модель и всё перестраивается', () => {
  const p = runPage(PAGES.app, { hash: '#plan' }); p.tick();
  const panel = p.document.querySelector('[data-panel="plan"]');
  assert.deepStrictEqual(p.run('aptProblems(A)'), [], 'defaults fit');
  // every slider shows its size
  const n = p.run('sizeFields.length');
  assert.strictEqual(panel.querySelectorAll('[data-size]').length, n);
  assert.strictEqual(panel.querySelector('[data-size-out="bW"]').textContent, 1950);
  assert.strictEqual(panel.querySelector('[data-size-out="eW"]').textContent, 892);
  // dimensions on: built once
  const dims = panel.querySelector('#pDims'); dims.checked = true; dims.dispatch('change'); p.tick();
  const nLabels = p.run('labels.length'); assert.ok(nLabels > 20, 'labels ' + nLabels);
  // doors open, then the kitchen wall grows by 100
  panel.querySelector('[data-dm="open"]').click();
  slide(p, 'bW', 2050);
  assert.strictEqual(p.run('dimsDirty'), true, 'dimensions marked for a rebuild');
  p.tick();
  assert.strictEqual(p.run('dimsDirty'), false, 'dimensions rebuilt on the next frame');
  const r = p.run('({kW, xL, lines:wallLines.length, parts:wallParts.length, doors:doors.length, open:doors.every(d=>d.t===d.max), labels:labels.length, rooms:roomMats.length})');
  assert.deepStrictEqual(r, { kW: 2300, xL: -2150, lines: 13, parts: 27, doors: 2, open: true, labels: nLabels, rooms: 3 });
  assert.ok(panel.querySelector('#pFacts').children.length > 0);
  assert.match(panel.querySelector('#pSub').textContent, /^3750 × /, 'sub follows the size');
  assert.strictEqual(panel.querySelector('[data-size-out="bW"]').textContent, 2050);
  assert.strictEqual(panel.querySelector('#pSizeMsg').textContent, '');
});

check('размеры стен: стенки у прохода на кухню — слева выступ кухонной стены 150, справа своя 250 (ящик для инструмента и стеллажи по её сторонам); выступ удлиняет кухонную стену, несущая стоит', () => {
  const p = runPage(PAGES.app, { hash: '#plan' }); p.tick();
  const pass = () => p.run('(m=>[m.WALLS.find(w=>w.id==="kitchen").r[1],m.WALLS.find(w=>w.id==="passRight").r.slice(0,2),A.hallW])(apartment(A))');
  // the hall 1200: the passage 1200 − 150 − 250 = 800
  assert.deepStrictEqual(pass(), [150, [950, 1200], 1200]);
  // its own slider: the left one stays; the passage no narrower than 600
  slide(p, 'kOverR', 300); assert.deepStrictEqual(pass(), [150, [900, 1200], 1200]);
  slide(p, 'kOverR', 500); assert.strictEqual(p.run('A.kOverR'), 450, 'the passage 600');
  assert.match(p.document.getElementById('pSizeMsg').textContent, /Проход на кухню уже 600 мм/);
  // the kitchen wall's end: the left bearing wall stays (the bathroom 1950 wide), the kitchen wall grows into the passage
  slide(p, 'kOverR', 250); slide(p, 'kOver', 200);
  assert.deepStrictEqual(p.run('[xL, A.bW, kW, A.hallW-A.kOver-A.kOverR, xB1-bx(A.bNiche+A.wt)]'), [-2050, 1950, 2250, 750, 600]);
});

check('размеры стен: ползунок упирается и говорит во что', () => {
  const p = runPage(PAGES.app, { hash: '#plan' }); p.tick();
  const msg = p.document.getElementById('pSizeMsg');
  slide(p, 'bNiche', 2000);   // the bathroom is 1950 wide: niche + 100 partition fit up to 1850
  assert.strictEqual(p.run('A.bNiche'), 1850);
  assert.match(msg.textContent, /^Дальше нельзя: /);
  slide(p, 'bNiche', 1200);
  assert.strictEqual(p.run('A.bNiche'), 1200); assert.strictEqual(msg.textContent, '');
  // the entrance moves keeping its width; its width stops at the hall's right wall
  slide(p, 'eD0', 100);
  assert.deepStrictEqual(p.run('[A.eD0,A.eD1]'), [100, 992]);
  slide(p, 'eW', 1200);
  assert.deepStrictEqual(p.run('[A.eD0,A.eD1]'), [100, 1200]);
  assert.match(msg.textContent, /Входной проём/);
  // a slider with step 10 stops on its step from the current value
  // the bathroom door moves along the hall's left wall, the wall stays: up to where its casing meets the vent shaft wall (1400 − 60 − 600)
  slide(p, 'hL1', 2000);
  assert.deepStrictEqual(p.run('[A.hL1, kZ0, hLen-A.hL1-A.bDoor]'), [740, 1900, 560]);
  assert.match(msg.textContent, /вентшахты/);
  slide(p, 'hL1', 650);
  // the vent shaft is set by its depth; it stops before its wall meets the bathroom door's casing (1250 + 60): 1900 − 100 − 1310
  slide(p, 'vD', 1000);
  assert.strictEqual(p.run('A.vD'), 490); assert.ok(!p.run('aptProblems(A)').length);
  assert.deepStrictEqual(p.run('aptProblems(Object.assign({},A,{vD:500}))'), ['Наличник двери санузла заходит на стенку вентшахты']);
});

check('размеры стен: «Запомнить» и «Вернуть исходные»', () => {
  const storage = new Map();
  let p = runPage(PAGES.app, { hash: '#plan', storage }); p.tick();
  slide(p, 'bW', 2050); slide(p, 'H', 2700);
  p.document.getElementById('pSaveA').click();
  assert.deepStrictEqual(JSON.parse(storage.get('apt-model-v1')), { H: 2700, bW: 2050 }, 'only what differs from the defaults');
  p = runPage(PAGES.app, { hash: '#plan', storage }); p.tick();
  assert.deepStrictEqual(p.run('[kW,A.H,xL]'), [2300, 2700, -2150]);
  assert.strictEqual(p.document.querySelector('[data-size-out="H"]').textContent, 2700);
  p.document.getElementById('pResetA').click();
  assert.deepStrictEqual(p.run('[kW,A.H]'), [2200, 2600]);
  assert.ok(!storage.has('apt-model-v1'));
  // sizes that do not fit are not taken from the browser
  storage.set('apt-model-v1', JSON.stringify({ bNiche: 5000 }));
  p = runPage(PAGES.app, { hash: '#plan', storage }); p.tick();
  assert.strictEqual(p.run('A.bNiche'), 1250);
  // a size the model no longer has (the vent shaft was once set from the doorway, vOff) is not saved again
  storage.set('apt-model-v1', JSON.stringify({ vOff: 150, bW: 2050 }));
  p = runPage(PAGES.app, { hash: '#plan', storage }); p.tick();
  p.document.getElementById('pSaveA').click();
  assert.deepStrictEqual(JSON.parse(storage.get('apt-model-v1')), { bW: 2050 });
});

check('шкафы: контуры деталей всегда видны, галочки нет', () => {
  // an old saved «edges: false» changes nothing
  const rooms = { kitchen: 'k', bath: 'b', hall: 'h' };
  const storage = new Map(Object.keys(rooms).map((k) => [`apt-view-${k}-v1`, JSON.stringify({ edges: false })]));
  const p = runPage(PAGES.app, { storage, parentWin: { appView: 'plan' } }); p.tick();
  Object.entries(rooms).forEach(([k, l]) => {
    assert.strictEqual(p.document.querySelector(`#${l}-tEdges`), null, k);
    p.run(`showView("${k}")`); p.fly();
    // every part has its joint lines, none hidden (but a glass pane: its frame shows where it is)
    const r = p.run((k) => {
      const ps = tt.meshes(VIEWS[k].furniture().model, (q) => typeof q.x0 === 'number' && !q.glass);
      return [ps.length, ps.filter((m) => m.children.some((e) => e.raycast && e.visible !== false)).length];
    }, k);
    assert.ok(r[0] > 0, k); assert.strictEqual(r[1], r[0], k);
  });
});

check('кромка: торцы и линии — один шаг светлоты (L*) на экране на любой отделке; на тёмном светлее, на светлом темнее; торцы не светятся; при 0% контуры видны; у каждой группы от своей отделки', () => {
  const p = runPage(PAGES.app); p.tick();
  // lightness counted here, not by the page's own helpers: a linear colour's luminance, its L*
  const Y = (c) => 0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b, Ls = (y) => (y > 0.008856 ? 116 * Math.cbrt(y) - 16 : 903.3 * y);
  // on the screen: luminance × light × exposure / .6 through three.js's ACES fit (RRTAndODTFit); the finish lit by EC_LIT, the lines unlit
  const [k, k0, END, LINE0, LINE] = p.run(() => [EC_LIT * renderer.toneMappingExposure / 0.6, renderer.toneMappingExposure / 0.6, EC_END, EC_LINE0, EC_LINE]);
  const aces = (x) => (x * (x + 0.0245786) - 0.000090537) / (x * (0.983729 * x + 0.432951) + 0.238081), S = (c) => Ls(aces(Y(c) * k));
  // a see-through line (opacity o) over finish f: the screen blends sRGB values
  const enc = (v) => (v <= 0.0031308 ? 12.92 * v : 1.055 * Math.pow(v, 1 / 2.4) - 0.055), dec = (v) => (v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4));
  const lineL = (e, o, f) => Ls(dec(o * enc(aces(Y(e) * k0)) + (1 - o) * enc(aces(Y(f) * k))));
  // for a plain finish c at contrast ec: L* of the finish, of its end face, of a joint line over the front; the end face's glow
  const at = (c, ec) => {
    const m = p.run((c, ec) => {
      const m = makeMats(), f = { type: 'uni', color: c, name: c }, rgb = (c) => ({ r: c.r, g: c.g, b: c.b });
      applyMaterials(m, { carcass: f, front: f, top: f, apron: null }, ec);
      return { front: rgb(m.front.color), end: rgb(m.carcassEnd.color), glow: rgb(m.carcassEnd.emissive), edge: rgb(m.frontLine.color), o: m.frontLine.opacity };
    }, c, ec);
    return { sl: S(m.front), se: S(m.end), line: lineL(m.edge, m.o, m.front), glow: Y(m.glow) };
  };
  const cs = ['#000000', '#3B302A', '#3F4042', '#808080', '#C2B8AA', '#F1F0EA'], r = cs.map((c) => at(c, 30)), d = (q) => [q.se - q.sl, q.line - q.sl];
  r.forEach((q, i) => {
    const [de, dl] = d(q), dark = q.sl < 44;
    assert.ok(dark ? de > 2 && dl > 2 : de < -2 && dl < -2, `${cs[i]}: ${dark ? 'lighter' : 'darker'} end ${de.toFixed(1)} and line ${dl.toFixed(1)}`);
    assert.strictEqual(q.glow, 0, `${cs[i]}: the end face lit, not glowing`);
  });
  // the same step on the screen on any finish (the tone curve squeezes the light ones and the darkest): end faces EC_END·c, lines EC_LINE0 + EC_LINE·c
  const same = (q, c, ec) => [END * ec, LINE0 + LINE * ec].forEach((s, j) => assert.ok(Math.abs(Math.abs(d(q)[j]) - s) < 0.01, `${c} at ${ec}: ${d(q)[j].toFixed(2)}`));
  r.forEach((q, i) => same(q, cs[i], 0.3));
  // at 0 the end faces are the finish, the outlines still seen (the solid wood desk is made at 0)
  cs.forEach((c) => same(at(c, 0), c, 0));
  // two finishes (the bathroom's: grey carcass, dark wood front): each group's end faces and lines from its own finish, not the front's
  const two = p.run(() => {
    const m = makeMats(), rgb = (c) => ({ r: c.r, g: c.g, b: c.b }), q = (k) => ({ f: rgb(m[k].color), e: rgb(m[k + 'End'].color), l: rgb(m[k + 'Line'].color), o: m[k + 'Line'].opacity });
    applyMaterials(m, { carcass: { type: 'uni', color: '#808080', name: 'grey' }, front: { type: 'uni', color: '#3B302A', name: 'brown' } }, 30);
    return { carcass: q('carcass'), front: q('front') };
  });
  const own = (g) => [S(g.e) - S(g.f), lineL(g.l, g.o, g.f) - S(g.f)];
  const [ge, gl] = own(two.carcass), [fe, fl] = own(two.front), grey = d(r[3]), brown = d(r[1]);
  assert.ok(Math.abs(ge - grey[0]) < 0.01 && Math.abs(gl - grey[1]) < 0.01, `carcass as all grey: end ${ge.toFixed(1)}, line ${gl.toFixed(1)}`);
  assert.ok(Math.abs(fe - brown[0]) < 0.01 && Math.abs(fl - brown[1]) < 0.01, `front as all brown: end ${fe.toFixed(1)}, line ${fl.toFixed(1)}`);
  // the desk itself: its lines differ from its top
  p.run('showView("kitchen")'); p.fly();
  const desk = p.run(() => {
    const o = tt.meshes(tt.item('desk'), (q) => q.mat === 'top')[0], e = o.children.find((x) => x.material && x.material.opacity != null).material;
    const rgb = (c) => ({ r: c.r, g: c.g, b: c.b });
    return { top: rgb(o.material[2].color), edge: rgb(e.color), o: e.opacity };
  });
  const dd = lineL(desk.edge, desk.o, desk.top) - S(desk.top);
  assert.ok(Math.abs(dd) > 3, 'desk: its outlines show, ' + dd.toFixed(1));
});

check('«Планировка»: шкафы всех комнат по галочке «Шкафы», строятся, только когда видны', () => {
  const storage = new Map([['apt-view-plan-v1', JSON.stringify({ furn: false })]]);
  const p = runPage(PAGES.app, { storage, parentWin: { appView: 'plan' } }); p.tick();
  const rooms = '["kitchen","bath","hall"]';
  assert.deepStrictEqual(p.run(`${rooms}.map(k=>VIEWS[k].furniture().model)`), [null, null, null], 'off: nothing built');
  const furn = p.document.getElementById('pFurn'); furn.checked = true; furn.dispatch('change'); p.tick();
  // on: every room stands on the floor where it lies on the plan, without its dimension lines
  const at = () => p.run(`${rooms}.map(k=>{const f=VIEWS[k].furniture(),m=f.model,o=ROOMS.find(r=>r.id===k).origin;return [m.visible, m.position.y, f.dims.visible, m.position.x-o[0]*MM, m.position.z-o[1]*MM];})`);
  at().forEach((r) => { assert.deepStrictEqual(r.slice(0, 3), [true, 0, false]); near(r[3], 0, 'x'); near(r[4], 0, 'z'); });
  assert.strictEqual(JSON.parse(storage.get('apt-view-plan-v1')).furn, true);
  // a wall moved elsewhere only moves a room's cabinets; its own sizes build them anew
  p.run(`${rooms}.forEach(k=>{VIEWS[k].furniture().model.userData.tag=k;})`);
  p.run('setModel({hL:APT_A.hL+100})'); p.tick();
  at().forEach((r) => { near(r[3], 0, 'x'); near(r[4], 0, 'z'); });
  // (the hall's length is the hall's own: its tool case stands at the kitchen wall)
  assert.deepStrictEqual(p.run(`${rooms}.map(k=>VIEWS[k].furniture().model.userData.tag)`), ['kitchen', 'bath', null], 'moved, not rebuilt; the hall rebuilt');
  p.run('VIEWS.hall.furniture().model.userData.tag="hall"');
  p.run('setModel({hL:APT_A.hL+100, bW:2050})'); p.tick();
  assert.deepStrictEqual(p.run(`${rooms}.map(k=>VIEWS[k].furniture().model.userData.tag)`), [null, 'bath', 'hall'], 'the kitchen rebuilt');
  assert.strictEqual(p.run('VIEWS.kitchen.furniture().P.W'), 2300);
  // the fronts swing on the plan too; the kitchen tab knows they are open and remembers it
  p.run('(VIEWS.kitchen.furniture().doors.forEach(d=>d.t=d.max), doorsChanged())'); p.tick(80, 16.67);
  near(p.run('VIEWS.kitchen.furniture().doors[0].a'), p.run('DMAX'), 'open');
  assert.deepStrictEqual([p.run('VS.kitchen.fronts'), JSON.parse(storage.get('apt-view-kitchen-v1')).fronts], ['open', 'open']);
  assert.strictEqual(p.document.querySelector('[data-panel="kitchen"] [data-door="open"]').getAttribute('aria-pressed'), 'true');
  // back from a room the others rise out of the floor again
  p.run('showView("bath")'); p.fly();
  assert.deepStrictEqual(p.run(`${rooms}.map(k=>VIEWS[k].furniture().model.visible)`), [false, true, false]);
  p.run('showView("plan")'); p.tick(25, 17);
  near(p.run('VIEWS.kitchen.furniture().model.position.y'), -1.35, 'the kitchen halfway up');
  p.fly();
  at().forEach((r) => assert.deepStrictEqual(r.slice(0, 3), [true, 0, false]));
});

check('«Планировка»: «Резать шкафы по стенам» (по умолчанию снята) — срез на высоте стен, в «Следах» след на полу', () => {
  const storage = new Map();
  const p = runPage(PAGES.app, { storage, parentWin: { appView: 'plan' } }); p.tick();
  const plan = p.document.querySelector('[data-panel="plan"]'), rooms = ['kitchen', 'bath', 'hall'];
  // the top plane of a room (m), its footprint shown, its opacity
  const cut = (k) => p.run(`(f=>[f.clip[1].constant, f.foot.visible, f.foot.material.opacity])(VIEWS.${k}.furniture())`);
  // off by default: whole on the plan whatever the walls
  const box = plan.querySelector('#pFurnCut');
  assert.strictEqual(box.checked, false);
  plan.querySelector('[data-wm="row"]').click(); p.tick();
  rooms.forEach((k) => { assert.deepStrictEqual(cut(k).slice(1), [false, 0]); near(cut(k)[0], 2.65, k + ' whole'); });
  plan.querySelector('[data-wm="auto"]').click(); p.tick();
  box.checked = true; box.dispatch('change'); p.tick();
  assert.strictEqual(JSON.parse(storage.get('apt-view-plan-v1')).fcut, true);
  // 1 mm above the walls: the tops of the cabinets up to the ceiling are not on the plane (they would flicker)
  near(cut('kitchen')[0], 2.601, '«Разрез» at 100 %: up to the ceiling, whole');
  assert.ok(cut('kitchen')[0] > 2.6 + 5e-4, 'the plane above the tops at the ceiling');
  // «Ряд»: every room cut at the walls' 10 %
  plan.querySelector('[data-wm="row"]').click(); p.tick();
  rooms.forEach((k) => { const c = cut(k); near(c[0], 0.261, k); assert.strictEqual(c[1], false); });
  // the walls' height slider
  plan.querySelector('[data-wm="show"]').click();
  const wh = plan.querySelector('[data-wh]'); wh.value = '50'; wh.dispatch('input'); p.tick();
  near(cut('hall')[0], 1.301, 'half the ceiling');
  // «Следы»: nothing of the cabinets stands, their footprints are on the floor
  plan.querySelector('[data-wm="feet"]').click(); p.tick();
  rooms.forEach((k) => assert.deepStrictEqual(cut(k), [0, true, 1]));
  // to the kitchen: it grows whole and its footprint fades; the bathroom sinks cut as it was, its footprint stays on the floor and fades
  p.run('showView("kitchen")'); p.tick(25, 17);
  const c = cut('kitchen'); near(c[0], 2.65 / 2, 'the kitchen halfway up'); near(c[2], 0.5, 'its footprint');
  const b = p.run('(f=>[f.clip[1].constant, f.model.position.y, f.foot.material.opacity, f.foot.position.y+f.model.position.y])(VIEWS.bath.furniture())');
  near(b[1], -1.35, 'the bathroom halfway down'); near(b[0], b[1], 'cut at the floor, going down with it');
  near(b[2], 0.5, 'its footprint fades'); near(b[3], 0.003, 'on the floor');
  p.fly();
  assert.deepStrictEqual(cut('kitchen').slice(1), [false, 0]); near(cut('kitchen')[0], 2.65, 'whole in its own view');
  // off: whole on the plan whatever the walls; remembered; greyed out without the cabinets
  p.run('showView("plan")'); p.fly();
  box.checked = false; box.dispatch('change'); p.tick();
  assert.deepStrictEqual(cut('bath').slice(1), [false, 0]); near(cut('bath')[0], 2.65, 'whole');
  assert.strictEqual(JSON.parse(storage.get('apt-view-plan-v1')).fcut, false);
  const furn = plan.querySelector('#pFurn'); furn.checked = false; furn.dispatch('change');
  assert.strictEqual(box.disabled, true);
});

check('названия комнат на полу: холст по ширине текста в шрифте, как он есть сейчас (веб-шрифт пришёл позже — шире)', () => {
  const p = runPage(PAGES.app, { parentWin: { appView: 'plan' } }); p.tick();
  assert.deepStrictEqual(p.run('nameTexts.map(n=>n.h)'), [0.153, 0.153, 0.153], 'a line 153 mm high (170 less 10 %)');
  // the fallback font: 100 px wide; then the web font has come: 150 px
  const paint = (w) => p.run(`(()=>{nameTexts.forEach(n=>{n.g.measureText=()=>({width:${w}});n.t.__d=0;n.t.dispose=()=>{n.t.__d++;};});paintNames();
    return nameTexts.map(n=>[n.c.width,+(n.m.scale.x/n.h).toFixed(4),n.t.__d]);})()`);
  assert.deepStrictEqual(paint(100), Array(3).fill([124, +(124 / 126).toFixed(4), 1]));
  assert.deepStrictEqual(paint(150), Array(3).fill([174, +(174 / 126).toFixed(4), 1]), 'wider with the web font, the texture made anew');
  assert.deepStrictEqual(paint(150).map((r) => r[2]), [0, 0, 0], 'the same width: the texture stays');
});

check('площадь комнаты: по контуру пола (прихожая до кухонной стены, санузел без вентшахты со стенками); наведение на площадь — рамка', () => {
  const p = runPage(PAGES.app, { parentWin: { appView: 'plan' } }); p.tick();
  assert.deepStrictEqual(p.run('ROOMS.map(roomCaption)'), ['Прихожая · 2,28 м²', 'Санузел · 3,23 м²', 'Кухня · 14,95 м²']);
  assert.deepStrictEqual(p.run('ROOMS.map(r=>polyArea(roomPoly(r)))'), [1200 * 1900, 3230000, 14950000]);
  // the band goes inward: the bath's outline moved 40 mm in, corners mitred (the shaft's notch included)
  assert.deepStrictEqual(p.run('roomPoly(ROOMS[1])'), [[-2050, 0], [-100, 0], [-100, 1400], [-1050, 1400], [-1050, 1900], [-2050, 1900]]);
  assert.deepStrictEqual(p.run('insetPoly(roomPoly(ROOMS[1]),40)').map((v) => v.map(Math.round)),
    [[-2010, 40], [-140, 40], [-140, 1360], [-1090, 1360], [-1090, 1860], [-2010, 1860]]);
  assert.deepStrictEqual(p.run('(setHoverRoom(1),[hoverFrame.visible,hoverFrame.children.length])'), [true, 2]);
  assert.deepStrictEqual(p.run('(setHoverRoom(-1),[hoverFrame.visible,hoverFrame.children.length])'), [false, 0]);
});

check('площадь: наведение только на видимую подпись площади — за предметом или стеной контура нет', () => {
  const p = runPage(PAGES.app, { parentWin: { appView: 'plan' } }); p.tick();
  // the area part of the bath's name lies over u 0.6…0.9; the name is 5 m from the camera
  const r = (u, front) => p.run(`(()=>{const n=nameTexts[1];n.c.width=100;n.g.measureText=t=>({width:t===n.text?78:48});
    const lh=[{object:n.m,uv:{x:${u}},distance:5}],mesh=(d,o)=>({object:Object.assign({isMesh:true,visible:true,parent:null,material:{opacity:1}},o),point:{},distance:d});
    return roomUnderCursor(lh,[${front}]);})()`);
  assert.strictEqual(r(.7, ''), 1, 'the area, nothing in front');
  assert.strictEqual(r(.3, ''), -1, 'the name part: no frame');
  assert.strictEqual(r(.7, 'mesh(3)'), -1, 'a cabinet in front of the area');
  assert.strictEqual(r(.7, 'mesh(7)'), 1, 'the floor behind it');
  assert.strictEqual(r(.7, '{object:n.m,point:{},distance:5}'), 1, 'the name itself');
  assert.strictEqual(r(.7, 'mesh(3,{parent:hoverFrame})'), 1, 'the frame itself');
  assert.strictEqual(r(.7, 'mesh(3,{material:{opacity:1,clippingPlanes:[{distanceToPoint:()=>-1}]}})'), 1, 'a part clipped away at the walls\' height');
  assert.strictEqual(r(.7, 'mesh(3,{material:{opacity:1,clippingPlanes:[{distanceToPoint:()=>1}]}})'), -1, 'a part below the cut');
});

check('shell: все вкладки — виды одного приложения в одном окне', () => {
  const shellPage = html.slice(html.indexOf('<header'));
  const shown = [];
  const p = runPage('<html>' + shellPage, { hash: '#plan' });
  const fr = p.document.getElementById('f-app');
  const cur = () => p.document.querySelectorAll('[data-tab]').filter((a) => a.getAttribute('aria-current') === 'page').map((a) => a.dataset.tab);
  assert.deepStrictEqual(p.document.querySelectorAll('iframe').map((f) => f.id), ['f-app'], 'no old pages');
  assert.deepStrictEqual([fr.hidden, fr.srcdoc === PAGES.app, p.ctx.appView], [false, true, 'plan']);
  assert.deepStrictEqual(p.document.querySelectorAll('[data-tab]').map((a) => a.dataset.tab), ['plan', 'hall', 'bath', 'kitchen', 'walk']);
  assert.deepStrictEqual(cur(), ['plan']);
  fr.contentWindow = { showView: (v) => shown.push(v) };   // the loaded app: the shell switches its view
  ['hall', 'bath', 'kitchen', 'walk', 'plan'].forEach((t) => {
    p.ctx.location.hash = '#' + t; p.ctx.dispatch('hashchange');
    assert.deepStrictEqual([cur(), p.ctx.appView, fr.hidden], [[t], t, false]);
  });
  assert.deepStrictEqual(shown, ['hall', 'bath', 'kitchen', 'walk', 'plan']);
});

check('shell: полоса загрузки растёт кусками файла, после первого кадра приложения уходит; мышь на канвасе — после запуска', () => {
  // the file: each piece of the decors and of the app's page moves the bar (build.js), up to 80 % — the rest is the app's start
  const shares = [...html.matchAll(/^loadAt\(([\d.]+)\);$/gm)].map((m) => +m[1]);
  assert.ok(shares.length >= 8 && shares.every((f, i) => !i || f > shares[i - 1]) && shares[shares.length - 1] === .8, String(shares));
  const p = runPage('<html>' + html.slice(html.indexOf('<header')), { hash: '#plan' });
  const load = p.document.getElementById('load'), fr = p.document.getElementById('f-app');
  assert.deepStrictEqual([load.getAttribute('aria-valuenow'), load.querySelector('i').style.width, load.hidden], ['80', '80%', false]);
  p.ctx.loadAt(.5);
  assert.strictEqual(load.getAttribute('aria-valuenow'), '80', 'never back');
  fr.dispatch('load'); p.tick(1);
  assert.strictEqual(load.getAttribute('aria-valuenow'), '80', 'the first frame not drawn yet');
  p.tick(1);
  assert.strictEqual(load.getAttribute('aria-valuenow'), '100');
  // the app: the canvas takes no mouse while the page loads (its handlers use what later scripts declare), then it does
  assert.ok(/<canvas id="c" [^>]*style="pointer-events:none"/.test(PAGES.app));
  const a = runPage(PAGES.app, { hash: '#plan' });
  assert.strictEqual(a.document.getElementById('c').style.pointerEvents, '');
});

check('shell: кнопка справа от вкладок сохраняет модель приложения в kvartira.glb', () => {
  const p = runPage('<html>' + html.slice(html.indexOf('<header')), { hash: '#plan' });
  const bar = p.document.querySelector('header'), save = p.document.getElementById('saveGlb');
  assert.strictEqual(save, bar.children[bar.children.length - 1], 'the button right of the tabs');
  // the page saves what the app gives: a link to the bytes, clicked once
  const blobs = [], links = [];
  p.document.body = el('body');
  p.ctx.Blob = class { constructor(parts, o) { this.parts = parts; this.type = o.type; blobs.push(this); } };
  p.ctx.URL = { createObjectURL: () => 'blob:x', revokeObjectURL() {} };
  const mk = p.document.createElement;
  p.document.createElement = (t) => { const e = mk(t); if (t === 'a') Object.assign(e, { click: () => links.push([e.href, e.download, !!e.parentElement]), remove: () => { e.parentElement.children = e.parentElement.children.filter((x) => x !== e); e.parentElement = null; } }); return e; };
  // a thenable that settles at once, so the click is done when it returns
  const now = (ok, v) => ({ then(a, b) { ok ? a(v) : b(v); return { finally(f) { f(); } }; } });
  let calls = 0;
  p.ctx.document.getElementById('f-app').contentWindow = { exportGLB: () => (calls++, now(true, 'bytes')) };
  save.click();
  assert.deepStrictEqual(JSON.parse(JSON.stringify([calls, links, blobs.map((b) => [b.parts, b.type])])), [1, [['blob:x', 'kvartira.glb', true]], [[['bytes'], 'model/gltf-binary']]]);
  assert.deepStrictEqual([save.hasAttribute('aria-busy'), p.document.body.children.length], [false, 0]);
  // the exporter could not come: the button says so, and the next click tries again
  const err = console.error; console.error = () => {};
  p.ctx.document.getElementById('f-app').contentWindow = { exportGLB: () => (calls++, now(false, new Error('offline'))) };
  save.click();
  assert.ok(/Не удалось/.test(save.title) && !save.hasAttribute('aria-busy'));
  save.click(); console.error = err; assert.strictEqual(calls, 3);
});

check('экспорт GLB: в файле только видимые сетки, непрозрачные текстуры — JPEG; всё возвращается как было', () => {
  const p = runPage(PAGES.app, { parentWin: { appView: 'plan' } }); p.tick();
  const r = p.run(`(()=>{
    const RGBA=THREE.RGBAFormat,photo={format:RGBA},label={format:RGBA},both={format:RGBA};
    const o=(k,x)=>Object.assign({name:k,visible:true},x);
    const list=[o('wall',{isMesh:true,material:{map:photo}}),o('name',{isMesh:true,material:{map:label,transparent:true}}),
      o('glass',{isMesh:true,material:[{map:both},{map:both,transparent:true}]}),o('gone',{isMesh:true,material:{opacity:0}}),
      o('sun',{isLight:true}),o('dim',{isLine:true}),o('text',{isSprite:true}),o('off',{isMesh:true,visible:false})];
    dbg.visible=true;list.push(dbg);
    scene.traverse=f=>list.forEach(f);scene.traverseVisible=f=>list.filter(x=>x.visible).forEach(f);
    const show=exportHide(),fmt=exportJpeg();
    const during=[list.filter(x=>x.visible).map(x=>x.name),[photo,label,both].map(t=>t.format===RGBA)];
    fmt();show();
    return [during,list.filter(x=>x.visible).length,[photo,label,both].map(t=>t.format===RGBA)];})()`);
  assert.deepStrictEqual(r[0], [['wall', 'name', 'glass'], [false, true, true]], 'what goes; a map shared with a transparent material keeps its alpha');
  assert.deepStrictEqual([r[1], r[2]], [8, [true, true, true]], 'shown again, formats back');
  // the exporter is loaded once, from the three.js of the page (r128)
  p.document.head = el('head');
  p.run('(THREE.GLTFExporter=undefined,exportGLB(),exportGLB(),0)');
  assert.deepStrictEqual(p.document.head.children.map((s) => s.src), ['https://cdn.jsdelivr.net/npm/three@0.128.0/examples/js/exporters/GLTFExporter.js']);
  assert.ok(/three\.js\/r128\/three\.min\.js/.test(PAGES.app), 'the page runs r128');
});

check('shell: вкладки и кнопка в одну строку; не влезают — открытая вкладка и меню остальных', () => {
  const p = runPage('<html>' + html.slice(html.indexOf('<header')), { hash: '#plan' });
  const $ = (id) => p.document.getElementById(id), bar = p.document.querySelector('header'), nav = p.document.querySelector('nav');
  const btn = $('pickBtn'), menu = $('pickMenu'), save = $('saveGlb');
  const picks = () => menu.querySelectorAll('[data-pick]');
  const cur = (sel) => p.document.querySelectorAll(sel).filter((a) => a.getAttribute('aria-current') === 'page').length;
  assert.deepStrictEqual(bar.children.map((c) => c.className), ['tabs', 'pick', 'save'], 'one row: the tabs, their menu, the button');
  assert.deepStrictEqual(picks().map((a) => [a.dataset.pick, a.href, a.getAttribute('role')]),
    ['plan', 'hall', 'bath', 'kitchen', 'walk'].map((t) => [t, '#' + t, 'menuitem']), 'the menu holds every tab');
  assert.deepStrictEqual([bar.hasAttribute('data-compact'), menu.hidden, picks()[0].getAttribute('aria-current')], [false, true, 'page']);
  // the window narrower than the tabs and the button: the open tab only
  Object.assign(nav, { scrollWidth: 520 }); Object.assign(save, { offsetWidth: 34 }); bar.clientWidth = 500;
  p.ctx.dispatch('resize');
  assert.ok(bar.hasAttribute('data-compact'));
  btn.click();
  assert.deepStrictEqual([menu.hidden, btn.getAttribute('aria-expanded')], [false, 'true']);
  // a tab chosen in the menu: the hash moves, the menu closes, both lists mark it
  p.ctx.location.hash = '#bath'; p.ctx.dispatch('hashchange');
  assert.deepStrictEqual([menu.hidden, btn.getAttribute('aria-expanded'), $('f-app').hidden], [true, 'false', false]);
  assert.deepStrictEqual([menu.querySelector('[data-pick="bath"]').getAttribute('aria-current'), cur('[data-tab]'), cur('[data-pick]')], ['page', 1, 1]);
  // Esc closes it; a click elsewhere too; the button again too
  btn.click(); menu.dispatch('keydown', { key: 'Escape' }); assert.ok(menu.hidden);
  btn.click(); p.document.listeners.click.forEach((f) => f({ target: nav })); assert.ok(menu.hidden);
  btn.click(); btn.click(); assert.ok(menu.hidden);
  // the window wide again: the row of tabs
  bar.clientWidth = 600; p.ctx.dispatch('resize');
  assert.ok(!bar.hasAttribute('data-compact'));
});

check('декор: деталь вырезается из одной плиты декора — рисунок на ней не доходит до края картинки; больше плиты — от её края; смена декора перестраивает шкаф', () => {
  const p = runPage(PAGES.app, { parentWin: { appView: 'hall' } }); p.tick();
  /* the stub's geometry has no vertices: a box of its own, its faces as THREE's (px, nx, py, ny, pz, nz, four corners each), for
     the u, v of every vertex of a panel boxGeo cuts. → the least and the most u and v over seeds spread as partSeeder's (up to 100 000) */
  const cut = (dims, tile) => p.run((dims, tile) => {
    class Box {
      constructor(...s) {
        const P = [], I = [], G = [], h = s.map((v) => v / 2);
        [[0, 1], [0, -1], [1, 1], [1, -1], [2, 1], [2, -1]].forEach(([a, sg], f) => {
          const o = [0, 1, 2].filter((k) => k !== a);
          [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([u, v]) => { const c = [0, 0, 0]; c[a] = sg * h[a]; c[o[0]] = u * h[o[0]]; c[o[1]] = v * h[o[1]]; P.push(c); });
          I.push(f * 4, f * 4 + 1, f * 4 + 2, f * 4 + 2, f * 4 + 1, f * 4 + 3); G.push({ start: f * 6, count: 6, materialIndex: f >> 1 });
        });
        this.attributes = { position: { count: P.length, getX: (i) => P[i][0], getY: (i) => P[i][1], getZ: (i) => P[i][2] }, uv: { xy: [], setXY(i, x, y) { this.xy[i] = [x, y]; } } };
        this.index = { getX: (k) => I[k] }; this.groups = G;
      }
    }
    const was = THREE.BoxGeometry; THREE.BoxGeometry = Box;
    const all = []; for (let k = 1; k < 60; k++) all.push(...boxGeo(...dims.map((v) => v * MM), 13 + k * 1693, undefined, undefined, tile).attributes.uv.xy);
    THREE.BoxGeometry = was;
    const r = (v) => Math.round(v * 1000) / 1000;
    return [r(Math.min(...all.map((q) => q[0]))), r(Math.max(...all.map((q) => q[0]))), r(Math.min(...all.map((q) => q[1]))), r(Math.max(...all.map((q) => q[1])))];
  }, dims, tile);
  // the main decors' picture: 1575 × 2800 mm (u: 600 mm a unit, v: 1200); a side 2000 × 368 × 16, its grain along its length
  const tile = [1575 / 600, 2800 / 1200], [u0, u1, v0, v1] = cut([16, 2000, 368], tile);
  assert.ok(u0 >= 0 && u1 <= tile[0] + 1e-3 && v0 >= 0 && v1 <= tile[1] + 1e-3, 'inside one picture: ' + [u0, u1, v0, v1]);
  assert.ok(u1 - 368 / 600 > 1 && v1 - 2000 / 1200 > 0.5, 'placed at random within it, not always at its corner');
  // a panel longer than the picture along the grain: from its edge (one joint, where it has to be)
  const [, , w0, w1] = cut([16, 3000, 368], tile);
  assert.deepStrictEqual([w0, w1], [0, 2.5]);
  // a plain colour (no picture): as before — anywhere within one unit
  const n1 = cut([16, 2000, 368], null)[1] - 368 / 600; assert.ok(n1 > 0.5 && n1 <= 1, 'no picture: ' + n1);
  /* the edge banding's strips (bandGeo) alike, each its own: a side 16 × dims[1] × dims[2] banded all round → for each strip over the seeds
     [the least u, the most u, the least v, the most v, the most of its u's from its own least (its place: at random, not always at the corner)] */
  const strips = (dims, tile) => p.run((dims, tile) => {
    const rs = [];
    for (let k = 1; k < 60; k++) {
      const uv = bandGeo(dims.map((v) => v * MM), 0, [[0, 0], [1, 1], [1, 1]], BAND * MM, 13 + k * 1693, tile).attributes.uv.array;
      for (let i = 0; i < uv.length; i += 60) {
        const c = (j) => uv.slice(i, i + 60).filter((_, n) => n % 2 === j); rs.push([Math.min(...c(0)), Math.max(...c(0)), Math.min(...c(1)), Math.max(...c(1))]);
      }
    }
    const r = (v) => Math.round(v * 1000) / 1000;
    return [r(Math.min(...rs.map((q) => q[0]))), r(Math.max(...rs.map((q) => q[1]))), r(Math.min(...rs.map((q) => q[2]))), r(Math.max(...rs.map((q) => q[3]))),
      r(Math.max(...rs.map((q) => q[0])))];
  }, dims, tile);
  const [b0, b1, c0, c1, bu] = strips([16, 2000, 368], tile);
  assert.ok(b0 >= 0 && b1 <= tile[0] + 1e-3 && c0 >= 0 && c1 <= tile[1] + 1e-3, 'the band inside one picture: ' + [b0, b1, c0, c1]);
  assert.ok(bu > 1 && c1 - 2000 / 1200 > 0.5, 'the band placed at random within it: ' + [bu, c1]);
  assert.deepStrictEqual(strips([16, 3000, 368], tile).slice(2, 4), [0, 2.5], 'a strip longer than the picture: from its edge');
  const nb = strips([16, 2000, 368], null)[4]; assert.ok(nb > 0.5 && nb <= 1, 'the band, no picture: ' + nb);
  // a new decor: the cabinet is cut anew from its picture
  const m0 = p.run(() => { window._m0 = VIEWS.hall.furniture().model; return true; });
  p.document.querySelector('[data-panel="hall"]').querySelector('[data-decor]').click(); p.tick();
  assert.ok(m0 && p.run(() => VIEWS.hall.furniture().model !== window._m0), 'rebuilt');
});

check('комнаты: «Размеры и секции» и «Цвет и декор» сворачиваются, каждая комната помнит их с видом', () => {
  const storage = new Map();
  const open = (v) => { const p = runPage(PAGES.app, { storage, parentWin: { appView: v } }); p.tick(); return p; };
  [['kitchen', 'k'], ['bath', 'b'], ['hall', 'h']].forEach(([v, px]) => {
    let p = open(v);
    const box = (k) => p.document.querySelector(`[data-panel="${v}"]`).querySelector(`#${px}-${k}Box`);
    assert.deepStrictEqual([box('sizes').open, box('decor').open], [true, true], v + ': open at first');
    box('decor').open = false; box('decor').dispatch('toggle');
    assert.strictEqual(p.run((v) => VS[v].decor, v), false);
    p = open(v);
    assert.deepStrictEqual([box('sizes').open, box('decor').open], [true, false], v + ': folded after a reload');
  });
});

check('«Камера»: ползунок угла обзора — угол камеры, пирамида мини-вида шире; одинаков во вкладках, остаётся после перезагрузки, «Сбросить» — 35°', () => {
  const storage = new Map();
  const open = (v) => { const p = runPage(PAGES.app, { storage, parentWin: { appView: v } }); p.tick(); return p; };
  let p = open('plan');
  const el = (id) => p.document.getElementById(id), set = (v) => { el('Fov').value = String(v); el('Fov').dispatch('input'); p.tick(); };
  const st = () => p.run(() => ({ fov: camera.fov, out: document.getElementById('oFov').textContent, val: +document.getElementById('Fov').value }));
  // the frustum's half height at its far end (the stub's matrices do not move it: the corner as the camera sees it)
  const hh = () => p.run(() => { updateDebug(); return -frus.geometry.attributes.position.array[4]; });
  assert.deepStrictEqual(st(), { fov: 35, out: '35°', val: 35 }, 'at first');
  const h35 = hh();
  set(70);
  assert.deepStrictEqual(st(), { fov: 70, out: '70°', val: 70 }, 'the camera takes it');
  const k = hh() / h35; assert.ok(Math.abs(k - Math.tan(35 * Math.PI / 180) / Math.tan(17.5 * Math.PI / 180)) < 1e-9, 'the frustum wider: ' + k);
  assert.deepStrictEqual(JSON.parse(storage.get('apt-shared-v1')).fov, { orbit: 70, walk: 62 }, 'remembered');
  p.run(() => showView('bath')); p.fly();
  assert.deepStrictEqual(st(), { fov: 70, out: '70°', val: 70 }, 'the same in the bathroom');
  p = open('hall'); assert.deepStrictEqual(st(), { fov: 70, out: '70°', val: 70 }, 'after a reload');
  el('fovReset').click(); p.tick(); assert.deepStrictEqual(st(), { fov: 35, out: '35°', val: 35 }, 'reset');
  // a wrong one stored: the start
  storage.set('apt-shared-v1', JSON.stringify({ fov: { orbit: 500, walk: 'x' } })); p = open('plan');
  assert.deepStrictEqual(p.run(() => S.fov), { orbit: 35, walk: 62 }, 'out of 20–100: not taken');
});

check('общие блоки «Цвет стен» и «Свет» сворачиваются, одинаково во всех вкладках, и это остаётся после перезагрузки', () => {
  const storage = new Map();
  const open = (v) => { const p = runPage(PAGES.app, { storage, parentWin: { appView: v } }); p.tick(); return p; };
  let p = open('plan');
  const box = (id) => p.document.getElementById(id);
  assert.deepStrictEqual([box('wcBox').open, box('lightBox').open], [true, true], 'open at first');
  box('lightBox').open = false; box('lightBox').dispatch('toggle');
  assert.deepStrictEqual(JSON.parse(storage.get('apt-shared-v1')).open, { wc: true, light: false, cam: true });
  p.run(() => showView('bath')); p.tick();
  assert.strictEqual(box('lightBox').open, false, 'the same block in the bathroom');
  p = open('hall');
  assert.deepStrictEqual([box('wcBox').open, box('lightBox').open], [true, false], 'after a reload');
  // the walls' colour hides in «Раскладка», folded or not
  assert.ok(matches(box('wcBox'), '.lay-off'));
});

check('санузел и прихожая: отверстия видны и после другой вкладки — материал отверстий свой у комнаты, с её плоскостями отсечения', () => {
  /* the holes' material was one for every room, and clipToFloor gives a room's materials that room's planes (its rise from the floor):
     after the hall was built its planes cut the bathroom's holes away (and the other way round). Each room has its own now */
  const p = runPage(PAGES.app, { parentWin: { appView: 'hall' } }); p.tick(); p.run('showView("bath")'); p.fly();
  const r = p.run(() => { const hm = (v) => [...new Set(tt.meshes(tt.fur(v).model, (q) => q.holes && q.holes.length)
    .flatMap((m) => m.children.filter((o) => o.userData.hole).map((o) => o.material)))];
  const b = hm('bath'), h = hm('hall'); return [b.length, h.length, b[0] === h[0], b[0].clippingPlanes === h[0].clippingPlanes]; });
  assert.deepStrictEqual(r, [1, 1, false, false]);
});

check('санузел и прихожая: «Рентген» перед «Раскладкой»; нажатая — не как сегмент переключателя (тот залит): светлая заливка, рамка 2 px', () => {
  const p = runPage(PAGES.app, { parentWin: { appView: 'hall' } }); p.tick();
  const ids = (v) => [...p.document.querySelector(`[data-panel="${v}"]`).querySelectorAll('.btn[aria-pressed]')].slice(0, 2).map((b) => b.id);
  assert.deepStrictEqual([ids('bath'), ids('hall')], [['b-xray', 'b-layout'], ['h-xray', 'h-layout']]);
  const css = (sel) => PAGES.app.split('\n').find((l) => l.startsWith(sel + '{'));
  assert.strictEqual(css('.seg button[aria-pressed="true"]'), '.seg button[aria-pressed="true"]{background:var(--accent);color:var(--panel)}');
  assert.match(css('.btn[aria-pressed="true"]'), /box-shadow:inset 0 0 0 1px var\(--accent\);background:var\(--accent-soft\);color:var\(--accent\)/);
});

// корпус (unit) — с именем в первый раз, без него — ошибка
check('partList: корпуса (unit) — с именем, по порядку первых досок, без досок — нет в списке; у доски шкафа — корпус из списка', () => {
  const p = runPage(PAGES.app);
  assert.deepStrictEqual(p.run(() => {
    const [parts, add, unit, , units] = partList(), err = (f) => { try { f(); return null; } catch (e) { return e.message; } };
    unit('e', 'Пустой'); unit('a', 'Первый'); add('x', 'carcass', 0, 1, 0, 1, 0, 1); unit('d', 'Тоже пустой'); unit('b', 'Второй');
    add('y', 'carcass', 0, 1, 0, 1, 0, 1); unit('a'); unit('a', 'Первый'); add('z', 'carcass', 0, 1, 0, 1, 0, 1);
    return { units, u: parts.map((q) => q.u), none: err(() => unit('c')), twice: err(() => unit('b', 'Другой')), named: err(() => unit('e')) };
  }), { units: [['a', 'Первый'], ['b', 'Второй']], u: ['a', 'b', 'a'], named: null, none: 'Корпус «c» без имени: в первый раз — unit(u, имя)',
    twice: 'Корпус «b» уже назван «Второй», не «Другой»' });
  ['bath', 'hall'].forEach((v) => {
    const r = p.run((v) => { const c = tt.fur(v).current; return { units: c.units.map(([u]) => u), us: [...new Set(c.parts.map((q) => q.u))] }; }, v);
    assert.deepStrictEqual(r.us.filter((u) => !r.units.includes(u)), [], v + ': доска без корпуса из списка');
    assert.deepStrictEqual(r.units.filter((u) => !r.us.includes(u)), [], v + ': корпус без досок');
  });
});

check('кадр: frameStep(dt) двигает сцену на dt и рисует; пока кадры ведёт другой (frameOwner), цикл не двигает и не рисует; отпустил — снова цикл', () => {
  const p = runPage(PAGES.app, { hash: '#plan' }); p.tick();
  // the camera on its way to a goal, the hooks' dt and the draws counted
  const at = () => p.run(() => { const x = [+cam.theta.toFixed(6), window.dts.slice(), window.draws]; window.dts.length = 0; window.draws = 0; return x; });
  p.run(() => { window.dts = []; window.draws = 0; frameHooks.push((dt) => window.dts.push(+dt.toFixed(4)));
    renderer.render = () => { window.draws++; }; goal.theta = cam.theta + 1; });
  const [t0] = at();
  // held: the loop's frames move nothing, draw nothing
  p.run(() => { frameOwner = 'rec'; }); p.tick(5);
  assert.deepStrictEqual(at(), [t0, [], 0]);
  // stepped by the one holding them: at its dt, each drawn
  p.run(() => { frameStep(1 / 30); frameStep(1 / 30); });
  const [t1, dts, draws] = at();
  assert.ok(t1 > t0, 'the camera moved'); assert.deepStrictEqual([dts, draws], [[0.0333, 0.0333], 2]);
  // let go: the loop's again, at its own dt (16 ms a frame here)
  p.run(() => { frameOwner = null; }); p.tick(3);
  const [t2, dts2, draws2] = at();
  assert.ok(t2 > t1, 'the camera moved on'); assert.deepStrictEqual([dts2, draws2], [[0.016, 0.016, 0.016], 3]);
});
