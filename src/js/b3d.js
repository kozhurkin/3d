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

/* ---------- a room's cabinets → an article: «3D-модель (.b3d)» in the menu «Скачать» of the bathroom and the hall (roomKit, cfg.b3d),
   «Для раскроя (.b3d)» — the same without blocks (flat) ----------
   VIEWS[id].b3d() — what the kit gives: parts (mm, room axes), fits (the cabinet's fittings: partList), units ([[u, name]] of «Раскладка»), FIN, band (mm).
   Each part — a panel 4002 in the block 1005 of its carcass (u); the article's frame 1001 round them all, its corner at the parts' least corner.
   Each fitting (fits) — hardware 3001 with its holes and its mates, no mesh, in the block of the board it is given for, after the panels;
   its FastID its own (b3dFittings).
   A door — a block 1005 of its panel and the fittings given for it (its hinges' cups) in its carcass's, in its place among the parts,
   its Anim as the app opens it (doorAxis, furniture/model.js: a turning one — 1 about its axis, a sliding one — 2 along it, as far).
   The names of the boards and the bands — as the factory's base has them (CUTTING.md, step 5): b3dMat, b3dBand */
/* a finish → {code, name} of its decor: a wood one — its DECORS entry (a stand-in with no code, as H1386 «Древесный коричневый» —
   the decor coded by its key: C1386 «Дуб Каселла коричневый», H1386 ST40); a plain colour — its EGGER_CATALOG or PALETTE_UNI entry. None — an error */
function b3dDecor(fin){
  if(fin.type==='wood'){let d=DECORS[fin.decor];
    if(d&&!d.code)d=Object.values(DECORS).find(e=>e.code&&e.code.split(' ')[0]===fin.decor);
    if(d&&d.code)return {code:d.code,name:d.name};}
  else{
    if(fin.code&&fin.label)return {code:fin.code,name:fin.label};
    if(fin.decor&&typeof EGGER_CATALOG!=='undefined'&&EGGER_CATALOG&&EGGER_CATALOG.decors[fin.decor]){
      const e=EGGER_CATALOG.decors[fin.decor];return {code:e.code,name:e.name};}
    const u=PALETTE_UNI.find(e=>e.name===fin.name)||PALETTE_UNI.find(e=>e.c===fin.color);if(u)return {code:u.code,name:u.label};
  }
  throw new Error(`Нет кода декора для названия материала: ${finName(fin)}`);
}
const B3D_KIND='ДСП';   // the kind of a board in its name: the cabinets' boards are ЛДСП
// a board: «H1385 ST40 16 мм ДСП Дуб Каселла натуральный»; an HDF back (none in the bathroom and the hall) — «ХДФ 4 мм», not from the base
const b3dMat=(fin,mat,t)=>{if(mat==='back')return `ХДФ ${t} мм`;const d=b3dDecor(fin);return `${d.code} ${t} мм ${B3D_KIND} ${d.name}`;};
const b3dBandWidth=t=>({16:19,18:22})[t]||t+4;   // the band's width for a board t thick, mm
const b3dComma=v=>String(v).replace('.',',');
// Thick of a band in the file: as Bazis has it (its sample: «0,8х19» — 1.0, and so it must be), not the band's own
const B3D_BAND_THICK={0.8:1};
// a band: «H1385 ST40 19х0,8 мм КРОМКА ABS Дуб Каселла натуральный» (Sign — «0,8х19», as in Bazis's sample)
const b3dBand=(fin,band,t)=>{const w=b3dBandWidth(t),d=b3dDecor(fin);
  return {mat:`${d.code} ${w}х${b3dComma(band)} мм КРОМКА ABS ${d.name}`,sign:`${b3dComma(band)}х${w}`,thick:B3D_BAND_THICK[band]??band,width:w};};
/* how a board lies, by the axis across it (its thickness; B3D_FORMAT.md §5): x — a side, y — a horizontal, z — a frontal. q — its turn
   (bzMaker), at — Trans (mm) from its box, wh — the room axes of the contour's width and height, seg — the edge of the box each
   segment of the contour (rectContour: 0 bottom, 1 right, 2 top, 3 left) lies on */
const B3D_LIE=[
  {q:'Q_SIDE',at:p=>[p.x1,p.y0,p.z0],wh:['z','y'],seg:['y0','z1','y1','z0']},
  {q:'Q_HORIZ',at:p=>[p.x0,p.y0,p.z1],wh:['x','z'],seg:['z1','x1','z0','x0']},
  {q:'Q_FRONT',at:p=>[p.x0,p.y0,p.z0],wh:['x','y'],seg:['y0','x1','y1','x0']}];
// a fitting's name in the file: «name\rarticle» as Bazis has them (FITTINGS: art), none — the name alone
const b3dFitName=f=>{const F=FITTINGS[f.id],n=fittingName(f);return F.art?n+'\r'+F.art:n;};
/* the cabinet's fittings (fits) → [{name, at, part: the board it is given for, u: its carcass, holes: its holes and its mates}];
   a hole of the parts in none of them, or a fitting in no board — an error (fitter, hingeCups… make the holes: furniture/fittings.js).
   A hinge — for now two: its cup (its name and type) with the door, its plate's screws (FITTINGS.hinge.plate) with the side */
function b3dFittings(parts,fits){
  const all=new Set(fits.flatMap(f=>[...f.holes,...f.mates]));
  parts.forEach(q=>(q.holes||[]).forEach(h=>{if(!all.has(h))throw new Error(`Отверстие без крепежа: ${q.name}, ${h.k} в точке ${h.at}`);}));
  return fits.flatMap(f=>{if(!f.part)throw new Error(`${FITTINGS[f.id].name} в точке ${f.at}: ни в одной детали`);
    const one={name:b3dFitName(f),at:f.at,part:f.part,u:f.part.u};
    if(f.id!=='hinge'||!f.into)return [{...one,holes:[...f.holes,...f.mates]}];
    const at=[0,1,2].map(k=>f.mates.reduce((a,h)=>a+h.at[k],0)/f.mates.length);
    return [{...one,holes:f.holes},{name:FITTINGS.hinge.plate,at,part:f.into,u:f.into.u,holes:f.mates}];});
}
/* the objects of the article: A — bzMaker.article. flat — for cutting (CUTTING.md: the blocks broken): the same panels and fittings
   in the same order, but no blocks — of a carcass, of a door (its Anim with it); they stand at the origin, nothing moves */
function b3dModel(A,{parts,fits:list,units,FIN,band},{flat=false}={}){
  const K='xyz',lo=[0,1,2].map(k=>Math.min(...parts.map(p=>p[K[k]+'0']))),hi=[0,1,2].map(k=>Math.max(...parts.map(p=>p[K[k]+'1'])));
  const panel=p=>{
    const q={};[0,1,2].forEach(k=>{q[K[k]+'0']=p[K[k]+'0']-lo[k];q[K[k]+'1']=p[K[k]+'1']-lo[k];});
    const {t,thick,grain}=board(p),L=B3D_LIE[t],size=a=>q[a+'1']-q[a+'0'];
    // the grain as the app draws it (partMesh): along the contour's width — TexDir 1 (tex 'h'), along its height — TexDir 2
    const fin=finOf(FIN,p.mat),e=band&&b3dBand(fin,band,thick);
    const edges=e?(p.band||[]).map(b=>L.seg.indexOf(b)).filter(j=>j>=0).sort((a,b)=>a-b).map(j=>[j,e]):[];
    const [x,y,z]=L.at(q);
    return A.panel({name:p.name,x,y,z,q:bzMaker[L.q],w:size(L.wh[0]),h:size(L.wh[1]),thick,mat:b3dMat(fin,p.mat,thick),
      tex:K[grain]===L.wh[0]?'h':'v',edges});
  };
  /* a fitting: placed at its point, not turned — its holes from it in the article's axes: the mouth, the way in (Dir), Ø/2, the depth,
     DrillMode 1 — through, 2 — not */
  const hardware=e=>{const at=e.at.map((v,k)=>v-lo[k]);
    return A.hardware(e.name,at,[],e.holes.map(h=>{const d=[0,0,0];d[K.indexOf(h.ax)]=h.s;
      return [h.at.map((v,k)=>v-lo[k]-at[k]),d,h.d/2,h.depth,h.through?1:2];}));};
  const fits=b3dFittings(parts,list),model=[A.frame(...[0,1,2].map(k=>hi[k]-lo[k]))],known=new Set(units.map(([u])=>u));
  // a part → its objects: a panel; a door — its block of its panel and its fittings, its Anim on its axis (doorAxis: from a to b, in the article's axes)
  const item=p=>{
    const d=doorAxis(p);if(!d)return [panel(p)];
    const at=v=>v.map((c,k)=>c-lo[k]),objs=[panel(p),...fits.filter(e=>e.part===p).map(hardware)];
    return flat?objs:[A.block(p.name,objs,{anim:A.anim(d.kind==='turn'?1:2,at(d.a),at(d.b))})];
  };
  const loose=e=>!doorAxis(e.part);   // (a door's fittings: with it)
  units.forEach(([u,name])=>{const ps=parts.filter(p=>p.u===u);if(!ps.length)return;
    const objs=[...ps.flatMap(item),...fits.filter(e=>e.u===u&&loose(e)).map(hardware)];
    model.push(...(flat?objs:[A.block(name,objs)]));});
  // (a part or a fitting of no carcass: on its own)
  model.push(...parts.filter(p=>!known.has(p.u)).flatMap(item),...fits.filter(e=>!known.has(e.u)&&loose(e)).map(hardware));
  return model;
}
const b3dName=id=>ROOMS.find(r=>r.id===id).name;
// → Promise of the room's .b3d bytes; flat — for cutting, no blocks (b3dModel); o — as b3dFile's (deflate, rand, saved, thumb)
const b3dRoom=(id,{flat,...o}={})=>b3dFile(b3dName(id),A=>b3dModel(A,VIEWS[id].b3d(),{flat}),o);
/* the thumbnail: room id's cabinets — every board of its article (a front shut), from the angles its tab opens with (VIEWS[id].persp():
   boardSnap, furniture/shot.js), B3D_THUMB px; drawn in the canvas's corner, the scene then drawn again over it → Promise of the PNG's
   bytes; null — no picture (no WebGL, no canvas): the file keeps B3D_TPL's */
const B3D_THUMB={w:256,h:256};
function b3dThumb(id){
  try{
    const V=VIEWS[id],g=V.furniture().model,ps=new Set(V.b3d().parts),bs=[];
    const walk=o=>{if(ps.has(o.userData.part)&&!o.userData.lay)bs.push(o);else o.children.forEach(walk);};walk(g);
    let url;try{url=boardSnap(g,bs,V.persp(),B3D_THUMB);}finally{renderer.render(scene,camera);}
    if(!url)return Promise.resolve(null);
    const bin=atob(url.slice(url.indexOf(',')+1));return Promise.resolve(Uint8Array.from(bin,c=>c.charCodeAt(0)));
  }catch(e){return Promise.resolve(null);}
}
