/* ---------- engine: renderer, scene, light, orbit camera, camera debug, render loop ----------
   One scene for every tab. Other modules hook into the loop through frameHooks (called after the camera moves). */
const MM=.001;
const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- the apartment as built now (js/apartment.js) ----------
   Its sizes are edited on the plan: setModel() swaps the model, then modelHooks rebuild what depends on it
   (walls, doors, floors, dimensions…). The sizes remembered in this browser (apt-model-v1) are the ones to start with. */
let A,H,hLen,kZ0,kZ1,xL,xB1,kW,xSh,bWs,zB0,zEnd,winX,zV0,bx,bz,WALLS,ROOMS,BOX,CX,CZ;
const MKEY='apt-model-v1';
const modelHooks=[];
function useModel(a){
  ({A,H,hLen,kZ0,kZ1,xL,xB1,kW,xSh,bWs,zB0,zEnd,winX,zV0,bx,bz,WALLS,ROOMS,BOX}=apartment(a));
  CX=(BOX.x0+BOX.x1)/2*MM;CZ=(BOX.z0+BOX.z1)/2*MM;
}
function setModel(a){useModel(a);modelHooks.forEach(f=>f());}
// only the sizes that differ from the defaults, so a later change of a default still reaches the sizes nobody touched
const modelDiff=()=>Object.fromEntries(Object.entries(A).filter(([k,v])=>k in APT_A&&APT_A[k]!==v));   // a size the model no longer has (an old save's) is dropped
useModel((()=>{try{const a=JSON.parse(localStorage.getItem(MKEY)||'null');if(a&&!aptProblems(a).length)return a;}catch(e){}return {};})());

/* ---------- three setup ---------- */
const canvas=document.getElementById('c'), viewer=document.getElementById('viewer');
const renderer=new THREE.WebGLRenderer({canvas,antialias:true});
renderer.setPixelRatio(Math.min(devicePixelRatio,2));
renderer.outputEncoding=THREE.sRGBEncoding;
renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.05;
renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
renderer.localClippingEnabled=true;   // furniture is clipped at the floor and on the plan at the walls' height (furniture/room.js: furnClip)
const scene=new THREE.Scene();
const camera=new THREE.PerspectiveCamera(35,1,0.01,200);
const hemi=new THREE.HemisphereLight(0xffffff,0x8a7f70,0.75);scene.add(hemi);
const sun=new THREE.DirectionalLight(0xffffff,1);
sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);sun.shadow.bias=-0.0005;
Object.assign(sun.shadow.camera,{left:-4.6,right:4.6,top:4.6,bottom:-4.6,near:.5,far:30});   // covers the whole apartment from any direction
sun.target.position.set(CX,0,CZ);   // the view sets where the sun aims; the light settings are shared by all views
scene.add(sun);scene.add(sun.target);
// sun around its target: az — from +z (window side) toward +x, el — above the horizon.
// Defaults and 100 % match the room tabs, so the walls have the same tone there and here
const LIGHT0={az:-35,el:45,i:100,a:100};
function placeSun(){
  // R m from its target toward (az, el), all three from it: the rays el above the horizon however high it aims (a room's: half its height)
  const L=S.light,a=L.az*Math.PI/180,e=L.el*Math.PI/180,R=10,c=sun.target.position;
  sun.position.set(c.x+R*Math.cos(e)*Math.sin(a),c.y+R*Math.sin(e),c.z+R*Math.cos(e)*Math.cos(a));
  sun.intensity=L.i/100;hemi.intensity=.75*L.a/100;
}

/* theme colors for the scene (applyTheme lives in walls.js, loaded later) */
function css(v){return getComputedStyle(document.documentElement).getPropertyValue(v).trim();}
matchMedia('(prefers-color-scheme: dark)').addEventListener('change',()=>applyTheme());
new MutationObserver(()=>applyTheme()).observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']});

/* ---------- orbit ---------- */
const cam={theta:-.5,phi:.9,r:8,target:new THREE.Vector3(CX,0,CZ)};
const goal={theta:-.5,phi:.9,r:8};
const goalT=new THREE.Vector3(CX,0,CZ);
// turn toward the goal angle the short way round
// where the camera stands once it reaches its goal (m)
function goalPosition(){const sp=Math.sin(goal.phi);return new THREE.Vector3(goalT.x+goal.r*sp*Math.sin(goal.theta),goalT.y+goal.r*Math.cos(goal.phi),goalT.z+goal.r*sp*Math.cos(goal.theta));}
function shortWay(){
  while(goal.theta-cam.theta>Math.PI)goal.theta-=2*Math.PI;
  while(cam.theta-goal.theta>Math.PI)goal.theta+=2*Math.PI;
}
const ptrs=new Map();let pinch0=0;
const _r=new THREE.Vector3(),_u=new THREE.Vector3(),_ad=new THREE.Vector3();
/* the target onto the view's axis at the depth of P (the camera stays where it is and looks the same way), for the camera and
   for its goal: r is then how far the camera is from P along its view. So the pan carries P with the cursor, the wheel and a pinch
   stop R_MIN before it. P behind or at the camera: nothing. */
function anchorAt(P){
  [[cam,cam.target],[goal,goalT]].forEach(([c,t])=>{
    const sp=Math.sin(c.phi);_ad.set(sp*Math.sin(c.theta),Math.cos(c.phi),sp*Math.cos(c.theta));   // from the target to the camera
    const D=c.r-(P.x-t.x)*_ad.x-(P.y-t.y)*_ad.y-(P.z-t.z)*_ad.z;
    if(D>.05){t.addScaledVector(_ad,c.r-D);c.r=D;}
  });
}
// the distance kept in R_MIN–30 m; one already past a limit (the target anchored on something nearer) only goes back toward it
const R_MIN=.1,clampR=(r,r0)=>Math.min(Math.max(30,r0),Math.max(Math.min(R_MIN,r0),r));
function pan(dx,dy){
  const k=2*cam.r*Math.tan(camera.fov*Math.PI/360)/viewer.clientHeight;
  _r.setFromMatrixColumn(camera.matrixWorld,0);_u.setFromMatrixColumn(camera.matrixWorld,1);
  cam.target.addScaledVector(_r,-dx*k).addScaledVector(_u,dy*k);goalT.copy(cam.target);
}
// what the press grabbed: the surface under the first finger or button (the orbit turns about it, the pan carries it), or null
let grabP=null;
/* what the camera moves about or toward now, for the camera's debug (the pivot gizmo, the ray in the mini view, the distance):
   a drag (orbit, pan, a pinch) — the grabbed point, nothing grabbed: the target, from the press till the release;
   the wheel — the point it zooms to, for a moment */
const focus={p:new THREE.Vector3(),drag:false,until:0};
const focusDrag=()=>{focus.drag=true;focus.p.copy(grabP||goalT);};
/* orbit (the left drag): as in SketchUp, about P, the point under the cursor where the drag began (nothing there — about the target,
   the centre of the screen). The target turns about P by the same turn as the view's direction (about the vertical, then about
   the camera's right axis), so P stays where it was on screen. */
function orbit(dx,dy,P){
  const t0=goal.theta,f0=goal.phi;
  goal.theta-=dx*.006;goal.phi=Math.min(1.62,Math.max(.0005,goal.phi-dy*.006));
  if(!P)return;
  const a=goal.theta-t0,b=goal.phi-f0,ca=Math.cos(a),sa=Math.sin(a),cb=Math.cos(b),sb=Math.sin(b);
  let x=goalT.x-P.x,y=goalT.y-P.y,z=goalT.z-P.z;[x,z]=[x*ca+z*sa,z*ca-x*sa];
  // about the right axis k=(kx,0,kz) by b (Rodrigues): v cos b + (k × v) sin b + k (k·v)(1 − cos b)
  const kx=Math.cos(goal.theta),kz=-Math.sin(goal.theta),kv=kx*x+kz*z;
  goalT.set(P.x+x*cb-kz*y*sb+kx*kv*(1-cb),P.y+y*cb+(kz*x-kx*z)*sb,P.z+z*cb+kx*y*sb+kz*kv*(1-cb));
}
let downAt=null;
/* the user moving the camera — a drag (orbit, pan; 6 px off where it was pressed: not a click), a pinch, the wheel: each of camHands
   then (() => void; the assembly in «Раскладка»: its camera theirs) */
const camHands=[],hands=()=>camHands.forEach(f=>f());
// a view that takes the mouse itself (the walk, walk.js): no orbit, pan, zoom or door clicks of its own here
const ownMouse=()=>!!(VIEWS[view]&&VIEWS[view].mouse);
// long press on a door moves it gradually: closed → opens, fully open → closes, part-open → reverses the last direction
// (at 60°/s, or at the door's own holdRate per second if it has one)
const HOLD_MS=500,HOLD_RATE=60*Math.PI/180;let held=null,holdTimer=null;
function holdDoor(d){const dir=d.a<=.01?1:d.a>=d.max-.01?-1:-(d.last||-1);d.last=dir;held={d,dir};d.t=d.a;}
canvas.addEventListener('pointerdown',e=>{
  if(ownMouse())return;
  if(e.pointerType==='mouse'&&e.button!==0&&e.button!==1&&e.button!==2)return;
  downAt=e.button===0&&!e.shiftKey&&ptrs.size===0?{x:e.clientX,y:e.clientY}:null;
  clearTimeout(holdTimer);
  if(downAt){const d0=downAt;holdTimer=setTimeout(()=>{
    if(downAt!==d0||ptrs.size>1)return;
    const d=pickDoor({clientX:d0.x,clientY:d0.y});if(!d)return;
    holdDoor(d);canvas.style.cursor='grabbing';
  },HOLD_MS);}
  if(e.button===1)e.preventDefault();
  const h=ptrs.size===0?hitAt(e):null;grabP=h?h.point.clone():null;if(grabP)anchorAt(grabP);   // a second finger grabs nothing: the pinch
  focusDrag();
  canvas.setPointerCapture(e.pointerId);ptrs.set(e.pointerId,{x:e.clientX,y:e.clientY,pan:e.button===1||e.button===2});
  if(ptrs.size===2){const [a,b]=[...ptrs.values()];pinch0=Math.hypot(a.x-b.x,a.y-b.y);}
});
canvas.addEventListener('pointermove',e=>{
  if(!ptrs.has(e.pointerId)||ownMouse())return;const pr=ptrs.get(e.pointerId),dx=e.clientX-pr.x,dy=e.clientY-pr.y;
  if(!held&&downAt&&Math.hypot(e.clientX-downAt.x,e.clientY-downAt.y)>=6)clearTimeout(holdTimer);
  if(held){ptrs.set(e.pointerId,{x:e.clientX,y:e.clientY,pan:pr.pan});return;}
  if(ptrs.size>=1)camDrive=null;   // the user takes the camera back from a flight between views
  if(!downAt||Math.hypot(e.clientX-downAt.x,e.clientY-downAt.y)>=6)hands();
  if(ptrs.size===1){
    if(e.shiftKey||pr.pan)pan(dx,dy);else orbit(dx,dy,grabP);
    focusDrag();
    ptrs.set(e.pointerId,{x:e.clientX,y:e.clientY,pan:pr.pan});
  }else if(ptrs.size===2){
    ptrs.set(e.pointerId,{x:e.clientX,y:e.clientY});
    pan(dx/2,dy/2);
    const [a,b]=[...ptrs.values()];const d=Math.hypot(a.x-b.x,a.y-b.y);if(pinch0){goal.r=clampR(goal.r*pinch0/d,goal.r);}pinch0=d;
    focusDrag();
  }
});
const lost=e=>{ptrs.delete(e.pointerId);pinch0=0;if(!ptrs.size){focus.drag=false;grabP=null;}};
// a click (no drag) on a door leaf opens or closes that door; on an item with a click of its own, it does that
// what is under the cursor: the nearest visible surface, or null (also while flying between views: nothing to point at);
// the ray is aimed through the cursor either way (the wheel's fallback uses it)
function hitAt(e){
  aimRay(e);
  return inTransition()?null:ray.intersectObjects(scene.children,true).find(hittable)||null;
}
function pickDoor(e,hit){
  const h=hit===undefined?hitAt(e):hit;
  if(!h)return null;
  // a door of the apartment (the leaf, its handles or the entrance frame) or a cabinet front of any room in the scene
  // (the plan shows them all; a hidden room is never hit); a door's frame (d.frame: what it is set in) works it too
  const fd=Object.values(VIEWS).flatMap(v=>v.furniture?v.furniture().doors:[]);
  for(let o=h.object;o;o=o.parent){const d=doors.find(d=>d.g===o||d.frame===o)||fd.find(d=>d.g===o||d.frame===o);if(d)return d;}
  return null;
}
// an item that does something of its own on a click, not a door (userData.click: the kitchen's pendant lamp changes its model), under a hit
function clickOf(h){for(let o=h&&h.object;o;o=o.parent){const c=o.userData&&o.userData.click;if(typeof c==='function')return c;}return null;}
// a click at a point of the canvas (h: what is there, if already found): the door there opens or closes, or the item there does
// what it does; true if something did
function clickAt(e,hit){
  const h=hit===undefined?hitAt(e):hit,d=pickDoor(e,h);if(d){d.t=d.t!==0?0:d.max;doorsChanged();return true;}
  const c=clickOf(h);if(c){c();return true;}return false;
}
canvas.addEventListener('pointerup',e=>{
  if(ownMouse()&&!ptrs.has(e.pointerId))return;   // the walk's own press (a door it holds is its to let go)
  hoverOver(e);
  clearTimeout(holdTimer);
  if(held){held=null;canvas.style.cursor='';doorsChanged();downAt=null;lost(e);return;}
  if(downAt&&ptrs.size===1&&Math.hypot(e.clientX-downAt.x,e.clientY-downAt.y)<6){
    // a finger has no cursor to rest: a tap on a thing that does nothing on a click brings up its «i» there
    const h=hitAt(e);if(!clickAt(e,h)&&e.pointerType&&e.pointerType!=='mouse')tapItem(h,e);
  }
  downAt=null;lost(e);
});
/* the cursor over the scene (the mouse, not a finger) and the surface under it, for the debug's distance while nothing is pressed;
   the camera moving under a still cursor (the wheel, a flight, the drag just let go) has it looked for anew (updateDebug) */
const hover={on:false,x:0,y:0,hit:false,p:new THREE.Vector3(),key:''};
const camKey=()=>[camera.position.x,camera.position.y,camera.position.z,cam.theta,cam.phi].join();
// the cursor at e: h — what is under it, found now; not given — to be looked for when the debug next draws
function hoverOver(e,h){
  if(e.pointerType==='touch')return;
  Object.assign(hover,{on:true,x:e.clientX,y:e.clientY,key:''});
  if(h!==undefined){hover.hit=!!h;if(h)hover.p.copy(h.point);hover.key=camKey();}
}
canvas.addEventListener('pointermove',e=>{if(ptrs.size===0&&!ownMouse()){const h=hitAt(e);hoverOver(e,h);canvas.style.cursor=pickDoor(e,h)||clickOf(h)?'pointer':'';itemHover(h&&infoOf(h.object),e);}});
canvas.addEventListener('pointerleave',e=>{if(e.pointerType!=='touch'){itemHover(null);hover.on=false;}});   // a finger lifted leaves too: its «i» stays
canvas.addEventListener('pointercancel',lost);canvas.addEventListener('lostpointercapture',lost);
canvas.addEventListener('mousedown',e=>{if(e.button===1)e.preventDefault();});
canvas.addEventListener('contextmenu',e=>e.preventDefault());
// wheel zooms toward the point under the cursor (surface hit, the target anchored at its depth; or the plane through the target)
const ray=new THREE.Raycaster(),ndc=new THREE.Vector2();
function aimRay(e){const rc=canvas.getBoundingClientRect();ndc.set((e.clientX-rc.left)/rc.width*2-1,-(e.clientY-rc.top)/rc.height*2+1);ray.setFromCamera(ndc,camera);}   // the ray through the cursor
const _zp=new THREE.Vector3(),_pl=new THREE.Plane(),_n=new THREE.Vector3();
const shown=o=>{while(o){if(!o.visible)return false;o=o.parent;}return true;};
// what the cursor can hit: a visible surface (not a line, a label, or a wall turned see-through in «Контуры»)
const seeThrough=m=>Array.isArray(m)?m.every(seeThrough):!!m&&m.opacity===0;
const hittable=h=>!(h.object.isLine||h.object.isSprite)&&shown(h.object)&&!seeThrough(h.object.material);
canvas.addEventListener('wheel',e=>{
  e.preventDefault();if(ownMouse())return;camDrive=null;hands();
  const hit=hitAt(e);hoverOver(e);
  if(hit){_zp.copy(hit.point);anchorAt(_zp);}
  else{camera.getWorldDirection(_n);_pl.setFromNormalAndCoplanarPoint(_n,cam.target);if(!ray.ray.intersectPlane(_pl,_zp))_zp.copy(cam.target);}
  const r0=cam.r,r1=clampR(r0*(1+Math.max(-.5,Math.min(.5,e.deltaY*.0012))),r0);
  cam.target.lerp(_zp,1-r1/r0);goalT.copy(cam.target);
  cam.r=goal.r=r1;
  focus.p.copy(_zp);focus.until=performance.now()+800;
},{passive:false});

/* the canvas drawn at a set size: shotAt({w, h}) — px, a video's frame (record.js), shown whole in the viewer (object-fit: contain);
   shotAt(null) — as the viewer is, at the screen's pixel ratio. viewH() — the height it is drawn at, px of the screen or the frame */
let shotSize=null;
const viewH=()=>shotSize?shotSize.h:viewer.clientHeight;
function resize(){const s=shotSize,w=s?s.w:viewer.clientWidth,h=s?s.h:viewer.clientHeight;
  renderer.setPixelRatio(s?1:Math.min(devicePixelRatio,2));renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();}
function shotAt(s){shotSize=s?{w:s.w,h:s.h}:null;canvas.style.objectFit=s?'contain':'';resize();}
new ResizeObserver(resize).observe(viewer);

/* ---------- camera debug: while the camera moves, its focus (gizmo, ray, distance); at rest, the distance and a faint ray to what is
   under the cursor; overview inset (as in the room tabs) ---------- */
let showDebug=false;
const noRay=o=>{o.traverse(c=>{c.raycast=()=>{};});return o;};
const dbg=new THREE.Group();dbg.visible=false;scene.add(dbg);
// pivot gizmo (in the main view, at the focus): XYZ axes + sphere, always on top
const pivot=new THREE.Group();
[[0xd9483b,[1,0,0]],[0x3f9b4f,[0,1,0]],[0x3b6fd9,[0,0,1]]].forEach(([c,v])=>{
  const g=new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(),new THREE.Vector3(...v).multiplyScalar(.25)]);
  const l=new THREE.Line(g,new THREE.LineBasicMaterial({color:c,depthTest:false}));l.renderOrder=30;pivot.add(l);
});
const pivDot=new THREE.Mesh(new THREE.SphereGeometry(.022,16,12),new THREE.MeshBasicMaterial({color:0xffb300,depthTest:false}));pivDot.renderOrder=31;pivot.add(pivDot);
dbg.add(noRay(pivot));
// camera body, view frustum and the ray to the focus (only in the inset, layer 1)
/* the floor's plane (y = 0) cuts it: above it orange, below grey; the cut is in the shaders (a fragment on the wrong side dropped):
   the mini view's renderer clipping locally would cut its furniture too. What stands behind a thing is drawn faint (an x-ray):
   a copy through everything, DBG_FAINT as opaque, drawn first; the part itself hides behind things and covers its copy where seen */
const DBG_COL=0xff6a00,DBG_UNDER=0x8c8c8c,DBG_FAINT=.25;
function floorCut(m,below){
  m.onBeforeCompile=sh=>{
    sh.vertexShader='varying float vFloorY;\n'+sh.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\nvFloorY=(modelMatrix*vec4(transformed,1.)).y;');
    sh.fragmentShader='varying float vFloorY;\n'+sh.fragmentShader.replace('void main() {',`void main() {\nif(vFloorY${below?'>':'<'}0.)discard;`);
  };
  m.customProgramCacheKey=()=>below?'floorBelow':'floorAbove';return m;
}
/* a part: the orange one seen (the part itself), its copies (its children, on the same geometry) — the grey one seen, the orange and
   the grey faint; all of them in userData.dbgAll. o: the material's own settings (the opacity: of the seen ones) */
function dbgPart(Obj,geo,Mat,o){
  const op=o.opacity!=null?o.opacity:1,all=[];let a=null;
  [[false,false],[true,false],[false,true],[true,true]].forEach(([below,faint])=>{
    const mo=faint?{...o,depthTest:false,depthWrite:false,transparent:true,opacity:op*DBG_FAINT}:{...o,depthTest:true};
    const m=new Obj(geo,floorCut(new Mat({...mo,color:below?DBG_UNDER:DBG_COL}),below));m.userData.faint=faint;all.push(m);
    if(a){m.layers.set(1);m.frustumCulled=false;a.add(m);}else a=m;
  });
  a.userData.dbgAll=all;return a;
}
// a part's opacity where seen (its faint copies: DBG_FAINT of it)
const dbgOpacity=(o,op)=>o.userData.dbgAll.forEach(m=>{m.material.opacity=m.userData.faint?op*DBG_FAINT:op;});
const dbgPos=n=>new THREE.BufferGeometry().setAttribute('position',new THREE.Float32BufferAttribute(new Array(n*3).fill(0),3));
const camBody=dbgPart(THREE.Mesh,new THREE.ConeGeometry(.09,.22,4),THREE.MeshBasicMaterial,{});
camBody.geometry.rotateX(-Math.PI/2);
const viewLine=dbgPart(THREE.Mesh,new THREE.CylinderGeometry(1,1,1,10),THREE.MeshBasicMaterial,{transparent:true});
const frus=dbgPart(THREE.LineSegments,dbgPos(16),THREE.LineBasicMaterial,{});
const frusFill=dbgPart(THREE.Mesh,dbgPos(12),THREE.MeshBasicMaterial,{transparent:true,opacity:.08,side:THREE.DoubleSide,depthWrite:false});
// the faint copies first (20 before), so a part seen covers its own
[[camBody,0],[viewLine,40],[frus,41],[frusFill,39]].forEach(([o,r])=>{
  o.userData.dbgAll.forEach(m=>{m.renderOrder=m.userData.faint?r-20:r;});o.layers.set(1);o.frustumCulled=false;dbg.add(noRay(o));
});
/* the sun's shadows (only in the inset): the square they cover (aimSun) — through where the sun aims, across its rays — down its rays
   onto the floor: where on the floor there are shadows (past it none, and what stands across its edge has its shadow cut). Its outline,
   a grey line, 4 mm over the floor: what stands on the floor (furniture, walls, the boards laid out) hides it */
const sunFoot=new THREE.LineLoop(dbgPos(4),new THREE.LineBasicMaterial({color:0x7a7a7a}));
sunFoot.layers.set(1);sunFoot.frustumCulled=false;dbg.add(noRay(sunFoot));
const _sf=new THREE.Vector3(),_sx=new THREE.Vector3(),_sy=new THREE.Vector3(),_sc=[0,1,2,3].map(()=>new THREE.Vector3());
function sunFootprint(){
  const T=sun.target.position,f=_sf.subVectors(T,sun.position).normalize();   // down the rays
  const on=f.y<-1e-3;sunFoot.visible=on;if(!on)return;
  // its sides as the shadow camera's (it looks from the sun at its target, y up): x = up × back, y = back × x (back = −f; the sun straight over: any x)
  const l=Math.hypot(f.x,f.z);if(l>1e-6)_sx.set(-f.z/l,0,f.x/l);else _sx.set(1,0,0);
  _sy.set(-f.y*_sx.z,f.x*_sx.z-f.z*_sx.x,f.y*_sx.x);
  _sc.forEach((c,j)=>{c.copy(T).addScaledVector(_sx,(j===1||j===2?1:-1)*sunHalf).addScaledVector(_sy,(j>1?1:-1)*sunHalf);
    c.addScaledVector(f,(.004-c.y)/f.y);});   // (down its ray to 4 mm over the floor)
  const fp=sunFoot.geometry.attributes.position;_sc.forEach((c,j)=>fp.setXYZ(j,c.x,c.y,c.z));fp.needsUpdate=true;
}
const ovCam=new THREE.PerspectiveCamera(36,1.4,.05,200);ovCam.layers.enableAll();
// the overview looks at the apartment from _od: from above, from the window side (like the «Весь план» view) till it is turned (ov)
const _oc=new THREE.Vector3(),_od=new THREE.Vector3(),_ov=new THREE.Vector3(),_oup=new THREE.Vector3(0,1,0),_oq=new THREE.Quaternion();
const apt=new THREE.Box3(new THREE.Vector3(BOX.x0*MM,0,BOX.z0*MM),new THREE.Vector3(BOX.x1*MM,H*MM,BOX.z1*MM)),_osz=new THREE.Vector3();
function updateDebug(){
  const on=focus.drag&&!held||performance.now()<focus.until,rest=!on&&!ptrs.size&&hover.on&&!ownMouse();
  if(rest&&hover.key!==camKey()){const e={clientX:hover.x,clientY:hover.y};hoverOver(e,hitAt(e));}
  const near=rest&&hover.hit,at=on?focus.p:hover.p,toFocus=camera.position.distanceTo(at);
  pivot.visible=on;viewLine.visible=on||near;pivot.position.copy(focus.p);dbgOpacity(viewLine,on?1:.4);
  const ps=Math.max(.4,toFocus*.25);pivot.children.forEach(c=>c.scale.setScalar(ps));
  // mini view frames the apartment itself, not the camera
  apt.getCenter(_oc);apt.getSize(_osz);
  let rad=Math.max(.6,_osz.length()/2);
  // include the main camera when it is reasonably close; if it is far, keep the plan large and show an arrow instead
  _ov.subVectors(camera.position,_oc);const cd=_ov.length(),reach=Math.min(cd,rad*2.2);
  if(reach>rad){_oc.addScaledVector(_ov.normalize(),(reach-rad)/2);rad=(reach+rad)/2+.15;}
  const dist=rad/Math.sin(ovCam.fov*Math.PI/360)*1.02*ov.zoom;
  ovCam.position.copy(_oc).addScaledVector(_od,dist);ovCam.lookAt(_oc);
  // camera body sized to the plan, so it is always readable
  const k=rad*.32;
  camBody.position.copy(camera.position);camBody.lookAt(cam.target);camBody.scale.setScalar(k);
  // the ray: a thin cylinder from the camera to the focus
  _ov.subVectors(at,camera.position);
  viewLine.position.copy(camera.position).addScaledVector(_ov,.5);
  _oq.setFromUnitVectors(_oup,_ov.clone().normalize());viewLine.quaternion.copy(_oq);
  viewLine.scale.set(rad*.012,toFocus,rad*.012);
  // view frustum: what the main camera sees, drawn out to half the plan's reach
  const fd=rad*.5,hh=Math.tan(camera.fov*Math.PI/360)*fd,hw=hh*camera.aspect;
  const corn=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([x,y])=>new THREE.Vector3(x*hw,y*hh,-fd).applyMatrix4(camera.matrixWorld));
  const o=camera.position,fp=frus.geometry.attributes.position;let i=0;
  const put=v=>{fp.setXYZ(i++,v.x,v.y,v.z);};
  corn.forEach(c=>{put(o);put(c);});corn.forEach((c,j)=>{put(c);put(corn[(j+1)%4]);});fp.needsUpdate=true;
  const ff=frusFill.geometry.attributes.position;i=0;
  corn.forEach((c,j)=>{const n=corn[(j+1)%4];[o,c,n].forEach(v=>{ff.setXYZ(i++,v.x,v.y,v.z);});});ff.needsUpdate=true;
  // arrow at the edge of the mini view when the camera is outside its frame
  ovCam.updateMatrixWorld();_ov.copy(camera.position).project(ovCam);
  const behind=_ov.z>1,out=behind||Math.abs(_ov.x)>.92||Math.abs(_ov.y)>.92;
  camArrow.hidden=!out;
  if(out){let x=_ov.x,y=_ov.y;if(behind){x=-x;y=-y;}const m=Math.max(Math.abs(x),Math.abs(y))||1;x/=m;y/=m;
    camArrow.style.left=(50+x*44)+'%';camArrow.style.top=Math.min(74,Math.max(8,50-y*44))+'%';
    camArrow.style.transform=`translate(-50%,-50%) rotate(${Math.atan2(-y,x)}rad)`;}
  const f=v=>v.toFixed(2).replace('.',',')+' м';
  const t=(on||near?`<i>До точки</i><em>${f(toFocus)}</em><i>·</i>`:'')+`<i>Высота</i><em>${f(camera.position.y)}</em>`;
  if(t!==distTxt){distTxt=t;distEl.innerHTML=t;}
  /* the shadows, in the console when it changes (and as the debug comes on): the side of their square, its frame on the floor (longer
     down the rays: 1 / sin of how high the sun is), the floor one point of the shadow map takes (more — softer shadows, thin things'
     shadows gone) */
  sunFootprint();
  const s=2*sunHalf,m=v=>v.toFixed(1).replace('.',','),fl=sunFoot.visible?[0,1].map(j=>m(_sc[j].distanceTo(_sc[j+1]))):null;
  const st=`Тени: квадрат ${m(s)} × ${m(s)} м поперёк лучей`+(fl?`, на полу ${fl[0]} × ${fl[1]} м`:'')
    +`; точка карты ${m(s*1000/sun.shadow.mapSize.x)} мм (${sun.shadow.mapSize.x}²)`;
  if(st!==shadeTxt){shadeTxt=st;console.log(st);}
}
const inset=document.createElement('div');inset.className='inset';inset.hidden=true;inset.innerHTML='<canvas class="inset-cv"></canvas><b class="dist"></b><i class="cam-arrow" hidden title="Камера за пределами мини-вида"></i>';viewer.appendChild(inset);
const camArrow=inset.querySelector('.cam-arrow');
const insetCv=inset.querySelector('.inset-cv');
const insetR=new THREE.WebGLRenderer({canvas:insetCv,antialias:true});
insetR.setPixelRatio(Math.min(devicePixelRatio,2));insetR.outputEncoding=renderer.outputEncoding;insetR.toneMapping=renderer.toneMapping;insetR.toneMappingExposure=renderer.toneMappingExposure;insetR.shadowMap.enabled=true;
const distEl=inset.querySelector('.dist');let distTxt='',shadeTxt='';
/* the mini view's angle: a drag on it turns it about the apartment, as the orbit (the main camera and the scene stay as they are);
   a double click — back to the start (from above, from the window side; the wheel's zoom too).
   Below the floor too: the camera under it can be seen */
const OV0={theta:Math.atan2(.25,1),phi:Math.acos(1.5/Math.hypot(.25,1.5,1)),zoom:1},ov={...OV0};
const ovDir=()=>{const sp=Math.sin(ov.phi);_od.set(sp*Math.sin(ov.theta),Math.cos(ov.phi),sp*Math.cos(ov.theta));};ovDir();
let ovDrag=null;
insetCv.title='Потяните — повернуть мини-вид; колесо — ближе или дальше; двойной щелчок — как было';
insetCv.addEventListener('pointerdown',e=>{
  if(e.pointerType==='mouse'&&e.button!==0||ovDrag)return;
  e.preventDefault();ovDrag={id:e.pointerId,x:e.clientX,y:e.clientY};insetCv.setPointerCapture(e.pointerId);insetCv.style.cursor='grabbing';
});
insetCv.addEventListener('pointermove',e=>{
  if(!ovDrag||e.pointerId!==ovDrag.id)return;
  ov.theta-=(e.clientX-ovDrag.x)*.01;ov.phi=Math.min(Math.PI-.05,Math.max(.05,ov.phi-(e.clientY-ovDrag.y)*.01));
  ovDrag.x=e.clientX;ovDrag.y=e.clientY;ovDir();
});
const ovEnd=e=>{if(ovDrag&&e.pointerId===ovDrag.id){ovDrag=null;insetCv.style.cursor='';}};
insetCv.addEventListener('pointerup',ovEnd);insetCv.addEventListener('pointercancel',ovEnd);
insetCv.addEventListener('dblclick',()=>{Object.assign(ov,OV0);ovDir();});
// the wheel on it: nearer or farther (ov.zoom: its distance to what it frames, × the fit's own), 0.2–3; the page does not scroll under it
insetCv.addEventListener('wheel',e=>{
  e.preventDefault();ov.zoom=Math.min(3,Math.max(.2,ov.zoom*(1+Math.max(-.5,Math.min(.5,e.deltaY*.0012)))));
},{passive:false});
// the sun and the mini view follow the view on screen (views.js: aimView)
let sunHalf=4.6;   // half the side of the square the shadows cover, m
function aimSun(x,y,z,half){
  sun.target.position.set(x,y,z);sunHalf=half;
  Object.assign(sun.shadow.camera,{left:-half,right:half,top:half,bottom:-half});sun.shadow.camera.updateProjectionMatrix();
  placeSun();
}
const camBtn=document.getElementById('camBtn');
camBtn.addEventListener('click',()=>{showDebug=!showDebug;shadeTxt='';camBtn.setAttribute('aria-expanded',showDebug);dbg.visible=showDebug;
  inset.hidden=!showDebug;viewer.classList.toggle('dbg-on',showDebug);});

const infoBtn=document.getElementById('infoBtn');
infoBtn.addEventListener('click',()=>infoBtn.setAttribute('aria-expanded',infoBtn.getAttribute('aria-expanded')!=='true'));
document.addEventListener('keydown',e=>{if(e.key==='Escape')infoBtn.setAttribute('aria-expanded','false');});

/* ---------- what a thing is: the cursor resting on something that knows it (userData.info on it or up its parents, or on its
   part: {title, lines, and price (₽), url, shop if it is sold (or buy: a row for each product it is made of), next and variant if it has variants} or a function giving them) brings up an «i» by the cursor; a click on it opens a short card.
   With the mouse in the views that orbit (the walk keeps the mouse to itself), on a touch screen a tap brings it; the camera moving
   takes the «i» away ---------- */
const ITEM_REST=700,ITEM_GRACE=600;
const itemDot=document.getElementById('itemDot'),itemCard=document.getElementById('itemCard');
let itemTimer=null,itemHide=null,itemInfo=null,itemCam=null;
function infoOf(o){
  for(let n=0;o&&n<40;o=o.parent,n++){const u=o.userData;if(!u)continue;
    for(const v of [u.info,u.part&&u.part.info]){const i=typeof v==='function'?v():v;if(i&&typeof i.title==='string')return i;}}
  return null;
}
function hideItemDot(){clearTimeout(itemHide);itemHide=null;itemDot.hidden=true;itemInfo=null;}
function closeItemCard(){itemCard.hidden=true;}
// the «i» for info at x, y (px in the scene), a little up and right of the cursor, inside the scene
function showItemDot(info,x,y){
  clearTimeout(itemHide);itemHide=null;itemInfo=info;itemCam=camera.position.clone();
  itemDot.style.left=Math.max(4,Math.min(viewer.clientWidth-28,x+10))+'px';itemDot.style.top=Math.max(4,Math.min(viewer.clientHeight-28,y-30))+'px';
  itemDot.title=info.title;itemDot.hidden=false;
}
function itemHover(info,e){
  clearTimeout(itemTimer);
  if(info&&itemInfo&&info.title===itemInfo.title){clearTimeout(itemHide);itemHide=null;return;}   // still on it: the «i» stays where it came up
  if(itemInfo&&!itemHide)itemHide=setTimeout(hideItemDot,ITEM_GRACE);   // time to reach the «i»
  if(!info||!e)return;
  const rc=viewer.getBoundingClientRect(),x=e.clientX-rc.left,y=e.clientY-rc.top;
  itemTimer=setTimeout(()=>showItemDot(info,x,y),ITEM_REST);   // every move starts the wait again: it comes when the cursor rests
}
// a tap (touch or pen) at e on hit h: the «i» of what is there, by the finger
function tapItem(h,e){
  clearTimeout(itemTimer);const info=h&&infoOf(h.object);if(!info)return;
  const rc=viewer.getBoundingClientRect();showItemDot(info,e.clientX-rc.left,e.clientY-rc.top);
}
itemDot.addEventListener('pointerenter',()=>{clearTimeout(itemHide);itemHide=null;});
itemDot.addEventListener('pointerleave',()=>{if(!itemDot.hidden)itemHide=setTimeout(hideItemDot,ITEM_GRACE);});
// the card: the title and a few lines, next to the «i», inside the scene
function openItemCard(info){
  itemCard.innerHTML='';
  const x=document.createElement('button');x.className='x';x.setAttribute('aria-label','Закрыть');x.textContent='×';x.addEventListener('click',closeItemCard);
  const h=document.createElement('h3');h.textContent=info.title;itemCard.appendChild(x);itemCard.appendChild(h);
  (info.lines||[]).forEach(t=>{const p=document.createElement('p');p.textContent=t;itemCard.appendChild(p);});
  // a thing with variants (info.next: hangs the next one, gives its card; info.variant: [which, how many]): a line under the others,
  // which of how many and a link to the next one; the card turns to it
  if(typeof info.next==='function'){const p=document.createElement('p');p.className='next';
    if(info.variant){const c=document.createElement('span');c.textContent=info.variant.join('/');p.appendChild(c);}
    const b=document.createElement('button');b.className='lnk';b.textContent='Следующий вариант →';b.addEventListener('click',()=>openItemCard(info.next()));
    p.appendChild(b);itemCard.appendChild(p);}
  // its price (₽) and where to buy it (url), if it has them: a row under the lines, the link in a new tab; a thing made of several
  // products has a row each (info.buy: [{name, price, url, shop, n — how many of it}]); more than one thing (rows, or n of one): the total under
  // them. All in one block (buys), its columns one grid — names, prices, links — so the prices stand under each other
  const rows=info.buy||(info.price||info.url?[info]:[]);
  if(rows.length){const buys=document.createElement('div');buys.className='buys';
    const row=(it,cls)=>{const r=document.createElement('div');r.className=cls;
      if(it.name){const n=document.createElement('span');n.className='nm';n.textContent=it.name;r.appendChild(n);}
      if(it.price){const b=document.createElement('b');b.textContent=(it.n>1?it.n+' × ':'')+it.price.toLocaleString('ru-RU')+' ₽';r.appendChild(b);}
      if(it.url){const l=document.createElement('a');l.href=it.url;l.target='_blank';l.rel='noopener';l.textContent=it.shop||info.shop||'Купить';r.appendChild(l);}
      buys.appendChild(r);};
    rows.forEach((it,i)=>row(it,'buy'+(i?' more':'')));
    if(rows.length>1||rows.some(it=>it.n>1))row({name:'Итого',price:rows.reduce((t,it)=>t+(it.n||1)*(it.price||0),0)},'buy total');
    itemCard.appendChild(buys);}
  itemCard.hidden=false;
  const dx=parseFloat(itemDot.style.left)||0,dy=parseFloat(itemDot.style.top)||0,w=itemCard.offsetWidth||280,hh=itemCard.offsetHeight||120;
  itemCard.style.left=Math.max(8,Math.min(viewer.clientWidth-w-8,dx))+'px';
  itemCard.style.top=(dy+32+hh<viewer.clientHeight-8?dy+32:Math.max(8,dy-hh-8))+'px';
  hideItemDot();
}
itemDot.addEventListener('click',()=>{if(itemInfo)openItemCard(itemInfo);});
canvas.addEventListener('pointerdown',()=>{clearTimeout(itemTimer);hideItemDot();closeItemCard();});
canvas.addEventListener('wheel',()=>{clearTimeout(itemTimer);hideItemDot();});
document.addEventListener('keydown',e=>{if(e.key==='Escape'){hideItemDot();closeItemCard();}});

/* ---------- render loop ---------- */
const preHooks=[];     // (dt) => void: before the camera moves (a flight between views advances here)
const frameHooks=[];   // (dt, ease) => void: walls, doors, labels… — called every frame after the camera has moved
// the «i» belongs to where the cursor rested: the camera moving takes it away; another view takes the card away too
let itemView=null;
frameHooks.push(()=>{
  if(!itemDot.hidden&&itemCam&&camera.position.distanceTo(itemCam)>1e-4)hideItemDot();
  if(view!==itemView){itemView=view;hideItemDot();closeItemCard();}
});
let camDrive=null;     // while set, it places the camera instead of the easing toward the goal
const insetHide=[];    // objects kept out of the mini view (dimension labels are sized for the main camera)

/* ---------- dimension labels, the plan's and the rooms': a white plate with the text over everything (or, depth, hidden behind
   what stands in front). A label is h tall in the scene (m), but on screen no taller than LABEL_PX, and smaller than it can be
   read it fades out: near it stays readable, far it shrinks with the model instead of covering it (h, LABEL_PX: its first line's — a note
   under it, relabel, comes with it). fitLabels, every frame ---------- */
const LABEL_PX=22,LABEL_FADE=[6,8];   // px: gone at the first, whole from the second
const labelFont=f=>`500 ${f}px "JetBrains Mono", monospace`;
/* a label's plate: its text (in ink), a note under it (smaller, in noteInk), both in the middle: a note wider than the text widens the
   plate both ways, the text stays where it is → {c: the canvas, w, l: its first line's height}, px */
function labelPlate(text,ink,note,noteInk){
  const c=document.createElement('canvas'),g=c.getContext('2d'),f=44,nf=32,l=f+26;
  g.font=labelFont(f);let w=g.measureText(text).width;if(note){g.font=labelFont(nf);w=Math.max(w,g.measureText(note).width);}
  w=Math.ceil(w)+36;c.width=w;c.height=note?l+nf+4:l;
  g.fillStyle='rgba(255,255,255,.94)';const r=12;g.beginPath();g.moveTo(r,0);g.arcTo(w,0,w,c.height,r);g.arcTo(w,c.height,0,c.height,r);g.arcTo(0,c.height,0,0,r);g.arcTo(0,0,w,0,r);g.fill();
  g.textBaseline='middle';g.textAlign='center';g.font=labelFont(f);g.fillStyle=ink;g.fillText(text,w/2,l/2+2);
  if(note){g.font=labelFont(nf);g.fillStyle=noteInk;g.fillText(note,w/2,l+nf/2-6);}
  return {c,w,l};
}
/* sprite s drawn as plate P: its texture (the one before, if any, let go), ar — its width per first line's height, k — its height in those;
   anchored at its first line's middle: a note under it leaves the text where it was */
function labelSkin(s,P){
  const t=new THREE.CanvasTexture(P.c);t.encoding=THREE.sRGBEncoding;
  if(s.material.map)s.material.map.dispose();s.material.map=t;s.material.needsUpdate=true;
  s.userData.ar=P.w/P.l;s.userData.k=P.c.height/P.l;s.center.set(.5,1-P.l/2/P.c.height);
  s.scale.set(s.userData.h*s.userData.ar,s.userData.h*s.userData.k,1);
}
function dimLabel(text,h,depth=false){
  const s=new THREE.Sprite(new THREE.SpriteMaterial({depthTest:depth,transparent:true}));
  s.renderOrder=20;s.userData.h=h;s.userData.text=text;s.userData.ink=text.includes('?')?'#9a4d16':'#1f4a3f';
  labelSkin(s,labelPlate(text,s.userData.ink));return s;
}
// label s with a second line, note (smaller, in ink), or without it (none); drawn anew only when it changes
function relabel(s,note,ink){note=note||null;if((s.userData.note||null)===note)return;s.userData.note=note;labelSkin(s,labelPlate(s.userData.text,s.userData.ink,note,ink));}
const _lv=new THREE.Vector3();
function fitLabels(list){
  const k=2*Math.tan(camera.fov*Math.PI/360)/(viewH()||1);   // m per px at 1 m
  list.forEach(s=>{const H=s.userData.h;if(typeof H!=='number')return;   // a label (the lines beside it are left alone)
    const px=H/Math.max(1e-9,s.getWorldPosition(_lv).distanceTo(camera.position)*k),h=H*Math.min(1,LABEL_PX/px);   // its own height on screen, px
    s.scale.set(h*s.userData.ar,h*(s.userData.k||1),1);s.material.opacity=Math.min(1,Math.max(0,(px-LABEL_FADE[0])/(LABEL_FADE[1]-LABEL_FADE[0])));});
}
const _d=new THREE.Vector3();
/* one frame: the scene moved on by dt s (the hooks, the camera) and drawn. The loop steps it each frame at the real dt (no more than .1 s);
   frameOwner — who steps the frames instead (record.js: a video's, each at its own dt), none: the loop — while one does, the loop
   draws nothing */
let lastT=performance.now(),frameOwner=null;
function loop(){
  const now=performance.now(),dt=Math.min(.1,(now-lastT)/1000);lastT=now;
  if(!frameOwner)frameStep(dt);
  requestAnimationFrame(loop);
}
function frameStep(dt){
  // easing per second, not per frame: the same speed at 60 and 120 Hz (factors are per 1/120 s)
  const ease=f=>reduce?1:1-Math.pow(1-f,dt*120);
  preHooks.forEach(f=>f(dt));
  if(camDrive)camDrive();
  else{ const k=ease(.14);
    cam.theta+=(goal.theta-cam.theta)*k;cam.phi+=(goal.phi-cam.phi)*k;cam.r+=(goal.r-cam.r)*k;
    cam.target.lerp(goalT,k); }
  const sp=Math.sin(cam.phi);
  _d.set(sp*Math.sin(cam.theta),Math.cos(cam.phi),sp*Math.cos(cam.theta));
  camera.position.copy(cam.target).addScaledVector(_d,cam.r);camera.lookAt(cam.target);camera.updateMatrixWorld();
  frameHooks.forEach(f=>f(dt,ease));
  if(showDebug)updateDebug();
  renderer.render(scene,camera);
  if(showDebug){
    // the mini view has its own small canvas, so the frame can have properly rounded, clipped corners
    const w=insetCv.clientWidth,h=insetCv.clientHeight;
    if(w&&h){if(insetCv.width!==Math.round(w*insetR.getPixelRatio()))insetR.setSize(w,h,false);
      ovCam.aspect=w/h;ovCam.updateProjectionMatrix();
      const was=insetHide.map(o=>o.visible);insetHide.forEach(o=>o.visible=false);
      insetR.render(scene,ovCam);
      insetHide.forEach((o,i)=>o.visible=was[i]);}
  }
}
