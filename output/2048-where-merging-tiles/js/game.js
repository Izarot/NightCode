export class Game {
  constructor(renderer, audio) {
    this.renderer = renderer;
    this.audio = audio;
    this.gridSize = 4;
    this.tileSize = 0;
    this.gap = 0;
    this.grid = [];
    this.score = 0;
    this.highScore = parseInt(localStorage.getItem('harmony2048_high') || '0', 10);
    this.timer = 0;
    this.running = true;
    this.won = false;
    this.tiles = []; // for animations
    this.state = { grid: [], score: 0, highScore: this.highScore, timer: 0, won: false, tiles: [] };
    this.init();
  }

  init() {
    this.grid = Array(this.gridSize).fill(null).map(() => Array(this.gridSize).fill(0));
    this.score = 0;
    this.timer = 0;
    this.running = true;
    this.won = false;
    this.tiles = [];
    this.spawnTile();
    this.spawnTile();
    this.syncState();
  }

  resize() {
    const { width, height } = this.renderer.getCanvasSize();
    const size = Math.min(width, height);
    this.gap = size * 0.025;
    this.tileSize = (size - this.gap * (this.gridSize + 1)) / this.gridSize;
  }

  syncState() {
    this.state.grid = this.grid.map(row => [...row]);
    this.state.score = this.score;
    this.state.highScore = this.highScore;
    this.state.timer = this.timer;
    this.state.won = this.won;
    this.state.tiles = this.tiles.map(t => ({ ...t }));
  }

  update(dt) {
    if (!this.running) return;
    this.timer += dt;
    // update tile animations
    this.tiles = this.tiles.filter(t => {
      t.progress += dt / 0.15;
      return t.progress < 1;
    });
    this.syncState();
  }

  spawnTile() {
    const empty = [];
    for (let r = 0; r < this.gridSize; r++) {
      for (let c = 0; c < this.gridSize; c++) {
        if (this.grid[r][c] === 0) empty.push({ r, c });
      }
    }
    if (empty.length === 0) return false;
    const { r, c } = empty[Math.floor(Math.random() * empty.length)];
    const value = Math.random() < 0.9 ? 2 : 4;
    this.grid[r][c] = value;
    this.tiles.push({ r, c, value, progress: 0, type: 'spawn' });
    return true;
  }

  move(dir) {
    if (!this.running) return;
    let moved = false;
    const { dr, dc } = dir;
    const positions = [];
    for (let r = 0; r < this.gridSize; r++) {
      for (let c = 0; c < this.gridSize; c++) {
        positions.push({ r, c });
      }
    }
    // sort based on direction
    positions.sort((a, b) => {
      if (dr !== 0) return dr > 0 ? b.r - a.r : a.r - b.r;
      return dc > 0 ? b.c - a.c : a.c - b.c;
    });

    const merged = Array(this.gridSize).fill(null).map(() => Array(this.gridSize).fill(false));

    for (const { r, c } of positions) {
      const val = this.grid[r][c];
      if (val === 0) continue;
      let nr = r, nc = c;
      while (true) {
        const tr = nr + dr, tc = nc + dc;
        if (tr < 0 || tr >= this.gridSize || tc < 0 || tc >= this.gridSize) break;
        if (this.grid[tr][tc] === 0) {
          nr = tr; nc = tc;
        } else if (this.grid[tr][tc] === val && !merged[tr][tc]) {
          nr = tr; nc = tc;
          break;
        } else break;
      }
      if (nr !== r || nc !== c) {
        moved = true;
        if (this.grid[nr][nc] === val && !merged[nr][nc]) {
          // merge
          this.grid[nr][nc] = val * 2;
          this.grid[r][c] = 0;
          merged[nr][nc] = true;
          this.score += val * 2;
          if (this.score > this.highScore) {
            this.highScore = this.score;
            localStorage.setItem('harmony2048_high', this.highScore.toString());
          }
          this.tiles.push({ r: nr, c: nc, value: val * 2, progress: 0, type: 'merge', from: [{ r, c, value }] });
          this.audio.playNote(val * 2);
          if (val * 2 >= 2048 && !this.won) {
            this.won = true;
          }
        } else {
          // slide
          this.grid[nr][nc] = val;
          this.grid[r][c] = 0;
          this.tiles.push({ r: nr, c: nc, value: val, progress: 0, type: 'slide', from: [{ r, c, value }] });
        }
      }
    }
    if (moved) {
      this.spawnTile();
      if (!this.canMove()) this.running = false;
    }
    this.syncState();
  }

  canMove() {
    for (let r = 0; r < this.gridSize; r++) {
      for (let c = 0; c < this.gridSize; c++) {
        if (this.grid[r][c] === 0) return true;
        const val = this.grid[r][c];
        if (r > 0 && this.grid[r-1][c] === val) return true;
        if (r < this.gridSize-1 && this.grid[r+1][c] === val) return true;
        if (c > 0 && this.grid[r][c-1] === val) return true;
        if (c < this.gridSize-1 && this.grid[r][c+1] === val) return true;
      }
    }
    return false;
  }

  restart() {
    this.init();
  }
}