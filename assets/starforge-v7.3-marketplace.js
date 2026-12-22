/* STARFORGE V7.3 - marketplace cards; additive and idempotent */
(()=>{'use strict';
const sg=document.getElementById('station-grid'), fg=document.getElementById('ship-grid');if(!sg||!fg)return;
const de=()=>document.documentElement.lang!=='en',T=(a,b)=>de()?a:b;
const stations={
'Starforge Citadel':{type:['Schiffswerft & Kommando','Shipyard & command'],img:'citadel.jpg'},
'Starforge Bastion Station':{type:['Verteidigung','Defense'],img:'bastion-station.jpg'},
'Starforge Foundry':{type:['Industrie & Produktion','Industry & production'],img:'foundry.jpg'}};
const shipData={};[['Prospector','mining',24,95000],['Excavator','mining',42,2500000],['Harvester','mining',46,5000000],['Titanforge','mining',55,22000000],['Vanguard','mining',60,65000000],['Nomad','trade',32,750000],['Courier','trade',85,3000000],['Colossus','trade',145,16000000],['Atlas','trade',120,80000000],['Sparrow','combat',13,150000],['Falcon','combat',18,350000],['Guardian','combat',95,4500000],['Crusader','combat',145,9000000],['Enforcer','combat',180,28000000],['Sentinel','combat',270,45000000],['Inquisitor','combat',270,48000000],['Bastion','combat',280,50000000]].forEach(x=>shipData[x[0]]=x);
const el=(tag,cls,txt)=>{const x=document.createElement(tag);if(cls)x.className=cls;if(txt!==undefined)x.textContent=txt;return x};
const unknown=()=>T('Nicht dokumentiert','Not documented');
function metric(label,value){const d=el('div','sf73-metric');d.append(el('span','sf73-metric-label',label),el('strong','sf73-metric-value',value));return d}
function stationCards(){sg.querySelectorAll('article.panel').forEach(c=>{const name=c.querySelector('h3')?.textContent?.trim(),s=stations[name];if(!s)return;c.classList.add('sf73-listing','sf73-station');const old=c.querySelector('.sf-station-image');if(old)old.classList.add('sf73-photo');let summary=c.querySelector('.sf73-station-specs');if(!summary){summary=el('div','sf73-station-specs');const btn=c.querySelector('.sf6-station-btn');btn?.before(summary);if(!btn)c.append(summary)}summary.replaceChildren(metric(T('Kategorie','Category'),T(...s.type)),metric(T('Geschütze','Turrets'),unknown()),metric(T('Andockplätze','Docking bays'),unknown()),metric(T('Lagerkapazität','Storage'),unknown()));const b=c.querySelector('.sf6-station-btn');if(b)b.textContent=T('Stationsdatenblatt ansehen','View station specifications');});}
function shipCards(){fg.querySelectorAll('article.ship-card').forEach(c=>{c.classList.add('sf73-listing','sf73-ship');const name=c.querySelector('h3')?.textContent?.trim(),s=shipData[name];if(!s)return;let info=c.querySelector('.sf73-ship-extras');if(!info){info=el('div','sf73-ship-extras');const summary=c.querySelector('.sf7-summary');summary?.after(info);if(!summary)c.querySelector('h3')?.after(info)}info.replaceChildren(metric(T('Geschütze','Turrets'),unknown()),metric(T('Geschwindigkeit','Speed'),unknown()));});}
let dialog;
function openStation(name){const s=stations[name];if(!s)return;if(!dialog){dialog=document.createElement('dialog');dialog.id='sf73-station-dialog';dialog.className='sf73-dialog';dialog.innerHTML='<div class="sf73-dialog-head"><span>STARFORGE / STATION DOSSIER</span><button type="button" class="sf73-close" aria-label="Close">×</button></div><div class="sf73-dialog-body"></div>';dialog.querySelector('button').addEventListener('click',()=>dialog.close());dialog.addEventListener('click',e=>{if(e.target===dialog)dialog.close()});document.body.append(dialog)}const body=dialog.querySelector('.sf73-dialog-body');body.replaceChildren();const img=el('img','sf73-detail-photo');img.src='bilder/stationen/'+s.img;img.alt=name;img.onerror=()=>img.remove();const h=el('div','sf73-detail-title');h.append(el('small','',T(...s.type)),el('h2','',name));body.append(img,h,el('h3','sf73-section',T('Technisches Datenblatt','Technical specifications')));const specs=el('div','sf73-detail-grid');[
[T('Stationstyp','Station type'),T(...s.type)],
[T('Größe / Abmessungen','Size / dimensions'),unknown()],
[T('Geschützplätze','Turret mounts'),unknown()],
[T('Verteidigungssysteme','Defense systems'),unknown()],
[T('Schildkapazität','Shield capacity'),unknown()],
[T('Panzerung','Armor'),unknown()],
[T('Hangars','Hangars'),unknown()],
[T('Andockplätze','Docking bays'),unknown()],
[T('Lagerkapazität','Storage capacity'),unknown()],
[T('Produktionsanlagen','Production facilities'),unknown()],
[T('Reparaturmöglichkeiten','Repair services'),unknown()],
[T('Energieversorgung','Power supply'),unknown()],
[T('Spezialfunktionen','Special functions'),unknown()],
[T('Preis / Verfügbarkeit','Price / availability'),unknown()]
].forEach(([a,b])=>specs.append(metric(a,b)));body.append(specs,el('p','sf73-footnote',T('Nur bestätigte Informationen werden angezeigt. Weitere Werte können aus den Mod-Definitionen ergänzt werden.','Only verified data is shown. More values can be added from the mod definitions.')));dialog.showModal()}
sg.addEventListener('click',e=>{const b=e.target.closest('.sf6-station-btn');if(!b)return;const name=b.closest('article')?.querySelector('h3')?.textContent?.trim();if(!stations[name])return;e.preventDefault();e.stopImmediatePropagation();openStation(name)},true);
let pending=false;const refresh=()=>{if(pending)return;pending=true;queueMicrotask(()=>{pending=false;stationCards();shipCards()})};new MutationObserver(refresh).observe(sg,{childList:true});new MutationObserver(refresh).observe(fg,{childList:true});document.getElementById('language')?.addEventListener('click',()=>queueMicrotask(refresh));refresh();
})();