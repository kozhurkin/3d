/* ---------- where the camera looks on each segment of the timeline (api.js: with its geo; each step when it is first asked for) ----------
   What moves on it, where it is when the segment starts and ends (mm, the layout's): a board from its heap (its bench) to IN out
   from its place and in, the top of its arc too, with its carcass about it; onto its bench; a sub-assembly coming in as one; the boards
   fittings go into («Крепёж»: tl.fsegs); a carcass standing up, onto the first («Состыковать»), onto its place (the top of its arc). And
   from where it wants the camera (a look: SHOT): a board sliding in — from the side of the way it slides; fittings — from the side they
   come from (into one on its bench: from above); a carcass tipping over x — from the side; onto its place — from the front, as over the
   layout; the rest — anywhere. And what is seen from where (sights).
   One for each step (its segments: the same one, but for one seen much worse from there than it could be: pick) — so the camera does
   not go from one side to the other each segment; each from where the camera is when it starts.
   → {shot(i, from) — segment i's (its step's worked out when first asked for — from from: [theta, phi], where the camera is then):
   {kind: what moves on its step — 'board', 'bench', 'move', 'fit', 'rise', 'join', 'put', pts: [[x, y, z]] (mm), theta, phi}, shots()
   — each segment's, sight: what it sees from where (sights)} */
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
/* where the boards are at t (whole segments: where each rests then; timeline tl, its geo W, the layout's plan) → {fr: the carcasses'
   frames at t (pose.js: frames), heap(q) — board q in its heap, where(q, t) — in its heap, on its bench (laid as in its heap), in its
   carcass or on its place: {c, e: half sizes along the scene's x, y, z}; unitAt(u, t) — carcass u's corners; pointAt(q, t, p) — its
   point p (mm, standing, the cabinet's) in the scene, dirAt(q, t, v) — its way v} */
function layoutAt(tl,W,plan){
  const frs=new Map(),fr=t=>frs.get(t)||frs.set(t,frames(tl,W.units,t)).get(t),pb=new Map(plan.boards.map(b=>[b.p,b]));
  const heap=q=>{const b=pb.get(q);return {c:[b.x,b.t/2,b.z],e:[b.B/2,b.t/2,b.L/2]};};
  // (where it is: 0 — in its heap, 1 — on its bench, 2 — on its way or in; its turn: rows — where its x, y, z go)
  const state=(q,t)=>{const a=tl.at.get(q),B=W.bench.get(q);return t<=(B?B.i:a.i)?0:B&&t<=a.i?1:2;};
  const turn=(ax,v)=>[0,1,2].map(k=>ax[0][k]*v[0]+ax[1][k]*v[1]+ax[2][k]*v[2]);
  const where=(q,t)=>{const k=state(q,t),a=tl.at.get(q);if(k<2)return {c:k?W.bench.get(q).c:heap(q).c,e:heap(q).e};
    const F=fr(t)(a.u);return {c:spot(mid(q),F,offAt(a,t)),e:turned(F?F.Q:I3,half(q))};};
  const dirAt=(q,t,v)=>{const k=state(q,t),a=tl.at.get(q);if(k<2)return turn(k?axes(W.bench.get(q).q):pb.get(q).ax,v);
    const F=fr(t)(a.u);return F?mv3(F.Q,v):v;};
  const pointAt=(q,t,p)=>{const k=state(q,t),a=tl.at.get(q),d=p.map((v,j)=>v-mid(q)[j]);
    if(k<2)return add(k?W.bench.get(q).c:heap(q).c,dirAt(q,t,d));return spot(p,fr(t)(a.u),offAt(a,t));};
  const unitAt=(u,t)=>{const x=tl.units.get(u),F=fr(t)(u);return x.cs.map(p=>add(F.c,mv3(F.Q,p)));};
  return {fr,heap,where,unitAt,pointAt,dirAt};
}
function shots(tl,W,plan){
  const S=[...Array(tl.n)].map(()=>({kind:null,pts:[],look:null})),{fr,heap,where,unitAt}=layoutAt(tl,W,plan),cx=(plan.box[0]+plan.box[1])/2;
  // segment i: what moves on it (its points), from where (a look — the first one's; none: from the front)
  const put=(i,kind,pts,look)=>{const s=S[Math.min(tl.n-1,Math.max(0,Math.floor(i+1e-9)))];if(!s.kind)s.kind=kind;s.pts.push(...pts);if(!s.look&&look)s.look=look;};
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
     fittings' (all of them: the first's). From where (pick): the angles of SHOT.grid and where the camera is (prev) as little off them as
     the look lets — the one that shows most of what its segments should be seen (sights: each segment's share, their mean), less what
     turning off prev costs, going off the look, round past SHOT.th (each a radian: SHOT.cost). Then each of its segments in turn: one
     shown much worse than it could be (SHOT.split) — from where it shows it nearly as well as it can be (half of that less at most),
     best for what that costs (and the step's next ones, all of them as much as it), the next ones from there */
  const steps=new Map();S.forEach((s,i)=>{const l=tl.lead[i];(steps.get(l)||steps.set(l,[]).get(l)).push(i);});
  const ptsOf=new Map([...steps].map(([l,is])=>[l,is.flatMap(i=>S[i].pts).map(p=>p.map(Math.round))]));
  const sight=sights(tl,W,plan,i=>ptsOf.get(tl.lead[i]));
  // the grid (SHOT.grid apart; round: th each way too), then about the best of it: halfway to its neighbours each way
  const [gt,gf]=SHOT.grid,ts=[-SHOT.th,SHOT.th],grid=[];for(let t=-SHOT.far;t<=SHOT.far+1e-9;t+=gt)ts.push(t);
  ts.forEach(t=>{for(let f=SHOT.ph[0];f<=SHOT.ph[1]+1e-9;f+=gf)grid.push([t,f]);});
  const fine=c=>[-1,0,1].flatMap(a=>[-1,0,1].map(b=>[clamp(c[0]+a*gt/2,[-SHOT.far,SHOT.far]),clamp(c[1]+b*gf/2,SHOT.ph)]));
  const top=(cs,f)=>{let a=null,s=-Infinity;cs.forEach(c=>{const v=f(c);if(v>s+1e-9){s=v;a=c;}});return a;};
  const shares=new Map(),share=(i,c)=>{const k=i+'|'+c[0].toFixed(3)+'|'+c[1].toFixed(3);
    if(!shares.has(k)){const x=sight(i,c[0],c[1]);shares.set(k,x.seen/x.n);}return shares.get(k);};
  const best=i=>{const f=c=>share(i,c),c=top(grid,f);return f(top(fine(c),f));};
  const off=(a,b)=>Math.hypot((a[0]-b[0])*SHOT.cost.round,a[1]-b[1]);
  let prev=[0,SHOT.phi];
  const pick=(is,L,m,first)=>{
    const [t0,f0]=prev,w=Math.abs(t0)>SHOT.keep?Math.sign(t0):m<cx?-1:1,tr=!L.t?[-SHOT.th,SHOT.th]:L.side&&w<0?[-L.t[1],-L.t[0]]:L.t;
    const near=c=>[clamp(c[0],tr),clamp(c[1],L.f||SHOT.ph)],c0=near(prev),vs=is.filter(i=>sight(i,0,1).n);if(!vs.length)return c0;
    // (first: one of them as much as all the others)
    const wt=i=>first===undefined?1:i===first?Math.max(1,vs.length-1):1,ws=vs.reduce((s,i)=>s+wt(i),0),K=SHOT.cost;
    const seen=c=>vs.reduce((s,i)=>s+wt(i)*share(i,c),0)/ws,far=c=>Math.abs(c[0])>SHOT.th+1e-9;
    const score=c=>seen(c)-K.turn*off(c,prev)-K.look*off(c,near(c))-K.far*Math.max(0,Math.abs(c[0])-SHOT.th);
    /* (first: only where it is seen nearly as well as it can be; round past th — only where more is seen than from anywhere within it
       tried) */
    const cs=[c0,...grid],in0=top(cs.filter(c=>!far(c)),seen),inner=Math.max(...[in0,...fine(in0)].filter(c=>!far(c)).map(seen));
    const ok=c=>(first===undefined||share(first,c)>=best(first)-SHOT.split/2)&&(!far(c)||seen(c)>inner+1e-9),c=top(cs.filter(ok),score)||c0;
    return top([c,...fine(c)].filter(ok),score)||c;};
  // step l's segments' shots, from c ([theta, phi]: where the camera is) — once, when it is first asked for
  const out=[];
  const step=(l,c)=>{const is=steps.get(l),m0=is.find(i=>S[i].kind!=='fit')??is[0],pts=ptsOf.get(l),m=pts.length?pts.reduce((s,p)=>s+p[0],0)/pts.length:cx;
    prev=c;const [theta,phi]=prev=pick(is,S[m0].look||{},m);let sh={kind:S[m0].kind,pts,theta,phi};
    // (on from where it is: a segment that shows much less from there than it could — from where it shows it, the next ones on from there)
    is.forEach((i,j)=>{if(sight(i,0,1).n&&best(i)-share(i,prev)>=SHOT.split){const [t,f]=prev=pick(is.slice(j),{},m,i);sh={kind:S[i].kind,pts,theta:t,phi:f};}
      out[i]=sh;});};
  // (theta within −π…π)
  const round=c=>[Math.atan2(Math.sin(c[0]),Math.cos(c[0])),c[1]];
  return {sight,
    shot(i,from){if(!out[i])step(tl.lead[i],round(from));return out[i];},
    // each segment's: the ones not asked for yet — each step from where the one before has it (the first: as over the layout)
    shots(){let p=null;steps.forEach((is,l)=>{if(!out[l])step(l,p?[p.theta,p.phi]:[0,SHOT.phi]);p=out[is[is.length-1]];});return out;}};
}
/* ---------- what of a segment the camera sees from where (shots; each segment's marks and what hides them: once, when first asked) ----------
   What it should see on segment i (its marks): the fittings going in — each hole's mouth they go into, SIGHT.out mm out of it the way
   they come from (seen through the board itself — from its other side — not seen); a board coming (onto its bench) — its middle and
   four points about it, SIGHT.in of the way to its corners across (x, z), where it ends (not hidden by itself); a carcass standing up, going onto its place — nothing
   (all of it there). What may hide them: every board where it is then (its box, SIGHT.slim mm smaller each way). The camera on its
   step's points (ptsOf(i): what it shows then) from theta, phi (as over the layout: aim, common.js) — as far from their middle as
   takes them all in.
   → sight(i, theta, phi) → {n: the marks, seen: how many of them seen, from: the way the fittings come from (the scene's; their mean,
   a unit vector; none: null)} */
function sights(tl,W,plan,ptsOf){
  // segment i's marks: [{t: when they are looked at, not: the board not hiding them (none: null), pts, v: the way the fittings come from}]
  const L=layoutAt(tl,W,plan),by=new Map(),mark=(i,t,not,pts,v)=>{const k=Math.floor(i+1e-9);(by.get(k)||by.set(k,[]).get(k)).push({t,not,pts,v});};
  tl.at.forEach((a,q)=>{const B=W.bench.get(q),box=w=>[w.c,...[[1,1],[1,-1],[-1,1],[-1,-1]].map(([x,z])=>add(w.c,[x*w.e[0]*SIGHT.in,0,z*w.e[2]*SIGHT.in]))];
    if(B)mark(B.i,B.i+1,q,box(L.where(q,B.i+1)));mark(a.i,a.i+1,q,box(L.where(q,a.i+1)));});
  /* fitting f going into board q at segment G's start: its holes in q along G's axis, each at where it comes in — the farthest mouth
     its way of its holes there (q's; the other board's too once that is in where it goes with q: a screw through it into q) */
  const there=(q,t)=>tl.at.get(q).i+1<=t;
  tl.fsegs.forEach(G=>{(G.ps||G.fs.map(f=>[f,null])).forEach(([f,q0])=>{
    const q=q0||f.part,o=q===f.part?f.into:f.part,mine=q===f.part?f.holes:f.mates,ax=G.ax||(mine[0]&&mine[0].ax);if(!ax)return;
    const j='xyz'.indexOf(ax),hs=mine.filter(h=>h.ax===ax),s=G.ax?G.v:-hs[0].s,v=unit(ax,s),w=L.dirAt(q,G.j,v);
    const os=o&&!G.bench&&tl.at.has(o)&&there(o,G.j)&&tl.at.get(o).u===tl.at.get(q).u?(q===f.part?f.mates:f.holes).filter(h=>h.ax===ax):[];
    const e=Math.max(...[...hs,...os].flatMap(h=>[h.at[j],h.at[j]+h.s*h.depth].map(x=>s*x)))*s;
    hs.forEach(h=>mark(G.j,G.j,null,[L.pointAt(q,G.j,h.at.map((x,k)=>k===j?e+s*SIGHT.out:x))],w));});});
  // what hides them at t: every board's box (cached)
  const boxes=new Map(),hide=t=>boxes.get(t)||boxes.set(t,[...tl.at.keys()].map(q=>{const w=L.where(q,t);
    return {q,lo:w.c.map((v,j)=>v-w.e[j]+SIGHT.slim),hi:w.c.map((v,j)=>v+w.e[j]-SIGHT.slim)};})).get(t);
  // does the segment from C to P go through box b (lo, hi: its corners, SIGHT.slim in)
  const through=(C,P,b)=>{let t0=0,t1=1;const {lo:L0,hi:H0}=b;
    for(let j=0;j<3;j++)if(Math.max(C[j],P[j])<L0[j]||Math.min(C[j],P[j])>H0[j])return false;   // (not even its box's way)
    for(let j=0;j<3;j++){const d=P[j]-C[j],lo=L0[j],hi=H0[j];
      if(Math.abs(d)<1e-9){if(C[j]<lo||C[j]>hi)return false;continue;}
      let a=(lo-C[j])/d,c=(hi-C[j])/d;if(a>c)[a,c]=[c,a];t0=Math.max(t0,a);t1=Math.min(t1,c);if(t0>t1)return false;}
    return t0<1-1e-9;};
  // segment i: its marks with what may hide each, the middle of what the camera shows then and how far it is from it (once)
  const segs=new Map(),seg=i=>{if(segs.has(i))return segs.get(i);
    const ms=(by.get(i)||[]).map(m=>({...m,bs:hide(m.t).filter(b=>b.q!==m.not)})),pts=ptsOf(i);
    const lo=[0,1,2].map(j=>Math.min(...pts.map(p=>p[j]))),hi=[0,1,2].map(j=>Math.max(...pts.map(p=>p[j]))),c=lo.map((v,j)=>(v+hi[j])/2);
    const D=Math.hypot(...hi.map((v,j)=>(v-lo[j])/2))/Math.sin(camera.fov*Math.PI/360),vs=ms.filter(m=>m.v).map(m=>m.v);
    const s=vs.length&&vs.reduce((a,v)=>add(a,v),[0,0,0]),l=s&&Math.hypot(...s);
    const x={ms,c,D,n:ms.reduce((k,m)=>k+m.pts.length,0),from:l>1e-9?s.map(v=>v/l):null};segs.set(i,x);return x;};
  return (i,theta,phi)=>{
    const {ms,c,D,n,from}=seg(i),C=add(c,[Math.sin(phi)*Math.sin(theta),Math.cos(phi),Math.sin(phi)*Math.cos(theta)].map(v=>v*D));
    let seen=0;ms.forEach(m=>m.pts.forEach(P=>{if(!m.bs.some(b=>through(C,P,b)))seen++;}));
    return {n,seen,from};
  };
}
