export class CanvasScaler {
    constructor(canvas, worldWidth, worldHeight) {
        this.canvas = canvas;
        this.ctx = canvas.getContext('2d');
        this.worldWidth = worldWidth;
        this.worldHeight = worldHeight;
        this.resize();
        window.addEventListener('resize', () => this.resize());
    }
    resize() {
        const dpr = window.devicePixelRatio || 1;
        const rect = this.canvas.getBoundingClientRect();
        const width = window.innerWidth;
        const height = window.innerHeight;
        const scale = Math.min(width / this.worldWidth, height / this.worldHeight);
        this.canvas.width = this.worldWidth * scale * dpr;
        this.canvas.height = this.worldHeight * scale * dpr;
        this.canvas.style.width = `${this.worldWidth * scale}px`;
        this.canvas.style.height = `${this.worldHeight * scale}px`;
        this.ctx.setTransform(dpr * scale, 0, 0, dpr * scale, 0, 0);
        this.scale = scale;
        this.dpr = dpr;
    }
    clear() { this.ctx.clearRect(0, 0, this.worldWidth, this.worldHeight); }
}