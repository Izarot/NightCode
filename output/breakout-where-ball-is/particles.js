export class ParticlePool {
  constructor(max) {
    this.max = max;
    this.particles = [];
    this.free = [];
    for (let i = 0; i < max; i++) this.free.push(this.create());
  }
  create() { return { x:0, y:0, vx:0, vy:0, r:0, life:0, maxLife:0, color:'#fff', alpha:1, gravity:0, shrink:1, active:false }; }
  acquire() { return this.free.pop() || this.create(); }
  release(p) { p.active = false; if (this.free.length < this.max) this.free.push(p); }
  emitBurst(x, y, color, count, explosive = false) {
    for (let i = 0; i < count; i++) {
      const p = this.acquire();
      const angle = Math.random() * Math.PI * 2;
      const speed = (explosive ? 300 : 200) + Math.random() * 200;
      p.x = x; p.y = y;
      p.vx = Math.cos(angle) * speed;
      p.vy = Math.sin(angle) * speed;
      p.r = 2 + Math.random() * 3;
      p.life = p.maxLife = 0.5 + Math.random() * 0.5;
      p.color = color; p.alpha = 1; p.gravity = explosive ? 200 : 0; p.shrink = 0.95;
      p.active = true; this.particles.push(p);
    }
  }
  emitExplosion(x, y, color) {
    this.emitBurst(x, y, color, 60, true);
    for (let i = 0; i < 10; i++) {
      const p = this.acquire();
      const angle = Math.random() * Math.PI * 2;
      p.x = x; p.y = y;
      p.vx = Math.cos(angle) * 400;
      p.vy = Math.sin(angle) * 400;
      p.r = 8 + Math.random() * 4;
      p.life = p.maxLife = 1.5;
      p.color = color; p.alpha = 0.8; p.gravity = 100; p.shrink = 0.98;
      p.active = true; this.particles.push(p);
    }
  }
  emitTrail(x, y, color) {
    const p = this.acquire();
    p.x = x + (Math.random()-0.5)*10; p.y = y + (Math.random()-0.5)*10;
    p.vx = (Math.random()-0.5)*50; p.vy = (Math.random()-0.5)*50;
    p.r = 1 + Math.random() * 2; p.life = p.maxLife = 0.3;
    p.color = color; p.alpha = 0.6; p.gravity = 0; p.shrink = 0.9;
    p.active = true; this.particles.push(p);
  }
  update(dt) {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      if (!p.active) continue;
      p.x += p.vx * dt; p.y += p.vy * dt;
      p.vy += p.gravity * dt;
      p.vx *= 0.99; p.vy *= 0.99;
      p.r *= p.shrink;
      p.life -= dt;
      p.alpha = p.life / p.maxLife;
      if (p.life <= 0 || p.r < 0.5) { this.particles.splice(i, 1); this.release(p); }
    }
  }
  draw(renderer) {
    const ctx = renderer.ctx;
    this.particles.forEach(p => {
      ctx.globalAlpha = p.alpha;
      renderer.drawCircle(p.x, p.y, p.r, p.color);
    });
    ctx.globalAlpha = 1;
  }
  clear() { this.particles.forEach(p => this.release(p)); this.particles = []; }
}