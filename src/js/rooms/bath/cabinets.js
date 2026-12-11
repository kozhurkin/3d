/* ---------- parts (mm) ---------- */
/* the fittings (furniture/fittings.js: FITTINGS), mm. Every carcass's boards hide their outer faces (the walls, the riser box, the cladding, the
   neighbouring carcass), so the bottom, the top and the shelves go into its sides on confirmats: two in each end, EDGE_IN in from the
   board's front and back edges (one in the middle of an end shorter than EDGE_TWO; over the installation — the niche's and the
   upper cabinet's bottom and top — only the front one); the bottom and the top into an LDSP back as a long edge
   (below; the section is narrow: one in the middle).
   An LDSP back into the sides by its ends: as a board's end (EDGE_IN from its bottom and top) when they are its short sides, as a long edge
   (below) when they are its long ones (the section's backs, 1110 and 1400 high: three and four).
   The ribs: a confirmat in the middle of each end into the sides; the bottom and the top into them on confirmats along their long edge
   (below). The cladding into the section's side by its end (its face shows: no confirmat through it): dowels with cam fittings and a
   dowel between (furniture/fittings.js: endPairs), the cams from behind it. A plinth: into the sides on a confirmat in the middle of each end (an
   end shorter than EDGE_TWO); the tall cabinet's with a dowel and a cam fitting from its top into the bottom in the middle, the cam
   behind it (unseen; a confirmat there would show its head inside the carcass; the plinth no lower than PL_MIN for it).
   A board's long edge into a board (a bottom's and a top's into a back or into the ribs): LONG_IN from the ends, evenly
   no nearer than LONG_STEP apart (a third from 2·LONG_IN+2·LONG_STEP on), one in the middle of a joint shorter than BACK_TWO — clear of
   the end's confirmats in the corners */
const EDGE_IN=50,EDGE_TWO=140,BACK_TWO=300,LONG_IN=100,LONG_STEP=400;
// a carcass on another: the connector bolts in the corners of the joint, their middles this far from the boards there (the head Ø10: 5 mm off)
const STACK_IN=10;
// layouts 2 and 3: the section by the riser box no narrower than SEC_MIN (clamp takes it off the tall cabinet's width)
const SEC_MIN=150;
// the upper cabinet's gap over the installation (the niche there) no higher than this (its slider stops there)
const NICHE_MAX=400;
/* the order each carcass is put together in (assembly: order.js, scenario; its first board — a side — on its edge, the others come to it,
   the confirmats in after: all of them across, none through a board on the floor); has(u): is there that carcass (computeParts: units).
   It lies on its back (down: the tall cabinet's '-z', the upper cabinet's '-x' — their ribs at the wall, the boards from above) or, with a
   back panel (the section, the niche: the bottom and the top on confirmats through it), on its front ('+z', '+x' — the boards from behind,
   the back panel last). The bottom, the top (the open section's lower carcass has none), the ribs — a caravan (before the shelves:
   they stand in front of them), the shelves a caravan too;
   a plinth from below (onto its dowel and cam's stud — the section's: its dowel — in the bottom); the other side onto all their ends, its
   feet with it, lying. The tall cabinet's lower carcass is stood up through its first side (roll: rolled over onto it — its plinth's cam,
   turned from below while it lies, on its side then, from the right). The upper cabinet takes the studs of the cams joining it to the
   niche (from below standing) lying on its back, before it stands up (assembly: timeline.js, lieP). The section's carcass then stood up
   (the riser cladding goes on its left side from the left: lying, it would come from under the floor) — its cladding onto its dowels and
   cams' studs */
const ORDER=(p,has)=>{
  // (its boards toward the floor: go as down)
  const box=(nm,{down,back,ribs,plinth,side='-x',clad,lid=true,roll}={})=>{const g=s=>({p:s,go:down});
    return [{p:'Бок '+nm,down},g('Дно '+nm),...lid?[g('Крышка '+nm)]:[],...ribs?[{...g('Ребро жёсткости '+nm+'*'),caravan:true}]:[],
      {...g('Полка '+nm+'*'),caravan:true},...plinth?[plinth]:[],...back?[g('Задняя стенка '+nm)]:[],{p:'Бок '+nm,go:side},
      ...clad?[{stand:true},`Облицовка короба, ${clad} (фасад, глухой)`]:[],...roll?[{stand:true,onto:'Бок '+nm}]:[]];};
  const o={tallB:box('нижнего корпуса пенала',{down:'-z',ribs:true,plinth:'Цоколь пенала',roll:true}),
    tallU:box('верхнего корпуса пенала',{down:'-z',ribs:true})};
  if(has('secB'))Object.assign(o,{secB:box('нижнего корпуса секции у короба',{down:'+z',back:true,plinth:'Цоколь секции у короба',clad:'нижняя',lid:p.LayT===3}),
    secU:box('верхнего корпуса секции у короба',{down:'+z',back:true,clad:'верхняя'})});
  if(has('niche'))o.niche=box('ниши над инсталляцией',{down:'+x',back:true,side:'-z'});
  if(has('upper'))o.upper=box('верхнего шкафа',{down:'-x',ribs:true,side:'-z'});
  return o;
};
/* the whole cabinet's (assembly: order.js, scenario): the tall cabinet's lower carcass, put up on its feet in the corner, the upper one onto
   it from the front (up to the ceiling: not from above; the connector bolts as it goes in); the section's carcasses by them, with their
   cladding (bolted to the tall cabinet's sides); else the riser cladding on its place — each strip onto the tall cabinet's side, the
   cladding onto its strip's dowels; their fronts' plinth and doors on their place (before the upper cabinet: a deep one is in
   the way of the section's door). The niche and the upper cabinet: put up as one (the upper one on the niche's dowels and cams' studs; up to the
   ceiling — not let down onto them), from the room (−x); its doors last */
const STAGES=(p,has)=>{
  const bu=(u,a,b)=>[{name:a,build:u},{name:b,install:u}],up=[has('niche')&&'niche',has('upper')&&'upper'].filter(Boolean);
  const names={niche:'Ниша над инсталляцией',upper:'Шкаф над инсталляцией'};
  const door='Фасад пенала',shut=has('secU')&&p.LayT===3;
  return [...bu('tallB','Нижний корпус пенала','Установка нижнего корпуса пенала'),...bu('tallU','Верхний корпус пенала','Установка верхнего корпуса пенала'),
    ...has('secB')?[...bu('secB','Нижний корпус секции у короба','Установка нижнего корпуса секции'),
      ...bu('secU','Верхний корпус секции у короба','Установка верхнего корпуса секции')]
    :[{name:'Облицовка короба',steps:['Планка облицовки короба, нижняя','Облицовка короба, нижняя (фасад, глухой)',
      'Планка облицовки короба, верхняя','Облицовка короба, верхняя (фасад, глухой)']}],
    {name:shut?'Фасады пенала и секции':'Фасады пенала',steps:['Цоколь пенала и короба (заподлицо с фасадами)',door,door,door,door,...shut?['Фасад секции у короба']:[]]},
    ...up.map(u=>({name:names[u],build:u})),
    ...up.length?[{name:up.length>1?'Установка ниши и шкафа над инсталляцией':'Установка шкафа над инсталляцией',install:up.length>1?up:up[0],go:'-x'}]:[],
    ...has('upper')?[{name:'Фасады шкафа над инсталляцией',steps:[1,2].map(()=>({p:'Фасад верхнего шкафа',go:'-x'}))}]:[]];
};
function computeParts(p){
  // axes: x along the back wall (left wall at x=0), y up, z from the back wall into the room
  const [parts,put,unit,fits,units]=partList(),W=p.W,H=p.H,RB=60,FL=FEET;   // FL: the floor-standing carcasses sit on the feet; RB: the ribs' height
  // each board belongs to what is made and put up as one piece (unit: its u, «Раскладка»), the one set last; each has its holes
  const add=(...a)=>{const o=put(...a);o.holes=o.holes||[];return o;};
  // a fitting of a board's end (its holes in it come back, its mates go into «into»); where along an end the fittings stand (whole mm)
  const fit=fitter(T,()=>TF,fits),mid=(a,b)=>Math.round((a+b)/2);
  const edges=(a,b)=>b-a>=EDGE_TWO?[a+EDGE_IN,b-EDGE_IN]:[mid(a,b)];
  const along=(a,b)=>b-a<BACK_TWO?[mid(a,b)]:spreadMm(a+LONG_IN,b-LONG_IN,Math.max(2,Math.floor((b-a-2*LONG_IN)/LONG_STEP)+1));   // along a long edge
  const backs=(a,b,w)=>b-a>w?along(a,b):edges(a,b);   // along a back's end from a to b (w: the back's width)
  /* confirmats in the ends of a board q lying flat between two boards: ends [[where along n, the way into q, the board it goes into]],
     at the points ps along m; the fitting's point in the middle of q's thickness */
  const confs=(q,ends,n,m,ps)=>q.holes.push(...ends.flatMap(([at,s,into])=>ps.flatMap(v=>{const c={y:q.y0+T/2};c[n]=at;c[m]=v;
    return fit('confirmat',[c.x,c.y,c.z],{n:[n,s],m:[m,1],f:['y',1]},into);})));
  // front plane of the back run (tall cabinet + riser cladding); overlay fronts stand DOOR_OUT proud of the carcasses (zd, within zf)
  const zf=Math.max(p.Dt,p.Rz+TF), zc=zf-TF, zd=zc-DOOR_OUT;
  // the hinges of a door in the run's front (its inner face at zc): by its edge at x, s the way into it, at the heights ys (furniture/fittings.js: hingeCups)
  const cups=([x,s],y0,y1,ys)=>hingeCups([x,zc+TF/2],y0,y1,{n:['x',s],f:['z',-1],h:TF/2,ys,fits});
  const hang=(...a)=>hingeHang(parts,fits,...a);   // a door's hinges on a side: their heights, the plates (furniture/fittings.js)
  // (the cabinets Gw off the side walls: the tall cabinet off the right one, the niche and the upper cabinet off the wall at the niche end;
  // the cladding starts behind the installation box, off the left wall; against the back wall and the left wall behind the upper cabinet they are fixed)
  const xb=W-p.Gw, xa=xb-Math.min(p.Wc,xb-p.Rx);     // carcass at the right; cladding over the riser box and the filler on the left
  const pl=p.Pl, sp=p.Hi;   // the plinth (PL_MIN…PL_MAX: fromModel); door split follows the installation height
  /* each cabinet has its own layout. The tall cabinet's (LayT) 2 and 3: a section between the riser box and it, the cladding only over the box;
     1: no section, the cladding over the box and the filler up to the tall cabinet's door, over a strip on the tall cabinet's left side
     (the tall cabinet no nearer the box than the strip — clamp).
     The cladding ends at xc. It starts the same in every layout: Cw left of the riser box's face, behind the installation box, the
     upper cabinet and the niche under it — or further out than the shallowest of them, they hide the rest */
  const xs=p.Rx, os=p.LayT>=2&&xa-xs>=SEC_MIN, xc=os?xs:xa-G/2;
  const xc0=Math.max(p.Gw,Math.min(xs-p.Cw,p.Di,p.Du,p.LayU===2?p.Du:p.Dm));
  /* one carcass (no LDSP sheet is floor to ceiling high, so each run is two, one on the other, split at the installation's top):
     its sides from y0 to y1, the bottom at yd (over the plinth) and the top between them, n shelves evenly between those;
     behind — two ribs or an LDSP back (back); the shelves SHELF_DOOR short of its front edge (an overlay door stands DOOR_OUT before it) or flush with it (flush);
     lid false: no top, the carcass above closes it (no two boards at the joint where it shows); zl: its left side that deep (the rest zd);
     band: its sides' and back's ends banded besides the rule's ('y0', 'y1': at the joint of two carcasses, under or over the other's too — bandAdd).
     Its fittings as above; → its sides, its bottom, its top */
  const body=(nm,x0,x1,y0,yd,y1,zd,n,{back=false,flush=false,lid=true,zl=zd,band=[]}={})=>{
    const zb=back?T:0,yt=lid?y1-T:y1,so={bandAdd:band};   // yt: the underside of what closes it from above
    const sides=[add('Бок '+nm,'carcass',x0,x0+T,y0,y1,0,zl,so),add('Бок '+nm,'carcass',x1-T,x1,y0,y1,0,zd,so)];
    const ends=[[x0+T,1,sides[0]],[x1-T,-1,sides[1]]],bx=along(x0+T,x1-T);
    const bottom=add('Дно '+nm,'carcass',x0+T,x1-T,yd,yd+T,zb,zd);confs(bottom,ends,'x','z',edges(zb,zd));
    const top=lid&&add('Крышка '+nm,'carcass',x0+T,x1-T,y1-T,y1,zb,zd);if(top)confs(top,ends,'x','z',edges(zb,zd));
    const ribs=[];   // (the shelves keep in front of them)
    if(back){
      // the back between the sides, the bottom and the top in front of it: it into the sides by its ends, they into it by their back ends
      const bk=add('Задняя стенка '+nm,'carcass',x0+T,x1-T,yd,y1,0,T,so);   // (at the joint banded too, as the sides)
      bk.holes.push(...ends.flatMap(([x,s,into])=>backs(yd,y1,x1-x0-2*T).flatMap(y=>fit('confirmat',[x,y,T/2],{n:['x',s],m:['y',1],f:['z',1]},into))));
      [bottom,top].filter(Boolean).forEach(q=>q.holes.push(...bx.flatMap(x=>fit('confirmat',[x,q.y0+T/2,T],{n:['z',1],m:['x',1],f:['y',1]},bk))));
    }else [[bottom,yd+T,1],[top,y1-T,-1]].forEach(([on,y,s])=>{
      // each rib on the bottom or under the top: into the sides by its ends; that board into it on confirmats along its long edge (the heads
      // unseen: under the lower bottom the plinth's void, at the split the carcass over or under it, over the upper top the ceiling)
      const y0=s>0?y:y-RB,r=add('Ребро жёсткости '+nm,'carcass',x0+T,x1-T,y0,y0+RB,0,T);ribs.push(r);
      r.holes.push(...ends.flatMap(([x,s2,into])=>fit('confirmat',[x,y0+RB/2,T/2],{n:['x',s2],m:['y',1],f:['z',1]},into)));
      r.holes.push(...along(x0+T,x1-T).flatMap(x=>fit('confirmat',[x,y,T/2],{n:['y',s],m:['x',1],f:['z',1]},on)));
    });
    /* the bottom, the shelves and what closes it from above with an even step, the shelves at whole mm (the gaps 1 mm apart at most);
       a shelf from the back panel, or from the wall (in front of a rib at its height: shelfBack) */
    const st=(yt-yd)/(n+1),zs=flush?zd:zd-SHELF_DOOR;
    for(let i=1;i<=n;i++){const y=yd+Math.round(i*st),z0=back?T:shelfBack(y,y+T,ribs,T);
      confs(add('Полка '+nm,'carcass',x0+T,x1-T,y,y+T,z0,zs),ends,'x','z',edges(z0,zs));}
    return {sides,bottom,top};
  };
  /* a plinth between two sides (ends as in body), from FL to y1, z0…z1 thick T: a confirmat in the middle of each end; on (the bottom over
     it): a dowel and a cam fitting from its top into it, centred, the cam from its back */
  const plinthFix=(q,ends,on)=>{const zm=(q.z0+q.z1)/2;
    q.holes.push(...ends.flatMap(([x,s,into])=>fit('confirmat',[x,mid(q.y0,q.y1),zm],{n:['x',s],m:['y',1],f:['z',1]},into)));
    if(on)q.holes.push(...fit('dowelCam',[mid(q.x0,q.x1)-16,q.y1,zm],{n:['y',-1],m:['x',1],f:['z',-1]},on));};
  // tall cabinet against the back wall: the lower carcass on the plinth up to the installation's top, the upper one up to the ceiling
  // (their sides banded at the joint too: the lower one's on top, the upper one's underneath)
  unit('tallB','Пенал, нижний корпус');const tb=body('нижнего корпуса пенала',xa,xb,FL,FL+pl,sp,zd,p.Nb,{band:['y1']});
  // the fronts' plinth: under the tall cabinet's doors, G/2 in from its sides' outer faces as they are; banded all round
  const plinth=(x0,x1)=>add('Цоколь пенала и короба (заподлицо с фасадами)','front',x0,x1,FL,FL+pl,zc,zf,{bandSet:['x0','x1','y0','y1']});
  const fp=plinth(xa+G/2,xb-G/2);   // the cladding goes down to the floor, no plinth under it
  // the tall cabinet's own plinth: across the front between its sides, under its bottom, PLINTH_SET in from their front edges (furniture/fittings.js)
  plinthFix(add('Цоколь пенала','carcass',xa+T,xb-T,FL,FL+pl,zd-T-PLINTH_SET,zd-PLINTH_SET),[[xa+T,1,tb.sides[0]],[xb-T,-1,tb.sides[1]]],tb.bottom);
  // the fronts' plinth on the sides' front ends: two dowels in each across the DOOR_OUT gap, 32 apart, centred on its height (whole mm), blind in it — unseen
  const yp=FL+Math.round(pl/2)-16;
  tb.sides.forEach(sd=>sd.holes.push(...[yp,yp+32].flatMap(y=>fit('dowel',[sd.x0+T/2,y,zd],{n:['z',-1],m:['y',1],f:['x',1],gap:DOOR_OUT},fp))));
  /* a carcass on another (at the installation's top): the upper one goes in from the front over the lower one (up to the ceiling: it
     can't be let down onto anything standing out of the joint), then the lower one's top and its bottom are drawn together on connector
     bolts through both, from inside: one in each corner, STACK_IN off the sides, off the ribs or the back (T from the wall) and off the
     front edge both have (the shelf over it stays clear; the ends' confirmats are 50 in).
     No top under it (the open section): nothing to draw — it holds on the tall cabinet */
  const stack=(lo,up)=>{const t=lo.top,b=up.bottom,r=STACK_IN;if(!t)return;
    b.holes.push(...[b.x0+r,b.x1-r].flatMap(x=>[T+r,Math.min(t.z1,b.z1)-r].flatMap(z=>fit('connector',[x,sp,z],{n:['y',1],m:['x',1],f:['z',1]},t))));};
  unit('tallU','Пенал, верхний корпус');const tu=body('верхнего корпуса пенала',xa,xb,sp,sp,H,zd,p.Nh,{band:['y0']}),tall=[tb,tu];stack(tb,tu);
  // the section at the riser box: two carcasses as the tall cabinet's, each with its LDSP back; its plinth between its sides, in its colour.
  // Layout 2: both open, as deep as the run (flush with the cladding and the doors); the lower one has no top, the upper one's bottom closes it.
  // Layout 3: the upper one behind a door as the tall cabinet's (hinged at the riser box, opening away from the tall cabinet),
  // so the lower one has its own top (the upper one's bottom is behind the door); its left side as deep as the run (the upper cladding goes
  // into it as the lower one into the lower carcass's), the door inset by it (its hinges' plates on that side, PLATE_IN behind the door)
  const sec=[];   // the section's carcasses (their sides take the cladding)
  if(os){
    const shut=p.LayT===3;
    unit('secB','Секция у короба, нижний корпус');
    sec.push(body('нижнего корпуса секции у короба',xs,xa,FL,FL+pl,sp,zf,p.Nsb,{back:true,flush:true,lid:shut,band:['y1']}));
    // (its plinth 16 thick, PLINTH_SET in from the sides' front edges, up to the bottom: on its confirmats into the sides and a dowel up into the bottom, in the middle)
    const spl=add('Цоколь секции у короба','carcass',xs+T,xa-T,FL,FL+pl,zf-T-PLINTH_SET,zf-PLINTH_SET);plinthFix(spl,[[xs+T,1,sec[0].sides[0]],[xa-T,-1,sec[0].sides[1]]]);
    spl.holes.push(...fit('dowel',[mid(xs,xa),FL+pl,(spl.z0+spl.z1)/2],{n:['y',-1],m:['x',1],f:['z',1]},sec[0].bottom));
    unit('secU','Секция у короба, верхний корпус');
    sec.push(body('верхнего корпуса секции у короба',xs,xa,sp,sp,H,shut?zd:zf,p.Nsh,{back:true,flush:!shut,zl:zf,band:['y0']}));stack(...sec);
    if(shut){const sd=sec[1].sides[0],ys=hang(sd,[sd.x1,'x0'],['x',-1],['z',zc],['z',-1],sp+G,H);
      add('Фасад секции у короба','front',xs+T+G/2,xa-G/2,sp+G,H,zc,zf,{hinge:'L',holes:cups([xs+T+G/2,1],sp+G,H,ys)});}
  }
  // fronts: riser cladding (fixed, two panels, the lower one down to the floor) + 4 doors, split at the same height
  const xm=Math.round((xa+xb)/2);   // (the doors' joint at whole mm)
  // the tall cabinet's doors, two a level (y0…y1), hinged at its sides (the left one's at the left side): the hinges' heights, the plates on the sides
  const lv=[[FL+pl+G,sp],[sp+G,H]];
  const tHinges=lv.map(([y0,y1],i)=>tall[i].sides.map((sd,j)=>hang(sd,j?[sd.x0,'x1']:[sd.x1,'x0'],['x',j?1:-1],['z',zc],['z',-1],y0,y1)));
  /* the section's carcasses on the tall cabinet's (layouts 2 and 3; layout 2's lower one has no top: it holds on this alone): two connector
     bolts each, through its right side and the tall cabinet's left one, STRIP_IN from the carcass's bottom and top, in the middle of the
     depth both sides have (clear of the ends' confirmats, 50 in, and of the hinges' places at the front) */
  if(os)sec.forEach((c,i)=>{const sd=c.sides[1],ts=tall[i].sides[0],z=mid(0,Math.min(sd.z1,ts.z1)),near=boltNear(parts,[[sd.x0,'x1'],[ts.x1,'x0']],z,sd.y0,sd.y1);
    sd.holes.push(...[sd.y0+STRIP_IN,sd.y1-STRIP_IN].map(near).flatMap(y=>fit('connector',[xa,y,z],{n:['x',-1],m:['y',1],f:['z',1]},ts)));});
  /* the cladding, two pieces: with the section's carcass of its level, when there is the section — its end into the section's left side
     (as deep as the run), the cams from behind it, a dowel between them; in layout 1 on its strip, behind it on the tall cabinet's side
     of its level (two, as the carcasses; no feet of their own): the strip's front end at zd into it on three plain dowels across the DOOR_OUT gap
     (furniture/fittings.js: stripHang) */
  [['нижняя','tallB','secB'],['верхняя','tallU','secU']].forEach(([nm,un,su],i)=>{const [y0,y1]=lv[i];
    if(os)unit(su);else unit('clad','Облицовка короба');const cl=add('Облицовка короба, '+nm+' (фасад, глухой)','front',xc0,xc,y0<sp?FL:y0,y1,zc,zf);
    const sd=os&&sec[i].sides[0],ts=tall[i].sides[0];
    if(sd){const [a,b]=[cl.y0,cl.y1],ps=endPairs(a,b),z=zc+TF/2,o=(m)=>({n:['x',-1],m:['y',m],f:['z',-1],h:TF/2});
      cl.holes.push(...ps.flatMap(([y,m])=>fit('dowelCam',[xc,y,z],o(m),sd)),...(ps.length>1?fit('dowel',[xc,mid(a,b),z],o(1),sd):[]));}
    if(!os)stripHang(parts,fit,add('Планка облицовки короба, '+nm,'carcass',xa-T,xa,ts.y0,ts.y1,zf-STRIP_D,zd),ts,cl,zd,'dowel',DOOR_OUT);
    unit(un);add('Фасад пенала','front',xa+G/2,xm-G/2,y0,y1,zc,zf,{hinge:'L',holes:cups([xa+G/2,1],y0,y1,tHinges[i][0])});
    add('Фасад пенала','front',xm+G/2,xb-G/2,y0,y1,zc,zf,{hinge:'R',holes:cups([xb-G/2,-1],y0,y1,tHinges[i][1])});
  });
  // upper cabinet above the installation, along the left wall
  // its layout (LayU) 1: over an open niche, its doors overlay; 2: no niche, it sits on the installation, its doors inset between its boards
  p.Lt=Math.max(200,p.L-zf);   // installation run fills the rest of the left wall
  const L2=p.LayU===2,yb=L2?p.Hi:p.Hi+p.Gap,dc=p.Du-TF,z0=zf,z1=zf+p.Lt-p.Gw;
  // its boards and the niche's lie across the left wall (ends at z): the bottom, the top and the shelves between the sides
  const zEnds=(s0,s1)=>[[z0+T,1,s0],[z1-T,-1,s1]];
  // (their bottoms and tops into the sides on one confirmat an end, EDGE_IN from the front edge: the back end held by the back or the rib)
  const front=(a,b)=>edges(a,b).slice(-1);
  // separate product: open niche box in the gap between the installation and the upper cabinet, with its own LDSP back
  unit('niche','Ниша над инсталляцией');
  let ns=null,nb=null;   // the niche's sides and its back: the upper cabinet stands on them
  if(!L2&&p.Gap>2*T+20){
    const dm=p.Dm||200;
    const s0=add('Бок ниши над инсталляцией','carcass',0,dm,p.Hi,yb,z0,z0+T),s1=add('Бок ниши над инсталляцией','carcass',0,dm,p.Hi,yb,z1-T,z1);
    const ends=zEnds(s0,s1);ns=[s0,s1];
    const bt=[add('Дно ниши над инсталляцией','carcass',T,dm,p.Hi,p.Hi+T,z0+T,z1-T),add('Крышка ниши над инсталляцией','carcass',T,dm,yb-T,yb,z0+T,z1-T)];
    bt.forEach(q=>confs(q,ends,'z','x',front(T,dm)));
    /* the back against the wall, between the sides, the bottom and the top in front of it (as a carcass's back; they into it along their
       long edge); its top end banded too (under the upper cabinet's bottom) */
    const bk=nb=add('Задняя стенка ниши над инсталляцией','carcass',0,T,p.Hi,yb,z0+T,z1-T,{bandAdd:['y1']});
    bk.holes.push(...ends.flatMap(([z,s,into])=>backs(p.Hi,yb,z1-z0-2*T).flatMap(y=>fit('confirmat',[T/2,y,z],{n:['z',s],m:['y',1],f:['x',1]},into))));
    bt.forEach(q=>q.holes.push(...along(z0+T,z1-T).flatMap(z=>fit('confirmat',[T,q.y0+T/2,z],{n:['x',1],m:['z',1],f:['y',1]},bk))));
  }
  unit('upper','Шкаф над инсталляцией');
  if(H-yb>2*T+60){
    const dk=L2?p.Du:dc-DOOR_OUT;   // inset doors: the boards go the whole depth; overlay: carcass DOOR_OUT behind the doors (within Du)
    // (its sides banded underneath too: on the niche's sides)
    const s0=add('Бок верхнего шкафа','carcass',0,dk,yb,H,z0,z0+T,{bandAdd:['y0']}),s1=add('Бок верхнего шкафа','carcass',0,dk,yb,H,z1-T,z1,{bandAdd:['y0']});
    const ends=zEnds(s0,s1);
    const bottom=add('Дно верхнего шкафа','carcass',0,dk,yb,yb+T,z0+T,z1-T),top=add('Крышка верхнего шкафа','carcass',0,dk,H-T,H,z0+T,z1-T);
    [bottom,top].forEach(q=>confs(q,ends,'z','x',front(0,dk)));
    /* the ribs against the wall, on the bottom and under the top (whole mm): into the sides as a carcass's, but the bottom and the top into
       them on confirmats along their long edge (the heads unseen: under the bottom the niche's top or the installation, over the top the ceiling) */
    const rb=Math.min(RB,Math.floor((H-yb-2*T)/3));
    const ribs=[[bottom,yb+T,1],[top,H-T,-1]].map(([on,y,s])=>{const y0=s>0?y:y-rb,ym=y0+Math.floor(rb/2);
      return add('Ребро жёсткости верхнего шкафа','carcass',0,T,y0,y0+rb,z0+T,z1-T,{holes:[
        ...ends.flatMap(([z,s2,into])=>fit('confirmat',[T/2,ym,z],{n:['z',s2],m:['y',1],f:['x',1]},into)),
        ...along(z0+T,z1-T).flatMap(z=>fit('confirmat',[T/2,y,z],{n:['y',s],m:['z',1],f:['x',1]},on))]});});
    // (as in the carcasses: an even step, whole mm, from the wall); the shelves SHELF_DOOR behind the carcass's front edge (overlay) or the doors' inner face (inset)
    const su=(H-yb-T)/(p.Nu+1),ze=(L2?dc:dk)-SHELF_DOOR;
    for(let i=1;i<=p.Nu;i++){const y=yb+Math.round(i*su),xw=shelfBack(y,y+T,ribs,T);
      confs(add('Полка верхнего шкафа','carcass',xw,ze,y,y+T,z0+T,z1-T),ends,'z','x',edges(xw,ze));}
    const zm=Math.round((z0+z1)/2),[fy0,fy1,za,zb]=L2?[yb+T+G,H-T-G,z0+T+G,z1-T-G]:[yb+G/2,H,z0+G/2,z1-G/2];
    /* its doors face the room across the left wall: each turns on its edge at the side (pivot), on two hinges as the others — their cups
       in its inner face (toward the wall) by that edge */
    const uc=(z,s,ys)=>hingeCups([dc+TF/2,z],fy0,fy1,{n:['z',s],f:['x',-1],h:TF/2,ys,fits});
    // (the plates on the sides' inner faces, PLATE_IN behind the doors' inner face at dc: overlay or inset)
    const u0=hang(s0,[s0.z1,'z0'],['z',-1],['x',dc],['x',-1],fy0,fy1),u1=hang(s1,[s1.z0,'z1'],['z',1],['x',dc],['x',-1],fy0,fy1);
    add('Фасад верхнего шкафа','front',dc,p.Du,fy0,fy1,za,zm-G/2,{pivot:{x:p.Du,z:za,s:1},holes:uc(za,1,u0)});
    add('Фасад верхнего шкафа','front',dc,p.Du,fy0,fy1,zm+G/2,zb,{pivot:{x:p.Du,z:zb,s:-1},holes:uc(zb,-1,u1)});
    /* over the niche each side stands on the niche's, end to end; the niche's back under its bottom. Each joint on a dowel with a cam
       fitting (furniture/fittings.js: dowelCam) from the niche's board's top end up into the upper one — on the sides the cam in the middle
       of the depth both have, its dowel 32 toward the wall; on the back the pair centred on its length (the cam at the middle less 16,
       its dowel 32 on); its cam from the niche board's outer face
       (unseen: the sides' — toward their neighbours, the back's — toward the wall); moved along to the nearest place 3 mm clear of the
       holes there (the confirmats of the niche's top, of the upper bottom, of the ribs into it). The two go up joined (up to the ceiling:
       the upper one can't be let down onto the studs), slid in over the installation */
    // a fitting id from q into into at at(v), v moved to the nearest place where its holes and mates are clear of the boards' others
    const off=(hs,on)=>hs.every(a=>on.holes.every(b=>!holesMeet(a,b,FOOT_WALL)));
    const pin=(id,q,into,at,o,v)=>{const clear=v=>off(fittingHoles(id,at(v),{h:T/2,...o}),q)&&off(fittingMates(id,at(v),{...o,thick:T}),into);
      q.holes.push(...fit(id,at(nearMm(v,clear,40)),o,into));};
    // (the sides' pairs: the cam in the middle of that depth, its dowel 32 toward the wall — off the rule, the user's choice)
    if(ns)ns.forEach((lo,i)=>{const s=[s0,s1][i];
      pin('dowelCam',lo,s,x=>[x,yb,(lo.z0+lo.z1)/2],{n:['y',-1],m:['x',-1],f:['z',i?1:-1]},mid(Math.max(s.x0,lo.x0),Math.min(s.x1,lo.x1)));});
    if(nb)pin('dowelCam',nb,bottom,v=>[T/2,yb,v],{n:['y',-1],m:['z',1],f:['x',-1]},mid(nb.z0,nb.z1)-16);
  }
  // every board that reaches the floor is lifted onto the feet
  parts.forEach(q=>{if(q.y0<FL)q.y0=FL;});
  /* feet at the corners of each carcass on the floor (the tall cabinet's, the open section's): in the middle of its sides' ends, FOOT_IN from
     their back and front edges — the tall cabinet's front ones FOOT_FRONT (by its front ends the fronts' plinth's dowels and the plinth's
     confirmats); the pucks turned along the board: flats to its faces, 16 across them as the board — under it whole (so clear of the walls
     and the riser box), flat to flat with the neighbouring carcass's. Each goes in along its side off the holes there and the pucks before
     it (furniture/fittings.js: placeFeet); the fronts' plinth and the riser cladding have none */
  const FOOT_IN=24,FOOT_FRONT=32,ft=(x0,x1,zd,fi=FOOT_IN)=>[x0+T/2,x1-T/2].flatMap(x=>[[x,FOOT_IN,0,1,0],[x,zd-fi,0,-1,0]]);
  const feet=placeFeet(parts,fits,FL,[...ft(xa,xb,zd,FOOT_FRONT),...(os?ft(xs,xa,zf):[])]);
  // (order, stages: how it is put together — assembly.of; the carcasses there are)
  const has=u=>units.some(([v])=>v===u);
  return {parts,fits:fitOwners(parts,fits),units,zf,yb,Hb:p.Hi,FL,feet,order:ORDER(p,has),stages:STAGES(p,has)};
}

const O=()=>ROOMS.find(r=>r.id==='bath').origin;   // the bathroom's (0,0) on the plan, mm
function clamp(w){
  // the section (2, 3) no narrower than SEC_MIN; in 1 the cladding's strip (T) between the riser box and the tall cabinet — it holds the cladding
  P.Wc=Math.min(w.Wc,P.W-P.Gw-P.Rx-(P.LayT>=2?SEC_MIN:T));
  P.Gap=Math.min(w.Gap,NICHE_MAX,Math.max(0,P.H-P.Hi-200));   // (the upper cabinet no lower than 200: under the plan's lowest ceiling only)
  // the upper cabinet's shelves: no more than leave a hinge's place (PLATE_H, FOOT_WALL off the boards) between them
  const inner=P.H-(P.LayU===2?P.Hi:P.Hi+P.Gap)-2*T,g=PLATE_H+2*FOOT_WALL;
  P.Nu=Math.max(0,Math.min(w.Nu,Math.floor((inner-g)/(g+T))));
}
// sizes that belong to the walls come from the plan; the tall cabinet and the gap over the installation have to fit;
// the plinth from PL_MIN to PL_MAX (its slider stops there, a value kept from before comes within)
function fromModel(w){clampGaps(P);P.Pl=Math.max(PL_MIN,Math.min(P.Pl,PL_MAX));P.W=A.bNiche;P.L=A.bL;P.H=A.H-P.Gc;P.Rx=A.rX;P.Rz=A.rZ;clamp(w);TF=P.TF||16;return current=computeParts(P);}

/* ---------- finishes and materials ---------- */
// finish per part group, as in the bath tab: wood decor or plain colour (no worktop here); at first — basic decors: natural wood carcass, brown wood fronts
const FIN={carcass:basicFinOf('H1385 ST40'),front:basicFinOf('H1386 ST40')};
const mats=makeMats({band:BAND});   // its LDSP boards edge-banded (furniture/parts.js: bandGeo)
applyMaterials(mats,FIN,P.Ec);
const tileMat=new THREE.MeshStandardMaterial({color:0x6b6e70,roughness:.6});
const whiteMat=new THREE.MeshStandardMaterial({color:0xf4f4f2,roughness:.25,metalness:.05});
const chromeMat=mats.chrome;   // (furniture/materials.js: makeMats — the room's own, cut by its planes)
const darkMat=new THREE.MeshStandardMaterial({color:0x2b2d2f,roughness:.35,metalness:.2});

