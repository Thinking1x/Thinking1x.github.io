// Remote downloads are model/runtime assets only; subtitle text stays in worker.
let pipelines=null;
self.onmessage=async e=>{try{
 const {texts}=e.data;
 if(!pipelines){
  const {pipeline,env}=await import('https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.8.1');
  env.allowLocalModels=false;env.useBrowserCache=true;env.backends.onnx.wasm.numThreads=1;
  const opts={device:'wasm',dtype:'q8',progress_callback:p=>self.postMessage({stage:'download',file:p.file||p.name||'',progress:p.progress??null})};
  self.postMessage({stage:'loading',model:'Chinese → English'});
  const zh=await pipeline('translation','Xenova/opus-mt-zh-en',opts);
  self.postMessage({stage:'loading',model:'English → Vietnamese'});
  const vi=await pipeline('translation','Xenova/opus-mt-en-vi',opts);
  pipelines=[zh,vi];
 }
 for(let i=0;i<texts.length;i++){
  const src=texts[i].text.trim();if(src.length>800){self.postMessage({cue:texts[i].index,error:'Cue exceeds 800 characters; split manually.'});continue}
  const a=await pipelines[0](src,{max_new_tokens:256});const en=a[0]?.translation_text;
  if(!en)throw Error('First translation returned empty result');
  const b=await pipelines[1](en,{max_new_tokens:256});const result=b[0]?.translation_text;if(!result)throw Error('Empty Vietnamese translation');
  self.postMessage({cue:texts[i].index,translation:result,done:i+1,total:texts.length});
 }
 self.postMessage({complete:true});
}catch(e){self.postMessage({error:String(e.message||e),failed:true})}};
