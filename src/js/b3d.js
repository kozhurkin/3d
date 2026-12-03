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
function b3dTree(name,build,{rand,saved}={}){
  const A=bzMaker.article({tpl:B3D_TPL,...(rand?{rand}:{})}),model=build(A);
  return {header:A.header(name),doc:A.document(model,saved!=null?{saved}:{})};
}
// → Promise of the .b3d bytes (Uint8Array); deflate — zlib (the browser's own by default, in Node b => zlib.deflateSync(b))
function b3dFile(name,build,{deflate,...o}={}){
  return bzFile.write(b3dTree(name,build,o),deflate||bzFile.deflateBrowser);
}
