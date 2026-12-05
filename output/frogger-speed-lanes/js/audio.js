export class AudioManager {
  constructor() {
    this.ctx = null;
    this.buffers = {};
    this.musicSource = null;
    this.musicGain = null;
    this.sfxGain = null;
    this.enabled = true;
    this.initAudio();
  }

  async initAudio() {
    try {
      this.ctx = new (window.AudioContext || window.webkitAudioContext)();
      this.musicGain = this.ctx.createGain();
      this.musicGain.gain.value = 0.3;
      this.musicGain.connect(this.ctx.destination);
      this.sfxGain = this.ctx.createGain();
      this.sfxGain.gain.value = 0.5;
      this.sfxGain.connect(this.ctx.destination);
      await this.generateSounds();
    } catch (e) {
      console.warn('Audio init failed:', e);
      this.enabled = false;
    }
  }

  async generateSounds() {
    const generateTone = (freq, duration, type = 'sine', volume = 1) => {
      const sampleRate = this.ctx.sampleRate;
      const length = sampleRate * duration;
      const buffer = this.ctx.createBuffer(1, length, sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < length; i++) {
        const t = i / sampleRate;
        const envelope = Math.exp(-t * 3);
        let sample = 0;
        if (type === 'sine') sample = Math.sin(2 * Math.PI * freq * t);
        else if (type === 'square') sample = Math.sin(2 * Math.PI * freq * t) > 0 ? 1 : -1;
        else if (type === 'sawtooth') sample = 2 * (t * freq - Math.floor(t * freq + 0.5));
        else if (type === 'noise') sample = Math.random() * 2 - 1;
        data[i] = sample * envelope * volume;
      }
      return buffer;
    };

    this.buffers.jump = generateTone(440, 0.1, 'sine', 0.3);
    this.buffers.coin = generateTone(880, 0.15, 'sine', 0.4);
    this.buffers.hit = generateTone(150, 0.3, 'square', 0.5);
    this.buffers.levelup = generateTone(660, 0.4, 'sine', 0.3);
    this.buffers.win = generateTone(523, 0.5, 'sine', 0.4);
    this.buffers.gameover = generateTone(110, 1.0, 'sawtooth', 0.4);

    const musicBuffer = this.ctx.createBuffer(2, this.ctx.sampleRate * 4, this.ctx.sampleRate);
    const notes = [220, 247, 262, 294, 330, 349, 392, 440];
    for (let ch = 0; ch < 2; ch++) {
      const data = musicBuffer.getChannelData(ch);
      for (let i = 0; i < data.length; i++) {
        const t = i / this.ctx.sampleRate;
        const noteIndex = Math.floor(t * 0.5) % notes.length;
        const freq = notes[noteIndex];
        data[i] = Math.sin(2 * Math.PI * freq * t) * 0.05 * Math.sin(2 * Math.PI * 0.5 * t);
      }
    }
    this.buffers.music = musicBuffer;
  }

  playSound(name, volume = 1) {
    if (!this.enabled || !this.buffers[name]) return;
    if (this.ctx.state === 'suspended') await this.ctx.resume();
    const source = this.ctx.createBufferSource();
    source.buffer = this.buffers[name];
    const gain = this.ctx.createGain();
    gain.gain.value = volume;
    source.connect(gain);
    gain.connect(this.sfxGain);
    source.start();
  }

  playMusic() {
    if (!this.enabled || !this.buffers.music) return;
    if (this.ctx.state === 'suspended') await this.ctx.resume();
    this.stopMusic();
    this.musicSource = this.ctx.createBufferSource();
    this.musicSource.buffer = this.buffers.music;
    this.musicSource.loop = true;
    this.musicSource.connect(this.musicGain);
    this.musicSource.start();
  }

  stopMusic() {
    if (this.musicSource) {
      this.musicSource.stop();
      this.musicSource.disconnect();
      this.musicSource = null;
    }
  }

  playJump() { this.playSound('jump'); }
  playCoin() { this.playSound('coin'); }
  playHit() { this.playSound('hit'); }
  playLevelUp() { this.playSound('levelup'); }
  playWin() { this.playSound('win'); }
  playGameOver() { this.playSound('gameover'); }
}
