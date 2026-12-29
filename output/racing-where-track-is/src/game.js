import { Track } from './track.js';
import { Player } from './player.js';
import { drawHUD } from './hud.js';
import { dist } from './utils.js';

const TARGET_LAPS = 3;
const FIXED_DT = 1 / 60;

export class Game {
    constructor(canvas) {
        this.canvas = canvas;
        this.ctx = canvas.getContext('2d');
        this.state = 'MENU'; // MENU, COUNTDOWN, RACING, GAMEOVER

        this.track = new Track();
        this.player = new Player();

        this.keys = {};
        this.lap = 0;
        this.timer = 0;
        this.countdownTime = 3;
        this.score = 0;
        this.highScore = parseInt(localStorage.getItem('looprace_highscore') || '0', 10);

        this.audioCtx = null;

        this.lastTime = 0;
        this.accumulator = 0;

        this.setupInput();
    }

    setupInput() {
        const down = (e) => { this.keys[e.key] = true; };
        const up = (e) => { this.keys[e.key] = false; };
        window.addEventListener('keydown', down);
        window.addEventListener('keyup', up);
    }

    initAudio() {
        if (!this.audioCtx) {
            this.audioCtx = new (window.AudioContext || window.webkitAudioContext)();
        }
        if (this.audioCtx.state === 'suspended') {
            this.audioCtx.resume();
        }
    }

    playTone(freq, type = 'square', duration = 0.1) {
        if (!this.audioCtx) return;
        const osc = this.audioCtx.createOscillator();
        const gain = this.audioCtx.createGain();
        osc.type = type;
        osc.frequency.setValueAtTime(freq, this.audioCtx.currentTime);
        gain.gain.setValueAtTime(0.1, this.audioCtx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, this.audioCtx.currentTime + duration);
        osc.connect(gain);
        gain.connect(this.audioCtx.destination);
        osc.start();
        osc.stop(this.audioCtx.currentTime + duration);
    }

    startGame() {
        this.state = 'COUNTDOWN';
        this.track = new Track();
        this.player = new Player();
        this.timer = 0;
        this.countdownTime = 3;
        this.lap = 0;
        this.score = 0;
        this.initAudio();
        this.playTone(440, 'square', 0.1);
    }

    update(dt) {
        if (this.state === 'MENU') {
            if (this.keys[' ']) {
                this.startGame();
                this.keys[' '] = false;
            }
            return;
        }

        if (this.state === 'COUNTDOWN') {
            this.countdownTime -= dt;
            if (this.countdownTime <= 0) {
                this.state = 'RACING';
                this.countdownTime = 0;
                this.playTone(880, 'square', 0.2);
            }
            return;
        }

        if (this.state === 'RACING') {
            this.track.update(dt);
            this.player.update(dt, this.track);
            this.timer += dt;

            // Lap logic handled in player.update, but sync lap display
            this.lap = this.player.laps;

            if (this.lap >= TARGET_LAPS) {
                this.endGame(true);
            }

            if (this.track.collapsed) {
                this.endGame(false);
            }
            return;
        }

        if (this.state === 'GAMEOVER') {
            if (this.keys[' ']) {
                this.startGame();
                this.keys[' '] = false;
            }
            return;
        }
    }

    endGame(won) {
        this.state = 'GAMEOVER';
        let bonus = 0;
        if (won) {
            bonus = Math.max(0, 500 - Math.floor(this.timer));
            this.playTone(600, 'square', 0.3);
            this.playTone(800, 'square', 0.3);
        } else {
            this.playTone(150, 'sawtooth', 0.5);
        }
        this.score = this.lap * 100 + bonus;
        if (this.score > this.highScore) {
            this.highScore = this.score;
            localStorage.setItem('looprace_highscore', this.highScore.toString());
        }
    }

    draw() {
        const ctx = this.ctx;
        const w = this.canvas.width;
        const h = this.canvas.height;

        // Clear
        ctx.fillStyle = '#050505';
        ctx.fillRect(0, 0, w, h);

        // Center view logic (simple fixed camera for now, could track player)
        // For responsive, we just draw relative to canvas size
        const cx = w / 2;
        const cy = h / 2;

        ctx.save();
        ctx.translate(cx, cy);
        ctx.scale(0.8, 0.8); // Scale down track to fit mobile

        this.track.draw(ctx);
        this.player.draw(ctx);
        ctx.restore();

        drawHUD(ctx, {
            lap: this.lap,
            target: TARGET_LAPS,
            time: this.timer,
            speed: this.player.speed,
            trackScale: this.track.getScale(),
            score: this.score,
            highScore: this.highScore,
            state: this.state,
            countdownTime: this.countdownTime
        });
    }

    loop(timestamp) {
        const dt = (timestamp - this.lastTime) / 1000;
        this.lastTime = timestamp;

        this.accumulator += dt;
        while (this.accumulator >= FIXED_DT) {
            this.update(FIXED_DT);
            this.accumulator -= FIXED_DT;
        }

        this.draw();
        requestAnimationFrame((t) => this.loop(t));
    }

    start() {
        this.lastTime = performance.now();
        requestAnimationFrame((t) => this.loop(t));
    }
}