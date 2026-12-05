import { Input } from './input.js';
import { Frog } from './frog.js';
import { LaneManager } from './lanes.js';
import { CoinManager } from './coins.js';
import { AudioManager } from './audio.js';
import { UI } from './ui.js';
import { Collision } from './collision.js';
import { drawBackground, drawGround, drawExit } from './assets.js';

const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

const GAME_WIDTH = 800;
const GAME_HEIGHT = 600;
const GROUND_Y = 480;
const LANE_Y_POSITIONS = [380, 320, 260];
const EXIT_X = 750;

let gameState = 'menu';
let score = 0;
let highScore = parseInt(localStorage.getItem('froggerHighScore') || '0', 10);
let lives = 3;
let level = 1;
let gameTime = 0;
let levelStartTime = 0;
let speedMultiplier = 1.0;
let lastTime = 0;
let animationId = null;

const input = new Input();
const audio = new AudioManager();
const frog = new Frog(50, GROUND_Y - 50);
const lanes = new LaneManager(LANE_Y_POSITIONS, GROUND_Y);
const coins = new CoinManager();
const ui = new UI(ctx, GAME_WIDTH, GAME_HEIGHT);
const collision = new Collision();

function resizeCanvas() {
  const container = document.getElementById('game-container');
  const rect = container.getBoundingClientRect();
  const scale = Math.min(rect.width / GAME_WIDTH, rect.height / GAME_HEIGHT) * 0.98;
  canvas.style.width = `${GAME_WIDTH * scale}px`;
  canvas.style.height = `${GAME_HEIGHT * scale}px`;
}

window.addEventListener('resize', resizeCanvas);
resizeCanvas();

function initLevel() {
  frog.reset(50, GROUND_Y - 50);
  lanes.init(level, speedMultiplier);
  coins.init(lanes.getLaneBounds());
  levelStartTime = performance.now();
}

function startGame() {
  gameState = 'playing';
  score = 0;
  lives = 3;
  level = 1;
  speedMultiplier = 1.0;
  gameTime = 0;
  document.getElementById('overlay').classList.add('hidden');
  initLevel();
  audio.playMusic();
}

function nextLevel() {
  level++;
  speedMultiplier *= 1.15;
  if (level % 3 === 0) speedMultiplier *= 1.1;
  initLevel();
  audio.playLevelUp();
}

function gameOver() {
  gameState = 'gameover';
  if (score > highScore) {
    highScore = score;
    localStorage.setItem('froggerHighScore', highScore.toString());
  }
  audio.stopMusic();
  audio.playGameOver();
  document.getElementById('overlay-title').textContent = 'GAME OVER';
  document.getElementById('overlay-message').textContent = `Final Score: ${score} | Best: ${highScore}\nPress SPACE to restart`;
  document.getElementById('overlay').classList.remove('hidden');
}

function winLevel() {
  const timeBonus = Math.max(0, Math.floor((30000 - (performance.now() - levelStartTime)) / 100));
  score += timeBonus + 500;
  audio.playWin();
  if (level >= 5) {
    gameState = 'victory';
    audio.stopMusic();
    if (score > highScore) {
      highScore = score;
      localStorage.setItem('froggerHighScore', highScore.toString());
    }
    document.getElementById('overlay-title').textContent = 'VICTORY!';
    document.getElementById('overlay-message').textContent = `You escaped! Score: ${score} | Best: ${highScore}\nPress SPACE to play again`;
    document.getElementById('overlay').classList.remove('hidden');
  } else {
    setTimeout(nextLevel, 1500);
  }
}

function update(dt) {
  if (gameState !== 'playing') return;

  gameTime += dt;
  
  if (input.isPressed('Jump') && frog.canJump) {
    frog.jump();
    audio.playJump();
  }

  const moveDir = (input.isPressed('Right') ? 1 : 0) - (input.isPressed('Left') ? 1 : 0);
  frog.setMoveDirection(moveDir);

  frog.update(dt, GROUND_Y);
  lanes.update(dt, speedMultiplier);
  coins.update(dt);

  const laneObstacles = lanes.getObstacles();
  if (collision.checkFrogObstacles(frog, laneObstacles)) {
    handleHit();
    return;
  }

  const collected = coins.checkCollection(frog);
  if (collected > 0) {
    score += collected * 10;
    audio.playCoin();
  }

  if (frog.x > EXIT_X) {
    winLevel();
    return;
  }

  if (frog.x < -50 || frog.y > GAME_HEIGHT + 100) {
    handleHit();
  }

  speedMultiplier = 1.0 + Math.floor(gameTime / 30000) * 0.1;
}

function handleHit() {
  lives--;
  audio.playHit();
  if (lives <= 0) {
    gameOver();
  } else {
    frog.reset(50, GROUND_Y - 50);
    lanes.resetPositions();
    speedMultiplier = Math.max(1.0, speedMultiplier * 0.8);
  }
}

function draw() {
  ctx.clearRect(0, 0, GAME_WIDTH, GAME_HEIGHT);
  
  drawBackground(ctx, GAME_WIDTH, GAME_HEIGHT, gameTime);
  drawGround(ctx, GAME_WIDTH, GROUND_Y);
  drawExit(ctx, EXIT_X, GROUND_Y - 80);
  
  lanes.draw(ctx);
  coins.draw(ctx);
  frog.draw(ctx);
  
  ui.drawHUD(score, highScore, lives, level, speedMultiplier, gameTime);
}

function gameLoop(timestamp) {
  const dt = Math.min(timestamp - lastTime, 50);
  lastTime = timestamp;

  update(dt);
  draw();

  animationId = requestAnimationFrame(gameLoop);
}

function handleKeyDown(e) {
  if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') {
    e.preventDefault();
    if (gameState === 'menu' || gameState === 'gameover' || gameState === 'victory') {
      startGame();
    }
  }
}

window.addEventListener('keydown', handleKeyDown);

document.getElementById('overlay').classList.remove('hidden');
document.getElementById('overlay-title').textContent = 'FROGGER: SPEED LANES';
document.getElementById('overlay-message').textContent = 'Press SPACE to start';
ui.drawHUD(0, highScore, 3, 1, 1.0, 0);

export { canvas, ctx, GAME_WIDTH, GAME_HEIGHT };
