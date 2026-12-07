// файл MP4 из кадров H.264 (src/js/mp4.js): для записи сборки в видео
const { runPage, PAGES, check, assert } = require('../harness');

// the file read back: its boxes (the ones holding boxes — with theirs), a box by its path
const CONT = new Set(['moov', 'trak', 'mdia', 'minf', 'dinf', 'stbl']);
const u32 = (b, i) => ((b[i] << 24) | (b[i + 1] << 16) | (b[i + 2] << 8) | b[i + 3]) >>> 0, u16 = (b, i) => (b[i] << 8) | b[i + 1];
const str = (b, i, n) => String.fromCharCode(...b.slice(i, i + n));
function boxes(b, s, e) {
  const out = [];
  while (s < e) { const size = u32(b, s), x = { type: str(b, s + 4, 4), at: s, size, body: s + 8 }; assert.ok(size >= 8 && s + size <= e, x.type + ': its size');
    if (CONT.has(x.type)) x.kids = boxes(b, s + 8, s + size); out.push(x); s += size; }
  return out;
}
const find = (bs, path) => path.split('/').reduce((xs, t) => { const x = xs && xs.find((y) => y.type === t); return x && (x.kids || x); }, bs);
const at = (bs, path) => { const p = path.split('/'), last = p.pop(), xs = find(bs, p.join('/')); return xs.find((y) => y.type === last); };
// a full box's numbers after its version and flags: k of them, 4 bytes each
const nums = (b, x, k, skip = 0) => [...Array(k)].map((_, i) => u32(b, x.body + 4 + skip + 4 * i));

check('mp4: кадры по порядку одним куском в mdat, moov перед ним — размеры кадров, ключевые, длительность, размер картинки, avcC кодировщика', () => {
  const p = runPage(PAGES.app, { hash: '#plan' }); p.tick();
  const avcC = [1, 0x64, 0, 0x28, 0xff, 0xe1, 0, 4, 0x67, 0x64, 0, 0x28, 1, 0, 2, 0x68, 0xee];
  const sizes = [3, 7, 1, 5, 9], keys = [true, false, false, true, false];
  const out = p.run((avcC, sizes, keys) => {
    const m = mp4Muxer({ w: 64, h: 48, fps: 30, avcC: new Uint8Array(avcC) }), none = m.done();
    // (an ArrayBuffer too, as copyTo may give)
    sizes.forEach((n, i) => { const d = new Uint8Array(n).map((_, j) => i * 10 + j); m.add(i === 2 ? d.buffer : d, keys[i]); });
    const parts = m.done();
    return { none, n: m.n(), parts: parts.length, file: parts.flatMap((x) => Array.from(x)) };
  }, avcC, sizes, keys);
  assert.deepStrictEqual([out.none, out.n, out.parts], [null, 5, 6]);   // (its head, then each frame)
  const b = out.file, bs = boxes(b, 0, b.length);
  assert.deepStrictEqual(bs.map((x) => x.type), ['ftyp', 'moov', 'mdat']);
  assert.strictEqual(str(b, 8, 4), 'isom');
  // the movie and the track: 5 frames at 30 fps — 167 ms; 5000 units at 30000 a second; 64 × 48
  assert.deepStrictEqual(nums(b, at(bs, 'moov/mvhd'), 2, 8), [1000, 167]);
  const tkhd = at(bs, 'moov/trak/tkhd');
  assert.deepStrictEqual([b[tkhd.body + 3], u32(b, tkhd.body + 12), u32(b, tkhd.body + 20), u32(b, tkhd.body + 76) / 65536, u32(b, tkhd.body + 80) / 65536],
    [3, 1, 167, 64, 48]);
  assert.deepStrictEqual(nums(b, at(bs, 'moov/trak/mdia/mdhd'), 2, 8), [30000, 5000]);
  assert.strictEqual(str(b, at(bs, 'moov/trak/mdia/hdlr').body + 8, 4), 'vide');
  // the sample entry: avc1 64 × 48 with the encoder's avcC as it gave it
  const stsd = at(bs, 'moov/trak/mdia/minf/stbl/stsd'), avc1 = stsd.body + 8;
  assert.deepStrictEqual([u32(b, stsd.body + 4), str(b, avc1 + 4, 4), u16(b, avc1 + 8 + 24), u16(b, avc1 + 8 + 26)], [1, 'avc1', 64, 48]);
  const cfg = boxes(b, avc1 + 8 + 78, avc1 + u32(b, avc1));
  assert.deepStrictEqual([cfg.map((x) => x.type), b.slice(cfg[0].body, cfg[0].at + cfg[0].size)], [['avcC'], avcC]);
  // the table: each frame 1000 units long, the key ones (from 1), their sizes, one chunk of them all
  const st = (t) => at(bs, 'moov/trak/mdia/minf/stbl/' + t);
  assert.deepStrictEqual(nums(b, st('stts'), 3), [1, 5, 1000]);
  assert.deepStrictEqual(nums(b, st('stss'), 3), [2, 1, 4]);
  assert.deepStrictEqual(nums(b, st('stsc'), 4), [1, 1, 5, 1]);
  assert.deepStrictEqual(nums(b, st('stsz'), 7), [0, 5, ...sizes]);
  // the chunk: right after mdat's header, the frames one after another as added
  const [k, off] = nums(b, st('stco'), 2), mdat = bs[2];
  assert.deepStrictEqual([k, off, mdat.size], [1, mdat.body, 8 + 25]);
  let o = off; sizes.forEach((n, i) => { assert.deepStrictEqual(b.slice(o, o + n), [...Array(n)].map((_, j) => i * 10 + j), 'frame ' + i); o += n; });
  assert.strictEqual(o, b.length);
});
