export class PhysicsEngine {
  updateBall(ball, input, dt, canvas) {
    const { vx, vy } = input.getDirection();
    if (vx !== 0 || vy !== 0) {
      ball.vx = vx;
      ball.vy = vy;
    }

    ball.x += ball.vx * dt;
    ball.y += ball.vy * dt;

    // Wall collisions
    if (ball.x - ball.radius < 0) {
      ball.x = ball.radius;
      ball.vx = Math.abs(ball.vx);
      this.playWallBounce();
    } else if (ball.x + ball.radius > canvas.width) {
      ball.x = canvas.width - ball.radius;
      ball.vx = -Math.abs(ball.vx);
      this.playWallBounce();
    }
    if (ball.y - ball.radius < 0) {
      ball.y = ball.radius;
      ball.vy = Math.abs(ball.vy);
      this.playWallBounce();
    } else if (ball.y + ball.radius > canvas.height) {
      // bottom handled in game update
    }
  }

  checkCircleRectCollision(circle, rect) {
    const distX = Math.abs(circle.x - rect.x - rect.w / 2);
    const distY = Math.abs(circle.y - rect.y - rect.h / 2);

    if (distX > (rect.w / 2 + circle.radius)) return false;
    if (distY > (rect.h / 2 + circle.radius)) return false;

    if (distX <= (rect.w / 2)) return true;
    if (distY <= (rect.h / 2)) return true;

    const dx = distX - rect.w / 2;
    const dy = distY - rect.h / 2;
    return (dx * dx + dy * dy) <= (circle.radius * circle.radius);
  }

  playWallBounce() {
    // Sound handled via AudioManager in Game
  }
}