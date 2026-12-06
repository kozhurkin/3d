/* ---------- where the camera looks on each segment of the timeline, once for each timeline (api.js: with its geo) ----------
   What moves on it, where it is when the segment starts and ends (mm, the layout's): a board from its heap (its bench) to IN out
   from its place and in, the top of its arc too, with its carcass about it; onto its bench; a sub-assembly coming in as one; the boards
   fittings go into («Крепёж»: tl.fsegs); a carcass standing up, onto the first («Состыковать»), onto its place (the top of its arc). And
   from where it wants the camera (a look: SHOT): a board sliding in — from the side of the way it slides; fittings — from the side they
   come from (into one on its bench: from above); a carcass tipping over x — from the side; onto its place — from the front, as over the
   layout; the rest — as the step before (none: as over the layout).
   One for each step (its segments: the same one) — so the camera does not go from one side to the other each segment; each step from
   where the step before is seen, as little off it as its look lets (in turn, from the start: as over the layout).
   → [{kind: what moves on its step — 'board', 'bench', 'move', 'fit', 'rise', 'join', 'put', pts: [[x, y, z]] (mm), theta, phi}], each
   segment's */
// the corners of a box: its middle c, half sizes e (mm)
const box8=(c,e)=>[...Array(8)].map((_,i)=>c.map((v,j)=>v+(i>>j&1?e[j]:-e[j])));
// the top of an arc from box s to box e ({c, e}) h high (pose.js: arc): halfway along, h over the higher end (no higher than that)
const apex=(s,e,h)=>{const c=s.c.map((v,j)=>(v+e.c[j])/2);c[1]=Math.max(s.c[1],e.c[1])+h;return box8(c,s.e.map((v,j)=>Math.max(v,e.e[j])));};
// a unit vector along axis ax ('x', 'y', 'z') its way s (±1)
const unit=(ax,s)=>{const v=[0,0,0];v['xyz'.indexOf(ax)]=s;return v;};
// v's longest axis (0, 1, 2)
const most=v=>[0,1,2].reduce((k,j)=>Math.abs(v[j])>Math.abs(v[k])?j:k,0);
// the look (SHOT) of a board sliding along d (the scene's, standing as it is); of fittings coming from v
const slideLook=d=>SHOT.slide['xyz'[most(d)]];
const faceLook=v=>{const k=most(v),F=SHOT.face;
  if(k===0)return {...F.x,t:v[0]>0?F.x.t:[-F.x.t[1],-F.x.t[0]]};
  return k===1?(v[1]>0?F.up:F.down):(v[2]>0?F.front:F.back);};
const clamp=(v,[a,b])=>Math.max(a,Math.min(b,v));
function shots(tl,W,plan){
  const S=[...Array(tl.n)].map(()=>({kind:null,pts:[],look:null})),frs=new Map(),fr=t=>frs.get(t)||frs.set(t,frames(tl,W.units,t)).get(t);
  const pb=new Map(plan.boards.map(b=>[b.p,b])),cx=(plan.box[0]+plan.box[1])/2;
  // segment i: what moves on it (its points), from where (a look — the first one's; none: from the front)
  const put=(i,kind,pts,look)=>{const s=S[Math.min(tl.n-1,Math.max(0,Math.floor(i+1e-9)))];if(!s.kind)s.kind=kind;s.pts.push(...pts);if(!s.look&&look)s.look=look;};
  // board q in its heap, on its bench (laid as in its heap), at t (whole segments: where it is then) — {c, e: half sizes, the scene's}
  const heap=q=>{const b=pb.get(q);return {c:[b.x,b.t/2,b.z],e:[b.B/2,b.t/2,b.L/2]};};
  const where=(q,t)=>{const a=tl.at.get(q),B=W.bench.get(q);if(t<=(B?B.i:a.i))return heap(q);if(B&&t<=a.i)return {c:B.c,e:heap(q).e};
    const F=fr(t)(a.u);return {c:spot(mid(q),F,offAt(a,t)),e:turned(F?F.Q:I3,half(q))};};
  // carcass u's corners at t
  const unitAt=(u,t)=>{const x=tl.units.get(u),F=fr(t)(u);return x.cs.map(p=>add(F.c,mv3(F.Q,p)));};
  tl.at.forEach((a,q)=>{
    const B=W.bench.get(q);
    if(B){const s=heap(q),e={c:B.c,e:s.e};put(B.i,'bench',[...box8(s.c,s.e),...box8(e.c,e.e),...apex(s,e,B.h)]);}
    // (its arc: to IN out from its place)
    const s=where(q,a.i),e=where(q,a.i+1),F=fr(a.i)(a.u),o={c:a.go?spot(mid(q),fr(a.i+1)(a.u),pre(a.off,a.go)):e.c,e:e.e};
    const pts=[...box8(s.c,s.e),...box8(o.c,o.e),...box8(e.c,e.e),...apex(s,o,W.lift.get(q)||0),...a.u?unitAt(a.u,a.i):[]];
    const look=a.go&&slideLook(mv3(F?F.Q:I3,unit(a.go[0],a.go[1])));
    put(a.i,'board',pts,look);if(a.i%1>1e-9)put(a.i+1,'board',pts,look);   // (a caravan's: on into the next one)
    a.moves.forEach(m=>{const f=fr(m.i)(a.u),g=fr(m.i+1)(a.u),p0=spot(mid(q),f,m.from),p1=spot(mid(q),g,m.to),e=turned(f?f.Q:I3,half(q));
      put(m.i,'move',[...box8(p0,e),...box8(p1,e)],slideLook(p1.map((v,j)=>v-p0[j])));});
  });
  tl.fsegs.forEach(G=>{const qs=G.ps?G.ps.map(([f,q])=>q||f.part):G.fs.map(f=>f.part);
    const pts=qs.flatMap(q=>{const w=where(q,G.j);return box8(w.c,w.e);}),a=tl.at.get(qs[0]),F=a&&fr(G.j)(a.u);
    put(G.j,'fit',pts,G.bench?faceLook([0,1,0]):G.ax?faceLook(mv3(F?F.Q:I3,unit(G.ax,G.v))):null);});
  tl.units.forEach((x,u)=>{
    if(x.up>=0)put(x.up,'rise',[0,.5,1].flatMap(e=>unitAt(u,x.up+e)),x.rise.some(m=>m.ax==='x')?SHOT.rise:null);
    // (an arc h high: its corners halfway, as high again over that)
    const flight=(v,i,h)=>[...unitAt(v,i),...unitAt(v,i+1),...unitAt(v,i+.5).map(p=>[p[0],p[1]+h,p[2]])],G=W.units.get(u);
    if(x.join)put(x.join.i,'join',[...flight(u,x.join.i,G.hj||0),...unitAt(x.join.to,x.join.i),...unitAt(x.join.to,x.join.i+1)],SHOT.put);
    if(x.put>=0)put(x.put,'put',(x.group||[u]).flatMap(v=>flight(v,x.put,G.h)),SHOT.put);
  });
  /* one for each step (tl.lead: its segments — its pins, its board, its screws): all their points; its look — its first not of the
     fittings' (all of them: the first's) — from the step before's angles (prev) as little off them as it lets */
  const steps=new Map();S.forEach((s,i)=>{const l=tl.lead[i];(steps.get(l)||steps.set(l,[]).get(l)).push(s);});
  let prev=[0,SHOT.phi];
  const shot=ss=>{const m0=ss.find(s=>s.kind!=='fit')||ss[0],pts=ss.flatMap(s=>s.pts),L=m0.look||{},[t0,f0]=prev;
    const m=pts.length?pts.reduce((s,p)=>s+p[0],0)/pts.length:cx,w=Math.abs(t0)>SHOT.keep?Math.sign(t0):m<cx?-1:1;
    const tr=!L.t?[-SHOT.th,SHOT.th]:L.side&&w<0?[-L.t[1],-L.t[0]]:L.t,theta=clamp(clamp(t0,tr),[-SHOT.th,SHOT.th]);
    const phi=clamp(clamp(f0,L.f||SHOT.ph),SHOT.ph);prev=[theta,phi];
    return {kind:m0.kind,pts:pts.map(p=>p.map(Math.round)),theta,phi};};
  const by=new Map([...steps].map(([l,ss])=>[l,shot(ss)]));
  return S.map((_,i)=>by.get(tl.lead[i]));
}
