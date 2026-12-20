import { openDB } from 'idb';
import { validateFarm, emptyFarm, isUntouchedFarm, pushFarmHistory, type Farm } from './farm-model';

const database = () => openDB('zare-farm-v1',2,{upgrade(db){
 if(!db.objectStoreNames.contains('state'))db.createObjectStore('state');
 if(!db.objectStoreNames.contains('safety'))db.createObjectStore('safety');
 if(!db.objectStoreNames.contains('history'))db.createObjectStore('history');
 if(!db.objectStoreNames.contains('future'))db.createObjectStore('future');
}});

export async function loadFarm() {
 const db=await database();
 const value=await db.get('state','farm');
 if(value) {
  const existing=validateFarm(value);
  // Upgrade a previously opened but still-empty installation exactly once.
  // Never overwrite any farm that already contains user-entered records.
  const untouched=isUntouchedFarm(existing);
  if(!untouched || existing.imports.includes('legacy-zare-migration-2026-12-20')) return existing;
  const response=await fetch(`${import.meta.env.BASE_URL}farm-seed-v1.json`,{cache:'no-cache'});
  if(!response.ok) return existing;
  const seed=validateFarm(await response.json());
  const upgraded=validateFarm({...seed,revision:existing.revision,settings:existing.settings});
  await db.put('state',upgraded,'farm');
  return upgraded;
 }
 // First install only: load the reviewed legacy farm snapshot. Never replace an existing device database.
 const response=await fetch(`${import.meta.env.BASE_URL}farm-seed-v1.json`,{cache:'no-cache'});
 if(!response.ok) throw new Error('فایل اطلاعات اولیه مزرعه دریافت نشد؛ اتصال اینترنت را بررسی و صفحه را دوباره باز کنید.');
 const seed=validateFarm(await response.json());
 await db.put('state',seed,'farm');
 return seed;
}

export async function getHistoryStatus() {
 const db=await database();
 const [history,future]=await Promise.all([
  db.get('history','stack') as Promise<Farm[]|undefined>,
  db.get('future','stack') as Promise<Farm[]|undefined>,
 ]);
 return {canUndo:Boolean(history?.length),canRedo:Boolean(future?.length)};
}

export async function persistFarm(next: Farm, expectedRevision: number) {
 const valid=validateFarm(next);
 const db=await database();
 const tx=db.transaction(['state','safety','history','future'],'readwrite');
 const prior=await tx.objectStore('state').get('farm') as Farm|undefined;
 if((prior?.revision??0)!==expectedRevision){tx.abort();throw new Error('داده در پنجره دیگری تغییر کرده؛ صفحه را تازه‌سازی کنید.');}
 if(prior){
  await tx.objectStore('safety').put(prior,'previous');
  const history=await tx.objectStore('history').get('stack') as Farm[]|undefined;
  await tx.objectStore('history').put(pushFarmHistory(history??[],prior),'stack');
 }
 await tx.objectStore('future').put([],'stack');
 const saved={...valid,revision:expectedRevision+1};
 await tx.objectStore('state').put(saved,'farm');
 await tx.done;
 return saved;
}

export async function undoFarm(expectedRevision:number):Promise<{farm:Farm;canUndo:boolean;canRedo:boolean}|null>{
 const db=await database();
 const tx=db.transaction(['state','safety','history','future'],'readwrite');
 const state=tx.objectStore('state');
 const current=await state.get('farm') as Farm|undefined;
 if(!current||current.revision!==expectedRevision){tx.abort();throw new Error('داده در پنجره دیگری تغییر کرده؛ صفحه را تازه‌سازی کنید.');}
 const historyStore=tx.objectStore('history');
 const history=await historyStore.get('stack') as Farm[]|undefined??[];
 if(!history.length){await tx.done;return null;}
 const previous=history.pop()!;
 const futureStore=tx.objectStore('future');
 const future=await futureStore.get('stack') as Farm[]|undefined??[];
 const nextFuture=pushFarmHistory(future,current);
 const saved={...previous,revision:current.revision+1};
 await tx.objectStore('safety').put(current,'previous');
 await state.put(saved,'farm');
 await historyStore.put(history,'stack');
 await futureStore.put(nextFuture,'stack');
 await tx.done;
 return {farm:saved,canUndo:history.length>0,canRedo:nextFuture.length>0};
}

export async function redoFarm(expectedRevision:number):Promise<{farm:Farm;canUndo:boolean;canRedo:boolean}|null>{
 const db=await database();
 const tx=db.transaction(['state','safety','history','future'],'readwrite');
 const state=tx.objectStore('state');
 const current=await state.get('farm') as Farm|undefined;
 if(!current||current.revision!==expectedRevision){tx.abort();throw new Error('داده در پنجره دیگری تغییر کرده؛ صفحه را تازه‌سازی کنید.');}
 const futureStore=tx.objectStore('future');
 const future=await futureStore.get('stack') as Farm[]|undefined??[];
 if(!future.length){await tx.done;return null;}
 const next=future.pop()!;
 const historyStore=tx.objectStore('history');
 const history=await historyStore.get('stack') as Farm[]|undefined??[];
 const nextHistory=pushFarmHistory(history,current);
 const saved={...next,revision:current.revision+1};
 await tx.objectStore('safety').put(current,'previous');
 await state.put(saved,'farm');
 await historyStore.put(nextHistory,'stack');
 await futureStore.put(future,'stack');
 await tx.done;
 return {farm:saved,canUndo:nextHistory.length>0,canRedo:future.length>0};
}

export async function previousFarm() { const db=await database(); return db.get('safety','previous') as Promise<Farm|undefined>; }
export async function requestPersistence() { return navigator.storage?.persist ? navigator.storage.persist() : false; }
export async function deliverFile(blob: Blob, filename: string) { const file = new File([blob],filename,{type:blob.type}); if(matchMedia('(pointer: coarse)').matches && navigator.canShare?.({files:[file]})) { try { await navigator.share({files:[file],title:filename}); return; } catch(e) { if((e as DOMException).name==='AbortError') return; } } const url=URL.createObjectURL(blob); const a=document.createElement('a'); a.href=url;a.download=filename;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000); }
