/* ---------- how far the cabinet is put together, going or not ----------
   tlNow() — the timeline to put together now (none: nothing — not laid out, a room with no scenario), geoOf(tl) — where each carcass
   is put together, how high each board flies (pose.js: geo). A: the timeline taken, its geo, how far (t: segments), going. Back to the
   start (reset): a new layout group (a rebuilt cabinet), away from the room, the layout put away.
   api — VIEWS[id].assembly: play() — from where it is (from the start at the end), next() — the step it is in or about to start (the
   timeline's lead: a step's segments) to its end, then it waits (at the end: the first one), pause(), stop() — back to the start, seek(t) — t
   segments in (going a step: the one t is at, to its end; ahead: a stage's start — api.js: cam), stages() → [{name, t0, t1}] (segments),
   shots() — where the camera looks on each segment (shots.js), sight(i, theta,
   phi) — what of segment i it sees from there (shots.js: sights), walled(i, theta, phi) — is the camera there past a wall, state() → {t, n,
   play, step: the name of the segment t is in or starts (the last at the end), stage: the one that segment is in}. Nothing to put
   together: false, []. follow(v) — does the camera follow it (api.js: cam), v: should it (none: as it is): the user's want (the
   panel's button: controls.js), the camera not theirs (A.hands: they moved it — then not till ▶, ▶|, ■, or v) */
function player(tlNow,geoOf){
  const A={tl:null,geo:null,t:0,play:false,until:null,want:true,hands:false,ahead:false};
  const reset=()=>Object.assign(A,{tl:null,geo:null,t:0,play:false,until:null,hands:false,ahead:false});
  const take=()=>{if(A.tl)return true;const tl=tlNow();if(!tl)return false;Object.assign(A,{tl,geo:geoOf(tl)});return true;};
  // how far it is put together as shown (reduce: a board at its place once its segment is over); has board m left its heap (its segment started)?
  const shown=()=>reduce?Math.floor(A.t+1e-9):A.t,off=m=>{const a=A.tl&&A.tl.at.get(m.userData.part);return !!a&&shown()>(a.bench?a.bench.i:a.i);};
  /* dt seconds on, if going and lying (laid: every board in its heap); stops at the end (going a step: at its end — until). The camera
     following it: each segment waits for it — stops where it starts, on while the camera is on its way to its shot (moving: api.js); not
     one a board flies across (a caravan's: tl.ties — one shot) */
  const tick=(dt,laid,moving)=>{if(!A.play||!laid)return;const e=A.until??A.tl.n,cam=api.follow()&&!reduce;
    if(cam&&moving&&Math.abs(A.t-Math.round(A.t))<1e-9)return;
    const k=Math.floor(A.t+1e-9)+1;A.t=Math.min(e,A.t+dt/ASM.s);if(cam&&k<e&&A.t>=k&&!A.tl.ties.has(k))A.t=k;
    if(Math.abs(A.t-Math.round(A.t))<1e-9)A.t=Math.round(A.t);   // (a segment's start: whole — not off it by what adding left)
    if(A.t>=e){A.play=false;A.until=null;}};
  // where the step it is in or about to start ends (segments): the first whose end is ahead of t
  const stepEnd=t=>{const L=A.tl.lead;let e=1;while(e<A.tl.n&&(L[e]!==e||e<=t+1e-9))e++;return e;};
  const api={
    play(){if(!take())return false;if(A.t>=A.tl.n)A.t=0;A.play=true;A.until=null;A.hands=false;A.ahead=false;return true;},
    next(){if(!take())return false;if(A.t>=A.tl.n-1e-9)A.t=0;A.until=stepEnd(A.t);A.play=true;A.hands=false;A.ahead=false;return true;},
    pause(){A.play=false;A.until=null;},
    stop(){A.play=false;A.until=null;A.t=0;A.hands=false;A.ahead=false;},
    follow(v){if(v!==undefined){A.want=!!v;A.hands=false;}return A.want&&!A.hands;},
    /* (going a step — next: now the one it is at, to its end; not back to where the step before ended. ahead: to a stage's start —
       paused, the camera on the segment starting there (the camera the player's again), not on the one just over: the stage before's end) */
    seek(t,ahead){if(!take())return false;A.t=Math.max(0,Math.min(A.tl.n,t));A.ahead=!!ahead;if(ahead)A.hands=false;if(A.until!=null)A.until=stepEnd(A.t);return true;},
    stages:()=>take()?A.tl.stages.map(({name,t0,t1})=>({name,t0,t1})):[],
    shots:()=>take()?A.geo.shots():[],
    sight:(i,theta,phi)=>take()?A.geo.sight(i,theta,phi):null,walled:(i,theta,phi)=>take()?A.geo.walled(i,[theta,phi]):null,
    state(){take();const tl=A.tl,t=A.t;if(!tl)return {t,n:0,play:A.play,stage:-1,step:null};
      const k=Math.min(tl.n-1,Math.floor(t+1e-9));return {t,n:tl.n,play:A.play,stage:tl.stages.findIndex(g=>k<g.t1),step:tl.names[k]};}
  };
  return {A,api,take,reset,shown,off,tick};
}
