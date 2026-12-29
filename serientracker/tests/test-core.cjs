const assert=require("node:assert/strict");
const fs=require("node:fs");
const vm=require("node:vm");
const path=require("node:path");
const C=require("../tracker-core.js");
const context={window:{}};
vm.runInNewContext(fs.readFileSync(path.join(__dirname,"../catalog.js"),"utf8"),context);
const fullCatalog=C.normalizeList(JSON.parse(JSON.stringify(context.window.SERIEN_KATALOG)));
assert.equal(fullCatalog.length,2);
const catalog=fullCatalog.filter(s=>s.id==="the-magnificent-kotobuki");
assert.equal(catalog.length,1);
assert.equal(catalog[0].seasons[0].episodes.length,12);
const s=catalog[0],season=s.seasons[0],state=C.emptyState();
const watched=state.watched;
assert.equal(C.progress(s,watched).percent,0);
watched[C.episodeKey(s,season,season.episodes[0])]=true;
watched[C.episodeKey(s,season,season.episodes[2])]=true;
assert.equal(C.progress(s,watched).done,2);
assert.equal(C.progress(s,watched).next.number,2);
assert.equal(C.progress(s,watched).percent,17);
assert.equal(C.progress(s,watched).status,"active");
let newCatalog=JSON.parse(JSON.stringify(catalog));
newCatalog[0].seasons[0].episodes[0].title="Korrigierter Titel";
newCatalog[0].seasons.push(C.makeSeason(2,2,["Neue Folge"]));
let combined=C.merge(newCatalog,state.additions);
assert.equal(C.progress(combined[0],watched).done,2);
assert.equal(C.progress(combined[0],watched).total,14);
assert.equal(combined[0].seasons[0].episodes[0].title,"Korrigierter Titel");
C.addSeason(state,s,C.makeSeason(3,3,["1","2","3"]));
combined=C.merge(newCatalog,state.additions);
assert.equal(combined[0].seasons.length,3);
assert.throws(()=>C.addSeason(state,combined[0],C.makeSeason(3,1)));
const custom=C.normalizeSeries({id:C.uniqueId("Girls und Panzer",combined),title:"Girls und Panzer",genre:"Anime",seasons:[C.makeSeason(1,12)]});
state.additions.push(custom);
watched[C.episodeKey(custom,custom.seasons[0],custom.seasons[0].episodes[0])]=true;
combined=C.merge(newCatalog,state.additions);
assert.equal(combined.length,2);
assert.equal(C.totals(combined,watched).done,3);
const restored=C.importState(JSON.parse(JSON.stringify(C.exportState(state))));
assert.deepEqual(restored,C.normalizeState(state));
assert.throws(()=>C.importState({app:"wrong"}));
assert.throws(()=>C.normalizeState({...state,watched:{"bad":true}}));
assert.throws(()=>C.makeSeason(1,1,["A","B"]));
for(const ep of season.episodes)watched[C.episodeKey(s,season,ep)]=true;
assert.equal(C.progress(s,watched).status,"done");
assert.equal(C.progress(combined[0],watched).next.season.id,"s2");
assert.equal(C.progress(combined[0],watched).next.number,1);
const sameCustom=JSON.parse(JSON.stringify(custom));sameCustom.seasons[0].episodes[0].title="Offizieller Name";
const withPublishedCustom=C.merge([...newCatalog,sameCustom],state.additions);
assert.equal(withPublishedCustom.length,2);assert.equal(C.progress(withPublishedCustom[1],watched).done,1);
assert.equal(withPublishedCustom[1].seasons[0].episodes[0].title,"Offizieller Name");
console.log("PASS: Katalog, 12 Folgen, Watchlist, nächste Folge, Staffeln, Status, Update-Merge, IDs, Backup, Eingabeprüfung.");

// Girls und Panzer: Reihenfolge, Metadaten, bestehende Fortschritte und Erweiterbarkeit.
const girls=fullCatalog.find(s=>s.id==="girls-und-panzer"),gs=girls.seasons[0];
assert.equal(gs.label,"Schau-Reihenfolge");
assert.equal(gs.episodes.length,26);
assert.equal(new Set(gs.episodes.map(e=>e.id)).size,26);
assert.deepEqual(gs.episodes.map(e=>e.id),[
  "e1","e2","e3","e4","e5","recap-55","e6","e7","anzio","e8","e9","e10","recap-105","e11","e12",
  "ova-1","ova-2","ova-3","ova-4","ova-5","ova-6","der-film","finale-1","finale-2","finale-3","finale-4"
]);
assert.match(gs.episodes.find(e=>e.id==="anzio").note,/Abspann.*Folge 12/);
assert.match(girls.note,/2027/);
const guPState=C.emptyState();
for(const e of gs.episodes){
  const next=C.progress(girls,guPState.watched).next;
  assert.equal(next.episode.id,e.id);
  guPState.watched[C.episodeKey(girls,gs,e)]=true;
}
assert.equal(C.progress(girls,guPState.watched).status,"done");
assert.equal(C.progress(girls,guPState.watched).percent,100);
assert.equal(C.progress(girls,guPState.watched).next,null);
// Mit einer vorher selbst angelegten TV-Staffel bleiben Folgen-IDs identisch.
const upgraded=C.merge(fullCatalog,[custom]);
assert.equal(upgraded.length,2);
assert.equal(C.progress(upgraded[1],watched).done,1);
assert.equal(upgraded[1].seasons[0].episodes.length,26);
const backupState={...C.emptyState(),additions:[girls]};
assert.deepEqual(C.importState(JSON.parse(JSON.stringify(C.exportState(backupState)))),backupState);
console.log("PASS: Girls und Panzer – 26 Einträge, richtige Schau-Reihenfolge, nächste Folge/Film, Metadaten und Altfortschritt.");
