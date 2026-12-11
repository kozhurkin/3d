// Собирает src/* в один файл index.html: приложение (app.html с модулями js/ и панелями panels/) встраивается
// в shell.html JSON-строкой и открывается в iframe через srcdoc.
// Здесь чтение каждого файла проекта медленное (~0,3 с на файл, его проверяет система), а дата изменения — быстрая. Поэтому:
// index.html новее всех файлов прошлой сборки (их список — .build-deps.json, не в git) — ничего не читается;
// иначе все исходники читаются разом, параллельно, и собираются из памяти.
const fs = require('fs');
const path = require('path');

const src = path.join(__dirname, 'src'), dst = path.join(__dirname, 'index.html'), deps = path.join(__dirname, '.build-deps.json');
const mtime = (f) => { try { return fs.statSync(f).mtimeMs; } catch (e) { return Infinity; } };
{ // up to date: every file of the last build (and this script) older than index.html
  let list = null;
  try { list = JSON.parse(fs.readFileSync(deps, 'utf8')); } catch (e) {}
  const built = mtime(dst);
  if (list && built < Infinity && [__filename, ...list.map((n) => path.join(src, n))].every((f) => mtime(f) < built)) {
    console.log('up to date', dst);
    process.exit(0);
  }
}

const files = new Map();   // src name → its text, read before the build
const read = (name) => { if (!files.has(name)) throw new Error('не прочитан: ' + name); return files.get(name); };
const escapeScript = (s) => s.replaceAll('</', '<\\/');

// what a page takes in: panels (<!--include …-->), modules (<script src="js/….js">), the files of a folder module (data-files)
const INCLUDE = /<!--include ([\w\/.-]+\.html)-->/g;
const FOLDER = /<script src="(js\/[\w\/.-]+\/)" data-files="([\w .-]+)"(?: data-export="(\w+)")?><\/script>/g;
const MODULE = /<script src="(js\/[\w\/.-]+\.js)"><\/script>/g;
const ESM = /<script src="([\w\/.-]+\.js)" data-esm="(\w+)"><\/script>/g;
const refs = (html) => [...html.matchAll(INCLUDE)].map((m) => m[1])
  .concat([...html.matchAll(FOLDER)].flatMap((m) => m[2].trim().split(/\s+/).map((f) => m[1] + f + '.js')))
  .concat([...html.matchAll(MODULE)].map((m) => m[1]))
  .concat([...html.matchAll(ESM)].map((m) => m[1]));

// декоры (фото и каталог ЭГГЕР) лежат в shell один раз; приложение берёт их у родителя, а не несёт свою копию в srcdoc
const bridge = '<script>(function(){var p=parent;["PHOTO_GAIN","DECORS","EGGER_CATALOG"].forEach(function(k){window[k]=p[k];});})();</script>';

// модуль из папки: её файлы в порядке data-files в одной области видимости — (function(){ … })();
// с data-export="имя" — const имя=(function(){ … return имя; })(); (внутри последний файл объявляет const имя={…})
const folderModule = (dir, list, name) => {
  const body = list.trim().split(/\s+/).map((f) => read(dir + f + '.js').replace(/\n?$/, '\n')).join('');
  return name ? `const ${name}=(function(){\n${body}return ${name};\n})();\n` : `(function(){\n${body}})();\n`;
};

// ES-модуль, общий с другим проектом (просмотрщик viewer/): <script src="../viewer/src/bz.js" data-esm="bzFile"></script> →
// const bzFile=(function(){ 'use strict'; … return {всё, что модуль экспортирует}; })();
// import {a, b} from './x.js' — из модуля, подключённого раньше: const {a, b}=<его имя>; другие import/export — ошибка сборки
const esmNames = new Map();   // путь модуля → имя, под которым он в странице
const esmModule = (file, name) => {
  const names = [], body = read(file)
    .replace(/^import \{([^}]*)\} from '([^']+)';$/gm, (_, list, from) => {
      const dep = esmNames.get(path.posix.join(path.posix.dirname(file), from));
      if (!dep) throw new Error(`${file}: ${from} не подключён в странице раньше`);
      return `const {${list.replace(/\s+as\s+/g, ': ')}}=${dep};`;
    })
    .replace(/^export (const|let|class|function|async function) (\w+)/gm, (_, kw, n) => { names.push(n); return kw + ' ' + n; });
  const left = body.match(/^\s*(import|export)\b.*$/m);
  if (left) throw new Error(`${file}: не умею собирать «${left[0].trim()}»`);
  esmNames.set(file, name);
  return `const ${name}=(function(){'use strict';\n${body.replace(/\n?$/, '\n')}return {${names.join(',')}};\n})();\n`;
};

// <script src="js/….js"></script> в странице → содержимое модуля прямо в странице;
// <script src="js/…/" data-files="a b c" [data-export="имя"]></script> → модуль из папки (folderModule);
// <!--include panels/….html--> → разметка из файла (панели вкладок); data-esm — esmModule
const inlineModules = (html) => html
  .replace(INCLUDE, (_, f) => read(f))
  .replace(ESM, (_, f, name) => '<script>\n' + escapeScript(esmModule(f, name)) + '\n</script>')
  .replace(FOLDER, (_, dir, list, name) => '<script>\n' + escapeScript(folderModule(dir, list, name)) + '\n</script>')
  .replace(MODULE, (_, f) => '<script>\n' + escapeScript(read(f)) + '\n</script>');

const LOAD_FILE = .8;   // доля полосы загрузки на сам файл; остальное — запуск приложения (app.html) до первого кадра

function build() {
  // app — одна сцена квартиры: все вкладки — её виды
  const pages = Object.fromEntries(['app'].map((k) =>
    [k, inlineModules(read(k + '.html')).replaceAll('<script src="decors.js"></script>', bridge)]));

  // декоры и страница приложения (почти весь файл) — кусками, каждый своим <script> с loadAt(доля): полоса загрузки shell
  // растёт, пока файл приходит. Декоры — по объявлению (var …), страница — частями APP_PARTS, их склеивает основной скрипт
  // (мелкие объявления — вместе со следующим: от 100 КБ на кусок)
  const decors = read('decors.js').split(/\n(?=var )/).reduce((a, t) => {
    if (a.length && a[a.length - 1].length < 1e5) a[a.length - 1] += t + '\n'; else a.push(t + '\n');
    return a;
  }, []);
  // мелкий хвост — к предыдущему куску: его доля почти та же, округлённые (loadAt) совпадали бы
  if (decors.length > 1 && decors[decors.length - 1].length < 1e5) decors[decors.length - 2] += decors.pop();
  /* каталог EGGER (egger/catalog.json) — без url сайта; картинки — только у текстурных плит (их берёт приложение: eggerIsBoard в furniture/materials.js):
     миниатюра вшита data-URI (работает и по file://), плита — путь к egger/plates/*.js, страница грузит её лениво */
  const rawCat = JSON.parse(read('../egger/catalog.json'));
  const boardImgs = new Set(Object.values(rawCat.decors)
    .filter((d) => d.category !== 'uni' && d.category !== 'white' && d.products.some((p) => ['ldsp', 'mdf_fw', 'ps_top', 'ps_smart'].includes(p)))
    .map((d) => d.image).filter(Boolean));
  const slimImgs = Object.fromEntries([...boardImgs].map((k) => {
    const v = rawCat.images[k] || {}, thumb = v.thumb && v.thumb.file, plateJs = v.plate_js && v.plate_js.file;
    // a board's thumb and plate are in git (egger/images/thumb, egger/plates): without them — no build, not a broken swatch or texture
    const need = (rel, p) => { if (!rel || !fs.existsSync(p)) throw new Error(`EGGER ${k}: нет ${rel ? path.relative(__dirname, p) : 'файла в catalog.json'}`); return p; };
    const uri = 'data:image/webp;base64,' + fs.readFileSync(need(thumb, path.join(__dirname, 'egger/images', thumb || ''))).toString('base64');
    need(plateJs, path.join(__dirname, 'egger', plateJs || ''));
    return [k, { thumb: uri, plateJs }];
  }));
  const catPiece = `var EGGER_CATALOG=${JSON.stringify({ ...rawCat, images: slimImgs })};\n`;
  const app = pages.app, n = Math.ceil(app.length / 400000), cut = Math.ceil(app.length / n);
  const parts = Array.from({ length: n }, (_, i) => JSON.stringify(app.slice(i * cut, (i + 1) * cut)));
  const pieces = decors.concat([catPiece], parts.map((p, i) => (i ? `APP_PARTS.push(${p});` : `var APP_PARTS=[${p}];`)));
  const total = pieces.reduce((a, p) => a + p.length, 0);
  let sum = 0;
  const inject = pieces.map((p) => { sum += p.length; return '<script>\n' + escapeScript(p) + `\nloadAt(${(LOAD_FILE * sum / total).toFixed(3)});\n</script>\n`; }).join('');

  // replace() со строкой-шаблоном меняет только первое вхождение; функция — чтобы не трогать `$` в подставляемом коде
  const body = read('shell.html')
    .replace('<script>\n(function(){', () => inject + '<script>\nconst PAGES={app:APP_PARTS.join(\'\')};APP_PARTS=null;\n(function(){')
    .replace(/<meta name="claude:viewport-fit-sides"[^>]*>\n/g, '')
    .replace('<header', '</head><body>\n<header');

  return '<!doctype html>\n<html lang="ru"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">\n'
    + '<style>body{margin:0}[hidden]{display:none!important}</style>\n'
    + body + '\n</body></html>\n';
}

(async () => {
  // read everything at once: the pages, then what they take in (panels may take in more), until nothing new
  const load = (names) => Promise.all(names.filter((n) => !files.has(n)).map(async (n) => { files.set(n, await fs.promises.readFile(path.join(src, n), 'utf8')); }));
  await load(['app.html', 'shell.html', 'decors.js', '../egger/catalog.json']);
  for (let more; (more = [...files.entries()].filter(([n]) => n.endsWith('.html')).flatMap(([, t]) => refs(t)).filter((n) => !files.has(n))).length;) await load(more);
  const out = build();
  // the same as built before: left as it is
  const same = fs.existsSync(dst) && fs.readFileSync(dst, 'utf8') === out;
  if (!same) fs.writeFileSync(dst, out); else fs.utimesSync(dst, new Date(), new Date());   // (newer than the sources either way)
  fs.writeFileSync(deps, JSON.stringify([...files.keys()]));
  console.log(same ? 'unchanged' : 'ok', dst, Math.floor(Buffer.byteLength(out) / 1024), 'KB');
})().catch((e) => { console.error(e.message); process.exit(1); });
