import { Vec2 } from '../utils/Vector.js';
import { COLORS } from '../game/ColorSystem.js';

export class Bullet {
    constructor(pos, dir, colorIndex) {
        this.pos = pos.clone();
        this.prevPos = pos.clone();
        this.dir = dir.clone();
        this.colorIndex = colorIndex;
        this.speed = 700;
        this.lifetime = 1.2;
        this.radius = 2.5;
        this.damage = 1;
        this.alive = true;
    }
    update(dt, enemies) {
        if (!this.alive) return;
        this.prevPos.set(this.pos.x, this.pos.y);
        this.pos.add(this.dir.clone().scale(this.speed * dt));
        this.lifetime -= dt;
        if (this.lifetime <= 0) { this.alive = false; return; }
        // World bounds
        if (this.pos.x < 0 || this.pos.x > 960 || this.pos.y < 0 || this.pos.y > 540) { this.alive = false; return; }
        // Collision with matching color enemies
        for (const enemy of enemies) {
            if (enemy.colorIndex === this.colorIndex) {
                const dx = enemy.pos.x - this.pos.x;
                const dy = enemy.pos.y - this.pos.y;
                const distSq = dx * dx + dy * dy;
                const combinedRadius = enemy.radius + this.radius;
                if (distSq < combinedRadius * combinedRadius) {
                    if (enemy.takeDamage(this.damage)) {
                        // enemy died, handled externally
                    }
                    this.alive = false;
                    return { enemy, pos: this.pos.clone() };
                }
            }
        }
        return null;
    }
    draw(ctx) {
        if (!this.alive) return;
        const color = COLORS[this.colorIndex];
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.beginPath();
        ctx.moveTo(this.prevPos.x, this.prevPos.y);
        ctx.lineTo(this.pos.x, this.pos.y);
        ctx.strokeStyle = color;
        ctx.lineWidth = 3;
        ctx.lineCap = 'round';
        ctx.stroke();
        ctx.restore();
    }
}