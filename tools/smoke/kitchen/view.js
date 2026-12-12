// вкладка «Кухня»: стены и рамка, переходы, отделка, фасады, деталировка, размерные линии, что видно (src/js/rooms/kitchen/view.js)
const { all, matches, runPage, DECOR_PARENT, PAGES, check, slide, kitchenWalls, vec, assert } = require('../harness');

check('кухня: стены кухни, обрезанные рамкой', () => {
  const p = runPage(PAGES.app, { parentWin: { appView: 'kitchen' } }); p.tick();
  assert.strictEqual(p.run('view'), 'kitchen');
  // the kitchen view: kitchen wall 2200 × 100 behind x 0..W; left wall 200 thick from the back of the kitchen wall to L = 1350
  assert.deepStrictEqual(p.run(kitchenWalls), [
    { id: 'leftOuter', r: [-2250, -2050, 1900, 3350], fade: '-x' },
    { id: 'kitchen', r: [-2050, 150, 1900, 2000], fade: '-z' },
  ]);
  assert.deepStrictEqual(p.run('[wallParts.length, doors.map(d=>d.g.visible)]'), [2, [false, false]], 'two wall pieces, no doors, no window');
  const kp = p.document.querySelector('[data-panel="kitchen"]');
  assert.strictEqual(kp.hidden, false); assert.strictEqual(p.document.querySelector('[data-panel="plan"]').hidden, true);
  assert.ok(matches(p.document.getElementById('shared'), '[data-panel="kitchen"] #shared'), 'light and wall colour moved to the kitchen');
  assert.strictEqual(kp.querySelector('#kFrameLOut').textContent, 1350);
  // camera: «3/4» on the first visit, at the kitchen's cabinets (its origin on the plan −2050, 2000)
  assert.deepStrictEqual(vec(p, 'goalT'), [-1.2, 1.3, 2.45]); assert.deepStrictEqual(vec(p, 'cam.target'), [-1.2, 1.3, 2.45]);
  kp.querySelector('[data-cam="sink"]').click();
  assert.deepStrictEqual(vec(p, 'goalT'), [-1.825, 0.9, 2.3]);
});

check('кухня: рамка левой стены, переходы и размеры с «Планировки»', () => {
  const storage = new Map();
  const p = runPage(PAGES.app, { storage, parentWin: { appView: 'kitchen' } }); p.tick();
  const fl = p.document.getElementById('kFrameL');
  fl.value = '2000'; fl.dispatch('input');
  assert.deepStrictEqual(p.run(kitchenWalls)[0].r, [-2250, -2050, 1900, 4000]);
  assert.deepStrictEqual(JSON.parse(storage.get('apt-view-kitchen-v1')), { Wm: 'auto', Wh: 100, L: 2000, sizes: true, decor: true, fronts: 'closed', dims: true, walls: true });
  fl.value = '9000'; fl.dispatch('input');   // no further than 2650 from the kitchen wall
  assert.deepStrictEqual(p.run(kitchenWalls).map((w) => w.r[3]), [4650, 2000]);
  assert.deepStrictEqual([fl.max, fl.value], [2650, 2650]);
  // to the plan and back: all walls and doors there, the kitchen camera where it was left
  p.document.querySelector('[data-cam="sink"]').click();
  p.run('showView("plan")'); p.fly();
  assert.deepStrictEqual(p.run('[view, wallLines.length, doors.map(d=>d.g.visible)]'), ['plan', 13, [true, true]]);
  assert.ok(matches(p.document.getElementById('shared'), '[data-panel="plan"] #shared'));
  // a size changed on the plan reaches the kitchen
  slide(p, 'bW', 2050);
  p.run('showView("kitchen")'); p.fly();
  assert.deepStrictEqual(vec(p, 'goalT'), [-1.925, 0.9, 2.3], 'sink target, kitchen moved 100 left');
  assert.deepStrictEqual(p.run(kitchenWalls).map((w) => w.r), [[-2350, -2150, 1900, 4650], [-2150, 150, 1900, 2000]]);
  assert.match(p.document.getElementById('kSub').textContent, /стена 2300/);
});

check('кухня: плита EGGER — скриптом egger/plates/<код>.js в странице-оболочке; не загрузилась — декор в своём цвете, в консоли — какая', () => {
  const head = { kids: [], appendChild(sc) { this.kids.push(sc); } };
  const document = { head, createElement: () => ({ remove() { head.kids = head.kids.filter((x) => x !== this); } }) };
  const p = runPage(PAGES.app, { parentWin: { appView: 'kitchen', document } }); p.tick();
  p.run(() => { window._warns = []; console.warn = (m) => _warns.push(m); });
  const kq = (s) => p.document.querySelector('[data-panel="kitchen"]').querySelector(s), dm = p.document.getElementById('decorModal');
  kq('[data-catalog="egger"]').click(); dm.querySelector('[data-dm-id="H1250_ST36"]').click();
  assert.deepStrictEqual(head.kids.map((sc) => sc.src), ['egger/plates/H1250.js']);
  assert.deepStrictEqual(p.run(() => Object.keys(parent.__eggerPlateWait)), ['H1250']);
  head.kids[0].onerror();
  assert.deepStrictEqual([head.kids.length, p.run(() => [Object.keys(parent.__eggerPlateWait), _warns])],
    [0, [[], ['EGGER: не загрузилась текстура egger/plates/H1250.js']]]);
  assert.strictEqual(p.run(() => getTex('H1250_ST36').image.width), 4, 'the texture stays its stand-in colour');
});

check('кухня: каталог не загрузился — базовые декоры условные, плашка каталога ничего не открывает', () => {
  const p = runPage(PAGES.app, { parentWin: { appView: 'kitchen', EGGER_CATALOG: undefined } }); p.tick();
  const kp = p.document.querySelector('[data-panel="kitchen"]'), kq = (s) => kp.querySelector(s), sub = () => kq('#kSub').textContent;
  const dm = p.document.getElementById('decorModal'), cat = kq('[data-catalog="egger"]');
  assert.deepStrictEqual([cat.disabled, cat.querySelector('[data-cat-sub]').textContent], [true, 'не загрузился']);
  assert.ok(['Древесный коричневый<br><small>H1386 ST40', 'Монотонный белый<br><small>W1000 ST9'].every((t) => kq('[data-palette]').innerHTML.includes(t)));
  cat.click(); kq('[data-fin-pick="carcass"]').click();
  assert.strictEqual(dm.hidden, true);
  // the defaults are basic decors: their stand-ins, known by their codes; so is a basic swatch's pick
  assert.match(sub(), /корпус — Монотонный белый; фасады — Монотонный бежевый; столешница — Древесный натуральный$/);
  assert.strictEqual(kq('[data-basic="W1000_ST9"] .tags').innerHTML, '<b>К</b>');
  kq('[data-basic="U732_ST9"]').click();
  assert.match(sub(), /мм · Монотонный серый; столешница/);
  kq('[data-basic="H1386_ST40"]').click();
  assert.match(sub(), /мм · Древесный коричневый; столешница/);
  assert.strictEqual(kq('[data-basic="H1386_ST40"] .tags').innerHTML, '<b>К</b><b>Ф</b>');
});

check('кухня: отделка — базовые, каталог EGGER (3 категории), недавние, меню образца, свой цвет', () => {
  const p = runPage(PAGES.app, { parentWin: { appView: 'kitchen' } }); p.tick();
  const kp = p.document.querySelector('[data-panel="kitchen"]'), kq = (s) => kp.querySelector(s), sub = () => kq('#kSub').textContent;
  assert.deepStrictEqual(kp.querySelectorAll('[data-basic]').map((b) => b.dataset.basic),
    ['H1367_ST40', 'H1385_ST40', 'H1386_ST40', 'W1000_ST9', 'U702_ST9', 'U732_ST9'], 'базовые декоры — по коду: три древесных, три монотонных');
  assert.deepStrictEqual(kp.querySelectorAll('[data-catalog]').map((b) => b.dataset.catalog), ['egger', 'ral']);
  assert.ok(kq('[data-catalog="egger"] .sw-logo svg'), 'логотип EGGER на плашке');
  assert.ok(kq('[data-catalog="ral"] .sw-logo svg'), 'логотип RAL на плашке');
  assert.strictEqual(kq('[data-catalog="ral"] [data-ral-sub]').textContent, '216 цветов');
  assert.ok(matches(kq('#k-ccCard'), '[aria-label="Каталог и цвет"] .cc'), 'own colour card stays in the decor box');
  // action tiles (EGGER catalog, RAL palette & own colour) never get active frame; the defaults are basic decors (by code): on their swatches, not in recent
  const tags = (s) => kq(s).querySelector('.tags').innerHTML;
  assert.strictEqual(kq('[data-catalog="egger"]').getAttribute('aria-pressed'), null);
  assert.strictEqual(kq('[data-catalog="ral"]').getAttribute('aria-pressed'), null);
  assert.strictEqual(tags('[data-basic="W1000_ST9"]'), '<b>К</b>');
  assert.strictEqual(tags('[data-basic="U702_ST9"]'), '<b>Ф</b>');
  assert.strictEqual(tags('[data-basic="H1385_ST40"]'), '<b>С</b><b>А</b>');
  assert.strictEqual(kq('[data-recent-box]').hidden, true);
  // with the catalog the defaults (basic decors) are its decors of their codes: their names; the swatches name them so
  assert.ok(['Дуб Каселла коричневый<br><small>H1386 ST40', 'Белый Премиум<br><small>W1000 ST9'].every((t) => kq('[data-palette]').innerHTML.includes(t)));
  assert.ok(!kq('[data-palette]').innerHTML.includes('Древесный'), 'no stand-in label with the catalog there');
  assert.match(sub(), /корпус — Белый Премиум W1000 ST9; фасады — Кашемир серый U702 ST9; столешница — Дуб Каселла натуральный H1385 ST40/);
  // open unified EGGER catalog: all 3 categories deduplicated by decor code (wood 80, uni 86, material 15 = 181)
  assert.strictEqual(kq('[data-catalog="egger"] [data-cat-sub]').textContent, '181 декор');
  const dm = p.document.getElementById('decorModal'), dmq = (s) => dm.querySelector(s);
  kq('[data-catalog="egger"]').click();
  assert.strictEqual(dm.hidden, false);
  const dmPressed = () => dm.querySelectorAll('[data-dm-id]').filter((b) => b.getAttribute('aria-pressed') === 'true').map((b) => b.dataset.dmId).sort();
  assert.deepStrictEqual(dmPressed(), ['H1385_ST40'], 'the worktop\'s basic decor (H1385 ST40) is marked');
  assert.deepStrictEqual(dm.querySelectorAll('[data-dm-cat]').map((b) => [b.dataset.dmCat, b.hidden, b.querySelector('small').textContent]),
    [['wood', false, '80'], ['uni', false, '86'], ['material', false, '15']]);
  dmq('[data-dm-id="H1180_ST37"]').click();
  assert.strictEqual(dm.hidden, true);
  assert.match(sub(), /потолок 2600 мм · Дуб Галифакс натуральный H1180 ST37; столешница — Дуб Каселла/);
  // switch to uni: Белый Премиум appears once (W1000 ST9), and searching another structure (W1000 TM) still finds it
  kq('[data-catalog="egger"]').click();
  assert.deepStrictEqual(dmPressed(), ['H1180_ST37', 'H1385_ST40'], 'the cards of the finishes now, found anew on opening');
  dmq('[data-dm-cat="uni"]').click();
  const q = dmq('#dmSearch'); q.value = 'Белый Премиум'; q.dispatch('input');
  assert.deepStrictEqual(dm.querySelectorAll('[data-dm-id]').map((b) => b.dataset.dmId), ['W1000_ST9']);
  q.value = 'W1000 TM'; q.dispatch('input');
  assert.deepStrictEqual(dm.querySelectorAll('[data-dm-id]').map((b) => b.dataset.dmId), ['W1000_ST9']);
  dmq('[data-dm-where="top"]').click();
  dmq('[data-dm-id="W1000_ST9"]').click();
  assert.strictEqual(dm.hidden, true);
  assert.match(sub(), /столешница — Белый Премиум W1000 ST9$/);
  assert.strictEqual(p.run(() => tt.meshes(tt.fur().model, (p) => p.mat === 'top')[0].material[2].map), null, 'монотонный декор — чистый цвет без текстуры');
  // material category + cross-category search jump hint
  kq('[data-catalog="egger"]').click();
  dmq('[data-dm-cat="material"]').click();
  assert.strictEqual(dm.querySelectorAll('[data-dm-id]').length, 15);
  q.value = 'Каселла'; q.dispatch('input');
  assert.ok(dmq('[data-dm-jump="wood"]'), 'подсказка перейти в Древесные при поиске');
  dmq('[data-dm-jump="wood"]').click();
  assert.strictEqual(dm.querySelectorAll('[data-dm-id]').length, 4, 'все 4 Дуба Каселла в Древесных');
  dmq('#dmClose').click();
  assert.strictEqual(dm.hidden, true);
  // non-legacy catalog wood decor (Ясень Наварра): loads egger/plates/H1250.js lazily and caches via __eggerPlate
  kq('[data-catalog="egger"]').click();
  dmq('[data-dm-id="H1250_ST36"]').click();
  assert.match(sub(), /Ясень Наварра H1250 ST36/);
  // in DECORS — the catalog's textured boards only (95), each with its picture: an old photo of its code (9) or its plate
  assert.deepStrictEqual(p.run(() => { const ks = Object.keys(DECORS).filter((k) => EGGER.decors[k]);
    return [ks.length, ks.filter((k) => DECORS[k].img).length, ks.filter((k) => !DECORS[k].img && !DECORS[k].plateJs)]; }), [95, 9, []]);
  // their thumbs — built into the page (build.js), so they show on file:// too
  assert.deepStrictEqual(p.run(() => eggerBoardList().filter(([, d]) => eggerCatOf(d) !== 'uni').map(([id]) => eggerThumbOf(id).slice(0, 23))
    .filter((t) => t !== 'data:image/webp;base64,')), []);
  assert.deepStrictEqual(p.run(() => [DECORS.H1250_ST36.plateJs, DECORS.H1250_ST36.plateKey, typeof window.__eggerPlate]),
    ['plates/H1250.js', 'H1250', 'function']);
  assert.strictEqual(p.run(() => { window.__eggerPlate('H1250', 'data:image/jpeg;base64,AA'); return window.__eggerPlateCache.H1250; }),
    'data:image/jpeg;base64,AA');
  // the swatch menu on a basic decor paints one group: the apron on its own, then back with the worktop
  const ctx = p.document.getElementById('ctx');
  kq('[data-basic="H1386_ST40"]').dispatch('contextmenu', { clientX: 1, clientY: 1 });
  assert.strictEqual(ctx.hidden, false);
  assert.deepStrictEqual(ctx.querySelectorAll('[data-where]').filter((b) => !b.hidden).map((b) => b.dataset.where), ['carcass', 'front', 'top', 'apron']);
  ctx.querySelector('[data-where="apron"]').click();
  assert.match(kq('#k-finNow').innerHTML, /Фартук<\/span>.*Дуб Каселла коричневый H1386 ST40.*id="k-apronReset"/);
  kq('#k-apronReset').click();
  assert.match(kq('#k-finNow').innerHTML, /Фартук<\/span>.*как столешница/);
  // active + recent catalog decors under basic swatches (up to 6 cards, cross-room sync) and clickable .finnow rows
  assert.strictEqual(kq('[data-recent-box]').hidden, false);
  const recIds = () => kp.querySelectorAll('[data-recent-id]').map((b) => b.dataset.recentId);
  assert.ok(recIds().includes('H1250_ST36') && recIds().includes('H1180_ST37'), 'active and recent shown');
  assert.ok(!recIds().includes('W1000_ST9'), 'a basic decor picked in the catalog is not a recent one');
  assert.ok(recIds().length <= 6);
  assert.strictEqual(kq('[data-recent-id="H1250_ST36"]').querySelector('.tags').innerHTML, '<b>К</b><b>Ф</b>');
  // cross-room: hall also sees recently picked catalog decors
  const hp = p.document.querySelector('[data-panel="hall"]');
  assert.strictEqual(hp.querySelector('[data-recent-box]').hidden, false);
  assert.ok(hp.querySelector('[data-recent-id="H1250_ST36"]'));
  // click on a recent card switches finish directly without opening the modal AND keeps card order stable
  const orderBefore = recIds();
  kq('[data-recent-id="H1180_ST37"]').click();
  assert.match(sub(), /Дуб Галифакс натуральный H1180 ST37/);
  assert.deepStrictEqual(recIds(), orderBefore, 'clicking an existing recent card does not reshuffle slots');
  // the menu of a recent card and of a catalog card: one group only (the catalog's closes)
  kq('[data-recent-id="H1250_ST36"]').dispatch('contextmenu', { clientX: 1, clientY: 1 }); ctx.querySelector('[data-where="front"]').click();
  assert.match(sub(), /корпус — Дуб Галифакс натуральный H1180 ST37; фасады — Ясень Наварра H1250 ST36;/);
  kq('[data-catalog="egger"]').click(); dmq('[data-dm-id="H3154_ST36"]').dispatch('contextmenu', { clientX: 1, clientY: 1 });
  ctx.querySelector('[data-where="carcass"]').click();
  assert.strictEqual(dm.hidden, true);
  assert.match(sub(), /корпус — Дуб Чарльстон тёмно-коричневый H3154 ST36; фасады — Ясень Наварра H1250 ST36;/);
  // click on a .finnow row opens catalog pre-targeted at that group and category
  kq('[data-fin-pick="top"]').click();
  assert.strictEqual(dm.hidden, false);
  assert.strictEqual(dmq('[data-dm-where="top"]').getAttribute('aria-pressed'), 'true');
  assert.strictEqual(dmq('[data-dm-cat="uni"]').getAttribute('aria-pressed'), 'true');
  dmq('#dmClose').click();
  // basic plain swatch paints carcass+fronts, marks active tags, and is not duplicated into «Выбранные и недавние»
  kq('[data-basic="W1000_ST9"]').click();
  assert.match(sub(), /Белый Премиум W1000 ST9; столешница/);
  assert.strictEqual(kq('[data-basic="W1000_ST9"]').getAttribute('aria-pressed'), 'true');
  assert.strictEqual(tags('[data-basic="W1000_ST9"]'), '<b>К</b><b>Ф</b><b>С</b><b>А</b>', 'the worktop is W1000 ST9 from the catalog: the same code');
  assert.strictEqual(kq('[data-recent-id="W1000_ST9"]'), null, 'basic plain not added to recent');
  // own colour: added into «Выбранные и недавние» (live drag updates one slot, no active frame on ccCard)
  const cc = kq('#k-uniColor');
  cc.click(); cc.value = '#112233'; cc.dispatch('input');
  cc.value = '#123456'; cc.dispatch('input'); cc.dispatch('change');
  assert.match(sub(), /Свой цвет #123456; столешница/);
  assert.strictEqual(kq('#k-ccCard').classList.contains('on'), false, 'no active frame on Свой цвет');
  assert.strictEqual(kq('[data-recent-id="#112233"]'), null, 'intermediate drag colour replaced in place');
  assert.strictEqual(kq('[data-recent-id="#123456"]').getAttribute('aria-pressed'), 'true');
  assert.strictEqual(tags('[data-recent-id="#123456"]'), '<b>К</b><b>Ф</b>');
  const ec = kq('#k-Ec'); ec.value = '60'; ec.dispatch('input');
  assert.strictEqual(kq('#k-oEc').textContent, '60%');
});

check('кухня: фасады, деталировка, настройки по умолчанию', () => {
  const storage = new Map();
  let p = runPage(PAGES.app, { storage, parentWin: { appView: 'kitchen' } }); p.tick();
  let kp = p.document.querySelector('[data-panel="kitchen"]'), kq = (s) => kp.querySelector(s);
  const pressed = () => kp.querySelectorAll('[data-door]').filter((b) => b.getAttribute('aria-pressed') === 'true').map((b) => b.dataset.door);
  assert.deepStrictEqual(pressed(), ['closed']);
  const chairs = () => p.run('tt.fur().doors.filter(d=>/^chair/.test(d.key)).map(d=>d.t===d.max)');
  const ch0 = chairs();
  kq('[data-door="open"]').click();
  assert.deepStrictEqual(p.run('tt.fur().doors.filter(d=>!d.loose).every(d=>d.t===d.max)'), true);
  // only the kitchen's cabinet fronts (the dishwasher's among them); the oven and the fridge, the chairs, the sofa and the apartment's
  // furniture (the desk with its chair and laptop, the display cabinet, the wardrobe, the mezzanine) the switch leaves, and they do not unpress it
  assert.deepStrictEqual(p.run('(f=>f.doors.filter(d=>!d.loose).map(d=>d.g.parent===f.model))(tt.fur())'), Array(10).fill(true));
  assert.strictEqual(p.run('tt.fur().doors.filter(d=>d.loose).length'), 32, 'the oven, the fridge 3, the wall shelf 3, 4 chairs, the desk chair, the laptop, the sofa 2, the desk 5, the display cabinet 5, the wardrobe 3, the mezzanine 4');
  assert.ok(p.run('tt.fur().doors.filter(d=>/^(oven|fridge)/.test(d.key)).every(d=>d.t===0)'), 'the oven and the fridge stay closed');
  assert.deepStrictEqual(chairs(), ch0, 'the chairs stay as they were');
  p.run('(d=>{d.t=d.t?0:d.max;doorsChanged();})(tt.fur().doors.find(d=>d.key==="chair0"))');
  assert.deepStrictEqual(pressed(), ['open'], 'a chair moved by hand');
  kq('[data-door="closed"]').click(); assert.deepStrictEqual(chairs(), ch0.map((v, i) => i ? v : !v));
  kq('[data-door="open"]').click();
  // one front closed by hand: nothing pressed, the remembered mode stays
  p.run('(tt.fur().doors[0].t=0, doorsChanged())');
  assert.deepStrictEqual(pressed(), []); assert.strictEqual(p.run('VS.kitchen.fronts'), 'open');
  kq('[data-door="hidden"]').click(); assert.deepStrictEqual(pressed(), ['hidden']);
  // fronts taken off; the dishwasher keeps its own door (steel, its panel), only its decor front goes
  const off = () => p.run(`(f=>{const hs=f.model.children.filter(o=>o.userData.front===true),dw=hs.filter(o=>o.userData.ownDoor===true);
    return [dw.length,hs.filter(o=>o!==dw[0]).every(o=>o.visible===false),dw[0].visible!==false,dw[0].children.map(m=>m.userData.door===true?'door':'front').join(),dw[0].children.map(m=>m.visible!==false).join()];})(tt.fur())`);
  assert.deepStrictEqual(off(), [1, true, true, 'door,door,front', 'true,true,false']);
  kq('[data-door="closed"]').click(); assert.deepStrictEqual(off().slice(2), [true, 'door,door,front', 'true,true,true'], 'the front back on');
  kq('[data-door="hidden"]').click();
  const dims = kq('#k-tDims'); dims.checked = false; dims.dispatch('change');
  assert.deepStrictEqual(p.run('[VS.kitchen.fronts, VS.kitchen.dims]'), ['hidden', false]);
  // cut list: every part, grouped by material; the same as CSV
  assert.match(kq('#k-tot').innerHTML, /^<span>65 деталей<\/span>/);
  const csv = kq('#k-csv').value.split('\n');
  assert.strictEqual(csv[0], 'Деталь;Материал;Длина;Ширина;Толщина;Кол-во');
  assert.strictEqual(csv.slice(1).reduce((s, l) => s + +l.split(';')[5], 0), 65);
  assert.ok(kq('#k-cut').querySelectorAll('th.mh').length >= 3, 'groups by material');
  // remembered: cabinets and finishes, without the wall and the ceiling
  const b1 = kq('[data-p="B1"]'); b1.value = '600'; b1.dispatch('input');
  kq('[data-catalog="egger"]').click();
  p.document.getElementById('decorModal').querySelector('[data-dm-id="H3154_ST36"]').click();
  kq('#k-saveDef').click();
  const saved = JSON.parse(storage.get('apt-kitchen-v2'));
  assert.deepStrictEqual([saved.P.B1, saved.P.Fr, 'W' in saved.P, 'H' in saved.P, saved.FIN.front.decor], [600, 600, false, false, 'H3154_ST36']);
  p = runPage(PAGES.app, { storage, parentWin: { appView: 'kitchen' } }); p.tick();
  kp = p.document.querySelector('[data-panel="kitchen"]');
  assert.deepStrictEqual(p.run('(f=>[f.P.B1,f.P.Fr,f.P.W])(tt.fur())'), [600, 600, 2200]);
  assert.match(kq('#kSub').textContent, /Дуб Чарльстон тёмно-коричневый/);
  assert.deepStrictEqual(pressed(), ['hidden'], 'the view remembers the fronts taken off');
  kq('#k-resetDef').click();
  assert.deepStrictEqual(p.run('(f=>[f.P.B1,f.P.Fr])(tt.fur())'), [450, 600]);
  assert.ok(!storage.has('apt-kitchen-v2'));
  assert.match(kq('#kSub').textContent, /корпус — Белый Премиум W1000 ST9; фасады — Кашемир серый U702 ST9/);
});

check('кухня: размер между полками — один на навесной шкаф, за дверцами не виден, без полок — нет', () => {
  const p = runPage(PAGES.app, { parentWin: { appView: 'kitchen' } }); p.tick();
  const kq = (s) => p.document.querySelector('[data-panel="kitchen"]').querySelector(s);
  const f = 'tt.fur()';
  // two wall cabinets and the shorter one over the hob; the mezzanines and the base cabinets have no shelf stacks
  assert.deepStrictEqual(p.run(`${f}.dims.userData.gaps`), ['343', '343', '293']);
  assert.deepStrictEqual(p.run(`(d=>d.children.slice(-6).map(o=>o.material.depthTest===true))(${f}.dims)`), Array(6).fill(true));
  const n = kq('[data-p="Nw"]'); n.value = '0'; n.dispatch('input');
  assert.deepStrictEqual(p.run(`${f}.dims.userData.gaps`), []);
  assert.ok(p.run(`${f}.dims.children.every(o=>o.material.depthTest===false)`), 'the room\'s own dimensions are seen through everything');
});

check('кухня: во вкладке — только шкафы и обеденный стол со светильником и полкой над ним (когда рамка левой стены его вмещает); стол, витрина, диван, шкаф, антресоль и полка над диваном — на плане и в обходе', () => {
  const p = runPage(PAGES.app, { parentWin: { appView: 'kitchen' } }); p.tick();
  const seen = () => p.run(`(f=>{const v=k=>f.appl.children.filter(o=>o.userData[k]===true).map(o=>o.visible);
    return {desk:v('desk'),vitrine:v('vitrine'),sofa:v('sofa'),wardrobe:v('wardrobe'),mezzanine:v('mezzanine'),sofaShelf:v('sofaShelf'),table:v('table'),pendant:v('pendant'),spice:v('spice'),tableDims:f.dims.children.filter(o=>o.userData.table===true).map(o=>o.visible)};})(tt.fur())`);
  const all = (r) => Object.fromEntries(Object.entries(r).map(([k, v]) => [k, [...new Set(v)]]));
  // the frame at 1350 at first: the table (1340…2040 from the kitchen wall) does not fit
  let r = seen();
  assert.deepStrictEqual([r.table.length, r.tableDims.length], [5, 8], 'the table: its top and four legs; four dimension lines with their labels');
  assert.deepStrictEqual(all(r), { desk: [false], vitrine: [false], sofa: [false], wardrobe: [false], mezzanine: [false], sofaShelf: [false], table: [false], pendant: [false], spice: [false], tableDims: [false] });
  const fl = p.document.getElementById('kFrameL');
  fl.value = '2039'; fl.dispatch('input'); p.tick();
  assert.deepStrictEqual(all(seen()).table, [false], 'a millimetre short');
  fl.value = '2040'; fl.dispatch('input'); p.tick();
  assert.deepStrictEqual(all(seen()), { desk: [false], vitrine: [false], sofa: [false], wardrobe: [false], mezzanine: [false], sofaShelf: [false], table: [true], pendant: [true], spice: [true], tableDims: [true] });
  // on the plan everything stands where it is
  p.run('showView("plan")'); p.fly();
  r = all(seen()); delete r.tableDims;
  assert.deepStrictEqual(r, { desk: [true], vitrine: [true], sofa: [true], wardrobe: [true], mezzanine: [true], sofaShelf: [true], table: [true], pendant: [true], spice: [true] });
});

check('кухня: палитра RAL Classic (216 цветов) — 9 групп, поиск по коду/названию/ё, выбор, недавние, деталировка (МДФ эмаль), без EGGER', () => {
  const storage = new Map();
  let p = runPage(PAGES.app, { storage, parentWin: { appView: 'kitchen' } }); p.tick();
  const kp = p.document.querySelector('[data-panel="kitchen"]'), kq = (s) => kp.querySelector(s), sub = () => kq('#kSub').textContent;
  const dm = p.document.getElementById('decorModal'), dmq = (s) => dm.querySelector(s);
  // 216 unique 4-digit codes, valid #RRGGBB hex, 9 groups summing to 216
  assert.deepStrictEqual(p.run(() => {
    const nums = new Set(RAL_CLASSIC.map((c) => c.num));
    const badHex = RAL_CLASSIC.filter((c) => !/^#[0-9A-F]{6}$/.test(c.hex));
    const byG = RAL_GROUPS.map(([g]) => RAL_CLASSIC.filter((c) => c.group === g).length);
    const noYo = RAL_CLASSIC.filter((c) => /желт|черн|зелен|темно|шелк/i.test(c.name)).map((c) => c.name);   // names with «ё», as the groups
    return [RAL_CLASSIC.length, nums.size, badHex.length, byG.length, byG.reduce((a, b) => a + b, 0), noYo];
  }), [216, 216, 0, 9, 216, []]);
  // EGGER search also finds boards by their color.ral code
  kq('[data-catalog="egger"]').click();
  dmq('[data-dm-cat="uni"]').click();
  const q = dmq('#dmSearch'); q.value = '6012'; q.dispatch('input');
  assert.ok(dm.querySelectorAll('[data-dm-id]').length >= 1, 'поиск по коду RAL находит близкий декор EGGER');
  dmq('#dmClose').click();
  // open RAL Classic modal: defaults to «Все» (216 colours), ordered: Белые и чёрные (9), Серые (7), Жёлтые (1)…
  kq('[data-catalog="ral"]').click();
  assert.strictEqual(dm.hidden, false);
  assert.strictEqual(dmq('#dmTitle').textContent, 'Палитра RAL Classic');
  assert.strictEqual(dmq('#dmEggerCats').hidden, true);
  assert.strictEqual(dmq('#dmRalCats').hidden, false);
  assert.deepStrictEqual(dm.querySelectorAll('[data-dm-ral]').map((b) => b.dataset.dmRal), ['all', '9', '7', '1', '2', '3', '4', '5', '6', '8']);
  assert.strictEqual(dmq('[data-dm-ral="all"]').getAttribute('aria-pressed'), 'true', 'по умолчанию открыты Все');
  const allIds = dm.querySelectorAll('[data-dm-id]').map((b) => b.dataset.dmId);
  assert.strictEqual(allIds.length, 216);
  assert.deepStrictEqual([allIds[0], allIds[15], allIds[15 + 38]], ['RAL_9001', 'RAL_7000', 'RAL_1000'], 'сначала белые/чёрные, потом серые, потом жёлтые и т.д.');
  // filter by group 7 (Серые): 38 colours
  dmq('[data-dm-ral="7"]').click();
  assert.strictEqual(dm.querySelectorAll('[data-dm-id]').length, 38);
  // cross-group search jump + ё/е normalization
  q.value = 'жёлтый нарцисс'; q.dispatch('input');
  assert.strictEqual(dm.querySelectorAll('[data-dm-id]').length, 0);
  assert.ok(dmq('[data-dm-jump="1"]'), 'подсказка перейти в Жёлтые');
  dmq('[data-dm-jump="1"]').click();
  assert.deepStrictEqual(dm.querySelectorAll('[data-dm-id]').map((b) => b.dataset.dmId), ['RAL_1007']);
  // search by code 7016 across all groups and apply to fronts only
  dmq('[data-dm-ral="all"]').click();
  q.value = '7016'; q.dispatch('input');
  assert.deepStrictEqual(dm.querySelectorAll('[data-dm-id]').map((b) => b.dataset.dmId), ['RAL_7016']);
  dmq('[data-dm-where="front"]').click();
  dmq('[data-dm-id="RAL_7016"]').click();
  assert.strictEqual(dm.hidden, true);
  assert.match(sub(), /корпус — Белый Премиум W1000 ST9; фасады — Антрацитово-серый RAL 7016;/);
  assert.strictEqual(p.run(() => tt.meshes(tt.fur().model, (q) => q.mat === 'front')[0].material[2].map), null, 'RAL — чистый цвет без текстуры');
  assert.match(kq('#k-csv').value, /МДФ эмаль 16 · Антрацитово-серый RAL 7016/, 'деталировка пишет МДФ эмаль');
  // recent swatch + cross-room sync to hall
  assert.strictEqual(kq('[data-recent-box]').hidden, false);
  assert.strictEqual(kq('[data-recent-id="RAL_7016"]').querySelector('.tags').innerHTML, '<b>Ф</b>');
  assert.ok(p.document.querySelector('[data-panel="hall"] [data-recent-id="RAL_7016"]'), 'RAL появляется в недавних и в прихожей');
  // clicking .finnow row of a RAL finish reopens RAL modal at its colour's group (Серые), pre-targeted at that part group, with active card marked
  kq('[data-fin-pick="front"]').click();
  assert.strictEqual(dm.hidden, false);
  assert.strictEqual(dmq('#dmTitle').textContent, 'Палитра RAL Classic');
  assert.deepStrictEqual(dm.querySelectorAll('[data-dm-ral]').filter((b) => b.getAttribute('aria-pressed') === 'true').map((b) => b.dataset.dmRal), ['7']);
  assert.strictEqual(dm.querySelectorAll('[data-dm-id]').length, 38);
  assert.strictEqual(dmq('[data-dm-where="front"]').getAttribute('aria-pressed'), 'true');
  assert.strictEqual(dmq('[data-dm-id="RAL_7016"]').getAttribute('aria-pressed'), 'true');
  // context menu on a RAL card (in Белые и чёрные) applies to carcass only
  dmq('[data-dm-ral="9"]').click();
  dmq('[data-dm-id="RAL_9003"]').dispatch('contextmenu', { clientX: 1, clientY: 1 });
  p.document.getElementById('ctx').querySelector('[data-where="carcass"]').click();
  assert.strictEqual(dm.hidden, true);
  assert.match(sub(), /корпус — Сигнальный белый RAL 9003; фасады — Антрацитово-серый RAL 7016;/);
  // persisted via saveDef & works even without EGGER_CATALOG
  kq('#k-saveDef').click();
  p = runPage(PAGES.app, { storage, parentWin: { appView: 'kitchen', EGGER_CATALOG: undefined } }); p.tick();
  const kp2 = p.document.querySelector('[data-panel="kitchen"]');
  assert.match(kp2.querySelector('#kSub').textContent, /корпус — Сигнальный белый RAL 9003; фасады — Антрацитово-серый RAL 7016;/);
  assert.strictEqual(kp2.querySelector('[data-catalog="ral"]').disabled, false, 'палитра RAL работает и без каталога EGGER');
  kp2.querySelector('[data-catalog="ral"]').click();
  assert.strictEqual(p.document.getElementById('decorModal').hidden, false);
});

check('кухня: цвет RAL — только на корпус и фасады: ни в окне палитры, ни в меню его карточек нет столешницы и фартука', () => {
  const p = runPage(PAGES.app, { parentWin: { appView: 'kitchen' } }); p.tick();
  const kq = (s) => p.document.querySelector('[data-panel="kitchen"]').querySelector(s);
  const dm = p.document.getElementById('decorModal'), ctx = p.document.getElementById('ctx');
  const wheres = () => dm.querySelectorAll('[data-dm-where]').map((b) => b.dataset.dmWhere);
  const menu = (el) => { el.dispatch('contextmenu', { clientX: 1, clientY: 1 }); return ctx.querySelectorAll('[data-where]').filter((b) => !b.hidden).map((b) => b.dataset.where); };
  kq('[data-catalog="egger"]').click();
  assert.deepStrictEqual(wheres(), ['both', 'carcass', 'front', 'top', 'apron'], 'каталог EGGER — на все группы');
  dm.querySelector('#dmClose').click();
  kq('[data-catalog="ral"]').click();
  assert.deepStrictEqual(wheres(), ['both', 'carcass', 'front'], 'палитра RAL — без столешницы и фартука');
  assert.deepStrictEqual(menu(dm.querySelector('[data-dm-id="RAL_7016"]')), ['carcass', 'front'], 'меню карточки RAL');
  ctx.querySelector('[data-where="front"]').click();
  assert.deepStrictEqual(menu(kq('[data-recent-id="RAL_7016"]')), ['carcass', 'front'], 'меню недавней карточки RAL');
});
