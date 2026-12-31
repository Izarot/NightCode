# DUST TO DUST  

**Version:** 1.0 | **Platform:** HTML5 Canvas (Vanilla JS / TypeScript) | **Resolution:** 1920×1080 (Scalable) | **Target:** 60 FPS Fixed Timestep  

---

## 🎮 What’s It About?
*Twin‑stick arena shooter* where **the reticle *is* the vacuum**.  
You move → your movement creates **dust trails**.  
Hold RMB/LT → **Inhale** pulls dust toward the crosshair, turning it into **Pressure (Ammo)**.  
Fire LMB/RT → shoots **projectiles** that consume that pressure.  
Destroy enemy “Grime Nests” to clear waves.

> *“Ammo is inhaled, not picked up.”*  

---

## 📜 Core Gameplay Loop
1. **Traverse** – Move with WASD or left stick; each step emits a dust trail.  
2. **Aim/Inhale** – Right stick / mouse position + **RMB** (LT) activates the suction field around the reticle.  
3. **Convert** – Suck particles → dust enters the **Vacuum Chamber**, becoming **Pressure (Ammo)**.  
4. **Exhale/Fire** – Hold **LMB** (RT) while *not* inhaling to charge a **Compactor Slug**; tap for an instant **Cyclone Burst**.  
5. **Survive** – Enemies spawn from “Grime Nests”; destroy nests to survive wave attacks.

---

## ⚙️ Player Movement Physics (Kinematic Rigidbody)

```ts
const PHYS = {
  MAX_SPEED: 320,
  ACCELERATION: 2800,
  DECELERATION: 4200,
  AIR_DRAG: 0.985,
  DASH_SPEED: 900,
  DASH_DURATION: 0.12,
  DASH_COOLDOWN: 0.8,
  DASH_IFRAMES: 0.15,
  CORNER_CORRECTION_RADIUS: 4,
};
```

*Fixed‑step `dt` timestep, deterministic Verlet‑style integration.*  
See **Movement Logic** below for full update.

---

### 2.1. Movement Update (`updateMovement`)
```js
function updateMovement(input, dt) {
  const intent = input.normalized();          // deadzone handled elsewhere
  
  // Accelerate / Decelerate
  if (intent.mag() > 0.01) {
    velocity = velocity.add(intent.mul(PHYS.ACCELERATION * dt));
    if (velocity.mag() > PHYS.MAX_SPEED) velocity = velocity.normalize().mul(PHYS.MAX_SPEED);
  } else {
    const decelForce = PHYS.DECELERATION * dt;
    if (velocity.mag() < decelForce) velocity = Vec2.ZERO;
    else velocity = velocity.normalize().mul(velocity.mag() - decelForce);
  }

  // Dash state machine
  if (input.dashPressed && dashState === 'READY') {
    dashState = 'DASHING';
    dashTimer = PHYS.DASH_DURATION;
    velocity = intent.mul(PHYS.DASH_SPEED);
    if (intent.mag() < 0.01) velocity = facingDir.mul(PHYS.DASH_SPEED);
  }
  if (dashState === 'DASHING') {
    dashTimer -= dt;
    velocity *= 0.92;
    if (dashTimer <= 0) { dashState = 'COOLDOWN'; dashTimer = PHYS.DASH_COOLDOWN; }
  }
  if (dashState === 'COOLDOWN') { dashTimer -= dt; if (dashTimer <= 0) dashState = 'READY'; }

  pos = pos.add(velocity.mul(dt));
  resolveCollisions(pos, PLAYER_RADIUS);
  emitDustTrail(pos, velocity);
}
```

*Camera:* Lerp follow with look‑ahead; screen shake via additive trauma decay.

---

## 🌪️ The Vacuum Mechanic (Reticle = Nozzle)

| State      | Trigger                              | Behavior |
|------------|--------------------------------------|----------|
| **IDLE**   | Default                               | Nozzle retracted, passive scale 1.0→1.02. |
| **INHALING**| Hold **RMB** / **LT**                 | Extends nozzle, suction field (ellipse, 400×300 px, 350 px radius). Consumes 0 pressure. Time‑scale 1.0. |
| **OVERHEAT**| Pressure ≥ MAX                       | Red glow, venting particles; cannot inhale until fire used. |
| **JAMMED** | Inhale “Grime” (enemy projectile)     | Forced 1.5 s cooldown, sparks/coughing visual. |

*Suction Field Force:* `F = MAX_FORCE·(1‑dist/MAX_RANGE)^2·(particleMass/1.0)` → max 1800 px/s². Only inside a 120° cone pointing at the nozzle tip. Implemented with a spatial hash grid (cell 64 px).

---

## 💣 Dust Particles (Ammo Source)

| Type            | Value | Origin                                    |
|-----------------|-------|-------------------------------------------|
| Gray Dust       | +1.0  | Player motion, wall impacts, destroyed props |
| Golden Dust     | +8.0  | Elite kills, crate breaks                |
| Grime           | –5.0  | Enemy projectiles, boss debris           |

*Lifecycle:* Spawn → 4‑iteration Verlet physics → Suction check → Contact nozzle → Convert → Despawn. Max 500 active particles.

---

## 🔥 Pressure System (Ammo Meter)
- Capacity: **100 units**.
- Conversion rate: **60 units/s** while inhaling.
- Passive leak: **2 units/s**.
- Shot costs:
  - Primary burst: **8 units / 3 rounds** (0.08 s delay).
  - Alt‑fire slug: **25 units / 1 round** (high knockback).
- Overcharge (>100): caps at **150**, grants +20% fire rate & +15% projectile speed (decays 10 u/s).

---

## ⚔️ Combat Weapons

| Weapon | Description |
|--------|-------------|
| **Cyclone** (Auto‑Burst) | 3‑round burst, 5° spread. Projectile: `DustPellet` (speed 900 px/s, pierces overcharged). |
| **Compactor** (Alt‑Fire) | Hold LMB (no inhale) → charge bar fills (max 55 u). Release → `CompactorSlug` (speed 600 px/s, pushes enemies 200 px, creates Implosion Field). Cost: 25 + 15 per 0.1 s. |
| **Ultimate** | Q / RB → **Filter Purge**: clears grime, pushes enemies, refills pressure. Charge ring (radius 30 px, max 3 segments). |

---

## 🎨 Visuals & Rendering (Canvas 2D)

- **Render order:** Background → World FX → Particles (GPU instanced) → Entities → Projectiles → Impact particles → Lighting mask → HUD.  
- **Player:** Top‑down sprite (32×32 px) with animation states (Idle, Run, Dash, Inhale, Overheat). Separate transform for **Nozzle** (crosshair) – procedural Path2D mesh.  
- **Nozzle States:** Idle cylinder, Inhale extended +40%, Overheat steam vents, Fire recoil kickback. Dynamic texture shows pressure bands (blue → cyan → yellow → white/pulsing).  
- **Particle Atlas:** 4 textures (Gray, Gold, Grime, Spark) @16×16 px, batched via `drawImage`.  
- **Lighting:** Multiply lightmap (0.5× canvas) → upscaled, ambient dark grey `#1a1a2e`, vignette radial gradient.  

---

## 🖱️ Input Mapping

| Action | Keyboard | Gamepad | Notes |
|--------|----------|---------|-------|
| Move   | WASD     | Left Stick | Deadzone 0.15, circular clamp |
| Aim    | Mouse Pos| Right Stick | Absolute screen pos (KB+M); relative velocity accel curve `x^2·sign(x)` |
| Inhale | RMB / Shift | LT / L1 | Trigger value 0–1 → suction force 0–100% |
| Fire   | LMB     | RT / R1 | Tap = burst; hold = charge slug |
| Dash   | Space   | A / South / LB | Buffer 0.1 s |
| Ultimate | Q / E  | Right Stick Click (R3) / RB | Fade after 3 waves |
| Pause  | Esc     | Start | Suspend audio context |

---

## 🛠️ Technical Constraints & Performance Budget

- **Main thread:** ≤ 8 ms/frame (performance.now() guards). Offload heavy particle physics to Web Workers if needed.  
- **Draw calls:** < 50 (atlas batching, single tilemap draw pre‑rendered chunks).  
- **Memory:** < 150 MB (object pools for bullets, particles, enemies, numbers). Zero GC per frame.  
- **Input latency:** < 1 frame (requestAnimationFrame → poll → simulate → render).  
- **Reduce Motion:** Disables screen shake, hit pause, background parallax.  

---

## 🧩 Procedural Generation

- **Tilemap:** 64×64 tiles (32 px each) → 2048×2048 world.  
- **Wave Function Collapse** on 3×3 patterns; border walls; central 8×8 clear zone.  
- **Props:** Crates, pillars via Poisson disc sampling (min dist 80 px).  
- **Grime Nests:** Voronoi sites farthest from player spawn (max 3).  

---

## 📢 HUD / UI (Diegetic First)

- **Nozzle:** Pressure readout via dynamic texture (color bands). Tiny LED strip (Green/Yellow/Red).  
- **Health:** 3 floating “filter capsules” orbiting body (radius 28 px, speed 90°). Regrow one‑by‑one after 4 s damage.  
- **Meta Stats:**  
  - Top‑Left: Wave/Timer (`Monospace`, 18 px, white).  
  - Top‑Right: Score & multiplier (`x1.5`).  
  - Bottom‑Center: Dash cooldown arc widget (neon cyan).  
  - Bottom‑Left: Ability “Filter Purge” (circular charge ring).  

- **Damage Numbers:** Variable font weight, color‑coded (normal 400, crit 700 gold, red for jam). Hit pause frames freeze rendering for 0.01–0.06 s depending on impact severity.

---

## 🔊 Audio (Web Audio API)

- Master bus compressor (‑20 dB threshold, 12:1 ratio) → limiter ‑0.3 dB.  
- Vacuum loop: low hum linked to suction force, air rush linked to particle count, gulp transients on contact.  
- Pressure state drives LPF frequency on master.  
- Dash sound: sharp whoosh + sub‑bass end.  
- Adaptive music layers crossfade via linear ramp.

---

## 🚀 Quick Start (HTML5 Canvas)

```html
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <title>DUST TO DUST</title>
  <style> /* minimal CSS */ </style>
</head>
<body>
  <canvas id="game"></canvas>
  <script type="module" src="./src/main.ts"></script>
</body>
</html>
```

*(Full source lives in the repository; all classes, physics, and assets are pooled.)*

---

## ✅ JUICE & POLISH CHECKLIST (Gold Tier)

- [ ] Coyote time / input buffer 0.1 s for all actions.  
- [ ] Screen shake: Trauma² (translational + rotational).  
- [ ] Hit flash: `globalCompositeOperation='lighter'` + white tint 0.05 s.  
- [ ] Particle pop: scale 0→1 in 0.05 s on spawn, 1→0 in 0.1 s on death.  
- [ ] Nozzle breath: sine Y‑scale 1.0→1.015 (2 Hz).  
- [ ] Focus pause on window blur → suspend AudioContext.  
- [ ] Accessibility: Colorblind palettes, Reduce Motion toggle.

---

## 🏗️ Generated By

> **Autonomously generated by NightCode.**  

Enjoy the dust, the vacuum, and the endless grime!