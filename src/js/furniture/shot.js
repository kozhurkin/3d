/* ---------- a picture of a cabinet's boards (the assembly: a stage's — thumbs.js; the .b3d file's — b3d.js, b3dThumb) ----------
   boardSnap(g, bs, view, size) — boards bs (meshes in group g, as buildParts makes them: userData.part — the part, its box x0…z1, mm,
   g's axes), each in its place: its box's middle (a front shut; a laid-out one standing). Copies of them (their geometry, their finish —
   not as see-through as «Рентген» has them; their edge banding, no holes, no fittings) in a scene of their own, its own light, where g is (as the floor clips
   it). The camera from view — [theta, phi]: round from the front, from straight up, radians, the scene's axes, as the room's camera has
   them (VIEWS[id].persp()) — all of them in its frame (their box's sphere); the sun the camera's way round, higher (SNAP.sun from straight up).
   Drawn by the scene's renderer in the corner of the canvas, size.w × size.h px, copied off it onto a canvas of its own — the frame is
   then drawn over it, so only from a frame hook (sync), before the scene is drawn. → its picture (a data URL; no boards: null) */
const SNAP={fov:30,pad:1.05,sun:.84,bg:0xe9ebe7};
function boardSnap(g,bs,[theta,phi],{w:pw,h:ph}){
  if(!bs.length)return null;
  const S=new THREE.Scene(),G=new THREE.Group(),solid=m=>m.userData.solid||m.material;S.background=new THREE.Color(SNAP.bg);
  g.updateMatrixWorld();G.matrixAutoUpdate=false;G.matrix.copy(g.matrixWorld);S.add(G);
  bs.forEach(m=>{const c=new THREE.Mesh(m.geometry,solid(m)),q=m.userData.part;c.position.set((q.x0+q.x1)/2*MM,(q.y0+q.y1)/2*MM,(q.z0+q.z1)/2*MM);
    m.children.forEach(b=>{if(!b.userData.band)return;const e=new THREE.Mesh(b.geometry,solid(b));
      e.position.copy(b.position);e.quaternion.copy(b.quaternion);e.scale.copy(b.scale);c.add(e);});
    G.add(c);});
  // the camera: on their box's sphere (mm, g's axes), the way view has it (the scene's)
  const ps=bs.map(m=>m.userData.part),lo=['x0','y0','z0'].map(k=>Math.min(...ps.map(q=>q[k]))),hi=['x1','y1','z1'].map(k=>Math.max(...ps.map(q=>q[k])));
  const r=Math.hypot(...hi.map((v,j)=>v-lo[j]))/2,f=SNAP.fov/2*Math.PI/180,d=r/Math.sin(Math.min(f,Math.atan(Math.tan(f)*pw/ph)))*SNAP.pad;
  const T=new THREE.Vector3(...lo.map((v,j)=>(v+hi[j])/2*MM)).applyMatrix4(g.matrixWorld);
  const way=p=>new THREE.Vector3(Math.sin(p)*Math.sin(theta),Math.cos(p),Math.sin(p)*Math.cos(theta)).multiplyScalar(d*MM).add(T);
  const cam=new THREE.PerspectiveCamera(SNAP.fov,pw/ph,Math.max(1,d-r)*MM*.5,(d+r)*MM*2);
  cam.position.copy(way(phi));cam.lookAt(T);
  const sun=new THREE.DirectionalLight(0xffffff,.8);sun.position.copy(way(SNAP.sun));sun.target.position.copy(T);
  S.add(new THREE.HemisphereLight(0xffffff,0x8a7f70,.75),sun,sun.target);
  // in the canvas's corner (bottom left: px of the drawing buffer), copied off it; the renderer as it was
  const pr=renderer.getPixelRatio(),cv=renderer.domElement,vp=renderer.getViewport(new THREE.Vector4()),sc=renderer.getScissor(new THREE.Vector4());
  const st=renderer.getScissorTest(),w=pw/pr,h=ph/pr;
  try{
    renderer.setViewport(0,0,w,h);renderer.setScissor(0,0,w,h);renderer.setScissorTest(true);renderer.render(S,cam);
    const out=document.createElement('canvas');out.width=pw;out.height=ph;
    out.getContext('2d').drawImage(cv,0,cv.height-ph,pw,ph,0,0,pw,ph);return out.toDataURL();
  }finally{renderer.setViewport(vp);renderer.setScissor(sc);renderer.setScissorTest(st);}
}
