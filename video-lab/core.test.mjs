import {parseSRT,serializeSRT,timestamp,analyze,clickWAV,markerSRT,aeScript} from './core.js';

const assert=(c,m)=>{if(!c)throw Error(m)};
const r=parseSRT('1\r\n00:00:01,000 --> 00:00:02,500\r\n你好\r\n\r\n2\r\n00:00:03,000 --> 00:00:04,000\r\n世界');
assert(r.length===2&&r[0].start===1&&r[0].end===2.5,'parse');r[0].translation='Xin chào';r[1].translation='Thế giới';assert(serializeSRT(r).includes('00:00:01,000 --> 00:00:02,500\nXin chào'),'timestamps');
let bad=false;try{parseSRT('1\n00:00:03,000 --> 00:00:02,000\nx')}catch{bad=true}assert(bad,'invalid range');
const sr=22050,s=new Float32Array(sr*8);for(let t=.3;t<8;t+=.5){const pos=Math.round(t*sr);for(let j=0;j<600;j++)s[pos+j]=Math.sin(j*.6)*Math.exp(-j/80)}
const a=analyze(s,sr);assert(a.markers.length>=12&&a.markers.length<=18,'click onset count '+a.markers.length);assert(a.bpm&&Math.abs(a.bpm-120)<8,'tempo '+a.bpm);assert(analyze(new Float32Array(sr*2),sr).markers.length===0,'silence');assert(new DataView(clickWAV(a.markers,8)).getUint32(40,true)===sr*8*2,'wav length');assert(markerSRT(a.markers,8).includes('-->'),'marker srt');assert(aeScript(a.markers).includes('setValueAtTime'),'AE markers');assert(timestamp(59.9998)==='00:01:00,000','timestamp carry');
console.log('10 checks passed');