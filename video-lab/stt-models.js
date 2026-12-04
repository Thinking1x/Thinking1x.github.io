// All options are English-only models. Size of actual downloads varies with runtime assets and cache.
export const MODELS=Object.freeze({
 tiny:Object.freeze({id:'Xenova/whisper-tiny.en',name:'Whisper Tiny English',parameters:39,heavy:false}),
 base:Object.freeze({id:'Xenova/whisper-base.en',name:'Whisper Base English',parameters:74,heavy:false}),
 small:Object.freeze({id:'Xenova/whisper-small.en',name:'Whisper Small English',parameters:244,heavy:false}),
 medium:Object.freeze({id:'Xenova/whisper-medium.en',name:'Whisper Medium English',parameters:769,heavy:true})
});
export function getModel(key){if(typeof key!=='string'||!Object.hasOwn(MODELS,key))throw Error('Unknown English transcription model');return MODELS[key]}
