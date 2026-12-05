export class Collision {
  checkFrogObstacles(frog, obstacles) {
    const fb = frog.getBounds();
    for (const obs of obstacles) {
      if (fb.x < obs.x + obs.width &&
          fb.x + fb.width > obs.x &&
          fb.y < obs.y + obs.height &&
          fb.y + fb.height > obs.y) {
        return true;
      }
    }
    return false;
  }
}
