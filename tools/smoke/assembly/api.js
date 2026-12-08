// граница модуля сборки и контур ушедшей детали (src/js/assembly/api.js)
const { runPage, PAGES, check, assert } = require('../harness');
const { laidHall } = require('./kit');

check('сборка — одним модулем (src/js/assembly/): в странице от него только assembly', () => {
  const p = runPage(PAGES.app, { parentWin: { appView: 'hall' } }); p.tick();
  // its own names stay in it (a few of each file's; a global const is no window's property: typeof in the page's scope)
  assert.deepStrictEqual(p.run(() => [typeof assembly, Object.keys(assembly).sort(), ['IN', 'PIN', 'ASM', 'I3', 'rotX', 'pre', 'lowAt', 'lying', 'standing', 'riseQ', 'putQ', 'timeline',
    'player', 'geo', 'frame', 'pose', 'arc', 'lifts', 'hump', 'corners', 'outer', 'rotZ', 'axes', 'controls', 'slotMat', 'attach', 'asmTimeline', 'ASM_IN',
    'asmLie', 'FIT', 'fitMeshes', 'fitPose', 'axisMat', 'axisLines', 'fitHeaps', 'fitHeapPlan', 'fitHeapsPose', 'padMat', 'fitBlocks', 'fitBlocksOf', 'fitHeapHover',
    'fitLaid', 'reach', 'inHole', 'holesOff', 'fitFrom', 'bodyAxis', 'follow', 'joinAt',
    'SHOT', 'shots', 'box8', 'apex', 'slideLook', 'close', 'marksOf', 'SIGHT', 'sights', 'layoutAt'].filter((k) => (0, eval)('typeof ' + k) !== 'undefined')]),
  ['object', ['attach', 'of', 'scenario', 'timeline'], []]);
  // the cabinet's model has only its scenario's data; the module puts it together once for each built cabinet
  assert.deepStrictEqual(p.run(() => { const c = tt.fur('hall').current, a = assembly.of(c);
    return ['asm' in c, !!c.order && !!c.stages, a === assembly.of(c), assembly.of({ parts: [] })]; }), [false, true, true, null]);
  const e = p.document.querySelector('[data-panel="hall"]').querySelector('#h-tMezzOne'); e.checked = !e.checked; e.dispatch('change');
  assert.strictEqual(p.run(() => { const c = tt.fur('hall').current; return c.order.mezzR ? assembly.of(c).stages.length : -1; }), 9, 'rebuilt: anew (two boxes)');
});

check('прихожая: в «Раскладке» на месте ушедшей из кучки детали — её контур на полу', () => {
  const { p, seek } = laidHall();
  // the boards whose outlines show: name, the outline's place (mm) less where the board lies in its heap
  const slots = () => p.run(() => tt.boards('hall').filter((o) => o.userData.slot.visible)
    .map((o) => { const s = o.userData.slot.position, to = o.userData.lay.to; return [o.userData.part.name, ...['x', 'y', 'z'].map((k) => tt.mm(s[k] - (k === 'y' ? 0 : to[k])))]; }));
  assert.deepStrictEqual(slots(), [], 'all in their heaps');
  seek(6); assert.deepStrictEqual(slots().sort(), [['Боковина правой колонны у несущей стены', 0, 1, 0], ['Дно правой колонны', 0, 1, 0], ['Задняя стенка правой колонны', 0, 1, 0]]);
  seek(101); assert.strictEqual(slots().length, p.run(() => tt.fur('hall').current.parts.length), 'all gone: every place outlined');
  p.run(() => VIEWS.hall.assembly.stop()); p.tick(1); assert.deepStrictEqual(slots(), [], 'back in their heaps');
  seek(101); p.document.querySelector('[data-panel="hall"]').querySelector('#h-layout').click(); p.tick(1); assert.deepStrictEqual(slots(), [], 'the layout going away');
});
