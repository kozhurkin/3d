/* ---------- the scenario on one timeline (scenario: order.js) ----------
   One timeline of segments, ASM.s seconds each, the stages in turn. A board's segment: it flies from its heap, turning, to IN out
   from its place along the way it comes (go), for ASM.fly of it, and slides in (a carcass's base, a sub-assembly's: straight to its place);
   a sub-assembly's coming in as one. A carcass is put together where it lies (behind its heap: pose.js, geo) on its base (lying);
   it stands up there (its order's stand: what comes after goes on it standing; rolled over onto its onto first — as that leaves it) or
   on its way to its place; then onto its place — turned back on the way — to IN in front of it (the stage's go), and in. Carcasses put
   up as one: each stood up, the others onto the first where it stands («Состыковать»: the fittings between them — their pins before,
   their screws after), then all of it onto its place, as the first goes. A stage's
   boards on the places go on where they stand. A sub-assembly is put together
   IN out from its place, raised so nothing of it goes lower than the base's outer face (standing: the carcass's bottom, the floor).
   A carcass put up right after it is built: no stage of its own — the end of that one.
   A caravan's step: its boards each ASM.train of a segment after the one before, as many whole segments as that takes (ties: the
   segments' starts a board flies across — not stopped at: player.js, one shot: shots.js).
   The fittings go in segments of their own («Крепёж»), nothing else moving then: a step's pins in one before its boards come (a sub-assembly:
   before it comes in as one; a carcass: before it goes onto its place), its screws in one after — each of that step (lead: its pins' one
   its first, its name in the player its board's: heads). A sub-assembly not coming in as one: all its fittings after. A carcass's feet
   (scenario: feet) — in a segment of their own («Опоры», a step of its own) once it is put together lying, before it stands up.
   fits: Map(fitting → {there: the board of it there before, pin, screw: {i: when it goes in (segments), d: for how long} — as one of its
   step's pins (and FIT.before's: a hinge), its screws (none: not one; in several boards: the first), by: Map(board → {pin, screw}) — its
   bodies in each board}) — each fitting of a step (scenario: pins, screws). A step's pins, its screws — a segment for each board they go
   in by, one after another (fitSides: a cam's screws into the board on the bench, then the dowels into the carcass).
   A board that takes pins of its own (a cam's screw: FIT.stud — into it; a hinge's cup: FIT.before — its own) comes in one step of three
   segments (its own, not a caravan's): onto the bench (pose.js: geo — by its carcass; on the places: its own spot in its heap; laid flat,
   the side they go in from up), its fittings' segment (its pins and the ones into the boards there), onto its place: at's bench — {i: its
   segment, from: the way they come from, standing (a unit vector)}. A carcass lies on its base as the build stage's down has it (lying).
   fsegs: [{j: its segment, k: 'pin' or 'screw', ps: [[fitting, the board it goes into there]] (a carcass's feet: fs — them), ax, v: the
   axis they go along there, the way along it they come from (standing; fitSides — none: not known), bench: into the board on its bench}].
   → {n, names: each segment's, lead: each segment's step's first segment, heads: each step's name (at its first segment), fits, fsegs, ties,
   stages: [{name, t0, t1, parts: its boards, u: the carcass built (none: null)}], at: Map(part → {i: its segment, bench, u: its carcass (null: on the places), off: [mm]
   from its place where it goes on, go, lie: put together lying, hang: a door hung on the cabinet put up, moves: [{i, from, to}] — the
   sub-assemblies it comes in with}),
   units: Map(u → {R: standing → lying (3×3, rows), cS: the middle of its boards standing, cs: their box's corners from cS, cl: its
   lying boards' box's, up: its standing up's segment (−1: none; rolled over onto its side first — that one's, up2: the tipping up's;
   none: −1), side: the screws coming from below while it lies (rolled over first: they go in on its side, between), lieP: put up with
   others, the cams' studs into it from below standing — in as it lies, before it stands up (none — undefined), spot: it stands up
   where it is put together, rise: its standing up —
   [{ax, a: radians, e0, e1: its share of it}] in turn (standing, riseQ), yaw — how it stands then (about y; turned back onto its place), put: its
   putting up's segment, go, low: its lowest lying (from cS, mm), box: [x0, x1, z0, z1] it takes there lying and standing up (from cS);
   put up with others: the first's group — [u, …] (all of them), each other's join — {i: its segment onto the first, to: the first's u};
   its put −1: it goes with the first (pose.js: follow)})} */
// how low board q goes at off o from its place in frame M (its y up; M a turn by right angles), mm
const lowAt=(M,q,o)=>{const r=M[1],j=r.findIndex(v=>Math.abs(v)>.5),k='xyz'[j];return r[j]>0?q[k+'0']+o[j]:-(q[k+'1']+o[j]);};
// the corners of the box of boards qs, from c (mm)
const corners=(qs,c)=>{const r=j=>['0','1'].map((e,k)=>Math[k?'max':'min'](...qs.map(q=>q['xyz'[j]+e])));
  return [...Array(8)].map((_,i)=>[0,1,2].map(j=>r(j)[i>>j&1]-c[j]));};
// board b's outer face among the boards rest (away from them, along its thickness): its normal standing
const outer=(b,rest)=>{const K='xyz',j=board(b).t,mid=q=>(q[K[j]+'0']+q[K[j]+'1'])/2,n=[0,0,0];
  n[j]=rest.length&&rest.reduce((s,q)=>s+mid(q),0)/rest.length>mid(b)?-1:1;return n;};
/* a carcass on its base (its steps' first board): standing → lying — the base's outer face down, the carcass's up toward the wall (−z); a
   base across y: as it stands (upside down: a base that is its top). down: the way of it that is down instead ('-z': on its back, the base
   on its edge — scenario: the base's down), its up toward the wall too */
function lying(steps,down){
  if(down){const d=[0,0,0];d['xyz'.indexOf(down[1])]=down[0]==='-'?-1:1;const u=[0,1,0],B=[d,u,cross(d,u)],A=[[0,-1,0],[0,0,-1],[1,0,0]];
    return [0,1,2].map(i=>[0,1,2].map(j=>B.reduce((s,b,k)=>s+A[k][i]*b[j],0)));}   // (d → −y, up → −z, d × up → x)
  const n=outer(steps[0].parts[0],steps.slice(1).flatMap(s=>s.parts));
  if(n[1])return n[1]<0?I3:[[1,0,0],[0,-1,0],[0,0,-1]];
  return [[-n[2],0,n[0]],n.map(v=>-v),[0,-1,0]];   // n → −y, y → −z, n × y → x
}
/* build stage g (its steps, stand, onto) standing up from lying (R: lying) — rolled over onto its onto's outer face (about z), tipped
   over x (its up from the wall up), turned about y as it stands on its place, the ones needed → {R, rise: [{ax, a, e0, e1}] (each over
   its share of it, the next starting before the one before is over), yaw: how it stands then (rolled over — left as it stands, turned
   back on its way to its place), fault: null, 'onto' — no roll about z lays it on its onto, 'stood' — up, it is turned not only about y} */
function standing(g){
  const R=lying(g.steps,g.down),lp=g.steps.slice(0,g.stand).flatMap(s=>s.parts),v=g.onto?mv3(R,outer(g.onto,lp.filter(q=>q!==g.onto))):[0];
  const roll=v[0]>.5?-Math.PI/2:v[0]<-.5?Math.PI/2:0,P=mm3(rotZ(roll),R),tip=P[2][1]<-.5?Math.PI/2:P[1][1]<-.5?Math.PI:0;
  const F=mm3(rotX(tip),P),a=Math.atan2(-F[2][0],F[0][0]),ms=roll?[['z',roll],['x',tip]]:[['x',tip],['y',-a]];
  const rise=ms.map(([ax,v],k)=>({ax,a:v,e0:k*.4,e1:.6+k*.4})).filter(m=>m.a),yaw=roll?a:0,Y=rotY(yaw);
  const off=riseQ({R,rise},1).some((r,i)=>r.some((v,j)=>Math.abs(v-Y[i][j])>1e-9));   // (up: not as yaw has it)
  return {R,rise,yaw,fault:g.onto&&!roll?'onto':off?'stood':null};
}
/* how far carcass x is stood up at t (0…1, its rise's e): over its up segment; on its side first (side: the screws that come from below
   while it lies go in then) — its roll over up (to .5), its tipping up over up2 */
const riseE=(x,t)=>{const c=v=>Math.max(0,Math.min(1,v));if(x.up<0)return 0;return x.up2<0?c(t-x.up):t<x.up2?c(t-x.up)/2:.5+c(t-x.up2)/2;};
// carcass x's turn at e (0…1) of its standing up (3×3: standing → as it is): its rise's moves in turn, each smooth over its share
const riseQ=(x,e)=>x.rise.reduce((Q,m)=>mm3(rot[m.ax](m.a*smooth(Math.max(0,Math.min(1,(e-m.e0)/(m.e1-m.e0))))),Q),x.R);
function timeline(sc){
  const at=new Map(),names=[],lead=[],stages=[],units=new Map(),O=[0,0,0],seg=(s,l)=>(lead.push(l??names.length),names.push(s)-1);
  /* the fittings' segments: {j, k: what goes in there — 'pin' (pins: as the step's boards come onto them) or 'screw', fs: its fittings}.
     step s (its boards coming: s.parts): its pins before (pins: before its boards' segment), its screws after (all: its pins too) */
  // a step's fittings before its boards come (pins; FIT.before's), after (screws)
  const fitPre=s=>[...(s.pins||[]),...(s.screws||[]).filter(f=>FIT.before.has(f.id))],fitPost=s=>(s.screws||[]).filter(f=>!FIT.before.has(f.id));
  /* fittings fs going in at k: a segment for each way they go in (fitSides) — one after another: the ones into board b first (its own: on
     its bench), the others by the axis, the way and the plane they come in by (the dowels in the shelves' ends — one; a hinge — into the
     door, then the side) */
  const fits=new Map(),fsegs=[],pinned=new Set();
  const fseg=(l,k,fs,b)=>{const gs=[],none=[];
    fs.forEach(f=>{const a=fits.get(f),ss=fitSides(f,sc.fits,k,a.there,k==='screw'&&pinned.has(f));if(k==='pin')pinned.add(f);if(!ss.length)none.push(f);
      ss.forEach(o=>{const key=[o.q===b,o.ax,o.v,o.at].join();let g=gs.find(g=>g.key===key);if(!g)gs.push(g={key,b:o.q===b,ax:o.ax,v:o.v,ps:[]});
      g.ps.push([f,o.q]);});});
    if(!gs.length)gs.push({ps:[]});gs.sort((x,y)=>!!y.b-!!x.b);gs[0].ps.push(...none.map(f=>[f,null]));
    let j0=null;gs.forEach(g=>{const j=seg('Крепёж',j0==null?l:l??j0);if(j0==null)j0=j;fsegs.push({j,k,ps:g.ps,ax:g.ax,v:g.v,bench:!!g.b});});return j0;};
  let t0=0;
  const note=s=>{const A=new Set(s.parts);[...fitPre(s),...fitPost(s)].forEach(f=>{const q=A.has(f.part)?f.part:f.into;
    if(!fits.has(f))fits.set(f,{there:q===f.part?f.into:f.part,pin:null,screw:null,by:new Map()});});};
  const pins=s=>{const P=fitPre(s);if(!P.length)return null;note(s);return fseg(null,'pin',P);};   // (its step's first segment; none: null)
  /* (x: the carcass lying it goes into — rolled over onto its side before it stands up: the ones coming from below (fitFrom) go in then,
     x.side) */
  const screws=(s,all,x)=>{let S=all?[...new Set([...fitPre(s),...fitPost(s)])]:fitPost(s);if(!S.length)return;note(s);
    if(x&&x.rise.length>1&&x.rise[0].ax==='z'){const low=f=>fitFrom(f,sc.fits).some(w=>mv3(x.R,w.v)[1]<-.5);
      x.side.push(...S.filter(low));S=S.filter(f=>!low(f));if(!S.length)return;}
    fseg(lead[names.length-1],'screw',S);};
  // the steps es onto frame M of carcass u (null: the places), each board off from its place; fl: how low a sub-assembly may go in M
  const run=(es,u,M,fl,off,lie)=>es.forEach(s=>{
    if(!s.sub){const n=s.parts.length,c=s.caravan?ASM.train:0,q0=s.parts[0],nm=q0.name+(n>1?' ×'+n:'');
      const mine=n===1?fitPre(s).filter(f=>FIT.stud[f.id]?f.into===q0:FIT.before.has(f.id)&&f.part===q0):[];
      let i,bench=null;
      if(mine.length){const f=mine[0],h=f.holes[0],from=[0,0,0];from['xyz'.indexOf(h.ax)]=(f.part===q0?-1:1)*h.s;
        // on the places, already lying fittings-side up in its heap: no bench move or flip — fittings go straight in there
        if(u||from[board(q0).t]<0){const b=seg(nm);note(s);fseg(b,'pin',fitPre(s),q0);i=seg(nm,b);bench={i:b,from};}
        else{note(s);i=seg(nm,fseg(null,'pin',fitPre(s),q0));}}
      else i=seg(nm,pins(s));
      // hang: a door onto the cabinet put up (on the places, its hinges' cups going in) — carried to it, not over it (pose.js: hang)
      const hang=!u&&mine.some(f=>f.id==='hinge');
      s.parts.forEach((q,k)=>at.set(q,{i:i+k*c,bench,u,off,go:s.base?null:s.go,lie,hang,moves:[]}));
      for(let k=1;k<Math.ceil(1+(n-1)*c-1e-9);k++)seg(names[i],lead[i]);screws(s,false,lie&&units.get(u));return;}
    const o=s.go?pre(off,s.go):off.slice();
    const low=Math.min(...s.sub.flatMap(t=>t.parts.map(q=>Math.min(lowAt(M,q,o),t.go?lowAt(M,q,pre(o,t.go)):Infinity))));
    if(low<fl){const r=M[1],j=r.findIndex(v=>Math.abs(v)>.5);o[j]+=Math.sign(r[j])*(fl-low);}
    run(s.sub,u,M,fl,o,lie);
    const x=lie&&units.get(u);
    if(o.some((v,j)=>v!==off[j])){const i=seg(s.parts[0].name+' (в сборе)',pins(s));s.parts.forEach(q=>at.get(q).moves.push({i,from:o,to:off}));screws(s,false,x);}
    else screws(s,true,x);
  });
  /* carcass x standing up: its pins as it lies first (x.lieP: put up with others, a cam's studs into it from below standing); its segment;
     its screws on its side (x.side) — rolled over onto it (its rise's first move, over up), they go in, then it is tipped up (the rest, over up2) */
  const up=x=>{if(x.lieP&&x.lieP.length)fseg(null,'pin',x.lieP);if(!x.side.length){x.up=seg('Поднять стоймя');return;}
    x.up=seg('Положить на бок');fseg(x.up,'screw',x.side);x.up2=seg('Поднять стоймя');
    x.rise=x.rise.map((m,k)=>({...m,e0:k?.5:0,e1:k?1:.5}));};
  sc.stages.forEach(g=>{t0=names.length;
    if(g.kind==='build'){
      const ps=g.steps.flatMap(s=>s.parts),lie=g.steps.slice(0,g.stand),lp=lie.flatMap(s=>s.parts),{R,rise,yaw}=standing(g);
      const b=corners(ps,O),cS=b[0].map((v,j)=>(v+b[7][j])/2);   // (corner 0: the least, 7: the most)
      const x={R,cS,cs:corners(ps,cS),cl:corners(lp,cS),rise,yaw,up:-1,up2:-1,side:[],spot:false,put:-1,go:null};units.set(g.u,x);
      run(lie,g.u,R,Math.min(...lp.map(q=>lowAt(R,q,O))),O,true);
      if(g.feet&&g.feet.length){g.feet.forEach(f=>fits.set(f,{there:f.part,pin:null,screw:null,by:new Map()}));fsegs.push({j:seg('Опоры'),k:'screw',fs:g.feet});}
      if(g.stand<g.steps.length){x.spot=true;if(!isI3(R))up(x);
        run(g.steps.slice(g.stand),g.u,I3,b[0][1],O,false);}
    }else if(g.kind==='install'){const xs=g.us.map(u=>units.get(u)),x0=xs[0];
      /* (several: the others onto the first first — the fittings between them then; their pins in the first's boards: the others come
         onto them. A cam's stud from below into one built lying — as it lies, before it stands up, unless from below then too: lieP) */
      const own=f=>g.us.includes(f.part.u)&&f.into&&g.us.includes(f.into.u),of=(k,y)=>(g[k]||[]).filter(f=>own(f)===y);
      const js=xs.length>1&&{parts:g.parts.filter(q=>q.u!==g.us[0]),pins:of('pins',true),screws:of('screws',true)};
      if(js){note(js);xs.forEach((x,k)=>{if(x.spot||isI3(x.R))return;
        const low=f=>{const o=fitSides(f,sc.fits,'pin',fits.get(f).there);
          return o.length&&o.every(w=>w.q.u===g.us[k]&&w.ax==='y'&&w.v<0&&mv3(x.R,[0,-1,0])[1]>-.5);};
        x.lieP=js.pins.filter(f=>FIT.stud[f.id]&&low(f));js.pins=js.pins.filter(f=>!x.lieP.includes(f));});}
      xs.forEach(x=>{if(!x.spot&&!isI3(x.R))up(x);});
      if(js){const j=seg('Состыковать',pins(js));xs.slice(1).forEach(x=>{x.join={i:j,to:g.us[0]};});x0.group=g.us;screws(js);}
      const s={parts:g.parts,pins:of('pins',false),screws:of('screws',false)};x0.put=seg('На место',pins(s));x0.go=g.go;screws(s);}
    else run(g.steps,null,I3,0,O,false);
    // a carcass put up right after it is built: the end of that stage (its steps: standing up, onto its place)
    const last=stages[stages.length-1];
    if(g.kind==='install'&&g.u&&last&&last.u===g.u)last.t1=names.length;
    else stages.push({name:g.name,t0,t1:names.length,parts:g.kind==='install'?g.parts:g.steps.flatMap(s=>s.parts),u:g.kind==='build'?g.u:null});
  });
  // each fitting in its segments: its bodies in each board — in that one's (by), its pin, screw — the first
  fsegs.forEach(F=>(F.ps||F.fs.map(f=>[f,null])).forEach(([f,q])=>{const a=fits.get(f),w={i:F.j,d:1};if(!a[F.k]||w.i<a[F.k].i)a[F.k]=w;
    if(q)(a.by.get(q)||a.by.set(q,{}).get(q))[F.k]=w;}));
  units.forEach((x,u)=>{
    const es=[...at].filter(([,a])=>a.u===u&&a.lie),c1=mv3(x.R,x.cS)[1];
    x.low=Math.min(...es.flatMap(([q,a])=>[a.off,...a.go?[pre(a.off,a.go)]:[],...a.moves.map(m=>m.from)].map(o=>lowAt(x.R,q,o))))-c1;
    // lying, and standing up there (where it is put together, or before it goes onto its place): at each 1/20 of it (none: lying)
    const all=[...Array(21)].flatMap((_,k)=>x.cs.map(p=>mv3(riseQ(x,k/20),p))),r=j=>[Math.min(...all.map(p=>p[j])),Math.max(...all.map(p=>p[j]))];
    x.box=[...r(0),...r(2)];
  });
  // each step's name (at its first segment; the others: null): its first segment's not of the fittings (none: its first)
  const fj=new Set(fsegs.map(F=>F.j)),heads=lead.map((l,i)=>{if(l!==i)return null;let k=i;while(k<names.length&&(lead[k]!==i||fj.has(k)))k++;
    return names[k<names.length?k:i];});
  const ties=new Set([...at.values()].filter(a=>a.i%1>1e-9).map(a=>Math.floor(a.i)+1));
  return {n:names.length,names,lead,heads,stages,at,units,fits,fsegs,ties};
}
