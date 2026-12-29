// Testet die Anwendungshandler in einem minimalen simulierten DOM.
// Kein Ersatz für einen visuellen Browsertest.
const assert=require("node:assert/strict"),fs=require("node:fs"),vm=require("node:vm"),path=require("node:path");
const root=path.join(__dirname,".."), html=fs.readFileSync(path.join(root,"index.html"),"utf8");
const {webcrypto}=require("node:crypto");
const {makeFakeIDB}=require("./fake-idb.cjs");
const fakeIDB=makeFakeIDB();
const store=new Map([["gigammc.serientracker.v1",JSON.stringify({schema:1,additions:[],watched:{"the-magnificent-kotobuki|s1|e1":true},selection:{seriesId:"the-magnificent-kotobuki",seasonId:"s1"}})]]);
const tick=ms=>new Promise(r=>setTimeout(r,ms));
async function waitFor(fn){for(let i=0;i<200;i++){if(fn())return;await tick(10);}throw Error("Zeitlimit");}
class E {
  constructor(tag="div"){this.tagName=tag.toUpperCase();this.value="";this.children=[];this.handlers={};this.dataset={};this.attrs={};this.style={};this.hidden=false;this.checked=false;this.disabled=false;this.textContent="";this.className="";this.files=[];this.classList={toggle:(name,on)=>{let a=this.className.split(/\s+/).filter(Boolean).filter(x=>x!==name);if(on)a.push(name);this.className=a.join(" ");}};}
  append(...els){this.children.push(...els);}
  replaceChildren(...els){this.children=[...els];}
  setAttribute(k,v){this.attrs[k]=String(v);}
  removeAttribute(k){delete this.attrs[k];}
  addEventListener(type,fn){(this.handlers[type]||=[]).push(fn);}
  async fire(type){for(const f of (this.handlers[type]||[]))await f({preventDefault(){}});}
  querySelectorAll(selector){let hits=[];for(const e of this.children){if(e.tagName.toLowerCase()===selector)hits.push(e);hits.push(...e.querySelectorAll(selector));}return hits;}
  click(){return this.fire("click");}
  focus(){}
  showModal(){this.open=true;}
  close(){this.open=false;}
  remove(){}
  reset(){}
}
function boot(){
  const nodes={};for(const m of html.matchAll(/<([a-z0-9]+)[^>]*\bid="([^"]+)"[^>]*>/gi))nodes[m[2]]=new E(m[1]);
  const groups={};for(const m of html.matchAll(/<button[^>]*\bdata-([a-z-]+)="([^"]+)"[^>]*>/gi)){let e=new E("button"),prop=m[1].replace(/-([a-z])/g,(_,x)=>x.toUpperCase());e.dataset[prop]=m[2];(groups["[data-"+m[1]+"]"]||=[]).push(e);}
  let ctx={console, setTimeout, URL, Blob, TextEncoder, TextDecoder, crypto:webcrypto,indexedDB:fakeIDB,confirm:()=>true,localStorage:{getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,v),removeItem:k=>store.delete(k)}, document:{getElementById:id=>nodes[id],createElement:t=>new E(t),querySelectorAll:s=>groups[s]||[],body:new E("body")},addEventListener(){}};
  ctx.window=ctx;vm.createContext(ctx);
  for(const name of ["catalog.js","tracker-core.js","local-db.js","app.js"])vm.runInContext(fs.readFileSync(path.join(root,name),"utf8"),ctx);
  return {nodes,groups,ctx};
}
async function login(n,name,password,register=false,migrate=false){
  await waitFor(()=>!n.authSubmit.disabled&&n.authSubmit.textContent!=="");
  n.authName.value=name;n.authPassword.value=password;n.authConfirm.value=register?password:"";n.legacyImport.checked=migrate;
  await n.authForm.fire("submit");
  assert.equal(n.authView.hidden,true,n.authError.textContent);
}
async function logout(n){await n.accountBtn.click();await n.logoutBtn.click();assert.equal(n.appView.hidden,true);}
(async()=>{
  let {nodes:n,groups:g}=boot();
  await waitFor(()=>n.authSubmit.textContent==="Lokales Konto erstellen");
  await login(n,"Gigammc","Test-Passwort-123",true,true);
  assert.equal(store.has("gigammc.serientracker.v1"),false);
  assert.equal(n.episodeList.children.length,12);
  assert.equal(n.seriesCount.textContent,"1 von 12 gesehen");
  await n.nextWatched.click();
  assert.equal(n.seriesCount.textContent,"2 von 12 gesehen");
  await g["[data-episode-filter]"].find(e=>e.dataset.episodeFilter==="open").click();
  assert.equal(n.episodeList.children.length,10);
  await logout(n);
  ({nodes:n,groups:g}=boot());await waitFor(()=>n.authSubmit.textContent==="Anmelden");
  await login(n,"Gigammc","Test-Passwort-123");
  assert.equal(n.seriesCount.textContent,"2 von 12 gesehen");
  // Lokale, private Serie
  await n.newSeries.click();
  n.fieldTitle.value="Private Serie";n.fieldYear.value="2026";n.fieldGenre.value="Anime";n.fieldCount.value="3";n.fieldTitles.value="Pilot\nWeiter\nFinale";
  await n.editForm.fire("submit");
  assert.equal(n.seriesTitle.textContent,"Private Serie");
  assert.equal(n.metricSeries.textContent,3);
  await n.markSeason.click();assert.equal(n.seriesPercent.textContent,"100 %");
  await n.addSeason.click();n.fieldTitles.value="";n.fieldCount.value="2";await n.editForm.fire("submit");
  assert.equal(n.seriesCount.textContent,"3 von 5 gesehen");
  // Gemeinsamen lokalen Katalog als Administrator erweitern
  await n.newSeries.click();n.fieldScope.value="shared";n.fieldTitle.value="Gemeinsame Serie";n.fieldTitles.value="";n.fieldCount.value="2";
  await n.editForm.fire("submit");
  assert.equal(n.seriesTitle.textContent,"Gemeinsame Serie");assert.equal(n.metricSeries.textContent,4);
  await n.nextWatched.click();
  await logout(n);
  await g["[data-auth-mode]"].find(e=>e.dataset.authMode==="register").click();
  await login(n,"ZweiterUser","Zweites-Passwort-123",true,false);
  assert.equal(n.metricSeries.textContent,3);
  assert.equal(n.metricEpisodes.textContent,"0 / 40");
  await n.newSeries.click();assert.equal(n.scopeField.hidden,true);n.editDialog.close();
  await n.nextWatched.click();assert.equal(n.seriesCount.textContent,"1 von 12 gesehen");
  await logout(n);
  await login(n,"Gigammc","Test-Passwort-123");
  assert.equal(n.metricSeries.textContent,4);
  assert.equal(n.metricEpisodes.textContent,"6 / 45");
  n.search.value="Kotobuki";await n.search.fire("input");
  assert.equal(n.seriesList.children.length,1);await n.seriesList.children[0].click();
  assert.equal(n.seriesCount.textContent,"2 von 12 gesehen");
  await n.resetSeason.click();assert.equal(n.seriesCount.textContent,"0 von 12 gesehen");
  const imported={app:"SerienTracker",format:1,state:{schema:1,additions:[],watched:{"the-magnificent-kotobuki|s1|e1":true},selection:{seriesId:"the-magnificent-kotobuki",seasonId:"s1"}}};
  n.backupFile.files=[{text:async()=>JSON.stringify(imported)}];
  await n.backupFile.fire("change");assert.equal(n.seriesCount.textContent,"1 von 12 gesehen");
  // Passwortwechsel und neuer Login.
  await n.accountBtn.click();n.currentPassword.value="Test-Passwort-123";n.newPassword.value="Neues-Passwort-123";n.newPasswordConfirm.value="Neues-Passwort-123";
  await n.passwordForm.fire("submit");assert.equal(n.accountMessage.textContent,"Passwort geändert.");
  await logout(n);
  await login(n,"Gigammc","Neues-Passwort-123");assert.equal(n.seriesCount.textContent,"1 von 12 gesehen");
  // Offiziell hinzugefügte Serie samt geordneter Film-/OVA-Liste.
  n.search.value="Girls und Panzer";await n.search.fire("input");
  assert.equal(n.seriesList.children.length,1);
  await n.seriesList.children[0].click();
  assert.equal(n.seriesTitle.textContent,"Girls und Panzer");
  assert.equal(n.episodeList.children.length,26);
  assert.match(n.nextTitle.textContent,/Folge 01/);
  assert.equal(n.nextWatched.textContent,"Eintrag abhaken");
  assert.equal(n.seriesNote.hidden,false);
  assert.match(n.seriesNote.textContent,/2027/);
  for(let i=0;i<8;i++)await n.nextWatched.click();
  assert.match(n.nextTitle.textContent,/Anzio Battle/);
  assert.equal(n.nextNote.hidden,false);
  assert.match(n.nextNote.textContent,/Abspann/);
  await n.nextWatched.click();
  assert.match(n.nextTitle.textContent,/Folge 08/);
  await logout(n);
  ({nodes:n,groups:g}=boot());await waitFor(()=>n.authSubmit.textContent==="Anmelden");
  await login(n,"Gigammc","Neues-Passwort-123");
  assert.equal(n.seriesTitle.textContent,"Girls und Panzer");
  assert.equal(n.seriesCount.textContent,"9 von 26 gesehen");
  assert.match(n.nextTitle.textContent,/Folge 08/);
  for(let i=9;i<21;i++)await n.nextWatched.click();
  assert.match(n.nextTitle.textContent,/Film \(2015\)/);
  await n.nextWatched.click();assert.match(n.nextTitle.textContent,/Finale – Teil 1/);
  for(let i=22;i<26;i++)await n.nextWatched.click();
  assert.equal(n.seriesPercent.textContent,"100 %");
  assert.equal(n.nextWatched.disabled,true);
  n.search.value="Kotobuki";await n.search.fire("input");await n.seriesList.children[0].click();
  assert.equal(n.seriesCount.textContent,"1 von 12 gesehen");
  assert.equal(n.seriesNote.hidden,true);
  console.log("PASS: Girls und Panzer – Auswahl, Reihenfolge, OVA-Hinweis, Film, Finale, erneute Anmeldung, Kotobuki-Fortschritt.");
  console.log("PASS: Registrierung, V1-Migration, Fortschritt, Neustart, private/gemeinsame Serie, Staffel, getrennte Konten, Import, Passwortwechsel (simulierter DOM/IndexedDB, echte Kryptografie).");
})().catch(err=>{console.error(err);process.exit(1);});
