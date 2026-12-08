export class Mouse {
    constructor(canvas) {
        this.x = 0;
        this.y = 0;
        this.down = false;
        this.wheel = 0;
        canvas.addEventListener('mousemove', e => {
            const rect = canvas.getBoundingClientRect();
            this.x = (e.clientX - rect.left) / rect.width * canvas.width;
            this.y = (e.clientY - rect.top) / rect.height * canvas.height;
        });
        canvas.addEventListener('mousedown', e => { if (e.button === 0) this.down = true; });
        canvas.addEventListener('mouseup', e => { if (e.button === 0) this.down = false; });
        canvas.addEventListener('wheel', e => { this.wheel = e.deltaY > 0 ? 1 : -1; }, { passive: true });
        canvas.addEventListener('contextmenu', e => e.preventDefault());
    }
    getWheel() { const w = this.wheel; this.wheel = 0; return w; }
    isDown() { return this.down; }
    getPosition() { return { x: this.x, y: this.y }; }
}