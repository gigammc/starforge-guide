(function(){
"use strict";
const C=window.TrackerCore;
const $=id=>document.getElementById(id);
const catalog=C.normalizeList(window.SERIEN_KATALOG||[]);
const statusLabels={done:"Abgeschlossen",active:"In Arbeit",open:"Offen"};
let state=C.emptyState(), library=[], libraryFilter="all", episodeFilter="all", mode="series", storageOK=true;
function readState(){
  try{
    const raw=localStorage.getItem(C.KEY);
    if(raw!==null)state=C.normalizeState(JSON.parse(raw));
    // Zugriff auf setItem prüfen, ohne vorhandene Inhalte zu überschreiben.
    if(raw===null)localStorage.setItem(C.KEY,JSON.stringify(state));
  }catch(e){storageOK=false;setSave("Lokaler Speicher nicht verfügbar / ungültig. Bitte Sicherung nutzen.",true);}
}
function setSave(message,warning=false){
  $("saveStatus").textContent=message;
  $("saveStatus").classList.toggle("warning",warning);
  $("saveStatus").title=message;
}
function persist(){
  try{localStorage.setItem(C.KEY,JSON.stringify(state));storageOK=true;setSave("Lokal gespeichert");}
  catch(e){storageOK=false;setSave("Nicht gespeichert – bitte Sicherung herunterladen",true);}
}
function selected(){return library.find(s=>s.id===state.selection.seriesId)||null;}
function selectedSeason(s){return s&&s.seasons.find(x=>x.id===state.selection.seasonId)||null;}
function refresh(){
  library=C.merge(catalog,state.additions);
  const s=selected()||library[0];
  if(s){
    state.selection.seriesId=s.id;
    if(!selectedSeason(s)){const next=C.progress(s,state.watched).next;state.selection.seasonId=next?next.season.id:s.seasons[0].id;}
  }
  render();
}
function update(){refresh();persist();}
function setSelected(s,season){
  const next=C.progress(s,state.watched).next;
  state.selection={seriesId:s.id,seasonId:season||next?.season.id||s.seasons[0].id};
  episodeFilter="all";update();
}
function textEl(tag,klass,text){
  const n=document.createElement(tag);if(klass)n.className=klass;if(text!==undefined)n.textContent=text;return n;
}
function renderLibrary(){
  const stats=C.totals(library,state.watched);
  $("metricSeries").textContent=library.length;
  $("metricEpisodes").textContent=stats.done+" / "+stats.total;
  $("metricDone").textContent=stats.completed;
  const query=$("search").value.trim().toLocaleLowerCase("de");
  const visible=library.filter(s=>{
    const p=C.progress(s,state.watched), hay=[s.title,s.genre,s.year].join(" ").toLocaleLowerCase("de");
    return hay.includes(query)&&(libraryFilter==="all"||p.status===libraryFilter);
  });
  $("libraryCount").textContent=visible.length+" / "+library.length;
  const list=$("seriesList");list.replaceChildren();
  for(const s of visible){
    const p=C.progress(s,state.watched), b=textEl("button","series-entry"+(s.id===state.selection.seriesId?" selected":""));
    b.type="button";b.setAttribute("aria-pressed",String(s.id===state.selection.seriesId));
    b.append(textEl("strong","",s.title));
    const meta=textEl("div","tile-meta");meta.append(textEl("span","",statusLabels[p.status]),textEl("span","",p.done+" / "+p.total));b.append(meta);
    const meter=textEl("div","mini-meter");meter.setAttribute("aria-hidden","true");const fill=textEl("span");fill.style.width=p.percent+"%";meter.append(fill);b.append(meter);
    b.addEventListener("click",()=>setSelected(s));list.append(b);
  }
  if(!visible.length)list.append(textEl("p","empty mini",query?"Keine passenden Serien.":"Keine Serien in dieser Ansicht."));
  document.querySelectorAll("[data-library-filter]").forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.libraryFilter===libraryFilter)));
}
function renderDetail(){
  const s=selected();$("noSeries").hidden=!!s;$("seriesDetail").hidden=!s;if(!s)return;
  const p=C.progress(s,state.watched),season=selectedSeason(s),sub=C.progress(s,state.watched,season.id);
  $("seriesTitle").textContent=s.title;
  $("seriesMeta").textContent=[s.genre,s.year,s.seasons.length+" "+(s.seasons.length===1?"Staffel":"Staffeln")].filter(Boolean).join(" · ");
  $("seriesStatus").textContent=statusLabels[p.status];$("seriesStatus").className="status "+p.status;
  $("seriesPercent").textContent=p.percent+" %";$("seriesCount").textContent=p.done+" von "+p.total+" gesehen";
  $("seriesProgress").max=p.total||1;$("seriesProgress").value=p.done;
  $("nextLabel").textContent=p.next?"Als Nächstes":"Fertig!";
  if(p.next){
    const base="Staffel "+p.next.season.number+" · Folge "+p.next.number;
    $("nextTitle").textContent=p.next.episode.title==="Folge "+p.next.number?base:base+" – "+p.next.episode.title;
  }else $("nextTitle").textContent="Alle Folgen gesehen.";
  $("nextWatched").disabled=!p.next;
  const select=$("seasonSelect");select.replaceChildren();
  for(const item of s.seasons){const opt=textEl("option","","Staffel "+item.number);opt.value=item.id;select.append(opt);}
  select.value=season.id;
  $("seasonCount").textContent=sub.done+" von "+sub.total+" Folgen gesehen";
  $("markSeason").disabled=sub.done===sub.total;$("resetSeason").disabled=sub.done===0;
  const list=$("episodeList");list.replaceChildren();
  let n=0;
  for(let i=0;i<season.episodes.length;i++){
    const e=season.episodes[i],key=C.episodeKey(s,season,e),checked=state.watched[key]===true;
    if(episodeFilter==="open"&&checked||episodeFilter==="done"&&!checked)continue;
    const li=textEl("li"),label=textEl("label","episode"+(checked?" done":"")+(p.next?.season.id===season.id&&p.next?.episode.id===e.id?" next-episode":""));
    const num=textEl("span","ep-num",String(i+1).padStart(2,"0"));
    const input=textEl("input");input.type="checkbox";input.checked=checked;input.setAttribute("aria-label","Staffel "+season.number+", Folge "+(i+1)+": "+e.title+" – gesehen");
    input.addEventListener("change",()=>{
      if(input.checked)state.watched[key]=true;else delete state.watched[key];
      update();
      // Bei 'Alle' kann per Tab direkt weiter navigiert werden.
      if(episodeFilter==="all"){
        const current=[...$("episodeList").querySelectorAll("input")][i];
        if(current)current.focus({preventScroll:true});
      }
    });
    label.append(num,textEl("span","ep-title",e.title),input);li.append(label);list.append(li);n++;
  }
  $("episodeEmpty").hidden=n>0;$("episodeEmpty").textContent=episodeFilter==="done"?"Noch keine Folge gesehen.":"Keine offenen Folgen.";
  $("sourceLink").hidden=!s.source;if(s.source)$("sourceLink").href=s.source;
  document.querySelectorAll("[data-episode-filter]").forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.episodeFilter===episodeFilter)));
}
function render(){renderLibrary();renderDetail();}
$("search").addEventListener("input",renderLibrary);
document.querySelectorAll("[data-library-filter]").forEach(b=>b.addEventListener("click",()=>{libraryFilter=b.dataset.libraryFilter;renderLibrary();}));
document.querySelectorAll("[data-episode-filter]").forEach(b=>b.addEventListener("click",()=>{episodeFilter=b.dataset.episodeFilter;renderDetail();}));
$("seasonSelect").addEventListener("change",()=>{state.selection.seasonId=$("seasonSelect").value;episodeFilter="all";update();});
$("nextWatched").addEventListener("click",()=>{
  const s=selected();if(!s)return;
  const n=C.progress(s,state.watched).next;if(!n)return;
  state.watched[C.episodeKey(s,n.season,n.episode)]=true;
  const next=C.progress(s,state.watched).next;
  state.selection.seasonId=next?.season.id||n.season.id;episodeFilter="all";update();
});
$("markSeason").addEventListener("click",()=>{
  const s=selected(),season=selectedSeason(s);if(!season)return;
  if(confirm("Alle Folgen von Staffel "+season.number+" als gesehen markieren?")){
    for(const ep of season.episodes)state.watched[C.episodeKey(s,season,ep)]=true;
    update();
  }
});
$("resetSeason").addEventListener("click",()=>{
  const s=selected(),season=selectedSeason(s);if(!season)return;
  if(confirm("Fortschritt von Staffel "+season.number+" wirklich zurücksetzen?")){
    for(const ep of season.episodes)delete state.watched[C.episodeKey(s,season,ep)];
    update();
  }
});
function editDialog(which){
  mode=which;
  const form=$("editForm");form.reset();$("formError").hidden=true;
  const add=mode==="series";
  $("seriesFields").hidden=!add;$("fieldTitle").required=add;
  $("dialogTitle").textContent=add?"Serie hinzufügen":"Staffel hinzufügen";
  $("fieldSeason").value=add?1:Math.max(...selected().seasons.map(x=>x.number))+1;
  $("fieldCount").value=12;
  $("editDialog").showModal();
  (add?$("fieldTitle"):$("fieldCount")).focus();
}
$("newSeries").addEventListener("click",()=>editDialog("series"));$("emptyAdd").addEventListener("click",()=>editDialog("series"));$("addSeason").addEventListener("click",()=>editDialog("season"));
document.querySelectorAll("[data-close]").forEach(b=>b.addEventListener("click",()=>$(b.dataset.close).close()));
$("editForm").addEventListener("submit",event=>{
  event.preventDefault();$("formError").hidden=true;
  try{
    const number=Number($("fieldSeason").value),count=Number($("fieldCount").value),raw=$("fieldTitles").value;
    const titles=raw.trim()?raw.trimEnd().split(/\r?\n/):[];
    const season=C.makeSeason(number,count,titles);
    if(mode==="series"){
      const title=$("fieldTitle").value.trim();
      if(!title)throw new Error("Bitte gib einen Serientitel ein.");
      if(library.some(s=>s.title.toLocaleLowerCase("de")===title.toLocaleLowerCase("de")))throw new Error("Diese Serie ist bereits vorhanden. Du kannst ihr eine weitere Staffel hinzufügen.");
      const s=C.normalizeSeries({id:C.uniqueId(title,library),title,year:$("fieldYear").value,genre:$("fieldGenre").value,seasons:[season]});
      state.additions.push(s);
      state.selection={seriesId:s.id,seasonId:season.id};
      $("search").value="";libraryFilter="all";
    }else{
      const s=selected();if(!s)throw new Error("Keine Serie ausgewählt.");
      C.addSeason(state,s,season);state.selection={seriesId:s.id,seasonId:season.id};
    }
    episodeFilter="all";$("editDialog").close();update();
  }catch(e){$("formError").textContent=e.message;$("formError").hidden=false;}
});
$("backupBtn").addEventListener("click",()=>{$("backupMessage").textContent="";$("backupDialog").showModal();});
$("exportBackup").addEventListener("click",()=>{
  const blob=new Blob([JSON.stringify(C.exportState(state),null,2)],{type:"application/json"}),url=URL.createObjectURL(blob),a=textEl("a");
  a.href=url;a.download="SerienTracker_Sicherung_"+new Date().toISOString().slice(0,10)+".json";document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),2000);
  $("backupMessage").textContent="Sicherungsdatei vorbereitet.";
});
$("importBackup").addEventListener("click",()=>$("backupFile").click());
$("backupFile").addEventListener("change",async()=>{
  const file=$("backupFile").files[0];if(!file)return;
  try{
    const restored=C.importState(JSON.parse(await file.text()));
    if(!confirm("Lokalen Fortschritt und eigene Serien durch diese Sicherung ersetzen?"))return;
    state=restored;libraryFilter="all";episodeFilter="all";$("search").value="";update();$("backupMessage").textContent=storageOK?"Sicherung erfolgreich wiederhergestellt.":"Sicherung geladen, aber der Browser kann nicht speichern.";
  }catch(e){$("backupMessage").textContent="Die Sicherungsdatei konnte nicht geladen werden: "+e.message;}
  finally{$("backupFile").value="";}
});
window.addEventListener("storage",event=>{
  if(event.key!==C.KEY||event.newValue===null)return;
  try{state=C.normalizeState(JSON.parse(event.newValue));refresh();setSave("Lokal gespeichert");}catch(e){setSave("Anderer Speicherstand ungültig – bitte Sicherung nutzen.",true);}
});
readState();refresh();
})();
