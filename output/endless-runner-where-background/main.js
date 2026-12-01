// Main game entry point and loop
const Assets = {
  colors: { bg: '#0a0a20', primary: '#ff6b35', secondary: '#febc2f', accent: '#7b2cbf' },
  sounds: {}
};

let canvas, ctx, score = 0, bestScore = parseInt(localStorage.getItem('ppBestScore') || '0'), gameOver = false, lastTime = 0;
let player = null, obstacles = [], particles = [], parallax = [], speed = 300, accel = 900, maxSpeed = 380, difficultyTimer = 0;
let screenShake = 0;

function init() {
  canvas = document.querySelector('canvas');
  ctx = canvas.getContext('2d');
  resizeCanvas();
  window.addEventListener('resize', resizeCanvas);
  document.addEventListener('keydown', handleKey);
  document.getElementById('jumpBtn').addEventListener('click', jump);
  document.getElementById('duckBtn').addEventListener('click', duck);
  document.getElementById('restart').addEventListener('click', restart);
  setupParallax();
  player = createPlayer();
  spawnInitialObstacles();
  loop = performance.now();
  requestAnimationFrame(gameLoop);
}

function resizeCanvas(){
  const dpr = window.devicePixelRatio || 1;
  const container = canvas.parentElement;
  const width = container.clientWidth;
  const height = Math.min(container.clientHeight, 800);
  canvas.width = width * dpr;
  canvas.height = height * dpr;
  ctx.scale(dpr, dpr);
  canvas.style.width = width + 'px';
  canvas.style.height = (height/dpr) + 'px';
}

function handleKey(e){
  if(e.key === ' ' || e.key === 'ArrowUp') { e.preventDefault(); if(!gameOver) jump(); }
  if(e.key === 'ArrowDown' || e.key === 'Shift') { e.preventDefault(); if(!gameOver) duck(); }
}

function jump() { if(!gameOver && player.canJump) { player.vy = -520; player.jumpBuffer = 0; player.canJump = false; setTimeout(()=>{player.canJump=true;}, 100); } }
function duck() { if(!gameOver) player.isDucking = true; }

function createPlayer() {
  const x = 100;
  const y = canvas.height - 150;
  return {
    x, y, width: 40, height: 60, 
    vy: 0, isDucking: false, canJump: true,
    jumpBuffer: 0, groundTime: 0,
    update(dt){
      if(gameOver) return;
      // Coyote time
      if(this.canJump && this.groundTime > 0) { this.groundTime -= dt; if(this.groundTime <= 0) this.canJump = false; }
      // Speed increase
      difficultyTimer += dt;
      if(difficultyTimer > 10000){ speed = Math.min(speed + accel*dt/1000, maxSpeed); difficultyTimer = 0; }
      // Gravity
      this.vy += 1600 * dt; if(this.vy > 850) this.vy = 850;
      this.y += this.vy * dt;
      this.x += speed * dt;
      // Duck gravity adjustment
      if(this.isDucking) { this.height = 60*0.65; this.y += 15; } else { this.height = 60; }
      // Ground collision
      const groundY = canvas.height - 150;
      if(this.y > groundY - this.height){ this.y = groundY - this.height; this.vy = 0; this.canJump = true; this.groundTime = 0.09; this.isDucking = false; }
    },
    draw(){ const sx = this.isDucking ? 0 : 40; const sy = 0; ctx.fillStyle = '#ff6b35'; ctx.fillRect(this.x, this.y, this.width*0.65, this.height); }
  };
}

function spawnInitialObstacles(){
  for(let i=0; i<5; i++){
    const type = Math.random() > 0.7 ? 'gap' : (Math.random() > 0.5 ? 'spike' : 'block');
    obstacles.push({x: canvas.width + i*200, type, width: 40, height: 40, score: 0});
  }
}

function updateObstacles(dt){
  for(let i=obstacles.length-1; i>=0; i--){
    const obs = obstacles[i];
    obs.x -= speed * dt;
    // Collision
    if(checkPlayerObstacleCollision(player, obs)){ gameOver = true; screenShake = 20; }
    if(obs.x < -obs.width) obstacles.splice(i, 1);
  }
}

function checkPlayerObstacleCollision(p, o){
  const px = p.x, py = p.y, pw = p.width, ph = p.height;
  const ox = o.x, oy = canvas.height - 150 - (p.isDucking ? 25 : 0), ow = o.width, oh = o.height;
  // Simple AABB
  return px + pw > ox && px < ox + ow && py + ph > oy && py < oy + oh;
}

function updateParticles(dt){
  for(let i=particles.length-1; i>=0; i--){
    particles[i].life -= dt;
    if(particles[i].life <= 0) particles.splice(i, 1);
  }
}

function gameLoop(t){
  const dt = (t - lastTime) / 1000; lastTime = t; dt = Math.min(dt, 1/60);
  if(!gameOver){
    player.update(dt);
    updateObstacles(dt);
    updateParticles(dt);
    score = Math.floor(player.x);
    document.querySelector('.score').innerText = score;
    if(score > bestScore){ bestScore = score; localStorage.setItem('ppBestScore', bestScore); document.querySelector('.best').innerText = 'Best: ' + bestScore; }
  }
  // Render
  ctx.fillStyle = Assets.colors.bg; ctx.fillRect(0,0,canvas.width/dpr, canvas.height/dpr);
  // Parallax
  parallax.forEach((layer, i) => {
    layer.x -= speed * 0.1 * (1 - layer.factor) * dt;
    if(layer.x < -layer.w) layer.x = 0;
    ctx.fillStyle = layer.color; ctx.fillRect(layer.x, 0, layer.w, canvas.height/dpr);
    ctx.fillStyle = layer.color2; ctx.fillRect(layer.x - layer.w, 0, layer.w, canvas.height/dpr);
  });
  // Player
  if(!gameOver) player.draw();
  // Obstacles
  obstacles.forEach(o => {
    ctx.fillStyle = o.type === 'spike' ? '#ff0000' : '#ff6b35';
    ctx.fillRect(o.x, canvas.height - 150 - (player.isDucking ? 25 : 0), o.width, o.height);
  });
  // Screen shake
  const shakeX = gameOver && screenShake > 0 ? (Math.random()*2-1)*screenShake-- : 0;
  ctx.save(); ctx.translate(shakeX, 0);
  // Redraw everything with shake
  player.draw(); obstacles.forEach(o=>{ctx.fillStyle = o.type==='spike'?'#ff0000':'#ff6b35'; ctx.fillRect(o.x, canvas.height - 150 - (player.isDucking ? 25 : 0), o.width, o.height); });
  ctx.restore();
  // Game over
  if(gameOver){
    setTimeout(()=>{ document.getElementById('gameover').style.display='flex'; }, 100);
    document.getElementById('finalScore').innerText = score;
    document.getElementById('finalBest').innerText = 'Best: ' + Math.max(score, bestScore);
  }
  requestAnimationFrame(gameLoop);
}

function restart(){ location.reload(); }

init();
