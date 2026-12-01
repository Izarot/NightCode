// Central game coordinator
class Game {
  constructor(){ this.init(); }
  init(){ canvas = document.querySelector('canvas'); ctx = canvas.getContext('2d'); resizeCanvas(); window.addEventListener('resize', resizeCanvas); document.addEventListener('keydown', e=>{ if(e.key===' '||e.key==='ArrowUp') jump(); if(e.key==='ArrowDown'||e.key==='Shift') duck(); }); setupParallax(); player = createPlayer(); obstacles = []; particles = []; score = 0; bestScore = parseInt(localStorage.getItem('ppBestScore')||'0'); speed = 300; maxSpeed = 380; difficultyTimer = 0; gameOver = false; screenShake = 0; spawnInitialObstacles(); lastTime = performance.now(); requestAnimationFrame(this.loop.bind(this)); }
  loop(t){
    const dt = (t - lastTime) / 1000; lastTime = t; dt = Math.min(dt, 1/60);
    if(!gameOver){ player.update(dt); updateObstacles(dt); updateParticles(dt); score = Math.floor(player.x); updateHUD(); if(score > bestScore){ bestScore = score; localStorage.setItem('ppBestScore', bestScore); } }
    render();
    if(gameOver) setTimeout(()=>document.getElementById('gameover').style.display='flex', 100);
    requestAnimationFrame(this.loop.bind(this));
  }
  render(){ ctx.fillStyle = '#0a0a20'; ctx.fillRect(0,0,canvas.width/dpr, canvas.height/dpr); parallax.forEach(l=>{ l.x -= speed*0.1*(1-l.factor)*dt; if(l.x<-l.w) l.x=0; ctx.fillStyle=l.c1; ctx.fillRect(l.x,0,l.w,canvas.height/dpr); ctx.fillStyle=l.c2; ctx.fillRect(l.x-l.w,0,l.w,canvas.height/dpr); }); player.draw(); obstacles.forEach(o=>{ ctx.fillStyle=o.type==='spike'?'#ff0000':'#ff6b35'; ctx.fillRect(o.x, canvas.height-150-(player.isDucking?25:0), o.width, o.height); }); const shakeX = screenShake>0?(Math.random()*2-1)*screenShake--:0; ctx.save(); ctx.translate(shakeX,0); player.draw(); obstacles.forEach(o=>{ctx.fillStyle=o.type==='spike'?'#ff0000':'#ff6b35'; ctx.fillRect(o.x, canvas.height-150-(player.isDucking?25:0), o.width, o.height);}); ctx.restore(); }
}
const game = new Game();
