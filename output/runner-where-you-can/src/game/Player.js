import { lerp, clamp } from '../core/math.js';
import { hslToHex, lerpHSL, hexToHSL } from '../core/color.js';
export class Player {
  constructor(canvasWidth, canvasHeight) {
    this.baseSpeed = 200;
    this.speed = this.baseSpeed;
    this.targetSpeed = this.baseSpeed;
    this.x = canvasWidth * 0.2;
    this.y = canvasHeight * 0.7;
    this.width = 20;
    this.height = 120;
    this.color = hslToHex(0, 100, 50);
    this.targetColor = this.color;
    this.colorTransition = 0;
    this.boostTimer = 0;
    this.boostDuration = 3;
    this.jumpVelocity = 0;
    this.gravity = 800;
    this.jumpHeight = 120;
    this.canJump = true;
    this.jumpCooldown = 0;
    this.trail = [];
    this.canvasWidth = canvasWidth;
    this.canvasHeight = canvasHeight;
  }
  update(dt, input) {
    // horizontal movement
    const accel = 10;
    if (input.left) this.targetSpeed = Math.max(this.targetSpeed - accel, this.baseSpeed * 0.5);
    if (input.right) this.targetSpeed = Math.min(this.targetSpeed + accel, this.baseSpeed * 2.2);
    this.speed = lerp(this.speed, this.targetSpeed, 1 - Math.exp(-dt * 10));
    this.x += this.speed * dt;
    // bounds
    const margin = 40;
    this.x = clamp(this.x, margin, this.canvasWidth - margin - this.width);
    // jump
    if (input.consumeJump() && this.canJump) {
      this.jumpVelocity = -Math.sqrt(2 * this.gravity * this.jumpHeight);
      this.canJump = false;
      this.jumpCooldown = 0.5;
    }
    if (this.jumpCooldown > 0) this.jumpCooldown -= dt;
    this.y += this.jumpVelocity * dt;
    this.jumpVelocity += this.gravity * dt;
    const groundY = this.canvasHeight * 0.7;
    if (this.y >= groundY) { this.y = groundY; this.jumpVelocity = 0; this.canJump = true; }
    // boost timer
    if (this.boostTimer > 0) {
      this.boostTimer -= dt;
      if (this.boostTimer <= 0) {
        this.targetSpeed = this.baseSpeed;
        this.targetColor = this.originalColor;
      }
    }
    // color transition
    if (this.colorTransition > 0) {
      this.colorTransition -= dt;
      const t = 1 - this.colorTransition / 0.2;
      const from = hexToHSL(this.color);
      const to = hexToHSL(this.targetColor);
      const c = lerpHSL(from.h, from.s, from.l, to.h, to.s, to.l, t);
      this.color = hslToHex(c.h, c.s, c.l);
    }
    // trail
    this.trail.unshift({ x: this.x, y: this.y, color: this.color, alpha: 1 });
    if (this.trail.length > 5) this.trail.pop();
    this.trail.forEach(s => s.alpha *= 0.9);
  }
  activateBoost(newColor) {
    this.boostTimer = this.boostDuration;
    this.targetSpeed = this.baseSpeed * 1.5;
    this.originalColor = this.color;
    this.targetColor = newColor;
    this.colorTransition = 0.2;
  }
  draw(ctx) {
    // trail
    this.trail.forEach(seg => {
      ctx.globalAlpha = seg.alpha * 0.5;
      ctx.fillStyle = seg.color;
      ctx.fillRect(seg.x, seg.y, this.width, this.height);
    });
    ctx.globalAlpha = 1;
    // body
    ctx.fillStyle = this.color;
    ctx.fillRect(this.x, this.y, this.width, this.height);
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 2;
    ctx.globalAlpha = 0.6;
    ctx.strokeRect(this.x, this.y, this.width, this.height);
    ctx.globalAlpha = 1;
  }
  getBounds() { return { x: this.x, y: this.y, w: this.width, h: this.height }; }
}