/* ---------- into the room's «Раскладка» (common.js: roomLayout, cfg.layout.ext), and what the module gives out ----------
   attach(id, layout) — the room's cabinet put together while laid out. layout: what «Раскладка» gives — on() (asked for), lay() (how far
   laid out, 0…1), mats (the room's: the fittings'), current() (the room's cabinet: computeParts), plan() (layoutPlan: where it lays the boards), el(name) (#px-name in its panel),
   moving() (the camera on its way to a shot, not a small one: cam), spread() (how far its heaps are spread: room for the carcasses, 0…1),
   walls() (the scene's walls, whole: [{lo, hi}] — their boxes' corners, mm, the room's axes), eye(pts, theta, phi) (the camera aimed on
   points pts as a shot has it: [what it looks at, where it is], mm, the same axes).
   → what «Раскладка» asks (roomLayout): foot() — u → [w, d] each carcass takes put together
   (none: no room kept for them), built(g) — a new layout group, reset() — the layout away, frame(g, dt) — every frame it lies, after its
   flight, sync() — every frame, off(m) — has board m left its heap (no size under the cursor then), busy() — being put together (off the
   start, or going: the camera over the cabinet's place too; its heaps spread), out() — any of it off the start (its heaps spread
   at once), cam() — where the camera looks then ({pts, theta, phi}; none: as busy has it; false: left as it is);
   fit() — u → [w, d] each carcass's fittings take in its heap (fitBlocks; none: null), hover(g, o) — o under the cursor (none: nothing) → a line
   more on a heap's name ({u, note}: a fittings' heap's; none: null) */
// where a board lay in its heap, once it has gone: its outline on the floor
const slotMat=new THREE.LineBasicMaterial({color:0x7d8a85,transparent:true,opacity:.75});
function attach(id,layout){
  // the cabinet's timeline, once for each scenario (none: a room with none)
  const tls=new WeakMap(),tlOf=()=>{const a=of(layout.current());if(a&&!tls.has(a))tls.set(a,timeline(a));return a?tls.get(a):null;};
  const P=player(()=>layout.on()&&tlOf(),tl=>{const pl=layout.plan(),W=geo(tl,pl);Object.assign(W,shots(tl,W,pl,{walls:layout.walls(),eye:layout.eye}));return W;}),A=P.A;
  VIEWS[id].assembly=P.api;
  camHands.push(()=>{if(layout.on())A.hands=true;});   // (the user moving the camera: theirs)
  // the buttons in the panel (controls.js; a room with its block), the player over the scene (overlay.js): both with the one recorder
  /* the layout group (built; none: put away), the stages' pictures of timeline tl (thumbs.js; once for each group and timeline; no group:
     null — not yet) */
  let G=null,pics={g:null,tl:null,list:null};
  const picsOf=tl=>{if(!G||!tl)return null;if(pics.g!==G||pics.tl!==tl)pics={g:G,tl,list:tl.stages.map(s=>{
    try{return thumbShot(G,s.parts,VIEWS[id].persp());}catch(e){return null;}})};return pics.list;};
  const el=layout.el('asm'),rec=el&&recorder(P.api,()=>b3dName(id)+' — сборка'),ctl=el&&controls(el,P.api,rec),ovl=overlay(P.api,rec,picsOf);
  return {
    // (and its bench beside it: benchOf)
    foot(){const tl=tlOf();return tl&&new Map([...tl.units].map(([u,x])=>{const b=benchOf(tl,u);
      return [u,[x.box[1]-x.box[0]+(b?b.B+ASM.bench:0),Math.max(x.box[3]-x.box[2],b?b.L:0)]];}));},
    // back to the start; each board's place in its heap outlined, 1 mm over the floor (shown once it has gone: frame)
    built(g){
      P.reset();G=g;const tl=tlOf(),c=layout.current();
      if(tl&&c.fits){fitMeshes(c.fits,tl,new Map(g.children.filter(m=>m.userData.lay).map(m=>[m.userData.part,m])),layout.mats);
        fitHeaps(g,tl,layout.plan(),layout.mats);}
      g.children.filter(m=>m.userData.lay).forEach(m=>{const {to}=m.userData.lay,{B,L}=m.userData.size;
        const c=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([x,z])=>new THREE.Vector3(x*B/2*MM,0,z*L/2*MM));
        const sl=new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(c.flatMap((v,j)=>[v,c[(j+1)%4]])),slotMat);
        sl.position.set(to.x,MM,to.z);sl.visible=false;m.userData.slot=sl;g.add(sl);});
    },
    reset(){P.reset();G=null;},
    // on while laid out; the layout going away pauses it, its boards from where they are to their places; a board gone: its outline
    frame(g,dt){
      const lay=layout.lay();if(!layout.on())P.api.pause();
      P.tick(dt,lay>=1&&layout.spread()>=1,layout.moving());   // (going: once the heaps are spread)
      if(A.tl){pose(g,1-lay,A.tl,A.geo,P.shown());fitPose(g,P.shown());}
      fitHeapsPose(g,A.tl?P.shown():0,lay);
      g.children.forEach(o=>{if(o.userData.slot)o.userData.slot.visible=lay>=1&&P.off(o);});
    },
    sync(){const tl=layout.on()&&P.take()?A.tl:null;if(ctl)ctl.sync(tl);ovl.sync(tl);},
    off:P.off,
    // the fittings' heaps: what each carcass's take in its heap (none: null), the one under the cursor (o: the object hit)
    fit(){const tl=tlOf();return tl&&new Map([...fitBlocks(tl)].map(([u,b])=>[u,[b.w,b.d]]));},
    hover:(g,o)=>fitHeapHover(g,o),
    busy:()=>!!A.tl&&(A.t>0||A.play),out:()=>!!A.tl&&A.t>0,
    /* where the camera looks (shots.js) while it is being put together: the segment going's shot (paused: the one just over's, at its
       end — sought to a stage's start: the one starting there; worked out from where the camera is, the first time) — none: at the start, not going; at the end; false: it
       does not follow (player.js: follow) — the camera theirs */
    cam(){if(!P.api.follow())return false;if(!A.tl||!(A.t>0||A.play)||A.t>=A.tl.n-1e-9)return null;const k=A.play||A.ahead?Math.floor(A.t+1e-9):Math.max(0,Math.ceil(A.t-1e-9)-1);
      return A.geo.shot(k,[goal.theta,goal.phi]);}
  };
}
/* assembly.of(current) — the scenario of a room's cabinet, checked (order.js; assembly.scenario — of any order); assembly.timeline(scenario)
   — on one timeline (timeline.js); assembly.attach — the room's cfg.layout.ext */
const assembly={of,scenario,timeline,attach};
