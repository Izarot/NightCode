class Game {
  constructor() {
    this.canvas = document.getElementById('game');
    this.ctx = this.canvas.getContext('2d');
    this.resize();
    this.level = this.createLevel();
    this.player = { x: 1, y: 1 };
    this.boxes = this.level.boxes;
    this.goals = this.level.goals;
    this.moves = 0;
    this.time = 0;
    this.isRunning = true;
    this.lastTime = 0;
    this.soundContext = null;
    this.setupInput();
    this.setupSounds();
    requestAnimationFrame(this.loop.bind(this));
  }

  createLevel() {
    return {
      grid: [
        ['W', 'W', 'W', 'W', 'W'],
        ['W', 'F', 'F', 'F', 'W'],
        ['W', 'F', 'B', 'F', 'W'],
        ['W', 'F', 'F', 'G', 'W'],
        ['W', 'W', 'W', 'W', 'W']
      ],
      boxes: [{ x: 2, y: 2 }],
      goals: [{ x: 3, y: 3 }]
    };
  }

  resize() {
    this.canvas.width = window.innerWidth;
    this.canvas.height = window.innerHeight;
  }

  setupInput() {
    document.addEventListener('keydown', (e) => {
      const key = e.key.toLowerCase();
      if (['arrowup', 'w'].includes(key)) this.movePlayer(0, -1);
      if (['arrowdown', 's'].includes(key)) this.movePlayer(0, 1);
      if (['arrowleft', 'a'].includes(key)) this.movePlayer(-1, 0);
      if (['arrowright', 'd'].includes(key)) this.movePlayer(1, 0);
      if (key === 'r') this.resetLevel();
    });
  }

  setupSounds() {
    this.soundContext = new (window.AudioContext || window.webkitAudioContext)();
  }

  playSound(type) {
    if (!this.soundContext) return;
    const oscillator = this.soundContext.createOscillator();
    const gainNode = this.soundContext.createGain();
    
    oscillator.connect(gainNode);
    gainNode.connect(this.soundContext.destination);
    
    if (type === 'move') {
      oscillator.frequency.value = 440;
      oscillator.frequency.exponentialRampToValueAtTime(660, this.soundContext.currentTime + 0.1);
    } else if (type === 'push') {
      oscillator.frequency.value = 220;
    } else if (type === 'complete') {
      oscillator.frequency.setValueAtTime(523, this.soundContext.currentTime);
      oscillator.frequency.setValueAtTime(659, this.soundContext.currentTime + 0.2);
      oscillator.frequency.setValueAtTime(784, this.soundContext.currentTime + 0.4);
    }
    
    gainNode.gain.setValueAtTime(0.3, this.soundContext.currentTime);
    gainNode.gain.exponentialRampToValueAtTime(0.01, this.soundContext.currentTime + 0.3);
    
    oscillator.start();
    oscillator.stop(this.soundContext.currentTime + 0.3);
  }

  movePlayer(dx, dy) {
    const newX = this.player.x + dx;
    const newY = this.player.y + dy;
    const cell = this.level.grid[newY]?.[newX];
    
    if (!cell || cell === 'W') return;
    
    if (cell === 'B') {
      const boxNewX = newX + dx;
      const boxNewY = newY + dy;
      const boxCell = this.level.grid[boxNewY]?.[boxNewX];
      if (!boxCell || boxCell === 'W') return;
      this.boxes = this.boxes.map(box => 
        box.x === newX && box.y === newY ? { x: boxNewX, y: boxNewY } : box
      );
      this.playSound('push');
    }
    
    this.player = { x: newX, y: newY };
    this.moves++;
    this.playSound('move');
  }

  checkWin() {
    return this.boxes.every(box => 
      this.goals.some(goal => goal.x === box.x && goal.y === box.y)
    );
  }

  resetLevel() {
    this.level = this.createLevel();
    this.boxes = this.level.boxes;
    this.player = { x: 1, y: 1 };
    this.moves = 0;
    this.time = 0;
  }

  loop(timestamp) {
    if (!this.isRunning) return;
    
    if (timestamp - this.lastTime > 1000 / 60) {
      this.time += 1/60;
      this.lastTime = timestamp;
    }
    
    this.draw();
    requestAnimationFrame(this.loop.bind(this));
  }

  draw() {
    this.ctx.fillStyle = '#0d0221';
    this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
    
    const cellSize = Math.min(this.canvas.width / 5, this.canvas.height / 5);
    this.ctx.strokeStyle = '#0ff';
    this.ctx.lineWidth = 2;
    
    for (let y = 0; y < 5; y++) {
      for (let x = 0; x < 5; x++) {
        const cell = this.level.grid[y][x];
        this.ctx.strokeRect(x * cellSize, y * cellSize, cellSize, cellSize);
        
        if (cell === 'W') {
          this.ctx.fillStyle = '#ff4444';
        } else if (cell === 'F') {
          this.ctx.fillStyle = '#4444ff';
        } else if (cell === 'B') {
          this.ctx.fillStyle = '#ff0';
        } else if (cell === 'G') {
          this.ctx.fillStyle = '#0f0';
        }
        
        this.ctx.fillRect(x * cellSize + 2, y * cellSize + 2, cellSize - 4, cellSize - 4);
      }
    }
    
    this.ctx.fillStyle = '#fff';
    this.ctx.font = '20px monospace';
    this.ctx.fillText(`MOVES: ${this.moves}`, 10, 30);
    this.ctx.fillText(`TIME: ${this.time.toFixed(2)}s`, 10, 60);
    
    if (this.checkWin()) {
      this.playSound('complete');
      alert('Level Complete!');
    }
  }
}

document.addEventListener('resize', () => {
  game.resize();
});

const game = new Game();
