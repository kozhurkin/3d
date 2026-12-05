/* ---------- the fittings put in as the cabinet is put together (FITTINGS-PLAN.md, step 3) ----------
   Each fitting's bodies (fittingShape) in the laid-out boards (a mesh of each board, material, time and way: fitMesh), shown as the timeline
   has them (timeline.js: fits — in segments of their own). A pin (a dowel; a cam's screw — its thread and rod: FIT.stud) slides into the
   board it stands in before the coming board comes (a dowel into the board there before: the coming one slides onto it; a cam's screw into
   its own — the other board); what goes in after the board is in (a confirmat, a cam's housing, a connector's bolt, head and nut) — after
   it. Each over FIT.s of its time there, from FIT.in mm out along its axis (FIT.go).
   A hinge (FIT.before) goes in before its door comes, as a pin, each body into its own board along its hole (a box: along the hole of its
   board — its cup's, its plate's screw's): the cup into the door, the plate onto the side. A fitting no step joins (a foot's insert): with
   its board all along.
   While one goes in, its axis (each cylinder's: the way it goes) shows — a line over all its way and FIT.axis more each side, seen through
   the boards (axisMat): so a fitting going into a hole, inside a board, is seen going */
// the axes' lines: orange, over everything
const axisMat=new THREE.LineBasicMaterial({color:0xe8590c,depthTest:false,transparent:true});
// the axes of bodies bs going in from v (mm off) to their place, in board q's (from its middle): a line along each cylinder's axis, once
function axisLines(bs,v,q){
  const c=[0,1,2].map(j=>(q['xyz'[j]+'0']+q['xyz'[j]+'1'])/2),P=[],seen=new Set();
  bs.filter(b=>b.kind==='cyl').forEach(b=>{const j='xyz'.indexOf(b.ax),e=b.at[j]+b.s*b.len,ts=[b.at[j],e,b.at[j]+v[j],e+v[j]];
    const lo=Math.min(...ts)-FIT.axis,hi=Math.max(...ts)+FIT.axis,k=[lo,hi,...b.at.filter((_,i)=>i!==j)].join();if(seen.has(k))return;seen.add(k);
    [lo,hi].forEach(t=>P.push(...b.at.map((x,i)=>((i===j?t:x)-c[i])*MM)));});
  if(!P.length)return null;
  const l=new THREE.LineSegments(new THREE.BufferGeometry().setAttribute('position',new THREE.Float32BufferAttribute(P,3)),axisMat);
  l.renderOrder=20;l.raycast=()=>{};return l;
}
// fittings fits of the cabinet put together on timeline tl into its laid-out boards (Map: part → its mesh), mats — the room's
function fitMeshes(fits,tl,boards,mats){
  const by=new Map();
  fits.forEach(f=>{const a=tl.fits.get(f);
    fittingShape(f,fits).forEach(b=>{if(b.apart)return;
      const S=FIT.stud[f.id],own=FIT.before.has(f.id),pin=!!a&&a.pin&&(own||!S||S.includes(b.k)),q=pin&&!S&&!own?a.there:f[b.on];
      const h=b.ax?b:b.on==='part'?f.holes[0]:f.mates[0]||f.holes[0];   // (the axis it goes in along)
      const w=a&&(pin?a.pin:a.screw),go=!w?0:own?1:pin?(q===f.part?1:-1):(FIT.go[f.id]?FIT.go[f.id](b.k):1),i0=w?w.i:null,d=w?w.d*FIT.s:0;
      const v=[0,0,0];if(go)v['xyz'.indexOf(h.ax)]=-go*h.s*FIT.in;
      const k=[i0,v,b.mat].join('|'),m=by.get(q)||by.set(q,new Map()).get(q);
      (m.get(k)||m.set(k,{i0,d,v,mat:b.mat,bs:[]}).get(k)).bs.push(b);});});
  by.forEach((m,q)=>{const o=boards.get(q);if(!o)return;
    m.forEach(({i0,d,v,mat,bs})=>{const e=fitMesh(bs,mats[mat],q);e.userData.fitAt=i0==null?null:{i0,d,v};e.visible=i0==null;o.add(e);
      const l=i0!=null&&v.some(x=>x)&&axisLines(bs,v,q);if(l){l.userData.fitAxis=e.userData.fitAt;l.visible=false;o.add(l);}});});
}
// the fittings in layout group g at t (segments): not yet — hidden; going in — from v (mm off, the board's axes) to their place, their axes shown
function fitPose(g,t){
  g.children.forEach(o=>o.children.forEach(e=>{const x=e.userData.fitAxis;if(x){e.visible=t>=x.i0&&t<x.i0+x.d;return;}
    const a=e.userData.fitAt;if(!a)return;
    const s=Math.min(1,(t-a.i0)/a.d),k=(1-smooth(Math.max(0,s)))*MM;e.visible=s>0;e.position.set(a.v[0]*k,a.v[1]*k,a.v[2]*k);}));
}
