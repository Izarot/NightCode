export class GameLoop {
  constructor(twinManager, level, input, renderer, audio) {
    this.twinManager = twinManager;
    this.level = level;
    this.input = input;
    this.renderer = renderer;
    this.audio = audio;
    this.fixedDt = 1 / 60;
    this.accumulator = 0;
    this.lastTime = 0;
    this.running = false;
    this.timer = 0;
    this.bestTime = parseFloat(localStorage.getItem('twinDashBest')) || 0;
    document.getElementById('highscore').textContent = this.bestTime.toFixed(2);
  }

  start() {
    this.running = true;
    this.lastTime = performance.now();
    requestAnimationFrame(this.tick.bind(this));
  }

  tick(time) {
    if (!this.running) return;
    const dt = (time - this.lastTime) / 1000;
    this.lastTime = time;
    this.accumulator += dt;

    while (this.accumulator >= this.fixedDt) {
      this.fixedUpdate(this.fixedDt);
      this.accumulator -= this.fixedDt;
    }

    const alpha = this.accumulator / this.fixedDt;
    this.renderer.render(alpha);
    this.updateTimer();
    requestAnimationFrame(this.tick.bind(this));
  }

  fixedUpdate(dt) {
    this.input.update();
    this.twinManager.update(dt, this.input, this.level);
    this.level.update(dt);
    this.checkWin();
  }

  updateTimer() {
    if (!this.twinManager.won) {
      this.timer += 1/60;
      document.getElementById('timer').textContent = this.timer.toFixed(2);
    }
  }

  checkWin() {
    if (this.twinManager.won) return;
    for (const twin of this.twinManager.twins) {
      if (this.level.checkExit(twin)) {
        this.twinManager.won = true;
        this.audio.playWin();
        if (this.timer < this.bestTime || this.bestTime === 0) {
          this.bestTime = this.timer;
          localStorage.setItem('twinDashBest', this.bestTime.toString());
          document.getElementById('highscore').textContent = this.bestTime.toFixed(2);
        }
        break;
      }
    }
  }
}