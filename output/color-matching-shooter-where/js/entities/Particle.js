import { Vec2 } from '../utils/Vector.js';

export class Particle {
    constructor(x, y, color, type = 'explosion') {
        this.pos = new Vec2(x, y);
        this.vel = new Vec2((Math.random() - 0.5) * 200, (Math.random() - 0.5) * 200);
        this.color = color;
        this.life = type === 'explosion' ? 0.5 + Math.random() * 0.5 : 0.2 + Math.random() * 0.3;
        this.maxLife = this.life;
        this.size = type === 'explosion' ? 2 + Math.random() * 3 : 1 + Math.random() * 2;
        this.type = type;
    }
    update(dt) {
        this.life -= dt;
        if (this.life <= 0) return false;
        this.pos.add(this.vel.clone().scale(dt));
        this.vel.scale(0.95);
        return true;
    }
    draw(ctx) {
        const alpha = this.life / this.maxLife;
        ctx.globalAlpha = alpha;
        ctx.beginPath();
        ctx.arc(this.pos.x, this.pos.y, this.size, 0, Math.PI * 2);
        ctx.fillStyle = this.color;
        ctx.fill();
        ctx.globalAlpha = 1;
    }
}