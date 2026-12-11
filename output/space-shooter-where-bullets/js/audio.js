export class Audio {
  constructor() {
    this.ctx = null;
    this.buffers = {};
    this.enabled = true;
    this.init();
  }

  async init() {
    try {
      this.ctx = new (window.AudioContext || window.webkitAudioContext)();
      await this.generateSounds();
    } catch (e) {
      console.warn('Audio init failed:', e);
      this.enabled = false;
    }
  }

  async generateSounds() {
    this.buffers.shoot = this.createShoot();
    this.buffers.enemyShoot = this.createEnemyShoot();
    this.buffers.explosion = this.createExplosion();
    this.buffers.hit = this.createHit();
    this.buffers.damage = this.createDamage();
    this.buffers.wave = this.createWave();
    this.buffers.start = this.createStart();
    this.buffers.gameOver = this.createGameOver();
  }

  createShoot() {
    const ctx = this.ctx;
    const buffer = ctx.createBuffer(1, ctx.sampleRate * 0.15, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) {
      const t = i / ctx.sampleRate;
      const freq = 800 * Math.exp(-t * 30);
      data[i] = Math.sin(freq * t * 2 * Math.PI) * Math.exp(-t * 20) * 0.3;
    }
    return buffer;
  }

  createEnemyShoot() {
    const ctx = this.ctx;
    const buffer = ctx.createBuffer(1, ctx.sampleRate * 0.2, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) {
      const t = i / ctx.sampleRate;
      const freq = 200 * Math.exp(-t * 15);
      data[i] = Math.sin(freq * t * 2 * Math.PI) * Math.exp(-t * 15) * 0.4;
    }
    return buffer;
  }

  createExplosion() {
    const ctx = this.ctx;
    const buffer = ctx.createBuffer(1, ctx.sampleRate * 0.8, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) {
      const t = i / ctx.sampleRate;
      const noise = (Math.random() * 2 - 1);
      const freq = 150 * Math.exp(-t * 3);
      const tone = Math.sin(freq * t * 2 * Math.PI) * 0.3;
      data[i] = (noise * 0.7 + tone) * Math.exp(-t * 4) * 0.5;
    }
    return buffer;
  }

  createHit() {
    const ctx = this.ctx;
    const buffer = ctx.createBuffer(1, ctx.sampleRate * 0.1, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) {
      const t = i / ctx.sampleRate;
      const freq = 600 * Math.exp(-t * 50);
      data[i] = Math.sin(freq * t * 2 * Math.PI) * Math.exp(-t * 30) * 0.4;
    }
    return buffer;
  }

  createDamage() {
    const ctx = this.ctx;
    const buffer = ctx.createBuffer(1, ctx.sampleRate * 0.5, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) {
      const t = i / ctx.sampleRate;
      const freq = 120 * Math.exp(-t * 5);
      const noise = (Math.random() * 2 - 1) * 0.3;
      data[i] = (Math.sin(freq * t * 2 * Math.PI) + noise) * Math.exp(-t * 6) * 0.5;
    }
    return buffer;
  }

  createWave() {
    const ctx = this.ctx;
    const buffer = ctx.createBuffer(1, ctx.sampleRate * 1.5, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) {
      const t = i / ctx.sampleRate;
      const freq = 440 * Math.pow(2, Math.sin(t * 4) * 0.5);
      data[i] = Math.sin(freq * t * 2 * Math.PI) * Math.exp(-t * 1.5) * 0.3;
    }
    return buffer;
  }

  createStart() {
    const ctx = this.ctx;
    const buffer = ctx.createBuffer(1, ctx.sampleRate * 1, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) {
      const t = i / ctx.sampleRate;
      const freq = 220 * Math.pow(2, t * 2);
      data[i] = Math.sin(freq * t * 2 * Math.PI) * Math.exp(-t * 2) * 0.3;
    }
    return buffer;
  }

  createGameOver() {
    const ctx = this.ctx;
    const buffer = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) {
      const t = i / ctx.sampleRate;
      const freq = 440 * Math.exp(-t * 1.5);
      data[i] = Math.sin(freq * t * 2 * Math.PI) * Math.exp(-t * 1.5) * 0.4;
    }
    return buffer;
  }

  play(name) {
    if (!this.enabled || !this.ctx || !this.buffers[name]) return;
    if (this.ctx.state === 'suspended') this.ctx.resume();
    const source = this.ctx.createBufferSource();
    source.buffer = this.buffers[name];
    const gain = this.ctx.createGain();
    gain.gain.value = 0.5;
    source.connect(gain);
    gain.connect(this.ctx.destination);
    source.start();
  }
}
