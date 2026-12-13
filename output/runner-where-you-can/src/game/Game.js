import { Player } from './Player.js';
import { BoostZone } from './BoostZone.js';
import { ObstacleManager } from './ObstacleManager.js';
import { HUD } from './HUD.js';
import { Input } from '../core/input.js';
import { PALETTE, hslToHex } from '../core/color.js';
import { randomRange } from '../core/math.js';
import { Storage } from '../core/storage.js';

export class Game {
  constructor(canvas, ctx) {
    this.canvas = canvas;
    this.ctx = ctx;
    this.width = canvas.clientWidth;
    this.height = canvas.clientHeight;
    this.player = new Player(this.width, this.height);
    this.boostZones = [];
    this.obstacleManager = new ObstacleManager(this.width, this.height);
    this.hud = new HUD(this.width, this.height);
    this.input = new Input();
    this.worldSpeed = 200;
    this.distance = 0;
    this.boostsCollected = 0;
    this.running = false;
    this.state = 'start'; // start, playing, gameover, paused
    this.lastTime = 0;
    this.audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    this.spawnBoostZone();
  }
  start() {
    this.running = true;
    requestAnimationFrame(this.loop.bind(this));
  }
  loop(time) {
    if (!this.running) return;
    const dt = Math.min((time - this.lastTime) / 1000, 0.1);
    this.lastTime = time;
    this.update(dt);
    this.draw();
    requestAnimationFrame(this.loop.bind(this));
  }
  update(dt) {
    if (this.state === 'playing') {
      this.player.update(dt, this.input);
      this.worldSpeed = this.player.speed;
      this.distance += this.worldSpeed * dt;
      // boost zones
      for (let i = this.boostZones.length - 1; i >= 0; i--) {
        const zone = this.boostZones[i];
        zone.update(dt, this.worldSpeed);
        if (this.checkCollision(this.player.getBounds(), zone)) {
          this.player.activateBoost(zone.getColor());
          this.boostsCollected++;
          this.playSound('boost');
          this.boostZones.splice(i, 1);
          this.spawnBoostZone();
        } else if (zone.isOffscreen()) {
          this.boostZones.splice(i, 1);
          this.spawnBoostZone();
        }
      }
      // obstacles
      const playerColorIndex = PALETTE.findIndex(c => hslToHex(c.h, c.s, c.l) === this.player.color);
      this.obstacleManager.update(dt, this.worldSpeed, playerColorIndex);
      const collision = this.obstacleManager.checkCollision(this.player.getBounds());
      if (collision) {
        if (collision.colorMatch) {
          this.boostsCollected += 10; // bonus
          this.playSound('match');
        } else {
          this.gameOver();
        }
      }
      this.hud.update(dt, this.distance, this.boostsCollected, playerColorIndex);
    }
  }
  draw() {
    const ctx = this.ctx;
    ctx.clearRect(0, 0, this.width, this.height);
    // background parallax
    this.drawBackground();
    // boost zones
    for (const zone of this.boostZones) zone.draw(ctx);
    // obstacles
    this.obstacleManager.draw(ctx);
    // player
    this.player.draw(ctx);
    // HUD
    this.hud.draw(ctx, this.player.color, this.player.speed, this.player.baseSpeed, this.player.baseSpeed * 2.2);
    // state overlays
    if (this.state === 'start') this.drawStartScreen();
    else if (this.state === 'gameover') this.drawGameOver();
    else if (this.state === 'paused') this.drawPause();
  }
  drawBackground() {
    const ctx = this.ctx;
    // distant mountains
    ctx.fillStyle = '#222';
    ctx.beginPath();
    ctx.moveTo(0, this.height * 0.7);
    for (let x = 0; x <= this.width; x += 50) {
      ctx.lineTo(x, this.height * 0.7 - Math.sin(x * 0.01) * 50);
    }
    ctx.lineTo(this.width, this.height);
    ctx.lineTo(0, this.height);
    ctx.fill();
    // grid lines
    ctx.strokeStyle = '#333';
    ctx.lineWidth = 1;
    for (let i = 0; i < 10; i++) {
      const y = this.height * 0.7 + i * 20;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(this.width, y);
      ctx.stroke();
    }
  }
  checkCollision(a, b) {
    return a.x < b.x + b.width && a.x + a.w > b.x && a.y < b.y + b.height && a.y + a.h > b.y;
  }
  spawnBoostZone() {
    const lastX = this.boostZones.length ? this.boostZones[this.boostZones.length-1].x : this.width;
    const x = lastX + randomRange(400, 800);
    this.boostZones.push(new BoostZone(x, this.width, this.height));
  }
  gameOver() {
    this.state = 'gameover';
    this.playSound('gameover');
  }
  drawStartScreen() {
    const ctx = this.ctx;
    ctx.fillStyle = 'rgba(0,0,0,0.7)';
    ctx.fillRect(0, 0, this.width, this.height);
    ctx.font = '40px Orbitron, sans-serif';
    ctx.fillStyle = '#fff';
    ctx.textAlign = 'center';
    ctx.fillText('CHROMA RUNNER', this.width/2, this.height/2 - 50);
    ctx.font = '20px Orbitron, sans-serif';
    ctx.fillText('Tap to Run', this.width/2, this.height/2 + 20);
    ctx.textAlign = 'left';
  }
  drawGameOver() {
    const ctx = this.ctx;
    ctx.fillStyle = 'rgba(0,0,0,0.8)';
    ctx.fillRect(0, 0, this.width, this.height);
    ctx.font = '40px Orbitron, sans-serif';
    ctx.fillStyle = '#fff';
    ctx.textAlign = 'center';
    ctx.fillText('GAME OVER', this.width/2, this.height/2 - 80);
    ctx.font = '20px Orbitron, sans-serif';
    ctx.fillText(`Distance: ${Math.floor(this.distance/1000)} km`, this.width/2, this.height/2 - 20);
    ctx.fillText(`Boosts: ${this.boostsCollected}`, this.width/2, this.height/2 + 10);
    ctx.fillText('Tap to Retry', this.width/2, this.height/2 + 60);
    ctx.textAlign = 'left';
  }
  drawPause() {
    const ctx = this.ctx;
    ctx.fillStyle ='rgba(0,0,0,0.5)';
    ctx.fillRect(0, 0, this.width, this.height);
    ctx.font = '40px Orbitron, sans-serif';
    ctx.fillStyle = '#fff';
    ctx.textAlign = 'center';
    ctx.fillText('PAUSED', this.width/2, this.height/2);
    ctx.font = '20px Orbitron, sans-serif';
    ctx.fillText('Press ESC to Resume', this.width/2, this.height/2 + 40);
    ctx.textAlign = 'left';
  }
  playSound(type) {
    if (!this.audioCtx) return;
    const ctx = this.audioCtx;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);
    if (type === 'boost') {
      osc.frequency.setValueAtTime(440, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(880, ctx.currentTime + 0.1);
      gain.gain.setValueAtTime(0.1, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.2);
      osc.start();
      osc.stop(ctx.currentTime + 0.2);
    } else if (type === 'match') {
      osc.frequency.setValueAtTime(660, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(1320, ctx.currentTime + 0.05);
      gain.gain.setValueAtTime(0.15, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.15);
      osc.start();
      osc.stop(ctx.currentTime + 0.15);
    } else if (type === 'gameover') {
      osc.frequency.setValueAtTime(440, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(110, ctx.currentTime + 0.5);
      gain.gain.setValueAtTime(0.2, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.5);
      osc.start();
      osc.stop(ctx.currentTime + 0.5);
    }
  }
  handleClick() {
    if (this.state === 'start') {
      this.state = 'playing';
    } else if (this.state === 'gameover') {
      this.reset();
    }
  }
  handleKey(e) {
    if (e.code === 'Escape') {
      if (this.state === 'playing') this.state = 'paused';
      else if (this.state === 'paused') this.state = 'playing';
    }
  }
  reset() {
    this.player = new Player(this.width, this.height);
    this.boostZones = [];
    this.obstacleManager = new ObstacleManager(this.width, this.height);
    this.hud = new HUD(this.width, this.height);
    this.worldSpeed = 200;
    this.distance = 0;
    this.boostsCollected = 0;
    this.state = 'playing';
    this.spawnBoostZone();
  }
}
window.addEventListener('click', () => game.handleClick());
window.addEventListener('keydown', e => game.handleKey(e));