// English-only checkpoints plus multilingual Large checkpoints forced to English. Sizes are approximate q8 weights, excluding auxiliary files.
export const MODELS=Object.freeze({
 tiny:Object.freeze({id:'Xenova/whisper-tiny.en',name:'Whisper Tiny English',parameters:39,heavy:false}),
 base:Object.freeze({id:'Xenova/whisper-base.en',name:'Whisper Base English',parameters:74,heavy:false}),
 small:Object.freeze({id:'Xenova/whisper-small.en',name:'Whisper Small English',parameters:244,heavy:false}),
 medium:Object.freeze({id:'Xenova/whisper-medium.en',name:'Whisper Medium English',parameters:769,heavy:true,download:'~780 MB'}),
 turbo:Object.freeze({id:'onnx-community/whisper-large-v3-turbo',name:'Whisper Large V3 Turbo (English)',parameters:809,heavy:true,multilingual:true,download:'~1.09 GB'}),
 large:Object.freeze({id:'onnx-community/whisper-large-v3-ONNX',name:'Whisper Large V3 (English)',parameters:1550,heavy:true,multilingual:true,download:'~1.83 GB'})
});
export function getModel(key){if(typeof key!=='string'||!Object.hasOwn(MODELS,key))throw Error('Unknown English transcription model');return MODELS[key]}

export function recognitionOptions(key){const m=getModel(key);return {chunk_length_s:30,stride_length_s:5,return_timestamps:true,...(m.multilingual?{language:'english',task:'transcribe'}:{})}}

// This is a local UI safety gate, not authentication or a paid entitlement.
export function availableModelKeys(unlocked=false){return Object.keys(MODELS).filter(k=>unlocked||!MODELS[k].heavy)}
