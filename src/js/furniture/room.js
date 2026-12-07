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
