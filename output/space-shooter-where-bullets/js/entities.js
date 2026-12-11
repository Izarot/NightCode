import { clamp, rand, randInt, angleTo, angleDiff, normalizeAngle, dist2 } from './utils.js';

const ARENA_MARGIN = 40;
const PLAYER_MAX_SPEED = 320;
const PLAYER_ACCEL = 900;
const PLAYER_ROT_SPEED = 4;
const PLAYER_DAMPING = 4;
const PLAYER_FIRE_COOLDOWN = 0.2;
const BULLET_SPEED = 100;
const BULLET_TURN_RATE = 2.5;
const BULLET_ACQUIRE_RADIUS = 220;
const BULLET_LIFETIME = 5;
const BULLET_RADIUS = 4;
const ENEMY_BULLET_SPEED = 150;
const ENEMY_BULLET_LIFETIME = 3;
const ENEMY_BULLET_RADIUS = 4;

const ENEMY_TYPES = {
  fighter: { radius: 12, health: 1, speed: 80, color: '#ff3344', score: 100, shape: 'diamond' },
  drifter: { radius: 12, health: 2, speed: 60, color: '#aa44ff', score: 150, shape: 'circle' },
  shooter: { radius: 14, health: 3, speed: 50, color: '#ff8800', score: 200, shape: 'triangle' }
};

export function updatePlayer(state, input, dt, audio) {
  const p = state.player;
  if (!p) return;

  let rotate = 0;
  if (input.isPressed('ArrowRight') || input.isPressed('KeyD')) rotate += 1;
  if (input.isPressed('ArrowLeft') || input.isPressed('KeyA')) rotate -= 1;
  p.angle += rotate * PLAYER_ROT_SPEED * dt;

  let thrust = 0;
  if (input.isPressed('ArrowUp') || input.isPressed('KeyW')) thrust += 1;
  if (input.isPressed('ArrowDown') || input.isPressed('KeyS')) thrust -= 1;

  p.thrusting = thrust !== 0;

  if (thrust !== 0) {
    const ax = Math.cos(p.angle) * thrust * PLAYER_ACCEL;
    const ay = Math.sin(p.angle) * thrust * PLAYER_ACCEL;
    p.vx += ax * dt;
    p.vy += ay * dt;
  }

  const damp = Math.exp(-PLAYER_DAMPING * dt);
  p.vx *= damp;
  p.vy *= damp;

  const speed = Math.hypot(p.vx, p.vy);
  if (speed > PLAYER_MAX_SPEED) {
    p.vx = (p.vx / speed) * PLAYER_MAX_SPEED;
    p.vy = (p.vy / speed) * PLAYER_MAX_SPEED;
  }

  p.x += p.vx * dt;
  p.y += p.vy * dt;

  p.x = clamp(p.x, ARENA_MARGIN, state.arenaWidth - ARENA_MARGIN);
  p.y = clamp(p.y, ARENA_MARGIN, state.arenaHeight - ARENA_MARGIN);

  if (p.fireCooldown > 0) p.fireCooldown -= dt;
  if ((input.isPressed('Space') || input.isPressed('KeyJ')) && p.fireCooldown <= 0) {
    firePlayerBullet(state, p);
    p.fireCooldown = PLAYER_FIRE_COOLDOWN;
    audio.play('shoot');
  }
}

function firePlayerBullet(state, player) {
  const noseX = player.x + Math.cos(player.angle) * 20;
  const noseY = player.y + Math.sin(player.angle) * 20;
  const vx = Math.cos(player.angle) * BULLET_SPEED;
  const vy = Math.sin(player.angle) * BULLET_SPEED;

  let target = null;
  let bestDist = BULLET_ACQUIRE_RADIUS * BULLET_ACQUIRE_RADIUS;
  for (const e of state.enemies) {
    const d2 = dist2(noseX, noseY, e.x, e.y);
    if (d2 < bestDist) {
      bestDist = d2;
      target = e;
    }
  }

  state.bullets.push({
    id: state.nextBulletId++,
    x: noseX,
    y: noseY,
    vx,
    vy,
    angle: player.angle,
    radius: BULLET_RADIUS,
    life: BULLET_LIFETIME,
    target,
    trail: []
  });
}

export function updateBullets(state, dt) {
  for (let i = state.bullets.length - 1; i >= 0; i--) {
    const b = state.bullets[i];
    b.life -= dt;
    if (b.life <= 0) { state.bullets.splice(i, 1); continue; }

    b.trail.unshift({ x: b.x, y: b.y, alpha: 1 });
    if (b.trail.length > 8) b.trail.pop();
    for (const t of b.trail) t.alpha *= 0.85;

    if (b.target && !b.target.dead) {
      const desired = angleTo(b.x, b.y, b.target.x, b.target.y);
      const current = Math.atan2(b.vy, b.vx);
      const diff = angleDiff(current, desired);
      const maxTurn = BULLET_TURN_RATE * dt;
      const turn = clamp(diff, -maxTurn, maxTurn);
      const newAngle = current + turn;
      b.vx = Math.cos(newAngle) * BULLET_SPEED;
      b.vy = Math.sin(newAngle) * BULLET_SPEED;
      b.angle = newAngle;
    } else {
      b.target = null;
    }

    b.x += b.vx * dt;
    b.y += b.vy * dt;

    if (b.x < -50 || b.x > state.arenaWidth + 50 || b.y < -50 || b.y > state.arenaHeight + 50) {
      state.bullets.splice(i, 1);
    }
  }
}

export function updateEnemies(state, dt, audio) {
  for (let i = state.enemies.length - 1; i >= 0; i--) {
    const e = state.enemies[i];
    if (e.dead) { state.enemies.splice(i, 1); continue; }

    switch (e.type) {
      case 'fighter': updateFighter(e, dt); break;
      case 'drifter': updateDrifter(e, dt); break;
      case 'shooter': updateShooter(e, state, dt, audio); break;
    }

    e.x = clamp(e.x, ARENA_MARGIN, state.arenaWidth - ARENA_MARGIN);
    e.y = clamp(e.y, ARENA_MARGIN, state.arenaHeight - ARENA_MARGIN);
  }
}

function updateFighter(e, dt) {
  e.x += Math.cos(e.dir) * e.speed * dt;
  e.y += Math.sin(e.dir) * e.speed * dt;
}

function updateDrifter(e, dt) {
  e.orbitAngle += e.orbitSpeed * dt;
  e.x = e.spawnX + Math.cos(e.orbitAngle) * e.orbitRadius;
  e.y = e.spawnY + Math.sin(e.orbitAngle) * e.orbitRadius;
}

function updateShooter(e, state, dt, audio) {
  const dx = state.player.x - e.x;
  const dy = state.player.y - e.y;
  const dist = Math.hypot(dx, dy);
  if (dist > 300) {
    e.x += (dx / dist) * e.speed * dt;
    e.y += (dy / dist) * e.speed * dt;
  }
  e.fireTimer -= dt;
  if (e.fireTimer <= 0 && dist < 600) {
    fireEnemyBullet(state, e, state.player);
    e.fireTimer = 2 + Math.random() * 1.5;
    audio.play('enemyShoot');
  }
}

function fireEnemyBullet(state, enemy, target) {
  const angle = angleTo(enemy.x, enemy.y, target.x, target.y);
  state.enemyBullets.push({
    id: state.nextBulletId++,
    x: enemy.x,
    y: enemy.y,
    vx: Math.cos(angle) * ENEMY_BULLET_SPEED,
    vy: Math.sin(angle) * ENEMY_BULLET_SPEED,
    radius: ENEMY_BULLET_RADIUS,
    life: ENEMY_BULLET_LIFETIME
  });
}

export function updateEnemyBullets(state, dt) {
  for (let i = state.enemyBullets.length - 1; i >= 0; i--) {
    const b = state.enemyBullets[i];
    b.life -= dt;
    if (b.life <= 0) { state.enemyBullets.splice(i, 1); continue; }
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    if (b.x < -50 || b.x > state.arenaWidth + 50 || b.y < -50 || b.y > state.arenaHeight + 50) {
      state.enemyBullets.splice(i, 1);
    }
  }
}

export function updateParticles(state, dt) {
  for (let i = state.particles.length - 1; i >= 0; i--) {
    const p = state.particles[i];
    p.life -= dt;
    if (p.life <= 0) { state.particles.splice(i, 1); continue; }
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vx *= 0.98;
    p.vy *= 0.98;
    p.alpha = p.life / p.maxLife;
  }
}

export function updateStars(state, dt) {
  const px = state.player ? state.player.x : state.arenaWidth / 2;
  const py = state.player ? state.player.y : state.arenaHeight / 2;
  for (const s of state.stars) {
    const factor = (s.layer + 1) * 0.15;
    s.x -= (state.player?.vx || 0) * factor * dt;
    s.y -= (state.player?.vy || 0) * factor * dt;
    if (s.x < 0) s.x += state.arenaWidth;
    if (s.x >= state.arenaWidth) s.x -= state.arenaWidth;
    if (s.y < 0) s.y += state.arenaHeight;
    if (s.y >= state.arenaHeight) s.y -= state.arenaHeight;
  }
}

export function spawnWave(state) {
  const count = 3 + state.wave * 2 + randInt(0, 2);
  for (let i = 0; i < count; i++) {
    const type = randInt(0, 2) === 0 ? 'fighter' : (randInt(0, 1) === 0 ? 'drifter' : 'shooter');
    const def = ENEMY_TYPES[type];
    const side = randInt(0, 3);
    let x, y;
    if (side === 0) { x = rand(0, state.arenaWidth); y = -def.radius - 10; }
    else if (side === 1) { x = state.arenaWidth + def.radius + 10; y = rand(0, state.arenaHeight); }
    else if (side === 2) { x = rand(0, state.arenaWidth); y = state.arenaHeight + def.radius + 10; }
    else { x = -def.radius - 10; y = rand(0, state.arenaHeight); }

    const enemy = {
      id: state.nextEnemyId++,
      type,
      x,
      y,
      radius: def.radius,
      health: def.health,
      maxHealth: def.health,
      speed: def.speed,
      color: def.color,
      score: def.score,
      shape: def.shape,
      dead: false,
      dir: rand(0, Math.PI * 2),
      orbitAngle: rand(0, Math.PI * 2),
      orbitSpeed: rand(0.5, 1.5),
      orbitRadius: rand(40, 120),
      spawnX: x,
      spawnY: y,
      fireTimer: rand(1, 3)
    };
    state.enemies.push(enemy);
  }
}

function randInt(min, max) { return Math.floor(Math.random() * (max - min + 1)) + min; }
function rand(min, max) { return Math.random() * (max - min) + min; }