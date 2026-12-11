import { Input } from './input.js';
import { GameState, resetGame } from './state.js';
import { updatePlayer, updateBullets, updateEnemies, updateEnemyBullets, updateParticles, updateStars, spawnWave } from './entities.js';
import { checkCollisions } from './collision.js';
import { drawEverything } from './render.js';
import { Audio } from './audio.js';
import { clamp, lerp } from './utils.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

let lastTime = 0;
let accumulator = 0;
const FIXED_DT = 1 / 60;
const MAX_FRAME_TIME = 0.05;

const state = new GameState();
const input = new Input();
const audio = new Audio();

function resize() {
  const dpr = window.devicePixelRatio || 1;
  const width = window.innerWidth;
  const height = window.innerHeight;
  canvas.width = width * dpr;
  canvas.height = height * dpr;
  canvas.style.width = width + 'px';
  canvas.style.height = height + 'px';
  ctx.scale(dpr, dpr);
  state.screenWidth = width;
  state.screenHeight = height;
  state.arenaWidth = 1280;
  state.arenaHeight = 720;
  state.scale = Math.min(width / state.arenaWidth, height / state.arenaHeight);
  state.offsetX = (width - state.arenaWidth * state.scale) / 2;
  state.offsetY = (height - state.arenaHeight * state.scale) / 2;
}
window.addEventListener('resize', resize);
resize();

function gameLoop(time) {
  const dt = Math.min((time - lastTime) / 1000, MAX_FRAME_TIME);
  lastTime = time;
  accumulator += dt;

  while (accumulator >= FIXED_DT) {
    fixedUpdate(FIXED_DT);
    accumulator -= FIXED_DT;
  }

  const alpha = accumulator / FIXED_DT;
  render(alpha);
  requestAnimationFrame(gameLoop);
}

function fixedUpdate(dt) {
  if (state.paused) return;

  if (state.gameOver) {
    if (input.isPressed('Space') || input.isPressed('KeyJ')) {
      resetGame(state);
      audio.play('start');
    }
    return;
  }

  if (state.waveTransition > 0) {
    state.waveTransition -= dt;
    if (state.waveTransition <= 0) {
      spawnWave(state);
    }
  }

  updatePlayer(state, input, dt, audio);
  updateBullets(state, dt);
  updateEnemies(state, dt, audio);
  updateEnemyBullets(state, dt);
  updateParticles(state, dt);
  updateStars(state, dt);
  checkCollisions(state, audio);

  if (state.screenShake > 0) state.screenShake = Math.max(0, state.screenShake - dt * 15);
  if (state.damageFlash > 0) state.damageFlash = Math.max(0, state.damageFlash - dt * 3);
  if (state.invulnTimer > 0) state.invulnTimer -= dt;

  if (state.enemies.length === 0 && state.waveTransition <= 0) {
    state.wave++;
    state.waveTransition = 2.5;
    state.waveMessage = `WAVE ${state.wave}`;
    state.waveMessageTimer = 2.5;
    audio.play('wave');
  }
  if (state.waveMessageTimer > 0) state.waveMessageTimer -= dt;
}

function render(alpha) {
  const shakeX = state.screenShake > 0 ? (Math.random() - 0.5) * state.screenShake * 10 : 0;
  const shakeY = state.screenShake > 0 ? (Math.random() - 0.5) * state.screenShake * 10 : 0;

  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, state.screenWidth, state.screenHeight);

  ctx.save();
  ctx.translate(state.offsetX + shakeX, state.offsetY + shakeY);
  ctx.scale(state.scale, state.scale);

  drawEverything(ctx, state, alpha);

  ctx.restore();
}

requestAnimationFrame(gameLoop);