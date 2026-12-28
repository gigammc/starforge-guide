/* Ausschließlich lokale Konten: IndexedDB + Web Crypto. Kein Netzwerkzugriff. */
(function(root,factory){
  const api=factory();
  if(typeof module==="object"&&module.exports)module.exports=api;
  else root.LocalTrackerDB=api;
})(typeof globalThis!=="undefined"?globalThis:this,function(){
"use strict";
const DB_NAME="gigammc.serientracker.local";
const DB_VERSION=1;
const ITERATIONS=600000;
const enc=new TextEncoder(),dec=new TextDecoder();
function error(message){return new Error(message);}
function username(value){
  const display=String(value||"").trim();
  if(!/^[a-zA-Z0-9._-]{3,32}$/.test(display))throw error("Benutzername: 3–32 Zeichen (A–Z, 0–9, Punkt, Bindestrich, Unterstrich).");
  return {id:display.toLowerCase(),display};
}
function password(value){
  if(typeof value!=="string"||value.length<10||value.length>256)throw error("Das Passwort muss 10–256 Zeichen lang sein.");
  return value;
}
function createBrowserAdapter(factory){
  if(!factory)throw error("IndexedDB ist in diesem Browser nicht verfügbar.");
  let promise;
  function open(){
    if(!promise)promise=new Promise((resolve,reject)=>{
      const req=factory.open(DB_NAME,DB_VERSION);
      req.onupgradeneeded=()=>{
        const db=req.result;
        if(!db.objectStoreNames.contains("profiles"))db.createObjectStore("profiles",{keyPath:"id"});
        if(!db.objectStoreNames.contains("meta"))db.createObjectStore("meta",{keyPath:"id"});
      };
      req.onsuccess=()=>{const db=req.result;db.onversionchange=()=>{db.close();promise=null;};resolve(db);};
      req.onerror=()=>{promise=null;reject(req.error||error("Datenbank konnte nicht geöffnet werden."));};
      req.onblocked=()=>{promise=null;reject(error("Datenbank durch ein anderes Fenster blockiert."));};
    });
    return promise;
  }
  async function get(store,id){
    const db=await open();
    return new Promise((resolve,reject)=>{
      const tx=db.transaction(store,"readonly"),req=tx.objectStore(store).get(id);
      let value;
      req.onsuccess=()=>{value=req.result;};
      tx.oncomplete=()=>resolve(value);
      tx.onabort=()=>reject(tx.error||error("Lesen fehlgeschlagen."));
    });
  }
  async function list(){
    const db=await open();
    return new Promise((resolve,reject)=>{
      const tx=db.transaction("profiles","readonly"),req=tx.objectStore("profiles").getAll();
      let values=[];
      req.onsuccess=()=>{values=req.result;};
      tx.oncomplete=()=>resolve(values);
      tx.onabort=()=>reject(tx.error||error("Konten konnten nicht geladen werden."));
    });
  }
  async function register(record){
    const db=await open();
    return new Promise((resolve,reject)=>{
      const tx=db.transaction("profiles","readwrite"),store=tx.objectStore("profiles"),req=store.count();
      let created,why;
      req.onsuccess=()=>{
        created={...record,role:req.result===0?"admin":"member"};
        const add=store.add(created);
        add.onerror=()=>{why=add.error?.name==="ConstraintError"?error("Der Benutzername existiert bereits."):add.error;};
      };
      tx.oncomplete=()=>resolve(created);
      tx.onabort=()=>reject(why||tx.error||error("Konto konnte nicht angelegt werden."));
    });
  }
  async function comparePut(storeName,id,expected,next){
    const db=await open();
    return new Promise((resolve,reject)=>{
      const tx=db.transaction(storeName,"readwrite"),store=tx.objectStore(storeName),req=store.get(id);
      let why;
      req.onsuccess=()=>{
        const current=req.result, rev=current?.revision??0;
        if(rev!==expected||(!current&&storeName==="profiles")){
          why=error("Der Datenstand wurde in einem anderen Tab geändert. Bitte Sicherung erstellen und neu anmelden.");
          why.code="CONFLICT";tx.abort();return;
        }
        store.put(next);
      };
      tx.oncomplete=()=>resolve(next);
      tx.onabort=()=>reject(why||tx.error||error("Datensatz konnte nicht gespeichert werden."));
    });
  }
  return {open,get,list,register,comparePut};
}
function createVault(adapter,cryptoProvider,core){
  const crypto=cryptoProvider;
  if(!crypto||!crypto.subtle||typeof crypto.getRandomValues!=="function")throw error("Web Crypto ist nicht verfügbar. Öffne die Seite über HTTPS oder localhost.");
  const random=n=>crypto.getRandomValues(new Uint8Array(n));
  const aad=(id,revision)=>enc.encode("SerienTracker|local-v1|"+id+"|"+revision);
  async function derive(pw,salt){
    const raw=await crypto.subtle.importKey("raw",enc.encode(pw),"PBKDF2",false,["deriveKey"]);
    return crypto.subtle.deriveKey({name:"PBKDF2",salt,iterations:ITERATIONS,hash:"SHA-256"},raw,{name:"AES-GCM",length:256},false,["encrypt","decrypt"]);
  }
  async function seal(id,revision,key,state){
    const iv=random(12);
    const plain=enc.encode(JSON.stringify(core.normalizeState(state)));
    const cipher=await crypto.subtle.encrypt({name:"AES-GCM",iv,additionalData:aad(id,revision),tagLength:128},key,plain);
    return {iv,cipher:new Uint8Array(cipher)};
  }
  async function unseal(record,key){
    const bytes=await crypto.subtle.decrypt({name:"AES-GCM",iv:record.iv,additionalData:aad(record.id,record.revision),tagLength:128},key,record.cipher);
    return core.normalizeState(JSON.parse(dec.decode(bytes)));
  }
  async function profiles(){
    return (await adapter.list()).map(r=>({name:r.display,id:r.id,role:r.role})).sort((a,b)=>a.name.localeCompare(b.name,"de"));
  }
  async function register(name,pw,initial){
    const {id,display}=username(name);password(pw);
    if(await adapter.get("profiles",id))throw error("Der Benutzername existiert bereits.");
    const state=core.normalizeState(initial),salt=random(16),key=await derive(pw,salt),revision=1;
    const sealed=await seal(id,revision,key,state);
    const record=await adapter.register({id,display,format:1,salt,revision,...sealed,createdAt:Date.now(),updatedAt:Date.now()});
    return {session:{record,key},state};
  }
  async function unlock(name,pw){
    const {id}=username(name);
    if(typeof pw!=="string"||pw.length>256)throw error("Benutzername oder Passwort ist falsch.");
    const record=await adapter.get("profiles",id);
    if(!record||record.format!==1)throw error("Benutzername oder Passwort ist falsch.");
    try{
      const key=await derive(pw,record.salt);
      const state=await unseal(record,key);
      return {session:{record,key},state};
    }catch(e){throw error("Benutzername oder Passwort ist falsch, oder das lokale Konto ist beschädigt.");}
  }
  async function save(session,state){
    const previous=session.record,revision=previous.revision+1;
    const sealed=await seal(previous.id,revision,session.key,state);
    const next={...previous,...sealed,revision,updatedAt:Date.now()};
    await adapter.comparePut("profiles",previous.id,previous.revision,next);
    session.record=next;
  }
  async function changePassword(session,current,newPassword,state){
    password(newPassword);
    const previous=session.record;
    try{const old=await derive(current,previous.salt);await unseal(previous,old);}catch(e){throw error("Das bisherige Passwort ist falsch.");}
    const salt=random(16),key=await derive(newPassword,salt),revision=previous.revision+1;
    const sealed=await seal(previous.id,revision,key,state);
    const next={...previous,salt,...sealed,revision,updatedAt:Date.now()};
    await adapter.comparePut("profiles",previous.id,previous.revision,next);
    session.record=next;session.key=key;
  }
  async function getCatalog(){
    const rec=await adapter.get("meta","catalog");
    return rec?{revision:rec.revision,series:core.normalizeList(rec.series)}:{revision:0,series:[]};
  }
  async function saveCatalog(session,expected,series){
    if(session?.record?.role!=="admin")throw error("Nur der lokale Administrator kann den gemeinsamen Katalog bearbeiten.");
    const normalized=core.normalizeList(series);
    const next={id:"catalog",revision:expected+1,series:normalized};
    await adapter.comparePut("meta","catalog",expected,next);
    return {revision:next.revision,series:normalized};
  }
  return {open:()=>adapter.open(),profiles,register,unlock,save,changePassword,getCatalog,saveCatalog};
}
return {DB_NAME,DB_VERSION,ITERATIONS,username,password,createBrowserAdapter,createVault};
});
