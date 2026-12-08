/* ---------- the fittings put in as the cabinet is put together (FITTINGS-PLAN.md, step 3) ----------
   Each fitting's bodies (fittingShape) in the laid-out boards (a mesh of each board, material, time and way: fitMesh), shown as the timeline
   has them (timeline.js: fits — in segments of their own). A pin (a dowel; a cam's screw — all of it: FIT.stud) slides into the
   board it stands in before the coming board comes (a dowel into the board there before: the coming one slides onto it; a cam's screw into
   its own — the other board); what goes in after the board is in (a confirmat, a cam's housing, a connector's sleeve and screw) — after
   it. Each over FIT.s of its time there, from FIT.in mm out along its axis (FIT.go).
   A hinge (FIT.before) goes in before its door comes, as a pin, each body into its own board along its hole (a box: along the hole of its
   board — its cup's, its plate's screw's): the cup into the door, the plate onto the side. A foot (its insert, its pin and puck) — as a
   screw, into its board's end in its carcass's «Опоры» (timeline.js). A fitting no step joins: with its board all along.
   While one goes in, its axis (each part's: the way it goes; one for all its bodies on it) shows — a line over all its way and FIT.axis
   more each side, seen through the boards (axisMat): so a fitting going into a hole, inside a board, is seen going */
// the hole body b of fitting f goes in along (its own axis, else its board's hole); how a screw's goes along it (FIT.go; +1: as the hole)
const bodyAxis=(f,b)=>b.ax?b:b.on==='part'?f.holes[0]:f.mates[0]||f.holes[0],screwGo=(f,b)=>FIT.go[f.id]?FIT.go[f.id](b):1;
/* the boards fitting f's bodies going in at its k are drawn in (as fitMeshes draws them), each once: [{q, ax: the axis they go along there
   (its first one's), v: ±1 — the way along it they come from, at: the plane they come in by — the mouth of its hole in q along it (mm,
   whole; none: its farthest end that way)}]. k: 'pin' — its pins (FIT.stud's; FIT.before's: all of it, each into its own board; a dowel:
   all of it, in there — the board there before), 'screw' — the rest (pinned: it has its pins; else all of it) */
function fitSides(f,fits,k,there,pinned){
  const S=FIT.stud[f.id],own=FIT.before.has(f.id),out=[];
  fittingShape(f,fits).forEach(b=>{const p=own||!S||S.includes(b.k);if(k==='pin'?!p:pinned&&p)return;
    const q=k==='pin'&&!S&&!own?there:f[b.on];if(out.some(o=>o.q===q))return;
    const h=bodyAxis(f,b),j='xyz'.indexOf(h.ax),go=k!=='pin'?screwGo(f,b):own||q===f.part?1:-1,v=-go*h.s;
    const m=(q===f.part?f.holes:f.mates).find(x=>x.ax===h.ax),e=b.kind==='box'?b.box[j]:[b.at[j],b.at[j]+b.s*b.len];
    out.push({q,ax:h.ax,v,at:Math.round(m?m.at[j]:v>0?Math.max(...e):Math.min(...e))});});
  return out;
}
/* the ways fitting f's bodies that go in after its boards come (not its pins: FIT.stud's, FIT.before's) come from, standing — [{q: the
   board each goes in through, v: a unit vector}] (as fitMeshes moves them: from FIT.in mm out along its axis) */
function fitFrom(f,fits){
  const S=FIT.stud[f.id];if(FIT.before.has(f.id))return [];
  return fittingShape(f,fits).filter(b=>b.kind==='cyl'&&!(S&&S.includes(b.k))).map(b=>{const h=bodyAxis(f,b),v=[0,0,0];
    v['xyz'.indexOf(h.ax)]=-screwGo(f,b)*h.s;return {q:f[b.on],v};});
}
// the axes' lines: orange, over everything
const axisMat=new THREE.LineBasicMaterial({color:0xe8590c,depthTest:false,transparent:true});
/* the axes of bodies bs going in together from v (mm off) to their place, in board q's (from its middle): a line along each axis they are
   on — the bodies on one axis are one part (a cam's screw: its bodies, of whatever materials — meshes), its line over all of its way */
function axisLines(bs,v,q){
  const c=[0,1,2].map(j=>(q['xyz'[j]+'0']+q['xyz'[j]+'1'])/2),ls=new Map();
  bs.filter(b=>b.kind==='cyl').forEach(b=>{const j='xyz'.indexOf(b.ax),e=b.at[j]+b.s*b.len,ts=[b.at[j],e,b.at[j]+v[j],e+v[j]];
    const k=[j,...b.at.filter((_,i)=>i!==j).map(x=>x.toFixed(3))].join(),w=ls.get(k),lo=Math.min(...ts),hi=Math.max(...ts);
    if(w){w.lo=Math.min(w.lo,lo);w.hi=Math.max(w.hi,hi);}else ls.set(k,{b,j,lo,hi});});
  if(!ls.size)return null;
  const P=[];ls.forEach(({b,j,lo,hi})=>[lo-FIT.axis,hi+FIT.axis].forEach(t=>P.push(...b.at.map((x,i)=>((i===j?t:x)-c[i])*MM))));
  const l=new THREE.LineSegments(new THREE.BufferGeometry().setAttribute('position',new THREE.Float32BufferAttribute(P,3)),axisMat);
  l.renderOrder=20;l.raycast=()=>{};return l;
}
// fittings fits of the cabinet put together on timeline tl into its laid-out boards (Map: part → its mesh), mats — the room's
function fitMeshes(fits,tl,boards,mats){
  const by=new Map(),put=[];
  fits.forEach(f=>{const a=tl.fits.get(f);
    fittingShape(f,fits).forEach(b=>{
      const S=FIT.stud[f.id],own=FIT.before.has(f.id),pin=!!a&&a.pin&&(own||!S||S.includes(b.k)),q=pin&&!S&&!own?a.there:f[b.on];
      const h=bodyAxis(f,b),wk=pin?'pin':'screw',w=a&&(a.by.has(q)&&a.by.get(q)[wk]||a[wk]),go=!w?0:own?1:pin?(q===f.part?1:-1):screwGo(f,b),i0=w?w.i:null,d=w?w.d*FIT.s:0;
      put.push({f,b,q,w:w&&{i:w.i,d:w.d*FIT.s}});
      const v=[0,0,0];if(go)v['xyz'.indexOf(h.ax)]=-go*h.s*FIT.in;
      const k=[i0,v,b.mat].join('|'),m=by.get(q)||by.set(q,new Map()).get(q);
      (m.get(k)||m.set(k,{i0,d,v,mat:b.mat,bs:[]}).get(k)).bs.push(b);});});
  // a mesh of each material; the axes — once for what goes in together (its meshes of any materials)
  by.forEach((m,q)=>{const o=boards.get(q),ax=new Map();if(!o)return;
    m.forEach(({i0,d,v,mat,bs})=>{const e=fitMesh(bs,mats[mat],q);e.userData.fitAt=i0==null?null:{i0,d,v};e.visible=i0==null;o.add(e);
      if(i0==null||!v.some(x=>x))return;const k=[i0,d,v].join('|');(ax.get(k)||ax.set(k,{at:e.userData.fitAt,bs:[]}).get(k)).bs.push(...bs);});
    ax.forEach(({at,bs})=>{const l=axisLines(bs,at.v,q);if(l){l.userData.fitAxis=at;l.visible=false;o.add(l);}});});
  holesOff(put,tl,boards);
}
/* the holes of the laid-out boards, each hidden once a fitting's body comes into it (in the scene: the fitting there instead — of its Ø, in
   its place: both drawn, they flicker): a body along its line (L mm of it in the hole once in), when its end reaches the mouth (drawn .5 out of
   the face) — going in (from FIT.in out along its axis); one drawn in the other board (a dowel; a cam's rod) — not before the two meet: each
   at its place (the one coming later sliding in from IN out along the hole's axis — else at the end of its segment; a cam's screw goes into
   a board on its bench, its rod into the other as that comes), each one's sub-assembly come in (one the other is not in), its
   carcass onto the other's (two put up as one: at the end of its join — till then the hole in the one not yet there stays). A body in from the
   start (a fitting no step joins): hidden all along. put: [{f: the fitting, b: its body, q: the board it is drawn in, w: {i, d} — when it goes in
   (none: all along)}] */
// how far into a smooth move from far mm out (0…1) a thing is L+.5 mm from its place
const reach=(L,far)=>{const e=1-(L+.5)/far;if(e<=0)return 0;let lo=0,hi=1;for(let k=0;k<30;k++){const m=(lo+hi)/2;if(smooth(m)<e)lo=m;else hi=m;}return hi;};
// how long body b is in hole h, its place (mm; not along its line: 0)
function inHole(b,h){
  const j='xyz'.indexOf(h.ax);if(b.kind!=='cyl'||b.ax!==h.ax||b.at.some((v,i)=>i!==j&&Math.abs(v-h.at[i])>.01))return 0;
  const sp=(p,s,l)=>[p,p+s*l].sort((x,y)=>x-y),[a0,a1]=sp(b.at[j],b.s,b.len),[h0,h1]=sp(h.at[j],h.s,h.depth);
  return Math.max(0,Math.min(a1,h1)-Math.max(a0,h0));}
// each hole mesh of boards (Map: part → its mesh) a fitting's body comes into: when (userData.holeOff, segments; −∞: all along) — fitPose
// (a hole a body drawn in its own board comes into: hidden by those only — a connector's in the board it goes into, by its screw, not by
// the sleeve that comes from the other board short of its far face: its mouth there seen till the screw comes)
function holesOff(put,tl,boards){
  const off=new Map(),each=g=>put.forEach(({f,b,q,w})=>[['part',f.holes],['into',f.mates]].forEach(([on,hs])=>hs.forEach(h=>{
    const L=inHole(b,h);if(L>=.01)g(f[on],q,b,w,h,L);}))),own=new Set();
  each((X,q,b,w,h)=>{if(q===X)own.add(h);});
  each((X,q,b,w,h,L)=>{if(q!==X&&own.has(h))return;
    const ts=w?[w.i+w.d*reach(L,FIT.in)]:[];
    if(q!==X)[[X,q],[q,X]].forEach(([u,v])=>{const a=tl.at.get(u),o=tl.at.get(v);if(!a)return;
      ts.push(a.go&&a.go[0]===h.ax?a.i+ASM.fly+(1-ASM.fly)*reach(L,IN):a.i+1);
      a.moves.forEach(m=>{if(!(o&&o.moves.some(n=>n.i===m.i)))ts.push(m.i+1);});});
    // (in two carcasses put up as one: once that one is on the first — its join's end)
    const U=[X,q].map(r=>(tl.at.get(r)||{}).u);if(U[0]&&U[1]&&U[0]!==U[1])U.forEach(u=>{const x=tl.units.get(u);if(x&&x.join)ts.push(x.join.i+1);});
    const t=ts.length?Math.max(...ts):-Infinity;off.set(h,Math.min(off.has(h)?off.get(h):Infinity,t));});
  boards.forEach(o=>o.children.forEach(e=>{const h=e.userData.hole;if(h&&off.has(h))e.userData.holeOff=off.get(h);}));
}
// the fittings in layout group g at t (segments): not yet — hidden; going in — from v (mm off, the board's axes) to their place, their axes shown;
// a hole one has come into (holesOff) — hidden
// (what of g it moves or hides, found once: all of it is there from attach's built — fitMeshes, holesOff)
const posedOf=new WeakMap();
function fitPose(g,t){
  let es=posedOf.get(g);
  if(!es)posedOf.set(g,es=g.children.flatMap(o=>o.children.filter(e=>e.userData.holeOff!==undefined||e.userData.fitAxis||e.userData.fitAt)));
  es.forEach(e=>{if(e.userData.holeOff!==undefined){e.visible=t<e.userData.holeOff;return;}
    const x=e.userData.fitAxis;if(x){e.visible=t>=x.i0&&t<x.i0+x.d;return;}
    const a=e.userData.fitAt;
    const s=Math.min(1,(t-a.i0)/a.d),k=(1-smooth(Math.max(0,s)))*MM;e.visible=s>0;e.position.set(a.v[0]*k,a.v[1]*k,a.v[2]*k);});
}
/* ---------- the fittings' heaps on the floor (FITTINGS-PLAN.md, step 3в) ----------
   The fittings of each stage they go in (timeline: fits, stages) — a heap of each kind, side by side (FIT.near between), in the heap of its
   carcass's boards (a stage on the places: the carcass most of its boards are of) in front of them (roomLayout: layoutPlan's fit); a
   carcass's stages one after another (FIT.apart). One of a kind for each that goes in — its own bodies (fittingShape), put together as in
   its place, laid flat (fitLaid), in a grid on a pad; each gone from it as it starts going in (the first to go: the last in the grid); under
   the cursor — as a board: a line more on its carcass's heap's name, its name for many (FITTINGS: many; not its carcass's stage: with that),
   how many are left of how many */
/* fitting f of fits as it lies in its heap: its bodies (fittingShape: a foot's puck and pin too) as in its place, turned by
   right angles — its longest along z, its shortest up, its middle across (x) — from its box's middle, on the floor (y 0); each of a kind the
   same way, by its holes: along z — the first one's way into its board away (−z: a confirmat's head toward the front), up — a hole's along
   it down (a cam's housing open up, a hinge's plate on its back); across — as a turn has it (not a mirror). Its cell — FIT.cell more each
   way (whole mm) → {bs (mm, from the cell's middle on the floor; a cam's wall open the same way to its screw), w: across, l: along} */
function fitLaid(f,fits){
  const bs=fittingShape(f,fits);if(!bs.length)return {bs,w:0,l:0};
  const B=bs.map(b=>b.kind==='box'?b.box:holeBox({...b,depth:b.len})),lo=[0,1,2].map(j=>Math.min(...B.map(r=>r[j][0])));
  const hi=[0,1,2].map(j=>Math.max(...B.map(r=>r[j][1]))),e=hi.map((v,j)=>v-lo[j]),o=[0,1,2].sort((a,b)=>e[a]-e[b]),p=[o[1],o[0],o[2]];
  const way=j=>{const h=[...f.holes,...f.mates].find(h=>'xyz'.indexOf(h.ax)===j);return h?-h.s:1;},sg=[1,way(p[1]),way(p[2])];
  sg[0]=((p[0]>p[1])+(p[0]>p[2])+(p[1]>p[2])&1?-1:1)*sg[1]*sg[2];   // (a turn: p's parity × the signs = +1)
  const at=v=>p.map((j,i)=>i!==1?sg[i]*(v[j]-(lo[j]+hi[j])/2):sg[1]>0?v[j]-lo[j]:hi[j]-v[j]);
  return {w:Math.ceil(e[p[0]]+2*FIT.cell),l:Math.ceil(e[p[2]]+2*FIT.cell),bs:bs.map(b=>{
    if(b.kind==='box'){const a=at(b.box.map(r=>r[0])),c=at(b.box.map(r=>r[1]));return {...b,box:a.map((v,i)=>[Math.min(v,c[i]),Math.max(v,c[i])])};}
    const i=p.indexOf('xyz'.indexOf(b.ax)),o=b.open&&p.indexOf('xyz'.indexOf(b.open[0]));
    return {...b,at:at(b.at),ax:'xyz'[i],s:b.s*sg[i],...b.open?{open:['xyz'[o],b.open[1]*sg[o],b.open[2]]}:{}};})};
}
/* each carcass's fittings: what they take in its heap → Map(u → {w, d, hs: [{id, stage: its name, n, cols, cw, cl: a cell (mm, its largest
   one's), x: from the left, w, d (mm), units: [[fitting, when it starts going in, fitLaid]] — the last to go first}]}) — once a timeline */
const fitBlocksOf=new WeakMap();
function fitBlocks(tl){
  if(fitBlocksOf.has(tl))return fitBlocksOf.get(tl);
  const by=new Map(),fits=[...tl.fits.keys()],out=new Map();
  tl.fits.forEach((a,f)=>{const pc=fitLaid(f,fits);if(!pc.bs.length)return;const t0=Math.min(...[a.pin,a.screw].filter(Boolean).map(w=>w.i));
    const k=tl.stages.findIndex(g=>t0<g.t1),m=by.get(k)||by.set(k,new Map()).get(k);(m.get(f.id)||m.set(f.id,[]).get(f.id)).push([f,t0,pc]);});
  // a stage's carcass (on the places: the one most of its boards are of)
  const uOf=g=>{if(g.u)return g.u;const n=new Map();g.parts.forEach(q=>n.set(q.u,(n.get(q.u)||0)+1));return [...n].sort((a,b)=>b[1]-a[1])[0][0];};
  [...by.keys()].sort((a,b)=>a-b).forEach(k=>{const u=uOf(tl.stages[k]),B=out.get(u)||out.set(u,{w:-FIT.apart,d:0,hs:[]}).get(u),m=by.get(k);
    let x=B.w+FIT.apart;Object.keys(FITTINGS).filter(id=>m.has(id)).forEach(id=>{const us=m.get(id).sort((a,b)=>b[1]-a[1]),n=us.length;
      const cw=Math.max(...us.map(u=>u[2].w)),cl=Math.max(...us.map(u=>u[2].l)),cols=Math.ceil(Math.sqrt(n*cl/cw)),w=cols*cw,d=Math.ceil(n/cols)*cl;
      B.hs.push({id,stage:tl.stages[k].name,n,cols,cw,cl,x,w,d,units:us});B.w=x+w;B.d=Math.max(B.d,d);x+=w+FIT.near;});});
  fitBlocksOf.set(tl,out);return out;
}
// the heaps where plan (layoutPlan: its heaps' fit) puts each carcass's: [{…fitBlocks' one, u: its carcass, x0, z0 (mm)}], left to right
const fitHeapPlan=(tl,plan)=>{const B=fitBlocks(tl);
  return plan.heaps.filter(h=>h.fit&&B.has(h.u)).flatMap(h=>B.get(h.u).hs.map(x=>({...x,u:h.u,x0:h.fit[0]+x.x,z0:h.fit[1]}))).sort((a,b)=>a.x0-b.x0);};
const padMat=new THREE.MeshBasicMaterial({color:0x7d8a85,transparent:true,opacity:.18});
// the heaps into layout group g (its userData.fitHeaps): each a group — its fittings (a mesh of each material; alike ones share them), its pad
function fitHeaps(g,tl,plan,mats){
  const hs=fitHeapPlan(tl,plan),geos=new Map(),geo=bs=>{const k=JSON.stringify(bs);return geos.get(k)||geos.set(k,bodiesGeo(bs)).get(k);};
  hs.forEach(h=>{const grp=new THREE.Group(),V=(x,y,z)=>new THREE.Vector3(x*MM,y*MM,z*MM),cx=h.x0+h.w/2,cz=h.z0+h.d/2;
    h.items=h.units.map(([,t0,pc],k)=>{const it=new THREE.Group();
      [...new Set(pc.bs.map(b=>b.mat))].forEach(mat=>{const m=new THREE.Mesh(geo(pc.bs.filter(b=>b.mat===mat)),mats[mat]);m.userData.fitHeap=h;it.add(m);});
      it.position.copy(V(h.x0+(k%h.cols+.5)*h.cw,0,h.z0+(Math.floor(k/h.cols)+.5)*h.cl));grp.add(it);return {it,t0};});
    const pad=new THREE.Mesh(new THREE.BoxGeometry((h.w+20)*MM,MM,(h.d+20)*MM),padMat);pad.position.copy(V(cx,.5,cz));pad.userData.fitHeap=h;grp.add(pad);
    h.left=h.n;h.grp=grp;grp.visible=false;Object.assign(grp.userData,{u:h.u,base:new THREE.Vector3()});g.add(grp);});   // (with its heap: common.js)
  g.userData.fitHeaps=hs;
}
// heap h of layout group g under the cursor: its carcass's heap's name and its line → [label, its line]
function fitNote(g,h){const s=g.userData.labels.find(s=>s.userData.u===h.u);
  return [s,`${FITTINGS[h.id].many}${s&&s.userData.name!==h.stage?' · '+h.stage:''}: ${h.left} из ${h.n} шт`];}
// the heaps of layout group g at t (segments), lay — how far laid out: shown with the heaps' names (LAY.shown); each one there till it starts
// going in; the one under the cursor — its line, as many as are left (drawn anew only when that changes: relabel)
function fitHeapsPose(g,t,lay){
  (g.userData.fitHeaps||[]).forEach(h=>{h.grp.visible=lay>LAY.shown;let n=0;h.items.forEach(x=>{const on=t<=x.t0+1e-9;x.it.visible=on;n+=on;});h.left=n;});
  const h=g.userData.fitHover;if(h){const [s,note]=fitNote(g,h);if(s)relabel(s,note,LAY.ink);}
}
// under the cursor (o: the object hit; none: nothing) → its heap's line on its carcass's heap's name: {u, note} (none: null)
function fitHeapHover(g,o){const h=(o&&o.userData.fitHeap)||null;g.userData.fitHover=h;return h&&{u:h.u,note:fitNote(g,h)[1]};}
