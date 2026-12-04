// Speech audio assembly; no dependencies or network.
export function splitSpeech(text,max=240){
 const cleaned=String(text).trim().replace(/\s+/g,' ');if(!cleaned)return [];
 const out=[];let rem=cleaned;
 while(rem.length>max){let cut=-1;for(let i=max-1;i>=Math.floor(max*.45);i--)if(/[.!?;:]/.test(rem[i])&&rem[i+1]===' '){cut=i+1;break}
 if(cut<0)cut=rem.lastIndexOf(' ',max);if(cut<=0)cut=max;
 // Avoid splitting UTF-16 surrogate pairs.
 if(/[\uD800-\uDBFF]/.test(rem[cut-1]))cut--;
 out.push(rem.slice(0,cut).trim());rem=rem.slice(cut).trim();
 }if(rem)out.push(rem);return out;
}
export function wavFromChunks(chunks,rate,gap=.15){
 if(!Number.isInteger(rate)||rate<8000||rate>96000||!chunks.length)throw Error('Invalid audio format');
 const silence=Math.round(rate*gap);let count=chunks.reduce((n,c)=>n+c.length,0)+silence*(chunks.length-1);
 if(count<=0||count>rate*600)throw Error('Audio length outside supported range');
 const buf=new ArrayBuffer(44+count*2),v=new DataView(buf),str=(p,s)=>{for(let i=0;i<s.length;i++)v.setUint8(p+i,s.charCodeAt(i))};
 str(0,'RIFF');v.setUint32(4,36+count*2,true);str(8,'WAVE');str(12,'fmt ');v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,1,true);v.setUint32(24,rate,true);v.setUint32(28,rate*2,true);v.setUint16(32,2,true);v.setUint16(34,16,true);str(36,'data');v.setUint32(40,count*2,true);
 let pos=44;chunks.forEach((c,i)=>{for(const sample of c){const f=Number.isFinite(sample)?Math.max(-1,Math.min(1,sample)):0;v.setInt16(pos,Math.round(f*(f<0?32768:32767)),true);pos+=2}if(i<chunks.length-1)pos+=silence*2});return buf;
}
