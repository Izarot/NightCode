import { dist, clamp, rotatePoint } from './utils.js';

export class Player {
    constructor() {
        this.reset();
    }

    reset() {
        this.x = 250;
        this.y = 300;
        this.vx = 0;
        this.vy = 0;
        this.heading = -Math.PI / 2;
        this.speed = 0;
        this.maxSpeed = 6;
        this.acc = 0.15;
        this.friction = 0.96;
        this.steerRate = 0.08;
        this.lapDistance = 0;
        this.laps = 0;
        this.offTrack = false;
    }

    handleInput(keys) {
        // Acceleration
        if (keys['ArrowUp'] || keys['w']) {
            this.speed += this.acc;
        } else {
            this.speed *= this.friction;
        }

        // Brake/Reverse
        if (keys['ArrowDown'] || keys['s']) {
            this.speed -= this.acc * 0.5;
        }

        this.speed = clamp(this.speed, -this.maxSpeed * 0.5, this.maxSpeed);

        // Steering
        const steerInput = (keys['ArrowLeft'] || keys['a'] ? -1 : 0) + (keys['ArrowRight'] || keys['d'] ? 1 : 0);
        if (Math.abs(this.speed) > 0.1) {
            this.heading += steerInput * this.steerRate * (Math.abs(this.speed) / this.maxSpeed);
        }
    }

    update(dt, track) {
        const fixedDt = dt / 16.666;

        // Apply velocity based on heading
        this.vx = Math.cos(this.heading) * this.speed;
        this.vy = Math.sin(this.heading) * this.speed;

        this.x += this.vx * fixedDt;
        this.y += this.vy * fixedDt;

        // Track distance accumulation
        this.lapDistance += Math.abs(this.speed) * fixedDt;

        const perimeter = track.getPerimeter();
        if (this.lapDistance >= perimeter) {
            this.laps++;
            this.lapDistance -= perimeter;
        }

        // Off track check
        if (!track.isOnTrack(this.x, this.y)) {
            this.offTrack = true;
            const nearest = track.getNearestPointOnTrack(this.x, this.y);
            this.x = nearest.x;
            this.y = nearest.y;
            this.speed *= 0.5;
        } else {
            this.offTrack = false;
        }
    }

    draw(ctx) {
        ctx.save();
        ctx.translate(this.x, this.y);
        ctx.rotate(this.heading);

        // Car body
        ctx.fillStyle = this.offTrack ? '#ff4444' : '#ffffff';
        ctx.beginPath();
        ctx.rect(-12, -8, 24, 16);
        ctx.fill();

        // Car detail
        ctx.fillStyle = '#00ffcc';
        ctx.beginPath();
        ctx.rect(-6, -6, 12, 4);
        ctx.fill();

        // Center dot
        ctx.fillStyle = '#ff00ff';
        ctx.beginPath();
        ctx.arc(0, 0, 3, 0, Math.PI * 2);
        ctx.fill();

        ctx.restore();
    }
}