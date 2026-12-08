import { CanvasScaler } from './utils/CanvasScaler.js';
import { Keyboard } from './input/Keyboard.js';
import { Mouse } from './input/Mouse.js';
import { Touch } from './input/Touch.js';
import { Player } from './entities/Player.js';
import { Bullet } from './entities/Bullet.js';
import { Particle } from './entities/Particle.js';
import { WaveManager } from './game/WaveManager.js';
import { checkPlayerEnemyCollision, checkBulletEnemyCollision } from './game/Collision.js';
import { COLORS, COLOR_NAMES } from './game/ColorSystem.js';

const canvas = document.getElementById('game');
const scaler = new CanvasScaler(canvas, 960, 540);
const ctx = scaler.ctx;

const keyboard = new Keyboard();
const mouse = new Mouse(canvas);
const touch = new Touch(canvas);

const input = { keyboard, mouse, touch };

const world = { width: 960, height: 540 };

let player = new Player(world.width / 2, world.height / 2);
let bullets = [];
let particles = [];
let waveManager = new WaveManager();

let score = 0;
let highScore = parseInt(localStorage.getItem('chromaLockHighScore')) || 0;
let gameTime = 0;
let gameState = 'menu'; // menu, playing, gameover
let lastTime = 0;

const timerEl = document.getElementById('timer');
const colorEl = document.getElementById('current-color');
const healthEl = document.getElementById('health');
const scoreEl = document.getElementById('score');
const highscoreEl = document.getElementById('highscore');
const menuEl = document.getElementById('menu');
const gameoverEl = document.getElementById('gameover');
const finalScoreEl = document.getElementById('final-score');
const finalTimeEl = document.getElementById('final-time');
const startBtn = document.getElementById('start-btn');
const restartBtn = document.getElementById('restart-btn');

function startGame() {
    player = new Player(world.width / 2, world.height / 2);
    bullets = [];
    particles = [];
    waveManager = new WaveManager();
    score = 0;
    gameTime = 0;
    gameState = 'playing';
    menuEl.classList.add('hidden');
    gameoverEl.classList.add('hidden');
    updateHUD();
}

function endGame() {
    gameState = 'gameover';
    if (score > highScore) {
        highScore = score;
        localStorage.setItem('chromaLockHighScore', highScore);
    }
    finalScoreEl.textContent = `Score: ${score}`;
    finalTimeEl.textContent = `Time: ${formatTime(gameTime)}`;
    gameoverEl.classList.remove('hidden');
}

function formatTime(t) {
    const mins = Math.floor(t / 60).toString().padStart(2, '0');
    const secs = Math.floor(t % 60).toString().padStart(2, '0');
    const ms = Math.floor((t * 100) % 100).toString().padStart(2, '0');
    return `${mins}:${secs}.${ms}`;
}

function updateHUD() {
    timerEl.textContent = formatTime(gameTime);
    colorEl.textContent = COLOR_NAMES[player.colorIndex];
    colorEl.style.color = COLORS[player.colorIndex];
    healthEl.textContent = `HP: ${player.health}`;
    scoreEl.textContent = `Score: ${score}`;
    highscoreEl.textContent = `Best: ${highScore}`;
}

function spawnParticles(x, y, color, count = 12) {
    for (let i = 0; i < count; i++) {
        particles.push(new Particle(x, y, color));
    }
}

function gameLoop(timestamp) {
    const dt = Math.min((timestamp - lastTime) / 1000, 0.05);
    lastTime = timestamp;

    keyboard.clear();
    mouse.getWheel();

    if (gameState === 'playing') {
        gameTime += dt;

        // Player update
        const bulletData = player.update(dt, input, mouse, world);
        if (bulletData) {
            bullets.push(new Bullet(bulletData.pos, bulletData.dir, bulletData.colorIndex));
        }

        // Bullets update
        for (let i = bullets.length - 1; i >= 0; i--) {
            const bullet = bullets[i];
            const hit = bullet.update(dt, waveManager.getEnemies());
            if (hit) {
                if (hit.enemy) {
                    score += 10 * (hit.enemy.type === 'tank' ? 3 : hit.enemy.type === 'chameleon' ? 2 : 1);
                    spawnParticles(hit.pos.x, hit.pos.y, COLORS[bullet.colorIndex], 8);
                    // Check if enemy died
                    if (hit.enemy.health <= 0) {
                        const idx = waveManager.getEnemies().indexOf(hit.enemy);
                        if (idx >= 0) waveManager.removeEnemy(idx);
                        score += 50;
                        spawnParticles(hit.pos.x, hit.pos.y, COLORS[bullet.colorIndex], 20);
                    }
                }
                bullets.splice(i, 1);
            } else if (!bullet.alive) {
                bullets.splice(i, 1);
            }
        }

        // Wave manager update
        waveManager.update(dt, player.pos, world);

        // Player-enemy collision
        const hitEnemy = checkPlayerEnemyCollision(player, waveManager.getEnemies());
        if (hitEnemy) {
            const dead = player.takeDamage(hitEnemy.contactDamage);
            spawnParticles(player.pos.x, player.pos.y, '#ff3333', 5);
            if (dead) endGame();
        }

        // Particles update
        for (let i = particles.length - 1; i >= 0; i--) {
            if (!particles[i].update(dt)) particles.splice(i, 1);
        }

        updateHUD();
    }

    // Render
    scaler.clear();

    // Grid background
    ctx.save();
    ctx.strokeStyle = '#222';
    ctx.lineWidth = 1;
    for (let x = 0; x <= world.width; x += 40) {
        ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, world.height); ctx.stroke();
    }
    for (let y = 0; y <= world.height; y += 40) {
        ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(world.width, y); ctx.stroke();
    }
    ctx.restore();

    // Entities
    waveManager.getEnemies().forEach(e => e.draw(ctx));
    bullets.forEach(b => b.draw(ctx));
    particles.forEach(p => p.draw(ctx));
    player.draw(ctx);

    // Touch joystick visual
    if (touch.joystick.active) {
        ctx.save();
        ctx.globalAlpha = 0.3;
        ctx.beginPath();
        ctx.arc(touch.joystick.startX / scaler.scale, touch.joystick.startY / scaler.scale, 60 / scaler.scale, 0, Math.PI * 2);
        ctx.fillStyle = '#fff'; ctx.fill();
        ctx.beginPath();
        ctx.arc((touch.joystick.startX + touch.joystick.x) / scaler.scale, (touch.joystick.startY + touch.joystick.y) / scaler.scale, 30 / scaler.scale, 0, Math.PI * 2);
        ctx.fillStyle = '#888'; ctx.fill();
        ctx.restore();
    }

    requestAnimationFrame(gameLoop);
}

startBtn.addEventListener('click', startGame);
restartBtn.addEventListener('click', startGame);

requestAnimationFrame(gameLoop);
