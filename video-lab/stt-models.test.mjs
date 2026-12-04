import {MODELS,getModel,recognitionOptions,availableModelKeys} from './stt-models.js';
const assert=(v,m)=>{if(!v)throw Error(m)};
assert(Object.keys(MODELS).length===6,'six models');
assert(Object.values(MODELS).filter(m=>!m.multilingual).every(m=>m.id.endsWith('.en')),'four dedicated English-only checkpoints');
assert(getModel('small').id==='Xenova/whisper-small.en','small checkpoint');
assert(getModel('medium').id==='Xenova/whisper-medium.en','medium checkpoint');
assert(getModel('medium').heavy,'medium warning');
assert(getModel('medium').parameters>getModel('small').parameters,'capacity order');
assert(getModel('turbo').id==='onnx-community/whisper-large-v3-turbo','turbo checkpoint');
assert(getModel('large').id==='onnx-community/whisper-large-v3-ONNX','large checkpoint');
assert(['turbo','large'].every(k=>getModel(k).heavy&&getModel(k).download),'large warnings');
for(const k of ['turbo','large']){const opts=recognitionOptions(k);assert(opts.language==='english'&&opts.task==='transcribe'&&opts.return_timestamps===true,'forced English timestamps '+k)}
assert(!('language' in recognitionOptions('tiny'))&&!('task' in recognitionOptions('medium')),'no multilingual tokens on English-only model');
assert(recognitionOptions('large').chunk_length_s===30&&recognitionOptions('large').stride_length_s===5,'chunk settings preserved');
for(const x of ['unknown','constructor','__proto__',null]){let rejected=false;try{getModel(x)}catch{rejected=true}assert(rejected,'reject invalid key')}
assert(JSON.stringify(availableModelKeys())===JSON.stringify(['tiny','base','small']),'default lightweight options');
assert(availableModelKeys(true).length===6,'unlock reveals all');
assert(!availableModelKeys(false).includes('large'),'relock hides large');
console.log('20 STT model checks passed');
