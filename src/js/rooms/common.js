/* ---------- what every room view does the same way: roomKit(id, cfg) ----------
   A room module (rooms/<room>/, rooms/hall.js) keeps its own: sizes P, parts (computeParts), finishes FIN, appliances, dimension lines, camera
   presets, its own panel controls and texts. The kit does the rest: building the cabinets into the scene and every frame of
   them, the panel's common controls (cameras, frame slider, sizes, thickness, fronts, toggles, palette and own colour, edge
   contrast, cut list, settings to start with), the view itself (addView) and following the plan (modelHooks).
   Panel ids are '#'+px+'-…' (px: b, h, k). cfg:
     P, FIN, mats, px, panel, origin ()→[x,z] mm,
     fromModel (want)→current — sizes from the plan, then the parts (also sets the module's T, TF); the keys of wish are
               fitted to the walls from want, the sizes the user chose, so a size cut by a wall comes back when the wall does,
     wish      — keys of P that the walls may cut (want keeps them as chosen in the panel, the saved settings take them from it),
     fromPlan  — keys of P that belong to the plan (left out of the saved settings),
     ids       — the sliders [data-p], onSyncIds() before their values are set (a range that moves),
     slider    {sel, key, max(), min()?} — how far the side wall shows (the view's frame),
     cam       {size(), views(base), at(v)} — the camera presets (the panel's [data-cam] buttons, «persp» the view's home): size — how far
               to pull back, m (base: it, more on tall, narrow screens), views — {name: [theta, phi, r]}, at — where it looks, [x, y, z] m in
               room axes (the kit moves it to where the room lies on the plan),
     dims(dim,gaps,group) — dimension lines through dim(a,b,txt,tick) into group, the free heights of a shelf stack through
               gaps(boards), extra {name, items, loose} — appliances or sanitary ware: items — the builders, each build(g, {prev, open}) makes its item
               in g and returns its doors; loose — none of them is a cabinet front (built as they were, never opened with the fronts); a cabinet of its own among
               them (buildParts) returns its doors: they open and close with the room's (clicks, «Открыты/Закрыты», the walk;
               easing (by its own ease if it has one), or evenly by its rate per second if it has one; held, at its holdRate if it has one),
     foot()    — extra footprint rects, walls(on) — walls in its own view (default: «Стена» toggles them),
     frame(on, {extra, dims, show}) — every frame after the kit's own: what of the extras and the dimensions shows (show: the frame
               slider as it is now),
     syncFlags(), onDoorMode(), panelText(),
     groups    — finish groups (default carcass, front), shown(g), matName(m) (null: the plain board), takeFin(sFIN, ok),
     finNowTail(), afterSyncFinish(),
     view      {frame(show), fade, sun, defaults},
     layout    {mid()→x mm, rows} — «Раскладка» and «Рентген» (roomLayout, below): the heaps — computeParts' units (partList: unit),
     b3d       — the button «Скачать» (#px-dl) at the panel's top (the panel's html places it), its menu (#px-dlMenu): «3D-модель (.b3d)» (#px-b3d) — the
               cabinets as an article, a block a carcass of its units (js/b3d.js), «Деталировка (.csv)» (#px-csvFile) — the cut list
               as a file; what came of it — #px-dlMsg */

/* a cabinet's gaps (P.Gc, P.Gw: panel sliders; to start with as the room's P has them), 0…GAP_MAX mm (a room's own max: max[k]):
   the cabinet (carcasses and fronts) this far under the ceiling and off the side walls — walls and ceiling aren't true, a cabinet goes in
   past what juts out and its doors open clear of the ceiling. The ceiling is the plan's, the cabinet's height what is left under it */
const GAP_MAX=10;
const clampGaps=(P,max={})=>['Gc','Gw'].forEach(k=>{P[k]=Math.max(0,Math.min(P[k],max[k]??GAP_MAX));});

// a box mesh in group g, from its corner coordinates (m)
const boxIn=g=>(x0,x1,y0,y1,z0,z1,mat)=>{const m=new THREE.Mesh(new THREE.BoxGeometry(x1-x0,y1-y0,z1-z0),mat);m.position.set((x0+x1)/2,(y0+y1)/2,(z0+z1)/2);m.castShadow=m.receiveShadow=true;g.add(m);return m;};

/* the free heights in a shelf stack (its bottom, shelves, top — the parts, any order) as they stand, from the top of one board to the
   underside of the next, for the panel: «348», or «348–349» when they differ (whole mm: 1 apart at most); none — '' */
function shelfGaps(boards){
  const b=[...boards].sort((p,q)=>p.y0-q.y0),gs=b.slice(1).map((q,i)=>q.y0-b[i].y1);if(!gs.length)return '';
  const lo=Math.min(...gs),hi=Math.max(...gs);return lo===hi?String(lo):lo+'–'+hi;
}

const FIN_TAG={carcass:'К',front:'Ф',top:'С',apron:'А'};
const FIN_LABEL={carcass:'Корпус',front:'Фасады',top:'Столешница'};
const FIN_WORD={carcass:'корпус',front:'фасады',top:'столешница',apron:'фартук'};

function roomKit(id,cfg){
  const {P,FIN,mats,px,panel}=cfg,q=s=>panel.querySelector(s),pq=s=>q('#'+px+'-'+s);
  const groups=cfg.groups||['carcass','front'],shown=cfg.shown||(()=>true);
  // the sizes as chosen: P has them as they fit the walls now
  const wish=cfg.wish||[],want={},takeWant=()=>wish.forEach(k=>{want[k]=P[k];});
  takeWant();
  // the parts as the sizes make them; with edge banding (mats.band) each LDSP board knows its banded edges (furniture.js: bandEdges)
  const fromModel=w=>{const c=cfg.fromModel(w);if(mats.band)bandEdges(c.parts);return c;};
  let cur=fromModel(want);

  /* ---------- the room in the scene: built when it is on screen and something changed ---------- */
  let model=null,doors=[],extra=null,dimsGroup=null,foot=null,dirty=true;
  const clip=furnClip();   // the room's floor and top planes
  const dim=(a,b,txt,tick)=>roomDim(dimsGroup,a,b,txt,tick);
  /* the free height of one shelf stack (the bottom, the shelves, the top — the parts, any order): one dimension, from the top
     of a board in the middle to the underside of the next, whole mm, in the middle of the width and depth all its boards share. Hidden behind what stands in front
     of it (closed doors, the carcass), unlike the room's other dimensions; the texts in userData.gaps */
  function gaps(boards){
    const b=[...boards].sort((p,q)=>p.y0-q.y0);if(b.length<2)return;
    const i=Math.floor((b.length-2)/2),lo=b[i],hi=b[i+1],t=String(Math.round(hi.y0-lo.y1));
    const V=(x,y,z)=>new THREE.Vector3(x*MM,y*MM,z*MM),mid=(k0,k1)=>(Math.max(...b.map(q=>q[k0]))+Math.min(...b.map(q=>q[k1])))/2;
    const x=mid('x0','x1'),z=mid('z0','z1'),wide=lo.x1-lo.x0>=lo.z1-lo.z0;   // ticks across the cabinet's width
    roomDim(dimsGroup,V(x,lo.y1,z),V(x,hi.y0,z),t,wide?new THREE.Vector3(1,0,0):new THREE.Vector3(0,0,1),true);dimsGroup.userData.gaps.push(t);
  }
  function build(){
    cur=fromModel(want);
    const prev=doors;disposeGroup(model);
    ({model,doors}=buildParts(cur,mats,{prev,open:VS[id].fronts==='open'}));
    if(cfg.extra){const x=cfg.extra,o=x.loose?{prev}:{prev,open:VS[id].fronts==='open'};extra=new THREE.Group();
      const more=[].concat(...x.items.map(f=>f(extra,o)));if(x.loose)more.forEach(d=>{d.loose=true;});doors=doors.concat(more);model.add(extra);}
    dimsGroup=new THREE.Group();dimsGroup.userData.gaps=[];cfg.dims(dim,gaps,dimsGroup);model.add(dimsGroup);
    clipToFloor(model,clip);
    // its footprint for «Следы» on the plan
    foot=furnFoot(cur,cfg.foot&&cfg.foot());if(foot){foot.material.clippingPlanes=[clip[0]];model.add(foot);}
    place();scene.add(model);dirty=false;applyVisibility();updatePanel();
  }
  // the room where it lies on the plan
  function place(){if(!model)return;const [ox,oz]=cfg.origin();model.position.x=ox*MM;model.position.z=oz*MM;}
  // what it shows wherever it is seen: fronts (the extras and the dimensions: every frame, below)
  function applyVisibility(){
    if(!model)return;const V=VS[id];
    // (a front on an appliance's own door, the dishwasher's: only the front; the door stays)
    const on=V.fronts!=='hidden';
    model.children.forEach(o=>{if(!o.userData.front)return;if(o.userData.ownDoor===true)o.children.forEach(m=>{m.visible=on||m.userData.door===true;});else o.visible=on;});
  }
  // every frame: built when in the scene (its view, or the plan with «Шкафы») and changed; in a flight it sinks into the floor
  // or rises out of it; the doors swing wherever they are seen
  frameHooks.push((dt,ease)=>{
    const on=view===id,s=presence(id),V=VS[id];
    if(dirty&&(on||s>.001))build();
    if(!model)return;
    model.visible=s>.001;model.position.y=-(1-s)*(P.H*MM+.1);
    // on the plan it is cut at the walls' height (its top plane goes down with it in a flight), in «Следы» its footprint shows
    // (laid out: not cut — a carcass put together goes up: roomLayout, VIEWS[id].laid)
    const fc=furnCut(id),laid=VIEWS[id].laid;clip[1].constant=laid&&laid()?100:fc.c+model.position.y;
    if(foot){const o=fc.f*s;foot.visible=o>.01;foot.material.opacity=o;foot.position.y=.003-model.position.y;}   // the footprint stays on the floor, fading with the room
    // its dimension lines only in its own view, once it is reached; the extras go with the walls there, elsewhere the walls are there
    dimsGroup.visible=on&&V.dims!==false&&!inTransition();
    if(dimsGroup.visible)fitLabels(dimsGroup.children);   // readable near, shrinking with the room far
    if(extra)extra.visible=!on||V.walls!==false;
    if(cfg.walls)cfg.walls(on);else if(on&&wallGroup)wallGroup.visible=V.walls!==false;
    if(cfg.frame)cfg.frame(on,{extra,dims:dimsGroup,show:show()});
    if(model.visible)doors.forEach(d=>{
      if(held&&held.d===d){d.t=Math.min(d.max,Math.max(0,d.t+held.dir*(d.holdRate||HOLD_RATE)*dt));d.a=d.t;}
      else if(d.rate&&!reduce){const v=d.rate*dt;d.a+=Math.max(-v,Math.min(v,d.t-d.a));}   // one that goes evenly (its stages ease themselves)
      else d.a+=(d.t-d.a)*ease(d.ease||.09);
      turnDoor(d);});
  });

  /* ---------- camera presets: as the room has them (cfg.cam), moved to where it lies on the plan; pulled back on tall, narrow screens ---------- */
  function setCam(v){
    const c=cfg.cam,base=c.size()*Math.max(1,Math.pow(1/(camera.aspect||1),.95)),s=c.views(base)[v],[x,y,z]=c.at(v),[ox,oz]=cfg.origin().map(u=>u*MM);
    goal.theta=s[0];goal.phi=s[1];goal.r=s[2];goalT.set(ox+x,y,oz+z);
    shortWay();
  }

  /* ---------- panel ---------- */
  q('[data-cams]').querySelectorAll('[data-cam]').forEach(b=>b.addEventListener('click',()=>setCam(b.dataset.cam)));
  // how far the side wall shows: the view's frame
  const sl=cfg.slider,frameEl=q(sl.sel),show=()=>Math.max(Math.min(VS[id][sl.key],sl.max()),sl.min?sl.min():0);
  frameEl.addEventListener('input',e=>{VS[id][sl.key]=+e.target.value;saveView(id);sync();
    if(view===id){buildWalls(VIEWS[id]);aimView();}});
  // panel thickness and what the room has
  function syncThick(){if(cfg.syncFlags)cfg.syncFlags();panel.querySelectorAll('[data-thick]').forEach(x=>x.setAttribute('aria-pressed',+x.dataset.thick===(P[x.dataset.for]||16)));}
  panel.querySelectorAll('[data-thick]').forEach(b=>b.addEventListener('click',()=>{P[b.dataset.for]=+b.dataset.thick;syncThick();build();syncIds();}));
  // cabinet sizes
  const syncIds=()=>{if(cfg.onSyncIds)cfg.onSyncIds();cfg.ids.forEach(j=>{q(`[data-p="${j}"]`).value=P[j];});};
  // a size the walls may cut is chosen as it comes out now (as the slider shows it)
  cfg.ids.forEach(j=>q(`[data-p="${j}"]`).addEventListener('input',e=>{
    const w=wish.includes(j);P[j]=+e.target.value;if(w)want[j]=P[j];build();if(w)want[j]=P[j];syncIds();}));
  // fronts: all open, all closed (or nothing pressed when they differ), or taken off
  // (not what moves but is no cabinet front of the room: loose — the kitchen's appliances, chairs, sofa and the apartment's furniture)
  const fronts=()=>doors.filter(d=>!d.loose);
  function syncDoorMode(){
    const V=VS[id],fr=fronts();let st=V.fronts;
    if(st!=='hidden'&&fr.length){const n=fr.filter(d=>d.t>=d.max-.01).length,z=fr.filter(d=>d.t<=.01).length;
      st=n===fr.length?'open':z===fr.length?'closed':'mixed';if(st!=='mixed')V.fronts=st;}
    panel.querySelectorAll('[data-door]').forEach(x=>x.setAttribute('aria-pressed',x.dataset.door===st));
    if(cfg.onDoorMode)cfg.onDoorMode();
  }
  panel.querySelectorAll('[data-door]').forEach(b=>b.addEventListener('click',()=>{
    const V=VS[id];V.fronts=b.dataset.door;if(V.fronts!=='hidden')fronts().forEach(d=>d.t=V.fronts==='open'?d.max:0);
    syncDoorMode();applyVisibility();saveView(id);}));
  // dimensions, walls (with the room's extras)
  const toggles={dims:pq('tDims'),walls:pq('tWall')};
  Object.entries(toggles).forEach(([k,el])=>el.addEventListener('change',e=>{VS[id][k]=e.target.checked;applyVisibility();saveView(id);}));

  /* ---------- finishes: a swatch paints the carcass and the fronts; its menu paints one group ---------- */
  fillPalette(panel);
  const palette=[...panel.querySelectorAll('[data-decor],[data-uc]')];
  palette.forEach(b=>{const t=document.createElement('span');t.className='tags';b.appendChild(t);});
  const sameFin=(b,f)=>f.type==='wood'?b.dataset.decor===f.decor:(b.dataset.uc||'').toLowerCase()===(f.color||'').toLowerCase();
  const custom=f=>f.type==='uni'&&!palette.some(b=>sameFin(b,f));
  const tags=pick=>groups.filter(g=>shown(g)&&pick(finOf(FIN,g))).map(g=>`<b>${FIN_TAG[g]}</b>`).join('');
  function syncFinish(){
    palette.forEach(b=>{
      const t=tags(f=>sameFin(b,f));
      b.setAttribute('aria-pressed',!!t);
      b.querySelector('.tags').innerHTML=t;
    });
    const cf=custom(FIN.front)?FIN.front:custom(FIN.carcass)?FIN.carcass:null;
    pq('uniColor').value=cf?cf.color:'#C2B8AA';
    pq('ccCard').classList.toggle('on',!!cf);
    pq('ccCode').textContent=cf?cf.color.toUpperCase():'палитра';
    pq('ccTags').innerHTML=tags(custom);
    pq('finNow').innerHTML=groups.filter(g=>FIN_LABEL[g]).map(g=>`<span>${FIN_LABEL[g]}</span><span>${finName(FIN[g])}</span>`).join('')+(cfg.finNowTail?cfg.finNowTail():'');
    if(cfg.afterSyncFinish)cfg.afterSyncFinish();
  }
  // a plain click paints the carcass and the fronts; other groups change only through the menu
  function setFinish(f,where){
    if(where==='both'){FIN.carcass=Object.assign({},f);FIN.front=Object.assign({},f);}else FIN[where]=Object.assign({},f);
    applyMaterials(mats,FIN,P.Ec);syncFinish();updatePanel();keep();
    dirty=true;   // the panels are cut anew from the new decor's picture (its size: boxGeo)
  }
  const words=groups.map(g=>FIN_WORD[g]);
  const pickFor=b=>b.dataset.decor?{type:'wood',decor:b.dataset.decor}:{type:'uni',color:b.dataset.uc,name:b.dataset.un};
  palette.forEach(b=>{
    b.addEventListener('click',()=>setFinish(pickFor(b),'both'));
    b.title=`Клик — весь шкаф. Правая кнопка или долгое нажатие — только ${words.slice(0,-1).join(', ')} или ${words[words.length-1]}`;
    b.addEventListener('contextmenu',e=>{e.preventDefault();openCtx(e.clientX,e.clientY,w=>setFinish(pickFor(b),w),groups);});
    longPress(b,(x,y)=>openCtx(x,y,w=>setFinish(pickFor(b),w),groups));
  });
  // own colour: the picker paints the whole cabinet, or the group chosen in its menu
  let ccWhere='both';
  const ccInput=pq('uniColor');
  ccInput.addEventListener('click',()=>{if(!ccInput.dataset.keep)ccWhere='both';delete ccInput.dataset.keep;});
  pq('ccCard').addEventListener('contextmenu',e=>{e.preventDefault();openCtx(e.clientX,e.clientY,w=>{ccWhere=w;ccInput.dataset.keep='1';ccInput.click();},groups);});
  ccInput.addEventListener('input',e=>setFinish({type:'uni',color:e.target.value,name:'Свой цвет '+e.target.value.toUpperCase()},ccWhere));
  // contrast of the end faces and joint lines
  const syncEc=()=>{pq('Ec').value=P.Ec;pq('oEc').textContent=P.Ec+'%';};
  pq('Ec').addEventListener('input',e=>{P.Ec=+e.target.value;applyContrast(mats,FIN,P.Ec);syncEc();});

  /* ---------- cut list ---------- */
  const matName=m=>(cfg.matName&&cfg.matName(m))||(m==='back'?'ХДФ 4':`ЛДСП ${m==='front'?(P.TF||16):(P.T||16)} · `+finName(finOf(FIN,m)));
  function cutList(){
    const map=new Map();
    cur.parts.forEach(p=>{
      const b=board(p),[L,B,t]=[b.L,b.B,b.thick].map(Math.round),key=p.name+'|'+L+'|'+B;
      if(!map.has(key))map.set(key,{name:p.name,mat:p.mat,L,B,t,n:0});map.get(key).n++;
    });
    return [...map.values()];
  }
  // sheet area by material, m² (the cut list's parts; the cabinet line of a panel shows it too)
  const areas=()=>{const a={};cutList().forEach(r=>{const mn=matName(r.mat);a[mn]=(a[mn]||0)+r.L*r.B*r.n/1e6;});
    return Object.fromEntries(Object.entries(a).sort(([x],[y])=>x.localeCompare(y)));};
  function updateCut(){
    // group by material so each sheet decor can be ordered separately
    const rows=cutList().sort((a,b)=>matName(a.mat).localeCompare(matName(b.mat)));const area=areas();
    let last='';
    pq('cut').innerHTML=rows.map(r=>{const mn=matName(r.mat);
      const head=mn!==last?`<tr><th colspan="3" class="mh">${mn}</th></tr>`:'';last=mn;
      return head+`<tr><td>${r.name}</td><td class="n">${r.L} × ${r.B}</td><td class="n">${r.n}</td></tr>`;}).join('');
    const total=rows.reduce((s,r)=>s+r.n,0);
    pq('tot').innerHTML=`<span>${plural(total,'деталь','детали','деталей')}</span>`+Object.entries(area).map(([k,v])=>`<span>${k}: ${v.toFixed(2)} м²</span>`).join('')
      +(cur.FL>0?`<span>Опоры регулируемые М6, шестигранник 16×5: ${cur.feet.length} шт</span>`:'');
    pq('csv').value='Деталь;Материал;Длина;Ширина;Толщина;Кол-во\n'+rows.map(r=>[r.name,matName(r.mat),r.L,r.B,r.t,r.n].join(';')).join('\n');
  }
  pq('copy').addEventListener('click',()=>{const ta=pq('csv');copyText(ta,ta.value,pq('copied'),'Скопировано');});

  /* ---------- settings to start with: in this browser, or as a code for the chat ----------
     the cabinets and their finishes; the sizes of the plan are left out, the view settings are remembered by themselves */
  const KEY='apt-'+id+'-v2';
  const getState=()=>{const p=Object.assign({},P,want);cfg.fromPlan.forEach(k=>delete p[k]);return {P:p,FIN:JSON.parse(JSON.stringify(FIN))};};
  const FACTORY=JSON.stringify(getState());
  function takeFinish(fin){
    const okF=f=>f&&(f.type==='uni'||(f.type==='wood'&&DECORS[f.decor]));
    if(fin&&okF(fin.carcass)&&okF(fin.front)){FIN.carcass=fin.carcass;FIN.front=fin.front;if(cfg.takeFin)cfg.takeFin(fin,okF);}
  }
  function applyState(s){
    if(s.P)Object.assign(P,s.P);takeWant();
    takeFinish(s.FIN);
    cur=fromModel(want);applyMaterials(mats,FIN,P.Ec);dirty=true;
  }
  { const s=readJSON(KEY);if(s)applyState(s); }
  const defMsg=pq('defMsg');
  pq('saveDef').addEventListener('click',()=>{try{localStorage.setItem(KEY,JSON.stringify(getState()));defMsg.textContent='Сохранено в этом браузере';}catch(e){defMsg.textContent='Браузер не дал сохранить. Скопируйте код и пришлите в чат';}});
  pq('resetDef').addEventListener('click',()=>{try{localStorage.removeItem(KEY);}catch(e){}applyState(JSON.parse(FACTORY));keep();sync();defMsg.textContent='Исходные настройки возвращены';});
  pq('copyDef').addEventListener('click',()=>copyText(pq('defCode'),JSON.stringify(getState()),defMsg,'Код скопирован'));

  // the sliders' values, the room's own texts, the cut list
  function updatePanel(){
    cfg.ids.forEach(j=>{q(`[data-p-out="${j}"]`).textContent=/^N/.test(j)?P[j]:P[j]+' мм';});
    cfg.panelText();
    updateCut();
  }
  // the sizes block and the finish block («Цвет и декор») stay open or closed as they were left (VS[id].sizes, VS[id].decor)
  const boxes=[[pq('sizesBox'),'sizes'],[pq('decorBox'),'decor']];
  boxes.forEach(([el,k])=>el.addEventListener('toggle',()=>{if(VS[id][k]!==el.open){VS[id][k]=el.open;saveView(id);}}));
  function sync(){
    frameEl.max=sl.max();if(sl.min)frameEl.min=sl.min();frameEl.value=show();q(sl.sel+'Out').textContent=show();
    boxes.forEach(([el,k])=>{el.open=VS[id][k]!==false;});
    Object.entries(toggles).forEach(([k,el])=>{el.checked=VS[id][k]!==false;});
    syncIds();syncThick();syncDoorMode();syncFinish();syncEc();updatePanel();applyVisibility();
  }

  /* ---------- the files (cfg.b3d): the button «Скачать», its menu — the cabinets → Bazis-Mebelshchik (js/b3d.js), the cut list → .csv.
     The menu closes on a pick, Esc (the focus back on the button), Tab, a press elsewhere; ↑ ↓ go through it ---------- */
  if(cfg.b3d){
    const dl=pq('dl'),menu=pq('dlMenu'),msg=pq('dlMsg'),items=[pq('b3d'),pq('csvFile')];
    const shut=(back)=>{if(menu.hidden)return;menu.hidden=true;dl.setAttribute('aria-expanded','false');if(back)dl.focus();};
    dl.addEventListener('click',()=>{if(!menu.hidden)return shut(false);menu.hidden=false;dl.setAttribute('aria-expanded','true');items[0].focus();});
    menu.addEventListener('keydown',e=>{
      const i=items.indexOf(document.activeElement);
      if(e.key==='Escape'){e.preventDefault();shut(true);}
      else if(e.key==='Tab')shut(false);
      else if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();items[(i+(e.key==='ArrowDown'?1:items.length-1))%items.length].focus();}
    });
    document.addEventListener('pointerdown',e=>{if(!menu.hidden&&!dl.parentElement.contains(e.target))shut(false);});
    items[0].addEventListener('click',()=>{
      shut(true);if(dl.getAttribute('aria-busy')==='true')return;
      dl.setAttribute('aria-busy','true');msg.textContent='Готовлю файл…';
      const name=b3dName(id)+'.b3d';
      b3dThumb().then(thumb=>b3dRoom(id,thumb?{thumb}:{})).then(u8=>{saveFile(u8,name);msg.textContent='Сохранено: '+name;},e=>{console.error(e);msg.textContent='Не удалось собрать файл';})
        .finally(()=>dl.removeAttribute('aria-busy'));
    });
    // the cut list as the panel has it (its CSV: «;», Excel's way here), UTF-8 with the BOM so Excel reads the Cyrillic
    items[1].addEventListener('click',()=>{shut(true);const name=b3dName(id)+'.csv';
      saveFile('\ufeff'+pq('csv').value,name,'text/csv;charset=utf-8');msg.textContent='Сохранено: '+name;});
  }

  const {frame,...viewDef}=cfg.view;
  addView(id,Object.assign({
    rooms:[id],
    frame:()=>frame(show()),
    anchor:cfg.origin,   // the remembered camera moves with the room
    // the built room: for clicks on its fronts, the walk (what is in the way) and the checks
    furniture:()=>Object.assign({model,doors,P,current:cur,dims:dimsGroup,clip,foot,extra},cfg.extra?{[cfg.extra.name]:extra}:{}),
    panel,
    home:()=>setCam('persp'),
    sync,
    onDoors:syncDoorMode
  },viewDef,cfg.b3d?{b3d:()=>({parts:cur.parts,fits:cur.fits,units:cur.units,FIN,band:mats.band})}:{}));
  // what was chosen last stays through a reload, kept with the view's settings over the remembered defaults:
  // the finish (cfg.keepFin), the room's own choices (cfg.keepP: keys of P, as the layout of the bathroom)
  function keep(){
    if(cfg.keepFin)VS[id].fin=JSON.parse(JSON.stringify(FIN));
    if(cfg.keepP)VS[id].p=Object.fromEntries(cfg.keepP.map(j=>[j,P[j]]));
    if(cfg.keepFin||cfg.keepP)saveView(id);
  }
  if(cfg.keepFin&&VS[id].fin){takeFinish(VS[id].fin);applyMaterials(mats,FIN,P.Ec);dirty=true;}
  if(cfg.keepP&&VS[id].p){cfg.keepP.forEach(j=>{if(j in VS[id].p)P[j]=VS[id].p[j];});cur=fromModel(want);dirty=true;}
  // the plan changed the sizes: they come along. The room is rebuilt (when next in the scene) only if its own sizes changed;
  // otherwise it only moves — on the plan a slider moves every room at once
  modelHooks.push(()=>{const was=JSON.stringify(P);cur=fromModel(want);if(JSON.stringify(P)!==was)dirty=true;else place();sync();});

  const finDesc=()=>{const fc=finName(FIN.carcass),ff=finName(FIN.front);return fc===ff?fc:`корпус — ${fc}; фасады — ${ff}`;};
  if(cfg.layout)roomLayout(id,cfg);   // (its frame hook after the kit's: it hides what the kit shows)
  return {build,syncThick,syncIds,syncFinish,updatePanel,finDesc,keep,areas};
}

/* ---------- «Раскладка»: a room's cabinet boards on the floor, as if laid out to be put together — each piece made and put up on its
   own (the boards' u) a heap of its own, a little apart, in the order of its units (computeParts: partList's unit), in cfg.layout.rows rows (one if none).
   Everything else goes away; the boards fly down from where they stand and back. In room axes, LAY.z0 from the wall at z 0 (where the
   room's cabinets are put together, from their fronts: they stand up there), each row's middle at cfg.layout.mid() ----------
   mm: between the boards, between the heaps, between the rows (the heaps' names between them), from the wall, between a row's strip
   where its carcasses are put together and its heaps; s: the flight, seconds; late: the last board starts this far into it; see: how
   opaque a see-through board is; dim: the hovered board's dimension lines off its edges */
const LAY={gap:40,apart:300,row:450,z0:100,strip:200,s:1.4,late:.35,see:.5,dim:60};
// where a board lay in its heap, once it has gone (roomLayout): its outline on the floor
const slotMat=new THREE.LineBasicMaterial({color:0x7d8a85,transparent:true,opacity:.75});
/* where each board lies: its biggest face down; a standing one as if the cabinet were tipped back — its bottom toward the viewer, its top
   away, its face up; a flat one with its long side away. In a heap, columns of boards one behind another, the deepest first, none
   deeper than the deepest board of the cabinet. The heaps in rows as even in width as their order lets, the first by the wall.
   foot (a room with an order): u → [w, d] its carcass takes put together — its heap as wide at least (its boards in the middle), and
   in each row a strip that deep for the deepest, LAY.strip behind its heaps.
   → boards {p, o: its sides [away, across, up], L, B, t (their sizes), x, z — the middle, mm}, heaps {u, name, row, x0, x1, z1, zs: its row's
   strip [z0, z1]}, box [x0, x1, z0, z1] */
function layoutPlan(parts,units,mid,rows=1,z0=LAY.z0,foot){
  const bs=parts.map(p=>{const {s:d,t}=board(p);
    const o=t!==1?[1,t===0?2:0,t]:d[0]>=d[2]?[0,2,1]:[2,0,1];return {p,o,L:d[o[0]],B:d[o[1]],t:d[o[2]]};});
  const deep=Math.max(...bs.map(b=>b.L)),hs=[];
  // each heap on its own: its boards from its left back corner, its width and depth
  units.forEach(([u,name])=>{
    const mine=bs.filter(b=>b.p.u===u).sort((a,b)=>b.L-a.L||b.B-a.B);if(!mine.length)return;
    const cols=[];let w=0,d=0;
    mine.forEach(b=>{
      let c=cols.find(c=>c.w>=b.B&&c.d+LAY.gap+b.L<=deep);
      if(!c){c={x:cols.length?w+LAY.gap:0,w:b.B,d:-LAY.gap};cols.push(c);w=c.x+c.w;}
      b.x=c.x+b.B/2;b.z=c.d+LAY.gap+b.L/2;c.d+=LAY.gap+b.L;d=Math.max(d,b.z+b.L/2);
    });
    const fw=foot&&foot.has(u)?foot.get(u)[0]:0;if(fw>w){mine.forEach(b=>{b.x+=(fw-w)/2;});w=fw;}
    hs.push({u,name,w,d,boards:mine});
  });
  // the rows: a heap goes to the next row when the row comes nearer the even width without it
  const width=r=>r.reduce((s,h)=>s+h.w,0)+LAY.apart*(r.length-1),even=width(hs)/rows,rs=[[]];
  hs.forEach(h=>{const r=rs[rs.length-1];if(r.length&&rs.length<rows&&Math.abs(width([...r,h])-even)>Math.abs(width(r)-even))rs.push([h]);else r.push(h);});
  const boards=[],heaps=[];let z=z0,x0=Infinity,x1=-Infinity;
  rs.forEach((r,i)=>{
    let x=mid-width(r)/2;x0=Math.min(x0,x);x1=Math.max(x1,x+width(r));
    const sd=foot?Math.max(0,...r.map(h=>foot.has(h.u)?foot.get(h.u)[1]:0)):0,zs=[z,z+sd];if(sd)z+=sd+LAY.strip;
    r.forEach(h=>{h.boards.forEach(b=>{b.x+=x;b.z+=z;boards.push(b);});heaps.push({u:h.u,name:h.name,row:i,x0:x,x1:x+h.w,z1:z+h.d,zs});x+=h.w+LAY.apart;});
    z+=Math.max(...r.map(h=>h.d))+LAY.row;
  });
  return {boards,heaps,box:[x0,x1,z0,z-LAY.row]};
}
/* the dimension lines of a laid-out board: outside it, LAY.dim off its edges, at its top's height — the length by its left edge, the
   width in front of it, each with extension lines from its corners (a little past the line); whole mm */
function boardDims(m){
  const L=m.userData.lay,b=m.userData.size,d=new THREE.Group(),V=(x,y,z)=>new THREE.Vector3(x*MM,y*MM,z*MM),X=new THREE.Vector3(1,0,0),Z=new THREE.Vector3(0,0,1);
  const x=L.to.x/MM,z=L.to.z/MM,x0=x-b.B/2,x1=x+b.B/2,z0=z-b.L/2,z1=z+b.L/2,y=b.t+2,o=LAY.dim,e=o+20;
  const t=[b.L,b.B].map(v=>String(Math.round(v)));
  roomDim(d,V(x0-o,y,z0),V(x0-o,y,z1),t[0],X);
  roomDim(d,V(x0,y,z1+o),V(x1,y,z1+o),t[1],Z);
  const ext=[[x0,z0,x0-e,z0],[x0,z1,x0-e,z1],[x0,z1,x0,z1+e],[x1,z1,x1,z1+e]].flatMap(([a,b,c,f])=>[V(a,y,b),V(c,y,f)]);
  const l=new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(ext),roomDimMat);l.renderOrder=19;d.add(l);
  d.userData.of=m;d.userData.texts=t;return d;
}
// a board see-through or back: its own copies of its finish (the boards of one finish share it), as clipped as they are
function showThrough(m,on){
  if(on){const cs=new Map();m.userData.solid=m.material;m.material=m.material.map(x=>{if(!cs.has(x)){const c=x.clone();
    Object.assign(c,{clippingPlanes:x.clippingPlanes,transparent:true,opacity:LAY.see,depthWrite:false});cs.set(x,c);}return cs.get(x);});}
  else if(m.userData.solid){new Set(m.material).forEach(c=>c.dispose());m.material=m.userData.solid;delete m.userData.solid;}
  m.children.forEach(c=>{if(c.userData.band)showThrough(c,on);});   // its edge banding with it (furniture.js: partMesh)
}
/* ---------- the cabinet put together in «Раскладка» (ASSEMBLY-PLAYER.md), by its stages (the room's current.asm: furniture.js, assembly) ----------
   One timeline of segments, ASM.s seconds each, the stages in turn. A board's segment: it flies from its heap, turning, to ASM_IN out
   from its place along the way it comes (go), for ASM.fly of it, and slides in (a carcass's base, a sub-assembly's: straight to its place);
   a sub-assembly's coming in as one. A carcass is put together where it lies (behind its heap: roomLayout, asmGeo) on its base (asmLie);
   it stands up there (its order's stand: what comes after goes on it standing) or on its way to its place; then onto its place — to
   ASM_IN in front of it (the stage's go), and in. A stage's boards on the places go on where they stand. A sub-assembly is put together
   ASM_IN out from its place, raised so nothing of it goes lower than the base's outer face (standing: the carcass's bottom, the floor).
   → {n, names: each segment's, stages: [{name, t0, t1, parts: its boards}], at: Map(part → {i: its segment, u: its carcass (null: on the places), off: [mm]
   from its place where it goes on, go, lie: put together lying, moves: [{i, from, to}] — the sub-assemblies it comes in with}),
   units: Map(u → {R: standing → lying (3×3, rows), cS: the middle of its boards standing, cs: their box's corners from cS, up: its
   standing up's segment (−1: none), spot: it stands up where it is put together, put: its putting up's segment, go, low: its lowest lying
   (from cS, mm), box: [x0, x1, z0, z1] it takes there lying or standing (from cS), hy: how high it is there})} */
const ASM={s:1,fly:.7,lift:100};   // lift: mm, how high over what lies on the way a carcass goes to its place
const I3=[[1,0,0],[0,1,0],[0,0,1]],isI3=M=>M.every((r,i)=>r.every((v,j)=>Math.abs(v-(i===j))<1e-9));
const mv3=(M,v)=>M.map(r=>r[0]*v[0]+r[1]*v[1]+r[2]*v[2]),mm3=(A,B)=>A.map(r=>[0,1,2].map(j=>r[0]*B[0][j]+r[1]*B[1][j]+r[2]*B[2][j]));
const rotX=a=>{const c=Math.cos(a),s=Math.sin(a);return [[1,0,0],[0,c,-s],[0,s,c]];},rotY=a=>{const c=Math.cos(a),s=Math.sin(a);return [[c,0,s],[0,1,0],[-s,0,c]];};
// o less ASM_IN along the way g ([axis, ±1]) a board comes: where it is before it slides in
const asmPre=(o,g)=>{const p=o.slice();p['xyz'.indexOf(g[0])]-=g[1]*ASM_IN;return p;};
// how low board q goes at off o from its place in frame M (its y up; M a turn by right angles), mm
const lowAt=(M,q,o)=>{const r=M[1],j=r.findIndex(v=>Math.abs(v)>.5),k='xyz'[j];return r[j]>0?q[k+'0']+o[j]:-(q[k+'1']+o[j]);};
/* a carcass on its base (its steps' first board): standing → lying — the base's outer face (away from the other boards) down, the carcass's
   up toward the wall (−z); a base across y: as it stands (upside down: a base that is its top) */
function asmLie(steps){
  const K='xyz',b=steps[0].parts[0],rest=steps.slice(1).flatMap(s=>s.parts),j=board(b).t;   // (its thickness's axis)
  const mid=q=>(q[K[j]+'0']+q[K[j]+'1'])/2,n=[0,0,0];n[j]=rest.length&&rest.reduce((s,q)=>s+mid(q),0)/rest.length>mid(b)?-1:1;
  if(j===1)return n[1]<0?I3:[[1,0,0],[0,-1,0],[0,0,-1]];
  return [[-n[2],0,n[0]],n.map(v=>-v),[0,-1,0]];   // n → −y, y → −z, n × y → x
}
function asmTimeline(asm){
  const at=new Map(),names=[],stages=[],units=new Map(),K='xyz',seg=s=>names.push(s)-1,O=[0,0,0];
  // the steps es onto frame M of carcass u (null: the places), each board off from its place; fl: how low a sub-assembly may go in M
  const run=(es,u,M,fl,off,lie)=>es.forEach(s=>{
    if(!s.sub){const i=seg(s.parts[0].name);s.parts.forEach(q=>at.set(q,{i,u,off,go:s.base?null:s.go,lie,moves:[]}));return;}
    const o=s.go?asmPre(off,s.go):off.slice();
    const low=Math.min(...s.sub.flatMap(t=>t.parts.map(q=>Math.min(lowAt(M,q,o),t.go?lowAt(M,q,asmPre(o,t.go)):Infinity))));
    if(low<fl){const r=M[1],j=r.findIndex(v=>Math.abs(v)>.5);o[j]+=Math.sign(r[j])*(fl-low);}
    run(s.sub,u,M,fl,o,lie);
    if(o.some((v,j)=>v!==off[j])){const i=seg(s.parts[0].name+' (в сборе)');s.parts.forEach(q=>at.get(q).moves.push({i,from:o,to:off}));}
  });
  asm.stages.forEach(g=>{const t0=names.length;
    if(g.kind==='build'){
      const ps=g.steps.flatMap(s=>s.parts),lo=k=>Math.min(...ps.map(q=>q[k+'0'])),hi=k=>Math.max(...ps.map(q=>q[k+'1']));
      const R=asmLie(g.steps),cS=[...K].map(k=>(lo(k)+hi(k))/2),cs=[...Array(8)].map((_,i)=>[...K].map((k,j)=>(i>>j&1?hi(k):lo(k))-cS[j]));
      const lie=g.steps.slice(0,g.stand),x={R,cS,cs,up:-1,spot:false,put:-1,go:null};units.set(g.u,x);
      run(lie,g.u,R,Math.min(...lie.flatMap(s=>s.parts).map(q=>lowAt(R,q,O))),O,true);
      if(g.stand<g.steps.length){x.spot=true;if(!isI3(R))x.up=seg('Поднять стоймя');run(g.steps.slice(g.stand),g.u,I3,lo('y'),O,false);}
    }else if(g.kind==='install'){const x=units.get(g.u);if(!x.spot&&!isI3(x.R))x.up=seg('Поднять стоймя');x.put=seg('На место');x.go=g.go;}
    else run(g.steps,null,I3,0,O,false);
    stages.push({name:g.name,t0,t1:names.length,parts:g.kind==='install'?g.parts:g.steps.flatMap(s=>s.parts)});
  });
  units.forEach((x,u)=>{
    const es=[...at].filter(([,a])=>a.u===u&&a.lie),c1=mv3(x.R,x.cS)[1];
    x.low=Math.min(...es.flatMap(([q,a])=>[a.off,...a.go?[asmPre(a.off,a.go)]:[],...a.moves.map(m=>m.from)].map(o=>lowAt(x.R,q,o))))-c1;
    const L=x.cs.map(p=>mv3(x.R,p)),all=x.spot?[...L,...x.cs]:L,r=j=>[Math.min(...all.map(p=>p[j])),Math.max(...all.map(p=>p[j]))];
    x.box=[...r(0),...r(2)];x.hy=Math.max(...[L,...x.spot?[x.cs]:[]].map(P=>Math.max(...P.map(p=>p[1]))-Math.min(...P.map(p=>p[1]))));
  });
  return {n:names.length,names,stages,at,units};
}
// a group's boards, however deep (not in skip: the room's extras — the sanitary ware, the sink's cabinet — are no boards of its cabinets)
const boardsIn=(o,f,skip)=>{if(o===skip)return;if(o.userData.part&&o.material)f(o);o.children.forEach(c=>boardsIn(c,f,skip));};
/* «Раскладка» and «Рентген» of room id (roomKit's cfg: panel, px, mats, origin, layout). The board under the cursor in the layout (once
   every board lies) shows through — its holes, whichever face they are in — with its dimension lines; a finger: the board tapped. Off it,
   or the layout going, it is as it was. «Рентген» (VS[id].xray, kept with the view): every board see-through, standing or laid out, in
   the room's own view; the feet's pucks and pins stay as they are. The panel: buttons #px-layout, #px-xray; while laid out it has
   data-laid, and what it has no use for (.lay-off: the fronts, the walls, the cameras, the walls' colour) hides */
function roomLayout(id,cfg){
  const {panel,mats}=cfg,pq=s=>panel.querySelector('#'+cfg.px+'-'+s),fur=()=>VIEWS[id].furniture();
  // the cabinet's timeline (asmTimeline), once for each order put together (none: a room with no order)
  const tls=new WeakMap(),timeline=()=>{const a=fur().current.asm;if(a&&!tls.has(a))tls.set(a,asmTimeline(a));return a?tls.get(a):null;};
  // (a room with an order: its rows LAY.z0 in front of its cabinets — they go up there; in each, a strip its carcasses are put together on)
  const plan=()=>{const c=fur().current,tl=timeline(),foot=tl&&new Map([...tl.units].map(([u,x])=>[u,[x.box[1]-x.box[0],x.box[3]-x.box[2]]]));
    return layoutPlan(c.parts,c.units,cfg.layout.mid(),cfg.layout.rows,tl?Math.max(...c.parts.map(q=>q.z1))+LAY.z0:LAY.z0,foot);};
  const group=()=>{const m=fur().model;return m&&m.children.find(o=>o.userData.layout===true);};
  // the laid-out boards (a group in the cabinet's, made when the layout starts): each knows where it stands and where it lies
  function build(model){
    const parts=fur().current.parts,g=new THREE.Group(),seed=partSeeder(),seeds=new Map(parts.map(p=>[p,seed(p)])),{boards,heaps}=plan();
    g.userData.layout=true;g.userData.labels=[];asmReset();
    const V=(x,y,z)=>new THREE.Vector3(x*MM,y*MM,z*MM),n=boards.length;
    boards.forEach((b,i)=>{
      const p=b.p,m=partMesh(p,mats,seeds.get(p));
      // its sides turned: o[0] along z (a standing board's up away from the viewer: −z), o[1] across (x), o[2] up (y); a turn, not a
      // mirror: the way across goes with the sides' order and the way along z
      const o=b.o,sz=o[0]===1?-1:1,ax=[];ax[o[0]]=[0,0,sz];ax[o[2]]=[0,1,0];ax[o[1]]=[(((o[0]>o[1])+(o[0]>o[2])+(o[1]>o[2]))%2?-1:1)*sz,0,0];
      const q=new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(...ax.map(a=>new THREE.Vector3(...a))));
      m.userData.size={L:b.L,B:b.B,t:b.t};
      m.userData.lay={from:V((p.x0+p.x1)/2,(p.y0+p.y1)/2,(p.z0+p.z1)/2),to:V(b.x,b.t/2,b.z),q,ax,k:i/n*LAY.late};   // k: when it starts
      // its place in the heap outlined, 1 mm over the floor (shown once it has gone: layFrame)
      const c=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([x,z])=>V(x*b.B/2,0,z*b.L/2)),sl=new THREE.LineSegments(new THREE.BufferGeometry()
        .setFromPoints(c.flatMap((v,j)=>[v,c[(j+1)%4]])),slotMat);
      sl.position.copy(V(b.x,1,b.z));sl.visible=false;m.userData.slot=sl;
      g.add(m,sl);
    });
    // the heaps' names on the floor in front of them
    heaps.forEach(h=>{const s=dimLabel(h.name,.12);s.userData.name=h.name;s.position.copy(V((h.x0+h.x1)/2,20,h.z1+170));s.visible=false;
      g.add(s);g.userData.labels.push(s);});
    model.add(g);return g;
  }
  let on=false,lay=0,cam0=null;   // asked for, how far laid out (0…1), the camera before it
  VIEWS[id].laid=()=>lay>0;   // (the kit's frame hook: no top cut then)
  const smooth=e=>e*e*(3-2*e);
  /* the cabinet being put together: the timeline (asmTimeline), where each carcass is put together (asmGeo), how far (t: segments),
     going or not. Back to the start: a new layout group (a rebuilt cabinet), away from the room, the layout put away */
  const A={tl:null,geo:null,t:0,play:false},asmReset=()=>Object.assign(A,{tl:null,geo:null,t:0,play:false});
  const asmTake=()=>{if(A.tl)return true;const tl=on&&timeline();if(!tl)return false;Object.assign(A,{tl,geo:asmGeo(tl)});return true;};
  /* where each carcass is put together (mm): in the middle of its heap, its front at its row's strip's (behind the heap), its lowest on the
     floor — lying (cL: where its cS lies) and standing (cA); h: how high it goes over what lies between it and its place (the rows before) */
  function asmGeo(tl){
    const {heaps}=plan(),G=new Map();
    heaps.forEach(hp=>{const x=tl.units.get(hp.u);if(!x)return;
      const cx=(hp.x0+hp.x1)/2-(x.box[0]+x.box[1])/2,cz=hp.zs[1]-x.box[3];
      const h=ASM.lift+Math.max(0,...heaps.filter(o=>o.row<hp.row&&tl.units.has(o.u)).map(o=>tl.units.get(o.u).hy));
      G.set(hp.u,{cL:[cx,-x.low,cz],cA:[cx,-Math.min(...x.cs.map(p=>p[1])),cz],h});});
    return G;
  }
  // how far it is put together as shown (reduce: a board at its place once its segment is over); has board m left its heap (its segment started)?
  const asmT=()=>reduce?Math.floor(A.t+1e-9):A.t,asmOff=m=>{const a=A.tl&&A.tl.at.get(m.userData.part);return !!a&&asmT()>a.i;};
  /* VIEWS[id].assembly — the cabinet put together while laid out: play() — from where it is (from the start at the end), pause(), stop() —
     back to the start, seek(t) — t segments in, stages() → [{name, t0, t1}] (segments), state() → {t, n, play, step: the name of the
     segment t is in or starts (the last at the end), stage: the one that segment is in}. Not laid out: nothing to put together (false, []) */
  const api=VIEWS[id].assembly={
    play(){if(!asmTake())return false;if(A.t>=A.tl.n)A.t=0;A.play=true;return true;},
    pause(){A.play=false;},
    stop(){A.play=false;A.t=0;},
    seek(t){if(!asmTake())return false;A.t=Math.max(0,Math.min(A.tl.n,t));return true;},
    stages:()=>asmTake()?A.tl.stages.map(({name,t0,t1})=>({name,t0,t1})):[],
    state(){asmTake();const tl=A.tl,t=A.t;if(!tl)return {t,n:0,play:A.play,stage:-1,step:null};
      const k=Math.min(tl.n-1,Math.floor(t+1e-9));return {t,n:tl.n,play:A.play,stage:tl.stages.findIndex(g=>k<g.t1),step:tl.names[k]};}
  };
  /* the roadmap in the panel (#px-asm; a room with an order, while laid out): ▶/⏸, ■, the stages — each a dot on a line (a button: to its
     start), its name, its slider (its segments), under the one it is in its steps (each a button: to its start; the ones done marked, the
     one it is in or about to start too). The line under a dot fills as its stage goes,
     the dots of the stages done are filled, the one it is in marked. A slider held: it waits; let go — on, as it was. A stage under the
     cursor or in focus (its dot, its slider): its boards as they are, the others see-through (mapHl; syncSee) */
  const map=pq('asm'),ICON={play:'M2 1l9 5-9 5z',pause:'M2 1h3v10H2zM7 1h3v10H7z',stop:'M2 2h8v8H2z'};
  const svg=(k,c='')=>`<svg viewBox="0 0 12 12" class="${c}" aria-hidden="true"><path d="${ICON[k]}"/></svg>`;
  let mapTl=null,mapKey='',drag=null,lis=[],mapHl=null,mapPlay=null;
  function mapBuild(tl){
    mapTl=tl;mapKey='';lis=[];drag=null;mapHl=null;
    map.innerHTML=!tl?'':`<h3>Сборка</h3><div class="asm-ctl"><button type="button" class="asm-play" aria-label="Собрать">${svg('play','i-play')}${svg('pause','i-pause')}</button>
      <button type="button" class="asm-stop" aria-label="В начало">${svg('stop')}</button></div><ol class="asm-stages">${tl.stages.map(g=>`<li class="asm-stage">
      <span class="asm-line"><span class="asm-fill"></span></span><button type="button" class="asm-dot" aria-label="К этапу «${g.name}»"></button>
      <div class="asm-body"><div class="asm-name">${g.name}</div><input class="asm-t" type="range" min="0" max="${g.t1-g.t0}" step="any" value="0"
      aria-label="Ход этапа «${g.name}»"><ol class="asm-steps" hidden>${tl.names.slice(g.t0,g.t1).map((nm,j)=>`<li>
      <button type="button" class="asm-sub" data-k="${g.t0+j}">${nm}</button></li>`).join('')}</ol></div></li>`).join('')}</ol>`;
    if(!tl)return;
    mapPlay=map.querySelector('.asm-play');mapPlay.addEventListener('click',()=>{if(A.play)api.pause();else api.play();});
    map.querySelector('.asm-stop').addEventListener('click',()=>api.stop());
    lis=[...map.querySelectorAll('.asm-stage')].map((el,i)=>{   // (a NodeList: no map)
      const g=tl.stages[i],q=c=>el.querySelector(c),s=q('.asm-t');
      q('.asm-dot').addEventListener('click',()=>api.seek(g.t0));
      const grab=()=>{drag={s,was:A.play};api.pause();};
      const release=()=>{if(!drag||drag.s!==s)return;const w=drag.was;drag=null;if(w&&A.t<tl.n)api.play();};
      s.addEventListener('pointerdown',grab);
      s.addEventListener('input',()=>{if(!drag)grab();api.seek(g.t0+ +s.value);});
      ['pointerup','pointercancel','change'].forEach(t=>s.addEventListener(t,release));
      const hl=v=>{mapHl=v?new Set(g.parts):null;syncSee();};
      el.addEventListener('pointerenter',e=>{if(e.pointerType!=='touch')hl(true);});
      el.addEventListener('pointerleave',e=>{if(e.pointerType!=='touch')hl(false);});
      el.addEventListener('focusin',()=>hl(true));el.addEventListener('focusout',()=>hl(false));
      const subs=[...el.querySelectorAll('.asm-sub')].map(b=>{const k=+b.dataset.k;b.addEventListener('click',()=>api.seek(k));return {li:b.parentElement,k};});
      return {el,g,s,fill:q('.asm-fill'),steps:q('.asm-steps'),subs};
    });
  }
  // every frame: shown while laid out (its stages anew for a new order), as the assembly has it
  function mapSync(){
    if(!map)return;const tl=on&&asmTake()?A.tl:null;
    map.hidden=!tl;if(tl!==mapTl)mapBuild(tl);if(!tl)return;
    const st=api.state(),key=[st.t,st.play,!!drag].join();if(key===mapKey)return;mapKey=key;
    map.toggleAttribute('data-play',st.play);mapPlay.setAttribute('aria-label',st.play?'Пауза':'Собрать');
    const k=Math.min(st.n-1,Math.floor(st.t+1e-9));   // (the segment it is in or about to start: state's step)
    // each stage only when it changed (going: the one it is in)
    lis.forEach((x,i)=>{const {el,g,s,fill,steps,subs}=x,f=Math.max(0,Math.min(1,(st.t-g.t0)/(g.t1-g.t0))),now=i===st.stage;
      const key=[f,now&&k,drag&&drag.s===s].join();if(key===x.key)return;x.key=key;
      el.toggleAttribute('data-done',st.t>=g.t1);el.toggleAttribute('data-now',now);
      fill.style.height=+(f*100).toFixed(1)+'%';if(!drag||drag.s!==s)s.value=String(f*(g.t1-g.t0));
      steps.hidden=!now;subs.forEach(b=>{b.li.toggleAttribute('data-done',st.t>=b.k+1);b.li.toggleAttribute('data-now',b.k===k);});});
  }
  /* carcass x (its geo G) at t: its turn Q (3×3: standing → as it is), where its cS is (c, mm). Lying (R) until it stands up: tipped over x
     (its up from the wall up), then turned about y, its middle from where it lies to where it stands, no corner under the floor; onto
     its place: up and over (G.h) to ASM_IN in front of it for ASM.fly, then in */
  function asmFrame(x,G,t){
    const e=x.up<0?0:Math.max(0,Math.min(1,t-x.up));let Q=x.R,c=G.cL.slice();
    if(e>0){const ry=[x.R[0][1],x.R[1][1],x.R[2][1]],a=ry[2]<-.5?Math.PI/2:ry[1]<-.5?Math.PI:0,P=mm3(rotX(a),x.R),f=Math.atan2(-P[2][0],P[0][0]);
      const e1=smooth(Math.min(1,e/.6)),e2=smooth(Math.max(0,(e-.4)/.6));Q=mm3(rotY(-f*e2),mm3(rotX(a*e1),x.R));
      c=G.cL.map((v,j)=>v+(G.cA[j]-v)*smooth(e));c[1]=Math.max(c[1],-Math.min(...x.cs.map(p=>mv3(Q,p)[1])));}
    if(e>=1)Q=I3;
    if(x.put>=0&&t>x.put){const s=Math.min(1,t-x.put),pre=asmPre(x.cS,x.go);
      if(s<ASM.fly){const f=smooth(s/ASM.fly);c=c.map((v,j)=>v+(pre[j]-v)*f);c[1]+=G.h*Math.sin(Math.PI*f);}
      else{const f=smooth((s-ASM.fly)/(1-ASM.fly));c=pre.map((v,j)=>v+(x.cS[j]-v)*f);}}
    return {Q,c};
  }
  /* the boards off their heaps where the timeline has them at t (those in them: as the layout's flight has them); k: toward where they
     stand in the cabinet, as the layout goes away (0: as the timeline has them) */
  const _q1=new THREE.Quaternion(),_m4=new THREE.Matrix4(),add=(a,b)=>a.map((v,j)=>v+b[j]);
  function asmPose(g,k){
    const tl=A.tl;if(!tl)return;
    const t=asmT(),fs=new Map();
    // each carcass's frame at t, its turn as a quaternion (the places' — as they stand)
    const frame=u=>{if(!fs.has(u)){const x=tl.units.get(u),F=asmFrame(x,A.geo.get(u),t),Q=F.Q,col=j=>new THREE.Vector3(Q[0][j],Q[1][j],Q[2][j]);
      F.cS=x.cS;F.q=new THREE.Quaternion().setFromRotationMatrix(_m4.makeBasis(col(0),col(1),col(2)));fs.set(u,F);}return fs.get(u);};
    g.children.forEach(o=>{const L=o.userData.lay,a=L&&tl.at.get(o.userData.part);if(!a||t<=a.i)return;
      // where it is with its place off (mm) — in its carcass as it is, or on its place — in m
      const fr=[L.from.x/MM,L.from.y/MM,L.from.z/MM],F=a.u?frame(a.u):null,qa=F?F.q:_q1;
      const at=off=>{const p=add(fr,off),r=F?add(F.c,mv3(F.Q,p.map((v,j)=>v-F.cS[j]))):p;return new THREE.Vector3(r[0]*MM,r[1]*MM,r[2]*MM);};
      const e1=Math.min(1,t-a.i),fl=a.go?ASM.fly:1,pre=a.go?asmPre(a.off,a.go):a.off;
      if(e1<fl){const s=smooth(e1/fl);o.position.copy(L.to).lerp(at(pre),s);o.position.y+=Math.sin(Math.PI*s)*.3;o.quaternion.copy(L.q).slerp(qa,s);}
      else{
        let off=a.off;
        if(e1<1)o.position.copy(at(pre)).lerp(at(off),smooth((e1-fl)/(1-fl)));
        else{a.moves.forEach(m=>{const s=Math.min(1,t-m.i);if(s>0)off=m.from.map((v,j)=>v+(m.to[j]-v)*smooth(s));});o.position.copy(at(off));}
        o.quaternion.copy(qa);
      }
      if(k>0){o.position.lerp(L.from,smooth(k));o.quaternion.slerp(_q1,smooth(k));}
    });
  }
  /* the camera over the layout, a little from the front: over the heaps; once the cabinet is being put together (camAll: off the start,
     or going) over the strips and the cabinets' places by the wall too; back at the start — over the heaps again */
  let camAll=false;
  // what it shows (mm, [x0, x1, z0, z1])
  function layBox(all){
    const c=fur().current,{box,boards}=plan();
    if(!c.asm||!all)return [box[0],box[1],Math.min(...boards.map(b=>b.z-b.L/2)),box[3]];
    return [Math.min(box[0],...c.parts.map(q=>q.x0)),Math.max(box[1],...c.parts.map(q=>q.x1)),0,box[3]];
  }
  function layCam(){
    const [x0,x1,z0,z1]=layBox(camAll),[ox,oz]=cfg.origin().map(u=>u*MM),tv=Math.tan(camera.fov*Math.PI/360),a=camera.aspect||1;
    goal.theta=0;goal.phi=.62;goal.r=Math.max((x1-x0)*MM/2/(tv*a),(z1-z0)*MM*.7/tv)*1.2;
    goalT.set(ox+(x0+x1)/2*MM,0,oz+(z0+z1)/2*MM);shortWay();
  }
  const pressed=v=>{pq('layout').setAttribute('aria-pressed',v);panel.toggleAttribute('data-laid',v);};
  function setLayout(v){
    if(v===on)return;on=v;pressed(v);
    if(v){cam0={theta:goal.theta,phi:goal.phi,r:goal.r,t:goalT.clone()};camAll=false;layCam();}
    else if(cam0){goal.theta=cam0.theta;goal.phi=cam0.phi;goal.r=cam0.r;goalT.copy(cam0.t);shortWay();cam0=null;}
  }
  // the cabinet itself in its group (not the extras, the dimensions, the footprint, the layout); back as «Фасады» has it
  const ownParts=(m,f)=>m.children.filter(o=>o!==f.extra&&o!==f.dims&&o!==f.foot&&!o.userData.layout);
  const putBack=(m,f)=>ownParts(m,f).forEach(o=>{o.visible=!o.userData.front||VS[id].fronts!=='hidden';});
  // see-through as «Рентген» has it, and the board under the cursor; a stage of the roadmap under it: every board but its own
  function syncSee(){
    const f=fur(),m=f.model;if(!m)return;
    const g=group(),hv=g&&g.userData.hover&&g.userData.hover.userData.of,xr=view===id&&!!VS[id].xray,hl=on&&g&&mapHl;
    boardsIn(m,o=>{const v=o===hv||(hl?!hl.has(o.userData.part):xr);if(v!==!!o.userData.solid)showThrough(o,v);},f.extra);
  }
  // the layout put away: its boards' own see-through copies of the finish first
  const unlay=g=>{boardsIn(g,o=>{if(o.userData.solid)showThrough(o,false);});disposeGroup(g);};
  function hover(e){
    const g=group();if(!g)return;
    const h=e&&lay>=1&&!ownMouse()?hitAt(e):null,m=h&&h.object.userData.lay&&!asmOff(h.object)?h.object:null,was=g.userData.hover;
    if(was&&was.userData.of===m)return;
    if(was){disposeGroup(was);g.userData.hover=null;}
    if(m)g.add(g.userData.hover=boardDims(m));
    syncSee();
  }
  // every frame, after the kit's: the boards on their way; while any is off its place, the cabinet, the walls and the rest are away
  function layFrame(dt){
    const f=fur(),m=f.model;if(!m)return;
    let g=group();
    syncSee();   // (a rebuilt cabinet, the boards just laid out too; nothing see-through away from its view)
    if(view!==id){   // away from the room: put together at once; back in it, the camera as it was before the layout (showView kept the layout's)
      if(on){
        on=false;pressed(false);
        if(cam0&&camMem[id])camMem[id]={theta:cam0.theta,phi:cam0.phi,r:cam0.r,t:cam0.t.clone().sub(anchorOf(id))};
        cam0=null;
      }
      lay=0;asmReset();if(g){hover(null);unlay(g);putBack(m,f);if(wallGroup)wallGroup.visible=true;}
      return;
    }
    lay=reduce?(on?1:0):Math.max(0,Math.min(1,lay+(on?1:-1)*dt/LAY.s));
    if(!lay){asmReset();if(g){unlay(g);putBack(m,f);}return;}
    if(!g)g=build(m);   // (a rebuilt cabinet: its new group)
    ownParts(m,f).forEach(o=>{o.visible=false;});   // every frame: «Фасады» shows the fronts again
    g.children.forEach(o=>{const L=o.userData.lay;if(!L)return;const e=smooth(Math.max(0,Math.min(1,(lay-L.k)/(1-LAY.late))));
      o.position.copy(L.from).lerp(L.to,e);o.position.y+=Math.sin(Math.PI*e)*.3;o.quaternion.identity().slerp(L.q,e);});
    // the carcass being put together: on while laid out; the layout going away pauses it, its boards from where they are to their places
    if(!on)A.play=false;
    if(A.play&&lay>=1){A.t=Math.min(A.tl.n,A.t+dt/ASM.s);if(A.t>=A.tl.n)A.play=false;}
    const all=!!A.tl&&(A.t>0||A.play);if(on&&all!==camAll){camAll=all;layCam();}   // (the camera: off the start — over all of it)
    asmPose(g,1-lay);
    // a board gone from its heap: its outline there (laid out)
    g.children.forEach(o=>{if(o.userData.lay)o.userData.slot.visible=lay>=1&&asmOff(o);});
    if(g.userData.hover&&(lay<1||asmOff(g.userData.hover.userData.of)))hover(null);
    const ls=g.userData.labels;ls.forEach(s=>{s.visible=lay>.95;});
    fitLabels(g.userData.hover?ls.concat(g.userData.hover.children):ls);
    [f.extra,f.dims,f.foot,wallGroup,doorGroup,arcs].forEach(o=>{if(o)o.visible=false;});
  }
  frameHooks.push(dt=>{layFrame(dt);mapSync();});
  canvas.addEventListener('pointermove',e=>{if(e.pointerType!=='touch'&&!ptrs.size)hover(e);});
  canvas.addEventListener('pointerup',e=>{if(e.pointerType==='touch')hover(e);});
  canvas.addEventListener('pointerleave',e=>{if(e.pointerType!=='touch')hover(null);});
  pq('layout').addEventListener('click',()=>setLayout(!on));
  pq('xray').addEventListener('click',()=>{VS[id].xray=!VS[id].xray;saveView(id);pq('xray').setAttribute('aria-pressed',VS[id].xray);syncSee();});
  pq('xray').setAttribute('aria-pressed',!!VS[id].xray);
}
