/* ---------- where the camera looks on each segment of the timeline (api.js: with its geo; each when it is first asked for) ----------
   What it shows (mm, the layout's) — what moves on it, where it is when the segment starts and ends: a board from its heap (its bench)
   to IN out from its place and in, the top of its arc too, with its carcass about it (all its way: from afar); onto its bench; a
   sub-assembly coming in as one; fittings going in («Крепёж»: tl.fsegs) — close: about the holes they go into (marksOf; SHOT.near each
   way at least, on its bench too); a carcass rolled onto its side, standing up, onto the first («Состыковать»), onto its place (the top
   of its arc); a caravan's segments — one shot. From where it wants the camera (a look: SHOT): a board sliding in — from the side of the
   way it slides; a carcass tipping over x — from the side; onto its place — from the front, as over the layout; the rest — anywhere. And
   what is seen from where (sights). Each from where the camera is when it starts: there still, if it is seen from there nearly as well
   as it can be (pick); never from past a wall (room: {walls, eye} — the room's walls and where the camera is aimed so: api.js; none:
   walls not looked at).
   → {shot(i, from) — segment i's (worked out when first asked for — from from: [theta, phi], where the camera is then): {kind: what
   moves on it — 'board', 'bench', 'move', 'fit', 'rise', 'join', 'put', pts: [[x, y, z]] (mm), theta, phi}, shots() — each segment's,
   sight: what it sees from where (sights), walled(i, [theta, phi]) — is the camera there past a wall} */
// the corners of a box: its middle c, half sizes e (mm)
const box8=(c,e)=>[...Array(8)].map((_,i)=>c.map((v,j)=>v+(i>>j&1?e[j]:-e[j])));
// the top of an arc from box s to box e ({c, e}) h high (pose.js: arc): halfway along, h over the higher end (no higher than that)
const apex=(s,e,h)=>{const c=s.c.map((v,j)=>(v+e.c[j])/2);c[1]=Math.max(s.c[1],e.c[1])+h;return box8(c,s.e.map((v,j)=>Math.max(v,e.e[j])));};
// a unit vector along axis ax ('x', 'y', 'z') its way s (±1)
const unit=(ax,s)=>{const v=[0,0,0];v['xyz'.indexOf(ax)]=s;return v;};
// v's longest axis (0, 1, 2)
const most=v=>[0,1,2].reduce((k,j)=>Math.abs(v[j])>Math.abs(v[k])?j:k,0);
// the look (SHOT) of a board sliding along d (the scene's, standing as it is)
const slideLook=d=>SHOT.slide['xyz'[most(d)]];
const clamp=(v,[a,b])=>Math.max(a,Math.min(b,v));
// points ps's box, SHOT.near each way from its middle at least: its corners
const close=ps=>{const lo=[0,1,2].map(j=>Math.min(...ps.map(p=>p[j]))),hi=[0,1,2].map(j=>Math.max(...ps.map(p=>p[j])));
  return box8(lo.map((v,j)=>(v+hi[j])/2),lo.map((v,j)=>Math.max(SHOT.near,(hi[j]-v)/2)));};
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
// does the segment from C to P go through box b (lo, hi: its corners)
const through=(C,P,b)=>{let t0=0,t1=1;const {lo:L0,hi:H0}=b;
  for(let j=0;j<3;j++)if(Math.max(C[j],P[j])<L0[j]||Math.min(C[j],P[j])>H0[j])return false;   // (not even its box's way)
  for(let j=0;j<3;j++){const d=P[j]-C[j],lo=L0[j],hi=H0[j];
    if(Math.abs(d)<1e-9){if(C[j]<lo||C[j]>hi)return false;continue;}
    let a=(lo-C[j])/d,c=(hi-C[j])/d;if(a>c)[a,c]=[c,a];t0=Math.max(t0,a);t1=Math.min(t1,c);if(t0>t1)return false;}
  return t0<1-1e-9;};
function shots(tl,W,plan,room){
  const S=[...Array(tl.n)].map(()=>({kind:null,pts:[],look:null})),L=layoutAt(tl,W,plan),{fr,heap,where,unitAt}=L,cx=(plan.box[0]+plan.box[1])/2;
  const marks=marksOf(tl,W,L);
  // segment i: what moves on it (its points), from where (a look — the first one's; none: from the front)
  const put=(i,kind,pts,look)=>{const s=S[Math.min(tl.n-1,Math.max(0,Math.floor(i+1e-9)))];if(!s.kind)s.kind=kind;s.pts.push(...pts);if(!s.look&&look)s.look=look;};
  tl.at.forEach((a,q)=>{
    const B=W.bench.get(q);
    if(B){const s=heap(q),e={c:B.c,e:s.e};put(B.i,'bench',[...box8(s.c,s.e),...box8(e.c,e.e),...apex(s,e,B.h)]);}
    // (its arc: to IN out from its place; a door's way: carried open over where it lay, to IN out from its place open, there — pose.js: hung)
    const s=where(q,a.i),e=where(q,a.i+1),F=fr(a.i)(a.u),o={c:a.go?spot(mid(q),fr(a.i+1)(a.u),pre(a.off,a.go)):e.c,e:e.e},D=a.hang&&doorWay(q,a);
    const way=D?[...[s.c,D.p].flatMap(c=>box8([c[0],D.y,c[2]],D.e)),...box8(D.p,D.e),...box8(D.O.c,D.e)]:[...box8(o.c,o.e),...apex(s,o,W.lift.get(q)||0)];
    const pts=[...box8(s.c,s.e),...box8(e.c,e.e),...way,...a.u?unitAt(a.u,a.i):[]];
    const look=a.go&&slideLook(mv3(F?F.Q:I3,unit(a.go[0],a.go[1])));
    put(a.i,'board',pts,look);if(a.i%1>1e-9)put(a.i+1,'board',pts,look);   // (a caravan's: on into the next one)
    a.moves.forEach(m=>{const f=fr(m.i)(a.u),g=fr(m.i+1)(a.u),p0=spot(mid(q),f,m.from),p1=spot(mid(q),g,m.to),e=turned(f?f.Q:I3,half(q));
      put(m.i,'move',[...box8(p0,e),...box8(p1,e)],slideLook(p1.map((v,j)=>v-p0[j])));});
  });
  // (no marks: the boards they go into)
  tl.fsegs.forEach(G=>{const qs=G.ps?G.ps.map(([f,q])=>q||f.part):G.fs.map(f=>f.part),ms=(marks.get(G.j)||[]).filter(m=>m.v).flatMap(m=>m.pts);
    put(G.j,'fit',ms.length?close(ms):qs.flatMap(q=>{const w=where(q,G.j);return box8(w.c,w.e);}));});
  tl.units.forEach((x,u)=>{
    // (on its side first: its roll, then its tipping up)
    [x.up,x.up2].filter(i=>i>=0).forEach(i=>put(i,'rise',[0,.5,1].flatMap(e=>unitAt(u,i+e)),
      x.rise.some(m=>m.ax==='x'&&(x.up2<0||i===x.up2))?SHOT.rise:null));
    // (an arc h high: its corners halfway, as high again over that)
    const flight=(v,i,h)=>[...unitAt(v,i),...unitAt(v,i+1),...unitAt(v,i+.5).map(p=>[p[0],p[1]+h,p[2]])],G=W.units.get(u);
    if(x.join)put(x.join.i,'join',[...flight(u,x.join.i,G.hj||0),...unitAt(x.join.to,x.join.i),...unitAt(x.join.to,x.join.i+1)],SHOT.put);
    if(x.put>=0)put(x.put,'put',(x.group||[u]).flatMap(v=>flight(v,x.put,G.h)),SHOT.put);
  });
  /* a caravan's segments (tl.ties: a board flies across their starts) — one shot: the first one's, all they show (and should be seen),
     the camera still till the last board is in (hd: each one's first) */
  const hd=S.map((_,i)=>i);S.forEach((s,i)=>{if(!tl.ties.has(i))return;const h=hd[i]=hd[i-1];S[h].pts.push(...s.pts);
    if(marks.has(i))(marks.get(h)||marks.set(h,[]).get(h)).push(...marks.get(i));marks.delete(i);});
  S.forEach(s=>{s.pts=s.pts.map(p=>p.map(Math.round));});
  const sight=sights(tl,L,marks,i=>S[hd[i]].pts);
  // the camera aimed on segment i's points from c past a wall from what it looks at (room: eye, walls; none: never; cached)
  const pasts=new Map(),walled=(i,c)=>{if(!room)return false;const k=i+'|'+c[0].toFixed(3)+'|'+c[1].toFixed(3);
    if(!pasts.has(k)){const [P,C]=room.eye(S[hd[i]].pts,c[0],c[1]);pasts.set(k,room.walls.some(b=>through(P,C,b)));}return pasts.get(k);};
  // the grid (SHOT.grid apart; round: th each way too), then about the best of it: halfway to its neighbours each way
  const [gt,gf]=SHOT.grid,ts=[-SHOT.th,SHOT.th],grid=[];for(let t=-SHOT.far;t<=SHOT.far+1e-9;t+=gt)ts.push(t);
  ts.forEach(t=>{for(let f=SHOT.ph[0];f<=SHOT.ph[1]+1e-9;f+=gf)grid.push([t,f]);});
  const fine=c=>[-1,0,1].flatMap(a=>[-1,0,1].map(b=>[clamp(c[0]+a*gt/2,[-SHOT.far,SHOT.far]),clamp(c[1]+b*gf/2,SHOT.ph)]));
  const top=(cs,f)=>{let a=null,s=-Infinity;cs.forEach(c=>{const v=f(c);if(v>s+1e-9){s=v;a=c;}});return a;};
  const shares=new Map(),share=(i,c)=>{const k=i+'|'+c[0].toFixed(3)+'|'+c[1].toFixed(3);
    if(!shares.has(k)){const x=sight(i,c[0],c[1]);shares.set(k,x.seen/x.n);}return shares.get(k);};
  const best=i=>{const f=c=>share(i,c),c=top(grid,f);return f(top(fine(c),f));};
  const off=(a,b)=>Math.hypot((a[0]-b[0])*SHOT.cost.round,a[1]-b[1]);
  /* from where (pick): where the camera is (prev) — kept if what the segment should be seen (sights) is seen from there nearly as well
     as it can be (SHOT.split less at most) and its look lets it; else the angles of SHOT.grid and prev as little off them as the look
     lets — the one that shows most of it, less what turning off prev costs, going off the look, round past SHOT.th (each a radian:
     SHOT.cost); round past it only where more is seen than from anywhere within it. Never past a wall (walled): then the next best */
  let prev=[0,SHOT.phi];
  const pick=i=>{
    const L=S[i].look||{},pts=S[i].pts,m=pts.length?pts.reduce((s,p)=>s+p[0],0)/pts.length:cx;
    const [t0]=prev,w=Math.abs(t0)>SHOT.keep?Math.sign(t0):m<cx?-1:1,tr=!L.t?[-SHOT.th,SHOT.th]:L.side&&w<0?[-L.t[1],-L.t[0]]:L.t;
    const near=c=>[clamp(c[0],tr),clamp(c[1],L.f||SHOT.ph)],c0=near(prev);if(!sight(i,0,1).n)return c0;
    if(c0[0]===prev[0]&&c0[1]===prev[1]&&share(i,prev)>=best(i)-SHOT.split&&!walled(i,prev))return prev;
    const K=SHOT.cost,seen=c=>share(i,c),far=c=>Math.abs(c[0])>SHOT.th+1e-9;
    const score=c=>seen(c)-K.turn*off(c,prev)-K.look*off(c,near(c))-K.far*Math.max(0,Math.abs(c[0])-SHOT.th);
    const cs=[c0,...grid],in0=top(cs.filter(c=>!far(c)),seen),inner=Math.max(...[in0,...fine(in0)].filter(c=>!far(c)).map(seen));
    const free=(cs,f)=>{let r=cs;for(;;){const c=top(r,f);if(!c||!walled(i,c))return c;r=r.filter(x=>x!==c);}};   // (top, not past a wall)
    const ok=c=>!far(c)||seen(c)>inner+1e-9,c=free(cs.filter(ok),score)||c0;
    return free([c,...fine(c)].filter(ok),score)||c;};
  // segment i's shot, from c ([theta, phi]: where the camera is) — once, when it is first asked for (a caravan's: its first one's)
  const out=[],at=(i,c)=>{const h=hd[i];if(!out[h]){prev=c;const [theta,phi]=pick(h);out[h]={kind:S[h].kind,pts:S[h].pts,theta,phi};}out[i]=out[h];};
  // (theta within −π…π)
  const round=c=>[Math.atan2(Math.sin(c[0]),Math.cos(c[0])),c[1]];
  return {sight,walled,
    shot(i,from){if(!out[i])at(i,round(from));return out[i];},
    // each segment's: the ones not asked for yet — each from where the one before has it (the first: as over the layout)
    shots(){S.forEach((_,i)=>{if(!out[i])at(i,i?[out[i-1].theta,out[i-1].phi]:[0,SHOT.phi]);});return out;}};
}
/* ---------- what the camera should see on each segment (its marks; L: layoutAt) ----------
   The fittings going in — each hole's mouth they go into, SIGHT.out mm out of it the way they come from (seen into it only: sights;
   through the board itself — from its other side — not seen); a board coming (onto its bench) — its middle and four points about it, SIGHT.in of the way to its
   corners across (x, z), where it ends (not hidden by itself); a carcass standing up, going onto its place — nothing (all of it there).
   → Map(segment → [{t: when they are looked at, not: the board not hiding them (none: null), pts, v: the way the fittings come from
   (none: a board's)}]) */
function marksOf(tl,W,L){
  const by=new Map(),mark=(i,t,not,pts,v)=>{const k=Math.floor(i+1e-9);(by.get(k)||by.set(k,[]).get(k)).push({t,not,pts,v});};
  tl.at.forEach((a,q)=>{const B=W.bench.get(q),box=w=>[w.c,...[[1,1],[1,-1],[-1,1],[-1,-1]].map(([x,z])=>add(w.c,[x*w.e[0]*SIGHT.in,0,z*w.e[2]*SIGHT.in]))];
    if(B)mark(B.i,B.i+1,q,box(L.where(q,B.i+1)));mark(a.i,a.i+1,q,box(L.where(q,a.i+1)));});
  /* fitting f going into board q at segment G's start: its holes in q along G's axis (one with none: what it drives in there as them — a
     glide's nail, footDriven), each at where it comes in — the farthest mouth its way of its holes there (q's; the other board's too once
     that is in where it goes with q: a screw through it into q) */
  const there=(q,t)=>tl.at.get(q).i+1<=t;
  tl.fsegs.forEach(G=>{(G.ps||G.fs.map(f=>[f,null])).forEach(([f,q0])=>{
    const q=q0||f.part,o=q===f.part?f.into:f.part,mine=q===f.part?(f.holes.length?f.holes:footDriven(f.id,f.at)):f.mates,ax=G.ax||(mine[0]&&mine[0].ax);if(!ax)return;
    const j='xyz'.indexOf(ax),hs=mine.filter(h=>h.ax===ax),s=G.ax?G.v:-hs[0].s,v=unit(ax,s),w=L.dirAt(q,G.j,v);
    const os=o&&!G.bench&&tl.at.has(o)&&there(o,G.j)&&tl.at.get(o).u===tl.at.get(q).u?(q===f.part?f.mates:f.holes).filter(h=>h.ax===ax):[];
    const e=Math.max(...[...hs,...os].flatMap(h=>[h.at[j],h.at[j]+h.s*h.depth].map(x=>s*x)))*s;
    hs.forEach(h=>mark(G.j,G.j,null,[L.pointAt(q,G.j,h.at.map((x,k)=>k===j?e+s*SIGHT.out:x))],w));});});
  return by;
}
/* ---------- what of a segment the camera sees from where (shots; each segment's: once, when first asked) ----------
   Its marks (by: marksOf); what may hide them: every board where it is then (L: layoutAt — its box, SIGHT.slim mm smaller each way).
   The camera on the segment's points (ptsOf(i): what it shows then) from theta, phi (as over the layout: aim, common.js) — as far from
   their middle as takes them all in.
   → sight(i, theta, phi) → {n: the marks, seen: how many of them seen, from: the way the fittings come from (the scene's; their mean,
   a unit vector; none: null)} */
function sights(tl,L,by,ptsOf){
  // what hides them at t: every board's box (cached)
  const boxes=new Map(),hide=t=>boxes.get(t)||boxes.set(t,[...tl.at.keys()].map(q=>{const w=L.where(q,t);
    return {q,lo:w.c.map((v,j)=>v-w.e[j]+SIGHT.slim),hi:w.c.map((v,j)=>v+w.e[j]-SIGHT.slim)};})).get(t);
  // segment i: its marks with what may hide each, the middle of what the camera shows then and how far it is from it (once)
  const segs=new Map(),seg=i=>{if(segs.has(i))return segs.get(i);
    const ms=(by.get(i)||[]).map(m=>({...m,bs:hide(m.t).filter(b=>b.q!==m.not)})),pts=ptsOf(i);
    const lo=[0,1,2].map(j=>Math.min(...pts.map(p=>p[j]))),hi=[0,1,2].map(j=>Math.max(...pts.map(p=>p[j]))),c=lo.map((v,j)=>(v+hi[j])/2);
    const D=Math.hypot(...hi.map((v,j)=>(v-lo[j])/2))/Math.sin(camera.fov*Math.PI/360),vs=ms.filter(m=>m.v).map(m=>m.v);
    const s=vs.length&&vs.reduce((a,v)=>add(a,v),[0,0,0]),l=s&&Math.hypot(...s);
    const x={ms,c,D,n:ms.reduce((k,m)=>k+m.pts.length,0),from:l>1e-9?s.map(v=>v/l):null};segs.set(i,x);return x;};
  return (i,theta,phi)=>{
    const {ms,c,D,n,from}=seg(i),C=add(c,[Math.sin(phi)*Math.sin(theta),Math.cos(phi),Math.sin(phi)*Math.cos(theta)].map(v=>v*D));
    // (a hole's mouth: seen into — the camera no more off its axis than SIGHT.face lets)
    let seen=0;ms.forEach(m=>m.pts.forEach(P=>{const d=C.map((v,j)=>v-P[j]),l=Math.hypot(...d);
      if((!m.v||(d[0]*m.v[0]+d[1]*m.v[1]+d[2]*m.v[2])/l>=SIGHT.face)&&!m.bs.some(b=>through(C,P,b)))seen++;}));
    return {n,seen,from};
  };
}
