import {splitSpeech,wavFromChunks} from './tts-core.js';
const voices=new Set(['af_heart','af_bella','af_nicole','am_michael','am_fenrir','am_puck','bf_emma','bf_isabella','bm_fable','bm_george']);
let tts=null,running=false;
self.onmessage=async ({data})=>{
 if(running)return;running=true;
 try{
 const {text,voice,speed}=data;if(typeof text!=='string'||!text.trim()||text.length>3000||!voices.has(voice)||!Number.isFinite(speed)||speed<.65||speed>1.5)throw Error('Invalid speech settings');
 if(!tts){
 self.postMessage({stage:'loading'});
 const {KokoroTTS}=await import('https://cdn.jsdelivr.net/npm/kokoro-js@1.2.1/+esm');
 tts=await KokoroTTS.from_pretrained('onnx-community/Kokoro-82M-v1.0-ONNX',{dtype:'q8',device:'wasm',progress_callback:p=>self.postMessage({stage:'asset',file:p.file||p.name||'',progress:Number.isFinite(p.progress)?p.progress:null})});
 }
 const segments=splitSpeech(text),chunks=[];let rate=0;
 for(let i=0;i<segments.length;i++){
 self.postMessage({stage:'synthesis',done:i,total:segments.length});
 const audio=await tts.generate(segments[i],{voice,speed});
 if(!audio?.audio?.length||!Number.isFinite(audio.sampling_rate))throw Error('Model did not return valid audio');
 if(rate&&rate!==audio.sampling_rate)throw Error('Inconsistent sample rates');rate=audio.sampling_rate;
 chunks.push(Float32Array.from(audio.audio));
 }
 const wav=wavFromChunks(chunks,rate);self.postMessage({stage:'complete',wav,rate,duration:(wav.byteLength-44)/(rate*2)},[wav]);
 }catch(e){self.postMessage({stage:'error',error:String(e?.message||e)})}finally{running=false}
};
