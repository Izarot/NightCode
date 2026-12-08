import { Vec2 } from '../utils/Vector.js';
import { COLORS, COLOR_NAMES } from '../game/ColorSystem.js';

export class Enemy {
    constructor(x, y, colorIndex, type = 'basic') {
        this.pos = new Vec2(x, y);
        this.vel = new Vec2(0, 0);
        this.colorIndex = colorIndex;
        this.type = type;
        this.radius = 12;
        this.health = 1;
        this.maxHealth = 1;
        this.contactDamage = 10;
        this.speed = 60;
        this.angle = 0;
        this.spawnTime = 0;
        this.setupType();
    }
    setupType() {
        switch (this.type) {
            case 'basic': this.health = 1; this.maxHealth = 1; this.speed = 60; this.contactDamage = 10; break;
            case 'tank': this.health = 5; this.maxHealth = 5; this.radius = 18; this.speed = 35; this.contactDamage = 20; break;
            case 'fast': this.health = 1; this.maxHealth = 1; this.radius = 8; this.speed = 120; this.contactDamage = 5; break;
            case 'chameleon': this.health = 3; this.maxHealth = 3; this.speed = 50; this.contactDamage = 15; this.colorCycleTimer = 0; break;
        }
    }
    update(dt, playerPos) {
        this.spawnTime += dt;
        // Chameleon color cycling
        if (this.type === 'chameleon') {
            this.colorCycleTimer += dt;
            if (this.colorCycleTimer > 1.5) {
                this.colorCycleTimer = 0;
                this.colorIndex = (this.colorIndex + 1) % 4;
            }
        }
        // Move toward player
        const dir = new Vec2(playerPos.x - this.pos.x, playerPos.y - this.pos.y).normalize();
        this.vel.set(dir.x * this.speed, dir.y * this.speed);
        this.pos.add(this.vel.clone().scale(dt));
        this.angle = this.vel.angle();
    }
    takeDamage(amount) {
        this.health -= amount;
        return this.health <= 0;
    }
    draw(ctx) {
        const color = COLORS[this.colorIndex];
        ctx.save();
        ctx.translate(this.pos.x, this.pos.y);
        ctx.rotate(this.angle);
        // Body
        ctx.beginPath();
        if (this.type === 'tank') {
            // Hexagon
            for (let i = 0; i < 6; i++) {
                const a = (i / 6) * Math.PI * 2;
                const r = this.radius;
                const x = Math.cos(a) * r;
                const y = Math.sin(a) * r;
                if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
            }
        } else if (this.type === 'fast') {
            // Triangle
            ctx.moveTo(this.radius, 0);
            ctx.lineTo(-this.radius * 0.5, this.radius * 0.866);
            ctx.lineTo(-this.radius * 0.5, -this.radius * 0.866);
            ctx.closePath();
        } else {
            ctx.arc(0, 0, this.radius, 0, Math.PI * 2);
        }
        ctx.fillStyle = color;
        ctx.fill();
        // Health bar for tank
        if (this.type === 'tank' && this.health < this.maxHealth) {
            ctx.fillStyle = '#f00';
            ctx.fillRect(-this.radius, -this.radius - 6, this.radius * 2 * (this.health / this.maxHealth), 4);
        }
        // Chameleon indicator
        if (this.type === 'chameleon') {
            ctx.beginPath();
            ctx.arc(0, 0, this.radius + 2, 0, Math.PI * 2);
            ctx.strokeStyle = '#fff';
            ctx.lineWidth = 1;
            ctx.setLineDash([4, 4]);
            ctx.lineDashOffset = -this.spawnTime * 50;
            ctx.stroke();
        }
        ctx.restore();
    }
}