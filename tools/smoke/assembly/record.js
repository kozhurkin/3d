// запись сборки в видео (src/js/assembly/record.js): кнопка ⬇ дорожной карты
const { runPage, PAGES, check, assert } = require('../harness');

check('прихожая: ⬇ — сборка с начала до конца в видео (файл — по концу или по второму нажатию), ■ — без файла; браузер не пишет — кнопки нет', () => {
  // no MediaRecorder: no button
  const p0 = runPage(PAGES.app, { parentWin: { appView: 'hall' } }); p0.tick();
  p0.document.querySelector('[data-panel="hall"]').querySelector('#h-layout').click(); p0.tick(100);
  assert.strictEqual(p0.document.querySelector('#h-asm .asm-rec'), null);
  // a recorder that keeps what it is given; the canvas's stream; a link clicked — the file saved
  const p = runPage(PAGES.app, { parentWin: { appView: 'hall' } }), recs = [], links = [], stopped = [];
  p.ctx.MediaRecorder = class { constructor(s, o) { Object.assign(this, { s, o, state: 'inactive' }); recs.push(this); }
    static isTypeSupported(t) { return t === 'video/webm'; }
    start(ms) { this.state = 'recording'; this.ms = ms; }
    stop() { this.state = 'inactive'; this.ondataavailable({ data: { size: 9 } }); this.onstop(); } };
  p.run(() => { canvas.captureStream = (fps) => ({ fps, getTracks: () => [{ stop: () => { window.trackStops = (window.trackStops || 0) + 1; } }] }); });
  p.ctx.URL = { createObjectURL: () => 'blob:v', revokeObjectURL() {} };
  const mk = p.document.createElement;
  p.document.createElement = (t) => { const e = mk(t); if (t === 'a') Object.assign(e, { click: () => links.push(e.download), remove() {} }); return e; };
  p.document.body = { appendChild() {} }; p.ctx.document.body = p.document.body;
  p.tick(); const hq = (s) => p.document.querySelector('[data-panel="hall"]').querySelector(s), st = () => p.run(() => VIEWS.hall.assembly.state());
  hq('#h-layout').click(); p.tick(100); p.run(() => VIEWS.hall.assembly.follow(false));
  const map = hq('#h-asm'), btn = () => map.querySelector('.asm-rec');
  assert.strictEqual(btn().getAttribute('aria-label'), 'Записать сборку в видео');
  // off the middle: from the start, going, recording (webm here, 30 fps)
  p.run(() => VIEWS.hall.assembly.seek(40)); p.tick(1); btn().click(); p.tick(2);
  assert.deepStrictEqual([recs.length, recs[0].o.mimeType, recs[0].s.fps, recs[0].state, st().play, st().t < 1, map.hasAttribute('data-rec')],
    [1, 'video/webm', 30, 'recording', true, true, true]);
  assert.strictEqual(btn().getAttribute('aria-label'), 'Остановить запись и сохранить');
  // to the end: stopped, saved as the room's name, its tracks let go
  p.run(() => VIEWS.hall.assembly.seek(VIEWS.hall.assembly.state().n - .1)); p.tick(30);
  assert.deepStrictEqual([st().play, recs[0].state, links, map.hasAttribute('data-rec'), p.run(() => window.trackStops)],
    [false, 'inactive', [p.run(() => b3dName('hall')) + ' — сборка.webm'], false, 1]);
  // again, clicked once more on the way: stopped there, paused, saved
  btn().click(); p.tick(5); btn().click(); p.tick(1);
  assert.deepStrictEqual([recs[1].state, st().play, st().t > 0, links.length], ['inactive', false, true, 2]);
  // ■: stopped, nothing saved
  btn().click(); p.tick(5); map.querySelector('.asm-stop').click(); p.tick(1);
  assert.deepStrictEqual([recs[2].state, st().t, links.length, map.hasAttribute('data-rec')], ['inactive', 0, 2, false]);
});
