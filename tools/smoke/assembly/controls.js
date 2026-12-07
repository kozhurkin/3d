// кнопки сборки в панели (src/js/assembly/controls.js)
const { runPage, PAGES, check, assert } = require('../harness');

check('прихожая: кнопки сборки в панели — «Сборка»: ▶/⏸, ▶|, ■, «камера следит»; списка этапов нет (он — в плеере на сцене); только в «Раскладке»', () => {
  const p = runPage(PAGES.app, { parentWin: { appView: 'hall' } }); p.tick();
  const hq = (s) => p.document.querySelector('[data-panel="hall"]').querySelector(s), st = () => p.run(() => VIEWS.hall.assembly.state());
  const box = hq('#h-asm'), q = (s) => box.querySelector(s);
  assert.deepStrictEqual([box.hidden, q('.asm-play'), p.document.querySelectorAll('.asm-box').length], [true, null, 2], 'not laid out: none (and the bathroom\'s)');
  hq('#h-layout').click(); p.tick(100);
  p.run(() => VIEWS.hall.assembly.follow(false));   // (the camera not following: the buttons' time, nothing to wait for)
  // one row, no stages, steps, sliders; no recorder here — no «Видео»
  assert.deepStrictEqual([box.hidden, box.innerHTML.startsWith('<h3>Сборка</h3>'), box.querySelectorAll('.asm-ctl').length,
    ['.asm-stage', '.asm-sub', '.asm-t', '.asm-rec', '.asm-vid'].map((c) => q(c))], [false, true, 1, [null, null, null, null, null]]);
  assert.deepStrictEqual(['.asm-play', '.asm-next', '.asm-stop', '.asm-cam'].map((c) => q(c).getAttribute('aria-label')),
    ['Собрать', 'Следующий шаг', 'В начало', 'Камера следит за сборкой']);
  /* ▶| — the next step: from the start the first one (the base: 0…1), it waits at its end; again — the next (the back panel: its pins,
     it, its screws: 1…4); from the middle of a step — to its end; a caravan's segments with its pins, a step of three (the bench) and its screws — one step */
  q('.asm-next').click(); p.tick(20); assert.deepStrictEqual([st().play, box.hasAttribute('data-play')], [true, true]);
  p.tick(200); assert.deepStrictEqual([st().play, st().t, st().step], [false, 1, 'Крепёж']);
  q('.asm-next').click(); p.tick(400); assert.deepStrictEqual([st().play, st().t, st().step], [false, 4, 'Дно правой колонны']);
  p.run(() => VIEWS.hall.assembly.seek(13.5)); p.tick(1); q('.asm-next').click(); p.tick(300); assert.deepStrictEqual([st().play, st().t, st().step], [false, 16, 'Крепёж']);
  p.run(() => VIEWS.hall.assembly.seek(20)); p.tick(1); q('.asm-next').click(); p.tick(500); assert.deepStrictEqual([st().play, st().t], [false, 27]);
  // ▶ after it: on to the end, as ever
  q('.asm-play').click(); p.tick(30); assert.ok(st().play && st().t > 27.4);
  // ■: back to the start, waiting
  q('.asm-stop').click(); p.tick(1); assert.deepStrictEqual([st().t, st().play, box.hasAttribute('data-play')], [0, false, false]);
  // ▶: it goes, ⏸ on the button; ⏸ — it waits
  q('.asm-play').click(); p.tick(20);
  assert.deepStrictEqual([st().play, box.hasAttribute('data-play'), q('.asm-play').getAttribute('aria-label')], [true, true, 'Пауза']);
  q('.asm-play').click(); const t0 = st().t; p.tick(20);
  assert.deepStrictEqual([st().play, st().t, box.hasAttribute('data-play'), q('.asm-play').getAttribute('aria-label')], [false, t0, false, 'Собрать']);
  // the camera's button: pressed as the player has it
  q('.asm-cam').click(); p.tick(1); assert.deepStrictEqual([p.run(() => VIEWS.hall.assembly.follow()), q('.asm-cam').getAttribute('aria-pressed')], [true, 'true']);
  q('.asm-cam').click(); p.tick(1); assert.deepStrictEqual([p.run(() => VIEWS.hall.assembly.follow()), q('.asm-cam').getAttribute('aria-pressed')], [false, 'false']);
  // the layout put away: gone
  hq('#h-layout').click(); p.tick(1); assert.strictEqual(box.hidden, true);
});
