// VOLT HARVEST - Core Game Engine
const CONFIG = {
    WORLD_W: 1024, WORLD_H: 1024, CELL_SIZE: 16,
    PLAYER_SPEED: 140, PLAYER_ACCEL: 300, FRICTION: 2.5,
    INTERACTION_RANGE: 32, EMITTER_CAPTURE_RADIUS: 8,
    START_EMITTER_SLOTS: 3, LEVEL_UP_COST: 100,
    STORM_MIN_DUR: 10, STORM_MAX_DUR: 20,
    AUTOSAVE_INTERVAL: 30000,
    COLORS: {
        BG_DARK: '#0a0a12', BG_SOIL: '#1a1a2e', GRID: '#2a2a4a',
        PLAYER_BODY: '#00ffff', PLAYER_HAT: '#ffee00', PLAYER_TOOL: '#ff8800',
        EMPTY_EMITTER: '#666688', CHARGED_EMITTER: '#00ffff', OVERCHARGED_EMITTER: '#bc13fe',
        BOLT_MAIN: '#ffffff', BOLT_GLOW: '#ffee00', BOLT_CORE: '#00ffff',
        STORM_CLOUD: '#3a0055', STORM_FLASH: '#ffffff',
        UI_PRIMARY: '#00ffff', UI_SECONDARY: '#bc13fe', UI_ACCENT: '#ffee00', UI_TEXT: '#e0e0ff',
        PARTICLE_SPARK: '#ffee00', PARTICLE_ENERGY: '#00ffff', RAIN: '#4488ff'
    }
};

// --- Utility & Math ---
const Utils = {
    clamp(v, min, max) { return Math.max(min, Math.min(max, v)); },
    lerp(a, b, t) { return a + (b - a) * t; },
    dist(x1, y1, x2, y2) { const dx = x2 - x1, dy = y2 - y1; return Math.sqrt(dx*dx + dy*dy); },
    distSq(x1, y1, x2, y2) { const dx = x2 - x1, dy = y2 - y1; return dx*dx + dy*dy; },
    angle(x1, y1, x2, y2) { return Math.atan2(y2 - y1, x2 - x1); },
    random(min, max) { return Math.random() * (max - min) + min; },
    randomInt(min, max) { return Math.floor(Math.random() * (max - min + 1)) + min; },
    choose(arr) { return arr[Math.floor(Math.random() * arr.length)]; },
    formatTime(ms) { const m = Math.floor(ms / 60000); const s = ((ms % 60000) / 1000).toFixed(2).padStart(5, '0'); return `${m.toString().padStart(2, '0')}:${s}`; },
    generateBoltPath(startX, startY, length, segments, jitter) {
        const path = [{x: startX, y: startY}];
        let angle = Math.random() * Math.PI * 2;
        const segLen = length / segments;
        for (let i = 1; i <= segments; i++) {
            angle += Utils.random(-jitter, jitter);
            const prev = path[path.length - 1];
            path.push({ x: prev.x + Math.cos(angle) * segLen, y: prev.y + Math.sin(angle) * segLen });
        }
        return path;
    }
};

// --- Audio Engine (Web Audio API) ---
class AudioEngine {
    constructor() {
        this.ctx = null;
        this.masterGain = null;
        this.enabled = true;
        this.init();
    }
    init() {
        try { this.ctx = new (window.AudioContext || window.webkitAudioContext)(); this.masterGain = this.ctx.createGain(); this.masterGain.connect(this.ctx.destination); this.masterGain.gain.value = 0.3; } catch(e) { this.enabled = false; }
    }
    resume() { if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume(); }
    playTone(freq, dur, type='sine', vol=1, startTime=0) { if (!this.enabled) return; const now = this.ctx.currentTime + startTime; const osc = this.ctx.createOscillator(); const gain = this.ctx.createGain(); osc.type = type; osc.frequency.value = freq; gain.gain.setValueAtTime(vol * 0.1, now); gain.gain.exponentialRampToValueAtTime(0.001, now + dur); osc.connect(gain); gain.connect(this.masterGain); osc.start(now); osc.stop(now + dur); }
    playNoise(dur, vol=1) { if (!this.enabled) return; const now = this.ctx.currentTime; const bufferSize = this.ctx.sampleRate * dur; const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate); const data = buffer.getChannelData(0); for (let i = 0; i < bufferSize; i++) data[i] = Math.random() * 2 - 1; const source = this.ctx.createBufferSource(); const gain = this.ctx.createGain(); const filter = this.ctx.createBiquadFilter(); filter.type = 'highpass'; filter.frequency.value = 1000; source.buffer = buffer; gain.gain.setValueAtTime(vol * 0.05, now); gain.gain.exponentialRampToValueAtTime(0.001, now + dur); source.connect(filter); filter.connect(gain); gain.connect(this.masterGain); source.start(now); }
    sfxHarvest() { this.playTone(880, 0.1, 'square', 0.5); this.playTone(1320, 0.15, 'sine', 0.3, 0.05); }
    sfxPlant() { this.playTone(220, 0.1, 'triangle', 0.4); this.playTone(440, 0.2, 'sine', 0.2, 0.05); }
    sfxBoltHit() { this.playTone(600, 0.05, 'square', 0.6); this.playNoise(0.1, 0.4); }
    sfxLevelUp() { [440, 554, 659, 880].forEach((f, i) => this.playTone(f, 0.2, 'sine', 0.3, i * 0.1)); }
    sfxUpgrade() { this.playTone(300, 0.1, 'sawtooth', 0.4); this.playTone(600, 0.2, 'sine', 0.3, 0.05); }
    sfxStormStart() { this.playNoise(1.5, 0.3); this.playTone(80, 2, 'sawtooth', 0.2); }
    sfxError() { this.playTone(150, 0.2, 'square', 0.4); }
}

// --- Particle System ---
class ParticleSystem {
    constructor() { this.particles = []; }
    add(x, y, color, size, life, vx, vy, gravity=0, fade=true) { this.particles.push({ x, y, vx, vy, color, size, life, maxLife: life, gravity, fade }); }
    emitSparks(x, y, count, color) { for(let i=0;i<count;i++){ const a=Math.random()*Math.PI*2; const s=Utils.random(20,60); this.add(x,y,color,Utils.random(1,3),Utils.random(0.2,0.5),Math.cos(a)*s,Math.sin(a)*s,0,true); } }
    emitEnergy(x, y, color) { for(let i=0;i<8;i++){ const a=Math.random()*Math.PI*2; this.add(x,y,color,Utils.random(2,4),Utils.random(0.3,0.6),Math.cos(a)*30,Math.sin(a)*30,0,true); } }
    emitRain(x, y, w, h) { for(let i=0;i<5;i++) this.add(Utils.random(x,x+w), Utils.random(y,y+h), CONFIG.COLORS.RAIN, 1, Utils.random(0.2,0.5), 0, Utils.random(200,400), 0, false); }
    update(dt) { for(let i=this.particles.length-1;i>=0;i--){ const p=this.particles[i]; p.life-=dt; if(p.life<=0){ this.particles.splice(i,1); continue; } p.vy+=p.gravity*dt; p.x+=p.vx*dt; p.y+=p.vy*dt; } }
    draw(ctx) { this.particles.forEach(p=>{ const alpha=p.fade?p.life/p.maxLife:1; ctx.globalAlpha=alpha; ctx.fillStyle=p.color; ctx.beginPath(); ctx.arc(p.x|0, p.y|0, Math.max(0.5, p.size*alpha), 0, Math.PI*2); ctx.fill(); }); ctx.globalAlpha=1; }
}

// --- Entities ---
class Player {
    constructor(x, y) { this.x=x; this.y=y; this.vx=0; this.vy=0; this.dir=0; this.speed=CONFIG.PLAYER_SPEED; this.accel=CONFIG.PLAYER_ACCEL; this.inputX=0; this.inputY=0; this.width=12; this.height=16; this.harvestCooldown=0; }
    update(dt, input, world) {
        this.inputX = (input.right?1:0) - (input.left?1:0);
        this.inputY = (input.down?1:0) - (input.up?1:0);
        const len = Math.hypot(this.inputX, this.inputY);
        if (len > 0) { this.inputX/=len; this.inputY/=len; this.dir = Math.atan2(this.inputY, this.inputX); }
        if (len > 0) { this.vx += this.inputX * this.accel * dt; this.vy += this.inputY * this.accel * dt; }
        else { const friction = Math.exp(-CONFIG.FRICTION * dt); this.vx *= friction; this.vy *= friction; }
        const speed = Math.hypot(this.vx, this.vy);
        if (speed > this.speed) { this.vx = (this.vx/speed)*this.speed; this.vy = (this.vy/speed)*this.speed; }
        let nx = this.x + this.vx * dt; let ny = this.y + this.vy * dt;
        // World bounds
        nx = Utils.clamp(nx, this.width/2, CONFIG.WORLD_W - this.width/2);
        ny = Utils.clamp(ny, this.height/2, CONFIG.WORLD_H - this.height/2);
        // Obstacle collision (simple AABB vs world plots later)
        this.x = nx; this.y = ny;
        if (this.harvestCooldown > 0) this.harvestCooldown -= dt;
    }
    draw(ctx) {
        ctx.save(); ctx.translate(this.x, this.y); ctx.rotate(this.dir);
        // Body
        ctx.fillStyle = CONFIG.COLORS.PLAYER_BODY;
        ctx.beginPath(); ctx.ellipse(0, 0, 6, 8, 0, 0, Math.PI*2); ctx.fill();
        // Hat
        ctx.fillStyle = CONFIG.COLORS.PLAYER_HAT;
        ctx.beginPath(); ctx.moveTo(-8, -6); ctx.lineTo(8, -6); ctx.lineTo(0, -14); ctx.closePath(); ctx.fill();
        // Tool indicator
        if (this.harvestCooldown > 0) { ctx.fillStyle = CONFIG.COLORS.PLAYER_TOOL; ctx.fillRect(8, -2, 10, 4); }
        ctx.restore();
        // Interaction range debug
        // ctx.strokeStyle = '#00ffff44'; ctx.beginPath(); ctx.arc(this.x, this.y, CONFIG.INTERACTION_RANGE, 0, Math.PI*2); ctx.stroke();
    }
}

class Emitter {
    constructor(x, y, id) { this.x=x; this.y=y; this.id=id; this.charged=false; this.overcharged=false; this.chargeTimer=0; this.health=100; this.maxHealth=100; }
    update(dt, bolts, particles) {
        if (this.charged) {
            this.chargeTimer += dt;
            if (Math.random() < 0.05) particles.emitEnergy(this.x, this.y, this.overcharged ? CONFIG.COLORS.OVERCHARGED_EMITTER : CONFIG.COLORS.CHARGED_EMITTER);
        }
        // Check bolt capture
        if (!this.charged) {
            for (const bolt of bolts) {
                if (bolt.captured) continue;
                if (this.checkCapture(bolt)) {
                    this.charged = true; this.overcharged = bolt.overcharged; bolt.captured = true; this.chargeTimer = 0;
                    particles.emitSparks(this.x, this.y, 15, this.overcharged ? CONFIG.COLORS.OVERCHARGED_EMITTER : CONFIG.COLORS.CHARGED_EMITTER);
                    return true; // Captured
                }
            }
        }
        return false;
    }
    checkCapture(bolt) {
        // Check distance from bolt path segments to emitter
        for (let i=0; i<bolt.path.length-1; i++) {
            const p1 = bolt.path[i], p2 = bolt.path[i+1];
            const dist = this.pointToSegmentDist(this.x, this.y, p1.x, p1.y, p2.x, p2.y);
            if (dist < CONFIG.EMITTER_CAPTURE_RADIUS) return true;
        }
        return false;
    }
    pointToSegmentDist(px, py, x1, y1, x2, y2) {
        const dx = x2 - x1, dy = y2 - y1;
        const lenSq = dx*dx + dy*dy;
        if (lenSq === 0) return Utils.dist(px, py, x1, y1);
        let t = ((px - x1) * dx + (py - y1) * dy) / lenSq;
        t = Utils.clamp(t, 0, 1);
        const projX = x1 + t * dx, projY = y1 + t * dy;
        return Utils.dist(px, py, projX, projY);
    }
    harvest() { if (this.charged) { this.charged = false; this.overcharged = false; return true; } return false; }
    repair() { if (this.health < this.maxHealth) { this.health = this.maxHealth; return true; } return false; }
    draw(ctx) {
        ctx.save(); ctx.translate(this.x, this.y);
        // Rod
        ctx.strokeStyle = this.charged ? (this.overcharged ? CONFIG.COLORS.OVERCHARGED_EMITTER : CONFIG.COLORS.CHARGED_EMITTER) : CONFIG.COLORS.EMPTY_EMITTER;
        ctx.lineWidth = 3; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(0, 8); ctx.lineTo(0, -8); ctx.stroke();
        // Tip
        const tipColor = this.charged ? (this.overcharged ? CONFIG.COLORS.OVERCHARGED_EMITTER : CONFIG.COLORS.CHARGED_EMITTER) : CONFIG.COLORS.EMPTY_EMITTER;
        ctx.fillStyle = tipColor;
        ctx.shadowColor = tipColor; ctx.shadowBlur = this.charged ? 15 : 0;
        ctx.beginPath(); ctx.arc(0, -8, 4, 0, Math.PI*2); ctx.fill();
        ctx.shadowBlur = 0;
        // Charge pulse
        if (this.charged) {
            const pulse = (Math.sin(this.chargeTimer * 10) + 1) * 0.5;
            ctx.strokeStyle = this.overcharged ? CONFIG.COLORS.OVERCHARGED_EMITTER : CONFIG.COLORS.CHARGED_EMITTER;
            ctx.globalAlpha = 0.3 + pulse * 0.4;
            ctx.lineWidth = 1;
            ctx.beginPath(); ctx.arc(0, -8, 10 + pulse * 5, 0, Math.PI*2); ctx.stroke();
            ctx.globalAlpha = 1;
        }
        // Health bar if damaged
        if (this.health < this.maxHealth) {
            ctx.fillStyle = '#330000'; ctx.fillRect(-10, 12, 20, 3);
            ctx.fillStyle = '#ff0000'; ctx.fillRect(-10, 12, 20 * (this.health/this.maxHealth), 3);
        }
        ctx.restore();
    }
}

class LightningBolt {
    constructor(x, y, type='standard') {
        this.type = type; this.overcharged = (type === 'overcharged');
        this.path = Utils.generateBoltPath(x, y, Utils.random(100, 300), Utils.randomInt(8, 15), 0.8);
        this.life = 1.0; this.maxLife = 1.0; this.captured = false; this.alpha = 1;
        this.color = this.overcharged ? CONFIG.COLORS.OVERCHARGED_EMITTER : CONFIG.COLORS.BOLT_MAIN;
    }
    update(dt, particles) { this.life -= dt; this.alpha = this.life / this.maxLife; if (this.life <= 0) return true; return false; }
    draw(ctx) {
        if (this.captured) return;
        ctx.save();
        ctx.lineCap = 'round'; ctx.lineJoin = 'round';
        // Glow
        ctx.strokeStyle = this.overcharged ? CONFIG.COLORS.OVERCHARGED_EMITTER : CONFIG.COLORS.BOLT_GLOW;
        ctx.lineWidth = 8; ctx.globalAlpha = this.alpha * 0.3;
        ctx.shadowColor = ctx.strokeStyle; ctx.shadowBlur = 20;
        this.drawPath(ctx);
        // Core
        ctx.strokeStyle = this.overcharged ? CONFIG.COLORS.OVERCHARGED_EMITTER : CONFIG.COLORS.BOLT_CORE;
        ctx.lineWidth = 2; ctx.globalAlpha = this.alpha;
        ctx.shadowBlur = 10;
        this.drawPath(ctx);
        // Inner core
        ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1; ctx.shadowBlur = 0;
        this.drawPath(ctx);
        ctx.restore();
    }
    drawPath(ctx) { ctx.beginPath(); ctx.moveTo(this.path[0].x, this.path[0].y); for(let i=1;i<this.path.length;i++) ctx.lineTo(this.path[i].x, this.path[i].y); ctx.stroke(); }
}

class Storm {
    constructor() { this.active = false; this.timer = 0; this.duration = 0; this.intensity = 1; this.bolts = []; this.clouds = []; this.nextStormTime = Utils.random(10, 20); }
    start() { this.active = true; this.duration = Utils.random(CONFIG.STORM_MIN_DUR, CONFIG.STORM_MAX_DUR); this.timer = this.duration; this.intensity = 1 + Math.floor(game.time / 180000) * 0.2; // Increase every 3 mins
        this.generateClouds(); game.audio.sfxStormStart(); game.showMessage(`STORM INCOMING! (Intensity: ${this.intensity.toFixed(1)}x)`); }
    generateClouds() { this.clouds = []; for(let i=0;i<5;i++) this.clouds.push({ x: Utils.random(0, CONFIG.WORLD_W), y: Utils.random(0, CONFIG.WORLD_H), r: Utils.random(100, 200), alpha: Utils.random(0.1, 0.3) }); }
    update(dt, emitters, particles) {
        if (!this.active) {
            this.nextStormTime -= dt;
            if (this.nextStormTime <= 0) this.start();
            return;
        }
        this.timer -= dt;
        // Spawn bolts
        if (Math.random() < 0.02 * this.intensity) {
            const type = Math.random() < 0.1 ? 'overcharged' : (Math.random() < 0.3 ? 'forked' : 'standard');
            const bx = Utils.random(0, CONFIG.WORLD_W);
            const by = Utils.random(0, CONFIG.WORLD_H);
            this.bolts.push(new LightningBolt(bx, by, type));
            if (type === 'forked') { const b2 = new LightningBolt(bx, by, 'standard'); b2.path = b2.path.map((p, i) => i>0 ? {x: p.x + Utils.random(-20,20), y: p.y + Utils.random(-20,20)} : p); this.bolts.push(b2); }
            game.audio.sfxBoltHit();
            particles.emitSparks(bx, by, 20, CONFIG.COLORS.BOLT_GLOW);
        }
        // Update bolts
        for (let i = this.bolts.length - 1; i >= 0; i--) {
            const bolt = this.bolts[i];
            if (bolt.update(dt, particles)) { this.bolts.splice(i, 1); continue; }
            // Check capture by emitters
            for (const emitter of emitters) {
                if (emitter.update(0, [bolt], particles)) break; // Pass single bolt array
            }
        }
        if (this.timer <= 0) { this.active = false; this.bolts = []; this.nextStormTime = Utils.random(15, 30) / this.intensity; game.showMessage('Storm passed.'); }
    }
    draw(ctx, camera) {
        if (!this.active && this.clouds.length === 0) return;
        // Clouds
        ctxthis.clouds.forEach(c => { ctx.fillStyle = CONFIG.COLORS.STORM_CLOUD; ctx.globalAlpha = c.alpha; ctx.beginPath(); ctx.arc(c.x - camera.x, c.y - camera.y, c.r, 0, Math.PI*2); ctx.fill(); }); ctx.globalAlpha = 1;
        // Bolts
        this.bolts.forEach(b => b.draw(ctx));
        // Screen flash
        if (Math.random() < 0.05) { ctx.fillStyle = CONFIG.COLORS.STORM_FLASH; ctx.globalAlpha = 0.1; ctx.fillRect(0, 0, canvas.width, canvas.height); ctx.globalAlpha = 1; }
    }
}

// --- Upgrade System ---
const UPGRADES = [
    { id: 'speed', name: 'Conductive Boots', desc: 'Increase movement speed by 20%', cost: 50, maxLevel: 5, effect: (g) => g.player.speed = CONFIG.PLAYER_SPEED * (1 + g.upgrades.speed * 0.2) },
    { id: 'range', name: 'Extended Reach', desc: 'Increase interaction range by 25%', cost: 75, maxLevel: 4, effect: (g) => CONFIG.INTERACTION_RANGE = 32 * (1 + g.upgrades.range * 0.25) },
    { id: 'capture', name: 'Magnetic Tips', desc: 'Increase emitter capture radius by 30%', cost: 100, maxLevel: 3, effect: (g) => CONFIG.EMITTER_CAPTURE_RADIUS = 8 * (1 + g.upgrades.capture * 0.3) },
    { id: 'slots', name: 'Emitter Array', desc: 'Unlock additional emitter slot', cost: 150, maxLevel: 5, effect: (g) => g.maxEmitters = CONFIG.START_EMITTER_SLOTS + g.upgrades.slots },
    { id: 'storm', name: 'Storm Caller', desc: 'Reduce storm interval by 15%', cost: 200, maxLevel: 3, effect: (g) => g.stormIntervalMult = 1 - g.upgrades.storm * 0.15 },
    { id: 'overcharge', name: 'Overcharge Core', desc: '10% chance for bolts to be overcharged (2x value)', cost: 300, maxLevel: 2, effect: (g) => g.overchargeChance = g.upgrades.overcharge * 0.1 },
    { id: 'autoHarvest', name: 'Auto-Harvest Relay', desc: 'Automatically harvest charged emitters in range', cost: 500, maxLevel: 1, effect: (g) => g.autoHarvest = true },
    { id: 'efficiency', name: 'Energy Efficiency', desc: 'Reduce level up cost by 15%', cost: 400, maxLevel: 3, effect: (g) => g.levelCostMult = 1 - g.upgrades.efficiency * 0.15 }
];

// --- Main Game Class ---
class Game {
    constructor() {
        this.canvas = document.getElementById('game-canvas');
        this.ctx = this.canvas.getContext('2d');
        this.camera = { x: 0, y: 0 };
        this.input = { left: false, right: false, up: false, down: false, plant: false, harvest: false, repair: false, pause: false, upgrade: false };
        this.lastTime = 0;
        this.running = false;
        this.paused = false;
        this.time = 0;
        this.electricity = 0;
        this.level = 1;
        this.xp = 0;
        this.xpToNext = 100;
        this.emitters = [];
        this.nextEmitterId = 0;
        this.maxEmitters = CONFIG.START_EMITTER_SLOTS;
        this.particles = new ParticleSystem();
        this.storm = new Storm();
        this.audio = new AudioEngine();
        this.upgrades = {};
        this.autoHarvest = false;
        this.overchargeChance = 0;
        this.stormIntervalMult = 1;
        this.levelCostMult = 1;
        this.player = null;
        this.showUpgradeMenu = false;
        this.messageTimer = 0;
        this.messageText = '';
        this.speedrunStart = Date.now();
        this.speedrunActive = true;
        this.init();
    }
    init() {
        this.resize();
        window.addEventListener('resize', () => this.resize());
        window.addEventListener('keydown', e => this.onKey(e, true));
        window.addEventListener('keyup', e => this.onKey(e, false));
        this.canvas.addEventListener('click', () => this.audio.resume());
        document.getElementById('game-container').addEventListener('click', () => this.audio.resume());
        this.loadGame();
        this.player = new Player(CONFIG.WORLD_W / 2, CONFIG.WORLD_H / 2);
        this.running = true;
        requestAnimationFrame(t => this.loop(t));
    }
    resize() {
        const container = document.getElementById('game-container');
        const rect = container.getBoundingClientRect();
        this.canvas.width = rect.width;
        this.canvas.height = rect.height;
    }
    onKey(e, down) {
        const k = e.code;
        if (k === 'KeyW' || k === 'ArrowUp') this.input.up = down;
        else if (k === 'KeyS' || k === 'ArrowDown') this.input.down = down;
        else if (k === 'KeyA' || k === 'ArrowLeft') this.input.left = down;
        else if (k === 'KeyD' || k === 'ArrowRight') this.input.right = down;
        else if (k === 'KeyE' || k === 'Space') this.input.plant = down;
        else if (k === 'KeyH' || k === 'KeyF') this.input.harvest = down;
        else if (k === 'KeyR') this.input.repair = down;
        else if (k === 'KeyP') { if (down) this.togglePause(); }
        else if (k === 'KeyU') { if (down) this.toggleUpgradeMenu(); }
        if (['KeyW','KeyS','KeyA','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space','KeyE','KeyH','KeyF','KeyR','KeyP','KeyU'].includes(k)) e.preventDefault();
    }
    togglePause() { this.paused = !this.paused; document.getElementById('pause-overlay').classList.toggle('open', this.paused); if (!this.paused) this.lastTime = performance.now(); }
    toggleUpgradeMenu() { this.showUpgradeMenu = !this.showUpgradeMenu; document.getElementById('upgrade-menu').classList.toggle('open', this.showUpgradeMenu); if (this.showUpgradeMenu) this.renderUpgradeMenu(); }
    loop(time) {
        if (!this.running) return;
        const dt = Math.min((time - this.lastTime) / 1000, 0.1);
        this.lastTime = time;
        if (!this.paused) {
            this.time += dt;
            this.update(dt);
        }
        this.draw();
        this.updateUI();
        requestAnimationFrame(t => this.loop(t));
    }
    update(dt) {
        this.player.update(dt, this.input, this);
        this.updateCamera();
        this.handleActions();
        this.storm.update(dt, this.emitters, this.particles);
        this.particles.update(dt);
        this.checkAutoHarvest();
        this.checkLevelUp();
        if (this.messageTimer > 0) this.messageTimer -= dt;
        if (Date.now() - this.lastSave > CONFIG.AUTOSAVE_INTERVAL) this.saveGame();
    }
    updateCamera() {
        const hw = this.canvas.width / 2, hh = this.canvas.height / 2;
        this.camera.x = Utils.clamp(this.player.x - hw, 0, CONFIG.WORLD_W - this.canvas.width);
        this.camera.y = Utils.clamp(this.player.y - hh, 0, CONFIG.WORLD_H - this.canvas.height);
    }
    handleActions() {
        if (this.input.plant) { this.tryPlantEmitter(); this.input.plant = false; }
        if (this.input.harvest) { this.tryHarvest(); this.input.harvest = false; }
        if (this.input.repair) { this.tryRepair(); this.input.repair = false; }
    }
    tryPlantEmitter() {
        if (this.emitters.length >= this.maxEmitters) { this.showMessage('Max emitters reached! Upgrade slots.'); this.audio.sfxError(); return; }
        const cost = 10 * this.level;
        if (this.electricity < cost) { this.showMessage(`Need ${cost}⚡ to plant!`); this.audio.sfxError(); return; }
        const gx = Math.round(this.player.x / CONFIG.CELL_SIZE) * CONFIG.CELL_SIZE;
        const gy = Math.round(this.player.y / CONFIG.CELL_SIZE) * CONFIG.CELL_SIZE;
        if (this.emitters.some(e => Utils.dist(e.x, e.y, gx, gy) < CONFIG.CELL_SIZE)) { this.showMessage('Occupied!'); this.audio.sfxError(); return; }
        this.electricity -= cost;
        this.emitters.push(new Emitter(gx, gy, this.nextEmitterId++));
        this.particles.emitSparks(gx, gy, 10, CONFIG.COLORS.PARTICLE_SPARK);
        this.audio.sfxPlant();
        this.showMessage(`Emitter planted (-${cost}⚡)`);
    }
    tryHarvest() {
        let harvested = 0;
        for (const emitter of this.emitters) {
            if (Utils.dist(this.player.x, this.player.y, emitter.x, emitter.y) <= CONFIG.INTERACTION_RANGE) {
                if (emitter.harvest()) {
                    const value = emitter.overcharged ? 50 : 25;
                    this.electricity += value * this.level;
                    this.xp += value;
                    harvested++;
                    this.particles.emitSparks(emitter.x, emitter.y, 20, emitter.overcharged ? CONFIG.COLORS.OVERCHARGED_EMITTER : CONFIG.COLORS.CHARGED_EMITTER);
                    this.audio.sfxHarvest();
                }
            }
        }
        if (harvested === 0) { this.showMessage('No charged emitters in range'); this.audio.sfxError(); }
        else this.showMessage(`Harvested ${harvested} emitter${harvested>1?'s':''}!`);
    }
    tryRepair() {
        for (const emitter of this.emitters) {
            if (Utils.dist(this.player.x, this.player.y, emitter.x, emitter.y) <= CONFIG.INTERACTION_RANGE) {
                if (emitter.repair()) { this.showMessage('Emitter repaired!'); this.audio.sfxUpgrade(); return; }
            }
        }
        this.showMessage('No damaged emitters in range');
    }
    checkAutoHarvest() {
        if (!this.autoHarvest) return;
        for (const emitter of this.emitters) {
            if (emitter.charged && Utils.dist(this.player.x, this.player.y, emitter.x, emitter.y) <= CONFIG.INTERACTION_RANGE) {
                const value = emitter.overcharged ? 50 : 25;
                this.electricity += value * this.level;
                this.xp += value;
                emitter.charged = false; emitter.overcharged = false;
                this.particles.emitSparks(emitter.x, emitter.y, 10, CONFIG.COLORS.PARTICLE_ENERGY);
            }
        }
    }
    checkLevelUp() {
        const cost = Math.floor(CONFIG.LEVEL_UP_COST * Math.pow(1.5, this.level - 1) * this.levelCostMult);
        if (this.electricity >= cost) {
            this.electricity -= cost;
            this.level++;
            this.xpToNext = cost;
            this.audio.sfxLevelUp();
            this.particles.emitSparks(this.player.x, this.player.y, 30, CONFIG.COLORS.UI_ACCENT);
            this.showMessage(`LEVEL UP! Now Level ${this.level}`);
        }
    }
    draw() {
        const ctx = this.ctx;
        ctx.fillStyle = CONFIG.COLORS.BG_DARK;
        ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
        // Grid
        ctx.strokeStyle = CONFIG.COLORS.GRID;
        ctx.lineWidth = 0.5;
        const startX = Math.floor(this.camera.x / CONFIG.CELL_SIZE) * CONFIG.CELL_SIZE;
        const startY = Math.floor(this.camera.y / CONFIG.CELL_SIZE) * CONFIG.CELL_SIZE;
        for (let x = startX; x < this.camera.x + this.canvas.width; x += CONFIG.CELL_SIZE) {
            ctx.beginPath(); ctx.moveTo(x - this.camera.x, 0); ctx.lineTo(x - this.camera.x, this.canvas.height); ctx.stroke();
        }
        for (let y = startY; y < this.camera.y + this.canvas.height; y += CONFIG.CELL_SIZE) {
            ctx.beginPath(); ctx.moveTo(0, y - this.camera.y); ctx.lineTo(this.canvas.width, y - this.camera.y); ctx.stroke();
        }
        // Entities
        this.emitters.forEach(e => e.draw(ctx));
        this.storm.draw(ctx, this.camera);
        this.player.draw(ctx);
        this.particles.draw(ctx);
        // Center message
        if (this.messageTimer > 0) {
            ctx.save();
            ctx.translate(this.canvas.width/2, this.canvas.height/2 - 50);
            ctx.fillStyle = '#000000aa'; ctx.fillRect(-150, -20, 300, 40);
            ctx.fillStyle = CONFIG.COLORS.UI_ACCENT; ctx.font = 'bold 18px monospace'; ctx.textAlign = 'center';
            ctx.fillText(this.messageText, 0, 10);
            ctx.restore();
        }
    }
    updateUI() {
        document.getElementById('electricity').textContent = Math.floor(this.electricity);
        document.getElementById('level').textContent = this.level;
        const cost = Math.floor(CONFIG.LEVEL_UP_COST * Math.pow(1.5, this.level - 1) * this.levelCostMult);
        document.getElementById('storm-timer').textContent = this.storm.active ? `${this.storm.timer.toFixed(1)}s` : `${this.storm.nextStormTime.toFixed(1)}s`;
        document.getElementById('time-icon').textContent = this.storm.active ? '⛈️' : '☀️';
        // Emitter info
        let targetInfo = 'Target: None';
        for (const e of this.emitters) {
            const d = Utils.dist(this.player.x, this.player.y, e.x, e.y);
            if (d <= CONFIG.INTERACTION_RANGE) {
                targetInfo = `Target: ${e.charged ? (e.overcharged ? 'OVERCHARGED' : 'CHARGED') : 'EMPTY'} | HP: ${e.health} | Dist: ${d.toFixed(0)}`;
                break;
            }
        }
        document.getElementById('emitter-info').textContent = targetInfo;
        // Speedrun timer
        if (this.speedrunActive) {
            document.getElementById('speedrun-timer').textContent = Utils.formatTime(Date.now() - this.speedrunStart);
        }
        // Center message overlay
        const cm = document.getElementById('center-msg');
        if (this.messageTimer > 0) { cm.textContent = this.messageText; cm.classList.add('visible'); }
        else cm.classList.remove('visible');
    }
    showMessage(text) { this.messageText = text; this.messageTimer = 2.5; }
    renderUpgradeMenu() {
        const list = document.getElementById('upgrade-list');
        list.innerHTML = '';
        UPGRADES.forEach(u => {
            const level = this.upgrades[u.id] || 0;
            const canAfford = this.electricity >= u.cost * (level + 1);
            const maxed = level >= u.maxLevel;
            const div = document.createElement('div');
            div.className = 'upgrade-item';
            div.innerHTML = `
                <div class="upgrade-info">
                    <h4>${u.name} ${maxed ? '(MAX)' : `Lv. ${level}/${u.maxLevel}`}</h4>
                    <p>${u.desc}</p>
                </div>
                <div>
                    <span class="upgrade-cost">${maxed ? 'MAXED' : u.cost * (level + 1)}⚡</span>
                    <button class="btn" ${maxed || !canAfford ? 'disabled' : ''} onclick="game.buyUpgrade('${u.id}')">${maxed ? 'MAX' : 'BUY'}</button>
                </div>
            `;
            list.appendChild(div);
        });
    }
    buyUpgrade(id) {
        const u = UPGRADES.find(x => x.id === id);
        const level = this.upgrades[id] || 0;
        if (level >= u.maxLevel) return;
        const cost = u.cost * (level + 1);
        if (this.electricity < cost) return;
        this.electricity -= cost;
        this.upgrades[id] = level + 1;
        u.effect(this);
        this.audio.sfxUpgrade();
        this.particles.emitSparks(this.player.x, this.player.y, 15, CONFIG.COLORS.UI_SECONDARY);
        this.showMessage(`Upgraded ${u.name}!`);
        this.renderUpgradeMenu();
    }
    saveGame() {
        const data = {
            electricity: this.electricity, level: this.level, xp: this.xp, time: this.time,
            upgrades: this.upgrades, emitters: this.emitters.map(e => ({ x: e.x, y: e.y, id: e.id, charged: e.charged, overcharged: e.overcharged, health: e.health })),
            player: { x: this.player.x, y: this.player.y },
            speedrunStart: this.speedrunStart, speedrunActive: this.speedrunActive
        };
        localStorage.setItem('voltHarvestSave', JSON.stringify(data));
        this.lastSave = Date.now();
    }
    loadGame() {
        const data = JSON.parse(localStorage.getItem('voltHarvestSave') || 'null');
        if (!data) return;
        this.electricity = data.electricity || 0;
        this.level = data.level || 1;
        this.xp = data.xp || 0;
        this.time = data.time || 0;
        this.upgrades = data.upgrades || {};
        this.speedrunStart = data.speedrunStart || Date.now();
        this.speedrunActive = data.speedrunActive !== false;
        // Apply upgrade effects
        Object.entries(this.upgrades).forEach(([id, lvl]) => { const u = UPGRADES.find(x => x.id === id); if (u) u.effect(this); });
        // Restore emitters
        if (data.emitters) {
            this.emitters = data.emitters.map(e => { const em = new Emitter(e.x, e.y, e.id); em.charged = e.charged; em.overcharged = e.overcharged; em.health = e.health; return em; });
            this.nextEmitterId = Math.max(...this.emitters.map(e => e.id), 0) + 1;
        }
        if (data.player) { this.player = new Player(data.player.x, data.player.y); }
    }
}

// --- Start Game ---
let game;
window.addEventListener('load', () => { game = new Game(); });

// Service Worker for offline
if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('sw.js').catch(() => {});
}
