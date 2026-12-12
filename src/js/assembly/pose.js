/* ---------- the boards where the timeline has them ----------
   geo(tl, plan): by the layout's plan (common.js: layoutPlan — its boards, its heaps and their rows' strips), once for each timeline tl →
   {units: where each carcass is put together (mm): in the middle of its heap, its front at its row's strip's (behind the heap), its
   lowest on the floor — lying (cL: where its cS lies) and standing (cA); h: how high its arc to its place goes (lift.js: lifts) —
   Map(u → {cL, cA, h}; cS: whole mm across); bench: where a board that takes fittings of its own lies for them (timeline.js: at's bench) —
   by its carcass, ASM.bench off its right as it is then (lying, or stood up there; in its strip: its heap as wide for it — api.js: foot),
   on the places its own spot in its heap; laid flat as in its heap, turned over (about z) when they would come from below —
   Map(part → {i: its segment, c: its middle (mm), q: its turn, h: its arc's height}); lift: how high each
   board's arc goes (lifts) — Map(part → mm)} */
// the boards of carcass u that go onto its bench (timeline tl): the widest and the longest of them laid (layDims) — {B, L} (none: null)
function benchOf(tl,u){const ds=[...tl.at].filter(([,a])=>a.u===u&&a.bench).map(([q])=>layDims(q));
  return ds.length?{B:Math.max(...ds.map(d=>d.B)),L:Math.max(...ds.map(d=>d.L))}:null;}
function geo(tl,plan){
  const units=new Map(),bench=new Map();
  plan.heaps.forEach(hp=>{const x=tl.units.get(hp.u);if(!x)return;const bw=benchOf(tl,hp.u),w=bw?bw.B+ASM.bench:0;
    const cx=Math.round((hp.x0+hp.x1-w)/2-(x.box[0]+x.box[1])/2),cz=hp.zs[1]-x.box[3];
    units.set(hp.u,{cL:[cx,-x.low,cz],cA:[cx,-Math.min(...x.cs.map(p=>p[1])),cz],h:0});});
  plan.boards.forEach(b=>{const a=tl.at.get(b.p),hp=a&&a.u&&plan.heaps.find(h=>h.u===a.u);if(!a||!a.bench||a.u&&!hp)return;
    const up=[0,1,2].reduce((s,k)=>s+a.bench.from[k]*b.ax[k][1],0),ax=up<-.5?b.ax.map(v=>[-v[0],-v[1],v[2]]):b.ax;
    let c=[b.x,b.t/2,b.z];
    if(hp){const x=tl.units.get(a.u),r=Math.max(...(a.lie?x.cl.map(p=>mv3(x.R,p)[0]):x.cs.map(p=>mv3(rotY(x.yaw),p)[0])));
      c=[units.get(a.u).cL[0]+Math.ceil(r)+ASM.bench+Math.ceil(b.B/2),b.t/2,(hp.zs[0]+hp.zs[1])/2];}
    bench.set(b.p,{i:a.bench.i,c,h:0,q:new THREE.Quaternion().setFromRotationMatrix(_m4.makeBasis(...ax.map(v=>new THREE.Vector3(...v))))});});
  return {units,bench,lift:lifts(tl,units,plan.boards,bench)};
}
/* carcass x (G: its geo's units') at t: its turn Q (3×3: standing → as it is), where its cS is (c, mm). Lying (R) until it stands up:
   its rise's moves (timeline.js: riseQ), then it stands x.yaw; its middle from where it lies to where it stands, its lowest corner (of
   the boards on lying: x.cl) on the floor; onto its place: in an arc G.h high (arc), turned back as a board turns (over), to IN in front
   of it for ASM.fly, then in */
// carcass x's turn (3×3) on its way to its place at g (0…1: over's share of it) — how it stood up (yaw) turned back
const putQ=(x,g)=>rotY(x.yaw*(1-g));
function frame(x,G,t){
  const e=riseE(x,t);let Q=x.R,c=G.cL.slice();
  if(e>0){Q=riseQ(x,e);c=G.cL.map((v,j)=>v+(G.cA[j]-v)*smooth(e));c[1]=-Math.min(...x.cl.map(p=>mv3(Q,p)[1]));}
  if(e>=1)Q=rotY(x.yaw);
  if(x.put>=0&&t>x.put){const s=Math.min(1,t-x.put),p=pre(x.cS,x.go);
    if(s<ASM.fly){const f=smooth(s/ASM.fly);c=arc(c,p,G.h,f);Q=putQ(x,over(f));}
    else{const f=smooth((s-ASM.fly)/(1-ASM.fly));c=p.map((v,j)=>v+(x.cS[j]-v)*f);Q=I3;}}
  return {Q,c};
}
/* carcass x put up with x0 (the first, its join's to): where its middle is on x0 as frame F0 has that — as where they stand; its turn on
   its way there at g (0…1: over's share of it) — as it stood up, turned to as x0 stands */
const joinAt=(x,x0,F0)=>add(F0.c,mv3(F0.Q,x.cS.map((v,j)=>v-x0.cS[j]))),joinQ=(x,x0,g)=>rotY(x.yaw+(x0.yaw-x.yaw)*g);
/* carcass x put up with others (x0 — G0 its geo's) at t: as frame has it till its join; onto the first where it stands, in an arc G.hj
   high (joinQ); then with it, turned as it is */
function follow(x,G,t,x0,G0){
  const F=frame(x,G,t),e=Math.min(1,t-x.join.i);if(e<=0)return F;
  const F0=frame(x0,G0,t),at=joinAt(x,x0,F0);if(e>=1)return {Q:F0.Q,c:at};
  const f=smooth(e);return {Q:joinQ(x,x0,over(f)),c:arc(F.c,at,G.hj,f)};
}
const _q1=new THREE.Quaternion(),_m4=new THREE.Matrix4(),add=(a,b)=>a.map((v,j)=>v+b[j]),mm=v=>[v.x/MM,v.y/MM,v.z/MM];
// each carcass's frame at t (u → its frame, once; its turn as a quaternion too; none: on the places — null); units: geo's
function frames(tl,units,t){
  const fs=new Map();
  return u=>{if(!u)return null;if(!fs.has(u)){const x=tl.units.get(u),j=x.join&&x.join.to;
    const F=j?follow(x,units.get(u),t,tl.units.get(j),units.get(j)):frame(x,units.get(u),t);
    F.cS=x.cS;F.q=quatOf(F.Q);fs.set(u,F);}return fs.get(u);};
}
// a turn (3×3, rows) as a quaternion
const quatOf=M=>{const col=j=>new THREE.Vector3(M[0][j],M[1][j],M[2][j]);return new THREE.Quaternion().setFromRotationMatrix(_m4.makeBasis(col(0),col(1),col(2)));};
// where a board is (mm) off its place by off (from: its place's middle, mm): in its carcass as frame F has it, or on its place (none)
const spot=(from,F,off)=>{const p=add(from,off);return F?add(F.c,mv3(F.Q,p.map((v,j)=>v-F.cS[j]))):p;};
// its off at t: its sub-assemblies moved as far as t has them
const offAt=(a,t)=>{let off=a.off;a.moves.forEach(m=>{const s=Math.min(1,t-m.i);if(s>0)off=m.from.map((v,j)=>v+(m.to[j]-v)*smooth(s));});return off;};
// a part's middle and half sizes (mm), along x, y, z standing; half sizes turned by M (3×3, rows) — along the scene's
const mid=q=>[(q.x0+q.x1)/2,(q.y0+q.y1)/2,(q.z0+q.z1)/2],half=q=>[(q.x1-q.x0)/2,(q.y1-q.y0)/2,(q.z1-q.z0)/2];
const turned=(M,h)=>M.map(r=>r.reduce((s,v,j)=>s+Math.abs(v)*h[j],0));
/* an arc from s to e (mm) y high, at f (0…1) of the way: up by y·sin(πf) (and up or down to e by smooth(f)), over — and turning — from
   0.15 to 0.85 of it (over): straight up off s, straight down onto e */
const span=(f,a,b)=>smooth(Math.min(1,Math.max(0,(f-a)/(b-a)))),over=f=>span(f,.15,.85);   // (span: smooth from a to b of f)
const arc=(s,e,y,f)=>s.map((v,j)=>j===1?v+(e[1]-v)*smooth(f)+y*Math.sin(Math.PI*f):v+(e[j]-v)*over(f));
/* a door onto the cabinet put up (timeline.js: at's hang) from s to e (mm; IN out from its place), carried with its middle c high (its
   bottom edge ASM.hang.lift over the floor), at f (0…1) of the way — one move, no stops: up to c (0…0.35), turning as it goes off (hangQ),
   across (0.15…0.85); up or down to e[1] as it comes on (0.6…1: the last of it straight, in front of its place) — no higher than e or c,
   never let down onto its place from above */
const hangQ=f=>span(f,.1,.35),hang=(s,e,c,f)=>s.map((v,j)=>j!==1?v+(e[j]-v)*span(f,.15,.85):v+(c-v)*span(f,0,.35)+(e[1]-c)*span(f,.6,1));
/* door q (its at a: on the places, off from its place) th open about its axis (furniture/model.js: doorAxis) → {M: its turn (3×3, rows),
   c: its middle (mm)} */
const ajar=(q,a,th)=>{const {a:A0,b:B0}=doorAxis(q),A=add(A0,a.off),d=B0.map((v,j)=>v-A0[j]),l=Math.hypot(...d),M=rotAx(d.map(v=>v/l),th);
  return {M,c:add(A,mv3(M,add(mid(q),a.off).map((v,j)=>v-A[j])))};};
/* its way: open as it opens in the room (DMAX) — {O: open on its place (ajar), p: IN out from there along its go, e: its half sizes open
   (along x, y, z), y: how high its middle is carried (its bottom edge ASM.hang.lift over the floor)} */
const doorWay=(q,a)=>{const O=ajar(q,a,DMAX),e=turned(O.M,half(q));return {O,p:a.go?pre(O.c,a.go):O.c,e,y:e[1]+ASM.hang.lift};};
/* door o (part q, at a) at e (0…1 of its segment) from s (mm: its heap or bench) turned q0 (v: mm → the scene's): carried open to IN out
   from its place (hang) for ASM.hang.fly of it, slid in onto its hinges' plates till ASM.hang.shut, then shut */
function hung(o,v,q,a,s,q0,e){
  const H=ASM.hang,W=doorWay(q,a);
  if(e<H.fly){const f=smooth(e/H.fly);o.position.copy(v(hang(s,W.p,W.y,f)));o.quaternion.copy(q0).slerp(quatOf(W.O.M),hangQ(f));return;}
  if(e<H.shut){const f=smooth((e-H.fly)/(H.shut-H.fly));o.position.copy(v(W.p.map((x,j)=>x+(W.O.c[j]-x)*f)));o.quaternion.copy(quatOf(W.O.M));return;}
  const S=ajar(q,a,DMAX*(1-smooth(Math.min(1,(e-H.shut)/(1-H.shut)))));o.position.copy(v(S.c));o.quaternion.copy(quatOf(S.M));
}
/* the boards of layout group g off their heaps where timeline tl (its geo W) has them at t (those in them: as the layout's flight has
   them); k: toward where they stand in the cabinet, as the layout goes away (0: as the timeline has them). A board's flight: up from its
   heap in an arc W.lift high (arc), turning, to IN out from its place, for ASM.fly of its segment; then in (a door: hung). One with a
   bench (W.bench): from its heap onto the bench first (its own segment, an arc its h high), from there later */
function pose(g,k,tl,W,t){
  const fr=frames(tl,W.units,t),v=p=>new THREE.Vector3(p[0]*MM,p[1]*MM,p[2]*MM);
  g.children.forEach(o=>{const L=o.userData.lay,q=o.userData.part,a=L&&tl.at.get(q),B=a&&W.bench.get(q);if(!a||t<=(B?B.i:a.i))return;
    if(B&&t<=a.i){const f=smooth(Math.min(1,t-B.i));o.position.copy(v(arc(mm(L.to),B.c,B.h,f)));o.quaternion.copy(L.q).slerp(B.q,over(f));return;}
    const F=fr(a.u),qa=F?F.q:_q1,e1=Math.min(1,t-a.i),fl=a.go?ASM.fly:1,p0=a.go?pre(a.off,a.go):a.off,s0=B?B.c:mm(L.to),q0=B?B.q:L.q;
    if(a.hang)hung(o,v,q,a,s0,q0,e1);
    else if(e1<fl){const f=smooth(e1/fl);o.position.copy(v(arc(s0,spot(mid(q),F,p0),W.lift.get(q),f)));o.quaternion.copy(q0).slerp(qa,over(f));}
    else{o.position.copy(v(spot(mid(q),F,e1<1?p0.map((x,j)=>x+(a.off[j]-x)*smooth((e1-fl)/(1-fl))):offAt(a,t))));o.quaternion.copy(qa);}
    if(k>0){o.position.lerp(L.from,smooth(k));o.quaternion.slerp(_q1,smooth(k));}
  });
}
