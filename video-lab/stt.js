import {getModel,availableModelKeys} from './stt-models.js';
import {normalizeChunks,validateCues,toSRT,toVTT} from './stt-core.js';
export function initSTT(){
 const $=id=>document.getElementById(id),l=(a,b)=>document.documentElement.lang==='vi'?b:a;
 const el=(tag,cls,txt)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(txt!==undefined)e.textContent=txt;return e};
 const video=$('sttVideo'),audio=$('sttAudio');let file=null,url=null,player=audio,worker=null,run=0,busy=false,duration=0,rows=[],rawText='',omitted=0;
 const status=msg=>$('sttStatus').textContent=msg,progress=$('sttProgress');
 let advancedUnlocked=false;
 function updateUnlock(){const btn=$('sttUnlock');btn.disabled=busy;btn.setAttribute('aria-pressed',String(advancedUnlocked));btn.textContent=advancedUnlocked?l('Lock advanced models','Khóa mô hình nâng cao'):l('Unlock advanced models','Mở khóa mô hình nâng cao');$('sttUnlockInfo').textContent=advancedUnlocked?l('Medium and both Large models are available. Model files download only when transcription starts.','Đã mở Medium và hai mô hình Large. Chỉ tải khi bắt đầu nhận dạng.'):l('Free to unlock. Medium, Large V3 Turbo and Large V3 require substantial memory and large downloads.','Mở khóa miễn phí. Medium, Large V3 Turbo và Large V3 cần nhiều bộ nhớ và tải dữ liệu lớn.')}
 $('sttUnlock').onclick=()=>{if(busy)return;const select=$('sttModel');if(!advancedUnlocked){advancedUnlocked=true;select.append($('sttAdvancedOptions').content.cloneNode(true));for(const opt of select.options){if(opt.dataset.en)opt.textContent=l(opt.dataset.en,opt.dataset.vi)}}else{advancedUnlocked=false;if(getModel(select.value).heavy)select.value='small';for(const opt of [...select.options])if(getModel(opt.value).heavy)opt.remove()}update()};
 function modelInfo(){const m=getModel($('sttModel').value);const hints={tiny:l('Fastest, suitable for modest devices.','Nhanh nhất, phù hợp thiết bị yếu.'),base:l('Balanced speed and accuracy for everyday captions.','Cân bằng tốc độ và độ chính xác.'),small:l('Recommended for desktop accuracy; roughly 250 MB of quantized weights before runtime assets.','Khuyến nghị trên máy tính; khoảng 250 MB trọng số lượng tử hóa, chưa gồm runtime.'),medium:l('Highest-capacity English-only Whisper option here. Roughly 780 MB of quantized weights, plus runtime and substantial memory. Desktop only recommended.','Whisper chỉ tiếng Anh lớn nhất tại đây. Khoảng 780 MB trọng số, cộng runtime và bộ nhớ đáng kể. Khuyến nghị dùng máy tính.'),turbo:l('Faster Large-family decoder; English forced. About 1.09 GB of q8 weights. Powerful desktop recommended.','Bộ giải mã Large nhanh hơn; cố định tiếng Anh. Khoảng 1,09 GB trọng số q8. Khuyến nghị máy tính mạnh.'),large:l('Full Large V3; English forced. About 1.83 GB of q8 weights. High memory usage, powerful desktop only recommended.','Large V3 đầy đủ; cố định tiếng Anh. Khoảng 1,83 GB trọng số q8. Cần nhiều bộ nhớ, khuyến nghị máy tính mạnh.')};$('sttModelInfo').textContent=m.parameters+'M · '+hints[$('sttModel').value];$('sttModelInfo').classList.toggle('stt-heavy',m.heavy)}
 $('sttModel').onchange=modelInfo;
 function releaseMedia(){for(const p of [video,audio]){p.pause();p.removeAttribute('src');p.load();p.hidden=true}if(url)URL.revokeObjectURL(url);url=null}
 function stop(){run++;worker?.terminate();worker=null;busy=false;update()}
 function update(){
  modelInfo();updateUnlock();$('sttRun').disabled=!file||busy;$('sttCancel').disabled=!busy&&!worker;$('sttModel').disabled=busy;
  $('sttCount').textContent=rows.length;$('sttDuration').textContent=duration?duration.toFixed(1)+'s':'—';
  $('sttAdd').disabled=busy||!duration;$('sttSort').disabled=busy||!rows.length;
  const error=validateCues(rows,duration);
  $('sttSRT').disabled=$('sttVTT').disabled=busy||!!error;$('sttTXT').disabled=busy||(!rows.length&&!rawText);
  const messages={empty:l('No subtitles yet.','Chưa có phụ đề.'),text:l('Fill every subtitle text.','Điền nội dung từng đoạn.'),timing:l('Correct missing or invalid start/end times before export.','Sửa thời gian thiếu hoặc không hợp lệ trước khi xuất.'),overlap:l('Resolve overlapping or out-of-order cues before export.','Sửa đoạn chồng lấn hoặc sai thứ tự trước khi xuất.')};
  $('sttValidation').textContent=(error?messages[error]:l('Subtitles ready for export; review recognition and timing.','Có thể xuất phụ đề; kiểm tra nội dung và thời gian.'))+(omitted?' · '+l(omitted+' model segments lacked a valid start and were omitted; inspect TXT for missing text.',omitted+' đoạn không có thời gian bắt đầu hợp lệ đã bỏ qua; kiểm tra TXT.'):'');
 }
 function render(){
  const root=$('sttRows');root.replaceChildren();
  for(const [i,r] of rows.entries()){
   const box=el('div','stt-cue'),top=el('div','stt-cue-head'),time=el('div','stt-times'),ta=el('textarea');top.append(el('small','','#'+(i+1)));
   const seek=el('button','',l('Seek','Tua'));seek.disabled=!Number.isFinite(r.start);seek.onclick=()=>{if(Number.isFinite(r.start))try{player.currentTime=r.start}catch{}};const del=el('button','',l('Remove','Xóa'));del.onclick=()=>{rows.splice(i,1);render()};top.append(seek,del);
   for(const [key,name] of [['start',l('Start (s)','Bắt đầu (s)')],['end',l('End (s)','Kết thúc (s)')]]){
    const label=el('label','',name),inp=el('input');inp.type='number';inp.min='0';inp.max=String(duration);inp.step='.001';inp.value=Number.isFinite(r[key])?String(r[key]):'';inp.oninput=()=>{r[key]=inp.value===''?null:Number(inp.value);seek.disabled=!Number.isFinite(r.start);update()};label.append(inp);time.append(label)
   }
   ta.value=r.text;ta.rows=2;ta.lang='en';ta.setAttribute('aria-label',l('Subtitle ','Phụ đề ')+(i+1));ta.oninput=()=>{r.text=ta.value;update()};box.append(top,time,ta);root.append(box);
  }update();
 }
 $('sttFile').onchange=()=>{stop();releaseMedia();rows=[];rawText='';duration=0;omitted=0;progress.value=0;file=$('sttFile').files[0]||null;if(file&&file.size>100*1024*1024){file=null;status(l('File exceeds 100 MB.','Tệp vượt 100 MB.'))}else if(file){url=URL.createObjectURL(file);player=(file.type.startsWith('video/')||/\.(mp4|mov|webm)$/i.test(file.name))?video:audio;player.hidden=false;player.src=url;status(file.name)}render()};
 $('sttRun').onclick=async()=>{
  if(!file||busy)return;const model=$('sttModel').value;if(!availableModelKeys(advancedUnlocked).includes(model)){status(l('Unlock advanced models first.','Mở khóa mô hình nâng cao trước.'));return}const selected=getModel(model);if(selected.heavy&&!confirm(selected.name+' · '+l('Initial weights: ','Trọng số lần đầu: ')+selected.download+' · '+l('Substantial RAM and CPU usage. Model will unload after transcription. Continue?','Tốn nhiều RAM và CPU. Mô hình sẽ được giải phóng sau nhận dạng. Tiếp tục?')))return;if(rows.length&&!confirm(l('Replace the current subtitle edits?','Thay thế phụ đề đã chỉnh?')))return;
  const id=++run,source=file;busy=true;rows=[];rawText='';omitted=0;duration=0;render();progress.value=0;let ctx;
  try{
   status(l('Decoding audio locally…','Đang giải mã âm thanh…'));const AC=window.AudioContext||window.webkitAudioContext;if(!AC)throw Error('Web Audio unavailable');
   try{ctx=new AC({sampleRate:16000})}catch{ctx=new AC()}
   let decoded;try{decoded=await ctx.decodeAudioData(await source.arrayBuffer())}catch{throw Error(l('Cannot decode this file in your browser. Export its audio as WAV/MP3/M4A and try again.','Không giải mã được tệp. Xuất audio WAV/MP3/M4A rồi thử lại.'))}
   if(id!==run)return;if(decoded.duration>600||decoded.duration<=0)throw Error(l('Audio must be between 0 and 10 minutes.','Audio phải dài từ 0 đến 10 phút.'));
   duration=decoded.duration;let mono;
   const Offline=window.OfflineAudioContext||window.webkitOfflineAudioContext;
   if(decoded.sampleRate!==16000&&Offline){const offline=new Offline(1,Math.ceil(duration*16000),16000);const src=offline.createBufferSource();src.buffer=decoded;src.connect(offline.destination);src.start();const resampled=await offline.startRendering();mono=new Float32Array(resampled.getChannelData(0))}
   else if(decoded.sampleRate===16000){mono=new Float32Array(decoded.length);for(let ch=0;ch<decoded.numberOfChannels;ch++){const data=decoded.getChannelData(ch);for(let i=0;i<mono.length;i++)mono[i]+=data[i]/decoded.numberOfChannels}}
   else throw Error('Audio resampling unavailable');
   if(id!==run)return;
   // Avoid running recognition on completely silent audio, but do not claim voice activity detection.
   let peak=0;for(let i=0;i<mono.length;i++)peak=Math.max(peak,Math.abs(mono[i]));if(peak<.0001){busy=false;status(l('Audio is silent. No subtitles generated.','Audio im lặng. Không tạo phụ đề.'));update();return}
   if(!worker)worker=new Worker('./stt-worker.js',{type:'module'});
   worker.onmessage=({data:d})=>{
    if(id!==run)return;
    if(d.stage==='loading'){status(l('Loading ','Đang tải ')+(d.name||selected.name)+'…');progress.removeAttribute('value')}
    if(d.stage==='asset'){status((d.file||'Model asset')+(d.progress==null?'':' · '+Math.round(d.progress)+'%'));if(d.progress!=null)progress.value=Math.max(0,Math.min(100,d.progress))}
    if(d.stage==='transcribing'){progress.removeAttribute('value');status(selected.name+' · '+l('Transcribing on your device…','Đang nhận dạng trên thiết bị…'))}
    if(d.stage==='error'){stop();progress.value=0;status(selected.name+': '+d.error+' · '+l('If loading fails, try a smaller English model. No automatic downgrade.','Nếu tải lỗi, thử mô hình tiếng Anh nhỏ hơn. Không tự hạ cấp.'))}
    if(d.stage==='complete'){busy=false;if(selected.heavy)stop();rawText=d.text||'';const normalized=normalizeChunks(d.chunks,duration);rows=normalized.rows;omitted=normalized.omitted;progress.value=100;status((rows.length?l('Transcription complete. Review all captions.','Nhận dạng xong. Kiểm tra toàn bộ phụ đề.'):l('No usable timed segments. Download TXT if available.','Không có đoạn thời gian hợp lệ. Tải TXT nếu có.'))+(selected.heavy?l(' Model unloaded; cached weights may remain.',' Đã giải phóng mô hình; trọng số có thể còn trong cache.'):''));render()}
   };
   worker.onerror=e=>{if(id===run){stop();progress.value=0;status(e.message||l('Whisper worker failed.','Worker Whisper lỗi.'))}};
   worker.postMessage({samples:mono,model},[mono.buffer]);status(l('Preparing Whisper…','Đang chuẩn bị Whisper…'));progress.removeAttribute('value');
  }catch(e){if(id===run){stop();progress.value=0;status(e.message)}}finally{if(ctx)ctx.close().catch(()=>{})}
 };
 $('sttCancel').onclick=()=>{stop();progress.value=0;status(l('Cancelled / model unloaded. Existing captions retained.','Đã hủy / giải phóng mô hình. Giữ phụ đề đã tạo.'))};
 $('sttAdd').onclick=()=>{if(!duration||busy)return;const start=Math.max(0,Math.min(Math.max(0,duration-.001),Math.round((player.currentTime||0)*1000)/1000));rows.push({start,end:Math.floor(Math.min(duration,start+2)*1000)/1000,text:''});render()};
 $('sttSort').onclick=()=>{rows.sort((a,b)=>(a.start??Infinity)-(b.start??Infinity));render()};
 function save(content,ext,type){const u=URL.createObjectURL(new Blob([content],{type})),a=el('a');a.href=u;a.download=(file?.name.replace(/\.[^.]+$/,'')||'Thinking_Captions')+'_en.'+ext;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),3000)}
 $('sttSRT').onclick=()=>{try{save(toSRT(rows,duration),'srt','text/plain;charset=utf-8')}catch(e){status(e.message)}};
 $('sttVTT').onclick=()=>{try{save(toVTT(rows,duration),'vtt','text/vtt;charset=utf-8')}catch(e){status(e.message)}};
 $('sttTXT').onclick=()=>save(omitted||!rows.length?rawText:rows.map(r=>r.text).join('\n'),'txt','text/plain;charset=utf-8');
 window.addEventListener('video-lab-language',render);window.addEventListener('video-lab-stt-hidden',()=>player.pause());window.addEventListener('pagehide',()=>{stop();releaseMedia();file=null;update()});update();
}
