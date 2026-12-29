const pairs={
 radar:[0,1,['Optical image','光学影像'],['SAR image','SAR 影像']],
 cloud:[3,4,['EM simulation','电磁仿真点云'],['TomoSAR point cloud','TomoSAR 点云']]
};
const display=q('#compare'),front=q('#front'),back=q('#back'),cut=q('#cut');
let mode='radar',seq=0;
function slide(n){
 cut.value=n;display.style.setProperty('--pos',cut.value+'%');
 q('.distance').style.visibility=cut.value<19?'hidden':'visible';
 const x=display.clientWidth*Number(cut.value)/100;
 for (const tag of [q('#before'),q('#after')]){
  const room=tag.id==='before'?x:display.clientWidth-x;
  tag.style.visibility=room<tag.offsetWidth+tag.parentElement.offsetLeft+3?'hidden':'visible';
 }
}
q('#extent').onclick=()=>{
 const full=display.classList.toggle('entire');
 q('#extent').setAttribute('aria-pressed',full);
};
function mid(){slide(50)}
if('ResizeObserver' in window)new ResizeObserver(()=>slide(cut.value)).observe(display);
cut.oninput=()=>slide(+cut.value);q('#mid').onclick=mid;

function label(){
 q('.switcher').setAttribute('aria-label',tr('Comparison type','对照类型'));
 const row=pairs[mode];
 q('#material').textContent=mode==='radar'
  ?tr('Tokyo, Japan · Optical and simulated SAR imagery','日本东京 · 光学影像与仿真 SAR 影像')
  :tr('Tokyo, Japan · Simulated and reconstructed point clouds','日本东京 · 电磁仿真与 TomoSAR 重建点云');
 front.alt=q('#before').textContent=tr(...row[2]);
 back.alt=q('#after').textContent=tr(...row[3]);
 slide(cut.value);
 q('#cap').textContent=tr('Drag to compare','拖动分界线对照');
}
async function pair(next){
 const token=++seq;
 const urls=pairs[next].slice(0,2).map(n=>asset('tokyo'+n+'.webp'));
 const imgs=urls.map(u=>{const im=new Image();im.src=u;return im});
 try{await Promise.all(imgs.map(im=>im.decode()))}
 catch{if(token===seq)q('#cap').textContent=tr('Image unavailable. Select again to retry.','图像加载失败，请重新选择。');return}
 if(token!==seq)return;
 mode=next;
 all('button[data-mode]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.mode===mode));
 display.dataset.mode=mode;q('.media').dataset.mode=mode;
 q('#extent').hidden=mode!=='radar';
 front.src=urls[0];back.src=urls[1];label();mid();
 if(!reduced.matches)q('#pair').animate([{opacity:.4},{opacity:1}],{duration:250})
}
all('button[data-mode]').forEach(b=>b.onclick=()=>pair(b.dataset.mode));

const flight=q('#flight'),play=q('#playFlight');
let playing=!reduced.matches,inView=true;
flight.muted=true;
flight.addEventListener("playing",()=>flight.classList.add("ready"));
function playLabel(){
 const label=playing?tr('Pause flyover','暂停飞行'):tr('Play flyover','播放飞行');
 play.setAttribute('aria-label',label);play.title=label;
 q('#playIcon').setAttribute('d',playing?'M9 6v12M15 6v12':'M8 5l11 7-11 7z');
}
function syncFlight(){
 playLabel();
 if(!playing||document.hidden||!inView||modal.open||q('#plate').open){flight.pause();return}
 if(!flight.src)flight.src=asset('taipo.mp4');
 flight.play().catch(e=>{if(e.name!=='AbortError'){playing=false;playLabel()}});
}
flight.addEventListener('error',()=>{flight.hidden=play.hidden=true});
play.onclick=()=>{playing=!playing;syncFlight()};
if('IntersectionObserver' in window)new IntersectionObserver(([entry])=>{inView=entry.isIntersecting;syncFlight()}).observe(q('.hero'));
else syncFlight();
const dialogObserver=new MutationObserver(syncFlight);
for(const el of [modal,q('#plate')])dialogObserver.observe(el,{attributes:true,attributeFilter:['open']});
document.addEventListener('visibilitychange',syncFlight);
reduced.addEventListener('change',e=>{playing=!e.matches;syncFlight()});
function locale(cn){
 zh=cn;document.documentElement.lang=zh?'zh-CN':'en';
 all('[data-zh]').forEach(el=>{if(!el.dataset.en)el.dataset.en=el.innerHTML;el.innerHTML=zh?el.dataset.zh:el.dataset.en});
 for(const [id,en,cn] of [['homepose','Reset view','复位视角'],['settings','Layers','图层'],['rotate','Rotate 90°','旋转 90°'],['plus','Zoom in','放大'],['minus','Zoom out','缩小']]){
  const button=q('#'+id);
  button.title=tr(en,cn);button.setAttribute('aria-label',button.title)
 }
 q('#space .tabs').setAttribute('aria-label',tr('View','视图'));
 q('#cut').setAttribute('aria-label',tr('Comparison divider','对照分界线'));
 q('#language').textContent=tr('中文','EN');
 q('#lang').title=tr('切换到中文','Switch to English');
 document.title=tr('TomoCity · Urban TomoSAR','TomoCity · 城区 TomoSAR 仿真');
 for(let [s,en,cn] of [['#hamburger','Menu','菜单'],['#lang','中文 EN · Switch to Chinese','中文 EN · 切换至英文'],['#city','Interactive point cloud','交互点云'],['#mid','Center','居中'],['#space','TomoCity Demo','TomoCity 交互演示']])q(s).setAttribute('aria-label',tr(en,cn));
 q('.cityModel img').alt=tr('Explore Tai Po in 3D','查看香港大埔三维模型');
 q('.world img').alt=tr('Global building volume','全球建筑体积分布');
 q('#dismiss').setAttribute('aria-label',tr('Close','关闭'));
 if(modal.open)refresh();playLabel();label()
}
function menu(on){q('nav').classList.toggle('open',on);q('#hamburger').setAttribute('aria-expanded',on)}
q('#language').onclick=q('#lang').onclick=()=>{
 locale(!zh);try{localStorage.setItem('tomocity.language',zh?'zh':'en')}catch{}
};
q('#hamburger').onclick=()=>menu(!q('nav').classList.contains('open'));
q('nav').onclick=()=>menu(false);addEventListener('keydown',e=>{if(e.key==='Escape')menu(false)});
let preferred;try{preferred=localStorage.getItem('tomocity.language')}catch{}
locale(location.search.includes('zh')||(!location.search.includes('en')&&(preferred?preferred==='zh':navigator.language.startsWith('zh'))));pair(mode);
q('#dismiss').onclick=()=>q('#plate').close();
q('#plate').onclick=e=>{if(e.target===q('#plate'))q('#plate').close()};

q('#viewWorld').onclick=()=>{const i=q('.world img');q('#plate img').src=i.src;q('#plate img').alt=i.alt;q('#plate').showModal()};

// Replay on every entry, including jumps from the navigation and fast scrolling.
const groups=all('.intro,.section h2,.section .lead,.switcher,.media,.world,#team > .wrap');
let scrollFrame=0;
function paintScroll(){
 scrollFrame=0;
 if(reduced.matches)return;
 const top=scrollY,bottom=top+innerHeight;
 const edges=groups.map(el=>{
  let y=0;
  for(let node=el;node;node=node.offsetParent)y+=node.offsetTop;
  return [y+el.offsetHeight-top,bottom-y]
 });
 groups.forEach((el,i)=>{
  const [above,below]=edges[i];
  const distance=Math.min(above,below);
  // Reset immediately off-screen. A small dead zone prevents flicker near the edge.
  if(distance<=0){
   el.classList.add('offscreen');
   el.classList.remove('entered');
   el.classList.toggle('fromTop',above<below);
  }else if(distance>=Math.min(40,innerHeight*.06)){
   el.classList.remove('offscreen');
   el.classList.add('entered')
  }else if(distance<12){
   el.classList.remove('entered');
   el.classList.toggle('fromTop',above<below)
  }
 })
}
function onPageScroll(){
 if(!scrollFrame&&!reduced.matches)scrollFrame=requestAnimationFrame(paintScroll)
}
function applyMotion(){
 for(const el of groups){
  el.classList.remove('entered','fromTop','offscreen');
  el.classList.toggle('reveal',!reduced.matches)
 }
 // Commit the start state before the first frame, even on a warm cache.
 if(!reduced.matches)void document.body.offsetHeight;
 onPageScroll()
}
applyMotion();
addEventListener('scroll',onPageScroll,{passive:true});
addEventListener('resize',onPageScroll);
addEventListener('pageshow',onPageScroll);
reduced.addEventListener('change',applyMotion);
if('ResizeObserver' in window){
 const layoutWatch=new ResizeObserver(onPageScroll);
 for(const el of [document.body,...groups])layoutWatch.observe(el)
}
