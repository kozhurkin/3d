/* ---------- the boards where the timeline has them ----------
   geo(tl, plan): by the layout's plan (common.js: layoutPlan — its boards, its heaps and their rows' strips), once for each timeline tl →
   {units: where each carcass is put together (mm): in the middle of its heap, its front at its row's strip's (behind the heap), its
   lowest on the floor — lying (cL: where its cS lies) and standing (cA); h: how high its arc to its place goes (lifts) — Map(u → {cL,
   cA, h}); lift: how high each board's arc goes (lifts) — Map(part → mm)} */
function geo(tl,plan){
  const units=new Map();
  plan.heaps.forEach(hp=>{const x=tl.units.get(hp.u);if(!x)return;
    const cx=(hp.x0+hp.x1)/2-(x.box[0]+x.box[1])/2,cz=hp.zs[1]-x.box[3];
    units.set(hp.u,{cL:[cx,-x.low,cz],cA:[cx,-Math.min(...x.cs.map(p=>p[1])),cz],h:0});});
  return {units,lift:lifts(tl,units,plan.boards)};
}
/* carcass x (G: its geo's units') at t: its turn Q (3×3: standing → as it is), where its cS is (c, mm). Lying (R) until it stands up: tipped over x
   (its up from the wall up), then turned about y; turned on the floor before (x.yaw: as it stands); its middle from where it lies to
   where it stands, no corner under the floor; onto its place: in an arc G.h high (arc), turned back as a board turns (over), to IN in
   front of it for ASM.fly, then in */
function frame(x,G,t){
  const e=x.up<0?0:Math.max(0,Math.min(1,t-x.up));let Q=x.R,c=G.cL.slice();
  if(e>0){const ry=[x.R[0][1],x.R[1][1],x.R[2][1]],a=ry[2]<-.5?Math.PI/2:ry[1]<-.5?Math.PI:0,P=mm3(rotX(a),x.R),f=Math.atan2(-P[2][0],P[0][0]);
    const e1=smooth(Math.min(1,e/.6)),e2=smooth(Math.max(0,(e-.4)/.6)),k=x.yaw?e2:e1;   // (k: tipped over — after it is turned on the floor)
    Q=mm3(rotY(x.yaw*e1-f*e2),mm3(rotX(a*k),x.R));c=G.cL.map((v,j)=>v+(G.cA[j]-v)*(x.yaw?e2:smooth(e)));c[1]=Math.max(c[1],-Math.min(...x.cl.map(p=>mv3(Q,p)[1])));}
  if(e>=1)Q=rotY(x.yaw);
  if(x.put>=0&&t>x.put){const s=Math.min(1,t-x.put),p=pre(x.cS,x.go);
    if(s<ASM.fly){const f=smooth(s/ASM.fly);c=arc(c,p,G.h,f);Q=rotY(x.yaw*(1-over(f)));}
    else{const f=smooth((s-ASM.fly)/(1-ASM.fly));c=p.map((v,j)=>v+(x.cS[j]-v)*f);Q=I3;}}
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
/* how high each board's arc goes from its heap to IN out from its place, each carcass's (its cS: the middle of its boards) to IN in front
   of its place, by what is there at its segment's start — the boards on before as they are then, the others in their heaps (boards: the
   plan's — flat, B across, t up, L away, turned ax), not its own (hump) → Map(part → mm); each carcass's: its units' h */
function lifts(tl,units,boards){
  const bs=boards.filter(b=>tl.at.has(b.p)),at=b=>tl.at.get(b.p),Y=new Map(),by=new Map(),V=a=>new THREE.Vector3(...a);
  const cols=M=>[0,1,2].map(j=>M.map(r=>r[j]));
  bs.forEach(b=>by.set(at(b).i,[...by.get(at(b).i)||[],b]));
  // what is there at segment i's start (fr: the carcasses' frames then; not the boards not)
  const there=(fr,i,not)=>bs.filter(b=>!not(b)).map(b=>{const a=at(b);
    if(a.i<i){const F=fr(a.u);return {c:spot(mid(b.p),F,offAt(a,i)),e:turned(F?F.Q:I3,half(b.p))};}
    return {c:[b.x,b.t/2,b.z],e:[b.B/2,b.t/2,b.L/2]};});
  by.forEach((fly,i)=>{const fr=frames(tl,units,i),os=there(fr,i,b=>fly.includes(b));
    fly.forEach(b=>{const a=at(b),F=fr(a.u),e=spot(mid(b.p),F,a.go?pre(a.off,a.go):a.off),q0=new THREE.Quaternion().setFromRotationMatrix(_m4.makeBasis(...b.ax.map(V)));
      Y.set(b.p,hump([b.x,b.t/2,b.z],e,half(b.p),f=>axes(q0.clone().slerp(F?F.q:_q1,f)),os));});});
  units.forEach((G,u)=>{const x=tl.units.get(u);if(x.put<0)return;
    const fr=frames(tl,units,x.put),os=there(fr,x.put,b=>at(b).u===u),h=[0,1,2].map(j=>Math.max(...x.cs.map(p=>p[j])));
    G.h=hump(fr(u).c,pre(x.cS,x.go),h,f=>cols(rotY(x.yaw*(1-f))),os);});
  return Y;
}
// quaternion q's axes (where x, y, z go)
const axes=({x,y,z,w})=>[[1-2*(y*y+z*z),2*(x*y+z*w),2*(x*z-y*w)],[2*(x*y-z*w),1-2*(x*x+z*z),2*(y*z+x*w)],[2*(x*z+y*w),2*(y*z-x*w),1-2*(x*x+y*y)]];
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
/* how high an arc from s to e (arc) goes for a box h (half sizes along its axes A(f), f: over's) to go ASM.clear over the boxes os ({c, e}:
   middle, half sizes along x, y, z) — ASM.hump at least. At ASM.at points of it: how far up it would be in each (along each separating
   axis an interval, their common one; 1 mm into each other — touching), [sin(πf), from, to]; the least height out of all of them */
function hump(s,e,h,A,os){
  const R=Math.hypot(...h),no=[];
  for(let k=1;k<ASM.at;k++){const f=k/ASM.at,c=arc(s,e,0,f),a=A(over(f)),n=Math.sin(Math.PI*f);
    const Ls=[...I3,...a,...I3.flatMap(u=>a.map(v=>cross(u,v)))].filter(L=>Math.hypot(...L)>1e-6).map(L=>L.map(v=>v/Math.hypot(...L)));
    os.forEach(o=>{if(Math.hypot(c[0]-o.c[0],c[2]-o.c[2])>R+Math.hypot(o.e[0],o.e[2]))return;
      const d=c.map((v,j)=>v-o.c[j]);let lo=-Infinity,hi=Infinity;
      for(const u of Ls){const x=dot(d,u),q=dot(o.e,u.map(Math.abs))+h.reduce((t,v,j)=>t+v*Math.abs(dot(a[j],u)),0)-1;
        if(Math.abs(u[1])<1e-9){if(Math.abs(x)>=q){lo=hi;break;}continue;}
        const p0=(-q-x)/u[1],p1=(q-x)/u[1];lo=Math.max(lo,Math.min(p0,p1));hi=Math.min(hi,Math.max(p0,p1));if(lo>=hi)break;}
      if(lo<hi)no.push([(lo-ASM.clear)/n,(hi+ASM.clear)/n]);});}
  let H=ASM.hump,b;while((b=no.find(([p,q])=>p<H&&H<q)))H=b[1];
  return Math.round(H);
}
/* an arc from s to e (mm) y high, at f (0…1) of the way: up by y·sin(πf) (and up or down to e by smooth(f)), over — and turning — from
   0.15 to 0.85 of it (over): straight up off s, straight down onto e */
const over=f=>smooth(Math.min(1,Math.max(0,(f-.15)/.7)));
const arc=(s,e,y,f)=>s.map((v,j)=>j===1?v+(e[1]-v)*smooth(f)+y*Math.sin(Math.PI*f):v+(e[j]-v)*over(f));
/* the boards of layout group g off their heaps where timeline tl (its geo W) has them at t (those in them: as the layout's flight has
   them); k: toward where they stand in the cabinet, as the layout goes away (0: as the timeline has them). A board's flight: up from its
   heap in an arc W.lift high (arc), turning, to IN out from its place, for ASM.fly of its segment; then in */
function pose(g,k,tl,W,t){
  const fr=frames(tl,W.units,t),v=p=>new THREE.Vector3(p[0]*MM,p[1]*MM,p[2]*MM);
  g.children.forEach(o=>{const L=o.userData.lay,q=o.userData.part,a=L&&tl.at.get(q);if(!a||t<=a.i)return;
    const F=fr(a.u),qa=F?F.q:_q1,e1=Math.min(1,t-a.i),fl=a.go?ASM.fly:1,p0=a.go?pre(a.off,a.go):a.off;
    if(e1<fl){const f=smooth(e1/fl);o.position.copy(v(arc(mm(L.to),spot(mid(q),F,p0),W.lift.get(q),f)));o.quaternion.copy(L.q).slerp(qa,over(f));}
    else{o.position.copy(v(spot(mid(q),F,e1<1?p0.map((x,j)=>x+(a.off[j]-x)*smooth((e1-fl)/(1-fl))):offAt(a,t))));o.quaternion.copy(qa);}
    if(k>0){o.position.lerp(L.from,smooth(k));o.quaternion.slerp(_q1,smooth(k));}
  });
}
