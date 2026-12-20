import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { toast } from 'sonner';
import { emptyFarm, uid, type Farm } from '@/lib/farm-model';
import { loadFarm, persistFarm, requestPersistence } from '@/lib/farm-storage';
const Context=createContext<{ farm:Farm; ready:boolean; error:string; busy:boolean; save:(fn:(f:Farm)=>Farm,text:string)=>Promise<boolean> }|null>(null);
export function FarmProvider({children}:{children:ReactNode}) { const [farm,setFarm]=useState(emptyFarm);const [ready,setReady]=useState(false);const [error,setError]=useState('');const [busy,setBusy]=useState(false);const lock=useRef(false);const current=useRef(farm);
 useEffect(()=>{loadFarm().then(f=>{current.current=f;setFarm(f);setReady(true);}).catch(()=>setError('خواندن اطلاعات دستگاه ممکن نیست. برای جلوگیری از بازنویسی، ثبت داده متوقف شده است.'));void requestPersistence();},[]);
 async function save(fn:(f:Farm)=>Farm,text:string) {if(!ready || lock.current) return false;lock.current=true;setBusy(true);try {const f=current.current; const next=fn(structuredClone(f)); next.activity=[{id:uid(),text,date:new Date().toISOString()},...next.activity].slice(0,100);const saved=await persistFarm(next,f.revision);current.current=saved;setFarm(saved);toast.success(text);return true;}catch(e){toast.error(e instanceof Error?e.message:'ذخیره انجام نشد؛ اطلاعات قبلی محفوظ است.');return false;}finally{lock.current=false;setBusy(false);}}
 return <Context.Provider value={{farm,ready,error,busy,save}}>{children}</Context.Provider>;
}
export function useFarm(){const c=useContext(Context);if(!c)throw new Error('FarmProvider missing');return c;}