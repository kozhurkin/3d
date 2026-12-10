/* ---------- the player over the scene (docs/done/ASSEMBLY-OVERLAY.md): a bar at the bottom of #viewer, as a video player has it ----------
   ▶/⏸, ⏭ (the next step's start — going or not, as it was; on the last: none), ■ (back to the start; disabled at t=0 paused),
   «Шаг k из N», its stage (a button: the cards), its step (the step t is in or about to start, player.js: state; a step — the segments
   of one lead; its name — heads), the scale, and on the right: camera follow toggle (player.js: follow, synced with controls.js and
   manual camera moves) and the video controls (record.js; hidden when the browser cannot record): settings pill (frame by frame only:
   current size + orientation icon; click opens a two-column popover — resolution and orientation, persisted in localStorage and synced
   with controls.js) and ⬇ (starts recording right away in the chosen format).
   The cards («Изделия», over the scale: no head, as wide as they are; its stage's button — open, closed; Esc, pressing outside the bar,
   window blur — closed): a card for each stage — its picture, its name, its first step's number; the one it is in marked (data-now), the
   ones done too (data-done); a click — to its start (seek t0), still open. Open: the bar kept, the scene's own buttons at its bottom
   hidden (#viewer: data-ovl-cards); not there (the layout put away, recording) — closed. A new timeline: closed. The video settings
   popover: open — the bar kept, the right-side camera button / mini-view hidden (#viewer: data-ovl-vid); mutually exclusive with the
   cards; stays open while picking options; closed on second click, ⬇, Esc, pressing anywhere outside the popover and its button
   (including ▶/⏸, ⏭, scale), Space/←/→, window blur, recording, or a new timeline.
   The scale: the stages each a piece as long as it is (segments), OVL.gap px apart, filled as far as it is put together, a knob there.
   The pointer over it: the piece under it thicker (data-hover), over it a tip — the stage's picture, the stage and the step there
   (suppressed while cards or video settings are open: data-pop). Pressed — there, dragged — on with it: it waits meanwhile, let go —
   on, if it was going (as ▶| does). The camera stays as it is (the canvas does not get it).
   Seen (data-show): the pointer moved over the scene; going and the pointer still OVL.idle ms — not; paused — while the pointer is on the
   scene; over the bar itself or dragging the scale — kept; off the scene — not; touched — for OVL.idle. None while recording (rec.on()).
   Seen — #viewer has data-ovl: the scene's own buttons at its bottom («i», the camera's, the mini view) above it.
   The keys, while the bar is there (seen or not; not while recording): Space — ▶/⏸ (held: once; a focused button does not take it
   then — not its own click too); → — as ⏭; ← — the start of the step it is in, if more than OVL.back segments past it, else of the one
   before (held: step by step). Not with Ctrl, Cmd, Alt (Shift: ← → kept for the stages), not in a field, a list, a slider (their own
   keys). A key shows the bar for OVL.idle. While the bar is there #viewer has data-asm: the keys in the hint under «i» (app.html).
   The pictures: pics(tl) — each of its stages' (thumbs.js: a data URL; none: null; not yet: null for all), asked for once the scale is
   hovered or the cards opened (the first time), from sync only (drawn on the canvas, before the frame is drawn over it).
   All through the player's api (player.js). → {sync(tl): every frame — tl: the timeline shown (none: no bar)} */
const OVL={idle:2500,gap:2,back:.5},OVL_ORI={'16:9':'Горизонтально','9:16':'Вертикально'};
function overlay(api,rec,pics){
  const el=document.createElement('div');el.className='ovl';el.hidden=true;
  el.innerHTML=`<div class="ovl-panel" hidden><div class="ovl-cards"></div></div><div class="ovl-vid" hidden></div>
    <div class="ovl-scale" aria-hidden="true"><div class="ovl-chs"></div><i class="ovl-knob"></i>
    <span class="ovl-tip" hidden><img class="ovl-tip-pic" alt="" draggable="false" hidden><b class="ovl-tip-stage"></b><span class="ovl-tip-step"></span></span></div><div class="ovl-row">
    <button type="button" class="ovl-play" aria-label="Собрать">${svg('play','i-play')}${svg('pause','i-pause')}</button>
    <button type="button" class="ovl-next" aria-label="Следующий шаг">${svg('next')}</button>
    <button type="button" class="ovl-stop" aria-label="В начало" title="В начало">${svg('stop')}</button><span class="ovl-label"></span>
    <button type="button" class="ovl-chap" aria-expanded="false" title="Изделия шкафа: к началу сборки любого"></button><span class="ovl-step"></span>
    <button type="button" class="ovl-cam" aria-pressed="false" aria-label="Камера следит за сборкой" title="Камера следит за сборкой">${svg('cam')}</button>
    <button type="button" class="ovl-vset" hidden aria-haspopup="true" aria-expanded="false" aria-label="Настройки видео">
      <span class="ovl-vset-res"></span>${svg('land','i-land')}${svg('port','i-port')}</button>
    <button type="button" class="ovl-rec" hidden aria-label="Скачать видео сборки">${svg('rec')}</button></div>`;
  viewer.appendChild(el);
  /* nothing of it dragged by the browser: pressed on a text selected in it (a double click on its label), the scale dragged would drag
     that — a «+» at the cursor, its ghost flying after it (its picture, a link's globe) — not the scale (its text not selected: app.html) */
  el.addEventListener('dragstart',e=>e.preventDefault());
  const q=c=>el.querySelector(c),playBtn=q('.ovl-play'),nextBtn=q('.ovl-next'),stopBtn=q('.ovl-stop'),scale=q('.ovl-scale'),label=q('.ovl-label');
  const chsEl=q('.ovl-chs'),knob=q('.ovl-knob'),tip=q('.ovl-tip'),tipStage=q('.ovl-tip-stage'),tipStep=q('.ovl-tip-step'),tipPic=q('.ovl-tip-pic');
  const panel=q('.ovl-panel'),cardsEl=q('.ovl-cards'),chap=q('.ovl-chap'),stepEl=q('.ovl-step'),camBtn=q('.ovl-cam');
  const vidEl=q('.ovl-vid'),vsetBtn=q('.ovl-vset'),vsetRes=q('.ovl-vset-res'),recBtn=q('.ovl-rec');
  chsEl.style.gap=OVL.gap+'px';
  /* the timeline shown, its steps' starts (segments), its stages' pieces ({c, g, fill}); the pointer: last moved (ms), on the scene, over the
     bar; last touched; seen; the scale dragged ({was: going}); the stages' pictures (none yet: null), wanted; the stage the tip is over;
     the cards ({b, g, img}), open; the video settings' buttons (szBtns, oriBtns), open */
  let shown=null,starts=[],chs=[],seen=-Infinity,inside=false,over=false,tap=-Infinity,show=false,key0='',drag=null,live=false,space=false;
  let urls=null,want=false,tipI=-1,cards=[],open=false,szBtns=[],oriBtns=[],vidOpen=false;
  // the segment t is in or about to start, the start of its step
  const segAt=t=>Math.min(shown.n-1,Math.floor(t+1e-9)),stepAt=t=>shown.lead[segAt(t)];
  function build(tl){
    shown=tl||null;key0='';drag=null;urls=null;starts=tl?tl.lead.flatMap((l,i)=>l===i?[i]:[]):[];
    chsEl.innerHTML=tl?tl.stages.map(()=>'<i class="ovl-ch"><i class="ovl-ch-fill"></i></i>').join(''):'';
    chs=tl?[...chsEl.querySelectorAll('.ovl-ch')].map((c,i)=>{const g=tl.stages[i];c.style.flexGrow=String(g.t1-g.t0);
      return {c,g,fill:c.querySelector('.ovl-ch-fill')};}):[];
    cardsEl.innerHTML=tl?tl.stages.map(()=>`<button type="button" class="ovl-card"><span class="ovl-card-pic"><img alt="" draggable="false" hidden></span>
      <span class="ovl-card-name"></span><span class="ovl-card-at"></span></button>`).join(''):'';
    cards=tl?[...cardsEl.querySelectorAll('.ovl-card')].map((b,i)=>{const g=tl.stages[i];b.querySelector('.ovl-card-name').textContent=g.name;
      b.querySelector('.ovl-card-at').textContent=`Шаг ${starts.indexOf(tl.lead[g.t0])+1}`;b.addEventListener('click',()=>api.seek(g.t0,true));
      return {b,g,img:b.querySelector('img')};}):[];
    tipOff();setOpen(false);setVid(false);
    // the video download button and settings popover (asked anew for each timeline, as controls.js does)
    const can=!!tl&&!!rec&&rec.can(),szs=can?rec.sizes.slice().sort((a,b)=>parseInt(a)-parseInt(b)):[],oris=can&&szs.length?rec.orients:[];
    recBtn.hidden=!can;vsetBtn.hidden=!szs.length;
    vidEl.innerHTML=!szs.length?'':`<div class="ovl-vid-col"><div class="ovl-vid-h"></div>${szs.map(s=>`<button type="button" class="ovl-vid-opt" data-size="${s}">
      <span class="ovl-vid-txt"></span></button>`).join('')}</div><div class="ovl-vid-col"><div class="ovl-vid-h"></div>${oris.map(o=>`<button type="button" class="ovl-vid-opt" data-orient="${o}">
      ${svg(o==='9:16'?'port':'land')}<span class="ovl-vid-txt"></span><span class="ovl-vid-sub"></span></button>`).join('')}</div>`;
    const hs=vidEl.querySelectorAll('.ovl-vid-h');if(hs.length){hs[0].textContent='Разрешение';hs[1].textContent='Ориентация';}
    szBtns=[...vidEl.querySelectorAll('[data-size]')].map((b,i)=>{const s=szs[i];b.querySelector('.ovl-vid-txt').textContent=s;
      b.addEventListener('click',()=>rec.size(s));return {b,s};});
    oriBtns=[...vidEl.querySelectorAll('[data-orient]')].map((b,i)=>{const o=oris[i];b.querySelector('.ovl-vid-txt').textContent=OVL_ORI[o]||o;
      b.querySelector('.ovl-vid-sub').textContent=o;b.addEventListener('click',()=>rec.orient(o));return {b,o};});
  }
  // t at x px on the screen (the pieces: as long as their stages, gap px apart; in a gap — the end of the piece before it)
  function tAt(x){
    const r=scale.getBoundingClientRect(),w=(r.width-OVL.gap*(chs.length-1))/shown.n;let o=x-r.left;
    for(const {g} of chs){const L=(g.t1-g.t0)*w;if(o<=L)return g.t0+Math.max(0,o)/w;o-=L+OVL.gap;if(o<0)return g.t1;}
    return shown.n;
  }
  // the tip over x: the stage and the step there, the piece under it thicker
  function tipAt(x){
    const r=scale.getBoundingClientRect(),k=segAt(tAt(x)),i=chs.findIndex(({g})=>k<g.t1);
    tipStage.textContent=chs[i].g.name;tipStep.textContent=shown.heads[shown.lead[k]];tip.hidden=false;want=true;tipI=i;tipPicOf();
    const h=(tip.offsetWidth||0)/2;tip.style.left=Math.max(h,Math.min(r.width-h,x-r.left))+'px';
    chs.forEach((c,j)=>c.c.toggleAttribute('data-hover',j===i));
  }
  function tipOff(){tip.hidden=true;tipI=-1;chs.forEach(c=>c.c.removeAttribute('data-hover'));}
  // a picture into img: u (none: none shown)
  const picIn=(img,u)=>{img.hidden=!u;if(u&&img.getAttribute('src')!==u)img.setAttribute('src',u);};
  // the tip's picture: its stage's (none, not yet: none shown); the cards'
  const tipPicOf=()=>picIn(tipPic,urls&&tipI>=0&&urls[tipI]);
  const showPics=()=>{tipPicOf();cards.forEach((c,i)=>picIn(c.img,urls&&urls[i]));};
  // (open: #viewer has data-ovl-cards — the scene's own buttons at its bottom hidden, the bar over them taller than they are lifted)
  const syncPop=()=>el.toggleAttribute('data-pop',open||vidOpen);
  function setOpen(v){open=!!v;panel.hidden=!open;chap.setAttribute('aria-expanded',open);viewer.toggleAttribute('data-ovl-cards',open);
    if(open){want=true;tipOff();if(vidOpen)setVid(false);}syncPop();}
  function setVid(v){vidOpen=!!v&&szBtns.length>0;vidEl.hidden=!vidOpen;vsetBtn.setAttribute('aria-expanded',vidOpen);
    viewer.toggleAttribute('data-ovl-vid',vidOpen);if(vidOpen){tipOff();if(open)setOpen(false);}syncPop();}
  const shut=()=>{if(open)setOpen(false);if(vidOpen)setVid(false);};
  chap.addEventListener('click',()=>setOpen(!open));
  vsetBtn.addEventListener('click',()=>setVid(!vidOpen));
  recBtn.addEventListener('click',()=>{if(!rec)return;shut();rec.start();});
  document.addEventListener('pointerdown',e=>{
    if(open&&!el.contains(e.target))setOpen(false);
    if(vidOpen&&!vidEl.contains(e.target)&&!vsetBtn.contains(e.target))setVid(false);
  });
  window.addEventListener('blur',shut);
  // ▶/⏸; the next step's start (the last step: its end — the end; there: nothing); back — the start of the step it is in (just past it: of the one before)
  const toggle=()=>{if(vidOpen)setVid(false);if(api.state().play)api.pause();else api.play();};
  const next=()=>{if(vidOpen)setVid(false);if(!shown)return;const t=api.state().t;if(t<shown.n-1e-9)api.seek(starts.find(k=>k>stepAt(t))??shown.n);};
  const back=()=>{if(vidOpen)setVid(false);if(!shown)return;const t=api.state().t,s=stepAt(t),i=starts.indexOf(s);api.seek(t-s>OVL.back||i<1?s:starts[i-1]);};
  playBtn.addEventListener('click',toggle);nextBtn.addEventListener('click',next);
  stopBtn.addEventListener('click',()=>{if(vidOpen)setVid(false);api.stop();});
  camBtn.addEventListener('click',()=>{if(vidOpen)setVid(false);api.follow(!api.follow());});
  const typing=e=>{const x=e.target;return !!x&&(/^(INPUT|TEXTAREA|SELECT)$/.test(x.tagName||'')||!!x.isContentEditable);};
  document.addEventListener('keydown',e=>{
    if(e.key==='Escape'){shut();return;}
    if(!live||e.ctrlKey||e.metaKey||e.altKey||typing(e))return;
    const k=e.code;if(k!=='Space'&&(e.shiftKey||k!=='ArrowLeft'&&k!=='ArrowRight'))return;
    e.preventDefault();tap=performance.now();
    if(k==='Space'){space=true;if(!e.repeat)toggle();}else if(k==='ArrowRight')next();else back();
  });
  // (a focused button clicks on Space let go: not then)
  document.addEventListener('keyup',e=>{if(e.code==='Space'&&space){space=false;e.preventDefault();}});
  const mouse=e=>e.pointerType!=='touch';
  scale.addEventListener('pointerdown',e=>{if(!shown||e.button>0)return;if(vidOpen)setVid(false);scale.setPointerCapture(e.pointerId);
    drag={was:api.state().play};api.pause();api.seek(tAt(e.clientX));tipAt(e.clientX);el.toggleAttribute('data-drag',true);});
  scale.addEventListener('pointermove',e=>{if(!shown)return;if(drag)api.seek(tAt(e.clientX));if(drag||mouse(e)&&!open&&!vidOpen)tipAt(e.clientX);});
  const release=e=>{if(drag){const w=drag.was;drag=null;el.toggleAttribute('data-drag',false);if(w&&api.state().t<shown.n)api.play();}
    if(!mouse(e)||open||vidOpen)tipOff();};
  ['pointerup','pointercancel'].forEach(t=>scale.addEventListener(t,release));
  scale.addEventListener('pointerleave',()=>{if(!drag)tipOff();});
  viewer.addEventListener('pointermove',e=>{if(mouse(e)){inside=true;seen=performance.now();}});
  viewer.addEventListener('pointerdown',e=>{if(mouse(e)){inside=true;seen=performance.now();}else tap=performance.now();});
  viewer.addEventListener('pointerleave',e=>{if(mouse(e))inside=false;});
  el.addEventListener('pointerenter',e=>{if(mouse(e))over=true;});
  el.addEventListener('pointerleave',()=>{over=false;});
  // every frame: there while there is a timeline (not recording), seen as the pointer has it, as the player has it
  function sync(tl){
    const on=!!tl&&!(rec&&rec.on());
    if((tl||null)!==shown)build(tl);
    el.hidden=!on;if(on!==live)viewer.toggleAttribute('data-asm',on);live=on;   // (data-asm: on its change only — each room's bar syncs)
    if(!on)shut();
    const now=performance.now(),st=on&&api.state(),vis=on&&(over||!!drag||open||vidOpen||inside&&(!st.play||now-seen<OVL.idle)||now-tap<OVL.idle);
    if(vis!==show){show=vis;el.toggleAttribute('data-show',vis);viewer.toggleAttribute('data-ovl',vis);}
    if(!on)return;
    if(want&&!urls){urls=pics(tl);if(urls)showPics();}   // (drawn now, before the frame)
    const fw=api.follow(),sz=rec?rec.size():'',ori=rec?rec.orient():'',key=[st.t,st.play,fw,sz,ori].join();if(key===key0)return;key0=key;
    const s=stepAt(st.t),j=starts.indexOf(s),g=tl.stages[st.stage];
    el.toggleAttribute('data-play',st.play);playBtn.setAttribute('aria-label',st.play?'Пауза':'Собрать');
    nextBtn.disabled=st.t>=tl.n-1e-9;stopBtn.disabled=st.t<=1e-9&&!st.play;camBtn.setAttribute('aria-pressed',fw);
    label.textContent=`Шаг ${j+1} из ${starts.length}`;chap.hidden=!g;chap.textContent=g?g.name:'';stepEl.textContent=tl.heads[s];
    cards.forEach(({b,g},i)=>{b.toggleAttribute('data-now',i===st.stage);b.toggleAttribute('data-done',st.t>=g.t1);});
    if(szBtns.length){
      vsetRes.textContent=sz;vsetBtn.setAttribute('data-ori',ori);
      vsetBtn.setAttribute('title',`Настройки видео: ${sz}, ${(OVL_ORI[ori]||ori).toLowerCase()} (${ori})`);
      recBtn.setAttribute('title',`Скачать видео (${sz}, ${ori})`);
      szBtns.forEach(({b,s})=>b.setAttribute('aria-pressed',s===sz));
      oriBtns.forEach(({b,o})=>b.setAttribute('aria-pressed',o===ori));
    }else if(rec)recBtn.setAttribute('title','Записать сборку в видео');
    // each piece filled as far as its stage is; the knob there (past the gaps of the pieces before)
    chs.forEach(({g,fill})=>{fill.style.width=+(Math.max(0,Math.min(1,(st.t-g.t0)/(g.t1-g.t0)))*100).toFixed(2)+'%';});
    const i=Math.max(0,chs.findIndex(({g})=>st.t<g.t1||g===chs[chs.length-1].g));
    knob.style.left=`calc(${+(st.t/tl.n).toFixed(5)} * (100% - ${OVL.gap*(chs.length-1)}px) + ${OVL.gap*i}px)`;
  }
  return {sync};
}
