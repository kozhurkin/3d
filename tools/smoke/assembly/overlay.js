// плеер сборки на сцене (src/js/assembly/overlay.js): полоса внизу сцены
const { runPage, PAGES, check, assert } = require('../harness');

// the hall laid out, the camera not following (nothing to wait for); its bar, the scene, its state; a mouse or a finger on the scene
function laid() {
  const p = runPage(PAGES.app, { parentWin: { appView: 'hall' } }); p.tick();
  const hq = (s) => p.document.querySelector('[data-panel="hall"]').querySelector(s), viewer = p.document.querySelector('#viewer');
  const bars = () => viewer.querySelectorAll('.ovl'), bar = () => bars().find((o) => !o.hidden), st = () => p.run(() => VIEWS.hall.assembly.state());
  const move = () => viewer.dispatch('pointermove', { pointerType: 'mouse' }), seek = (t) => { p.run((t) => VIEWS.hall.assembly.seek(t), t); p.tick(1); };
  return { p, hq, viewer, bars, bar, st, move, seek };
}

check('прихожая: плеер на сцене — только в «Раскладке»; виден, пока курсор на сцене (сборка идёт — прячется, когда курсор стоит), ' +
  'над самой полосой — не прячется; касание — на время; кнопки сцены над ним', () => {
  const { p, hq, viewer, bars, bar, st, move } = laid();
  const seen = () => [!!bar() && bar().hasAttribute('data-show'), viewer.hasAttribute('data-ovl')];
  assert.deepStrictEqual([bars().length, bars().every((o) => o.hidden)], [2, true], 'not laid out: none (the hall\'s and the bathroom\'s)');
  hq('#h-layout').click(); p.tick(100); p.run(() => VIEWS.hall.assembly.follow(false));
  assert.ok(bar(), 'laid out: the bar');
  assert.deepStrictEqual(seen(), [false, false], 'the pointer not moved yet: not seen');
  move(); p.tick(1); assert.deepStrictEqual(seen(), [true, true], 'moved: seen, the scene\'s buttons above it');
  p.tick(200); assert.deepStrictEqual(seen(), [true, true], 'paused: seen while the pointer is on the scene');
  // going: hidden once the pointer is still OVL.idle (2.5 s), again as it moves
  bar().querySelector('.ovl-play').click(); move(); p.tick(100); assert.deepStrictEqual(seen(), [true, true], 'going, 1.6 s still');
  p.tick(80); assert.deepStrictEqual(seen(), [false, false], 'going, 2.9 s still: hidden');
  move(); p.tick(1); assert.deepStrictEqual(seen(), [true, true]);
  // over the bar: kept; off it — as the pointer has it
  bar().dispatch('pointerenter', { pointerType: 'mouse' }); p.tick(200); assert.deepStrictEqual(seen(), [true, true], 'over the bar');
  bar().dispatch('pointerleave', { pointerType: 'mouse' }); p.tick(1); assert.deepStrictEqual(seen(), [false, false], 'off it, still long');
  // paused, the pointer off the scene: hidden
  bar().querySelector('.ovl-play').click(); move(); p.tick(1); assert.deepStrictEqual([st().play, ...seen()], [false, true, true]);
  viewer.dispatch('pointerleave', { pointerType: 'mouse' }); p.tick(1); assert.deepStrictEqual(seen(), [false, false], 'off the scene');
  // a touch: seen for 2.5 s, paused too
  viewer.dispatch('pointerdown', { pointerType: 'touch' }); p.tick(100); assert.deepStrictEqual(seen(), [true, true], 'touched');
  p.tick(80); assert.deepStrictEqual(seen(), [false, false], 'touched 2.9 s ago');
  // the layout put away: none, the buttons down
  move(); p.tick(1); hq('#h-layout').click(); p.tick(1);
  assert.deepStrictEqual([bars().every((o) => o.hidden), viewer.hasAttribute('data-ovl')], [true, false]);
});

check('прихожая: плеер на сцене — ▶/⏸, ⏭ к началу следующего шага (идёт или стоит — как было), подпись «Шаг k из N · этап › шаг», ' +
  'клик по шкале — туда, заливка', () => {
  const { p, hq, bar, st, move, seek } = laid();
  hq('#h-layout').click(); p.tick(100); p.run(() => VIEWS.hall.assembly.follow(false)); move(); p.tick(1);
  const q = (s) => bar().querySelector(s), label = () => q('.ovl-label').textContent, next = () => { q('.ovl-next').click(); p.tick(1); };
  const heads = p.run(() => { const tl = assembly.timeline(assembly.of(VIEWS.hall.furniture().current)); return tl.heads.filter(Boolean); });
  assert.deepStrictEqual([heads.length, label(), q('.ovl-fill').style.width], [36, `Шаг 1 из 36 · Правая колонна › ${heads[0]}`, '0%']);
  // ▶: going, ⏸ on it; ⏸ — it waits
  q('.ovl-play').click(); p.tick(20);
  assert.deepStrictEqual([st().play, bar().hasAttribute('data-play'), q('.ovl-play').getAttribute('aria-label')], [true, true, 'Пауза']);
  q('.ovl-play').click(); const t0 = st().t; p.tick(20);
  assert.deepStrictEqual([st().play, st().t, bar().hasAttribute('data-play'), q('.ovl-play').getAttribute('aria-label')], [false, t0, false, 'Собрать']);
  // ⏭ paused: the next step's start, still paused (the base 0…1, the back panel 1…4 — its pins, it, its screws; from its middle — on)
  seek(0); next(); assert.deepStrictEqual([st().t, st().play, label()], [1, false, `Шаг 2 из 36 · Правая колонна › ${heads[1]}`]);
  next(); assert.strictEqual(st().t, 4); seek(2.5); next(); assert.strictEqual(st().t, 4);
  // a stage's last step: the next stage's start; the label — the step, its stage
  seek(48); assert.strictEqual(label(), 'Шаг 19 из 36 · Левая колонна › На место');
  next(); assert.deepStrictEqual([st().t, label()], [49, 'Шаг 20 из 36 · Антресоль › ' + heads[19]]);
  // the last step: ⏭ off, nothing
  seek(99.5); assert.strictEqual(q('.ovl-next').disabled, true); next(); assert.strictEqual(st().t, 99.5);
  seek(100); assert.deepStrictEqual([label(), q('.ovl-fill').style.width], ['Шаг 36 из 36 · Фасады антресоли › ' + heads[35], '100%']);
  // ⏭ going: still going, from the next step's start
  seek(0); q('.ovl-play').click(); p.tick(10); next(); p.tick(1); assert.deepStrictEqual([st().play, st().t > 1 && st().t < 1.1], [true, true]);
  q('.ovl-play').click();
  // the roadmap's ▶| (a step, then it waits), ⏭ on the way: the step it is at now to its end — not back to where the one before ended
  seek(0); hq('#h-asm .asm-next').click(); p.tick(5); next(); p.tick(400); assert.deepStrictEqual([st().play, st().t], [false, 4]);
  // the scale: a click — there (its middle: half of 100 segments)
  q('.ovl-scale').dispatch('click', { clientX: 400 }); p.tick(1); assert.deepStrictEqual([st().t, q('.ovl-fill').style.width], [50, '50%']);
});

check('прихожая: плеер на сцене — во время записи видео его нет', () => {
  const { p, hq, bars, move } = laid();
  p.ctx.MediaRecorder = class { constructor() { this.state = 'inactive'; } static isTypeSupported(t) { return t === 'video/webm'; }
    start() { this.state = 'recording'; } stop() { this.state = 'inactive'; } };
  p.run(() => { canvas.captureStream = () => ({ getTracks: () => [] }); });
  hq('#h-layout').click(); p.tick(100); p.run(() => VIEWS.hall.assembly.follow(false)); move(); p.tick(1);
  assert.strictEqual(bars().some((o) => !o.hidden), true);
  hq('#h-asm .asm-rec').click(); move(); p.tick(2);
  assert.deepStrictEqual([p.run(() => VIEWS.hall.assembly.state().play), bars().every((o) => o.hidden), p.document.querySelector('#viewer').hasAttribute('data-ovl')],
    [true, true, false]);
});
