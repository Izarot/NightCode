export const MAXSPEED=150, ACCEL=500, FRICTION=250, RADIUS=10;
export function stepPlayer(p,ix,iy,dt,walls,world){
  const len=Math.hypot(ix,iy);
  if(len>0){
    ix/=len; iy/=len;
    p.vx+=ix*ACCEL*dt; p.vy+=iy*ACCEL*dt;
    const sp=Math.hypot(p.vx,p.vy);
    if(sp>MAXSPEED){ p.vx=p.vx/sp*MAXSPEED; p.vy=p.vy/sp*MAXSPEED; }
    p.angle=Math.atan2(iy,ix);
  } else {
    const sp=Math.hypot(p.vx,p.vy);
    if(sp>0){ const dec=Math.max(0,sp-FRICTION*dt); p.vx=p.vx/sp*dec; p.vy=p.vy/sp*dec; }
  }
  p.x+=p.vx*dt; p.y+=p.vy*dt;
  collide(p,walls,world);
}
function collide(p,walls,world){
  for(const w of walls){
    const cx=Math.max(w.x,Math.min(p.x,w.x+w.w));
    const cy=Math.max(w.y,Math.min(p.y,w.y+w.h));
    let dx=p.x-cx, dy=p.y-cy, d=Math.hypot(dx,dy);
    if(d<RADIUS){
      if(d<0.0001){
        const l=p.x-w.x, r=w.x+w.w-p.x, t=p.y-w.y, b=w.y+w.h-p.y;
        const m=Math.min(l,r,t,b);
        if(m===l) p.x=w.x-RADIUS; else if(m===r) p.x=w.x+w.w+RADIUS;
        else if(m===t) p.y=w.y-RADIUS; else p.y=w.y+w.h+RADIUS;
      } else {
        const push=(RADIUS-d)/d;
        p.x+=dx*push; p.y+=dy*push;
      }
    }
  }
  if(world){
    p.x=Math.max(RADIUS,Math.min(world.w-RADIUS,p.x));
    p.y=Math.max(RADIUS,Math.min(world.h-RADIUS,p.y));
  }
}
