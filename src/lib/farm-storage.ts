import { openDB } from 'idb';
import { validateFarm, emptyFarm, type Farm } from './farm-model';
const database = () => openDB('zare-farm-v1',1,{upgrade(db){db.createObjectStore('state'); db.createObjectStore('safety');}});
export async function loadFarm() {
 const db=await database();
 const value=await db.get('state','farm');
 if(value) {
  const existing=validateFarm(value);
  // Upgrade a previously opened but still-empty installation exactly once.
  // Never overwrite any farm that already contains user-entered records.
  const untouched=!existing.cattle.length&&!existing.pens.length&&!existing.milk.length&&!existing.events.length&&!existing.ingredients.length&&!existing.rations.length;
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
export async function persistFarm(next: Farm, expectedRevision: number) { const valid=validateFarm(next); const db=await database(); const tx=db.transaction(['state','safety'],'readwrite'); const prior=await tx.objectStore('state').get('farm') as Farm|undefined; if((prior?.revision??0)!==expectedRevision){tx.abort();throw new Error('داده در پنجره دیگری تغییر کرده؛ صفحه را تازه‌سازی کنید.');} if(prior) await tx.objectStore('safety').put(prior,'previous'); const saved={...valid,revision:expectedRevision+1}; await tx.objectStore('state').put(saved,'farm'); await tx.done; return saved; }
export async function previousFarm() { const db=await database(); return db.get('safety','previous') as Promise<Farm|undefined>; }
export async function requestPersistence() { return navigator.storage?.persist ? navigator.storage.persist() : false; }
export async function deliverFile(blob: Blob, filename: string) { const file = new File([blob],filename,{type:blob.type}); if(matchMedia('(pointer: coarse)').matches && navigator.canShare?.({files:[file]})) { try { await navigator.share({files:[file],title:filename}); return; } catch(e) { if((e as DOMException).name==='AbortError') return; } } const url=URL.createObjectURL(blob); const a=document.createElement('a'); a.href=url;a.download=filename;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000); }