export const categories=['cpu','gpu','board','ram','storage','psu','cooler','case'];
export const part=(db,k,id)=>db.parts[k].find(p=>p.id===id);
export const psuTarget=(c,g)=>Math.max(g.psu,Math.ceil((c.power+g.power+80)*1.25/50)*50);
export function platform(db,id,d4=false){const c=part(db,'cpu',id);const b=c.socket==='AM4'?'b550':c.socket==='AM5'?'b650':d4?'b760d4':'b760d5';return {cpu:id,board:b,ram:part(db,'board',b).mem.toLowerCase()+'-32',cooler:c.power>=120?'dual':'air',case:'atx'}}
export function check(db,s,d={}){const p=Object.fromEntries(categories.map(k=>[k,part(db,k,s[k])])),a=[];const add=(level,en,vi)=>a.push({level,en,vi});if(categories.some(k=>!p[k])){add('error','Select all parts.','Chọn đủ linh kiện.');return a}
if(p.cpu.socket!==p.board.socket)add('error','CPU and motherboard sockets differ.','Socket CPU và bo mạch không khớp.');
if(!p.cpu.mem.includes(p.board.mem)||p.ram.mem!==p.board.mem)add('error','CPU, motherboard and RAM memory generations must agree.','Thế hệ RAM phải tương thích CPU và bo mạch.');
if(!p.case.forms.includes(p.board.form))add('error','Motherboard class does not fit selected case.','Bo mạch không vừa nhóm kích thước vỏ.');
if(p.psu.watts<psuTarget(p.cpu,p.gpu))add('warning','PSU below conservative planning target of '+psuTarget(p.cpu,p.gpu)+'W.','Nguồn thấp hơn mức dự trù '+psuTarget(p.cpu,p.gpu)+'W.');
if(p.cpu.power>=120&&p.cooler.level<2)add('warning','Verify cooling under sustained CPU load.','Kiểm tra tản nhiệt khi CPU tải kéo dài.');
if(['14600kf','14700k','14900k'].includes(p.cpu.id))add('warning','Verify latest supported BIOS, Intel default power settings and stability guidance.','Kiểm tra BIOS, giới hạn điện mặc định Intel và hướng dẫn ổn định.');
if(p.gpu.brand==='Intel')add('warning','Intel Arc requires a supported Resizable BAR setup for intended performance.','Intel Arc cần cấu hình Resizable BAR phù hợp.');
if(+d.length>0&&+d.clearance>0&&+d.length>+d.clearance)add('error','GPU exceeds entered case clearance.','GPU dài hơn khoảng trống vỏ đã nhập.');
if(+d.length>0&&+d.clearance>0&&+d.length<=+d.clearance)add('info','Entered length fits; verify radiator, slot and cable space.','Chiều dài đã nhập phù hợp; kiểm tra radiator, khe và dây.');
add('info','Exact SKU, BIOS/CPU support, QVL, power connectors, PSU quality, cooling brackets and physical fit remain unverified.','Chưa xác minh SKU, BIOS, QVL, đầu nguồn, chất lượng nguồn, ngàm tản và kích thước thực tế.');return a}
export function recommend(db,s,direction,res,work){const c=part(db,'cpu',s.cpu),g=part(db,'gpu',s.gpu),isGPU=direction==='gpu',desired=res==='4k'?5:res==='1080'?2:4;const target=isGPU?Math.min(desired,c.tier+(res==='4k'?2:0)):Math.max(2,Math.min(5,g.tier+(res==='1080'?1:res==='4k'?-1:0)));return db.parts[direction].map((p,i)=>({p,i,score:100-18*Math.abs(p.tier-target)+(isGPU?(work==='creator'&&p.brand==='NVIDIA'?25:0)+(p.vram>=16&&res!=='1080'?5:0)-(p.brand==='Intel'?4:0):(work==='creator'?Math.min(p.threads,24)*.7:0)+(work==='gaming'&&p.id.includes('x3d')?8:0))})).sort((a,b)=>b.score-a.score||a.i-b.i).slice(0,5).map(x=>x.p)}
export function cost(s,prices){let total=0,missing=[];for(const k of categories){const n=prices[k+':'+s[k]];if(typeof n==='number'&&Number.isFinite(n)&&n>=0)total+=n;else missing.push(k)}return {total,missing}}
