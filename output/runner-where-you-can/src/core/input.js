export class Input {
  constructor() {
    this.left = false;
    this.right = false;
    this.jump = false;
    this.jumpPressed = false;
    window.addEventListener('keydown', e => this.onKey(e, true));
    window.addEventListener('keyup', e => this.onKey(e, false));
    window.addEventListener('touchstart', e => this.onTouch(e, true));
    window.addEventListener('touchend', e => this.onTouch(e, false));
  }
  onKey(e, down) {
    if (e.code === 'ArrowLeft' || e.code === 'KeyA') this.left = down;
    if (e.code === 'ArrowRight' || e.code === 'KeyD') this.right = down;
    if (e.code === 'Space' || e.code === 'ArrowUp') { this.jump = down; if (down) this.jumpPressed = true; }
  }
  onTouch(e, down) {
    const rect = canvas.getBoundingClientRect();
    for (const touch of e.changedTouches) {
      const x = touch.clientX - rect.left;
      if (x < rect.width / 2) this.left = down;
      else this.right = down;
      if (down) this.jumpPressed = true;
    }
  }
  consumeJump() { const j = this.jumpPressed; this.jumpPressed = false; return j; }
}
const canvas = document.getElementById('game');