/* ---------- the cabinet put together in «Раскладка» (ASSEMBLY-PLAYER.md): one module, out of it only `assembly` (api.js) ----------
   order.js — the scenario: the room's order and stages, checked by its fittings (scenario); timeline.js — the scenario on one timeline;
   player.js — how far it is put together, going or not (VIEWS[id].assembly); pose.js — the boards where the timeline has them; lift.js —
   how high their arcs go; controls.js — its buttons in the room's panel; overlay.js — the player over the scene; api.js — attach: into the room's «Раскладка» (common.js:
   roomLayout, cfg.layout.ext) */
// IN: mm out from its place a board is before it slides in; PIN: the fittings standing in a board before the next comes (it slides onto them)
const IN=150,PIN=new Set(['dowel','cam']);
// s: a segment of the timeline, seconds; fly: the part of it a board or a carcass flies in (to IN from its place); its arc (lift.js: hump):
// hump — mm up at least, clear — mm over what it would go into, at — at how many points of it that is looked at; train: segments
// between the boards of a caravan (order.js) — each off after the one before; bench — mm between a carcass and its bench (pose.js: geo);
// hang — a door hung on the cabinet put up (pose.js: hung): lift — mm over the floor its bottom edge is carried at, open; fly — the part
// of its segment it is carried in (to IN from its place), shut — by when it is in, onto its hinges' plates; then it shuts
const ASM={s:1,fly:.7,hump:300,clear:50,at:24,train:.3,bench:100,hang:{lift:100,fly:.55,shut:.75}};
/* the fittings (fits.js): s — the part of its time (timeline.js: fits) one goes in for, in — mm out along its axis it comes from; before —
   kinds that go in before the board comes, as pins do, each body into its own board (a hinge: its cup into the door, its plate onto the side
   — then the door is hung); stud — a kind's bodies that are its pin (the rest go in after; none: all of it); go — which way a kind's body
   goes in, along its axis, by the body (+1: its own way, as its hole's; none: +1; a connector's: the screw's, with its head, into its
   sleeve); axis — mm its axis's line goes on past its way, each side; in its heap on the floor of «Раскладка» (fits.js: fitLaid) — cell:
   mm about it in its cell; in its carcass's heap (fitBlocks) — apart: mm between its
   stages' heaps, near — between the kinds of one stage */
const FIT={s:.8,in:40,axis:10,cell:4,apart:200,near:60,before:new Set(['hinge']),stud:{cam:['thread','collar','rod','sleeve','head','headSocket']},go:{connector:b=>b.on==='into'?1:-1}};
/* the camera on each step (shots.js): phi — at the start, from above, as over the layout (common.js: LAY_PHI); th — how far round from
   the front it goes at most either way (the wall behind), ph — how low and how high (radians from straight down). Where a step wants it
   (a look) — t: round from the front, f: from above, each [from, to] (none: as far as th, ph let), side: t round one way or the other
   (the way it is round already, if more than keep; else to the side of the layout the step is on): slide — to see a board slide in
   along x, y, z; rise — from the side a carcass tips over about; put — a carcass onto its place, as over the layout.
   What it sees (shots.js: pick): far — how far round it goes for that at most (the walls are behind, cut: past th — dearer); grid — the
   angles tried, apart (round, from above); cost — of a radian off the angles before (turn), off the look (look), round past th (far);
   round — a radian round as much as how much from above; split — seen this much less from where it is than it could be: it turns;
   near — mm each way from their middle a close shot (fittings) takes in at least */
const SHOT={phi:.62,th:1.1,far:2.1,ph:[.3,1.3],keep:.15,grid:[.3,.2],cost:{turn:.15,look:.25,far:.3,round:.7},split:.3,near:250,
  slide:{x:{t:[-.6,.6],f:[.5,1.1]},y:{f:[.95,1.2]},z:{t:[.5,1],f:[.6,1],side:true}},
  rise:{t:[.6,1],f:[.7,1.1],side:true},put:{t:[-.2,.2],f:[.5,.8]}};
/* what the camera sees (shots.js: sights): out — mm out of a hole's mouth the way its fitting comes from, where it should be seen; face
   — seen into: the cos of the most off its axis the camera may be; in — how far toward its corners across a board's points to be seen go
   (its half sizes' share); slim — mm a board hides less than its box each way */
const SIGHT={out:1,face:.35,in:.6,slim:1};
const smooth=e=>e*e*(3-2*e);
// 3×3 turns, by rows
const I3=[[1,0,0],[0,1,0],[0,0,1]],isI3=M=>M.every((r,i)=>r.every((v,j)=>Math.abs(v-(i===j))<1e-9));
const mv3=(M,v)=>M.map(r=>r[0]*v[0]+r[1]*v[1]+r[2]*v[2]),mm3=(A,B)=>A.map(r=>[0,1,2].map(j=>r[0]*B[0][j]+r[1]*B[1][j]+r[2]*B[2][j]));
const rotX=a=>{const c=Math.cos(a),s=Math.sin(a);return [[1,0,0],[0,c,-s],[0,s,c]];},rotY=a=>{const c=Math.cos(a),s=Math.sin(a);return [[c,0,s],[0,1,0],[-s,0,c]];};
const rotZ=a=>{const c=Math.cos(a),s=Math.sin(a);return [[c,-s,0],[s,c,0],[0,0,1]];};
const rot={x:rotX,y:rotY,z:rotZ};
// a turn (3×3, rows) th about unit axis u (the right-hand rule)
const rotAx=(u,th)=>{const c=Math.cos(th),s=Math.sin(th),k=1-c,[x,y,z]=u;
  return [[c+x*x*k,x*y*k-z*s,x*z*k+y*s],[y*x*k+z*s,c+y*y*k,y*z*k-x*s],[z*x*k-y*s,z*y*k+x*s,c+z*z*k]];};
// M's columns as rows (3×3): a turn's axes — where its x, y, z go
const cols=M=>M[0].map((_,j)=>M.map(r=>r[j]));
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
// quaternion q's axes (where x, y, z go)
const axes=({x,y,z,w})=>[[1-2*(y*y+z*z),2*(x*y+z*w),2*(x*z-y*w)],[2*(x*y-z*w),1-2*(x*x+z*z),2*(y*z+x*w)],[2*(x*z+y*w),2*(y*z-x*w),1-2*(x*x+y*y)]];
// o less IN along the way g ([axis, ±1]) a board comes: where it is before it slides in
const pre=(o,g)=>{const p=o.slice();p['xyz'.indexOf(g[0])]-=g[1]*IN;return p;};
