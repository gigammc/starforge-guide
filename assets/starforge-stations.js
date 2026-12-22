/* Starforge station images â€“ additive layer for V5/V6 */
(()=>{'use strict';
 const names={
  'Starforge Citadel':'citadel.jpg',
  'Starforge Bastion Station':'bastion-station.jpg',
  'Starforge Foundry':'foundry.jpg'
 };
 const grid=document.getElementById('station-grid'); if(!grid)return;
 const de=()=>document.documentElement.lang!=='en';
 function enhance(){
  grid.querySelectorAll('article.panel').forEach(card=>{
   const title=card.querySelector('h3')?.textContent?.trim();
   if(!title||!names[title]||card.querySelector('.sf-station-image'))return;
   const wrap=document.createElement('button');wrap.type='button';wrap.className='sf-station-image';
   wrap.setAttribute('aria-label',(de()?'Stationsbild vergrÃ¶ÃŸern: ':'Enlarge station image: ')+title);
   const img=document.createElement('img');img.src='bilder/stationen/'+names[title];img.alt=title;img.loading='lazy';
   img.addEventListener('error',()=>{wrap.hidden=true;});
   wrap.append(img);wrap.addEventListener('click',()=>show(title,img.src));card.insertBefore(wrap,card.firstChild);
  });
 }
 function show(name,src){
  let dialog=document.getElementById('sf-station-photo');
  if(!dialog){dialog=document.createElement('dialog');dialog.id='sf-station-photo';dialog.className='sf-station-photo';
   dialog.innerHTML='<div class="sf-station-photo-head"><strong></strong><button type="button" aria-label="SchlieÃŸen">Ã—</button></div><img alt=""><p></p>';
   dialog.querySelector('button').addEventListener('click',()=>dialog.close());
   dialog.addEventListener('click',e=>{if(e.target===dialog)dialog.close();});document.body.append(dialog);
  }
  dialog.querySelector('strong').textContent=name;
  const image=dialog.querySelector('img');image.src=src;image.alt=name;
  dialog.querySelector('p').textContent=de()?'Originalbild aus der Starforge-Stationsdatenbank':'Original image from the Starforge station database';
  dialog.showModal();
 }
 let pending=false;
 new MutationObserver(()=>{if(pending)return;pending=true;queueMicrotask(()=>{pending=false;enhance();});}).observe(grid,{childList:true});
 enhance();
 // The V6 detail dialog is generated on demand. Add the same image there without replacing V6 behavior.
 const obs=new MutationObserver(()=>{
  const dialog=document.getElementById('sf6-dialog');if(!dialog||!dialog.open)return;
  const title=dialog.querySelector('.sf6-dialog-body h2')?.textContent?.trim();
  if(!names[title])return;
  const body=dialog.querySelector('.sf6-dialog-body');if(!body||body.querySelector('.sf-station-detail-image'))return;
  const img=document.createElement('img');img.className='sf-station-detail-image';img.src='bilder/stationen/'+names[title];img.alt=title;
  img.onerror=()=>img.remove();body.insertBefore(img,body.querySelector('p')||body.firstChild);
 });
 obs.observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:['open']});
})();