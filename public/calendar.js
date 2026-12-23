import {daysUntil,localDate} from './ledger.js';

const escapeCalendar = value => value.replaceAll('\\','\\\\').replace(/\r\n|\r|\n/g,'\\n').replaceAll(';','\\;').replaceAll(',','\\,');
const encoder=new TextEncoder();

function foldLine(line) {
  let bytes=0, output='';
  for(const character of line) {
    const size=encoder.encode(character).length;
    if(bytes+size>75) {
      output+='\r\n ';
      bytes=1;
    }
    output+=character;
    bytes+=size;
  }
  return output;
}

export function remindersCalendar(reminders,today=localDate(),now=new Date()) {
  const stamp=now.toISOString().replace(/[-:]/g,'').replace(/\.\d+Z$/,'Z');
  const lines=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Borderless//Household Reminders//EN','CALSCALE:GREGORIAN'];
  for(const item of reminders) {
    if(!item.date) continue;
    const days=daysUntil(item.date,today);
    if(days<0) continue;
    const title=escapeCalendar(item.name);
    lines.push('BEGIN:VEVENT','UID:'+escapeCalendar(item.id)+'@borderless','DTSTAMP:'+stamp,
      'DTSTART:'+item.date.replaceAll('-','')+'T090000','DURATION:PT15M','SUMMARY:'+title,'CLASS:PRIVATE','TRANSP:TRANSPARENT');
    for(const lead of item.leadDays) {
      if(lead>days) continue;
      lines.push('BEGIN:VALARM','ACTION:DISPLAY','DESCRIPTION:'+title,'TRIGGER:'+(lead?'-P'+lead+'D':'PT0S'),'END:VALARM');
    }
    lines.push('END:VEVENT');
  }
  lines.push('END:VCALENDAR','');
  return lines.map(foldLine).join('\r\n');
}
