export class GameState {
  constructor() {
    this.screenWidth = 0;
    this.screenHeight = 0;
    this.arenaWidth = 1280;
    this.arenaHeight = 720;
    this.scale = 1;
    this.offsetX = 0;
    this.offsetY = 0;
    this.paused = false;
    this.gameOver = false;
    this.score = 0;
    this.highScore = parseInt(localStorage.getItem('neonVoidHighScore') || '0', 10);
    this.wave = 0;
    this.waveTransition = 0;
    this.waveMessage = '';
    this.waveMessageTimer = 0;
    this.player = null;
    this.bullets = [];
    this.enemies = [];
    this.enemyBullets = [];
    this.particles = [];
    this.stars = [];
    this.screenShake = 0;
    this.damageFlash = 0;
    this.invulnTimer = 0;
    this.nextEnemyId = 1;
    this.nextBulletId = 1;
    this.nextParticleId = 1;
  }
}

export function resetGame(state) {
  state.score = 0;
  state.wave = 0;
  state.waveTransition = 1.5;
  state.waveMessage = 'WAVE 1';
  state.waveMessageTimer = 2;
  state.gameOver = false;
  state.screenShake = 0;
  state.damageFlash = 0;
  state.invulnTimer = 0;
  state.bullets = [];
  state.enemies = [];
  state.enemyBullets = [];
  state.particles = [];
  state.nextEnemyId = 1;
  state.nextBulletId = 1;
  state.nextParticleId = 1;

  state.player = {
    x: state.arenaWidth / 2,
    y: state.arenaHeight / 2,
    vx: 0,
    vy: 0,
    angle: -Math.PI / 2,
    radius: 10,
    health: 100,
    maxHealth: 100,
    fireCooldown: 0,
    thrusting: false
  };

  initStars(state);
}

function initStars(state) {
  state.stars = [];
  for (let i = 0; i < 120; i++) {
    state.stars.push({
      x: Math.random() * state.arenaWidth,
      y: Math.random() * state.arenaHeight,
      layer: Math.floor(Math.random() * 3),
      size: Math.random() * 1.5 + 0.5,
      brightness: Math.random()
    });
  }
}