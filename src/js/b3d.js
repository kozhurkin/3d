/* ---------- export: cabinets → one .b3d (an article of Bazis-Mebelshchik) ----------
   The file is written by the viewer's own modules, shared, not copied: bzFile — viewer/src/bz.js (the tree → bytes),
   bzMaker — viewer/src/maker.js (panels, hardware, blocks, the document). The format — viewer/B3D_FORMAT.md, the plan — B3D_EXPORT.md.
   What an article takes from a file of Bazis (version, estimate, camera, HardwareKey, AppVersion) — constants here, as they are
   in viewer/samples/тумбаВан.b3d; no catalogue hardware: what the cabinets hold is made by code. */
const B3D_TPL=(()=>{
  const {node,i,f,s,b,flag}=bzFile,xyz=bzMaker.xyz;
  const hex=h=>Uint8Array.from(h.match(/../g),x=>parseInt(x,16));
  // the thumbnail for now: a plain light grey PNG 128×128
  const THUMB=hex('89504e470d0a1a0a0000000d49484452000000800000008008020000004c5cf69c000000c34944415478daedd1310100000cc230fc0b450732b6'
    +'2395d0a43a2d160000200000040080000010000002004000000800000100200000040080000010000002004000000800000100200000040080000010000002004000000800'
    +'000100200000040080000010000002004000000800000002004000000800000100200000040080000010000002004000000800000100200000040080000010000002004000'
    +'000800000100200000040080000010000002004000000800000100200000040080007c68d0638a15194b1e250000000049454e44ae426082');
  const camera=node('Camera',f('AngleX',23),f('AngleY',-28),f('MoveX',-19.513765742590742),f('MoveY',131.32332722634214),
    f('Scale',1.7132654299066365),xyz('FixedPos',[0,0,0]),
    flag('Perspective',false),f('PerspAspect',6.1),xyz('NavPos',[0,0,0]),f('NavAngleOfView',60),
    node('NavRot',f('x',0.19344585472147957),f('y',-0.23706524208681554),f('z',-0.04823146861599858),f('q',0.9508167529658592)));
  const doc=node(null,i('VersionMajor',23),i('VersionMinor',15),
    b('Estimate',bzFile.enc1251('<Estimate><Order><OrderName/><CreatorName/><OrderCount>1</OrderCount></Order></Estimate>')),
    node('FurnList'),camera,i('HardwareKey',6160537),s('AppVersion','2023.10.30.38061'));
  return {header:node('Header',b('Thumbnail',THUMB)),doc};
})();

// the tree of an article: build(A) → the objects of its model (A — bzMaker.article: A.panel, A.hardware, A.block, A.frame…);
// rand — numbers for the FastID of hardware, saved — the date it was saved (TDateTime)
// thumb — the picture of the article (PNG bytes), none — B3D_TPL's
function b3dTree(name,build,{rand,saved,thumb}={}){
  const A=bzMaker.article({tpl:B3D_TPL,...(rand?{rand}:{})}),model=build(A);
  return {header:A.header(name,thumb?{thumb}:{}),doc:A.document(model,saved!=null?{saved}:{})};
}
// → Promise of the .b3d bytes (Uint8Array); deflate — zlib (the browser's own by default, in Node b => zlib.deflateSync(b))
function b3dFile(name,build,{deflate,...o}={}){
  return bzFile.write(b3dTree(name,build,o),deflate||bzFile.deflateBrowser);
}

/* ---------- a room's cabinets → an article: the button «В Базис (.b3d)» of the bathroom and the hall (roomKit, cfg.b3d) ----------
   VIEWS[id].b3d() — what the kit gives: parts (mm, room axes), units ([[u, name]] of «Раскладка»), FIN, band (mm).
   Each part — a panel 4002 in the block 1005 of its carcass (u); the article's frame 1001 round them all, its corner at the parts' least corner.
   Each fitting (its holes in the boards carry it: fit, furniture.js) — hardware 3001 with its holes, no mesh, in the block of the board it is
   given for (its holes there not mates), after the panels; its FastID its own (b3dFittings).
   A door — a block 1005 of its panel and the fittings given for it (its hinges' cups) in its carcass's, in its place among the parts,
   turning as in the app (b3dDoorAxis).
   The names of the boards and the bands in the factory's base — B3D_MAT, B3D_BAND (key: the decor or the colour of the finish / thickness);
   not in them — made up of the finish's name. For now the names are made up (B3D_EXPORT.md: open questions) */
const B3D_MAT={'H1386/16':'ЛДСП EGGER H1386 ST40 16 мм','#6E7173/16':'ЛДСП EGGER U963 ST9 Диамант серый 16 мм'};
const B3D_BAND={'H1386/0.8':'Кромка ПВХ 0,8 H1386 ST40','#6E7173/0.8':'Кромка ПВХ 0,8 U963 ST9'};
const b3dFinKey=f=>f.type==='wood'?f.decor:f.color;
const b3dMat=(fin,mat,t)=>mat==='back'?B3D_MAT['back/'+t]||'ХДФ '+t+' мм':B3D_MAT[b3dFinKey(fin)+'/'+t]||`ЛДСП ${t} мм · ${finName(fin)}`;
const b3dBandWidth=t=>({16:19,18:22})[t]||t+4;   // the band's width for a board t thick, mm
const b3dComma=v=>String(v).replace('.',',');
// Thick of a band in the file: as Bazis has it (its sample: «0,8х19» — 1.0, and so it must be), not the band's own
const B3D_BAND_THICK={0.8:1};
const b3dBand=(fin,band,t)=>{const w=b3dBandWidth(t),sign=`${b3dComma(band)}х${w}`;
  return {mat:B3D_BAND[b3dFinKey(fin)+'/'+band]||`Кромка ${sign} · ${finName(fin)}`,sign,thick:B3D_BAND_THICK[band]??band,width:w};};
/* how a board lies, by the axis across it (its thickness; B3D_FORMAT.md §5): x — a side, y — a horizontal, z — a frontal. q — its turn
   (bzMaker), at — Trans (mm) from its box, wh — the room axes of the contour's width and height, seg — the edge of the box each
   segment of the contour (rectContour: 0 bottom, 1 right, 2 top, 3 left) lies on */
const B3D_LIE=[
  {q:'Q_SIDE',at:p=>[p.x1,p.y0,p.z0],wh:['z','y'],seg:['y0','z1','y1','z0']},
  {q:'Q_HORIZ',at:p=>[p.x0,p.y0,p.z1],wh:['x','z'],seg:['z1','x1','z0','x0']},
  {q:'Q_FRONT',at:p=>[p.x0,p.y0,p.z0],wh:['x','y'],seg:['y0','x1','y1','x0']}];
// a fitting's name in the file: «name\rarticle» as Bazis has them (FITTINGS: art), none — the name alone
const b3dFitName=id=>{const F=FITTINGS[id];return F.art?F.name+'\r'+F.art:F.name;};
// the fittings in the parts' holes, in their order → [{id, at, part: the board it is given for, u: its carcass, holes}]
function b3dFittings(parts){
  const all=new Map();
  parts.forEach(q=>(q.holes||[]).forEach(h=>{
    if(!h.fit)throw new Error(`Отверстие без крепежа: ${q.name}, ${h.k} в точке ${h.at}`);
    const k=JSON.stringify(h.fit);if(!all.has(k))all.set(k,{id:h.fit.id,at:h.fit.at,u:undefined,holes:[]});
    const e=all.get(k);e.holes.push(h);if(!h.mate&&e.u===undefined){e.u=q.u;e.part=q;}}));
  return [...all.values()];
}
/* a door's axis (mm, room axes) as the app turns it (buildParts): a side-hung one (hinge L, R) — on its hinge-side edge at its outer face,
   one on a pivot — there; s: the app turns it by s·a about +Y, a > 0 opening it. Bazis turns a block's Anim by the right-hand rule about
   AxisEnd − AxisStart (B3D_FORMAT.md §5) → the axis runs s·(+Y). A door of another kind (tilting, sliding) — not yet */
function b3dDoorAxis(p){
  if(p.pivot)return {x:p.pivot.x,z:p.pivot.z,s:p.pivot.s};
  if(p.hinge==='L'||p.hinge==='R')return {x:p.hinge==='L'?p.x0:p.x1,z:p.z1,s:p.hinge==='L'?-1:1};
  throw new Error(`Дверь «${p.name}» (${p.hinge}) в .b3d пока не выгружается`);
}
const b3dDoor=p=>p.mat==='front'&&!!(p.hinge||p.pivot);
// the objects of the article: A — bzMaker.article
function b3dModel(A,{parts,units,FIN,band}){
  const K='xyz',lo=[0,1,2].map(k=>Math.min(...parts.map(p=>p[K[k]+'0']))),hi=[0,1,2].map(k=>Math.max(...parts.map(p=>p[K[k]+'1'])));
  const panel=p=>{
    const q={};[0,1,2].forEach(k=>{q[K[k]+'0']=p[K[k]+'0']-lo[k];q[K[k]+'1']=p[K[k]+'1']-lo[k];});
    const s=[0,1,2].map(k=>q[K[k]+'1']-q[K[k]+'0']),t=s.indexOf(Math.min(...s)),L=B3D_LIE[t],size=a=>q[a+'1']-q[a+'0'];
    // the grain as the app draws it (partMesh): along the contour's width — TexDir 1 (tex 'h'), along its height — TexDir 2
    const grain=K[frontGrain(p)??s.indexOf(Math.max(...s))],fin=finOf(FIN,p.mat),e=band&&b3dBand(fin,band,s[t]);
    const edges=e?(p.band||[]).map(b=>L.seg.indexOf(b)).filter(j=>j>=0).sort((a,b)=>a-b).map(j=>[j,e]):[];
    const [x,y,z]=L.at(q);
    return A.panel({name:p.name,x,y,z,q:bzMaker[L.q],w:size(L.wh[0]),h:size(L.wh[1]),thick:s[t],mat:b3dMat(fin,p.mat,s[t]),
      tex:grain===L.wh[0]?'h':'v',edges});
  };
  /* a fitting: placed at its point, not turned — its holes from it in the article's axes: the mouth, the way in (Dir), Ø/2, the depth,
     DrillMode 1 — through, 2 — not */
  const hardware=e=>{const at=e.at.map((v,k)=>v-lo[k]);
    return A.hardware(b3dFitName(e.id),at,[],e.holes.map(h=>{const d=[0,0,0];d[K.indexOf(h.ax)]=h.s;
      return [h.at.map((v,k)=>v-lo[k]-at[k]),d,h.d/2,h.depth,h.through?1:2];}));};
  const fits=b3dFittings(parts),model=[A.frame(...[0,1,2].map(k=>hi[k]-lo[k]))],known=new Set(units.map(([u])=>u));
  // a part: a panel, a door — its block, turning about its axis (from its bottom to its top, or back: b3dDoorAxis) along its height
  const item=p=>{
    if(!b3dDoor(p))return panel(p);
    const a=b3dDoorAxis(p),x=a.x-lo[0],z=a.z-lo[2],ends=[[x,p.y0-lo[1],z],[x,p.y1-lo[1],z]];
    if(a.s<0)ends.reverse();
    return A.block(p.name,[panel(p),...fits.filter(e=>e.part===p).map(hardware)],{anim:A.anim(1,...ends)});
  };
  const loose=e=>!b3dDoor(e.part);   // (a door's fittings: in its block)
  units.forEach(([u,name])=>{const ps=parts.filter(p=>p.u===u);
    if(ps.length)model.push(A.block(name,[...ps.map(item),...fits.filter(e=>e.u===u&&loose(e)).map(hardware)]));});
  // (a part or a fitting of no carcass: on its own)
  model.push(...parts.filter(p=>!known.has(p.u)).map(item),...fits.filter(e=>!known.has(e.u)&&loose(e)).map(hardware));
  return model;
}
const b3dName=id=>ROOMS.find(r=>r.id===id).name;
// → Promise of the room's .b3d bytes; o — as b3dFile's (deflate, rand, saved)
const b3dRoom=(id,o)=>b3dFile(b3dName(id),A=>b3dModel(A,VIEWS[id].b3d()),o);
/* the thumbnail: the scene as it is on screen, the middle square of it, 256 × 256 → Promise of the PNG's bytes; null — no picture
   (no WebGL, no canvas): the file keeps B3D_TPL's */
function b3dThumb(){
  try{
    renderer.render(scene,camera);   // (drawn just now: the canvas still has it, whatever preserveDrawingBuffer)
    const src=renderer.domElement,c=document.createElement('canvas'),n=Math.min(src.width,src.height);c.width=c.height=256;
    c.getContext('2d').drawImage(src,(src.width-n)/2,(src.height-n)/2,n,n,0,0,256,256);
    return new Promise(ok=>c.toBlob(b=>b?b.arrayBuffer().then(a=>ok(new Uint8Array(a)),()=>ok(null)):ok(null),'image/png')).catch(()=>null);
  }catch(e){return Promise.resolve(null);}
}
// the bytes saved as a file of this name (the browser's download)
function b3dSave(u8,name){
  const url=URL.createObjectURL(new Blob([u8],{type:'application/octet-stream'})),a=document.createElement('a');
  a.href=url;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),10000);
}
