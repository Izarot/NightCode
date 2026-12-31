import { Entity } from './entity.js';
import { CONFIG, COLORS } from './config.js';
export class Paddle extends Entity {
  constructor(x, y, entities, input, audio, particles) {
    super(x, y, 60);
    this.width = 120; this.height = 20; this.cornerRadius = 10;
    this.entities = entities; this.input = input; this.audio = audio; this.particles = particles;
    this.targetX = x; this.vel = 0; this.maxSpeed = 1200; this.accel = 4800; this.decel = 3200;
    this.squash = 1; this.stretch = 1; this.trail = []; this.zIndex = 4;
    this.isStatic = true; this.mass = 999; this.restitution = 1.1;
  }
  update(dt) {
    const axis = this.input.getAxis();
    if (axis !== 0) { this.vel += axis * this.accel * dt; }
    else { this.vel *= Math.pow(0.001, dt); }
    this.vel = Math.max(-this.maxSpeed, Math.min(this.maxSpeed, this.vel));
    this.x += this.vel * dt;
    this.x = Math.max(this.width/2, Math.min(CONFIG.WIDTH - this.width/2, this.x));
    
    this.trail.unshift({x:this.x, y:this.y, life:0.1});
    if(this.trail.length>5) this.trail.pop();
    
    this.squash += (1 - this.squash) * dt * 10;
    this.stretch += (1 - this.stretch) * dt * 10;
  }
  onCollide(comet, nx, ny) {
    if (ny < -0.5) {
      const rel = (comet.x - this.x) / (this.width/2);
      const angle = Math.max(-75, Math.min(75, rel * 75)) * Math.PI/180;
      const speed = Math.hypot(comet.vx, comet.vy);
      comet.vx = Math.sin(angle) * speed + this.vel * 0.25;
      comet.vy = -Math.cos(angle) * speed;
      
      this.squash = 1.15; this.stretch = 0.85;
      this.audio.play('paddleHit', rel);
      this.particles.emitBurst(comet.x, comet.y, COLORS.cometCore, 15);
      
      if (Math.abs(rel) < 0.2) { comet.vx *= 1.02; comet.vy *= 1.02; }
    }
  }
  draw(renderer) {
    const ctx = renderer.ctx;
    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.scale(this.squash, this.stretch);
    
    this.trail.forEach((t,i) => {
      ctx.globalAlpha = (1 - i/this.trail.length) * 0.3;
      renderer.drawRect(-this.width/2, -this.height/2, this.width, this.height, COLORS.paddleTrail, this.cornerRadius);
    });
    ctx.globalAlpha = 1;
    
    const grad = ctx.createLinearGradient(-this.width/2, -this.height/2, this.width/2, this.height/2);
    grad.addColorStop(0, COLORS.paddleLight); grad.addColorStop(1, COLORS.paddleDark);
    renderer.drawRect(-this.width/2, -this.height/2, this.width, this.height, grad, this.cornerRadius);
    
    ctx.restore();
  }
}