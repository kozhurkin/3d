/* ---------- the fittings' shapes: each fitting of a cabinet's list (fits) as bodies — for the scene, the assembly and the .b3d export ----------
   A body (mm, room axes): a cylinder {kind: 'cyl', at — the middle of one end, ax, s — its way from there (as a hole's), len, d, n — its
   sides (none: round), turn — about its axis (a hexagon's), prof — turned to a profile: [[t, Ø]…] from its end along it (none: Ø d all along;
   d — its widest), cut — a self-tapping thread's core Ø (what is out of it cuts its own way into the board), socket — its first end a ring
   round a hexagon w across the flats (a body of its own there: the socket's colour), cross — so round a cross [d across its tips, w its
   arms wide, diag: crossOutline] (far: on its last end), arm — it is a cross itself (d across its tips, arm its arms wide, diag: crossCyl), tube — it is a tube, its
   inside Ø, open on one side (open: [ax, s, w] — the way it faces, w wide: a cam's housing's wall)} or a box {kind: 'box', box: [[x0,x1],[y0,y1],[z0,z1]]};
   and k — what it is,
   mat — a key of mats, apart — drawn apart (a foot's puck and pin, a glide's puck and nail: buildParts, from their fits), on — the board
   it goes with: 'part' (the one the fitting is given for) or 'into' (the other), in — it sits wholly in the fitting's holes (else it is out
   in the air, or partly: a head, a puck, a hinge's arm), driven — it makes its own way into its board, no hole (a glide's nail). Each is
   made from the fitting's own holes (their points, ways, depths, Ø), so it sits in them; its own sizes — FITTINGS' body. tt.shapes checks them all; buildParts draws them in their boards (fitMesh) */
/* a thread len long, its profile ([t, Ø] along it: bodyTris): its core Ø c, a fin out to Ø d every p (a sharp edge, w each way along —
   a self-tapping one's FIN_W, into wood: the core between; a metric one's p/2: edge to edge; the first a half pitch in, the last wholly
   short of the chamfer), its end chamfered (FIN_TIP: along and in) */
const FIN_W=.5,FIN_TIP=1;
const threadProf=(len,c,d,p,w=FIN_W)=>{const r=[[0,c]];   // (edge to edge: a fin from where the last ended)
  for(let i=0,x=p/2;x+w<=len-FIN_TIP+1e-9;x=p/2+ ++i*p)r.push([Math.max(x-w,r[r.length-1][0]),c],[x,d],[x+w,c]);
  return [...r,[len-FIN_TIP,c],[len,c-2*FIN_TIP]];};
// a cylinder along hole o from t0 to t1 deep (less than 0: out of its mouth), d across
const holeCyl=(o,t0,t1,d,x)=>Object.assign({kind:'cyl',at:holeGo(o.at,[o.ax,o.s],t0),ax:o.ax,s:o.s,len:t1-t0,d},x);
/* a screw's socket: a hexagon w across the flats in its head's ring (socket: bodyTris), flush with it from t0 along hole o, len deep — dark
   (its head flush with the board's face: in colour) */
const socketCyl=(o,t0,len,w)=>holeCyl(o,t0,t0+len,w/Math.cos(Math.PI/6),{k:'socket',n:6,turn:Math.PI/6,mat:'fitDark',on:'into',in:true});
/* a screw's cross for a Phillips screwdriver (FITTINGS' cross: {d, w, diag}) in its head's ring (cross: bodyTris), flush with it from t0 along hole
   o, its depth deep (t1 < t0: back toward the mouth) — dark, as a socket; on — the board its head goes with */
const crossCyl=(o,t0,t1,C,on)=>holeCyl(o,Math.min(t0,t1),Math.max(t0,t1),C.d,{k:'socket',arm:C.w,diag:C.diag,mat:'fitDark',on});
/* the outline of what is in a head's end (bodyTris): a hexagon w across the flats (its flats facing 0, 60°…: its corners as a 6-sided
   cylinder's turned 30° — socketCyl), a cross d across its tips and w its arms wide (its arms at 0, 90°…; diag c: its crossing a
   square on its corner — between each two arms a straight line from c out along one's side to c along the other's) — its corners [u, v] in turn */
const hexOutline=w=>[...Array(6)].map((_,q)=>{const a=Math.PI/6+q*Math.PI/3,r=w/2/Math.cos(Math.PI/6);return [r*Math.cos(a),r*Math.sin(a)];});
const crossOutline=(d,w,dg)=>{const L=d/2,b=w/2;
  // a quarter (its arm along u, the crossing up to the next arm), turned by 90° four times
  const q=dg?[[L,-b],[L,b],[dg,b],[b,dg]]:[[L,-b],[L,b],[b,b]];
  return [0,1,2,3].flatMap(i=>q.map(([u,v])=>{let p=[u,v];for(let k=0;k<i;k++)p=[-p[1],p[0]];return p;}));};
/* a head len long, d across, its edges rounded (quarter circles: r0 at its first end, r1 at its last) — its profile ([t, Ø] along it:
   bodyTris) */
const roundProf=(len,d,r0,r1)=>{const R=d/2,as=[0,1,2,3,4].map(i=>i*Math.PI/8);
  return [...as.map(a=>[r0-r0*Math.cos(a),2*(R-r0+r0*Math.sin(a))]),...as.map(a=>[len-r1+r1*Math.sin(a),2*(R-r1+r1*Math.cos(a))])];};
// the box from the sorted ends of [a, b] on each axis (none: [v, v])
const spanBox=sp=>({kind:'box',box:sp.map(([a,b])=>[Math.min(a,b),Math.max(a,b)])});
/* a foot at [x, z] under boards FL up: its hexagonal puck on the floor (turned so about the vertical), its pin from it up into the board's
   insert, threaded (threadProf: its tip chamfered there) */
const footShape=(x,z,turn,FL)=>{const B=FITTINGS.foot.body,S=B.pin,L=FL-B.puck+B.insert.len-1;
  return [{kind:'cyl',k:'puck',at:[x,0,z],ax:'y',s:1,len:B.puck,d:2*FOOT_R,n:6,turn:turn||0,mat:'feet',on:'part',apart:true},
    {kind:'cyl',k:'pin',at:[x,B.puck,z],ax:'y',s:1,len:L,d:S.d,n:12,mat:'pin',on:'part',apart:true,prof:threadProf(L,S.core,S.d,S.pitch,S.pitch/2)}];};
/* a glide at [x, z] (FITTINGS.glide): its round puck on the floor, its lower edge rounded in (a quarter of a sine up to its full Ø); its nail
   from the puck's top up into the board's end — ringed low (edge to edge), pointed (driven: no hole) */
const glideShape=(x,z)=>{const B=FITTINGS.glide.body,N=B.nail,rings=[];
  for(let t=N.pitch/2;t+N.pitch/2<=N.ringed+1e-9;t+=N.pitch)rings.push([t-N.pitch/2,N.core],[t,N.d],[t+N.pitch/2,N.core]);
  const edge=[0,1,2,3,4].map(i=>[i*B.edge/4,B.bottom+(B.d-B.bottom)*Math.sin(i*Math.PI/8)]);
  return [{kind:'cyl',k:'puck',at:[x,0,z],ax:'y',s:1,len:B.puck,d:B.d,mat:'feet',on:'part',apart:true,prof:[...edge,[B.puck,B.d]]},
    {kind:'cyl',k:'nail',at:[x,B.puck,z],ax:'y',s:1,len:N.len,d:N.d,n:12,mat:'pin',on:'part',apart:true,driven:true,
      prof:[...rings,[N.len-N.tip,N.core],[N.len,.3]]}];};
/* a hinge (its entry of fits f: its cup's hole, its plate's screws — either may be missing) → {door: the bodies with the door (on its
   board, part), side: those on the side (into)}. With the door: the cup in its hole, its flange on the door's face, its boss on it from the
   cup's middle across to the arm's line — as far as the door laps over the side (an overlay door's cup nearer the side: little; an inset
   one's farther: more — the hinge's crank). On the side: the plate's wings about its screws and the screws in their holes; with its cup,
   the rail and the arm on it (they stay with the side as the door opens). Across: from the side's face into the carcass (off); along: from
   the door's inner face in (d) */
function hingeShape(f){const door=[],side=[],B=FITTINGS.hinge.body,h=f.holes[0],o=f.mates[0];
  const ci=h&&'xyz'.indexOf(h.ax),gi=o&&'xyz'.indexOf(o.ax),k=o&&3-gi-1;
  if(h)door.push(holeCyl(h,0,B.cup,h.d,{k:'cup',mat:'fitSteel',on:'part',in:true}),
    ...f.holes.slice(1).map(m=>holeCyl(m,m.depth-.5-B.screw,m.depth-.5,m.d,{k:'screw',mat:'fitSteel',on:'part'})));
  if(o){const [a,b]=f.mates,ym=(a.at[1]+b.at[1])/2,face=a.at[gi],sp=[];
    sp[gi]=[face,face-o.s*B.wings.t];sp[1]=[ym-B.wings.h/2,ym+B.wings.h/2];sp[k]=[a.at[k]-B.wings.d/2,a.at[k]+B.wings.d/2];
    side.push(Object.assign(spanBox(sp),{k:'wings',mat:'fitSteel',on:'into'}),
      ...f.mates.map(m=>holeCyl(m,m.depth-.5-B.screw,m.depth-.5,m.d,{k:'screw',mat:'fitSteel',on:'into'})));}
  if(!h)return {door,side};
  const ni='xyz'.indexOf(f.n[0]),y=h.at[1],off=o&&hingeOff(h,f);
  // a box from its ranges: along the door's thickness (d: in from its inner face), across from the side's face (off; no plate: as given), up
  const box=(d,across,up,k,on)=>{const sp=[];sp[ci]=d.map(v=>h.at[ci]-h.s*v);sp[1]=up.map(v=>y+v);
    sp[ni]=off!=null?across.map(v=>o.at[gi]-o.s*v):across;return Object.assign(spanBox(sp),{k,mat:'fitSteel',on});};
  const up=(q)=>[-q.h/2,q.h/2],A=B.arm;
  if(off==null)door.push(box([0,B.flange.t],B.flange.w.map(v=>h.at[ni]-f.n[1]*v),up(B.flange),'flange','part'));
  else{door.push(box([0,B.flange.t],B.flange.w.map(v=>off+v),up(B.flange),'flange','part'),
      box([B.flange.t,B.boss.d],[Math.min(A.off[0],off-4),Math.max(A.off[1],off+4)],up(B.boss),'boss','part'));
    side.push(box(B.rail.d,B.rail.off,up(B.rail),'rail','into'),box(A.d,A.off,up(A),'arm','into'));}
  return {door,side};}
const FIT_SHAPE={
  /* beech, across the joint: its end 1 short of the mate's bottom, across the gap there is; faceted (ribs flat faces: the fluted
     dowel's look), its ends chamfered at 45° */
  dowel:f=>{const h=f.holes[0],m=f.mates[0],{len:L,chamfer:c,ribs}=FITTINGS.dowel.body,t0=m?-((m.gap||0)+m.depth-1):h.depth-1-L;
    return [holeCyl(h,t0,t0+L,h.d,{k:'dowel',mat:'fitWood',on:'part',in:true,n:ribs,flat:true,prof:[[0,h.d-2*c],[c,h.d],[L-c,h.d],[L,h.d-2*c]]})];},
  /* the housing in the cam's hole (its cap flush with the face, the cross on it: crossCyl; its wall open toward the end, where the screw
     comes from); the screw, screwed into the other board first, all of it along the end's hole (the way it goes in: as a pin): its thread
     in the mate from 1 short of its bottom (its tip chamfered there), the collar, the rod in the sleeve, its head in the housing */
  cam:f=>{const [sc,cm]=f.holes,m=f.mates[0],B=FITTINGS.cam.body,T=B.thread,H=B.head,S=B.sleeve,st=(k,x)=>({k,mat:'fitSteel',on:'into',in:true,...x});
    const L=m?m.depth-1:0,tp=threadProf(L,T.core,T.d,T.pitch).map(([t,d])=>[L-t,d]).reverse(),C=B.cross,X=H.cross,e=H.at+H.len;
    return [holeCyl(cm,0,B.cap,cm.d,{k:'case',mat:'fitSteel',on:'part',in:true,n:24,cross:[C.d,C.w,C.diag]}),crossCyl(cm,0,C.depth,C,'part'),
      holeCyl(cm,B.cap,B.case,cm.d,{k:'wall',mat:'fitSteel',on:'part',in:true,n:24,tube:cm.d-2*B.wall,open:[sc.ax,-sc.s,B.open]}),
      ...(m?[holeCyl(sc,-L,0,T.d,st('thread',{n:12,cut:T.core,prof:tp}))]:[]),holeCyl(sc,0,B.collar.len,B.collar.d,st('collar')),
      holeCyl(sc,B.collar.len,H.at,B.rod,st('rod',{n:12})),holeCyl(sc,S.at,S.at+S.len,S.d,st('sleeve',{mat:'fitPlastic',n:12})),
      holeCyl(sc,H.at,e,H.d,st('head',{prof:roundProf(H.len,H.d,H.under,H.top),cross:[X.d,X.w],far:true})),
      {...crossCyl(sc,e,e-X.depth,X,'into'),k:'headSocket',in:true}];},
  /* its head sunk flush into the other board's far face, a hexagonal socket on it (socketCyl); under it, in the through hole, a flare from the hole's Ø
     down to the neck; its neck on through that board (to the end the taper to the thread's core), its thread on into the end (its core in
     the end's hole, its fins cut their way: threadProf). No other board: its head alone, its thread from under it */
  confirmat:f=>{const h=f.holes[0],m=f.mates[0],t=m?m.depth:0,M=FITTINGS.confirmat.mate[0],B=FITTINGS.confirmat.body,T=B.len-(m?t:M.sink);
    const hd=m?M.sink+B.flare:M.sink,L=t-hd;
    return [holeCyl(h,-t,hd-t,M.head,{k:'head',mat:'fitSteel',on:'into',in:true,socket:B.socket,
        ...m?{prof:[[0,M.head],[M.sink,M.head],[M.sink,m.d],[hd,B.neck]]}:{}}),socketCyl(h,-t,M.sink,B.socket),
      ...(m?[holeCyl(h,hd-t,0,B.neck,{k:'neck',mat:'fitSteel',on:'into',in:true,prof:[[0,B.neck],[L-B.taper,B.neck],[L,B.core]]})]:[]),
      holeCyl(h,m?0:M.sink,B.len-t,B.thread,{k:'thread',mat:'fitSteel',on:'into',in:true,n:12,cut:B.core,prof:threadProf(T,B.core,B.thread,B.pitch)})];},
  glide:f=>glideShape(f.at[0],f.at[2]),   // the puck and the nail (glideShape), no hole
  // the puck and the pin (footShape); the insert from the board's face in, threaded (its core in the hole, its tip chamfered)
  foot:f=>{const h=f.holes[0],I=FITTINGS.foot.body.insert;
    return [...footShape(f.at[0],f.at[2],f.turn,f.at[1]),
      holeCyl(h,0,I.len,I.d,{k:'insert',mat:'fitSteel',on:'part',in:true,n:16,cut:I.core,prof:threadProf(I.len,I.core,I.d,I.pitch)})];},
  hinge:f=>{const {door,side}=hingeShape(f);return [...door,...side];},
  /* the sleeve (its head on the far face of the board it is given for; knurled under it: faceted, within the hole) through that board, into
     the other; the screw (its head on the other's far face) into the sleeve, threaded (threadProf); on the face of each head a cross
     (crossCyl). No other board:
     the sleeve alone, through its own */
  connector:f=>{const h=f.holes[0],t=f.mates[0]?f.mates[0].depth:0,hd=FITTINGS.connector.holes[0].head,B=FITTINGS.connector.body,s0=t?B.gap-t:0;
    const C=B.cross,X=[C.d,C.w],e=h.depth+B.head,s=-t-B.head;
    return [holeCyl(h,s0,h.depth-B.knurl,h.d,{k:'sleeve',mat:'fitSteel',on:'part',in:true}),
      holeCyl(h,h.depth-B.knurl,h.depth,h.d,{k:'knurl',mat:'fitSteel',on:'part',in:true,n:8}),
      holeCyl(h,h.depth,e,hd,{k:'head',mat:'fitSteel',on:'part',cross:X,far:true}),crossCyl(h,e,e-C.depth,C,'part'),
      ...t?[holeCyl(h,-t,B.screw-t,B.d,{k:'screw',mat:'fitSteel',on:'into',in:true,n:12,
        prof:threadProf(B.screw,B.thread.core,B.d,B.thread.pitch,B.thread.fin)}),holeCyl(h,s,-t,hd,{k:'screwHead',mat:'fitSteel',on:'into',cross:X}),
        crossCyl(h,s,s+C.depth,C,'into')]:[]];},
};
// fitting f of the list fits → its bodies (FIT_SHAPE; a kind without one — none)
const fittingShape=(f,fits)=>FIT_SHAPE[f.id]?FIT_SHAPE[f.id](f,fits):[];
// a body as a mesh of material mat (three.js: a cylinder stands along y — turned onto x or z; one with a profile — its triangles: bodyTris)
function bodyMesh(b,mat){
  if(b.prof)return new THREE.Mesh(bodiesGeo([b]),mat);
  if(b.kind==='box'){const m=new THREE.Mesh(new THREE.BoxGeometry(...b.box.map(([a,c])=>(c-a)*MM)),mat);
    m.position.set(...b.box.map(([a,c])=>(a+c)/2*MM));return m;}
  const r=b.d/2*MM,m=new THREE.Mesh(new THREE.CylinderGeometry(r,r,b.len*MM,b.n||16),mat);
  m.position.set(...holeGo(b.at,[b.ax,b.s],b.len/2).map(v=>v*MM));
  if(b.ax==='x')m.rotation.z=Math.PI/2;else if(b.ax==='z')m.rotation.x=Math.PI/2;else m.rotation.y=b.turn||0;
  return m;}
/* a body's triangles (fitMesh): positions and normals, flat lists (mm, room axes) — a box flat, a cylinder round on its sides (a hexagon,
   any of 8 sides or fewer, or b.flat — flat); each triangle turned to face its normal; at — how far each point is off (none: [0, 0, 0]). A cylinder's —
   made once for its shape (CYL_TRIS: about its end's middle), off by its end's middle (the cabinet is built over and over: its fittings the same).
   As typed arrays (triArrays), with the box of its points (lo, hi: each axis, before at) */
const CYL_TRIS=new Map();
const triArrays=({P,N})=>{const lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];
  for(let i=0;i<P.length;i++){const j=i%3;if(P[i]<lo[j])lo[j]=P[i];if(P[i]>hi[j])hi[j]=P[i];}
  return {P:Float64Array.from(P),N:Float32Array.from(N),lo,hi};};
function bodyTris(b){
  if(b.kind==='box')return {...triArrays(shapeTris(b)),at:[0,0,0]};
  const key=JSON.stringify([b.ax,b.s,b.len,b.d,b.n,b.flat,b.turn,b.prof,b.socket,b.cross,b.far,b.arm,b.diag,b.tube,b.open]);let c=CYL_TRIS.get(key);
  if(!c)CYL_TRIS.set(key,c=triArrays(shapeTris({...b,at:[0,0,0]})));
  return {...c,at:b.at};}
function shapeTris(b){
  const P=[],N=[],J=[0,1,2];
  const tri=(ps,ns,f)=>{const [a,c,d]=ps,u=J.map(j=>c[j]-a[j]),v=J.map(j=>d[j]-a[j]),x=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];
    (x[0]*f[0]+x[1]*f[1]+x[2]*f[2]<0?[0,2,1]:[0,1,2]).forEach(i=>{P.push(...ps[i]);N.push(...ns[i]);});};
  const quad=(ps,ns,f)=>{tri([ps[0],ps[1],ps[2]],[ns[0],ns[1],ns[2]],f);tri([ps[0],ps[2],ps[3]],[ns[0],ns[2],ns[3]],f);};
  if(b.kind==='box'){const B=b.box;
    J.forEach(i=>[0,1].forEach(e=>{const j=(i+1)%3,k=(i+2)%3,n=[0,0,0];n[i]=e?1:-1;
      const c=(u,v)=>{const p=[0,0,0];p[i]=B[i][e];p[j]=B[j][u];p[k]=B[k][v];return p;};
      quad([c(0,0),c(1,0),c(1,1),c(0,1)],[n,n,n,n],n);}));
    return {P,N};}
  const i='xyz'.indexOf(b.ax),j=(i+1)%3,k=(i+2)%3,n=b.n||16,flat=b.flat??n<=8,up=[0,0,0];up[i]=b.s;
  const dn=up.map(v=>-v),pr=b.prof||[[0,b.d],[b.len,b.d]],mid=h=>holeGo(b.at,[b.ax,b.s],h);
  const rad=a=>{const v=[0,0,0];v[j]=Math.cos(a);v[k]=Math.sin(a);return v;};
  const pt=(a,h,r)=>{const v=rad(a),p=mid(h);p[j]+=r*v[j];p[k]+=r*v[k];return p;};
  // a side's normal: out (v), tilted as its radius goes (dr over dh along the axis)
  const tilt=(v,dr,dh)=>{const l=Math.hypot(dr,dh);return v.map((x,q)=>(x*dh-up[q]*dr)/l);};
  const [h0,d0]=pr[0],[h1,d1]=pr[pr.length-1],T=b.turn||0;
  // a point [u, v] across at h along it (turned by T)
  const at2=([u,v],h)=>{const c=Math.cos(T),s=Math.sin(T),p=mid(h);p[j]+=u*c-v*s;p[k]+=u*s+v*c;return p;};
  /* a cross (arm): its sides — a face each, out; its ends — a fan from the middle (it is seen whole from there). Done */
  if(b.arm){const O=crossOutline(b.d,b.arm,b.diag),c0=mid(0),c1=mid(b.len);
    O.forEach((p,q)=>{const r=O[(q+1)%O.length],f=[0,0,0],e=[r[0]-p[0],r[1]-p[1]],l=Math.hypot(...e),u=e[1]/l,v=-e[0]/l;
      f[j]=u*Math.cos(T)-v*Math.sin(T);f[k]=u*Math.sin(T)+v*Math.cos(T);
      quad([at2(p,0),at2(r,0),at2(r,b.len),at2(p,b.len)],[f,f,f,f],f);
      tri([c0,at2(p,0),at2(r,0)],[dn,dn,dn],dn);tri([c1,at2(p,b.len),at2(r,b.len)],[up,up,up],up);});
    return {P,N};}
  /* a tube (tube: its inside Ø) open on one side (open: [ax, s, w] — the way it faces, across its axis, w wide; the cut's faces parallel
     to that way): its outside and inside round, its ends rings, its cut's two faces. Done */
  if(b.tube){const [oa,os,w]=b.open,oi='xyz'.indexOf(oa),a0=Math.atan2(oi===k?os:0,oi===j?os:0),R=[b.d/2,b.tube/2],g=R.map(r=>Math.asin(w/2/r));
    const m=Math.ceil(n*(1-g[0]/Math.PI)),an=(e,l)=>a0+g[e]+l*(2*Math.PI-2*g[e]),L=b.len;
    for(let q=0;q<m;q++){const l0=q/m,l1=(q+1)/m,o0=an(0,l0),o1=an(0,l1),i0=an(1,l0),i1=an(1,l1);
      const no=[rad(o0),rad(o1)],ni=[rad(i0),rad(i1)].map(v=>v.map(x=>-x));
      quad([pt(o0,0,R[0]),pt(o1,0,R[0]),pt(o1,L,R[0]),pt(o0,L,R[0])],[no[0],no[1],no[1],no[0]],rad((o0+o1)/2));
      quad([pt(i0,0,R[1]),pt(i1,0,R[1]),pt(i1,L,R[1]),pt(i0,L,R[1])],[ni[0],ni[1],ni[1],ni[0]],rad((i0+i1)/2).map(x=>-x));
      [[0,dn],[L,up]].forEach(([h,f])=>quad([pt(o0,h,R[0]),pt(o1,h,R[0]),pt(i1,h,R[1]),pt(i0,h,R[1])],[f,f,f,f],f));}
    [[0,-1],[1,1]].forEach(([l,e])=>{const f=rad(a0+e*Math.PI/2),o=an(0,l),i=an(1,l);
      quad([pt(i,0,R[1]),pt(o,0,R[0]),pt(o,L,R[0]),pt(i,L,R[1])],[f,f,f,f],f);});
    return {P,N};}
  const hole=b.socket?hexOutline(b.socket):b.cross?crossOutline(...b.cross):null,he=b.far?h1:h0,hd=b.far?d1:d0,hn=b.far?up:dn;
  for(let q=0;q<n;q++){const a0=(b.turn||0)+2*Math.PI*q/n,a1=a0+2*Math.PI/n,m=rad((a0+a1)/2);
    pr.slice(1).forEach(([hb,db],w)=>{const [ha,da]=pr[w],ra=da/2,rb=db/2;
      if(hb-ha>1e-9){if(ra||rb){const dr=rb-ra,dh=hb-ha,n0=tilt(flat?m:rad(a0),dr,dh),n1=tilt(flat?m:rad(a1),dr,dh);
        quad([pt(a0,ha,ra),pt(a1,ha,ra),pt(a1,hb,rb),pt(a0,hb,rb)],[n0,n1,n1,n0],tilt(m,dr,dh));}}
      else if(rb!==ra){const f=rb>ra?dn:up;quad([pt(a0,ha,ra),pt(a1,ha,ra),pt(a1,ha,rb),pt(a0,ha,rb)],[f,f,f,f],f);}});   // a step: a ring
    if(d1&&!(hole&&b.far))tri([mid(h1),pt(a0,h1,d1/2),pt(a1,h1,d1/2)],[up,up,up],up);
    if(d0&&!(hole&&!b.far))tri([mid(h0),pt(a1,h0,d0/2),pt(a0,h0,d0/2)],[dn,dn,dn],dn);}
  if(hole){const r=hd/2,st=2*Math.PI/n,TAU=2*Math.PI;
    /* its end (first; far: last) a ring from its rim (on its sides' chords) in to the outline (from its turn): by the rim's angles and the
       outline's corners — between two the outline straight (one of its sides), where a ray from the middle meets it (it is seen whole
       from there: a hexagon, a cross) */
    const as=[...[...Array(n)].map((_,q)=>q*st),...hole.map(([u,v])=>(Math.atan2(v,u)+TAU)%TAU)].sort((x,y)=>x-y).filter((a,q,A)=>!q||a-A[q-1]>1e-9);
    as.push(TAU);
    const rim=a=>{const q=Math.min(n-1,Math.floor(a/st+1e-9)),u=(a-q*st)/st,p0=pt(T+q*st,he,r),p1=pt(T+(q+1)*st,he,r);return p0.map((v,i)=>v+(p1[i]-v)*u);};
    const ray=a=>{const c=Math.cos(a),s=Math.sin(a);let m=Infinity;
      hole.forEach((p,q)=>{const e=hole[(q+1)%hole.length].map((x,i)=>x-p[i]),D=c*e[1]-s*e[0];if(Math.abs(D)<1e-12)return;
        const t=(p[0]*e[1]-p[1]*e[0])/D,u=(p[0]*s-p[1]*c)/D;if(u>-1e-9&&u<1+1e-9&&t>1e-9)m=Math.min(m,t);});
      return at2([m*c,m*s],he);};
    for(let q=0;q+1<as.length;q++){const a0=as[q],a1=as[q+1];quad([rim(a0),rim(a1),ray(a1),ray(a0)],[hn,hn,hn,hn],hn);}}
  return {P,N};}
/* bodies bs as one geometry (scene units); q — a board (fitMesh): each point from its middle, one on a face plane of it FIT_OUT out of it
   (none: as it is) */
function bodiesGeo(bs,q){
  const ts=bs.map(bodyTris),P=new Float32Array(ts.reduce((s,t)=>s+t.P.length,0)),N=new Float32Array(P.length);
  const lo=q?[q.x0,q.y0,q.z0]:[NaN,NaN,NaN],hi=q?[q.x1,q.y1,q.z1]:lo,c=q?lo.map((v,j)=>(v+hi[j])/2):[0,0,0];
  let o=0;const abs=Math.abs,S=MM,F=FIT_OUT,E=1e-6,[l0,l1,l2]=lo,[h0,h1,h2]=hi,[c0,c1,c2]=c;   // (locals: in the loop over every point)
  ts.forEach(t=>{const p=t.P,[a0,a1,a2]=t.at;N.set(t.N,o);
    // the axes its box reaches a face plane of the board on (only there a point of it may be moved out: most — none, or one)
    const [f0,f1,f2]=[0,1,2].map(j=>{const u=t.lo[j]+t.at[j],w=t.hi[j]+t.at[j];return (u<lo[j]+E&&w>lo[j]-E)||(u<hi[j]+E&&w>hi[j]-E);});
    for(let i=0;i<p.length;i+=3){let x=p[i]+a0,y=p[i+1]+a1,z=p[i+2]+a2;
      if(f0){if(abs(x-l0)<E)x-=F;else if(abs(x-h0)<E)x+=F;}
      if(f1){if(abs(y-l1)<E)y-=F;else if(abs(y-h1)<E)y+=F;}
      if(f2){if(abs(z-l2)<E)z-=F;else if(abs(z-h2)<E)z+=F;}
      P[o+i]=(x-c0)*S;P[o+i+1]=(y-c1)*S;P[o+i+2]=(z-c2)*S;}
    o+=p.length;});
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));return g;}
/* bodies bs of one material as one mesh in board q's (from its middle); userData.fits — the bodies; no clicks on it (the board's). A point
   on a face plane of the board FIT_OUT out of it (a confirmat's head, a cam's housing flush with it: drawn over it — as a hole's mouth, no
   depth offset, which far off grows and lets what is inside the board show through) */
const FIT_OUT=.5;
function fitMesh(bs,mat,q){
  const m=new THREE.Mesh(bodiesGeo(bs,q),mat);m.userData.fits=bs;m.raycast=()=>{};return m;}
