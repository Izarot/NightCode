import { Renderer } from './renderer.js';
import { InputManager } from './input.js';
import { EntityManager } from './entity.js';
import { PhysicsSystem } from './physics.js';
import { Paddle } from './paddle.js';
import { Comet } from './comet.js';
import { Brick, createLevel } from './brick.js';
import { ParticlePool } from './particles.js';
import { Audio } from './audio.js';
import { HUD } from './hud.js';
import { CONFIG, COLORS } from './config.js';

const STATE = { BOOT:0, MENU:1, PLAYING:2, PAUSED:3, GAME_OVER:4, VICTORY:5 };
let state = STATE.BOOT;

const canvas = document.getElementById('game');
const renderer = new Renderer(canvas);
const input = new InputManager(canvas);
const entities = new EntityManager();
const physics = new PhysicsSystem();
const particles = new ParticlePool(2048);
const audio = new Audio();
const hud = new HUD(renderer, audio);

let paddle, comet, bricks = [], levelIndex = 0, score = 0, lives = 3, highScore = 0;
let gameTime = 0, lastTime = 0, accumulator = 0, fixedDt = 1/60;
let screenShake = { x:0, y:0, trauma:0 };

function init() {
  highScore = parseInt(localStorage.getItem('cometBreakerHighScore')) || 0;
  hud.setHighScore(highScore);
  state = STATE.MENU;
  requestAnimationFrame(gameLoop);
}

function startGame() {
  state = STATE.PLAYING;
  score = 0; lives = 3; levelIndex = 0; gameTime = 0;
  entities.clear(); particles.clear();
  spawnLevel();
  audio.resume();
}

function spawnLevel() {
  bricks = createLevel(levelIndex, entities, particles, audio);
  paddle = new Paddle(CONFIG.WIDTH/2, CONFIG.HEIGHT - 60, entities, input, audio, particles);
  comet = new Comet(paddle.x, paddle.y - 30, entities, paddle, bricks, particles, audio);
  entities.add(paddle); entities.add(comet);
  hud.resetLevel();
}

function nextLevel() {
  levelIndex++;
  if (levelIndex >= 10) { state = STATE.VICTORY; return; }
  spawnLevel();
}

function loseLife() {
  lives--;
  audio.play('lifeLost');
  screenShake.trauma = 1.0;
  if (lives <= 0) { state = STATE.GAME_OVER; checkHighScore(); }
  else { comet.reset(paddle); }
}

function checkHighScore() {
  if (score > highScore) {
    highScore = score;
    localStorage.setItem('cometBreakerHighScore', highScore);
    hud.setHighScore(highScore);
    hud.showNewHighScore();
  }
}

function gameLoop(timestamp) {
  const dt = Math.min((timestamp - lastTime) / 1000, 0.1);
  lastTime = timestamp;
  
  if (state === STATE.PLAYING) {
    gameTime += dt;
    accumulator += dt;
    while (accumulator >= fixedDt) {
      updateFixed(fixedDt);
      accumulator -= fixedDt;
    }
    const alpha = accumulator / fixedDt;
    render(alpha);
  } else {
    render(0);
  }
  requestAnimationFrame(gameLoop);
}

function updateFixed(dt) {
  input.update();
  entities.update(dt);
  physics.resolve(entities, dt);
  particles.update(dt);
  
  if (comet.state === 'active' && comet.y > CONFIG.HEIGHT + 50) loseLife();
  
  if (bricks.filter(b=>b.active && b.type!=='indestruct').length === 0) nextLevel();
  
  screenShake.trauma = Math.max(0, screenShake.trauma - dt * 2);
  screenShake.x = (Math.random()*2-1) * screenShake.trauma * screenShake.trauma * 10;
  screenShake.y = (Math.random()*2-1) * screenShake.trauma * screenShake.trauma * 10;
}

function render(alpha) {
  renderer.clear(COLORS.bg);
  renderer.save();
  renderer.translate(screenShake.x, screenShake.y);
  
  renderer.drawBackground(gameTime);
  entities.draw(renderer, alpha);
  particles.draw(renderer);
  
  renderer.restore();
  hud.draw(state, score, lives, gameTime, paddle, comet);
}

window.addEventListener('keydown', e => {
  if (e.code === 'Space' || e.code === 'Enter') {
    if (state === STATE.MENU || state === STATE.GAME_OVER || state === STATE.VICTORY) startGame();
    else if (state === STATE.PLAYING) comet.launch();
    else if (state === STATE.PAUSED) state = STATE.PLAYING;
  }
  if (e.code === 'Escape' && state === STATE.PLAYING) state = STATE.PAUSED;
});

init();