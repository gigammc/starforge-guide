(function(){
"use strict";
const C=window.TrackerCore;
const $=id=>document.getElementById(id);
const catalog=C.normalizeList(window.SERIEN_KATALOG||[]);
const statusLabels={done:"Abgeschlossen",active:"In Arbeit",open:"Offen"};
let state=C.emptyState(), library=[], libraryFilter="all", episodeFilter="all", mode="series", storageOK=true;
let vault=null,session=null,shared={revision:0,series:[]},authMode="login",legacy=null,legacyRaw=null,authBusy=false,accountBusy=false;
let writeTail=Promise.resolve(),pending=0,editBusy=false;
function setSave(message,warning=false){
  $("saveStatus").textContent=warning?"Speicherhinweis":message;
  $("saveAlert").textContent=warning?message:"";$("saveAlert").hidden=!warning;
  $("saveStatus").classList.toggle("warning",warning);
  $("saveStatus").title=message;
}
function persist(){
  if(!session)return Promise.resolve();
  const current=session,snapshot=C.normalizeState(state);
  pending++;setSave("Speichert …");
  writeTail=writeTail.then(async()=>{
    try{await vault.save(current,snapshot);storageOK=true;}
    catch(e){storageOK=false;setSave("Nicht gespeichert: "+e.message,true);}
    finally{
      pending--;
      if(pending===0&&storageOK)setSave("Lokal gespeichert");
    }
  });
  return writeTail;
}
window.addEventListener("beforeunload",event=>{
  if(session&&(pending>0||!storageOK||accountBusy||editBusy)){event.preventDefault();event.returnValue="";}
});
function commonCatalog(){return C.merge(catalog,shared.series);}
function readLegacy(){
  legacy=null;legacyRaw=null;
  try{
    legacyRaw=localStorage.getItem(C.KEY);
    if(legacyRaw!==null)legacy=C.normalizeState(JSON.parse(legacyRaw));
  }catch(e){legacyRaw=null;}
}
function setAuthError(message){
  $("authError").textContent=message||"";$("authError").hidden=!message;
}
function setAuthMode(mode){
  authMode=mode;const registering=mode==="register";
  $("confirmField").hidden=!registering;$("authConfirm").required=registering;
  $("authPassword").autocomplete=registering?"new-password":"current-password";
  $("authPassword").minLength=registering?10:1;
  $("authPassword").value="";$("authConfirm").value="";
  $("legacyField").hidden=!registering||!legacy;
  $("authSubmit").textContent=registering?"Lokales Konto erstellen":"Anmelden";
  $("authSubmit").disabled=!vault||authBusy;
  document.querySelectorAll("[data-auth-mode]").forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.authMode===mode)));
  setAuthError("");
}
async function loadProfiles(){
  const profiles=await vault.profiles();
  const list=$("profilesList");list.replaceChildren();
  for(const p of profiles){const e=textEl("option");e.value=p.name;list.append(e);}
  $("accountHint").textContent=profiles.length?profiles.length+" lokale"+(profiles.length===1?"s Konto":" Konten")+" vorhanden.":"Das erste Konto erhält lokale Katalog-Administratorrechte.";
  return profiles;
}
async function enterAccount(result){
  const nextShared=await vault.getCatalog();
  state=result.state;session=result.session;shared=nextShared;
  writeTail=Promise.resolve();pending=0;storageOK=true;
  libraryFilter="all";episodeFilter="all";$("search").value="";
  $("authPassword").value="";$("authConfirm").value="";
  $("authView").hidden=true;$("appView").hidden=false;$("accountActions").hidden=false;
  $("accountBtn").textContent=session.record.display;$("accountBtn").title="Mein Profil: "+session.record.display;
  setSave("Lokal gespeichert");refresh();
}
async function init(){
  readLegacy();
  try{
    vault=window.LocalTrackerDB.createVault(window.LocalTrackerDB.createBrowserAdapter(window.indexedDB),window.crypto,C);
    await vault.open();
    const profiles=await loadProfiles();setAuthMode(profiles.length?"login":"register");
  }catch(e){vault=null;$("authSubmit").disabled=true;$("authSubmit").textContent="Nicht verfügbar";setAuthError(e.message);}
}
document.querySelectorAll("[data-auth-mode]").forEach(b=>b.addEventListener("click",()=>{if(!authBusy&&vault)setAuthMode(b.dataset.authMode);}));
$("authForm").addEventListener("submit",async event=>{
  event.preventDefault();if(!vault||authBusy)return;
  authBusy=true;$("authSubmit").disabled=true;setAuthError("");
  const name=$("authName").value,pw=$("authPassword").value,registering=authMode==="register";
  const migrate=registering&&!!legacy&&$("legacyImport").checked;
  try{
    let result;
    if(registering){
      if(pw!==$("authConfirm").value)throw new Error("Die Passwörter stimmen nicht überein.");
      result=await vault.register(name,pw,migrate?legacy:C.emptyState());
    }else result=await vault.unlock(name,pw);
    await enterAccount(result);
    if(migrate){
      try{
        if(localStorage.getItem(C.KEY)===legacyRaw){localStorage.removeItem(C.KEY);legacy=null;legacyRaw=null;}
        else setSave("Alte Kopie wurde zwischenzeitlich geändert und bleibt erhalten.",true);
      }catch(e){setSave("Alte Kopie konnte nicht gelöscht werden.",true);}
    }
  }catch(e){setAuthError(e.message);$("authPassword").value="";$("authConfirm").value="";}
  finally{authBusy=false;$("authSubmit").disabled=!vault;}
});
$("accountBtn").addEventListener("click",()=>{
  if(!session)return;
  $("profileDescription").textContent=session.record.display+" · "+(session.record.role==="admin"?"Lokaler Administrator":"Lokales Benutzerkonto");
  $("accountMessage").textContent="";$("passwordForm").reset();$("accountDialog").showModal();
});
$("passwordForm").addEventListener("submit",async event=>{
  event.preventDefault();if(!session||accountBusy)return;
  const old=$("currentPassword").value,pw=$("newPassword").value;
  if(pw!==$("newPasswordConfirm").value){$("accountMessage").textContent="Die neuen Passwörter stimmen nicht überein.";return;}
  accountBusy=true;$("changePassword").disabled=true;$("logoutBtn").disabled=true;
  try{
    await writeTail;
    if(!storageOK)throw new Error("Zuerst den Speicherfehler beheben und einen Stand sichern.");
    await vault.changePassword(session,old,pw,C.normalizeState(state));
    $("accountMessage").textContent="Passwort geändert.";$("passwordForm").reset();
  }catch(e){$("accountMessage").textContent=e.message;}
  finally{accountBusy=false;$("changePassword").disabled=false;$("logoutBtn").disabled=false;}
});
$("logoutBtn").addEventListener("click",async()=>{
  if(!session||accountBusy||editBusy)return;
  accountBusy=true;$("logoutBtn").disabled=true;
  try{
    await writeTail;
    if(!storageOK&&!confirm("Der letzte Stand konnte nicht gespeichert werden. Wirklich abmelden? Sichere ihn sonst zuerst über Sicherung."))return;
    const name=session.record.display;
    session=null;state=C.emptyState();library=[];shared={revision:0,series:[]};
    $("appView").hidden=true;$("accountActions").hidden=true;$("accountDialog").close();$("authView").hidden=false;
    $("seriesList").replaceChildren();$("episodeList").replaceChildren();$("seasonSelect").replaceChildren();$("editForm").reset();
    for(const id of ["seriesTitle","nextTitle","nextNote","seriesNote","seriesMeta","seriesCount","seriesPercent","seriesStatus","seasonCount","metricEpisodes","metricSeries","metricDone","libraryCount"])$(id).textContent="";
    $("seriesProgress").value=0;$("sourceLink").removeAttribute("href");
    $("passwordForm").reset();$("authName").value=name;readLegacy();await loadProfiles();setAuthMode("login");
  }catch(e){setAuthError(e.message);}
  finally{accountBusy=false;$("logoutBtn").disabled=false;}
});
function selected(){return library.find(s=>s.id===state.selection.seriesId)||null;}
function selectedSeason(s){return s&&s.seasons.find(x=>x.id===state.selection.seasonId)||null;}
function refresh(){
  library=C.merge(commonCatalog(),state.additions);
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
  $("seriesMeta").textContent=[s.genre,s.year,(s.seasons[0].label||s.seasons.length+" "+(s.seasons.length===1?"Staffel":"Staffeln"))].filter(Boolean).join(" · ");
  $("seriesNote").textContent=s.note||"";$("seriesNote").hidden=!s.note;
  $("seriesStatus").textContent=statusLabels[p.status];$("seriesStatus").className="status "+p.status;
  $("seriesPercent").textContent=p.percent+" %";$("seriesCount").textContent=p.done+" von "+p.total+" gesehen";
  $("seriesProgress").max=p.total||1;$("seriesProgress").value=p.done;
  $("nextLabel").textContent=p.next?"Als Nächstes":"Fertig!";
  if(p.next){
    const base=p.next.episode.label||("Staffel "+p.next.season.number+" · Folge "+p.next.number);
    $("nextTitle").textContent=p.next.episode.title==="Folge "+p.next.number?base:base+" – "+p.next.episode.title;
  }else $("nextTitle").textContent=season.label?"Alle Einträge gesehen.":"Alle Folgen gesehen.";
  $("nextNote").textContent=p.next?.episode.note||"";$("nextNote").hidden=!p.next?.episode.note;
  $("nextWatched").textContent=p.next?.season.label?"Eintrag abhaken":"Folge abhaken";
  $("nextWatched").disabled=!p.next;
  const select=$("seasonSelect");select.replaceChildren();
  for(const item of s.seasons){const opt=textEl("option","",item.label||"Staffel "+item.number);opt.value=item.id;select.append(opt);}
  select.value=season.id;
  $("seasonCount").textContent=sub.done+" von "+sub.total+(season.label?" Einträgen gesehen":" Folgen gesehen");
  $("markSeason").textContent=season.label?"Alle abhaken":"Staffel abhaken";
  $("markSeason").disabled=sub.done===sub.total;$("resetSeason").disabled=sub.done===0;
  const list=$("episodeList");list.replaceChildren();list.classList.toggle("ordered",!!season.label);
  let n=0;
  for(let i=0;i<season.episodes.length;i++){
    const e=season.episodes[i],key=C.episodeKey(s,season,e),checked=state.watched[key]===true;
    if(episodeFilter==="open"&&checked||episodeFilter==="done"&&!checked)continue;
    const li=textEl("li"),label=textEl("label","episode"+(checked?" done":"")+(p.next?.season.id===season.id&&p.next?.episode.id===e.id?" next-episode":""));
    const num=textEl("span",e.label?"ep-num ep-tag":"ep-num",e.label||String(i+1).padStart(2,"0"));
    const input=textEl("input");input.type="checkbox";input.checked=checked;input.setAttribute("aria-label",(e.label||"Staffel "+season.number+", Folge "+(i+1))+": "+e.title+" – gesehen");
    input.addEventListener("change",()=>{
      if(input.checked)state.watched[key]=true;else delete state.watched[key];
      update();
      // Bei 'Alle' kann per Tab direkt weiter navigiert werden.
      if(episodeFilter==="all"){
        const current=[...$("episodeList").querySelectorAll("input")][i];
        if(current)current.focus({preventScroll:true});
      }
    });
    const copy=textEl("span","ep-copy");copy.append(textEl("span","ep-title",e.title));
    if(e.note)copy.append(textEl("span","ep-note",e.note));
    label.append(num,copy,input);li.append(label);list.append(li);n++;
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
  if(confirm(season.label?"Alle Einträge dieser Liste als gesehen markieren?":"Alle Folgen von Staffel "+season.number+" als gesehen markieren?")){
    for(const ep of season.episodes)state.watched[C.episodeKey(s,season,ep)]=true;
    update();
  }
});
$("resetSeason").addEventListener("click",()=>{
  const s=selected(),season=selectedSeason(s);if(!season)return;
  if(confirm(season.label?"Fortschritt dieser Liste wirklich zurücksetzen?":"Fortschritt von Staffel "+season.number+" wirklich zurücksetzen?")){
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
  const canShare=session?.record.role==="admin"&&(add||commonCatalog().some(s=>s.id===selected()?.id));
  $("scopeField").hidden=!canShare;$("fieldScope").value="private";
  $("editDialog").showModal();
  (add?$("fieldTitle"):$("fieldCount")).focus();
}
$("editDialog").addEventListener("cancel",e=>{if(editBusy)e.preventDefault();});
$("accountDialog").addEventListener("cancel",e=>{if(accountBusy)e.preventDefault();});
$("newSeries").addEventListener("click",()=>editDialog("series"));$("emptyAdd").addEventListener("click",()=>editDialog("series"));$("addSeason").addEventListener("click",()=>editDialog("season"));
document.querySelectorAll("[data-close]").forEach(b=>b.addEventListener("click",()=>{if(!editBusy&&!accountBusy)$(b.dataset.close).close();}));
$("editForm").addEventListener("submit",async event=>{
  event.preventDefault();if(editBusy)return;editBusy=true;$("formError").hidden=true;
  try{
    if(!session)throw new Error("Bitte zuerst anmelden.");
    const number=Number($("fieldSeason").value),count=Number($("fieldCount").value),raw=$("fieldTitles").value;
    const titles=raw.trim()?raw.trimEnd().split(/\r?\n/):[];
    const season=C.makeSeason(number,count,titles);
    if(mode==="series"){
      const title=$("fieldTitle").value.trim();
      if(!title)throw new Error("Bitte gib einen Serientitel ein.");
      if(library.some(s=>s.title.toLocaleLowerCase("de")===title.toLocaleLowerCase("de")))throw new Error("Diese Serie ist bereits vorhanden. Du kannst ihr eine weitere Staffel hinzufügen.");
      const s=C.normalizeSeries({id:C.uniqueId(title,library),title,year:$("fieldYear").value,genre:$("fieldGenre").value,seasons:[season]});
      if(!$("scopeField").hidden&&$("fieldScope").value==="shared"){
        const current=session;
        const next=await vault.saveCatalog(current,shared.revision,[...shared.series,s]);
        if(session!==current)return;
        shared=next;
      }else state.additions.push(s);
      state.selection={seriesId:s.id,seasonId:season.id};
      $("search").value="";libraryFilter="all";
    }else{
      const s=selected();if(!s)throw new Error("Keine Serie ausgewählt.");
      if(!$("scopeField").hidden&&$("fieldScope").value==="shared"){
        const current=session,common=commonCatalog().find(x=>x.id===s.id);
        if(!common)throw new Error("Die Serie ist nur in deinem Profil vorhanden.");
        if(s.seasons.some(x=>x.number===season.number))throw new Error("Diese Staffel ist bereits vorhanden.");
        const draft={additions:C.normalizeList(shared.series)};
        C.addSeason(draft,common,season);
        const next=await vault.saveCatalog(current,shared.revision,draft.additions);
        if(session!==current)return;
        shared=next;
      }else C.addSeason(state,s,season);
      state.selection={seriesId:s.id,seasonId:season.id};
    }
    episodeFilter="all";$("editDialog").close();update();
  }catch(e){$("formError").textContent=e.message;$("formError").hidden=false;}
  finally{editBusy=false;}
});
$("backupBtn").addEventListener("click",()=>{$("backupMessage").textContent="";$("backupDialog").showModal();});
$("exportBackup").addEventListener("click",()=>{
  const backup=C.normalizeState({...state,additions:C.merge(shared.series,state.additions)});
  const blob=new Blob([JSON.stringify(C.exportState(backup),null,2)],{type:"application/json"}),url=URL.createObjectURL(blob),a=textEl("a");
  a.href=url;a.download="SerienTracker_Sicherung_"+new Date().toISOString().slice(0,10)+".json";document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),2000);
  $("backupMessage").textContent="Sicherungsdatei vorbereitet.";
});
$("importBackup").addEventListener("click",()=>$("backupFile").click());
$("backupFile").addEventListener("change",async()=>{
  const file=$("backupFile").files[0];if(!file)return;const current=session;
  try{
    const restored=C.importState(JSON.parse(await file.text()));
    if(!confirm("Lokalen Fortschritt und eigene Serien durch diese Sicherung ersetzen?"))return;
    if(!session||session!==current)throw new Error("Bitte zuerst anmelden und die Sicherung erneut auswählen.");
    state=restored;libraryFilter="all";episodeFilter="all";$("search").value="";update();await writeTail;$("backupMessage").textContent=storageOK?"Sicherung erfolgreich wiederhergestellt.":"Sicherung geladen, aber der Browser kann nicht speichern.";
  }catch(e){$("backupMessage").textContent="Die Sicherungsdatei konnte nicht geladen werden: "+e.message;}
  finally{$("backupFile").value="";}
});
init();
})();
