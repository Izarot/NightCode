export class Vec2 {
    constructor(x = 0, y = 0) { this.x = x; this.y = y; }
    static fromAngle(angle) { return new Vec2(Math.cos(angle), Math.sin(angle)); }
    clone() { return new Vec2(this.x, this.y); }
    set(x, y) { this.x = x; this.y = y; return this; }
    add(v) { this.x += v.x; this.y += v.y; return this; }
    sub(v) { this.x -= v.x; this.y -= v.y; return this; }
    scale(s) { this.x *= s; this.y *= s; return this; }
    length() { return Math.hypot(this.x, this.y); }
    lengthSq() { return this.x * this.x + this.y * this.y; }
    normalize() { const l = this.length(); if (l > 0) { this.x /= l; this.y /= l; } return this; }
    limit(max) { const l = this.length(); if (l > max) { this.scale(max / l); } return this; }
    dot(v) { return this.x * v.x + this.y * v.y; }
    angle() { return Math.atan2(this.y, this.x); }
    distance(v) { return Math.hypot(this.x - v.x, this.y - v.y); }
    lerp(v, t) { this.x += (v.x - this.x) * t; this.y += (v.y - this.y) * t; return this; }
}