export class Input {
  constructor() {
    this.onMove = null;
    this.onRestart = null;
    this.touchStart = null;
    this.bind();
  }

  bind() {
    window.addEventListener('keydown', e => this.onKeyDown(e));
    window.addEventListener('touchstart', e => this.onTouchStart(e), { passive: true });
    window.addEventListener('touchend', e => this.onTouchEnd(e), { passive: true });
  }

  onKeyDown(e) {
    const map = {
      'ArrowUp': { dr: -1, dc: 0 },
      'ArrowDown': { dr: 1, dc: 0 },
      'ArrowLeft': { dr: 0, dc: -1 },
      'ArrowRight': { dr: 0, dc: 1 },
      'w': { dr: -1, dc: 0 },
      's': { dr: 1, dc: 0 },
      'a': { dr: 0, dc: -1 },
      'd': { dr: 0, dc: 1 },
      'W': { dr: -1, dc: 0 },
      'S': { dr: 1, dc: 0 },
      'A': { dr: 0, dc: -1 },
      'D': { dr: 0, dc: 1 },
      'r': () => this.onRestart && this.onRestart(),
      'R': () => this.onRestart && this.onRestart()
    };
    const action = map[e.key];
    if (action) {
      e.preventDefault();
      if (typeof action === 'function') action();
      else if (this.onMove) this.onMove(action);
    }
  }

  onTouchStart(e) {
    const touch = e.changedTouches[0];
    this.touchStart = { x: touch.clientX, y: touch.clientY };
  }

  onTouchEnd(e) {
    if (!this.touchStart) return;
    const touch = e.changedTouches[0];
    const dx = touch.clientX - this.touchStart.x;
    const dy = touch.clientY - this.touchStart.y;
    const threshold = 30;
    if (Math.abs(dx) > Math.abs(dy)) {
      if (Math.abs(dx) > threshold) {
        this.onMove && this.onMove({ dr: 0, dc: dx > 0 ? 1 : -1 });
      }
    } else {
      if (Math.abs(dy) > threshold) {
        this.onMove && this.onMove({ dr: dy > 0 ? 1 : -1, dc: 0 });
      }
    }
    this.touchStart = null;
  }
}