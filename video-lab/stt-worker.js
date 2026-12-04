// Local inference. Only the runtime and model files are fetched remotely.
let engine=null,modelId=null,busy=false;
const models={tiny:'Xenova/whisper-tiny.en',base:'Xenova/whisper-base.en'};
self.onmessage=async({data})=>{
 if(busy)return;busy=true;
 try{
  const {samples,model}=data;if(!(samples instanceof Float32Array)||!samples.length||samples.length>16000*600||!models[model])throw Error('Invalid audio or model');
  if(!engine||modelId!==model){
   if(engine?.dispose)await engine.dispose();engine=null;modelId=null;
   self.postMessage({stage:'loading',model});
   const {pipeline,env}=await import('https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.8.1');
   env.allowLocalModels=false;env.useBrowserCache=true;env.backends.onnx.wasm.numThreads=1;
   engine=await pipeline('automatic-speech-recognition',models[model],{device:'wasm',dtype:'q8',progress_callback:p=>self.postMessage({stage:'asset',file:p.file||p.name||'',progress:Number.isFinite(p.progress)?p.progress:null})});
   modelId=model;
  }
  // Transformers.js merges overlapping chunks and returns segment timestamps.
  self.postMessage({stage:'transcribing'});
  const out=await engine(samples,{chunk_length_s:30,stride_length_s:5,return_timestamps:true});
  self.postMessage({stage:'complete',chunks:out.chunks||[],text:out.text||''});
 }catch(e){self.postMessage({stage:'error',error:String(e?.message||e)})}finally{busy=false}
};
