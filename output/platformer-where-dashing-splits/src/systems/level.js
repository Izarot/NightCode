export class Level {
  constructor() {
    this.platforms = [];
    this.exit = { x: 0, y: 0, w: 32, h: 32 };
    this.buildLevel();
  }

  buildLevel() {
    // Simple level: ground, platforms, exit at top right
    const gw = 3200, gh = 1800;
    this.platforms.push({ x: 0, y: gh - 40, w: gw, h: 40 }); // ground
    for (let i = 0; i < 10; i++) {
      this.platforms.push({ x: i * 300 + 100, y: gh - 200 - (i%3)*150, w: 200, h: 20 });
    }
    this.exit = { x: gw - 100, y: 100, w: 32, h: 64 };
  }

  update(dt) {}

  checkCollision(entity) {
    for (const p of this.platforms) {
      if (entity.x < p.x + p.w && entity.x + entity.w > p.x &&
          entity.y < p.y + p.h && entity.y + entity.h > p.y) {
        return p;
      }
    }
    return null;
  }

  checkExit(entity) {
    return entity.x < this.exit.x + this.exit.w && entity.x + entity.w > this.exit.x &&
           entity.y < this.exit.y + this.exit.h && entity.y + entity.h > this.exit.y;
  }

  getPlatformBelow(entity, offset = 1) {
    for (const p of this.platforms) {
      if (entity.x + entity.w > p.x && entity.x < p.x + p.w &&
          entity.y + entity.h <= p.y + offset && entity.y + entity.h >= p.y - offset) {
        return p;
      }
    }
    return null;
  }
}