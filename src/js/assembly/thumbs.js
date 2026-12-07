/* ---------- a stage's picture (overlay.js: the tip over the scale; the cards) ----------
   thumbShot(g, parts, view) — boards parts (a stage's: timeline.js, stages[].parts) of layout group g standing in the cabinet, as at the
   end: a carcass put together, a stage on the places — its boards (the fronts); from view (the room's camera's [theta, phi] as the tab
   opens: VIEWS[id].persp()), THUMB.w × THUMB.h px — boardSnap (furniture/shot.js): only from a frame hook (sync). → its picture (a data
   URL; none of them: null) */
const THUMB={w:192,h:108};
function thumbShot(g,parts,view){
  const set=new Set(parts);
  return boardSnap(g,g.children.filter(m=>m.userData.lay&&set.has(m.userData.part)),m=>m.userData.lay.from,view,THUMB);
}
