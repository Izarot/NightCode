export function dist(a,b){ return Math.hypot(a.x-b.x,a.y-b.y); }
export function nearestInspect(p,objs){
  let best=null,bd=1e9;
  for(const o of objs){ const d=dist(p,o); if(d<=50+o.r && d<bd){ bd=d; best=o; } }
  return best;
}
export function objectUnder(p,objs){
  let best=null,bd=1e9;
  for(const o of objs){ const d=dist(p,o); if(d<=o.r+12 && d<bd){ bd=d; best=o; } }
  return best;
}
