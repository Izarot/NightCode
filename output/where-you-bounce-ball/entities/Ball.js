export class Ball {
  constructor(x, y) {
    this.x = x;
    this.y = y;
    this.vx = 0;
    this.vy = 0;
    this.radius = 25;
    this.baseRadius = 25;
    this.maxRadius = 70;
    this.growthFactor = 1.12;
    this.color = '#fff';
  }

  grow(blocksHit) {
    for (let i = 0; i < blocksHit; i++) {
      this.radius = Math.min(this.radius * this.growthFactor, this.maxRadius);
    }
  }

  shrink(dt) {
    this.radius = Math.max(this.radius - 60 * dt, 5);
  }

  reset(x, y) {
    this.x = x;
    this.y = y;
    this.vx = 0;
    this.vy = 0;
    this.radius = this.baseRadius;
  }
}