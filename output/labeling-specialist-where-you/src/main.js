import {stepPlayer} from './physics.js';
import {dist,nearestInspect,objectUnder} from './interaction.js';
import {drawHUD,drawMessage} from './ui.js';
import {sfxGood,sfxBad,sfxInspect,sfxWin,sfxLose} from './audio.js';
const canvas=document.getElementById('game');
const ctx=canvas.getContext('2d');
let w,h;
function resize(){ w=canvas.width=window.innerWidth; h=canvas.height=window.innerHeight; }
window.addEventListener('resize',resize);
resize();
const world={w:1200,h:900};
const walls=[
  {x:100,y:100,w:200,h:40},{x:400,y:300,w:120,h:200},{x:700,y:150,w:60,h:300},
  {x:900,y:500,w:200,h:60},{x:200,y:650,w:300,h:50}
];
const objects=[];
let applied=0,total=0,score=0;
let currentSnippet=null;
let message=null,msgTimer=0;
const player={x:200,y:200,vx:0,vy:0,angle:0,r:10};
const keys={};
window.addEventListener('keydown',e=>{ if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight',' '].includes(e.key)) e.preventDefault(); keys[e.key]=true; });
window.addEventListener('keyup',e=>{ keys[e.key]=false; });
canvas.addEventListener('mousedown',e=>{
  const rect=canvas.getBoundingClientRect();
  const mx=e.clientX-rect.left, my=e.clientY-rect.top;
  const camX=player.x-w/2, camY=player.y-h/2;
  const o=objectUnder({x:mx+camX,y:my+camY},objects);
  if(o && !o.done){
    o.done=true; applied++; score+=100;
    sfxGood();
    if(applied>=total){ message='ALL LABELED'; msgTimer=180; sfxWin(); }
  }
});
function spawnObjects(n){
  objects.length=0;
  for(let i=0;i<n;i++){
    let rx,ry,ok=false;
    for(let t=0;t<50;t++){
      rx=40+Math.random()*(world.w-80);
      ry=40+Math.random()*(world.h-80);
      ok=true;
      for(const wal of walls){ if(rx>wal.x-30&&rx<wal.x+wal.w+30&&ry>wal.y-30&&ry<wal.y+wal.h+30){ ok=false;break;} }
      if(Math.hypot(rx-200,ry-200)<120) ok=false;
      if(ok) break;
    }
    if(ok) objects.push({x:rx,y:ry,r:14,done:false,snippet:'snippet-'+(i+1)});
  }
  total=objects.length; applied=0; score=0; currentSnippet=null;
}
spawnObjects(8);
let last=performance.now();
function loop(now){
  const dt=Math.min(0.05,(now-last)/1000); last=now;
  const ix=(keys.ArrowRight||keys.d?1:0)-(keys.ArrowLeft||keys.a?1:0);
  const iy=(keys.ArrowDown||keys.s?1:0)-(keys.ArrowUp||keys.w?1:0);
  stepPlayer(player,ix,iy,dt,walls,world);
  const camX=player.x-w/2, camY=player.y-h/2;
  ctx.fillStyle='#0a0d14'; ctx.fillRect(0,0,w,h);
  ctx.save(); ctx.translate(-camX,-camY);
  ctx.strokeStyle='#1e293b'; ctx.lineWidth=2;
  for(const wal of walls){ ctx.strokeRect(wal.x,wal.y,wal.w,wal.h); }
  for(const o of objects){
    ctx.beginPath(); ctx.arc(o.x,o.y,o.r,0,Math.PI*2); ctx.fillStyle=o.done?'#22c55e':'#f59e0b'; ctx.fill(); ctx.stroke();
    if(!o.done){ ctx.fillStyle='#ffffff'; ctx.font='10px system-ui'; ctx.textAlign='center'; ctx.fillText('?',o.x,o.y+4); }
  }
  ctx.fillStyle='#2de2e6'; ctx.beginPath(); ctx.arc(player.x,player.y,player.r,0,Math.PI*2); ctx.fill();
  ctx.restore();
  drawHUD(ctx,w,h,{snippet:currentSnippet,applied,total,score});
  if(message){ msgTimer--; if(msgTimer<=0) message=null; drawMessage(ctx,w,h,message,applied+'/'+total+' labeled'); }
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
