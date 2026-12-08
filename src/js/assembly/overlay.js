/* ---------- the player over the scene (docs/done/ASSEMBLY-OVERLAY.md): a bar at the bottom of #viewer, as a video player has it ----------
   ▶/⏸, ⏭ (the next step's start — going or not, as it was; on the last: none), «Шаг k из N», its stage (a button: the cards), its step
   (the step t is in or about to start, player.js: state; a step — the segments of one lead; its name — heads), the scale.
   The cards («Изделия», over the scale; its stage's button — open, closed; ✕, Esc, a click on the scene — closed; a drag on it — the
   camera's, not a click: OVL.click px moved at most): a card for each stage — its picture, its name, its first
   step's number; the one it is in marked (data-now), the ones done too (data-done); a click — to its start (seek t0), still open. Open:
   the bar kept, the scene's own buttons at its bottom hidden (#viewer: data-ovl-cards); not there (the layout put away, recording) —
   closed. A new timeline: closed.
   The scale: the stages each a piece as long as it is (segments), OVL.gap px apart, filled as far as it is put together, a knob there.
   The pointer over it: the piece under it thicker (data-hover), over it a tip — the stage's picture, the stage and the step there. Pressed — there, dragged —
   on with it: it waits meanwhile, let go — on, if it was going (as ▶| does). The camera stays as it is (the canvas does
   not get it).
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
const OVL={idle:2500,gap:2,back:.5,click:6};
function overlay(api,rec,pics){
  const el=document.createElement('div');el.className='ovl';el.hidden=true;
  el.innerHTML=`<div class="ovl-panel" hidden><div class="ovl-panel-head"><b>Изделия</b>
    <button type="button" class="ovl-panel-x" aria-label="Закрыть">${svg('x')}</button></div><div class="ovl-cards"></div></div>
    <div class="ovl-scale" aria-hidden="true"><div class="ovl-chs"></div><i class="ovl-knob"></i>
    <span class="ovl-tip" hidden><img class="ovl-tip-pic" alt="" hidden><b class="ovl-tip-stage"></b><span class="ovl-tip-step"></span></span></div><div class="ovl-row">
    <button type="button" class="ovl-play" aria-label="Собрать">${svg('play','i-play')}${svg('pause','i-pause')}</button>
    <button type="button" class="ovl-next" aria-label="Следующий шаг">${svg('next')}</button><span class="ovl-label"></span>
    <button type="button" class="ovl-chap" aria-expanded="false" title="Изделия шкафа: к началу сборки любого"></button><span class="ovl-step"></span></div>`;
  viewer.appendChild(el);
  const q=c=>el.querySelector(c),playBtn=q('.ovl-play'),nextBtn=q('.ovl-next'),scale=q('.ovl-scale'),label=q('.ovl-label');
  const chsEl=q('.ovl-chs'),knob=q('.ovl-knob'),tip=q('.ovl-tip'),tipStage=q('.ovl-tip-stage'),tipStep=q('.ovl-tip-step'),tipPic=q('.ovl-tip-pic');
  const panel=q('.ovl-panel'),cardsEl=q('.ovl-cards'),chap=q('.ovl-chap'),stepEl=q('.ovl-step');
  chsEl.style.gap=OVL.gap+'px';
  /* the timeline shown, its steps' starts (segments), its stages' pieces ({c, g, fill}); the pointer: last moved (ms), on the scene, over the
     bar; last touched; seen; the scale dragged ({was: going}); the stages' pictures (none yet: null), wanted; the stage the tip is over;
     the cards ({b, g, img}), open */
  let shown=null,starts=[],chs=[],seen=-Infinity,inside=false,over=false,tap=-Infinity,show=false,key0='',drag=null,live=false,space=false,urls=null,want=false,tipI=-1,cards=[],open=false;
  // the segment t is in or about to start, the start of its step
  const segAt=t=>Math.min(shown.n-1,Math.floor(t+1e-9)),stepAt=t=>shown.lead[segAt(t)];
  function build(tl){
    shown=tl||null;key0='';drag=null;urls=null;starts=tl?tl.lead.flatMap((l,i)=>l===i?[i]:[]):[];
    chsEl.innerHTML=tl?tl.stages.map(()=>'<i class="ovl-ch"><i class="ovl-ch-fill"></i></i>').join(''):'';
    chs=tl?[...chsEl.querySelectorAll('.ovl-ch')].map((c,i)=>{const g=tl.stages[i];c.style.flexGrow=String(g.t1-g.t0);
      return {c,g,fill:c.querySelector('.ovl-ch-fill')};}):[];
    cardsEl.innerHTML=tl?tl.stages.map(()=>`<button type="button" class="ovl-card"><span class="ovl-card-pic"><img alt="" hidden></span>
      <span class="ovl-card-name"></span><span class="ovl-card-at"></span></button>`).join(''):'';
    cards=tl?[...cardsEl.querySelectorAll('.ovl-card')].map((b,i)=>{const g=tl.stages[i];b.querySelector('.ovl-card-name').textContent=g.name;
      b.querySelector('.ovl-card-at').textContent=`Шаг ${starts.indexOf(tl.lead[g.t0])+1}`;b.addEventListener('click',()=>api.seek(g.t0,true));
      return {b,g,img:b.querySelector('img')};}):[];
    tipOff();setOpen(false);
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
  function setOpen(v){open=!!v;panel.hidden=!open;chap.setAttribute('aria-expanded',open);viewer.toggleAttribute('data-ovl-cards',open);if(open)want=true;}
  chap.addEventListener('click',()=>setOpen(!open));q('.ovl-panel-x').addEventListener('click',()=>setOpen(false));
  // a click on the scene (pressed and let go there, moved less than OVL.click px; any button, a finger): closed
  let down=null;
  canvas.addEventListener('pointerdown',e=>{down=open?{x:e.clientX,y:e.clientY}:null;});
  canvas.addEventListener('pointerup',e=>{if(down&&Math.hypot(e.clientX-down.x,e.clientY-down.y)<OVL.click)setOpen(false);down=null;});
  // ▶/⏸; the next step's start (the last step: its end — the end; there: nothing); back — the start of the step it is in (just past it: of the one before)
  const toggle=()=>{if(api.state().play)api.pause();else api.play();};
  const next=()=>{if(!shown)return;const t=api.state().t;if(t<shown.n-1e-9)api.seek(starts.find(k=>k>stepAt(t))??shown.n);};
  const back=()=>{if(!shown)return;const t=api.state().t,s=stepAt(t),i=starts.indexOf(s);api.seek(t-s>OVL.back||i<1?s:starts[i-1]);};
  playBtn.addEventListener('click',toggle);nextBtn.addEventListener('click',next);
  const typing=e=>{const x=e.target;return !!x&&(/^(INPUT|TEXTAREA|SELECT)$/.test(x.tagName||'')||!!x.isContentEditable);};
  document.addEventListener('keydown',e=>{
    if(e.key==='Escape'){if(open)setOpen(false);return;}
    if(!live||e.ctrlKey||e.metaKey||e.altKey||typing(e))return;
    const k=e.code;if(k!=='Space'&&(e.shiftKey||k!=='ArrowLeft'&&k!=='ArrowRight'))return;
    e.preventDefault();tap=performance.now();
    if(k==='Space'){space=true;if(!e.repeat)toggle();}else if(k==='ArrowRight')next();else back();
  });
  // (a focused button clicks on Space let go: not then)
  document.addEventListener('keyup',e=>{if(e.code==='Space'&&space){space=false;e.preventDefault();}});
  const mouse=e=>e.pointerType!=='touch';
  scale.addEventListener('pointerdown',e=>{if(!shown||e.button>0)return;scale.setPointerCapture(e.pointerId);
    drag={was:api.state().play};api.pause();api.seek(tAt(e.clientX));tipAt(e.clientX);el.toggleAttribute('data-drag',true);});
  scale.addEventListener('pointermove',e=>{if(!shown)return;if(drag)api.seek(tAt(e.clientX));if(drag||mouse(e))tipAt(e.clientX);});
  const release=e=>{if(drag){const w=drag.was;drag=null;el.toggleAttribute('data-drag',false);if(w&&api.state().t<shown.n)api.play();}
    if(!mouse(e))tipOff();};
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
    el.hidden=!on;if(on!==live)viewer.toggleAttribute('data-asm',on);live=on;   // (on its change only: each room's bar syncs)if(!on&&open)setOpen(false);
    const now=performance.now(),st=on&&api.state(),vis=on&&(over||!!drag||open||inside&&(!st.play||now-seen<OVL.idle)||now-tap<OVL.idle);
    if(vis!==show){show=vis;el.toggleAttribute('data-show',vis);viewer.toggleAttribute('data-ovl',vis);}
    if(!on)return;
    if(want&&!urls){urls=pics(tl);if(urls)showPics();}   // (drawn now, before the frame)
    const key=[st.t,st.play].join();if(key===key0)return;key0=key;
    const s=stepAt(st.t),j=starts.indexOf(s),g=tl.stages[st.stage];
    el.toggleAttribute('data-play',st.play);playBtn.setAttribute('aria-label',st.play?'Пауза':'Собрать');
    nextBtn.disabled=st.t>=tl.n-1e-9;
    label.textContent=`Шаг ${j+1} из ${starts.length}`;chap.hidden=!g;chap.textContent=g?g.name:'';stepEl.textContent=tl.heads[s];
    cards.forEach(({b,g},i)=>{b.toggleAttribute('data-now',i===st.stage);b.toggleAttribute('data-done',st.t>=g.t1);});
    // each piece filled as far as its stage is; the knob there (past the gaps of the pieces before)
    chs.forEach(({g,fill})=>{fill.style.width=+(Math.max(0,Math.min(1,(st.t-g.t0)/(g.t1-g.t0)))*100).toFixed(2)+'%';});
    const i=Math.max(0,chs.findIndex(({g})=>st.t<g.t1||g===chs[chs.length-1].g));
    knob.style.left=`calc(${+(st.t/tl.n).toFixed(5)} * (100% - ${OVL.gap*(chs.length-1)}px) + ${OVL.gap*i}px)`;
  }
  return {sync};
}
