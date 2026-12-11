// панель прихожей: отделка, настройки, что остаётся после перезагрузки (src/js/rooms/hall.js)
const { runPage, PAGES, check, assert } = require('../harness');

check('прихожая: отделка, фасады, «Стены и двери», размеры, деталировка, настройки по умолчанию', () => {
  const storage = new Map();
  let p = runPage(PAGES.app, { storage, parentWin: { appView: 'hall' } }); p.tick();
  let hp = p.document.querySelector('[data-panel="hall"]');
  const hq = (s) => hp.querySelector(s), sub = () => hq('#h-cabSize').textContent + ' · ' + hq('#h-cab').textContent;
  const pressed = () => hp.querySelectorAll('[data-door]').filter((b) => b.getAttribute('aria-pressed') === 'true').map((b) => b.dataset.door);
  // finishes: the basic natural wood decor on both at first; the swatch menu has the carcass and the fronts only
  assert.strictEqual(hq('[data-basic="H1385_ST40"]').querySelector('.tags').innerHTML, '<b>К</b><b>Ф</b>');
  {
    const ctx = p.document.getElementById('ctx');
    hq('[data-basic="H1367_ST40"]').dispatch('contextmenu', { clientX: 100, clientY: 100 });
    assert.deepStrictEqual(ctx.querySelectorAll('[data-where]').filter((b) => !b.hidden).map((b) => b.dataset.where), ['carcass', 'front']);
    ctx.querySelector('[data-where="front"]').click();
    // two decors: the area of each, by its full name
    assert.match(sub(), new RegExp('мм · корпус — Дуб Каселла натуральный H1385 ST40; фасады — Дуб Каселла натуральный светлый H1367 ST40 '
      + '· 33 детали · 159 ед\\. фурнитуры · ЛДСП 16 · Дуб Каселла натуральный H1385 ST40: [\\d.]+ м²; ЛДСП 16 · Дуб Каселла натуральный светлый H1367 ST40: [\\d.]+ м²$'));
  }
  // eight dimension lines and three between the shelves (a line and a label each)
  assert.strictEqual(p.run('VIEWS.hall.furniture().dims.children.length'), 22);
  // fronts
  assert.deepStrictEqual(pressed(), ['closed']);
  hq('[data-door="open"]').click();
  assert.strictEqual(p.run('VIEWS.hall.furniture().doors.every(d=>d.t===d.max)'), true);
  hq('[data-door="hidden"]').click(); assert.deepStrictEqual(pressed(), ['hidden']);
  // no box for the entrance door (it opens by a click on it)
  assert.strictEqual(hq('#h-tEntry'), null);
  // «Стены и двери» off: the walls, the entrance door and its swing go
  const walls = hq('#h-tWall'); walls.checked = false; walls.dispatch('change'); p.tick();
  assert.deepStrictEqual(p.run('[wallGroup.visible, doorGroup.visible, arcs.visible]'), [false, false, false]);
  walls.checked = true; walls.dispatch('change'); p.tick();
  assert.deepStrictEqual(p.run('[wallGroup.visible, doorGroup.visible]'), [true, true]);
  // cut list: every part; the same as CSV
  assert.match(hq('#h-tot').innerHTML, /^<span>33 детали<\/span>/);
  const csv = hq('#h-csv').value.split('\n');
  assert.strictEqual(csv.slice(1).reduce((s, l) => s + +l.split(';')[5], 0), 33);
  // a narrower and lower opening on the plan: the opening in the light follows it
  p.run('setModel({eD0:150, eD1:900, eDH:1990})'); p.tick();
  assert.strictEqual(hq('#h-Ow').textContent, '714 × 1972 мм');
  p.run('setModel({})'); p.tick();
  // remembered: the cabinet and its finishes, without what follows the walls
  const gc = hq('[data-p="Gc"]'); gc.value = '20'; gc.dispatch('input');
  hq('[data-catalog="egger"]').click();
  p.document.getElementById('decorModal').querySelector('[data-dm-id="H3154_ST36"]').click();
  hq('#h-saveDef').click();
  const saved = JSON.parse(storage.get('apt-hall-v2'));
  assert.deepStrictEqual([saved.P.Gc, ['W', 'H', 'Lw', 'Rw', 'Ht', 'Rv'].some((k) => k in saved.P), saved.FIN.front.decor], [20, false, 'H3154_ST36']);
  p = runPage(PAGES.app, { storage, parentWin: { appView: 'hall' } }); p.tick();
  hp = p.document.querySelector('[data-panel="hall"]');
  assert.deepStrictEqual(p.run('(f=>[f.P.H,f.P.Ht,f.P.Lw])(VIEWS.hall.furniture())'), [2580, 582, 72]);
  assert.match(sub(), /^1192 × 2580 × 400 мм · Дуб Чарльстон тёмно-коричневый/);
  assert.deepStrictEqual(pressed(), ['hidden'], 'the view remembers the fronts taken off');
  hq('#h-resetDef').click();
  assert.deepStrictEqual(p.run('(f=>[f.P.H,f.P.Ht])(VIEWS.hall.furniture())'), [2590, 592]);
  assert.ok(!storage.has('apt-hall-v2'));
  assert.strictEqual(sub(), '1192 × 2590 × 400 мм · Дуб Каселла натуральный H1385 ST40 · 33 детали · 159 ед. фурнитуры · ЛДСП 16: 6.83 м²');
});

check('прихожая: выбранный цвет остаётся после перезагрузки, «Вернуть исходные» возвращает исходный', () => {
  const storage = new Map();
  const open = () => { const p = runPage(PAGES.app, { storage, parentWin: { appView: 'hall' } }); p.tick(); return p; };
  let p = open();
  const hq = (s) => p.document.querySelector('[data-panel="hall"]').querySelector(s);
  assert.strictEqual(p.run(() => VS.hall.fin), undefined, 'nothing kept before a choice');
  hq('[data-catalog="egger"]').click();
  const dm = p.document.getElementById('decorModal');
  dm.querySelector('[data-dm-cat="uni"]').click();
  dm.querySelector('[data-dm-id="W1000_ST9"]').click();
  const chosen = p.run(() => VS.hall.fin.front);
  assert.strictEqual(chosen.decor, 'W1000_ST9');
  // a reload: the same browser storage, the carcass and the fronts in the colour chosen, the panel shows it
  p = open();
  assert.deepStrictEqual(p.run(() => [VS.hall.fin.carcass, VS.hall.fin.front]), [chosen, chosen]);
  assert.ok(hq('#h-cab').textContent.startsWith(chosen.name + ' · '), 'the cabinet\'s line names it');
  assert.strictEqual(hq('[data-basic="W1000_ST9"]').getAttribute('aria-pressed'), 'true');
  assert.strictEqual(hq('[data-basic="W1000_ST9"]').querySelector('.tags').innerHTML, '<b>К</b><b>Ф</b>');
  // only the hall's: the bathroom keeps its own
  assert.strictEqual(p.run(() => VS.bath.fin), undefined);
  // back to the defaults: the factory finish, and it is the one kept
  hq('#h-resetDef').click();
  p = open();
  assert.deepStrictEqual(p.run(() => VS.hall.fin.front), { type: 'wood', decor: 'H1385_ST40' });
});

check('прихожая: «Антресоль одним корпусом» остаётся после перезагрузки', () => {
  const storage = new Map();
  const open = () => { const p = runPage(PAGES.app, { storage, parentWin: { appView: 'hall' } }); p.tick(); return p; };
  let p = open();
  const one = () => p.document.querySelector('#h-tMezzOne');
  // one box to start with
  assert.deepStrictEqual([one().checked, p.run(() => tt.fur('hall').P.mezzOne)], [true, true]);
  assert.ok(p.run(() => tt.fur('hall').current.parts.some((q) => q.name === 'Перегородка антресоли')));
  one().checked = false; one().dispatch('change');
  // a reload: two boxes, the switch off
  p = open();
  assert.deepStrictEqual([one().checked, p.run(() => tt.fur('hall').P.mezzOne)], [false, false]);
  assert.ok(!p.run(() => tt.fur('hall').current.parts.some((q) => q.name === 'Перегородка антресоли')));
  one().checked = true; one().dispatch('change');
  p = open();
  assert.deepStrictEqual([one().checked, p.run(() => tt.fur('hall').P.mezzOne)], [true, true]);
});
