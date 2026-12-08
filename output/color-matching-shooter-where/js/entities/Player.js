import { Vec2 } from '../utils/Vector.js';
import { COLORS, COLOR_NAMES } from '../game/ColorSystem.js';

export class Player {
    constructor(x, y) {
        this.pos = new Vec2(x, y);
        this.vel = new Vec2(0, 0);
        this.radius = 8;
        this.health = 100;
        this.maxHealth = 100;
        this.colorIndex = 0; // RED
        this.invulnTimer = 0;
        this.shieldTimer = 0;
        this.fireCooldown = 0;
        this.fireRate = 0.1; // 10 shots per second
    }
    update(dt, input, mouse, world) {
        // Movement
        const move = input.getMovementVector();
        const touchMove = input.touch?.getMovementVector() || { x: 0, y: 0 };
        const mx = move.x || touchMove.x;
        const my = move.y || touchMove.y;
        const accel = 1800;
        const maxSpeed = 240;
        const drag = 2.0;
        if (mx !== 0 || my !== 0) {
            this.vel.x += mx * accel * dt;
            this.vel.y += my * accel * dt;
        } else {
            const decay = Math.exp(-drag * dt);
            this.vel.x *= decay;
            this.vel.y *= decay;
        }
        this.vel.limit(maxSpeed);
        this.pos.add(this.vel.clone().scale(dt));
        // World bounds
        if (this.pos.x < this.radius) { this.pos.x = this.radius; this.vel.x = 0; }
        if (this.pos.x > world.width - this.radius) { this.pos.x = world.width - this.radius; this.vel.x = 0; }
        if (this.pos.y < this.radius) { this.pos.y = this.radius; this.vel.y = 0; }
        if (this.pos.y > world.height - this.radius) { this.pos.y = world.height - this.radius; this.vel.y = 0; }
        // Color switch
        const keySwitch = input.keyboard.getColorSwitch();
        const wheel = input.mouse.getWheel();
        if (keySwitch >= 0) this.colorIndex = keySwitch;
        else if (wheel !== 0) { this.colorIndex = (this.colorIndex + (wheel > 0 ? 1 : -1) + 4) % 4; }
        // Timers
        if (this.invulnTimer > 0) this.invulnTimer -= dt;
        if (this.shieldTimer > 0) this.shieldTimer -= dt;
        // Fire cooldown
        this.fireCooldown -= dt;
        // Fire
        const firing = input.mouse.isDown() || input.touch?.isFiring();
        if (firing && this.fireCooldown <= 0) {
            this.fireCooldown = this.fireRate;
            return this.createBullet(mouse.getPosition());
        }
        return null;
    }
    createBullet(mousePos) {
        const dir = new Vec2(mousePos.x - this.pos.x, mousePos.y - this.pos.y).normalize();
        const muzzle = this.pos.clone().add(dir.clone().scale(10));
        return { pos: muzzle, dir, colorIndex: this.colorIndex };
    }
    takeDamage(amount) {
        if (this.invulnTimer > 0 || this.shieldTimer > 0) return false;
        this.health -= amount;
        this.invulnTimer = 0.5;
        return this.health <= 0;
    }
    heal(amount) { this.health = Math.min(this.maxHealth, this.health + amount); }
    activateShield() { this.shieldTimer = 5; }
    draw(ctx) {
        const color = COLORS[this.colorIndex];
        ctx.save();
        ctx.translate(this.pos.x, this.pos.y);
        // Shield glow
        if (this.shieldTimer > 0) {
            ctx.beginPath();
            ctx.arc(0, 0, this.radius + 4, 0, Math.PI * 2);
            ctx.strokeStyle = '#0ff';
            ctx.lineWidth = 3;
            ctx.globalAlpha = 0.5 + 0.5 * Math.sin(Date.now() / 100);
            ctx.stroke();
        }
        // Body
        ctx.beginPath();
        ctx.arc(0, 0, this.radius, 0, Math.PI * 2);
        ctx.fillStyle = color;
        ctx.fill();
        // Direction indicator
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(this.radius, 0);
        ctx.strokeStyle = '#fff';
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.restore();
        // Invulnerability flash
        if (this.invulnTimer > 0 && Math.floor(this.invulnTimer * 10) % 2 === 0) {
            ctx.globalAlpha = 0.5;
            ctx.beginPath();
            ctx.arc(this.pos.x, this.pos.y, this.radius, 0, Math.PI * 2);
            ctx.fillStyle = '#fff';
            ctx.fill();
            ctx.globalAlpha = 1;
        }
    }
}