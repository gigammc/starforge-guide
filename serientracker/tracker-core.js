/* Datenmodell, unabhängig von Browser und Oberfläche. */
(function(root,factory){
  const api=factory();
  if(typeof module==="object"&&module.exports)module.exports=api;
  else root.TrackerCore=api;
})(typeof globalThis!=="undefined"?globalThis:this,function(){
  "use strict";
  const VERSION=1;
  const KEY="gigammc.serientracker.v1";
  const isPlain=o=>o&&typeof o==="object"&&!Array.isArray(o);
  const clean=(v,max=200)=>typeof v==="string"?v.trim().slice(0,max):"";
  function id(v){if(typeof v!=="string"||!/^[-a-z0-9]{1,120}$/.test(v)||["__proto__","constructor","prototype"].includes(v))throw new Error("Ungültige ID");return v;}
  function normalizeSeason(s){
    if(!isPlain(s)||!Number.isInteger(s.number)||s.number<1||s.number>999||!Array.isArray(s.episodes)||!s.episodes.length||s.episodes.length>1000)throw new Error("Ungültige Staffel");
    const seen=new Set(),sid=id(s.id);
    const episodes=s.episodes.map((e,i)=>{
      if(!isPlain(e))throw new Error("Ungültige Folge");
      const eid=id(e.id);if(seen.has(eid))throw new Error("Doppelte Folgen-ID");seen.add(eid);
      const label=clean(e.label,80),note=clean(e.note,600);
      return {id:eid,title:clean(e.title,300)||"Folge "+(i+1),...(label?{label}:{}),...(note?{note}:{})};
    });
    const label=clean(s.label,80);
    return {id:sid,number:s.number,episodes,...(label?{label}:{})};
  }
  function normalizeSeries(s){
    if(!isPlain(s)||!clean(s.title)||!Array.isArray(s.seasons)||!s.seasons.length||s.seasons.length>999)throw new Error("Ungültige Serie");
    const seen=new Set(),numbers=new Set();
    const seasons=s.seasons.map(normalizeSeason);
    for(const season of seasons){if(seen.has(season.id)||numbers.has(season.number))throw new Error("Doppelte Staffel");seen.add(season.id);numbers.add(season.number);}
    const src=clean(s.source,1000),note=clean(s.note,1000);
    return {id:id(s.id),title:clean(s.title),year:clean(s.year,30),genre:clean(s.genre,80),source:/^https?:\/\//i.test(src)?src:"",seasons,...(note?{note}:{})};
  }
  function normalizeList(list){
    if(!Array.isArray(list)||list.length>5000)throw new Error("Ungültige Serienliste");
    const ids=new Set();
    return list.map(s=>{const n=normalizeSeries(s);if(ids.has(n.id))throw new Error("Doppelte Serien-ID");ids.add(n.id);return n;});
  }
  function emptyState(){return {schema:VERSION,additions:[],watched:{},selection:{seriesId:"",seasonId:""}};}
  function normalizeState(raw){
    if(!isPlain(raw)||raw.schema!==VERSION||!isPlain(raw.watched))throw new Error("Unbekanntes Speicherformat");
    const watched={};
    for(const [k,v] of Object.entries(raw.watched)){
      const parts=k.split("|");if(parts.length!==3||v!==true)throw new Error("Ungültiger Fortschritt");
      parts.forEach(id);watched[k]=true;
    }
    const sel=isPlain(raw.selection)?raw.selection:{};
    const safeId=v=>{try{return id(v);}catch{return "";}};
    return {schema:VERSION,additions:normalizeList(raw.additions),watched,selection:{seriesId:safeId(sel.seriesId),seasonId:safeId(sel.seasonId)}};
  }
  function makeSeason(number,count,titles=[]){
    if(!Number.isInteger(number)||number<1||number>999||!Number.isInteger(count)||count<1||count>1000)throw new Error("Bitte eine gültige Staffel- und Folgenanzahl eingeben.");
    if(titles.length>count)throw new Error("Es sind mehr Episodentitel als Folgen angegeben.");
    return {id:"s"+number,number,episodes:Array.from({length:count},(_,i)=>({id:"e"+(i+1),title:clean(titles[i],300)||"Folge "+(i+1)}))};
  }
  function slug(title){
    return clean(title).normalize("NFKD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-+|-+$/g,"").slice(0,100)||"serie";
  }
  function uniqueId(title,series){
    let base=slug(title),candidate=base,n=2;
    if(["constructor","prototype"].includes(candidate))candidate="serie-"+candidate;
    while(series.some(s=>s.id===candidate))candidate=base+"-"+n++;
    return candidate;
  }
  function episodeKey(s,season,e){return s.id+"|"+season.id+"|"+e.id;}
  function merge(catalog,additions){
    const base=normalizeList(catalog),local=normalizeList(additions);
    const byId=new Map(base.map(s=>[s.id,s]));
    for(const s of local){
      if(!byId.has(s.id)){byId.set(s.id,s);continue;}
      // Veröffentlichter Katalog hat Vorrang bei Titel/Metadaten. Lokale Zusatzstaffeln bleiben erhalten.
      const official=byId.get(s.id),ss=new Map(official.seasons.map(x=>[x.id,x]));
      for(const season of s.seasons){
        if(!ss.has(season.id)){
          if(![...ss.values()].some(x=>x.number===season.number))ss.set(season.id,season);
          continue;
        }
        const original=ss.get(season.id),existing=new Set(original.episodes.map(e=>e.id));
        ss.set(season.id,{...original,episodes:[...original.episodes,...season.episodes.filter(e=>!existing.has(e.id))]});
      }
      byId.set(s.id,{...official,seasons:[...ss.values()].sort((a,b)=>a.number-b.number)});
    }
    return [...byId.values()].map(s=>({...s,seasons:[...s.seasons].sort((a,b)=>a.number-b.number)}));
  }
  function progress(series,watched,onlySeason=null){
    let total=0,done=0,next=null;
    for(const season of series.seasons){
      if(onlySeason&&season.id!==onlySeason)continue;
      for(let i=0;i<season.episodes.length;i++){
        const episode=season.episodes[i];total++;
        if(watched[episodeKey(series,season,episode)]===true)done++;
        else if(!next)next={season,episode,number:i+1};
      }
    }
    return {total,done,next,percent:total?Math.round(done/total*100):0,status:total&&done===total?"done":done?"active":"open"};
  }
  function totals(series,watched){
    return series.reduce((a,s)=>{const p=progress(s,watched);a.total+=p.total;a.done+=p.done;a.completed+=p.status==="done"?1:0;a.active+=p.status==="active"?1:0;return a;},{total:0,done:0,completed:0,active:0});
  }
  function addSeason(state,series,season){
    const newSeason=normalizeSeason(season);
    if(series.seasons.some(current=>current.id===newSeason.id||current.number===newSeason.number))throw new Error("Diese Staffel ist bereits vorhanden.");
    const stored=state.additions.find(s=>s.id===series.id);
    if(stored)stored.seasons.push(newSeason);
    else state.additions.push(normalizeSeries({...series,seasons:[newSeason]}));
  }
  function exportState(state){return {app:"SerienTracker",format:VERSION,exportedAt:new Date().toISOString(),state:normalizeState(state)};}
  function importState(data){
    if(!isPlain(data)||data.app!=="SerienTracker"||data.format!==VERSION)throw new Error("Keine kompatible Sicherungsdatei");
    return normalizeState(data.state);
  }
  return {VERSION,KEY,emptyState,normalizeState,normalizeSeries,normalizeList,makeSeason,uniqueId,episodeKey,merge,progress,totals,addSeason,exportState,importState};
});
