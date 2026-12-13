import { randomRange } from '../core/math.js';
import { PALETTE, hslToHex } from '../core/color.js';
export class BoostZone {
  constructor(x, canvasWidth, canvasHeight) {
    this.x = x;
    this.y = canvasHeight * 0.7 - 30;
    this.width = canvasWidth;
    this.height = 30;
    this.colorIndex = Math.floor(randomRange(0, PALETTE.length));
    this.color = hslToHex(PALETTE[this.colorIndex].h, PALETTE[this.colorIndex].s, PALETTE[this.colorIndex].l);
    this.pulsePhase = randomRange(0, Math.PI * 2);
  }
  update(dt, worldSpeed) {
    this.x -= worldSpeed * dt;
    this.pulsePhase += dt * 5;
  }
  draw(ctx) {
    const gradient = ctx.createLinearGradient(this.x, this.y, this.x, this.y + this.height);
    gradient.addColorStop(0, this.color + '00');
    gradient.addColorStop(0.5, this.color + '80');
    gradient.addColorStop(1, this.color + '00');
    ctx.fillStyle = gradient;
    ctx.fillRect(this.x, this.y, this.width, this.height);
    // pulse glow
    ctx.globalAlpha = 0.3 + 0.2 * Math.sin(this.pulsePhase);
    ctx.fillStyle = this.color;
    ctx.fillRect(this.x, this.y, this.width, this.height);
    ctx.globalAlpha = 1;
  }
  getColor() { return this.color; }
  isOffscreen() { return this.x + this.width < 0; }
}