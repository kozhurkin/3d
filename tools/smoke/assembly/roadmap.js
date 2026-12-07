// дорожная карта в панели (src/js/assembly/roadmap.js)
const { runPage, PAGES, check, assert } = require('../harness');

check('прихожая: дорожная карта сборки в панели — ▶/⏸, ■, этапы точками на линии (к началу этапа), у каждого ползунок, под текущим — его шаги, ' +
  'наведение ничего не подсвечивает; только в «Раскладке»', () => {
  const p = runPage(PAGES.app, { parentWin: { appView: 'hall' } }); p.tick();
  const hq = (s) => p.document.querySelector('[data-panel="hall"]').querySelector(s), st = () => p.run(() => VIEWS.hall.assembly.state());
  const map = hq('#h-asm'), q = (s) => map.querySelector(s), lis = () => map.querySelectorAll('.asm-stage'), now = () => lis().findIndex((l) => l.hasAttribute('data-now'));
  const look = () => lis().map((l) => [l.hasAttribute('data-done'), l.querySelector('.asm-fill').style.height, l.querySelector('.asm-t').value]);
  assert.deepStrictEqual([map.hidden, lis().length, p.document.querySelectorAll('.asm-map').length], [true, 0, 2], 'not laid out: none (and the bathroom\'s)');
  hq('#h-layout').click(); p.tick(100);
  p.run(() => VIEWS.hall.assembly.follow(false));   // (the camera not following: the buttons' time, nothing to wait for)
  // the stages: a dot, the name, a slider as long as it is (segments)
  // (the names: as the sliders' labels have them — the small DOM keeps no text written as markup)
  const names = () => lis().map((l) => l.querySelector('.asm-t').getAttribute('aria-label').replace(/^Ход этапа «(.*)»$/, '$1'));
  assert.deepStrictEqual([map.hidden, map.innerHTML.startsWith('<h3>Сборка</h3>'), names().map((n, i) => [n, lis()[i].querySelector('.asm-t').getAttribute('max')])],
    [false, true, [['Правая колонна', '33'], ['Левая колонна', '16'], ['Антресоль', '34'], ['Фасады антресоли', '17']]]);
  assert.strictEqual(lis()[1].querySelector('.asm-dot').getAttribute('aria-label'), 'К этапу «Левая колонна»');
  /* the steps: each stage's as many as its segments (an item's: its building, then standing up and onto its place), shown under the one
     it is in only, once opened — + done, > it is in or about to start, - to come */
  const steps = () => lis().map((l) => { const o = l.querySelector('.asm-steps');
    return o.hidden ? null : o.querySelectorAll('li').map((li) => (li.hasAttribute('data-done') ? '+' : li.hasAttribute('data-now') ? '>' : '-')).join(''); });
  assert.deepStrictEqual(lis().map((l) => l.querySelectorAll('.asm-sub').length), [12, 7, 12, 5]);
  // (the names: the small DOM keeps no text written as markup — the last two by their buttons' place on the timeline)
  assert.deepStrictEqual(lis()[1].querySelectorAll('.asm-sub').slice(-2).map((b) => p.run((k) => VIEWS.hall.assembly.seek(k) && VIEWS.hall.assembly.state().step,
    +b.dataset.k)), ['Поднять стоймя', 'На место']);
  p.run(() => VIEWS.hall.assembly.stop()); p.tick(1);
  // at the start: the first marked, none open
  assert.deepStrictEqual([now(), look().every(([d, h, v]) => !d && h === '0%' && v === '0'), steps()], [0, true, [null, null, null, null]]);
  // the first one's dot or name: open, still at the start; ■ — closed again
  lis()[0].querySelector('.asm-dot').click(); p.tick(1);
  assert.deepStrictEqual([st().t, steps()], [0, ['>' + '-'.repeat(11), null, null, null]]);
  q('.asm-stop').click(); p.tick(1); assert.deepStrictEqual(steps(), [null, null, null, null], '■: none open');
  lis()[0].querySelector('.asm-name').click(); p.tick(1); assert.deepStrictEqual([st().t, steps()[0]], [0, '>' + '-'.repeat(11)], 'its name');
  q('.asm-stop').click(); p.tick(1);
  /* ▶| — the next step: from the start the first one (the base: 0…1), it waits at its end; again — the next (the back panel: its pins,
     it, its screws: 1…4); from the middle of a step — to its end; a caravan's segments with its pins, a step of three (the bench) and its screws — one step */
  assert.deepStrictEqual(q('.asm-next').getAttribute('aria-label'), 'Следующий шаг');
  q('.asm-next').click(); p.tick(20); assert.deepStrictEqual([st().play, map.hasAttribute('data-play'), steps()[0][0]], [true, true, '>']);
  p.tick(200); assert.deepStrictEqual([st().play, st().t, st().step], [false, 1, 'Крепёж']);
  q('.asm-next').click(); p.tick(400); assert.deepStrictEqual([st().play, st().t, st().step], [false, 4, 'Дно правой колонны']);
  p.run(() => VIEWS.hall.assembly.seek(13.5)); p.tick(1); q('.asm-next').click(); p.tick(300); assert.deepStrictEqual([st().play, st().t, st().step], [false, 16, 'Крепёж']);
  p.run(() => VIEWS.hall.assembly.seek(20)); p.tick(1); q('.asm-next').click(); p.tick(500); assert.deepStrictEqual([st().play, st().t], [false, 27]);
  // ▶ after it: on to the end, as ever
  q('.asm-play').click(); p.tick(30); assert.ok(st().play && st().t > 27.4);
  q('.asm-stop').click(); p.tick(1);
  // ▶: it goes, open, ⏸ on the button, the first slider and line with it; ⏸ — it waits
  q('.asm-play').click(); p.tick(20);
  assert.deepStrictEqual([st().play, map.hasAttribute('data-play'), q('.asm-play').getAttribute('aria-label'), steps()[0]], [true, true, 'Пауза', '>' + '-'.repeat(11)]);
  assert.ok(+lis()[0].querySelector('.asm-t').value === st().t && lis()[0].querySelector('.asm-fill').style.height === +(st().t / 33 * 100).toFixed(1) + '%');
  q('.asm-play').click(); const t0 = st().t; p.tick(20);
  assert.deepStrictEqual([st().play, st().t, map.hasAttribute('data-play'), q('.asm-play').getAttribute('aria-label')], [false, t0, false, 'Собрать']);
  // a dot: to its stage's start — the ones before done (filled, their lines full, their sliders at the end), it marked, its first step under it
  lis()[1].querySelector('.asm-dot').click(); p.tick(1);
  assert.deepStrictEqual([st().t, now(), look()], [33, 1, [[true, '100%', '33'], [false, '0%', '0'], [false, '0%', '0'], [false, '0%', '0']]]);
  assert.deepStrictEqual(steps(), [null, '>' + '-'.repeat(6), null, null]);
  // a step: to its start (the left column onto its place)
  lis()[1].querySelectorAll('.asm-sub')[6].click(); p.tick(1);
  assert.deepStrictEqual([st().t, st().step, now(), steps()[1]], [48, 'На место', 1, '+'.repeat(6) + '>']);
  lis()[1].querySelector('.asm-dot').click(); p.tick(1);
  // a slider held while it goes: it waits there; let go — on
  q('.asm-play').click(); p.tick(1);
  const s2 = lis()[2].querySelector('.asm-t'); s2.dispatch('pointerdown'); s2.value = '11.5'; s2.dispatch('input'); p.tick(5);
  assert.deepStrictEqual([st().t, st().play, now(), s2.value, lis()[2].querySelector('.asm-fill').style.height], [60.5, false, 2, '11.5', '33.8%']);
  s2.dispatch('change'); p.tick(10); assert.ok(st().play && st().t > 60.5, 'on again');
  // paused: a slider moved (the keys) — there, still paused (the right column going onto its place: its stage's last step)
  q('.asm-play').click(); const s0 = lis()[0].querySelector('.asm-t'); s0.value = '32.5'; s0.dispatch('input'); s0.dispatch('change'); p.tick(1);
  assert.deepStrictEqual([st().t, st().play, now(), steps()], [32.5, false, 0, ['+'.repeat(11) + '>', null, null, null]]);
  // ■: back to the start, none open
  q('.asm-stop').click(); p.tick(1);
  assert.deepStrictEqual([st().t, now(), look().every(([d, h]) => !d && h === '0%'), steps()], [0, 0, true, [null, null, null, null]]);
  // a stage under the cursor or in focus: nothing changes on the scene (no board see-through; «Рентген» — all, as it was)
  const see = () => p.run(() => { const by = {}; tt.boards('hall')
    .forEach((o) => { const k = o.userData.part.u + (o.userData.solid ? ':see' : ''); by[k] = (by[k] || 0) + 1; }); return Object.keys(by).sort(); });
  const L = lis()[1], F = lis()[3];
  L.dispatch('pointerenter', { pointerType: 'mouse' }); p.tick(1); assert.deepStrictEqual(see(), ['left', 'mezz', 'right'], 'hovered');
  L.dispatch('pointerleave', { pointerType: 'mouse' }); F.dispatch('focusin'); p.tick(1); assert.deepStrictEqual(see(), ['left', 'mezz', 'right'], 'in focus');
  F.dispatch('focusout'); hq('#h-xray').click(); L.dispatch('pointerenter', { pointerType: 'mouse' }); p.tick(1);
  assert.deepStrictEqual(see(), ['left:see', 'mezz:see', 'right:see'], '«Рентген»');
  L.dispatch('pointerleave', { pointerType: 'mouse' }); hq('#h-xray').click(); p.tick(1);
  // two boxes: its own stages; the layout put away: gone
  const m = hq('#h-tMezzOne'); m.checked = false; m.dispatch('change'); p.tick(2);
  assert.deepStrictEqual(names().slice(2), ['Большая антресоль', 'Малая антресоль', 'Фасады антресоли']);
  hq('#h-layout').click(); p.tick(1); assert.strictEqual(map.hidden, true);
  p.tick(100); assert.strictEqual(p.run(() => tt.meshes(tt.fur('hall').model, (q, o) => !!o.userData.solid).length), 0, 'put away: nothing see-through');
});
