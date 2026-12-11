import { lerp } from './utils.js';

export function drawEverything(ctx, state, alpha) {
  drawStars(ctx, state);
  drawArenaBorder(ctx, state);

  for (const b of state.bullets) drawBullet(ctx, b, alpha);
  for (const b of state.enemyBullets) drawEnemyBullet(ctx, b);
  for (const e of state.enemies) if (!e.dead) drawEnemy(ctx, e, alpha);
  for (const p of state.particles) drawParticle(ctx, p);
  if (state.player) drawPlayer(ctx, state.player, alpha);

  drawHUD(ctx, state);
  drawCrosshair(ctx, state);
  if (state.waveMessageTimer > 0) drawWaveMessage(ctx, state);
  if (state.gameOver) drawGameOver(ctx, state);
  if (state.damageFlash > 0) drawDamageFlash(ctx, state);
}

function drawStars(ctx, state) {
  for (const s of state.stars) {
    const alpha = 0.3 + s.brightness * 0.7;
    ctx.fillStyle = `rgba(255,255,255,${alpha})`;
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.size * (s.layer + 1) * 0.5, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawArenaBorder(ctx, state) {
  ctx.strokeStyle = 'rgba(0, 255, 255, 0.3)';
  ctx.lineWidth = 2;
  ctx.strokeRect(ARENA_MARGIN, ARENA_MARGIN, state.arenaWidth - 2 * ARENA_MARGIN, state.arenaHeight - 2 * ARENA_MARGIN);
  ctx.strokeStyle = 'rgba(0, 255, 255, 0.1)';
  ctx.lineWidth = 1;
  for (let i = 0; i < 10; i++) {
    const x = ARENA_MARGIN + (state.arenaWidth - 2 * ARENA_MARGIN) * i / 9;
    ctx.beginPath(); ctx.moveTo(x, ARENA_MARGIN); ctx.lineTo(x, state.arenaHeight - ARENA_MARGIN); ctx.stroke();
    const y = ARENA_MARGIN + (state.arenaHeight - 2 * ARENA_MARGIN) * i / 9;
    ctx.beginPath(); ctx.moveTo(ARENA_MARGIN, y); ctx.lineTo(state.arenaWidth - ARENA_MARGIN, y); ctx.stroke();
  }
}

const ARENA_MARGIN = 40;

function drawPlayer(ctx, p, alpha) {
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.rotate(p.angle);

  if (p.thrusting && Math.random() < 0.7) {
    const flameLen = 15 + Math.random() * 10;
    ctx.fillStyle = `rgba(255, ${150 + Math.random() * 100}, 0, 0.9)`;
    ctx.beginPath();
    ctx.moveTo(-12, -4);
    ctx.lineTo(-12 - flameLen, 0);
    ctx.lineTo(-12, 4);
    ctx.closePath();
    ctx.fill();
 ctx.fill();
  }

  ctx.fillStyle = '#00ffff';
  ctx.beginPath();
  ctx.moveTo(14, 0);
  ctx.lineTo(-10, -8);
  ctx.lineTo(-6, 0);
  ctx.lineTo(-10, 8);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = 'rgba(0, 255, 255, 0.8)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(14, 0);
  ctx.lineTo(-10, -8);
  ctx.lineTo(-6, 0);
  ctx.lineTo(-10, 8);
  ctx.closePath();
  ctx.stroke();

  const hpRatio = p.health / p.maxHealth;
  ctx.fillStyle = hpRatio > 0.5 ? '#00ff88' : hpRatio > 0.25 ? '#ffaa00' : '#ff3344';
  ctx.fillRect(-12, -16, 24 * hpRatio, 3);
  ctx.strokeStyle = 'rgba(255,255,255,0.5)';
  ctx.lineWidth = 0.5;
  ctx.strokeRect(-12, -16, 24, 3);

  ctx.restore();
}

function drawBullet(ctx, b, alpha) {
  const x = b.x + (b.vx * alpha);
  const y = b.y + (b.vy * alpha);

  for (const t of b.trail) {
    ctx.fillStyle = `rgba(0, 255, 255, ${t.alpha * 0.6})`;
    ctx.beginPath();
    ctx.arc(t.x, t.y, b.radius * t.alpha * 0.7, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(b.angle);

  const grad = ctx.createRadialGradient(0, 0, 0, 0, 0, b.radius * 2);
  grad.addColorStop(0, 'rgba(255,255,255,1)');
  grad.addColorStop(0.3, 'rgba(0,255,255,1)');
  grad.addColorStop(1, 'rgba(0,100,255,0)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(0, 0, b.radius * 2, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#00ffff';
  ctx.beginPath();
  ctx.arc(0, 0, b.radius, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

function drawEnemyBullet(ctx, b) {
  ctx.save();
  ctx.translate(b.x, b.y);

  const grad = ctx.createRadialGradient(0, 0, 0, 0, 0, b.radius * 2);
  grad.addColorStop(0, 'rgba(255,255,255,1)');
  grad.addColorStop(0.4, 'rgba(255,50,50,1)');
  grad.addColorStop(1, 'rgba(150,0,0,0)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(0, 0, b.radius * 2.5, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#ff3344';
  ctx.beginPath();
  ctx.arc(0, 0, b.radius, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

function drawEnemy(ctx, e, alpha) {
  ctx.save();
  ctx.translate(e.x, e.y);

  if (e.type === 'drifter') {
    ctx.rotate(e.orbitAngle);
  }

  const hpRatio = e.health / e.maxHealth;
  const pulse = 1 + Math.sin(Date.now() * 0.005 + e.id) * 0.05;

  ctx.fillStyle = e.color;
  ctx.strokeStyle = '#fff';
  ctx.lineWidth = 2;

  switch (e.shape) {
    case 'diamond': {
      const r = e.radius * pulse;
      ctx.beginPath();
      ctx.moveTo(r, 0);
      ctx.lineTo(0, -r);
      ctx.lineTo(-r, 0);
      ctx.lineTo(0, r);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      break;
    }
    case 'circle': {
      const r = e.radius * pulse;
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      break;
    }
    case 'triangle': {
      const r = e.radius * pulse;
      ctx.beginPath();
      ctx.moveTo(0, -r);
      ctx.lineTo(r * 0.866, r * 0.5);
      ctx.lineTo(-r * 0.866, r * 0.5);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      break;
    }
  }

  if (hpRatio < 1) {
    ctx.fillStyle = 'rgba(0,0,0,0.5)';
    ctx.fillRect(-e.radius, -e.radius - 8, e.radius * 2 * hpRatio, 4);
    ctx.strokeStyle = 'rgba(255,255,255,0.5)';
    ctx.lineWidth = 1;
    ctx.strokeRect(-e.radius, -e.radius - 8, e.radius * 2, 4);
  }

  ctx.restore();
}

function drawParticle(ctx, p) {
  ctx.globalAlpha = p.alpha;
  ctx.fillStyle = p.color;
  ctx.beginPath();
  ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;
}

function drawHUD(ctx, state) {
  ctx.save();
  ctx.scale(1 / state.scale, 1 / state.scale);
  ctx.translate(-state.offsetX / state.scale, -state.offsetY / state.scale);

  ctx.font = 'bold 24px Orbitron';
  ctx.fillStyle = '#00ffff';
  ctx.textAlign = 'left';
  ctx.fillText(`SCORE: ${state.score}`, 20, 40);

  ctx.fillStyle = '#ffaa00';
  ctx.fillText(`HIGH: ${state.highScore}`, 20, 70);

  ctx.fillStyle = '#00ff88';
  ctx.textAlign = 'right';
  ctx.fillText(`WAVE: ${state.wave}`, state.screenWidth - 20, 40);

  const p = state.player;
  if (p) {
    const barW = 200;
    const barH = 16;
    const x = (state.screenWidth - barW) / 2;
    const y = 20;
    ctx.fillStyle = 'rgba(0,0,0,0.7)';
    ctx.fillRect(x, y, barW, barH);
    const hpRatio = p.health / p.maxHealth;
    ctx.fillStyle = hpRatio > 0.5 ? '#00ff88' : hpRatio > 0.25 ? '#ffaa00' : '#ff3344';
    ctx.fillRect(x, y, barW * hpRatio, barH);
    ctx.strokeStyle = 'rgba(255,255,255,0.5)';
    ctx.lineWidth = 2;
    ctx.strokeRect(x, y, barW, barH);
    ctx.font = '12px Orbitron';
    ctx.fillStyle = '#fff';
    ctx.textAlign = 'center';
    ctx.fillText('SHIELD', state.screenWidth / 2, y + 12);
  }

  ctx.restore();
}

function drawCrosshair(ctx, state) {
  if (!state.player) return;
  const input = { mouse: { x: state.screenWidth / 2, y: state.screenHeight / 2 } };
  const mx = (input.mouse.x - state.offsetX) / state.scale;
  const my = (input.mouse.y - state.offsetY) / state.scale;

  ctx.save();
  ctx.translate(mx, my);
  ctx.strokeStyle = 'rgba(0, 255, 255, 0.6)';
  ctx.lineWidth = 1;
  const size = 12;
  ctx.beginPath();
  ctx.moveTo(-size, 0);
  ctx.lineTo(-6, 0);
  ctx.moveTo(size, 0);
  ctx.lineTo(6, 0);
  ctx.moveTo(0, -size);
  ctx.lineTo(0, -6);
  ctx.moveTo(0, size);
  ctx.lineTo(0, 6);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(0, 0, size + 4, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

function drawWaveMessage(ctx, state) {
  const alpha = Math.min(1, state.waveMessageTimer);
  ctx.save();
  ctx.scale(1 / state.scale, 1 / state.scale);
  ctx.translate(-state.offsetX / state.scale, -state.offsetY / state.scale);
  ctx.globalAlpha = alpha;
  ctx.font = 'bold 64px Orbitron';
  ctx.fillStyle = '#00ffff';
  ctx.textAlign = 'center';
  ctx.strokeStyle = '#000';
  ctx.lineWidth = 4;
  ctx.strokeText(state.waveMessage, state.screenWidth / 2, state.screenHeight / 2);
  ctx.fillText(state.waveMessage, state.screenWidth / 2, state.screenHeight / 2);
  ctx.restore();
}

function drawGameOver(ctx, state) {
  ctx.save();
  ctx.scale(1 / state.scale, 1 / state.scale);
  ctx.translate(-state.offsetX / state.scale, -state.offsetY / state.scale);

  ctx.fillStyle = 'rgba(0, 0, 0, 0.85)';
  ctx.fillRect(0, 0, state.screenWidth, state.screenHeight);

  ctx.font = 'bold 72px Orbitron';
  ctx.fillStyle = '#ff3344';
  ctx.textAlign = 'center';
  ctx.strokeStyle = '#000';
  ctx.lineWidth = 4;
  ctx.strokeText('GAME OVER', state.screenWidth / 2, state.screenHeight / 2 - 60);
  ctx.fillText('GAME OVER', state.screenWidth / 2, state.screenHeight / 2 - 60);

  ctx.font = '32px Orbitron';
  ctx.fillStyle = '#00ffff';
  ctx.fillText(`FINAL SCORE: ${state.score}`, state.screenWidth / 2, state.screenHeight / 2 + 20);

  ctx.font = '24px Orbitron';
  ctx.fillStyle = '#ffaa00';
  ctx.fillText(`HIGH SCORE: ${state.highScore}`, state.screenWidth / 2, state.screenHeight / 2 + 60);

  ctx.font = '18px Orbitron';
  ctx.fillStyle = '#888';
  ctx.fillText('PRESS SPACE OR J TO RESTART', state.screenWidth / 2, state.screenHeight / 2 + 110);

  ctx.restore();
}

function drawDamageFlash(ctx, state) {
  ctx.save();
  ctx.scale(1 / state.scale, 1 / state.scale);
  ctx.translate(-state.offsetX / state.scale, -state.offsetY / state.scale);
  ctx.globalAlpha = state.damageFlash * 0.4;
  ctx.fillStyle = '#ff3344';
  ctx.fillRect(0, 0, state.screenWidth, state.screenHeight);
  ctx.restore();
}
