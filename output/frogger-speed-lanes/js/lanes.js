export class LaneManager {
  constructor(laneYPositions, groundY) {
    this.laneYPositions = laneYPositions;
    this.groundY = groundY;
    this.lanes = [];
    this.baseSpeeds = [3, 5, 4];
    this.laneTypes = ['cars', 'trucks', 'ladders'];
    this.colors = ['#ff3366', '#33ffff', '#ffcc00'];
  }

  init(level, speedMultiplier) {
    this.lanes = [];
    this.laneYPositions.forEach((y, i) => {
      const type = this.laneTypes[i];
      const baseSpeed = this.baseSpeeds[i];
      const color = this.colors[i];
      const count = 3 + level;
      const spacing = 800 / count;
      
      const obstacles = [];
      for (let j = 0; j < count; j++) {
        let w, h, offsetY;
        if (type === 'cars') {
          w = 50; h = 25; offsetY = 0;
        } else if (type === 'trucks') {
          w = 70; h = 30; offsetY = -5;
        } else {
          w = 20; h = 120; offsetY = -60;
        }
        obstacles.push({
          x: j * spacing + Math.random() * 100,
          y: y + offsetY,
          width: w,
          height: h,
          type,
          color,
          phase: Math.random() * Math.PI * 2
        });
      }
      this.lanes.push({ y, obstacles, baseSpeed, type, color, offset: 0 });
    });
  }

  update(dt, speedMultiplier) {
    this.lanes.forEach(lane => {
      const speed = (lane.baseSpeed + speedMultiplier - 1) * (dt / 16.67);
      lane.offset += speed;
      lane.obstacles.forEach(obs => {
        obs.x += speed;
        if (obs.x > 850) {
          obs.x = -obs.width - Math.random() * 200;
          obs.phase = Math.random() * Math.PI * 2;
        }
      });
    });
  }

  resetPositions() {
    this.lanes.forEach(lane => {
      lane.offset = 0;
      lane.obstacles.forEach((obs, i) => {
        const spacing = 800 / lane.obstacles.length;
        obs.x = i * spacing + Math.random() * 100;
      });
    });
  }

  getObstacles() {
    const all = [];
    this.lanes.forEach(lane => {
      lane.obstacles.forEach(obs => all.push({ ...obs, laneY: lane.y }));
    });
    return all;
  }

  getLaneBounds() {
    return this.lanes.map(lane => ({
      y: lane.y,
      type: lane.type
    }));
  }

  draw(ctx) {
    this.lanes.forEach(lane => {
      lane.obstacles.forEach(obs => {
        ctx.save();
        
        if (obs.type === 'cars') {
          this.drawCar(ctx, obs);
        } else if (obs.type === 'trucks') {
          this.drawTruck(ctx, obs);
        } else {
          this.drawLadder(ctx, obs);
        }
        
        ctx.restore();
      });
    });
  }

  drawCar(ctx, obs) {
    const x = obs.x;
    const y = obs.y;
    const w = obs.width;
    const h = obs.height;
    
    ctx.fillStyle = obs.color;
    ctx.shadowColor = obs.color;
    ctx.shadowBlur = 15;
    
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, 5);
    ctx.fill();

    ctx.fillStyle = '#111';
    ctx.fillRect(x + 5, y + 5, 15, 12);
    ctx.fillRect(x + w - 20, y + 5, 15, 12);

    ctx.fillStyle = '#ffcc00';
    ctx.fillRect(x + 2, y + h - 4, 8, 4);
    ctx.fillRect(x + w - 10, y + h - 4, 8, 4);

    ctx.fillStyle = '#ff0000';
    ctx.fillRect(x + 2, y + 2, 6, 4);
    ctx.fillRect(x + w - 8, y + 2, 6, 4);
    ctx.shadowBlur = 0;
  }

  drawTruck(ctx, obs) {
    const x = obs.x;
    const y = obs.y;
    const w = obs.width;
    const h = obs.height;

    ctx.fillStyle = obs.color;
    ctx.shadowColor = obs.color;
    ctx.shadowBlur = 15;

    ctx.fillRect(x, y + 8, w, h - 8);
    ctx.fillRect(x + w - 20, y, 20, h);

    ctx.fillStyle = '#111';
    ctx.fillRect(x + w - 18, y + 4, 16, 12);

    ctx.fillStyle = '#ffcc00';
    ctx.fillRect(x + 4, y + h - 4, 10, 4);
    ctx.fillRect(x + w - 24, y + h - 4, 10, 4);

    ctx.fillStyle = '#ff0000';
    ctx.fillRect(x + 4, y + 12, 8, 4);
    ctx.shadowBlur = 0;
  }

  drawLadder(ctx, obs) {
    const x = obs.x;
    const y = obs.y;
    const w = obs.width;
    const h = obs.height;

    ctx.strokeStyle = obs.color;
    ctx.lineWidth = 4;
    ctx.shadowColor = obs.color;
    ctx.shadowBlur = 10;

    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x, y + h);
    ctx.moveTo(x + w, y);
    ctx.lineTo(x + w, y + h);
    ctx.stroke();

    const rungCount = Math.floor(h / 20);
    for (let i = 0; i <= rungCount; i++) {
      const ry = y + i * 20;
      ctx.beginPath();
      ctx.moveTo(x, ry);
      ctx.lineTo(x + w, ry);
      ctx.stroke();
    }
    ctx.shadowBlur = 0;
  }
}
