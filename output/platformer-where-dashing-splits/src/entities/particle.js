export class Particle {
  constructor(x, y, color) {
    this.x = x; this.y = y;
    this.vx = (Math.random() - 0.5) * 200;
    this.vy = (Math.random() - 0.5) * 200 - 100;
    this.life = 0.5;
    this.maxLife = 0.5;
    this.size = Math.random() * 4 + 2;
    this.color = color;
  }

  update(dt) {
    this.x += this.vx * dt;
    this.y += this.vy * dt;
    this.vy += 500 * dt;
    this.life -= dt;
  }

  interpolateState(alpha) {
    return {
      x: this.x + this.vx * alpha * (1/60),
      y: this.y + this.vy * alpha * (1/60),
      size: this.size * (this.life / this.maxLife),
      color: this.color,
      alpha: this.life / this.maxLife
    };
  }
}