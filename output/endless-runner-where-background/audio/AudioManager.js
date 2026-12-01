// Simple Web Audio SFX
class AudioManager{
  constructor(){ this.context = new (window.AudioContext || window.webkitAudioContext)(); }
  playSFX(name, freq, duration){ const osc = this.context.createOscillator(); const gain = this.context.createGain(); osc.connect(gain); gain.connect(this.context.destination); osc.frequency.value = freq; osc.type = 'sine'; gain.gain.value = 0.1; osc.start(this.context.currentTime); osc.stop(this.context.currentTime + duration/1000); }
  jump(){ this.playSFX('jump', 440, 100); }
  land(){ this.playSFX('land', 220, 200); }
  death(){ this.playSFX('death', 110, 500); }
  coin(){ this.playSFX('coin', 523, 50); }
}
const audio = new AudioManager();
