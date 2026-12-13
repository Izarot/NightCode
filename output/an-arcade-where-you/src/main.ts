import { getInput } from './input';
import { Canon } from './physics';
import { drawBackground, drawBubble, drawParticles, PALETTE } from './rendering';
import { drawHUD } from './ui';
import { initState, loadHighScore, saveHighScore } from './gamestate';
import { clamp, randomColorFromPalette } from './utils';
const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
function playPopSound() {
  const osc = audioCtx.createOscillator();
  const gain = audioCtx.createGain();
  osc.type = 'sine';
  osc.frequency.value = 800;
  gain.gain.value = 0.1;
  osc.connect(gain);
  gain.connect(audioCtx.destination);
  osc.start();
  setTimeout(()=>osc.stop(), 200);
}
const canvas = document.getElementById('game') as HTMLCanvasElement;
const ctx = canvas.getContext('2d')!;
let width = canvas.width;
let height = canvas.height;
const resizeObserver = new ResizeObserver((entries) => {
  const entry = entries[0];
  if(entry.contentRect.width === width && entry.contentRect.height === height) return;
  width = entry.contentRect.width;
  height = entry.contentRect.height;
  canvas.width = width * window.devicePixelRatio;
  canvas.height = height * window.devicePixelRatio;
  ctx.scale(window.devicePixelRatio, window.devicePixelRatio);
});
resizeObserver.observe(document.body);
const input = getInput(canvas);
const canon = new Canon();
const state = initState();
let lastTime = 0;
letanimationId: number;
function gameLoop(time: number) {
  const dt = time - lastTime;
  lastTime = time;
  // Update game logic
  const inputState = input.getState();
  canon.update(dt, inputState);
  state.update(dt);
  // Render
  drawBackground(ctx, width, height);
  for (const bubble of state.bubbles) {
    drawBubble(ctx, bubble, PALETTE);
  }
  drawParticles(ctx, state.particles);
  drawHUD(ctx, state);
  animationId = requestAnimationFrame(gameLoop);
}
animationId = requestAnimationFrame(gameLoop);
