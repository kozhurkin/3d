// камера по ходу сборки (src/js/assembly/shots.js)
const { runPage, PAGES, check, twoBoxes, assert } = require('../harness');

check('сборка: план камеры на каждый сегмент — в его точках всё, что на нём движется (крепёж — его ход), крепёж — крупно; спереди и с боков', () => {
  for (const [v, set] of [['hall', null], ['hall', twoBoxes], ['bath', null]]) {
    const p = runPage(PAGES.app, { parentWin: { appView: v } }); p.tick(); if (set) set(p);
    p.document.querySelector(`[data-panel="${v}"]`).querySelector(`#${v[0]}-layout`).click(); p.tick(200);
    const S = p.run((v) => VIEWS[v].assembly.shots(), v), n = p.run((v) => VIEWS[v].assembly.state().n, v);
    assert.strictEqual(S.length, n, v);
    S.forEach((s, i) => assert.ok(s.kind && s.pts.length && Math.abs(s.theta) <= 2.1 + 1e-9 && s.phi > 0 && s.phi < Math.PI / 2, `${v} ${i}: ${JSON.stringify(s).slice(0, 200)}`));
    // where each board is (mm) at t; the boards fittings go into on segment i
    const at = (t) => { p.run((v, t) => VIEWS[v].assembly.seek(t), v, t); p.tick(1);
      return p.run((v) => tt.boards(v).map((o) => [o.userData.part.name, ...['x', 'y', 'z'].map((k) => tt.mm(o.position[k]))]), v); };
    // the fittings going in on segment i: their axes' ends (mm, the layout's; seen there at i + .5)
    const ways = (i) => { at(i + .5); return p.run((v, i) => tt.boards(v).flatMap((o) => o.children.filter((c) => c.userData.fitAxis
      && Math.floor(c.userData.fitAxis.i0 + 1e-9) === i).flatMap((c) => { const a = c.geometry.attributes.position.array, out = [];
      for (let k = 0; k < a.length; k += 3) { const w = o.quaternion.rot([a[k], a[k + 1], a[k + 2]]);
        out.push(["x", "y", "z"].map((j, n) => tt.mm(o.position[j] + w[n]))); } return out; })), v, i); };
    // (the heaps spread first — at rest they are close: from just after the start)
    p.run((v) => VIEWS[v].assembly.seek(.5), v); p.tick(60);
    const P = [...Array(2 * n + 1)].map((_, k) => at(k / 2 || 1e-6)), miss = [], size = (s) => Math.max(...[0, 1, 2].map((j) =>
      Math.max(...s.pts.map((q) => q[j])) - Math.min(...s.pts.map((q) => q[j]))));
    S.forEach((s, i) => {
      const lo = [0, 1, 2].map((j) => Math.min(...s.pts.map((q) => q[j])) - 2), hi = [0, 1, 2].map((j) => Math.max(...s.pts.map((q) => q[j])) + 2);
      const inside = (b) => [0, 1, 2].every((j) => b[j + 1] >= lo[j] && b[j + 1] <= hi[j]), [a, m, e] = [P[2 * i], P[2 * i + 1], P[2 * i + 2]];
      a.forEach((b, k) => { const moved = [m[k], e[k]].some((c) => c.join() !== b.join());
        if (moved && ![b, m[k], e[k]].every(inside)) miss.push(`${i} «${s.kind}»: ${b[0]}`); });
      if (s.kind === 'fit') ways(i).forEach((w) => { if (!inside(['', ...w])) miss.push(`${i} «fit»: ход крепежа ${w}`); });
    });
    assert.deepStrictEqual(miss, [], v + (set ? ' (две антресоли)' : ''));
    // fittings — close: the middle one of them under half the middle board's way onto its carcass; the closest — SHOT.near each way
    const mid = (xs) => xs.sort((x, y) => x - y)[xs.length >> 1], fly = S.filter((s) => s.kind === 'board').map(size);
    const near = S.filter((s) => s.kind === 'fit').map(size);
    assert.ok(near.length && mid(near) < mid(fly) / 2 && Math.min(...near) === 500, `${v}: крепёж крупно ${mid(near)} / полёт ${mid(fly)}`);
  }
}, { alone: true });

check('сборка: камера — не из-за стены (из неё, из-за неё) ни на одном сегменте; прямо сзади (у стены) — из-за неё', () => {
  for (const v of ['hall', 'bath']) {
    const p = runPage(PAGES.app, { parentWin: { appView: v } }); p.tick();
    p.document.querySelector(`[data-panel="${v}"]`).querySelector(`#${v[0]}-layout`).click(); p.tick(200);
    const r = p.run((v) => { const A = VIEWS[v].assembly, sh = A.shots();
      return { past: sh.flatMap((s, i) => A.walled(i, s.theta, s.phi) ? [i] : []), behind: sh.filter((s, i) => A.walled(i, Math.PI, 1.2)).length }; }, v);
    assert.deepStrictEqual(r.past, [], v + ': its shots');
    assert.ok(r.behind > 0, v + ': from behind ' + r.behind);
  }
});

check('сборка: камера по ходу — на каждом сегменте с ракурса его плана, всё в кадре, в середине; «Шаг» — на законченном; в начале и в конце — общий вид', () => {
  for (const v of ['hall', 'bath']) {
    const p = runPage(PAGES.app, { parentWin: { appView: v } }); p.tick();
    p.document.querySelector(`[data-panel="${v}"]`).querySelector(`#${v[0]}-layout`).click(); p.tick(200);
    const api = (k, ...a) => p.run((v, k, a) => VIEWS[v].assembly[k](...a), v, k, a), S = api('shots'), n = S.length;
    const L = p.run(() => LAY.cam);
    // the goal's angles; shot s's points on the screen (−1…1 each way) as the goal has the camera: [[min, max] across, up]
    const look = () => p.run(() => [Math.cos(goal.theta), Math.sin(goal.theta), goal.phi].map((x) => +x.toFixed(6)));
    const scr = (s) => p.run((s) => {
      const T = goalT, th = goal.theta, f = goal.phi, d = [Math.sin(f) * Math.sin(th), Math.cos(f), Math.sin(f) * Math.cos(th)];
      const P = [0, 1, 2].map((j) => [T.x, T.y, T.z][j] + goal.r * d[j]), R = [Math.cos(th), 0, -Math.sin(th)];
      const U = [d[1] * R[2] - d[2] * R[1], d[2] * R[0] - d[0] * R[2], d[0] * R[1] - d[1] * R[0]], tv = Math.tan(camera.fov * Math.PI / 360);
      const o = { x: 0, y: 0, z: 0 };   // (the layout's group: where it is in the scene — its parents moved, not turned)
      for (let g = tt.lay(view); g; g = g.parent) ['x', 'y', 'z'].forEach((k) => { o[k] += g.position[k]; });
      const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
      const sc = s.pts.map((q) => { const w = [o.x + q[0] / 1000 - P[0], o.y + q[1] / 1000 - P[1], o.z + q[2] / 1000 - P[2]], dp = -dot(w, d);
        return [dot(w, R) / (dp * tv * camera.aspect), dot(w, U) / (dp * tv)]; });
      return [0, 1].map((j) => [Math.min(...sc.map((v) => v[j])), Math.max(...sc.map((v) => v[j]))]);
    }, s);
    const want = (s) => [Math.cos(s.theta), Math.sin(s.theta), s.phi].map((x) => +x.toFixed(6));
    const steps = S.map((_, i) => i);
    steps.forEach((l) => {
      api('seek', l + .5); p.tick(60); const s = S[l], v2 = scr(s);
      assert.deepStrictEqual(look(), want(s), `${v} ${l}`);
      assert.ok(p.run(() => goal.r > 0 && goalPosition().y > .3 && goalT.y > -1e-9), `${v} ${l}: in front of them, over the floor, about what is over it`);
      assert.ok(v2.every(([a, b]) => a >= -L - .01 && b <= L + .01 && Math.abs(a + b) < .01) && v2.some(([, b]) => b > L - .02),
        `${v} ${l} «${s.kind}»: в кадре, в середине ${JSON.stringify(v2)}`);
    });
    // on its way to a step's (LAY.glide): a frame on — off where it was, not there yet; then there
    const far = steps.find((l) => Math.abs(S[l].phi - S[0].phi) > .1);
    api('seek', .5); p.tick(60); const w0 = look(); api('seek', far + .5); p.tick(1); const w1 = look(); p.tick(60);
    assert.ok(w1[2] !== w0[2] && w1[2] !== want(S[far])[2] && look().join() === want(S[far]).join(), `${v}: on its way ${[w0, w1, look()].join(' | ')}`);
    // «Шаг»: going — on it; over — stays on it, not on the next
    api('stop'); p.tick(1); const c0 = look();
    api('next'); p.tick(60); assert.deepStrictEqual(look(), want(S[0]), v + ': going');
    p.tick(400); const st = api('state'); assert.ok(!st.play && st.t > 0 && st.t < n);
    p.tick(60); assert.deepStrictEqual(look(), want(S[Math.ceil(st.t) - 1]), v + ': the step over');
    api('seek', n); p.tick(1); assert.deepStrictEqual(look().slice(0, 2), [1, 0], v + ': at the end — from the front');
    api('stop'); p.tick(1); assert.deepStrictEqual(look(), c0, v + ': at the start');
  }
}, { alone: true });

check('сборка ждёт камеру: каждый сегмент — на своём начале, пока камера едет к его кадру; караван — одним кадром, без остановок; не следит или без движения (reduce) — не ждёт', () => {
  const open = (o) => { const p = runPage(PAGES.app, { parentWin: { appView: 'hall' }, ...o }); p.tick();
    p.document.querySelector('[data-panel="hall"]').querySelector('#h-layout').click(); p.tick(200); return p; };
  const p = open(), api = (k, ...a) => p.run((k, a) => VIEWS.hall.assembly[k](...a), k, a), t = () => api('state').t, n = api('state').n;
  const look = () => p.run(() => [Math.cos(goal.theta), Math.sin(goal.theta), goal.phi].map((x) => +x.toFixed(6)).join());
  // from the start: at 0 till the camera is over the first segment (LAY.glide: .5 s), then on
  api('play'); let f = 0; while (t() === 0 && f < 100) { p.tick(1); f++; }
  assert.ok(f >= 28 && f <= 34, 'the first: waits ' + f);
  /* all the way: each segment's start reached exactly; held there at most LAY.glide — where the camera moves (not where it hardly does);
     going on from there — with the camera on its shot */
  const held = new Map(), went = new Map();
  for (let k = 0; k < 20000 && api('state').play; k++) { p.tick(1); const x = t();
    if (Number.isInteger(x) && x < n) held.set(x, (held.get(x) || 0) + 1); else if (!went.has(Math.floor(x))) went.set(Math.floor(x), look()); }
  assert.strictEqual(t(), n);
  const ties = p.run(() => [...assembly.timeline(assembly.of(tt.fur('hall').current)).ties]);
  assert.ok(ties.length >= 2 && ties.every((k) => (held.get(k) || 0) <= 1), 'a caravan: not stopped ' + ties.filter((k) => held.get(k) > 1));
  const ks = [...Array(n - 1)].map((_, i) => i + 1).filter((k) => !ties.includes(k)), S = api('shots'), want = (s) => [Math.cos(s.theta), Math.sin(s.theta), s.phi].map((x) => +x.toFixed(6)).join();
  assert.deepStrictEqual(ks.filter((k) => !held.has(k)), [], 'each start reached');
  assert.ok(ks.every((k) => held.get(k) <= 33), 'at most the glide: ' + Math.max(...held.values()));
  assert.ok(ks.filter((k) => held.get(k) > 20).length > n / 4 && ks.some((k) => held.get(k) === 1), 'waits where it moves, not where it hardly does');
  assert.deepStrictEqual(ks.filter((k) => held.get(k) > 1 && went.get(k) !== want(S[k])), [], 'on from there — the camera on its shot');
  // not following; no motion — no waiting
  api('stop'); api('follow', false); p.tick(1); api('play'); p.tick(30); assert.strictEqual(+t().toFixed(3), .48, 'not following');
  const r = open({ reduce: true }); r.run(() => VIEWS.hall.assembly.play()); r.tick(30);
  assert.strictEqual(+r.run(() => VIEWS.hall.assembly.state().t).toFixed(3), .48, 'reduce');
}, { alone: true });

check('сборка: камеру повернули или приблизили — она больше не следит, до ▶, ▶|, ■ или клика по этапу (миниатюра, имя в карте — камера на его первом сегменте); ' +
  'кнопка «Камера следит» — вкл/выкл; клик — не в счёт', () => {
  const p = runPage(PAGES.app, { parentWin: { appView: 'hall' } }); p.tick();
  const hq = (s) => p.document.querySelector('[data-panel="hall"]').querySelector(s), api = (k, ...a) => p.run((k, a) => VIEWS.hall.assembly[k](...a), k, a);
  const c = p.document.getElementById('c'), mouse = (type, x, y) => c.dispatch(type, { pointerId: 1, clientX: x, clientY: y, button: 0, pointerType: 'mouse' });
  const drag = (d) => { mouse('pointerdown', 300, 200); mouse('pointermove', 300 + d, 200); mouse('pointerup', 300 + d, 200); };
  p.run(() => { ray.intersectObjects = () => []; });   // (nothing under the cursor: a click opens no door)
  hq('#h-layout').click(); p.tick(100);
  const S = api('shots'), goalNow = () => p.run(() => [goal.theta, goal.phi, goal.r, goalT.x, goalT.y, goalT.z].map((v) => +v.toFixed(6)));
  const onShot = (k) => { const s = S[k]; return p.run(() => [Math.cos(goal.theta), Math.sin(goal.theta), goal.phi].map((v) => +v.toFixed(6)))
    .join() === [Math.cos(s.theta), Math.sin(s.theta), s.phi].map((v) => +v.toFixed(6)).join(); };
  const btn = () => hq('.asm-cam').getAttribute('aria-pressed'), at = (t) => { api('seek', t); p.tick(1); };
  const steps = [...new Set(p.run(() => assembly.timeline(assembly.of(tt.fur('hall').current)).lead))], far = steps.find((l) => S[l] !== S[0]);
  assert.deepStrictEqual([api('follow'), btn()], [true, 'true']);
  api('play'); p.tick(1); api('pause'); p.tick(60); assert.ok(onShot(0)); api('play');
  drag(3); p.tick(1); assert.deepStrictEqual([api('follow'), btn()], [true, 'true'], 'a click: not theirs');
  drag(40); p.tick(1); const g = goalNow(); assert.deepStrictEqual([api('follow'), btn()], [false, 'false'], 'dragged: theirs');
  api('pause'); at(far + .5); assert.deepStrictEqual(goalNow(), g, 'another step: left as it is');
  api('play'); p.tick(1); api('pause'); p.tick(60); assert.ok(api('follow') && onShot(far), '▶: following again');
  api('pause'); c.dispatch('wheel', { deltaY: -100, clientX: 300, clientY: 200 }); p.tick(1);
  assert.strictEqual(api('follow'), false, 'the wheel too');
  api('next'); p.tick(1); assert.ok(api('follow'), '▶|: following again');
  hq('.asm-cam').click(); p.tick(1); assert.deepStrictEqual([api('follow'), btn()], [false, 'false'], 'off');
  const g2 = goalNow(); at(0.5); assert.deepStrictEqual(goalNow(), g2, 'off: left as it is');
  api('play'); p.tick(1); assert.strictEqual(api('follow'), false, 'off: ▶ leaves it off'); api('pause');
  hq('.asm-cam').click(); p.tick(60); assert.ok(api('follow') && btn() === 'true' && onShot(Math.ceil(api('state').t) - 1), 'on: onto its step');
  drag(40); p.tick(1); api('stop'); p.tick(1); assert.ok(api('follow'), '■: following again');
  /* a stage's start: paused — the stage before's end (its last segment's shot); sought to it as a stage's (the bar's card, the roadmap's
     name) — its first segment's, the camera theirs or not */
  const ss = api('stages'), t0 = ss[1].t0, t2 = ss[2].t0, bar = () => p.document.querySelector('#viewer').querySelectorAll('.ovl').find((o) => !o.hidden);
  assert.ok(S[t0] !== S[t0 - 1] && S[t2] !== S[t2 - 1]);
  at(t0); p.tick(60); assert.ok(onShot(t0 - 1), 'a step\'s start: the one just over');
  drag(40); p.tick(1); bar().querySelectorAll('.ovl-card')[1].click(); p.tick(60);
  assert.deepStrictEqual([api('state').t, api('state').play, api('follow'), onShot(t0)], [t0, false, true, true], 'its card');
  hq('#h-asm').querySelectorAll('.asm-stage')[2].querySelector('.asm-name').click(); p.tick(60);
  assert.deepStrictEqual([api('state').t, onShot(t2)], [t2, true], 'its name in the roadmap');
  api('stop'); p.tick(1);
  // the layout put away: a drag is nobody's
  hq('#h-layout').click(); p.tick(100); drag(40); hq('#h-layout').click(); p.tick(100); assert.ok(api('follow'));
});

check('сборка: что видит камера — отверстие, куда идёт крепёж: с той стороны, откуда он идёт, глядя в него; сквозь лист и вскользь — нет; у каждого сегмента крепежа есть что видеть', () => {
  for (const v of ['hall', 'bath']) {
    const p = runPage(PAGES.app, { parentWin: { appView: v } }); p.tick();
    p.document.querySelector(`[data-panel="${v}"]`).querySelector(`#${v[0]}-layout`).click(); p.tick(200);
    // each fittings' segment: its marks, how many seen from the way they come from (round, from above: as far as the camera goes), from its mirror
    const r = p.run((v) => { const A = VIEWS[v].assembly, names = assembly.timeline(assembly.of(tt.fur(v).current)).names;
      return names.map((nm, i) => i).filter((i) => names[i] === 'Крепёж' || names[i] === 'Опоры').map((i) => {
        const x = A.sight(i, 0, .6), f = x.from, th = Math.max(-1.1, Math.min(1.1, Math.atan2(f[0], f[2]))), ph = Math.max(.3, Math.min(1.3, Math.acos(f[1])));
        return { n: x.n, f: f.map(Math.round), own: A.sight(i, th, ph).seen, mirror: A.sight(i, -th, ph).seen, flat: A.sight(i, 0, 1.45).seen, at: i };
      }); }, v);
    assert.ok(r.length > 20 && r.every((x) => x.n > 0), v + ': marks');
    assert.deepStrictEqual(r.filter((x) => x.mirror > x.own).map((x) => x.at), [], v + ': from their side no fewer');
    const side = r.filter((x) => x.f[0] !== 0);
    assert.ok(side.length > 10 && side.every((x) => x.mirror === 0), v + ': across the board, not seen ' + JSON.stringify(side.filter((x) => x.mirror)));
    assert.ok(side.filter((x) => x.own === x.n).length > side.length * .8, v + ': from their side, all of them (mostly)');
    // into a board's edge from above: from above — seen, nearly level (83° off the hole's axis) — not
    const up = r.filter((x) => x.f.join() === '0,1,0');
    assert.ok(up.length > 3 && up.filter((x) => x.own > 0).length > up.length * .8 && up.every((x) => x.flat === 0),
      v + ': into it, not past it ' + JSON.stringify(up.filter((x) => x.flat || !x.own)));
  }
});

check('сборка: камера выбирает, откуда крепёж виден, — что можно увидеть хотя бы наполовину (не из-за стены), видно; дальше 63° от фронта — только ради этого', () => {
  for (const v of ['hall', 'bath']) {
    const p = runPage(PAGES.app, { parentWin: { appView: v } }); p.tick();
    p.document.querySelector(`[data-panel="${v}"]`).querySelector(`#${v[0]}-layout`).click(); p.tick(200);
    const r = p.run((v) => { const A = VIEWS[v].assembly, S = A.shots(), names = assembly.timeline(assembly.of(tt.fur(v).current)).names, out = [];
      // the most of it seen from any angle round as far as th (−th…th, from above .3…1.3) — not past a wall
      const most = (i, th) => { let b = 0; for (let t = -th; t <= th + 1e-9; t += .3) for (let f = .3; f <= 1.3 + 1e-9; f += .2)
        if (!A.walled(i, t, f)) b = Math.max(b, A.sight(i, t, f).seen); return b; };
      S.forEach((s, i) => { const x = A.sight(i, s.theta, s.phi);
        if ((names[i] === 'Крепёж' || names[i] === 'Опоры') && x.seen < x.n / 2 && most(i, 2.1) >= x.n / 2) out.push(['не видно', i, x.seen, x.n]); });
      // each time it goes round past th: what it sees there till it moves again — no angle within th sees as much of it
      S.forEach((s, i) => { if (S[i - 1] === s || Math.abs(s.theta) <= 1.1 + 1e-9) return; let e = i; while (S[e + 1] === s) e++;
        const run = [...Array(e - i + 1)].map((_, k) => i + k), seen = (t, f) => run.reduce((a, j) => a + A.sight(j, t, f).seen, 0), got = seen(s.theta, s.phi);
        for (let t = -1.1; t <= 1.1 + 1e-9; t += .1) for (let f = .3; f <= 1.3 + 1e-9; f += .1)
          if (!A.walled(i, t, f) && seen(t, f) >= got) { out.push(['зря сзади', i, e, got]); return; } });
      return [out, S.filter((s) => Math.abs(s.theta) > 1.1 + 1e-9).length]; }, v);
    assert.deepStrictEqual(r[0], [], v);
    assert.ok(r[1] > 0, v + ': round past 63° — for the fittings from behind');
  }
}, { alone: true });

check('сборка: ракурс сегмента считается, когда сегмент начинается, — от того, где камера', () => {
  const side = (t) => { const p = runPage(PAGES.app, { parentWin: { appView: 'hall' } }); p.tick();
    p.document.querySelector('[data-panel="hall"]').querySelector('#h-layout').click(); p.tick(100);
    p.run((t) => { goal.theta = t; }, t); p.run(() => VIEWS.hall.assembly.seek(.5)); p.tick(1);
    return p.run(() => VIEWS.hall.assembly.shots()[0].theta); };
  const [a, b] = [side(.8), side(-.8)];
  assert.ok(a > 0 && b < 0, 'from the right: right, from the left: left ' + [a, b]);
});
