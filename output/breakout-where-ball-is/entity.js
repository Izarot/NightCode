export class Entity {
  constructor(x, y, radius) { this.x=x; this.y=y; this.radius=radius; this.vx=0; this.vy=0; this.active=true; this.zIndex=0; }
  update(dt) { this.x += this.vx*dt; this.y += this.vy*dt; }
  draw(renderer, alpha) {}
  getBounds() { return { left:this.x-this.radius, right:this.x+this.radius, top:this.y-this.radius, bottom:this.y+this.radius }; }
}
export class EntityManager {
  constructor() { this.entities = []; }
  add(e) { this.entities.push(e); this.entities.sort((a,b)=>a.zIndex-b.zIndex); }
  remove(e) { const i=this.entities.indexOf(e); if(i>-1) this.entities.splice(i,1); }
  clear() { this.entities = []; }
  update(dt) { for(let i=this.entities.length-1;i>=0;i--) { const e=this.entities[i]; if(e.active) e.update(dt); else this.entities.splice(i,1); } }
  draw(renderer, alpha) { this.entities.forEach(e=>e.draw(renderer, alpha)); }
  getAll() { return this.entities; }
}