import { Game } from './game.js';

const canvas = document.getElementById('gameCanvas');
const game = new Game(canvas);

function resize() {
    const dpr = window.devicePixelRatio || 1;
    constrect = canvas.getBoundingClientRect();
    canvas.width = rect.width * dpr;
    canvas.height = rect.height * dpr;
}

window.addEventListener('resize', resize);
resize();
game.start();
