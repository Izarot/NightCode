export function drawBackground(ctx, width, height, time) {
  const gradient = ctx.createLinearGradient(0, 0, 0, height);
  gradient.addColorStop(0, '#0d0d1a');
  gradient.addColorStop(0.5, '#1a0d2e');
  gradient.addColorStop(1, '#0d1a2e');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, width, height);

  ctx.fillStyle = '#00ffc8';
  ctx.globalAlpha = 0.1;
  for (let x = 0; x < width; x += 40) {
    for (let y = 0; y < height; y += 40) {
      const offset = Math.sin((x + y + time * 0.01) * 0.05) * 5;
      ctx.fillRect(x + offset, y, 1, 1);
    }
  }
  ctx.globalAlpha = 1;

  ctx.fillStyle = '#ff6bff';
  ctx.globalAlpha = 0.05;
  for (let i = 0; i < 20; i++) {
    const x = (i * 47 + time * 0.02) % width;
    const y = (i * 31) % height;
    ctx.beginPath();
    ctx.arc(x, y, 2 + Math.sin(time * 0.001 + i) * 2, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

export function drawGround(ctx, width, groundY) {
  ctx.fillStyle = '#1a1a2e';
  ctx.fillRect(0, groundY, width, height - groundY);

  ctx.fillStyle = '#00ffc8';
  ctx.globalAlpha = 0.3;
  for (let x = 0; x < width; x += 20) {
    ctx.fillRect(x, groundY, 2, 2);
  }
  ctx.globalAlpha = 1;

  ctx.strokeStyle = '#00ffc8';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(0, groundY);
  ctx.lineTo(width, groundY);
  ctx.stroke();
}

export function drawExit(ctx, x, y) {
  ctx.save();
  ctx.translate(x, y);

  const pulse = Math.sin(Date.now() * 0.005) * 0.2 + 1;
  ctx.scale(pulse, pulse);

  ctx.fillStyle = '#00ffc8';
  ctx.shadowColor = '#00ffc8';
  ctx.shadowBlur = 30;

  ctx.beginPath();
  ctx.moveTo(-30, 0);
  ctx.lineTo(30, 0);
  ctx.lineTo(20, -60);
  ctx.lineTo(-20, -60);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#fff';
  ctx.globalAlpha = 0.5;
  ctx.beginPath();
  ctx.moveTo(-20, -10);
  ctx.lineTo(20, -10);
  ctx.lineTo(15, -50);
  ctx.lineTo(-15, -50);
  ctx.closePath();
  ctx.fill();
  ctx.globalAlpha = 1;

  ctx.font = 'bold 16px Courier New';
  ctx.fillStyle = '#0d0d1a';
  ctx.textAlign = 'center';
  ctx.fillText('EXIT', 0, -20);

  ctx.restore();
}
