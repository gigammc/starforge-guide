/* V7.6: Presentation only. Reuses all existing V7.5 fields and original photos. */
(()=>{'use strict';
const dlgId='sf75-modal';
const E=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text!==undefined)e.textContent=text;return e};
function upgrade(){
 const dlg=document.getElementById(dlgId);if(!dlg||!dlg.open)return;
 const content=dlg.querySelector('.sf75-content');if(!content)return;
 const hero=content.querySelector('.sf75-hero'),highlights=content.querySelector('.sf75-highlights');
 if(!hero||!highlights)return;
 // A new V7.5 dossier render replaces the content; rebuild only when necessary.
 if(content.querySelector('.sf76-card'))return;
 const de=document.documentElement.lang!=='en';
 const title=hero.querySelector('h2')?.textContent||'Starforge';
 const role=hero.querySelector('.sf75-role')?.textContent||'';
 const original=hero.querySelector('img');
 const card=E('article','sf76-card');card.setAttribute('aria-label',(de?'Quartett-Datenblatt: ':'Quartet specification card: ')+title);
 const visual=E('div','sf76-visual');visual.append(E('div','sf76-kicker','STARFORGE / SUPERTRUMPF'),E('h2','sf76-title',title),E('p','sf76-role',role));
 const picture=E('div','sf76-picture');if(original){const img=original.cloneNode(true);img.removeAttribute('loading');picture.append(img)}else picture.append(E('span','',de?'Kein Bild vorhanden':'No image available'));visual.append(picture);
 const values=E('div','sf76-values');
 highlights.querySelectorAll('.sf75-highlight').forEach(x=>{const box=E('div','sf76-stat');box.append(E('small','',x.querySelector('span')?.textContent||''),E('strong','',x.querySelector('strong')?.textContent||'â€”'));values.append(box)});
 // Four core stats plus two more sourced from the detailed technical rows, if present.
 const desired=de?['Rumpf-HP','Schildmodule / Slots']:['Hull HP','Shield slots'];
 const specs=[...content.querySelectorAll('.sf75-spec')];
 desired.forEach(label=>{const match=specs.find(x=>x.querySelector('span')?.textContent?.trim()===label);if(!match)return;const box=E('div','sf76-stat');box.append(E('small','',label),E('strong','',match.querySelector('strong')?.textContent||'â€”'));values.append(box)});
 card.append(visual,values,E('div','sf76-info',de?'Grundwerte aus den Mod-Definitionen. Schild-HP und andere ausrÃ¼stungsabhÃ¤ngige Werte sind nicht pauschal angegeben.':'Base values from mod definitions. Shield HP and other equipment-dependent values are not assumed.'));
 content.prepend(card,E('p','sf76-full-label',de?'VollstÃ¤ndige technische Daten':'Full technical specifications'));
 dlg.classList.add('sf76-ready');
}
const observer=new MutationObserver(()=>upgrade());observer.observe(document.body,{childList:true,subtree:true});
document.addEventListener('click',()=>queueMicrotask(upgrade),true);
})();