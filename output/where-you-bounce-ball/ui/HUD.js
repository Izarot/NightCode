export class HUD {
  constructor() {
    this.scoreEl = document.getElementById('hud') || this.createElement('hud');
    this.timerEl = document.getElementById('timer') || this.createElement('timer');
    this.highScoreEl = document.getElementById('highScore') || this.createElement('highScore');
    this.livesEl = document.getElementById('lives') || this.createElement('lives');
  }

  createElement(id) {
    const el = document.createElement('div');
    el.id = id;
    document.body.appendChild(el);
    return el;
  }

  init(game) {
    this.game = game;
  }

  update(game) {
    this.scoreEl.textContent = `Score: ${game.score}`;
    const mins = Math.floor(game.gameTime / 60);
    const secs = Math.floor(game.gameTime % 60).toString().padStart(2, '0');
    this.timerEl.textContent = `${mins}:${secs}`;
    this.highScoreEl.textContent = `Best: ${game.highScore}`;
    this.livesEl.textContent = '♥'.repeat(game.lives);
  }

  render(game) {
    if (game.gameOver) {
      this.scoreEl.textContent = `Game Over! Score: ${game.score} | Best: ${game.highScore} | Click to restart`;
      this.scoreEl.style.fontSize = '32px';
      this.scoreEl.style.top = '50%';
      this.scoreEl.style.left = '50%';
      this.scoreEl.style.transform = 'translate(-50%, -50%)';
      this.scoreEl.style.textAlign = 'center';
      window.addEventListener('click', () => location.reload(), { once: true });
    } else if (game.win) {
      this.scoreEl.textContent = `You Win! Score: ${game.score}`;
    }
  }
}