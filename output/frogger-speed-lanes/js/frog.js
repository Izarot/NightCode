export class Frog {
  constructor(x, y) {
    this.x = x;
    this.y = y;
    this.width = 40;
    this.height = 50;
    this.vx = 0;
    this.vy = 0;
    this.maxSpeed = 5;
    this.accel = 0.5;
    this.jumpForce = -15;
    this.gravity = 0.5;
    this.canJump = false;
    this.moveDir = 0;
    this.state = 'idle';
    this.animTime = 0;
    this.facingRight = true;
    this.invulnerable = 0;
    this.trail = [];
  }

  reset(x, y) {
    this.x = x;
    this.y = y;
    this.vx = 0;
    this.vy = 0;
    this.canJump = false;
    this.moveDir = 0;
    this.state = 'idle';
    this.invulnerable = 60;
    this.trail = [];
  }

  setMoveDirection(dir) {
    this.moveDir = dir;
    if (dir !== 0) this.facingRight = dir > 0;
  }

  jump() {
    if (this.canJump) {
      this.vy = this.jumpForce;
      this.canJump = false;
      this.state = 'jumping';
    }
  }

  update(dt, groundY) {
    this.animTime += dt;
    
    if (this.invulnerable > 0) this.invulnerable -= dt;

    const targetVx = this.moveDir * this.maxSpeed;
    const diff = targetVx - this.vx;
    const accelAmount = this.accel * (dt / 16.67);
    
    if (Math.abs(diff) < accelAmount) {
      this.vx = targetVx;
    } else {
      this.vx += Math.sign(diff) * accelAmount;
    }

    this.vy += this.gravity * (dt / 16.67);
    this.vy = Math.min(this.vy, 15);

    this.x += this.vx * (dt / 16.67);
    this.y += this.vy * (dt / 16.67);

    if (this.y + this.height >= groundY) {
      this.y = groundY - this.height;
      this.vy = 0;
      this.canJump = true;
      if (this.state === 'jumping' || this.state === 'falling') {
        this.state = 'landing';
        setTimeout(() => { this.state = this.moveDir !== 0 ? 'running' : 'idle'; }, 100);
      } else if (this.moveDir !== 0) {
        this.state = 'running';
      } else {
        this.state = 'idle';
      }
    } else {
      this.canJump = false;
      this.state = this.vy < 0 ? 'jumping' : 'falling';
    }

    this.trail.unshift({ x: this.x + this.width/2, y: this.y + this.height/2, life: 1.0 });
    this.trail = this.trail.filter(p => (p.life -= 0.08) > 0);
  }

  getBounds() {
    return {
      x: this.x + 8,
      y: this.y + 10,
      width: this.width - 16,
      height: this.height - 10
    };
  }

  draw(ctx) {
    ctx.save();

    this.trail.forEach((p, i) => {
      const alpha = p.life * 0.3;
      const size = (1 - i / this.trail.length) * 20;
      ctx.globalAlpha = alpha;
      ctx.fillStyle = '#00ffc8';
      ctx.beginPath();
      ctx.arc(p.x, p.y, size * 0.5, 0, Math.PI * 2);
      ctx.fill();
    });

    if (this.invulnerable > 0 && Math.floor(this.invulnerable / 50) % 2 === 0) {
      ctx.globalAlpha = 0.5;
    }

    const cx = this.x + this.width / 2;
    const cy = this.y + this.height / 2;
    const bounce = this.state === 'running' ? Math.sin(this.animTime / 50) * 3 : 0;
    const squash = this.state === 'landing' ? 0.7 : (this.state === 'jumping' ? 1.2 : 1);

    ctx.translate(cx, cy + bounce);
    if (!this.facingRight) ctx.scale(-1, 1);
    ctx.scale(1, squash);

    ctx.fillStyle = '#00ffc8';
    ctx.beginPath();
    ctx.ellipse(0, 0, 18, 20 * squash, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#00cc99';
    ctx.beginPath();
    ctx.ellipse(0, 5 * squash, 14, 12 * squash, 0, 0, Math.PI * 2);
    ctx.fill();

    const eyeOffset = this.facingRight ? 6 : -6;
    ctx.fillStyle = '#ffd700';
    ctx.beginPath();
    ctx.ellipse(eyeOffset, -5 * squash, 6, 7 * squash, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#000';
    ctx.beginPath();
    ctx.arc(eyeOffset + (this.facingRight ? 2 : -2), -5 * squash, 2, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#ff6bff';
    ctx.beginPath();
    ctx.arc(-10, 15 * squash, 5, 0, Math.PI * 2);
    ctx.arc(10, 15 * squash, 5, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }
}
