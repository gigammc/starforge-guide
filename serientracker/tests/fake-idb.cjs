/* Minimaler, absichtlich eingeschränkter IndexedDB-Testadapter.
   Dient ausschließlich Node-Tests, nicht als Browser- oder Produktionsdatenbank. */
function makeFakeIDB(){
  const tables=new Map();
  const clone=v=>v===undefined?undefined:structuredClone(v);
  const db={
    objectStoreNames:{contains:n=>tables.has(n)},
    createObjectStore(n){tables.set(n,new Map());},close(){},
    transaction(n,mode){
      const rows=tables.get(n);
      let pending=0,ended=false,scheduled=false;
      const tx={error:null,abort(){
        if(ended)return;
        ended=true;queueMicrotask(()=>tx.onabort?.());
      }};
      const finish=()=>{
        if(ended||pending||scheduled)return;
        scheduled=true;
        queueMicrotask(()=>{scheduled=false;if(!ended&&!pending){ended=true;tx.oncomplete?.();}});
      };
      const request=fn=>{
        const req={};pending++;
        queueMicrotask(()=>{
          if(ended)return;
          try{req.result=fn();req.onsuccess?.();}
          catch(e){req.error=e;tx.error=e;req.onerror?.();tx.abort();}
          finally{pending--;finish();}
        });
        return req;
      };
      tx.objectStore=()=>({
        get:id=>request(()=>clone(rows.get(id))),
        getAll:()=>request(()=>[...rows.values()].map(clone)),
        count:()=>request(()=>rows.size),
        add:v=>request(()=>{if(rows.has(v.id)){const e=new Error("duplicate");e.name="ConstraintError";throw e;}rows.set(v.id,clone(v));return v.id;}),
        put:v=>request(()=>{rows.set(v.id,clone(v));return v.id;})
      });
      return tx;
    }
  };
  return {open(){
    const req={};
    queueMicrotask(()=>{req.result=db;if(tables.size===0)req.onupgradeneeded?.();req.onsuccess?.();});
    return req;
  },tables};
}
module.exports={makeFakeIDB};
