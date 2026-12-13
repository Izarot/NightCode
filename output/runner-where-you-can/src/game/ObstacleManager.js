import { randomRange } from '../core/math.js';
export class ObstacleManager {
  constructor(canvasWidth, canvasHeight) {
    this.obstacles = [];
    this.spawnTimer = 0;
    this.distance = 0;
    this.canvasWidth = canvasWidth;
    this.canvasHeight = canvasHeight;
    this.baseSpawnInterval = 1.5;
  }
  update(dt, worldSpeed, playerColor) {
    this.distance += worldSpeed * dt;
    this.spawnTimer -= dt;
    const difficulty = 1 + this.distance / 10000 * 0.5;
    if (this.spawnTimer <= 0) {
      this.spawnTimer = this.baseSpawnInterval / difficulty * randomRange(0.8, 1.2);
      this.spawn();
    }
    for (let i = this.obstacles.length - 1; i >= 0; i--) {
      const obs = this.obstacles[i];
      obs.x -= worldSpeed * dt;
      if (obs.type === 'saw') obs.angle += dt * 5;
      if (obs.type === 'moving') {
        obs.y += Math.sin(Date.now() / 200 + obs.phase) * 100 * dt;
      }
      if (obs.x + obs.width < 0) this.obstacles.splice(i, 1);
    }
  }
  spawn() {
    const types = ['block', 'saw', 'moving', 'gap'];
    const type = types[Math.floor(randomRange(0, types.length))];
    const width = randomRange(40, 100);
    const height = randomRange(40, 120);
    const x = this.canvasWidth;
    let y = this.canvasHeight * 0.7 - height;
    if (type === 'gap') y = this.canvasHeight * 0.7;
    const colorIndex = Math.floor(randomRange(0, 8));
    this.obstacles.push({ type, x, y, width, height, colorIndex, angle: 0, phase: randomRange(0, Math.PI * 2) });
  }
  checkCollision(playerBounds) {
    for (const obs of this.obstacles) {
      if (obs.type === 'gap') continue;
      if (playerBounds.x < obs.x + obs.width &&
          playerBounds.x + playerBounds.w > obs.x &&
          playerBounds.y < obs.y + obs.height &&
          playerBounds.y + playerBounds.h > obs.y) {
        return { obstacle: obs, colorMatch: obs.colorIndex === playerColor };
      }
    }
    return null;
  }
  draw(ctx) {
    for (const obs of this.obstacles) {
      ctx.save();
      ctx.translate(obs.x + obs.width/2, obs.y + obs.height/2);
      if (obs.type === 'saw') ctx.rotate(obs.angle);
      ctx.fillStyle = `hsl(${obs.colorIndex * 45}, 50%, 40%)`;
      if (obs.type === 'block' || obs.type === 'moving') {
        ctx.fillRect(-obs.width/2, -obs.height/2, obs.width, obs.height);
      } else if (obs.type === 'saw') {
        ctx.beginPath();
        ctx.arc(0, 0, obs.width/2, 0, Math.PI*2);
        ctx.fill();
      }
      ctx.restore();
    }
  }
}