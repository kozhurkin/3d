/* ---------- the boards where the timeline has them ----------
   where each carcass of timeline tl is put together (mm), by the layout's heaps (common.js: layoutPlan — its heap and its row's strip):
   in the middle of its heap, its front at its row's strip's (behind the heap), its lowest on the floor — lying (cL: where its cS lies) and
   standing (cA); h: how high it goes over what lies between it and its place (the rows before) → Map(u → {cL, cA, h}) */
function geo(tl,heaps){
  const G=new Map();
  heaps.forEach(hp=>{const x=tl.units.get(hp.u);if(!x)return;
    const cx=(hp.x0+hp.x1)/2-(x.box[0]+x.box[1])/2,cz=hp.zs[1]-x.box[3];
    const h=ASM.lift+Math.max(0,...heaps.filter(o=>o.row<hp.row&&tl.units.has(o.u)).map(o=>tl.units.get(o.u).hy));
    G.set(hp.u,{cL:[cx,-x.low,cz],cA:[cx,-Math.min(...x.cs.map(p=>p[1])),cz],h});});
  return G;
}
/* carcass x (its geo G) at t: its turn Q (3×3: standing → as it is), where its cS is (c, mm). Lying (R) until it stands up: tipped over x
   (its up from the wall up), then turned about y, its middle from where it lies to where it stands, no corner under the floor; onto
   its place: up and over (G.h) to IN in front of it for ASM.fly, then in */
function frame(x,G,t){
  const e=x.up<0?0:Math.max(0,Math.min(1,t-x.up));let Q=x.R,c=G.cL.slice();
  if(e>0){const ry=[x.R[0][1],x.R[1][1],x.R[2][1]],a=ry[2]<-.5?Math.PI/2:ry[1]<-.5?Math.PI:0,P=mm3(rotX(a),x.R),f=Math.atan2(-P[2][0],P[0][0]);
    const e1=smooth(Math.min(1,e/.6)),e2=smooth(Math.max(0,(e-.4)/.6));Q=mm3(rotY(-f*e2),mm3(rotX(a*e1),x.R));
    c=G.cL.map((v,j)=>v+(G.cA[j]-v)*smooth(e));c[1]=Math.max(c[1],-Math.min(...x.cs.map(p=>mv3(Q,p)[1])));}
  if(e>=1)Q=I3;
  if(x.put>=0&&t>x.put){const s=Math.min(1,t-x.put),p=pre(x.cS,x.go);
    if(s<ASM.fly){const f=smooth(s/ASM.fly);c=c.map((v,j)=>v+(p[j]-v)*f);c[1]+=G.h*Math.sin(Math.PI*f);}
    else{const f=smooth((s-ASM.fly)/(1-ASM.fly));c=p.map((v,j)=>v+(x.cS[j]-v)*f);}}
  return {Q,c};
}
/* the boards of layout group g off their heaps where timeline tl (its geo G) has them at t (those in them: as the layout's flight has
   them); k: toward where they stand in the cabinet, as the layout goes away (0: as the timeline has them) */
const _q1=new THREE.Quaternion(),_m4=new THREE.Matrix4(),add=(a,b)=>a.map((v,j)=>v+b[j]);
function pose(g,k,tl,G,t){
  const fs=new Map();
  // each carcass's frame at t, its turn as a quaternion (the places' — as they stand)
  const fr=u=>{if(!fs.has(u)){const x=tl.units.get(u),F=frame(x,G.get(u),t),Q=F.Q,col=j=>new THREE.Vector3(Q[0][j],Q[1][j],Q[2][j]);
    F.cS=x.cS;F.q=new THREE.Quaternion().setFromRotationMatrix(_m4.makeBasis(col(0),col(1),col(2)));fs.set(u,F);}return fs.get(u);};
  g.children.forEach(o=>{const L=o.userData.lay,a=L&&tl.at.get(o.userData.part);if(!a||t<=a.i)return;
    // where it is with its place off (mm) — in its carcass as it is, or on its place — in m
    const from=[L.from.x/MM,L.from.y/MM,L.from.z/MM],F=a.u?fr(a.u):null,qa=F?F.q:_q1;
    const at=off=>{const p=add(from,off),r=F?add(F.c,mv3(F.Q,p.map((v,j)=>v-F.cS[j]))):p;return new THREE.Vector3(r[0]*MM,r[1]*MM,r[2]*MM);};
    const e1=Math.min(1,t-a.i),fl=a.go?ASM.fly:1,p0=a.go?pre(a.off,a.go):a.off;
    if(e1<fl){const s=smooth(e1/fl);o.position.copy(L.to).lerp(at(p0),s);o.position.y+=Math.sin(Math.PI*s)*.3;o.quaternion.copy(L.q).slerp(qa,s);}
    else{
      let off=a.off;
      if(e1<1)o.position.copy(at(p0)).lerp(at(off),smooth((e1-fl)/(1-fl)));
      else{a.moves.forEach(m=>{const s=Math.min(1,t-m.i);if(s>0)off=m.from.map((v,j)=>v+(m.to[j]-v)*smooth(s));});o.position.copy(at(off));}
      o.quaternion.copy(qa);
    }
    if(k>0){o.position.lerp(L.from,smooth(k));o.quaternion.slerp(_q1,smooth(k));}
  });
}
