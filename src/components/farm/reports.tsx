import { useState } from 'react';
import { Download, ChartNoAxesCombined, Plus } from 'lucide-react';
import Papa from 'papaparse';
import { useFarm } from './provider';
import { PageHeader,Panel,Empty } from './common';
import { RecordForm } from './form';
import { milkTrend,rationCost,num,today,dateLabel,uid,saleSchema,expenseSchema,type Sale,type Expense } from '@/lib/farm-model';
import { deliverFile } from '@/lib/farm-storage';

export function Reports(){
 const {farm,save}=useFarm();
 const [saleOpen,setSaleOpen]=useState(false);
 const [expenseOpen,setExpenseOpen]=useState(false);
 const trend=milkTrend(farm);
 const liters=trend.reduce((s,d)=>s+d.liters,0);
 const estimatedMilkValue=liters*farm.settings.milkPrice;
 const recordedSales=farm.sales.reduce((s,x)=>s+x.liters*x.pricePerLiter,0);
 const feed=farm.rations.reduce((s,r)=>s+rationCost(farm,r).cost,0);
 const treatment=farm.events.reduce((s,e)=>s+e.cost,0);
 const otherExpenses=farm.expenses.reduce((s,e)=>s+e.amount,0);
 const costs=feed+treatment+otherExpenses;
 const balance=recordedSales-costs;
 const exportCsv=(rows:Record<string,unknown>[],headers:string[],filename:string)=>void deliverFile(new Blob(['\\uFEFF'+Papa.unparse(rows.length?rows:[headers])],{type:'text/csv;charset=utf-8'}),filename);
 const transactions=[
  ...farm.sales.map(x=>({id:x.id,date:x.date,type:'فروش شیر',description:x.buyer||'خریدار ثبت‌نشده',amount:x.liters*x.pricePerLiter,detail:`${num(x.liters)} لیتر × ${num(x.pricePerLiter)} تومان`})),
  ...farm.expenses.map(x=>({id:x.id,date:x.date,type:'هزینه',description:x.category,amount:-x.amount,detail:x.notes||'—'})),
  ...farm.events.filter(x=>x.cost>0).map(x=>({id:x.id,date:x.date,type:'هزینه درمان',description:x.kind,amount:-x.cost,detail:x.detail||x.medicine||'—'})),
  ...farm.rations.map(x=>({id:x.id,date:x.date,type:'هزینه جیره',description:x.name,amount:-rationCost(farm,x).cost,detail:farm.pens.find(p=>p.id===x.penId)?.name||'فرمول بدون بهاربند'})),
 ].sort((a,b)=>b.date.localeCompare(a.date));
 return <><PageHeader title="گزارش‌های مزرعه" subtitle="فروش و هزینه واقعی ثبت‌شده در کنار ارزش تخمینی تولید."/>
 <div className="summary-grid"><div className="panel"><small>فروش ثبت‌شده شیر</small><div className="kpi-number">{num(recordedSales)}<small>تومان</small></div></div><div className="panel"><small>هزینه‌های ثبت‌شده</small><div className="kpi-number">{num(costs)}<small>تومان</small></div></div><div className="panel"><small>مانده بر اساس ثبت‌ها</small><div className="kpi-number">{num(balance)}<small>تومان</small></div></div></div>
 <div className="notice">ارزش تخمینی شیر بر اساس قیمت جاری تنظیم‌شده: <b>{num(estimatedMilkValue)} تومان</b>. مانده بالا فقط از فروش‌ها و هزینه‌های ثبت‌شده محاسبه شده و سود خالص حسابداری نیست؛ هزینه‌های ثبت‌نشده در آن لحاظ نمی‌شوند.</div>
 <Panel title="دفتر فروش شیر" subtitle="مقدار فروخته‌شده و قیمت واقعی هر لیتر"><div className="panel-heading"><span className="muted">{num(farm.sales.length)} فروش ثبت‌شده</span><button className="button primary" onClick={()=>setSaleOpen(true)}><Plus size={16}/>ثبت فروش</button></div>{farm.sales.length?<div className="table-scroll"><table><thead><tr><th>تاریخ</th><th>خریدار</th><th>مقدار</th><th>قیمت هر لیتر</th><th>مبلغ</th><th>شرح</th></tr></thead><tbody>{[...farm.sales].sort((a,b)=>b.date.localeCompare(a.date)).map(x=><tr key={x.id}><td>{dateLabel(x.date)}</td><td>{x.buyer||'—'}</td><td>{num(x.liters)} لیتر</td><td>{num(x.pricePerLiter)}</td><td><b>{num(x.liters*x.pricePerLiter)}</b></td><td>{x.notes||'—'}</td></tr>)}</tbody></table></div>:<Empty title="فروشی ثبت نشده است" description="فروش واقعی شیر را ثبت کنید تا درآمد بر اساس مبلغ واقعی محاسبه شود." action="ثبت فروش شیر" onAction={()=>setSaleOpen(true)}/>}</Panel>
 <Panel title="دفتر هزینه‌ها" subtitle="هزینه‌های غیرخوراکی و مخارج جاری مزرعه"><div className="panel-heading"><span className="muted">{num(farm.expenses.length)} هزینه ثبت‌شده</span><button className="button primary" onClick={()=>setExpenseOpen(true)}><Plus size={16}/>ثبت هزینه</button></div>{farm.expenses.length?<div className="table-scroll"><table><thead><tr><th>تاریخ</th><th>دسته هزینه</th><th>مبلغ</th><th>شرح</th></tr></thead><tbody>{[...farm.expenses].sort((a,b)=>b.date.localeCompare(a.date)).map(x=><tr key={x.id}><td>{dateLabel(x.date)}</td><td>{x.category}</td><td>{num(x.amount)} تومان</td><td>{x.notes||'—'}</td></tr>)}</tbody></table></div>:<Empty title="هزینه‌ای ثبت نشده است" description="دارو، دامپزشک، حقوق، حمل‌ونقل و سایر هزینه‌ها را جداگانه ثبت کنید." action="ثبت هزینه" onAction={()=>setExpenseOpen(true)}/>}</Panel>
 <Panel title="خلاصه تولید روزانه" subtitle={`${num(liters)} لیتر در ${num(trend.length)} روز ثبت‌شده`}>{!trend.length?<Empty title="گزارش تولید آماده است" description="پس از ثبت تولید شیر، خلاصه روزانه اینجا نمایش داده می‌شود." icon={<ChartNoAxesCombined size={28}/>}/>:<div className="table-scroll"><table><thead><tr><th>روز</th><th>تولید کل (لیتر)</th><th>ارزش تخمینی (تومان)</th></tr></thead><tbody>{[...trend].reverse().map(d=><tr key={d.date}><td>{dateLabel(d.date)}</td><td>{num(d.liters)}</td><td>{num(d.liters*farm.settings.milkPrice)}</td></tr>)}</tbody></table></div>}</Panel>
 <Panel title="گردش مالی ثبت‌شده" subtitle="فروش شیر، هزینه‌ها، درمان و جیره"><div className="table-scroll"><table><thead><tr><th>تاریخ</th><th>نوع</th><th>شرح</th><th>جزئیات</th><th>مبلغ (تومان)</th></tr></thead><tbody>{transactions.length?transactions.map(x=><tr key={x.id}><td>{dateLabel(x.date)}</td><td>{x.type}</td><td>{x.description}</td><td>{x.detail}</td><td className={x.amount<0?'critical':''}>{num(x.amount)}</td></tr>):<tr><td colSpan={5}>هنوز گردش مالی ثبت نشده است.</td></tr>}</tbody></table></div></Panel>
 <Panel title="خروجی اطلاعات" subtitle="CSV برای تحلیل؛ JSON برای پشتیبان کامل"><div className="row-actions"><button className="button" onClick={()=>exportCsv(farm.cattle.map(c=>({...c,source:JSON.stringify(c.source??null)})),['id','tag','name','breed','sex','birthDate','group','penId','pregnancy','notes','archived'],`zare-herd-${today()}.csv`)}><Download size={17}/>خروجی CSV گله</button><button className="button" onClick={()=>exportCsv(trend,['date','liters'],`zare-milk-${today()}.csv`)}><Download size={17}/>خروجی CSV تولید</button><button className="button" onClick={()=>exportCsv(transactions,['id','date','type','description','detail','amount'],`zare-finance-${today()}.csv`)}><Download size={17}/>خروجی CSV مالی</button><button className="button primary" onClick={()=>void deliverFile(new Blob([JSON.stringify({app:'Zare Farm',exportedAt:new Date().toISOString(),data:farm},null,2)],{type:'application/json'}),`zare-farm-${today()}.json`)}><Download size={17}/>پشتیبان کامل JSON</button></div></Panel>
 {saleOpen&&<RecordForm title="ثبت فروش شیر" fields={[{key:'date',label:'تاریخ فروش',type:'date',required:true,value:today()},{key:'buyer',label:'خریدار / کارخانه'},{key:'liters',label:'مقدار فروش (لیتر)',type:'number',required:true},{key:'pricePerLiter',label:'قیمت هر لیتر (تومان)',type:'number',required:true},{key:'notes',label:'شرح و شماره حواله',type:'textarea'}]} onClose={()=>setSaleOpen(false)} onSubmit={d=>{const sale=saleSchema.parse({id:uid(),date:d['date']??today(),buyer:d['buyer']??'',liters:Number(d['liters']),pricePerLiter:Number(d['pricePerLiter']),notes:d['notes']??''});return save(f=>({...f,sales:[...f.sales,sale]}),'فروش شیر ثبت شد');}}/>}
 {expenseOpen&&<RecordForm title="ثبت هزینه مزرعه" fields={[{key:'date',label:'تاریخ هزینه',type:'date',required:true,value:today()},{key:'category',label:'دسته هزینه',options:['دامپزشکی','دارو و واکسن','حقوق و دستمزد','حمل‌ونقل','تعمیرات','آب و برق','سایر'].map(value=>({value,label:value})),value:'سایر'},{key:'amount',label:'مبلغ (تومان)',type:'number',required:true},{key:'notes',label:'شرح هزینه',type:'textarea'}]} onClose={()=>setExpenseOpen(false)} onSubmit={d=>{const expense=expenseSchema.parse({id:uid(),date:d['date']??today(),category:d['category']??'سایر',amount:Number(d['amount']),notes:d['notes']??''});return save(f=>({...f,expenses:[...f.expenses,expense]}),'هزینه مزرعه ثبت شد');}}/>}
 </>;
}
