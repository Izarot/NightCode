export class UI {
  constructor(ctx, width, height) {
    this.ctx = ctx;
    this.width = width;
    this.height = height;
  }

  drawHUD(score, highScore, lives, level, speedMultiplier, gameTime) {
    const mins = Math.floor(gameTime / 60000);
    const secs = Math.floor((gameTime % 60000) / 1000);
    const ms = Math.floor((gameTime % 1000) / 10);
    document.getElementById('timer').textContent = `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}.${ms.toString().padStart(2, '0')}`;
    document.getElementById('score').textContent = `SCORE: ${score}`;
    document.getElementById('high-score').textContent = `BEST: ${highScore}`;
    document.getElementById('level').textContent = `LEVEL ${level}`;
    document.getElementById('lives').textContent = '❤️'.repeat(lives);
    document.getElementById('multiplier').textContent = `SPEED: ${speedMultiplier.toFixed(1)}x`;
  }

  drawLevelTransition(level) {
    this.ctx.save();
    this.ctx.fillStyle = 'rgba(0, 0, 0, 0.8)';
    this.ctx.fillRect(0, 0, this.width, this.height);
    this.ctx.font = 'bold 48px Courier New';
    this.ctx.fillStyle = '#00ffc8';
    this.ctx.textAlign = 'center';
    this.ctx.fillText(`LEVEL ${level}`, this.width / 2, this.height / 2);
    this.ctx.restore();
  }
}
