/* STARFORGE V7.1 — attach role insignia to dynamically rendered cards */
(()=>{'use strict';const grid=document.getElementById('ship-grid');if(!grid)return;
const categories={'bergbau':'mining','mining':'mining','handel':'trade','trade':'trade','kampf':'combat','combat':'combat'};
function decorate(){grid.querySelectorAll('.ship-card').forEach(card=>{const label=card.querySelector('.type');if(!label)return;const role=categories[label.textContent.trim().toLocaleLowerCase()];if(!role)return;card.dataset.sfRole=role;label.classList.add('sf-role-label');});}
let queued=false;const obs=new MutationObserver(()=>{if(queued)return;queued=true;queueMicrotask(()=>{queued=false;decorate()})});obs.observe(grid,{childList:true,subtree:false});decorate();
})();