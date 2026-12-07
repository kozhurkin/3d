/* ---------- the player over the scene (ASSEMBLY-OVERLAY.md): a bar at the bottom of #viewer, as a video player has it ----------
   ▶/⏸, ⏭ (the next step's start — going or not, as it was; on the last: none), «Шаг k из N · its stage › its step» (the step t is in or
   about to start, player.js: state; a step — the segments of one lead, as in the roadmap; its name — heads), the scale (a click: there).
   Seen (data-show): the pointer moved over the scene; going and the pointer still OVL.idle ms — not; paused — while the pointer is on the
   scene; over the bar itself — kept; off the scene — not; touched — for OVL.idle. None while recording (rec.on()). Seen — #viewer has
   data-ovl: the scene's own buttons at its bottom («i», the camera's, the mini view) above it.
   All through the player's api (player.js). → {sync(tl): every frame — tl: the timeline shown (none: no bar)} */
const OVL={idle:2500};
function overlay(api,rec){
  const el=document.createElement('div');el.className='ovl';el.hidden=true;
  el.innerHTML=`<div class="ovl-scale" aria-hidden="true"><i class="ovl-fill"></i></div><div class="ovl-row">
    <button type="button" class="ovl-play" aria-label="Собрать">${svg('play','i-play')}${svg('pause','i-pause')}</button>
    <button type="button" class="ovl-next" aria-label="Следующий шаг">${svg('next')}</button><span class="ovl-label"></span></div>`;
  viewer.appendChild(el);
  const q=c=>el.querySelector(c),playBtn=q('.ovl-play'),nextBtn=q('.ovl-next'),scale=q('.ovl-scale'),fill=q('.ovl-fill'),label=q('.ovl-label');
  // the timeline shown, its steps' starts (segments); the pointer: last moved (ms), on the scene, over the bar; last touched; seen
  let shown=null,starts=[],seen=-Infinity,inside=false,over=false,tap=-Infinity,show=false,key0='';
  // the step t is in or about to start: its start (segments)
  const stepAt=t=>shown.lead[Math.min(shown.n-1,Math.floor(t+1e-9))];
  playBtn.addEventListener('click',()=>{if(api.state().play)api.pause();else api.play();});
  nextBtn.addEventListener('click',()=>{if(!shown)return;const s=stepAt(api.state().t),e=starts.find(k=>k>s);if(e!=null)api.seek(e);});
  scale.addEventListener('click',e=>{if(!shown)return;const r=scale.getBoundingClientRect();api.seek((e.clientX-r.left)/r.width*shown.n);});
  const mouse=e=>e.pointerType!=='touch';
  viewer.addEventListener('pointermove',e=>{if(mouse(e)){inside=true;seen=performance.now();}});
  viewer.addEventListener('pointerdown',e=>{if(mouse(e)){inside=true;seen=performance.now();}else tap=performance.now();});
  viewer.addEventListener('pointerleave',e=>{if(mouse(e))inside=false;});
  el.addEventListener('pointerenter',e=>{if(mouse(e))over=true;});
  el.addEventListener('pointerleave',()=>{over=false;});
  // every frame: there while there is a timeline (not recording), seen as the pointer has it, as the player has it
  function sync(tl){
    const on=!!tl&&!(rec&&rec.on());
    if(tl!==shown){shown=tl||null;key0='';starts=tl?tl.lead.flatMap((l,i)=>l===i?[i]:[]):[];}
    el.hidden=!on;
    const now=performance.now(),st=on&&api.state(),vis=on&&(over||inside&&(!st.play||now-seen<OVL.idle)||now-tap<OVL.idle);
    if(vis!==show){show=vis;el.toggleAttribute('data-show',vis);viewer.toggleAttribute('data-ovl',vis);}
    if(!on)return;
    const key=[st.t,st.play].join();if(key===key0)return;key0=key;
    const s=stepAt(st.t),j=starts.indexOf(s),g=tl.stages[st.stage];
    el.toggleAttribute('data-play',st.play);playBtn.setAttribute('aria-label',st.play?'Пауза':'Собрать');
    nextBtn.disabled=j>=starts.length-1;fill.style.width=+(st.t/tl.n*100).toFixed(2)+'%';
    label.textContent=`Шаг ${j+1} из ${starts.length}`+(g?` · ${g.name} › ${tl.heads[s]}`:'');
  }
  return {sync};
}
