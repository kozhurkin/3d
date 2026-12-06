// Смоук-тест собранного index.html в Node, без браузера: скрипты страниц выполняются с заглушкой THREE
// и маленьким DOM, разобранным из настоящей разметки. Ловит ошибки порядка загрузки модулей, неверные id и селекторы,
// поломки сохранения настроек и переключения вкладок. WebGL не рисует — картинку смотрит пользователь в index.html.
// Запуск: npm run check (сначала сам собирает index.html: проверяется свежая сборка); только часть: npm run check -- kitchen bath;
// одна проверка по части имени: --grep крышка; список проверок без прогона: --list; время каждой: --time.
// Часть-папка (tools/smoke/living/: index.js и файл на предмет) — целиком (living) или один предмет (living/sofa).
// Обвязка (заглушки, runPage, помощники) — tools/smoke/harness.js, проверки — tools/smoke/<часть>.js или tools/smoke/<часть>/.
// Несколько частей (и все) идут параллельно: каждая — своим процессом (этот же файл, SMOKE_PART=1: без сборки, итог — строкой SMOKE {…}),
// не больше процессов, чем ядер; вывод — по частям, по порядку, итог — общий. Одна часть, --list — в этом же процессе.
const fs = require('fs'), path = require('path'), cp = require('child_process'), os = require('os');
const PARTS = ['app', 'kitchen', 'living', 'bath', 'hall', 'assembly', 'flight', 'walk', 'b3d'];
const args = process.argv.slice(2), gi = args.indexOf('--grep'), CHILD = process.env.SMOKE_PART === '1';
if (gi >= 0 && !(args[gi + 1] || '').trim()) { console.error('--grep: нужен текст из имени проверки'); process.exit(1); }
const grep = gi >= 0 ? args[gi + 1].trim().toLowerCase() : '', dry = args.includes('--list'), time = args.includes('--time');
const only = args.filter((a, i) => !a.startsWith('--') && !(gi >= 0 && i === gi + 1));
// часть или предмет части-папки: living/sofa → tools/smoke/living/sofa.js
const known = (a) => PARTS.includes(a) || (/^\w+\/\w+$/.test(a) && a.split('/')[1] !== 'index'
  && PARTS.includes(a.split('/')[0]) && fs.existsSync(path.join(__dirname, 'smoke', a + '.js')));
const bad = only.filter((a) => !known(a));
if (bad.length) { console.error('нет такой части:', bad.join(', '), '— есть', PARTS.join(', '), '(у папки — и <часть>/<предмет>)'); process.exit(1); }
const parts = only.length ? only : PARTS;
// сборка — до обвязки: она читает index.html (исходники не менялись — сборка ничего не читает, build.js); у части-процесса — уже собрано
if (!CHILD) { const build = cp.spawnSync(process.execPath, [path.join(__dirname, '..', 'build.js')], { encoding: 'utf8' });
  if (build.status !== 0) { console.error('сборка не прошла:\n' + build.stderr); process.exit(1); } }
// итог: число проверок, по частям, время каждой (--time: [имя, мс]) — ни одна не подошла под --grep: ошибка
const report = (n, counts, ts, names) => {
  if (grep && !n) { console.error('ни одна проверка не подходит под --grep', JSON.stringify(grep)); process.exit(1); }
  console.log(`${dry ? 'listed' : 'ok'}: ${n} checks (${counts.join(', ')})` + (dry ? '\n - ' + names.join('\n - ') : ''));
  if (time) ts.sort((a, b) => b[1] - a[1]).forEach(([k, ms]) => console.log(String(Math.round(ms)).padStart(6), 'ms ', k));
};
if (parts.length > 1 && !dry && !CHILD) parallel(); else here();

// части — в этом процессе, по порядку (часть-процесс: итог строкой SMOKE {n, counts, times} — его собирает parallel)
function here() {
  const { checks, run, times, pending } = require('./smoke/harness');
  Object.assign(run, { grep, dry, time });
  const counts = parts.map((f) => { const n = checks.length; require('./smoke/' + f); return `${f} ${checks.length - n}`; });
  Promise.all(pending).then(() => {
    if (CHILD) console.log('SMOKE ' + JSON.stringify({ n: checks.length, counts, times }));
    else report(checks.length, counts, times, checks);
  }, (e) => { console.error(e); process.exit(1); });
}

/* каждая часть — своим процессом, не больше ядер разом; вывод части (кроме итога) — целиком, по порядку частей, когда дошла её очередь;
   упала хоть одна — после всех код 1 */
function parallel() {
  const N = Math.max(1, Math.min(parts.length, os.availableParallelism ? os.availableParallelism() : os.cpus().length));
  const pass = args.filter((a, i) => a === '--time' || a === '--grep' || (gi >= 0 && i === gi + 1)), res = [];
  let next = 0, shown = 0, failed = false;
  const show = () => { while (shown < parts.length && res[shown]) { const r = res[shown++];
    if (r.out) process.stdout.write(r.out); if (r.err) process.stderr.write(r.err);
    if (r.code !== 0) { failed = true; console.error(`часть ${parts[shown - 1]} не прошла (код ${r.code})`); } } };
  const start = () => { if (next >= parts.length) return; const i = next++, f = parts[i];
    const c = cp.spawn(process.execPath, [__filename, f, ...pass], { env: { ...process.env, SMOKE_PART: '1' } });
    let out = '', err = '';c.stdout.on('data', (d) => (out += d)); c.stderr.on('data', (d) => (err += d));
    c.on('close', (code) => { const m = out.match(/^SMOKE (.*)$/m);
      res[i] = { code: code === 0 && !m ? 1 : code, sum: m && JSON.parse(m[1]), out: out.replace(/^SMOKE .*\n?/m, ''), err };
      show(); start(); if (res.filter(Boolean).length === parts.length) done(); }); };
  const done = () => { if (failed) process.exit(1);
    const ss = res.map((r) => r.sum);
    report(ss.reduce((s, x) => s + x.n, 0), ss.flatMap((x) => x.counts), ss.flatMap((x) => x.times), []); };
  for (let k = 0; k < N; k++) start();
}
