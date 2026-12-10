// плеер сборки на сцене (src/js/assembly/overlay.js): полоса внизу сцены
const { runPage, PAGES, check, assert } = require('../harness');

// the hall laid out, the camera not following (nothing to wait for); its bar, the scene, its state; a mouse or a finger on the scene
function laid(opts = {}) {
  const p = runPage(PAGES.app, { parentWin: { appView: 'hall' }, ...opts }); p.tick();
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
  // ■ (back to start): disabled at t=0 paused; resets t=0 & pauses from middle or while playing
  seek(0); assert.strictEqual(q('.ovl-stop').disabled, true, 'at start paused: disabled');
  seek(20); assert.strictEqual(q('.ovl-stop').disabled, false, 'mid-timeline: enabled');
  q('.ovl-play').click(); p.tick(5); q('.ovl-stop').click(); p.tick(1);
  assert.deepStrictEqual([st().t, st().play, q('.ovl-stop').disabled], [0, false, true]);
  // camera follow toggle: synced with player api and side panel's .asm-cam
  const cam = q('.ovl-cam'), pCam = hq('#h-asm .asm-cam');
  assert.deepStrictEqual([cam.getAttribute('aria-pressed'), pCam.getAttribute('aria-pressed')], ['false', 'false']);
  cam.click(); p.tick(1);
  assert.deepStrictEqual([p.run(() => VIEWS.hall.assembly.follow()), cam.getAttribute('aria-pressed'), pCam.getAttribute('aria-pressed')], [true, 'true', 'true']);
  pCam.click(); p.tick(1);
  assert.deepStrictEqual([p.run(() => VIEWS.hall.assembly.follow()), cam.getAttribute('aria-pressed')], [false, 'false']);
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

check('прихожая: плеер на сцене — карточки изделий закрывает нажатие вне плеера (на сцене и за ней: панель, уход фокуса окна)', () => {
  const { p, hq, bar, move } = laid();
  hq('#h-layout').click(); p.tick(100); p.run(() => VIEWS.hall.assembly.follow(false)); move(); p.tick(1);
  const b = bar(), panel = b.querySelector('.ovl-panel'), open = () => { b.querySelector('.ovl-chap').click(); p.tick(1); };
  const press = (target, pointerType = 'mouse') => { p.key('pointerdown', '', { target, pointerType }); p.tick(1); };
  open(); press(p.document.getElementById('c'), 'mouse'); assert.strictEqual(panel.hidden, true, 'on scene (mouse): closed');
  open(); press(p.document.getElementById('c'), 'touch'); assert.strictEqual(panel.hidden, true, 'on scene (touch): closed');
  open(); press(hq('#h-layout')); assert.strictEqual(panel.hidden, true, 'outside scene (panel): closed');
  open(); press(panel.querySelector('.ovl-card')); assert.strictEqual(panel.hidden, false, 'inside bar: stays open');
  p.ctx.dispatch('blur'); p.tick(1); assert.strictEqual(panel.hidden, true, 'window blur (shell bar): closed');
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

check('прихожая: плеер на сцене — настройки видео (две колонки: 720p/1080p и горизонтально/вертикально, запоминаются в браузере) и отдельная кнопка ⬇: ' +
  'нет записи — обе скрыты; MediaRecorder — только ⬇; VideoEncoder — настройки + ⬇ синхронно с панелью', async () => {
  // no recorder: both buttons hidden, no popover options
  {
    const { p, hq, bar, move } = laid();
    hq('#h-layout').click(); p.tick(100); move(); p.tick(1);
    assert.deepStrictEqual([bar().querySelector('.ovl-vset').hidden, bar().querySelector('.ovl-rec').hidden, bar().querySelectorAll('.ovl-vid-opt').length], [true, true, 0]);
  }
  // live only (MediaRecorder): settings hidden, download button shown and starts recording directly (closing cards)
  {
    const { p, hq, viewer, bars, bar, move } = laid(), recs = [];
    p.ctx.MediaRecorder = class { constructor() { this.state = 'inactive'; recs.push(this); }
      static isTypeSupported(t) { return t === 'video/webm'; }
      start() { this.state = 'recording'; } stop() { this.state = 'inactive'; } };
    p.run(() => { canvas.captureStream = () => ({ getTracks: () => [] }); });
    hq('#h-layout').click(); p.tick(100); p.run(() => VIEWS.hall.assembly.follow(false)); move(); p.tick(1);
    const b = bar(), rec = b.querySelector('.ovl-rec'), vset = b.querySelector('.ovl-vset');
    assert.deepStrictEqual([vset.hidden, rec.hidden, b.querySelectorAll('.ovl-vid-opt').length], [true, false, 0]);
    b.querySelector('.ovl-chap').click(); p.tick(1); assert.strictEqual(viewer.hasAttribute('data-ovl-cards'), true);
    rec.click(); p.tick(2);
    assert.deepStrictEqual([recs.length, recs[0].state, bars().every((o) => o.hidden), viewer.hasAttribute('data-ovl-cards')], [1, 'recording', true, false]);
  }
  // frame by frame (VideoEncoder): separated settings pill + 2-column popover + download button, persisted in localStorage
  const storage = new Map(), mkEnc = (encs) => class {
    static async isConfigSupported(c) { return { supported: c.codec === 'avc1.640028', config: c }; }
    constructor(o) { Object.assign(this, { o, state: 'unconfigured', encodeQueueSize: 0, n: 0 }); encs.push(this); }
    configure(c) { this.c = c; this.state = 'configured'; }
    encode(f, opt) { const n = ++this.n;
      this.o.output({ type: opt.keyFrame ? 'key' : 'delta', byteLength: 2, copyTo: (b) => b.set([n >> 8, n & 255]) },
        n === 1 ? { decoderConfig: { description: new Uint8Array([1, 0x64, 0, 0x28]).buffer } } : undefined); }
    async flush() {}
    close() { this.state = 'closed'; }
  };
  const { p, hq, viewer, bar, move } = laid({ storage }), encs = [], links = [];
  p.ctx.VideoEncoder = mkEnc(encs); p.ctx.VideoFrame = class { constructor() {} close() {} };
  p.ctx.URL = { createObjectURL: () => 'blob:v', revokeObjectURL() {} };
  const mk = p.document.createElement;
  p.document.createElement = (t) => { const e = mk(t); if (t === 'a') Object.assign(e, { click: () => links.push(e.download), remove() {} }); return e; };
  p.document.body = { appendChild() {} }; p.ctx.document.body = p.document.body;
  hq('#h-layout').click(); p.tick(100); p.run(() => VIEWS.hall.assembly.follow(false)); move(); p.tick(1);
  const b = bar(), vset = b.querySelector('.ovl-vset'), rec = b.querySelector('.ovl-rec'), vid = b.querySelector('.ovl-vid');
  const cols = vid.querySelectorAll('.ovl-vid-col'), szBtns = vid.querySelectorAll('[data-size]'), oriBtns = vid.querySelectorAll('[data-orient]');
  const picked = () => [szBtns.find((x) => x.getAttribute('aria-pressed') === 'true').getAttribute('data-size'),
    oriBtns.find((x) => x.getAttribute('aria-pressed') === 'true').getAttribute('data-orient')];
  assert.deepStrictEqual([vset.hidden, rec.hidden, vset.querySelector('.ovl-vset-res').textContent, vset.getAttribute('data-ori'),
    vset.getAttribute('aria-expanded'), vid.hidden, viewer.hasAttribute('data-ovl-vid')],
    [false, false, '720p', '16:9', 'false', true, false]);
  assert.deepStrictEqual([cols.length, cols.map((c) => c.querySelector('.ovl-vid-h').textContent),
    szBtns.map((x) => x.querySelector('.ovl-vid-txt').textContent),
    oriBtns.map((x) => [x.querySelector('.ovl-vid-txt').textContent, x.querySelector('.ovl-vid-sub').textContent]), picked()],
    [2, ['Разрешение', 'Ориентация'], ['720p', '1080p'], [['Горизонтально', '16:9'], ['Вертикально', '9:16']], ['720p', '16:9']]);
  // open popover: bar stays shown off the scene; camera button / mini-view hidden (data-ovl-vid); scale hover suppressed
  vset.click(); p.tick(1);
  assert.deepStrictEqual([vid.hidden, vset.getAttribute('aria-expanded'), viewer.hasAttribute('data-ovl-vid'), b.hasAttribute('data-pop')], [false, 'true', true, true]);
  b.querySelector('.ovl-scale').dispatch('pointermove', { clientX: 200, pointerType: 'mouse' }); p.tick(1);
  assert.deepStrictEqual([b.querySelector('.ovl-tip').hidden, b.querySelectorAll('.ovl-ch').some((c) => c.hasAttribute('data-hover'))], [true, false], 'hover suppressed while popover open');
  viewer.dispatch('pointerleave', { pointerType: 'mouse' }); p.tick(200);
  assert.strictEqual(b.hasAttribute('data-show'), true, 'open popover keeps the bar');
  // mutually exclusive with cards (cards also suppress scale hover)
  b.querySelector('.ovl-chap').click(); p.tick(1);
  assert.deepStrictEqual([vid.hidden, viewer.hasAttribute('data-ovl-vid'), b.querySelector('.ovl-panel').hidden, viewer.hasAttribute('data-ovl-cards'), b.hasAttribute('data-pop')],
    [true, false, false, true, true]);
  b.querySelector('.ovl-scale').dispatch('pointermove', { clientX: 200, pointerType: 'mouse' }); p.tick(1);
  assert.strictEqual(b.querySelector('.ovl-tip').hidden, true, 'hover suppressed while cards open');
  vset.click(); p.tick(1);
  assert.deepStrictEqual([vid.hidden, viewer.hasAttribute('data-ovl-vid'), b.querySelector('.ovl-panel').hidden, viewer.hasAttribute('data-ovl-cards')],
    [false, true, true, false]);
  // close: second click, Esc, pressing outside bar (scene, panel), window blur, pressing scale
  vset.click(); p.tick(1); assert.deepStrictEqual([vid.hidden, vset.getAttribute('aria-expanded'), viewer.hasAttribute('data-ovl-vid')], [true, 'false', false]);
  move(); vset.click(); p.tick(1); p.key('keydown', 'Escape'); p.tick(1); assert.strictEqual(vid.hidden, true, 'Esc closes popover');
  vset.click(); p.tick(1); p.key('pointerdown', '', { target: p.document.getElementById('c') });
  p.tick(1); assert.strictEqual(vid.hidden, true, 'canvas press closes popover');
  vset.click(); p.tick(1); p.key('pointerdown', '', { target: hq('#h-layout') });
  p.tick(1); assert.strictEqual(vid.hidden, true, 'panel press closes popover');
  vset.click(); p.tick(1); p.key('pointerdown', '', { target: szBtns[0] });
  p.tick(1); assert.strictEqual(vid.hidden, false, 'press inside popover keeps it open');
  p.key('pointerdown', '', { target: b.querySelector('.ovl-label') });
  p.tick(1); assert.strictEqual(vid.hidden, true, 'press on bar outside popover closes it');
  vset.click(); p.tick(1); b.querySelector('.ovl-play').click(); p.tick(1);
  assert.strictEqual(vid.hidden, true, 'play button closes video settings');
  b.querySelector('.ovl-play').click(); p.tick(1);
  vset.click(); p.tick(1); p.ctx.dispatch('blur'); p.tick(1); assert.strictEqual(vid.hidden, true, 'window blur closes popover');
  vset.click(); p.tick(1); b.querySelector('.ovl-scale').dispatch('pointerdown', { pointerId: 1, clientX: 100, button: 0, pointerType: 'mouse' });
  b.querySelector('.ovl-scale').dispatch('pointerup', { pointerId: 1, clientX: 100, button: 0, pointerType: 'mouse' });
  p.tick(1); assert.strictEqual(vid.hidden, true, 'scale press closes popover');
  // pick 1080p then 9:16 in popover: stays open between picks, updates pill + panel selects + storage
  const res = hq('#h-asm .asm-res'), ori = hq('#h-asm .asm-ori');
  vset.click(); p.tick(1); szBtns[1].click(); p.tick(1);
  assert.deepStrictEqual([vid.hidden, vset.querySelector('.ovl-vset-res').textContent, vset.getAttribute('data-ori'), res.value, picked()],
    [false, '1080p', '16:9', '1080p', ['1080p', '16:9']]);
  oriBtns[1].click(); p.tick(1);
  assert.deepStrictEqual([vid.hidden, vset.querySelector('.ovl-vset-res').textContent, vset.getAttribute('data-ori'), ori.value, picked()],
    [false, '1080p', '9:16', '9:16', ['1080p', '9:16']]);
  // download button closes popover and records in the chosen format (1080×1920 .mp4)
  rec.click(); p.tick(1);
  assert.deepStrictEqual([vid.hidden, viewer.hasAttribute('data-ovl-vid'), b.hidden], [true, false, true]);
  for (let i = 0; i < 2000 && !links.length; i++) await new Promise((r) => setTimeout(r, 5));
  p.tick(1);
  assert.deepStrictEqual([encs.length, encs[0].c.width, encs[0].c.height, links], [1, 1080, 1920, [p.run(() => b3dName('hall')) + ' — сборка.mp4']]);
  // panel selects → synced back to pill and popover
  res.value = '720p'; res.dispatch('change'); p.tick(1);
  assert.deepStrictEqual([vset.querySelector('.ovl-vset-res').textContent, picked()], ['720p', ['720p', '9:16']]);
  // reload with the same localStorage: remembered format (720p, 9:16) restored in player and panel
  const r2 = laid({ storage }); r2.p.ctx.VideoEncoder = mkEnc([]); r2.p.ctx.VideoFrame = class {};
  r2.hq('#h-layout').click(); r2.p.tick(100); r2.move(); r2.p.tick(1);
  const v2 = r2.bar().querySelector('.ovl-vset');
  assert.deepStrictEqual([v2.querySelector('.ovl-vset-res').textContent, v2.getAttribute('data-ori'),
    r2.hq('#h-asm .asm-res').value, r2.hq('#h-asm .asm-ori').value], ['720p', '9:16', '720p', '9:16']);
});
