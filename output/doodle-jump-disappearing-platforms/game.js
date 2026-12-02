// ============================================
// DOODLE ASCENT - Main Game Module
// ============================================

const LOGICAL_W = 375;
const LOGICAL_H = 667;
const GRAVITY_BASE = 0.28;
const JUMP_IMPULSE = -11.5;
const MAX_FALL_SPEED = 14;
const H_ACCEL = 0.55;
const H_FRICTION = 0.86;
const MAX_WALK_SPEED = 6.5;
const COYOTE_TIME = 0.06; // seconds
const PLATFORM_HEIGHT = 10;
const PLATFORM_MIN_W = 50;
const PLATFORM_MAX_W = 80;
const VERTICAL_GAP_BASE = 70;
const VERTICAL_GAP_RANGE = 40;
const MAX_HORIZONTAL_GAP = 95;
const CAMERA_LERP = 0.12;
const CAMERA_TARGET_OFFSET = 0.35; // player at 35% from top
const DISAPPEAR_TIMER = 1.2;
const WARNING_TIME = 0.4;
const COLLAPSE_FADE_TIME = 0.35;
const INITIAL_NORMAL_PLATFORMS = 5;
const DISAPPEAR_CHANCE_BASE = 0.35;
const DISAPPEAR_CHANCE_INCREASE = 0.02;
const DISAPPEAR_CHANCE_CAP = 0.70;
const GAP_INCREASE_PER_100 = 0.5;
const GRAVITY_INCREASE_PER_1000 = 0.005;
const GRAVITY_CAP = 0.45;
const PARTICLE_POOL_SIZE = 200;
const MAX_PLATFORMS = 120;

// Game State
const STATE = {
  MENU: 'menu',
  PLAYING: 'playing',
  PAUSED: 'paused',
  GAMEOVER: 'gameover'
};

let currentState = STATE.MENU;
let canvas, ctx;
let cameraY = 0;
let player = null;
let platforms = [];
let particles = [];
let platformPool = [];
let particlePool = [];
let score = 0;
let highScore = 0;
let startY = 0;
let platformsLanded = new Set();
let verticalGap = VERTICAL_GAP_BASE;
let gravity = GRAVITY_BASE;
let disappearChance = DISAPPEAR_CHANCE_BASE;
let lastPlatformY = 0;
let frameCount = 0;
let gameTime = 0; // seconds
let animationId = null;
let lastTimestamp = 0;
let accumulator = 0;
const FIXED_DT = 1/60;
const MAX_ACCUMULATOR = 0.2;

// Input
const input = {
  left: false,
  right: false,
  touchX: null,
  touchStartX: null,
  playerStartX: null
};

// Audio
const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
let audioMuted = false;

// DOM Elements
const hud = document.getElementById('hud');
const scoreEl = document.getElementById('score');
const highScoreEl = document.getElementById('high-score-value');
const timerEl = document.getElementById('timer');
const menuOverlay = document.getElementById('menu-overlay');
const gameoverOverlay = document.getElementById('gameover-overlay');
const pauseOverlay = document.getElementById('pause-overlay');
const startBtn = document.getElementById('start-btn');
const retryBtn = document.getElementById('retry-btn');
const pauseBtn = document.getElementById('pause-btn');
const resumeBtn = document.getElementById('resume-btn');
const quitBtn = document.getElementById('quit-btn');
const muteToggle = document.getElementById('mute-toggle');
const finalScoreEl = document.getElementById('final-score');
const finalHighScoreEl = document.getElementById('final-high-score');
const menuHighScoreEl = document.getElementById('menu-high-score-value');

// ============================================
// INITIALIZATION
// ============================================
function init() {
  canvas = document.getElementById('gameCanvas');
  ctx = canvas.getContext('2d');
  resizeCanvas();
  window.addEventListener('resize', resizeCanvas);

  // Load high score
  highScore = parseInt(localStorage.getItem('doodle_ascent_highscore')) || 0;
  highScoreEl.textContent = highScore;
  menuHighScoreEl.textContent = highScore;

  // Setup input
  setupInput();

  // Setup buttons
  startBtn.addEventListener('click', startGame);
  retryBtn.addEventListener('click', startGame);
  pauseBtn.addEventListener('click', togglePause);
  resumeBtn.addEventListener('click', togglePause);
  quitBtn.addEventListener('click', () => setState(STATE.MENU));
  muteToggle.addEventListener('change', () => { audioMuted = muteToggle.checked; });

  // Initialize pools
  initPools();

  // Start game loop
  requestAnimationFrame(gameLoop);
}

function resizeCanvas() {
  const container = document.getElementById('game-container');
  const rect = container.getBoundingClientRect();
  const scale = Math.min(rect.width / LOGICAL_W, rect.height / LOGICAL_H);
  canvas.width = LOGICAL_W;
  canvas.height = LOGICAL_H;
  canvas.style.width = `${LOGICAL_W * scale}px`;
  canvas.style.height = `${LOGICAL_H * scale}px`;
}

function initPools() {
  for (let i = 0; i < MAX_PLATFORMS; i++) {
    platformPool.push(createPlatformObject());
  }
  for (let i = 0; i < PARTICLE_POOL_SIZE; i++) {
    particlePool.push(createParticleObject());
  }
}

function createPlatformObject() {
  return {
    x: 0, y: 0, w: 0, h: PLATFORM_HEIGHT,
    type: 'normal', // 'normal' or 'disappearing'
    active: false,
    timer: 0,
    triggered: false,
    collapsing: false,
    collapseAlpha: 1,
    color: '#4A90E2',
    borderColor: '#000000'
  };
}

function createParticleObject() {
  return {
    x: 0, y: 0, vx: 0, vy: 0,
    size: 3, life: 0, maxLife: 1,
    color: '#fff', type: 'dust',
    active: false, gravity: 0
  };
}

// ============================================
// GAME STATE MANAGEMENT
// ============================================
function setState(newState) {
  currentState = newState;
  menuOverlay.hidden = newState !== STATE.MENU;
  gameoverOverlay.hidden = newState !== STATE.GAMEOVER;
  pauseOverlay.hidden = newState !== STATE.PAUSED;
  hud.style.display = (newState === STATE.PLAYING || newState === STATE.PAUSED) ? 'flex' : 'none';
  
  if (newState === STATE.MENU) {
    menuOverlay.hidden = false;
    gameoverOverlay.hidden = true;
    pauseOverlay.hidden = true;
  }
}

function startGame() {
  // Reset everything
  player = {
    x: LOGICAL_W / 2 - 17,
    y: LOGICAL_H - 150,
    w: 34, h: 34,
    vx: 0, vy: 0,
    onGround: false,
    coyoteTimer: 0,
    squash: 1,
    squashTimer: 0,
    rotation: 0
  };
  startY = player.y;
  cameraY = player.y - LOGICAL_H * CAMERA_TARGET_OFFSET;
  platforms = [];
  particles = [];
  platformsLanded.clear();
  score = 0;
  gameTime = 0;
  verticalGap = VERTICAL_GAP_BASE;
  gravity = GRAVITY_BASE;
  disappearChance = DISAPPEAR_CHANCE_BASE;
  frameCount = 0;
  scoreEl.textContent = '0';
  timerEl.textContent = '00:00.00';

  // Return all platforms to pool
  platforms.forEach(p => { p.active = false; platformPool.push(p); });
  platforms = [];

  // Generate initial platforms
  lastPlatformY = player.y + 100;
  for (let i = 0; i < INITIAL_NORMAL_PLATFORMS; i++) {
    spawnPlatform(lastPlatformY - verticalGap - Math.random() * VERTICAL_GAP_RANGE, true);
  }
  // Spawn a few more above
  for (let i = 0; i < 10; i++) {
    spawnPlatform(lastPlatformY - verticalGap - Math.random() * VERTICAL_GAP_RANGE, false);
  }

  setState(STATE.PLAYING);
  audioCtx.resume();
}

function togglePause() {
  if (currentState === STATE.PLAYING) setState(STATE.PAUSED);
  else if (currentState === STATE.PAUSED) setState(STATE.PLAYING);
}

function gameOver() {
  setState(STATE.GAMEOVER);
  finalScoreEl.textContent = score;
  finalHighScoreEl.textContent = highScore;
  if (score > highScore) {
    highScore = score;
    localStorage.setItem('doodle_ascent_highscore', highScore);
    highScoreEl.textContent = highScore;
    finalHighScoreEl.textContent = highScore;
    menuHighScoreEl.textContent = highScore;
  }
  playSound('gameover');
}

// ============================================
// INPUT HANDLING
// ============================================
function setupInput() {
  window.addEventListener('keydown', e => {
    if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') input.left = true;
    if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') input.right = true;
    if (e.key === ' ' || e.key === 'Space') {
      e.preventDefault();
      if (currentState === STATE.MENU || currentState === STATE.GAMEOVER) startGame();
    }
    if (e.key === 'p' || e.key === 'P') togglePause();
  });
  window.addEventListener('keyup', e => {
    if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') input.left = false;
    if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') input.right = false;
  });

  // Touch
  canvas.addEventListener('touchstart', e => {
    e.preventDefault();
    if (currentState === STATE.MENU || currentState === STATE.GAMEOVER) {
      startGame();
      return;
    }
    const touch = e.touches[0];
    const rect = canvas.getBoundingClientRect();
    const scaleX = LOGICAL_W / rect.width;
    input.touchX = (touch.clientX - rect.left) * scaleX;
    input.touchStartX = input.touchX;
    input.playerStartX = player.x;
  }, { passive: false });

  canvas.addEventListener('touchmove', e => {
    e.preventDefault();
    if (input.touchX === null) return;
    const touch = e.touches[0];
    const rect = canvas.getBoundingClientRect();
    const scaleX = LOGICAL_W / rect.width;
    const currentX = (touch.clientX - rect.left) * scaleX;
    const dx = currentX - input.touchStartX;
    player.x = input.playerStartX + dx;
    // Screen wrap handled in physics
  }, { passive: false });

  canvas.addEventListener('touchend', () => {
    input.touchX = null;
    input.touchStartX = null;
    input.playerStartX = null;
  });

  // Mouse for desktop drag
  canvas.addEventListener('mousedown', e => {
    if (currentState !== STATE.PLAYING && currentState !== STATE.PAUSED) return;
    const rect = canvas.getBoundingClientRect();
    const scaleX = LOGICAL_W / rect.width;
    input.touchX = (e.clientX - rect.left) * scaleX;
    input.touchStartX = input.touchX;
    input.playerStartX = player.x;
  });
  window.addEventListener('mousemove', e => {
    if (input.touchX === null) return;
    const rect = canvas.getBoundingClientRect();
    const scaleX = LOGICAL_W / rect.width;
    const currentX = (e.clientX - rect.left) * scaleX;
    const dx = currentX - input.touchStartX;
    player.x = input.playerStartX + dx;
  });
  window.addEventListener('mouseup', () => {
    input.touchX = null;
  });
}

// ============================================
// PLATFORM SYSTEM
// ============================================
function spawnPlatform(targetY, forceNormal = false) {
  const p = platformPool.pop() || createPlatformObject();
  p.w = PLATFORM_MIN_W + Math.random() * (PLATFORM_MAX_W - PLATFORM_MIN_W);
  p.x = Math.random() * (LOGICAL_W - p.w);
  
  // Clamp horizontal gap from previous platform
  if (platforms.length > 0) {
    const last = platforms[platforms.length - 1];
    const lastCenter = last.x + last.w / 2;
    const maxLeft = lastCenter - MAX_HORIZONTAL_GAP - p.w / 2;
    const minLeft = lastCenter + MAX_HORIZONTAL_GAP - p.w / 2;
    // We want the new platform to be within MAX_HORIZONTAL_GAP of last center
    // So choose a center within that range
    const newCenter = lastCenter + (Math.random() - 0.5) * 2 * MAX_HORIZONTAL_GAP;
    p.x = Math.max(0, Math.min(LOGICAL_W - p.w, newCenter - p.w / 2));
  }

  p.y = targetY;
  p.active = true;
  p.timer = 0;
  p.triggered = false;
  p.collapsing = false;
  p.collapseAlpha = 1;

  if (!forceNormal && Math.random() < disappearChance) {
    p.type = 'disappearing';
    p.color = '#FFD166';
    p.borderColor = '#EF476F';
  } else {
    p.type = 'normal';
    p.color = '#4A90E2';
    p.borderColor = '#000000';
  }

  platforms.push(p);
  lastPlatformY = p.y;

  // Increase difficulty based on score
  verticalGap = VERTICAL_GAP_BASE + Math.floor(score / 100) * GAP_INCREASE_PER_100;
  gravity = Math.min(GRAVITY_CAP, GRAVITY_BASE + Math.floor(score / 1000) * GRAVITY_INCREASE_PER_1000);
  disappearChance = Math.min(DISAPPEAR_CHANCE_CAP, DISAPPEAR_CHANCE_BASE + Math.floor(score / 500) * DISAPPEAR_CHANCE_INCREASE);
}

function updatePlatforms(dt) {
  // Generate new platforms if topmost is too high
  const topmostY = platforms.length > 0 ? Math.min(...platforms.map(p => p.y)) : 0;
  while (topmostY > cameraY - 150) {
    spawnPlatform(topmostY - verticalGap - Math.random() * VERTICAL_GAP_RANGE);
  }

  // Update each platform
  for (let i = platforms.length - 1; i >= 0; i--) {
    const p = platforms[i];
    if (!p.active) continue;

    if (p.type === 'disappearing' && p.triggered && !p.collapsing) {
      p.timer += dt;
      if (p.timer >= DISAPPEAR_TIMER - WARNING_TIME) {
        // Warning flash
        const flash = Math.sin(p.timer * 12 * Math.PI) > 0;
        p.borderColor = flash ? '#EF476F' : '#FFD166';
        p.color = flash ? '#EF476F' : '#FFD166';
      }
      if (p.timer >= DISAPPEAR_TIMER) {
        p.collapsing = true;
        p.collapseAlpha = 1;
        p.timer = 0;
        spawnCrumbleParticles(p);
        playSound('collapse');
      }
    } else if (p.collapsing) {
      p.timer += dt;
      p.collapseAlpha = 1 - p.timer / COLLAPSE_FADE_TIME;
      if (p.timer >= COLLAPSE_FADE_TIME) {
        p.active = false;
        platformPool.push(p);
        platforms.splice(i, 1);
      }
    }

    // Remove platforms far below camera
    if (p.y > cameraY + LOGICAL_H + 200) {
      p.active = false;
      platformPool.push(p);
      platforms.splice(i, 1);
    }
  }
}

function spawnCrumbleParticles(platform) {
  const count = 8 + Math.floor(Math.random() * 5);
  for (let i = 0; i < count; i++) {
    const part = particlePool.pop() || createParticleObject();
    part.x = platform.x + Math.random() * platform.w;
    part.y = platform.y + platform.h / 2;
    part.vx = (Math.random() - 0.5) * 8;
    part.vy = -Math.random() * 5 - 2;
    part.size = 3 + Math.random() * 2;
    part.life = 0;
    part.maxLife = 0.5 + Math.random() * 0.3;
    part.color = '#B5838D';
    part.type = 'crumble';
    part.gravity = 0.3;
    part.active = true;
    particles.push(part);
  }
}

function spawnDustParticles(x, y) {
  const count = 3 + Math.floor(Math.random() * 3);
  for (let i = 0; i < count; i++) {
    const part = particlePool.pop() || createParticleObject();
    part.x = x + (Math.random() - 0.5) * 20;
    part.y = y;
    part.vx = (Math.random() - 0.5) * 3;
    part.vy = -Math.random() * 3 - 1;
    part.size =2 + Math.random() * 2;
    part.life = 0;
    part.maxLife = 0.3 + Math.random() * 0.2;
    part.color = '#888';
    part.type = 'dust';
    part.gravity = 0.1;
    part.active = true;
    particles.push(part);
  }
}

function spawnScoreParticles(x, y, value) {
  const part = particlePool.pop() || createParticleObject();
  part.x = x;
  part.y = y;
  part.vx = 0;
  part.vy = -1;
  part.size = 0;
  part.life = 0;
  part.maxLife = 0.8;
  part.color = '#4A90E2';
  part.type = 'score';
  part.gravity = 0;
  part.active = true;
  part.text = `+${value}`;
  particles.push(part);
}

function updateParticles(dt) {
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    if (!p.active) continue;
    p.life += dt;
    p.vy += p.gravity;
    p.x += p.vx * dt * 60;
    p.y += p.vy * dt * 60;
    if (p.life >= p.maxLife) {
      p.active = false;
      particlePool.push(p);
      particles.splice(i, 1);
    }
  }
}

// ============================================
// PLAYER PHYSICS
// ============================================
function updatePlayer(dt) {
  // Horizontal movement
  if (input.left) player.vx -= H_ACCEL;
  if (input.right) player.vx += H_ACCEL;
  player.vx *= H_FRICTION;
  player.vx = Math.max(-MAX_WALK_SPEED, Math.min(MAX_WALK_SPEED, player.vx));
  player.x += player.vx * dt * 60;

  // Screen wrap
  if (player.x + player.w < 0) player.x = LOGICAL_W;
  if (player.x > LOGICAL_W) player.x = -player.w;

  // Vertical physics
  player.vy += gravity * dt * 60;
  player.vy = Math.min(player.vy, MAX_FALL_SPEED);
  player.y += player.vy * dt * 60;

  // Coyote time
  if (player.onGround) {
    player.coyoteTimer = COYOTE_TIME;
  } else {
    player.coyoteTimer -= dt;
  }

  // Squash animation
  if (player.squashTimer > 0) {
    player.squashTimer -= dt;
    player.squash = 0.7 + 0.3 * Math.sin(player.squashTimer * 20);
  } else {
    player.squash = 1;
  }

  // Rotation based on horizontal velocity
  player.rotation = Math.max(-0.15, Math.min(0.15, player.vx * 0.02));
}

function checkCollisions() {
  player.onGround = false;
  
  for (const p of platforms) {
    if (!p.active || p.collapsing) continue;
    
    // AABB collision - only when falling
    if (player.vy > 0 &&
        player.x + player.w > p.x + 4 &&
        player.x + 4 < p.x + p.w &&
        player.y + player.h > p.y &&
        player.y + player.h < p.y + p.h + player.vy * 60 * (1/60)) {
      
      player.y = p.y - player.h;
      player.vy = JUMP_IMPULSE;
      player.onGround = true;
      player.squash = 0.6;
      player.squashTimer = 0.12;
      
      spawnDustParticles(player.x + player.w / 2, player.y + player.h);
      playSound('jump');

      // Handle disappearing platform trigger
      if (p.type === 'disappearing' && !p.triggered) {
        p.triggered = true;
        p.timer = 0;
      }

      // Score
      if (!platformsLanded.has(p)) {
        platformsLanded.add(p);
        const gained = Math.floor((startY - player.y) / 10);
        if (gained > score) {
          const diff = gained - score;
          score = gained;
          scoreEl.textContent = score;
          spawnScoreParticles(player.x + player.w / 2, player.y, diff);
          if (score % 500 === 0) playSound('milestone');
        }
      }
      break;
    }
  }
}

function updateCamera(dt) {
  const targetY = player.y - LOGICAL_H * CAMERA_TARGET_OFFSET;
  cameraY += (targetY - cameraY) * CAMERA_LERP * dt * 60;
}

function updateGameTime(dt) {
  gameTime += dt;
  const mins = Math.floor(gameTime / 60);
  const secs = Math.floor(gameTime % 60);
  const ms = Math.floor((gameTime % 1) * 100);
  timerEl.textContent = `${mins.toString().padStart(2,'0')}:${secs.toString().padStart(2,'0')}.${ms.toString().padStart(2,'0')}`;
}

function checkGameOver() {
  if (player.y > cameraY + LOGICAL_H + 100) {
    gameOver();
  }
}

// ============================================
// RENDERING
// ============================================
function render() {
  ctx.clearRect(0, 0, LOGICAL_W, LOGICAL_H);
  
  // Background grid
  drawBackground();
  
  // Platforms
  for (const p of platforms) {
    if (!p.active) continue;
    drawPlatform(p);
  }
  
  // Particles
  for (const p of particles) {
    if (!p.active) continue;
    drawParticle(p);
  }
  
  // Player
  drawPlayer();
}

function drawBackground() {
  ctx.strokeStyle = 'rgba(0,0,0,0.03)';
  ctx.lineWidth = 1;
  const gridSize = 50;
  const startX = -cameraY % gridSize;
  
  for (let x = startX; x < LOGICAL_W; x += gridSize) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, LOGICAL_H);
    ctx.stroke();
  }
  for (let y = startX; y < LOGICAL_H; y += gridSize) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(LOGICAL_W, y);
    ctx.stroke();
  }
  
  // Height markers every 500px
  ctx.fillStyle = 'rgba(0,0,0,0.08)';
  ctx.font = '12px Permanent Marker';
  ctx.textAlign = 'right';
  for (let h = 0; h < startY - cameraY + LOGICAL_H; h += 500) {
    const screenY = startY - h - cameraY;
    if (screenY > 0 && screenY < LOGICAL_H) {
      ctx.fillText(`${h}m`, LOGICAL_W - 8, screenY + 4);
      ctx.beginPath();
      ctx.moveTo(LOGICAL_W - 60, screenY);
      ctx.lineTo(LOGICAL_W, screenY);
      ctx.strokeStyle = 'rgba(0,0,0,0.05)';
      ctx.stroke();
    }
  }
}

function drawPlatform(p) {
  const screenY = p.y - cameraY;
  if (screenY > LOGICAL_H + 50 || screenY < -50) return;

  ctx.save();
  ctx.globalAlpha = p.collapseAlpha;
  
  // Platform body
  ctx.fillStyle = p.color;
  ctx.strokeStyle = p.borderColor;
  ctx.lineWidth = 2;
  
  const radius = 4;
  const x = p.x, y = screenY, w = p.w, h = p.h;
  
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + w - radius, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
  ctx.lineTo(x + w, y + h - radius);
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  ctx.lineTo(x + radius, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Disappearing platform pattern
  if (p.type === 'disappearing' && !p.collapsing) {
    ctx.fillStyle = 'rgba(239,71,111,0.3)';
    for (let i = 0; i < w; i += 8) {
      ctx.fillRect(x + i, y + 2, 3, h - 4);
    }
  }

  // Warning flash
  if (p.type === 'disappearing' && p.triggered && !p.collapsing && p.timer >= DISAPPEAR_TIMER - WARNING_TIME) {
    ctx.strokeStyle = '#EF476F';
    ctx.lineWidth = 3;
    ctx.stroke();
  }
  ctx.restore();
}

function drawParticle(p) {
  const screenY = p.y - cameraY;
  if (screenY < -20 || screenY > LOGICAL_H + 20) return;

  ctx.save();
  ctx.globalAlpha = 1 - p.life / p.maxLife;
  
  if (p.type === 'score') {
    ctx.font = 'bold 20px Permanent Marker';
    ctx.fillStyle = p.color;
    ctx.textAlign = 'center';
    ctx.fillText(p.text, p.x - cameraY, screenY);
  } else {
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x - cameraY, screenY, p.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawPlayer() {
  const screenY = player.y - cameraY;
  const cx = player.x + player.w / 2;
  const cy = screenY + player.h / 2;

  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(player.rotation);
  ctx.scale(1, player.squash);
  ctx.translate(-cx, -cy);

  // Body
  ctx.fillStyle = '#1A1A1A';
  ctx.beginPath();
  const r = 14;
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fill();

  // Face
  const eyeY = cy - 3;
  const eyeX = 6;
  ctx.fillStyle = '#fff';
  ctx.beginPath();
  ctx.arc(cx - eyeX, eyeY, 4, 0, Math.PI * 2);
  ctx.arc(cx + eyeX, eyeY, 4, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#1A1A1A';
  const pupilOffset = Math.max(-1.5, Math.min(1.5, player.vx * 0.15));
  ctx.beginPath();
  ctx.arc(cx - eyeX + pupilOffset, eyeY, 2, 0, Math.PI * 2);
  ctx.arc(cx + eyeX + pupilOffset, eyeY, 2, 0, Math.PI * 2);
  ctx.fill();

  // Mouth
  ctx.strokeStyle = '#fff';
  ctx.lineWidth = 2;
  ctx.lineCap = 'round';
  ctx.beginPath();
  if (player.vy < -5) {
    // Happy when jumping up
    ctx.arc(cx, cy + 2, 5, 0, Math.PI, true);
  } else if (player.vy > 5) {
    // Worried when falling fast
    ctx.arc(cx, cy + 6, 5, Math.PI, 0, true);
  } else {
    // Neutral
    ctx.moveTo(cx - 4, cy + 4);
    ctx.lineTo(cx + 4, cy + 4);
  }
  ctx.stroke();

  // Jetpack flame when jumping
  if (player.vy < -8) {
    ctx.fillStyle = '#EF476F';
    for (let i = 0; i < 3; i++) {
      const fx = cx + (Math.random() - 0.5) * 10;
      const fy = cy + r + Math.random() * 8;
      const fs = 3 + Math.random() * 4;
      ctx.beginPath();
      ctx.moveTo(fx, fy);
      ctx.lineTo(fx - fs/2, fy + fs);
      ctx.lineTo(fx + fs/2, fy + fs);
      ctx.closePath();
      ctx.fill();
    }
  }

  ctx.restore();
}

// ============================================
// AUDIO
// ============================================
function playSound(type) {
  if (audioMuted) return;
  const osc = audioCtx.createOscillator();
  const gain = audioCtx.createGain();
  osc.connect(gain);
  gain.connect(audioCtx.destination);

  switch(type) {
    case 'jump':
      osc.frequency.setValueAtTime(440, audioCtx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(880, audioCtx.currentTime + 0.05);
      gain.gain.setValueAtTime(0.15, audioCtx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.1);
      osc.start();
      osc.stop(audioCtx.currentTime + 0.1);
      break;
    case 'collapse':
      osc.frequency.setValueAtTime(300, audioCtx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(100, audioCtx.currentTime + 0.2);
      gain.gain.setValueAtTime(0.2, audioCtx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.3);
      osc.start();
      osc.stop(audioCtx.currentTime + 0.3);
      break;
    case 'gameover':
      osc.frequency.setValueAtTime(440, audioCtx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(110, audioCtx.currentTime + 0.5);
      gain.gain.setValueAtTime(0.2, audioCtx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.6);
      osc.start();
      osc.stop(audioCtx.currentTime + 0.6);
      break;
    case 'milestone':
      osc.frequency.setValueAtTime(523, audioCtx.currentTime);
      osc.frequency.setValueAtTime(659, audioCtx.currentTime + 0.1);
      osc.frequency.setValueAtTime(784, audioCtx.currentTime + 0.2);
      gain.gain.setValueAtTime(0.15, audioCtx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.4);
      osc.start();
      osc.stop(audioCtx.currentTime + 0.4);
      break;
  }
}

// ============================================
// GAME LOOP
// ============================================
function gameLoop(timestamp) {
  if (!lastTimestamp) lastTimestamp = timestamp;
  const dt = Math.min((timestamp - lastTimestamp) / 1000, MAX_ACCUMULATOR);
  lastTimestamp = timestamp;

  accumulator += dt;
  while (accumulator >= FIXED_DT) {
    if (currentState === STATE.PLAYING) {
      frameCount++;
      updatePlayer(FIXED_DT);
      checkCollisions();
      updatePlatforms(FIXED_DT);
      updateParticles(FIXED_DT);
      updateCamera(FIXED_DT);
      updateGameTime(FIXED_DT);
      checkGameOver();
    }
    accumulator -= FIXED_DT;
  }

  render();
  animationId = requestAnimationFrame(gameLoop);
}

// Start
init();
