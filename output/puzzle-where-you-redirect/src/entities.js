export function initEntities(ctx) {
  const GW = 32, GH = 18, CS = 40;
  const grid = [];
  for (let x = 0; x < GW; x++) { grid[x] = []; for (let y = 0; y < GH; y++) grid[x][y] = { type: 'empty', water: 0, rot: 0, active: false }; }
  const sources = [];
  const targets = [];
  const walls = [];
  const evapZones = [];
  const redirectors = [];
  let cursor = { x: 0, y: 0, vx: 0, vy: 0 };
  let activeTool = 'slope';
  let activeRot = 0;
  let lastAction = 0;
  return { grid, sources, targets, walls, evapZones, redirectors, GW, GH, CS, cursor, activeTool, activeRot, lastAction, setCursor, placeRedirector, rotateRedirector, cycleTool, updateWater };
}
function setCursor(entities, tx, ty) {
  const g = entities.grid; const GW = entities.GW; const GH = entities.GH;
  let cx = Math.max(0, Math.min(GW-1, Math.round(tx/40)));
  let cy = Math.max(0, Math.min(GH-1, Math.round(ty/40)));
  entities.cursor.x = cx;
  entities.cursor.y = cy;
}
function placeRedirector(entities, now) {
  const { grid, redirectors, cursor, activeTool, activeRot, lastAction } = entities;
  if (now - entities.lastAction < 150) return;
  const g = grid[cursor.x][cursor.y];
  if (g.type !== 'empty') return;
  redirectors.push({ x: cursor.x, y: cursor.y, type: activeTool, rot: activeRot });
  entities.lastAction = now;
}
function rotateRedirector(entities, now) {
  const { redirectors, cursor, lastAction } = entities;
  if (now - entities.lastAction < 150) return;
  const idx = redirectors.findIndex(r => r.x === cursor.x && r.y === cursor.y);
  if (idx === -1) return;
  redirectors[idx].rot = (redirectors[idx].rot + 90) % 360;
  entities.lastAction = now;
}
function cycleTool(entities, dir) {
  const tools = ['slope', '\\', 'splitter', 'valve', 'eraser'];
  const i = tools.indexOf(entities.activeTool);
  entities.activeTool = tools[(i + dir + tools.length) % tools.length];
}
function updateWater(entities, dt) {
  const { grid, sources, targets, walls, evapZones, redirectors, GW, GH, CS } = entities;
  // Emission
  for (const s of sources) {
    const cell = grid[s.x][s.y];
    cell.water += s.emissionRate * dt;
    if (cell.water > 1) {
      const excess = cell.water - 1;
      cell.water = 1;
      // push down
      if (s.y + 1 < GH) { grid[s.x][s.y+1].water += excess; }
    }
  }
  // Gravity flow
  for (let x = 0; x < GW; x++) {
    for (let y = GH-2; y >= 0; y--) {
      const cell = grid[x][y];
      if (cell.water > 0 && cell.type !== 'wall') {
        const below = grid[x][y+1];
        if (below.type === 'empty' || below.water < 1) {
          const move = Math.min(cell.water, 1 - below.water);
          cell.water -= move;
          below.water += move;
        }
      }
    }
  }
  // Redirector deflection (simple)
  for (const r of redirectors) {
    const cell = grid[r.x][r.y];
    if (cell.type === 'slope') {
      // placeholder deflection logic
    }
  }
  // Evaporation
  const rate = 0.001 * dt;
  for (let x = 0; x < GW; x++) {
    for (let y = 0; y < GH; y++) {
     const cell = grid[x][y];if (cell.water > 0) {cell.water -= rate;if (cell.water < 0) cell.water = 0;}return { grid, sources, targets, walls, evapZones, redirectors, GW, GH, CS, cursor, activeTool, activeRot, lastAction, setCursor, placeRedirector, rotateRedirector, cycleTool, updateWater };
