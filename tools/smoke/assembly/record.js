// запись сборки в видео (src/js/assembly/record.js): кнопка ⬇ в панели
const { runPage, PAGES, check, assert } = require('../harness');

check('прихожая: ⬇ — сборка с начала до конца в видео (файл — по концу или по второму нажатию), ■ — без файла; браузер не пишет — кнопки нет', () => {
  // no MediaRecorder: no button
  const p0 = runPage(PAGES.app, { parentWin: { appView: 'hall' } }); p0.tick();
  p0.document.querySelector('[data-panel="hall"]').querySelector('#h-layout').click(); p0.tick(100);
  assert.deepStrictEqual([p0.document.querySelector('#h-asm .asm-rec'), p0.document.querySelector('#h-asm .asm-res')], [null, null]);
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
  // ⬇ — a row of its own («Видео»), apart from the player's buttons
  assert.deepStrictEqual([map.querySelectorAll('.asm-ctl').length, !!map.querySelector('.asm-vid .asm-rec'), map.querySelector('.asm-vid .asm-play')], [2, true, null]);
  assert.strictEqual(map.querySelector('.asm-res'), null);   // (live: the window's size, nothing to pick)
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

// frame by frame: an encoder that takes what it is given (avc1 — of the codecs; each frame's bytes: its number), the frames made of the canvas
function framesPage(codecs = ['avc1.640028']) {
  const p = runPage(PAGES.app, { parentWin: { appView: 'hall' } }), encs = [], made = [], blobs = [], links = [];
  p.ctx.VideoEncoder = class {
    static async isConfigSupported(c) { return { supported: codecs.includes(c.codec), config: c }; }
    constructor(o) { Object.assign(this, { o, state: 'unconfigured', encodeQueueSize: 0, got: [], flushed: false }); encs.push(this); }
    configure(c) { this.c = c; this.state = 'configured'; }
    encode(f, opt) { const n = this.got.push({ ts: f.timestamp, dur: f.duration, key: opt.keyFrame, open: !f.closed });
      this.o.output({ type: opt.keyFrame ? 'key' : 'delta', byteLength: 2, copyTo: (b) => b.set([n >> 8, n & 255]) },
        n === 1 ? { decoderConfig: { description: new Uint8Array([1, 0x64, 0, 0x28]).buffer } } : undefined);
      if (this.hold && n === this.hold) this.encodeQueueSize = 99; }   // (held there: as a busy encoder — till let go)
    async flush() { this.flushed = true; }
    close() { this.state = 'closed'; }
  };
  p.ctx.VideoFrame = class { constructor(src, o) { Object.assign(this, o, { closed: false }); if (o.timestamp === 0) made.push(p.ctx.peek()); made.push(this); }
    close() { this.closed = true; } };
  // the page while each recording's first frame is made: the canvas at the frame's size, the loop's frames held, the scene under the cover
  p.ctx.peek = () => p.run(() => [shotSize, +camera.aspect.toFixed(4), canvas.style.objectFit, viewH(), !!frameOwner, viewer.querySelectorAll('.rec-cover').length]);
  p.ctx.cover = () => p.run(() => { const c = viewer.querySelector('.rec-cover'); return c && [c.querySelector('.rec-pct').textContent, c.querySelector('.rec-bar i').style.width]; });
  p.ctx.URL = { createObjectURL: (b) => { blobs.push(b); return 'blob:v'; }, revokeObjectURL() {} };
  const mk = p.document.createElement;
  p.document.createElement = (t) => { const e = mk(t); if (t === 'a') Object.assign(e, { click: () => links.push(e.download), remove() {} }); return e; };
  p.document.body = { appendChild() {} }; p.ctx.document.body = p.document.body;
  p.tick(); const hq = (s) => p.document.querySelector('[data-panel="hall"]').querySelector(s);
  hq('#h-layout').click(); p.tick(100); p.run(() => VIEWS.hall.assembly.follow(false));
  const map = hq('#h-asm');
  return { p, encs, made, blobs, links, map, btn: () => map.querySelector('.asm-rec'), st: () => p.run(() => VIEWS.hall.assembly.state()) };
}
const settle = () => new Promise((res) => setTimeout(res, 5));
const until = async (f) => { for (let i = 0; i < 2000 && !f(); i++) await settle(); assert.ok(f(), 'never came'); };

check('прихожая, ⬇ покадрово (VideoEncoder): сборка с начала до конца — кадр за кадром по 1/30 с на холсте выбранного размера (720p, 1080p) ' +
  'под заглушкой, ключевой раз в 2 с, файл .mp4; после — холст как окно, сцена как была до ⬇', async () => {
  const { p, encs, made, blobs, links, map, btn, st } = framesPage(['avc1.4d0028']);
  assert.strictEqual(btn().getAttribute('aria-label'), 'Записать сборку в видео');
  // the size: 1080p or 720p — 720p at first
  const res = map.querySelector('.asm-vid .asm-res');
  assert.ok(!!map.querySelector('.asm-vid .asm-ori'), 'the size and the way: in the «Видео» row, beside ⬇');
  assert.deepStrictEqual([res.querySelectorAll('option').map((o) => o.getAttribute('value')), res.value, res.disabled], [['1080p', '720p'], '720p', false]);
  // where it was: 40 segments in, paused, the camera turned its own way
  p.run(() => { VIEWS.hall.assembly.seek(40); goal.theta = cam.theta = 1.234; }); p.tick(1);
  const was = p.run(() => [cam.theta, cam.phi, cam.r, goal.theta, goal.r, goalT.x]);
  btn().click();
  assert.deepStrictEqual([p.run(() => VIEWS.hall.assembly.state().t), map.hasAttribute('data-rec') || null], [40, null]);   // (the config asked for)
  await until(() => links.length);
  const e = encs[0], n = e.got.length;
  // the config the encoder takes (High not: Main), the page as the first frame is made
  assert.deepStrictEqual([e.c.codec, e.c.width, e.c.height, e.c.framerate, e.c.bitrate, JSON.stringify(e.c.avc)], ['avc1.4d0028', 1280, 720, 30, 5e6, '{"format":"avc"}']);
  assert.deepStrictEqual(made[0], [{ w: 1280, h: 720 }, 1.7778, 'contain', 720, true, 1]);
  // every frame: 1/30 s after the one before, a key one each 60, each let go once encoded; to the end
  assert.ok(n > 300, 'frames: ' + n);
  assert.deepStrictEqual(e.got.filter((g, k) => g.ts !== Math.round(k * 1e6 / 30) || g.dur !== 33333 || g.key !== (k % 60 === 0) || !g.open), []);
  assert.deepStrictEqual([made.slice(1).every((f) => f.closed), e.flushed, e.state], [true, true, 'closed']);
  // the file: the room's name, .mp4, every frame in it
  assert.deepStrictEqual(links, [p.run(() => b3dName('hall')) + ' — сборка.mp4']);
  const b = new Uint8Array(await blobs[0].arrayBuffer()), s = Buffer.from(b).indexOf('stsz');
  const sd = Buffer.from(b).indexOf('stsd'), wh = (b) => [Buffer.from(b).readUInt16BE(sd + 44), Buffer.from(b).readUInt16BE(sd + 46)];   // (avc1's)
  assert.deepStrictEqual([Buffer.from(b.slice(4, 8)).toString(), blobs[0].type, Buffer.from(b).readUInt32BE(s + 12), wh(b)], ['ftyp', 'video/mp4', n, [1280, 720]]);
  // after: the loop's, the canvas as the window is, no cover; the scene as it was — 40 in, paused, the camera where it was
  assert.deepStrictEqual(p.run(() => [shotSize, +camera.aspect.toFixed(4), canvas.style.objectFit, frameOwner]), [null, 1.3333, '', null]);
  assert.deepStrictEqual([p.ctx.cover(), st().t, st().play, p.run(() => [cam.theta, cam.phi, cam.r, goal.theta, goal.r, goalT.x])], [null, 40, false, was]);
  p.tick(1); assert.strictEqual(map.hasAttribute('data-rec'), false);
  // 1080p picked: the next at 1920 × 1080, 8 Mbit/s
  res.value = '1080p'; res.dispatch('change'); btn().click(); await until(() => links.length === 2);
  const e2 = encs[1], b2 = new Uint8Array(await blobs[1].arrayBuffer());
  assert.deepStrictEqual([res.value, e2.c.width, e2.c.height, e2.c.bitrate, made[n + 1], wh(b2)],
    ['1080p', 1920, 1080, 8e6, [{ w: 1920, h: 1080 }, 1.7778, 'contain', 1080, true, 1], [1920, 1080]]);
  // none it has: as it was
  res.value = '4k'; res.dispatch('change'); assert.strictEqual(res.value, '1080p');
});

check('прихожая, ⬇ покадрово: ■, ⬇ ещё раз или «Отменить» на заглушке — отмена, ⏸ — стоп до конца: без файла; заглушка — сколько записано; ' +
  'кодировщик не берёт H.264 — запись как идёт (MediaRecorder)', async () => {
  const { p, encs, links, map, btn, st } = framesPage();
  // held at frame 50: ■ — cancelled
  p.ctx.VideoEncoder.prototype.hold = 50; btn().click(); await until(() => encs[0] && encs[0].got.length === 50);
  const pct = p.ctx.cover();
  assert.deepStrictEqual([btn().getAttribute('aria-label'), map.hasAttribute('data-rec'), pct[0] === pct[1].replace('%', ' %'), parseInt(pct[0]) >= 0],
    ['Отменить запись', true, true, true]);
  assert.strictEqual(map.querySelector('.asm-res').disabled, true);   // (not while recording)
  map.querySelector('.asm-stop').click(); encs[0].encodeQueueSize = 0; await until(() => encs[0].state === 'closed');
  assert.deepStrictEqual([links, encs[0].flushed, encs[0].got.length, st().t, p.run(() => [shotSize, frameOwner])], [[], false, 50, 0, [null, null]]);
  // ⬇ again: the same
  btn().click(); await until(() => encs[1] && encs[1].got.length === 50); btn().click(); encs[1].encodeQueueSize = 0;
  await until(() => encs[1].state === 'closed'); p.tick(1);
  assert.deepStrictEqual([links, encs[1].flushed, p.run(() => [shotSize, frameOwner]), map.hasAttribute('data-rec'), p.ctx.cover()], [[], false, [null, null], false, null]);
  // «Отменить» on the cover: the same
  btn().click(); await until(() => encs[2] && encs[2].got.length === 50); p.run(() => viewer.querySelector('.rec-cover .rec-x').click());
  encs[2].encodeQueueSize = 0; await until(() => encs[2].state === 'closed');
  assert.deepStrictEqual([links, encs[2].flushed, p.ctx.cover(), st().t], [[], false, null, 0]);
  // ⏸ on the way: stopped before the end — no file either
  btn().click(); await until(() => encs[3] && encs[3].got.length === 50); map.querySelector('.asm-play').click(); encs[3].encodeQueueSize = 0;
  await until(() => encs[3].state === 'closed');
  assert.deepStrictEqual([links, encs[3].flushed, p.ctx.cover(), st().t, st().play], [[], false, null, 0, false]);
  // no codec it takes: live, as before
  const q = framesPage([]), recs = [];
  q.p.ctx.MediaRecorder = class { constructor(s, o) { Object.assign(this, { s, o }); recs.push(this); } static isTypeSupported(t) { return t === 'video/webm'; }
    start() {} stop() {} };
  q.p.run(() => { canvas.captureStream = (fps) => ({ fps, getTracks: () => [] }); });
  q.btn().click(); await until(() => recs.length);
  assert.deepStrictEqual([q.encs.length, recs[0].o.mimeType, q.st().play, q.p.run(() => [shotSize, frameOwner])], [0, 'video/webm', true, [null, null]]);
});

check('прихожая, ⬇ покадрово вертикально: 16:9 или 9:16 — рядом с разрешением; 9:16 — холст 720×1280 (1080p — 1080×1920), файл того же размера; ' +
  'камера сборки — под пропорции кадра (дальше), после — как окно', async () => {
  // #c out of flow: 9:16 canvas aspect must not stretch .viewer vertically (object-fit: contain narrows width instead)
  assert.match(PAGES.app, /#c\{[^}]*position:absolute;inset:0;[^}]*width:100%;height:100%/);
  const { p, encs, made, blobs, links, map, btn } = framesPage();
  const ori = map.querySelector('.asm-ori'), res = map.querySelector('.asm-res');
  assert.deepStrictEqual([ori.querySelectorAll('option').map((o) => o.getAttribute('value')), ori.value, res.value], [['16:9', '9:16'], '16:9', '720p']);
  // the camera following, paused on a shot: in other proportions it is put anew — upright, farther
  const r = () => p.run(() => +goal.r.toFixed(4));
  p.run(() => { VIEWS.hall.assembly.follow(true); VIEWS.hall.assembly.seek(40); }); p.tick(60); const r0 = r();
  p.run(() => shotAt({ w: 720, h: 1280 })); p.tick(60); const r1 = r();   // (on its way there: LAY.glide)
  p.run(() => shotAt(null)); p.tick(60);
  assert.ok(r1 > r0 * 1.3, `upright: farther (${r0} → ${r1})`); assert.ok(Math.abs(r() - r0) < 1e-3, `back: ${r0} → ${r()}`);
  // 9:16 picked: 720 × 1280, the camera in those proportions as the first frame is made
  ori.value = '9:16'; ori.dispatch('change'); btn().click(); await until(() => links.length);
  const sd = (b) => Buffer.from(b).indexOf('stsd'), wh = (b) => [Buffer.from(b).readUInt16BE(sd(b) + 44), Buffer.from(b).readUInt16BE(sd(b) + 46)];
  const b = new Uint8Array(await blobs[0].arrayBuffer());
  assert.deepStrictEqual([encs[0].c.width, encs[0].c.height, encs[0].c.bitrate, made[0], wh(b)],
    [720, 1280, 5e6, [{ w: 720, h: 1280 }, 0.5625, 'contain', 1280, true, 1], [720, 1280]]);
  // 1080p upright: 1080 × 1920; after — as the window is
  res.value = '1080p'; res.dispatch('change'); btn().click(); await until(() => links.length === 2);
  assert.deepStrictEqual([encs[1].c.width, encs[1].c.height, wh(new Uint8Array(await blobs[1].arrayBuffer())), ori.value],
    [1080, 1920, [1080, 1920], '9:16']);
  assert.deepStrictEqual(p.run(() => [shotSize, +camera.aspect.toFixed(4)]), [null, 1.3333]);
  // not while recording; one it has not — as it was
  p.ctx.VideoEncoder.prototype.hold = 5; btn().click(); await until(() => encs[2] && encs[2].got.length === 5);
  assert.deepStrictEqual([ori.disabled, res.disabled], [true, true]);
  btn().click(); encs[2].encodeQueueSize = 0; await until(() => encs[2].state === 'closed'); p.tick(1);
  ori.value = '4:3'; ori.dispatch('change'); assert.deepStrictEqual([ori.value, ori.disabled], ['9:16', false]);
});
