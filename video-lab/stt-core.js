import {timestamp} from './core.js';
// Use actual model timestamps. Never infer evenly spaced times for text without timing.
export function normalizeChunks(chunks,duration){
 if(!Number.isFinite(duration)||duration<=0)throw Error('Invalid media duration');
 const rows=[];let omitted=0,estimated=0;
 for(const c of Array.isArray(chunks)?chunks:[]){
  const text=typeof c?.text==='string'?c.text.trim():'';
  if(!text)continue;
  const [a,b]=Array.isArray(c.timestamp)?c.timestamp:[null,null];
  if(!Number.isFinite(a)||a>=duration){omitted++;continue}
  const start=Math.max(0,Math.round(a*1000)/1000);
  // If the model does not return an end time, leave it blank for manual review.
  const end=Number.isFinite(b)?Math.min(Math.floor(duration*1000)/1000,Math.round(b*1000)/1000):null;
  if(end===null||end<=start)estimated++;
  rows.push({start,end:end!==null&&end>start?end:null,text});
 }
 rows.sort((a,b)=>a.start-b.start);
 return {rows,omitted,missingEnds:estimated};
}
export function validateCues(rows,duration){
 if(!rows.length)return 'empty';
 let prev=-1;
 for(const r of rows){
  if(!r.text.trim())return 'text';
  if(!Number.isFinite(r.start)||!Number.isFinite(r.end)||r.start<0||r.end>duration+.0001||Math.round(r.start*1000)>=Math.round(r.end*1000))return 'timing';
  if(Math.round(r.start*1000)<prev)return 'overlap';
  prev=Math.round(r.end*1000);
 }
 return null;
}
export function toSRT(rows,duration){
 const error=validateCues(rows,duration);if(error)throw Error('Invalid subtitles: '+error);
 return rows.map((r,i)=>(i+1)+'\n'+timestamp(r.start)+' --> '+timestamp(r.end)+'\n'+r.text.trim().replace(/\r\n?/g,'\n').replace(/\n[ \t]*\n+/g,'\n')).join('\n\n')+'\n';
}
export function toVTT(rows,duration){
 const error=validateCues(rows,duration);if(error)throw Error('Invalid subtitles: '+error);
 return 'WEBVTT\n\n'+rows.map(r=>timestamp(r.start).replace(',','.')+' --> '+timestamp(r.end).replace(',','.')+'\n'+r.text.trim().replace(/\r\n?/g,'\n').replace(/\n[ \t]*\n+/g,'\n')).join('\n\n')+'\n';
}
