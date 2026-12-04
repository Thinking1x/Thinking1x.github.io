import {MODELS,getModel} from './stt-models.js';
const assert=(v,m)=>{if(!v)throw Error(m)};
assert(Object.keys(MODELS).length===4,'four models');
assert(Object.values(MODELS).every(m=>m.id.endsWith('.en')),'English-only');
assert(getModel('small').id==='Xenova/whisper-small.en','small checkpoint');
assert(getModel('medium').id==='Xenova/whisper-medium.en','medium checkpoint');
assert(getModel('medium').heavy,'medium warning');
assert(getModel('medium').parameters>getModel('small').parameters,'capacity order');
for(const x of ['large','constructor','__proto__',null]){let rejected=false;try{getModel(x)}catch{rejected=true}assert(rejected,'reject invalid key')}
console.log('10 STT model checks passed');
