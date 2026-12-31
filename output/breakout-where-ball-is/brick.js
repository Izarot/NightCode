import { Entity } from './entity.js';
import { CONFIG, COLORS, BRICK_TYPES } from './config.js';
export class Brick extends Entity {
  constructor(x, y, type, entities, particles, audio) {
    super(x, y, 0);
    this.type = type; const def = BRICK_TYPES[type];
    this.hp = def.hp; this.maxHp = def.hp; this.score = def.score; this.color = def.color;
    this.width = 92; this.height = 36; this.entities = entities; this.particles = particles; this.audio = audio;
    this.active = true; this.zIndex = 2; this.flash = 0;
  }
  damage(amount, isTail=false) {
    if (this.type === 'indestruct') return;
    this.hp -= amount; this.flash = 0.1;
    if (this.hp <= 0) this.destroy(isTail);
  }
  destroy(isTail) {
    this.active = false; this.entities.remove(this);
    this.particles.emitBurst(this.x, this.y, this.color, 30, true);
    this.audio.play('brickBreak', this.type);
    return this.score;
  }
  explode() { this.destroy(); this.particles.emitExplosion(this.x, this.y, this.color); }
  phase() { this.flash = 0.5; }
  update(dt) { if(this.flash>0) this.flash-=dt; }
  draw(renderer) {
    const ctx = renderer.ctx;
    ctx.save(); ctx.translate(this.x, this.y);
    const alpha = this.flash > 0 ? 0.5 + 0.5*Math.sin(this.flash*100) : 1;
    ctx.globalAlpha = alpha;
    renderer.drawRect(-this.width/2, -this.height/2, this.width, this.height, this.color, 4);
    if(this.type==='reinforced'){
      ctx.strokeStyle='#fff'; ctx.lineWidth=2; ctx.strokeRect(-this.width/2+4, -this.height/2+4, this.width-8, this.height-8);
    }
    ctx.restore();
 }
}
export function createLevel(index, entities, particles, audio) {
  const bricks = [];
  const rows = 5 + Math.min(index, 3);
  const cols = 12;
  const types = ['normal', 'reinforced', 'explosive', 'phasing', 'indestruct'];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (Math.random() < 0.15) continue;
      let type = 'normal';
      const rand = Math.random();
      if (rand < 0.1) type = 'reinforced';
      else if (rand < 0.15) type = 'explosive';
      else if (rand < 0.2) type = 'phasing';
      else if (rand < 0.22) type = 'indestruct';
      const x = 80 + c * 100 + (r % 2) * 50;
      const y = 100 + r * 50;
      const brick = new Brick(x, y, type, entities, particles, audio);
      entities.add(brick);
      bricks.push(brick);
    }
  }
  return bricks;
}
