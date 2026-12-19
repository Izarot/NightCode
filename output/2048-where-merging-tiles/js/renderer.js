export class Renderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.dpr = window.devicePixelRatio || 1;
    this.colors = {
      bg: '#1a1a2e',
      gridBg: '#16213e',
      tile: {
        2: '#e0f7fa', 4: '#b2ebf2', 8: '#80deea', 16: '#4dd0e1',
        32: '#26c6da', 64: '#00bcd4', 128: '#00acc1', 256: '#0097a7',
        512: '#00838f', 1024: '#006064', 2048: '#ffea00', 4096: '#ffd600',
        8192: '#ffc107', 16384: '#ffb300', 32768: '#ffa000', 65536: '#ff8f00'
      },
      tileText: { light: '#1a1a2e', dark: '#ffffff' },
      score: '#ffea00',
      timer: '#00e5ff',
      overlay: 'rgba(26,26,46,0.85)',
      win: '#00e676',
      lose: '#ff1744'
      };
    this.resize();
  }

  resize() {
    const rect = this.canvas.getBoundingClientRect();
    this.canvas.width = rect.width * this.dpr;
    this.canvas.height = rect.height * this.dpr;
    this.ctx.scale(this.dpr, this.dpr);
    this.width = rect.width;
    this.height = rect.height;
  }

  getCanvasSize() {
    return { width: this.width, height: this.height };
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

  drawTile(x, y, size, value, progress = 1, type = 'static') {
    const radius = size * 0.1;
    const color = this.colors.tile[value] || '#ffea00';
    const textColor = value > 256 ? this.colors.tileText.dark : this.colors.tileText.light;
    
    this.ctx.save();
    this.ctx.translate(x + size/2, y + size/2);
    
    if (type === 'spawn') {
      this.ctx.scale(progress, progress);
    } else if (type === 'merge') {
      this.ctx.scale(1 + 0.2 * Math.sin(progress * Math.PI), 1 + 0.2 * Math.sin(progress * Math.PI));
    }
    
    this.ctx.translate(-size/2, -size/2);
    
    this.ctx.fillStyle = color;
    this.roundRect(0, 0, size, size, radius);
    this.ctx.fill();
    
    this.ctx.fillStyle = textColor;
    this.ctx.font = `bold ${size * 0.4}px 'Segoe UI', sans-serif`;
    this.ctx.textAlign = 'center';
    this.ctx.textBaseline = 'middle';
    this.ctx.fillText(value.toString(), size/2, size/2);
    
    this.ctx.restore();
  }

  render(state) {
    const { grid, score, highScore, timer, won, tiles } = state;
    const gs = 4;
    const size = Math.min(this.width, this.height);
    const gap = size * 0.025;
    const tileSize = (size - gap * (gs + 1)) / gs;
    const startX = (this.width - size) / 2;
    const startY = (this.height - size) / 2;

    this.ctx.fillStyle = this.colors.bg;
    this.ctx.fillRect(0, 0, this.width, this.height);

    // grid background
    this.ctx.fillStyle = this.colors.gridBg;
    this.roundRect(startX, startY, size, size, gap);
    this.ctx.fill();

    // draw static tiles
    for (let r = 0; r < gs; r++) {
      for (let c = 0; c < gs; c++) {
        const x = startX + gap + c * (tileSize + gap);
        const y = startY + gap + r * (tileSize + gap);
        const val = grid[r][c];
        if (val !== 0) {
          this.drawTile(x, y, tileSize, val);
        }
      }
    }

    // draw animated tiles
    for (const tile of tiles) {
      const x = startX + gap + tile.c * (tileSize + gap);
      const y = startY + gap + tile.r * (tileSize + gap);
      this.drawTile(x, y, tileSize, tile.value, tile.progress, tile.type);
    }

    // UI
    this.ctx.fillStyle = this.colors.score;
    this.ctx.font = `bold ${size * 0.05}px 'Segoe UI', sans-serif`;
    this.ctx.textAlign = 'left';
    this.ctx.fillText(`Score: ${score}`, startX, startY - gap * 1.5);
    
    this.ctx.fillStyle = this.colors.timer;
    this.ctx.textAlign = 'right';
    const mins = Math.floor(timer / 60);
    const secs = Math.floor(timer % 60);
    this.ctx.fillText(`Time: ${mins}:${secs.toString().padStart(2,'0')}`, startX + size, startY - gap * 1.5);

    this.ctx.fillStyle = this.colors.score;
    this.ctx.textAlign = 'center';
    this.ctx.font = `${size * 0.035}px 'Segoe UI', sans-serif`;
    this.ctx.fillText(`Best: ${highScore}`, this.width / 2, startY - gap * 3);

    if (won) {
      this.ctx.fillStyle = this.colors.overlay;
      this.ctx.fillRect(0, 0, this.width, this.height);
      this.ctx.fillStyle = this.colors.win;
      this.ctx.font = `bold ${size * 0.1}px 'Segoe UI', sans-serif`;
      this.ctx.textAlign = 'center';
      this.ctx.fillText('🎉 2048! 🎉', this.width/2, this.height/2 - 20);
      this.ctx.font = `${size * 0.04}px 'Segoe UI', sans-serif`;
      this.ctx.fillText('Press R or swipe to continue', this.width/2, this.height/2 + 30);
    } else if (!state.running) {
      this.ctx.fillStyle = this.colors.overlay;
      this.ctx.fillRect(0, 0, this.width, this.height);
      this.ctx.fillStyle = this.colors.lose;
      this.ctx.font = `bold ${size * 0.1}px 'Segoe UI', sans-serif`;
      this.ctx.textAlign = 'center';
      this.ctx.fillText('Game Over', this.width/2, this.height/2 - 20);
      this.ctx.font = `${size * 0.04}px 'Segoe UI', sans-serif`;
      this.ctx.fillText('Press R to restart', this.width/2, this.height/2 + 30);
    }
  }
}