/* ---------- the roadmap in the room's panel (its element el: #px-asm; a room with a scenario, while laid out) ----------
   ▶/⏸, ▶| (the next step: the one it is in or about to start, to its end), ■, the stages — each a dot on a line (a button: to its start; its name too), its name, its slider (its segments), under the one
   it is in its steps (each a button: to its start — a caravan's one for all its segments; the ones done marked, the one it is in or about
   to start too), once opened: by ▶, a
   stage or step clicked, a slider, or off the start (■ — none open). The line under a dot fills as its stage goes, the dots of the
   stages done are filled, the one it is in marked. A slider held: it waits; let go — on, as it was. A stage under the cursor or in focus
   (its dot, its slider): its boards as they are, the others see-through (lit; onLit — the layout shows it).
   All through the player's api (player.js). → {sync(tl): every frame — tl: the timeline shown (none: hidden), lit() → its boards | null} */
const ICON={play:'M2 1l9 5-9 5z',pause:'M2 1h3v10H2zM7 1h3v10H7z',stop:'M2 2h8v8H2z',next:'M1 1l7 5-7 5zM9 1h2v10H9z'};
const svg=(k,c='')=>`<svg viewBox="0 0 12 12" class="${c}" aria-hidden="true"><path d="${ICON[k]}"/></svg>`;
function roadmap(el,api,onLit){
  let shown=null,key0='',drag=null,lis=[],lit=null,playBtn=null,open=false;
  function build(tl){
    shown=tl;key0='';lis=[];drag=null;lit=null;open=false;
    el.innerHTML=!tl?'':`<h3>Сборка</h3><div class="asm-ctl"><button type="button" class="asm-play" aria-label="Собрать">${svg('play','i-play')}${svg('pause','i-pause')}</button>
      <button type="button" class="asm-next" aria-label="Следующий шаг">${svg('next')}</button>
      <button type="button" class="asm-stop" aria-label="В начало">${svg('stop')}</button></div><ol class="asm-stages">${tl.stages.map(g=>`<li class="asm-stage">
      <span class="asm-line"><span class="asm-fill"></span></span><button type="button" class="asm-dot" aria-label="К этапу «${g.name}»"></button>
      <div class="asm-body"><div class="asm-name">${g.name}</div><input class="asm-t" type="range" min="0" max="${g.t1-g.t0}" step="any" value="0"
      aria-label="Ход этапа «${g.name}»"><ol class="asm-steps" hidden>${tl.names.slice(g.t0,g.t1).map((nm,j)=>tl.lead[g.t0+j]!==g.t0+j?'':`<li>
      <button type="button" class="asm-sub" data-k="${g.t0+j}">${nm}</button></li>`).join('')}</ol></div></li>`).join('')}</ol>`;
    if(!tl)return;
    playBtn=el.querySelector('.asm-play');playBtn.addEventListener('click',()=>{open=true;if(api.state().play)api.pause();else api.play();});
    el.querySelector('.asm-next').addEventListener('click',()=>{open=true;api.next();});
    el.querySelector('.asm-stop').addEventListener('click',()=>{open=false;api.stop();});
    const to=k=>{open=true;api.seek(k);};
    lis=[...el.querySelectorAll('.asm-stage')].map((li,i)=>{   // (a NodeList: no map)
      const g=tl.stages[i],q=c=>li.querySelector(c),s=q('.asm-t');
      ['.asm-dot','.asm-name'].forEach(c=>q(c).addEventListener('click',()=>to(g.t0)));
      const grab=()=>{drag={s,was:api.state().play};api.pause();};
      const release=()=>{if(!drag||drag.s!==s)return;const w=drag.was;drag=null;if(w&&api.state().t<tl.n)api.play();};
      s.addEventListener('pointerdown',grab);
      s.addEventListener('input',()=>{if(!drag)grab();to(g.t0+ +s.value);});
      ['pointerup','pointercancel','change'].forEach(t=>s.addEventListener(t,release));
      const hl=v=>{lit=v?new Set(g.parts):null;onLit();};
      li.addEventListener('pointerenter',e=>{if(e.pointerType!=='touch')hl(true);});
      li.addEventListener('pointerleave',e=>{if(e.pointerType!=='touch')hl(false);});
      li.addEventListener('focusin',()=>hl(true));li.addEventListener('focusout',()=>hl(false));
      const subs=[...li.querySelectorAll('.asm-sub')].map(b=>{const k=+b.dataset.k;b.addEventListener('click',()=>to(k));
        let e=k+1;while(tl.lead[e]===k)e++;return {li:b.parentElement,k,e};});   // (e: where it ends)
      return {li,g,s,fill:q('.asm-fill'),steps:q('.asm-steps'),subs};
    });
  }
  // every frame: shown while there is a timeline (its stages anew for a new one), as the player has it
  function sync(tl){
    el.hidden=!tl;if(tl!==shown)build(tl);if(!tl)return;
    const st=api.state(),key=[st.t,st.play,!!drag,open].join();if(key===key0)return;key0=key;
    const opened=open||st.t>0||st.play;   // (its steps under the stage it is in)
    el.toggleAttribute('data-play',st.play);playBtn.setAttribute('aria-label',st.play?'Пауза':'Собрать');
    const k=Math.min(st.n-1,Math.floor(st.t+1e-9));   // (the segment it is in or about to start: state's step)
    // each stage only when it changed (going: the one it is in)
    lis.forEach((x,i)=>{const {li,g,s,fill,steps,subs}=x,f=Math.max(0,Math.min(1,(st.t-g.t0)/(g.t1-g.t0))),now=i===st.stage;
      const key=[f,now&&k,drag&&drag.s===s,now&&opened].join();if(key===x.key)return;x.key=key;
      li.toggleAttribute('data-done',st.t>=g.t1);li.toggleAttribute('data-now',now);
      fill.style.height=+(f*100).toFixed(1)+'%';if(!drag||drag.s!==s)s.value=String(f*(g.t1-g.t0));
      steps.hidden=!(now&&opened);subs.forEach(b=>{b.li.toggleAttribute('data-done',st.t>=b.e);b.li.toggleAttribute('data-now',b.k===tl.lead[k]);});});
  }
  return {sync,lit:()=>lit};
}
