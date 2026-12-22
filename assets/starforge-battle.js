(()=>{'use strict';
const host=document.getElementById('sf-battle');if(!host||host.dataset.ready)return;host.dataset.ready='1';
const canvas=host.querySelector('canvas'),ctx=canvas.getContext('2d');if(!ctx)return;
const status=host.querySelector('.sf-battle-status');
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
let w=0,h=0,dpr=1,raf=0,phase='approach',phaseStart=0,last=0,loser=0,particles=[],stars=[];
function resize(){const r=host.getBoundingClientRect();w=Math.max(1,r.width);h=Math.max(1,r.height);dpr=Math.min(devicePixelRatio||1,2);canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);ctx.setTransform(dpr,0,0,dpr,0,0);stars=Array.from({length:Math.min(90,Math.round(w/14))},()=>({x:Math.random()*w,y:Math.random()*h,r:Math.random()*1.3+.3,a:Math.random()*.55+.2}));}
function ship(x,y,dir,side,alpha=1){ctx.save();ctx.translate(x,y);ctx.scale(dir,1);ctx.globalAlpha=alpha;const c=side===0?'#64d6ff':'#ffb96a';ctx.shadowColor=c;ctx.shadowBlur=12;ctx.fillStyle=c;ctx.beginPath();ctx.moveTo(23,0);ctx.lineTo(-8,-9);ctx.lineTo(-20,-6);ctx.lineTo(-14,0);ctx.lineTo(-20,6);ctx.lineTo(-8,9);ctx.closePath();ctx.fill();ctx.shadowBlur=0;ctx.fillStyle='#13283b';ctx.beginPath();ctx.moveTo(12,0);ctx.lineTo(-10,-5);ctx.lineTo(-6,0);ctx.lineTo(-10,5);ctx.closePath();ctx.fill();ctx.fillStyle='#b9eaff';ctx.fillRect(-18,-2,7,4);ctx.restore();}
function beam(x1,y1,x2,y2,side,t){ctx.save();ctx.strokeStyle=side===0?'#79e5ff':'#ffb874';ctx.lineWidth=1.6;ctx.shadowBlur=9;ctx.shadowColor=ctx.strokeStyle;ctx.globalAlpha=.6+.4*Math.sin(t*.05);ctx.beginPath();ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);ctx.stroke();ctx.restore();}
function explode(x,y,side){particles=[];for(let i=0;i<48;i++){const a=Math.random()*Math.PI*2,v=1+Math.random()*4;particles.push({x,y,vx:Math.cos(a)*v+(side===0?1.4:-1.4),vy:Math.sin(a)*v,life:1,size:Math.random()*3+1});}}
function draw(t){if(!w||!h)return;ctx.clearRect(0,0,w,h);for(const s of stars){ctx.fillStyle=`rgba(190,224,255,${s.a})`;ctx.fillRect(s.x,s.y,s.r,s.r);}const elapsed=(t-phaseStart)/1000,cy=h*.55,center=w*.5,approachDuration=2.7;
if(phase==='approach'){const p=Math.min(1,elapsed/approachDuration),ease=1-Math.pow(1-p,2);ship(-35+(center-75)*ease,cy,1,0);ship(w+35-(center-75)*ease,cy,-1,1);if(p>=1){phase='fight';phaseStart=t;loser=Math.random()<.5?0:1;status.textContent='ENGAGEMENT';}}
else if(phase==='fight'){const wobble=Math.sin(t*.017)*3;ship(center-75,cy+wobble,1,0);ship(center+75,cy-wobble,-1,1);if(Math.sin(t*.025)>-.1){beam(center-53,cy+wobble,center+52,cy-wobble,0,t);beam(center+53,cy-wobble,center-52,cy+wobble,1,t);}if(elapsed>1.8){phase='aftermath';phaseStart=t;explode(center+(loser===0?-75:75),cy,loser);status.textContent=loser===0?'RIGHT WINS':'LEFT WINS';}}
else if(phase==='aftermath'){const p=Math.min(1,elapsed/2.5),winner=1-loser;ship(center+(winner===0?-75:75)+(winner===0?1:-1)*p*(w*.6+100),cy, winner===0?1:-1,winner,Math.max(0,1-p*.65));for(const q of particles){q.x+=q.vx;q.y+=q.vy;q.vy+=.015;q.life-=.012;ctx.fillStyle=`rgba(255,${Math.round(100+q.life*140)},65,${Math.max(0,q.life)})`;ctx.fillRect(q.x,q.y,q.size,q.size);}if(elapsed>3.1){phase='pause';phaseStart=t;}}
else if(elapsed>1.1){phase='approach';phaseStart=t;status.textContent='PATROL ACTIVE';}
}
function frame(t){if(document.hidden||reduced.matches){raf=0;return;}if(!phaseStart)phaseStart=t;draw(t);last=t;raf=requestAnimationFrame(frame);}
function start(){cancelAnimationFrame(raf);raf=0;resize();phase='approach';phaseStart=0;status.textContent='PATROL ACTIVE';if(reduced.matches){draw(0);ship(w*.3,h*.55,1,0);ship(w*.7,h*.55,-1,1);}else{raf=requestAnimationFrame(frame);}}
new ResizeObserver(()=>{resize();if(reduced.matches)start();}).observe(host);reduced.addEventListener?.('change',start);document.addEventListener('visibilitychange',()=>{if(document.hidden){cancelAnimationFrame(raf);raf=0;}else start();});start();
})();
