// миниатюры этапов (src/js/assembly/thumbs.js): в подсказке над шкалой плеера на сцене (overlay.js)
const { runPage, PAGES, check, assert } = require('../harness');

check('прихожая: миниатюры этапов — по картинке на этап из его досок (с кромкой), рисуются при первом наведении на шкалу, один раз на шкалу; ' +
  'новая шкала — заново; не нарисовалась — подсказка без картинки', () => {
  const p = runPage(PAGES.app, { parentWin: { appView: 'hall' } }); p.tick();
  const hq = (s) => p.document.querySelector('[data-panel="hall"]').querySelector(s), viewer = p.document.querySelector('#viewer');
  // a canvas's picture: data:1, data:2… as they are asked for
  let urls = 0; const mk = p.document.createElement;
  p.document.createElement = (t) => { const e = mk(t); if (t === 'canvas') e.toDataURL = () => 'data:' + ++urls; return e; };
  hq('#h-layout').click(); p.tick(100); p.run(() => VIEWS.hall.assembly.follow(false));
  viewer.dispatch('pointermove', { pointerType: 'mouse' }); p.tick(1);
  /* each picture drawn (not the scene's): the copies made for it (THREE.Mesh since the one before); fail — a picture's drawing throws */
  p.run(() => { window.shots = []; window.made = 0; const M = THREE.Mesh, r = renderer.render;
    THREE.Mesh = function (...a) { window.made++; return new M(...a); };
    renderer.render = (s, c) => { if (s !== scene) { window.shots.push(window.made); window.made = 0; if (window.fail) throw new Error('fail'); } return r(s, c); }; });
  const shots = () => p.run(() => window.shots), bar = () => viewer.querySelectorAll('.ovl').find((o) => !o.hidden);
  const tip = () => bar().querySelector('.ovl-tip'), pic = () => bar().querySelector('.ovl-tip-pic');
  const hover = (x) => { bar().querySelector('.ovl-scale').dispatch('pointermove', { clientX: x, pointerType: 'mouse' }); p.tick(1); };
  // each stage: its boards and their edge banding (as laid out)
  const want = () => p.run(() => { const tl = assembly.timeline(assembly.of(VIEWS.hall.furniture().current)), bs = tt.boards('hall');
    return tl.stages.map((s) => bs.filter((b) => s.parts.includes(b.userData.part)).reduce((n, b) => n + 1 + b.children.filter((c) => c.userData.band).length, 0)); });
  // none drawn before the scale is hovered
  p.tick(20); assert.deepStrictEqual(shots(), []);
  // hovered: all four drawn at once, each of its stage's boards; the tip — the one under the pointer (a stage's after another: none drawn)
  hover(10); const w = want();
  assert.deepStrictEqual([shots(), w.every((n) => n > 0), tip().hidden, pic().hidden, pic().getAttribute('src')], [w, true, false, false, 'data:1']);
  hover(780); assert.deepStrictEqual([pic().getAttribute('src'), shots().length], ['data:4', 4]);
  p.tick(30); hover(400); assert.deepStrictEqual([pic().getAttribute('src'), shots().length], ['data:3', 4], 'once for the timeline');
  // a new timeline (two mezzanine boxes): drawn again — five stages
  const m = hq('#h-tMezzOne'); m.checked = false; m.dispatch('change'); p.tick(2); viewer.dispatch('pointermove', { pointerType: 'mouse' });
  hover(10); assert.deepStrictEqual([shots().length, pic().getAttribute('src')], [9, 'data:5']);
  // not drawn (the renderer fails): the tip with no picture, its names as ever; the scene drawn as ever
  p.run(() => { window.fail = true; }); m.checked = true; m.dispatch('change'); p.tick(2); viewer.dispatch('pointermove', { pointerType: 'mouse' });
  hover(10); p.tick(2);
  assert.deepStrictEqual([shots().length, tip().hidden, pic().hidden, tip().querySelector('.ovl-tip-stage').textContent], [13, false, true, 'Правая колонна']);
});

check('прихожая: миниатюры этапов — с ракурса, с которого открывается вкладка (persp комнаты), весь этап в кадре', () => {
  const p = runPage(PAGES.app, { parentWin: { appView: 'hall' } }); p.tick();
  const hq = (s) => p.document.querySelector('[data-panel="hall"]').querySelector(s), viewer = p.document.querySelector('#viewer');
  // the angles: those home() turns the camera to
  const home = p.run(() => { VIEWS.hall.home(); return [goal.theta, goal.phi]; });
  assert.deepStrictEqual(p.run(() => VIEWS.hall.persp()), home);
  hq('#h-layout').click(); p.tick(100); p.run(() => VIEWS.hall.assembly.follow(false));
  // each picture's camera: where it is from its stage's middle (the stub's matrices: none — the room's axes, MM)
  p.run(() => { window.cams = []; const r = renderer.render;
    renderer.render = (s, c) => { if (s !== scene) window.cams.push(c.position.clone()); return r(s, c); }; });
  viewer.dispatch('pointermove', { pointerType: 'mouse' }); p.tick(1);
  const bar = viewer.querySelectorAll('.ovl').find((o) => !o.hidden);
  bar.querySelector('.ovl-scale').dispatch('pointermove', { clientX: 10, pointerType: 'mouse' }); p.tick(1);
  const ways = p.run(() => { const tl = assembly.timeline(assembly.of(VIEWS.hall.furniture().current)), bs = tt.boards('hall');
    return tl.stages.map((s, i) => { const b = tt.box(bs.filter((m) => s.parts.includes(m.userData.part)).map((m) => m.userData.part));
      const c = window.cams[i], v = [c.x, c.y, c.z].map((u, j) => u / MM - (b[2 * j] + b[2 * j + 1]) / 2), n = Math.hypot(...v);
      return v.map((u) => +(u / n).toFixed(6)); }); });
  const [th, ph] = home, want = [Math.sin(ph) * Math.sin(th), Math.cos(ph), Math.sin(ph) * Math.cos(th)].map((u) => +u.toFixed(6));
  assert.deepStrictEqual([ways.length, ways], [4, ways.map(() => want)]);
});
