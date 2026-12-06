// Смоук-тест собранного index.html в Node, без браузера: скрипты страниц выполняются с заглушкой THREE
// и маленьким DOM, разобранным из настоящей разметки. Ловит ошибки порядка загрузки модулей, неверные id и селекторы,
// поломки сохранения настроек и переключения вкладок. WebGL не рисует — картинку смотрит пользователь в index.html.
// Запуск: npm run check (сначала сам собирает index.html: проверяется свежая сборка); только часть: npm run check -- kitchen bath;
// одна проверка по части имени: --grep крышка; список проверок без прогона: --list; время каждой: --time.
// Часть-папка (tools/smoke/living/: index.js и файл на предмет) — целиком (living) или один предмет (living/sofa).
// Обвязка (заглушки, runPage, помощники) — tools/smoke/harness.js, проверки — tools/smoke/<часть>.js или tools/smoke/<часть>/.
// Прогон — параллельно: сначала все части без прогона (имена проверок), затем процессы (этот же файл, SMOKE_PART=1, SMOKE_PICK — номера
// проверок части: без сборки, итог — строкой SMOKE {…}), не больше разом, чем ядер (или SMOKE_JOBS): долгая проверка (check(…, {alone: true})) — своим, остальные
// проверки части — одним; долгие запускаются первыми. Вывод — по частям, по порядку, итог — общий. Процесс один (или --list) — в этом же.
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
/* последнее — text, и выход: не ждать таймеров, что оставили страницы (скачивание файла — revokeObjectURL через 10 с); выход — когда
   text записан (вывод в канал на macOS не сразу: exit раньше обрезал бы его) */
const finish = (text) => process.stdout.write(text + '\n', () => process.exit(0));
// итог: число проверок, по частям, время каждой (--time: [имя, мс]) — ни одна не подошла под --grep: ошибка
const report = (n, counts, ts, names) => {
  if (grep && !n) { console.error('ни одна проверка не подходит под --grep', JSON.stringify(grep)); process.exit(1); }
  finish([`${dry ? 'listed' : 'ok'}: ${n} checks (${counts.join(', ')})` + (dry ? '\n - ' + names.join('\n - ') : ''),
    ...time ? ts.sort((a, b) => b[1] - a[1]).map(([k, ms]) => String(Math.round(ms)).padStart(6) + ' ms  ' + k) : []].join('\n'));
};
const H = require('./smoke/harness');
if (dry || CHILD) here(); else plan();

// части — в этом процессе, по порядку (часть-процесс: только проверки SMOKE_PICK, итог строкой SMOKE {n, times} — его собирает parallel)
function here() {
  const { checks, run, times, pending } = H;
  Object.assign(run, { grep, dry, time, pick: CHILD ? JSON.parse(process.env.SMOKE_PICK) : null, seen: 0, found: [] });
  const counts = parts.map((f) => { const n = checks.length; require('./smoke/' + f); return `${f} ${checks.length - n}`; });
  Promise.all(pending).then(() => {
    if (CHILD) finish('SMOKE ' + JSON.stringify({ n: checks.length, times }));
    else report(checks.length, counts, times, checks);
  }, (e) => { console.error(e); process.exit(1); });
}

/* что в какой процесс: все части без прогона (их проверки — номер в части, имя, alone) → у каждой части долгие — по одной, остальные — вместе
   ({f: часть, pick: номера, alone}); процесс один — в этом же (части — заново: их модули из кэша require убраны) */
function plan() {
  const { run, checks } = H;
  Object.assign(run, { grep, dry: true });
  const found = parts.map((f) => { const a = run.found.length, s0 = run.seen; require('./smoke/' + f); return run.found.slice(a).map((x) => ({ ...x, i: x.i - s0 })); });
  const counts = parts.map((f, k) => `${f} ${found[k].length}`), n = found.reduce((s, x) => s + x.length, 0), jobs = [];
  parts.forEach((f, k) => { const rest = found[k].filter((x) => !x.alone);
    if (rest.length) jobs.push({ f, pick: rest.map((x) => x.i) });
    found[k].filter((x) => x.alone).forEach((x) => jobs.push({ f, pick: [x.i], alone: true })); });
  if (jobs.length > 1) return parallel(jobs, counts, n);
  const dir = path.join(__dirname, 'smoke') + path.sep;
  Object.keys(require.cache).filter((k) => k.startsWith(dir) && k !== require.resolve('./smoke/harness')).forEach((k) => delete require.cache[k]);
  checks.length = 0; here();
}

/* процессы jobs, не больше ядер разом, долгие — первыми; вывод каждого (кроме итога) — целиком, по порядку jobs, когда дошла его очередь;
   упал хоть один (или прогнал не столько, сколько дано) — после всех код 1 */
function parallel(jobs, counts, n) {
  const N = Math.max(1, Math.min(jobs.length, +process.env.SMOKE_JOBS || (os.availableParallelism ? os.availableParallelism() : os.cpus().length)));
  const queue = [...jobs.keys()].sort((a, b) => !!jobs[b].alone - !!jobs[a].alone), pass = time ? ['--time'] : [], res = [];
  let shown = 0, failed = false;
  const show = () => { while (shown < jobs.length && res[shown]) { const r = res[shown], j = jobs[shown++];
    if (r.out) process.stdout.write(r.out); if (r.err) process.stderr.write(r.err);
    if (r.code !== 0) { failed = true; console.error(`часть ${j.f} не прошла (код ${r.code}${j.alone ? ', долгая проверка' : ''})`); } } };
  const start = () => { if (!queue.length) return; const i = queue.shift(), j = jobs[i];
    const c = cp.spawn(process.execPath, [__filename, j.f, ...pass], { env: { ...process.env, SMOKE_PART: '1', SMOKE_PICK: JSON.stringify(j.pick) } });
    let out = '', err = ''; c.stdout.on('data', (d) => (out += d)); c.stderr.on('data', (d) => (err += d));
    c.on('close', (code) => { const m = out.match(/^SMOKE (.*)$/m), sum = m && JSON.parse(m[1]);
      res[i] = { code: code === 0 && !(sum && sum.n === j.pick.length) ? 1 : code, sum, out: out.replace(/^SMOKE .*\n?/m, ''), err };
      show(); start(); if (res.filter(Boolean).length === jobs.length) done(); }); };
  const done = () => { if (failed) process.exit(1); report(n, counts, res.flatMap((r) => r.sum.times), []); };
  for (let k = 0; k < N; k++) start();
}
