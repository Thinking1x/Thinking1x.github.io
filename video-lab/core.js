// Pure algorithms. No network or DOM dependencies.
export function parseSRT(input){
 const text=input.replace(/^\uFEFF/,'').replace(/\r\n?/g,'\n').trim();
 if(!text)throw Error('Empty SRT');
 const rows=text.split(/\n[ \t]*\n+/).map((block,i)=>{
  const lines=block.split('\n'),id=lines.shift()?.trim(),timing=lines.shift()?.trim();
  const m=timing?.match(/^(\d{2,}:\d{2}:\d{2}[,.]\d{3})\s*-->\s*(\d{2,}:\d{2}:\d{2}[,.]\d{3})(?:\s+.*)?$/);
  if(!/^\d+$/.test(id||'')||!m||!lines.join('\n').trim())throw Error('Invalid cue '+(i+1));
  const sec=s=>{const [h,mi,ss]=s.replace(',','.').split(':').map(Number);if(mi>=60||ss>=60)throw Error('Invalid timestamp');return h*3600+mi*60+ss};
  const start=sec(m[1]),end=sec(m[2]);if(end<=start)throw Error('Non-positive duration at cue '+id);
  return {id,timing,start,end,text:lines.join('\n'),translation:''};
 });return rows;
}
export function serializeSRT(rows,translated=true){return rows.map(r=>r.id+'\n'+r.timing+'\n'+(translated?r.translation:r.text).replace(/\r\n?/g,'\n').replace(/\n[ \t]*\n+/g,'\n').trim()).join('\n\n')+'\n'}
export function timestamp(s){let n=Math.max(0,Math.round(s*1000));const ms=n%1000;n=Math.floor(n/1000);return String(Math.floor(n/3600)).padStart(2,'0')+':'+String(Math.floor(n/60)%60).padStart(2,'0')+':'+String(n%60).padStart(2,'0')+','+String(ms).padStart(3,'0')}
function fft(re,im){const n=re.length;for(let i=1,j=0;i<n;i++){let bit=n>>1;for(;j&bit;bit>>=1)j^=bit;j^=bit;if(i<j){[re[i],re[j]]=[re[j],re[i]];[im[i],im[j]]=[im[j],im[i]]}}for(let len=2;len<=n;len*=2){const a=-2*Math.PI/len,wr=Math.cos(a),wi=Math.sin(a);for(let i=0;i<n;i+=len){let r=1,m=0;for(let j=0;j<len/2;j++){const u=i+j,v=u+len/2,vr=re[v]*r-im[v]*m,vi=re[v]*m+im[v]*r;re[v]=re[u]-vr;im[v]=im[u]-vi;re[u]+=vr;im[u]+=vi;const nr=r*wr-m*wi;m=r*wi+m*wr;r=nr}}}}
export function analyze(samples,sr,progress=()=>{}){
 if(!samples.length||!Number.isFinite(sr)||sr<=0)throw Error('Invalid audio');
 const N=1024,hop=512,step=hop/sr,win=Float32Array.from({length:N},(_,i)=>.5-.5*Math.cos(2*Math.PI*i/(N-1))),re=new Float64Array(N),im=new Float64Array(N),prev=new Float64Array(N/2),flux=[],energy=[],wave=[];
 const duration=samples.length/sr;
 for(let i=0;i<600;i++){let peak=0;const a=Math.floor(i*samples.length/600),b=Math.floor((i+1)*samples.length/600);for(let j=a;j<b;j++)peak=Math.max(peak,Math.abs(samples[j]));wave.push(peak)}
 for(let pos=0;pos+N<=samples.length;pos+=hop){let e=0;for(let j=0;j<N;j++){const x=samples[pos+j];re[j]=x*win[j];im[j]=0;e+=x*x}fft(re,im);let f=0;for(let j=1;j<N/2;j++){const mag=Math.log1p(Math.hypot(re[j],im[j]));f+=Math.max(0,mag-prev[j]);prev[j]=mag}flux.push(f);energy.push(Math.sqrt(e/N));if(flux.length%300===0)progress(Math.min(.95,pos/samples.length))}
 if(flux.length<8)return {duration,wave,bpm:null,confidence:0,markers:[]};
 const norm=flux.map((v,i)=>{let sum=0,n=0;for(let j=Math.max(0,i-8);j<=Math.min(flux.length-1,i+8);j++){sum+=flux[j];n++}return Math.max(0,v-sum/n)});
 const max=Math.max(...norm),onsets=[];if(max<1e-6)return {duration,wave,bpm:null,confidence:0,markers:[]};
 let last=-1;for(let i=1;i<norm.length-1;i++){if(norm[i]>=norm[i-1]&&norm[i]>norm[i+1]&&norm[i]>max*.08){const time=(i*hop+N/2)/sr;if(last>=0&&time-onsets[last].time<.10){if(norm[i]>onsets[last].raw)onsets[last]={time,raw:norm[i]};}else{onsets.push({time,raw:norm[i]});last++}}}
 let best=0,bestLag=0;const zero=norm.reduce((a,b)=>a+b*b,0);
 for(let lag=Math.max(1,Math.round(60/200/step));lag<=Math.round(60/65/step)&&lag<norm.length/2;lag++){let ac=0;for(let i=lag;i<norm.length;i++)ac+=norm[i]*norm[i-lag];const score=ac/zero;if(score>best){best=score;bestLag=lag}}
 const bpm=best>.05&&bestLag?Math.round(60/(bestLag*step)*10)/10:null;
 // Onset markers are actual detected transients, not a fabricated beat grid.
 const markers=onsets.map((o,i)=>({id:i+1,time:o.time,strength:o.raw/max,type:o.raw/max>=.62?'strong':'onset'}));
 return {duration,wave,bpm,confidence:best,markers};
}
export function motion(marker,profile){const strong=marker.type==='strong';const table={anime:strong?['Impact shake','Short shake + scene cut']:['Beat cut','Cut or subtle scale pulse'],phonk:strong?['Bass impact','Quick zoom + shake']:['Velocity cue','Consider a short speed ramp'],cinematic:strong?['Scene transition','Cut or dissolve on accent']:['Subtle motion','Gentle push or hold'],gaming:strong?['Highlight cut','Impact zoom on key action']:['Rhythmic cut','Match action to onset']};return table[profile]||table.anime}
export function selectedMarkers(markers,mode){return markers.filter(m=>mode!=='strong'||m.type==='strong').filter((m,i)=>mode!=='alternate'||i%2===0).sort((a,b)=>a.time-b.time)}
export function markerSRT(markers,duration){return markers.filter(m=>m.time<duration).map((m,i,a)=>{const end=Math.min(duration,m.time+.12,a[i+1]?.time??duration);return (i+1)+'\n'+timestamp(m.time)+' --> '+timestamp(end)+'\n'+(m.type==='strong'?'IMPACT':'BEAT')}).join('\n\n')+'\n'}
export function clickWAV(markers,duration,sr=22050){if(duration>600||duration<=0)throw Error('WAV guide limited to 10 minutes');const len=Math.ceil(duration*sr),buf=new ArrayBuffer(44+len*2),v=new DataView(buf);const str=(off,s)=>{for(let i=0;i<s.length;i++)v.setUint8(off+i,s.charCodeAt(i))};str(0,'RIFF');v.setUint32(4,36+len*2,true);str(8,'WAVE');str(12,'fmt ');v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,1,true);v.setUint32(24,sr,true);v.setUint32(28,sr*2,true);v.setUint16(32,2,true);v.setUint16(34,16,true);str(36,'data');v.setUint32(40,len*2,true);for(const m of markers){const start=Math.round(m.time*sr),n=Math.round(.035*sr);for(let i=0;i<n&&start+i<len;i++){if(start+i<0)continue;const x=Math.sin(2*Math.PI*(m.type==='strong'?1100:700)*i/sr)*Math.exp(-5*i/n)*.5;v.setInt16(44+(start+i)*2,Math.round(x*32767),true)}}return buf}
export function aeScript(markers,offset=0){const data=JSON.stringify(markers.map(m=>({time:m.time,type:m.type})));return '/* Thinking Video Lab — composition markers; no footage changes. */\n(function(){var c=app.project.activeItem;if(!(c instanceof CompItem)){alert("Open a composition first.");return;}var a='+data+',offset='+Number(offset||0)+',n=0;app.beginUndoGroup("Thinking Beat Sync");try{var p=c.markerProperty;for(var i=0;i<a.length;i++){var t=a[i].time+offset;if(t<0||t>=c.duration)continue;var collision=false;if(p.numKeys>0){var j=p.nearestKeyIndex(t);collision=Math.abs(p.keyTime(j)-t)<0.0005;}if(collision)continue;var v=new MarkerValue(a[i].type==="strong"?"IMPACT":"BEAT");p.setValueAtTime(t,v);n++;}}finally{app.endUndoGroup();}alert(n+" markers added. Existing markers preserved.");})();\n'}
