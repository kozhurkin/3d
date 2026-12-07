/* ---------- fittings: what joins two boards, and the holes it needs in the board that meets the other by its end ----------
   Each: its name and its holes from the fitting's point (the middle of the board's thickness on its end), d × depth, mm: in the end,
   along the board; or (from) in its face, «from» in from the end — from the face the fitting is worked from. mate: its holes in the
   other board, the one the end meets, from the joint into it (through: right through it). A set (of): fittings side by side, each its mm along the end toward the middle.
   gap: it may cross a gap between the end and the other board (a dowel alone: the others pull the boards together). glued: glued into
   its board, put in before the other comes — it stays there when that is off (the fronts off: buildParts); any other goes with it.
   art: its article in the factory's base (the .b3d export names it «name\rart»; none yet — the name alone). many: its name for many
   (the layout's heaps of them: assembly/fits.js).
   body: the sizes of its shape its holes don't give (fittingShape, below: FIT_SHAPE), mm */
const FITTINGS={
  dowel:{name:'Шкант',many:'Шканты',holes:[{k:'dowel',d:8,depth:22}],mate:[{k:'dowel',d:8,depth:13}],gap:true,glued:true,body:{len:30,chamfer:1,ribs:16}},
  /* its housing in the cam's hole, case deep: a cap (cap thick; on it a cross for a screwdriver: d across its tips, w its arms wide, depth
     deep, its crossing cut straight from arm to arm — diag: crossOutline), under it a wall (wall thick) open toward the screw (open: its
     opening wide) — the screw's head inside. Its screw, from the joint: its thread in the mate (thread: d, core, every pitch), a collar
     (d × len) at the joint, its rod (rod: Ø) in the end, in a plastic sleeve (d × len, at from the joint), its head (d × len: its edges
     rounded — under, toward the rod, and top; on its top a cross: cross) at head.at, short of the housing's middle */
  cam:{name:'Эксцентриковая стяжка',many:'Эксцентриковые стяжки',holes:[{k:'screw',d:8,depth:30},{k:'cam',d:15,depth:13,from:34}],mate:[{k:'screw',d:5,depth:13}],
    body:{case:12,cap:3,wall:1.5,open:7,cross:{d:8,w:2,depth:1,diag:2.6},thread:{d:6,core:3.5,pitch:2},collar:{d:7.5,len:.8},rod:3.1,
      sleeve:{d:7,len:17.6,at:6},head:{d:6.4,len:3.5,under:1,top:1.2,at:30,cross:{d:3,w:.7,depth:.6}}}},
  dowelCam:{name:'Шкант + эксцентриковая стяжка',of:[['cam',0],['dowel',32]]},
  /* its head (head: across) sunk flush into the other board's far face (sink: its depth there). body: head and all, from that face (len);
     on its head a hexagonal socket (socket across the flats); under the head a flare (flare long) down to its neck (neck), from that to the
     thread's core (core) a taper (taper long); its thread's fins (thread) every pitch */
  confirmat:{name:'Конфирмат',many:'Конфирматы',holes:[{k:'confirmat',d:5,depth:37}],mate:[{k:'confirmat',d:8,through:true,head:10,sink:1}],
    body:{len:50,socket:4,flare:1.5,neck:7,taper:3,core:4.5,thread:7,pitch:3}},
  /* its insert, in the board's end over it (no mate); its puck (FOOT_R), puck high; its pin (an M6 stud: d across, its thread's core, every
     pitch — a metric one's fins, edge to edge) from the puck up through the board's face into the insert, 1 short of its far end; the insert
     (steel, len deep) — its core (core across, in the hole), its fins (d across, every pitch) cut their way into the wood (threadProf).
     feet: a cabinet stands on it (placeFeet); spec — its sizes in the cabinet's list of them (roomKit: «Опоры регулируемые М6…: 4 шт») */
  foot:{name:'Опора регулируемая',many:'Опоры регулируемые',spec:'М6, шестигранник 16×5',feet:true,holes:[{k:'foot',d:10,depth:16}],
    body:{puck:5,pin:{d:6,core:4.9,pitch:1},insert:{len:15,core:9,d:11,pitch:2.5}}},
  /* a glide on a nail, no hole: its round puck (d across, puck high; its lower edge rounded in, edge high, to bottom across on the floor);
     its nail (len long, from the puck's top) driven up into the end of the board over it, its own way (footDriven: what keeps off the holes
     there) — rings (d across, core between them, every pitch) its lower «ringed», above them core across, its point tip long */
  glide:{name:'Подпятник с гвоздиком',many:'Подпятники с гвоздиком',spec:'Ø15×5',feet:true,holes:[],
    body:{puck:5,d:15,bottom:13.8,edge:3.5,nail:{len:15,d:2,core:1.7,pitch:1,ringed:8,tip:3}}},
  /* a hinge — one entry, as Bazis keeps one (viewer/B3D_FORMAT.md §7.5): its cup's hole in the door (the board it is given for), its middle
     22.5 in from the hinge-side edge (the hinge's own size: not whole mm), 13 deep; its two screws (Ø3 × 3) 28 in from that edge, 24 up and
     down from the cup's middle (u: along the edge); its mounting plate's two screws in the side the door hangs on
     (into: hingeHang), each carrying the hinge's place there (pad), which takes nothing else. Its type — by where its cup is: the cup's
     middle off the side's face (cup, mm, the plate h2), the nearest (hingeType); in its name (fittingName). plate: the plate's name apart
     (the .b3d export, for now). Its body (hingeShape), with the door: the cup 11.5 deep; its flange on the door's face, h along the edge,
     w across from the cup's middle (4 toward the edge, 8 into the carcass), t thick; its boss on it, h high, d behind the door's face, from
     the cup across to the arm. On the side: the plate's wings about its screws (h high, d deep, t off the face); its rail and the arm on
     it — h high, d from the door's inner face into the carcass, off — from the side's face. Its four screws alike, screw long: each 0.5
     short of its hole's bottom, the rest out of the board (over the flange, within the wings) */
  hinge:{name:'Петля',many:'Петли',holes:[{k:'cup',d:35,depth:13,from:22.5},...[-24,24].map(u=>({k:'cupScrew',d:3,depth:3,from:28,u}))],
    mate:[0,1].map(()=>({k:'plate',d:3,depth:3,plate:true})),plate:'Монтажная планка петли',
    types:{overlay:{name:'накладная',cup:6.5},half:{name:'полунакладная',cup:16.5},inset:{name:'вкладная',cup:23.5}},
    body:{cup:11.5,flange:{h:54,w:[-4,8],t:1.5},boss:{h:16,d:10},wings:{h:40,d:12,t:3},rail:{h:14,d:[16,58],off:[0,6]},arm:{h:16,d:[10,56],off:[6,16]},screw:5}},
  /* two boards face to face: a connector through both (its point on the joint, n: into the board it is given for, h: half that board) — a
     sleeve and a screw into it; their heads (head: across) lie on their far faces — no board may stand against them there. Its body: the
     sleeve's head and the screw's, head thick; the sleeve through the board it is given for, into the other short of its far face (gap), knurled
     under its head (knurl long); the screw (d across, screw long) from the other's far face into it, its thread's fins out of its core
     (thread: core, every pitch — an M4's, into metal: fine, its fins edge to edge, fin each way); on each head a cross for a Phillips screwdriver (cross: d
     across its tips, w its arms wide, depth deep) */
  connector:{name:'Стяжка межсекционная',many:'Стяжки межсекционные',holes:[{k:'connector',d:5,through:true,head:10}],mate:[{k:'connector',d:5,through:true}],
    body:{head:2,gap:4,knurl:4,d:4,screw:12,thread:{core:3.2,pitch:.7,fin:.35},cross:{d:5,w:1.2,depth:1}}},
};
/* a plinth fixed to the bottom over it by a cam fitting from its top is no lower than this: the cam, 34 from its top, Ø15, keeps 8.5 mm
   off its lower edge (a room's plinth slider stops there) */
const PL_MIN=50;
// and no higher than this (a cabinet's plinth isn't; a room's plinth slider stops there too)
const PL_MAX=120;
/* the holes (partMesh's p.holes) of fitting id at «at» (mm, room axes). Ways as [axis, ±1]: n — into the board, m — along the end
   toward its middle, f — across the board toward the face it is worked from; h — half the board's thickness */
const holeGo=(p,[a,s],d)=>p.map((v,j)=>j==='xyz'.indexOf(a)?v+s*d:v);   // the point p moved d along [axis, ±1]
function fittingHoles(id,at,{n,m,f,h}){
  const F=FITTINGS[id];
  if(F.of)return F.of.flatMap(([q,u])=>fittingHoles(q,holeGo(at,m,u),{n,m,f,h}));
  return F.holes.map(o=>o.through?{k:o.k,at,ax:n[0],s:n[1],d:o.d,depth:2*h,through:true}   // (through the board: 2h thick)
    :o.from==null?{k:o.k,at,ax:n[0],s:n[1],d:o.d,depth:o.depth}   // (from a face: from in from the end, u along it)
    :{k:o.k,at:holeGo(holeGo(holeGo(at,n,o.from),f,h),m,o.u||0),ax:f[0],s:-f[1],d:o.d,depth:o.depth});
}
// the space a hole takes, as a box [[x0,x1],[y0,y1],[z0,z1]] (mm, d × d across); two holes meet when less than «wall» mm is left between them
const holeBox=h=>{const i='xyz'.indexOf(h.ax);return [0,1,2].map(j=>j===i?[h.at[j],h.at[j]+h.s*h.depth].sort((a,b)=>a-b):[h.at[j]-h.d/2,h.at[j]+h.d/2]);};
const holesMeet=(a,b,wall)=>{const A=holeBox(a),B=holeBox(b);return A.every(([a0,a1],j)=>a0<B[j][1]+wall&&B[j][0]<a1+wall);};
/* its holes in the other board (mate), the same point and ways: from the joint, the other way from n; thick: that board's thickness;
   gap: the other board stands that far off the end (the fitting across it, the mates gap further along: their «gap» says so) — only
   a fitting that may (FITTINGS: gap) */
function fittingMates(id,at,{n,m,thick,gap=0}){
  const F=FITTINGS[id],p=gap?holeGo(at,n,-gap):at;
  if(gap&&!F.gap)throw new Error(`${F.name}: через зазор ${gap} мм нельзя — только шкант (FITTINGS: gap)`);
  if(F.of)return F.of.flatMap(([q,u])=>fittingMates(q,holeGo(at,m,u),{n,m,thick,gap}));
  return (F.mate||[]).map(o=>Object.assign({k:o.k,at:p,ax:n[0],s:-n[1],d:o.d,depth:o.through?thick:o.depth},o.through?{through:true}:{},gap?{gap}:{}));
}
/* a cabinet's fittings (partList's fits): an entry for each — a set's (of) each of its own: {id, at, n; holes — in the board it is given for,
   mates — in the other one (into); part — the board it is given for (fitOwners)}. Its holes are the boards' own (the same objects in their
   holes): the .b3d export makes a piece of hardware of each (js/b3d.js), fittingCount counts them */
// fitting id at «at» (ways o as fittingHoles') → its entries; thick: the other board's (its mates there), none — no mates
const fittingUnits=(id,at,o,thick)=>{const F=FITTINGS[id];
  return F.of?F.of.flatMap(([q,u])=>fittingUnits(q,holeGo(at,o.m,u),o,thick))
    :[{id,at,n:o.n,holes:fittingHoles(id,at,o),mates:thick==null?[]:fittingMates(id,at,{...o,thick})}];};
/* the board each fitting is given for: the one its holes are in (none: a hole of it in no board — the export fails on it); one with no
   holes keeps the board it was given (a glide: placeFeet) → fits */
function fitOwners(parts,fits){const of=new Map();parts.forEach(q=>(q.holes||[]).forEach(h=>of.set(h,q)));
  fits.forEach(f=>{f.part=f.holes.length?of.get(f.holes[0]):f.part;});return fits;}
// a count with its word in the right form: plural(21,'деталь','детали','деталей') — «21 деталь»
const plural=(n,one,few,many)=>`${n} ${n%10===1&&n%100!==11?one:n%10>=2&&n%10<=4&&(n%100<12||n%100>14)?few:many}`;
// a cabinet's fittings (fits) by name (FITTINGS): {name: how many}; a hinge once — by its cup (its plate is of it)
function fittingCount(fits){const out={};
  fits.forEach(f=>{const n=fittingName(f);out[n]=(out[n]||0)+1;});
  return out;
}
// a fitting's name: its kind's, with its type's if it has one (a hinge: «Петля накладная»)
const fittingName=f=>{const F=FITTINGS[f.id],t=F.types&&F.types[f.type];return t?F.name+' '+t.name:F.name;};
// a hinge's type by its cup's middle off the side's face: the nearest of FITTINGS.hinge's
const hingeType=off=>{const T=FITTINGS.hinge.types;return Object.keys(T).reduce((a,k)=>Math.abs(T[k].cup-off)<Math.abs(T[a].cup-off)?k:a);};
/* a hinge's cup c (its hole in the door) and a hinge's entry e with its plate → the cup's middle off the side's face, if the plate is the
   cup's: on the side at the cup's height, its place from the door's face (the cup's mouth) into the carcass, the cup no farther than 50
   in from the side's face (tt.joints pairs them so); else null */
const hingeOff=(c,e)=>{const o=e.mates[0];if(!o)return null;
  const ci='xyz'.indexOf(c.ax),gi='xyz'.indexOf(o.ax),off=(c.at[gi]-o.pad[gi][0])*-o.s;
  return gi!==ci&&gi!==1&&(o.pad[1][0]+o.pad[1][1])/2===c.at[1]&&o.pad[ci].includes(c.at[ci])&&off>0&&off<=50?off:null;};
/* a fitting of a board's end in a cabinet whose carcass boards are T thick and fronts tf(): its mates go into the board «into» (its thickness
   by its finish), its holes in the board with the end come back (h: half that board's thickness, T/2 unless given); each into fits (partList's) */
const fitter=(T,tf,fits)=>(id,at,o,into)=>{const us=fittingUnits(id,at,{h:T/2,...o},into.mat==='front'?tf():T);fits.push(...us.map(u=>({...u,into})));
  (into.holes=into.holes||[]).push(...us.flatMap(u=>u.mates));return us.flatMap(u=>u.holes);};
// fittings stand at whole mm: n of them spread evenly from a to b, rounded
const spreadMm=(a,b,n)=>n<2?[Math.round((a+b)/2)]:[...Array(n)].map((_,i)=>a+Math.round(i*(b-a)/(n-1)));
/* a door's hinges: two, three on one from HINGE_3 high, four over HINGE_4 (the hinge makers' tables), their cups in its inner face —
   the outer ones HINGE_IN from its top and bottom (y0, y1), the others evenly between them. edge: [x, z] — the middle of its thickness
   on its hinge-side edge; n: into the door from that edge, f: toward its inner face, h: half its thickness; ys: the hinges' heights when
   they are not those (hingeYs) */
const HINGE_IN=100,HINGE_3=900,HINGE_4=1600;
/* a hinge's mounting plate on the carcass side the door hangs on: two screws (Ø3 × 3) PLATE_IN behind the door's inner face (an overlay door's:
   the side's front edge; an inset one's: TF in from it), 32 apart about the hinge's height. The hinge's place there (pad: the plate and
   the hinge's arm on it) — PLATE_H high, PLATE_D deep from the door's inner face — takes no board against the side and no connector's head */
const PLATE_IN=37,PLATE_H=50,PLATE_D=70;
// a plinth between a carcass's sides set back from their front edges this far, mm (its face not flush with theirs)
const PLINTH_SET=1;
// the nearest place to v (whole mm, up first) where ok holds, no farther than n; none — v
const nearMm=(v,ok,n)=>{for(let d=0;d<=n;d++){if(ok(v+d))return v+d;if(ok(v-d))return v-d;}return v;};
/* the hinges' heights on a door from y0 to y1: the outer ones HINGE_IN from its ends (a quarter of its height on one lower than
   4·HINGE_IN: two apart still), the others evenly between; each moved to the nearest place within the door where its place keeps
   FOOT_WALL off the boards against the side there (busy: their [y0, y1]); no such place — where it was */
const hingeYs=(y0,y1,busy=[])=>{const h=y1-y0,e=Math.min(HINGE_IN,Math.round(h/4)),n=h<HINGE_3?2:h<=HINGE_4?3:4,r=PLATE_H/2;
  const ok=v=>v-r>=y0&&v+r<=y1&&busy.every(([a,b])=>v+r+FOOT_WALL<=a||v-r-FOOT_WALL>=b);
  return spreadMm(y0+e,y1-e,n).map(y=>nearMm(y,ok,h));};
/* the hinges' plates at the heights ys (fits' entries of hinges, their cups to come: hingeCups): at — a point on the side's inner face in
   the door's inner face's plane; n: into the side from that face, d: from the door into the carcass. Each screw's hole (FITTINGS.hinge's
   mate) carries its plate's place (pad: a box, flat on the face) */
function hingePlates(at,ys,{n,d}){const i='xyz'.indexOf(d[0]),M=FITTINGS.hinge.mate;
  return ys.map(y=>{const p=[...at];p[1]=y;const q=holeGo(p,d,PLATE_IN);
    const pad=[0,1,2].map(j=>j===1?[y-PLATE_H/2,y+PLATE_H/2]:j===i?[p[j],p[j]+d[1]*PLATE_D].sort((a,b)=>a-b):[p[j],p[j]]);
    return {id:'hinge',holes:[],mates:[-16,16].map((u,j)=>({k:M[j].k,at:holeGo(q,['y',1],u),ax:n[0],s:n[1],d:M[j].d,depth:M[j].depth,pad}))};});}
/* a shelf behind a door ends SHELF_DOOR short of the door's inner face, so the door shuts clear of it: of an overlay door — the carcass's
   front edge, of an inset one — TF in from the boards' front edge (the door between them) */
const SHELF_DOOR=10;
/* a shelf of a carcass without a back panel (its ribs at the wall) goes back to the wall; where its height meets a rib (ribs: their y0, y1),
   it stops in front of it (t: the rib's thickness) → how far off the wall it starts */
const shelfBack=(y0,y1,ribs,t)=>ribs.some(r=>y0<r.y1&&r.y0<y1)?t:0;
/* a door from y0 to y1 hung on the side sd of a cabinet (its boards: parts): the side's inner face at f (k: the boards against it there
   have that coordinate — 'x0': right of it…), n: into the side from it; the door's inner face at «at» along the axis a, d: from it into
   the carcass. The hinges' heights off the boards against the side where their places are, their plates on it (into fits) → the heights (hingeCups) */
function hingeHang(parts,fits,sd,[f,k],n,[a,at],d,y0,y1){const lo=Math.min(at,at+d[1]*PLATE_D),hi=Math.max(at,at+d[1]*PLATE_D),p=[0,0,0];
  const ys=hingeYs(y0,y1,parts.filter(b=>b[k]===f&&b[d[0]+'0']<hi&&b[d[0]+'1']>lo).map(b=>[b.y0,b.y1]));
  p['xyz'.indexOf(n[0])]=f;p['xyz'.indexOf(a)]=at;const us=hingePlates(p,ys,{n,d});us.forEach(u=>{u.into=sd;});fits.push(...us);
  (sd.holes=sd.holes||[]).push(...us.flatMap(u=>u.mates));return ys;}
/* connector bolts across a side at z, y0…y1: their heads (and nuts) lie on the faces at x (the boards against each from the side k
   there: 'x0' — right of it, 'x1' — left), FOOT_WALL off those boards and off the hinges' places on those faces (parts: the cabinet's).
   → y → the nearest place clear of them (whole mm) */
function boltNear(parts,faces,z,y0,y1){const r=FITTINGS.connector.holes[0].head/2+FOOT_WALL;
  const pads=parts.flatMap(b=>(b.holes||[]).filter(h=>h.pad&&faces.some(([x])=>h.pad[0][0]===x&&h.pad[0][1]===x))
    .map(h=>({y0:h.pad[1][0],y1:h.pad[1][1],z0:h.pad[2][0],z1:h.pad[2][1]})));
  const on=[...parts.filter(b=>faces.some(([x,k])=>b[k]===x)),...pads].filter(b=>b.y0<y1&&b.y1>y0&&b.z0<z+r&&z-r<b.z1);
  const clear=y=>on.every(b=>y+r<=b.y0||y-r>=b.y1);return y=>nearMm(y,clear,y1-y0);}
/* a board's end into a face whose other side shows (a front's): dowels with cam fittings PAIR_IN from the end's ends a…b (one centred on
   one shorter than 2·PAIR_IN+40) — [where the cam is, the way to its dowel]; a dowel in the middle between two */
const PAIR_IN=100;
const endPairs=(a,b)=>b-a>=2*PAIR_IN+40?[[a+PAIR_IN,1],[b-PAIR_IN,-1]]:[[Math.round((a+b)/2)-16,1]];
/* a front's strip: a board q against the outer face of a carcass side sd, left of it (q.x1 = sd.x0), STRIP_D deep with the front from
   the front's face, its front end at zc — up to the front's inner face, or gap short of it. It hangs on sd on connector bolts STRIP_IN
   (or bin) from its bottom and top, one between on one from STRIP_3 long, STRIP_Z (or bz) behind zc (their heads inside sd's carcass off
   its boards and its hinges: boltNear); the front cl goes on its front end: a dowel with a cam fitting centred on it (the cam from the void left of it; mid:
   or another fitting, a plain dowel at the middle), dowels PAIR_IN from its ends (fit: the cabinet's), across the gap if there is one */
const STRIP_D=100,STRIP_IN=100,STRIP_Z=60,STRIP_3=1000;
function stripHang(parts,fit,q,sd,cl,zc,mid='dowelCam',gap=0,{bz=STRIP_Z,bin=STRIP_IN}={}){
  const z=zc-bz,near=boltNear(parts,[[sd.x1,'x0']],z,q.y0,q.y1),x=(q.x0+q.x1)/2,o={n:['z',-1],m:['y',1],f:['x',-1],gap};
  const ym=Math.round((q.y0+q.y1)/2),ends=q.y1-q.y0>=2*PAIR_IN+40?[q.y0+PAIR_IN,q.y1-PAIR_IN]:[];
  (q.holes=q.holes||[]).push(...spreadMm(q.y0+bin,q.y1-bin,q.y1-q.y0<STRIP_3?2:3).map(near).flatMap(y=>fit('connector',[sd.x0,y,z],{n:['x',-1],m:['y',1],f:['z',1]},sd)),
    ...fit(mid,[x,mid==='dowelCam'?ym-16:ym,zc],o,cl),...ends.flatMap(y=>fit('dowel',[x,y,zc],o,cl)));}
/* the cups (each with its screws) at the heights ys, each into its hinge's entry in fits — the one its plate is in (hingeOff), its type by it (hingeType); a cup
   no plate is for — an entry of its own (tt.joints finds it) */
const hingeCups=([x,z],y0,y1,{n,f,h,ys=hingeYs(y0,y1),fits})=>ys.flatMap(y=>{const at=[x,y,z],hs=fittingHoles('hinge',at,{n,m:['y',1],f,h}),c=hs[0];
  let e=fits.find(e=>e.id==='hinge'&&!e.holes.length&&hingeOff(c,e)!=null);
  if(!e)fits.push(e={id:'hinge',mates:[]});
  const off=hingeOff(c,e);Object.assign(e,{at,n,holes:hs},off!=null?{type:hingeType(off)}:{});return hs;});
/* feet (id: a fitting of FITTINGS' feet — adjustable ones, foot; glides, glide) under a cabinet's boards on the floor (FL: their height).
   Each starts at [x, z] and goes in along its board [dx, dz] FOOT_STEP at a time until what it has in the end of the board standing on it
   (a foot's insert, Ø10 × 16; a glide's nail, Ø2 × 15, no hole: footDriven) is no nearer than FOOT_WALL to a hole there, and its puck keeps
   off the pucks placed before it (a foot's: FOOT_FLAT from its middle to a flat, FOOT_R to a corner; a glide's round). turns: its puck's
   turn about the vertical, or the turns it may take, the first that fits (0: corners toward ±z, flats toward ±x; π/2: flats toward ±z; a
   round one's: any). Two pucks keep off each other when their boxes do not overlap along x or z, or when they are no nearer than across
   their corners (pucks flat to flat side by side touch). Each found gets its holes in that board → [x, z, turn]; one found nowhere stays
   where it started, bare (the joints' check finds it); each into fits, with the board (part: a glide has no hole to tell it) */
const FOOT_STEP=8,FOOT_WALL=3,FOOT_FLAT=8,FOOT_R=FOOT_FLAT/Math.cos(Math.PI/6);
const footBox=t=>t?[FOOT_R,FOOT_FLAT]:[FOOT_FLAT,FOOT_R];   // a puck's half-extents along x and z at its turn
// a puck's half-extents (as footBox) and its corners' reach from its middle: a round one's — its radius
const puckBox=(id,t)=>{const d=FITTINGS[id].body.d;return d?[d/2,d/2]:footBox(t);},puckR=id=>FITTINGS[id].body.d/2||FOOT_R;
// what fitting id at «at» drives into the board over it with no hole (a glide's nail), as a hole there: what keeps off the holes in it
const footDriven=(id,at)=>{const N=(FITTINGS[id].body||{}).nail;return N?[{k:'nail',at,ax:'y',s:1,d:N.d,depth:N.len}]:[];};
function placeFeet(parts,fits,FL,list,id='foot'){
  const done=[];
  return list.map(([x0,z0,dx,dz,turns])=>{
    for(let k=0;k<20;k++){
      const x=x0+dx*k*FOOT_STEP,z=z0+dz*k*FOOT_STEP,q=parts.find(q=>q.y0===FL&&q.x0<x&&x<q.x1&&q.z0<z&&z<q.z1);
      if(!q)continue;
      const h=fittingHoles(id,[x,FL,z],{n:['y',1]}),own=[...h,...footDriven(id,[x,FL,z])];
      if((q.holes||[]).some(o=>own.some(f=>holesMeet(o,f,FOOT_WALL))))continue;
      const off=(t,[a,b,u])=>{const [ex,ez]=puckBox(id,t),[fx,fz]=puckBox(id,u);
        return Math.abs(a-x)>=ex+fx-1e-6||Math.abs(b-z)>=ez+fz-1e-6||Math.hypot(a-x,b-z)>=2*puckR(id);};
      const turn=[].concat(turns).find(t=>done.every(d=>off(t,d)));
      if(turn===undefined)continue;
      (q.holes=q.holes||[]).push(...h);fits.push({id,at:[x,FL,z],n:['y',1],turn,holes:h,mates:[],part:q});done.push([x,z,turn]);return [x,z,turn];
    }
    return [x0,z0,[].concat(turns)[0]];
  });
}
