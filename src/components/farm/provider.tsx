import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { toast } from 'sonner';
import { emptyFarm, uid, type Farm } from '@/lib/farm-model';
import { loadFarm, persistFarm, requestPersistence, getHistoryStatus, undoFarm, redoFarm } from '@/lib/farm-storage';

type HistoryState={canUndo:boolean;canRedo:boolean};
type FarmContextValue={farm:Farm;ready:boolean;error:string;busy:boolean;canUndo:boolean;canRedo:boolean;save:(fn:(f:Farm)=>Farm,text:string)=>Promise<boolean>;undo:()=>Promise<boolean>;redo:()=>Promise<boolean>};
const Context=createContext<FarmContextValue|null>(null);

export function FarmProvider({children}:{children:ReactNode}) {
 const [farm,setFarm]=useState(emptyFarm);
 const [ready,setReady]=useState(false);
 const [error,setError]=useState('');
 const [busy,setBusy]=useState(false);
 const [history,setHistory]=useState<HistoryState>({canUndo:false,canRedo:false});
 const lock=useRef(false);
 const current=useRef(farm);

 useEffect(()=>{
  loadFarm().then(async f=>{
   current.current=f;
   setFarm(f);
   setHistory(await getHistoryStatus());
   setReady(true);
  }).catch(()=>setError('خواندن اطلاعات دستگاه ممکن نیست. برای جلوگیری از بازنویسی، ثبت داده متوقف شده است.'));
  void requestPersistence();
 },[]);

 async function save(fn:(f:Farm)=>Farm,text:string) {
  if(!ready||lock.current)return false;
  lock.current=true;
  setBusy(true);
  try {
   const f=current.current;
   const next=fn(structuredClone(f));
   next.activity=[{id:uid(),text,date:new Date().toISOString()},...next.activity].slice(0,100);
   const saved=await persistFarm(next,f.revision);
   current.current=saved;
   setFarm(saved);
   setHistory(await getHistoryStatus());
   toast.success(text);
   return true;
  } catch(e) {
   toast.error(e instanceof Error?e.message:'ذخیره انجام نشد؛ اطلاعات قبلی محفوظ است.');
   return false;
  } finally {lock.current=false;setBusy(false);}
 }

 async function moveHistory(direction:'undo'|'redo') {
  if(!ready||lock.current||(direction==='undo'?!history.canUndo:!history.canRedo))return false;
  lock.current=true;
  setBusy(true);
  try {
   const result=direction==='undo'?await undoFarm(current.current.revision):await redoFarm(current.current.revision);
   if(!result)return false;
   current.current=result.farm;
   setFarm(result.farm);
   setHistory({canUndo:result.canUndo,canRedo:result.canRedo});
   toast.success(direction==='undo'?'آخرین تغییر برگردانده شد':'تغییر دوباره اعمال شد');
   return true;
  } catch(e) {
   toast.error(e instanceof Error?e.message:'بازگردانی انجام نشد.');
   return false;
  } finally {lock.current=false;setBusy(false);}
 }

 return <Context.Provider value={{farm,ready,error,busy,canUndo:history.canUndo,canRedo:history.canRedo,save,undo:()=>moveHistory('undo'),redo:()=>moveHistory('redo')}}>{children}</Context.Provider>;
}

export function useFarm(){const c=useContext(Context);if(!c)throw new Error('FarmProvider missing');return c;}
