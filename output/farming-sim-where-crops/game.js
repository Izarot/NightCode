// Harvest Harmony - Main Game Module
const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
const uiOverlay = document.getElementById('ui-overlay');

// Game constants
const FIELD_W = 800;
const FIELD_H = 600;
const PLAYER_SIZE = 32;
const PLOT_SIZE = 64;
const PLOTS_X = 10;
const PLOTS_Y = 8;
const MUSIC_RADIUS = 100;
const MUSIC_DURATION = 30000; // 30 seconds

// Vibrant color palette
const COLORS = {
  skyDay: '#87ceeb',
  skyNight: '#1a1a2e',
  grass: '#2ecc71',
  soil: '#8b4513',
  player: '#e74c3c',
  corn: ['#f1c40f', '#f39c12', '#d4ac0d'],
  tomato: ['#e74c3c', '#c0392b', '#a93226'],
  lettuce: ['#27ae60', '#2ecc71', '#1e8449'],
  uiBg: 'rgba(26,26,46,0.8)',
  uiText: '#ecf0f1',
  uiAccent: '#4ecdc4',
  particle: ['#f1c40f', '#e74c3c', '#2ecc71', '#fff']
};

// Game state
let player = {
  x: FIELD_W / 2,
  y: FIELD_H / 2,
  vx: 0,
  vy: 0,
  grounded: true,
  width: PLAYER_SIZE,
  height: PLAYER_SIZE
};
let crops = [];
let particles = [];
let money = 0;
let highScore = parseInt(localStorage.getItem('harvestHarmonyHighScore')) || 0;
let cropCount = 0;
let selectedSeed = 'corn';
let isMusicOn = false;
let musicType = 'pop';
let musicTimer = 0;
let musicCooldown = 0;
const MUSIC_COOLDOWN_MAX = 60000; // 1 minute cooldown
let gameTime = 0;
let startTime = Date.now();
let lastTime = 0;
let keys = {};
let touchStart = null;

// Audio context
let audioCtx = null;
function initAudio() {
  if (!audioCtx) {
    audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  }
  return audioCtx;
}

// Sound effects using Web Audio API
function playTone(frequency, duration, type = 'sine', volume = 0.3) {
  const ctx = initAudio();
  const oscillator = ctx.createOscillator();
  const gain = ctx.createGain();
  oscillator.type = type;
  oscillator.frequency.value = frequency;
  gain.gain.value = volume;
  oscillator.connect(gain);
  gain.connect(ctx.destination);
  oscillator.start();
  oscillator.stop(ctx.currentTime + duration);
}

function playPlantSound() { playTone(440, 0.1, 'triangle', 0.2); }
function playHarvestSound() { playTone(880, 0.15, 'square', 0.2); }
function playWaterSound() { playTone(220, 0.2, 'sine', 0.15); }
function playMusicLoop(genre) {
  if (!audioCtx) return;
  // Simple procedural music loops
  const baseFreq = { pop: 440, rock: 220, jazz: 330, classical: 523 }[genre];
  const interval = setInterval(() => {
    if (!isMusicOn) { clearInterval(interval); return; }
    playTone(baseFreq * (1 + Math.random() * 0.5), 0.3, 'sine', 0.1);
  }, 400);
  return interval;
}
let musicInterval = null;

// Crop types
const CROP_TYPES = {
  corn: { color: COLORS.corn, growthRate: 1, harvestValue: 10, stages: 5 },
  tomato: { color: COLORS.tomato, growthRate: 0.8, harvestValue: 15, stages: 5 },
  lettuce: { color: COLORS.lettuce, growthRate: 1.2, harvestValue: 8, stages: 4 }
};

// Initialize plots
const plots = [];
for (let y = 0; y < PLOTS_Y; y++) {
  for (let x = 0; x < PLOTS_X; x++) {
    plots.push({
      x: x * PLOT_SIZE + PLOT_SIZE / 2,
      y: y * PLOT_SIZE + PLOT_SIZE / 2,
      occupied: false,
      crop: null
    });
  }
}

// UI Setup
function setupUI() {
  uiOverlay.innerHTML = `
    <div class="hud" id="top-left">
      <div>Money: $<span id="money">${money}</span></div>
      <div>High Score: $<span id="highScore">${highScore}</span></div>
      <div>Crops: <span id="cropCount">${cropCount}</span></div>
      <div>Tool: <span id="tool">🌱</span></div>
    </div>
    <div class="hud" id="top-center">
      <div class="speedrun-timer" id="timer">00:00.00</div>
      <div>
        <button id="musicPlay" onclick="toggleMusic()">▶ Music</button>
        <button id="musicPause" onclick="pauseMusic()" disabled>⏸ Pause</button>
        <select class="select-genre" id="genreSelect" onchange="changeGenre(this.value)">
          <option value="pop">Pop</option>
          <option value="rock">Rock</option>
          <option value="jazz">Jazz</option>
          <option value="classical">Classical</option>
        </select>
        <input type="range" id="volume" min="0" max="100" value="40" oninput="setVolume(this.value)">
      </div>
    </div>
    <div class="hud" id="top-right">
      <div>Seed: <select id="seedSelect" onchange="changeSeed(this.value)">
        <option value="corn">Corn</option>
        <option value="tomato">Tomato</option>
        <option value="lettuce">Lettuce</option>
      </select></div>
    </div>
    <div class="hud" id="bottom-center">
      <button onclick="plantSeed()">Plant Seed</button>
      <button onclick="waterCrops()">Water</button>
      <button onclick="harvestCrops()">Harvest</button>
    </div>
    <div class="hud" id="right-panel">
      <h3>Inventory</h3>
      <div class="inventory-item">Plow: <span id="invPlow">1</span></div>
      <div class="inventory-item">Shears: <span id="invShears">1</span></div>
      <div class="inventory-item">Watering Can: <span id="invWater">1</span></div>
      <div class="inventory-item">Corn: <span id="invCorn">0</span></div>
      <div class="inventory-item">Tomato: <span id="invTomato">0</span></div>
      <div class="inventory-item">Lettuce: <span id="invLettuce">0</span></div>
      <div class="progress-bar"><div class="progress-fill" id="progressFill" style="width: 0%"></div></div>
      <div>Next Level: <span id="levelProgress">0%</span></div>
    </div>
  `;
}

// Input handling
window.addEventListener('keydown', e => keys[e.code] = true);
window.addEventListener('keyup', e => keys[e.code] = false);
canvas.addEventListener('pointerdown', e => {
  touchStart = { x: e.clientX, y: e.clientY };
  // Plant seed on tap if not on UI
  const rect = canvas.getBoundingClientRect();
  const x = (e.clientX - rect.left) * (canvas.width / rect.width);
  const y = (e.clientY - rect.top) * (canvas.height / rect.height);
  if (x > 0 && x < FIELD_W && y > 0 && y < FIELD_H) {
    plantSeedAt(x, y);
  }
});
canvas.addEventListener('pointermove', e => {
  if (touchStart) {
    // Swipe detection for movement
    const dx = e.clientX - touchStart.x;
    const dy = e.clientY - touchStart.y;
    if (Math.abs(dx) > Math.abs(dy)) {
      keys[dx > 0 ? 'ArrowRight' : 'ArrowLeft'] = true;
      setTimeout(() => keys[dx > 0 ? 'ArrowRight' : 'ArrowLeft'] = false, 100);
    } else {
      keys[dy > 0 ? 'ArrowDown' : 'ArrowUp'] = true;
      setTimeout(() => keys[dy > 0 ? 'ArrowDown' : 'ArrowUp'] = false, 100);
    }
    touchStart = null;
  }
});

// Game loop
function gameLoop(timestamp) {
  const dt = timestamp - lastTime;
  lastTime = timestamp;
  gameTime += dt;
  
  update(dt);
  render();
  requestAnimationFrame(gameLoop);
}

function update(dt) {
  // Player physics
  const ACCEL = 0.8;
  const MAX_SPEED = 5;
  const FRICTION = 0.15;
  const GRAVITY = 0.05;
  const JUMP_FORCE = 12;

  let ax = 0, ay = 0;
  if (keys['ArrowLeft'] || keys['KeyA']) ax -= ACCEL;
  if (keys['ArrowRight'] || keys['KeyD']) ax += ACCEL;
  if (keys['ArrowUp'] || keys['KeyW']) ay -= ACCEL;
  if (keys['ArrowDown'] || keys['KeyS']) ay += ACCEL;
  if ((keys['Space'] || keys['KeyW']) && player.grounded) {
    player.vy = -JUMP_FORCE;
    player.grounded = false;
  }

  player.vx += ax;
  player.vy += ay;
  player.vx *= (1 - FRICTION);
  player.vy *= (1 - FRICTION);
  
  // Clamp speed
  const speed = Math.sqrt(player.vx * player.vx + player.vy * player.vy);
  if (speed > MAX_SPEED) {
    player.vx = (player.vx / speed) * MAX_SPEED;
    player.vy = (player.vy / speed) * MAX_SPEED;
  }

  player.x += player.vx;
  player.y += player.vy;

  // Gravity
  if (!player.grounded) {
    player.vy += GRAVITY;
  }

  // Boundaries
  if (player.x < 0) { player.x = 0; player.vx = 0; }
  if (player.x > FIELD_W - player.width) { player.x = FIELD_W - player.width; player.vx = 0; }
  if (player.y < 0) { player.y = 0; player.vy = 0; player.grounded = true; }
  if (player.y > FIELD_H - player.height) { player.y = FIELD_H - player.height; player.vy = 0; player.grounded = true; }

  // Music timer
  if (isMusicOn) {
    musicTimer -= dt;
    if (musicTimer <= 0) {
      pauseMusic();
    }
  }
  if (musicCooldown > 0) musicCooldown -= dt;

  // Crop growth
  crops.forEach(crop => {
    let multiplier = 1;
    if (isMusicOn) {
      const dx = crop.x - (player.x + player.width/2);
      const dy = crop.y - (player.y + player.height/2);
      const dist = Math.sqrt(dx*dx + dy*dy);
      if (dist < MUSIC_RADIUS) {
        const genreMult = { pop: 1.25, rock: 1.5, jazz: 1.3, classical: 1.2 }[musicType];
        multiplier = genreMult;
      }
    }
    crop.growth += crop.type.growthRate * multiplier * dt / 3600000; // per hour -> per ms
    if (crop.growth >= crop.type.stages) {
      crop.growth = crop.type.stages;
      crop.mature = true;
    }
  });

  // Particles
  particles.forEach((p, i) => {
    p.x += p.vx;
    p.y += p.vy;
    p.life -= dt;
    if (p.life <= 0) particles.splice(i, 1);
  });

  // Update UI
  updateUI();
}

function render() {
  // Clear
  ctx.fillStyle = COLORS.skyDay;
  ctx.fillRect(0, 0, FIELD_W, FIELD_H);

  // Draw grass background
  ctx.fillStyle = COLORS.grass;
  ctx.fillRect(0, 0, FIELD_W, FIELD_H);

  // Draw plots
  ctx.strokeStyle = '#555';
  ctx.lineWidth = 1;
  for (let y = 0; y < PLOTS_Y; y++) {
    for (let x = 0; x < PLOTS_X; x++) {
      ctx.strokeRect(x * PLOT_SIZE, y * PLOT_SIZE, PLOT_SIZE, PLOT_SIZE);
    }
  }

  // Draw crops
  crops.forEach(crop => {
    drawCrop(crop);
  });

  // Draw player
  ctx.fillStyle = COLORS.player;
  ctx.fillRect(player.x, player.y, player.width, player.height);
  // Player face
  ctx.fillStyle = '#fff';
  ctx.fillRect(player.x + 8, player.y + 8, 6, 6);
  ctx.fillRect(player.x + 18, player.y + 8, 6, 6);

  // Draw music radius indicator
  if (isMusicOn) {
    ctx.strokeStyle = 'rgba(78, 205, 196, 0.5)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(player.x + player.width/2, player.y + player.height/2, MUSIC_RADIUS, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Draw particles
  particles.forEach(p => {
    ctx.fillStyle = p.color;
    ctx.globalAlpha = p.life / p.maxLife;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  });
}

function drawCrop(crop) {
  const stage = Math.floor(crop.growth);
  const maxStage = crop.type.stages;
  const progress = crop.growth / maxStage;
  const centerX = crop.x;
  const centerY = crop.y;
  const size = 20 * progress;
  
  // Stem
  ctx.strokeStyle = '#27ae60';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(centerX, centerY + 10);
  ctx.lineTo(centerX, centerY - size);
  ctx.stroke();

  // Leaves/fruit based on type and stage
  if (crop.type === CROP_TYPES.corn) {
    if (stage >= 2) {
      ctx.fillStyle = crop.type.color[Math.min(stage, 2)];
      // Corn kernels
      for (let i = 0; i < stage; i++) {
        ctx.beginPath();
        ctx.arc(centerX + (i%2===0?-5:5), centerY - size + i*5, 4, 0, Math.PI*2);
        ctx.fill();
      }
    }
  } else if (crop.type === CROP_TYPES.tomato) {
    if (stage >= 3) {
      ctx.fillStyle = crop.type.color[0];
      ctx.beginPath();
      ctx.arc(centerX, centerY - size, 8, 0, Math.PI*2);
      ctx.fill();
      // Shine
      ctx.fillStyle = '#fff';
      ctx.beginPath();
      ctx.arc(centerX - 2, centerY - size - 2, 2, 0, Math.PI*2);
      ctx.fill();
    }
  } else if (crop.type === CROP_TYPES.lettuce) {
    ctx.fillStyle = crop.type.color[Math.min(stage, 2)];
    for (let i = 0; i <= stage; i++) {
      ctx.beginPath();
      ctx.ellipse(centerX, centerY - size + i*3, 10 + i*2, 5, 0, 0, Math.PI*2);
      ctx.fill();
    }
  }

  // Mature indicator
  if (crop.mature) {
    ctx.fillStyle = '#f1c40f';
    ctx.font = '16px Arial';
    ctx.fillText('✨', centerX - 8, centerY - size - 10);
  }
}

function updateUI() {
  document.getElementById('money').textContent = money;
  document.getElementById('highScore').textContent = highScore;
  document.getElementById('cropCount').textContent = cropCount;
  document.getElementById('tool').textContent = selectedSeed === 'corn' ? '🌽' : selectedSeed === 'tomato' ? '🍅' : '🥬';
  
  // Timer
  const elapsed = Date.now() - startTime;
  const mins = Math.floor(elapsed / 60000);
  const secs = Math.floor((elapsed % 60000) / 1000);
  const ms = Math.floor((elapsed % 1000) / 10);
  document.getElementById('timer').textContent = 
    `${mins.toString().padStart(2,'0')}:${secs.toString().padStart(2,'0')}.${ms.toString().padStart(2,'0')}`;

  // Music buttons
  document.getElementById('musicPlay').disabled = isMusicOn || musicCooldown > 0;
  document.getElementById('musicPause').disabled = !isMusicOn;
  
  // Inventory
  document.getElementById('invCorn').textContent = inventory.corn || 0;
  document.getElementById('invTomato').textContent = inventory.tomato || 0;
  document.getElementById('invLettuce').textContent = inventory.lettuce || 0;
  
  // Level progress (based on money)
  const nextLevel = Math.floor(money / 100) * 100 + 100;
  const progress = (money % 100) / 100 * 100;
  document.getElementById('progressFill').style.width = progress + '%';
  document.getElementById('levelProgress').textContent = Math.round(progress) + '%';
}

// Inventory
const inventory = { corn: 0, tomato: 0, lettuce: 0 };

// Actions
function plantSeedAt(x, y) {
  // Find nearest empty plot
  let nearest = null;
  let minDist = Infinity;
  plots.forEach(plot => {
    if (!plot.occupied) {
      const dx = plot.x - x;
      const dy = plot.y - y;
      const dist = dx*dx + dy*dy;
      if (dist < minDist) {
        minDist = dist;
        nearest = plot;
      }
    }
  });
  if (nearest) {
    plantSeed(nearest);
  }
}

function plantSeed(plot) {
  if (!plot) {
    // Find any empty plot
    plot = plots.find(p => !p.occupied);
  }
  if (!plot) return;
  
  const crop = {
    x: plot.x + (Math.random()-0.5)*10,
    y: plot.y + (Math.random()-0.5)*10,
    type: CROP_TYPES[selectedSeed],
    growth: 0,
    mature: false,
    plot: plot
  };
  crops.push(crop);
  plot.occupied = true;
  plot.crop = crop;
  playPlantSound();
  spawnParticles(plot.x, plot.y, COLORS.particle[0], 5);
}

function waterCrops() {
  crops.forEach(crop => {
    if (!crop.mature) {
      crop.growth += 0.5;
      if (crop.growth > crop.type.stages) crop.growth = crop.type.stages;
    }
  });
  playWaterSound();
  spawnParticles(player.x + player.width/2, player.y + player.height/2, '#3498db', 10);
}

function harvestCrops() {
  let harvested = 0;
  crops = crops.filter(crop => {
    if (crop.mature) {
      const dx = crop.x - (player.x+ player.width/2);
      const dy = crop.y - (player.y + player.height/2);
      const dist = Math.sqrt(dx*dx + dy*dy);
      if (dist < PLOT_SIZE * 1.5) { // harvest range
        money += crop.type.harvestValue;
        inventory[crop.type === CROP_TYPES.corn ? 'corn' : crop.type === CROP_TYPES.tomato ? 'tomato' : 'lettuce']++;
        cropCount++;
        crop.plot.occupied = false;
        crop.plot.crop = null;
        playHarvestSound();
        spawnParticles(crop.x, crop.y, crop.type.color[0], 8);
        harvested++;
        return false; // remove from crops
      }
    }
    return true;
  });
  if (harvested === 0) {
    // No mature crops in range, maybe play a sound?
  }
}

function spawnParticles(x, y, color, count) {
  for (let i = 0; i < count; i++) {
    particles.push({
      x: x + (Math.random()-0.5)*20,
      y: y + (Math.random()-0.5)*20,
      vx: (Math.random()-0.5)*5,
      vy: (Math.random()-0.5)*5 - 2,
      size: Math.random()*4 + 2,
      color: color,
      life: 1000 + Math.random()*1000,
      maxLife: 1000 + Math.random()*1000
    });
  }
}

function toggleMusic() {
  if (musicCooldown > 0) return;
  isMusicOn = true;
  musicTimer = MUSIC_DURATION;
  musicInterval = playMusicLoop(musicType);
}

function pauseMusic() {
  isMusicOn = false;
  if (musicInterval) {
    clearInterval(musicInterval);
    musicInterval = null;
  }
  musicCooldown = MUSIC_COOLDOWN_MAX;
}

function changeGenre(genre) {
  musicType = genre;
  if (isMusicOn) {
    pauseMusic();
    toggleMusic();
  }
}

function setVolume(value) {
  // Volume control would require a gain node on the audio context.
  // For simplicity, we just adjust the volume in playTone calls.
  // We could store a global volume multiplier.
  window.masterVolume = value / 100;
}

function changeSeed(seed) {
  selectedSeed = seed;
}

// The plantSeed function without argument (used by UI button) finds an empty plot near player
function plantSeed() {
  // Find nearest empty plot to player
  let nearest = null;
  let minDist = Infinity;
  plots.forEach(plot => {
    if (!plot.occupied) {
      const dx = plot.x - (player.x + player.width/2);
      const dy = plot.y - (player.y + player.height/2);
      const dist = dx*dx + dy*dy;
      if (dist < minDist) {
        minDist = dist;
        nearest = plot;
      }
    }
  });
  if (nearest) {
    plantSeed(nearest);
  }
}

// Initialize
setupUI();
requestAnimationFrame(gameLoop);

// Handle window resize
window.addEventListener('resize', () => {
  // Canvas size is fixed, but CSS handles scaling
});

// Prevent context menu on canvas
canvas.addEventListener('contextmenu', e => e.preventDefault());

// Expose functions to global scope for inline event handlers
window.toggleMusic = toggleMusic;
window.pauseMusic = pauseMusic;
window.changeGenre = changeGenre;
window.setVolume = setVolume;
window.changeSeed = changeSeed;
window.plantSeed = plantSeed;
window.waterCrops = waterCrops;
window.harvestCrops = harvestCrops;
window.plantSeedAt = plantSeedAt;
