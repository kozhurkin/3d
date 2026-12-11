/* ---------- finishes in the panel: basic palette, Egger catalog modal, context menu, long press ---------- */
const escHtml=t=>String(t).replace(/[&<>"]/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[ch]));
const EGGER_BOARD_PRODS=['ldsp','mdf_fw','ps_top','ps_smart'];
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
const eggerIsBoard=d=>!!(d&&d.products&&d.products.some(p=>EGGER_BOARD_PRODS.includes(p)));
const eggerCatOf=d=>!d?'':(d.category==='uni'||d.category==='white')?'uni':d.category==='wood'?'wood':d.category==='material'?'material':'';
const EGGER_STRUCT_RANK=['ST9','SM','ST7','TM','ST12','ST19','ST38','ST20'];
function eggerBoardList(){
  if(typeof EGGER_CATALOG==='undefined'||!EGGER_CATALOG||!EGGER_CATALOG.decors)return [];
  const rank=s=>{const i=EGGER_STRUCT_RANK.indexOf(s);return i<0?99:i;};
  const byDecor=new Map();
  Object.entries(EGGER_CATALOG.decors).forEach(([id,d])=>{
    if(!eggerIsBoard(d))return;
    const key=d.decor||id;
    let g=byDecor.get(key);
    if(!g){g={best:[id,d],alts:[]};byDecor.set(key,g);}
    g.alts.push([id,d]);
    if(rank(d.structure)<rank(g.best[1].structure))g.best=[id,d];
  });
  return [...byDecor.values()].map(g=>[g.best[0],g.best[1],g.alts]);
}
// resolve any FIN object (new catalog or legacy default like C1385 / W1000 ST9) to its EGGER_CATALOG decor id
function eggerDecorIdOfFinish(f){
  if(!f||typeof EGGER_CATALOG==='undefined'||!EGGER_CATALOG||!EGGER_CATALOG.decors)return '';
  const ds=EGGER_CATALOG.decors;
  if(f.decor&&ds[f.decor])return f.decor;
  if(f.type==='wood'){
    const d=DECORS[f.decor];
    if(d&&d.code){const found=Object.entries(ds).find(([,e])=>e.code===d.code);if(found)return found[0];}
  }else if(f.name){
    const found=Object.entries(ds).find(([,e])=>f.name.endsWith(' '+e.code)||f.code===e.code);
    if(found)return found[0];
  }
  return '';
}
function eggerFinishOf(id){
  const d=EGGER_CATALOG.decors[id];if(!d)return null;
  const st=(EGGER_CATALOG.structures&&EGGER_CATALOG.structures[d.structure])||{};
  if(eggerCatOf(d)==='uni'){
    return {type:'uni',color:(d.color&&d.color.hex)||'#cccccc',name:d.name+' '+d.code,decor:id,code:d.code,label:d.name,finish:st.finish||''};
  }
  return {type:'wood',decor:id};
}
function eggerThumbOf(id){
  if(typeof EGGER_CATALOG==='undefined'||!EGGER_CATALOG||!EGGER_CATALOG.decors)return '';
  const d=EGGER_CATALOG.decors[id];if(!d||eggerCatOf(d)==='uni')return '';
  const imgs=EGGER_CATALOG.images||{};
  return imgs[d.image]&&imgs[d.image].thumb?eggerImgUrl(imgs[d.image].thumb):'';
}
function finSwatchHtml(f){
  if(!f)return '';
  if(f.type==='uni')return '<i class="fin-sw" style="background:'+escHtml(f.color||'#ccc')+'"></i>';
  const cid=eggerDecorIdOfFinish(f),th=cid?eggerThumbOf(cid):'';
  const d=DECORS[f.decor]||{h:30,s:30,l:50};
  const bg=cid&&EGGER_CATALOG.decors[cid]&&EGGER_CATALOG.decors[cid].color&&EGGER_CATALOG.decors[cid].color.hex||`hsl(${d.h},${d.s}%,${d.l}%)`;
  if(th)return '<i class="fin-sw" style="background:'+escHtml(bg)+'"><img src="'+escHtml(th)+'" alt=""></i>';
  if(d.img)return '<i class="fin-sw" style="background:url('+escHtml(d.img)+') center/cover"></i>';
  return '<i class="fin-sw" style="background:'+escHtml(bg)+'"></i>';
}
// shared recent decors (Egger catalog IDs + custom #RRGGBB colours) across all rooms, up to 6 stable slots
const RECENT_KEY='apt-egger-recent',RECENT_MAX=6,recentListeners=[];
const isCustomKey=k=>typeof k==='string'&&/^#[0-9a-f]{6}$/i.test(k);
const isValidRecentKey=k=>isCustomKey(k)||!!(typeof EGGER_CATALOG!=='undefined'&&EGGER_CATALOG&&EGGER_CATALOG.decors&&EGGER_CATALOG.decors[k]);
const BASIC_UNI=[
  {c:'#F2F1EC',name:'Монотонный белый'},
  {c:'#C8BDAE',name:'Монотонный бежевый'},
  {c:'#7A7D80',name:'Монотонный серый'},
];
const isBasicUni=f=>!!(f&&f.type==='uni'&&BASIC_UNI.some(u=>u.name===f.name&&u.c.toLowerCase()===(f.color||'').toLowerCase()));
function recentKeyOfFinish(f){
  if(!f||isBasicUni(f))return '';
  const cid=eggerDecorIdOfFinish(f);
  if(cid)return cid;
  if(f.type==='uni'&&isCustomKey(f.color))return f.color.toUpperCase();
  return '';
}
function recentFinishOf(k){
  if(isCustomKey(k)){const c=k.toUpperCase();return {type:'uni',color:c,name:'Свой цвет '+c};}
  return eggerFinishOf(k);
}
function recentCardMeta(k){
  if(isCustomKey(k)){const c=k.toUpperCase();return {name:'Свой цвет',code:c,hex:c,thumb:''};}
  const d=EGGER_CATALOG&&EGGER_CATALOG.decors&&EGGER_CATALOG.decors[k];
  return d?{name:d.name,code:d.code,hex:(d.color&&d.color.hex)||'#b8b0a6',thumb:eggerThumbOf(k)}:null;
}
function readRecentState(){
  const empty={slots:[],lru:[]};
  const ok=k=>isValidRecentKey(k);
  try{
    const raw=JSON.parse(localStorage.getItem(RECENT_KEY)||'null');
    if(Array.isArray(raw)){const s=raw.filter(ok).slice(0,RECENT_MAX);return {slots:s,lru:[...s].reverse()};}
    if(raw&&Array.isArray(raw.slots)){
      const s=raw.slots.filter(ok).slice(0,RECENT_MAX);
      const l=(Array.isArray(raw.lru)?raw.lru:[]).filter(id=>s.includes(id));
      s.forEach(id=>{if(!l.includes(id))l.unshift(id);});
      return {slots:s,lru:l};
    }
  }catch(e){}
  return empty;
}
function readRecentDecors(){return readRecentState().slots;}
function recentLruRank(id){const l=readRecentState().lru,i=l.indexOf(id);return i<0?-1:i;}
function pushRecentDecor(id,keepIds=[]){
  if(isCustomKey(id))id=id.toUpperCase();
  if(!isValidRecentKey(id))return;
  const st=readRecentState();
  st.lru=[...st.lru.filter(x=>x!==id),id];
  if(!st.slots.includes(id)){
    if(st.slots.length<RECENT_MAX)st.slots.push(id);
    else{
      const keep=new Set(keepIds);
      let victim=st.slots.findIndex(x=>!keep.has(x));
      if(victim<0)victim=0;
      let bestRank=Infinity;
      st.slots.forEach((x,i)=>{
        if(keep.has(x))return;
        const r=st.lru.indexOf(x);
        if(r<bestRank){bestRank=r;victim=i;}
      });
      st.slots[victim]=id;
    }
    st.lru=st.lru.filter(x=>st.slots.includes(x));
  }
  try{localStorage.setItem(RECENT_KEY,JSON.stringify(st));}catch(e){}
  recentListeners.forEach(fn=>fn());
}
function onRecentDecors(fn){recentListeners.push(fn);}
// basic swatches (3 wood + 3 plain) inside one room's panel + Egger logo and count on the catalog tile
function fillPalette(root){
  const w=root.querySelector('[aria-label="Декор"]');
  if(w)w.innerHTML=PALETTE_WOOD.map(d=>'<button type="button" data-decor="'+d.k+'" aria-pressed="false">'
      +'<span class="sw" style="'+escHtml(d.bg)+'"></span><span>'+d.label+(d.code?'<br><small>'+d.code+'</small>':'')+'</span></button>').join('')
    +BASIC_UNI.map(d=>'<button type="button" data-uc="'+d.c+'" data-un="'+escHtml(d.name)+'" aria-pressed="false">'
      +'<span class="sw" style="background:'+d.c+'"></span><span>'+escHtml(d.name)+'</span></button>').join('');
  root.querySelectorAll('[data-decor]').forEach(b=>{const d=DECORS[b.dataset.decor];if(d&&d.img){const sw=b.querySelector('.sw');sw.style.background=`url(${d.img}) center/cover`;}});
  const n=eggerBoardList().length;
  root.querySelectorAll('[data-catalog]').forEach(b=>{
    const logo=b.querySelector('.sw-logo');if(logo)logo.innerHTML=EGGER_LOGO_SVG;
    const sub=b.querySelector('[data-cat-sub]');if(sub&&n)sub.textContent=plural(n,'декор','декора','декоров');
  });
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
  const subs=(typeof EGGER_CATALOG!=='undefined'&&EGGER_CATALOG&&EGGER_CATALOG.subcategories)||{};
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
  const imgs=(typeof EGGER_CATALOG!=='undefined'&&EGGER_CATALOG&&EGGER_CATALOG.images)||{};
  dmGrid.innerHTML=shown.map(([id,d,alts])=>{
    const hex=(d.color&&d.color.hex)||'#b8b0a6';
    const isUni=eggerCatOf(d)==='uni';
    const th=!isUni&&imgs[d.image]&&imgs[d.image].thumb?eggerImgUrl(imgs[d.image].thumb):'';
    const tg=dmState.finTags?dmState.finTags((alts||[[id]]).map(a=>a[0])):'';
    return '<button type="button" class="dmodal-card" data-dm-id="'+escHtml(id)+'" aria-pressed="'+Boolean(tg)+'">'+
      '<span class="dmodal-sw" style="background:'+escHtml(hex)+'">'+(th?'<img src="'+escHtml(th)+'" alt="" loading="lazy">':'')+'</span>'+
      '<span>'+escHtml(d.name)+'<small>'+escHtml(d.code)+'</small></span>'+
      '<span class="tags">'+tg+'</span></button>';
  }).join('');
  dmGrid.querySelectorAll('[data-dm-id]').forEach(b=>{
    const id=b.dataset.dmId;
    b.addEventListener('click',()=>{
      const fin=eggerFinishOf(id),st=dmState;
      closeDecorModal();
      if(fin&&st&&st.onPick){pushRecentDecor(id,st.keepIds);st.onPick(fin,st.where);}
    });
    b.addEventListener('contextmenu',e=>{
      e.preventDefault();
      const fin=eggerFinishOf(id),st=dmState;
      if(fin&&st)openCtx(e.clientX,e.clientY,w=>{closeDecorModal();pushRecentDecor(id,st.keepIds);st.onPick(fin,w);},st.groups);
    });
    longPress(b,(x,y)=>{
      const fin=eggerFinishOf(id),st=dmState;
      if(fin&&st)openCtx(x,y,w=>{closeDecorModal();pushRecentDecor(id,st.keepIds);st.onPick(fin,w);},st.groups);
    });
  });
}
function openDecorModal({cat='wood',where='both',groups,keepIds=[],finTags,onPick}){
  if(!dmBg)return;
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
