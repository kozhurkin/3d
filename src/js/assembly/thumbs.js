/* ---------- a stage's picture (overlay.js: the tip over the scale; the cards) ----------
   thumbShot(g, parts) — boards parts (a stage's: timeline.js, stages[].parts) of layout group g standing in the cabinet, as at the end:
   a carcass put together, a stage on the places — its boards (the fronts). Copies of them (their geometry, their finish — not as
   see-through as «Рентген» has them; their edge banding, no holes, no fittings) in a scene of their own, its own light; the camera
   from the front, above (THUMB: th — round from the front, ph — from straight up, radians), all of them in its frame (their box's sphere).
   Drawn by the scene's renderer in the corner of the canvas, THUMB.w × THUMB.h px, copied off it onto a canvas of its own — the frame
   is then drawn over it, so only from a frame hook (sync), before the scene is drawn. → its picture (a data URL; none of them: null) */
const THUMB={w:192,h:108,fov:30,th:.45,ph:1.1,pad:1.05,bg:0xe9ebe7};
function thumbShot(g,parts){
  const set=new Set(parts),bs=g.children.filter(m=>m.userData.lay&&set.has(m.userData.part));if(!bs.length)return null;
  const S=new THREE.Scene(),G=new THREE.Group(),solid=m=>m.userData.solid||m.material;S.background=new THREE.Color(THUMB.bg);
  g.updateMatrixWorld();G.matrixAutoUpdate=false;G.matrix.copy(g.matrixWorld);S.add(G);   // (where the cabinet stands: as the floor clips it)
  bs.forEach(m=>{const c=new THREE.Mesh(m.geometry,solid(m));c.position.copy(m.userData.lay.from);
    m.children.forEach(b=>{if(!b.userData.band)return;const e=new THREE.Mesh(b.geometry,solid(b));
      e.position.copy(b.position);e.quaternion.copy(b.quaternion);e.scale.copy(b.scale);c.add(e);});
    G.add(c);});
  // the camera: on their box's sphere (mm, the room's axes — g's), from the front above
  const ps=bs.map(m=>m.userData.part),lo=['x0','y0','z0'].map(k=>Math.min(...ps.map(q=>q[k]))),hi=['x1','y1','z1'].map(k=>Math.max(...ps.map(q=>q[k])));
  const c=lo.map((v,j)=>(v+hi[j])/2),r=Math.hypot(...hi.map((v,j)=>v-lo[j]))/2,f=THUMB.fov/2*Math.PI/180;
  const d=r/Math.sin(Math.min(f,Math.atan(Math.tan(f)*THUMB.w/THUMB.h)))*THUMB.pad;
  const dir=[Math.sin(THUMB.th)*Math.sin(THUMB.ph),Math.cos(THUMB.ph),Math.cos(THUMB.th)*Math.sin(THUMB.ph)];
  const W=v=>new THREE.Vector3(v[0]*MM,v[1]*MM,v[2]*MM).applyMatrix4(g.matrixWorld);
  const cam=new THREE.PerspectiveCamera(THUMB.fov,THUMB.w/THUMB.h,Math.max(1,d-r)*MM*.5,(d+r)*MM*2);
  cam.position.copy(W(c.map((v,j)=>v+dir[j]*d)));cam.lookAt(W(c));
  const sun=new THREE.DirectionalLight(0xffffff,.8);sun.position.copy(W(c.map((v,j)=>v+[d*.5,d,d][j])));sun.target.position.copy(W(c));
  S.add(new THREE.HemisphereLight(0xffffff,0x8a7f70,.75),sun,sun.target);
  // in the canvas's corner (bottom left: px of the drawing buffer), copied off it; the renderer as it was
  const pr=renderer.getPixelRatio(),cv=renderer.domElement,vp=renderer.getViewport(new THREE.Vector4()),sc=renderer.getScissor(new THREE.Vector4());
  const st=renderer.getScissorTest(),w=THUMB.w/pr,h=THUMB.h/pr;
  try{
    renderer.setViewport(0,0,w,h);renderer.setScissor(0,0,w,h);renderer.setScissorTest(true);renderer.render(S,cam);
    const out=document.createElement('canvas');out.width=THUMB.w;out.height=THUMB.h;
    out.getContext('2d').drawImage(cv,0,cv.height-THUMB.h,THUMB.w,THUMB.h,0,0,THUMB.w,THUMB.h);return out.toDataURL();
  }finally{renderer.setViewport(vp);renderer.setScissor(sc);renderer.setScissorTest(st);}
}
