let ac=null;
function A(){ if(!ac){ try{ ac=new (window.AudioContext||window.webkitAudioContext)(); }catch(e){} } return ac; }
export function beep(freq,dur,type,vol){
  const a=A(); if(!a) return;
  try{
    if(a.state==='suspended') a.resume();
    const o=a.createOscillator(), g=a.createGain();
    o.type=type||'sine'; o.frequency.value=freq;
    g.gain.setValueAtTime(vol||0.12, a.currentTime);
    g.gain.exponentialRampToValueAtTime(0.0008, a.currentTime+dur);
    o.connect(g); g.connect(a.destination);
    o.start(); o.stop(a.currentTime+dur+0.02);
  }catch(e){}
}
export function sfxGood(){ beep(660,0.12,'square',0.10); setTimeout(()=>beep(990,0.16,'square',0.10),90); }
export function sfxBad(){ beep(150,0.28,'sawtooth',0.13); }
export function sfxInspect(){ beep(540,0.06,'triangle',0.07); }
export function sfxWin(){ [523,659,784,1046].forEach((f,i)=>setTimeout(()=>beep(f,0.18,'square',0.10), i*110)); }
export function sfxLose(){ [420,320,220].forEach((f,i)=>setTimeout(()=>beep(f,0.30,'sawtooth',0.13), i*180)); }
