export class InputManager {
  constructor() {
    this.keys = {};
    this.mouse = { x: 0, y: 0, down: false, startX: 0, startY: 0 };
    window.addEventListener('keydown', (e) => this.keys[e.code] = true);
    window.addEventListener('keyup', (e) => this.keys[e.code] = false);
    window.addEventListener('mousedown', (e) => {
      this.mouse.down = true;
      this.mouse.startX = e.clientX;
      this.mouse.startY = e.clientY;
    });
    window.addEventListener('mousemove', (e) => {
      this.mouse.x = e.clientX;
      this.mouse.y = e.clientY;
    });
    window.addEventListener('mouseup', () => this.mouse.down = false);
    // Touch support
    window.addEventListener('touchstart', (e) => {
      this.mouse.down = true;
      this.mouse.startX = e.touches[0].clientX;
      this.mouse.startY = e.touches[0].clientY;
    }, { passive: true });
    window.addEventListener('touchmove', (e) => {
      this.mouse.x = e.touches[0].clientX;
      this.mouse.y = e.touches[0].clientY;
    }, { passive: true });
    window.addEventListener('touchend', () => this.mouse.down = false);
  }

  update() {}

  getDirection() {
    let vx = 0, vy = 0;
    const speed = 300;
    if (this.keys['ArrowLeft'] || this.keys['KeyA']) vx -= speed;
    if (this.keys['ArrowRight'] || this.keys['KeyD']) vx += speed;
    if (this.keys['ArrowUp'] || this.keys['KeyW']) vy -= speed;
    if (this.keys['ArrowDown'] || this.keys['KeyS']) vy += speed;

    if (this.mouse.down) {
      const dx = this.mouse.x - this.mouse.startX;
      const dy = this.mouse.y - this.mouse.startY;
      const dist = Math.hypot(dx, dy);
      if (dist > 10) {
        vx = (dx / dist) * speed;
        vy = (dy / dist) * speed;
      }
    }
    return { vx, vy };
  }
}