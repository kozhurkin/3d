/* ---------- furniture: what every cabinet set shares ----------
   Decor textures (decors.js), panel geometry with the grain along the panel, materials and their finishes,
   cabinet parts → meshes with fronts on holders that open. Rooms (js/rooms/<room>/, js/rooms/hall.js) call these with their own parts and finishes. */

/* ---------- wood texture: generic procedural oak (straight grain) or photo decor ---------- */
function rng(seed){return function(){seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;};}
const TW=512,TH=1024,RU=0.6,RV=1.2; // texture covers 600 × 1200 mm, grain runs along V
function woodTexture(d){
  if(d.gen==='linen'){
    // textile look: fine warp and weft threads with slubs over a dark anthracite base
    const S=512,c=document.createElement('canvas');c.width=c.height=S;const g=c.getContext('2d'),r=rng(3);
    g.fillStyle=`hsl(${d.h},${d.s}%,${d.l}%)`;g.fillRect(0,0,S,S);
    for(let pass=0;pass<2;pass++)for(let i=0;i<S;i+=2){
      const a=.015+r()*.045,lite=r()<.5;g.fillStyle=lite?`rgba(220,222,225,${a})`:`rgba(0,0,0,${a})`;
      if(pass)g.fillRect(i,0,1+(r()<.15?1:0),S);else g.fillRect(0,i,S,1+(r()<.15?1:0));
    }
    for(let k=0;k<160;k++){g.fillStyle=`rgba(230,230,232,${.02+r()*.04})`;const v=r()<.5;g.fillRect(r()*S,r()*S,v?1:20+r()*60,v?20+r()*60:1);}
    const tex=new THREE.CanvasTexture(c);tex.wrapS=tex.wrapT=THREE.RepeatWrapping;tex.encoding=THREE.sRGBEncoding;tex.anisotropy=8;
    tex.repeat.set(RU/0.25,RV/0.25);
    try{const sw=document.getElementById('swLinen');if(sw)sw.style.background=`url(${c.toDataURL()}) center/120px`;}catch(e){}
    return tex;
  }
  if(d.img){
    // real decor photo; mirrored tiling hides seams of a non-seamless sample
    const tex=new THREE.Texture();const im=new Image();
    im.onload=()=>{tex.image=im;tex.needsUpdate=true;};im.src=d.img;
    tex.wrapS=tex.wrapT=d.wrap==='repeat'?THREE.RepeatWrapping:THREE.MirroredRepeatWrapping;tex.encoding=THREE.sRGBEncoding;tex.anisotropy=8;
    tex.repeat.set(RU*1000/d.imgW,RV*1000/d.imgH);
    return tex;
  }
  const c=document.createElement('canvas');c.width=TW;c.height=TH;const g=c.getContext('2d');
  const r=rng(11);
  let x=0;const strips=[];while(x<TW){let w=110+r()*90;if(TW-x-w<80)w=TW-x;strips.push([x,w]);x+=w;}
  strips.forEach(([x0,w],si)=>{
    const dl=(r()-.5)*9,dh=(r()-.5)*3;
    g.fillStyle=`hsl(${d.h+dh},${d.s}%,${d.l+dl}%)`;g.fillRect(x0,0,w,TH);
    // soft colour bands along the board
    for(let b=0;b<6;b++){const bx=x0+r()*w,bw=6+r()*28;
      g.fillStyle=`hsla(${d.h},${d.s}%,${d.l+(r()<.5?-10:8)}%,${.15+r()*.2})`;g.fillRect(bx,0,bw,TH);}
    // grain lines; wobble period divides TH so the tile repeats seamlessly
    const n=Math.floor(w/2.2);
    for(let i=0;i<n;i++){
      const gx=x0+r()*w,amp=1+r()*5,k=1+Math.floor(r()*3),ph=r()*6.28,dark=r()<.72;
      g.strokeStyle=dark?`rgba(45,26,12,${(.05+r()*.16)*(d.gc||1)})`:`rgba(255,235,200,${.04+r()*.1})`;
      g.lineWidth=.4+r()*1.3;g.beginPath();
      for(let y=0;y<=TH;y+=16){const xx=gx+amp*Math.sin(y/TH*6.2832*k+ph);y?g.lineTo(xx,y):g.moveTo(xx,y);}
      g.stroke();
    }
    // a couple of small pins/knots, kept away from tile edges
    const kn=r()<(d.kn||.3)?1:0;
    for(let q=0;q<kn;q++){const kx=x0+20+r()*(w-40),ky=120+r()*(TH-240),rx=1.5+r()*2.5,ry=rx*(2+r()*2);
      for(let ring=3;ring>=0;ring--){g.fillStyle=`rgba(50,28,12,${.08+(3-ring)*.06})`;g.beginPath();g.ellipse(kx,ky,rx+ring*2.2,ry+ring*4,0,0,6.2832);g.fill();}}
    // board joint
    if(si>0){g.fillStyle='rgba(40,24,12,.18)';g.fillRect(x0,0,1,TH);}
  });
  // fine brushed pores (ST40)
  const img=g.getImageData(0,0,TW,TH),px=img.data,rn=rng(5);
  for(let i=0;i<px.length;i+=4){const v=(rn()-.5)*10;px[i]+=v;px[i+1]+=v;px[i+2]+=v;}
  g.putImageData(img,0,0);
  const tex=new THREE.CanvasTexture(c);
  tex.wrapS=tex.wrapT=THREE.RepeatWrapping;tex.encoding=THREE.sRGBEncoding;tex.anisotropy=8;
  return tex;
}
const texCache={};
function getTex(k){return texCache[k]||(texCache[k]=woodTexture(DECORS[k]));}
// a picture drawn by draw(g) on a canvas n × n, repeated rx × ry times over a unit of the geometry's uv; srgb: a colour picture, not bumps
function drawnTex(n,draw,rx,ry=rx,srgb=false){
  const c=document.createElement('canvas');c.width=c.height=n;draw(c.getContext('2d'));
  const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;if(t.repeat)t.repeat.set(rx,ry);t.anisotropy=8;if(srgb)t.encoding=THREE.sRGBEncoding;return t;
}

/* a chipboard's cut edge, CHIP_MM a side of the picture: a light beige mass, its chips lying along the faces — on an edge streaks along
   it (boxGeo: v along the edge of a thin board), light and a few dark, and small pores between them; each drawn again across the
   picture's sides, so it repeats without seams. One for every room (made when first asked) */
const CHIP_MM=80;let chipCache=null;
function chipTex(){
  return chipCache||(chipCache=drawnTex(256,g=>{
    const S=256,r=rng(29);g.fillStyle='hsl(36,30%,64%)';g.fillRect(0,0,S,S);
    const blob=(x,y,rx,ry,a,fill)=>{g.fillStyle=fill;for(const dx of [-S,0,S])for(const dy of [-S,0,S]){g.beginPath();g.ellipse(x+dx,y+dy,rx,ry,a,0,6.2832);g.fill();}};
    for(let i=0;i<1400;i++){const l=r()<.12;   // the chips: ~0.5 × 1…8 mm (3.2 px a mm), a few dark
      blob(r()*S,r()*S,.6+r()*1.6,3+r()*22,(r()-.5)*.25,l?`hsla(30,38%,${34+r()*14}%,${.35+r()*.4})`:`hsla(${34+r()*8},${28+r()*14}%,${60+r()*22}%,${.4+r()*.5})`);}
    for(let i=0;i<500;i++)blob(r()*S,r()*S,.4+r()*.8,.4+r()*1.2,0,`rgba(60,42,24,${.25+r()*.35})`);   // the pores
  },RU*1000/CHIP_MM,RV*1000/CHIP_MM,true));
}

/* texture offset depends on the part itself, not on its index, so adding or removing parts never reshuffles the grain;
   seed = part name + its order among parts with that name: sizes, heights and feet never change the grain pattern.
   One seeder per build */
function partSeeder(){
  const seedCount={};
  return function partSeed(p){let h=2166136261;const n=seedCount[p.name]=(seedCount[p.name]||0)+1;const k=p.name+'|'+n;for(let i=0;i<k.length;i++){h^=k.charCodeAt(i);h=Math.imul(h,16777619)>>>0;}return h%100000+13;}
}
/* a box sx × sy × sz (m) with its edges and corners rounded by r (m): a box grid of 2k+1 segments a side, k of them in each
   rounding, every vertex pushed out from the inner box (r in from the faces) to r from it — its normal the way it was pushed.
   A picture on a face lies over it evenly, as on a plain box (its roundings at the picture's edges), not squeezed into its one
   flat segment (boxUV) */
function roundBoxGeo(sx,sy,sz,r,k=4){
  const n=2*k+1,g=new THREE.BoxGeometry(sx,sy,sz,n,n,n),pos=g.attributes.position,nor=g.attributes.normal,uv=g.attributes.uv,h=[sx/2,sy/2,sz/2];
  r=Math.min(r,...h)*.999;
  const map=(c,hh)=>{const i=Math.round((c/(2*hh)+.5)*n);return i<=k?-hh+r*i/k:hh-r*(n-i)/k;};   // k steps over each rounding, one over the flat
  const p=new THREE.Vector3(),q=new THREE.Vector3(),d=new THREE.Vector3();
  for(let i=0;i<pos.count;i++){
    p.set(map(pos.getX(i),h[0]),map(pos.getY(i),h[1]),map(pos.getZ(i),h[2]));
    const [u,v]=boxUV(Math.floor(i/((n+1)*(n+1))),[p.x,p.y,p.z],[sx,sy,sz]);uv.setXY(i,u,v);   // n × n segments a face, in BoxGeometry's order
    q.set(Math.max(-h[0]+r,Math.min(h[0]-r,p.x)),Math.max(-h[1]+r,Math.min(h[1]-r,p.y)),Math.max(-h[2]+r,Math.min(h[2]-r,p.z)));
    d.subVectors(p,q);if(d.lengthSq()<1e-12)d.set(nor.getX(i),nor.getY(i),nor.getZ(i));d.normalize();
    p.copy(q).addScaledVector(d,r);pos.setXYZ(i,p.x,p.y,p.z);nor.setXYZ(i,d.x,d.y,d.z);
  }
  pos.needsUpdate=nor.needsUpdate=uv.needsUpdate=true;
  return g;
}
/* hole: [x0, x1, z0, z1] (m, from the box's middle) cut through its top face (a worktop's cut-out for a sink): the box on a 3 × 3
   grid across, its middle lines on the hole's edges, the top's middle cell left out. What fills the hole closes it (the sink's bowl
   in the worktop, the tabletop hob's glass in its body) */
/* u, v (0…1) of the point c on face f (px, nx, py, ny, pz, nz) of a box of sizes s, by where it is on the face, as BoxGeometry has them
   on a plain box; and the axes u and v run along */
const BOX_UV=[[2,-1,1,-1],[2,1,1,-1],[0,1,2,1],[0,1,2,-1],[0,1,1,-1],[0,-1,1,-1]];   // per face: u's axis and way, v's axis and way
function boxUV(f,c,s){const [au,us,av,vs]=BOX_UV[f];return [.5+us*c[au]/s[au],.5-vs*c[av]/s[av],au,av];}
/* how much of u and v (the geometry's: RU × RV mm a unit) one picture of material m's decor covers — the board the decor is cut
   from; null: no picture (a plain colour) */
const decorTile=m=>{const r=m&&m.map&&m.map.repeat;return r&&r.x>0&&r.y>0?[1/r.x,1/r.y]:null;};
/* tile: decorTile of its finish — the panel is cut from inside one picture (its pattern never runs into the next one's edge on it):
   its place on the picture at random within what is left over; a panel bigger than the picture starts at its edge */
function boxGeo(sx,sy,sz,seed,axis,hole,tile){
  // grain follows the longest side of each panel, like a real cut from a board
  const g=hole?new THREE.BoxGeometry(sx,sy,sz,3,1,3):new THREE.BoxGeometry(sx,sy,sz),pos=g.attributes.position,uv=g.attributes.uv,r=rng(seed);
  let ox=r(),oy=r();
  const dims=[sx,sy,sz],ax=axis??dims.indexOf(Math.max(sx,sy,sz));   // axis forces the grain direction
  const idx=g.index,face=[];g.groups.forEach(q=>{for(let k=q.start;k<q.start+q.count;k++)face[idx.getX(k)]=q.materialIndex;});
  if(hole){
    const at=(c,s,a,b)=>[-s/2,a,b,s/2][Math.round((c/s+.5)*3)];
    for(let i=0;i<pos.count;i++)pos.setXYZ(i,at(pos.getX(i),sx,hole[0],hole[1]),pos.getY(i),at(pos.getZ(i),sz,hole[2],hole[3]));
    const keep=[],groups=g.groups.map(q=>Object.assign({},q)),mid=(t,c)=>(c(t[0])+c(t[1])+c(t[2]))/3;g.clearGroups();
    groups.forEach(q=>{const s=keep.length;
      for(let k=q.start;k<q.start+q.count;k+=3){const t=[idx.getX(k),idx.getX(k+1),idx.getX(k+2)];
        if(q.materialIndex===2){const x=mid(t,i=>pos.getX(i)),z=mid(t,i=>pos.getZ(i));if(x>hole[0]&&x<hole[1]&&z>hole[2]&&z<hole[3])continue;}
        keep.push(...t);}
      g.addGroup(s,keep.length-s,q.materialIndex);});
    g.setIndex(keep);
  }
  // u, v by where the vertex is on its face (boxUV), in decor repeats; then the panel's place on the picture
  const uvs=[];let mu=0,mv=0;
  for(let j=0;j<pos.count;j++){
    const [u,v,au,av]=boxUV(face[j],[pos.getX(j),pos.getY(j),pos.getZ(j)],dims),du=dims[au],dv=dims[av];
    const swap=(au===ax)||(av!==ax&&du>dv),q=swap?[v*dv/RU,u*du/RV]:[u*du/RU,v*dv/RV];
    uvs.push(q);mu=Math.max(mu,q[0]);mv=Math.max(mv,q[1]);
  }
  if(tile){ox*=Math.max(0,tile[0]-mu);oy*=Math.max(0,tile[1]-mv);}
  uvs.forEach((q,j)=>uv.setXY(j,q[0]+ox,q[1]+oy));
  return g;
}

/* materials of one cabinet set: panels by group, their end faces (торцы, set off to read the construction) and joint lines: applyContrast */
/* band: its LDSP boards (carcass, front) edge-banded that thick, mm (partMesh); none — plain end faces */
function makeMats({band=0}={}){
  const mats={
    carcass:new THREE.MeshStandardMaterial({roughness:.72,metalness:0}),
    front:new THREE.MeshStandardMaterial({roughness:.66,metalness:0}),
    top:new THREE.MeshStandardMaterial({roughness:.55,metalness:0}),
    apron:new THREE.MeshStandardMaterial({roughness:.5,metalness:0}),
    back:new THREE.MeshStandardMaterial({color:0xd9d2c4,roughness:.9})
  };
  EC_GROUPS.forEach(k=>mats[k+'Line']=new THREE.LineBasicMaterial({transparent:true,opacity:EC_OP}));
  // the holes drilled in its boards: black, unlit — the room's own (clipToFloor gives each room's materials its own planes)
  mats.hole=new THREE.MeshBasicMaterial({color:0x000000});
  mats.carcassEnd=new THREE.MeshStandardMaterial({roughness:.72});
  mats.frontEnd=new THREE.MeshStandardMaterial({roughness:.66});
  mats.topEnd=new THREE.MeshStandardMaterial({roughness:.55});
  mats.apronEnd=new THREE.MeshStandardMaterial({roughness:.5});
  mats.backEnd=mats.back;
  // the room's own steel and plastic too: every material of a room is cut by the room's own planes (furnClip)
  mats.dishDoor=new THREE.MeshStandardMaterial({color:0xb4b7ba,roughness:.35,metalness:.65});
  mats.dishPanel=new THREE.MeshStandardMaterial({color:0x6d7276,roughness:.5,metalness:.5});
  mats.feet=new THREE.MeshStandardMaterial({color:0x0c0c0c,roughness:.45});   // black plastic, as a flush button
  mats.pin=new THREE.MeshStandardMaterial({color:0xc8c8c4,metalness:.9,roughness:.3});
  mats.chrome=new THREE.MeshStandardMaterial({color:0xc9c9c6,roughness:.2,metalness:.9});   // the taps, the shower, the drains, the appliances' knobs and handles
  // the cabinets' fittings (fittingShape: fitMesh): steel, beech; a screw's socket (its head flush with the board: in colour, not in depth)
  mats.fitSteel=new THREE.MeshStandardMaterial({color:0xb9bcbf,metalness:.8,roughness:.35});
  mats.fitDark=new THREE.MeshStandardMaterial({color:0x34373a,metalness:.6,roughness:.55});
  mats.fitWood=new THREE.MeshStandardMaterial({color:0xd8b98c,roughness:.8});
  mats.fitPlastic=mats.feet;   // a cam's sleeve: black plastic
  // its bare edges (not banded): the chipboard itself, whatever the finish
  if(band){mats.band=band;mats.chip=new THREE.MeshStandardMaterial({map:chipTex(),roughness:.92,metalness:0});}
  return mats;
}
// finish of a part group: wood decor or plain colour; the apron follows the worktop unless set separately
const finOf=(FIN,k)=>k==='apron'&&!FIN.apron?FIN.top:FIN[k];
const finName=f=>f.type==='wood'?DECORS[f.decor].name+(DECORS[f.decor].code?' '+DECORS[f.decor].code:''):f.name;
// a room without a worktop (the bathroom) has only carcass and front finishes: the other groups are left alone
function applyMaterials(mats,FIN,ec){
  ['carcass','front','top','apron'].forEach(k=>{
    const m=mats[k],f=finOf(FIN,k);if(!f)return;
    if(f.type==='uni'){m.map=null;m.color.copy(new THREE.Color(f.color).convertSRGBToLinear());m.roughness=.6;}
    else{const d=DECORS[f.decor];m.map=getTex(f.decor);m.color.setScalar(d.img?(d.gain||PHOTO_GAIN):1);m.roughness=k==='front'?.66:.72;}
    m.needsUpdate=true;
  });
  applyContrast(mats,FIN,ec);
}
/* ec: contrast of end faces and joint lines, %: a step in lightness (CIE L*) on the screen, so it reads alike on any finish: the finish lit
   by EC_LIT (the light as made: the sky's .75 on an upright face ≈ .56, the sun's at a slant) through the renderer's tone curve, which
   squeezes the light finishes and the darkest. Darker than the finish, lighter on a dark one (L* < EC_DARK). End faces EC_END·c;
   joint lines EC_LINE0 + EC_LINE·c (at 0 too the outlines show), unlit, EC_OP see-through */
const EC_END=20,EC_LINE0=5,EC_LINE=17,EC_LIT=1,EC_OP=.5,EC_DARK=44,EC_GROUPS=['carcass','front','top','apron','back'];
const lstar=y=>y>.008856?116*Math.cbrt(y)-16:903.3*y, lumOf=l=>l>8?Math.pow((l+16)/116,3):l/903.3;   // L* ↔ relative luminance
const colorLum=s=>.2126*s.r+.7152*s.g+.0722*s.b;   // of a linear colour
// the renderer's tone curve (three.js's ACES fit; its colour matrices keep a grey, so on the luminance) and its inverse (a quadratic's root)
const aces=x=>(x*(x+.0245786)-.000090537)/(x*(.983729*x+.432951)+.238081);
const acesInv=v=>{const a=1-.983729*v,b=.0245786-.432951*v,c=-(.000090537+.238081*v);return (-b+Math.sqrt(b*b-4*a*c))/(2*a);};
// a luminance y under light lit ↔ its luminance on the screen (exposed: × exposure / .6, as three.js); linear ↔ sRGB (the screen blends in sRGB)
const expo=lit=>lit*renderer.toneMappingExposure/.6, toScreen=(y,lit)=>aces(y*expo(lit)), fromScreen=(v,lit)=>acesInv(Math.min(.999,v))/expo(lit);
const enc=v=>v<=.0031308?12.92*v:1.055*Math.pow(v,1/2.4)-.055, dec=v=>v<=.04045?v/12.92:Math.pow((v+.055)/1.055,2.4);
// luminance y's on the screen (lit by EC_LIT) and the one d (L*) off it
const screenPair=(y,d)=>{const v=toScreen(y,EC_LIT),l=lstar(v);return [v,lumOf(l<EC_DARK?l+d:Math.max(0,l-d))];};
// an end face's luminance: lit, d off the finish's on the screen
const endStep=(y,d)=>fromScreen(screenPair(y,d)[1],EC_LIT);
// a line's luminance: unlit, over the finish (EC_OP see-through), d off it on the screen
const lineStep=(y,d)=>{const [v,t]=screenPair(y,d);return fromScreen(dec(Math.min(1,Math.max(0,(enc(t)-(1-EC_OP)*enc(v))/EC_OP))),1);};
// a plain colour of luminance y brought to yt: lighter by adding grey (so black too), darker by scaling
const toLum=(col,y,yt)=>yt>y?col.addScalar(yt-y):col.multiplyScalar(y>0?yt/y:0);
/* each group's end faces and joint lines from its own finish: carcass from the carcass, front from the front, top from the top;
   the back (HDF) a plain colour of its own, its end faces its face */
function applyContrast(mats,FIN,ec){
  const c=ec/100;
  // a finish's luminance as the model shows it: its colour; on wood times the decor's (its h, s, l: an hsl colour about the picture's mean)
  const hsl=d=>colorLum(new THREE.Color().setHSL(d.h/360,d.s/100,d.l/100).convertSRGBToLinear());
  EC_GROUPS.forEach(k=>{
    const f=k==='back'?{type:'uni'}:finOf(FIN,k);if(!f)return;
    const m=mats[k],l=mats[k+'Line'],y=colorLum(m.color)*(f.type==='wood'?hsl(DECORS[f.decor]):1);
    if(k!=='back'){
      const e=mats[k+'End'],yt=endStep(y,EC_END*c);
      e.map=m.map;e.roughness=m.roughness;e.color.copy(m.color);
      if(f.type==='uni')toLum(e.color,y,yt);else e.color.multiplyScalar(yt/y);   // wood: its picture scaled
      e.needsUpdate=true;
    }
    // the lines: the finish's colour, on wood a warm brown, brought to the step
    if(f.type==='uni')l.color.copy(m.color);else l.color.setRGB(1,.7,.47).multiplyScalar(y/colorLum(l.color));
    toLum(l.color,y,lineStep(y,EC_LINE0+EC_LINE*c));
  });
}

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
/* ---------- fittings: what joins two boards, and the holes it needs in the board that meets the other by its end ----------
   Each: its name and its holes from the fitting's point (the middle of the board's thickness on its end), d × depth, mm: in the end,
   along the board; or (from) in its face, «from» in from the end — from the face the fitting is worked from. mate: its holes in the
   other board, the one the end meets, from the joint into it (through: right through it). A set (of): fittings side by side, each its mm along the end toward the middle.
   gap: it may cross a gap between the end and the other board (a dowel alone: the others pull the boards together). glued: glued into
   its board, put in before the other comes — it stays there when that is off (the fronts off: buildParts); any other goes with it.
   art: its article in the factory's base (the .b3d export names it «name\rart»; none yet — the name alone). many: its name for many
   (the layout's heaps of them: assembly/fits.js).
   body: the sizes of its shape its holes don't give (fittingShape, below: FIT_SHAPE), mm */
const FITTINGS={
  dowel:{name:'Шкант',many:'Шканты',holes:[{k:'dowel',d:8,depth:22}],mate:[{k:'dowel',d:8,depth:13}],gap:true,glued:true,body:{len:30,chamfer:1,ribs:16}},
  /* its housing in the cam's hole, case deep: a cap (cap thick; on it a cross for a screwdriver: d across its tips, w its arms wide, depth
     deep, its crossing cut straight from arm to arm — diag: crossOutline), under it a wall (wall thick) open toward the screw (open: its
     opening wide) — the screw's head inside. Its screw, from the joint: its thread in the mate (thread: d, core, every pitch), a collar
     (d × len) at the joint, its rod (rod: Ø) in the end, in a plastic sleeve (d × len, at from the joint), its head (d × len: its edges
     rounded — under, toward the rod, and top; on its top a cross: cross) at head.at, short of the housing's middle */
  cam:{name:'Эксцентриковая стяжка',many:'Эксцентриковые стяжки',holes:[{k:'screw',d:8,depth:30},{k:'cam',d:15,depth:13,from:34}],mate:[{k:'screw',d:5,depth:13}],
    body:{case:12,cap:3,wall:1.5,open:7,cross:{d:8,w:2,depth:1,diag:2.6},thread:{d:6,core:3.5,pitch:2},collar:{d:7.5,len:.8},rod:3.1,
      sleeve:{d:7,len:17.6,at:6},head:{d:6.4,len:3.5,under:1,top:1.2,at:30,cross:{d:3,w:.7,depth:.6}}}},
  dowelCam:{name:'Шкант + эксцентриковая стяжка',of:[['cam',0],['dowel',32]]},
  /* its head (head: across) sunk flush into the other board's far face (sink: its depth there). body: head and all, from that face (len);
     on its head a hexagonal socket (socket across the flats); under the head a flare (flare long) down to its neck (neck), from that to the
     thread's core (core) a taper (taper long); its thread's fins (thread) every pitch */
  confirmat:{name:'Конфирмат',many:'Конфирматы',holes:[{k:'confirmat',d:5,depth:37}],mate:[{k:'confirmat',d:8,through:true,head:10,sink:1}],
    body:{len:50,socket:4,flare:1.5,neck:7,taper:3,core:4.5,thread:7,pitch:3}},
  /* its insert, in the board's end over it (no mate); its puck (FOOT_R), puck high; its pin (an M6 stud: d across, its thread's core, every
     pitch — a metric one's fins, edge to edge) from the puck up through the board's face into the insert, 1 short of its far end; the insert
     (steel, len deep) — its core (core across, in the hole), its fins (d across, every pitch) cut their way into the wood (threadProf) */
  foot:{name:'Опора регулируемая',many:'Опоры регулируемые',holes:[{k:'foot',d:10,depth:16}],
    body:{puck:5,pin:{d:6,core:4.9,pitch:1},insert:{len:15,core:9,d:11,pitch:2.5}}},
  /* a hinge — one entry, as Bazis keeps one (viewer/B3D_FORMAT.md §7.5): its cup's hole in the door (the board it is given for), its middle
     22.5 in from the hinge-side edge (the hinge's own size: not whole mm), 13 deep; its two screws (Ø3 × 3) 28 in from that edge, 24 up and
     down from the cup's middle (u: along the edge); its mounting plate's two screws in the side the door hangs on
     (into: hingeHang), each carrying the hinge's place there (pad), which takes nothing else. Its type — by where its cup is: the cup's
     middle off the side's face (cup, mm, the plate h2), the nearest (hingeType); in its name (fittingName). plate: the plate's name apart
     (the .b3d export, for now). Its body (hingeShape), with the door: the cup 11.5 deep; its flange on the door's face, h along the edge,
     w across from the cup's middle (4 toward the edge, 8 into the carcass), t thick; its boss on it, h high, d behind the door's face, from
     the cup across to the arm. On the side: the plate's wings about its screws (h high, d deep, t off the face); its rail and the arm on
     it — h high, d from the door's inner face into the carcass, off — from the side's face. Its four screws alike, screw long: each 0.5
     short of its hole's bottom, the rest out of the board (over the flange, within the wings) */
  hinge:{name:'Петля',many:'Петли',holes:[{k:'cup',d:35,depth:13,from:22.5},...[-24,24].map(u=>({k:'cupScrew',d:3,depth:3,from:28,u}))],
    mate:[0,1].map(()=>({k:'plate',d:3,depth:3,plate:true})),plate:'Монтажная планка петли',
    types:{overlay:{name:'накладная',cup:6.5},half:{name:'полунакладная',cup:16.5},inset:{name:'вкладная',cup:23.5}},
    body:{cup:11.5,flange:{h:54,w:[-4,8],t:1.5},boss:{h:16,d:10},wings:{h:40,d:12,t:3},rail:{h:14,d:[16,58],off:[0,6]},arm:{h:16,d:[10,56],off:[6,16]},screw:5}},
  /* two boards face to face: a connector through both (its point on the joint, n: into the board it is given for, h: half that board) — a
     sleeve and a screw into it; their heads (head: across) lie on their far faces — no board may stand against them there. Its body: the
     sleeve's head and the screw's, head thick; the sleeve through the board it is given for, into the other short of its far face (gap), knurled
     under its head (knurl long); the screw (d across, screw long) from the other's far face into it, its thread's fins out of its core
     (thread: core, every pitch — an M4's, into metal: fine, its fins edge to edge, fin each way); on each head a cross for a Phillips screwdriver (cross: d
     across its tips, w its arms wide, depth deep) */
  connector:{name:'Стяжка межсекционная',many:'Стяжки межсекционные',holes:[{k:'connector',d:5,through:true,head:10}],mate:[{k:'connector',d:5,through:true}],
    body:{head:2,gap:4,knurl:4,d:4,screw:12,thread:{core:3.2,pitch:.7,fin:.35},cross:{d:5,w:1.2,depth:1}}},
};
/* a plinth fixed to the bottom over it by a cam fitting from its top is no lower than this: the cam, 34 from its top, Ø15, keeps 8.5 mm
   off its lower edge (a room's plinth slider stops there) */
const PL_MIN=50;
// and no higher than this (a cabinet's plinth isn't; a room's plinth slider stops there too)
const PL_MAX=120;
/* the holes (partMesh's p.holes) of fitting id at «at» (mm, room axes). Ways as [axis, ±1]: n — into the board, m — along the end
   toward its middle, f — across the board toward the face it is worked from; h — half the board's thickness */
const holeGo=(p,[a,s],d)=>p.map((v,j)=>j==='xyz'.indexOf(a)?v+s*d:v);   // the point p moved d along [axis, ±1]
function fittingHoles(id,at,{n,m,f,h}){
  const F=FITTINGS[id];
  if(F.of)return F.of.flatMap(([q,u])=>fittingHoles(q,holeGo(at,m,u),{n,m,f,h}));
  return F.holes.map(o=>o.through?{k:o.k,at,ax:n[0],s:n[1],d:o.d,depth:2*h,through:true}   // (through the board: 2h thick)
    :o.from==null?{k:o.k,at,ax:n[0],s:n[1],d:o.d,depth:o.depth}   // (from a face: from in from the end, u along it)
    :{k:o.k,at:holeGo(holeGo(holeGo(at,n,o.from),f,h),m,o.u||0),ax:f[0],s:-f[1],d:o.d,depth:o.depth});
}
// the space a hole takes, as a box [[x0,x1],[y0,y1],[z0,z1]] (mm, d × d across); two holes meet when less than «wall» mm is left between them
const holeBox=h=>{const i='xyz'.indexOf(h.ax);return [0,1,2].map(j=>j===i?[h.at[j],h.at[j]+h.s*h.depth].sort((a,b)=>a-b):[h.at[j]-h.d/2,h.at[j]+h.d/2]);};
const holesMeet=(a,b,wall)=>{const A=holeBox(a),B=holeBox(b);return A.every(([a0,a1],j)=>a0<B[j][1]+wall&&B[j][0]<a1+wall);};
/* its holes in the other board (mate), the same point and ways: from the joint, the other way from n; thick: that board's thickness;
   gap: the other board stands that far off the end (the fitting across it, the mates gap further along: their «gap» says so) — only
   a fitting that may (FITTINGS: gap) */
function fittingMates(id,at,{n,m,thick,gap=0}){
  const F=FITTINGS[id],p=gap?holeGo(at,n,-gap):at;
  if(gap&&!F.gap)throw new Error(`${F.name}: через зазор ${gap} мм нельзя — только шкант (FITTINGS: gap)`);
  if(F.of)return F.of.flatMap(([q,u])=>fittingMates(q,holeGo(at,m,u),{n,m,thick,gap}));
  return (F.mate||[]).map(o=>Object.assign({k:o.k,at:p,ax:n[0],s:-n[1],d:o.d,depth:o.through?thick:o.depth},o.through?{through:true}:{},gap?{gap}:{}));
}
/* a cabinet's fittings (partList's fits): an entry for each — a set's (of) each of its own: {id, at, n; holes — in the board it is given for,
   mates — in the other one (into); part — the board it is given for (fitOwners)}. Its holes are the boards' own (the same objects in their
   holes): the .b3d export makes a piece of hardware of each (js/b3d.js), fittingCount counts them */
// fitting id at «at» (ways o as fittingHoles') → its entries; thick: the other board's (its mates there), none — no mates
const fittingUnits=(id,at,o,thick)=>{const F=FITTINGS[id];
  return F.of?F.of.flatMap(([q,u])=>fittingUnits(q,holeGo(at,o.m,u),o,thick))
    :[{id,at,n:o.n,holes:fittingHoles(id,at,o),mates:thick==null?[]:fittingMates(id,at,{...o,thick})}];};
// the board each fitting is given for: the one its holes are in (none: a hole of it in no board — the export fails on it) → fits
function fitOwners(parts,fits){const of=new Map();parts.forEach(q=>(q.holes||[]).forEach(h=>of.set(h,q)));
  fits.forEach(f=>{f.part=of.get(f.holes[0]);});return fits;}
// a count with its word in the right form: plural(21,'деталь','детали','деталей') — «21 деталь»
const plural=(n,one,few,many)=>`${n} ${n%10===1&&n%100!==11?one:n%10>=2&&n%10<=4&&(n%100<12||n%100>14)?few:many}`;
// a cabinet's fittings (fits) by name (FITTINGS): {name: how many}; a hinge once — by its cup (its plate is of it)
function fittingCount(fits){const out={};
  fits.forEach(f=>{const n=fittingName(f);out[n]=(out[n]||0)+1;});
  return out;
}
// a fitting's name: its kind's, with its type's if it has one (a hinge: «Петля накладная»)
const fittingName=f=>{const F=FITTINGS[f.id],t=F.types&&F.types[f.type];return t?F.name+' '+t.name:F.name;};
// a hinge's type by its cup's middle off the side's face: the nearest of FITTINGS.hinge's
const hingeType=off=>{const T=FITTINGS.hinge.types;return Object.keys(T).reduce((a,k)=>Math.abs(T[k].cup-off)<Math.abs(T[a].cup-off)?k:a);};
/* a hinge's cup c (its hole in the door) and a hinge's entry e with its plate → the cup's middle off the side's face, if the plate is the
   cup's: on the side at the cup's height, its place from the door's face (the cup's mouth) into the carcass, the cup no farther than 50
   in from the side's face (tt.joints pairs them so); else null */
const hingeOff=(c,e)=>{const o=e.mates[0];if(!o)return null;
  const ci='xyz'.indexOf(c.ax),gi='xyz'.indexOf(o.ax),off=(c.at[gi]-o.pad[gi][0])*-o.s;
  return gi!==ci&&gi!==1&&(o.pad[1][0]+o.pad[1][1])/2===c.at[1]&&o.pad[ci].includes(c.at[ci])&&off>0&&off<=50?off:null;};
/* a fitting of a board's end in a cabinet whose carcass boards are T thick and fronts tf(): its mates go into the board «into» (its thickness
   by its finish), its holes in the board with the end come back (h: half that board's thickness, T/2 unless given); each into fits (partList's) */
const fitter=(T,tf,fits)=>(id,at,o,into)=>{const us=fittingUnits(id,at,{h:T/2,...o},into.mat==='front'?tf():T);fits.push(...us.map(u=>({...u,into})));
  (into.holes=into.holes||[]).push(...us.flatMap(u=>u.mates));return us.flatMap(u=>u.holes);};
// fittings stand at whole mm: n of them spread evenly from a to b, rounded
const spreadMm=(a,b,n)=>n<2?[Math.round((a+b)/2)]:[...Array(n)].map((_,i)=>a+Math.round(i*(b-a)/(n-1)));
/* a door's hinges: two, three on one from HINGE_3 high, four over HINGE_4 (the hinge makers' tables), their cups in its inner face —
   the outer ones HINGE_IN from its top and bottom (y0, y1), the others evenly between them. edge: [x, z] — the middle of its thickness
   on its hinge-side edge; n: into the door from that edge, f: toward its inner face, h: half its thickness; ys: the hinges' heights when
   they are not those (hingeYs) */
const HINGE_IN=100,HINGE_3=900,HINGE_4=1600;
/* a hinge's mounting plate on the carcass side the door hangs on: two screws (Ø3 × 3) PLATE_IN behind the door's inner face (an overlay door's:
   the side's front edge; an inset one's: TF in from it), 32 apart about the hinge's height. The hinge's place there (pad: the plate and
   the hinge's arm on it) — PLATE_H high, PLATE_D deep from the door's inner face — takes no board against the side and no connector's head */
const PLATE_IN=37,PLATE_H=50,PLATE_D=70;
// a plinth between a carcass's sides set back from their front edges this far, mm (its face not flush with theirs)
const PLINTH_SET=1;
// the nearest place to v (whole mm, up first) where ok holds, no farther than n; none — v
const nearMm=(v,ok,n)=>{for(let d=0;d<=n;d++){if(ok(v+d))return v+d;if(ok(v-d))return v-d;}return v;};
/* the hinges' heights on a door from y0 to y1: the outer ones HINGE_IN from its ends (a quarter of its height on one lower than
   4·HINGE_IN: two apart still), the others evenly between; each moved to the nearest place within the door where its place keeps
   FOOT_WALL off the boards against the side there (busy: their [y0, y1]); no such place — where it was */
const hingeYs=(y0,y1,busy=[])=>{const h=y1-y0,e=Math.min(HINGE_IN,Math.round(h/4)),n=h<HINGE_3?2:h<=HINGE_4?3:4,r=PLATE_H/2;
  const ok=v=>v-r>=y0&&v+r<=y1&&busy.every(([a,b])=>v+r+FOOT_WALL<=a||v-r-FOOT_WALL>=b);
  return spreadMm(y0+e,y1-e,n).map(y=>nearMm(y,ok,h));};
/* the hinges' plates at the heights ys (fits' entries of hinges, their cups to come: hingeCups): at — a point on the side's inner face in
   the door's inner face's plane; n: into the side from that face, d: from the door into the carcass. Each screw's hole (FITTINGS.hinge's
   mate) carries its plate's place (pad: a box, flat on the face) */
function hingePlates(at,ys,{n,d}){const i='xyz'.indexOf(d[0]),M=FITTINGS.hinge.mate;
  return ys.map(y=>{const p=[...at];p[1]=y;const q=holeGo(p,d,PLATE_IN);
    const pad=[0,1,2].map(j=>j===1?[y-PLATE_H/2,y+PLATE_H/2]:j===i?[p[j],p[j]+d[1]*PLATE_D].sort((a,b)=>a-b):[p[j],p[j]]);
    return {id:'hinge',holes:[],mates:[-16,16].map((u,j)=>({k:M[j].k,at:holeGo(q,['y',1],u),ax:n[0],s:n[1],d:M[j].d,depth:M[j].depth,pad}))};});}
/* a shelf behind a door ends SHELF_DOOR short of the door's inner face, so the door shuts clear of it: of an overlay door — the carcass's
   front edge, of an inset one — TF in from the boards' front edge (the door between them) */
const SHELF_DOOR=10;
/* a shelf of a carcass without a back panel (its ribs at the wall) goes back to the wall; where its height meets a rib (ribs: their y0, y1),
   it stops in front of it (t: the rib's thickness) → how far off the wall it starts */
const shelfBack=(y0,y1,ribs,t)=>ribs.some(r=>y0<r.y1&&r.y0<y1)?t:0;
/* a door from y0 to y1 hung on the side sd of a cabinet (its boards: parts): the side's inner face at f (k: the boards against it there
   have that coordinate — 'x0': right of it…), n: into the side from it; the door's inner face at «at» along the axis a, d: from it into
   the carcass. The hinges' heights off the boards against the side where their places are, their plates on it (into fits) → the heights (hingeCups) */
function hingeHang(parts,fits,sd,[f,k],n,[a,at],d,y0,y1){const lo=Math.min(at,at+d[1]*PLATE_D),hi=Math.max(at,at+d[1]*PLATE_D),p=[0,0,0];
  const ys=hingeYs(y0,y1,parts.filter(b=>b[k]===f&&b[d[0]+'0']<hi&&b[d[0]+'1']>lo).map(b=>[b.y0,b.y1]));
  p['xyz'.indexOf(n[0])]=f;p['xyz'.indexOf(a)]=at;const us=hingePlates(p,ys,{n,d});us.forEach(u=>{u.into=sd;});fits.push(...us);
  (sd.holes=sd.holes||[]).push(...us.flatMap(u=>u.mates));return ys;}
/* connector bolts across a side at z, y0…y1: their heads (and nuts) lie on the faces at x (the boards against each from the side k
   there: 'x0' — right of it, 'x1' — left), FOOT_WALL off those boards and off the hinges' places on those faces (parts: the cabinet's).
   → y → the nearest place clear of them (whole mm) */
function boltNear(parts,faces,z,y0,y1){const r=FITTINGS.connector.holes[0].head/2+FOOT_WALL;
  const pads=parts.flatMap(b=>(b.holes||[]).filter(h=>h.pad&&faces.some(([x])=>h.pad[0][0]===x&&h.pad[0][1]===x))
    .map(h=>({y0:h.pad[1][0],y1:h.pad[1][1],z0:h.pad[2][0],z1:h.pad[2][1]})));
  const on=[...parts.filter(b=>faces.some(([x,k])=>b[k]===x)),...pads].filter(b=>b.y0<y1&&b.y1>y0&&b.z0<z+r&&z-r<b.z1);
  const clear=y=>on.every(b=>y+r<=b.y0||y-r>=b.y1);return y=>nearMm(y,clear,y1-y0);}
/* a board's end into a face whose other side shows (a front's): dowels with cam fittings PAIR_IN from the end's ends a…b (one centred on
   one shorter than 2·PAIR_IN+40) — [where the cam is, the way to its dowel]; a dowel in the middle between two */
const PAIR_IN=100;
const endPairs=(a,b)=>b-a>=2*PAIR_IN+40?[[a+PAIR_IN,1],[b-PAIR_IN,-1]]:[[Math.round((a+b)/2)-16,1]];
/* a front's strip: a board q against the outer face of a carcass side sd, left of it (q.x1 = sd.x0), STRIP_D deep with the front from
   the front's face, its front end at zc — up to the front's inner face, or gap short of it. It hangs on sd on connector bolts STRIP_IN
   (or bin) from its bottom and top, one between on one from STRIP_3 long, STRIP_Z (or bz) behind zc (their heads inside sd's carcass off
   its boards and its hinges: boltNear); the front cl goes on its front end: a dowel with a cam fitting centred on it (the cam from the void left of it; mid:
   or another fitting, a plain dowel at the middle), dowels PAIR_IN from its ends (fit: the cabinet's), across the gap if there is one */
const STRIP_D=100,STRIP_IN=100,STRIP_Z=60,STRIP_3=1000;
function stripHang(parts,fit,q,sd,cl,zc,mid='dowelCam',gap=0,{bz=STRIP_Z,bin=STRIP_IN}={}){
  const z=zc-bz,near=boltNear(parts,[[sd.x1,'x0']],z,q.y0,q.y1),x=(q.x0+q.x1)/2,o={n:['z',-1],m:['y',1],f:['x',-1],gap};
  const ym=Math.round((q.y0+q.y1)/2),ends=q.y1-q.y0>=2*PAIR_IN+40?[q.y0+PAIR_IN,q.y1-PAIR_IN]:[];
  (q.holes=q.holes||[]).push(...spreadMm(q.y0+bin,q.y1-bin,q.y1-q.y0<STRIP_3?2:3).map(near).flatMap(y=>fit('connector',[sd.x0,y,z],{n:['x',-1],m:['y',1],f:['z',1]},sd)),
    ...fit(mid,[x,mid==='dowelCam'?ym-16:ym,zc],o,cl),...ends.flatMap(y=>fit('dowel',[x,y,zc],o,cl)));}
/* the cups (each with its screws) at the heights ys, each into its hinge's entry in fits — the one its plate is in (hingeOff), its type by it (hingeType); a cup
   no plate is for — an entry of its own (tt.joints finds it) */
const hingeCups=([x,z],y0,y1,{n,f,h,ys=hingeYs(y0,y1),fits})=>ys.flatMap(y=>{const at=[x,y,z],hs=fittingHoles('hinge',at,{n,m:['y',1],f,h}),c=hs[0];
  let e=fits.find(e=>e.id==='hinge'&&!e.holes.length&&hingeOff(c,e)!=null);
  if(!e)fits.push(e={id:'hinge',mates:[]});
  const off=hingeOff(c,e);Object.assign(e,{at,n,holes:hs},off!=null?{type:hingeType(off)}:{});return hs;});
/* adjustable feet under a cabinet's boards on the floor (FL: their height). Each starts at [x, z] and goes in along its board [dx, dz]
   FOOT_STEP at a time until its insert (Ø10 × 16 up into the end of the board standing on it) is no nearer than FOOT_WALL to a hole there,
   its puck keeps off the pucks placed before it (a puck FOOT_FLAT from its middle to a flat, FOOT_R to a corner). turns: its puck's turn
   about the vertical, or the turns it may take, the first that fits (0: corners toward ±z, flats toward ±x; π/2: flats toward ±z). Two
   pucks keep off each other when their boxes do not overlap along x or z, or when they are no nearer than across their corners (pucks
   flat to flat side by side touch). Each found gets its insert in that board → [x, z, turn]; one found nowhere stays where it started,
   bare (the joints' check finds it); each insert into fits */
const FOOT_STEP=8,FOOT_WALL=3,FOOT_FLAT=8,FOOT_R=FOOT_FLAT/Math.cos(Math.PI/6);
const footBox=t=>t?[FOOT_R,FOOT_FLAT]:[FOOT_FLAT,FOOT_R];   // a puck's half-extents along x and z at its turn
function placeFeet(parts,fits,FL,list){
  const done=[];
  return list.map(([x0,z0,dx,dz,turns])=>{
    for(let k=0;k<20;k++){
      const x=x0+dx*k*FOOT_STEP,z=z0+dz*k*FOOT_STEP,q=parts.find(q=>q.y0===FL&&q.x0<x&&x<q.x1&&q.z0<z&&z<q.z1);
      if(!q)continue;
      const h=fittingHoles('foot',[x,FL,z],{n:['y',1]});
      if((q.holes||[]).some(o=>h.some(f=>holesMeet(o,f,FOOT_WALL))))continue;
      const off=(t,[a,b,u])=>{const [ex,ez]=footBox(t),[fx,fz]=footBox(u);
        return Math.abs(a-x)>=ex+fx-1e-6||Math.abs(b-z)>=ez+fz-1e-6||Math.hypot(a-x,b-z)>=2*FOOT_R;};
      const turn=[].concat(turns).find(t=>done.every(d=>off(t,d)));
      if(turn===undefined)continue;
      (q.holes=q.holes||[]).push(...h);fits.push({id:'foot',at:[x,FL,z],n:['y',1],turn,holes:h,mates:[]});done.push([x,z,turn]);return [x,z,turn];
    }
    return [x0,z0,[].concat(turns)[0]];
  });
}
/* ---------- the fittings' shapes: each fitting of a cabinet's list (fits) as bodies — for the scene, the assembly and the .b3d export ----------
   A body (mm, room axes): a cylinder {kind: 'cyl', at — the middle of one end, ax, s — its way from there (as a hole's), len, d, n — its
   sides (none: round), turn — about its axis (a hexagon's), prof — turned to a profile: [[t, Ø]…] from its end along it (none: Ø d all along;
   d — its widest), cut — a self-tapping thread's core Ø (what is out of it cuts its own way into the board), socket — its first end a ring
   round a hexagon w across the flats (a body of its own there: the socket's colour), cross — so round a cross [d across its tips, w its
   arms wide, diag: crossOutline] (far: on its last end), arm — it is a cross itself (d across its tips, arm its arms wide, diag: crossCyl), tube — it is a tube, its
   inside Ø, open on one side (open: [ax, s, w] — the way it faces, w wide: a cam's housing's wall)} or a box {kind: 'box', box: [[x0,x1],[y0,y1],[z0,z1]]};
   and k — what it is,
   mat — a key of mats, apart — drawn apart (a foot's puck and pin: buildParts, from the feet), on — the board it goes with: 'part' (the
   one the fitting is given for) or 'into' (the other), in — it sits wholly in the fitting's holes (else it is out in the air, or partly:
   a head, a puck, a hinge's arm). Each is made from the fitting's own holes (their points, ways, depths, Ø), so it sits in them; its own
   sizes — FITTINGS' body. tt.shapes checks them all; buildParts draws them in their boards (fitMesh) */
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
/* ---------- dimension lines of a room (room axes, m): a line with ticks and its label, put into the room's group ----------
   (named apart from the plan's label/dim: all modules share one scope) */
const ROOM_LABEL_H=.095;   // m: a room label's height in the scene, less than the plan's: it stands on furniture (engine.js: dimLabel, fitLabels)
const roomDimMat=new THREE.LineBasicMaterial({color:0x2f5d50,depthTest:false,transparent:true});
const roomDimDepthMat=new THREE.LineBasicMaterial({color:0x2f5d50,depthTest:true,transparent:true});
// from a to b (vectors, m), ticks across along tick; seen through everything, or (depth) hidden behind what stands in front
function roomDim(g,a,b,txt,tick,depth=false){
  const t=tick.clone().multiplyScalar(.04);
  const pts=[a,b,a.clone().add(t),a.clone().sub(t),b.clone().add(t),b.clone().sub(t)];
  const l=new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(pts),depth?roomDimDepthMat:roomDimMat);l.renderOrder=19;g.add(l);
  const s=dimLabel(txt,ROOM_LABEL_H,depth);s.position.copy(a).add(b).multiplyScalar(.5);g.add(s);
}

/* nothing of a room's furniture shows below the floor, from any side: it rises out of the floor and sinks into it in a flight
   between views (the room's group moves down) — the floor plane alone would not hide it from below or through gaps.
   The top plane cuts it on the plan at the height of the walls (views.js: furnCut). Each room has its own two planes
   (in a flight one room sinks while another stays) and its own materials; its dimension lines are not cut */
function furnClip(){
  const f=new THREE.Plane(new THREE.Vector3(0,1,0),0),t=new THREE.Plane(new THREE.Vector3(0,-1,0),0);
  f.constant=.001;t.constant=100;return [f,t];   // kept: y ≥ −1 mm and y ≤ the top
}
function clipToFloor(g,planes){g.traverse(o=>{if(o.isSprite)return;[].concat(o.material||[]).forEach(m=>{if(m!==roomDimMat&&m!==roomDimDepthMat&&m.clippingPlanes!==planes){m.clippingPlanes=planes;m.clipShadows=true;}});});}
/* what of a room stands on the floor, seen from above: for «Следы» on the plan, where the walls leave only their footprints.
   The parts that start low (below 300 mm: carcasses, fronts, plinths — not the wall cabinets) and the room's own shapes
   (extra: [x0,x1,z0,z1,round] — the fridge, the installation, the toilet), room mm. Drawn light with a dark outline of the
   whole, on one flat mesh in the room's axes; it fades in and out by its opacity. null when nothing stands on the floor */
function furnFoot(c,extra=[]){
  const rs=c.parts.filter(p=>p.y0<300).map(p=>[p.x0,p.x1,p.z0,p.z1]).concat(extra);
  if(!rs.length)return null;
  const M=12,x0=Math.min(...rs.map(r=>r[0]))-M,x1=Math.max(...rs.map(r=>r[1]))+M,z0=Math.min(...rs.map(r=>r[2]))-M,z1=Math.max(...rs.map(r=>r[3]))+M;
  const s=Math.min(.5,2048/Math.max(x1-x0,z1-z0));   // px per mm
  const cv=document.createElement('canvas');cv.width=Math.ceil((x1-x0)*s);cv.height=Math.ceil((z1-z0)*s);
  const g=cv.getContext('2d');
  const shape=r=>{const a=(r[0]-x0)*s,b=(r[2]-z0)*s,w=(r[1]-r[0])*s,h=(r[3]-r[2])*s;g.beginPath();
    if(r[4])g.ellipse(a+w/2,b+h/2,w/2,h/2,0,0,Math.PI*2);else g.rect(a,b,w,h);};
  // every shape stroked wide, then every shape filled over the strokes: only the outline of the whole is left
  g.lineWidth=16*s;g.lineJoin='round';g.strokeStyle='#4a4d50';rs.forEach(r=>{shape(r);g.stroke();});
  g.fillStyle='#f3f1ec';rs.forEach(r=>{shape(r);g.fill();});
  const t=new THREE.CanvasTexture(cv);t.encoding=THREE.sRGBEncoding;t.anisotropy=8;
  const m=new THREE.Mesh(new THREE.PlaneGeometry((x1-x0)*MM,(z1-z0)*MM),new THREE.MeshBasicMaterial({map:t,transparent:true,depthWrite:false,opacity:0}));
  m.rotation.x=-Math.PI/2;m.position.set((x0+x1)/2*MM,.003,(z0+z1)/2*MM);m.renderOrder=1;m.visible=false;m.raycast=()=>{};
  return m;
}
// a built set out of the scene: geometries and the textures not in the decor cache go
function disposeGroup(gr){if(!gr)return;gr.traverse(o=>{if(o.geometry)o.geometry.dispose();if(o.material&&!Array.isArray(o.material)&&o.material.map&&!Object.values(texCache).includes(o.material.map))o.material.map.dispose();});if(gr.parent)gr.parent.remove(gr);}

/* ---------- finishes in the panel: palette, context menu, long press ---------- */
// the decor and plain-colour swatches inside one room's panel (every room has its own palette)
function fillPalette(root){
  const esc=t=>String(t).replace(/[&<>"]/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[ch]));
  const w=root.querySelector('[aria-label="Декор"]');
  if(w)w.innerHTML=PALETTE_WOOD.map(d=>'<button data-decor="'+d.k+'" aria-pressed="false"><span class="sw" style="'+esc(d.bg)+'"></span><span>'+d.label+'<br><small>'+d.code+'</small></span></button>').join('');
  const u=root.querySelector('[aria-label="Монотонные декоры"]');
  if(u){const cc=u.querySelector('.cc');
    u.innerHTML=PALETTE_UNI.map(d=>'<button data-uc="'+d.c+'" data-un="'+esc(d.name)+'"><span class="sw" style="background:'+d.c+'"></span><span>'+d.label+'<br><small>'+d.code+'</small></span></button>').join('');
    if(cc)u.appendChild(cc);}
  // photo decors show their photo on the swatch
  root.querySelectorAll('[data-decor]').forEach(b=>{const d=DECORS[b.dataset.decor];if(d&&d.img){const sw=b.querySelector('.sw');sw.style.background=`url(${d.img}) center/cover`;}});
}
// one menu for the whole page: apply a swatch to one part group only; wheres: the groups this room has
const ctx=document.getElementById('ctx');let ctxPick=null;
function openCtx(x,y,pick,wheres){
  ctxPick=pick;ctx.hidden=false;
  ctx.querySelectorAll('[data-where]').forEach(b=>{b.hidden=!wheres.includes(b.dataset.where);});
  const w=ctx.offsetWidth,h=ctx.offsetHeight;
  ctx.style.left=Math.min(x,innerWidth-w-8)+'px';ctx.style.top=Math.min(y,innerHeight-h-8)+'px';
  [...ctx.querySelectorAll('[data-where]')].find(b=>!b.hidden).focus();
}
function closeCtx(){ctx.hidden=true;ctxPick=null;}
ctx.querySelectorAll('[data-where]').forEach(b=>b.addEventListener('click',()=>{const p=ctxPick;closeCtx();if(p)p(b.dataset.where);}));
document.addEventListener('pointerdown',e=>{if(!ctx.hidden&&!ctx.contains(e.target))closeCtx();});
document.addEventListener('keydown',e=>{if(e.key==='Escape')closeCtx();});
document.querySelectorAll('.panel').forEach(p=>p.addEventListener('scroll',closeCtx));
// long press (mouse or touch) opens the same menu; the click that follows is swallowed
function longPress(el,fn){
  let t=null,sx=0,sy=0;
  el.addEventListener('pointerdown',e=>{if(e.button!==0)return;sx=e.clientX;sy=e.clientY;el.dataset.lp='';clearTimeout(t);
    t=setTimeout(()=>{el.dataset.lp='1';fn(sx,sy);},550);});
  const stop=()=>clearTimeout(t);
  el.addEventListener('pointerup',stop);el.addEventListener('pointerleave',stop);el.addEventListener('pointercancel',stop);
  el.addEventListener('pointermove',e=>{if(Math.hypot(e.clientX-sx,e.clientY-sy)>8)stop();});
  el.addEventListener('click',e=>{if(el.dataset.lp==='1'){e.preventDefault();e.stopImmediatePropagation();el.dataset.lp='';}},true);
}
// data (bytes or text) saved as a file of this name: the browser's download
function saveFile(data,name,type='application/octet-stream'){
  const url=URL.createObjectURL(new Blob([data],{type})),a=document.createElement('a');
  a.href=url;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),10000);
}
// a text to the clipboard; where that is not allowed, the text is shown selected for Ctrl+C
function copyText(ta,text,msg,done){
  ta.value=text;
  (navigator.clipboard?navigator.clipboard.writeText(text):Promise.reject()).then(()=>{msg.textContent=done;}).catch(()=>{ta.hidden=false;ta.focus();ta.select();msg.textContent='Выделено — нажмите Ctrl+C';});
}
