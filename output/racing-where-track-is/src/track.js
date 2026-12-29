import { dist, clamp, pointToSegmentDist, getSegmentNormal } from './utils.js';

const CENTER_X = 400;
const CENTER_Y = 300;

const BASE_WAYPOINTS = [
    { x: 200, y: 100 }, { x: 300, y: 80 }, { x: 400, y: 100 }, { x: 500, y: 150 },
    { x: 550, y: 250 }, { x: 550, y: 350 }, { x: 500, y: 450 }, { x: 400, y: 500 },
    { x: 300, y: 520 }, { x: 200, y: 500 }, { x: 150, y: 450 }, { x: 100, y: 350 },
    { x: 100, y: 250 }, { x: 150, y: 150 }
];

export class Track {
    constructor() {
        this.scale = 1.0;
        this.shrinkRate = 0.0015;
        this.width = 60;
        this.collapsed = false;
    }

    update(dt) {
        this.scale -= this.shrinkRate * dt * 60;
        if (this.scale <= 0) {
            this.scale = 0;
            this.collapsed = true;
        }
    }

    getScale() {
        return this.scale;
    }

    getWaypoints() {
        return BASE_WAYPOINTS.map(w => ({
            x: CENTER_X + (w.x - CENTER_X) * this.scale,
            y: CENTER_Y + (w.y - CENTER_Y) * this.scale
        }));
    }

    getPerimeter() {
        const wp = this.getWaypoints();
        let len = 0;
        for (let i = 0; i < wp.length; i++) {
            const next = (i + 1) % wp.length;
            len += dist(wp[i].x, wp[i].y, wp[next].x, wp[next].y);
        }
        return len;
    }

    getWidth() {
        return this.width * this.scale;
    }

    isOnTrack(px, py) {
        const wp = this.getWaypoints();
        const halfWidth = this.getWidth() / 2;

        // Check distance to centerline segments
        let minDist = Infinity;
        for (let i = 0; i < wp.length; i++) {
            const next = (i + 1) % wp.length;
            const d = pointToSegmentDist(px, py, wp[i].x, wp[i].y, wp[next].x, wp[next].y);
            if (d < minDist) minDist = d;
        }

        return minDist <= halfWidth;
    }

    getNearestPointOnTrack(px, py) {
        const wp = this.getWaypoints();
        let minDist = Infinity;
        let nearest = { x: px, y: py };

        for (let i = 0; i < wp.length; i++) {
            const next = (i + 1) % wp.length;
            const x1 = wp[i].x, y1 = wp[i].y;
            const x2 = wp[next].x, y2 = wp[next].y;

            const l2 = dist(x1, y1, x2, y2) ** 2;
            if (l2 === 0) continue;

            let t = ((px - x1) * (x2 - x1) + (py - y1) * (y2 - y1)) / l2;
            t = clamp(t, 0, 1);

            const cx = x1 + t * (x2 - x1);
            const cy = y1 + t * (y2 - y1);
            const d = dist(px, py, cx, cy);

            if (d < minDist) {
                minDist = d;
                nearest = { x: cx, y: cy };
            }
        }

        return nearest;
    }

    draw(ctx) {
        const wp = this.getWaypoints();
        const width = this.getWidth();
        const halfWidth = width / 2;

        // Draw outer and inner edges
        ctx.beginPath();
        ctx.lineWidth = 2;
        ctx.strokeStyle = '#00ffcc';
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';

        // Outer edge
        for (let i = 0; i < wp.length; i++) {
            const next = (i + 1) % wp.length;
            const n = getSegmentNormal(wp[i].x, wp[i].y, wp[next].x, wp[next].y);
            const ox1 = wp[i].x + n.x * halfWidth;
            const oy1 = wp[i].y + n.y * halfWidth;
            const ox2 = wp[next].x + n.x * halfWidth;
            const oy2 = wp[next].y + n.y * halfWidth;
            if (i === 0) ctx.moveTo(ox1, oy1);
            ctx.lineTo(ox2, oy2);
        }
        ctx.stroke();

        // Inner edge
        ctx.beginPath();
        ctx.strokeStyle = '#ff00ff';
        for (let i = 0; i < wp.length; i++) {
            const next = (i + 1) % wp.length;
            const n = getSegmentNormal(wp[i].x, wp[i].y, wp[next].x, wp[next].y);
            const ix1 = wp[i].x - n.x * halfWidth;
            const iy1 = wp[i].y - n.y * halfWidth;
            const ix2 = wp[next].x - n.x * halfWidth;
            const iy2 = wp[next].y - n.y * halfWidth;
            if (i === 0) ctx.moveTo(ix1, iy1);
            ctx.lineTo(ix2, iy2);
        }
        ctx.stroke();

        // Center line
        ctx.beginPath();
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.2)';
        ctx.setLineDash([10, 10]);
        ctx.lineWidth = 1;
        for (let i = 0; i < wp.length; i++) {
            const next = (i + 1) % wp.length;
            if (i === 0) ctx.moveTo(wp[i].x, wp[i].y);
            ctx.lineTo(wp[next].x, wp[next].y);
        }
        ctx.stroke();
        ctx.setLineDash([]);

        // Start line
        ctx.beginPath();
        ctx.strokeStyle = '#ffff00';
        ctx.lineWidth = 3;
        const start = wp[0];
        const next = wp[1];
        const n = getSegmentNormal(start.x, start.y, next.x, next.y);
        ctx.moveTo(start.x - n.x * halfWidth, start.y - n.y * halfWidth);
        ctx.lineTo(start.x + n.x * halfWidth, start.y + n.y * halfWidth);
        ctx.stroke();
    }
}