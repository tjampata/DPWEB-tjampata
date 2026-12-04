const $=id=>document.getElementById(id);
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
const fmt=s=>isFinite(s)?Math.floor(s/60)+':'+String(Math.floor(s%60)).padStart(2,'0'):'0:00';
const fHz=f=>f>=1000?(f/1000).toFixed(2)+' kHz':Math.round(f)+' Hz';
const sg=v=>(v>0?'+':'')+v.toFixed(1)+' dB';
const lab=f=>f>=1000?(f/1000)+'k':String(f);
const xOf=f=>Math.log(f/20)/Math.log(1000);

/* ---- Shared Audio Engine ---- */
const ctx=new(window.AudioContext||window.webkitAudioContext)();
const au=$('au');
const src=ctx.createMediaElementSource(au);
const an=ctx.createAnalyser();an.fftSize=4096;an.smoothingTimeConstant=.8;
const vol=ctx.createGain();vol.gain.value=.8;

/* ---- Free EQ (6 points) ---- */
const COL6=['#FF3D81','#FF7A2F','#FFCF33','#25D9A0','#2EC4FF','#9B5CF6'];
const DF6=[60,200,600,2000,6000,14000];
const PRE6=[['แบนราบ',[0,0,0,0,0,0]],['เบสแน่น',[8,5,0,0,0,0]],['เสียงร้องชัด',[-3,-2,0,4,3,1]],['เสียงแหลมใส',[0,0,0,1,4,7]],['ปาร์ตี้',[6,3,-3,-2,3,6]]];
const pts=DF6.map(f=>({f,g:0,q:1}));
const fl6=pts.map(()=>{const b=ctx.createBiquadFilter();b.type='peaking';return b});
let sel=2,drag6=-1;

/* ---- 10-Band Fixed EQ ---- */
const F10=[32,64,125,250,500,1000,2000,4000,8000,16000];
const COL10=['#FF3D81','#FF5A5F','#FF7A2F','#FFA62B','#FFCF33','#B6E64C','#25D9A0','#2EC4FF','#6C8CFF','#9B5CF6'];
const PRE10=[['แบนราบ',[0,0,0,0,0,0,0,0,0,0]],['เบสแน่น',[8,7,5,2,0,0,0,0,0,0]],['เสียงร้องชัด',[-3,-2,-1,0,2,4,4,2,0,-1]],['เสียงแหลมใส',[0,0,0,0,0,1,3,5,6,7]],['ปาร์ตี้',[6,5,2,0,-2,-2,0,2,5,6]]];
const gv10=Array(F10.length).fill(0);
const fl10=F10.map((f,i)=>{const b=ctx.createBiquadFilter();b.type=i===0?'lowshelf':i===F10.length-1?'highshelf':'peaking';b.frequency.value=f;b.Q.value=1.41;b.gain.value=0;return b});

let mode='free'; // 'free' | 'band'
let bypass=false;

function wireGraph(){
  src.disconnect();
  fl6.forEach(b=>b.disconnect());
  fl10.forEach(b=>b.disconnect());
  an.disconnect();

  const activeFilters=mode==='free'?fl6:fl10;
  let head=src;
  activeFilters.forEach(b=>{head.connect(b);head=b});
  head.connect(an);
  an.connect(vol);
  vol.connect(ctx.destination);

  if(mode==='free')pts.forEach((_,i)=>apply6(i));
  else F10.forEach((_,i)=>apply10(i));
}

function apply6(i){
  const p=pts[i],b=fl6[i],t=ctx.currentTime;
  b.frequency.setTargetAtTime(p.f,t,.01);
  b.gain.setTargetAtTime(bypass?0:p.g,t,.01);
  b.Q.setTargetAtTime(p.q,t,.01);
}
function apply10(i){
  fl10[i].gain.setTargetAtTime(bypass?0:gv10[i],ctx.currentTime,.02);
}

/* ---- Mode Switching ---- */
function setMode(next){
  mode=next;
  const isFree=mode==='free';
  $('tab-free').setAttribute('aria-selected',isFree);
  $('tab-band').setAttribute('aria-selected',!isFree);
  $('panel-free').classList.toggle('hidden',!isFree);
  $('panel-band').classList.toggle('hidden',isFree);
  wireGraph();
  renderPresets();
  if(isFree)size6();else size10();
}
$('tab-free').onclick=()=>setMode('free');
$('tab-band').onclick=()=>setMode('band');

/* ---- Free EQ Controls ---- */
function sync6(){
  const p=pts[sel];
  $('rf').textContent=fHz(p.f);$('rg').textContent=sg(p.g);$('rq').textContent='Q '+p.q.toFixed(1);
  $('fs').value=Math.log(p.f/20)/Math.log(1000)*1000;$('gs').value=p.g;$('qs').value=p.q;
  document.querySelectorAll('.pt').forEach((b,i)=>b.setAttribute('aria-pressed',i===sel));
}
function select6(i){sel=i;sync6()}
pts.forEach((_,i)=>{
  const b=document.createElement('button');b.className='pt';b.textContent=i+1;
  b.style.setProperty('--c',COL6[i]);b.setAttribute('aria-label','จุดอีคิวที่ '+(i+1));
  b.onclick=()=>select6(i);$('pts').appendChild(b);
});
$('fs').oninput=e=>{pts[sel].f=20*Math.pow(1000,+e.target.value/1000);apply6(sel);sync6()};
$('gs').oninput=e=>{pts[sel].g=+e.target.value;apply6(sel);sync6()};
$('qs').oninput=e=>{pts[sel].q=+e.target.value;apply6(sel);sync6()};
sync6();

/* ---- 10-Band Controls ---- */
function setGain10(i,v){
  gv10[i]=v;
  $('v'+i).textContent=(v>0?'+':'')+v;
  $('s'+i).value=v;
  apply10(i);
}
F10.forEach((f,i)=>{
  const d=document.createElement('div');d.className='band';
  d.innerHTML='<output id="v'+i+'">0</output><input id="s'+i+'" type="range" min="-12" max="12" step="0.5" value="0" aria-label="'+lab(f)+' Hz" style="accent-color:'+COL10[i]+'"><label>'+lab(f)+'</label>';
  $('eq').appendChild(d);
  const s=d.querySelector('input');
  s.oninput=()=>setGain10(i,+s.value);
  s.ondblclick=()=>setGain10(i,0);
});

/* ---- Shared Presets & Bypass ---- */
function renderPresets(){
  $('pre').innerHTML='<b>ชุดเสียง</b>';
  const list=mode==='free'?PRE6:PRE10;
  list.forEach(([n,v])=>{
    const b=document.createElement('button');b.className='btn ghost';b.textContent=n;
    b.onclick=()=>{
      if(mode==='free'){
        pts.forEach((p,i)=>{p.f=DF6[i];p.g=v[i];p.q=1;apply6(i)});
        sync6();
      }else{
        v.forEach((x,i)=>setGain10(i,x));
      }
    };
    $('pre').appendChild(b);
  });
  const bp=document.createElement('button');
  bp.className='btn ghost';
  bp.setAttribute('aria-pressed',String(bypass));
  bp.textContent=bypass?'อีคิวปิดอยู่ (กดเพื่อเปิด)':'ปิดอีคิว (เทียบเสียงเดิม)';
  bp.onclick=()=>{
    bypass=!bypass;
    renderPresets();
    if(mode==='free')pts.forEach((_,i)=>apply6(i));
    else F10.forEach((_,i)=>apply10(i));
  };
  $('pre').appendChild(bp);
}

/* ---- Player ---- */
function msg(t){$('msg').textContent=t||''}
let objUrl=null;
function load(f){
  if(!f)return;
  if(!(f.type.startsWith('audio')||/\.(mp3|wav|m4a|aac|ogg|oga|flac|opus|weba)$/i.test(f.name))){msg('ไฟล์นี้ไม่ใช่ไฟล์เสียง ลองไฟล์ .mp3 .wav .m4a .ogg หรือ .flac');return}
  if(objUrl)URL.revokeObjectURL(objUrl);
  objUrl=URL.createObjectURL(f);au.src=objUrl;msg('');
  $('name').textContent=f.name;
  ctx.resume();au.play().catch(()=>{});
}
$('pick').onclick=()=>$('file').click();
$('file').onchange=e=>load(e.target.files[0]);
$('pp').onclick=()=>{
  if(!au.src){$('file').click();return}
  ctx.resume();au.paused?au.play():au.pause();
};
au.onplay=au.onpause=()=>{
  const p=!au.paused;
  $('ppi').setAttribute('d',p?'M6 5h4v14H6zM14 5h4v14h-4z':'M8 5v14l11-7z');
  $('pp').setAttribute('aria-label',p?'หยุดชั่วคราว':'เล่น');
};
au.onloadedmetadata=()=>{$('dur').textContent=fmt(au.duration)};
let seeking=false;
au.ontimeupdate=()=>{if(!seeking)$('seek').value=au.duration?au.currentTime/au.duration*1000:0;$('cur').textContent=fmt(au.currentTime)};
au.onerror=()=>msg('เบราว์เซอร์เปิดไฟล์นี้ไม่ได้ ลองแปลงเป็น .mp3 หรือ .wav');
$('seek').oninput=e=>{seeking=true;if(au.duration)au.currentTime=e.target.value/1000*au.duration};
$('seek').onchange=()=>{seeking=false};
$('vol').oninput=e=>{vol.gain.value=+e.target.value};

const dz=$('drop');
['dragenter','dragover'].forEach(t=>document.addEventListener(t,e=>{e.preventDefault();dz.classList.add('over')}));
['dragleave','drop'].forEach(t=>document.addEventListener(t,e=>{e.preventDefault();dz.classList.remove('over')}));
document.addEventListener('drop',e=>load(e.dataTransfer.files[0]));

/* ---- Canvas 1: Free Graph ---- */
const cv6=$('cv-free'),g6=cv6.getContext('2d');
let W6,H6,PH6,mid6,sc6,fr6,mag6,ph6,tot6,grad6;
const data=new Uint8Array(an.frequencyBinCount);
const X6=f=>xOf(f)*(W6-1), Y6=gn=>mid6-gn*sc6;
const fromX6=x=>20*Math.pow(1000,clamp(x,0,W6-1)/(W6-1));
const fromY6=y=>clamp((mid6-y)/sc6,-15,15);
const dB=m=>20*Math.log10(m||1e-6);

function size6(){
  if(!cv6.clientWidth)return;
  const d=window.devicePixelRatio||1;
  W6=cv6.clientWidth;H6=cv6.clientHeight;cv6.width=W6*d;cv6.height=H6*d;g6.setTransform(d,0,0,d,0,0);
  PH6=H6-18;mid6=PH6/2;sc6=mid6*.9/15;
  fr6=new Float32Array(W6);mag6=new Float32Array(W6);ph6=new Float32Array(W6);tot6=new Float32Array(W6);
  for(let x=0;x<W6;x++)fr6[x]=20*Math.pow(1000,x/(W6-1));
  grad6=g6.createLinearGradient(0,0,W6,0);
  COL6.forEach((c,i)=>grad6.addColorStop(i/(COL6.length-1),c));
}

function draw6(){
  if(!W6)return;
  g6.clearRect(0,0,W6,H6);
  g6.font='11px Prompt,sans-serif';
  [20,50,100,200,500,1000,2000,5000,10000,20000].forEach(f=>{
    const x=X6(f);
    g6.strokeStyle='rgba(185,173,242,.18)';g6.beginPath();g6.moveTo(x,0);g6.lineTo(x,PH6);g6.stroke();
    g6.fillStyle='#B9ADF2';g6.textAlign=f===20?'left':f===20000?'right':'center';
    g6.fillText(f>=1000?(f/1000)+'k':f,x,H6-4);
  });
  g6.textAlign='left';
  [-12,-6,6,12].forEach(v=>{g6.strokeStyle='rgba(185,173,242,.1)';g6.beginPath();g6.moveTo(0,Y6(v));g6.lineTo(W6,Y6(v));g6.stroke();g6.fillStyle='#B9ADF2';g6.fillText((v>0?'+':'')+v,4,Y6(v)-3)});
  g6.strokeStyle='rgba(185,173,242,.4)';g6.setLineDash([4,4]);g6.beginPath();g6.moveTo(0,mid6);g6.lineTo(W6,mid6);g6.stroke();g6.setLineDash([]);
  g6.fillStyle='#B9ADF2';g6.fillText('0 dB',4,mid6-3);

  an.getByteFrequencyData(data);
  const N=data.length,nyq=ctx.sampleRate/2;
  g6.fillStyle=grad6;g6.globalAlpha=.55;
  for(let x=0;x<W6;x+=3){
    const b=Math.min(N-1,Math.round(fr6[x]/nyq*N));
    const h=data[b]/255*PH6;
    g6.fillRect(x,PH6-h,2,h);
  }

  tot6.fill(1);
  fl6.forEach((f,i)=>{
    f.getFrequencyResponse(fr6,mag6,ph6);
    g6.fillStyle=COL6[i];g6.globalAlpha=i===sel?.28:.12;
    g6.beginPath();g6.moveTo(0,mid6);
    for(let x=0;x<W6;x++){tot6[x]*=mag6[x];g6.lineTo(x,mid6-clamp(dB(mag6[x]),-15,15)*sc6)}
    g6.lineTo(W6-1,mid6);g6.closePath();g6.fill();
  });
  g6.globalAlpha=1;
  g6.strokeStyle='#FFCF33';g6.lineWidth=3;g6.lineJoin='round';g6.beginPath();
  for(let x=0;x<W6;x++){const y=mid6-clamp(dB(tot6[x]),-15,15)*sc6;x?g6.lineTo(x,y):g6.moveTo(x,y)}
  g6.stroke();g6.lineWidth=1;

  pts.forEach((p,i)=>{
    const x=X6(p.f),y=Y6(p.g),s=i===sel;
    if(s){g6.strokeStyle='rgba(255,255,255,.35)';g6.setLineDash([3,4]);g6.beginPath();g6.moveTo(x,0);g6.lineTo(x,PH6);g6.stroke();g6.setLineDash([])}
    g6.beginPath();g6.arc(x,y,s?12:9,0,7);g6.fillStyle=COL6[i];g6.fill();
    g6.lineWidth=3;g6.strokeStyle=s?'#fff':'#1E1450';g6.stroke();g6.lineWidth=1;
    g6.fillStyle='#1E1450';g6.font='700 12px Prompt,sans-serif';g6.textAlign='center';g6.fillText(i+1,x,y+4);
    if(s){g6.fillStyle='#fff';g6.font='600 12px Prompt,sans-serif';g6.fillText('Q '+p.q.toFixed(1),x,Math.max(12,y-18))}
  });
}

const pos6=e=>{const r=cv6.getBoundingClientRect();return[e.clientX-r.left,e.clientY-r.top]};
function hit6(x,y){
  let b=-1,d=1e9;
  pts.forEach((p,i)=>{const dd=Math.hypot(X6(p.f)-x,Y6(p.g)-y);if(dd<d){d=dd;b=i}});
  return d<=18?b:-1;
}
function move6(i,x,y){const p=pts[i];p.f=fromX6(x);p.g=Math.round(fromY6(y)*10)/10;apply6(i);sync6()}
cv6.addEventListener('pointerdown',e=>{
  const [x,y]=pos6(e);let i=hit6(x,y);
  if(i<0){let d=1e9;pts.forEach((p,k)=>{const dd=Math.abs(X6(p.f)-x);if(dd<d){d=dd;i=k}});move6(i,x,y)}
  select6(i);drag6=i;cv6.focus({preventScroll:true});cv6.setPointerCapture(e.pointerId);cv6.style.cursor='grabbing';
});
cv6.addEventListener('pointermove',e=>{
  const [x,y]=pos6(e);
  if(drag6>=0)move6(drag6,x,y);else cv6.style.cursor=hit6(x,y)>=0?'grab':'crosshair';
});
const end6=()=>{drag6=-1;cv6.style.cursor='crosshair'};
cv6.addEventListener('pointerup',end6);cv6.addEventListener('pointercancel',end6);
cv6.addEventListener('dblclick',e=>{const [x,y]=pos6(e),i=hit6(x,y);if(i>=0){pts[i].g=0;apply6(i);select6(i)}});
cv6.addEventListener('wheel',e=>{
  e.preventDefault();
  const [x,y]=pos6(e);let i=hit6(x,y);if(i<0)i=sel;
  const p=pts[i];p.q=Math.round(clamp(p.q*(e.deltaY<0?1/1.15:1.15),.3,12)*100)/100;
  apply6(i);select6(i);
},{passive:false});
cv6.addEventListener('keydown',e=>{
  const p=pts[sel];let ok=true;
  if(e.key==='ArrowLeft')p.f=clamp(p.f/1.06,20,20000);
  else if(e.key==='ArrowRight')p.f=clamp(p.f*1.06,20,20000);
  else if(e.key==='ArrowUp')p.g=clamp(p.g+.5,-15,15);
  else if(e.key==='ArrowDown')p.g=clamp(p.g-.5,-15,15);
  else if(e.key==='+'||e.key==='=')p.q=clamp(p.q*1.15,.3,12);
  else if(e.key==='-')p.q=clamp(p.q/1.15,.3,12);
  else if(/^[1-6]$/.test(e.key))select6(+e.key-1);
  else ok=false;
  if(ok){e.preventDefault();apply6(sel);sync6()}
});

/* ---- Canvas 2: 10-Band Visualizer ---- */
const cv10=$('cv-band'),g10=cv10.getContext('2d');
let W10,H10,fr10,mag10,ph10,tot10,grad10;
function size10(){
  if(!cv10.clientWidth)return;
  const d=window.devicePixelRatio||1;
  W10=cv10.clientWidth;H10=cv10.clientHeight;cv10.width=W10*d;cv10.height=H10*d;g10.setTransform(d,0,0,d,0,0);
  fr10=new Float32Array(W10);mag10=new Float32Array(W10);ph10=new Float32Array(W10);tot10=new Float32Array(W10);
  for(let x=0;x<W10;x++)fr10[x]=20*Math.pow(1000,x/(W10-1));
  grad10=g10.createLinearGradient(0,0,W10,0);
  F10.forEach((f,i)=>grad10.addColorStop(Math.min(1,Math.max(0,xOf(f))),COL10[i]));
}
function draw10(){
  if(!W10)return;
  g10.clearRect(0,0,W10,H10);
  g10.font='11px Prompt,sans-serif';
  [20,50,100,200,500,1000,2000,5000,10000,20000].forEach(f=>{
    const x=xOf(f)*(W10-1);
    g10.strokeStyle='rgba(185,173,242,.18)';g10.beginPath();g10.moveTo(x,0);g10.lineTo(x,H10-18);g10.stroke();
    g10.fillStyle='#B9ADF2';g10.textAlign=f===20?'left':f===20000?'right':'center';
    g10.fillText(f>=1000?(f/1000)+'k':f,x,H10-4);
  });
  const mid=(H10-18)/2,sc=mid*.9/15;
  g10.strokeStyle='rgba(185,173,242,.35)';g10.setLineDash([4,4]);g10.beginPath();g10.moveTo(0,mid);g10.lineTo(W10,mid);g10.stroke();g10.setLineDash([]);
  g10.fillStyle='#B9ADF2';g10.textAlign='left';g10.fillText('0 dB',4,mid-4);
  g10.fillText('+12',4,mid-12*sc-3);g10.fillText('-12',4,mid+12*sc+11);

  an.getByteFrequencyData(data);
  const N=data.length,nyq=ctx.sampleRate/2;
  g10.fillStyle=grad10;g10.globalAlpha=.75;
  for(let x=0;x<W10;x+=3){
    const b=Math.min(N-1,Math.round(fr10[x]/nyq*N));
    const h=data[b]/255*(H10-18);
    g10.fillRect(x,H10-18-h,2,h);
  }
  g10.globalAlpha=1;

  tot10.fill(1);
  fl10.forEach(f=>{f.getFrequencyResponse(fr10,mag10,ph10);for(let x=0;x<W10;x++)tot10[x]*=mag10[x]});
  g10.strokeStyle='#FFCF33';g10.lineWidth=3;g10.lineJoin='round';g10.beginPath();
  for(let x=0;x<W10;x++){
    const db=20*Math.log10(tot10[x]||1e-6);
    const y=mid-Math.max(-15,Math.min(15,db))*sc;
    x?g10.lineTo(x,y):g10.moveTo(x,y);
  }
  g10.stroke();g10.lineWidth=1;
}

function loop(){
  if(mode==='free')draw6();else draw10();
  requestAnimationFrame(loop);
}

wireGraph();
renderPresets();
size6();size10();
window.addEventListener('resize',()=>{size6();size10()});
requestAnimationFrame(loop);
