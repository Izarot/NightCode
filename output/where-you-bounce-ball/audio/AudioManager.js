export class AudioManager {
  constructor() {
    this.ctx = null;
    this.sounds = {};
  }

  init() {
    this.ctx = new (window.AudioContext || window.webkitAudioContext)();
    this.createSounds();
  }

  createSounds() {
    // Wall bounce: short click
    this.sounds.wallBounce = this.createTone(800, 0.05, 'square', 0.1);
    // Block break: descending tone
    this.sounds.blockBreak = this.createTone(600, 0.1, 'sawtooth', 0.2, 400);
    // Life lost: low buzz
    this.sounds.lifeLost = this.createTone(200, 0.3, 'sine', 0.3);
  }

  createTone(freq, duration, type, volume, endFreq = null) {
    return () => {
      if (!this.ctx) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = type;
      osc.frequency.value = freq;
      if (endFreq) {
        osc.frequency.exponentialRampToValueAtTime(endFreq, this.ctx.currentTime + duration);
      }
      gain.gain.value = volume;
      gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + duration);
      osc.connect(gain).connect(this.ctx.destination);
      osc.start();
      osc.stop(this.ctx.currentTime + duration);
    };
  }

  play(name) {
    if (this.sounds[name]) this.sounds[name]();
  }
}