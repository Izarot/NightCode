export class PhysicsSystem {
  resolve(entities, dt) {
    const list = entities.getAll();
    for (let i = 0; i < list.length; i++) {
      const a = list[i];
      if (!a.active || a.isStatic) continue;
      for (let j = i + 1; j < list.length; j++) {
        const b = list[j];
        if (!b.active) continue;
        this.checkCollision(a, b, dt);
      }
    }
  }
  checkCollision(a, b, dt) {
    const dx = b.x - a.x, dy = b.y - a.y;
    const dist = Math.hypot(dx, dy);
    const minDist = a.radius + b.radius;
    if (dist < minDist && dist > 0) {
      const nx = dx / dist, ny = dy / dist;
      const overlap = minDist - dist;
      const totalMass = (a.mass||1) + (b.mass||1);
      if (!b.isStatic) { b.x += nx * overlap * (a.mass||1)/totalMass; b.y += ny * overlap * (a.mass||1)/totalMass; }
      if (!a.isStatic) { a.x -= nx * overlap * (b.mass||1)/totalMass; a.y -= ny * overlap * (b.mass||1)/totalMass; }
      const dvx = a.vx - b.vx, dvy = a.vy - b.vy;
      const dvn = dvx * nx + dvy * ny;
      if (dvn > 0) return;
      const e = Math.min(a.restitution||1, b.restitution||1);
      const impulse = -(1 + e) * dvn / (1/(a.mass||1) + 1/(b.mass||1));
      if (!a.isStatic) { a.vx += impulse * nx / (a.mass||1); a.vy += impulse * ny / (a.mass||1); }
      if (!b.isStatic) { b.vx -= impulse * nx / (b.mass||1); b.vy -= impulse * ny / (b.mass||1); }
      if (a.onCollide) a.onCollide(b, nx, ny);
      if (b.onCollide) b.onCollide(a, -nx, -ny);
    }
  }
  raycastCircle(x, y, vx, vy, radius, entities, dt) {
    // Simplified CCD: just step small increments
    const steps = 4; const stepDt = dt/steps;
    for(let s=0;s<steps;s++){
      x+=vx*stepDt; y+=vy*stepDt;
      for(const e of entities){
        if(!e.active||e.isStatic) continue;
        const dx=e.x-x, dy=e.y-y, dist=Math.hypot(dx,dy);
        if(dist<radius+e.radius) return { entity:e, x,y, nx:dx/dist, ny:dy/dist, t:s/steps };
      }
    }
    return null;
  }
}