export function start(updateRenderCycle) {
  const ctx = updateRenderCycle.ctx;
  const canvas = updateRenderCycle.canvas;
  let last = 0;
  const dt = 1/60;
  let accumulator = 0;
  let entities = updateRenderCycle.entities;
  let renderer = updateRenderCycle.renderer;
  let input = updateRenderCycle.input;
  function loop(timestamp) {
    const delta = timestamp - last;
    last = timestamp;
    accumulator += delta;
    while (accumulator >= dt) {
      entities.update(dt);
      accumulator -= dt;
    }
    const alpha = accumulator / dt;
    renderer.render(entities, alpha);
    input.handleFrame();
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);
}