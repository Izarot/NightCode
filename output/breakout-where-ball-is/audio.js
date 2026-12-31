export class Audio {
  constructor() {
    this.ctx = null; this.sounds = {}; this.enabled = true; this.masterGain = null;
    this.init();
  }
  async init() {
    try {
      this.ctx = new (window.AudioContext || window.webkitAudioContext)();
      this.masterGain = this.ctx.createGain();
      this.masterGain.connect(this.ctx.destination);
      this.masterGain.gain.value = 0.3;
      this.generateSounds();
    } catch (e) { console.warn('Audio init failed:', e); }
  }
  resume() { if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume(); }
  generateSounds() {
    this.sounds = {
      paddleHit: this.createPaddleHit(),
      brickBreak: this.createBrickBreak(),
      wall: this.createWall(),
      launch: this.createLaunch(),
      lifeLost: this.createLifeLost(),
      powerup: this.createPowerup(),
      levelComplete: this.createLevelComplete()
    };
  }
  createOscillator(type, freq, duration, gainEnv) {
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type; osc.frequency.value = freq;
    osc.connect(gain); gain.connect(this.masterGain);
    if (gainEnv) gainEnv(gain);
    osc.start(); osc.stop(this.ctx.currentTime + duration);
    return { osc, gain };
  }
  createPaddleHit() {
    return (rel) => {
      if (!this.enabled) return;
      const base = 220 + rel * 200;
      this.createOscillator('square', base, 0.1, g => {
        g.gain.setValueAtTime(0.3, this.ctx.currentTime);
        g.gain.exponentialRampToValueAtTime(0.01, this.ctx.currentTime + 0.1);
      });
      this.createOscillator('sine', base * 2, 0.05, g => {
        g.gain.setValueAtTime(0.1, this.ctx.currentTime);
        g.gain.exponentialRampToValueAtTime(0.01, this.ctx.currentTime + 0.05);
      });
    };
  }
  createBrickBreak() {
    return (type) => {
      if (!this.enabled) return;
      const freqs = { normal: 440, reinforced: 330, explosive: 220, phasing: 550, indestruct: 150 };
      const f = freqs[type] || 440;
      this.createOscillator('triangle', f, 0.15, g => {
        g.gain.setValueAtTime(0.2, this.ctx.currentTime);
        g.gain.exponentialRampToValueAtTime(0.01, this.ctx.currentTime + 0.15);
      });
      if (type === 'explosive') {
        this.createOscillator('sawtooth', 110, 0.3, g => {
          g.gain.setValueAtTime(0.15, this.ctx.currentTime);
          g.gain.exponentialRampToValueAtTime(0.01, this.ctx.currentTime + 0.3);
        });
      }
    };
  }
  createWall() {
    return () => {
      if (!this.enabled) return;
      this.createOscillator('sine', 150, 0.08, g => {
        g.gain.setValueAtTime(0.15, this.ctx.currentTime);
        g.gain.exponentialRampToValueAtTime(0.01, this.ctx.currentTime + 0.08);
      });
    };
  }
  createLaunch() {
    return () => {
      if (!this.enabled) return;
      [440, 550, 660, 880].forEach((f, i) => {
        this.createOscillator('sine', f, 0.1, g => {
          g.gain.setValueAtTime(0.1, this.ctx.currentTime + i * 0.03);
          g.gain.exponentialRampToValueAtTime(0.01, this.ctx.currentTime + i * 0.03 + 0.1);
        });
      });
    };
  }
  createLifeLost() {
    return () => {
      if (!this.enabled) return;
      [330, 220, 165].forEach((f, i) => {
        this.createOscillator('square', f, 0.3, g => {
          g.gain.setValueAtTime(0.2, this.ctx.currentTime + i * 0.15);
          g.gain.exponentialRampToValueAtTime(0.01, this.ctx.currentTime + i * 0.15 + 0.3);
        });
      });
    };
  }
  createPowerup() {
    return () => {
      if (!this.enabled) return;
      [660, 880, 1320].forEach((f, i) => {
        this.createOscillator('sine', f, 0.1, g => {
          g.gain.setValueAtTime(0.15, this.ctx.currentTime + i * 0.05);
          g.gain.exponentialRampToValueAtTime(0.01, this.ctx.currentTime + i * 0.05 + 0.1);
        });
      });
    };
  }
  createLevelComplete() {
    return () => {
      if (!this.enabled) return;
      const notes = [523, 659, 784, 1047];
      notes.forEach((f, i) => {
        this.createOscillator('triangle', f, 0.2, g => {
          g.gain.setValueAtTime(0.15, this.ctx.currentTime + i * 0.1);
          g.gain.exponentialRampToValueAtTime(0.01, this.ctx.currentTime + i * 0.1 + 0.2);
        });
      });
    };
  }
  play(name, param) { if (this.sounds[name]) this.sounds[name](param); }
  setVolume(v) { if (this.masterGain) this.masterGain.gain.value = v; }
  toggle() { this.enabled = !this.enabled; }
}