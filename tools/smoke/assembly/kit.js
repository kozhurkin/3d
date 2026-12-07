// общее у проверок сборки: проходы деталей сквозь друг друга, раскладки санузла, прихожая в «Раскладке» (не проверки)
const { runPage, PAGES, Quat } = require('../harness');

/* boards passing through each other all the way of the hall's assembly (one mezzanine box or two): every 0.05 s each laid-out board as
   a box turned (its middle, turn, half sizes standing, mm); a pair deeper in each other than 2 mm along every separating axis (each
   one's own three, their crosses) → Map('a × b' → {t0, t1, step: where it starts, deep: mm at most}) */
function clashes(v, prep) {
  const p = runPage(PAGES.app, { parentWin: { appView: v } }); p.tick();
  if (prep) prep(p);
  p.document.querySelector(`[data-panel="${v}"]`).querySelector(`#${v[0]}-layout`).click(); p.tick(200);
  const n = p.run((v) => VIEWS[v].assembly.state().n, v), out = new Map(), TOL = 2;
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const deep = (a, b) => {   // (how deep along the axis they go least into each other)
    const d = b.c.map((v, j) => v - a.c[j]), r = (o, L) => o.h.reduce((s, h, j) => s + h * Math.abs(dot(o.A[j], L)), 0);
    const axes = [...a.A, ...b.A, ...a.A.flatMap((u) => b.A.map((v) => cross(u, v)))].map((L) => [L, Math.hypot(...L)]).filter(([, l]) => l > 1e-6);
    let m = Infinity; for (const [L, l] of axes) { const u = L.map((v) => v / l); m = Math.min(m, r(a, u) + r(b, u) - Math.abs(dot(d, u))); if (m < TOL) break; }
    return m;
  };
  for (let i = 0; i <= n * 20; i++) {
    const t = i / 20; p.run((v, t) => VIEWS[v].assembly.seek(t), v, t); p.tick(1);
    const [step, bs] = p.run((v) => [VIEWS[v].assembly.state().step, tt.boards(v).map((o) => { const q = o.userData.part, Q = o.quaternion;
      return { n: q.name, c: ['x', 'y', 'z'].map((k) => o.position[k] / MM), q: [Q.x, Q.y, Q.z, Q.w], h: [q.x1 - q.x0, q.y1 - q.y0, q.z1 - q.z0].map((v) => v / 2) }; })], v);
    /* each one's box along the room's axes (lo, hi): two whose boxes overlap less than TOL along one of them go into each other less — deep,
       over the axes that are its least, is no more than along any way */
    bs.forEach((b) => { const Q = new Quat(...b.q); b.A = [[1, 0, 0], [0, 1, 0], [0, 0, 1]].map((v) => Q.rot(v));
      const e = [0, 1, 2].map((j) => b.A.reduce((s, u, k) => s + Math.abs(u[j]) * b.h[k], 0)); b.lo = b.c.map((v, j) => v - e[j]); b.hi = b.c.map((v, j) => v + e[j]); });
    bs.forEach((a, j) => bs.slice(j + 1).forEach((b) => {
      if (Math.min(a.hi[0], b.hi[0]) - Math.max(a.lo[0], b.lo[0]) < TOL || Math.min(a.hi[1], b.hi[1]) - Math.max(a.lo[1], b.lo[1]) < TOL
        || Math.min(a.hi[2], b.hi[2]) - Math.max(a.lo[2], b.lo[2]) < TOL) return;
      const m = deep(a, b); if (m < TOL) return;
      const k = [a.n, b.n].sort().join(' × '), o = out.get(k) || { t0: t, step, deep: 0 }; o.t1 = t; o.deep = Math.max(o.deep, Math.round(m)); out.set(k, o);
    }));
  }
  return out;
}

// the bathroom: its cabinets' layouts (LayT: the tall cabinet with the cladding or a section, LayU: the upper cabinet over a niche or not)
const bathLay = (p, t, u) => { const bq = (s) => p.document.querySelector('[data-panel="bath"]').querySelector(s);
  bq(`[data-for="LayT"][data-lay="${t}"]`).click(); bq(`[data-for="LayU"][data-lay="${u}"]`).click(); p.tick(); };
const LAYS = [[1, 1], [2, 1], [3, 1], [1, 2], [2, 2], [3, 2]];

// the hall laid out («Раскладка»), its seek(t): t segments in, a frame on
function laidHall() {
  const p = runPage(PAGES.app, { parentWin: { appView: 'hall' } }); p.tick();
  p.document.querySelector('[data-panel="hall"]').querySelector('#h-layout').click(); p.tick(100);
  return { p, seek: (t) => { p.run((t) => VIEWS.hall.assembly.seek(t), t); p.tick(1); } };
}

module.exports = { clashes, bathLay, LAYS, laidHall };
