/* ---------- finishes in the panel: basic palette, Egger catalog modal, context menu, long press ---------- */
const escHtml=t=>String(t).replace(/[&<>"]/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[ch]));
const EGGER_LOGO_SVG='<svg viewBox="0 0 121 27" fill="none" xmlns="http://www.w3.org/2000/svg">'
  +'<path d="M26.08 3.23C25.03 1.31 22.97 0 20.61 0H0v26.78h26.82V6.17c0-1.06-.27-2.06-.74-2.94z" fill="#DA1737"/>'
  +'<path d="M21.28 19.35H5.54v-1.76c0-.16.1-.23.23-.23h10.31v-2.97H7.13v-1.74c0-.15.08-.23.23-.23h8.71V9.39H5.54V7.63c0-.16.1-.21.23-.21h11.89c2.01 0 3.62 1.63 3.62 3.64v8.29z" fill="#fff"/>'
  +'<path d="M47.45 11.23v8.28H31.7v-1.76c0-.16.1-.23.23-.23h10.31v-2.96H33.3v-1.74'
  +'c0-.15.08-.23.23-.23h8.71V9.56H31.71V7.79c0-.16.1-.21.23-.21h11.89c2.01 0 3.62 1.63 3.62 3.65z" fill="currentColor"/>'
  +'<path d="M55.03 9.55h10.69V7.79c0-.15-.09-.21-.23-.21H53.46c-2 0-3.63 1.63-3.63 3.64v8.29h5.2V9.55z" fill="currentColor"/>'
  +'<path d="M73.04 9.55h10.69V7.79c0-.15-.09-.21-.23-.21H71.48c-2 0-3.63 1.63-3.63 3.64v8.29h5.19V9.55z" fill="currentColor"/>'
  +'<path d="M85.94 11.23v8.28h15.75v-1.76c0-.16-.1-.23-.23-.23H91.15v-2.96h8.94v-1.74'
  +'c0-.15-.08-.23-.23-.23h-8.71V9.56h10.54V7.79c0-.16-.1-.21-.23-.21H89.56c-2.01 0-3.62 1.63-3.62 3.65z" fill="currentColor"/>'
  +'<path fill-rule="evenodd" clip-rule="evenodd" d="M117 7.59c1.73 0 3.13 1.75 3.13 3.48s-1.41 3.49-3.15 3.49'
  +'h-7.72v4.95h-5.19v-8.28c0-2.01 1.62-3.64 3.62-3.64H117zm-.72 5.01c.55 0 1.35-.57 1.35-1.52'
  +' 0-1.05-.74-1.52-1.35-1.52h-7.02v3.04h7.02z" fill="currentColor"/>'
  +'</svg>';
// a decor's tab in the catalog: wood, uni (white too), material; '' — none of them
const eggerCatOf=d=>!d?'':(d.category==='uni'||d.category==='white')?'uni':d.category==='wood'?'wood':d.category==='material'?'material':'';
/* the catalog's boards, one card a decor: [id, decor, alts — all its structures' [id, decor]]; the card shows the structure
   first in EGGER_STRUCT_RANK (the commonest), the search finds the others' codes too */
const EGGER_STRUCT_RANK=['ST9','SM','ST7','TM','ST12','ST19','ST38','ST20'];
function eggerBoardList(){
  if(!EGGER)return [];
  const rank=s=>{const i=EGGER_STRUCT_RANK.indexOf(s);return i<0?99:i;};
  const byDecor=new Map();
  Object.entries(EGGER.decors).forEach(([id,d])=>{
    if(!eggerIsBoard(d))return;
    const key=d.decor||id;
    let g=byDecor.get(key);
    if(!g){g={best:[id,d],alts:[]};byDecor.set(key,g);}
    g.alts.push([id,d]);
    if(rank(d.structure)<rank(g.best[1].structure))g.best=[id,d];
  });
  return [...byDecor.values()].map(g=>[g.best[0],g.best[1],g.alts]);
}
// a finish's decor in the catalog (its id; '' — none or no catalog): its own id, or the decor of its code (finCode: C1385, W1000 ST9…)
function eggerDecorIdOfFinish(f){
  if(!f||!EGGER)return '';
  if(f.decor&&EGGER.decors[f.decor])return f.decor;
  return EGGER_ID[finCode(f)]||'';
}
// the finish of a catalog decor (null — none): a plain one — its colour, code and name (finish — its roughness); a textured one — its DECORS entry
function eggerFinishOf(id){
  const d=EGGER&&EGGER.decors[id];if(!d)return null;
  const st=(EGGER.structures&&EGGER.structures[d.structure])||{};
  if(eggerCatOf(d)==='uni'){
    return {type:'uni',color:(d.color&&d.color.hex)||'#cccccc',name:d.name+' '+d.code,decor:id,code:d.code,label:d.name,finish:st.finish||''};
  }
  return {type:'wood',decor:id};
}
function eggerThumbOf(id){
  // a textured board's thumb: built into the page (build.js), so it shows on file:// too
  const d=EGGER&&EGGER.decors[id];if(!d||!eggerIsBoard(d)||eggerCatOf(d)==='uni')return '';
  const im=EGGER.images&&EGGER.images[d.image];
  return im&&im.thumb||'';
}
/* the basic decors of every room's panel: a code each and its stand-in — the finish while the catalog is not there: its label,
   wood — a DECORS stand-in by its key; plain — its colour, the decor's name in the catalog for the export. With the catalog — its decor */
const BASIC_DECORS=[
  {code:'H1367 ST40',label:'Древесный светлый',wood:'H1367'},
  {code:'H1385 ST40',label:'Древесный натуральный',wood:'H1385'},
  {code:'H1386 ST40',label:'Древесный коричневый',wood:'H1386'},
  {code:'W1000 ST9',label:'Монотонный белый',c:'#F2F1EC',name:'Белый Премиум'},
  {code:'U702 ST9',label:'Монотонный бежевый',c:'#C8BDAE',name:'Кашемир серый'},
  {code:'U732 ST9',label:'Монотонный серый',c:'#7A7D80',name:'Серый асфальт'},
].map(b=>Object.assign(b,{id:b.code.replace(' ','_')}));
// a basic decor's name on its swatch: the catalog's when it is there (as on the finish rows), else its stand-in's label
const basicName=b=>EGGER&&EGGER.decors[b.id]?EGGER.decors[b.id].name:b.label;
const basicOf=f=>{const c=finCode(f);return c?BASIC_DECORS.find(b=>b.code===c):null;};
const basicFin=b=>eggerFinishOf(b.id)
  ||(b.wood?{type:'wood',decor:b.wood}:{type:'uni',color:b.c,name:b.label,decor:b.id,code:b.code,label:b.name});
// a room's default finish: the basic decor of its code (only the basic ones are defaults)
const basicFinOf=code=>basicFin(BASIC_DECORS.find(b=>b.code===code));
/* a finish as it is shown: one with a code (a basic decor, a room's default, a kept one) — the catalog's board of its code
   when the catalog is there; with no catalog, no code (an own colour) or not a board in it — itself */
const liveFin=f=>{const id=eggerDecorIdOfFinish(f);return id&&eggerIsBoard(EGGER.decors[id])&&eggerFinishOf(id)||f;};
// a finish's swatch: its colour (wood — the catalog's or its stand-in's), a picture over it — the catalog's thumb or its photo
function finLook(f){
  if(f.type==='uni')return {bg:f.color||'#ccc',img:''};
  const id=eggerDecorIdOfFinish(f),e=id&&EGGER.decors[id],d=DECORS[f.decor]||{h:30,s:30,l:50};
  return {bg:e&&e.color&&e.color.hex||`hsl(${d.h},${d.s}%,${d.l}%)`,img:id&&eggerThumbOf(id)||d.img||''};
}
const swatchHtml=(tag,cls,f)=>{const l=finLook(f);
  return '<'+tag+' class="'+cls+'" style="background:'+escHtml(l.bg)+'">'+(l.img?'<img src="'+escHtml(l.img)+'" alt="">':'')+'</'+tag+'>';};
const finSwatchHtml=f=>f?swatchHtml('i','fin-sw',f):'';
// shared recent decors (Egger catalog IDs + custom #RRGGBB colours) across all rooms, up to 6 stable slots
const RECENT_KEY='apt-egger-recent',RECENT_MAX=6,recentListeners=[];
const isCustomKey=k=>typeof k==='string'&&/^#[0-9a-f]{6}$/i.test(k);
const isValidRecentKey=k=>isCustomKey(k)||!!(EGGER&&eggerIsBoard(EGGER.decors[k])&&!BASIC_DECORS.some(b=>b.id===k));
// a finish in «Выбранные и недавние»: its catalog id or own colour; a basic decor has its own swatch, not one here
function recentKeyOfFinish(f){
  if(!f||basicOf(f))return '';
  const cid=eggerDecorIdOfFinish(f);
  if(cid)return cid;
  if(f.type==='uni'&&isCustomKey(f.color))return f.color.toUpperCase();
  return '';
}
function recentFinishOf(k){
  if(isCustomKey(k)){const c=k.toUpperCase();return {type:'uni',color:c,name:'Свой цвет '+c};}
  return eggerFinishOf(k);
}
// a recent tile's caption: {name, code}; null — a decor no longer in the catalog
function recentCardMeta(k){
  if(isCustomKey(k))return {name:'Свой цвет',code:k.toUpperCase()};
  const d=EGGER&&EGGER.decors[k];
  return d?{name:d.name,code:d.code}:null;
}
// the stored recents: slots — the tiles in their places, lru — the same keys, the least recent first; not valid now — dropped
function readRecentState(){
  try{
    const raw=JSON.parse(localStorage.getItem(RECENT_KEY)||'null');
    if(raw&&Array.isArray(raw.slots)){
      const s=raw.slots.filter(isValidRecentKey).slice(0,RECENT_MAX);
      const l=(Array.isArray(raw.lru)?raw.lru:[]).filter(id=>s.includes(id));
      s.forEach(id=>{if(!l.includes(id))l.unshift(id);});
      return {slots:s,lru:l};
    }
  }catch(e){}
  return {slots:[],lru:[]};
}
// the slot a new decor takes when all are full: of those not kept (on a room's cabinet now), the least recent by rank; all kept — the first
function evictSlot(slots,keep,rank){
  let v=0,best=Infinity;
  slots.forEach((x,i)=>{if(keep.has(x))return;const r=rank(x);if(r<best){best=r;v=i;}});
  return v;
}
function pushRecentDecor(id,keepIds=[]){
  if(isCustomKey(id))id=id.toUpperCase();
  if(!isValidRecentKey(id))return;
  const st=readRecentState();
  st.lru=[...st.lru.filter(x=>x!==id),id];
  if(!st.slots.includes(id)){
    if(st.slots.length<RECENT_MAX)st.slots.push(id);
    else st.slots[evictSlot(st.slots,new Set(keepIds),x=>st.lru.indexOf(x))]=id;
    st.lru=st.lru.filter(x=>st.slots.includes(x));
  }
  try{localStorage.setItem(RECENT_KEY,JSON.stringify(st));}catch(e){}
  recentListeners.forEach(fn=>fn());
}
function onRecentDecors(fn){recentListeners.push(fn);}
/* the finish swatches of one room's panel, into its [data-palette] (px — the room's id prefix: #<px>-ccCard, #<px>-uniColor):
   basic ones (3 wood + 3 plain), the active and recent ones (filled by roomKit), the EGGER catalog tile and the own colour */
function fillPalette(root,px){
  const box=root.querySelector('[data-palette]');if(!box)return;
  const h=t=>'<h3 style="margin-top:14px">'+t+'</h3>',grp=(label,inner)=>'<div class="decors unis" role="group" aria-label="'+label+'">'+inner+'</div>';
  const n=eggerBoardList().length;
  box.innerHTML=h('Базовые декоры')+grp('Декор',BASIC_DECORS.map(b=>'<button type="button" data-basic="'+b.id+'" aria-pressed="false">'
      +swatchHtml('span','sw',basicFin(b))+'<span>'+escHtml(basicName(b))+'<br><small>'+escHtml(b.code)+'</small></span></button>').join(''))
    +'<div data-recent-box hidden>'+h('Выбранные и недавние')+grp('Выбранные и недавние','')+'</div>'
    +h('Каталог и цвет')+grp('Каталог и цвет',
      '<button type="button" data-catalog="egger"><span class="sw sw-logo" aria-hidden="true">'+EGGER_LOGO_SVG+'</span>'
      +'<span>Каталог EGGER<br><small data-cat-sub></small></span></button>'
      +'<label class="cc" id="'+px+'-ccCard"><input type="color" id="'+px+'-uniColor" value="#C2B8AA" aria-label="Свой цвет">'
      +'<span>Свой цвет<br><small>палитра</small></span></label>');
  // no catalog: its tile says so and opens nothing
  const cat=box.querySelector('[data-catalog]');cat.disabled=!n;
  box.querySelector('[data-cat-sub]').textContent=n?plural(n,'декор','декора','декоров'):'не загрузился';
}
// one catalog modal for the whole page: all Egger boards (LDSP + MDF) -> 3 categories (wood, uni, material) + search + target group
const DM_WHERE_LABEL={both:'Весь шкаф',carcass:'Корпус',front:'Фасады',top:'Столешница',apron:'Фартук'};
const DM_CAT_LABEL={wood:'Древесные',uni:'Монотонные',material:'Материалы'};
const dmBg=document.getElementById('decorModal'),dmClose=document.getElementById('dmClose'),
  dmSearch=document.getElementById('dmSearch'),dmWhere=document.getElementById('dmWhere'),dmGrid=document.getElementById('dmGrid');
let dmState=null;
function closeDecorModal(){if(!dmBg||dmBg.hidden)return;dmBg.hidden=true;dmState=null;closeCtx();}
function renderDecorModal(){
  if(!dmState||!dmBg)return;
  const list=eggerBoardList();
  const q=dmState.query.trim().toLowerCase();
  const subs=EGGER.subcategories||{};
  const matchQ=([id,d,alts])=>{
    if(!q)return true;
    const sub=(subs[d.subcategory]&&subs[d.subcategory].name)||'';
    const altStr=(alts||[]).map(([aid,ad])=>ad.code+' '+aid).join(' ');
    return (d.name+' '+d.code+' '+id+' '+sub+' '+altStr).toLowerCase().includes(q);
  };
  const counts={wood:0,uni:0,material:0},qCounts={wood:0,uni:0,material:0};
  list.forEach(item=>{
    const c=eggerCatOf(item[1]);if(!(c in counts))return;
    counts[c]++;if(matchQ(item))qCounts[c]++;
  });
  dmBg.querySelectorAll('[data-dm-cat]').forEach(b=>{
    const c=b.dataset.dmCat,n=q?qCounts[c]:counts[c];
    b.disabled=!counts[c];b.hidden=!counts[c];b.setAttribute('aria-pressed',String(c===dmState.cat));
    const sm=b.querySelector('small');if(sm)sm.textContent=String(n);
  });
  const shown=list.filter(item=>eggerCatOf(item[1])===dmState.cat&&matchQ(item));
  if(!shown.length){
    const other=['wood','uni','material'].filter(c=>c!==dmState.cat&&qCounts[c]>0);
    dmGrid.innerHTML='<div class="dmodal-empty">Ничего не найдено'
      +(other.length?' · Найдено в: '+other.map(c=>'<button type="button" class="lnk" data-dm-jump="'+c+'">'+DM_CAT_LABEL[c]+' ('+qCounts[c]+')</button>').join(', '):'')
      +'</div>';
    dmGrid.querySelectorAll('[data-dm-jump]').forEach(b=>b.addEventListener('click',()=>{dmState.cat=b.dataset.dmJump;renderDecorModal();}));
    return;
  }
  dmGrid.innerHTML=shown.map(([id,d,alts])=>{
    const hex=(d.color&&d.color.hex)||'#b8b0a6';
    const th=eggerThumbOf(id);
    const tg=dmState.finTags?dmState.finTags((alts||[[id]]).map(a=>a[0])):'';
    return '<button type="button" class="dmodal-card" data-dm-id="'+escHtml(id)+'" aria-pressed="'+Boolean(tg)+'">'+
      '<span class="dmodal-sw" style="background:'+escHtml(hex)+'">'+(th?'<img src="'+escHtml(th)+'" alt="" loading="lazy">':'')+'</span>'+
      '<span>'+escHtml(d.name)+'<small>'+escHtml(d.code)+'</small></span>'+
      '<span class="tags">'+tg+'</span></button>';
  }).join('');
  // a click — to the group chosen above («Применить к»), the menu — to one of the room's groups
  dmGrid.querySelectorAll('[data-dm-id]').forEach(b=>{
    const id=b.dataset.dmId;
    bindPick(b,()=>eggerFinishOf(id),(f,w)=>{const st=dmState;closeDecorModal();if(st){pushRecentDecor(id,st.keepIds);st.onPick(f,w);}},
      dmState.groups,()=>dmState.where);
  });
}
function openDecorModal({cat='wood',where='both',groups,keepIds=[],finTags,onPick}){
  if(!dmBg||!EGGER)return;
  const initWhere=(where==='both'||groups.includes(where))?where:'both';
  dmState={cat,where:initWhere,query:'',groups,keepIds,finTags,onPick};
  dmSearch.value='';
  const seg=dmWhere.querySelector('.seg');
  const opts=['both',...groups];
  seg.innerHTML=opts.map(w=>'<button type="button" data-dm-where="'+w+'" aria-pressed="'+(w===initWhere)+'">'+(DM_WHERE_LABEL[w]||w)+'</button>').join('');
  seg.querySelectorAll('[data-dm-where]').forEach(b=>b.addEventListener('click',()=>{
    dmState.where=b.dataset.dmWhere;
    seg.querySelectorAll('[data-dm-where]').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));
  }));
  dmBg.hidden=false;
  renderDecorModal();
}
if(dmBg){
  dmClose.addEventListener('click',closeDecorModal);
  dmBg.addEventListener('click',e=>{if(e.target===dmBg)closeDecorModal();});
  dmBg.querySelectorAll('[data-dm-cat]').forEach(b=>b.addEventListener('click',()=>{if(!dmState||b.disabled)return;dmState.cat=b.dataset.dmCat;renderDecorModal();}));
  dmSearch.addEventListener('input',()=>{if(!dmState)return;dmState.query=dmSearch.value;renderDecorModal();});
}
// one menu for the whole page: apply a swatch to one part group only; wheres: the groups this room has
const ctx=document.getElementById('ctx');let ctxPick=null;
function openCtx(x,y,pick,wheres){
  ctxPick=pick;ctx.hidden=false;
  ctx.querySelectorAll('[data-where]').forEach(b=>{b.hidden=!wheres.includes(b.dataset.where);});
  const w=ctx.offsetWidth,h=ctx.offsetHeight;
  ctx.style.left=Math.min(x,innerWidth-w-8)+'px';ctx.style.top=Math.min(y,innerHeight-h-8)+'px';
  [...ctx.querySelectorAll('[data-where]')].find(b=>!b.hidden).focus();
}
function closeCtx(){ctx.hidden=true;ctxPick=null;}
ctx.querySelectorAll('[data-where]').forEach(b=>b.addEventListener('click',()=>{const p=ctxPick;closeCtx();if(p)p(b.dataset.where);}));
document.addEventListener('pointerdown',e=>{if(!ctx.hidden&&!ctx.contains(e.target))closeCtx();});
document.addEventListener('keydown',e=>{if(e.key==='Escape'){closeCtx();closeDecorModal();}});
document.querySelectorAll('.panel').forEach(p=>p.addEventListener('scroll',closeCtx));
/* a swatch: a click paints the cabinet (where() — the groups for it: both, the carcass and the fronts), its menu (the right button,
   a long press) — one of wheres; fin() — its finish (none — nothing), pick(f, where) */
function bindPick(el,fin,pick,wheres,where=()=>'both'){
  const go=w=>{const f=fin();if(f)pick(f,w);};
  el.addEventListener('click',()=>go(where()));
  el.addEventListener('contextmenu',e=>{e.preventDefault();openCtx(e.clientX,e.clientY,go,wheres);});
  longPress(el,(x,y)=>openCtx(x,y,go,wheres));
}
// long press (mouse or touch) opens the same menu; the click that follows is swallowed
function longPress(el,fn){
  let t=null,sx=0,sy=0;
  el.addEventListener('pointerdown',e=>{if(e.button!==0)return;sx=e.clientX;sy=e.clientY;el.dataset.lp='';clearTimeout(t);
    t=setTimeout(()=>{el.dataset.lp='1';fn(sx,sy);},550);});
  const stop=()=>clearTimeout(t);
  el.addEventListener('pointerup',stop);el.addEventListener('pointerleave',stop);el.addEventListener('pointercancel',stop);
  el.addEventListener('pointermove',e=>{if(Math.hypot(e.clientX-sx,e.clientY-sy)>8)stop();});
  el.addEventListener('click',e=>{if(el.dataset.lp==='1'){e.preventDefault();e.stopImmediatePropagation();el.dataset.lp='';}},true);
}
// data (bytes or text) saved as a file of this name: the browser's download
function saveFile(data,name,type='application/octet-stream'){
  const url=URL.createObjectURL(new Blob([data],{type})),a=document.createElement('a');
  a.href=url;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),10000);
}
// a text to the clipboard; where that is not allowed, the text is shown selected for Ctrl+C
function copyText(ta,text,msg,done){
  ta.value=text;
  (navigator.clipboard?navigator.clipboard.writeText(text):Promise.reject()).then(()=>{msg.textContent=done;}).catch(()=>{ta.hidden=false;ta.focus();ta.select();msg.textContent='Выделено — нажмите Ctrl+C';});
}
