/* ---------- the cabinet put together in «Раскладка» (ASSEMBLY-PLAYER.md): one module, out of it only `assembly` (api.js) ----------
   order.js — the scenario: the room's order and stages, checked by its fittings (scenario); timeline.js — the scenario on one timeline;
   player.js — how far it is put together, going or not (VIEWS[id].assembly); pose.js — the boards where the timeline has them; lift.js —
   how high their arcs go; roadmap.js — the roadmap in the room's panel; api.js — attach: into the room's «Раскладка» (common.js:
   roomLayout, cfg.layout.ext) */
// IN: mm out from its place a board is before it slides in; PIN: the fittings standing in a board before the next comes (it slides onto them)
const IN=150,PIN=new Set(['dowel','cam']);
// s: a segment of the timeline, seconds; fly: the part of it a board or a carcass flies in (to IN from its place); its arc (lift.js: hump):
// hump — mm up at least, clear — mm over what it would go into, at — at how many points of it that is looked at; train: segments
// between the boards of a caravan (order.js) — each off after the one before; bench — mm between a carcass and its bench (pose.js: geo)
const ASM={s:1,fly:.7,hump:300,clear:50,at:24,train:.3,bench:100};
/* the fittings (fits.js): s — the part of its time (timeline.js: fits) one goes in for, in — mm out along its axis it comes from; before —
   kinds that go in before the board comes, as pins do, each body into its own board (a hinge: its cup into the door, its plate onto the side
   — then the door is hung); stud — a kind's bodies that are its pin (the rest go in after; none: all of it); go — which way a kind's body
   goes in, along its axis, by the body (+1: its own way, as its hole's; none: +1; a connector's: the screw's, with its head, into its
   sleeve); axis — mm its axis's line goes on past its way, each side; in its heap on the floor of «Раскладка» (fits.js: fitLaid) — cell:
   mm about it in its cell; in its carcass's heap (fitBlocks) — apart: mm between its
   stages' heaps, near — between the kinds of one stage */
const FIT={s:.8,in:40,axis:10,cell:4,apart:200,near:60,before:new Set(['hinge']),stud:{cam:['thread','collar','rod','sleeve','head','headSocket']},go:{connector:b=>b.on==='into'?1:-1}};
/* the camera on each segment (shots.js): phi — from above, as over the layout (common.js: LAY_PHI); th — how far round from the front it
   goes at most either way (the wall behind), ph — how low and how high (radians from straight down); side — round from the front, low —
   lower, to see a board slide in along it (along x: across the screen as it is), face — onto the face fittings come in by, rise — from
   the side a carcass tips over about */
const SHOT={phi:.62,th:1.1,ph:[.3,1.3],side:{x:[0,.75],y:[.4,1.05],z:[.75,.8]},face:{x:[.85,.75],up:[.3,.5],down:[.4,1.25],front:[.35,.8],back:[.9,.6]},
  rise:[.9,.9]};
const smooth=e=>e*e*(3-2*e);
// 3×3 turns, by rows
const I3=[[1,0,0],[0,1,0],[0,0,1]],isI3=M=>M.every((r,i)=>r.every((v,j)=>Math.abs(v-(i===j))<1e-9));
const mv3=(M,v)=>M.map(r=>r[0]*v[0]+r[1]*v[1]+r[2]*v[2]),mm3=(A,B)=>A.map(r=>[0,1,2].map(j=>r[0]*B[0][j]+r[1]*B[1][j]+r[2]*B[2][j]));
const rotX=a=>{const c=Math.cos(a),s=Math.sin(a);return [[1,0,0],[0,c,-s],[0,s,c]];},rotY=a=>{const c=Math.cos(a),s=Math.sin(a);return [[c,0,s],[0,1,0],[-s,0,c]];};
const rotZ=a=>{const c=Math.cos(a),s=Math.sin(a);return [[c,-s,0],[s,c,0],[0,0,1]];};
const rot={x:rotX,y:rotY,z:rotZ};
// M's columns as rows (3×3): a turn's axes — where its x, y, z go
const cols=M=>M[0].map((_,j)=>M.map(r=>r[j]));
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
// quaternion q's axes (where x, y, z go)
const axes=({x,y,z,w})=>[[1-2*(y*y+z*z),2*(x*y+z*w),2*(x*z-y*w)],[2*(x*y-z*w),1-2*(x*x+z*z),2*(y*z+x*w)],[2*(x*z+y*w),2*(y*z-x*w),1-2*(x*x+y*y)]];
// o less IN along the way g ([axis, ±1]) a board comes: where it is before it slides in
const pre=(o,g)=>{const p=o.slice();p['xyz'.indexOf(g[0])]-=g[1]*IN;return p;};
