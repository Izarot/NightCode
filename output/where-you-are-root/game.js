const canvas=document.getElementById('gameCanvas'),ctx=canvas.getContext('2d');
const timerEl=document.getElementById('timer'),waterFill=document.getElementById('waterFill'),waterLabel=document.getElementById('waterLabel');
const rootsHUD=document.getElementById('rootsHUD'),progressHUD=document.getElementById('progressHUD'),highScoreEl=document.getElementById('highScore');
const abilityEls=document.querySelectorAll('.ability');
let W=0,H=0,dpr=1,lastTime=0,running=true,startTime=0,elapsed=0,bestTime=Infinity;
const particles=[],roots=[],pools=[];
const GRAVITY=0.25,SPRING_K=0.12,SPRING_C=0.04,PARTICLE_RADIUS=3,MAX_PARTICLES=64;
let waterVolume=1.0,targetVolume=1.0;
let mouseDown=false,mouseStart={x:0,y:0},mouseCurrent={x:0,y:0};
let abilities={ice:{cd:0,max:12},vapor:{cd:0,max:15},pulse:{cd:0,max:20}};
let activeAbility=null,iceMode=false,vaporMode=false;
let audioCtx=null;
function resize(){dpr=Math.min(window.devicePixelRatio,2);W=window.innerWidth;H=window.innerHeight;canvas.width=W*dpr;canvas.height=H*dpr;canvas.style.width=W+'px';canvas.style.height=H+'px';ctx.scale(dpr,dpr);initLevel();}
function initAudio(){if(!audioCtx){audioCtx=new (window.AudioContext||window.webkitAudioContext)();}}
function playTone(freq,type,dur,vol,start=0){if(!audioCtx)return;const o=audioCtx.createOscillator(),g=audioCtx.createGain();o.type=type;o.frequency.value=freq;g.gain.value=vol;o.connect(g);g.connect(audioCtx.destination);o.start(audioCtx.currentTime+start);o.stop(audioCtx.currentTime+start+dur);}
function playClick(){playTone(800,'sine',0.05,0.1);playTone(400,'square',0.1,0.05);}
function playPulse(){playTone(200,'sawtooth',0.3,0.15);playTone(100,'sine',0.4,0.1);}
function playSeed(){playTone(600,'triangle',0.1,0.1);playTone(1200,'sine',0.05,0.05);}
function playIce(){playTone(300,'square',0.2,0.1);}
function playVapor(){playTone(1000,'sine',0.15,0.1);}
function formatTime(t){const m=Math.floor(t/60000),s=Math.floor((t%60000)/1000),ms=Math.floor((t%1000)/10);return `${m.toString().padStart(2,'0')}:${s.toString().padStart(2,'0')}.${ms.toString().padStart(2,'0')}`;}
function updateTimer(){if(running){elapsed=performance.now()-startTime;timerEl.textContent=formatTime(elapsed);}}
function saveBest(){if(elapsed<bestTime){bestTime=elapsed;localStorage.setItem('aquaradix_best',bestTime);highScoreEl.textContent='BEST: '+formatTime(bestTime);}}
function loadBest(){const b=localStorage.getItem('aquaradix_best');if(b){bestTime=parseFloat(b);highScoreEl.textContent='BEST: '+formatTime(bestTime);}else{highScoreEl.textContent='BEST: --:--.--';}}
class Particle{constructor(x,y){this.x=x;this.y=y;this.vx=0;this.vy=0;this.ax=0;this.ay=0;this.age=0;this.maxAge=1;this.radius=PARTICLE_RADIUS;this.hue=190;this.sat=80;this.light=50;this.alpha=1;this.fixed=false;}
update(dt){if(this.fixed)return;this.vx+=this.ax*dt;this.vy+=this.ay*dt;this.vy+=GRAVITY*dt;if(vaporMode){this.vy-=0.5*dt;this.vx*=0.98;this.vy*=0.98;}else{this.vx*=0.99;this.vy*=0.99;}
this.x+=this.vx*dt;this.y+=this.vy*dt;
if(this.x<this.radius){this.x=this.radius;this.vx*=-0.5;}if(this.x>W-this.radius){this.x=W-this.radius;this.vx*=-0.5;}
if(this.y<this.radius){this.y=this.radius;this.vy*=-0.5;}if(this.y>H-this.radius){this.y=H-this.radius;this.vy*=-0.5;this.fixed=true;pools.push(this);}
this.ax=0;this.ay=0;}
draw(){ctx.beginPath();ctx.arc(this.x,this.y,this.radius,0,Math.PI*2);const g=ctx.createRadialGradient(this.x,this.y,0,this.x,this.y,this.radius);g.addColorStop(0,`hsla(${this.hue},${this.sat}%,${this.light+30}%,${this.alpha})`);g.addColorStop(1,`hsla(${this.hue},${this.sat}%,${this.light-20}%,0)`);ctx.fillStyle=g;ctx.fill();}}
function spawnParticles(count,x,y){for(let i=0;i<count;i++){if(particles.length>=MAX_PARTICLES)break;const p=new Particle(x+(Math.random()-0.5)*20,y+(Math.random()-0.5)*20);particles.push(p);}}
function applySpring(p1,p2,rest){const dx=p2.x-p1.x,dy=p2.y-p1.y;const dist=Math.hypot(dx,dy)||0.001;const force=(dist-rest)*SPRING_K;const fx=(dx/dist)*force,(fy=(dy/dist)*force);const relVx=p2.vx-p1.vx,relVy=p2.vy-p1.vy;const damp=(relVx*dx+relVy*dy)/dist*SPRING_C;p1.ax+=(fx+damp*dx/dist)*0.5;p1.ay+=(fy+damp*dy/dist)*0.5;p2.ax-=(fx+damp*dx/dist)*0.5;p2.ay-=(fy+damp*dy/dist)*0.5;}
function checkMerge(){for(let i=0;i<particles.length;i++){for(let j=i+1;j<particles.length;j++){const dx=particles[j].x-particles[i].x,dy=particles[j].y-particles[i].y;if(dx*dx+dy*dy<16){return;}}}}
function initLevel(){particles.length=0;roots.length=0;pools.length=0;waterVolume=1;targetVolume=1;iceMode=false;vaporMode=false;activeAbility=null;
Object.keys(abilities).forEach(k=>abilities[k].cd=0);
spawnParticles(32,W/2,H*0.2);
for(let i=0;i<5;i++){const angle=(i/5)*Math.PI*2+Math.PI/5;const r=Math.min(W,H)*0.35;roots.push({x:W/2+Math.cos(angle)*r,y:H/2+Math.sin(angle)*r,radius:18,active:false,collected:false,pulse:0});}
updateRootsHUD();progressHUD.classList.add('visible');setTimeout(()=>progressHUD.classList.remove('visible'),3000);
startTime=performance.now();elapsed=0;running=true;}
function updateRootsHUD(){rootsHUD.innerHTML='';roots.forEach((r,i)=>{const d=document.createElement('div');d.className='root-node'+(r.active?' active':'');d.title=`Root ${i+1}`;d.onclick=()=>{cameraLerp(r.x,r.y);};rootsHUD.appendChild(d);});}
let camX=0,camY=0,camTargetX=0,camTargetY=0;
function cameraLerp(x,y){camTargetX=W/2-x;camTargetY=H/2-y;}
function update(dt){
  if(running)updateTimer();
  Object.keys(abilities).forEach(k=>{if(abilities[k].cd>0)abilities[k].cd-=dt;});
  abilityEls.forEach(el=>{const k=el.dataset.key;const a=abilities[k==='q'?'ice':k==='e'?'vapor':'pulse'];el.classList.toggle('cooldown',a.cd>0);el.classList.toggle('ready',a.cd<=0&&a.cd>-0.1);el.querySelector('.cd-ring').style.animationDuration=(a.max>0?a.max:1)+'s';});
  if(iceMode){if(abilities.ice.cd<=0){iceMode=false;particles.forEach(p=>p.fixed=false);}else{particles.forEach(p=>{p.vx*=0.9;p.vy*=0.9;});}}
  for(let i=0;i<particles.length-1;i++)applySpring(particles[i],particles[i+1],15);
  particles.forEach(p=>p.update(dt));
  roots.forEach(r=>{r.pulse+=dt*0.005;if(r.active)return;particles.forEach(p=>{const dx=p.x-r.x,dy=p.y-r.y;if(dx*dx+dy*dy<r.radius*r.radius){r.active=true;r.collected=true;waterVolume=Math.min(1,waterVolume+0.15);playSeed();updateRootsHUD();checkWin();}});});
  waterVolume+= (targetVolume-waterVolume)*0.02;
  waterFill.style.width=(waterVolume*100)+'%';
  waterLabel.textContent=`WATER: ${Math.round(waterVolume*100)}%`;
  progressHUD.textContent=`ROOTS: ${roots.filter(r=>r.active).length}/${roots.length} | PUZZLE: ACTIVE`;
  camX+=(camTargetX-camX)*0.1;camY+=(camTargetY-camY)*0.1;
}
function checkWin(){if(roots.every(r=>r.active)){running=false;saveBest();setTimeout(()=>{alert(`Level Complete! Time: ${formatTime(elapsed)}`);initLevel();},500);}}
function draw(){ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,W,H);
ctx.save();ctx.translate(camX,camY);
ctx.fillStyle='rgba(0,20,40,0.1)';for(let i=0;i<50;i++){const x=(i*73+elapsed*0.01)%W,y=(i*137+elapsed*0.02)%H;ctx.beginPath();ctx.arc(x,y,1,0,Math.PI*2);ctx.fill();}
particles.forEach(p=>p.draw());
roots.forEach(r=>{ctx.beginPath();ctx.arc(r.x,r.y,r.radius+Math.sin(r.pulse)*2,0,Math.PI*2);ctx.strokeStyle=r.active?`hsla(45,100%,60%,${0.5+0.3*Math.sin(r.pulse*10)})`:'hsla(30,40%,35%,0.3)';ctx.lineWidth=3;ctx.stroke();if(r.active){ctx.shadowBlur=15;ctx.shadowColor='#ffd700';ctx.stroke();ctx.shadowBlur=0;}});
if(mouseDown){ctx.beginPath();ctx.moveTo(mouseStart.x-camX,mouseStart.y-camY);ctx.lineTo(mouseCurrent.x-camX,mouseCurrent.y-camY);ctx.strokeStyle='rgba(0,243,255,0.5)';ctx.lineWidth=2;ctx.setLineDash([5,5]);ctx.stroke();ctx.setLineDash([]);}
ctx.restore();
}
function loop(time){if(!lastTime)lastTime=time;const dt=Math.min(time-lastTime,50);lastTime=time;update(dt);draw();if(running)requestAnimationFrame(loop);else lastTime=0;}
canvas.addEventListener('mousedown',e=>{initAudio();mouseDown=true;mouseStart={x:e.clientX,y:e.clientY};mouseCurrent={x:e.clientX,y:e.clientY};});
canvas.addEventListener('mousemove',e=>{mouseCurrent={x:e.clientX,y:e.clientY};});
canvas.addEventListener('mouseup',e=>{if(!mouseDown)return;mouseDown=false;const dx=mouseCurrent.x-mouseStart.x,dy=mouseCurrent.y-mouseStart.y;const dist=Math.hypot(dx,dy);if(dist>10){const angle=Math.atan2(dy,dx);const force=Math.min(dist*0.05,8);particles.forEach(p=>{p.vx+=Math.cos(angle)*force;p.vy+=Math.sin(angle)*force;});waterVolume=Math.max(0.1,waterVolume-0.05);playClick();}});
canvas.addEventListener('touchstart',e=>{initAudio();const t=e.touches[0];mouseDown=true;mouseStart={x:t.clientX,y:t.clientY};mouseCurrent={x:t.clientX,y:t.clientY};e.preventDefault();},{passive:false});
canvas.addEventListener('touchmove',e=>{const t=e.touches[0];mouseCurrent={x:t.clientX,y:t.clientY};e.preventDefault();},{passive:false});
canvas.addEventListener('touchend',e=>{if(!mouseDown)return;mouseDown=false;const dx=mouseCurrent.x-mouseStart.x,dy=mouseCurrent.y-mouseStart.y;const dist=Math.hypot(dx,dy);if(dist>10){const angle=Math.atan2(dy,dx);const force=Math.min(dist*0.05,8);particles.forEach(p=>{p.vx+=Math.cos(angle)*force;p.vy+=Math.sin(angle)*force;});waterVolume=Math.max(0.1,waterVolume-0.05);playClick();}e.preventDefault();});
window.addEventListener('keydown',e=>{initAudio();const k=e.key.toLowerCase();if(k==='q'&&abilities.ice.cd<=0){iceMode=true;abilities.ice.cd=abilities.ice.max;playIce();particles.forEach(p=>p.fixed=true);}
else if(k==='e'&&abilities.vapor.cd<=0){vaporMode=true;abilities.vapor.cd=abilities.vapor.max;playVapor();setTimeout(()=>vaporMode=false,4500);}
else if(k==='r'&&abilities.pulse.cd<=0){abilities.pulse.cd=abilities.pulse.max;playPulse();particles.forEach(p=>{const dx=p.x-(W/2+camX),dy=p.y-(H/2+camY);const d=Math.hypot(dx,dy)||1;p.vx+=dx/d*15;p.vy+=dy/d*15;});roots.forEach(r=>{const dx=r.x-(W/2+camX),dy=r.y-(H/2+camY);if(dx*dx+dy*dy<150*150&&!r.active){r.active=true;playSeed();updateRootsHUD();checkWin();}});}
else if(k===' '){pools.forEach(p=>{p.fixed=false;p.vx=(Math.random()-0.5)*10;p.vy=-Math.random()*10-5;});particles.push(...pools);pools.length=0;playTone(150,'sine',0.2,0.1);}
});
abilityEls.forEach(el=>{el.addEventListener('click',()=>{const k=el.dataset.key;const ev=new KeyboardEvent('keydown',{key:k});window.dispatchEvent(ev);});});
window.addEventListener('resize',resize);
loadBest();resize();requestAnimationFrame(loop);