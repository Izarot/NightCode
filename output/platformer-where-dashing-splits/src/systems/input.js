export class Input {
  constructor() {
    this.keys = {};
    this.lastHorizontal = 0;
    this.jumpPressed = false;
    this.jumpBuffer = 0;
    this.dashPressed = false;
    this.select1 = false;
    this.select2 = false;
    this.tabPressed = false;
    window.addEventListener('keydown', e => this.onKeyDown(e));
    window.addEventListener('keyup', e => this.onKeyUp(e));
  }

  onKeyDown(e) {
    this.keys[e.code] = true;
    if (['ArrowLeft', 'KeyA'].includes(e.code)) this.lastHorizontal = -1;
    if (['ArrowRight', 'KeyD'].includes(e.code)) this.lastHorizontal = 1;
    if (['ArrowUp', 'KeyW', 'Space'].includes(e.code)) this.jumpPressed = true;
    if (['ShiftLeft', 'ShiftRight'].includes(e.code)) this.dashPressed = true;
    if (e.code === 'Digit1') this.select1 = true;
    if (e.code === 'Digit2') this.select2 = true;
    if (e.code === 'Tab') { e.preventDefault(); this.tabPressed = true; }
  }

  onKeyUp(e) {
    this.keys[e.code] = false;
    if (['ArrowUp', 'KeyW', 'Space'].includes(e.code)) this.jumpPressed = false;
    if (['ShiftLeft', 'ShiftRight'].includes(e.code)) this.dashPressed = false;
    if (e.code === 'Digit1') this.select1 = false;
    if (e.code === 'Digit2') this.select2 = false;
    if (e.code === 'Tab') this.tabPressed = false;
  }

  update() {
    this.jumpBuffer = this.jumpPressed ? 0.1 : Math.max(0, this.jumpBuffer - 1/60);
    this.dashPressed = this.keys['ShiftLeft'] || this.keys['ShiftRight'];
  }

  getHorizontal() {
    let dir = 0;
    if (this.keys['ArrowLeft'] || this.keys['KeyA']) dir -= 1;
    if (this.keys['ArrowRight'] || this.keys['KeyD']) dir += 1;
    return dir;
  }

  consumeJump() {
    if (this.jumpBuffer > 0) { this.jumpBuffer = 0; return true; }
    return false;
  }

  consumeDash() {
    if (this.dashPressed) { this.dashPressed = false; return true; }
    return false;
  }

  consumeSelect1() { if (this.select1) { this.select1 = false; return true; } return false; }
  consumeSelect2() { if (this.select2) { this.select2 = false; return true; } return false; }
  consumeTab() { if (this.tabPressed) { this.tabPressed = false; return true; } return false; }
}