import { InputManager } from './InputManager.js';
import { PhysicsEngine } from './PhysicsEngine.js';
import { Renderer } from './Renderer.js';
import { Ball } from '../entities/Ball.js';
import { Block } from '../entities/Block.js';
import { ParticleSystem } from '../entities/Particle.js';
import { HUD } from '../ui/HUD.js';
import { AudioManager } from '../audio/AudioManager.js';
import { CONSTANTS } from '../utils/Constants.js';
import { ColorCycler } from '../utils/ColorCycler.js';

export class Game {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.resize();
    window.addEventListener('resize', () => this.resize());

    this.input = new InputManager();
    this.physics = new PhysicsEngine();
    this.renderer = new Renderer(this.ctx);
    this.audio = new AudioManager();
    this.colorCycler = new ColorCycler();
    this.hud = new HUD();
    this.particles = new ParticleSystem();

    this.ball = new Ball(this.canvas.width / 2, this.canvas.height / 2);
    this.blocks = [];
    this.score = 0;
    this.lives = 3;
    this.highScore = parseInt(localStorage.getItem('echoBounceHighScore')) || 0;
    this.level = 1;
    this.gameTime = 0;
    this.lastTime = 0;
    this.running = false;
    this.gameOver = false;
    this.win = false;

    this.initBlocks();
  }

  resize() {
    this.canvas.width = window.innerWidth;
    this.canvas.height = window.innerHeight;
    if (this.ball) {
      this.ball.x = this.canvas.width / 2;
      this.ball.y = this.canvas.height / 2;
    }
    this.initBlocks();
  }

  initBlocks() {
    this.blocks = [];
    const cols = 4 + this.level;
    const rows = 4;
    const blockW = 80;
    const blockH = 30;
    const padding = 10;
    const startX = (this.canvas.width - (cols * (blockW + padding))) / 2;
    const startY = 100;
    const colors = ['#ff4444', '#ff8800', '#ffdd00', '#44ff44', '#3366ff', '#cc33ff'];
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const x = startX + c * (blockW + padding);
        const y = startY + r * (blockH + padding);
        const color = colors[Math.floor(Math.random() * colors.length)];
        this.blocks.push(new Block(x, y, blockW, blockH, color));
      }
    }
  }

  init() {
    this.audio.init();
    this.hud.init(this);
  }

  start() {
    this.running = true;
    this.lastTime = performance.now();
    this.loop(this.lastTime);
  }

  loop(time) {
    if (!this.running) return;
    const dt = (time - this.lastTime) / 1000;
    this.lastTime = time;
    this.gameTime += dt;

    this.update(dt);
    this.render();

    requestAnimationFrame((t) => this.loop(t));
  }

  update(dt) {
    if (this.gameOver || this.win) return;

    this.input.update();
    this.physics.updateBall(this.ball, this.input, dt, this.canvas);
    this.colorCycler.update(dt);
    this.ball.color = this.colorCycler.currentColor;

    // Ball-block collisions
    const hitBlocks = [];
    for (let i = this.blocks.length - 1; i >= 0; i--) {
      const block = this.blocks[i];
      if (this.physics.checkCircleRectCollision(this.ball, block)) {
        hitBlocks.push(block);
        this.blocks.splice(i, 1);
      }
    }

    if (hitBlocks.length > 0) {
      this.audio.play('blockBreak');
      this.score += hitBlocks.length * 100;
      this.ball.grow(hitBlocks.length);
      hitBlocks.forEach(b => this.particles.emit(b.x + b.w/2, b.y + b.h/2));
      if (this.blocks.length === 0) {
        this.level++;
        this.initBlocks();
        this.ball.reset(this.canvas.width / 2, this.canvas.height / 2);
      }
    }

    // Ball shrinkage
    if (hitBlocks.length === 0) {
      this.ball.shrink(dt);
    }

    // Wall collisions handled in physics

    // Check ball out of bounds (bottom)
    if (this.ball.y - this.ball.radius > this.canvas.height) {
      this.lives--;
      this.audio.play('lifeLost');
      if (this.lives <= 0) {
        this.gameOver = true;
        this.saveHighScore();
      } else {
        this.ball.reset(this.canvas.width / 2, this.canvas.height / 2);
      }
    }

    this.particles.update(dt);
    this.hud.update(this);
  }

  render() {
    this.renderer.clear(this.canvas.width, this.canvas.height);
    this.renderer.drawBackground(this.canvas.width, this.canvas.height);
    this.blocks.forEach(b => this.renderer.drawBlock(b));
    this.renderer.drawBall(this.ball);
    this.particles.render(this.renderer);
    this.hud.render(this);
  }

  saveHighScore() {
    if (this.score > this.highScore) {
      this.highScore = this.score;
      localStorage.setItem('echoBounceHighScore', this.highScore.toString());
    }
  }
}