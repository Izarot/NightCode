export class Twin {
  constructor(x, y, id) {
    this.id = id;
    this.x = x; this.y = y;
    this.w = 24; this.h = 32;
    this.vx = 0; this.vy = 0;
    this.grounded = false;
    this.coyote = 0;
    this.facing = 1;
    this.dashMeter = 100;
    this.dashing = false;
    this.dashTime = 0;
    this.dashDir = 1;
    this.invincible = 0;
    this.splitting = false;
    this.splitTime = 0;
    this.color = `hsl(${id * 60}, 80%, 50%)`;
    this.selected = false;
  }

  update(dt, input, level) {
    if (this.splitting) {
      this.splitTime -= dt;
      if (this.splitTime <= 0) this.splitting = false;
      return;
    }

    if (this.invincible > 0) this.invincible -= dt;

    // Dash meter regen
    this.dashMeter = Math.min(100, this.dashMeter + 100 * dt);

    // Horizontal input
    const h = input.getHorizontal();
    if (h !== 0) this.facing = h;

    // Ground check
    const platform = level.getPlatformBelow(this);
    if (platform) {
      this.grounded = true;
      this.coyote = 0.1;
      this.y = platform.y - this.h;
      this.vy = 0;
    } else {
      this.grounded = false;
      this.coyote = Math.max(0, this.coyote - dt);
    }

    // Jump
    if (input.consumeJump() && (this.grounded || this.coyote > 0)) {
      this.vy = -420;
      this.grounded = false;
      this.coyote = 0;
    }

    // Dash
    if (input.consumeDash() && this.dashMeter >= 50 && !this.dashing) {
      this.dashing = true;
      this.dashTime = 0.5;
      this.dashDir = this.lastHorizontal || this.facing;
      this.dashMeter -= 50;
      this.invincible = 0.1;
      this.vx = this.dashDir * 600;
      this.vy = 0;
    }

    if (this.dashing) {
      this.dashTime -= dt;
      this.vx = this.dashDir * 600;
      if (this.dashTime <= 0) {
        this.dashing = false;
        this.startSplit();
      }
    } else {
      // Normal movement
      const accel = 1200;
      const maxSpeed = 300;
      const friction = 1800;
      if (h !== 0) {
        this.vx += h * accel * dt;
        this.vx = Math.max(-maxSpeed, Math.min(maxSpeed, this.vx));
      } else {
        if (this.vx > 0) { this.vx = Math.max(0, this.vx - friction * dt); }
        else if (this.vx < 0) { this.vx = Math.min(0, this.vx + friction * dt); }
      }
    }

    // Gravity
    this.vy += 2400 * dt;
    this.vy = Math.min(this.vy, 1000);

    // Move X
    this.x += this.vx * dt;
    this.resolveX(level);
    // Move Y
    this.y += this.vy * dt;
    this.resolveY(level);
  }

  resolveX(level) {
    for (const p of level.platforms) {
      if (this.x < p.x + p.w && this.x + this.w > p.x &&
          this.y < p.y + p.h && this.y + this.h > p.y) {
        if (this.vx > 0) this.x = p.x - this.w;
        else if (this.vx < 0) this.x = p.x + p.w;
        this.vx = 0;
      }
    }
  }

  resolveY(level) {
    for (const p of level.platforms) {
      if (this.x < p.x + p.w && this.x + this.w > p.x &&
          this.y < p.y + p.h && this.y + this.h > p.y) {
        if (this.vy > 0) { this.y = p.y - this.h; this.vy = 0; this.grounded = true; }
        else if (this.vy < 0) { this.y = p.y + p.h; this.vy = 0; }
      }
    }
  }

  startSplit() {
    this.splitting = true;
    this.splitTime = 0.2;
    this.invincible = 0.2;
  }

  getSplitPositions() {
    return [
      { x: this.x - 24, y: this.y },
      { x: this.x + 24, y: this.y }
    ];
  }

  interpolateState(alpha) {
    return {
      x: this.x + this.vx * alpha * (1/60),
      y: this.y + this.vy * alpha * (1/60),
      w: this.w, h: this.h,
      color: this.color,
      selected: this.selected,
      dashing: this.dashing,
      splitting: this.splitting,
      invincible: this.invincible > 0,
      dashMeter: this.dashMeter
    };
  }
}