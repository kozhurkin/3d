/* ---------- «Прихожая» view: the portal cabinet around the entrance door, the tool box in the far corner ----------
   Hall coordinates, mm: x along the bearing wall from the left wall, y up, z from the bearing wall into the room;
   the hall's (0,0) is its origin on the plan. The walls make the entrance opening, the cabinet follows it: its width is the hall
   (A.hallW), the false panel and the shelf column reach the opening's sides, the mezzanine sits on its top (A.eD0, A.eD1, A.eDH),
   the reveal cladding is as deep as the door frame sits in the wall (A.eRv). How far the side walls show is the view's frame (VS.hall.Sd).
   Own scope: the room modules share names. */
(function(){
// the carcass's boards 16 (always), the fronts' as chosen (P.TF)
const T=16, HDF=4, G=2; let TF=16;
// the whole cabinet Gw from the side walls and Gc from the ceiling (common.js: clampGaps): the mezzanine goes in past the bathroom
// door's casing and slides over the columns; to the ceiling up to GC_MAX (not GAP_MAX). The reveals' cladding Gr off the reveals
// (0…GAP_MAX): they are not true either
const GC_MAX=20;
/* the right column's fittings (furniture/fittings.js: FITTINGS), mm in from the edges of a board's end: into its two sides (FIX_IN), the
   confirmats of the bottom and the top into its back panel (CONF_IN), the plinth's dowels from its top and bottom (PLINTH_IN, a quarter
   of its height at most), the back panel's into the sides from its top and bottom (SIDE_IN; a third between), the right reveal's cladding's cam fittings into the
   side by the bearing wall from its bottom and top, the top one's into the mezzanine's bottom from its ends (REV_IN); the left column's: the ribs' dowels into its side, the back post's fittings
   into it, the side's into its front (LEFT_IN) */
const FIX_IN=50,CONF_IN=100,PLINTH_IN=20,SIDE_IN=500,REV_IN=150,LEFT_IN=100;
/* the mezzanine: its back rails how high (RB), their dowels into the bottom or the top RAIL_DOW from their ends when the rail is
   RAIL_LONG or longer (one in the middle when shorter) — the lower rail's into the bottom with cam fittings: the screw there, the cam
   in its back face (to the wall), the dowel 32 toward its middle; the confirmats of its bottom and top into the sides MZ_IN from their front and
   back, of its shelves SHELF_IN; one box: the right section's shelf MZ_PART from its front and back at both ends — into the partition
   on dowels (the left one's confirmats go in through it from the right, the right shelf's own would have to go in from behind the left
   one; these keep off them), into the right side on confirmats: the side is let down onto its cam fittings into the bottom, it could
   not close over dowels in the shelf's end as well. The partition's fittings into the bottom and the top
   PART_IN from its front and back. Its fronts (the doors and the false panel) stand DOOR_OUT proud of the carcass (Dm: that much shallower than the columns),
   flush with the columns' fronts */
/* the false panel's strip: how deep, its bolts how far from its ends (across it: in the middle of its depth); the one-box mezzanine's
   bottom's front confirmat into the left column's side LEDGE_IN from its front: its head clear of the strip standing over it */
const FP_STRIP=50,FP_BOLT=150,LEDGE_IN=60;
const DOOR_OUT=2,RB=80,RAIL_DOW=200,RAIL_LONG=600,MZ_IN=100,SHELF_IN=50,MZ_PART=100,PART_IN=100;
// cabinet sizes; W, Lw, Rw, Ht, Rv come from the plan's hall and entrance opening, L (the hall's length: where the tool box stands) too
const P={W:1200,H:2590,Gc:10,Gw:4,Gr:2,D:400,Ht:590,Lw:70,Rw:270,N:5,Nd:0,Pl:80,Rv:100,mezzOne:true,Ec:30,TF:16,L:1900};
// the columns stand on glides (a puck on a nail: FITTINGS.glide) — as high as its puck; the plinth under the right one, the opening's reveals clad: always
const FEET=FITTINGS.glide.body.puck;
/* the plinth: no higher than PL_MAX, no lower than PL_MIN (furniture/fittings.js: the cam fixing it to the bottom); its slider stops there, a value
   kept from before comes within */
// the right column's shelves: N_MIN…N_MAX; its slider stops there, a value kept from before comes within
const N_MIN=1,N_MAX=6;
let current=null;

/* the order each carcass is put together in (assembly: order.js, scenario; its first board lies on the floor, the others come to it on their
   dowels and cams' studs, the confirmats, the cams' turns, the bolts and the hinges after). The left column on its side: the ribs into it,
   the front onto both, the back post. The right column on its side by the bearing wall: the back panel, the bottom with the plinth in it
   (the plinth's dowels go up into the bottom and across into the sides: in the bottom first), the shelves, the top, the front side onto
   all their ends; then it is rolled over onto its back panel and tipped up — its front toward the viewer ({stand: true, onto}) — for
   the reveal's cladding (from the left then): its cams are turned from the opening's wall, which they face where it stands. The shelves
   and the ribs: a caravan each. The mezzanine standing on its bottom: one box — its sides and the partition, the lower rail; the left
   shelf (its confirmats in after), the right one onto the partition's dowels, the right side down over its end; the upper rail from
   above (its confirmats in), the top onto its dowels from above. Two boxes — each its own: the bottom, the lower rail, the sides from the
   sides, the shelf, the upper rail, the top.
   Then (the bigger box, or the one) the top reveal's cladding: its cams from its top face, against the lintel where it stands. The false
   panel's strip goes on with the panel (STAGES) */
const ORDER=p=>{
  // the upper rail from above (only confirmats into it: no pins), screwed to the sides; then the top onto its dowels, from above
  const top=b=>[{p:'Ребро жёсткости антресоли — '+b,go:'-y'},'Крышка антресоли — '+b];
  const box=b=>['Дно антресоли — '+b,'Ребро жёсткости антресоли — '+b,{p:'Бок антресоли — '+b,go:'+x'},{p:'Бок антресоли — '+b,go:'-x'},'Полка антресоли — '+b,...top(b)];
  const trim=['Обрамление откоса верхнее'];
  return {
    left:['Боковина левой колонны',{p:'Ребро левой колонны*',caravan:true},'Лицевая панель левой колонны','Задняя стойка левой колонны'],
    right:['Боковина правой колонны у несущей стены','Задняя стенка правой колонны',{sub:['Дно правой колонны','Цоколь правой колонны']},
      {p:'Полка правой колонны*',caravan:true},'Крышка правой колонны','Фасадная боковина правой колонны',{stand:true,onto:'Задняя стенка правой колонны'},'Обрамление откоса правое'],
    ...p.mezzOne?{mezz:['Дно антресоли — единый корпус','Бок антресоли — единый корпус','Перегородка антресоли','Ребро жёсткости антресоли — единый корпус',
      'Полка антресоли — левая секция','Полка антресоли — правая секция','Бок антресоли — единый корпус',...top('единый корпус'),...trim]}
      :{mezz:[...box('центральный корпус'),...trim],mezzR:box('правый корпус')}
  };
};
/* the whole cabinet's (assembly: order.js, scenario): each carcass put together, then put up, in turn — the right column first (a whole carcass
   in the corner of two walls: the level for the rest), the left one by it and the opening, the mezzanine onto both (its bottom's
   confirmats into the left column's side; two boxes: the bigger one, then the smaller — the connector bolts as it goes up); the false
   panel and the doors last, on their place: their gaps are set there. The hall is 1200 × 1900: no room for three carcasses on the floor */
const STAGES=p=>{const m=p.mezzOne?'антресоли':'большой антресоли';   // (a build by the item: its putting up after it is the end of it)
  return [{name:'Правая колонна',build:'right'},{name:'Установка правой колонны',install:'right'},
    {name:'Левая колонна',build:'left'},{name:'Установка левой колонны',install:'left'},
    {name:p.mezzOne?'Антресоль':'Большая антресоль',build:'mezz'},{name:'Установка '+m,install:'mezz'},
    ...p.mezzOne?[]:[{name:'Малая антресоль',build:'mezzR'},{name:'Установка малой антресоли',install:'mezzR'}],
    {name:p.Nd?'Фасады':'Фасады антресоли',steps:['Планка фальш-панели антресоли','Фальш-панель антресоли','Фасад антресоли','Фасад антресоли','Фасад антресоли правый',
      ...p.Nd?[{p:'Дверца правой колонны',go:'+x'}]:[]]}];
};

/* ---------- parts (mm) ---------- */
function computeParts(p){
  const [parts,add,unit,fits,units]=partList(), W=p.W, Dc=p.D-TF, Hb=p.H-p.Ht, FL=FEET;   // FL: floor-standing parts sit on the feet
  const xa=p.Gw, xb=W-p.Gw;   // the cabinet's outer faces, Gw in from the walls (x is from the left wall)
  // a fitting of a board's end: its holes in the board (returned), its mates in the board «into» (furniture/fittings.js: fitter, spreadMm)
  const fit=fitter(T,()=>TF,fits),spread=spreadMm;
  // each board belongs to what is made and put up as one piece (unit: its u): the columns, the mezzanine boxes («Раскладка»)
  unit('left','Левая колонна');
  // left column is a false panel: inner side + fixed front, no outer side, no back. Its side lines the opening's left reveal too:
  // it goes on past the bearing wall's face, Rv into the opening, up to the door frame
  // (banded all round: its front edge too, behind the front panel — bandSet)
  const sideL=add('Боковина левой колонны','carcass',p.Lw-T,p.Lw,FL,Hb,-p.Rv,Dc,{bandSet:['y0','y1','z0','z1'],holes:[]});
  // (the columns' fronts reach the opening's edge, flush with their carcasses)
  const frontL=add('Лицевая панель левой колонны','front',xa,p.Lw,FL,Hb,Dc,Dc+TF,{holes:[]});   // (up to Hb: G under the mezzanine's fronts, from Hb+G)
  /* the side into the front by its front end: four dowels with cam fittings, LEFT_IN from its bottom and top and two evenly between,
     the cams from inside the panel (unseen), the dowels 32 toward the middle of the side */
  sideL.holes.push(...spread(FL+LEFT_IN,Hb-LEFT_IN,4).flatMap((y,i)=>fit('dowelCam',[p.Lw-T/2,y,Dc],{n:['z',-1],m:['y',i<2?1:-1],f:['x',-1]},frontL)));
  /* three ribs between the back post and the side, one length (the post goes the side's height behind them): at the bottom, in the middle
     and at the top, on dowels — two in the long edge into the side, LEFT_IN from its ends, one in the middle of the short one into the front */
  const xm=Math.round((xa+p.Lw-T)/2),yr=Math.round((FL+Hb-T)/2);
  const ribs=[['нижнее',FL],['среднее',yr],['верхнее',Hb-T]].map(([nm,y])=>add('Ребро левой колонны — '+nm,'carcass',
    xa,p.Lw-T,y,y+T,T,Dc,{holes:[...[[T+LEFT_IN,1],[Dc-LEFT_IN,-1]].flatMap(([z,i])=>fit('dowel',[p.Lw-T,y+T/2,z],{n:['x',-1],m:['z',i],f:['y',1]},sideL)),
      ...fit('dowel',[xm,y+T/2,Dc],{n:['z',-1],m:['x',1],f:['y',1]},frontL)]}));
  /* the back post by the bearing wall, the side's height (on the feet up to the column's top), as wide as the ribs: into the side on four
     dowels with cam fittings, LEFT_IN from its ends and two evenly between (as the side into the front), the cams from inside the panel
     (unseen), the dowels 32 toward the post's middle; through it into each rib's back end a confirmat in the middle (its head on the post's
     back, against the wall) */
  const post=add('Задняя стойка левой колонны','carcass',xa,p.Lw-T,FL,Hb,0,T,{holes:[]});
  post.holes.push(...spread(FL+LEFT_IN,Hb-LEFT_IN,4).flatMap((y,i)=>fit('dowelCam',[p.Lw-T,y,T/2],{n:['x',-1],m:['y',i<2?1:-1],f:['z',1]},sideL)));
  ribs.forEach(r=>r.holes.push(...fit('confirmat',[xm,r.y0+T/2,T],{n:['z',1],m:['x',1],f:['y',1]},post)));
  /* right column: open toward the opening, its back to the right wall. Its two sides — by the bearing wall and the front one (in
     the fronts' finish, blind) — lap over the ends of the back panel alike, the back panel stands between them; so do the bottom,
     the shelves, the top and the plinth (ends: where those boards meet the sides, and the way into the board from there) */
  unit('right','Правая колонна');const rx=W-p.Rw,ends=[[T,1],[Dc,-1]];
  // (the column's top edges banded, under the mezzanine's bottom too — bandAdd; the reveal's cladding's: below)
  const backP=add('Задняя стенка правой колонны','carcass',xb-T,xb,FL,Hb,T,Dc,{bandAdd:['y1'],holes:[]});
  const sideB=add('Боковина правой колонны у несущей стены','carcass',rx,xb,FL,Hb,0,T,{bandAdd:['y1'],holes:[]});
  const pl=p.Pl;
  const sideF=add('Фасадная боковина правой колонны','front',rx,xb,FL,Hb,Dc,Dc+TF,{holes:[]});
  // its fittings go into a side (the one at the end's z) or the back panel
  const join=(id,at,o,into=at[2]===T?sideB:sideF)=>fit(id,at,o,into);
  /* the back panel into them: three dowels with cam fittings in each end — SIDE_IN from its bottom and top (the dowels 32 toward the middle)
     and one between them (the pair centred), the cams from the wall's side (unseen) */
  const sy=spread(FL+SIDE_IN,Hb-SIDE_IN,3),half=FITTINGS.dowelCam.of[1][1]/2;
  backP.holes.push(...ends.flatMap(([z,s])=>[[sy[0],1],[sy[1]-half,1],[sy[2],-1]].flatMap(([y,i])=>
    join('dowelCam',[xb-T/2,y,z],{n:['z',s],m:['y',i],f:['x',1],h:T/2}))));
  // the plinth, PLINTH_SET in from the sides' front edges (furniture/fittings.js), on dowels into the sides: two in each end, PLINTH_IN from its top and bottom
  const u=Math.min(PLINTH_IN,Math.round(pl/4)),px=rx+PLINTH_SET,plinth=add('Цоколь правой колонны','carcass',px,px+T,FL,FL+pl,T,Dc,
    {holes:ends.flatMap(([z,s])=>[FL+u,FL+pl-u].flatMap(y=>join('dowel',[px+T/2,y,z],{n:['z',s],m:['y',1],f:['x',1],h:T/2})))});
  let bottom=null,doorBot=null;
  const step=(Hb-T-pl-FL)/(p.N+1),nd=p.Nd,doorFrom=p.N+1-nd;   // nd: 0…N+1 top sections behind the door (N+1: all — above the bottom, not overlaying it)
  /* the boards between the column's sides hold to them by their ends, two fittings an end, FIX_IN from its left and right edges:
     a shelf on dowels; the bottom and the top on a dowel and a cam fitting, the cams from outside the column (the bottom's from
     below, the top's from above), and with two confirmats into the back panel, CONF_IN from the ends */
  const fix=(y,id,up,x0=rx)=>ends.flatMap(([z,s])=>[[x0+FIX_IN,1],[xb-T-FIX_IN,-1]].flatMap(([x,i])=>
    join(id,[x,y+T/2,z],{n:['z',s],m:['x',i],f:['y',up],h:T/2})));
  const conf=y=>[[T+CONF_IN,1],[Dc-CONF_IN,-1]].flatMap(([z,i])=>join('confirmat',[xb-T,y+T/2,z],{n:['x',-1],m:['z',i],f:['y',1],h:T/2},backP));
  for(let i=0;i<=p.N+1;i++){
    const y=i===p.N+1?Hb-T:FL+pl+Math.round(i*step),shelf=i>0&&i<=p.N,recess=nd>0&&i>0&&i>=doorFrom;   // (at whole mm: the gaps differ by 1 mm at most)
    // behind the door (of the carcass's board): its shelves and the top lid stop T + G short of the front edge (18 mm); the bottom stays flush
    const x0=recess?rx+T+G:rx;
    const q=add(i===0?'Дно правой колонны':shelf?'Полка правой колонны':'Крышка правой колонны','carcass',x0,xb-T,y,y+T,T,Dc,
      {holes:shelf?fix(y,'dowel',1,x0):[...fix(y,'dowelCam',i===0?-1:1,x0),...conf(y)]});
    if(!i)bottom=q;if(i===doorFrom)doorBot=q;
  }
  // the plinth's top into the bottom: a dowel and a cam fitting in the middle of its length (the pair centred), the cam behind it (unseen)
  plinth.holes.push(...join('dowelCam',[px+T/2,FL+pl,(T+Dc)/2-FITTINGS.dowelCam.of[1][1]/2],{n:['y',-1],m:['z',1],f:['x',1],h:T/2},bottom));
  /* optional inset door over the top nd sections of the right column: hinged on the left (sideB, inset hinges), G off the sides and under
     the mezzanine (Hb - G), overlaying the lowest closed shelf down to its underside (all sections: G above the bottom, not overlaying it).
     Of the carcass's board (T, its finish), not the fronts': it stands inside the column, among its shelves; opens by its pivot (doorAxis) */
  if(nd>0){
    const fy0=doorFrom?doorBot.y0:doorBot.y1+G,fy1=Hb-G,za=T+G,zb=Dc-G,dx=rx+T;
    const ys=hingeHang(parts,fits,sideB,[sideB.z1,'z0'],['z',-1],['x',dx],['x',1],fy0,fy1);
    add('Дверца правой колонны','carcass',rx,dx,fy0,fy1,za,zb,
      {pivot:{x:rx,z:za,s:-1},holes:hingeCups([rx+T/2,za],fy0,fy1,{n:['z',1],f:['x',1],h:T/2,ys,fits})});
  }
  /* top: two separate carcasses for easier installation, or one (mezzOne) — its bottom, top and rails across the whole width,
     a partition centred on the right column's left face (rx: the right door's left edge, 1 mm right of the middle of the gap
     between the fronts; each section half a board wider than its box was), the fronts the same.
     No back panel: two RB rails at the back (on the bottom and under the top) keep the box square and take the wall fixings.
     The bottom, the top and the shelves hold to the sides on confirmats, two in each end; the rails on one in each end, in its middle,
     and on dowels into the board they are on — the lower one's with cam fittings (the constants above) */
  // the carcass DOOR_OUT shallower than the columns': its fronts DOOR_OUT before it, flush with the columns' fronts (within D)
  const ym=Hb+Math.round((p.Ht-T)/2),Dm=Dc-DOOR_OUT;   // the shelf (whole mm)
  // confirmats (or id) in a board's ends: each end [x, the way into the board, the board it goes into, its points [y, z] (pts if none)]
  const confs=(ends,pts,id='confirmat')=>ends.flatMap(([x,s,into,ps=pts])=>ps.flatMap(([y,z])=>fit(id,[x,y,z],{n:['x',s],m:['y',1],f:['z',1]},into)));
  // the rails' dowels of a box from x0 to x1
  const railXs=(x0,x1)=>x1-x0-2*T>=RAIL_LONG?[x0+T+RAIL_DOW,x1-T-RAIL_DOW]:[Math.round((x0+x1)/2)];
  /* a box: its sides, the bottom, the top and the rails (their dowels at xs); → the ends of a board between its sides, its bottom, top, rails.
     under: the bottom from under[0] to under[1], under the sides (they stand on it), each side into it on two dowels with cam fittings
     MZ_IN from its front and back (the cams from its outer face: the void behind the false panel, the wall; the dowels 32 toward the
     middle) — nothing through it from below, where it shows */
  const topBox=(nm,x0,x1,xs=railXs(x0,x1),under)=>{const ys=under?Hb+T:Hb;
    const sides=[x0,x1-T].map(x=>add('Бок антресоли — '+nm,'carcass',x,x+T,ys,p.H,0,Dm,{holes:[]})),ends=[[x0+T,1,sides[0]],[x1-T,-1,sides[1]]];
    const across=y=>({holes:confs(ends,[MZ_IN,Dm-MZ_IN].map(z=>[y+T/2,z]))});
    const bottom=under?add('Дно антресоли — '+nm,'carcass',under[0],under[1],Hb,Hb+T,0,Dm,{holes:[]}):add('Дно антресоли — '+nm,'carcass',x0+T,x1-T,Hb,Hb+T,0,Dm,across(Hb));
    if(under)sides.forEach((sd,i)=>sd.holes.push(...[[MZ_IN,1],[Dm-MZ_IN,-1]].flatMap(([z,m])=>
      fit('dowelCam',[sd.x0+T/2,Hb+T,z],{n:['y',1],m:['z',m],f:['x',i?1:-1],h:T/2},bottom))));
    const top=add('Крышка антресоли — '+nm,'carcass',x0+T,x1-T,p.H-T,p.H,0,Dm,across(p.H-T));
    // each rail: its end on the board under or over it (y), the way into the rail from there
    const rails=[[Hb+T,1,bottom],[p.H-T,-1,top]].map(([y,s,on])=>{const y0=s>0?y:y-RB;
      return add('Ребро жёсткости антресоли — '+nm,'carcass',x0+T,x1-T,y0,y0+RB,0,T,{holes:[...confs(ends,[[y0+RB/2,T/2]]),
        ...xs.flatMap(x=>s>0?fit('dowelCam',[x,y,T/2],{n:['y',1],m:['x',x<(x0+x1)/2?1:-1],f:['z',-1],h:T/2},on)
          :fit('dowel',[x,y,T/2],{n:['y',s],m:['x',1],f:['z',1]},on))]});});
    return {ends,bottom,top,rails};
  };
  /* a shelf between two boards (ends as confs has them, a fourth: its fittings this far from its front and back, a fifth: their id,
     confirmats if none), SHELF_DOOR behind the carcass's front edge (Dm; the overlay doors DOOR_OUT before it); its ends bare (bandOff): the partition
     (16 off the wall) leaves the end's back 16 mm open, the rule (bandEdges) would band it */
  const ze=Dm-SHELF_DOOR,shelf=(nm,ends)=>add('Полка антресоли — '+nm,'carcass',ends[0][0],ends[1][0],ym,ym+T,0,ze,
    {bandOff:['x0','x1'],holes:ends.flatMap(([x,s,into,i=SHELF_IN,e])=>confs([[x,s,into,[i,ze-i].map(z=>[ym+T/2,z])]],[],e))});
  /* the boards the doors hang on: the left one's, the middle one's, the right one's. The left box starts at the false panel's inner edge
     (Lw): its left side under the left door's edge, as the others'; the false panel left of it on its strip (below) */
  let hangs,mb;   // mb: the mezzanine's bottom the top reveal's cladding goes into (the one box's, or the bigger box's)
  if(p.mezzOne){
    unit('mezz','Антресоль');
    /* the one box from the false panel to the cabinet's right face (its rails' dowels where the two boxes' are); its bottom under it, from
       under the false panel's strip (on the left column's side) to the right face: the sides, the partition and the strip stand on it */
    const {ends:[l,r],bottom,top,rails}=topBox('единый корпус',p.Lw,xb,[...railXs(p.Lw,rx),...railXs(rx,xb)],[p.Lw-T,xb]);
    /* its bottom over the left column's side: two confirmats down through it into the side's top end, in the middle of the bottom's depth
       and LEDGE_IN from its front (clear of the top rib's dowels; their heads flush, the front one in front of the strip's back edge) */
    sideL.holes.push(...[Math.round(Dm/2),Dm-LEDGE_IN].flatMap(z=>fit('confirmat',[p.Lw-T/2,Hb,z],{n:['y',-1],m:['z',1],f:['x',1]},bottom)));
    /* the partition, in front of the rails, PART_IN from its front and back: into the bottom on a dowel and a cam fitting (the cams from
       the right, the smaller section; the dowels 32 toward the middle, as the sides'; where the two dowels would then come nearer than 3 mm
       (Ø8: the carcass shallower than 291, D 309 with 16 fronts) — toward the edges); the top's confirmats into it from above; each rail's
       through it into its back end, in the rail's middle */
    const ins=[[T+PART_IN,1],[Dm-PART_IN,-1]],f=['x',1],
      tw=Dm-T-2*PART_IN-2*FITTINGS.dowelCam.of[1][1]>=FITTINGS.dowel.holes[0].d+FOOT_WALL?1:-1;   // toward the middle (1) or the edges
    const part=add('Перегородка антресоли','carcass',rx-T/2,rx+T/2,Hb+T,p.H-T,T,Dm,{holes:[
      ...ins.flatMap(([z,m])=>fit('dowelCam',[rx,Hb+T,z],{n:['y',1],m:['z',m*tw],f},bottom)),
      ...ins.flatMap(([z])=>fit('confirmat',[rx,p.H-T,z],{n:['y',-1],m:['z',1],f},top)),
      ...rails.flatMap(q=>fit('confirmat',[rx,(q.y0+q.y1)/2,T],{n:['z',1],m:['y',1],f},q))]});
    shelf('левая секция',[l,[rx-T/2,-1,part]]);shelf('правая секция',[[rx+T/2,1,part,MZ_PART,'dowel'],[...r,MZ_PART]]);hangs=[l[2],part,r[2]];mb=bottom;
  }else{
    unit('mezz','Антресоль большая');const cb=topBox('центральный корпус',p.Lw,rx),c=cb.ends;shelf('центральный корпус',c);mb=cb.bottom;
    unit('mezzR','Антресоль малая');const r=topBox('правый корпус',rx,xb).ends;shelf('правый корпус',r);hangs=[c[0][2],c[1][2],r[1][2]];
    /* the two boxes drawn together through their sides at rx: two connector bolts over the shelf, in the middle of its compartment (whole
       mm), MZ_IN from the sides' back and front — their heads inside the boxes, clear of the top rail and of the hinges' places at the front */
    const yc=Math.round((ym+p.H)/2);   // between the shelf's top (ym+T) and the top's underside (p.H-T)
    c[1][2].holes.push(...[MZ_IN,Dm-MZ_IN].flatMap(z=>fit('connector',[rx,yc,z],{n:['x',-1],m:['y',1],f:['z',1]},r[0][2])));
  }
  /* the reveals' cladding (the left one is the left column's side) goes up with what it lines: the right board with the right column — into
     its side by the bearing wall by its end: a dowel and a cam fitting REV_IN from its bottom and top (the cams from the opening's wall,
     the dowels 32 toward the middle), and one in the middle (the pair centred on it, the dowel up); a dowel evenly between each — the top one with the mezzanine (its bigger box, or the one): into its
     bottom's back edge by its end, a dowel and a cam fitting REV_IN from its ends (the cams from its top face, against the lintel: from
     below nothing shows; the dowels 32 toward the middle), a dowel in the middle — moved along to the nearest place clear of the lower
     rail's fittings in the bottom (a short box has one, in its middle) */
  const z0=-p.Rv;
  // its band (bandSet): every edge, the top one under the top cladding and the back one, which by the rule (bandEdges) the side would leave bare, too
  unit('right');add('Обрамление откоса правое','carcass',rx,rx+T,0,Hb,z0,0,
    {bandSet:['y0','y1','z0','z1'],holes:spread(FL+REV_IN,Hb-REV_IN,5).flatMap((y,i)=>fit(i%2?'dowel':'dowelCam',[rx+T/2,i===2?y-16:y,0],
      {n:['z',-1],m:['y',i%4?1:i?-1:1],f:['x',1]},sideB))});
  const ox=spread(p.Lw-T+REV_IN,rx+T-REV_IN,3),on={n:['z',-1],f:['y',1]},at=x=>[x,Hb+T/2,0];
  ox[1]=nearMm(ox[1],x=>fittingMates('dowel',at(x),{...on,m:['x',1],thick:T}).every(a=>mb.holes.every(b=>!holesMeet(a,b,FOOT_WALL))),ox[2]-ox[1]);
  unit('mezz');add('Обрамление откоса верхнее','carcass',p.Lw-T,rx+T,Hb,Hb+T,z0,0,
    {holes:ox.flatMap((x,i)=>fit(i%2?'dowel':'dowelCam',at(x),{...on,m:['x',i?-1:1]},mb))});
  const mid=(p.Lw+rx)/2;
  /* a door on two hinges: their cups in its inner face by its hinge-side edge, their plates on the board sd it hangs on, PLATE_IN behind
     it, off the shelf (furniture/fittings.js: hingeHang, hingeCups) */
  const door=(nm,x0,x1,hinge,sd)=>{const [x,s]=hinge==='L'?[x0,1]:[x1,-1],y0=Hb+G,z=Dm+DOOR_OUT;
    const ys=hingeHang(parts,fits,sd,s>0?[sd.x1,'x0']:[sd.x0,'x1'],['x',-s],['z',z],['z',-1],y0,p.H);
    add(nm,'front',x0,x1,y0,p.H,z,z+TF,{hinge,holes:hingeCups([x,z+TF/2],y0,p.H,{n:['x',s],f:['z',-1],h:TF/2,ys,fits})});};
  unit('mezz');
  const fp=add('Фальш-панель антресоли','front',xa,p.Lw,Hb+G,p.H,Dm+DOOR_OUT,Dm+DOOR_OUT+TF);   // flush with the doors
  door('Фасад антресоли',p.Lw+G,mid-G/2,'L',hangs[0]);
  door('Фасад антресоли',mid+G/2,rx-G,'R',hangs[1]);
  /* the false panel on its strip, as the bathroom's cladding: on the left box's left side, the side's height (on the left column's side,
     or on the bottom in one box) (furniture/fittings.js: stripHang; its bolts' heads inside the box off its bottom, shelf, top and the left door's hinges) */
  /* the panel on three plain dowels (no cam fitting in the middle); the strip up to the carcass's front edge, as without DOOR_OUT:
     the dowels across the DOOR_OUT gap to the panel. No cam in it: FP_STRIP deep is enough; the bolts FP_BOLT from its ends (clear of
     the hinges and the dowels), in the middle of its depth; its back edge (to the wall) bare */
  const sl=hangs[0];
  stripHang(parts,fit,add('Планка фальш-панели антресоли','carcass',p.Lw-T,p.Lw,sl.y0,sl.y1,Dm-FP_STRIP,Dm,{bandOff:['z0']}),sl,fp,Dm,'dowel',DOOR_OUT,{bz:FP_STRIP/2,bin:FP_BOLT});
  if(!p.mezzOne)unit('mezzR');
  door('Фасад антресоли правый',rx,xb,'R',hangs[2]);
  // every board that reaches the floor is lifted onto the feet
  parts.forEach(q=>{if(q.y0<FL)q.y0=FL;});
  /* feet: in the middle of the boards' ends, FOOT_IN in — under the left column's side by the opening (along z), from the bearing wall's
     face (the side goes on into the opening, lining its reveal: no foot there) and from its front end; under the right column's two sides
     (along x: by the bearing wall and the front one), from their ends (by the opening and by the right wall). The pucks Ø15 — under a
     carcass side (16) whole, clear of the walls and the front's face. Each nailed into the end of the board standing on it; where its nail
     would come nearer than FOOT_WALL to a hole there, it goes in along the board FOOT_STEP at a time ([x, z, the way in, the puck's turn]) */
  const FOOT_IN=24,cnr=(z)=>[[rx+FOOT_IN,z,1,0,0],[xb-FOOT_IN,z,-1,0,0]];
  const feet=placeFeet(parts,fits,FL,[[p.Lw-T/2,FOOT_IN,0,1,0],[p.Lw-T/2,Dc-FOOT_IN,0,-1,0],...cnr(T/2),...cnr(Dc+TF/2)],'glide');   // (furniture/fittings.js)
  // (order, stages: how it is put together — assembly.of)
  return {parts,fits:fitOwners(parts,fits),units,Dc,Hb,FL,feet,order:ORDER(p),stages:STAGES(p)};
}

const O=()=>ROOMS.find(r=>r.id==='hall').origin;   // the hall's (0,0) on the plan, mm
/* sizes that belong to the walls come from the plan: the false panel and the column reach the opening's sides, the mezzanine
   starts at its top; the reveal cladding makes each one board bigger, the board lines the opening Gr off its reveal (that much
   bigger again). The cabinet is Gc under the ceiling, the mezzanine what is left over the opening's cladding */
function fromModel(){
  TF=P.TF||16;P.Pl=Math.max(PL_MIN,Math.min(P.Pl,PL_MAX));P.N=Math.max(N_MIN,Math.min(P.N,N_MAX));P.Nd=Math.max(0,Math.min(P.Nd||0,P.N+1));
  clampGaps(P,{Gc:GC_MAX});P.Gr=Math.max(0,Math.min(P.Gr,GAP_MAX));
  P.W=A.hallW;P.L=hLen;P.Rv=A.eRv;P.H=A.H-P.Gc;
  P.Lw=A.eD0+P.Gr+T;P.Rw=A.hallW-A.eD1+P.Gr+T;P.Ht=P.H-(A.eDH-P.Gr-T);
  return current=computeParts(P);
}

/* ---------- finishes and materials ---------- */
// finish per part group: wood decor or plain colour (no worktop here); at first — the basic natural wood decor
const FIN={carcass:basicFinOf('H1385 ST40'),front:basicFinOf('H1385 ST40')};
const mats=makeMats({band:BAND});   // its LDSP boards edge-banded (furniture/parts.js: bandGeo)
applyMaterials(mats,FIN,P.Ec);

/* ---------- the tool box on the floor in the far right corner, by the way into the kitchen (next to the kitchen's racks
   behind the wall): STANLEY FatMax, 662 × 293 × 295 ----------
   Its long side along the right wall, its end toward the wall right of the way in, CS.gap from both; the latches face the hall.
   A black base, the grey body over it (CS.in in from its faces), the black lid (its top CS.chamf in), the handle folded on the
   lid along it (its top the box's height); on the front two metal latches on black pads, CS.latch in from the ends, and
   the yellow badge in the middle of the lid. Hall axes (mm), a group with its «i» */
const CS={W:662,D:293,H:295,base:40,lid:200,top:280,in:4,chamf:8,gap:10,grip:170,gripW:36,pivot:24,latch:80,pad:70,plate:46};
const caseMat=new THREE.MeshStandardMaterial({color:new THREE.Color('#a9a79e').convertSRGBToLinear(),roughness:.45,metalness:.45});   // the grey body
const caseBlackMat=new THREE.MeshStandardMaterial({color:0x18191a,roughness:.6});   // the base, the lid, the handle, the latches' pads
const latchMat=new THREE.MeshStandardMaterial({color:new THREE.Color('#bfcbd2').convertSRGBToLinear(),roughness:.3,metalness:.85});   // zinc-plated
const badgeMat=new THREE.MeshStandardMaterial({color:new THREE.Color('#f2c218').convertSRGBToLinear(),roughness:.5});
const INFO={
  toolCase:{title:'Ящик для инструмента STANLEY FatMax',lines:[`${CS.W} × ${CS.D} мм, высота ${CS.H} мм; 57 л.`,'Пластик, замки металлические.','На полу в углу у прохода на кухню.']}
};
// where it stands: [x0, x1, z0, z1]
const caseAt=()=>{const x1=P.W-CS.gap,z1=P.L-CS.gap;return [x1-CS.D,x1,z1-CS.W,z1];};
function buildCase(g){
  const {H,base,lid,top,in:i,chamf:c,grip,gripW,pivot,latch,pad,plate}=CS,[x0,x1,z0,z1]=caseAt(),mm=v=>v*MM,xc=(x0+x1)/2,zc=(z0+z1)/2;
  const q=new THREE.Group();q.userData.toolCase=true;q.userData.info=INFO.toolCase;g.add(q);
  const bx=boxIn(q),b=(xa,xb,ya,yb,za,zb,mat,k)=>{const m=bx(mm(xa),mm(xb),mm(ya),mm(yb),mm(za),mm(zb),mat||caseBlackMat);if(k)m.userData[k]=true;};
  b(x0,x1,0,base,z0,z1,null,'base');
  b(x0+i,x1-i,base,lid,z0+i,z1-i,caseMat,'body');
  b(x0,x1,lid,top-c,z0,z1,null,'lid');b(x0+c,x1-c,top-c,top,z0+c,z1-c);
  // the handle folded on the lid: a pivot at each end, the grip between them
  [zc-grip/2,zc+grip/2-pivot].forEach(z=>b(xc-gripW/2,xc+gripW/2,top,H,z,z+pivot));
  b(xc-gripW/2,xc+gripW/2,top,H,zc-grip/2+pivot,zc+grip/2-pivot,null,'grip');
  // the latches across the joint: a black pad, the metal plate on it
  [z0+latch,z1-latch].forEach(z=>{b(x0-10,x0,lid-40,lid+55,z-pad/2,z+pad/2);b(x0-14,x0-10,lid-30,lid+45,z-plate/2,z+plate/2,latchMat,'latch');});
  b(x0-3,x0,lid+30,lid+58,zc-45,zc+45,badgeMat,'badge');
  return [];
}

/* ---------- dimension lines of the hall (hall axes; they belong to the cabinet and move with it) ----------
   The cabinet goes from wall to wall: what stands at its sides is inside the hall, 60 in from them (as the kitchen's and the bathroom's) */
function buildDims(dim,gaps){
  const V=(x,y,z)=>new THREE.Vector3(x*MM,y*MM,z*MM),X=new THREE.Vector3(1,0,0),Y=new THREE.Vector3(0,1,0),z=P.D+60,Hb=current.Hb;
  const ow=P.W-P.Lw-P.Rw,xr=P.W-60;
  dim(V(P.Gw,P.H+140,z),V(P.W-P.Gw,P.H+140,z),`${P.W-2*P.Gw}`,Y);   // the cabinet, Gw off each wall
  dim(V(xr,0,z),V(xr,P.H,z),`${P.H}`,X);
  dim(V(60,Hb,z),V(60,P.H,z),`${P.Ht}`,X);
  // across the opening at 260: the left column (the false panel), the opening, the right column
  dim(V(P.Gw,260,z),V(P.Lw,260,z),`${P.Lw-P.Gw}`,Y);
  dim(V(P.Lw,260,z),V(P.W-P.Rw,260,z),`проём ${ow}`,Y);
  dim(V(P.W-P.Rw,260,z),V(P.W-P.Gw,260,z),`${P.Rw-P.Gw}`,Y);
  dim(V((P.Lw+P.W-P.Rw)/2,0,z),V((P.Lw+P.W-P.Rw)/2,Hb,z),`${Hb}`,X);
  dim(V(xr,P.H+140,0),V(xr,P.H+140,P.D),`${P.D}`,Y);   // the mezzanine's, with its fronts
  // between the shelves of the right column; in the mezzanine, each shelf with the bottom and the top over it (two boxes,
  // or the sections of one)
  if(P.N)gaps(current.parts.filter(q=>/^(Дно|Полка|Крышка) правой колонны$/.test(q.name)));
  const mz=current.parts.filter(q=>/^(Дно|Полка|Крышка) антресоли — /.test(q.name)),sh=q=>q.name.startsWith('Полка');
  mz.filter(sh).forEach(s=>gaps(mz.filter(q=>q===s||!sh(q)&&q.x0<s.x1&&q.x1>s.x0)));
}

/* camera presets of the hall tab (roomKit: cfg.cam), hall axes */
const cam={
  size:()=>Math.max(P.H,P.W*1.6)*MM*2.15,
  views:b=>({persp:[-.6,1.32,b*.9],front:[0,1.52,b],side:[-1.35,1.56,b*.75],back:[Math.PI+.35,1.12,b*.8],low:[-.85,1.47,b*.42],
    shelves:[-.75,1.42,b*.65],fake:[.75,1.38,b*.8],mezz:[.35,1.38,b*.55]}),
  at:v=>v==='mezz'?[P.W/2*MM,(current.Hb+P.Ht/2)*MM,P.D*MM*.5]
    :v==='fake'?[P.Lw*MM,current.Hb*MM*.5,P.D*MM*.5]
    :v==='low'?[P.W*.45*MM,.3,P.D*MM*.5]   // bottom of the cabinet and its floor junction
    :v==='side'?[P.W/2*MM,P.H*MM*.32,P.D*MM*.4]   // low, so the floor junction is in view
    :v==='shelves'?[(P.W-P.Rw)*MM,current.Hb*MM*.5,P.D*MM*.5]
    :[P.W/2*MM,P.H/2*MM,P.D*MM*.4]
};

/* ---------- panel: what the cabinet has and its texts ---------- */
const panel=document.querySelector('[data-panel="hall"]'),hq=s=>panel.querySelector(s);
// the mezzanine in one box (stays through a reload)
hq('#h-tMezzOne').addEventListener('change',e=>{P.mezzOne=e.target.checked;k.build();k.keep();});
// what comes from the plan, the space between the shelves, the opening left between the columns
function panelText(){
  // the hall from the plan; the cabinet's height under the ceiling; the false panel and the column as they are, Gw off the walls
  [['W',P.W],['Hc',A.H],['Rv',P.Rv],['H',P.H],['Ht',P.Ht],['Lw',P.Lw-P.Gw],['Rw',P.Rw-P.Gw]].forEach(([n,v])=>{hq('#h-'+n).textContent=v+' мм';});
  // one line each: the hall as the plan has it (its width and ceiling, the entrance opening, the wall left and right of it);
  // the cabinet's overall size, its finish, the sheet area by material (as in the cut list)
  hq('#h-room').textContent=`${A.hallW} × ${A.H} мм · проём ${A.eD1-A.eD0} × ${A.eDH} мм · слева ${A.eD0} мм · справа ${A.hallW-A.eD1} мм`;
  const nFit=Object.values(fittingCount(current.fits)).reduce((a,b)=>a+b,0);
  hq('#h-cabSize').textContent=`${P.W-2*P.Gw} × ${P.H} × ${P.D} мм`;
  hq('#h-cab').textContent=`${k.finDesc()} · ${plural(current.parts.length,'деталь','детали','деталей')} · ${nFit} ед. фурнитуры · `
    +((ar=>ar.length>1?ar:ar.map(([m,v])=>[m.replace(/ · .*/,''),v]))(Object.entries(k.areas())))   // one sheet: its decor is said already
      .map(([m,v])=>`${m}: ${v.toFixed(2)} м²`).join('; ');
  // between the column's shelves as they stand (common.js: shelfGaps)
  hq('#h-shelfGap').textContent=`Между полками ${shelfGaps(current.parts.filter(q=>/^(Дно|Полка|Крышка) правой колонны$/.test(q.name)))} мм · секций ${P.N+1}`;
  // the opening as it is left between the claddings (its width, its height to the top one's underside)
  hq('#h-Ow').textContent=`${P.W-P.Lw-P.Rw} × ${P.H-P.Ht} мм`;
}

const k=roomKit('hall',{
  P,FIN,mats,px:'h',panel,origin:O,fromModel,cam,panelText,
  b3d:true,   // «Скачать»: «3D-модель (.b3d)» — its cabinets as an article of Bazis-Mebelshchik, «Деталировка (.csv)»
  fromPlan:['W','L','H','Lw','Rw','Ht','Rv'],   // (the height: the ceiling's less Gc)
  ids:['Gc','Gw','Gr','D','N','Nd','Pl'],
  onSyncIds:()=>hq('#h-Nd').setAttribute('max',String(P.N+1)),   // (its range: 0…N+1)
  keepFin:true,keepP:['mezzOne'],   // the finish and the mezzanine in one box stay through a reload
  slider:{sel:'#hFrameSd',key:'Sd',max:()=>hLen},   // how far from the bearing wall the side walls show, up to the kitchen wall
  dims:buildDims,
  // the tool box: in the hall's own view once the frame shows the right wall past it; its footprint on the plan
  extra:{name:'things',items:[buildCase]},
  frame:(on,{extra,show})=>{if(extra)extra.children.forEach(o=>{if(o.userData.toolCase===true)o.visible=!on||show>=caseAt()[3];});},
  foot:()=>[caseAt()],
  // in the hall's own view «Стены и двери» off takes away the walls, the entrance door and its swing
  walls:on=>{if(on&&VS.hall.walls===false){if(wallGroup)wallGroup.visible=false;doorGroup.visible=false;if(arcs)arcs.visible=false;}
    else if(on&&wallGroup)wallGroup.visible=true;},
  syncFlags:()=>{hq('#h-tMezzOne').checked=!!P.mezzOne;},
  // «Раскладка»: the columns, the mezzanine boxes (each with the reveal's cladding it carries), in the hall's middle
  /* (its carcasses: computeParts, unit; put together there: assembly — z0 off its front: room for the camera behind one at the wall, its
     back's fittings) */
  layout:{mid:()=>P.W/2,z0:400,ext:assembly.attach},
  view:{
    // the bearing wall from the outer face of the left wall to the outer face of the right one, the side walls up to Sd from it
    frame:Sd=>{const [ox,oz]=O();return [ox-A.wt,ox+A.hallW+A.bear,oz-A.bear,oz+Sd];},
    // the sun aims at the middle of the cabinet, shadows cover 6 × 6 m (laid out: all of the layout — common.js: laySun)
    sun:()=>{const [ox,oz]=O();return {x:(ox+A.hallW/2)*MM,y:P.H/2*MM,z:oz*MM,half:3};},
    defaults:{Wm:'auto',Wh:100,Sd:650,sizes:true,decor:true,fronts:'closed',dims:true,walls:true,xray:false}
  }
});
})();
