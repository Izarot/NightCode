const C=document.getElementById('c'),X=C.getContext('2d');let W,H,dpr=1;
function resize(){dpr=Math.min(window.devicePixelRatio||1,2);W=Math.min(1920,window.innerWidth);H=Math.min(1080,window.innerHeight);C.width=W*dpr;C.height=H*dpr;C.style.width=W+'px';C.style.height=H+'px';X.scale(dpr,dpr)}
window.addEventListener('resize',resize);resize();

const TRACK={
  center:{x:960,y:540},
  corners:[
    {type:'standard',x:960,y:200,r:300,a1:-Math.PI/2,a2:Math.PI/2,mult:1.8,apex:true},
    {type:'hairpin',x:1400,y:540,r:150,a1:Math.PI/2,a2:-Math.PI/2,mult:2.2,apex:false},
    {type:'apex',x:960,y:880,r:300,a1:Math.PI/2,a2:3*Math.PI/2,mult:2.0,apex:true},
    {type:'standard',x:520,y:540,r:150,a1:-Math.PI/2,a2:Math.PI/2,mult:1.6,apex:false}
  ],
  checkpoints:[{x:960,y:540,r:80}]
};

const CAR={x:960,y:540,vx:0,vy:0,ang:0,speed:0,maxSpeed:400,acc:800,driftAcc:400,fric:.985,driftFric:.995,boost:0,boostMax:100,boostCd:0,overheat:0,lap:0,cp:0,time:0,bestLap:Infinity,totalTime:0,ghostTime:0};

const COL={bg:'#0a0a0f',track:'#1a1a3e',trackGlow:'#00f5d4',boost:'#ff6b6b',apex:'#ffd700',car:'#ffffff',ui:'#00f5d4',danger:'#ff6b6b'};

let keys={},running=false,last=0,particles=[],screenShake=0;
const ACTX=new (window.AudioContext||window.webkitAudioContext)();
function beep(f,d,t='sine',v=.1){if(!ACTX)return;const o=ACTX.createOscillator(),g=ACTX.createGain();o.type=t;o.frequency.value=f;g.gain.value=v;o.connect(g);g.connect(ACTX.destination);o.start();o.stop(ACTX.currentTime+d)}
function engineSound(s){if(!ACTX||!engineNode){engineNode=ACTX.createOscillator();engineGain=ACTX.createGain();engineNode.type='sawtooth';engineNode.connect(engineGain);engineGain.connect(ACTX.destination);engineNode.start()}engineNode.frequency.value=60+s*1.2;engineGain.gain.value=Math.min(.15,s*.0003)}let engineNode,engineGain;
function boostSound(){beep(200,.3,'square',.2);setTimeout(()=>beep(400,.2,'square',.15),50)}
function apexSound(){beep(800,.15,'sine',.2);beep(1200,.1,'sine',.15)}
function crashSound(){beep(100,.5,'sawtooth',.3)}

function inCorner(c,px,py,vx,vy){const dx=px-c.x,dy=py-c.y;const dist=Math.hypot(dx,dy);if(dist>c.r+30||dist<c.r-30)return false;const ang=Math.atan2(dy,dx);let a1=c.a1,a2=c.a2;if(a2<a1)a2+=2*Math.PI;let a=ang;if(a<a1)a+=2*Math.PI;if(a<a1||a>a2)return false;const tangent=ang+(c.a2>c.a1?Math.PI/2:-Math.PI/2);const velAng=Math.atan2(vy,vx);let diff=Math.abs(((velAng-tangent+Math.PI)%(2*Math.PI))-Math.PI);return diff<Math.PI/3}
function cornerQuality(c,px,py,vx,vy){const dx=px-c.x,dy=py-c.y;const dist=Math.hypot(dx,dy);const ang=Math.atan2(dy,dx);const tangent=ang+(c.a2>c.a1?Math.PI/2:-Math.PI/2);const velAng=Math.atan2(vy,vx);let diff=Math.abs(((velAng-tangent+Math.PI)%(2*Math.PI))-Math.PI);return diff<Math.PI/6?'perfect':diff<Math.PI/3?'good':false}
function addParticles(x,y,col,count,spd){for(let i=0;i<count;i++)particles.push({x,y,vx:(Math.random()-.5)*spd,vy:(Math.random()-.5)*spd,life:1,decay:.02+Math.random()*.03,col,size:2+Math.random()*3})}

function update(dt){
  if(!running)return;
  CAR.time+=dt;CAR.totalTime+=dt;
  const inputX=keys.ArrowRight-keys.ArrowLeft,inputY=keys.ArrowUp-keys.ArrowDown;
  const drifting=keys.Shift && CAR.speed>50;
  const acc=drifting?CAR.driftAcc:CAR.acc;
  const fric=drifting?CAR.driftFric:CAR.fric;
  
  if(inputY>0){CAR.vx+=Math.cos(CAR.ang)*acc*dt;CAR.vy+=Math.sin(CAR.ang)*acc*dt}
  else if(inputY<0){CAR.vx-=Math.cos(CAR.ang)*acc*dt*.5;CAR.vy-=Math.sin(CAR.ang)*acc*dt*.5}
  
  if(inputX!==0 && CAR.speed>20){CAR.ang+=inputX*dt*(drifting?3:1.5)*Math.min(1,CAR.speed/200)}
  
  CAR.vx*=fric;CAR.vy*=fric;
  CAR.speed=Math.hypot(CAR.vx,CAR.vy);
  if(CAR.speed>CAR.maxSpeed){CAR.vx/=CAR.speed;CAR.vy/=CAR.speed;CAR.vx*=CAR.maxSpeed;CAR.vy*=CAR.maxSpeed;CAR.speed=CAR.maxSpeed}
  
  CAR.x+=CAR.vx*dt;CAR.y+=CAR.vy*dt;
  
  let boosted=false;
  for(const c of TRACK.corners){
    if(inCorner(c,CAR.x,CAR.y,CAR.vx,CAR.vy)){
      const q=cornerQuality(c,CAR.x,CAR.y,CAR.vx,CAR.vy);
      if(q && CAR.boostCd<=0 && CAR.overheat<3){
        const mult=q==='perfect'?c.mult*1.3:c.mult;
        CAR.vx*=mult;CAR.vy*=mult;CAR.speed*=mult;
        CAR.boost=Math.min(CAR.boostMax,CAR.boost+20);
        CAR.boostCd=2;
        CAR.overheat++;
        boosted=true;
        screenShake=.3;
        boostSound();
        addParticles(CAR.x,CAR.y,q==='perfect'?COL.apex:COL.boost,15,200);
        if(q==='perfect' && c.apex){CAR.boost=Math.min(CAR.boostMax,CAR.boost+30);apexSound()}
      }
    }
  }
  
  if(CAR.boostCd>0)CAR.boostCd-=dt;
  if(CAR.overheat>0 && !boosted)CAR.overheat=Math.max(0,CAR.overheat-dt*.5);
  if(CAR.overheat>=3){CAR.boostCd=3;CAR.overheat=3}
  
  CAR.boost=Math.max(0,CAR.boost-dt*5);
  
  for(const cp of TRACK.checkpoints){
    if(Math.hypot(CAR.x-cp.x,CAR.y-cp.y)<cp.r){
      if(CAR.cp===0){CAR.cp=1}
      else if(CAR.cp===1){CAR.cp=0;CAR.lap++;CAR.bestLap=Math.min(CAR.bestLap,CAR.time);CAR.time=0;if(CAR.lap>=3)finishRace()}
    }
  }
  
  const nextCp=TRACK.checkpoints[CAR.cp];
  if(nextCp && Math.hypot(CAR.x-nextCp.x,CAR.y-nextCp.y)>600){crashSound();CAR.x=960;CAR.y=540;CAR.vx=0;CAR.vy=0;CAR.speed=0;CAR.ang=0;CAR.time+=2}
  
  engineSound(CAR.speed);
  
  particles.forEach(p=>{p.x+=p.vx*dt;p.y+=p.vy*dt;p.life-=p.decay});
  particles=particles.filter(p=>p.life>0);
  screenShake*=0.9;
}

function draw(){
  X.save();
  if(screenShake>.01){X.translate((Math.random()-.5)*screenShake*20,(Math.random()-.5)*screenShake*20)}
  
  X.fillStyle=COL.bg;X.fillRect(0,0,W,H);
  
  const g=X.createRadialGradient(W/2,H/2,0,W/2,H/2,Math.max(W,H));g.addColorStop(0,'#0f0f1a');g.addColorStop(1,COL.bg);X.fillStyle=g;X.fillRect(0,0,W,H);
  
  X.strokeStyle=COL.track;X.lineWidth=60;X.lineCap='round';
  X.beginPath();
  for(const c of TRACK.corners){
    const a1=c.a1,a2=c.a2;
    X.arc(c.x,c.y,c.r,a1,a2,a2<a1);
  }
  X.stroke();
  
  X.strokeStyle=COL.trackGlow;X.lineWidth=4;X.globalAlpha=.6;
  X.beginPath();
  for(const c of TRACK.corners){X.arc(c.x,c.y,c.r,c.a1,c.a2,c.a2<c.a1)}
  X.stroke();X.globalAlpha=1;
  
  for(const c of TRACK.corners){
    if(inCorner(c,CAR.x,CAR.y,CAR.vx,CAR.vy)){
      X.strokeStyle=c.apex?COL.apex:COL.boost;X.lineWidth=8;X.globalAlpha=.8+Math.sin(Date.now()/100)*.2;
      X.beginPath();X.arc(c.x,c.y,c.r,c.a1,c.a2,c.a2<c.a1);X.stroke();X.globalAlpha=1;
    }
  }
  
  for(const cp of TRACK.checkpoints){X.strokeStyle=COL.apex;X.lineWidth=3;X.setLineDash([10,10]);X.beginPath();X.arc(cp.x,cp.y,cp.r,0,Math.PI*2);X.stroke();X.setLineDash([])}
  
  particles.forEach(p=>{X.fillStyle=p.col;X.globalAlpha=p.life;X.beginPath();X.arc(p.x,p.y,p.size*p.life,0,Math.PI*2);X.fill();X.globalAlpha=1});
  
  X.save();X.translate(CAR.x,CAR.y);X.rotate(CAR.ang);
  const boostAlpha=CAR.boostCd>0?(.5+Math.sin(Date.now()/50)*.3):0;
  if(boostAlpha>0){X.fillStyle=COL.boost;X.globalAlpha=boostAlpha;X.beginPath();X.moveTo(-10,-5);X.lineTo(-30-Math.random()*20,0);X.lineTo(-10,5);X.fill();X.globalAlpha=1}
  X.fillStyle=COL.car;X.beginPath();X.roundRect(-12,-6,24,12,3);X.fill();
  X.fillStyle='#000';X.fillRect(-10,-4,4,8);X.fillRect(6,-4,4,8);
  X.restore();
  
  X.restore();
}

function loop(t){const dt=Math.min((t-last)/1000,1/30);last=t;update(dt);draw();requestAnimationFrame(loop)}

function finishRace(){running=false;document.getElementById('menu').classList.remove('hidden');document.getElementById('startBtn').textContent='RACE AGAIN';const best=localStorage.getItem('apexBest')||Infinity;if(CAR.totalTime<best){localStorage.setItem('apexBest',CAR.totalTime);document.getElementById('bestVal').textContent=formatTime(CAR.totalTime)}else{document.getElementById('bestVal').textContent=formatTime(best)}engineGain.gain.value=0}

function formatTime(ms){const m=Math.floor(ms/60);const s=ms-m*60;return m+':'+s.toFixed(3).padStart(6,'0')}

function startRace(){CAR.x=960;CAR.y=540;CAR.vx=0;CAR.vy=0;CAR.speed=0;CAR.ang=0;CAR.boost=0;CAR.boostCd=0;CAR.overheat=0;CAR.lap=0;CAR.cp=0;CAR.time=0;CAR.totalTime=0;particles=[];document.getElementById('menu').classList.add('hidden');running=true;last=performance.now();if(ACTX.state==='suspended')ACTX.resume()}

function updateUI(){
  document.getElementById('spdVal').textContent=Math.round(CAR.speed*3.6);
  document.getElementById('spdBar').style.width=(CAR.speed/CAR.maxSpeed*100)+'%';
  document.getElementById('spdBar').style.background=CAR.speed/CAR.maxSpeed>.8?COL.danger:CAR.speed/CAR.maxSpeed>.5?'#ffd700':COL.ui;
  document.getElementById('bstVal').textContent=Math.round(CAR.boost);
  document.getElementById('bstBar').style.width=(CAR.boost/CAR.boostMax*100)+'%';
  document.getElementById('bstBar').style.background=CAR.overheat>=2?COL.danger:CAR.boostCd>0?COL.boost:COL.ui;
  document.getElementById('lapNum').textContent=Math.min(CAR.lap+1,3);
  document.getElementById('timer').textContent=formatTime(CAR.totalTime);
  
  const nextCorner=TRACK.corners[(CAR.cp+CAR.lap)%TRACK.corners.length];
  document.querySelectorAll('.cue').forEach((el,i)=>{el.classList.toggle('active',TRACK.corners[i]===nextCorner)});
  requestAnimationFrame(updateUI)
}

window.addEventListener('keydown',e=>{keys[e.code]=true;if(e.code==='Space')e.preventDefault()});
window.addEventListener('keyup',e=>keys[e.code]=false);
document.getElementById('startBtn').addEventListener('click',startRace);

const saved=localStorage.getItem('apexBest');if(saved)document.getElementById('bestVal').textContent=formatTime(parseFloat(saved));
updateUI();requestAnimationFrame(loop);