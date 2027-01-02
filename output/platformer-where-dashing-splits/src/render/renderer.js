export class Renderer {
  constructor(canvas, ctx, twinManager, level) {
    this.canvas = canvas;
    this.ctx = ctx;
    this.twinManager = twinManager;
    this.level = level;
    this.camera = { x: 0, y: 0 };
  }

  render(alpha) {
    const data = this.twinManager.getRenderData(alpha);
    const ctx = this.ctx;
    const w = this.canvas.width;
    const h = this.canvas.height;

    // Clear
    ctx.fillStyle = '#0f0f1a';
    ctx.fillRect(0, 0, w, h);

    // Camera follow selected twin
    const selected = this.twinManager.getSelectedTwin();
    if (selected) {
      const targetX = selected.x - w / 2;
      const targetY = selected.y - h / 2;
      this.camera.x += (targetX - this.camera.x) * 0.1;
      this.camera.y += (targetY - this.camera.y) * 0.1;
    }

    ctx.save();
    ctx.translate(-this.camera.x, -this.camera.y);

    // Draw level
    ctx.fillStyle = '#2a2a4a';
    for (const p of this.level.platforms) {
      ctx.fillRect(p.x, p.y, p.w, p.h);
    }
    // Exit
    const grad = ctx.createLinearGradient(this.level.exit.x, this.level.exit.y, this.level.exit.x, this.level.exit.y + this.level.exit.h);
    grad.addColorStop(0, '#00ff88');
    grad.addColorStop(1, '#00cc66');
    ctx.fillStyle = grad;
    ctx.fillRect(this.level.exit.x, this.level.exit.y, this.level.exit.w, this.level.exit.h);
    ctx.fillStyle = '#fff';
    ctx.font = '20px monospace';
    ctx.fillText('EXIT', this.level.exit.x - 10, this.level.exit.y + 30);

    // Draw particles
    for (const p of data.particles) {
      ctx.globalAlpha = p.alpha;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // Draw twins
    for (const t of data.twins) {
      // Body
      ctx.fillStyle = t.color;
      ctx.fillRect(t.x, t.y, t.w, t.h);
      // Eyes
      ctx.fillStyle = '#fff';
      const eyeOffset = t.facing > 0 ? 16 : 4;
      ctx.fillRect(t.x + eyeOffset, t.y + 8, 4, 4);
      // Dash meter bar
      ctx.fillStyle = 'rgba(0,0,0,0.5)';
      ctx.fillRect(t.x, t.y - 8, t.w, 4);
      ctx.fillStyle = t.dashing ? '#ff0' : '#0ff';
      ctx.fillRect(t.x, t.y - 8, t.w * (t.dashMeter / 100), 4);
      // Selection glow
      if (t.selected) {
        ctx.strokeStyle = '#ff0';
        ctx.lineWidth = 3;
        ctx.shadowColor = '#ff0';
        ctx.shadowBlur = 10;
        ctx.strokeRect(t.x - 2, t.y - 2, t.w + 4, t.h + 4);
        ctx.shadowBlur = 0;
      }
      // Invincibility flash
      if (t.invincible) {
        ctx.globalAlpha = 0.5;
        ctx.fillStyle = '#fff';
        ctx.fillRect(t.x, t.y, t.w, t.h);
        ctx.globalAlpha = 1;
      }
    }

    ctx.restore();

    // UI overlay
    if (this.twinManager.won) {
      ctx.fillStyle = 'rgba(0,0,0,0.7)';
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#0f0';
      ctx.font = '48px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('LEVEL COMPLETE!', w/2, h/2);
      ctx.font = '24px monospace';
      ctx.fillText(`Time: ${document.getElementById('timer').textContent}s`, w/2, h/2 + 40);
    }
  }
}