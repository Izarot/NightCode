export class InputManager {
  constructor(canvas) {
    this.keys = {}; this.mouse = { x: 0, y: 0, down: false };
    this.touch = { x: 0, y: 0, active: false };
    this.canvas = canvas;
    window.addEventListener('keydown', e => this.keys[e.code] = true);
    window.addEventListener('keyup', e => this.keys[e.code] = false);
    canvas.addEventListener('mousemove', e => this.setMouse(e));
    canvas.addEventListener('mousedown', () => this.mouse.down = true);
    canvas.addEventListener('mouseup', () => this.mouse.down = false);
    canvas.addEventListener('touchstart', e => { e.preventDefault(); this.touch.active = true; this.setTouch(e.touches[0]); }, {passive:false});
    canvas.addEventListener('touchmove', e => { e.preventDefault(); this.setTouch(e.touches[0]); }, {passive:false});
    canvas.addEventListener('touchend', () => this.touch.active = false);
  }
  setMouse(e) { const r=this.canvas.getBoundingClientRect(); this.mouse.x=(e.clientX-r.left)/r.width*1920; this.mouse.y=(e.clientY-r.top)/r.height*1080; }
  setTouch(t) { const r=this.canvas.getBoundingClientRect(); this.touch.x=(t.clientX-r.left)/r.width*1920; this.touch.y=(t.clientY-r.top)/r.height*1080; }
  update() {}
  getAxis() {
    let x = 0;
    if (this.keys['ArrowLeft'] || this.keys['KeyA']) x -= 1;
    if (this.keys['ArrowRight'] || this.keys['KeyD']) x += 1;
    if (this.mouse.down) x = Math.sign(this.mouse.x - 960);
    if (this.touch.active) x = Math.sign(this.touch.x - 960);
    return x;
  }
  isActionPressed() { return this.keys['Space'] || this.mouse.down || this.touch.active; }
}