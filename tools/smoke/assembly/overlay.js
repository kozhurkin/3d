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

check('прихожая: плеер на сцене — ▶/⏸, ⏭ к началу следующего шага (с последнего — в конец; идёт или стоит — как было), ' +
  'подпись «Шаг k из N · этап › шаг», ' +
  'заливка этапов', () => {
  const { p, hq, bar, st, move, seek } = laid();
  hq('#h-layout').click(); p.tick(100); p.run(() => VIEWS.hall.assembly.follow(false)); move(); p.tick(1);
  const q = (s) => bar().querySelector(s);
  const label = () => `${q('.ovl-label').textContent} · ${q('.ovl-chap').textContent} › ${q('.ovl-step').textContent}`, next = () => { q('.ovl-next').click(); p.tick(1); };
  const heads = p.run(() => { const tl = assembly.timeline(assembly.of(VIEWS.hall.furniture().current)); return tl.heads.filter(Boolean); });
  const fills = () => bar().querySelectorAll('.ovl-ch-fill').map((f) => f.style.width);
  assert.deepStrictEqual([heads.length, label(), fills()], [35, `Шаг 1 из 35 · Правая колонна › ${heads[0]}`, ['0%', '0%', '0%', '0%']]);
  // ▶: going, ⏸ on it; ⏸ — it waits
  q('.ovl-play').click(); p.tick(20);
  assert.deepStrictEqual([st().play, bar().hasAttribute('data-play'), q('.ovl-play').getAttribute('aria-label')], [true, true, 'Пауза']);
  q('.ovl-play').click(); const t0 = st().t; p.tick(20);
  assert.deepStrictEqual([st().play, st().t, bar().hasAttribute('data-play'), q('.ovl-play').getAttribute('aria-label')], [false, t0, false, 'Собрать']);
  // ⏭ paused: the next step's start, still paused (the base 0…1, the back panel 1…4 — its pins, it, its screws; from its middle — on)
  seek(0); next(); assert.deepStrictEqual([st().t, st().play, label()], [1, false, `Шаг 2 из 35 · Правая колонна › ${heads[1]}`]);
  next(); assert.strictEqual(st().t, 4); seek(2.5); next(); assert.strictEqual(st().t, 4);
  // a stage's last step: the next stage's start; the label — the step, its stage
  seek(48); assert.strictEqual(label(), 'Шаг 19 из 35 · Левая колонна › На место');
  next(); assert.deepStrictEqual([st().t, label()], [49, 'Шаг 20 из 35 · Антресоль › ' + heads[19]]);
  // the last step (its start, its middle): ⏭ to the end — it done too; there: off, nothing
  const last = p.run(() => assembly.timeline(assembly.of(VIEWS.hall.furniture().current)).lead[100]);
  seek(last); next(); assert.deepStrictEqual([st().t, label()], [101, 'Шаг 35 из 35 · Фасады антресоли › ' + heads[34]]);
  seek(100.5); assert.strictEqual(q('.ovl-next').disabled, false); next(); assert.strictEqual(st().t, 101);
  assert.strictEqual(q('.ovl-next').disabled, true); next(); assert.strictEqual(st().t, 101);
  seek(41); assert.deepStrictEqual(fills(), ['100%', '50%', '0%', '0%']);
  seek(101); assert.deepStrictEqual([label(), fills()], ['Шаг 35 из 35 · Фасады антресоли › ' + heads[34], ['100%', '100%', '100%', '100%']]);
  // ⏭ going: still going, from the next step's start
  seek(0); q('.ovl-play').click(); p.tick(10); next(); p.tick(1); assert.deepStrictEqual([st().play, st().t > 1 && st().t < 1.1], [true, true]);
  q('.ovl-play').click();
  // the panel's ▶| (a step, then it waits), ⏭ on the way: the step it is at now to its end — not back to where the one before ended
  seek(0); hq('#h-asm .asm-next').click(); p.tick(5); next(); p.tick(400); assert.deepStrictEqual([st().play, st().t], [false, 4]);
});

check('прихожая: плеер на сцене — шкала по этапам (длина — их отрезки, зазор 2 px), курсор над ней — подсказка «этап, шаг» и отрезок толще; ' +
  'нажал — туда, тянешь — следом, сборка стоит; отпустил — идёт, если шла', () => {
  const { p, hq, viewer, bar, st, move, seek } = laid();
  hq('#h-layout').click(); p.tick(100); p.run(() => VIEWS.hall.assembly.follow(false)); move(); p.tick(1);
  const sc = () => bar().querySelector('.ovl-scale'), chs = () => bar().querySelectorAll('.ovl-ch'), tip = () => bar().querySelector('.ovl-tip');
  const ptr = (t, x, ev = {}) => { sc().dispatch(t, { clientX: x, pointerType: 'mouse', pointerId: 1, ...ev }); p.tick(1); };
  const near = (a, b) => Math.abs(a - b) < 1e-6, hov = () => chs().map((c) => c.hasAttribute('data-hover'));
  const tl = p.run(() => { const tl = assembly.timeline(assembly.of(VIEWS.hall.furniture().current)); return { heads: tl.heads, lead: tl.lead }; });
  const head = (t) => tl.heads[tl.lead[Math.floor(t)]];
  // the pieces: as long as their stages (101 segments: 33, 16, 35, 17), 2 px apart — on 800 px, 794 / 101 px a segment
  assert.deepStrictEqual([chs().map((c) => c.style.flexGrow), bar().querySelector('.ovl-chs').style.gap], [['33', '16', '35', '17'], '2px']);
  const W = 794 / 101, X = (t) => { const T = [33, 49, 84]; return t * W + 2 * T.filter((e) => t > e).length; };   // (x of t: past each gap before it)
  // the knob: where it is, past the gaps before it
  seek(41); assert.strictEqual(bar().querySelector('.ovl-knob').style.left, 'calc(0.40594 * (100% - 6px) + 2px)');
  // over it: the tip — the stage, the step there; that piece thicker; it stays where it was
  ptr('pointermove', X(41.5));
  assert.deepStrictEqual([tip().hidden, tip().querySelector('.ovl-tip-stage').textContent, tip().querySelector('.ovl-tip-step').textContent, hov(), st().t],
    [false, 'Левая колонна', head(41.5), [false, true, false, false], 41]);
  ptr('pointermove', X(90)); assert.deepStrictEqual([tip().querySelector('.ovl-tip-stage').textContent, hov()], ['Фасады антресоли', [false, false, false, true]]);
  ptr('pointerleave', 0); assert.deepStrictEqual([tip().hidden, hov()], [true, [false, false, false, false]]);
  // pressed: there; in a gap — the end of the piece before it; the ends
  ptr('pointerdown', X(50)); ptr('pointerup', X(50)); assert.ok(near(st().t, 50), st().t);
  ptr('pointerdown', X(33) + 1); ptr('pointerup', X(33) + 1); assert.ok(near(st().t, 33), st().t);
  ptr('pointerdown', -5); ptr('pointerup', -5); assert.strictEqual(st().t, 0);
  ptr('pointerdown', 900); ptr('pointerup', 900); assert.strictEqual(st().t, 101);
  // going: pressed — it waits there, dragged — on with it, the bar kept even off the scene; let go — on
  seek(0); bar().querySelector('.ovl-play').click(); p.tick(10);
  ptr('pointerdown', X(10)); assert.deepStrictEqual([st().play, near(st().t, 10), bar().hasAttribute('data-drag')], [false, true, true]);
  ptr('pointermove', X(60)); viewer.dispatch('pointerleave', { pointerType: 'mouse' }); p.tick(200);
  assert.deepStrictEqual([st().play, near(st().t, 60), bar().hasAttribute('data-show')], [false, true, true]);
  ptr('pointerup', X(60)); p.tick(10); assert.deepStrictEqual([st().play, st().t > 60, bar().hasAttribute('data-drag')], [true, true, false]);
  // paused: pressed and let go — still paused
  bar().querySelector('.ovl-play').click(); ptr('pointerdown', X(20)); ptr('pointerup', X(20)); p.tick(10);
  assert.deepStrictEqual([st().play, near(st().t, 20)], [false, true]);
  // a finger: there, the tip while it is down
  ptr('pointerdown', X(70), { pointerType: 'touch' }); assert.deepStrictEqual([near(st().t, 70), tip().hidden], [true, false]);
  ptr('pointerup', X(70), { pointerType: 'touch' }); assert.strictEqual(tip().hidden, true);
  // the right button: nothing
  ptr('pointerdown', X(5), { button: 2 }); assert.ok(near(st().t, 70));
});

check('прихожая: плеер на сцене — клавиши: пробел ▶/⏸, → к следующему шагу (с последнего — в конец), ' +
  '← к началу текущего (у самого начала — предыдущего); ' +
  'не в полях и ползунках, не с Ctrl/Cmd/Alt, не без «Раскладки»; клавиша показывает полосу', () => {
  const { p, hq, viewer, bar, st, seek } = laid();
  const key = (code, ev = {}) => { p.key('keydown', code, ev); p.key('keyup', code, ev); p.tick(1); };
  // not laid out: none of it
  key('Space'); key('ArrowRight'); assert.deepStrictEqual([st().play, st().t, viewer.hasAttribute('data-asm')], [false, 0, false]);
  hq('#h-layout').click(); p.tick(100); p.run(() => VIEWS.hall.assembly.follow(false));
  const S = p.run(() => assembly.timeline(assembly.of(VIEWS.hall.furniture().current)).lead.flatMap((l, i) => (l === i ? [i] : [])));
  // the bar not seen: a key shows it for 2.5 s; the keys in the hint under «i» (#viewer: data-asm)
  assert.deepStrictEqual([bar().hasAttribute('data-show'), viewer.hasAttribute('data-asm')], [false, true]);
  key('ArrowRight'); assert.deepStrictEqual([st().t, bar().hasAttribute('data-show')], [S[1], true]);
  p.tick(180); assert.strictEqual(bar().hasAttribute('data-show'), false);
  // → : step by step (held: too), paused still; the last step — to the end; there — nothing
  key('ArrowRight'); p.key('keydown', 'ArrowRight', { repeat: true }); p.tick(1); assert.deepStrictEqual([st().t, st().play], [S[3], false]);
  seek(S[S.length - 1]); key('ArrowRight'); assert.strictEqual(st().t, 101); key('ArrowRight'); assert.strictEqual(st().t, 101);
  // ← : the start of its step, far from it; just past it (no more than 0.5) — the one before; at the very start — there
  seek(S[2] + .7); key('ArrowLeft'); assert.strictEqual(st().t, S[2]);
  key('ArrowLeft'); assert.strictEqual(st().t, S[1]);
  seek(S[2] + .3); key('ArrowLeft'); assert.strictEqual(st().t, S[1]);
  seek(.2); key('ArrowLeft'); assert.strictEqual(st().t, 0);
  seek(101); key('ArrowLeft'); assert.strictEqual(st().t, S[S.length - 1]);
  // Space: going, again — paused; held — once; the page's own (a focused button's click, the scroll) not
  seek(0); let n = 0; const pd = { preventDefault: () => n++ };
  key('Space', pd); assert.deepStrictEqual([st().play, n], [true, 2]);
  p.key('keydown', 'Space', { repeat: true }); p.tick(1); assert.strictEqual(st().play, true);
  key('Space'); assert.strictEqual(st().play, false);
  // going: ← → keep it going
  key('Space'); key('ArrowRight'); assert.strictEqual(st().play, true); key('Space');
  // not with Ctrl, Cmd, Alt; Shift — not ← → (the stages, later); not in a field, a slider, a list
  const t0 = st().t;
  [{ ctrlKey: true }, { metaKey: true }, { altKey: true }].forEach((m) => { key('Space', m); key('ArrowRight', m); });
  key('ArrowRight', { shiftKey: true }); key('ArrowLeft', { shiftKey: true });
  const sl = Object.assign(p.document.createElement('input'), { type: 'range' }), sel = p.document.createElement('select'), ta = p.document.createElement('textarea');
  [sl, sel, ta].forEach((target) => { key('Space', { target }); key('ArrowRight', { target }); });
  key('Space', { target: { tagName: 'DIV', isContentEditable: true } });
  assert.deepStrictEqual([st().play, st().t], [false, t0]);
  // a button in focus (the panel's): the keys are the player's
  key('ArrowRight', { target: hq('#h-layout') }); assert.ok(st().t > t0);
  // the layout put away: none
  hq('#h-layout').click(); p.tick(100); const t1 = st().t; key('Space'); key('ArrowRight'); assert.deepStrictEqual([st().play, st().t], [false, t1]);
  assert.deepStrictEqual([viewer.hasAttribute('data-ovl'), viewer.hasAttribute('data-asm')], [false, false]);
});

check('прихожая: плеер на сцене — карточки изделий: кнопка с именем этапа открывает ряд над шкалой (миниатюра, имя, первый шаг), ' +
  'без шапки; клик — к началу этапа, ряд открыт; текущая и пройденные отмечены; Esc, кнопка — закрыть; открыт — полоса не прячется', () => {
  const { p, hq, viewer, bar, st, move, seek } = laid();
  let urls = 0; const mk = p.document.createElement;
  p.document.createElement = (t) => { const e = mk(t); if (t === 'canvas') e.toDataURL = () => 'data:' + ++urls; return e; };
  hq('#h-layout').click(); p.tick(100); p.run(() => VIEWS.hall.assembly.follow(false)); move(); p.tick(1);
  const q = (s) => bar().querySelector(s), chap = q('.ovl-chap'), panel = q('.ovl-panel'), cards = () => panel.querySelectorAll('.ovl-card');
  const marks = () => cards().map((c) => (c.hasAttribute('data-now') ? '>' : c.hasAttribute('data-done') ? '+' : '-')).join('');
  // closed at first; its stage on the button
  assert.deepStrictEqual([panel.hidden, chap.textContent, chap.getAttribute('aria-expanded'), viewer.hasAttribute('data-ovl-cards')],
    [true, 'Правая колонна', 'false', false]);
  // opened: a card for each stage — its name, its first step (12, 7, 11, 5 steps), its picture (drawn on the next frame), the first marked
  chap.click(); p.tick(1);
  assert.strictEqual(viewer.hasAttribute('data-ovl-cards'), true, 'open: the scene\'s buttons hidden');
  assert.deepStrictEqual(panel.children.map((c) => c.className), ['ovl-cards'], 'no head: its cards only');
  assert.deepStrictEqual([panel.hidden, chap.getAttribute('aria-expanded'), cards().map((c) => [c.querySelector('.ovl-card-name').textContent,
    c.querySelector('.ovl-card-at').textContent, c.querySelector('img').hidden, c.querySelector('img').getAttribute('src')]), marks()],
    [false, 'true', [['Правая колонна', 'Шаг 1', false, 'data:1'], ['Левая колонна', 'Шаг 13', false, 'data:2'],
      ['Антресоль', 'Шаг 20', false, 'data:3'], ['Фасады антресоли', 'Шаг 31', false, 'data:4']], '>---']);
  // a card: to its stage's start, still open, paused still; the ones before done
  cards()[2].click(); p.tick(1);
  assert.deepStrictEqual([st().t, st().play, panel.hidden, marks(), chap.textContent], [49, false, false, '++>-', 'Антресоль']);
  // going: still going from there; the bar kept while open, the pointer still and off the scene
  q('.ovl-play').click(); p.tick(5); cards()[1].click(); p.tick(1); assert.deepStrictEqual([st().play, st().t >= 33 && st().t < 33.2], [true, true]);
  viewer.dispatch('pointerleave', { pointerType: 'mouse' }); p.tick(200);
  assert.deepStrictEqual([bar().hasAttribute('data-show'), viewer.hasAttribute('data-ovl')], [true, true]);
  // closed: Esc — the bar hides as ever
  p.key('keydown', 'Escape'); p.tick(1);
  assert.deepStrictEqual([panel.hidden, chap.getAttribute('aria-expanded'), bar().hasAttribute('data-show'), viewer.hasAttribute('data-ovl-cards')],
    [true, 'false', false, false]);
  q('.ovl-play').click();
  // its button again, Esc
  move(); chap.click(); p.tick(1); chap.click(); p.tick(1); assert.strictEqual(panel.hidden, true);
  chap.click(); p.key('keydown', 'Escape'); p.tick(1); assert.strictEqual(panel.hidden, true);
  p.key('keydown', 'Escape'); p.tick(1); assert.strictEqual(panel.hidden, true, 'closed: nothing');
  // at the end: all done, the last one it is in
  seek(101); assert.strictEqual(marks(), '+++>');
  // a new timeline (two mezzanine boxes): its cards, closed; the layout put away — closed
  chap.click(); p.tick(1); const m = hq('#h-tMezzOne'); m.checked = false; m.dispatch('change'); p.tick(2);
  assert.deepStrictEqual([panel.hidden, cards().map((c) => c.querySelector('.ovl-card-name').textContent)],
    [true, ['Правая колонна', 'Левая колонна', 'Большая антресоль', 'Малая антресоль', 'Фасады антресоли']]);
  chap.click(); p.tick(1); hq('#h-layout').click(); p.tick(1); assert.deepStrictEqual([panel.hidden, viewer.hasAttribute('data-ovl-cards')], [true, false]);
});

check('прихожая: плеер на сцене — карточки изделий закрывает нажатие на сцене (мышь, касание)', () => {
  const { p, hq, bar, move } = laid();
  hq('#h-layout').click(); p.tick(100); p.run(() => VIEWS.hall.assembly.follow(false)); move(); p.tick(1);
  const panel = bar().querySelector('.ovl-panel'), open = () => { bar().querySelector('.ovl-chap').click(); p.tick(1); }, c = p.document.getElementById('c');
  // (the ray hits nothing: the stub's hit is a thing whose parents never end — a click, a hover would look in them for ever)
  p.run(() => { ray.intersectObjects = () => []; });
  const press = (pointerType) => { const e = { pointerId: 1, clientX: 100, clientY: 100, button: 0, pointerType };
    c.dispatch('pointerdown', e); c.dispatch('pointerup', e); p.tick(1); };
  open(); press('mouse'); assert.strictEqual(panel.hidden, true, 'the mouse: closed');
  open(); press('touch'); assert.strictEqual(panel.hidden, true, 'a finger: closed');
});

check('прихожая: плеер на сцене — браузер ничего в нём не перетаскивает (шкалу тянешь — тянется шкала, а не выделение или картинка)', () => {
  const { p, hq, bar, move } = laid();
  hq('#h-layout').click(); p.tick(100); move(); p.tick(1);
  let prevented = false; bar().dispatch('dragstart', { preventDefault() { prevented = true; } });
  assert.deepStrictEqual([prevented, bar().querySelectorAll('img').map((i) => i.getAttribute('draggable'))], [true, ['false', 'false', 'false', 'false', 'false']]);
});

check('прихожая: плеер на сцене — во время записи видео его нет', () => {
  const { p, hq, bars, move } = laid();
  p.ctx.MediaRecorder = class { constructor() { this.state = 'inactive'; } static isTypeSupported(t) { return t === 'video/webm'; }
    start() { this.state = 'recording'; } stop() { this.state = 'inactive'; } };
  p.run(() => { canvas.captureStream = () => ({ getTracks: () => [] }); });
  hq('#h-layout').click(); p.tick(100); p.run(() => VIEWS.hall.assembly.follow(false)); move(); p.tick(1);
  assert.strictEqual(bars().some((o) => !o.hidden), true);
  const viewer = p.document.querySelector('#viewer'), bar = bars().find((o) => !o.hidden);
  bar.querySelector('.ovl-chap').click(); p.tick(1); assert.strictEqual(viewer.hasAttribute('data-ovl-cards'), true, 'the cards open');
  hq('#h-asm .asm-rec').click(); move(); p.tick(2);
  assert.deepStrictEqual([p.run(() => VIEWS.hall.assembly.state().play), bars().every((o) => o.hidden), viewer.hasAttribute('data-ovl')],
    [true, true, false]);
  assert.deepStrictEqual([bar.querySelector('.ovl-panel').hidden, viewer.hasAttribute('data-ovl-cards')], [true, false], 'the cards closed: the scene\'s buttons back');
});
