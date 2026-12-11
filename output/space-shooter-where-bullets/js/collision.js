import { dist2 } from './utils.js';

export function checkCollisions(state, audio) {
  const p = state.player;
  if (!p) return;

  for (let i = state.bullets.length - 1; i >= 0; i--) {
    const b = state.bullets[i];
    for (let j = state.enemies.length - 1; j >= 0; j--) {
      const e = state.enemies[j];
      if (e.dead) continue;
      if (dist2(b.x, b.y, e.x, e.y) < (b.radius + e.radius) ** 2) {
        e.health--;
        if (e.health <= 0) {
          e.dead = true;
          state.score += e.score;
          if (state.score > state.highScore) {
            state.highScore = state.score;
            localStorage.setItem('neonVoidHighScore', state.highScore.toString());
          }
          spawnExplosion(state, e.x, e.y, e.color, 20);
          audio.play('explosion');
        } else {
          spawnHitParticles(state, b.x, b.y, e.color, 5);
          audio.play('hit');
        }
        state.bullets.splice(i, 1);
        break;
      }
    }
  }

  if (state.invulnTimer <= 0) {
    for (const e of state.enemies) {
      if (e.dead) continue;
      if (dist2(p.x, p.y, e.x, e.y) < (p.radius + e.radius) ** 2) {
        e.dead = true;
        damagePlayer(state, audio);
        spawnExplosion(state, e.x, e.y, e.color, 15);
        break;
      }
    }

    for (let i = state.enemyBullets.length - 1; i >= 0; i--) {
      const b = state.enemyBullets[i];
      if (dist2(p.x, p.y, b.x, b.y) < (p.radius + b.radius) ** 2) {
        state.enemyBullets.splice(i, 1);
        damagePlayer(state, audio);
        spawnHitParticles(state, p.x, p.y, '#ff3344', 8);
        break;
      }
    }
  }
}

function damagePlayer(state, audio) {
  const p = state.player;
  p.health -= 25;
  state.screenShake = 1;
  state.damageFlash = 1;
  state.invulnTimer = 2;
  audio.play('damage');
  if (p.health <= 0) {
    p.health = 0;
    state.gameOver = true;
    spawnExplosion(state, p.x, p.y, '#00ffff', 40);
    audio.play('gameOver');
  }
}

function spawnExplosion(state, x, y, color, count) {
  for (let i = 0; i < count; i++) {
    const angle = Math.random() * Math.PI * 2;
    const speed = rand(30, 180);
    state.particles.push({
      id: state.nextParticleId++,
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      radius: rand(1.5, 4),
      color,
      life: rand(0.3, 1.2),
      maxLife: 1.2,
      alpha: 1
    });
  }
}

function spawnHitParticles(state, x, y, color, count) {
  for (let i = 0; i < count; i++) {
    const angle = Math.random() * Math.PI * 2;
    const speed = rand(20, 80);
    state.particles.push({
      id: state.nextParticleId++,
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      radius: rand(1, 2.5),
      color,
      life: rand(0.2, 0.5),
      maxLife: 0.5,
      alpha: 1
    });
  }
}

function rand(min, max) { return Math.random() * (max - min) + min; }