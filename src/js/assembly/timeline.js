/* ---------- the scenario on one timeline (scenario: order.js) ----------
   One timeline of segments, ASM.s seconds each, the stages in turn. A board's segment: it flies from its heap, turning, to IN out
   from its place along the way it comes (go), for ASM.fly of it, and slides in (a carcass's base, a sub-assembly's: straight to its place);
   a sub-assembly's coming in as one. A carcass is put together where it lies (behind its heap: pose.js, geo) on its base (lying);
   it stands up there (its order's stand: what comes after goes on it standing; rolled over onto its onto first: as that leaves it) or on
   its way to its place; then onto its place — turned back on the way — to
   IN in front of it (the stage's go), and in. A stage's boards on the places go on where they stand. A sub-assembly is put together
   IN out from its place, raised so nothing of it goes lower than the base's outer face (standing: the carcass's bottom, the floor).
   A carcass put up right after it is built: no stage of its own — the end of that one.
   A caravan's step: its boards each ASM.train of a segment after the one before, as many whole segments as that takes.
   → {n, names: each segment's, lead: each segment's step's first segment,
   stages: [{name, t0, t1, parts: its boards, u: the carcass built (none: null)}], at: Map(part → {i: its segment, u: its carcass (null: on the places), off: [mm]
   from its place where it goes on, go, lie: put together lying, moves: [{i, from, to}] — the sub-assemblies it comes in with}),
   units: Map(u → {R: standing → lying (3×3, rows), cS: the middle of its boards standing, cs: their box's corners from cS, up: its
   standing up's segment (−1: none), spot: it stands up where it is put together, standing up: rolled over its long way (z) roll, tipped over
   x tip, turned about y back by turn (radians) — then turned yaw about y as it stands (rolled over: as that leaves it), put: its putting up's segment, go, low: its lowest lying
   (from cS, mm), cl: its lying boards' box's corners (from cS), box: [x0, x1, z0, z1] it takes there lying or standing (from cS)})} */
// how low board q goes at off o from its place in frame M (its y up; M a turn by right angles), mm
const lowAt=(M,q,o)=>{const r=M[1],j=r.findIndex(v=>Math.abs(v)>.5),k='xyz'[j];return r[j]>0?q[k+'0']+o[j]:-(q[k+'1']+o[j]);};
// board b's outer face among the boards rest (away from them, along its thickness): its normal standing
const outer=(b,rest)=>{const K='xyz',j=board(b).t,mid=q=>(q[K[j]+'0']+q[K[j]+'1'])/2,n=[0,0,0];
  n[j]=rest.length&&rest.reduce((s,q)=>s+mid(q),0)/rest.length>mid(b)?-1:1;return n;};
/* a carcass on its base (its steps' first board): standing → lying — the base's outer face down, the carcass's up toward the wall (−z); a
   base across y: as it stands (upside down: a base that is its top) */
function lying(steps){
  const n=outer(steps[0].parts[0],steps.slice(1).flatMap(s=>s.parts));
  if(n[1])return n[1]<0?I3:[[1,0,0],[0,-1,0],[0,0,-1]];
  return [[-n[2],0,n[0]],n.map(v=>-v),[0,-1,0]];   // n → −y, y → −z, n × y → x
}
function timeline(sc){
  const at=new Map(),names=[],lead=[],stages=[],units=new Map(),K='xyz',O=[0,0,0],seg=(s,l)=>(lead.push(l??names.length),names.push(s)-1);
  // the steps es onto frame M of carcass u (null: the places), each board off from its place; fl: how low a sub-assembly may go in M
  const run=(es,u,M,fl,off,lie)=>es.forEach(s=>{
    if(!s.sub){const n=s.parts.length,c=s.caravan?ASM.train:0,i=seg(s.parts[0].name+(n>1?' ×'+n:''));
      s.parts.forEach((q,k)=>at.set(q,{i:i+k*c,u,off,go:s.base?null:s.go,lie,moves:[]}));
      for(let k=1;k<Math.ceil(1+(n-1)*c-1e-9);k++)seg(names[i],i);return;}
    const o=s.go?pre(off,s.go):off.slice();
    const low=Math.min(...s.sub.flatMap(t=>t.parts.map(q=>Math.min(lowAt(M,q,o),t.go?lowAt(M,q,pre(o,t.go)):Infinity))));
    if(low<fl){const r=M[1],j=r.findIndex(v=>Math.abs(v)>.5);o[j]+=Math.sign(r[j])*(fl-low);}
    run(s.sub,u,M,fl,o,lie);
    if(o.some((v,j)=>v!==off[j])){const i=seg(s.parts[0].name+' (в сборе)');s.parts.forEach(q=>at.get(q).moves.push({i,from:o,to:off}));}
  });
  sc.stages.forEach(g=>{const t0=names.length;
    if(g.kind==='build'){
      const ps=g.steps.flatMap(s=>s.parts),lo=k=>Math.min(...ps.map(q=>q[k+'0'])),hi=k=>Math.max(...ps.map(q=>q[k+'1']));
      const R=lying(g.steps),cS=[...K].map(k=>(lo(k)+hi(k))/2),cs=[...Array(8)].map((_,i)=>[...K].map((k,j)=>(i>>j&1?hi(k):lo(k))-cS[j]));
      const lie=g.steps.slice(0,g.stand),x={R,cS,cs,up:-1,spot:false,put:-1,go:null};units.set(g.u,x);
      // rolled over onto its onto (its outer face down), tipped over x (its up from the wall up), turned about y as it stood
      const v=g.onto?mv3(R,outer(g.onto,lie.flatMap(s=>s.parts).filter(q=>q!==g.onto))):[0],roll=v[0]>.5?-Math.PI/2:v[0]<-.5?Math.PI/2:0;
      const P=mm3(rotZ(roll),R),tip=P[2][1]<-.5?Math.PI/2:P[1][1]<-.5?Math.PI:0,F=mm3(rotX(tip),P),turn=Math.atan2(-F[2][0],F[0][0]);
      Object.assign(x,{roll,tip,turn,yaw:roll?turn:0});
      run(lie,g.u,R,Math.min(...lie.flatMap(s=>s.parts).map(q=>lowAt(R,q,O))),O,true);
      if(g.stand<g.steps.length){x.spot=true;if(!isI3(R))x.up=seg('Поднять стоймя');
        run(g.steps.slice(g.stand),g.u,I3,lo('y'),O,false);}
    }else if(g.kind==='install'){const x=units.get(g.u);if(!x.spot&&!isI3(x.R))x.up=seg('Поднять стоймя');x.put=seg('На место');x.go=g.go;}
    else run(g.steps,null,I3,0,O,false);
    // a carcass put up right after it is built: the end of that stage (its steps: standing up, onto its place)
    const last=stages[stages.length-1];
    if(g.kind==='install'&&last&&last.u===g.u)last.t1=names.length;
    else stages.push({name:g.name,t0,t1:names.length,parts:g.kind==='install'?g.parts:g.steps.flatMap(s=>s.parts),u:g.kind==='build'?g.u:null});
  });
  units.forEach((x,u)=>{
    const es=[...at].filter(([,a])=>a.u===u&&a.lie),c1=mv3(x.R,x.cS)[1];
    x.low=Math.min(...es.flatMap(([q,a])=>[a.off,...a.go?[pre(a.off,a.go)]:[],...a.moves.map(m=>m.from)].map(o=>lowAt(x.R,q,o))))-c1;
    const r1=j=>[Math.min(...es.map(([q])=>q[K[j]+'0'])),Math.max(...es.map(([q])=>q[K[j]+'1']))];
    x.cl=[...Array(8)].map((_,i)=>[0,1,2].map(j=>r1(j)[i>>j&1]-x.cS[j]));
    const L=x.cs.map(p=>mv3(x.R,p)),T=rotY(x.yaw),P=mm3(rotZ(x.roll),x.R);
    const all=x.spot?[...L,...x.cs.map(p=>mv3(P,p)),...x.cs.map(p=>mv3(T,p))]:L,r=j=>[Math.min(...all.map(p=>p[j])),Math.max(...all.map(p=>p[j]))];
    x.box=[...r(0),...r(2)];
  });
  return {n:names.length,names,lead,stages,at,units};
}
