export class Audio {
  constructor() {
    this.ctx = new (window.AudioContext || window.webkitAudioContext)();
  }

  playTone(freq, duration, type = 'square', volume = 0.1) {
    if (this.ctx.state === 'suspended') this.ctx.resume();
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    gain.gain.value = volume;
    osc.connect(gain).connect(this.ctx.destination);
    osc.start();
    gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + duration);
    osc.stop(this.ctx.currentTime + duration);
  }

  playJump() { this.playTone(440, 0.1, 'sine', 0.05); }
  playDash() { this.playTone(220, 0.2, 'sawtooth', 0.1); }
  playSplit() { this.playTone(880, 0.3, 'triangle', 0.1); }
  playWin() { 
    this.playTone(523, 0.2);
    setTimeout(() => this.playTone(659, 0.2), 150);
    setTimeout(() => this.playTone(784, 0.3), 300);
  }
}