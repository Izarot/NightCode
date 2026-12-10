export class ColorCycler {
  constructor() {
    this.colors = ['#fff', '#00ffff', '#ff00ff', '#ffff00', '#00ff00', '#0000ff'];
    this.currentIndex = 0;
    this.time = 0;
    this.cycleDuration = 5; // seconds
    this.currentColor = this.colors[0];
  }

  update(dt) {
    this.time += dt;
    if (this.time >= this.cycleDuration) {
      this.time = 0;
      this.currentIndex = (this.currentIndex + 1) % this.colors.length;
      this.currentColor = this.colors[this.currentIndex];
    }
  }
}