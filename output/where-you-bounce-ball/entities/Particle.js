export class ParticleSystem {
  constructor() {
    this.particles = [];
  }

  emit(x, y) {
    for (let i = 0; i < 10; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 50 + Math.random() * 100;
      this.particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        radius: 3,
        life: 1,
        decay: 0.5 + Math.random() * 0.5
      });
    }
  }

  update(dt) {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.life -= dt / p.decay;
      if (p.life <= 0) this.particles.splice(i, 1);
    }
  }

  render(renderer) {
    this.particles.forEach(p => renderer.drawParticle(p));
  }
}