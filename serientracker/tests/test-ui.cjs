// Testet die Anwendungshandler in einem minimalen simulierten DOM.
// Kein Ersatz für einen visuellen Browsertest.
const assert=require("node:assert/strict"),fs=require("node:fs"),vm=require("node:vm"),path=require("node:path");
const root=path.join(__dirname,".."), html=fs.readFileSync(path.join(root,"index.html"),"utf8");
const store=new Map();
class E {
  constructor(tag="div"){this.tagName=tag.toUpperCase();this.value="";this.children=[];this.handlers={};this.dataset={};this.attrs={};this.style={};this.hidden=false;this.checked=false;this.disabled=false;this.textContent="";this.className="";this.files=[];this.classList={toggle:(name,on)=>{let a=this.className.split(/\s+/).filter(Boolean).filter(x=>x!==name);if(on)a.push(name);this.className=a.join(" ");}};}
  append(...els){this.children.push(...els);}
  replaceChildren(...els){this.children=[...els];}
  setAttribute(k,v){this.attrs[k]=String(v);}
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
  let ctx={console, setTimeout, URL, Blob, confirm:()=>true,localStorage:{getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,v)}, document:{getElementById:id=>nodes[id],createElement:t=>new E(t),querySelectorAll:s=>groups[s]||[],body:new E("body")},addEventListener(){}};
  ctx.window=ctx;vm.createContext(ctx);
  for(const name of ["catalog.js","tracker-core.js","app.js"])vm.runInContext(fs.readFileSync(path.join(root,name),"utf8"),ctx);
  return {nodes,groups,ctx};
}
(async()=>{
  let {nodes:n,groups:g}=boot();
  assert.equal(n.episodeList.children.length,12);
  assert.equal(n.seriesPercent.textContent,"0 %");
  let first=n.episodeList.children[0].querySelectorAll("input")[0];
  first.checked=true;await first.fire("change");
  assert.equal(n.seriesCount.textContent,"1 von 12 gesehen");
  assert.match(n.nextTitle.textContent,/Folge 2/);
  await n.nextWatched.click();
  assert.equal(n.seriesCount.textContent,"2 von 12 gesehen");
  await g["[data-episode-filter]"].find(e=>e.dataset.episodeFilter==="open").click();
  assert.equal(n.episodeList.children.length,10);
  ({nodes:n,groups:g}=boot());
  assert.equal(n.seriesCount.textContent,"2 von 12 gesehen");
  await n.newSeries.click();
  n.fieldTitle.value="Testserie";n.fieldYear.value="2026";n.fieldGenre.value="Anime";n.fieldCount.value="3";n.fieldTitles.value="Pilot\nWeiter\nFinale";
  await n.editForm.fire("submit");
  assert.equal(n.seriesTitle.textContent,"Testserie");
  assert.equal(n.metricSeries.textContent,2);
  assert.equal(n.episodeList.children.length,3);
  assert.equal(n.seriesCount.textContent,"0 von 3 gesehen");
  await n.markSeason.click();
  assert.equal(n.seriesPercent.textContent,"100 %");
  assert.equal(n.nextWatched.disabled,true);
  await n.addSeason.click();n.fieldTitles.value="";n.fieldCount.value="2";await n.editForm.fire("submit");
  assert.equal(n.seriesCount.textContent,"3 von 5 gesehen");
  assert.match(n.nextTitle.textContent,/Staffel 2/);
  assert.equal(n.episodeList.children.length,2);
  await n.nextWatched.click();
  assert.equal(n.seriesCount.textContent,"4 von 5 gesehen");
  await n.resetSeason.click();
  assert.equal(n.seriesCount.textContent,"3 von 5 gesehen");
  ({nodes:n,groups:g}=boot());
  assert.equal(n.seriesTitle.textContent,"Testserie");
  assert.equal(n.seriesCount.textContent,"3 von 5 gesehen");
  n.search.value="Kotobuki";await n.search.fire("input");
  assert.equal(n.seriesList.children.length,1);
  await n.seriesList.children[0].click();
  assert.equal(n.seriesTitle.textContent,"The Magnificent Kotobuki");
  assert.equal(n.seriesCount.textContent,"2 von 12 gesehen");
  // Importiert den aktuellen Stand nach simuliertem Fortschrittswechsel.
  const snapshot=JSON.parse(store.get("gigammc.serientracker.v1"));
  await n.markSeason.click();assert.equal(n.seriesPercent.textContent,"100 %");
  n.backupFile.files=[{text:async()=>JSON.stringify({app:"SerienTracker",format:1,state:snapshot})}];
  await n.backupFile.fire("change");
  assert.equal(n.seriesCount.textContent,"2 von 12 gesehen");
  console.log("PASS: Initialisierung, Häkchen, nächste Folge, Filter, Neustart, Serie/Staffel hinzufügen, abschließen/zurücksetzen, Suche, Sicherung importieren.");
})().catch(err=>{console.error(err);process.exit(1);});
