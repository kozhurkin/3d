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
               cabinets as an article, a block a carcass of its units (js/b3d.js), «Для раскроя (.b3d)» (#px-b3dCut) — the same
               without blocks, «Деталировка (.csv)» (#px-csvFile) — the cut list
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
// the finishes' buttons: swap the carcass and the fronts, tie them (a closed chain) or not (a broken one)
const FIN_SVG=d=>`<svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.6" `
  +`stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`;
const FIN_SWAP_SVG=FIN_SVG('M5 2v11M2 10l3 3 3-3M11 14V3M8 6l3-3 3 3');
const FIN_CHAIN='M7 4.5l1.3-1.3a2.5 2.5 0 013.5 3.5L10.5 8M9 11.5l-1.3 1.3a2.5 2.5 0 01-3.5-3.5L5.5 8';
const FIN_LINK_SVG=FIN_SVG(FIN_CHAIN+'M6.5 9.5l3-3'),FIN_UNLINK_SVG=FIN_SVG(FIN_CHAIN);

function roomKit(id,cfg){
  const {P,FIN,mats,px,panel}=cfg,q=s=>panel.querySelector(s),pq=s=>q('#'+px+'-'+s);
  const groups=cfg.groups||['carcass','front'],shown=cfg.shown||(()=>true);
  // the sizes as chosen: P has them as they fit the walls now
  const wish=cfg.wish||[],want={},takeWant=()=>wish.forEach(k=>{want[k]=P[k];});
  takeWant();
  // the parts as the sizes make them; with edge banding (mats.band) each LDSP board knows its banded edges (furniture/parts.js: bandEdges)
  const fromModel=w=>{const c=cfg.fromModel(w);if(mats.band)bandEdges(c.parts);return c;};
  let cur=fromModel(want);

  /* ---------- the room in the scene: built when it is on screen and something changed ---------- */
  let model=null,doors=[],extra=null,dimsGroup=null,foot=null,dirty=true;
  let layout=null;   // its «Раскладка» (cfg.layout: roomLayout, made last)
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
    /* «Фурнитура» (a room with it in its panel): the fittings in the boards, or — off — the holes they go in (not the laid-out boards'); the
       fronts off — what held them on from the carcass (userData.offFront: buildParts) off too, its holes instead */
    const fo=!pq('tFits')||V.fits!==false;
    model.children.forEach(o=>{if(!o.userData.layout)boardsIn(o,b=>b.children.forEach(c=>{const u=c.userData,s=fo&&!(u.offFront&&!on);
      if(u.fit)c.visible=s;else if(u.hole)c.visible=!s;}));});
  }
  // every frame: built when in the scene (its view, or the plan with «Шкафы») and changed; in a flight it sinks into the floor
  // or rises out of it; the doors swing wherever they are seen
  frameHooks.push((dt,ease)=>{
    const on=view===id,s=presence(id),V=VS[id];
    if(dirty&&(on||s>.001))build();
    if(!model)return;
    model.visible=s>.001;model.position.y=-(1-s)*(P.H*MM+.1);
    // on the plan it is cut at the walls' height (its top plane goes down with it in a flight), in «Следы» its footprint shows
    // (laid out: not cut — a carcass put together goes up)
    const fc=furnCut(id);clip[1].constant=layout&&layout.laid()?100:fc.c+model.position.y;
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
  const toggles=Object.assign({dims:pq('tDims'),walls:pq('tWall')},pq('tFits')&&{fits:pq('tFits')});
  Object.entries(toggles).forEach(([k,el])=>el.addEventListener('change',e=>{VS[id][k]=e.target.checked;applyVisibility();saveView(id);}));

  /* ---------- finishes: basic swatches, active & recent catalog decors, EGGER catalog tile, own colour ---------- */
  fillPalette(panel,px);
  // the room's finishes with the catalog there: one with a code (the default, a kept one) — the catalog's decor of its code (liveFin)
  groups.forEach(g=>{if(FIN[g])FIN[g]=liveFin(FIN[g]);});
  const palette=[...panel.querySelectorAll('[data-basic]')];
  const catTiles=[...panel.querySelectorAll('[data-catalog]')];
  const recentBox=panel.querySelector('[data-recent-box]');
  const recentWrap=recentBox&&recentBox.querySelector('[aria-label="Выбранные и недавние"]');
  palette.forEach(b=>{const t=document.createElement('span');t.className='tags';b.appendChild(t);});
  const sameFin=(b,f)=>{const o=basicOf(f);return !!o&&o.id===b.dataset.basic;};
  const tags=pick=>groups.filter(g=>shown(g)&&pick(finOf(FIN,g))).map(g=>`<b>${FIN_TAG[g]}</b>`).join('');
  // the carcass and the fronts tied (finLink): one decor on both, set together; the carcass or the fronts alone (the menus) unties them;
  // finLast — the one picked last
  let finLink=false,finLast='front';
  const oneOf=w=>w==='carcass'||w==='front';
  const ralGroups=groups.filter(g=>RAL_WHERE.includes(g));   // a RAL colour's groups: its catalog and its recent swatch's menu
  const activeRecentKeys=()=>{
    const a=[];
    groups.filter(shown).forEach(g=>{const k=recentKeyOfFinish(finOf(FIN,g));if(k&&!a.includes(k))a.push(k);});
    return a;
  };
  // the catalog's tags on its cards: each group's decor/RAL id found once — the finishes do not change while it is open (a pick closes it)
  const openCatalog=(where='both',cat,kind='egger')=>{
    if(finLink&&oneOf(where))where='both';   // a tied row: the catalog starts on both
    const keyOf=kind==='ral'?ralIdOfFinish:eggerDecorIdOfFinish;
    const idOf=new Map(groups.map(g=>[finOf(FIN,g),keyOf(finOf(FIN,g))]));
    openDecorModal({kind,cat,where,groups:kind==='ral'?ralGroups:groups,keepIds:activeRecentKeys(),
      finTags:ids=>tags(f=>ids.includes(idOf.get(f))),onPick:setFinish});
  };
  const words=groups.map(g=>FIN_WORD[g]);
  const pickTitle=`Клик — весь шкаф. Правая кнопка или долгое нажатие — только ${words.slice(0,-1).join(', ')} или ${words[words.length-1]}`;
  let roomSlots=[],renderedKey='',liveCustomIdx=-1;
  function placeSlot(k,keepSet,asLiveCustom,rank){
    const existing=roomSlots.indexOf(k);
    if(existing>=0){if(asLiveCustom)liveCustomIdx=existing;return;}
    // while dragging the colour picker, update its single live slot in place instead of filling all 6 slots
    if(asLiveCustom&&liveCustomIdx>=0&&liveCustomIdx<roomSlots.length&&isCustomKey(roomSlots[liveCustomIdx])&&!keepSet.has(roomSlots[liveCustomIdx])){
      roomSlots[liveCustomIdx]=k;return;
    }
    if(roomSlots.length<RECENT_MAX){
      roomSlots.push(k);
      if(asLiveCustom)liveCustomIdx=roomSlots.length-1;
      return;
    }
    const victim=evictSlot(roomSlots,keepSet,rank);
    roomSlots[victim]=k;
    if(asLiveCustom)liveCustomIdx=victim;
  }
  function renderRecent(){
    if(!recentBox||!recentWrap)return;
    const active=activeRecentKeys(),keep=new Set(active),st=readRecentState(),rank=x=>st.lru.indexOf(x);
    active.forEach(k=>placeSlot(k,keep,isCustomKey(k),rank));
    st.slots.forEach(k=>placeSlot(k,keep,false,rank));
    recentBox.hidden=!roomSlots.length;
    if(!roomSlots.length){recentWrap.innerHTML='';renderedKey='';return;}
    const key=roomSlots.join('|');
    if(key!==renderedKey){
      renderedKey=key;
      recentWrap.innerHTML=roomSlots.map(k=>{
        const m=recentCardMeta(k);if(!m)return '';
        return '<button type="button" data-recent-id="'+escHtml(k)+'" aria-pressed="false">'+
          swatchHtml('span','sw',recentFinishOf(k))+
          '<span>'+escHtml(m.name)+'<br><small>'+escHtml(m.code)+'</small></span>'+
          '<span class="tags"></span></button>';
      }).join('');
      recentWrap.querySelectorAll('[data-recent-id]').forEach(b=>{
        const k=b.dataset.recentId;
        b.title=pickTitle;
        bindPick(b,()=>recentFinishOf(k),(f,w)=>{pushRecentDecor(k,activeRecentKeys());setFinish(f,w);},isRalKey(k)?ralGroups:groups);
      });
    }
    recentWrap.querySelectorAll('[data-recent-id]').forEach(b=>{
      const tg=tags(f=>recentKeyOfFinish(f)===b.dataset.recentId);
      b.setAttribute('aria-pressed',String(Boolean(tg)));
      b.querySelector('.tags').innerHTML=tg;
    });
  }
  onRecentDecors(renderRecent);
  function syncFinish(){
    palette.forEach(b=>{
      const t=tags(f=>sameFin(b,f));
      b.setAttribute('aria-pressed',!!t);
      b.querySelector('.tags').innerHTML=t;
    });
    renderRecent();
    const fnEl=pq('finNow'),tie=g=>finLink&&oneOf(g)?' tied':'';
    const same=JSON.stringify(FIN.carcass)===JSON.stringify(FIN.front);
    fnEl.innerHTML=groups.filter(g=>FIN_LABEL[g]).map(g=>
      `<span${tie(g)&&' class="tied"'}>${FIN_LABEL[g]}</span><button type="button" class="fin-row${tie(g)}" data-fin-pick="${g}" `
      +`title="Выбрать декор или цвет">${finSwatchHtml(FIN[g])}<span>${escHtml(finName(FIN[g]))}</span></button>`
    ).join('')+(cfg.finNowTail?cfg.finNowTail():'')
      // beside the carcass and the fronts: swap their decors; tie them (a bracket at their rows, lit when tied; tied — a frame round both)
      +`<div class="fin-acts${finLink?' on':''}"><button type="button" data-fin-swap${same||finLink?' disabled':''} `
      +`title="Поменять местами декоры корпуса и фасадов">${FIN_SWAP_SVG}</button>`
      +`<button type="button" data-fin-link aria-pressed="${finLink}" title="${finLink
        ?'Корпус и фасады назначаются вместе. Нажмите — назначать раздельно'
        :'Сделать одинаковыми: последний выбранный декор — на корпус и фасады, дальше они назначаются вместе'}">`
      +`${finLink?FIN_LINK_SVG:FIN_UNLINK_SVG}</button></div>`+(finLink?'<i class="fin-tie" aria-hidden="true"></i>':'');
    fnEl.querySelector('[data-fin-swap]').addEventListener('click',()=>{
      [FIN.carcass,FIN.front]=[FIN.front,FIN.carcass];finLast=finLast==='carcass'?'front':'carcass';finChanged();
    });
    fnEl.querySelector('[data-fin-link]').addEventListener('click',()=>{
      finLink=!finLink;if(finLink)setFinish(FIN[finLast],'both');else finChanged();
    });
    const pickAt=g=>{const f=finOf(FIN,g);
      const rid=ralIdOfFinish(f);if(rid)return openCatalog(g,RAL_BY_ID[rid].group,'ral');   // at its colour's group, as a decor at its category
      const cid=eggerDecorIdOfFinish(f);openCatalog(g,cid&&eggerCatOf(EGGER.decors[cid])||'wood','egger');};
    fnEl.querySelectorAll('[data-fin-pick]').forEach(b=>b.addEventListener('click',()=>pickAt(b.dataset.finPick)));
    const tieEl=fnEl.querySelector('.fin-tie');if(tieEl)tieEl.addEventListener('click',()=>pickAt('front'));   // between the tied rows
    if(cfg.afterSyncFinish)cfg.afterSyncFinish();
  }
  // a plain click paints the carcass and the fronts; other groups change only through the menu; the carcass or the fronts alone unties them
  function setFinish(f,where){
    if(oneOf(where)){finLink=false;finLast=where;}
    if(where==='both'){FIN.carcass=Object.assign({},f);FIN.front=Object.assign({},f);}else FIN[where]=Object.assign({},f);
    finChanged();
  }
  function finChanged(){
    applyMaterials(mats,FIN,P.Ec);syncFinish();updatePanel();keep();
    dirty=true;   // the panels are cut anew from the new decor's picture (its size: boxGeo)
  }
  palette.forEach(b=>{b.title=pickTitle;bindPick(b,()=>basicFin(BASIC_DECORS.find(o=>o.id===b.dataset.basic)),setFinish,groups);});
  catTiles.forEach(b=>b.addEventListener('click',()=>openCatalog('both',undefined,b.dataset.catalog)));
  // own colour: paints live on input (updating a single slot in place), commits to recent history on change
  let ccWhere='both';
  const ccInput=pq('uniColor');
  ccInput.addEventListener('click',()=>{if(!ccInput.dataset.keep)ccWhere='both';delete ccInput.dataset.keep;liveCustomIdx=-1;});
  pq('ccCard').addEventListener('contextmenu',e=>{e.preventDefault();openCtx(e.clientX,e.clientY,w=>{ccWhere=w;ccInput.dataset.keep='1';liveCustomIdx=-1;ccInput.click();},groups);});
  ccInput.addEventListener('input',e=>{
    const c=e.target.value.toUpperCase();
    setFinish({type:'uni',color:c,name:'Свой цвет '+c},ccWhere);
  });
  ccInput.addEventListener('change',e=>{
    const c=e.target.value.toUpperCase();
    liveCustomIdx=-1;
    pushRecentDecor(c,activeRecentKeys());
  });
  // contrast of the end faces and joint lines
  const syncEc=()=>{pq('Ec').value=P.Ec;pq('oEc').textContent=P.Ec+'%';};
  pq('Ec').addEventListener('input',e=>{P.Ec=+e.target.value;applyContrast(mats,FIN,P.Ec);syncEc();});

  /* ---------- cut list ---------- */
  const matName=m=>{if(cfg.matName){const r=cfg.matName(m);if(r)return r;}if(m==='back')return 'ХДФ 4';
    const f=finOf(FIN,m);return `${finBoard(f)} ${m==='front'?(P.TF||16):(P.T||16)} · `+finName(f);};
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
      +(cur.FL>0?(F=>`<span>${F.many} ${F.spec}: ${cur.feet.length} шт</span>`)(FITTINGS[((cur.fits||[]).find(f=>FITTINGS[f.id].feet)||{id:'foot'}).id]):'');
    pq('csv').value='Деталь;Материал;Длина;Ширина;Толщина;Кол-во\n'+rows.map(r=>[r.name,matName(r.mat),r.L,r.B,r.t,r.n].join(';')).join('\n');
  }
  pq('copy').addEventListener('click',()=>{const ta=pq('csv');copyText(ta,ta.value,pq('copied'),'Скопировано');});

  /* ---------- settings to start with: in this browser, or as a code for the chat ----------
     the cabinets and their finishes; the sizes of the plan are left out, the view settings are remembered by themselves */
  const KEY='apt-'+id+'-v2';
  const getState=()=>{const p=Object.assign({},P,want);cfg.fromPlan.forEach(k=>delete p[k]);return {P:p,FIN:JSON.parse(JSON.stringify(FIN)),LINK:finLink};};
  const FACTORY=JSON.stringify(getState());
  function takeFinish(fin){
    const okF=f=>f&&(f.type==='uni'||(f.type==='wood'&&DECORS[f.decor]));
    if(fin&&okF(fin.carcass)&&okF(fin.front)){FIN.carcass=fin.carcass;FIN.front=fin.front;if(cfg.takeFin)cfg.takeFin(fin,okF);
      groups.forEach(g=>{if(FIN[g])FIN[g]=liveFin(FIN[g]);});}
  }
  function applyState(s){
    if(s.P)Object.assign(P,s.P);takeWant();
    takeFinish(s.FIN);finLink=!!s.LINK;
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

  /* ---------- the files (cfg.b3d): the button «Скачать», its menu — the cabinets → Bazis-Mebelshchik (js/b3d.js; for cutting — without
     blocks), the cut list → .csv.
     The menu closes on a pick, Esc (the focus back on the button), Tab, a press elsewhere; ↑ ↓ go through it ---------- */
  if(cfg.b3d){
    const dl=pq('dl'),menu=pq('dlMenu'),msg=pq('dlMsg'),items=[pq('b3d'),pq('b3dCut'),pq('csvFile')];
    const shut=(back)=>{if(menu.hidden)return;menu.hidden=true;dl.setAttribute('aria-expanded','false');if(back)dl.focus();};
    dl.addEventListener('click',()=>{if(!menu.hidden)return shut(false);menu.hidden=false;dl.setAttribute('aria-expanded','true');items[0].focus();});
    menu.addEventListener('keydown',e=>{
      const i=items.indexOf(document.activeElement);
      if(e.key==='Escape'){e.preventDefault();shut(true);}
      else if(e.key==='Tab')shut(false);
      else if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();items[(i+(e.key==='ArrowDown'?1:items.length-1))%items.length].focus();}
    });
    document.addEventListener('pointerdown',e=>{if(!menu.hidden&&!dl.parentElement.contains(e.target))shut(false);});
    // the article: with blocks (its carcasses, its doors opening), or for cutting — without them (flat: CUTTING.md)
    [[items[0],'',false],[items[1],' — раскрой',true]].forEach(([el,tail,flat])=>el.addEventListener('click',()=>{
      shut(true);if(dl.getAttribute('aria-busy')==='true')return;
      dl.setAttribute('aria-busy','true');msg.textContent='Готовлю файл…';
      const name=b3dName(id)+tail+'.b3d',fail=e=>{console.error(e);msg.textContent='Не удалось собрать файл';};
      b3dThumb(id).then(thumb=>b3dRoom(id,{flat,...(thumb?{thumb}:{})})).then(u8=>{saveFile(u8,name);msg.textContent='Сохранено: '+name;},fail)
        .finally(()=>dl.removeAttribute('aria-busy'));
    }));
    // the cut list as the panel has it (its CSV: «;», Excel's way here), UTF-8 with the BOM so Excel reads the Cyrillic
    items[2].addEventListener('click',()=>{shut(true);const name=b3dName(id)+'.csv';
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
    persp:()=>cfg.cam.views(1).persp.slice(0,2),   // (its camera's angles there, [theta, phi]: a picture of its boards — boardSnap)
    sync,
    onDoors:syncDoorMode
  },viewDef,{sun:()=>layout&&layout.sun()||viewDef.sun()},cfg.b3d?{b3d:()=>({parts:cur.parts,fits:cur.fits,units:cur.units,FIN,band:mats.band})}:{}));
  // what was chosen last stays through a reload, kept with the view's settings over the remembered defaults:
  // the finish (cfg.keepFin), the room's own choices (cfg.keepP: keys of P, as the layout of the bathroom)
  function keep(){
    if(cfg.keepFin){VS[id].fin=JSON.parse(JSON.stringify(FIN));VS[id].finLink=finLink;}
    if(cfg.keepP)VS[id].p=Object.fromEntries(cfg.keepP.map(j=>[j,P[j]]));
    if(cfg.keepFin||cfg.keepP)saveView(id);
  }
  if(cfg.keepFin&&VS[id].fin){takeFinish(VS[id].fin);finLink=!!VS[id].finLink;applyMaterials(mats,FIN,P.Ec);dirty=true;}
  if(cfg.keepP&&VS[id].p){cfg.keepP.forEach(j=>{if(j in VS[id].p)P[j]=VS[id].p[j];});cur=fromModel(want);dirty=true;}
  // the plan changed the sizes: they come along. The room is rebuilt (when next in the scene) only if its own sizes changed;
  // otherwise it only moves — on the plan a slider moves every room at once
  modelHooks.push(()=>{const was=JSON.stringify(P);cur=fromModel(want);if(JSON.stringify(P)!==was)dirty=true;else place();sync();});

  const finDesc=()=>{const fc=finName(FIN.carcass),ff=finName(FIN.front);return fc===ff?fc:`корпус — ${fc}; фасады — ${ff}`;};
  if(cfg.layout)layout=roomLayout(id,cfg);   // (its frame hook after the kit's: it hides what the kit shows)
  return {build,syncThick,syncIds,syncFinish,updatePanel,finDesc,keep,areas};
}

/* ---------- «Раскладка»: a room's cabinet boards on the floor, as if laid out to be put together — each piece made and put up on its
   own (the boards' u) a heap of its own, a little apart, in the order of its units (computeParts: partList's unit), in cfg.layout.rows rows (one if none).
   The cabinet's dimension lines, its footprint and the doors' swings go away, the walls, the doors and what goes with them (the
   room's extra) stay as the room has them; the boards fly down from where they stand and back. In room axes, LAY.z0 from the wall at z 0 (where the
   room's cabinets are put together, from their fronts: they stand up there), each row's middle at cfg.layout.mid() ----------
   mm: between the boards, between the heaps, between the rows (the heaps' names between them), from the wall, between a row's strip
   where its carcasses are put together and its heaps; s: the flight, seconds; late: the last board starts this far into it; see: how
   opaque a see-through board is; dim: the hovered board's dimension lines off its edges; ink: its name on its heap's label (a second line);
   fit: between a heap's boards and what else lies in it in front of them (layoutPlan: fit); shown: how far laid out the heaps' names (and
   what else lies in them: ext's) show; cam: the part of the view's half what the camera over the layout shows takes; name: a heap's name
   in front of it (its middle); glide: seconds the camera takes to where the extension has it look (ext.cam); small: a shot hardly off
   where it looks (radians; of the distance) — the extension does not wait for it (moving) */
const LAY={gap:40,apart:300,row:450,z0:100,strip:200,s:1.4,late:.35,see:.5,dim:60,ink:'#626b66',fit:100,shown:.95,cam:.92,name:170,glide:.5,small:.05};
/* where each board lies: its biggest face down; a standing one as if the cabinet were tipped back — its bottom toward the viewer, its top
   away, its face up; a flat one with its long side away. In a heap, columns of boards one behind another, the deepest first, none
   deeper than the deepest board of the cabinet. The heaps in rows as even in width as their order lets, the first by the wall.
   foot (roomLayout's ext: its carcasses put together where they lie): u → [w, d] its carcass takes put together — its heap as wide at least (its boards in the middle), and
   in each row a strip that deep for the deepest, LAY.strip behind its heaps. fit (roomLayout's ext: the fittings that come with each carcass):
   u → [w, d] what else lies in its heap — in front of its boards, LAY.fit off them, in its middle (the heap as wide at least). close: no
   strip in the rows after the first (the heaps close to the row before — room for the carcasses only while they are put together).
   → boards {p, o: its sides [away, across, up], ax: its turn, L, B, t (their sizes), x, z — the middle, mm}, heaps {u, name, row, x0, x1, z1, zs: its row's
   strip [z0, z1], fit: [x0, z0] where that lies (its left back corner; none: null)}, box [x0, x1, z0, z1] */
// how board p lies laid out: o — its sides [away, across, up]; L, B, t — their sizes (a standing board: its height away)
const layDims=p=>{const {s:d,t}=board(p),o=t!==1?[1,t===0?2:0,t]:d[0]>=d[2]?[0,2,1]:[2,0,1];return {o,L:d[o[0]],B:d[o[1]],t:d[o[2]]};};
function layoutPlan(parts,units,mid,rows=1,z0=LAY.z0,foot,fit,close){
  const bs=parts.map(p=>{const {o}=layDims(p),d=board(p).s;
    // its sides turned (ax: where its x, y, z go): o[0] along z (a standing board's up away from the viewer: −z), o[1] across (x), o[2]
    // up (y); a turn, not a mirror: the way across goes with the sides' order and the way along z
    const sz=o[0]===1?-1:1,ax=[];ax[o[0]]=[0,0,sz];ax[o[2]]=[0,1,0];ax[o[1]]=[(((o[0]>o[1])+(o[0]>o[2])+(o[1]>o[2]))%2?-1:1)*sz,0,0];
    return {p,o,ax,L:d[o[0]],B:d[o[1]],t:d[o[2]]};});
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
    const F=fit&&fit.get(u),fw=Math.max(foot&&foot.has(u)?foot.get(u)[0]:0,F?F[0]:0);if(fw>w){mine.forEach(b=>{b.x+=(fw-w)/2;});w=fw;}
    hs.push({u,name,w,d:F?d+LAY.fit+F[1]:d,F:F&&[(w-F[0])/2,d+LAY.fit],boards:mine});
  });
  // the rows: a heap goes to the next row when the row comes nearer the even width without it
  const width=r=>r.reduce((s,h)=>s+h.w,0)+LAY.apart*(r.length-1),even=width(hs)/rows,rs=[[]];
  hs.forEach(h=>{const r=rs[rs.length-1];if(r.length&&rs.length<rows&&Math.abs(width([...r,h])-even)>Math.abs(width(r)-even))rs.push([h]);else r.push(h);});
  const boards=[],heaps=[];let z=z0,x0=Infinity,x1=-Infinity;
  rs.forEach((r,i)=>{
    let x=mid-width(r)/2;x0=Math.min(x0,x);x1=Math.max(x1,x+width(r));
    const sd=foot&&!(close&&i)?Math.max(0,...r.map(h=>foot.has(h.u)?foot.get(h.u)[1]:0)):0,zs=[z,z+sd];if(sd)z+=sd+LAY.strip;
    r.forEach(h=>{h.boards.forEach(b=>{b.x+=x;b.z+=z;boards.push(b);});heaps.push({u:h.u,name:h.name,row:i,x0:x,x1:x+h.w,z1:z+h.d,zs,fit:h.F?[x+h.F[0],z+h.F[1]]:null});x+=h.w+LAY.apart;});
    z+=Math.max(...r.map(h=>h.d))+LAY.row;
  });
  return {boards,heaps,box:[x0,x1,z0,z-LAY.row]};
}
/* the dimension lines of a laid-out board: outside it, LAY.dim off its edges, at its top's height — the length by its left edge, the
   width in front of it, each with extension lines from its corners (a little past the line); whole mm */
function boardDims(m){
  const L=m.userData.lay,b=m.userData.size,d=new THREE.Group(),V=(x,y,z)=>new THREE.Vector3(x*MM,y*MM,z*MM),X=new THREE.Vector3(1,0,0),Z=new THREE.Vector3(0,0,1);
  const x=m.position.x/MM,z=m.position.z/MM,x0=x-b.B/2,x1=x+b.B/2,z0=z-b.L/2,z1=z+b.L/2,y=b.t+2,o=LAY.dim,e=o+20;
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
  m.children.forEach(c=>{if(c.userData.band)showThrough(c,on);});   // its edge banding with it (furniture/parts.js: partMesh)
}
// a group's boards, however deep (not in skip: the room's extras — the sanitary ware, the sink's cabinet — are no boards of its cabinets)
const boardsIn=(o,f,skip)=>{if(o===skip)return;if(o.userData.part&&o.material)f(o);o.children.forEach(c=>boardsIn(c,f,skip));};
/* the boards of o (boardsIn), found once — for what looks every frame (syncSee): its boards stay as they are once it is in the model (a
   cabinet's groups: buildParts; a layout's: put in the model whole) */
const boardsOf=new WeakMap(),boardList=o=>{let r=boardsOf.get(o);if(!r){r=[];boardsIn(o,b=>r.push(b));boardsOf.set(o,r);}return r;};
/* «Раскладка» and «Рентген» of room id (roomKit's cfg: panel, px, mats, origin, layout). The board under the cursor in the layout (once
   every board lies) shows through — its holes, whichever face they are in — with its dimension lines; a finger: the board tapped. Off it,
   or the layout going, it is as it was. «Рентген» (VS[id].xray, kept with the view): every board see-through, standing or laid out, in
   the room's own view; the feet's pucks and pins stay as they are. The panel: buttons #px-layout, #px-xray; while laid out it has
   data-laid, and what it has no use for (.lay-off: the fronts, the walls' switches — as set before it, the cameras, the walls' colour) hides.
   cfg.layout.ext(id, layout) — what else goes on in it (the cabinet put together: assembly.attach), asked at its own points (ext below).
   → {laid() — any of it out of the cabinet (roomKit: no top cut then), sun() — the view's sun then (laySun; null: the room's own)} */
function roomLayout(id,cfg){
  const {panel,mats}=cfg,pq=s=>panel.querySelector('#'+cfg.px+'-'+s),fur=()=>VIEWS[id].furniture();
  let on=false,lay=0,cam0=null,sp=0;   // asked for, how far laid out (0…1), the camera before it, how far spread (0…1)
  /* (its carcasses put together where they stand — ext's foot: its rows z0 in front of its cabinets (cfg.layout.z0; none: LAY.z0); in
     each, a strip they are put together on — spread; not: the rows after the first close to the one before, no strip in them) */
  const plan=(spread=true)=>{const c=fur().current,foot=ext&&ext.foot(),fit=ext&&ext.fit&&ext.fit(),z0=cfg.layout.z0??LAY.z0;
    return layoutPlan(c.parts,c.units,cfg.layout.mid(),cfg.layout.rows,foot?Math.max(...c.parts.map(q=>q.z1))+z0:z0,foot,fit,!spread);};
  const group=()=>{const m=fur().model;return m&&m.children.find(o=>o.userData.layout===true);};
  // what the extension is given (assembly: api.js, attach); none — the layout on its own
  const ext=cfg.layout.ext?cfg.layout.ext(id,{on:()=>on,lay:()=>lay,mats,current:()=>fur().current,plan,el:pq,moving:()=>!!glide&&!glide.small,
    spread:()=>sp,walls,eye}):null;
  // the scene's walls, whole, in the room's axes (mm): [{lo, hi}] — their boxes' corners
  function walls(){const [ox,oz]=cfg.origin();return wallParts.map(w=>({lo:[w.box[0]-ox,w.b/MM,w.box[2]-oz],hi:[w.box[1]-ox,w.t/MM,w.box[3]-oz]}));}
  // the camera aimed on points pts (mm) from theta, phi as a shot has it (aimAt): [what it looks at, where it is] (mm, the room's axes)
  function eye(pts,theta,phi){const {r,T}=aimAt(pts,theta,phi,false),[ox,oz]=cfg.origin(),s=Math.sin(phi),at=[T.x/MM-ox,T.y/MM,T.z/MM-oz];
    return [at,[at[0]+r/MM*s*Math.sin(theta),at[1]+r/MM*Math.cos(phi),at[2]+r/MM*s*Math.cos(theta)]];}
  /* the laid-out boards (a group in the cabinet's, made when the layout starts): each knows where it stands and where it lies (spread:
     plan; close — each heap shift (userData.shift: its carcass → m) nearer: k of it, −1…0, layFrame; heapAt(o) — where board o lies in
     its heap now) */
  function build(model){
    const parts=fur().current.parts,g=new THREE.Group(),seed=partSeeder(),seeds=new Map(parts.map(p=>[p,seed(p)])),{boards,heaps}=plan();
    const near=new Map(plan(false).boards.map(b=>[b.p,b])),shift=new Map();
    boards.forEach(b=>{const c=near.get(b.p);if(!shift.has(b.p.u))shift.set(b.p.u,new THREE.Vector3((b.x-c.x)*MM,0,(b.z-c.z)*MM));});
    g.userData.layout=true;g.userData.labels=[];g.userData.shift=shift;g.userData.k=-1;
    g.userData.heapAt=o=>{const L=o.userData.lay.to,d=shift.get(o.userData.part.u);return d?L.clone().addScaledVector(d,g.userData.k):L;};
    const V=(x,y,z)=>new THREE.Vector3(x*MM,y*MM,z*MM),n=boards.length;
    boards.forEach((b,i)=>{
      const p=b.p,m=partMesh(p,mats,seeds.get(p));
      const ax=b.ax,q=new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(...ax.map(a=>new THREE.Vector3(...a))));
      m.userData.size={L:b.L,B:b.B,t:b.t};
      m.userData.lay={from:V((p.x0+p.x1)/2,(p.y0+p.y1)/2,(p.z0+p.z1)/2),to:V(b.x,b.t/2,b.z),q,ax,k:i/n*LAY.late};   // k: when it starts
      g.add(m);
    });
    // the heaps' names on the floor in front of them
    heaps.forEach(h=>{const s=dimLabel(h.name,.12);s.userData.name=h.name;s.userData.u=h.u;s.position.copy(V((h.x0+h.x1)/2,20,h.z1+LAY.name));s.visible=false;
      s.userData.base=s.position.clone();g.add(s);g.userData.labels.push(s);});
    if(ext)ext.built(g);
    model.add(g);return g;
  }
  const smooth=e=>e*e*(3-2*e);
  /* the camera over the layout, a little from the front: over the heaps; while the extension is busy (ext.busy: the cabinet being put
     together) over the cabinet's place by the wall too; not — over the heaps again. Where the extension has it look then (ext.cam: a
     shot — {pts, theta, phi}) — there (aim), on its way over LAY.glide (glide: {from, to, e: how far, small: hardly off it — LAY.small: the
     extension does not wait for it}); not following (false) — left as
     it is; camKey: what it was last put by (the shot, or busy; null: nothing — left as it was), camAsp: the frame's proportions then (a
     shot put anew in other ones: record.js — a video's frame) */
  let camAll=false,camKey=false,camAsp=0,glide=null;
  // what it shows (mm, [x0, x1, z0, z1])
  function layBox(all){
    const c=fur().current,{box,boards}=plan(all);
    if(!all)return [box[0],box[1],Math.min(...boards.map(b=>b.z-b.L/2)),box[3]];
    return [Math.min(box[0],...c.parts.map(q=>q.x0)),Math.max(box[1],...c.parts.map(q=>q.x1)),0,box[3]];
  }
  /* the camera there: from the front (theta 0) at LAY_PHI, as near as takes in every point of it — its box's corners on the floor, its
     heaps' names in front (as far again past them; all: the cabinet's top too, as high as it stands) — within LAY.cam of the view's half each way,
     in the middle of it both ways. A point v seen at its depth v·F over the camera's place P, off the middle by (v−P)·U up, (v−P).x across:
     each bound on P linear: the nearest P (most along F) they let, there with the points in the middle of the screen both ways, mm */
  const LAY_PHI=.62;
  function layCam(){
    const [x0,x1,z0,z1]=layBox(camAll),c=fur().current,cb=[0,2].map(j=>[Math.min(...c.parts.map(q=>q['xyz'[j]+'0'])),Math.max(...c.parts.map(q=>q['xyz'[j]+'1']))]);
    const top=Math.max(...c.parts.map(q=>q.y1)),zn=z1+2*LAY.name;
    aim([[x0,0,z0],[x1,0,z0],[x0,0,zn],[x1,0,zn],...camAll?[0,1].flatMap(i=>[0,1].map(k=>[cb[0][i],top,cb[1][k]])):[]],0,LAY_PHI,true);
  }
  /* the camera from theta (round from the front), phi on points pts (mm, the layout's) as layCam has it: in the scene turned by −theta
     about y it is from the front; looking at the floor (floor), else at the depth of the points' middle (it turns about what it shows;
     not under the floor); soft — there over LAY.glide (glideOn), from where it is. aimAt — where that is: {theta, phi, r, T} (the scene's) */
  function aimAt(pts0,theta,phi,floor){
    const [ox,oz]=cfg.origin().map(u=>u*MM),tv=Math.tan(camera.fov*Math.PI/360)*LAY.cam,th=tv*(camera.aspect||1);
    const ct=Math.cos(theta),st=Math.sin(theta),pts=pts0.map(([x,y,z])=>[x*ct-z*st,y,x*st+z*ct]);
    const cs=Math.cos(phi),sn=Math.sin(phi),F=v=>-v[1]*cs-v[2]*sn,U=v=>v[1]*sn-v[2]*cs;
    // the nearest along F the bounds along w let (half view t), either way meeting; then at that F the shift along w that puts the
    // points as far off the middle on the screen one way as the other: each one's place there (w(v) − a)/depth, its extremes halved
    const near=(w,t)=>{const m=s=>Math.min(...pts.map(v=>F(v)+s*w(v)/t));return (m(1)+m(-1))/2;};
    const pf=Math.min(near(U,tv),near(v=>v[0],th)),dp=pts.map(v=>F(v)-pf);
    const mid=w=>{let lo=-1e6,hi=1e6;for(let k=0;k<60;k++){const a=(lo+hi)/2,s=pts.map((v,i)=>(w(v)-a)/dp[i]);if(Math.max(...s)+Math.min(...s)>0)lo=a;else hi=a;}
      return (lo+hi)/2;};
    const pu=mid(U),px=mid(v=>v[0]);
    const py=pu*sn-pf*cs,pz=-pu*cs-pf*sn,rm=pts.reduce((s,v)=>s+F(v),0)/pts.length-pf,r=floor||py-rm*cs<0?py/cs:rm,tx=px,ty=py-r*cs,tz=pz-r*sn;
    return {theta,phi,r:r*MM,T:new THREE.Vector3(ox+(tx*ct+tz*st)*MM,ty*MM,oz+(tz*ct-tx*st)*MM)};
  }
  function aim(pts0,theta,phi,floor,soft){
    const to=aimAt(pts0,theta,phi,floor);glide=null;
    if(!soft||reduce){goal.theta=to.theta;goal.phi=to.phi;goal.r=to.r;goalT.copy(to.T);shortWay();return;}
    while(to.theta-goal.theta>Math.PI)to.theta-=2*Math.PI;while(goal.theta-to.theta>Math.PI)to.theta+=2*Math.PI;   // (the short way round)
    const S=LAY.small,small=Math.abs(to.theta-goal.theta)<S&&Math.abs(to.phi-goal.phi)<S&&Math.abs(to.r-goal.r)<S*to.r&&to.T.distanceTo(goalT)<S*to.r;
    glide={from:{theta:goal.theta,phi:goal.phi,r:goal.r,T:goalT.clone()},to,e:0,small};
  }
  // the goal on its way (aim: soft), dt seconds on
  function glideOn(dt){
    if(!glide)return;const {from:a,to:b}=glide;glide.e=Math.min(1,glide.e+dt/LAY.glide);const f=smooth(glide.e);
    goal.theta=a.theta+(b.theta-a.theta)*f;goal.phi=a.phi+(b.phi-a.phi)*f;goal.r=a.r+(b.r-a.r)*f;goalT.copy(a.T).lerp(b.T,f);
    if(glide.e>=1)glide=null;
  }
  /* the sun while any of it is out of the cabinet (sunned): on the middle of all of it — the layout spread, the cabinet's place, as high
     as it stands — its shadows over the sphere round that box: covered from wherever the sun is (the room's own square, 6 × 6 m round its
     wall, leaves most of the layout out: no shadows there, cut ones at its edge); not — null (the room's own). aimView: when that changes */
  let sunned=false;
  function laySun(){
    if(!sunned)return null;
    const [x0,x1,z0,z1]=layBox(true),top=Math.max(...fur().current.parts.map(q=>q.y1)),[ox,oz]=cfg.origin();
    return {x:(ox+(x0+x1)/2)*MM,y:top/2*MM,z:(oz+(z0+z1)/2)*MM,half:Math.hypot(x1-x0,top,z1-z0)/2*MM};
  }
  const pressed=v=>{pq('layout').setAttribute('aria-pressed',v);panel.toggleAttribute('data-laid',v);};
  function setLayout(v){
    if(v===on)return;on=v;pressed(v);glide=null;
    if(v){cam0={theta:goal.theta,phi:goal.phi,r:goal.r,t:goalT.clone()};camAll=camKey=false;layCam();}
    else if(cam0){goal.theta=cam0.theta;goal.phi=cam0.phi;goal.r=cam0.r;goalT.copy(cam0.t);shortWay();cam0=null;}
  }
  // the cabinet itself in its group (not the extras, the dimensions, the footprint, the layout); back as «Фасады» has it
  const ownParts=(m,f)=>m.children.filter(o=>o!==f.extra&&o!==f.dims&&o!==f.foot&&!o.userData.layout);
  const putBack=(m,f)=>ownParts(m,f).forEach(o=>{o.visible=!o.userData.front||VS[id].fronts!=='hidden';});
  // see-through as «Рентген» has it, and the board under the cursor
  function syncSee(){
    const f=fur(),m=f.model;if(!m)return;
    const g=group(),hv=g&&g.userData.hover&&g.userData.hover.userData.of,xr=view===id&&!!VS[id].xray;
    m.children.forEach(c=>{if(c!==f.extra)boardList(c).forEach(o=>{const v=o===hv||xr;if(v!==!!o.userData.solid)showThrough(o,v);});});
  }
  // the layout put away: its boards' own see-through copies of the finish first
  const unlay=g=>{boardsIn(g,o=>{if(o.userData.solid)showThrough(o,false);});disposeGroup(g);};
  // a board off its heap (ext.off: taken to be put together) — no size of it under the cursor
  const away=m=>!!ext&&ext.off(m);
  function hover(e){
    const g=group();if(!g)return;
    const h=e&&lay>=1&&!ownMouse()?hitAt(e):null,m=h&&h.object.userData.lay&&!away(h.object)?h.object:null,was=g.userData.hover;
    const x=ext&&ext.hover?ext.hover(g,h&&h.object):null;   // (what else is under it: a line on a heap's name — {u, note})
    // its name, grey, under its heap's name (the heap's label, a line more); the others' — their name only
    g.userData.labels.forEach(s=>relabel(s,m?s.userData.u===m.userData.part.u&&m.userData.part.name:!!x&&s.userData.u===x.u&&x.note,LAY.ink));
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
        on=false;pressed(false);glide=null;
        if(cam0&&camMem[id])camMem[id]={theta:cam0.theta,phi:cam0.phi,r:cam0.r,t:cam0.t.clone().sub(anchorOf(id))};
        cam0=null;
      }
      lay=0;sp=0;sunned=false;if(ext)ext.reset();if(g){hover(null);unlay(g);putBack(m,f);if(wallGroup)wallGroup.visible=true;}
      return;
    }
    lay=reduce?(on?1:0):Math.max(0,Math.min(1,lay+(on?1:-1)*dt/LAY.s));
    if(lay>0!==sunned){sunned=lay>0;aimView();}
    if(!lay){sp=0;if(ext)ext.reset();if(g){unlay(g);putBack(m,f);}return;}
    if(!g)g=build(m);   // (a rebuilt cabinet: its new group)
    ownParts(m,f).forEach(o=>{o.visible=false;});   // every frame: «Фасады» shows the fronts again
    /* (the rows spread — room for the carcasses put together between them — while the extension is busy, over LAY.glide (any of it put
       together already — ext.out: at once); not: close again — each heap, its boards in it, its name, what else of it there is
       (userData.base, u: an extension's — the fittings' heaps), nearer by its shift) */
    const S=g.userData.shift,to=ext&&ext.busy()?1:0,still=reduce||ext&&ext.out()||![...S.values()].some(d=>d.length()>1e-9);   // (nothing to move: at once)
    sp=still?to:to>sp?Math.min(to,sp+dt/LAY.glide):Math.max(to,sp-dt/LAY.glide);const k=g.userData.k=smooth(sp)-1;
    g.children.forEach(o=>{const L=o.userData.lay;if(!L){const d=o.userData.base&&S.get(o.userData.u);if(d)o.position.copy(o.userData.base).addScaledVector(d,k);return;}
      const e=smooth(Math.max(0,Math.min(1,(lay-L.k)/(1-LAY.late))));
      o.position.copy(L.from).lerp(g.userData.heapAt(o),e);o.position.y+=Math.sin(Math.PI*e)*.3;o.quaternion.identity().slerp(L.q,e);});
    if(ext){
      // (the camera: a shot — there; busy — over all of it; before the extension's frame: it waits for the camera on its way)
      const sh=ext.cam&&ext.cam(),k=sh||ext.busy();
      if(sh===false){camKey=null;glide=null;}else if(on&&(k!==camKey||sh&&camera.aspect!==camAsp)){camKey=k;camAsp=camera.aspect;if(sh)aim(sh.pts,sh.theta,sh.phi,false,true);else{camAll=k;layCam();}}
      ext.frame(g,dt);glideOn(dt);
    }
    if(g.userData.hover&&(lay<1||away(g.userData.hover.userData.of)))hover(null);
    const ls=g.userData.labels;ls.forEach(s=>{s.visible=lay>LAY.shown;});
    fitLabels(g.userData.hover?ls.concat(g.userData.hover.children):ls);
    // (the walls, the doors and what goes with them — as the room has them: the cabinets are put up by them)
    [f.dims,f.foot,arcs].forEach(o=>{if(o)o.visible=false;});
  }
  frameHooks.push(dt=>{layFrame(dt);if(ext)ext.sync();});
  canvas.addEventListener('pointermove',e=>{if(e.pointerType!=='touch'&&!ptrs.size)hover(e);});
  canvas.addEventListener('pointerup',e=>{if(e.pointerType==='touch')hover(e);});
  canvas.addEventListener('pointerleave',e=>{if(e.pointerType!=='touch')hover(null);});
  pq('layout').addEventListener('click',()=>setLayout(!on));
  pq('xray').addEventListener('click',()=>{VS[id].xray=!VS[id].xray;saveView(id);pq('xray').setAttribute('aria-pressed',VS[id].xray);syncSee();});
  pq('xray').setAttribute('aria-pressed',!!VS[id].xray);
  return {laid:()=>lay>0,sun:laySun};   // (the kit's frame hook: no top cut then; the view's sun then)
}
