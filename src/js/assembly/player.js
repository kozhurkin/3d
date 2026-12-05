/* ---------- how far the cabinet is put together, going or not ----------
   tlNow() — the timeline to put together now (none: nothing — not laid out, a room with no scenario), geoOf(tl) — where each carcass
   is put together, how high each board flies (pose.js: geo). A: the timeline taken, its geo, how far (t: segments), going. Back to the
   start (reset): a new layout group (a rebuilt cabinet), away from the room, the layout put away.
   api — VIEWS[id].assembly: play() — from where it is (from the start at the end), pause(), stop() — back to the start, seek(t) — t
   segments in, stages() → [{name, t0, t1}] (segments), state() → {t, n, play, step: the name of the segment t is in or starts (the last
   at the end), stage: the one that segment is in}. Nothing to put together: false, [] */
function player(tlNow,geoOf){
  const A={tl:null,geo:null,t:0,play:false},reset=()=>Object.assign(A,{tl:null,geo:null,t:0,play:false});
  const take=()=>{if(A.tl)return true;const tl=tlNow();if(!tl)return false;Object.assign(A,{tl,geo:geoOf(tl)});return true;};
  // how far it is put together as shown (reduce: a board at its place once its segment is over); has board m left its heap (its segment started)?
  const shown=()=>reduce?Math.floor(A.t+1e-9):A.t,off=m=>{const a=A.tl&&A.tl.at.get(m.userData.part);return !!a&&shown()>(a.bench?a.bench.i:a.i);};
  // dt seconds on, if going and lying (laid: every board in its heap); stops at the end
  const tick=(dt,laid)=>{if(A.play&&laid){A.t=Math.min(A.tl.n,A.t+dt/ASM.s);if(A.t>=A.tl.n)A.play=false;}};
  const api={
    play(){if(!take())return false;if(A.t>=A.tl.n)A.t=0;A.play=true;return true;},
    pause(){A.play=false;},
    stop(){A.play=false;A.t=0;},
    seek(t){if(!take())return false;A.t=Math.max(0,Math.min(A.tl.n,t));return true;},
    stages:()=>take()?A.tl.stages.map(({name,t0,t1})=>({name,t0,t1})):[],
    state(){take();const tl=A.tl,t=A.t;if(!tl)return {t,n:0,play:A.play,stage:-1,step:null};
      const k=Math.min(tl.n-1,Math.floor(t+1e-9));return {t,n:tl.n,play:A.play,stage:tl.stages.findIndex(g=>k<g.t1),step:tl.names[k]};}
  };
  return {A,api,take,reset,shown,off,tick};
}
