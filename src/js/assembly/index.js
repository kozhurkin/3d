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
   goes in, along its axis (+1: its own way, as its hole's; none: +1); axis — mm its axis's line goes on past its way, each side */
/* glyph — how one of a kind lies in its heap on the floor of «Раскладка» (fits.js: fitHeaps): its bodies (as fittingShape's, mm, from
   its middle on the floor), w × l — its cell (across, away); heapZ — mm the heaps' row is in front of the boards' heaps, apart — between them */
const GLYPH={dowel:{w:16,l:40,bs:[{kind:'cyl',at:[0,4,-15],ax:'z',s:1,len:30,d:8,mat:'fitWood'}]},
  cam:{w:24,l:24,bs:[{kind:'cyl',at:[0,0,0],ax:'y',s:1,len:12,d:15,mat:'fitSteel'}]},
  confirmat:{w:16,l:60,bs:[{kind:'cyl',at:[0,5,-25],ax:'z',s:1,len:49,d:5,mat:'fitSteel'},{kind:'cyl',at:[0,5,-26],ax:'z',s:1,len:1,d:10,mat:'fitSteel'}]},
  connector:{w:20,l:50,bs:[{kind:'cyl',at:[0,5,-16],ax:'z',s:1,len:32,d:5,mat:'fitSteel'},{kind:'cyl',at:[0,5,-18],ax:'z',s:1,len:2,d:10,mat:'fitSteel'}]},
  hinge:{w:50,l:100,bs:[{kind:'cyl',at:[0,0,-25],ax:'y',s:1,len:12,d:35,mat:'fitSteel'},{kind:'box',box:[[-8,8],[0,12],[-5,45]],mat:'fitSteel'}]}};
const FIT={s:.8,in:40,axis:10,glyph:GLYPH,heapZ:450,apart:200,before:new Set(['hinge']),stud:{cam:['thread','rod']},go:{connector:k=>k==='nut'?1:-1}};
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
