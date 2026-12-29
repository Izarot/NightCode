export function drawHUD(ctx, game) {
    const { lap, target, time, speed, trackScale, score, highScore, state } = game;

    ctx.fillStyle = '#fff';
    ctx.font = 'bold 20px Courier New';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';

    // Lap
    ctx.fillText(`LAP ${lap} / ${target}`, 20, 20);

    // Top Right: Timer
    ctx.textAlign = 'right';
    const mins = Math.floor(time / 60);
    const secs = (time % 60).toFixed(1);
    ctx.fillText(`TIME ${mins.toString().padStart(2, '0')}:${secs.padStart(4, '0')}`, ctx.canvas.width - 20, 20);

    // Bottom Left: Speed
    ctx.textAlign = 'left';
    ctx.fillText(`SPEED ${Math.abs(speed).toFixed(1)} KM/H`, 20, ctx.canvas.height - 40);
    ctx.fillText(`HI-SCORE ${highScore}`, 20, ctx.canvas.height - 20);

    // Bottom Right: Shrink Bar
    ctx.textAlign = 'right';
    ctx.fillText(`TRACK INTEGRITY`, ctx.canvas.width - 20, ctx.canvas.height - 60);

    const barWidth = 200;
    const barHeight = 20;
    const barX = ctx.canvas.width - barWidth - 20;
    const barY = ctx.canvas.height - 40;

    ctx.fillStyle = '#222';
    ctx.fillRect(barX, barY, barWidth, barHeight);

    ctx.fillStyle = trackScale > 0.5 ? '#00ffcc' : trackScale > 0.2 ? '#ffff00' : '#ff4444';
    ctx.fillRect(barX, barY, barWidth * trackScale, barHeight);

    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 2;
    ctx.strokeRect(barX, barY, barWidth, barHeight);

    // State overlays
    if (state === 'MENU') {
        ctx.textAlign = 'center';
        ctx.fillStyle = '#00ffcc';
        ctx.font = 'bold 40px Courier New';
        ctx.fillText('LOOP RACE', ctx.canvas.width / 2, ctx.canvas.height / 2 - 40);
        ctx.font = '20px Courier New';
        ctx.fillStyle = '#fff';
        ctx.fillText('PRESS SPACE TO START', ctx.canvas.width / 2, ctx.canvas.height / 2 + 20);
        ctx.fillText(`HIGH SCORE: ${highScore}`, ctx.canvas.width / 2, ctx.canvas.height / 2 + 60);
    }

    if (state === 'COUNTDOWN') {
        ctx.textAlign = 'center';
        ctx.fillStyle = '#fff';
        ctx.font = 'bold 80px Courier New';
        ctx.fillText(Math.ceil(3 - (game.countdownTime || 0)), ctx.canvas.width / 2, ctx.canvas.height / 2);
    }

    if (state === 'GAMEOVER') {
        ctx.textAlign = 'center';
        ctx.fillStyle = '#ff4444';
        ctx.font = 'bold 40px Courier New';
        ctx.fillText('GAME OVER', ctx.canvas.width / 2, ctx.canvas.height / 2 - 40);
        ctx.fillStyle = '#fff';
        ctx.font = '20px Courier New';
        ctx.fillText(`FINAL SCORE: ${score}`, ctx.canvas.width / 2, ctx.canvas.height / 2 + 10);
        ctx.fillText(`TIME: ${mins.toString().padStart(2, '0')}:${secs.padStart(4, '0')}`, ctx.canvas.width / 2, ctx.canvas.height / 2 + 40);
        ctx.fillText('PRESS SPACE TO RESTART', ctx.canvas.width / 2, ctx.canvas.height / 2 + 80);
    }
}