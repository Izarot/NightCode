export class CoinManager {
  constructor() {
    this.coins = [];
    this.spawnTimer = 0;
  }

  init(laneBounds) {
    this.coins = [];
    laneBounds.forEach(lane => {
      const count = 2 + Math.floor(Math.random() * 3);
      for (let i = 0; i < count; i++) {
        this.coins.push({
          x: 150 + i * 200 + Math.random() * 100,
          y: lane.y - 40 - Math.random() * 60,
          radius: 12,
          collected: false,
          bobPhase: Math.random() * Math.PI * 2,
          spinAngle: 0,
          type: Math.random() < 0.2 ? 'gem' : 'coin'
        });
      }
    });
  }

  update(dt) {
    this.coins.forEach(coin => {
      if (!coin.collected) {
        coin.bobPhase += dt * 0.005;
        coin.spinAngle += dt * 0.002;
        coin.y += Math.sin(coin.bobPhase) * 0.3;
      }
    });
    this.coins = this.coins.filter(c => !c.collected && c.x > -50);
  }

  checkCollection(frog) {
    let collected = 0;
    const fb = frog.getBounds();
    this.coins.forEach(coin => {
      if (!coin.collected) {
        const dx = (fb.x + fb.width/2) - coin.x;
        const dy = (fb.y + fb.height/2) - coin.y;
        const dist = Math.sqrt(dx*dx + dy*dy);
        if (dist < fb.width/2 + coin.radius) {
          coin.collected = true;
          collected += coin.type === 'gem' ? 3 : 1;
        }
      }
    });
    return collected;
  }

  draw(ctx) {
    thiscoins.forEach(coin => {
      if (!coin.collected) {
        ctx.save();
        
        ctx.translate(coin.x, coin.y);
        ctx.rotate(coin.spinAngle);
        
        if (coin.type === 'gem') {
          ctx.fillStyle = '#ff6bff';
          ctx.shadowColor = '#ff6bff';
          ctx.shadowBlur = 15;
          ctx.beginPath();
          ctx.moveTo(0, -coin.radius);
          ctx.lineTo(coin.radius * 0.7, 0);
          ctx.lineTo(0, coin.radius);
          ctx.lineTo(-coin.radius * 0.7, 0);
          ctx.closePath();
          ctx.fill();
          
          ctx.fillStyle = '#fff';
          ctx.globalAlpha = 0.6;
          ctx.beginPath();
          ctx.moveTo(0, -coin.radius * 0.5);
          ctx.lineTo(coin.radius * 0.3, 0);
          ctx.lineTo(0, coin.radius * 0.5);
          ctx.lineTo(-coin.radius * 0.3, 0);
          ctx.closePath();
          ctx.fill();
          ctx.globalAlpha = 1;
        } else {
          ctx.fillStyle = '#ffd700';
          ctx.shadowColor = '#ffd700';
          ctx.shadowBlur = 10;
          ctx.beginPath();
          ctx.arc(0, 0, coin.radius, 0, Math.PI * 2);
          ctx.fill();
          
          ctx.fillStyle = '#fff';
          ctx.globalAlpha = 0.4;
          ctx.beginPath();
          ctx.arc(-3, -3, coin.radius * 0.4, 0, Math.PI * 2);
          ctx.fill();
          ctx.globalAlpha = 1;
        }
        
        ctx.restore();
      }
    });
  }
}
