export class Renderer {
  constructor(ctx) {
    this.ctx = ctx;
  }

  clear(w, h) {
    this.ctx.clearRect(0, 0, w, h);
  }

  drawBackground(w, h) {
    const grad = this.ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, '#0a1628');
    grad.addColorStop(0.5, '#0d1f3a');
    grad.addColorStop(1, '#0a1628');
    this.ctx.fillStyle = grad;
    this.ctx.fillRect(0, 0, w, h);
  }

  drawBlock(block) {
    this.ctx.save();
    this.ctx.fillStyle = block.color;
    this.ctx.strokeStyle = '#fff';
    this.ctx.lineWidth = 2;
    this.roundRect(block.x, block.y, block.w, block.h, 5);
    this.ctx.fill();
    this.ctx.stroke();
    this.ctx.restore();
  }

  drawBall(ball) {
    this.ctx.save();
    this.ctx.strokeStyle = ball.color;
    this.ctx.lineWidth = 3;
    this.ctx.shadowColor = 'rgba(255,255,255,0.6)';
    this.ctx.shadowBlur = 15;
    this.ctx.beginPath();
    this.ctx.arc(ball.x, ball.y, ball.radius, 0, Math.PI * 2);
    this.ctx.stroke();
    this.ctx.restore();
  }

  drawParticle(particle) {
    this.ctx.save();
    this.ctx.globalAlpha = particle.life;
    this.ctx.fillStyle = '#fff';
    this.ctx.beginPath();
    this.ctx.arc(particle.x, particle.y, particle.radius, 0, Math.PI * 2);
    this.ctx.fill();
    this.ctx.restore();
  }

  roundRect(x, y, w, h, r) {
    this.ctx.beginPath();
    this.ctx.moveTo(x + r, y);
    this.ctx.lineTo(x + w - r, y);
    this.ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    this.ctx.lineTo(x + w, y + h - r);
    this.ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    this.ctx.lineTo(x + r, y + h);
    this.ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    this.ctx.lineTo(x, y + r);
    this.ctx.quadraticCurveTo(x, y, x + r, y);
    this.ctx.closePath();
  }
}