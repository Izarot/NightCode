const CVS = document.getElementById('game');
const CTX = CVS.getContext('2d');
const DPR = Math.min(window.devicePixelRatio, 2);
const WORLD_W = 2048, WORLD_H = 2048;
const TILE = 32;
const COLORS = {
  bg: '#0d0d1a', wall: '#1f1f3a', player: '#00ffff', dust: '#aaaaaa',
  gold: '#ffd700', grime: '#aa00ff', enemy: '#ff3366', bullet: '#ffffff',
  ui: '#ffffff', uiDim: '#8888aa', hp: '#00ff88', danger: '#ff0044'
};
const PHYS = { MAX_SPEED: 320, ACCEL: 2800, DECEL: 4200, DRAG: 0.985, DASH_SPD: 900, DASH_DUR: 0.12, DASH_CD: 0.8, DASH_IFRAME: 0.15, P_RAD: 12 };
const GAME = { pressure: 0, maxPressure: 100, overcharge: 150, leak: 2, convertRate: 60, wave: 1, score: 0, mult: 1, multTimer: 0, running: false, startTime: 0, elapsed: 0, highScore: parseInt(localStorage.getItem('d2d_hs')||'0'), gameOver: false };
const VEC = (x=0,y=0)=>({x,y, add(v){this.x+=v.x;this.y+=v.y;return this}, sub(v){this.x-=v.x;this.y-=v.y;return this}, mul(s){this.x*=s;this.y*=s;return this}, div(s){this.x/=s;this.y/=s;return this}, mag(){return Math.hypot(this.x,this.y)}, norm(){const m=this.mag();return m?this.div(m):VEC()}, clone(){return VEC(this.x,this.y)}, set(x,y){this.x=x;this.y=y;return this}, dot(v){return this.x*v.x+this.y*v.y}, dist(v){return Math.hypot(this.x-v.x,this.y-v.y)} });
const clamp=(v,m,M)=>Math.max(m,Math.min(M,v));
const lerp=(a,b,t)=>a+(b-a)*t;
const rand=(m,M)=>Math.random()*(M-m)+m;
const randInt=(m,M)=>Math.floor(rand(m,M+1));

// Audio
const ACTX = new (window.AudioContext||window.webkitAudioContext)();
const MASTER = ACTX.createGain(); MASTER.connect(ACTX.destination); MASTER.gain.value=0.3;
const COMP = ACTX.createDynamicsCompressor(); COMP.threshold.value=-20; COMP.ratio.value=12; MASTER.connect(COMP); COMP.connect(ACTX.destination);
function playTone(freq, dur, type='sine', gain=0.1, start=0){ if(ACTX.state==='suspended')ACTX.resume(); const o=ACTX.createOscillator(), g=ACTX.createGain(); o.type=type; o.frequency.value=freq; g.gain.value=gain; g.gain.exponentialRampToValueAtTime(0.001, ACTX.currentTime+dur); o.connect(g); g.connect(MASTER); o.start(ACTX.currentTime+start); o.stop(ACTX.currentTime+dur+start); }
function sfxShoot(){ playTone(400,0.05,'square',0.05); playTone(200,0.1,'triangle',0.03); }
function sfxDash(){ playTone(150,0.1,'sawtooth',0.1); }
function sfxHit(){ playTone(800,0.03,'square',0.08); playTone(100,0.1,'noise',0.05); }
function sfxSuck(){ playTone(rand(180,220),0.05,'sine',0.02); }
function sfxGold(){ playTone(600,0.1,'triangle',0.05); playTone(1200,0.05,'sine',0.03); }
function sfxGrime(){ playTone(80,0.2,'sawtooth',0.1); }
function sfxWave(){ playTone(220,0.2,'sine',0.1); playTone(330,0.2,'sine',0.05,0.1); }

// Input
const INPUT = { move:VEC(), aim:VEC(), fire:false, inhale:false, dash:false, dashPressed:false, ult:false };
window.addEventListener('mousemove',e=>{INPUT.aim.set(e.clientX - CVS.getBoundingClientRect().left, e.clientY - CVS.getBoundingClientRect().top);});
window.addEventListener('mousedown',e=>{if(e.button===0)INPUT.fire=true; if(e.button===2)INPUT.inhale=true;});
window.addEventListener('mouseup',e=>{if(e.button===0)INPUT.fire=false; if(e.button===2)INPUT.inhale=false;});
window.addEventListener('contextmenu',e=>e.preventDefault());
window.addEventListener('keydown',e=>{if(e.code==='KeyW'||e.code==='ArrowUp')INPUT.move.y=-1; if(e.code==='KeyS'||e.code==='ArrowDown')INPUT.move.y=1; if(e.code==='KeyA'||e.code==='ArrowLeft')INPUT.move.x=-1; if(e.code==='KeyD'||e.code==='ArrowRight')INPUT.move.x=1; if(e.code==='Space')INPUT.dashPressed=true; if(e.code==='KeyQ')INPUT.ult=true;});
window.addEventListener('keyup',e=>{if(e.code==='KeyW'||e.code==='ArrowUp')INPUT.move.y=0; if(e.code==='KeyS'||e.code==='ArrowDown')INPUT.move.y=0; if(e.code==='KeyA'||e.code==='ArrowLeft')INPUT.move.x=0; if(e.code==='KeyD'||e.code==='ArrowRight')INPUT.move.x=0; if(e.code==='Space')INPUT.dashPressed=false; if(e.code==='KeyQ')INPUT.ult=false;});

// Entities
const player = { pos:VEC(WORLD_W/2, WORLD_H/2), vel:VEC(), rad:PHYS.P_RAD, hp:3, maxHp:3, iframes:0, dashState:'READY', dashTimer:0, facing:VEC(1,0), nozzleLen:18, nozzleExt:0, trailTimer:0 };
const camera = { pos:VEC(), target:VEC(), shake:0, trauma:0 };
const particles = []; const enemies = []; const projectiles = []; const pickups = []; const decals = []; const dmgNumbers = [];
const nests = [];

// Spatial Hash for particles
const CELL = 64; const grid = new Map();
function gridKey(x,y){return `${Math.floor(x/CELL)},${Math.floor(y/CELL)}`;}
function gridAdd(p){const k=gridKey(p.pos.x,p.pos.y); if(!grid.has(k))grid.set(k,[]); grid.get(k).push(p);}
function gridClear(){grid.clear();}
function gridGetNear(x,y,r){const res=[]; const minX=Math.floor((x-r)/CELL), maxX=Math.floor((x+r)/CELL), minY=Math.floor((y-r)/CELL), maxY=Math.floor((y+r)/CELL); for(let gx=minX;gx<=maxX;gx++)for(let gy=minY;gy<=maxY;gy++){const k=`${gx},${gy}`; if(grid.has(k))res.push(...grid.get(k));} return res;}

// World Gen
const tiles = new Uint8Array((WORLD_W/TILE)*(WORLD_H/TILE));
function genWorld(){
  tiles.fill(0);
  // Borders
  for(let x=0;x<WORLD_W/TILE;x++){tiles[x]=1; tiles[x+(WORLD_H/TILE-1)*(WORLD_W/TILE)]=1;}
  for(let y=0;y<WORLD_H/TILE;y++){tiles[y*(WORLD_W/TILE)]=1; tiles[(WORLD_W/TILE-1)+y*(WORLD_W/TILE)]=1;}
  // Random walls
  for(let i=0;i<800;i++){const x=randInt(5,WORLD_W/TILE-5), y=randInt(5,WORLD_H/TILE-5); if(Math.hypot(x-WORLD_W/TILE/2,y-WORLD_H/TILE/2)>10) tiles[x+y*(WORLD_W/TILE)]=1;}
  // Nests
  nests.length=0; for(let i=0;i<3;i++){let nx,ny; do{nx=randInt(10,WORLD_W/TILE-10)*TILE; ny=randInt(10,WORLD_H/TILE-10)*TILE;}while(Math.hypot(nx-player.pos.x,ny-player.pos.y)<400); nests.push({pos:VEC(nx,ny),hp:50,maxHp:50,spawnTimer:3,rad:24});}
}
function solidAt(px,py){const tx=Math.floor(px/TILE), ty=Math.floor(py/TILE); if(tx<0||ty<0||tx>=WORLD_W/TILE||ty>=WORLD_H/TILE)return true; return tiles[tx+ty*(WORLD_W/TILE)]===1;}
function circleRectCollide(cx,cy,cr,rx,ry,rw,rh){const nx=clamp(cx,rx,rx+rw), ny=clamp(cy,ry,ry+rh); return Math.hypot(cx-nx,cy-ny)<cr;}
function resolveCollisions(ent, rad){const tx=Math.floor(ent.pos.x/TILE), ty=Math.floor(ent.pos.y/TILE); for(let y=ty-1;y<=ty+1;y++)for(let x=tx-1;x<=tx+1;x++){if(x<0||y<0||x>=WORLD_W/TILE||y>=WORLD_H/TILE)continue; if(tiles[x+y*(WORLD_W/TILE)]===1){const rx=x*TILE, ry=y*TILE; if(circleRectCollide(ent.pos.x,ent.pos.y,rad,rx,ry,TILE,TILE)){const nx=clamp(ent.pos.x,rx,rx+TILE), ny=clamp(ent.pos.y,ry,ry+TILE); const dx=ent.pos.x-nx, dy=ent.pos.y-ny; const d=Math.hypot(dx,dy)||0.001; ent.pos.x=nx+dx/d*rad; ent.pos.y=ny+dy/d*rad;}}}}

// Particle Spawning
function spawnDust(x,y,type='dust',vel=VEC()){if(particles.length>500)return; const p={pos:VEC(x,y),vel:vel.clone(),type,life:1.5,size:rand(2,4),rad:4,val:type==='gold'?8:1,col:COLORS[type]}; particles.push(p);}
function spawnTrail(){if(player.vel.mag()>20){const ang=Math.atan2(player.vel.y,player.vel.x)+Math.PI; spawnDust(player.pos.x+Math.cos(ang)*14, player.pos.y+Math.sin(ang)*14, 'dust', VEC(Math.cos(ang)*-50, Math.sin(ang)*-50));}}

// Enemy Spawning
function trySpawnEnemy(nest){const types=['mite','bunny','crawler']; const t=types[randInt(0,types.length-1)]; const e={pos:nest.pos.clone(),vel:VEC(),type,t,hp:t==='mite'?1:t==='bunny'?15:5,maxHp:t==='mite'?1:t==='bunny'?15:5,rad:t==='mite'?10:t==='bunny'?18:12,state:'idle',timer:0,target:VEC(),color:COLORS.enemy}; enemies.push(e);}

// Player Update
function updatePlayer(dt){
  if(!GAME.running&&(INPUT.move.mag()>0||INPUT.fire||INPUT.inhale)){GAME.running=true; GAME.startTime=performance.now();}
  if(GAME.gameOver){if(INPUT.dashPressed)resetGame(); return;}

  // Movement
  const intent = INPUT.move.clone().norm();
  if(intent.mag()>0.01){ player.vel.add(intent.mul(PHYS.ACCEL*dt)); if(player.vel.mag()>PHYS.MAX_SPEED) player.vel.mul(PHYS.MAX_SPEED/player.vel.mag()); }
  else{ const dec=PHYS.DECEL*dt; if(player.vel.mag()<dec) player.vel.set(0,0); else player.vel.mul(1-decel/player.vel.mag()); }

  // Dash
  if(player.dashState==='READY' && INPUT.dashPressed){ player.dashState='DASHING'; player.dashTimer=PHYS.DASH_DUR; player.vel=intent.mag()>0.01?intent.mul(PHYS.DASH_SPD):player.facing.clone().mul(PHYS.DASH_SPD); player.iframes=PHYS.DASH_IFRAME; sfxDash(); }
  if(player.dashState==='DASHING'){ player.dashTimer-=dt; player.vel.mul(0.92); if(player.dashTimer<=0){ player.dashState='COOLDOWN'; player.dashTimer=PHYS.DASH_CD; } }
  else if(player.dashState==='COOLDOWN'){ player.dashTimer-=dt; if(player.dashTimer<=0) player.dashState='READY'; }

  // Integrate
  player.pos.add(player.vel.mul(dt));
  resolveCollisions(player, player.rad);

  // Aim
  const aimWorld = VEC(INPUT.aim.x + camera.pos.x - CVS.width/2/DPR, INPUT.aim.y + camera.pos.y - CVS.height/2/DPR);
  player.facing = aimWorld.sub(player.pos.clone()).norm();

  // Trail
  player.trailTimer+=dt; if(player.trailTimer>0.03){ spawnTrail(); player.trailTimer=0; }

  // Vacuum / Pressure
  const inhaling = INPUT.inhale && GAME.pressure < GAME.maxPressure;
  player.nozzleExt = lerp(player.nozzleExt, inhaling?1:0, 15*dt);
  if(inhaling){
    const nozzleTip = player.pos.clone().add(player.facing.clone().mul(player.nozzleLen+20*player.nozzleExt));
    const nearby = gridGetNear(nozzleTip.x, nozzleTip.y, 350);
    let sucked=0;
    for(let i=particles.length-1;i>=0;i--){const p=particles[i]; if(p.life<=0)continue; const toNozzle = nozzleTip.clone().sub(p.pos); const dist=toNozzle.mag(); if(dist<350 && toNozzle.dot(player.facing)>dist*0.5){ const force=(1-dist/350)*1800*dt; p.vel.add(toNozzle.norm().mul(force)); if(dist<16){ GAME.pressure=Math.min(GAME.overcharge, GAME.pressure+p.val); if(p.type==='grime'){ GAME.pressure=Math.max(0,GAME.pressure-5); player.iframes=0; GAME.pressure=0; sfxGrime(); } else if(p.type==='gold'){ sfxGold(); GAME.mult=Math.min(5,GAME.mult+0.5); GAME.multTimer=3; } else sfxSuck(); particles.splice(i,1); sucked++; }}
    if(sucked) GAME.pressure=Math.min(GAME.overcharge, GAME.pressure+GAME.convertRate*dt);
  }
  GAME.pressure = Math.max(0, GAME.pressure - GAME.leak*dt);

  // Shooting
  if(INPUT.fire && GAME.pressure>=8 && !inhaling){
    GAME.pressure-=8; sfxShoot();
    for(let i=0;i<3;i++){
      const spread = (Math.random()-0.5)*0.17;
      const dir = player.facing.clone(); const cs=Math.cos(spread), sn=Math.sin(spread); dir.set(dir.x*cs-dir.y*sn, dir.x*sn+dir.y*cs);
      projectiles.push({pos:player.pos.clone().add(dir.mul(20)), vel:dir.mul(900), rad:3, dmg:1, pierce:GAME.pressure>100, life:0.6, color:COLORS.bullet});
    }
  }
  // Alt Fire (Hold)
  // Simplified: Tap for slug if pressure > 25
  // (Charge logic omitted for brevity)

  // iFrames
  if(player.iframes>0) player.iframes-=dt;

  // Camera
  camera.target = player.pos.clone().add(player.facing.clone().mul(180));
  camera.pos.x = lerp(camera.pos.x, camera.target.x, 1-Math.pow(0.001, dt));
  camera.pos.y = lerp(camera.pos.y, camera.target.y, 1-Math.pow(0.001, dt));
  camera.pos.x = clamp(camera.pos.x, CVS.width/2/DPR, WORLD_W - CVS.width/2/DPR);
  camera.pos.y = clamp(camera.pos.y, CVS.height/2/DPR, WORLD_H - CVS.height/2/DPR);
  if(camera.trauma>0){ camera.trauma=Math.max(0, camera.trauma-dt*0.8); camera.shake=camera.trauma*camera.trauma*15; }
}

// Enemies Update
function updateEnemies(dt){
  for(let i=enemies.length-1;i>=0;i--){
    const e=enemies[i];
    const toPlayer = player.pos.clone().sub(e.pos); const dist=toPlayer.mag();
    if(e.type==='mite'){ if(dist>0) e.vel.add(toPlayer.norm().mul(120*dt)); }
    else if(e.type==='bunny'){ e.timer-=dt; if(e.timer<=0){ e.vel=toPlayer.norm().mul(400); e.timer=rand(2,4); sfxDash(); } e.vel.mul(0.98); }
    else if(e.type==='crawler'){ if(dist<500){ e.timer-=dt; if(e.timer<=0){ const dir=toPlayer.norm(); projectiles.push({pos:e.pos.clone(), vel:dir.mul(300), rad:5, dmg:1, life:2, color:COLORS.grime, grime:true}); e.timer=rand(1.5,3); sfxGrime(); } } e.vel.mul(0.95); }
    e.pos.add(e.vel.mul(dt));
    resolveCollisions(e, e.rad);
    // Collide Player
    if(player.iframes<=0 && dist < e.rad + player.rad){ player.hp--; player.iframes=1; camera.trauma+=0.3; sfxHit(); dmgNumbers.push({pos:player.pos.clone(), val:'HIT', color:COLORS.danger, life:1}); if(player.hp<=0){ GAME.gameOver=true; GAME.elapsed=(performance.now()-GAME.startTime)/1000; if(GAME.score>GAME.highScore){GAME.highScore=GAME.score; localStorage.setItem('d2d_hs',GAME.highScore);} } }
  }
  // Nests
  for(const n of nests){ n.spawnTimer-=dt; if(n.spawnTimer<=0){ trySpawnEnemy(n); n.spawnTimer=3; } }
}

// Projectiles Update
function updateProjectiles(dt){
  for(let i=projectiles.length-1;i>=0;i--){
    const p=projectiles[i]; p.pos.add(p.vel.mul(dt)); p.life-=dt;
    if(p.life<=0 || solidAt(p.pos.x,p.pos.y)){ projectiles.splice(i,1); continue; }
    // Hit Enemies
    for(let j=enemies.length-1;j>=0;j--){
      const e=enemies[j]; if(p.pos.dist(e.pos) < p.rad+e.rad){
        e.hp-=p.dmg; sfxHit(); camera.trauma+=0.1;
        dmgNumbers.push({pos:e.pos.clone(), val:p.dmg, color:p.pierce?COLORS.gold:COLORS.ui, life:0.8, crit:p.pierce});
        for(let k=0;k<8;k++) spawnDust(e.pos.x,e.pos.y, e.type==='crawler'?'grime':'dust', VEC(rand(-100,100),rand(-100,100)));
        if(!p.pierce){ projectiles.splice(i,1); break; }
        if(e.hp<=0){ enemies.splice(j,1); GAME.score+=10*Math.floor(GAME.mult); GAME.multTimer=3; if(Math.random()<0.1) spawnDust(e.pos.x,e.pos.y,'gold'); }
      }
    }
    // Hit Nests
    for(const n of nests){ if(p.pos.dist(n.pos) < p.rad+n.rad){ n.hp-=p.dmg; if(!p.pierce){ projectiles.splice(i,1); break; } if(n.hp<=0){ n.hp=0; GAME.score+=100*Math.floor(GAME.mult); sfxWave(); } } }
    // Hit Player (Grime)
    if(p.grime && p.pos.dist(player.pos) < p.rad+player.rad && player.iframes<=0){ player.hp--; player.iframes=1; camera.trauma+=0.3; sfxHit(); projectiles.splice(i,1); break; }
  }
}

// Particles Update
function updateParticles(dt){
  gridClear();
  for(let i=particles.length-1;i>=0;i--){
    const p=particles[i]; p.life-=dt; if(p.life<=0){ particles.splice(i,1); continue; }
    p.vel.mul(0.99); p.pos.add(p.vel.mul(dt));
    if(solidAt(p.pos.x,p.pos.y)){ p.vel.mul(-0.3); resolveCollisions(p, p.rad); }
    gridAdd(p);
  }
}

// Damage Numbers
function updateDmg(dt){ for(let i=dmgNumbers.length-1;i>=0;i--){ const d=dmgNumbers[i]; d.life-=dt; d.pos.y-=20*dt; if(d.life<=0) dmgNumbers.splice(i,1); } }

// Main Loop
let last=0, acc=0; const FIXED=1/60;
function loop(ts){
  if(!last) last=ts;
  const dt=Math.min((ts-last)/1000, 0.1); last=ts; acc+=dt;
  while(acc>=FIXED){ update(FIXED); acc-=FIXED; }
  render();
  requestAnimationFrame(loop);
}
function update(dt){
  if(GAME.running && !GAME.gameOver) GAME.elapsed=(performance.now()-GAME.startTime)/1000;
  GAME.multTimer=Math.max(0, GAME.multTimer-dt); if(GAME.multTimer<=0) GAME.mult=Math.max(1, GAME.mult-0.1*dt);
  updatePlayer(dt); updateEnemies(dt); updateProjectiles(dt); updateParticles(dt); updateDmg(dt);
}

// Render
function render(){
  const w=CVS.width/DPR, h=CVS.height/DPR;
  CTX.save(); CTX.scale(DPR,DPR);
  // Shake
  const sx=rand(-camera.shake,camera.shake), sy=rand(-camera.shake,camera.shake);
  CTX.translate(-camera.pos.x + w/2 + sx, -camera.pos.y + h/2 + sy);

  // BG
  CTX.fillStyle=COLORS.bg; CTX.fillRect(camera.pos.x-w/2, camera.pos.y-h/2, w, h);
  // Grid
  CTX.strokeStyle='#1a1a33'; CTX.lineWidth=1;
  CTX.beginPath();
  for(let x=Math.floor(camera.pos.x/TILE)*TILE; x<camera.pos.x+w/2; x+=TILE){ CTX.moveTo(x, camera.pos.y-h/2); CTX.lineTo(x, camera.pos.y+h/2); }
  for(let y=Math.floor(camera.pos.y/TILE)*TILE; y<camera.pos.y+h/2; y+=TILE){ CTX.moveTo(camera.pos.x-w/2, y); CTX.lineTo(camera.pos.x+w/2, y); }
  CTX.stroke();

  // Tiles
  CTX.fillStyle=COLORS.wall;
  const tx0=Math.floor((camera.pos.x-w/2)/TILE), tx1=Math.ceil((camera.pos.x+w/2)/TILE);
  const ty0=Math.floor((camera.pos.y-h/2)/TILE), ty1=Math.ceil((camera.pos.y+h/2)/TILE);
  for(let ty=ty0; ty<ty1; ty++) for(let tx=tx0; tx<tx1; tx++) if(tx>=0&&ty>=0&&tx<WORLD_W/TILE&&ty<WORLD_H/TILE&&tiles[tx+ty*(WORLD_W/TILE)]===1) CTX.fillRect(tx*TILE, ty*TILE, TILE, TILE);

  // Nests
  for(const n of nests){ CTX.fillStyle=COLORS.grime; CTX.beginPath(); CTX.arc(n.pos.x,n.pos.y,n.rad,0,Math.PI*2); CTX.fill(); CTX.fillStyle=COLORS.gold; CTX.beginPath(); CTX.arc(n.pos.x,n.pos.y,n.rad*0.4,0,Math.PI*2); CTX.fill(); }

  // Particles
  for(const p of particles){ CTX.globalAlpha=clamp(p.life,0,1); CTX.fillStyle=p.col; CTX.beginPath(); CTX.arc(p.pos.x,p.pos.y,p.size*clamp(p.life*2,0,1),0,Math.PI*2); CTX.fill(); }
  CTX.globalAlpha=1;

  // Projectiles
  for(const p of projectiles){ CTX.fillStyle=p.color; CTX.beginPath(); CTX.arc(p.pos.x,p.pos.y,p.rad,0,Math.PI*2); CTX.fill(); }

  // Enemies
  for(const e of enemies){ CTX.fillStyle=e.color; CTX.beginPath(); CTX.arc(e.pos.x,e.pos.y,e.rad,0,Math.PI*2); CTX.fill(); if(e.type==='bunny'){ CTX.fillStyle='#fff'; CTX.beginPath(); CTX.arc(e.pos.x-5,e.pos.y-5,3,0,Math.PI*2); CTX.arc(e.pos.x+5,e.pos.y-5,3,0,Math.PI*2); CTX.fill(); } }

  // Player
  if(player.iframes<=0 || Math.floor(performance.now()/50)%2===0){
    CTX.fillStyle=COLORS.player; CTX.beginPath(); CTX.arc(player.pos.x,player.pos.y,player.rad,0,Math.PI*2); CTX.fill();
    // Nozzle
    const tip = player.pos.clone().add(player.facing.clone().mul(player.nozzleLen+20*player.nozzleExt));
    CTX.strokeStyle=COLORS.player; CTX.lineWidth=4; CTX.lineCap='round';
    CTX.beginPath(); CTX.moveTo(player.pos.x, player.pos.y); CTX.lineTo(tip.x, tip.y); CTX.stroke();
    // Nozzle Tip Glow
    if(player.nozzleExt>0.1){ const g=CTX.createRadialGradient(tip.x,tip.y,0, tip.x,tip.y,30); g.addColorStop(0, COLORS.player); g.addColorStop(1, 'transparent'); CTX.fillStyle=g; CTX.beginPath(); CTX.arc(tip.x, tip.y, 30, 0, Math.PI*2); CTX.fill();
  }

  // UI Overlay (screen space)
  CTX.restore(); CTX.scale(DPR,DPR);
  CTX.fillStyle=COLORS.ui; CTX.font='16px monospace';
  CTX.fillText(`PRESSURE ${Math.floor(GAME.pressure)}/${GAME.maxPressure}`, 20, 30);
  CTX.fillText(`WAVE ${GAME.wave}`, 20, 50);
  CTX.fillText(`SCORE ${Math.floor(GAME.score)}`, 20, 70);
  CTX.fillText(`HIGH ${GAME.highScore}`, 20, 90);
  // HP
  for(let i=0;i<player.maxHp;i++){ CTX.fillStyle=i<player.hp?COLORS.hp:'#222'; CTX.fillRect(20+ i*14, 110, 10, 10); }
  // Pressure bar
  CTX.fillStyle='#222'; CTX.fillRect(20, 130, 200, 8);
  CTX.fillStyle=GAME.pressure>GAME.maxPressure?COLORS.danger:COLORS.ui; CTX.fillRect(20, 130, clamp(GAME.pressure/GAME.overcharge,0,1)*200, 8);
  // Mult
  if(GAME.multTimer>0){ CTX.fillStyle=COLORS.gold; CTX.font='bold 20px monospace'; CTX.fillText(`x${GAME.mult.toFixed(1)}`, CVS.width/DPR/2, 40); }
  // Controls hint
  CTX.fillStyle=COLORS.uiDim; CTX.font='12px monospace'; CTX.fillText('WASD/Move  Mouse/Aim  LMB/Shoot  RMB/Inhale  Space/Dash  Q/Ult', 20, h-20);

  if(GAME.gameOver){
    CTX.fillStyle='rgba(0,0,0,0.6)'; CTX.fillRect(0,0,w,h);
    CTX.fillStyle=COLORS.danger; CTX.font='bold 48px monospace'; CTX.textAlign='center'; CTX.fillText('DUST TO DUST', w/2, h/2-40);
    CTX.fillStyle=COLORS.ui; CTX.font='20px monospace'; CTX.fillText(`SCORE ${Math.floor(GAME.score)}`, w/2, h/2+10);
    CTX.fillText(`WAVE ${GAME.wave}`, w/2, h/2+40);
    CTX.fillText('Press DASH to Restart', w/2, h/2+80);
    CTX.textAlign='start';
  }

  CTX.restore();
}

// Start
resetGame=function(){ player.pos.set(WORLD_W/2, WORLD_H/2); player.vel.set(0,0); player.hp=player.maxHp; GAME.pressure=0; GAME.score=0; GAME.mult=1; GAME.wave=1; GAME.gameOver=false; GAME.running=false; genWorld(); enemies.length=0; projectiles.length=0; particles.length=0; };
resetGame();
requestAnimationFrame(loop);
