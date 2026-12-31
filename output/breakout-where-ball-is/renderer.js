export class Renderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d', { alpha: false });
    this.dpr = window.devicePixelRatio || 1;
    this.logicalWidth = 1920;
    this.logicalHeight = 1080;
    this.resize();
    window.addEventListener('resize', () => this.resize());
    this.stars = Array(200).fill(0).map(() => ({
      x: Math.random()*this.logicalWidth,
      y: Math.random()*this.logicalHeight,
      s: Math.random()*1.5+0.5,
      v: Math.random()*0.5+0.1,
      a: Math.random()*0.5+0.2
    }));
  }
  resize() {
    const rect = this.canvas.getBoundingClientRect();
    this.canvas.width = rect.width * this.dpr;
    this.canvas.height = rect.height * this.dpr;
    this.scaleX = this.canvas.width / this.logicalWidth;
    this.scaleY = this.canvas.height / this.logicalHeight;
    this.ctx.setTransform(this.scaleX, 0, 0, this.scaleY, 0, 0);
  }
  clear(color) {
    this.ctx.fillStyle = color;
    this.ctx.fillRect(0, 0, this.logicalWidth, this.logicalHeight);
  }
  save() { this.ctx.save(); }
  restore() { this.ctx.restore(); }
  translate(x, y) { this.ctx.translate(x, y); }
  drawBackground(time) {
    const ctx = this.ctx;
    ctx.globalAlpha = 1;
    this.stars.forEach(s => {
      s.y += s.v;
      if (s.y > this.logicalHeight) s.y = 0;
      ctx.fillStyle = `rgba(255,255,255,${s.a * (0.5+0.5*Math.sin(time*2+s.x))})`;
      ctx.fillRect(s.x, s.y, s.s, s.s);
    });
    const grad = ctx.createLinearGradient(0,0,0,this.logicalHeight);
    grad.addColorStop(0, '#0a0f2a'); grad.addColorStop(1, '#050812');
    ctx.fillStyle = grad; ctx.fillRect(0,0,this.logicalWidth,this.logicalHeight);
  }
  drawRect(x,y,w,h,color,rounded=0) {
    const ctx=this.ctx; ctx.fillStyle=color;
    ctx.beginPath();
    if(rounded) ctx.roundRect(x-rounded,y-rounded,w+rounded*2,h+rounded*2,rounded);
    else ctx.rect(x,y,w,h);
    ctx.fill();
  }
  drawCircle(x,y,r,color) { const ctx=this.ctx; ctx.fillStyle=color; ctx.beginPath(); ctx.arc(x,y,r,0,Math.PI*2); ctx.fill(); }
  drawText(text,x,y,size,color,align='left',baseline='top') {
    const ctx=this.ctx; ctx.font=`${size}px Orbitron`; ctx.fillStyle=color; ctx.textAlign=align; ctx.textBaseline=baseline; ctx.fillText(text,x,y);
  }
  drawGlowCircle(x,y,r,color,blur) { const ctx=this.ctx; ctx.shadowBlur=blur; ctx.shadowColor=color; this.drawCircle(x,y,r,color); ctx.shadowBlur=0; }
}