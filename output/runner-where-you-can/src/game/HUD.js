import { Storage } from '../core/storage.js';
export class HUD {
  constructor(canvasWidth, canvasHeight) {
    this.canvasWidth = canvasWidth;
    this.canvasHeight = canvasHeight;
    this.distance = 0;
    this.boosts = 0;
    this.highScore = Storage.getHighScore();
    this.timer = 0;
    this.targetColorIndex = -1;
    this.targetColorTimer = 0;
  }
  update(dt, distance, boosts, playerColorIndex) {
    this.distance = distance;
    this.boosts = boosts;
    this.timer += dt;
    if (this.targetColorTimer <= 0) {
      this.targetColorIndex = Math.floor(Math.random() * 8);
      this.targetColorTimer = 10;
    } else {
      this.targetColorTimer -= dt;
    }
    if (this.distance > this.highScore) {
      this.highScore = this.distance;
      Storage.setHighScore(this.highScore);
    }
  }
  draw(ctx, playerColor, playerSpeed, baseSpeed, maxSpeed) {
    ctx.font = '20px Orbitron, sans-serif';
    ctx.fillStyle = '#fff';
    // top left
    ctx.fillText(`KM: ${Math.floor(this.distance/1000).toString().padStart(4,'0')}`, 20, 30);
    ctx.fillText(`Boosts: ${this.boosts}`, 20, 55);
    // timer top right
    ctx.textAlign = 'right';
    ctx.fillText(`Time: ${this.timer.toFixed(1)}s`, this.canvasWidth - 20, 30);
    ctx.textAlign = 'left';
    // target color
    if (this.targetColorIndex >= 0) {
      ctx.fillStyle = `hsl(${this.targetColorIndex*45}, 100%, 50%)`;
      ctx.fillRect(20, 70, 30, 20);
      ctx.fillStyle = '#fff';
      ctx.fillText('MATCH', 60, 85);
    }
    // bottom center color swatch
    const swatchW = 80, swatchH = 30;
    const cx = this.canvasWidth/2 - swatchW/2;
    const cy = this.canvasHeight - 60;
    ctx.fillStyle = playerColor;
    ctx.fillRect(cx, cy, swatchW, swatchH);
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 2;
    ctx.strokeRect(cx, cy, swatchW, swatchH);
    // speed meter
    const meterW = 200, meterH = 10;
    const mx = this.canvasWidth/2 - meterW/2;
    const my = cy - 20;
    ctx.fillStyle = '#333';
    ctx.fillRect(mx, my, meterW, meterH);
    const ratio = (playerSpeed - baseSpeed) / (maxSpeed - baseSpeed);
    const grad = ctx.createLinearGradient(mx, my, mx+meterW, my);
    grad.addColorStop(0, '#0f0');
    grad.addColorStop(0.5, '#ff0');
    grad.addColorStop(1, '#f00');
    ctx.fillStyle = grad;
    ctx.fillRect(mx, my, meterW * ratio, meterH);
    // high score
    ctx.textAlign = 'right';
    ctx.font = '16px Orbitron, sans-serif';
    ctx.fillStyle = '#aaa';
    ctx.fillText(`Best: ${Math.floor(this.highScore/1000)}km`, this.canvasWidth - 20, this.canvasHeight - 20);
    ctx.textAlign = 'left';
  }
}