// ===== Rotating Horizons - Core Engine =====
const canvas = document.getElementById('game-canvas');
const ctx = canvas.getContext('2d');
const uiCanvas = document.getElementById('ui-canvas');
const uiCtx = uiCanvas.getContext('2d');
const GAME_W = 1280, GAME_H = 720;

// --- Color Palette ---
const COLORS = {
  bg: '#0f0f1a',
  bgDeep: '#16213e',
  player: '#00d9ff',
  playerGlow: '#00ffff',
  platform: '#e94560',
  platformDark: '#a03040',
  hazard: '#ff2e63',
  collectible: '#ffd700',
  collectibleGlow: '#fff300',
  portal: '#00ff88',
  portalGlow: '#00ffaa',
  uiText: '#ffffff',
  uiAccent: '#00d9ff',
  healthHigh: '#00ff88',
  healthMid: '#ffd700',
  healthLow: '#ff2e63',
  compass: '#00d9ff',
  compassBg: 'rgba(15,15,26,0.8)',
  timer: '#ffd700'
};

// --- Audio Context & SFX ---
let audioCtx = null;
function initAudio() {
  if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  if (audioCtx.state === 'suspended') audioCtx.resume();
}
function playTone(freq, dur, type='sine', vol=0.1, start=0) {
  if (!audioCtx) return;
  const o = audioCtx.createOscillator();
  const g = audioCtx.createGain();
  o.type = type; o.frequency.value = freq;
  g.gain.value = vol;
  o.connect(g); g.connect(audioCtx.destination);
  o.start(audioCtx.currentTime + start);
  o.stop(audioCtx.currentTime + start + dur);
}
function sfxJump() { playTone(440, 0.1, 'square', 0.08); playTone(660, 0.08, 'square', 0.05, 0.05); }
sfxDash() { playTone(220, 0.15, 'sawtooth', 0.1); playTone(110, 0.1, 'sawtooth', 0.08, 0.05); }
sfxCollect() { playTone(880, 0.05, 'sine', 0.1); playTone(1320, 0.07, 'sine', 0.08, 0.05); playTone(1760, 0.05, 'sine', 0.06, 0.1); }
sfxRotate() { playTone(330, 0.1, 'triangle', 0.07); playTone(495, 0.1, 'triangle', 0.05, 0.03); }
sfxHit() { playTone(150, 0.2, 'square', 0.15); playTone(100, 0.3, 'square', 0.1, 0.1); }
sfxPortal() { playTone(523, 0.1, 'sine', 0.1); playTone(659, 0.1, 'sine', 0.1, 0.1); playTone(784, 0.2, 'sine', 0.1, 0.2); }

// --- Input ---
const keys = { left: false, right: false, up: false, dash: false, rotate: false, pause: false };
window.addEventListener('keydown', e => {
  if (e.code === 'ArrowLeft' || e.code === 'KeyA') keys.left = true;
  if (e.code === 'ArrowRight' || e.code === 'KeyD') keys.right = true;
  if (e.code === 'ArrowUp' || e.code === 'KeyW' || e.code === 'Space') keys.up = true;
  if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') keys.dash = true;
  if (e.code === 'KeyR') keys.rotate = true;
  if (e.code === 'Escape') keys.pause = true;
  if (e.code === 'KeyD' && e.ctrlKey) debugMode = !debugMode;
});
window.addEventListener('keyup', e => {
  if (e.code === 'ArrowLeft' || e.code === 'KeyA') keys.left = false;
  if (e.code === 'ArrowRight' || e.code === 'KeyD') keys.right = false;
  if (e.code === 'ArrowUp' || e.code === 'KeyW' || e.code === 'Space') keys.up = false;
  if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') keys.dash = false;
  if (e.code === 'KeyR') keys.rotate = false;
  if (e.code === 'Escape') keys.pause = false;
});
// Touch controls
let touchStartX = 0, touchStartY = 0;
canvas.addEventListener('touchstart', e => {
  initAudio();
  const t = e.touches[0];
  touchStartX = t.clientX; touchStartY = t.clientY;
  if (t.clientX < window.innerWidth / 2) keys.rotate = true;
  else keys.up = true;
}, { passive: true });
canvas.addEventListener('touchmove', e => {
  const t = e.touches[0];
  const dx = t.clientX - touchStartX;
  if (Math.abs(dx) > 30) {
    keys.right = dx > 0; keys.left = dx < 0;
  }
}, { passive: true });
canvas.addEventListener('touchend', () => {
  keys.up = false; keys.left = false; keys.right = false; keys.rotate = false;
});

// --- Game State ---
let player = {
  x: 100, y: 100, w: 30, h: 50,
  vx: 0, vy: 0,
  onGround: false,
  health: 3, maxHealth: 3,
  dashCooldown: 0, dashTime: 0,
  facing: 1
};
let worldRot = 0; // radians, 0 = normal gravity down
let targetRot = 0;
let rotLerp = 0;
const ROT_SPEED = Math.PI / 2 / 0.2; // 90deg in 0.2s
let rotCooldown = 0;
const GRAVITY = 0.6;
const MAX_SPEED = 5;
const ACCEL = 0.2;
const DECEL = 0.15;
const JUMP_IMPULSE = 12;
const DASH_SPEED = 15;
const DASH_DURATION = 0.3 * 60; // frames
const DASH_COOLDOWN = 1 * 60;

let platforms = [];
let hazards = [];
let collectibles = [];
let portal = null;
let fragments = 0;
const REQUIRED_FRAGMENTS = 5;
let levelComplete = false;
let gameTime = 0;
let bestTime = parseFloat(localStorage.getItem('rh_bestTime')) || Infinity;
let debugMode = false;
let paused = false;

// Camera
let camX = 0, camY = 0;
const CAMERA_LERP = 0.1;
const CAMERA_DEADZONE = 150;

// Level data (simple tutorial level)
function loadLevel() {
  platforms = [
    { x: 0, y: 600, w: 1280, h: 120 },
    { x: 200, y: 450, w: 200, h: 20 },
    { x: 600, y: 350, w: 200, h: 20 },
    { x: 1000, y: 250, w: 200, h: 20 },
    { x: 400, y: 150, w: 200, h: 20 },
    { x: 800, y: 500, w: 100, h: 20 }
  ];
  hazards = [
    { x: 500, y: 580, w: 50, h: 20, type: 'spikes' },
    { x: 900, y: 480, w: 30, h: 30, type: 'rock' }
  ];
  collectibles = [
    { x: 250, y: 400, r: 12, collected: false },
    { x: 650, y: 300, r: 12, collected: false },
    { x: 1050, y: 200, r: 12, collected: false },
    { x: 450, y: 100, r: 12, collected: false },
    { x: 850, y: 450, r: 12, collected: false }
  ];
  portal = { x: 1150, y: 100, w: 40, h: 60, open: false };
  fragments = 0;
  levelComplete = false;
  gameTime = 0;
  player.x = 100; player.y = 100; player.vx = 0; player.vy = 0; player.health = 3;
  worldRot = 0; targetRot = 0; rotLerp = 0;
}
loadLevel();

// --- Physics Helpers ---
function getGravityVector() {
  return { x: Math.sin(worldRot) * GRAVITY, y: Math.cos(worldRot) * GRAVITY };
}
function getHorizontalVector() {
  // perpendicular to gravity (right direction)
  return { x: Math.cos(worldRot), y: -Math.sin(worldRot) };
}
function rotatePoint(x, y, angle) {
  const c = Math.cos(angle), s = Math.sin(angle);
  return {x: x * c - y * s, y: x * s + y * c };
}
function worldToScreen(wx, wy) {
  const dx = wx - camX, dy = wy - camY;
  const rotated = rotatePoint(dx, dy, -worldRot);
  return { x: rotated.x + GAME_W / 2, y: rotated.y + GAME_H / 2 };
}
function screenToWorld(sx, sy) {
  const dx = sx - GAME_W / 2, dy = sy - GAME_H / 2;
  const rotated = rotatePoint(dx, dy, worldRot);
  return { x: rotated.x + camX, y: rotated.y + camY };
}

// --- Collision ---
function checkCollision(ax, ay, aw, ah, bx, by, bw, bh) {
  return ax < bx + bw && ax + aw > bx && ay < by + bh && ay + ah > by;
}
function resolveCollision(px, py, pw, ph, bx, by, bw, bh) {
  const overlapX = Math.min(px + pw, bx + bw) - Math.max(px, bx);
  const overlapY = Math.min(ph + py, by + bh) - Math.max(py, by);
  if (overlapX < overlapY) {
    return { x: px < bx ? bx - pw : bx + bw, y: py };
  } else {
    return { x: px, y: py < by ? by - ph : by + bh };
  }
}

// --- Update ---
function update(dt) {
  if (paused) return;
  gameTime += dt;
  initAudio();

  // Rotation input
  if (keys.rotate && rotCooldown <= 0) {
    targetRot += Math.PI / 2;
    rotCooldown = 0.5 * 60;
    sfxRotate();
  }
  rotCooldown = Math.max(0, rotCooldown - 1);

  // Smooth rotation
  const rotDiff = targetRot - worldRot;
  if (Math.abs(rotDiff) > 0.01) {
    worldRot += rotDiff * 0.2;
  } else {
    worldRot = targetRot;
  }

  // Gravity
  const grav = getGravityVector();
  const horiz = getHorizontalVector();

  // Horizontal movement
  let accelX = 0;
  if (keys.left) accelX -= 1;
  if (keys.right) accelX += 1;

  if (accelX !== 0) {
    player.vx += accelX * ACCEL * horiz.x * 60 * dt;
    player.vy += accelX * ACCEL * horiz.y * 60 * dt;
    player.facing = accelX > 0 ? 1 : -1;
  } else {
    // Deceleration along horizontal axis
    const horizSpeed = player.vx * horiz.x + player.vy * horiz.y;
    if (Math.abs(horizSpeed) > 0.1) {
      const decel = Math.sign(horizSpeed) * DECEL * 60 * dt;
      const newHorizSpeed = horizSpeed - decel;
      if (Math.sign(newHorizSpeed) !== Math.sign(horizSpeed)) {
        player.vx -= horizSpeed * horiz.x;
        player.vy -= horizSpeed * horiz.y;
      } else {
        player.vx -= decel * horiz.x;
        player.vy -= decel * horiz.y;
      }
    }
  }

  // Dash
  if (keys.dash && player.dashCooldown <= 0 && player.dashTime <= 0) {
    player.dashTime = DASH_DURATION;
    player.dashCooldown = DASH_COOLDOWN;
    sfxDash();
  }
  if (player.dashTime > 0) {
    player.vx = DASH_SPEED * horiz.x * player.facing;
    player.vy = DASH_SPEED * horiz.y * player.facing;
    player.dashTime--;
  }
  player.dashCooldown = Math.max(0, player.dashCooldown - 1);

  // Jump
  if (keys.up && player.onGround) {
    player.vx += -grav.x * JUMP_IMPULSE;
    player.vy += -grav.y * JUMP_IMPULSE;
    player.onGround = false;
    sfxJump();
  }

  // Apply gravity
  player.vx += grav.x * 60 * dt;
  player.vy += grav.y * 60 * dt;

  // Clamp speed
  const speed = Math.sqrt(player.vx * player.vx + player.vy * player.vy);
  if (speed > MAX_SPEED && player.dashTime <= 0) {
    player.vx = (player.vx / speed) * MAX_SPEED;
    player.vy = (player.vy / speed) * MAX_SPEED;
  }

  // Move and collide
  let newX = player.x + player.vx * 60 * dt;
  let newY = player.y + player.vy * 60 * dt;
  player.onGround = false;

  // Platform collisions
  for (const p of platforms) {
    if (checkCollision(newX, player.y, player.w, player.h, p.x, p.y, p.w, p.h)) {
      const resolved = resolveCollision(newX, player.y, player.w, player.h, p.x, p.y, p.w, p.h);
      newX = resolved.x;
      if (resolved.y !== player.y) player.vy = 0;
    }
    if (checkCollision(player.x, newY, player.w, player.h, p.x, p.y, p.w, p.h)) {
      const resolved = resolveCollision(player.x, newY, player.w, player.h, p.x, p.y, p.w, p.h);
      newY = resolved.y;
      if (resolved.x !== player.x) player.vx = 0;
      if (player.y < p.y && newY + player.h <= p.y + 2) player.onGround = true;
    }
  }

  player.x = newX;
  player.y = newY;

  // Hazard collisions
  for (const h of hazards) {
    if (checkCollision(player.x, player.y, player.w, player.h, h.x, h.y, h.w, h.h)) {
      player.health = Math.max(0, player.health - 1);
      sfxHit();
      // Knockback
      player.vx = -horiz.x * 10 * player.facing;
      player.vy = -horiz.y * 10 - 5;
      if (player.health <= 0) loadLevel();
      break;
    }
  }

  // Collectibles
  for (const c of collectibles) {
    if (!c.collected && checkCollision(player.x, player.y, player.w, player.h, c.x - c.r, c.y - c.r, c.r * 2, c.r * 2)) {
      c.collected = true;
      fragments++;
      sfxCollect();
    }
  }

  // Portal
  if (fragments >= REQUIRED_FRAGMENTS) portal.open = true;
  if (portal.open && checkCollision(player.x, player.y, player.w, player.h, portal.x, portal.y, portal.w, portal.h)) {
    levelComplete = true;
    sfxPortal();
    if (gameTime < bestTime) {
      bestTime = gameTime;
      localStorage.setItem('rh_bestTime', bestTime.toString());
    }
    setTimeout(() => loadLevel(), 2000);
  }

  // Camera follow
  const targetCamX = player.x - GAME_W / 2;
  const targetCamY = player.y - GAME_H / 2;
  camX += (targetCamX - camX) * CAMERA_LERP;
  camY += (targetCamY - camY) * CAMERA_LERP;

  // Pause
  if (keys.pause) {
    paused = !paused;
    keys.pause = false;
    document.getElementById('pause-menu').style.display = paused ? 'flex' : 'none';
  }
}

// --- Render ---
function render() {
  // Clear
  ctx.fillStyle = COLORS.bg;
  ctx.fillRect(0, 0, GAME_W, GAME_H);

  // Background grid rotated
  ctx.save();
  ctx.translate(GAME_W / 2, GAME_H / 2);
  ctx.rotate(worldRot);
  ctx.strokeStyle = 'rgba(255,255,255,0.03)';
  ctx.lineWidth = 1;
  for (let x = -2000; x <= 2000; x += 50) {
    ctx.beginPath();
    ctx.moveTo(x, -2000);
    ctx.lineTo(x, 2000);
    ctx.stroke();
  }
  for (let y = -2000; y <= 2000; y += 50) {
    ctx.beginPath();
    ctx.moveTo(-2000, y);
    ctx.lineTo(2000, y);
    ctx.stroke();
  }
  ctx.restore();

  // Draw platforms
  ctx.fillStyle = COLORS.platform;
  for (const p of platforms) {
    const pos = worldToScreen(p.x, p.y);
    ctx.save();
    ctx.translate(pos.x, pos.y);
    ctx.rotate(worldRot);
    ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
    // Top highlight
    ctx.fillStyle = '#ff6b7a';
    ctx.fillRect(-p.w / 2, -p.h / 2, p.w, 4);
    ctx.fillStyle = COLORS.platform;
    ctx.restore();
  }

  // Draw hazards
  for (const h of hazards) {
    const pos = worldToScreen(h.x, h.y);
    ctx.save();
    ctx.translate(pos.x, pos.y);
    ctx.rotate(worldRot);
    if (h.type === 'spikes') {
      ctx.fillStyle = COLORS.hazard;
      ctx.beginPath();
      for (let i = 0; i < h.w; i += 10) {
        ctx.moveTo(i - h.w / 2, h.h / 2);
        ctx.lineTo(i - h.w / 2 + 5, -h.h / 2);
        ctx.lineTo(i - h.w / 2 + 10, h.h / 2);
      }
      ctx.fill();
    } else {
      ctx.fillStyle = COLORS.hazard;
      ctx.beginPath();
      ctx.arc(0, 0, h.w / 2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ff6b7a';
      ctx.beginPath();
      ctx.arc(0, 0, h.w / 4, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // Draw collectibles
  for (const c of collectibles) {
    if (c.collected) continue;
    const pos = worldToScreen(c.x, c.y);
    const pulse = Math.sin(gameTime * 0.01) * 2;
    ctx.save();
    ctx.translate(pos.x, pos.y);
    // Glow
    const grad = ctx.createRadialGradient(0, 0, 0, 0, 0, c.r + pulse + 5);
    grad.addColorStop(0, COLORS.collectibleGlow);
    grad.addColorStop(1, 'transparent');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, 0, c.r + pulse + 5, 0, Math.PI * 2);
    ctx.fill();
    // Core
    ctx.fillStyle = COLORS.collectible;
    ctx.beginPath();
    ctx.arc(0, 0, c.r + pulse, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Draw portal
  if (portal) {
    const pos = worldToScreen(portal.x, portal.y);
    ctx.save();
    ctx.translate(pos.x, pos.y);
    ctx.rotate(worldRot);
    const pulse = Math.sin(gameTime * 0.02) * 5;
    if (portal.open) {
      const grad = ctx.createRadialGradient(0, 0, 0, 0, 0, portal.w + pulse);
      grad.addColorStop(0, COLORS.portalGlow);
      grad.addColorStop(1, 'transparent');
      ctx.fillStyle = grad;
      ctx.fillRect(-portal.w / 2 - pulse, -portal.h / 2 - pulse, portal.w + pulse * 2, portal.h + pulse * 2);
    }
    ctx.fillStyle = portal.open ? COLORS.portal : '#444';
    ctx.fillRect(-portal.w / 2, -portal.h / 2, portal.w, portal.h);
    ctx.restore();
  }

  // Draw player
  const pPos = worldToScreen(player.x, player.y);
  ctx.save();
  ctx.translate(pPos.x, pPos.y);
  ctx.rotate(worldRot);
  // Dash trail
  if (player.dashTime > 0) {
    ctx.fillStyle = 'rgba(0,217,255,0.3)';
    for (let i = 1; i <= 5; i++) {
      ctx.fillRect(-player.w / 2 - i * 8 * player.facing, -player.h / 2, player.w, player.h);
    }
  }
  // Body
  ctx.fillStyle = COLORS.player;
  ctx.fillRect(-player.w / 2, -player.h / 2, player.w, player.h);
  // Eyes
  ctx.fillStyle = '#fff';
  const eyeOffset = 6 * player.facing;
  ctx.fillRect(-player.w / 2 + 8 + eyeOffset, -player.h / 2 + 10, 6, 6);
  ctx.fillRect(player.w / 2 - 14 + eyeOffset, -player.h / 2 + 10, 6, 6);
  // Glow when dashing
  if (player.dashTime > 0) {
    ctx.strokeStyle = COLORS.playerGlow;
    ctx.lineWidth = 3;
    ctx.strokeRect(-player.w / 2 - 2, -player.h / 2 - 2, player.w + 4, player.h + 4);
  }
  ctx.restore();

  // UI
  uiCtx.clearRect(0, 0, GAME_W, GAME_H);
  // Health
  for (let i = 0; i < player.maxHealth; i++) {
    const x = 20 + i * 40;
    const y = 20;
    uiCtx.fillStyle = i < player.health ? (player.health === 1 ? COLORS.healthLow : player.health === 2 ? COLORS.healthMid : COLORS.healthHigh) : 'rgba(255,255,255,0.2)';
    uiCtx.beginPath();
    uiCtx.arc(x, y, 15, 0, Math.PI * 2);
    uiCtx.fill();
  }
  // Fragments
  uiCtx.fillStyle = COLORS.collectible;
  uiCtx.font = 'bold 24px Segoe UI';
  uiCtx.fillText(`★ ${fragments}/${REQUIRED_FRAGMENTS}`, 20, 60);
  // Timer
  const mins = Math.floor(gameTime / 60);
  const secs = (gameTime % 60).toFixed(2).padStart(5, '0');
  uiCtx.fillStyle = COLORS.timer;
  uiCtx.font = 'bold 28px monospace';
  uiCtx.textAlign = 'right';
  uiCtx.fillText(`${mins}:${secs}`, GAME_W - 20, 40);
  // Best time
  if (bestTime !== Infinity) {
    const bm = Math.floor(bestTime / 60);
    const bs = (bestTime % 60).toFixed(2).padStart(5, '0');
    uiCtx.font = '14px monospace';
    uiCtx.fillText(`Best: ${bm}:${bs}`, GAME_W - 20, 60);
  }
  // Compass / gravity indicator
  const cx = GAME_W - 60, cy = GAME_H - 60;
  uiCtx.save();
  uiCtx.translate(cx, cy);
  uiCtx.fillStyle = COLORS.compassBg;
  uiCtx.beginPath();
  uiCtx.arc(0, 0, 40, 0, Math.PI * 2);
  uiCtx.fill();
  uiCtx.strokeStyle = COLORS.compass;
  uiCtx.lineWidth = 2;
  uiCtx.beginPath();
  uiCtx.arc(0, 0, 40, 0, Math.PI * 2);
  uiCtx.stroke();
  uiCtx.rotate(worldRot);
  uiCtx.fillStyle = COLORS.compass;
  uiCtx.beginPath();
  uiCtx.moveTo(0, -30);
  uiCtx.lineTo(-8, -10);
  uiCtx.lineTo(8, -10);
  uiCtx.fill();
  uiCtx.restore();

  // Debug
  if (debugMode) {
    uiCtx.fillStyle = '#0f0';
    uiCtx.font = '12px monospace';
    uiCtx.textAlign = 'left';
    uiCtx.fillText(`Rot: ${worldRot.toFixed(2)}`, 20, GAME_H - 40);
    uiCtx.fillText(`Vel: ${player.vx.toFixed(1)}, ${player.vy.toFixed(1)}`, 20, GAME_H - 25);
    uiCtx.fillText(`Pos: ${player.x.toFixed(0)}, ${player.y.toFixed(0)}`, 20, GAME_H - 10);
  }
}

// --- Game Loop ---
let lastTime = 0;
function gameLoop(time) {
  const dt = Math.min((time - lastTime) / 1000, 0.1);
  lastTime = time;
  update(dt);
  render();
  requestAnimationFrame(gameLoop);
}
requestAnimationFrame(gameLoop);

// Pause menu handlers
document.getElementById('pause-menu').addEventListener('click', e => {
  if (e.target.tagName === 'BUTTON') {
    if (e.target.textContent === 'Resume') {
      paused = false;
      document.getElementById('pause-menu').style.display = 'none';
    } else if (e.target.textContent === 'Restart') {
      loadLevel();
      paused = false;
      document.getElementById('pause-menu').style.display = 'none';
    }
  }
});

// Add pause menu HTML
document.body.insertAdjacentHTML('beforeend', `
  <div id="pause-menu">
    <h1 style="font-size: 3rem; margin-bottom: 20px;">PAUSED</h1>
    <button>Resume</button>
    <button>Restart</button>
  </div>
  <div id="touch-hint">Drag right to move • Tap left to rotate • Tap right to jump</div>
`);

// Handle visibility change
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    paused = true;
    document.getElementById('pause-menu').style.display = 'flex';
  }
});