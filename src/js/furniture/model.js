/* ---------- a cabinet's model (mm, no three.js): its parts list, a board's sizes, how a front opens ----------
   computeParts of the rooms, the .b3d export and the layout take these; the scene (parts.js) builds meshes from them. */
/* a cabinet's parts (mm) and the way to add one to them: add(name, mat, x0, x1, y0, y1, z0, z1, extra) → the part;
   unit(u, name): a carcass — what is made and put up as one piece (the part's u: «Раскладка», the .b3d export's block) — every part added
   after it is of it, till the next (none before: no u). Its name with it the first time (a carcass with no name, or named twice otherwise —
   an error); back to it later — unit(u). units: [[u, name]], each with its first part, in the order those came (the heaps', the blocks';
   one with no parts — none there: a cabinet's optional piece not made); fits: its fittings (fitter, hingeCups, hingeHang, placeFeet put
   each there; the board each is given for — fitOwners, when it is built) */
function partList(){const parts=[],fits=[],units=[],names=new Map();let unit;
  const named=(u,name)=>{const k=names.get(u);
    if(k==null&&name==null)throw new Error(`Корпус «${u}» без имени: в первый раз — unit(u, имя)`);
    if(k!=null&&name!=null&&k!==name)throw new Error(`Корпус «${u}» уже назван «${k}», не «${name}»`);
    if(k==null)names.set(u,name);unit=u;};
  const add=(name,mat,x0,x1,y0,y1,z0,z1,extra)=>{const o=Object.assign({name,mat,x0,x1,y0,y1,z0,z1},extra||{});parts.push(o);
    if(unit!==undefined){o.u=unit;if(!units.some(([v])=>v===unit))units.push([unit,names.get(unit)]);}return o;};
  return [parts,add,named,fits,units];}
/* the grain of a board: a front's (not a plinth's) and a door's of any board (doorAxis) runs up (axis 1) whatever its sizes;
   undefined — along its longest side (board) */
const frontGrain=p=>p.mat==='front'&&!/Цоколь/.test(p.name)||doorAxis(p)?1:undefined;
/* a board's sizes (mm) as everything that cuts, draws, bands or exports it takes them: s — along x, y, z; t — the axis across it (the
   least: its thickness), thick; L, B — its length and width (its two other sizes, the greater first); grain — the axis its pattern runs
   along (frontGrain, else its longest side) */
const board=p=>{const s=[p.x1-p.x0,p.y1-p.y0,p.z1-p.z0],t=s.indexOf(Math.min(...s)),[L,B]=s.filter((_,k)=>k!==t).sort((a,b)=>b-a);
  return {s,t,thick:s[t],L,B,grain:frontGrain(p)??s.indexOf(Math.max(...s))};};
/* how a part opens — the one place that says it (buildParts turns it so, bandEdges bands it as a door, the .b3d export animates it so):
   → {kind: 'turn' | 'slide', a, b — its axis, mm, room axes}, or null (a fixed one). By its shorthand alone, not its board (mat):
   a door of the carcass's board (the hall's right column's) opens too. A turning one turns about the line from a to b, opening
   by the right-hand rule (as three.js turns, and Bazis' Anim: B3D_FORMAT.md §5); a sliding one goes from a to b. From the part's own
   shorthand: hinge L, R — about its hinge-side edge at its outer face (z1); pivot {x, z, s} — about there, s: its way (+1: as about +Y);
   B — tilts forward about a line 50 above its bottom, 40 behind its back face (the appliance's door behind the decor front); F — forward
   about its lower front edge; U — up about its upper front edge; S — slides out (+z) travel mm */
function doorAxis(p){
  const turn=(a,b,s)=>({kind:'turn',a:s<0?b:a,b:s<0?a:b}),{x0,x1,y0,y1,z0,z1}=p;
  if(p.pivot){const {x,z,s}=p.pivot;return turn([x,y0,z],[x,y1,z],s);}
  switch(p.hinge){
    case 'L':return turn([x0,y0,z1],[x0,y1,z1],-1);
    case 'R':return turn([x1,y0,z1],[x1,y1,z1],1);
    case 'B':return turn([x0,y0+50,z0-40],[x1,y0+50,z0-40],1);
    case 'F':return turn([x0,y0,z1],[x1,y0,z1],1);
    case 'U':return turn([x0,y1,z1],[x1,y1,z1],-1);
    case 'S':{const x=(x0+x1)/2,y=(y0+y1)/2;return {kind:'slide',a:[x,y,z1],b:[x,y,z1+p.travel]};}
  }
  return null;
}
