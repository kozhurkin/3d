/* ---------- the boards where the timeline has them ----------
   geo(tl, plan): by the layout's plan (common.js: layoutPlan — its boards, its heaps and their rows' strips), once for each timeline tl →
   {units: where each carcass is put together (mm): in the middle of its heap, its front at its row's strip's (behind the heap), its
   lowest on the floor — lying (cL: where its cS lies) and standing (cA); h: how high its cS flies to its place (lifts) — Map(u → {cL,
   cA, h}); lift: how high each board flies (lifts) — Map(part → mm)} */
function geo(tl,plan){
  const units=new Map();
  plan.heaps.forEach(hp=>{const x=tl.units.get(hp.u);if(!x)return;
    const cx=(hp.x0+hp.x1)/2-(x.box[0]+x.box[1])/2,cz=hp.zs[1]-x.box[3];
    units.set(hp.u,{cL:[cx,-x.low,cz],cA:[cx,-Math.min(...x.cs.map(p=>p[1])),cz],h:0});});
  return {units,lift:lifts(tl,units,plan.boards)};
}
/* carcass x (G: its geo's units') at t: its turn Q (3×3: standing → as it is), where its cS is (c, mm). Lying (R) until it stands up: tipped over x
   (its up from the wall up), then turned about y, its middle from where it lies to where it stands, no corner under the floor; onto
   its place: up, over and down (G.h, flight) to IN in front of it for ASM.fly, then in */
function frame(x,G,t){
  const e=x.up<0?0:Math.max(0,Math.min(1,t-x.up));let Q=x.R,c=G.cL.slice();
  if(e>0){const ry=[x.R[0][1],x.R[1][1],x.R[2][1]],a=ry[2]<-.5?Math.PI/2:ry[1]<-.5?Math.PI:0,P=mm3(rotX(a),x.R),f=Math.atan2(-P[2][0],P[0][0]);
    const e1=smooth(Math.min(1,e/.6)),e2=smooth(Math.max(0,(e-.4)/.6));Q=mm3(rotY(-f*e2),mm3(rotX(a*e1),x.R));
    c=G.cL.map((v,j)=>v+(G.cA[j]-v)*smooth(e));c[1]=Math.max(c[1],-Math.min(...x.cs.map(p=>mv3(Q,p)[1])));}
  if(e>=1)Q=I3;
  if(x.put>=0&&t>x.put){const s=Math.min(1,t-x.put),p=pre(x.cS,x.go);
    if(s<ASM.fly)c=flight(c,p,G.h,s/ASM.fly).p;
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
/* how high each board flies from its heap to where it slides in, each carcass to IN in front of its place (its middle, its cS, mm): over
   all that is there at its segment's start under the way (the rectangle on the floor from where it starts to there, wider by its half
   diagonal both ways — a board turns on the way —, a carcass by its own half sizes) — the boards on before as they are then, the others
   in their heaps (boards: the plan's — flat, B across, t up, L away), not its own — by as much as it goes down from its middle, ASM.clear
   and ASM.round (its flight's corners go that much lower) → Map(part → mm); each carcass's: its units' h */
function lifts(tl,units,boards){
  const bs=boards.filter(b=>tl.at.has(b.p)),at=b=>tl.at.get(b.p),Y=new Map(),by=new Map();
  bs.forEach(b=>by.set(at(b).i,[...by.get(at(b).i)||[],b]));
  // what is there at segment i's start (fr: the carcasses' frames then; not the boards not) and how high it is under the way from s to e
  // (r wider: [x, z])
  const there=(fr,i,not)=>bs.filter(b=>!not(b)).map(b=>{const a=at(b);
    if(a.i<i){const F=fr(a.u);return {c:spot(mid(b.p),F,offAt(a,i)),e:turned(F?F.Q:I3,half(b.p))};}
    return {c:[b.x,b.t/2,b.z],e:[b.B/2,b.t/2,b.L/2]};});
  const top=(os,s,e,r)=>Math.max(0,...os.filter(o=>[0,2].every((j,k)=>o.c[j]+o.e[j]>Math.min(s[j],e[j])-r[k]&&o.c[j]-o.e[j]<Math.max(s[j],e[j])+r[k]))
    .map(o=>o.c[1]+o.e[1]));
  const over=ASM.clear+ASM.round;
  by.forEach((fly,i)=>{const fr=frames(tl,units,i),os=there(fr,i,b=>fly.includes(b));
    fly.forEach(b=>{const a=at(b),s=[b.x,b.t/2,b.z],e=spot(mid(b.p),fr(a.u),a.go?pre(a.off,a.go):a.off),R=Math.hypot(...half(b.p));
      Y.set(b.p,Math.max(s[1],e[1],R+over+top(os,s,e,[R,R])));});});
  units.forEach((G,u)=>{const x=tl.units.get(u);if(x.put<0)return;
    const fr=frames(tl,units,x.put),os=there(fr,x.put,b=>at(b).u===u),s=fr(u).c,e=pre(x.cS,x.go),w=j=>Math.max(...x.cs.map(p=>Math.abs(p[j])));
    G.h=Math.max(s[1],e[1],w(1)+over+top(os,s,e,[w(0),w(2)]));});
  return Y;
}
/* a flight from s up to y, over to e's, down to e (mm), at u (0…1), as one curve: its corners turned ASM.round mm round (no lower than
   y less that), sped up at its start and slowed down at its end only → {p: where, w: how far over (0…1: its turn with it)} */
function flight(s,e,y,u){
  const d1=y-s[1],d3=y-e[1],dx=e[0]-s[0],dz=e[2]-s[2],d2=Math.hypot(dx,dz),r1=Math.min(ASM.round,d1,d2/2),r3=Math.min(ASM.round,d3,d2/2);
  const arc=(r,f)=>[Math.PI/2*r,l=>f(r?l/r:0)];
  // its pieces, [length, l → [how far over, how high]]: up, a quarter round, over, a quarter round, down
  const P=[[d1-r1,l=>[0,s[1]+l]],arc(r1,a=>[r1*(1-Math.cos(a)),y-r1+r1*Math.sin(a)]),[d2-r1-r3,l=>[r1+l,y]],
    arc(r3,a=>[d2-r3+r3*Math.sin(a),y-r3+r3*Math.cos(a)]),[d3-r3,l=>[d2,y-r3-l]]];
  let l=smooth(u)*P.reduce((t,q)=>t+q[0],0),k=0;while(k<4&&l>P[k][0]){l-=P[k][0];k++;}
  const [x,h]=P[k][1](Math.min(l,P[k][0]));
  return {p:[s[0]+(d2?dx/d2*x:0),h,s[2]+(d2?dz/d2*x:0)],w:smooth(d2?x/d2:u)};
}
/* the boards of layout group g off their heaps where timeline tl (its geo W) has them at t (those in them: as the layout's flight has
   them); k: toward where they stand in the cabinet, as the layout goes away (0: as the timeline has them). A board's flight: up from its
   heap, over (turning) and down to IN out from its place (W.lift, flight), for ASM.fly of its segment; then in */
function pose(g,k,tl,W,t){
  const fr=frames(tl,W.units,t),v=p=>new THREE.Vector3(p[0]*MM,p[1]*MM,p[2]*MM);
  g.children.forEach(o=>{const L=o.userData.lay,q=o.userData.part,a=L&&tl.at.get(q);if(!a||t<=a.i)return;
    const F=fr(a.u),qa=F?F.q:_q1,e1=Math.min(1,t-a.i),fl=a.go?ASM.fly:1,p0=a.go?pre(a.off,a.go):a.off;
    if(e1<fl){const f=flight(mm(L.to),spot(mid(q),F,p0),W.lift.get(q),e1/fl);o.position.copy(v(f.p));o.quaternion.copy(L.q).slerp(qa,f.w);}
    else{o.position.copy(v(spot(mid(q),F,e1<1?p0.map((x,j)=>x+(a.off[j]-x)*smooth((e1-fl)/(1-fl))):offAt(a,t))));o.quaternion.copy(qa);}
    if(k>0){o.position.lerp(L.from,smooth(k));o.quaternion.slerp(_q1,smooth(k));}
  });
}
