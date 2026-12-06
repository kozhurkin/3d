/* ---------- the scenario: the order a cabinet is put together in (ASSEMBLY-PLAYER.md) ----------
   order: {u: [entries]} — each carcass (partList's unit) from its first board (its base: it lies on the floor, the others come onto it)
   on, a board a step. An entry: 'name' — the first board of the carcass so named not taken yet; 'name*' — every board left whose name
   starts so, a step each (none: none); {p: one of those, go} — with its way, caravan: true — the boards so named one step, each off after
   the one before (timeline.js); {sub: [entries], go} — a sub-assembly: put together on its own
   (its first board its base), then into its place as one; {stand: true, onto} — the carcass, put together lying, is stood up where it is
   put together (onto: the name of a board of it, the base's neighbour — rolled over onto it before, then tipped up: it stands as that
   leaves it): what comes after goes on it standing (none: it stands up when it is put up). How a board comes there (go: [axis, ±1], the way
   it moves) is what joins it to the boards already there: a dowel and a cam's stud stand in one of the two before (pins: PIN) — it
   slides onto them along their axis; a confirmat, a cam's turn, a connector, a hinge go in after (screws): they leave the way free —
   then its go ('+x', '-y'…), else from the front ('-z'). The base's down ('-z': {p, down}) — the way of the carcass that is down while it
   lies (on its back: the base on its edge; none — the base's outer face). Nothing screwed in while it lies may come from below.
   stages: the whole cabinet's, in turn — {name, build: u} (its order), {name, install: u, go} (onto its place, by the carcasses there: from
   the front unless go or their pins say; what joins them — its screws; install: [u, …] — carcasses joined to each other put up as one:
   their fittings between them in its pins and screws), {name, steps: [entries]} — boards that go on where all stands (the doors…: any
   carcass's, onto what is put up). A carcass all of whose boards go on so (in steps) is neither built nor put up.
   → {stages: [{kind: 'build', name, u, steps: [{parts, base | go, pins, screws, sub}], stand: the steps before it stands up, onto: a board, down,
      feet: its feet (fits: foot) — screwed in as it lies, before it stands up}
      | {kind: 'install', name, u: its carcass (several: null), us: its carcasses, parts, go, pins, screws} | {kind: 'place', name, steps}],
      errors: [texts]}.
   The errors: a carcass with no order, not built or put up, built or put up twice, put up before built, put up with others it is not
   joined to; a name no board left has, a board
   of no step; a board joined to none already there (its fittings, a door's hinges), or one going on its place joined to one not there
   by the end of its stage (one after it there comes onto it: the false panel onto its strip); its pins along two ways (or both ways
   along one), or not its go; a board already there in its way (IN mm out from its place); a carcass standing up onto a board no roll
   lays it on, or so that it is turned not only about y then (timeline.js: standing); feet in a board that comes on it standing; a down not
   on its base; a fitting screwed in while it lies coming from below (fits.js: fitFrom) through a board on the floor */
function scenario(parts,fits,units,order,stages){
  const errors=[],K='xyz',taken=new Set(),way=s=>[s[1],s[0]==='-'?-1:1],box=q=>[0,1,2].map(j=>[q[K[j]+'0'],q[K[j]+'1']]);
  const over=(a,b)=>[0,1,2].every(j=>Math.min(a[j][1],b[j][1])-Math.max(a[j][0],b[j][0])>.5);   // (touching: not in the way)
  const links=(A,B)=>fits.filter(f=>f.into&&(A.has(f.part)&&B.has(f.into)||B.has(f.part)&&A.has(f.into)));
  /* the boards ms coming to the boards P already there (who: whose, in the errors): their way, pins, screws; free — joined to none
     is no fault (a carcass put up on the floor) */
  function join(ms,P,go,who,free){
    const A=new Set(ms),js=links(A,P),pins=js.filter(f=>PIN.has(f.id));
    if(!free&&!js.length)errors.push(`${who} — не соединена ни с одной уже стоящей деталью`);
    // a pin: the board with the end goes against n, the other with it
    const ws=[...new Set(pins.map(f=>((A.has(f.part)?-1:1)*f.n[1]>0?'+':'-')+f.n[0]))];
    if(ws.length>1)errors.push(`${who} — шканты и стяжки не в одну сторону: ${ws.join(', ')}`);
    else if(ws.length&&go&&go!==ws[0])errors.push(`${who} — по шкантам ${ws[0]}, не ${go}`);
    const g=way(ws[0]||go||'-z'),j=K.indexOf(g[0]);
    new Set([...P].filter(r=>ms.some(q=>{const b=box(q);b[j][g[1]>0?0:1]-=g[1]*IN;return over(b,box(r));})).map(r=>r.name))
      .forEach(r=>errors.push(`${who} — на пути «${r}»`));
    return {go:g,pins,screws:js.filter(f=>f.id!=='dowel')};
  }
  const nm=Object.fromEntries(units),built=new Map(),up=new Set(),P=new Set();
  // the boards of pool an entry names (name: whose, in the errors)
  const take=(pool,s,name)=>{const all=s.endsWith('*'),k=all?s.slice(0,-1):s,qs=pool.filter(q=>!taken.has(q)&&(all?q.name.startsWith(k):q.name===k)),r=all?qs:qs.slice(0,1);
    if(!all&&!r.length)errors.push(`${name}: нет детали «${s}»`);r.forEach(q=>taken.add(q));return r;};
  /* the entries es onto the boards B (each board into B as it comes): their steps. at: 'top' — a carcass's own (a stand mark there),
     'sub' — a sub-assembly's, 'place' — onto what is put up (B: all of it; every board it is joined to there by the end of the stage:
     the ones not there yet — into late, [who, board]) */
  const late=[];
  const run=(es,B,pool,name,at)=>es.flatMap(e=>{
    const put=(ms,go,o)=>{const A=new Set(ms),who=`${name}: «${ms[0].name}»`+(ms.length>1?` (с ${ms.length-1} другими)`:'');
      if(at==='place'){const X=new Set(parts.filter(q=>!B.has(q)&&!A.has(q)));
        new Set(links(A,X).map(f=>A.has(f.part)?f.into:f.part))
          .forEach(q=>late.push([who,q]));}
      const s=Object.assign({parts:ms},o,B.size||at==='place'?join(ms,B,go,who):{base:true});ms.forEach(q=>B.add(q));return s;};
    if(typeof e==='string')e={p:e};   // (not e.sub of a string: String.prototype.sub)
    if(e.stand){if(at!=='top')errors.push(`${name}: «стоймя» не в порядке корпуса`);return at==='top'?[e]:[];}   // (a mark, taken out below)
    if(e.down&&(at!=='top'||B.size))errors.push(`${name}: «${e.p}» — как лежит изделие задаёт только его основа`);
    if(e.sub){const S=new Set(),sub=run(e.sub,S,pool,name,'sub');return S.size?[put([...S],e.go,{sub})]:[];}
    const ss=take(pool,e.p,name).map(q=>put([q],e.go,e.down&&!B.size?{down:e.down}:{}));if(!e.caravan||ss.length<2)return ss;
    // a caravan: each checked on its own, one step (one way)
    if(ss.some(s=>String(s.go)!==String(ss[0].go)))errors.push(`${name}: «${e.p}» — караваном, но не в одну сторону`);
    return [{...ss[0],parts:ss.flatMap(s=>s.parts),pins:ss.flatMap(s=>s.pins),screws:ss.flatMap(s=>s.screws),caravan:true}];
  });
  const stg=stages.map(st=>{
    const u=st.build||st.install,name=st.name,n=nm[u];
    if(Array.isArray(u))return putUp(st);
    if(st.steps){const steps=run(st.steps,P,parts,name,'place');
      late.splice(0).filter(([,q])=>!P.has(q)).forEach(([who,q])=>errors.push(`${who} — соединена с «${q.name}», которой ещё нет`));
      return {kind:'place',name,steps};}
    const kind=st.build?'build':'install';
    if(!n){errors.push(`${name}: корпуса «${u}» нет`);return {kind,name,u};}
    if(st.build){
      if(built.has(u))errors.push(`изделие «${n}» собрано дважды`);
      if(!order[u])errors.push(`${n}: нет порядка сборки`);
      const B=built.get(u)||new Set(),all=order[u]?run(order[u],B,parts.filter(q=>q.u===u),n,'top'):[];built.set(u,B);
      const steps=all.filter(s=>!s.stand),i=all.findIndex(s=>s.stand);
      if(all.length-steps.length>1)errors.push(`${n}: «стоймя» дважды`);
      const k=i<0?steps.length:i,on=i<0?null:all[i].onto,onto=on?steps.slice(0,k).flatMap(s=>s.parts).find(q=>q.name===on):null;
      if(on&&!onto)errors.push(`${n}: «стоймя» на «${on}» — нет такой детали, собранной лёжа`);
      const down=steps.length&&steps[0].down||null,f=steps.length?standing({steps,stand:k,onto,down}).fault:null;   // (timeline.js)
      /* what is screwed in while it lies (its sub-assemblies' too): from below through a board on the floor — its lowest face as low as the
         carcass goes (each fitting's kind and board once; from below into a board up off it — through the void under it: no fault) */
      if(steps.length){const R=lying(steps,down),all=ss=>ss.flatMap(s=>[...s.screws||[],...s.sub?all(s.sub):[]]);
        const lp=steps.slice(0,k).flatMap(s=>s.parts),fl=Math.min(...lp.map(q=>lowAt(R,q,[0,0,0])));
        new Set(all(steps.slice(0,k)).flatMap(f=>fitFrom(f,fits).filter(w=>mv3(R,w.v)[1]<-.5&&lowAt(R,w.q,[0,0,0])<fl+1)
          .map(w=>`${FITTINGS[f.id].name.toLowerCase()} в «${w.q.name}»`)))
          .forEach(t=>errors.push(`${n}: ${t} — снизу, из-под пола`));}
      if(f==='onto')errors.push(`${n}: «стоймя» на «${on}» — перекатом её вниз не положить`);
      if(f==='stood')errors.push(`${n}: поднять стоймя нельзя — встав, повёрнуто не только вокруг вертикали`);
      const feet=fits.filter(f=>f.id==='foot'&&f.part&&f.part.u===u),late=new Set(steps.slice(k).flatMap(s=>s.parts));
      new Set(feet.filter(f=>late.has(f.part)).map(f=>f.part.name)).forEach(q=>errors.push(`${n}: опоры в «${q}» — она ставится, когда изделие уже стоит`));
      return {kind,name,u,steps,stand:k,onto,feet,down};
    }
    return putUp(st);
  });
  /* putting up stage st, its carcasses (install: u or [u, …]) — built, not up yet, joined to each other (several) — as one: their
     fittings between them in its pins and screws (none — as each is made) */
  function putUp(st){
    const name=st.name,us=[].concat(st.install),kind='install',none={kind,name,u:null,us};
    const no=us.filter(v=>!nm[v]);no.forEach(v=>errors.push(`${name}: корпуса «${v}» нет`));if(no.length)return none;
    const not=us.filter(v=>!built.has(v)),twice=us.filter(v=>up.has(v));
    not.forEach(v=>errors.push(`${name}: изделие «${nm[v]}» ещё не собрано`));twice.forEach(v=>errors.push(`изделие «${nm[v]}» установлено дважды`));
    if(not.length||twice.length)return none;
    const ms=us.flatMap(v=>[...built.get(v)]),M=new Set(ms),inner=fits.filter(f=>f.into&&M.has(f.part)&&M.has(f.into)&&f.part.u!==f.into.u);
    if(us.length>1)us.forEach(v=>{if(!inner.some(f=>f.part.u===v||f.into.u===v))errors.push(`${name}: «${nm[v]}» не соединено с остальными`);});
    const s=join(ms,P,st.go,name,true);ms.forEach(q=>P.add(q));us.forEach(v=>up.add(v));
    return {kind,name,u:us.length>1?null:us[0],us,parts:ms,...s,pins:[...inner.filter(f=>PIN.has(f.id)),...s.pins],
      screws:[...inner.filter(f=>f.id!=='dowel'),...s.screws]};
  }
  /* a carcass not built: all its boards gone on in the stages' steps (none of them: not built; some: the rest not in the order — with an
     order of its own, as for any carcass's, below) */
  units.forEach(([u,n])=>{const ps=parts.filter(q=>q.u===u);
    if(built.has(u)){if(!up.has(u))errors.push(`изделие «${n}» не установлено`);return;}
    if(!ps.some(q=>P.has(q))){errors.push(`изделие «${n}» не собрано`);return;}
    if(!order[u])ps.filter(q=>!P.has(q)).forEach(q=>errors.push(`${n}: «${q.name}» не в порядке сборки`));});
  parts.filter(q=>!taken.has(q)&&order[q.u]).forEach(q=>errors.push(`${nm[q.u]}: «${q.name}» не в порядке сборки`));
  Object.keys(order).filter(u=>!nm[u]).forEach(u=>errors.push(`порядок сборки корпуса «${u}», которого нет`));
  return {stages:stg,errors};
}
// the scenario of a room's cabinet (current: computeParts — its order, stages), once for each built (none: a room with no order)
const scenarios=new WeakMap();
function of(c){if(!c||!c.order)return null;if(!scenarios.has(c))scenarios.set(c,scenario(c.parts,c.fits,c.units,c.order,c.stages));return scenarios.get(c);}
