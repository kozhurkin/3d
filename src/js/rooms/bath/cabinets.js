/* ---------- parts (mm) ---------- */
function computeParts(p){
  // axes: x along the back wall (left wall at x=0), y up, z from the back wall into the room
  const [parts,put]=partList(),W=p.W,H=p.H,RB=100,FL=p.Feet?10:0;   // FL: the tall cabinet sits on 10 mm feet
  // each board belongs to what is made and put up as one piece (u: «Раскладка»), the one set last
  let u='';const add=(...a)=>{const o=put(...a);o.u=u;return o;};
  const zf=Math.max(p.Dt,p.Rz+TF), zc=zf-TF;   // front plane of the back run (tall cabinet + riser cladding)
  // (the cabinets Gw off the side walls: the tall cabinet off the right one, the cladding off the left one, the niche and the upper
  // cabinet off the wall at the niche end; against the back wall and the left wall behind the upper cabinet they are fixed)
  const xb=W-p.Gw, xa=xb-Math.min(p.Wc,xb-p.Rx);     // carcass at the right; cladding covers riser + filler on the left
  const pl=p.Pl, sp=p.Hi;   // door split follows the installation height
  // each cabinet has its own layout. The tall cabinet's (LayT) 2 and 3: a section between the riser box and it, the cladding only over the box and Cw wide:
  // the installation box, the upper cabinet (and the niche under it) hide the rest of it, so it starts no further out than the shallowest of them
  const xs=p.Rx, os=p.LayT>=2&&xa-xs>2*T+40, xc=os?xs:xa-G/2, xc0=Math.max(p.Gw,os?Math.min(xs-p.Cw,p.Di,p.Du,p.LayU===2?p.Du:p.Dm):0);
  /* one carcass (no LDSP sheet is floor to ceiling high, so each run is two, one on the other, split at the installation's top):
     its sides from y0 to y1, the bottom at yd (over the plinth) and the top between them, n shelves evenly between those;
     behind — two ribs or an LDSP back (back); the shelves 20 mm short of the front edge (behind a door) or flush with it (flush);
     lid false: no top, the carcass above closes it (no two boards at the joint where it shows) */
  const body=(nm,x0,x1,y0,yd,y1,zd,n,{back=false,flush=false,lid=true}={})=>{
    const zb=back?T:0,yt=lid?y1-T:y1;   // yt: the underside of what closes it from above
    add('Бок '+nm,'carcass',x0,x0+T,y0,y1,0,zd);
    add('Бок '+nm,'carcass',x1-T,x1,y0,y1,0,zd);
    add('Дно '+nm,'carcass',x0+T,x1-T,yd,yd+T,zb,zd);
    if(lid)add('Крышка '+nm,'carcass',x0+T,x1-T,y1-T,y1,zb,zd);
    if(back)add('Задняя стенка '+nm,'carcass',x0+T,x1-T,yd,y1,0,T);
    else{add('Ребро жёсткости '+nm,'carcass',x0+T,x1-T,yd+T,yd+T+RB,0,T);add('Ребро жёсткости '+nm,'carcass',x0+T,x1-T,y1-T-RB,y1-T,0,T);}
    // the bottom, the shelves and what closes it from above with an even step, the shelves at whole mm (the gaps 1 mm apart at most)
    const st=(yt-yd)/(n+1);
    for(let i=1;i<=n;i++){const y=yd+Math.round(i*st);add('Полка '+nm,'carcass',x0+T,x1-T,y,y+T,T,flush?zd:zd-20);}
  };
  // tall cabinet against the back wall: the lower carcass on the plinth up to the installation's top, the upper one up to the ceiling
  u='tallB';body('нижнего корпуса пенала',xa,xb,FL,FL+pl,sp,zc,p.Nb);
  const plinth=(x0,x1)=>add('Цоколь пенала и короба (заподлицо с фасадами)','front',x0,x1,FL,FL+pl-G/2,zc,zf);
  if(pl>0){if(os)plinth(xa,xb-G/2);else plinth(p.Gw+G/2,xb-G/2);}   // with the section: the cladding goes down to the floor, no plinth under it
  // the tall cabinet's own plinth: across the front between its sides, under its bottom, the fronts' plinth fixed onto it
  if(pl>0)add('Цоколь пенала','carcass',xa+T,xb-T,FL,FL+pl,zc-T,zc);
  u='tallU';body('верхнего корпуса пенала',xa,xb,sp,sp,H,zc,p.Nh);
  // the section at the riser box: two carcasses as the tall cabinet's, each with its LDSP back; its plinth between its sides, in its colour.
  // Layout 2: both open, as deep as the run (flush with the cladding and the doors); the lower one has no top, the upper one's bottom closes it.
  // Layout 3: the upper one behind a door as the tall cabinet's (hinged at the riser box, opening away from the tall cabinet),
  // so the lower one has its own top (the upper one's bottom is behind the door)
  if(os){
    const shut=p.LayT===3;
    u='secB';if(pl>0)add('Цоколь секции у короба','carcass',xs+T,xa-T,FL,FL+pl-G/2,zc,zf);
    body('нижнего корпуса секции у короба',xs,xa,FL,FL+pl,sp,zf,p.Nsb,{back:true,flush:true,lid:shut});
    u='secU';body('верхнего корпуса секции у короба',xs,xa,sp,sp,H,shut?zc:zf,p.Nsh,{back:true,flush:!shut});
    if(shut)add('Фасад секции у короба','front',xs+G/2,xa-G/2,sp+G/2,H-G/2,zc,zf,{hinge:'L'});
  }
  // fronts: riser cladding (fixed, two panels; with the section: the lower one down to the floor) + 4 doors, split at the same height
  const xm=Math.round((xa+xb)/2);   // (the doors' joint at whole mm)
  // (the cladding with the section's carcass of its level, when there is the section; a piece of its own when not)
  [[FL+pl+G/2,sp-G/2,'нижняя','tallB','secB'],[sp+G/2,H-G/2,'верхняя','tallU','secU']].forEach(([y0,y1,nm,un,sec])=>{
    u=os?sec:'clad';add('Облицовка короба, '+nm+' (фасад, глухой)','front',xc0,xc,os&&y0<sp?FL:y0,y1,zc,zf);
    u=un;add('Фасад пенала','front',xa+G/2,xm-G/2,y0,y1,zc,zf,{hinge:'L'});
    add('Фасад пенала','front',xm+G/2,xb-G/2,y0,y1,zc,zf,{hinge:'R'});
  });
  // upper cabinet above the installation, along the left wall
  // its layout (LayU) 1: over an open niche, its doors overlay; 2: no niche, it sits on the installation, its doors inset between its boards
  p.Lt=Math.max(200,p.L-zf);   // installation run fills the rest of the left wall
  const L2=p.LayU===2,yb=L2?p.Hi:p.Hi+p.Gap,dc=p.Du-TF,z0=zf,z1=zf+p.Lt-p.Gw;
  // separate product: open niche box in the gap between the installation and the upper cabinet, with its own LDSP back
  u='niche';
  if(!L2&&p.Gap>2*T+20){
    const dm=p.Dm||200;
    add('Бок ниши над инсталляцией','carcass',0,dm,p.Hi,yb,z0,z0+T);
    add('Бок ниши над инсталляцией','carcass',0,dm,p.Hi,yb,z1-T,z1);
    add('Дно ниши над инсталляцией','carcass',T,dm,p.Hi,p.Hi+T,z0+T,z1-T);
    add('Крышка ниши над инсталляцией','carcass',T,dm,yb-T,yb,z0+T,z1-T);
    add('Задняя стенка ниши над инсталляцией','carcass',0,T,p.Hi,yb,z0+T,z1-T);
  }
  u='upper';
  if(H-yb>2*T+60){
    const dk=L2?p.Du:dc;   // inset doors: the boards go the whole depth, the doors sit in front of the shelves between them
    add('Бок верхнего шкафа','carcass',0,dk,yb,H,z0,z0+T);
    add('Бок верхнего шкафа','carcass',0,dk,yb,H,z1-T,z1);
    add('Дно верхнего шкафа','carcass',0,dk,yb,yb+T,z0+T,z1-T);
    add('Крышка верхнего шкафа','carcass',0,dk,H-T,H,z0+T,z1-T);
    const rb=Math.min(RB,(H-yb-2*T)/3);
    add('Ребро жёсткости верхнего шкафа','carcass',0,T,yb+T,yb+T+rb,z0+T,z1-T);
    add('Ребро жёсткости верхнего шкафа','carcass',0,T,H-T-rb,H-T,z0+T,z1-T);
    const su=(H-yb-T)/(p.Nu+1);   // (as in the carcasses: an even step, whole mm)
    for(let i=1;i<=p.Nu;i++){const y=yb+Math.round(i*su);add('Полка верхнего шкафа','carcass',T,dc-10,y,y+T,z0+T,z1-T);}
    const zm=Math.round((z0+z1)/2),[fy0,fy1,za,zb]=L2?[yb+T+G,H-T-G,z0+T+G,z1-T-G]:[yb,H-G/2,z0+G/2,z1-G/2];
    add('Фасад верхнего шкафа','front',dc,p.Du,fy0,fy1,za,zm-G/2,{pivot:{x:p.Du,z:za,s:1}});
    add('Фасад верхнего шкафа','front',dc,p.Du,fy0,fy1,zm+G/2,zb,{pivot:{x:p.Du,z:zb,s:-1}});
  }
  // every board that reaches the floor is lifted onto the feet
  if(FL)parts.forEach(q=>{if(q.y0<FL)q.y0=FL;});
  // feet in the sides of each carcass on the floor (the tall cabinet's, the open section's), 32 in from the carcass's front and back edges;
  // the fronts' plinth and the riser cladding have none
  const ft=(x0,x1,zd)=>[x0+T/2,x1-T/2].flatMap(x=>[[x,32],[x,zd-32]]);
  const feet=[...ft(xa,xb,zc),...(os?ft(xs,xa,zf):[])];
  return {parts,zf,yb,Hb:p.Hi,FL,feet};
}

const O=()=>ROOMS.find(r=>r.id==='bath').origin;   // the bathroom's (0,0) on the plan, mm
function clamp(w){
  P.Wc=Math.min(w.Wc,P.W-P.Gw-P.Rx);
  P.Gap=Math.min(w.Gap,Math.max(0,P.H-P.Hi-200));
}
// sizes that belong to the walls come from the plan; the tall cabinet and the gap over the installation have to fit
function fromModel(w){clampGaps(P);P.W=A.bNiche;P.L=A.bL;P.H=A.H-P.Gc;P.Rx=A.rX;P.Rz=A.rZ;clamp(w);TF=P.TF||16;return current=computeParts(P);}

/* ---------- finishes and materials ---------- */
// finish per part group, as in the bath tab: wood decor or plain colour (no worktop here)
const FIN={carcass:{type:'uni',color:'#6E7173',name:'Диамант серый U963 ST9'},front:{type:'wood',decor:'H1386'}};
const mats=makeMats();
applyMaterials(mats,FIN,P.Ec);
const tileMat=new THREE.MeshStandardMaterial({color:0x6b6e70,roughness:.6});
const whiteMat=new THREE.MeshStandardMaterial({color:0xf4f4f2,roughness:.25,metalness:.05});
const chromeMat=new THREE.MeshStandardMaterial({color:0xc9c9c6,roughness:.2,metalness:.9});
const darkMat=new THREE.MeshStandardMaterial({color:0x2b2d2f,roughness:.35,metalness:.2});

