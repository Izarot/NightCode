export class HUD {
  constructor(renderer, audio) {
    this.renderer = renderer; this.audio = audio;
    this.newHighScoreTimer = 0; this.levelTimer = 0;
  }
  setHighScore(score) { this.highScore = score; }
  resetLevel() { this.levelTimer = 2; }
  showNewHighScore() { this.newHighScoreTimer = 3; }
  draw(state, score, lives, gameTime, paddle, comet) {
    const ctx = this.renderer.ctx;
    const W = this.renderer.logicalWidth;
    const H = this.renderer.logicalHeight;
    
    ctx.save();
    ctx.font = '24px Orbitron';
    ctx.fillStyle = '#fff';
    ctx.textAlign = 'left';
    ctx.fillText(`SCORE: ${score}`, 30, 40);
    ctx.fillText(`HIGH: ${this.highScore}`, 30, 70);
    
    ctx.textAlign = 'right';
    for (let i = 0; i < lives; i++) {
      ctx.beginPath();
      ctx.arc(W - 40 - i * 35, 40, 12, 0, Math.PI * 2);
      ctx.fillStyle = '#ff6b6b'; ctx.fill();
      ctx.fillStyle = '#fff'; ctx.font = '14px Orbitron';
      ctx.fillText('♥', W - 40 - i * 35, 45);
    }
    ctx.fillText(`TIME: ${gameTime.toFixed(1)}s`, W - 30, 80);
    
    if (this.levelTimer > 0) {
      this.levelTimer -= 1/60;
      ctx.globalAlpha = Math.min(1, this.levelTimer * 2);
      ctx.font = '72px Orbitron';
      ctx.fillStyle = '#00ff88';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(`LEVEL ${Math.floor(this.levelTimer)+1}`, W/2, H/2);
      ctx.globalAlpha = 1;
    }
    
    if (this.newHighScoreTimer > 0) {
      this.newHighScoreTimer -= 1/60;
      ctx.globalAlpha = 0.5 + 0.5 * Math.sin(this.newHighScoreTimer * 20);
      ctx.font = '48px Orbitron';
      ctx.fillStyle = '#ffd700';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('NEW HIGH SCORE!', W/2, H/2 + 100);
      ctx.globalAlpha = 1;
    }
    
    if (state === 1) { this.drawMenu(ctx, W, H); }
    else if (state === 3) { this.drawPaused(ctx, W, H); }
    else if (state === 4) { this.drawGameOver(ctx, W, H, score); }
    else if (state === 5) { this.drawVictory(ctx, W, H, score); }
    
    if (state === 2 && comet && comet.state === 'dormant') {
      ctx.font = '28px Orbitron';
      ctx.fillStyle = '#00ff88';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('PRESS SPACE / TAP TO LAUNCH', W/2, H - 80);
    }
    
    ctx.restore();
  }
  drawMenu(ctx, W, H) {
    ctx.fillStyle = 'rgba(5,8,18,0.9)'; ctx.fillRect(0,0,W,H);
    ctx.font = '96px Orbitron'; ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('COMET BREAKER', W/2, H/2 - 100);
    ctx.font = '32px Orbitron'; ctx.fillStyle = '#00ff88';
    ctx.fillText('PRESS SPACE / TAP TO START', W/2, H/2 + 20);
    ctx.font = '20px Orbitron'; ctx.fillStyle = '#888';
    ctx.fillText('ARROWS / A-D / MOUSE / TOUCH TO MOVE', W/2, H/2 + 80);
    ctx.fillText('ESC TO PAUSE', W/2, H/2 + 110);
  }
  drawPaused(ctx, W, H) {
    ctx.fillStyle = 'rgba(5,8,18,0.8)'; ctx.fillRect(0,0,W,H);
    ctx.font = '72px Orbitron'; ctx.fillStyle = '#ffaa00'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('PAUSED', W/2, H/2 - 40);
    ctx.font = '24px Orbitron'; ctx.fillStyle = '#fff';
    ctx.fillText('PRESS SPACE / ESC TO RESUME', W/2, H/2 + 40);
  }
  drawGameOver(ctx, W, H, score) {
    ctx.fillStyle = 'rgba(5,8,18,0.95)'; ctx.fillRect(0,0,W,H);
    ctx.font = '72px Orbitron'; ctx.fillStyle = '#ff4444'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('GAME OVER', W/2, H/2 - 80);
    ctx.font = '36px Orbitron'; ctx.fillStyle = '#fff';
    ctx.fillText(`FINAL SCORE: ${score}`, W/2, H/2);
    ctx.fillText(`HIGH SCORE: ${this.highScore}`, W/2, H/2 + 50);
    ctx.font = '24px Orbitron'; ctx.fillStyle = '#00ff88';
    ctx.fillText('PRESS SPACE / TAP TO RESTART', W/2, H/2 + 120);
  }
  drawVictory(ctx, W, H, score) {
    ctx.fillStyle = 'rgba(5,8,18,0.95)'; ctx.fillRect(0,0,W,H);
    ctx.font = '72px Orbitron'; ctx.fillStyle = '#00ff88'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('VICTORY!', W/2, H/2 - 80);
    ctx.font = '36px Orbitron'; ctx.fillStyle = '#fff';
    ctx.fillText(`FINAL SCORE: ${score}`, W/2, H/2);
    ctx.fillText(`HIGH SCORE: ${this.highScore}`, W/2, H/2 + 50);
    ctx.font = '24px Orbitron'; ctx.fillStyle = '#ffd700';
    ctx.fillText('PRESS SPACE / TAP TO PLAY AGAIN', W/2, H/2 + 120);
  }
}