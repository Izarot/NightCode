// Player with physics and state management
class Player {
  constructor(canvasHeight){
    this.x = 100;
    this.y = canvasHeight - 150;
    this.width = 40;
    this.height = 60;
    this.vy = 0;
    this.isDucking = false;
    this.canJump = true;
    this.jumpBuffer = 0;
    this.groundTime = 0;
    this.canvasHeight = canvasHeight;
  }
  update(dt){
    if(gameOver) return;
    // Coyote time
    if(this.canJump && this.groundTime > 0){ this.groundTime -= dt; if(this.groundTime<=0) this.canJump=false; }
    // Difficulty speed increase
    difficultyTimer += dt; if(difficultyTimer > 10000){ speed = Math.min(speed + accel*dt/1000, maxSpeed); difficultyTimer = 0; }
    // Gravity
    this.vy += 1600 * dt; if(this.vy > 850) this.vy = 850;
    this.y += this.vy * dt;
    // Duck adjustment
    if(this.isDucking){ this.displayHeight = 60*0.65; this.y += 15; }else{ this.displayHeight = 60; }
    // Ground collision
    const groundY = this.canvasHeight - 150;
    if(this.y > groundY - this.displayHeight){ this.y = groundY - this.displayHeight; this.vy = 0; this.canJump = true; this.groundTime = 0.09; this.isDucking = false; }
  }
  draw(ctx){
    ctx.fillStyle = '#ff6b35'; ctx.fillRect(this.x, this.y, this.width*0.65, this.displayHeight);
    // Tilt based on speed
    const tilt = Math.min(speed/38 * 10, 10) * Math.PI/180;
    ctx.save(); ctx.translate(this.x + this.width/2, this.y + this.displayHeight/2); ctx.rotate(tilt); ctx.fillRect(-this.width/2, -this.displayHeight/2, this.width*0.65, this.displayHeight); ctx.restore();
  }
}
