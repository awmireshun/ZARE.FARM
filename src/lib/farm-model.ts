import { z } from 'zod';
const id = z.string().min(1);
const base = { id, source: z.unknown().optional() };
export const cattleSchema = z.object({ ...base, tag: z.string().min(1), name: z.string().default(''), breed: z.string().default('هلشتاین'), sex: z.string().default('ماده'), birthDate: z.string().default(''), lastCalvingDate: z.string().default(''), priorCalvings: z.number().int().nonnegative().default(0), exitDate: z.string().default(''), exitReason: z.string().default(''), exitDestination: z.string().default(''), exitPrice: z.number().nonnegative().default(0), exitDocumentName: z.string().default(''), exitDocumentType: z.string().default(''), exitDocumentData: z.string().default(''), group: z.string().default('تلیسه'), penId: z.string().default(''), pregnancy: z.string().default('نامشخص'), notes: z.string().default(''), archived: z.boolean().default(false) });
export const penSchema = z.object({ ...base, name: z.string().min(1), capacity: z.number().nonnegative().default(0), notes: z.string().default('') });
export const milkSchema = z.object({ ...base, date: z.string().min(1), cowId: z.string().default(''), session: z.string().default('کل روز'), liters: z.number().positive(), notes: z.string().default('') });
export const eventSchema = z.object({ ...base, cowId: z.string().default(''), kind: z.string().min(1), date: z.string().min(1), dueDate: z.string().default(''), detail: z.string().default(''), medicine: z.string().default(''), cost: z.number().nonnegative().default(0), done: z.boolean().default(false), penId: z.string().default(''), attemptNo: z.number().int().nonnegative().default(0), result: z.string().default(''), calfCount: z.number().int().nonnegative().default(0), calfStatus: z.string().default(''), amount: z.number().nonnegative().default(0) });
export const ingredientSchema = z.object({ ...base, name: z.string().min(1), stock: z.number().nonnegative(), price: z.number().nonnegative(), stockKnown: z.boolean().optional(), category: z.string().default('علوفه') });
export const rationSchema = z.object({ ...base, name: z.string().min(1), penId: z.string().default(''), date: z.string().min(1), items: z.array(z.object({ ingredientId: id, kg: z.number().positive() })).min(1), stockDeducted: z.boolean().default(false) });
export const stockMovementSchema = z.object({ ...base, ingredientId: id, date: z.string().min(1), kind: z.enum(['ورود','مصرف','اصلاح']), quantity: z.number().nonnegative(), unitPrice: z.number().nonnegative().default(0), supplier: z.string().default(''), paymentTerm: z.enum(['نقدی','۱ ماهه','۲ ماهه','۳ ماهه','۶ ماهه']).default('نقدی'), paymentStatus: z.enum(['تسویه‌شده','بدهی باز']).default('تسویه‌شده'), settledDate: z.string().default(''), notes: z.string().default('') });
export const supplierQuoteSchema = z.object({ ...base, ingredientId: id, supplier: z.string().min(1), date: z.string().min(1), unitPrice: z.number().nonnegative(), freightPerKg: z.number().nonnegative().default(0), paymentTerm: z.enum(['نقدی','۱ ماهه','۲ ماهه','۳ ماهه','۶ ماهه']).default('نقدی'), validUntil: z.string().default(''), region: z.string().default(''), notes: z.string().default('') });
export const saleSchema = z.object({ ...base, date: z.string().min(1), liters: z.number().positive(), pricePerLiter: z.number().nonnegative(), buyer: z.string().default(''), notes: z.string().default('') });
export const milkPaymentSchema = z.object({ ...base, date: z.string().min(1), period: z.string().regex(/^\\d{4}-\\d{2}$/), amount: z.number().positive(), reference: z.string().default(''), notes: z.string().default('') });
export const expenseSchema = z.object({ ...base, date: z.string().min(1), category: z.string().min(1), amount: z.number().nonnegative(), notes: z.string().default('') });
export const staffSchema = z.object({ ...base, name: z.string().min(1), role: z.string().default('کارمند'), phone: z.string().default(''), active: z.boolean().default(true), notes: z.string().default('') });
export const farmSchema = z.object({ version: z.literal(1), revision: z.number().int().nonnegative().default(0), cattle: z.array(cattleSchema), pens: z.array(penSchema), milk: z.array(milkSchema), events: z.array(eventSchema), ingredients: z.array(ingredientSchema), rations: z.array(rationSchema), stockMovements: z.array(stockMovementSchema).default([]), supplierQuotes: z.array(supplierQuoteSchema).default([]), sales: z.array(saleSchema).default([]), milkPayments: z.array(milkPaymentSchema).default([]), expenses: z.array(expenseSchema).default([]), staff: z.array(staffSchema).default([]), imports: z.array(z.string()).default([]), sources: z.array(z.unknown()).default([]), activity: z.array(z.object({ id, text: z.string(), date: z.string() })).default([]), settings: z.object({ farmName: z.string().default('دامداری زارع'), milkPrice: z.number().nonnegative().default(0) }).default({ farmName: 'دامداری زارع', milkPrice: 0 }) });
export type Farm = z.infer<typeof farmSchema>;
export type Cow = z.infer<typeof cattleSchema>;
export type Pen = z.infer<typeof penSchema>;
export type Milk = z.infer<typeof milkSchema>;
export type Event = z.infer<typeof eventSchema>;
export type Ingredient = z.infer<typeof ingredientSchema>;
export type Ration = z.infer<typeof rationSchema>;
export type StockMovement = z.infer<typeof stockMovementSchema>;
export type SupplierQuote = z.infer<typeof supplierQuoteSchema>;
export type Sale = z.infer<typeof saleSchema>;
export type MilkPayment = z.infer<typeof milkPaymentSchema>;
export type Expense = z.infer<typeof expenseSchema>;
export type Staff = z.infer<typeof staffSchema>;
export const groups = ['پرتولید', 'کم‌تولید', 'شکم اول', 'خشک', 'تلیسه', 'گوساله', 'گوساله نر', 'پرواری', 'نامشخص'];
export const reproductiveKinds = ['تلقیح', 'تست آبستنی', 'خشک‌کردن', 'زایش'];
export const healthKinds = ['درمان', 'معاینه', 'واکسیناسیون', 'پروتکل درمانی', 'PGF / پروستاگلاندین', 'پیگیری دامپزشکی'];
export const emptyFarm = (): Farm => farmSchema.parse({ version: 1, cattle: [], pens: [], milk: [], events: [], ingredients: [], rations: [] });
export const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`; };
export const uid = () => crypto.randomUUID();
export const num = (n: number) => new Intl.NumberFormat('fa-IR', { maximumFractionDigits: 1 }).format(n);
export const dateLabel = (date: string) => { if (!date) return '—'; const d = new Date(date.length===10 ? date+'T12:00:00' : date); return Number.isNaN(d.getTime()) ? date : new Intl.DateTimeFormat('fa-IR', { month: 'short', day: 'numeric', year: 'numeric' }).format(d); };
export const normalizeTag = (s: string) => s.trim().replace(/[۰-۹]/g, d => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d))).replace(/[٠-٩]/g, d => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d))).toLowerCase();
export function validateFarm(input: unknown): Farm {
 const f = farmSchema.parse(input);
 const ingredients=f.ingredients.map(i=>{if(typeof i.stockKnown==='boolean')return i;const source=typeof i.source==='object'&&i.source!==null?i.source as Record<string,unknown>:{};return {...i,stockKnown:i.stock>0||typeof source['stock']==='number'};});
 let pens=f.pens;
 let cattle=f.cattle;
 const unassigned=cattle.some(c=>!c.penId);
 let unknownPen=pens.find(p=>p.name==='نامشخص');
 if(unassigned&&!unknownPen){unknownPen=penSchema.parse({id:uid(),name:'نامشخص'});pens=[...pens,unknownPen];}
 if(unknownPen)cattle=cattle.map(c=>c.penId?c:{...c,penId:unknownPen!.id});
 for (const list of [cattle, pens, f.milk, f.events, ingredients, f.rations, f.stockMovements, f.supplierQuotes, f.sales, f.milkPayments, f.expenses, f.staff]) { const seen = new Set<string>(); for (const row of list) { if(seen.has(row.id)) throw new Error('شناسه تکراری در داده‌ها'); seen.add(row.id); } }
 const tags = new Set<string>(); for (const c of cattle) { const t = normalizeTag(c.tag); if (!t || tags.has(t)) throw new Error('شماره پلاک تکراری یا خالی است'); tags.add(t); if(c.penId && !pens.some(p=>p.id===c.penId)) throw new Error('بهاربند دام پیدا نشد'); }
 for (const m of f.milk) if(m.cowId && !cattle.some(c=>c.id===m.cowId)) throw new Error('دام رکورد شیر پیدا نشد');
 for (const e of f.events) { if(e.cowId && !cattle.some(c=>c.id===e.cowId)) throw new Error('دام رویداد پیدا نشد'); if(e.penId && !pens.some(p=>p.id===e.penId)) throw new Error('بهاربند رویداد پیدا نشد'); }
 for (const r of f.rations) { if(r.penId && !pens.some(p=>p.id===r.penId)) throw new Error('بهاربند جیره پیدا نشد'); for(const i of r.items) if(!ingredients.some(x=>x.id===i.ingredientId)) throw new Error('ماده خوراک جیره پیدا نشد'); }
 for (const m of f.stockMovements) if(!ingredients.some(i=>i.id===m.ingredientId)) throw new Error('ماده خوراک گردش انبار پیدا نشد');
 for (const q of f.supplierQuotes) if(!ingredients.some(i=>i.id===q.ingredientId)) throw new Error('ماده خوراک پیشنهاد قیمت پیدا نشد');
 const slots = new Set<string>(); for(const m of f.milk) { const key = `${m.date}|${m.cowId}|${m.session}`; if(slots.has(key)) throw new Error('رکورد شیر برای این روز و نوبت تکراری است'); slots.add(key); }
 return {...f,cattle,pens,ingredients};
}
// Farm-wide daily totals are a fallback, never added on top of detailed milkings.
export function transferCattle(f:Farm,cowIds:string[],destinationPenId:string,date:string,reason:string):Farm {
 const selected=[...new Set(cowIds)];
 if(!selected.length) throw new Error('هیچ دامی برای انتقال انتخاب نشده است');
 const targetPenId=destinationPenId||f.pens.find(p=>p.name==='نامشخص')?.id||f.pens[0]?.id||'';
 if(!targetPenId||!f.pens.some(p=>p.id===targetPenId)) throw new Error('ابتدا یک بهاربند مقصد بسازید');
 const cows=selected.map(id=>f.cattle.find(c=>c.id===id));
 if(cows.some(c=>!c||c.archived)) throw new Error('یکی از دام‌های انتخابی فعال نیست یا پیدا نشد');
 const changed=cows.filter((c):c is Cow=>Boolean(c)&&c!.penId!==targetPenId);
 if(!changed.length) throw new Error('همه دام‌های انتخابی از قبل در همین بهاربند هستند');
 const events=changed.map(c=>eventSchema.parse({id:uid(),cowId:c.id,kind:'انتقال بهاربند',date,dueDate:'',detail:`${f.pens.find(p=>p.id===c.penId)?.name||'نامشخص'} ← ${f.pens.find(p=>p.id===targetPenId)?.name||'نامشخص'} | ${reason}`,penId:targetPenId,medicine:'',cost:0,done:true,attemptNo:0,result:'',calfCount:0,calfStatus:'نامشخص',amount:0}));
 return validateFarm({...f,cattle:f.cattle.map(c=>changed.some(x=>x.id===c.id)?{...c,penId:targetPenId}:c),events:[...f.events,...events]});
}

export function dailyMilk(f: Farm, date: string) { const rows=f.milk.filter(m=>m.date===date);const cowRows=rows.filter(m=>m.cowId);if(cowRows.length){const byCow=new Map<string,Milk[]>();for(const row of cowRows)byCow.set(row.cowId,[...(byCow.get(row.cowId)??[]),row]);return [...byCow.values()].reduce((total,day)=>{const detailed=day.filter(m=>m.session!=='کل روز');return total+(detailed.length?detailed:day).reduce((sum,m)=>sum+m.liters,0);},0);}const detailed=rows.filter(m=>m.session!=='کل روز');return (detailed.length?detailed:rows).reduce((sum,m)=>sum+m.liters,0); }
export function milkTrend(f: Farm) { return [...new Set(f.milk.map(m=>m.date))].sort().map(date=>({date,liters:dailyMilk(f,date)})); }
export function cowMilkTrend(f: Farm, cowId: string) { const rows=f.milk.filter(m=>m.cowId===cowId); return [...new Set(rows.map(m=>m.date))].sort().map(date=>{const day=rows.filter(m=>m.date===date);const detailed=day.filter(m=>m.session!=='کل روز');return {date,liters:(detailed.length?detailed:day).reduce((sum,m)=>sum+m.liters,0)};}); }
export function rationCost(f: Farm, r: Ration) { const heads=f.cattle.filter(c=>!c.archived && c.penId===r.penId).length; const kg=r.items.reduce((s,i)=>s+i.kg,0); const cost=r.items.reduce((s,i)=>s+i.kg*(f.ingredients.find(x=>x.id===i.ingredientId)?.price??0),0); return { kg, cost, heads, perHead:heads ? cost/heads : 0, kgPerHead:heads ? kg/heads : 0 }; }
export function produceConcentrateBatch(f: Farm, r: Ration, batchKg: number, date: string, notes = ''): Farm {
 if(r.penId||!r.name.includes('کنسانتره')) throw new Error('فقط فرمول کنسانتره بدون بهاربند قابل تولید است.');
 if(!Number.isFinite(batchKg)||batchKg<=0) throw new Error('مقدار بچ باید بیشتر از صفر باشد.');
 const formulaKg=r.items.reduce((sum,item)=>sum+item.kg,0);
 if(!formulaKg) throw new Error('فرمول مقدار معتبری ندارد.');
 const outputId=`concentrate-${r.id}`;
 if(r.items.some(item=>item.ingredientId===outputId)) throw new Error('فرمول نمی‌تواند از محصول خودش استفاده کند.');
 const factor=batchKg/formulaKg;
 const usage=new Map<string,number>();
 for(const item of r.items) usage.set(item.ingredientId,(usage.get(item.ingredientId)??0)+item.kg*factor);
 let totalCost=0;
 for(const [ingredientId,quantity] of usage){const ingredient=f.ingredients.find(x=>x.id===ingredientId);if(!ingredient)throw new Error('ماده اولیه فرمول پیدا نشد.');if(ingredient.stockKnown===false||(ingredient.stockKnown===undefined&&ingredient.stock===0))throw new Error(`موجودی ${ingredient.name} ثبت نشده است؛ ابتدا موجودی واقعی را وارد کنید.`);if(ingredient.stock+1e-8<quantity)throw new Error(`موجودی ${ingredient.name} کافی نیست؛ برای این بچ ${num(quantity)} کیلوگرم لازم است و ${num(ingredient.stock)} کیلوگرم موجود است.`);totalCost+=quantity*ingredient.price;}
 const unitPrice=totalCost/batchKg;
 const existing=f.ingredients.find(x=>x.id===outputId);
 const output=existing?{...existing,stock:existing.stock+batchKg,stockKnown:true,price:(existing.stock*existing.price+batchKg*unitPrice)/(existing.stock+batchKg)}:ingredientSchema.parse({id:outputId,name:r.name,category:'کنسانتره',stock:batchKg,stockKnown:true,price:unitPrice,source:{derivedFromRation:r.id}});
 const ingredients=f.ingredients.filter(x=>x.id!==outputId).map(x=>{const quantity=usage.get(x.id)??0;return quantity?{...x,stock:x.stock-quantity}:x;});
 ingredients.push(output);
 const movements=[...usage].map(([ingredientId,quantity])=>stockMovementSchema.parse({id:uid(),ingredientId,date,kind:'مصرف',quantity,unitPrice:f.ingredients.find(x=>x.id===ingredientId)?.price??0,notes:`مواد اولیه تولید بچ ${r.name}${notes?` • ${notes}`:''}`}));movements.push(stockMovementSchema.parse({id:uid(),ingredientId:outputId,date,kind:'ورود',quantity:batchKg,unitPrice,notes:`تولید بچ از فرمول ${r.name}${notes?` • ${notes}`:''}`}));
 return validateFarm({...f,ingredients,stockMovements:[...f.stockMovements,...movements]});
}
export function consumePenRationForDay(f:Farm,rationId:string,date:string):Farm {
 const ration=f.rations.find(r=>r.id===rationId);
 if(!ration||!ration.penId)throw new Error('فقط جیره متصل به بهاربند قابل ثبت مصرف روزانه است.');
 if(ration.date>date)throw new Error('تاریخ شروع این جیره هنوز نرسیده است.');
 if(f.rations.some(x=>x.id!==ration.id&&x.penId===ration.penId&&x.date<=date&&x.date>ration.date))throw new Error('برای این تاریخ، جیره جدیدتری برای این بهاربند ثبت شده است.');
 const marker=`شناسه جیره: ${ration.id}`;
 const penMarker=`شناسه بهاربند: ${ration.penId}`;
 if(f.stockMovements.some(m=>m.kind==='مصرف'&&m.date===date&&m.notes.includes(penMarker)))throw new Error('مصرف این جیره برای این تاریخ قبلاً ثبت شده است.');
 const usage=new Map<string,number>();
 for(const item of ration.items)usage.set(item.ingredientId,(usage.get(item.ingredientId)??0)+item.kg);
 for(const [ingredientId,quantity] of usage){
  const ingredient=f.ingredients.find(i=>i.id===ingredientId);
  if(!ingredient)throw new Error('ماده خوراک جیره پیدا نشد.');
  if(ingredient.stockKnown===false||(ingredient.stockKnown===undefined&&ingredient.stock===0))throw new Error(`موجودی ${ingredient.name} ثبت نشده است؛ ابتدا موجودی واقعی را وارد کنید.`);
  if(ingredient.stock+1e-8<quantity)throw new Error(`موجودی ${ingredient.name} کافی نیست؛ ${num(quantity)} کیلوگرم لازم است و ${num(ingredient.stock)} کیلوگرم موجود است.`);
 }
 const penName=f.pens.find(p=>p.id===ration.penId)?.name??'بهاربند';
 const movements=[...usage].map(([ingredientId,quantity])=>stockMovementSchema.parse({id:uid(),ingredientId,date,kind:'مصرف',quantity,unitPrice:f.ingredients.find(i=>i.id===ingredientId)?.price??0,notes:`مصرف جیره روزانه • ${marker} • ${penMarker} • بهاربند: ${penName}`}));
 return validateFarm({...f,ingredients:f.ingredients.map(i=>{const quantity=usage.get(i.id)??0;return quantity?{...i,stock:i.stock-quantity}:i;}),stockMovements:[...f.stockMovements,...movements]});
}

export function addDays(date: string, days: number) { const d=new Date(date+'T12:00:00'); d.setDate(d.getDate()+days); return d.toISOString().slice(0,10); }
// Only a truly empty installation may receive the bundled legacy seed.
export function isUntouchedFarm(f: Farm) {
 return !f.cattle.length && !f.pens.length && !f.milk.length && !f.events.length && !f.ingredients.length && !f.rations.length && !f.stockMovements.length && !f.supplierQuotes.length && !f.sales.length && !f.milkPayments.length && !f.expenses.length && !f.staff.length && !f.imports.length && !f.sources.length && !f.activity.length;
}

export const FARM_HISTORY_LIMIT = 30;
export function pushFarmHistory(stack: Farm[], snapshot: Farm) {
 return [...stack, snapshot].slice(-FARM_HISTORY_LIMIT);
}
