import type { Farm } from './farm-model';

const escapeICS=(value:string)=>value.replace(/\\/g,'\\\\').replace(/\r?\n/g,'\\n').replace(/,/g,'\\,').replace(/;/g,'\\;');

export function buildReminderCalendar(farm:Farm,now=new Date()):string {
 const currentDate=now.getFullYear()+'-'+String(now.getMonth()+1).padStart(2,'0')+'-'+String(now.getDate()).padStart(2,'0');
 const stamp=now.toISOString().replace(/[-:]/g,'').replace(/\.\d{3}Z$/,'Z');
 const lines=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Zare Farm//Reminder Calendar//FA','CALSCALE:GREGORIAN','METHOD:PUBLISH'];
 const upcoming=farm.events.filter(e=>!e.done&&e.dueDate&&e.dueDate>=currentDate);
 for(const e of upcoming){
  const day=e.dueDate.replace(/-/g,'');
  const tag=farm.cattle.find(c=>c.id===e.cowId)?.tag??'مزرعه';
  const summary=e.kind.replace('یادآوری: ','')+' • دام '+tag;
  lines.push('BEGIN:VEVENT','UID:'+e.id+'@zarefarm','DTSTAMP:'+stamp,'DTSTART:'+day+'T090000','DTEND:'+day+'T093000','SUMMARY:'+escapeICS(summary),'DESCRIPTION:'+escapeICS(e.detail||e.kind),'BEGIN:VALARM','TRIGGER:-PT30M','ACTION:DISPLAY','DESCRIPTION:'+escapeICS(summary),'END:VALARM','END:VEVENT');
 }
 lines.push('END:VCALENDAR');
 return lines.join('\r\n');
}
