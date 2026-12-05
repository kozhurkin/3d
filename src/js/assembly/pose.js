/* ---------- the boards where the timeline has them ----------
   geo(tl, plan): by the layout's plan (common.js: layoutPlan — its boards, its heaps and their rows' strips), once for each timeline tl →
   {units: where each carcass is put together (mm): in the middle of its heap, its front at its row's strip's (behind the heap), its
   lowest on the floor — lying (cL: where its cS lies) and standing (cA); bump: its arc's to its place (lifts) — Map(u → {cL, cA,
   bump}); bump: each board's arc's (lifts) — Map(part → [x, y, z] mm)} */
function geo(tl,plan){
  const units=new Map();
  plan.heaps.forEach(hp=>{const x=tl.units.get(hp.u);if(!x)return;
    const cx=(hp.x0+hp.x1)/2-(x.box[0]+x.box[1])/2,cz=hp.zs[1]-x.box[3];
    units.set(hp.u,{cL:[cx,-x.low,cz],cA:[cx,-Math.min(...x.cs.map(p=>p[1])),cz],bump:[0,0,0]});});
  return {units,bump:lifts(tl,units,plan.boards)};
}
/* carcass x (G: its geo's units') at t: its turn Q (3×3: standing → as it is), where its cS is (c, mm). Lying (R) until it stands up: tipped over x
   (its up from the wall up), then turned about y, its middle from where it lies to where it stands, no corner under the floor; onto
   its place: in an arc bumped by G.bump (arc) to IN in front of it for ASM.fly, then in */
function frame(x,G,t){
  const e=x.up<0?0:Math.max(0,Math.min(1,t-x.up));let Q=x.R,c=G.cL.slice();
  if(e>0){const ry=[x.R[0][1],x.R[1][1],x.R[2][1]],a=ry[2]<-.5?Math.PI/2:ry[1]<-.5?Math.PI:0,P=mm3(rotX(a),x.R),f=Math.atan2(-P[2][0],P[0][0]);
    const e1=smooth(Math.min(1,e/.6)),e2=smooth(Math.max(0,(e-.4)/.6));Q=mm3(rotY(-f*e2),mm3(rotX(a*e1),x.R));
    c=G.cL.map((v,j)=>v+(G.cA[j]-v)*smooth(e));c[1]=Math.max(c[1],-Math.min(...x.cs.map(p=>mv3(Q,p)[1])));}
  if(e>=1)Q=I3;
  if(x.put>=0&&t>x.put){const s=Math.min(1,t-x.put),p=pre(x.cS,x.go);
    if(s<ASM.fly)c=arc(c,p,G.bump,smooth(s/ASM.fly));
    else{const f=smooth((s-ASM.fly)/(1-ASM.fly));c=p.map((v,j)=>v+(x.cS[j]-v)*f);}}
  return {Q,c};
}
const _q1=new THREE.Quaternion(),_m4=new THREE.Matrix4(),add=(a,b)=>a.map((v,j)=>v+b[j]),mm=v=>[v.x/MM,v.y/MM,v.z/MM];
// each carcass's frame at t (u → its frame, once; its turn as a quaternion too; none: on the places — null); units: geo's
function frames(tl,units,t){
  const fs=new Map();
  return u=>{if(!u)return null;if(!fs.has(u)){const x=tl.units.get(u),F=frame(x,units.get(u),t),Q=F.Q,col=j=>new THREE.Vector3(Q[0][j],Q[1][j],Q[2][j]);
    F.cS=x.cS;F.q=new THREE.Quaternion().setFromRotationMatrix(_m4.makeBasis(col(0),col(1),col(2)));fs.set(u,F);}return fs.get(u);};
}
// where a board is (mm) off its place by off (from: its place's middle, mm): in its carcass as frame F has it, or on its place (none)
const spot=(from,F,off)=>{const p=add(from,off);return F?add(F.c,mv3(F.Q,p.map((v,j)=>v-F.cS[j]))):p;};
// its off at t: its sub-assemblies moved as far as t has them
const offAt=(a,t)=>{let off=a.off;a.moves.forEach(m=>{const s=Math.min(1,t-m.i);if(s>0)off=m.from.map((v,j)=>v+(m.to[j]-v)*smooth(s));});return off;};
// a part's middle and half sizes (mm), along x, y, z standing; half sizes turned by M (3×3, rows) — along the scene's
const mid=q=>[(q.x0+q.x1)/2,(q.y0+q.y1)/2,(q.z0+q.z1)/2],half=q=>[(q.x1-q.x0)/2,(q.y1-q.y0)/2,(q.z1-q.z0)/2];
const turned=(M,h)=>M.map(r=>r.reduce((s,v,j)=>s+Math.abs(v)*h[j],0));
/* the bump of each board's arc from its heap to IN out from its place, each carcass's to IN in front of its place (its middle, its cS,
   mm), by what is there at its segment's start — the boards on before as they are then, the others in their heaps (boards: the plan's —
   flat, B across, t up, L away, turned ax), not its own (hump) → Map(part → [x, y, z] mm); each carcass's: its units' bump */
function lifts(tl,units,boards){
  const bs=boards.filter(b=>tl.at.has(b.p)),at=b=>tl.at.get(b.p),Y=new Map(),by=new Map(),V=a=>new THREE.Vector3(...a);
  bs.forEach(b=>by.set(at(b).i,[...by.get(at(b).i)||[],b]));
  // what is there at segment i's start (fr: the carcasses' frames then; not the boards not)
  const there=(fr,i,not)=>bs.filter(b=>!not(b)).map(b=>{const a=at(b);
    if(a.i<i){const F=fr(a.u);return {c:spot(mid(b.p),F,offAt(a,i)),e:turned(F?F.Q:I3,half(b.p))};}
    return {c:[b.x,b.t/2,b.z],e:[b.B/2,b.t/2,b.L/2]};});
  by.forEach((fly,i)=>{const fr=frames(tl,units,i),os=there(fr,i,b=>fly.includes(b));
    fly.forEach(b=>{const a=at(b),F=fr(a.u),e=spot(mid(b.p),F,a.go?pre(a.off,a.go):a.off),q0=new THREE.Quaternion().setFromRotationMatrix(_m4.makeBasis(...b.ax.map(V)));
      Y.set(b.p,hump([b.x,b.t/2,b.z],e,half(b.p),f=>axes(q0.clone().slerp(F?F.q:_q1,f)),os));});});
  units.forEach((G,u)=>{const x=tl.units.get(u);if(x.put<0)return;
    const fr=frames(tl,units,x.put),os=there(fr,x.put,b=>at(b).u===u),lo=j=>Math.min(...x.cs.map(p=>p[j])),hi=j=>Math.max(...x.cs.map(p=>p[j]));
    const m=[0,1,2].map(j=>(lo(j)+hi(j))/2);   // (its middle off its cS: standing)
    G.bump=hump(add(fr(u).c,m),add(pre(x.cS,x.go),m),[0,1,2].map(j=>(hi(j)-lo(j))/2),()=>I3,os);});
  return Y;
}
// quaternion q's axes (where x, y, z go)
const axes=({x,y,z,w})=>[[1-2*(y*y+z*z),2*(x*y+z*w),2*(x*z-y*w)],[2*(x*y-z*w),1-2*(x*x+z*z),2*(y*z+x*w)],[2*(x*z+y*w),2*(y*z-x*w),1-2*(x*x+y*y)]];
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
/* the bump of an arc from s to e (arc) for a box h (half sizes along its axes A(f) at f of the way, f: over's) to go ASM.clear clear of
   the boxes os ({c, e}: middle, half sizes along x, y, z), ASM.hump at least: up, or — when that is less — up and aside, across the way
   (ASM.aside: degrees off up) → [x, y, z] mm */
function hump(s,e,h,A,os){
  const R=Math.hypot(...h),dx=e[0]-s[0],dz=e[2]-s[2],l=Math.hypot(dx,dz);
  /* at ASM.at points of it: how far along w (a unit) it is in each box (m: one farther than that across from where it is — none): along
     each separating axis an interval, their common one (1 mm into each other — touching) → [sin(πf), from, to] */
  const into=(w,m)=>{const r=[];
    for(let k=1;k<ASM.at;k++){const f=k/ASM.at,c=arc(s,e,[0,0,0],f),a=A(over(f)),n=Math.sin(Math.PI*f);
      const Ls=[...I3,...a,...I3.flatMap(u=>a.map(v=>cross(u,v)))].filter(L=>Math.hypot(...L)>1e-6).map(L=>L.map(v=>v/Math.hypot(...L)));
      os.forEach(o=>{if(Math.hypot(c[0]-o.c[0],c[2]-o.c[2])>R+Math.hypot(o.e[0],o.e[2])+m)return;
        const d=c.map((v,j)=>v-o.c[j]);let lo=-Infinity,hi=Infinity;
        for(const u of Ls){const x=dot(d,u),y=dot(w,u),q=dot(o.e,u.map(Math.abs))+h.reduce((t,v,j)=>t+v*Math.abs(dot(a[j],u)),0)-1;
          if(Math.abs(y)<1e-9){if(Math.abs(x)>=q){lo=hi;break;}continue;}
          const p0=(-q-x)/y,p1=(q-x)/y;lo=Math.max(lo,Math.min(p0,p1));hi=Math.min(hi,Math.max(p0,p1));if(lo>=hi)break;}
        if(lo<hi)r.push([n,lo,hi]);});}
    return r;};
  // how far along: the least, ASM.hump at least, at which it is ASM.clear clear of each box at each point
  const far=r=>{const no=r.map(([n,lo,hi])=>[(lo-ASM.clear)/n,(hi+ASM.clear)/n]);let H=ASM.hump,b;
    while((b=no.find(([p,q])=>p<H&&H<q)))H=b[1];return H;};
  let w=[0,1,0],H=far(into(w,0));
  if(H>ASM.hump&&l)ASM.aside.forEach(g=>{const r=g*Math.PI/180,v=[Math.sin(r)*dz/l,Math.cos(r),-Math.sin(r)*dx/l],G=far(into(v,H));
    if(G<H-1){H=G;w=v;}});
  return w.map(v=>Math.round(v*H));
}
/* an arc from s to e (mm) bumped by b (mm), at f (0…1) of the way: b·sin(πf) (and up or down to e by smooth(f)), over — and turning —
   from 0.15 to 0.85 of it (over): straight off s, straight onto e */
const over=f=>smooth(Math.min(1,Math.max(0,(f-.15)/.7)));
const arc=(s,e,b,f)=>s.map((v,j)=>v+(e[j]-v)*(j===1?smooth(f):over(f))+b[j]*Math.sin(Math.PI*f));
/* the boards of layout group g off their heaps where timeline tl (its geo W) has them at t (those in them: as the layout's flight has
   them); k: toward where they stand in the cabinet, as the layout goes away (0: as the timeline has them). A board's flight: up from its
   heap in an arc bumped by W.bump (arc), turning, to IN out from its place, for ASM.fly of its segment; then in */
function pose(g,k,tl,W,t){
  const fr=frames(tl,W.units,t),v=p=>new THREE.Vector3(p[0]*MM,p[1]*MM,p[2]*MM);
  g.children.forEach(o=>{const L=o.userData.lay,q=o.userData.part,a=L&&tl.at.get(q);if(!a||t<=a.i)return;
    const F=fr(a.u),qa=F?F.q:_q1,e1=Math.min(1,t-a.i),fl=a.go?ASM.fly:1,p0=a.go?pre(a.off,a.go):a.off;
    if(e1<fl){const f=smooth(e1/fl);o.position.copy(v(arc(mm(L.to),spot(mid(q),F,p0),W.bump.get(q),f)));o.quaternion.copy(L.q).slerp(qa,over(f));}
    else{o.position.copy(v(spot(mid(q),F,e1<1?p0.map((x,j)=>x+(a.off[j]-x)*smooth((e1-fl)/(1-fl))):offAt(a,t))));o.quaternion.copy(qa);}
    if(k>0){o.position.lerp(L.from,smooth(k));o.quaternion.slerp(_q1,smooth(k));}
  });
}
