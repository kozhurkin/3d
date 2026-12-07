/* ---------- parts → meshes ---------- */
/* a cabinet's parts (mm) and the way to add one to them: add(name, mat, x0, x1, y0, y1, z0, z1, extra) → the part;
   unit(u, name): a carcass — what is made and put up as one piece (the part's u: «Раскладка», the .b3d export's block) — every part added
   after it is of it, till the next (none before: no u). Its name with it the first time (a carcass with no name, or named twice otherwise —
   an error); back to it later — unit(u). units: [[u, name]], each with its first part, in the order those came (the heaps', the blocks';
   one with no parts — none there: a cabinet's optional piece not made); fits: its fittings (fitter, hingeCups, hingeHang, placeFeet put
   each there; the board each is given for — fitOwners, when it is built) */
function partList(){const parts=[],fits=[],units=[],names=new Map();let unit;
  const named=(u,name)=>{const k=names.get(u);
    if(k==null&&name==null)throw new Error(`Корпус «${u}» без имени: в первый раз — unit(u, имя)`);
    if(k!=null&&name!=null&&k!==name)throw new Error(`Корпус «${u}» уже назван «${k}», не «${name}»`);
    if(k==null)names.set(u,name);unit=u;};
  const add=(name,mat,x0,x1,y0,y1,z0,z1,extra)=>{const o=Object.assign({name,mat,x0,x1,y0,y1,z0,z1},extra||{});parts.push(o);
    if(unit!==undefined){o.u=unit;if(!units.some(([v])=>v===unit))units.push([unit,names.get(unit)]);}return o;};
  return [parts,add,named,fits,units];}
// the grain of a board: a front's (not a plinth's) runs up (axis 1) whatever its sizes; undefined — along its longest side (board)
const frontGrain=p=>p.mat==='front'&&!/Цоколь/.test(p.name)?1:undefined;
/* a board's sizes (mm) as everything that cuts, draws, bands or exports it takes them: s — along x, y, z; t — the axis across it (the
   least: its thickness), thick; L, B — its length and width (its two other sizes, the greater first); grain — the axis its pattern runs
   along (frontGrain, else its longest side) */
const board=p=>{const s=[p.x1-p.x0,p.y1-p.y0,p.z1-p.z0],t=s.indexOf(Math.min(...s)),[L,B]=s.filter((_,k)=>k!==t).sort((a,b)=>b-a);
  return {s,t,thick:s[t],L,B,grain:frontGrain(p)??s.indexOf(Math.max(...s))};};
// cabinet fronts open to DMAX; a door turns on its holder (pivot, side hinge), tilts (hinge B/F/U: axis x, s: its way) or slides (S: axis z);
// follow(a), if it has one, moves what goes with it (axis 'none': only that)
const DMAX=1.45;
/* how a front opens — the one place that says it (buildParts turns it so, bandEdges bands it as a door, the .b3d export animates it so):
   → {kind: 'turn' | 'slide', a, b — its axis, mm, room axes}, or null (a fixed one). A turning one turns about the line from a to b, opening
   by the right-hand rule (as three.js turns, and Bazis' Anim: B3D_FORMAT.md §5); a sliding one goes from a to b. From the part's own
   shorthand: hinge L, R — about its hinge-side edge at its outer face (z1); pivot {x, z, s} — about there, s: its way (+1: as about +Y);
   B — tilts forward about a line 50 above its bottom, 40 behind its back face (the appliance's door behind the decor front); F — forward
   about its lower front edge; U — up about its upper front edge; S — slides out (+z) travel mm */
function doorAxis(p){
  if(p.mat!=='front')return null;
  const turn=(a,b,s)=>({kind:'turn',a:s<0?b:a,b:s<0?a:b}),{x0,x1,y0,y1,z0,z1}=p;
  if(p.pivot){const {x,z,s}=p.pivot;return turn([x,y0,z],[x,y1,z],s);}
  switch(p.hinge){
    case 'L':return turn([x0,y0,z1],[x0,y1,z1],-1);
    case 'R':return turn([x1,y0,z1],[x1,y1,z1],1);
    case 'B':return turn([x0,y0+50,z0-40],[x1,y0+50,z0-40],1);
    case 'F':return turn([x0,y0,z1],[x1,y0,z1],1);
    case 'U':return turn([x0,y1,z1],[x1,y1,z1],-1);
    case 'S':{const x=(x0+x1)/2,y=(y0+y1)/2;return {kind:'slide',a:[x,y,z1],b:[x,y,z1+p.travel]};}
  }
  return null;
}
function turnDoor(d){if(d.axis==='x')d.g.rotation.x=d.s*d.a;else if(d.axis==='z')d.g.position.z=d.a/DMAX*d.travel;else if(d.axis!=='none')d.g.rotation.y=d.s*d.a;if(d.follow)d.follow(d.a);}

/* ---------- edge banding (кромка) of LDSP boards: BAND mm thick, within the board's size (makeMats({band})) ----------
   Along each banded edge a strip as thick as the board: at a corner with the next banded edge mitred at 45° (in the board's plane),
   at an edge left bare cut square, flush with it; its two long edges bevelled BAND_BEVEL off the faces toward the board (the trimmer's
   cut: flush with the face where it meets the board, BAND·tan BAND_BEVEL short of it outside) */
const BAND=.8,BAND_BEVEL=15;
// which edges a board has banded: [lo, hi] (1 or 0) along x, y, z, none across its face (thin); p.band: the edges named ('x0', 'z1'…), else all
const bandSides=(p,thin)=>[0,1,2].map(k=>k===thin?[0,0]:[0,1].map(j=>!p.band||p.band.includes('xyz'[k]+j)?1:0));
// does the union of rectangles rs [u0, u1, v0, v1] cover R all over (what is left out narrower than half a mm: covered)?
function rectsCover(R,rs){
  rs=rs.map(r=>[Math.max(r[0],R[0]),Math.min(r[1],R[1]),Math.max(r[2],R[2]),Math.min(r[3],R[3])]).filter(r=>r[1]>r[0]&&r[3]>r[2]);
  const cuts=i=>[...new Set([R[i],R[i+1],...rs.flatMap(r=>[r[i],r[i+1]])])].filter(v=>v>=R[i]&&v<=R[i+1]).sort((a,b)=>a-b);
  const us=cuts(0),vs=cuts(2),mids=a=>a.slice(1).map((v,i)=>[v-a[i],(v+a[i])/2]).filter(([d])=>d>=.5).map(([,m])=>m);
  return mids(us).every(u=>mids(vs).every(v=>rs.some(r=>r[0]<=u&&u<=r[1]&&r[2]<=v&&v<=r[3])));
}
/* the edges of a room's LDSP boards (carcass, front) that are banded: p.band, the edges named ('x0', 'z1'…, bandSides). An edge is left bare
   only when other LDSP boards against it (touching it; not a door: it opens) hide it all over — one to a wall, the floor, the ceiling, a door's
   frame is banded. A door (hinge, pivot) has all four. A board with q.bandSet (the edges named) has those; q.bandAdd: those too, by the rule
   or not; q.bandOff: not those */
function bandEdges(parts){
  const K='xyz',ldsp=q=>q.mat==='carcass'||q.mat==='front',door=q=>!!doorAxis(q),span=(q,k)=>[q[K[k]+'0'],q[K[k]+'1']];
  parts.forEach(q=>{
    if(!ldsp(q))return;
    const {t}=board(q),ax=[0,1,2].filter(k=>k!==t);
    q.band=[];if(q.bandSet){q.band=q.bandSet.slice();return;}
    ax.forEach((k,i)=>{const o=ax[1-i],a=K[k];[0,1].forEach(j=>{
      // the boards against its edge j along a: from it out, starting within half a mm of it
      const c=q[a+j],by=r=>j?r[a+'0']>=c-.5&&r[a+'0']<=c+.5&&r[a+'1']>c:r[a+'1']<=c+.5&&r[a+'1']>=c-.5&&r[a+'0']<c;
      const hid=parts.filter(r=>r!==q&&ldsp(r)&&!door(r)&&by(r)).map(r=>[...span(r,o),...span(r,t)]);
      if(door(q)||!rectsCover([...span(q,o),...span(q,t)],hid))q.band.push(a+j);});});
    const add=q.bandAdd||[],off=q.bandOff||[];
    if(add.length||off.length)q.band=['x0','x1','y0','y1','z0','z1'].filter(e=>(q.band.includes(e)||add.includes(e))&&!off.includes(e));
  });
}
/* the strips of a board of sizes s (m, its middle at 0; t: the axis across its face; sides: bandSides; e: the band's thickness, m):
   each face of a strip flat (its own vertices), the inner one (against the board) left out; u, v as boxGeo's (RU × RV a unit), the
   grain along the strip. tile: decorTile of its finish — each strip cut from inside one picture, as a board (boxGeo): its place on it at
   random (by seed) within what is left over, one longer than the picture from its edge; none — anywhere within a unit */
function bandGeo(s,t,sides,e,seed,tile){
  const h=s.map(v=>v/2),d=e*Math.tan(BAND_BEVEL*Math.PI/180),r=rng(seed),P=[],N=[],U=[];
  const sub=(a,b)=>a.map((v,i)=>v-b[i]),dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
  const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
  // a flat face of four corners in order round it, turned away from mid (the strip's middle); u along axis ua, v along va
  const quad=(q,mid,ua,va)=>{
    let n=cross(sub(q[1],q[0]),sub(q[2],q[0]));const c=q.reduce((m,v)=>m.map((x,i)=>x+v[i]/4),[0,0,0]);
    if(dot(n,sub(c,mid))<0){q=[q[0],q[3],q[2],q[1]];n=n.map(v=>-v);}
    const l=Math.hypot(...n);n=n.map(v=>v/l);
    [0,1,2,0,2,3].forEach(i=>{P.push(...q[i]);N.push(...n);U.push(q[i][ua]/RU,q[i][va]/RV);});
  };
  // the strip whose u, v start at U[i0]: moved to its place on the picture
  const place=i0=>{
    const c=j=>U.filter((_,i)=>i>=i0&&i%2===j),lo=[0,1].map(j=>Math.min(...c(j))),w=[0,1].map(j=>Math.max(...c(j))-lo[j]);
    const of=[0,1].map(j=>r()*(tile?Math.max(0,tile[j]-w[j]):1)-lo[j]);
    for(let i=i0;i<U.length;i++)U[i]+=of[i%2];
  };
  const ax=[0,1,2].filter(k=>k!==t);
  ax.forEach((k,i)=>{const o=ax[1-i];[0,1].forEach(j=>{if(!sides[k][j])return;const sg=j?1:-1,mid=[0,0,0],i0=U.length;mid[k]=sg*(h[k]-e/2);
    // its corner w out (0: on the board, 1: outside), on face ts (±1), at end le (±1)
    const pt=(w,ts,le)=>{const v=[0,0,0];v[k]=sg*(h[k]-e+w*e);v[t]=ts*(h[t]-w*d);v[o]=le*(sides[o][le>0?1:0]?h[o]-e+w*e:h[o]);return v;};
    quad([pt(1,-1,-1),pt(1,1,-1),pt(1,1,1),pt(1,-1,1)],mid,t,o);   // outside
    [-1,1].forEach(ts=>quad([pt(0,ts,-1),pt(1,ts,-1),pt(1,ts,1),pt(0,ts,1)],mid,k,o));   // the bevels
    [-1,1].forEach(le=>quad([pt(0,-1,le),pt(1,-1,le),pt(1,1,le),pt(0,1,le)],mid,k,t));   // the ends: mitred or square
    place(i0);});});
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));
  g.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));g.addGroup(0,P.length/3,0);
  return g;
}
/* one board of a cabinet as a mesh, its middle at 0 (m): the finish on its faces, the end faces and their lines. seed: its grain
   (partSeeder). Its holes (p.holes: {at: the mouth's middle on a face, mm, room axes; ax: 'x'/'y'/'z' and s: ±1 — the way into the board;
   d, depth, mm; through}) — dark cylinders as deep as they go, a hair out of the face (a through one: of both) so the mouth shows. buildParts places it; a room's
   «Раскладка» (roomLayout) lays it on the floor */
function partMesh(p,mats,seed){
  const b=board(p),s=b.s.map(v=>v*MM),thin=b.t,cx=(p.x0+p.x1)/2*MM,cz=(p.z0+p.z1)/2*MM;
  const hole=p.hole&&[p.hole[0]*MM-cx,p.hole[1]*MM-cx,p.hole[2]*MM-cz,p.hole[3]*MM-cz];   // a cut-out through its top (mm, room axes)
  // edge banding (mats.band): the board under it smaller by its thickness on each banded edge, its size with the band as the part's
  const sides=mats.band&&!hole&&(p.mat==='carcass'||p.mat==='front')&&bandSides(p,thin),band=sides&&sides.flat().some(v=>v)?sides:null,e=band&&mats.band*MM;
  const cs=band?s.map((v,k)=>v-e*(band[k][0]+band[k][1])):s,off=band?band.map(([lo,hi])=>e*(lo-hi)/2):null;
  const geo=boxGeo(...cs,seed,b.grain,hole,decorTile(mats[p.mat]));   // (the grain of the part's sizes, not of the board under the band)
  if(off&&off.some(v=>v))geo.translate(...off);
  /* its end faces: the finish's (set off by applyContrast); a banded board's bare ones the chipboard's (mats.chip), those under the band
     the band's (far off the depth buffer cannot tell them from the band 0.8 mm out: of one colour, nothing shows through). Faces px, nx, py… */
  const end=i=>!sides?mats[p.mat+'End']:band&&band[i>>1][1-i%2]?mats[p.mat+'End']:mats.chip;
  const mesh=new THREE.Mesh(geo,[0,1,2,3,4,5].map(i=>i>>1===thin?mats[p.mat]:end(i)));
  mesh.castShadow=mesh.receiveShadow=true;mesh.userData.part=p;
  // its outline: the board's own (a banded one's: under the band; along the band its edges are the band's lines, on the bevels, not off them)
  const l=new THREE.LineSegments(new THREE.EdgesGeometry(mesh.geometry),mats[p.mat+'Line']);l.raycast=()=>{};mesh.add(l);
  if(band){const b=new THREE.Mesh(bandGeo(s,thin,band,e,seed,decorTile(mats[p.mat])),[mats[p.mat+'End']]);b.castShadow=b.receiveShadow=true;b.userData.band=true;b.raycast=()=>{};mesh.add(b);
    // its lines: every edge of its strips (its joints with the board, its mitres, its bevels), as the board's joint lines
    const bl=new THREE.LineSegments(new THREE.EdgesGeometry(b.geometry),mats[p.mat+'Line']);bl.userData.bandLine=true;bl.raycast=()=>{};b.add(bl);}
  const c=[cx,(p.y0+p.y1)/2*MM,cz],AX=['x','y','z'];
  (p.holes||[]).forEach(h=>{
    const k=AX.indexOf(h.ax),o=new THREE.Mesh(new THREE.CylinderGeometry(h.d/2*MM,h.d/2*MM,(h.depth+(h.through?1:.5))*MM,16),mats.hole);
    const q=h.at.map((v,j)=>v*MM-c[j]+(j===k?h.s*(h.through?h.depth:h.depth-.5)/2*MM:0));o.position.set(...q);
    if(h.ax==='x')o.rotation.z=Math.PI/2;else if(h.ax==='z')o.rotation.x=Math.PI/2;
    o.userData.hole=h;o.raycast=()=>{};mesh.add(o);
  });
  return mesh;
}
/* c: computeParts() of a room; prev: the doors of the previous build (by key they keep how open they were);
   open: how new doors start. Returns the group (room axes, mm → m) and its doors */
function buildParts(c,mats,{prev=[],open=false}={}){
  const model=new THREE.Group(),doors=[],slideHolders={},partSeed=partSeeder(),prevDoors={},meshOf=new Map();
  prev.forEach(d=>prevDoors[d.key]=d);
  const door=(g,extra)=>{const key=extra.key,pd=prevDoors[key];
    const d=Object.assign({g,a:pd?pd.a:0,t:pd?pd.t:(open?DMAX:0),last:pd&&pd.last,max:DMAX},extra);turnDoor(d);doors.push(d);};
  c.parts.forEach(p=>{
    const cx=(p.x0+p.x1)/2*MM,cy=(p.y0+p.y1)/2*MM,cz=(p.z0+p.z1)/2*MM,mesh=partMesh(p,mats,partSeed(p));meshOf.set(p,mesh);
    if(p.mat==='front'){
      const holder=new THREE.Group(),key=p.name+'|'+doors.length,ax=doorAxis(p);
      if(ax&&ax.kind==='slide'){
        // pull-out drawer: the front and the drawer box (inSlide) slide forward together
        mesh.position.set(cx,cy,cz);slideHolders[p.slide]=holder;
        door(holder,{s:1,axis:'z',travel:(ax.b[2]-ax.a[2])*MM,key});
      }else if(ax){
        /* the holder on the axis (where it crosses the plane across it through 0: a vertical one at the floor), the front turning in it about
           the axis' line — about y (a side-hung door, one on a pivot) or x (a flap, a lift-up front, the dishwasher's door); s: the axis' way */
        const d=ax.b.map((v,k)=>v-ax.a[k]),k=d.findIndex(v=>v),h=ax.a.map((v,j)=>j===k?0:v*MM);
        holder.position.set(...h);mesh.position.set(cx-h[0],cy-h[1],cz-h[2]);
        door(holder,Object.assign({s:Math.sign(d[k]),key},k===0?{axis:'x'}:{}));
      }else mesh.position.set(cx,cy,cz);
      if(p.hinge==='B'){ const dw=(p.x1-p.x0)*MM,dh=(p.y1-p.y0)*MM;   // appliance door behind the decor front
        const ad=new THREE.Mesh(new THREE.BoxGeometry(dw-.006,dh-.01,.04),mats.dishDoor);
        ad.position.set(cx,dh/2-.05,.02);ad.castShadow=true;holder.add(ad);
        const pn=new THREE.Mesh(new THREE.BoxGeometry(dw-.06,dh-.08,.004),mats.dishPanel);
        pn.position.set(cx,dh/2-.05,-.002);holder.add(pn);ad.userData.door=pn.userData.door=holder.userData.ownDoor=true; }   // «Без фасадов» takes off the front, not the door
      holder.add(mesh);holder.userData.front=true;model.add(holder);
    }else{mesh.position.set(cx,cy,cz);(p.inSlide&&slideHolders[p.inSlide]||model).add(mesh);}
  });
  // adjustable feet (hexagonal, 16 mm across the flats) under floor-standing cabinets; not part of the panel cut list. A foot [x, z, turn]: its puck
  // turned that much about the vertical (radians; none — a corner toward the back and the front)
  /* black plastic hexagonal puck 16 mm across the flats (8 from its middle: a foot 8 in from a face, turned a flat to it, stays within;
     ≈18.5 across the corners), 5 high, on the floor + M6 steel pin screwed into its insert in the panel edge (footShape: threaded) */
  if(c.FL>0)(c.feet||[]).forEach(([x,z,turn])=>footShape(x,z,turn,c.FL).forEach(b=>{const m=bodyMesh(b,mats[b.mat]);
    if(b.k==='puck')m.castShadow=true;m.userData.foot=b.k;model.add(m);}));
  /* the fittings (c.fits: fittingShape) in the boards their bodies go with (a door's with it), a mesh of each material (userData.fit); every
     hole of the boards is a fitting's (tt.joints) — hidden: the fitting is there instead (the laid-out boards keep theirs: roomLayout;
     the room's «Фурнитура» off — the holes instead: roomKit, applyVisibility). One that holds a front on from a carcass board (its other
     board a front, not glued in: FITTINGS) goes with the front: its bodies in the carcass board a mesh of their own, they and its holes
     there userData.offFront (the fronts off: off — its holes instead, as before the front came: applyVisibility) */
  if(c.fits){const by=new Map(),offHoles=new Set();
    meshOf.forEach(m=>m.children.forEach(o=>{if(o.userData.hole)o.visible=false;}));
    c.fits.forEach(f=>{const off=!!f.into&&f.into.mat==='front'&&f.part.mat!=='front'&&!FITTINGS[f.id].glued;if(off)f.holes.forEach(h=>offHoles.add(h));
      fittingShape(f,c.fits).forEach(b=>{const q=f[b.on];if(b.apart||!meshOf.has(q))return;const x=off&&q===f.part,key=b.mat+(x?'|off':'');
        const k=by.get(q)||by.set(q,new Map()).get(q);(k.get(key)||k.set(key,{mat:b.mat,off:x,bs:[]}).get(key)).bs.push(b);});});
    by.forEach((k,q)=>k.forEach(({mat,off,bs})=>{const m=fitMesh(bs,mats[mat],q);m.userData.fit=true;if(off)m.userData.offFront=true;meshOf.get(q).add(m);}));
    meshOf.forEach(m=>m.children.forEach(o=>{if(o.userData.hole&&offHoles.has(o.userData.hole))o.userData.offFront=true;}));}
  return {model,doors};
}
