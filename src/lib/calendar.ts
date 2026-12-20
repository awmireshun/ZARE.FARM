import type { Cow, Event } from './farm-model';

const escapeICS=(value:string)=>value.replace(/\\\\/g,'\\\\\\\\').replace(/\r?\n/g,'\\\\n').replace(/,/g,'\\\\,').replace(/;/g,'\\\\;');

export function buildFarmCalendar(events:Event[],cattle:Cow[],now=new Date()){
 const stamp=now.toISOString().replace(/[-:]/g,'').replace(/\.\d{3}Z$/,'Z');
 const lines=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Zare Farm//Reminder Calendar//FA','CALSCALE:GREGORIAN','METHOD:PUBLISH'];
 for(const e of events){
  if(e.done||!e.dueDate||e.dueDate<now.toISOString().slice(0,10))continue;
  const day=e.dueDate.replace(/-/g,'');
  const tag=cattle.find(c=>c.id===e.cowId)?.tag??'مزرعه';
  const summary=`${e.kind.replace('یادآوری: ','')} • دام ${tag}`;
  lines.push('BEGIN:VEVENT',`UID:${e.id}@zarefarm`,`DTSTAMP:${stamp}`,`DTSTART:${day}T090000`,`DTEND:${day}T093000`,`SUMMARY:${escapeICS(summary)}`,`DESCRIPTION:${escapeICS(e.detail||e.kind)}`,'BEGIN:VALARM','TRIGGER:-PT30M','ACTION:DISPLAY',`DESCRIPTION:${escapeICS(summary)}`,'END:VALARM','END:VEVENT');
 }
 lines.push('END:VCALENDAR');
 return lines.join('\\r\\n');
}
