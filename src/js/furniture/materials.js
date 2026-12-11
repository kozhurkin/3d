/* ---------- furniture (js/furniture/): what every cabinet set shares — one scope, plain scripts in this order ----------
   materials — decor textures (decors.js), panel geometry with the grain along the panel, materials and their finishes, end-face contrast;
   model — a cabinet's parts list, a board's sizes, how a front opens (mm, no three.js);
   fittings — FITTINGS, their holes and mates, hinges, strips, feet; shapes — the fittings' bodies (fittingShape, fitMesh);
   parts — doors turning, edge banding, parts → meshes (buildParts);
   room — a room's dimension lines, clipping, footprint, disposal; ui — palette, context menu, long press, files, clipboard.
   Rooms (js/rooms/<room>/, js/rooms/hall.js) call these with their own parts and finishes. */

/* ---------- the EGGER catalog (EGGER_CATALOG from build.js) ---------- */
// a board: what the cabinets are made of (ЛДСП, МДФ, worktops); the catalog's other products (edging, HPL…) — not offered
const EGGER_BOARD_PRODS=['ldsp','mdf_fw','ps_top','ps_smart'];
const eggerIsBoard=d=>!!(d&&d.products&&d.products.some(p=>EGGER_BOARD_PRODS.includes(p)));
// lazy-load pre-rotated 900x1600 JPEG data-URI from egger/plates/<stem>.js via parent <script> (works on file:// and http://)
function loadEggerPlate(relJs,stem,cb){
  let host=window;
  try{if(parent&&parent!==window&&parent.document&&parent.document.head)host=parent;}catch(e){}
  const cache=host.__eggerPlateCache||(host.__eggerPlateCache={});
  const wait=host.__eggerPlateWait||(host.__eggerPlateWait={});
  if(!host.__eggerPlate){
    host.__eggerPlate=function(k,uri){
      cache[k]=uri;
      const q=wait[k];delete wait[k];
      if(q)q.forEach(fn=>fn(uri));
    };
  }
  if(cache[stem]){cb(cache[stem]);return;}
  if(wait[stem]){wait[stem].push(cb);return;}
  const doc=host.document;if(!doc||!doc.head)return;
  wait[stem]=[cb];
  const sc=doc.createElement('script');
  sc.src='egger/'+relJs;
  // not loaded (no file beside the page): the decor stays in its colour (its texture is kept: getTex), and the console says which
  sc.onerror=()=>{delete wait[stem];sc.remove();console.warn('EGGER: не загрузилась текстура '+sc.src);};
  doc.head.appendChild(sc);
}
// a decor's roughness by its structure's finish (EGGER.structures); other finishes — the material's own
const FINISH_ROUGH={gloss:.18,supermatt:.82,matt:.6};
/* the EGGER catalog: EGGER — it, null while it has not loaded or if it did not (then the basic decors are their stand-ins: BASIC_DECORS,
   furniture/ui.js); EGGER_ID — a decor's id by its code. loadEggerCatalog(cb) — the catalog to cb, null if it did not load:
   now the one built in (EGGER_CATALOG, build.js), later from the API */
let EGGER=null,EGGER_ID={};
function loadEggerCatalog(cb){cb(typeof EGGER_CATALOG!=='undefined'&&EGGER_CATALOG&&EGGER_CATALOG.decors?EGGER_CATALOG:null);}
loadEggerCatalog(c=>{
  if(!c)return;
  EGGER=c;EGGER_ID={};
  Object.entries(c.decors).forEach(([id,d])=>{if(!EGGER_ID[d.code])EGGER_ID[d.code]=id;});
  registerEgger();
});
// the catalog's textured boards into DECORS (their photo: an old DECORS entry of the same code, else the lazy plate: build.js checks it is there)
function registerEgger(){
  const legacyByCode={};
  Object.values(DECORS).forEach(e=>{if(e.code&&e.img)legacyByCode[e.code]=e;});
  // a plate's size on the board, mm (the catalog's, egger/fetch-decors.js): its picture is turned, the grain along V
  const plMm=EGGER.meta&&EGGER.meta.imageSizesMm&&EGGER.meta.imageSizesMm.plate||[2311,1300];
  Object.entries(EGGER.decors).forEach(([id,d])=>{
    if(DECORS[id]||d.category==='uni'||d.category==='white'||!eggerIsBoard(d))return;
    const leg=legacyByCode[d.code],imgs=EGGER.images&&EGGER.images[d.image]||{};
    const st=EGGER.structures&&EGGER.structures[d.structure]||{};
    const col=d.color||{};
    const base={name:d.name,code:d.code,h:col.h??30,s:col.s??30,l:col.l??50,finish:st.finish||'',
      boardKind:d.products&&d.products.includes('ldsp')?'ДСП':'МДФ',wrap:'repeat'};
    if(leg){Object.assign(base,{img:leg.img,imgW:leg.imgW,imgH:leg.imgH,gain:leg.gain});}
    else Object.assign(base,{plateJs:imgs.plateJs,plateKey:imgs.plateJs.replace(/^plates\/|\.js$/g,''),
      imgW:plMm[1],imgH:plMm[0]});
    DECORS[id]=base;
  });
}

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
  if(d.img||d.plateJs){
    // real decor photo; start with a solid HSL canvas so there is no black flash while loading
    const ph=document.createElement('canvas');ph.width=ph.height=4;
    const pg=ph.getContext('2d');pg.fillStyle=`hsl(${d.h},${d.s}%,${d.l}%)`;pg.fillRect(0,0,4,4);
    const tex=new THREE.CanvasTexture(ph);
    tex.wrapS=tex.wrapT=d.wrap==='repeat'?THREE.RepeatWrapping:THREE.MirroredRepeatWrapping;tex.encoding=THREE.sRGBEncoding;tex.anisotropy=8;
    tex.repeat.set(RU*1000/d.imgW,RV*1000/d.imgH);
    const im=new Image();
    im.onload=()=>{tex.image=im;tex.needsUpdate=true;};
    if(d.plateJs)loadEggerPlate(d.plateJs,d.plateKey,uri=>{im.src=uri;});
    else im.src=d.img;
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
/* the code of a finish's decor, '' — none (an own colour): a wood stand-in with no code (H1386 «Древесный коричневый») —
   the code of its key's decor (H1386 ST40); a plain one — its own code (the catalog's or a basic one's: basicFin, furniture/ui.js) */
function finCode(f){
  if(!f)return '';
  if(f.type==='wood'){const d=DECORS[f.decor];if(d&&d.code)return d.code;
    const r=Object.values(DECORS).find(e=>e.code&&e.code.split(' ')[0]===f.decor);return r?r.code:'';}
  return f.code||'';
}
// a room without a worktop (the bathroom) has only carcass and front finishes: the other groups are left alone
function applyMaterials(mats,FIN,ec){
  ['carcass','front','top','apron'].forEach(k=>{
    const m=mats[k],f=finOf(FIN,k);if(!f)return;
    if(f.type==='uni'){m.map=null;m.color.copy(new THREE.Color(f.color).convertSRGBToLinear());m.roughness=FINISH_ROUGH[f.finish]??.6;}
    else{const d=DECORS[f.decor];m.map=getTex(f.decor);m.color.setScalar((d.img||d.plateJs)?(d.gain||PHOTO_GAIN):1);m.roughness=FINISH_ROUGH[d.finish]??(k==='front'?.66:.72);}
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
