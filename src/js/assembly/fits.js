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
  const by=new Map(),put=[];
  fits.forEach(f=>{const a=tl.fits.get(f);
    fittingShape(f,fits).forEach(b=>{if(b.apart)return;
      const S=FIT.stud[f.id],own=FIT.before.has(f.id),pin=!!a&&a.pin&&(own||!S||S.includes(b.k)),q=pin&&!S&&!own?a.there:f[b.on];
      const h=b.ax?b:b.on==='part'?f.holes[0]:f.mates[0]||f.holes[0];   // (the axis it goes in along)
      const w=a&&(pin?a.pin:a.screw),go=!w?0:own?1:pin?(q===f.part?1:-1):(FIT.go[f.id]?FIT.go[f.id](b.k):1),i0=w?w.i:null,d=w?w.d*FIT.s:0;
      put.push({f,b,q,w:w&&{i:w.i,d:w.d*FIT.s}});
      const v=[0,0,0];if(go)v['xyz'.indexOf(h.ax)]=-go*h.s*FIT.in;
      const k=[i0,v,b.mat].join('|'),m=by.get(q)||by.set(q,new Map()).get(q);
      (m.get(k)||m.set(k,{i0,d,v,mat:b.mat,bs:[]}).get(k)).bs.push(b);});});
  by.forEach((m,q)=>{const o=boards.get(q);if(!o)return;
    m.forEach(({i0,d,v,mat,bs})=>{const e=fitMesh(bs,mats[mat],q);e.userData.fitAt=i0==null?null:{i0,d,v};e.visible=i0==null;o.add(e);
      const l=i0!=null&&v.some(x=>x)&&axisLines(bs,v,q);if(l){l.userData.fitAxis=e.userData.fitAt;l.visible=false;o.add(l);}});});
  holesOff(put,tl,boards);
}
/* the holes of the laid-out boards, each hidden once a fitting's body comes into it (in the scene: the fitting there instead — of its Ø, in
   its place: both drawn, they flicker): a body along its line (L mm of it in the hole once in), when its end reaches the mouth (drawn .5 out of
   the face) — going in (from FIT.in out along its axis), its board there; and its board there — sliding in from IN out along the hole's axis
   (else: at the end of its segment), its sub-assembly come in (one the body's board is not in). A body in from the start (a foot's insert):
   hidden all along. put: [{f: the fitting, b: its body, q: the board it is drawn in, w: {i, d} — when it goes in (none: all along)}] */
// how far into a smooth move from far mm out (0…1) a thing is L+.5 mm from its place
const reach=(L,far)=>{const e=1-(L+.5)/far;if(e<=0)return 0;let lo=0,hi=1;for(let k=0;k<30;k++){const m=(lo+hi)/2;if(smooth(m)<e)lo=m;else hi=m;}return hi;};
// how long body b is in hole h, its place (mm; not along its line: 0)
function inHole(b,h){
  const j='xyz'.indexOf(h.ax);if(b.kind!=='cyl'||b.ax!==h.ax||b.at.some((v,i)=>i!==j&&Math.abs(v-h.at[i])>.01))return 0;
  const sp=(p,s,l)=>[p,p+s*l].sort((x,y)=>x-y),[a0,a1]=sp(b.at[j],b.s,b.len),[h0,h1]=sp(h.at[j],h.s,h.depth);
  return Math.max(0,Math.min(a1,h1)-Math.max(a0,h0));}
// each hole mesh of boards (Map: part → its mesh) a fitting's body comes into: when (userData.holeOff, segments; −∞: all along) — fitPose
function holesOff(put,tl,boards){
  const off=new Map();
  put.forEach(({f,b,q,w})=>[['part',f.holes],['into',f.mates]].forEach(([on,hs])=>hs.forEach(h=>{const L=inHole(b,h);if(L<.01)return;
    const X=f[on],a=q!==X&&tl.at.get(X),Q=tl.at.get(q),ts=w?[w.i+w.d*reach(L,FIT.in)]:[];
    if(a){ts.push(a.go&&a.go[0]===h.ax?a.i+ASM.fly+(1-ASM.fly)*reach(L,IN):a.i+1);
      a.moves.forEach(m=>{if(!(Q&&Q.moves.some(n=>n.i===m.i)))ts.push(m.i+1);});}
    const t=ts.length?Math.max(...ts):-Infinity;off.set(h,Math.min(off.has(h)?off.get(h):Infinity,t));})));
  boards.forEach(o=>o.children.forEach(e=>{const h=e.userData.hole;if(h&&off.has(h))e.userData.holeOff=off.get(h);}));
}
// the fittings in layout group g at t (segments): not yet — hidden; going in — from v (mm off, the board's axes) to their place, their axes shown;
// a hole one has come into (holesOff) — hidden
function fitPose(g,t){
  g.children.forEach(o=>o.children.forEach(e=>{if(e.userData.holeOff!==undefined){e.visible=t<e.userData.holeOff;return;}
    const x=e.userData.fitAxis;if(x){e.visible=t>=x.i0&&t<x.i0+x.d;return;}
    const a=e.userData.fitAt;if(!a)return;
    const s=Math.min(1,(t-a.i0)/a.d),k=(1-smooth(Math.max(0,s)))*MM;e.visible=s>0;e.position.set(a.v[0]*k,a.v[1]*k,a.v[2]*k);}));
}
/* ---------- the fittings' heaps on the floor (FITTINGS-PLAN.md, step 3в) ----------
   A heap of each kind that goes in (timeline: fits; FIT.glyph), in a row in front of the boards' heaps: one of it (its glyph) for each that
   goes in, in a grid on a pad; each gone from it as it starts going in (the first to go: the last in the grid); under the cursor its name
   for many (FITTINGS: many) and how many are left of how many */
// the heaps: [{id, n, cols, x0, z0, w, d (mm), units: [[fitting, when it starts going in]] — the last to go first}]
function fitHeapPlan(tl,plan){
  const by=new Map();
  tl.fits.forEach((a,f)=>{if(!FIT.glyph[f.id])return;(by.get(f.id)||by.set(f.id,[]).get(f.id)).push([f,Math.min(...[a.pin,a.screw].filter(Boolean).map(w=>w.i))]);});
  let x=plan.box[0];const z0=plan.box[3]+FIT.heapZ;
  return Object.keys(FIT.glyph).filter(id=>by.has(id)).map(id=>{const G=FIT.glyph[id],us=by.get(id).sort((a,b)=>b[1]-a[1]),n=us.length;
    const cols=Math.ceil(Math.sqrt(n*G.l/G.w)),w=cols*G.w,d=Math.ceil(n/cols)*G.l,h={id,n,cols,x0:x,z0,w,d,units:us};x+=w+FIT.apart;return h;});
}
// what the heaps take on the floor (mm, [x0, x1, z0, z1]: the camera over the layout takes it in — roomLayout's layBox); none: null
const fitHeapBox=(tl,plan)=>{const hs=fitHeapPlan(tl,plan);
  return hs.length?[hs[0].x0,Math.max(...hs.map(h=>h.x0+h.w)),hs[0].z0,Math.max(...hs.map(h=>h.z0+h.d))+FIT.heapZ/2]:null;};
const padMat=new THREE.MeshBasicMaterial({color:0x7d8a85,transparent:true,opacity:.18});
// a glyph's bodies bs as one geometry (scene units, from its middle)
function glyphGeo(bs){const P=[],N=[];bs.forEach(b=>{const t=bodyTris(b);P.push(...t.P.map(v=>v*MM));N.push(...t.N);});
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));return g;}
// the heaps into layout group g (its userData.fitHeaps): each a group — its glyphs, its pad, its label (hidden: shown under the cursor)
function fitHeaps(g,tl,plan,mats){
  const hs=fitHeapPlan(tl,plan);
  hs.forEach(h=>{const G=FIT.glyph[h.id],grp=new THREE.Group(),V=(x,y,z)=>new THREE.Vector3(x*MM,y*MM,z*MM),cx=h.x0+h.w/2,cz=h.z0+h.d/2;
    const geos=[...new Set(G.bs.map(b=>b.mat))].map(mat=>[mat,glyphGeo(G.bs.filter(b=>b.mat===mat))]);
    h.items=h.units.map(([,t0],k)=>{const it=new THREE.Group();
      geos.forEach(([mat,geo])=>{const m=new THREE.Mesh(geo,mats[mat]);m.userData.fitHeap=h;it.add(m);});
      it.position.copy(V(h.x0+(k%h.cols+.5)*G.w,0,h.z0+(Math.floor(k/h.cols)+.5)*G.l));grp.add(it);return {it,t0};});
    const pad=new THREE.Mesh(new THREE.BoxGeometry((h.w+20)*MM,MM,(h.d+20)*MM),padMat);pad.position.copy(V(cx,.5,cz));pad.userData.fitHeap=h;grp.add(pad);
    h.label=dimLabel(FITTINGS[h.id].many,.12);h.label.position.copy(V(cx,60,cz));h.label.visible=false;grp.add(h.label);
    g.add(grp);});
  g.userData.fitHeaps=hs;
}
// the heaps of layout group g at t (segments), lay — how far laid out: each one there till it starts going in; their labels — as many as
// are left (drawn anew only when that changes: relabel), none while it is not all laid out
function fitHeapsPose(g,t,lay){
  const hs=g.userData.fitHeaps||[];
  hs.forEach(h=>{let n=0;h.items.forEach(x=>{const on=t<=x.t0+1e-9;x.it.visible=on;n+=on;});relabel(h.label,`${n} из ${h.n} шт`,LAY.ink);
    if(lay<1)h.label.visible=false;});
  fitLabels(hs.map(h=>h.label).filter(s=>s.visible));
}
// under the cursor (o: the object hit; none: nothing): its heap's label, the others' hidden
function fitHeapHover(g,o){const h=o&&o.userData.fitHeap;(g.userData.fitHeaps||[]).forEach(x=>{x.label.visible=x===h;});}
