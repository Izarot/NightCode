import { Game } from './game.js';
import { Renderer } from './renderer.js';
import { Audio } from './audio.js';
import { Input } from './input.js';

const canvas = document.getElementById('game-canvas');
const renderer = new Renderer(canvas);
const audio = new Audio();
const game = new Game(renderer, audio);
const input = new Input();

input.onMove = (dir) => game.move(dir);
input.onRestart = () => game.restart();

function resize() {
  renderer.resize();
  game.resize();
}
window.addEventListener('resize', resize);
resize();

let lastTime = 0;
function loop(time) {
  const dt = (time - lastTime) / 1000;
  lastTime = time;
  game.update(dt);
  renderer.render(game.state);
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);