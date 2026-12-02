// Дамп дерева файла Базиса: node tools/bz.mjs file.b3d [--header]
import fs from 'fs'; import zlib from 'zlib';
import { read, dump } from '../src/bz.js';
const [file, ...opt] = process.argv.slice(2);
if (!file) { console.error('node tools/bz.mjs file.b3d [--header]'); process.exit(1); }
const F = await read(new Uint8Array(fs.readFileSync(file)), b => zlib.inflateSync(b));
console.log(dump(opt.includes('--header') ? F.header : F.doc).join('\n'));
