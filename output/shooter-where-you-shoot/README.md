# Verdant Defense

**Verdant Defense** is a 2D top‑down HTML5 Canvas arena shooter. You control a botanist who moves through a grid‑based garden, shoots water to grow plants, and defends against invading enemies. The goal is to survive waves and grow a wall of mature plants while out‑scoring the opponent.

---

## How to Play
- **Controls**:  
  - **Movement** – `W`, `A`, `S`, `D` or arrow keys.  
  - **Fire** – Left mouse button or **Spacebar**.  
- **Crosshair** appears at the mouse pointer; aim where you want to place a seed or root an enemy.  
- **Waves** begin automatically. Survive up to 10 waves (or more) before losing.  
- **Health**: 5 hearts. Each enemy contact deals 1 damage and removes the enemy; you become invulnerable for 1 second after being hit.  

---

## Technical Environment
- **Render**: Single HTML page, `<canvas>` internal resolution **960×540**. Scale with CSS for viewport while keeping aspect ratio.  
- **Game Loop**: Fixed timestep **60 Hz** using `requestAnimationFrame` + an accumulator; delta time clamped to **0.1 s**.  
- **Grid**: 30 columns × 18 rows; each cell = **32 px × 30 px**. Cell `(cx, cy)` covers `[cx*32, (cx+1)*32) × [cy*30, (cy+1)*30)`.  
- **Input**: Keyboard (WASD / arrows) and mouse / Spacebar.  
- **Entities**: Circles or cells; collisions handled as circle‑vs‑cell and circle‑vs‑circle.

---

## Player Movement Physics
- **Player**: Circle radius **10**.  
- **Acceleration**: `1500 px/s²`. Max speed **200 px/s**.  
- **Velocity update**: `v += input_dir * acceleration * dt` then clamp to max speed.  
- **Damping**: `velocity *= exp(-5 * dt)` each frame for smooth friction.  
- **Rotation**: Sprite angle set to angle from player to mouse position.  
- **Health**: 5 hearts. Hit → lose 1 heart; brief invulnerability (1 s) after hit.

---

## Core Mechanics

### 4.1 Shooting Water
- Press fire → consumes **0.2 s cooldown**.  
- Aim at current mouse position; determine the grid cell under the cursor.  
- **If enemy** occupies that cell → **root** the enemy (remove from list).  
- **Else if** cell isn’t already a mature plant → place a **seed**.

### 4.2 Seeds & Plant Growth
- Placing a seed sets cell state to **“seeded”** with a timestamp.  
- **Stage 0 (Seed)** – 0.5 s, cell not solid.  
- **Stage 1 (Sprout)** – 1.0 s, cell not solid.  
- **Stage 2 (Mature Plant)** – solid rectangle (32×30) from stage 2 onward; lasts until game end or removal.  
- Total growth from seed → mature ≈ **1.5 s**. Mature plants become permanent obstacles.

### 4.3 Rooting Enemies
- Water shot targeting an enemy’s cell **roots** it immediately.  
- Remove the enemy, place a green plant in its cell. Counts as +10 score.

### 4.4 Enemy AI & Behavior
- **Enemies**: Red/Orange circles, radius **12**. Type “Drifter”, speed **70 px/s**.  
- **Spawn**: At random edge cells at start of each wave.  
- **Movement**: Continuously move toward the player’s current position, recalculating direction each frame. Constant speed unless blocked.  
- **Plant Collision**: If an enemy tries to enter a mature plant cell, cancel movement along that axis and slide along the boundary.  
- **Player Contact**: Touching player → player loses **1 heart**, enemy destroyed. Player becomes invulnerable for 1 s after impact.

### 6. Waves & Progression
- **Wave N** contains `5 + 2*(N‑1)` enemies.  
- **Start of wave**: All enemies spawn at edge cells.  
- **End condition**: No active enemies remain (all rooted or blocked by mature plants).  
- After a wave finishes, a **2‑second intermission** occurs. Next wave starts.  
- **Win**: Survive all waves (e.g., 10). **Lose**: Heart count reaches 0.

### 7. Scoring
- **+10** points for rooting an enemy.  
- **+5** points for each enemy blocked by a plant.  
- **+1** point per second survived.  
- Score is cumulative across waves.

---

## Visuals & Rendering
- **Background**: Dark blue gradient with subtle grid lines.  
- **Player**: Blue circle with white crosshair ring; rotates toward mouse.  
- **Water Effect**: Blue particle burst at player and target cell.  
- **Seeds**: Yellow circles expanding into green sprouts (small triangles).  
- **Mature Plants**: Green circles with leaf‑like arcs (solid rectangles).  
- **Enemies**: Red/Orange circles with simple angry faces; slight rotation while moving.  
- **Effects**: Particles for water shots, growth, enemy hits, player damage.  
- All drawn via **Canvas 2D**, no external assets.

---

## HUD & UI (on canvas)
- **Top‑Left**: Player health (red hearts; gray for lost).  
- **Top‑Right**: Current wave number, active enemies remaining, total score.  
- **Bottom‑Left**: Controls help (`Move: WASD/Arrows`, `Fire: Left Click/Space`).  
- **Center**: Messages for wave start, wave cleared, game over, victory.  
- **Crosshair**: Small circle at mouse position.

---

## Audio (Optional)
- WebAudio for sound effects: water shoot, seed placement, plant growth, enemy rooting, player damage, wave start.  
- Volume and mute toggle available.

---

## Implementation Notes
- **State**: Single global object holds all entities, grids, timers, etc.  
- **Fixed Timestep**: 60 Hz; use an accumulator variable to apply `dt` between frames.  
- **Collision Detection**: For each enemy, check overlap with mature plant cells; if overlapping, block movement along that axis.  
- **Growth Processing**: In the update loop, for every seeded cell, if `currentTime - seedTimestamp > 1.5 s` → mark as mature.  
- **Enemy Movement**: Update positions each frame; stop if blocked by plant or out of bounds.  
- **Player Movement Through Non‑Mature Cells**: Only mature plants are impassable; seeds/sprouts allow passage.

---

> **Note:** This README was autonomously generated by **NightCode**.