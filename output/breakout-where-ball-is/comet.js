import { Entity } from './entity.js';
import { CONFIG, COLORS } from './config.js';
export class Comet extends Entity {
  constructor(x, y, entities, paddle, bricks, particles, audio) {
    super(x, y, 10);
    this.entities = entities; this.paddle = paddle; this.bricks = bricks; this.particles = particles; this.audio = audio;
    this.mass = 1; this.restitution = 1.05; this.maxSpeed = 1800; this.minSpeed = 400;
    this.state = 'dormant'; this.tail = []; this.tailMax = 128; this.hue = 180;
    this.zIndex = 4; entities.add(this);
  }
  launch() { if(this.state==='dormant'){ this.state='active'; this.vx=(Math.random()-0.5)*200; this.vy=-this.minSpeed; this.audio.play('launch'); } }
  reset(paddle) { this.state='dormant'; this.x=paddle.x; this.y=paddle.y-30; this.vx=0; this.vy=0; this.tail=[]; }
  update(dt) {
    if (this.state === 'dormant') { this.x = this.paddle.x; this.y = this.paddle.y - 30; return; }
    
    const speed = Math.hypot(this.vx, this.vy);
    if (speed > this.maxSpeed) { this.vx *= this.maxSpeed/speed; this.vy *= this.maxSpeed/speed; }
    if (speed < this.minSpeed) { this.vx *= this.minSpeed/speed; this.vy *= this.minSpeed/speed; }
    
    const hit = this.entities.physics.raycastCircle(this.x, this.y, this.vx, this.vy, this.radius, this.entities.getAll(), dt);
    if (hit) { this.x = hit.x; this.y = hit.y; }
    else { this.x += this.vx*dt; this.y += this.vy*dt; }
    
    this.updateTail(dt);
    this.checkTailCollision();
    
    if (this.x < this.radius) { this.x = this.radius; this.vx *= -1; this.audio.play('wall'); }
    if (this.x > CONFIG.WIDTH - this.radius) { this.x = CONFIG.WIDTH - this.radius; this.vx *= -1; this.audio.play('wall'); }
    if (this.y < this.radius) { this.y = this.radius; this.vy *= -1; this.audio.play('wall'); }
  }
  updateTail(dt) {
    this.tail.unshift({ x:this.x, y:this.y, r:this.radius, a:1, hue:this.hue, life:1 });
    if (this.tail.length > this.tailMax) this.tail.pop();
    for(let i=this.tail.length-1;i>=0;i--){
      const s=this.tail[i]; s.r*=0.985; s.a*=0.96; s.hue+=0.5; s.life-=dt*2;
      if(s.r<1.5||s.a<0.02||s.life<=0) this.tail.splice(i,1);
    }
    this.hue = (this.hue + 1) % 360;
  }
  checkTailCollision() {
    this.tail.forEach(s => {
      this.bricks.forEach(b => {
        if(b.active && b.type!=='indestruct'){
          const dx=b.x-s.x, dy=b.y-s.y, dist=Math.hypot(dx,dy);
          if(dist < b.width/2 + s.r) { b.damage(1, true); }
        }
      });
    });
  }
  onCollide(brick, nx, ny) {
    if (brick.type === 'explosive') { brick.explode(); }
    else if (brick.type === 'phasing') { brick.phase(); }
    this.audio.play('brickBreak', brick.type);
    this.particles.emitBurst(this.x, this.y, brick.color, 30);
  }
  draw(renderer) {
    const ctx = renderer.ctx;
    if (this.tail.length > 1) {
      ctx.globalCompositeOperation = 'lighter';
      ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      ctx.shadowBlur = 25;
      ctx.beginPath();
      ctx.moveTo(this.tail[this.tail.length-1].x, this.tail[this.tail.length-1].y);
      for(let i=this.tail.length-2;i>=0;i--) ctx.lineTo(this.tail[i].x, this.tail[i].y);
      const grad = ctx.createLinearGradient(this.tail[0].x, this.tail[0].y, this.tail[this.tail.length-1].x, this.tail[this.tail.length-1].y);
      grad.addColorStop(0, `hsla(${this.hue},100%,70%,1)`); grad.addColorStop(1, `hsla(${this.tail[this.tail.length-1].hue},100%,50%,0)`);
      ctx.strokeStyle = grad; ctx.lineWidth = this.radius * 2; ctx.stroke();
      ctx.shadowBlur = 0; ctx.globalCompositeOperation = 'source-over';
    }
    renderer.drawGlowCircle(this.x, this.y, this.radius, COLORS.cometCore, 20);
    renderer.drawCircle(this.x, this.y, this.radius*0.6, '#fff');
  }
}