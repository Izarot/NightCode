function rr(ctx,x,y,w,h,r){
  ctx.beginPath();
  ctx.moveTo(x+r,y); ctx.lineTo(x+w-r,y); ctx.quadraticCurveTo(x+w,y,x+w,y+r);
  ctx.lineTo(x+w,y+h-r); ctx.quadraticCurveTo(x+w,y+h,x+w-r,y+h);
  ctx.lineTo(x+r,y+h); ctx.quadraticCurveTo(x,y+h,x,y+h-r);
  ctx.lineTo(x,y+r); ctx.quadraticCurveTo(x,y,x+r,y); ctx.closePath();
}
export function drawHUD(ctx,w,h,s){
  ctx.save();
  ctx.textBaseline='alphabetic';
  // ---- top-left: current snippet ----
  rr(ctx,12,12,236,58,10);
  ctx.fillStyle='rgba(10,14,22,0.85)'; ctx.fill();
  ctx.strokeStyle='#2de2e6'; ctx.lineWidth=2; ctx.stroke();
  ctx.fillStyle='#7de8ff'; ctx.font='bold 10px system-ui,sans-serif';
  ctx.fillText('CURRENT SNIPPET',24,30);
  ctx.fillStyle='#ffffff'; ctx.font='bold 19px system-ui,sans-serif';
  ctx.fillText(s.snippet?('Apply: '+s.snippet):'ALL LABELED',24,56);
  // ---- top-center: progress ----
  const bw=Math.min(300,w-520);
  if(bw>80){
    const bx=w/2-bw/2, by=18;
    rr(ctx,bx,by,bw,16,8);
    ctx.fillStyle='rgba(10,14,22,0.85)'; ctx.fill();
    ctx.strokeStyle='#3a4a60'; ctx.lineWidth=1.5; ctx.stroke();
    const pct=s.total? s.applied/s.total : 0;
    if(pct>0){
      rr(ctx,bx+2,by+2,Math.max(6,(bw-4)*pct),12,6);
      const g=ctx.createLinearGradient(bx,0,bx+bw,0);
      g.addColorStop(0,'#2de2e6'); g.addColorStop(1,'#a78bfa');
      ctx.fillStyle=g; ctx.fill();
    }
}
    // top-right score
    ctx.textAlign='right';
    ctx.fillStyle='#a5f3fc';
    ctx.font='bold 16px system-ui,sans-serif';
    ctx.fillText('Score: '+s.score,w-24,34);
    ctx.fillStyle='#94a3b8';
    ctx.font='12px system-ui,sans-serif';
    ctx.fillText('LABELS APPLIED',w-24,50);
    // bottom hint
    ctx.textAlign='center';
    ctx.fillStyle='rgba(156,163,175,0.6)';
    ctx.font='13px system-ui,sans-serif';
    ctx.fillText('WASD/Arrows move  •  SPACE inspect  •  Click to label',w/2,h-24);
    ctx.restore();
}
export function drawMessage(ctx,w,h,text,sub){
  ctx.save();
  ctx.textAlign='center';
  ctx.textBaseline='middle';
  ctx.fillStyle='rgba(10,14,22,0.75)';
  ctx.fillRect(0,0,w,h);
  ctx.fillStyle='#ffffff';
  ctx.font='bold 32px system-ui,sans-serif';
  ctx.fillText(text,w/2,h/2-10);
  ctx.fillStyle='#94a3b8';
  ctx.font='16px system-ui,sans-serif';
  ctx.fillText(sub,w/2,h/2+26);
  ctx.restore();
}
