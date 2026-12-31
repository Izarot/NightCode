const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

// --- CONFIG ---
const LOGICAL_W = 1280;
const LOGICAL_H = 720;
const TILE = 32;
const COLS = LOGICAL_W / TILE;
const ROWS = LOGICAL_H / TILE;

// Palette
const C_BG = '#0a0a20';
const C_WALL = '#2a2a4a';
const C_FLOOR = '#1a1a3a';
const C_PLAYER = '#00ffff';
const C_ENEMY = '#ff00ff';
const C_UI = '#00ff00';
const C_ACCENT = '#ff00ff';

// --- STATE ---
let width, height, scale;
let lastTime = 0;
let gameRunning = true;
let timer = 0;
let roomsCleared = 0;
let highScore = 0;
let currentRoomIndex = 0;

const keys = {};
window.addEventListener('keydown', e => keys[e.code] = true);
window.addEventListener('keyup', e => keys[e.code] = false);

// --- AUDIO ---
const AudioCtx = window.AudioContext || window.webkitAudioContext;
const audioCtx = new AudioCtx();

function playSound(type) {
    if (audioCtx.state === 'suspended') audioCtx.resume();
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    const now = audioCtx.currentTime;
    if (type === 'shoot') { osc.type = 'square'; osc.frequency.setValueAtTime(400, now); osc.frequency.exponentialRampToValueAtTime(100, now + 0.1); gain.gain.setValueAtTime(0.1, now); gain.gain.exponentialRampToValueAtTime(0.01, now + 0.1); osc.start(now); osc.stop(now + 0.1); }
    else if (type === 'hit') { osc.type = 'sawtooth'; osc.frequency.setValueAtTime(100, now); osc.frequency.exponentialRampToValueAtTime(50, now + 0.1); gain.gain.setValueAtTime(0.2, now); gain.gain.exponentialRampToValueAtTime(0.01, now + 0.1); osc.start(now); osc.stop(now + 0.1); }
    else if (type === 'door') { osc.type = 'sine'; osc.frequency.setValueAtTime(600, now); osc.frequency.linearRampToValueAtTime(1200, now + 0.1); gain.gain.setValueAtTime(0.1, now); gain.gain.linearRampToValueAtTime(0, now + 0.1); osc.start(now); osc.stop(now + 0.1); }
    else if (type === 'die') { osc.type = 'sawtooth'; osc.frequency.setValueAtTime(200, now); osc.frequency.linearRampToValueAtTime(50, now + 0.5); gain.gain.setValueAtTime(0.3, now); gain.gain.linearRampToValueAtTime(0, now + 0.5); osc.start(now); osc.stop(now + 0.5); }
}

// --- SAVE SYSTEM ---
function loadSave() {
    try {
        const data = JSON.parse(localStorage.getItem('dungeonScreen_save'));
        if (data) {
            highScore = data.highScore || 0;
            roomsCleared = data.roomsCleared || 0;
        }
    } catch (e) {}
}

function saveGame() {
    localStorage.setItem('dungeonScreen_save', JSON.stringify({ highScore, roomsCleared }));
}

// --- ENTITIES ---
class Player {
    constructor() {
        this.x = TILE * 2;
        this.y = TILE * 2;
        this.vx = 0;
        this.vy = 0;
        this.w = 24;
        this.h = 24;
        this.hp = 60;
        this.maxHp = 60;
        this.cooldown = 0;
        this.dir = 'down';
    }

    update(room) {
        const acc = 0.4;
        const friction = 0.25;
        const maxSpd = 5;
        let ax = 0, ay = 0;

        if (keys['KeyW'] || keys['ArrowUp']) ay = -acc;
        if (keys['KeyS'] || keys['ArrowDown']) ay = acc;
        if (keys['KeyA'] || keys['ArrowLeft']) ax = -acc;
        if (keys['KeyD'] || keys['ArrowRight']) ax = acc;

        this.vx += ax;
        this.vy += ay;
        this.vx *= (1 - friction);
        this.vy *= (1 - friction);

        // Clamp
        if (Math.abs(this.vx) > maxSpd) this.vx = maxSpd * Math.sign(this.vx);
        if (Math.abs(this.vy) > maxSpd) this.vy = maxSpd * Math.sign(this.vy);

        // Direction for sprite
        if (Math.abs(this.vx) > Math.abs(this.vy)) this.dir = this.vx > 0 ? 'right' : 'left';
        else if (Math.abs(this.vy) > 0) this.dir = this.vy > 0 ? 'down' : 'up';

        // Collision X
        this.x += this.vx;
        if (this.checkCollision(room)) this.x -= this.vx;

        // Collision Y
        this.y += this.vy;
        if (this.checkCollision(room)) this.y -= this.vy;

        // Bounds
        this.x = Math.max(0, Math.min(LOGICAL_W - this.w, this.x));
        this.y = Math.max(0, Math.min(LOGICAL_H - this.h, this.y));

        if (this.cooldown > 0) this.cooldown--;

        if (keys['Space'] && this.cooldown === 0) {
            this.attack(room);
            this.cooldown = 20;
        }
    }

    checkCollision(room) {
        const left = Math.floor(this.x / TILE);
        const right = Math.floor((this.x + this.w - 1) / TILE);
        const top = Math.floor(this.y / TILE);
        const bottom = Math.floor((this.y + this.h - 1) / TILE);

        for (let ty = top; ty <= bottom; ty++) {
            for (let tx = left; tx <= right; tx++) {
                if (ty >= 0 && ty < ROWS && tx >= 0 && tx < COLS) {
                    if (room.map[ty][tx] === 1) return true;
                }
            }
        }
        return false;
    }

    attack(room) {
        playSound('shoot');
        projectiles.push(new Projectile(this.x + this.w/2, this.y + this.h/2, this.dir));
    }

    draw() {
        ctx.fillStyle = C_PLAYER;
        ctx.fillRect(this.x, this.y, this.w, this.h);
        // Eye
        ctx.fillStyle = '#000';
        if (this.dir === 'right') ctx.fillRect(this.x + 16, this.y + 8, 4, 4);
        if (this.dir === 'left') ctx.fillRect(this.x + 4, this.y + 8, 4, 4);
        if (this.dir === 'down') ctx.fillRect(this.x + 8, this.y + 16, 4, 4);
        if (this.dir === 'up') ctx.fillRect(this.x + 8, this.y + 4, 4, 4);
    }
}

class Enemy {
    constructor(x, y) {
        this.x = x;
        this.y = y;
        this.w = 24;
        this.h = 24;
        this.hp = 30;
        this.maxHp = 30;
        this.dir = 'down';
        this.timer = 0;
    }

    update(player, room) {
        const speed = 1.5;
        let dx = player.x - this.x;
        let dy = player.y - this.y;
        const dist = Math.sqrt(dx*dx + dy*dy);

        if (dist > 40) {
            dx /= dist; dy /= dist;
            this.x += dx * speed;
            this.y += dy * speed;
            if (this.checkCollision(room)) {
                this.x -= dx * speed;
                this.y -= dy * speed;
            }
        }

        if (Math.abs(dx) > Math.abs(dy)) this.dir = dx > 0 ? 'right' : 'left';
        else this.dir = dy > 0 ? 'down' : 'up';

        // Damage player
        if (dist < 30 && this.timer === 0) {
            player.hp -= 5;
            this.timer = 60;
            playSound('hit');
            // Knockback player
            player.x -= dx * 20;
            player.y -= dy * 20;
        }
        if (this.timer > 0) this.timer--;
    }

    checkCollision(room) {
        const left = Math.floor(this.x / TILE);
        const right = Math.floor((this.x + this.w - 1) / TILE);
        const top = Math.floor(this.y / TILE);
        const bottom = Math.floor((this.y + this.h - 1) / TILE);
        for (let ty = top; ty <= bottom; ty++) {
            for (let tx = left; tx <= right; tx++) {
                if (ty >= 0 && ty < ROWS && tx >= 0 && tx < COLS) {
                    if (room.map[ty][tx] === 1) return true;
                }
            }
        }
        return false;
    }

    draw() {
        ctx.fillStyle = C_ENEMY;
        ctx.fillRect(this.x, this.y, this.w, this.h);
        ctx.fillStyle = '#fff';
        ctx.fillRect(this.x + 8, this.y + 8, 4, 4);
        ctx.fillRect(this.x + 16, this.y + 8, 4, 4);
    }
}

class Projectile {
    constructor(x, y, dir) {
        this.x = x;
        this.y = y;
        this.w = 6;
        this.h = 6;
        this.dir = dir;
        this.life = 60;
        const spd = 8;
        if (dir === 'right') this.vx = spd;
        if (dir === 'left') this.vx = -spd;
        if (dir === 'down') this.vy = spd;
        if (dir === 'up') this.vy = -spd;
    }
    update(room) {
        this.x += this.vx;
        this.y += this.vy;
        this.life--;
        // Wall collision
        const tx = Math.floor(this.x / TILE);
        const ty = Math.floor(this.y / TILE);
        if (tx < 0 || tx >= COLS || ty < 0 || ty >= ROWS || room.map[ty][tx] === 1) this.life = 0;
    }
    draw() {
        ctx.fillStyle = '#ffff00';
        ctx.fillRect(this.x, this.y, this.w, this.h);
    }
}

// --- ROOMS ---
function generateRoom(index) {
    const map = [];
    for (let y = 0; y < ROWS; y++) {
        map.push([]);
        for (let x = 0; x < COLS; x++) {
            // Border walls
            if (x === 0 || x === COLS-1 || y === 0 || y === ROWS-1) map[y][x] = 1;
            else map[y][x] = 0;
        }
    }
    // Some internal walls
    for (let i = 0; i < 10 + index; i++) {
        const rx = Math.floor(Math.random() * (COLS-2)) + 1;
        const ry = Math.floor(Math.random() * (ROWS-2)) + 1;
        map[ry][rx] = 1;
    }
    return { map };
}

let room = generateRoom(0);
let player = new Player();
let enemies = [];
let projectiles = [];

function spawnEnemies(count) {
    enemies = [];
    for (let i = 0; i < count; i++) {
        let ex, ey;
        do {
            ex = Math.floor(Math.random() * (COLS-2)) * TILE + TILE;
            ey = Math.floor(Math.random() * (ROWS-2)) * TILE + TILE;
        } while (room.map[Math.floor(ey/TILE)][Math.floor(ex/TILE)] === 1);
        enemies.push(new Enemy(ex, ey));
    }
}

// --- INIT ---
function resize() {
    const dpr = window.devicePixelRatio || 1;
    const rect = document.body.getBoundingClientRect();
    const maxW = Math.min(window.innerWidth, 1600);
    const maxH = Math.min(window.innerHeight, 900);
    
    // Calculate scale to fit
    const scaleW = maxW / LOGICAL_W;
    const scaleH = maxH / LOGICAL_H;
    scale = Math.min(scaleW, scaleH, 1);
    
    width = LOGICAL_W * scale;
    height = LOGICAL_H * scale;
    
    canvas.width = LOGICAL_W;
    canvas.height = LOGICAL_H;
    canvas.style.width = width + 'px';
    canvas.style.height = height + 'px';
}

window.addEventListener('resize', resize);
resize();
loadSave();
spawnEnemies(3);

// --- MAIN LOOP ---
function loop(timestamp) {
    if (!gameRunning) return;
    const dt = timestamp - lastTime;
    lastTime = timestamp;

    // Update Timer
    timer += dt / 1000;

    player.update(room);

    // Update Projectiles
    for (let i = projectiles.length - 1; i >= 0; i--) {
        projectiles[i].update(room);
        if (projectiles[i].life <= 0) projectiles.splice(i, 1);
    }

    // Update Enemies
    for (let e of enemies) {
        e.update(player, room);
        // Projectile hits enemy
        for (let p of projectiles) {
            if (p.x > e.x && p.x < e.x + e.w && p.y > e.y && p.y < e.y + e.h) {
                e.hp -= 10;
                p.life = 0;
                if (e.hp <= 0) {
                    playSound('hit');
                    const idx = enemies.indexOf(e);
                    if (idx > -1) enemies.splice(idx, 1);
                    roomsCleared++;
                    if (roomsCleared > highScore) highScore = roomsCleared;
                    saveGame();
                }
            }
        }
    }

    // Room Clear
    if (enemies.length === 0) {
        playSound('door');
        currentRoomIndex++;
        room = generateRoom(currentRoomIndex);
        player.x = TILE * 2;
        player.y = TILE * 2;
        spawnEnemies(3 + currentRoomIndex);
    }

    // Game Over
    if (player.hp <= 0) {
        playSound('die');
        gameRunning = false;
        setTimeout(() => {
            alert('Game Over! Rooms Cleared: ' + roomsCleared);
            location.reload();
        }, 100);
    }

    // --- RENDER ---
    ctx.fillStyle = C_BG;
    ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);

    // Draw Map
    for (let y = 0; y < ROWS; y++) {
        for (let x = 0; x < COLS; x++) {
            if (room.map[y][x] === 1) {
                ctx.fillStyle = C_WALL;
                ctx.fillRect(x * TILE, y * TILE, TILE, TILE);
                ctx.strokeStyle = C_ACCENT;
                ctx.strokeRect(x * TILE, y * TILE, TILE, TILE);
            } else {
                ctx.fillStyle = C_FLOOR;
                ctx.fillRect(x * TILE, y * TILE, TILE, TILE);
            }
        }
    }

    // Draw Entities
    for (let p of projectiles) p.draw();
    for (let e of enemies) e.draw();
    player.draw();

    // --- UI ---
    ctx.fillStyle = 'rgba(0,0,0,0.5)';
    ctx.fillRect(0, 0, 220, 80);
    ctx.strokeStyle = C_UI;
    ctx.strokeRect(0, 0, 220, 80);
    ctx.fillStyle = C_UI;
    ctx.font = '16px monospace';
    ctx.fillText('HP: ' + player.hp + '/' + player.maxHp, 10, 25);
    ctx.fillText('ROOM: ' + (currentRoomIndex + 1), 10, 50);
    ctx.fillText('TIME: ' + Math.floor(timer), 10, 75);

    // Top Right High Score
    ctx.fillStyle = C_UI;
    ctx.textAlign = 'right';
    ctx.fillText('BEST: ' + highScore, LOGICAL_W - 10, 25);
    ctx.textAlign = 'left';

    requestAnimationFrame(loop);
}

requestAnimationFrame(loop);
