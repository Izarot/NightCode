import { Twin } from './entities/twin.js';
import { Particle } from './entities/particle.js';

export class TwinManager {
  constructor(level, audio) {
    this.level = level;
    this.audio = audio;
    this.twins = [new Twin(100, 1600, 0)];
    this.twins[0].selected = true;
    this.selectedIndex = 0;
    this.particles = [];
    this.won = false;
    this.nextId = 1;
  }

  update(dt, input, level) {
    if (this.won) return;

    // Selection
    if (input.consumeSelect1()) this.selectByIndex(0);
    if (input.consumeSelect2()) this.selectByIndex(1);
    if (input.consumeTab()) this.cycleSelection();

    // Update twins
    for (let i = this.twins.length - 1; i >= 0; i--) {
      const twin = this.twins[i];
      twin.update(dt, input, level);
      if (twin.splitting && twin.splitTime <= 0) {
        this.splitTwin(i);
      }
    }

    // Update particles
    for (let i = this.particles.length - 1; i >= 0; i--) {
      this.particles[i].update(dt);
      if (this.particles[i].life <= 0) this.particles.splice(i, 1);
    }

    document.getElementById('twincount').textContent = this.twins.length;
  }

  selectByIndex(idx) {
    const sorted = this.getSortedTwins();
    if (sorted[idx]) {
      this.twins.forEach(t => t.selected = false);
      sorted[idx].selected = true;
      this.selectedIndex = this.twins.indexOf(sorted[idx]);
    }
  }

  cycleSelection() {
    const sorted = this.getSortedTwins();
    if (sorted.length === 0) return;
    const current = this.twins.find(t => t.selected);
    const currentIdx = sorted.indexOf(current);
    const nextIdx = (currentIdx + 1) % sorted.length;
    this.twins.forEach(t => t.selected = false);
    sorted[nextIdx].selected = true;
    this.selectedIndex = this.twins.indexOf(sorted[nextIdx]);
  }

  getSortedTwins() {
    return [...this.twins].sort((a, b) => a.x - b.x);
  }

  getSelectedTwin() {
    return this.twins.find(t => t.selected);
  }

  splitTwin(index) {
    const twin = this.twins[index];
    const positions = twin.getSplitPositions();
    this.twins.splice(index, 1);
    for (const pos of positions) {
      const newTwin = new Twin(pos.x, pos.y, this.nextId++);
      newTwin.dashMeter = 100;
      this.twins.push(newTwin);
      // Particles
      for (let i = 0; i < 10; i++) {
        this.particles.push(new Particle(pos.x + 12, pos.y + 16, newTwin.color));
      }
    }
    this.audio.playSplit();
    // Select leftmost new twin
    const sorted = this.getSortedTwins();
    this.twins.forEach(t => t.selected = false);
    sorted[0].selected = true;
  }

  getRenderData(alpha) {
    return {
      twins: this.twins.map(t => t.interpolateState(alpha)),
      particles: this.particles.map(p => p.interpolateState(alpha))
    };
  }
}