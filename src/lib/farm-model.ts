import { z } from 'zod';
const id = z.string().min(1);
const base = { id, source: z.unknown().optional() };
export const cattleSchema = z.object({ ...base, tag: z.string().min(1), name: z.string().default(''), breed: z.string().default('هلشتاین'), sex: z.string().default('ماده'), birthDate: z.string().default(''), group: z.string().default('تلیسه'), penId: z.string().default(''), pregnancy: z.string().default('نامشخص'), notes: z.string().default(''), archived: z.boolean().default(false) });
export const penSchema = z.object({ ...base, name: z.string().min(1), capacity: z.number().nonnegative().default(0), notes: z.string().default('') });
export const milkSchema = z.object({ ...base, date: z.string().min(1), cowId: z.string().default(''), session: z.string().default('کل روز'), liters: z.number().positive(), notes: z.string().default('') });
export const eventSchema = z.object({ ...base, cowId: z.string().default(''), kind: z.string().min(1), date: z.string().min(1), dueDate: z.string().default(''), detail: z.string().default(''), medicine: z.string().default(''), cost: z.number().nonnegative().default(0), done: z.boolean().default(false), penId: z.string().default('') });
export const ingredientSchema = z.object({ ...base, name: z.string().min(1), stock: z.number().nonnegative(), price: z.number().nonnegative(), category: z.string().default('علوفه') });
export const rationSchema = z.object({ ...base, name: z.string().min(1), penId: z.string().default(''), date: z.string().min(1), items: z.array(z.object({ ingredientId: id, kg: z.number().positive() })).min(1), stockDeducted: z.boolean().default(false) });
export const stockMovementSchema = z.object({ ...base, ingredientId: id, date: z.string().min(1), kind: z.enum(['ورود','مصرف','اصلاح']), quantity: z.number().nonnegative(), unitPrice: z.number().nonnegative().default(0), notes: z.string().default('') });
export const saleSchema = z.object({ ...base, date: z.string().min(1), liters: z.number().positive(), pricePerLiter: z.number().nonnegative(), buyer: z.string().default(''), notes: z.string().default('') });
export const expenseSchema = z.object({ ...base, date: z.string().min(1), category: z.string().min(1), amount: z.number().nonnegative(), notes: z.string().default('') });
export const staffSchema = z.object({ ...base, name: z.string().min(1), role: z.string().default('کارمند'), phone: z.string().default(''), active: z.boolean().default(true), notes: z.string().default('') });
export const farmSchema = z.object({ version: z.literal(1), revision: z.number().int().nonnegative().default(0), cattle: z.array(cattleSchema), pens: z.array(penSchema), milk: z.array(milkSchema), events: z.array(eventSchema), ingredients: z.array(ingredientSchema), rations: z.array(rationSchema), stockMovements: z.array(stockMovementSchema).default([]), sales: z.array(saleSchema).default([]), expenses: z.array(expenseSchema).default([]), staff: z.array(staffSchema).default([]), imports: z.array(z.string()).default([]), sources: z.array(z.unknown()).default([]), activity: z.array(z.object({ id, text: z.string(), date: z.string() })).default([]), settings: z.object({ farmName: z.string().default('مزرعه زارع'), milkPrice: z.number().nonnegative().default(0) }).default({ farmName: 'مزرعه زارع', milkPrice: 0 }) });
export type Farm = z.infer<typeof farmSchema>;
export type Cow = z.infer<typeof cattleSchema>;
export type Pen = z.infer<typeof penSchema>;
export type Milk = z.infer<typeof milkSchema>;
export type Event = z.infer<typeof eventSchema>;
export type Ingredient = z.infer<typeof ingredientSchema>;
export type Ration = z.infer<typeof rationSchema>;
export type StockMovement = z.infer<typeof stockMovementSchema>;
export type Sale = z.infer<typeof saleSchema>;
export type Expense = z.infer<typeof expenseSchema>;
export type Staff = z.infer<typeof staffSchema>;
export const groups = ['پرتولید', 'کم‌تولید', 'شکم اول', 'خشک', 'تلیسه', 'گوساله', 'نامشخص'];
export const reproductiveKinds = ['تلقیح', 'تست آبستنی', 'خشک‌کردن', 'زایش'];
export const healthKinds = ['درمان', 'معاینه', 'واکسیناسیون'];
export const emptyFarm = (): Farm => farmSchema.parse({ version: 1, cattle: [], pens: [], milk: [], events: [], ingredients: [], rations: [] });
export const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`; };
export const uid = () => crypto.randomUUID();
export const num = (n: number) => new Intl.NumberFormat('fa-IR', { maximumFractionDigits: 1 }).format(n);
export const dateLabel = (date: string) => { if (!date) return '—'; const d = new Date(date.length===10 ? date+'T12:00:00' : date); return Number.isNaN(d.getTime()) ? date : new Intl.DateTimeFormat('fa-IR', { month: 'short', day: 'numeric', year: 'numeric' }).format(d); };
export const normalizeTag = (s: string) => s.trim().replace(/[۰-۹]/g, d => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d))).replace(/[٠-٩]/g, d => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d))).toLowerCase();
export function validateFarm(input: unknown): Farm {
 const f = farmSchema.parse(input);
 for (const list of [f.cattle, f.pens, f.milk, f.events, f.ingredients, f.rations, f.stockMovements, f.sales, f.expenses, f.staff]) { const seen = new Set<string>(); for (const row of list) { if(seen.has(row.id)) throw new Error('شناسه تکراری در داده‌ها'); seen.add(row.id); } }
 const tags = new Set<string>(); for (const c of f.cattle) { const t = normalizeTag(c.tag); if (!t || tags.has(t)) throw new Error('شماره پلاک تکراری یا خالی است'); tags.add(t); if(c.penId && !f.pens.some(p=>p.id===c.penId)) throw new Error('بهاربند دام پیدا نشد'); }
 for (const m of f.milk) if(m.cowId && !f.cattle.some(c=>c.id===m.cowId)) throw new Error('دام رکورد شیر پیدا نشد');
 for (const e of f.events) { if(e.cowId && !f.cattle.some(c=>c.id===e.cowId)) throw new Error('دام رویداد پیدا نشد'); if(e.penId && !f.pens.some(p=>p.id===e.penId)) throw new Error('بهاربند رویداد پیدا نشد'); }
 for (const r of f.rations) { if(r.penId && !f.pens.some(p=>p.id===r.penId)) throw new Error('بهاربند جیره پیدا نشد'); for(const i of r.items) if(!f.ingredients.some(x=>x.id===i.ingredientId)) throw new Error('ماده خوراک جیره پیدا نشد'); }
 for (const m of f.stockMovements) if(!f.ingredients.some(i=>i.id===m.ingredientId)) throw new Error('ماده خوراک گردش انبار پیدا نشد');
 const slots = new Set<string>(); for(const m of f.milk) { const key = `${m.date}|${m.cowId}|${m.session}`; if(slots.has(key)) throw new Error('رکورد شیر برای این روز و نوبت تکراری است'); slots.add(key); }
 return f;
}
// Farm-wide daily totals are a fallback, never added on top of detailed milkings.
export function dailyMilk(f: Farm, date: string) { const rows = f.milk.filter(m=>m.date===date); const detailed = rows.filter(m=>m.cowId || m.session!=='کل روز'); return (detailed.length ? detailed : rows).reduce((s,m)=>s+m.liters,0); }
export function milkTrend(f: Farm) { return [...new Set(f.milk.map(m=>m.date))].sort().map(date=>({date,liters:dailyMilk(f,date)})); }
export function cowMilkTrend(f: Farm, cowId: string) { const rows=f.milk.filter(m=>m.cowId===cowId); return [...new Set(rows.map(m=>m.date))].sort().map(date=>{const day=rows.filter(m=>m.date===date);const detailed=day.filter(m=>m.session!=='کل روز');return {date,liters:(detailed.length?detailed:day).reduce((sum,m)=>sum+m.liters,0)};}); }
export function rationCost(f: Farm, r: Ration) { const heads=f.cattle.filter(c=>!c.archived && c.penId===r.penId).length; const kg=r.items.reduce((s,i)=>s+i.kg,0); const cost=r.items.reduce((s,i)=>s+i.kg*(f.ingredients.find(x=>x.id===i.ingredientId)?.price??0),0); return { kg, cost, heads, perHead:heads ? cost/heads : 0, kgPerHead:heads ? kg/heads : 0 }; }
export function addDays(date: string, days: number) { const d=new Date(date+'T12:00:00'); d.setDate(d.getDate()+days); return d.toISOString().slice(0,10); }