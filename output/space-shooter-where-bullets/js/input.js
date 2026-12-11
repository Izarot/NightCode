export class Input {
  constructor() {
    this.keys = new Set();
    this.mouse = { x: 0, y: 0 };
    window.addEventListener('keydown', e => this.keys.add(e.code));
    window.addEventListener('keyup', e => this.keys.delete(e.code));
    window.addEventListener('mousemove', e => {
      this.mouse.x = e.clientX;
      this.mouse.y = e.clientY;
    });
    window.addEventListener('blur', () => this.keys.clear());
  }
  isPressed(code) { return this.keys.has(code); }
  getMouse() { return this.mouse; }
}