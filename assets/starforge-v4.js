(()=>{'use strict';if(document.getElementById('sf4-stars'))return;
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const canvas=document.createElement('canvas');canvas.id='sf4-stars';canvas.setAttribute('aria-hidden','true');document.body.prepend(canvas);
const ctx=canvas.getContext('2d');let stars=[],w=0,h=0,raf=0,prev=0;
function resize(){const d=Math.min(devicePixelRatio||1,2);w=innerWidth;h=innerHeight;canvas.width=Math.floor(w*d);canvas.height=Math.floor(h*d);ctx.setTransform(d,0,0,d,0,0);stars=Array.from({length:Math.min(180,Math.floor(w*h/9000))},()=>({x:Math.random()*w,y:Math.random()*h,r:.3+Math.random()*1.1,s:.08+Math.random()*.32,a:.16+Math.random()*.65}));}
function draw(t){ctx.clearRect(0,0,w,h);for(const s of stars){if(!reduced.matches){s.y+=s.s;s.x-=s.s*.12;if(s.y>h)s.y=0;if(s.x<0)s.x=w;}ctx.fillStyle=`rgba(162,219,255,${s.a})`;ctx.fillRect(s.x,s.y,s.r,s.r);}if(!reduced.matches&&!document.hidden)raf=requestAnimationFrame(draw);}
function restart(){cancelAnimationFrame(raf);raf=0;draw(0)}
resize();addEventListener('resize',()=>{resize();restart()},{passive:true});document.addEventListener('visibilitychange',()=>{if(!document.hidden)restart();else cancelAnimationFrame(raf)});reduced.addEventListener?.('change',restart);restart();
const status=document.createElement('div');status.className='sf4-status';status.innerHTML='<span><i class="sf4-dot"></i>STARFORGE / LOCAL GUIDE TERMINAL</span><span class="sf4-line"></span><span>DATABASE ACCESS // READY</span>';document.querySelector('main')?.before(status);
const links=[...document.querySelectorAll('.top nav a[href^="#"]')];const sections=links.map(a=>document.querySelector(a.getAttribute('href'))).filter(Boolean);
if('IntersectionObserver' in window){const obs=new IntersectionObserver(entries=>{for(const e of entries){if(e.isIntersecting){links.forEach(a=>a.classList.toggle('sf4-current',a.getAttribute('href')==='#'+e.target.id));}}},{rootMargin:'-20% 0px -65% 0px'});sections.forEach(s=>obs.observe(s));}
})();
