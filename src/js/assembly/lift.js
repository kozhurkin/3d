/* ---------- how high the arcs go (pose.js: arc), once for each timeline (pose.js: geo) — over what is there on the way ---------- */
/* how high each board's arc goes from its heap to IN out from its place, each carcass's (its cS: the middle of its boards) to IN in front
   of its place, by what is there at its segment's start — the boards on before as they are then (one still sliding in — a caravan's: all
   its way from IN out), the others in their heaps (boards: the
   plan's — flat, B across, t up, L away, turned ax), not its own (hump) → Map(part → mm); each carcass's: its units' h; a board with a
   bench (geo: bench): from it, and onto it from its heap — its bench's h */
function lifts(tl,units,boards,bench){
  const bs=boards.filter(b=>tl.at.has(b.p)),at=b=>tl.at.get(b.p),Y=new Map(),by=new Map(),V=a=>new THREE.Vector3(...a);
  bs.forEach(b=>by.set(at(b).i,[...by.get(at(b).i)||[],b]));
  // what is there at segment i's start (fr: the carcasses' frames then; not the boards not)
  const there=(fr,i,not)=>bs.filter(b=>!not(b)).map(b=>{const a=at(b);
    if(a.i<i){const F=fr(a.u),e=turned(F?F.Q:I3,half(b.p)),c=spot(mid(b.p),F,offAt(a,i));if(!(a.go&&i<a.i+1))return {c,e};
      // (still sliding in — a caravan's: all its way from IN out)
      const p=spot(mid(b.p),F,pre(a.off,a.go)),lo=c.map((v,j)=>Math.min(v,p[j])-e[j]),hi=c.map((v,j)=>Math.max(v,p[j])+e[j]);
      return {c:lo.map((v,j)=>(v+hi[j])/2),e:lo.map((v,j)=>(hi[j]-v)/2)};}
    return {c:[b.x,b.t/2,b.z],e:[b.B/2,b.t/2,b.L/2]};});
  by.forEach((fly,i)=>{const fr=frames(tl,units,i),os=there(fr,i,b=>fly.includes(b));
    fly.forEach(b=>{const a=at(b),F=fr(a.u),e=spot(mid(b.p),F,a.go?pre(a.off,a.go):a.off),B=bench.get(b.p);
      const q0=B?B.q:new THREE.Quaternion().setFromRotationMatrix(_m4.makeBasis(...b.ax.map(V)));
      Y.set(b.p,hump(B?B.c:[b.x,b.t/2,b.z],e,half(b.p),f=>axes(q0.clone().slerp(F?F.q:_q1,f)),os));});});
  bench.forEach((B,p)=>{const b=bs.find(x=>x.p===p),q0=new THREE.Quaternion().setFromRotationMatrix(_m4.makeBasis(...b.ax.map(V)));
    B.h=hump([b.x,b.t/2,b.z],B.c,half(p),f=>axes(q0.clone().slerp(B.q,f)),there(frames(tl,units,B.i),B.i,x=>x===b));});
  /* a carcass's arc onto its place (put up with others: the first's — each of them in its own way, the highest; not over them); each
     other's onto the first first (its join), not over itself */
  const half3=x=>[0,1,2].map(j=>Math.max(...x.cs.map(p=>p[j])));
  units.forEach((G,u)=>{const x=tl.units.get(u);if(!x.join)return;const i=x.join.i,x0=tl.units.get(x.join.to),fr=frames(tl,units,i);
    G.hj=hump(fr(u).c,joinAt(x,x0,fr(x.join.to)),half3(x),g=>cols(joinQ(x,x0,g)),there(fr,i,b=>at(b).u===u));});
  units.forEach((G,u)=>{const x=tl.units.get(u);if(x.put<0)return;
    const us=x.group||[u],fr=frames(tl,units,x.put),os=there(fr,x.put,b=>us.includes(at(b).u));
    G.h=Math.max(...us.map(v=>{const y=tl.units.get(v);return hump(fr(v).c,pre(y.cS,x.go),half3(y),g=>cols(putQ(x,g)),os);}));});
  return Y;
}
/* how high an arc from s to e (arc) goes for a box h (half sizes along its axes A(g) at g, over's share: rows — where its x, y, z go, as
   axes, cols give them) to go ASM.clear over the boxes os ({c, e}: middle, half sizes along x, y, z) — ASM.hump at least. At ASM.at
   points of it: how far up it would be in each (along each separating axis an interval, their common one; 1 mm into each other —
   touching), [sin(πf), from, to]; the least height out of all of them. When an overhang blocks the drop onto e (f >= 0.85) and the low
   approach (y = -1: up to e[1] in the open, then horizontally into e) clears the floor and os, returns -1 instead of jumping over it */
function hump(s,e,h,A,os){
  const R=Math.hypot(...h),no=[];
  const axesOf=a=>[...I3,...a,...I3.flatMap(u=>a.map(v=>cross(u,v)))].filter(L=>Math.hypot(...L)>1e-6).map(L=>L.map(v=>v/Math.hypot(...L)));
  for(let k=1;k<ASM.at;k++){const f=k/ASM.at,c=arc(s,e,0,f),a=A(over(f)),n=Math.sin(Math.PI*f),Ls=axesOf(a);
    os.forEach(o=>{if(Math.hypot(c[0]-o.c[0],c[2]-o.c[2])>R+Math.hypot(o.e[0],o.e[2]))return;
      const d=c.map((v,j)=>v-o.c[j]);let lo=-Infinity,hi=Infinity;
      for(const u of Ls){const x=dot(d,u),q=dot(o.e,u.map(Math.abs))+h.reduce((t,v,j)=>t+v*Math.abs(dot(a[j],u)),0)-1;
        if(Math.abs(u[1])<1e-9){if(Math.abs(x)>=q){lo=hi;break;}continue;}
        const p0=(-q-x)/u[1],p1=(q-x)/u[1];lo=Math.max(lo,Math.min(p0,p1));hi=Math.min(hi,Math.max(p0,p1));if(lo>=hi)break;}
      if(lo<hi)no.push([(lo-ASM.clear)/n,(hi+ASM.clear)/n,f>=.85&&lo>0]);});}
  let H=ASM.hump,b,overhang=false;while((b=no.find(([p,q])=>p<H&&H<q))){H=b[1];if(b[2])overhang=true;}
  if(overhang&&e[1]>s[1]&&lowClear(s,e,h,A,os,R,axesOf))return -1;
  return Math.round(H);
}
function lowClear(s,e,h,A,os,R,axesOf){
  for(let k=1;k<ASM.at;k++){const f=k/ASM.at,c=arc(s,e,-1,f),a=A(turnF(-1,f));
    if(c[1]-h.reduce((t,v,j)=>t+v*Math.abs(a[j][1]),0)<0)return false;
    const Ls=axesOf(a);
    for(const o of os){if(Math.hypot(c[0]-o.c[0],c[2]-o.c[2])>R+Math.hypot(o.e[0],o.e[2]))continue;
      const d=c.map((v,j)=>v-o.c[j]);
      if(Ls.every(u=>Math.abs(dot(d,u))<dot(o.e,u.map(Math.abs))+h.reduce((t,v,j)=>t+v*Math.abs(dot(a[j],u)),0)))return false;}}
  return true;
}
