import { GameLoop } from './src/systems/game-loop.js';
import { Input } from './src/systems/input.js';
import { Level } from './src/systems/level.js';
import { TwinManager } from './src/twin-manager.js';
import { Renderer } from './src/render/renderer.js';
import { Audio } from './src/systems/audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

function resize() {
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
}
window.addEventListener('resize', resize);
resize();

const input = new Input();
const level = new Level();
const audio = new Audio();
const twinManager = new TwinManager(level, audio);
const renderer = new Renderer(canvas, ctx, twinManager, level);
const gameLoop = new GameLoop(twinManager, level, input, renderer, audio);

gameLoop.start();