const q=s=>document.querySelector(s),all=s=>Array.from(document.querySelectorAll(s));
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
let zh=false;
const tr=(en,cn)=>zh?cn:en;
const modal=q('#space'),canvas=q('#city'),flat=q('#flat'),aerial=q('#aerialPair'),viewer=q('#viewer');
const cfg={hk:[1180,204,42,35,112]};
const cache={},jobs={},T=THREE;
const key='hk';
let tab='cloud',layer='points',skin=false,auto=true,frame=0,renderer;
let yaw,pitch,angle,zoom,dx,dy,arrival=null,wipe=0;
function stopMotion(){
 arrival=null;cancelAnimationFrame(wipe);wipe=0;
}
function revealPair(){
 if(reduced.matches)return;
 const start=performance.now();
 function move(now){
  const t=Math.min(1,Math.max(0,(now-start)/620));
  q('#aerialCut').value=50+32*(1-t)**3;
  slideAerial();
  wipe=t<1?requestAnimationFrame(move):0;
 }
 move(start)
}
modal.addEventListener('close',stopMotion);
for (const type of ['pointerdown','wheel','keydown'])modal.addEventListener(type,stopMotion,true);
reduced.addEventListener('change',()=>{stopMotion();schedule()});
const camera=new T.OrthographicCamera(-1,1,1,-1,.5,20000);
camera.up.set(0,0,1);
const asset=name=>'assets/'+name;
const raw=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
function loadCity(name){
 if(jobs[name])return;
 jobs[name]=true;
 const tag=document.createElement('script');
 tag.src=asset(name+'.js');tag.onerror=()=>failed(name);document.body.appendChild(tag);
}
function failed(name){
 delete jobs[name];
 if(tab==='cloud')q('#loading').textContent=tr('Reopen the demo to try again.','请重新打开演示再试。');
}
window.cloudReady=async(name,pts,gz)=>{
 try{
 const stream=new Blob([raw(gz)]).stream().pipeThrough(new DecompressionStream('gzip'));
 const arr=new Int16Array(await new Response(stream).arrayBuffer());
 const p=new Int16Array(raw(pts).buffer);
 const colors=new Uint8Array(p.length);
 const ramp=[[38,102,173],[64,167,218],[80,210,207],[167,227,197],[254,219,133],[255,169,82],[252,111,63]];
 for(let i=0;i<p.length;i+=3){
  const s=Math.min(5.999,Math.max(0,p[i+2]/(32*cfg[name][4])*6)),k=Math.floor(s);
  for(let j=0;j<3;j++)colors[i+j]=Math.round(255*Math.pow((ramp[k][j]*(1-s+k)+ramp[k+1][j]*(s-k))/255,2.2))
 }
 const pg=new T.BufferGeometry();
 pg.setAttribute('position',new T.BufferAttribute(Float32Array.from(p,v=>v/32),3));
 pg.setAttribute('color',new T.BufferAttribute(colors,3,true));
 const cloud=new T.Points(pg,new T.PointsMaterial({vertexColors:true,sizeAttenuation:false}));
 const stride=name==='hk'?5:3,N=arr.length/stride,xyz=new Float32Array(N*3),uv=new Float32Array(N*2);
 for(let i=0;i<N;i++){
  for(let c=0;c<3;c++)xyz[3*i+c]=arr[stride*i+c]/32;
  if(stride===5){uv[2*i]=arr[5*i+3]/28672;uv[2*i+1]=1-arr[5*i+4]/28672}
 }
 const geo=new T.BufferGeometry();
 geo.setAttribute('position',new T.BufferAttribute(xyz,3));
 geo.computeVertexNormals();
 const white=new T.MeshStandardMaterial({color:0xeeeff2,side:T.DoubleSide,flatShading:true,polygonOffset:true,polygonOffsetFactor:1,polygonOffsetUnits:3});
 const mesh=new T.Mesh(geo,white);
 let texture;
 if(stride===5){
  geo.setAttribute('uv',new T.BufferAttribute(uv,2));
  const map=await new T.TextureLoader().loadAsync(window.hkAtlas);
  map.colorSpace=T.SRGBColorSpace;
  texture=new T.MeshBasicMaterial({map,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:1,polygonOffsetUnits:3});
 }
 // A ground grid in scene metres, fading at the edge of the model.
 const grid=new T.Mesh(new T.PlaneGeometry(2080,1720),new T.ShaderMaterial({
  transparent:true,depthWrite:false,
  vertexShader:`varying vec2 metres;
    void main(){metres=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`varying vec2 metres;
    void main(){
     vec2 p=metres/50.;
     vec2 width=max(fwidth(p),vec2(0.0001));
     vec2 edges=abs(fract(p-.5)-.5)/width;
     float line=1.-smoothstep(.0,1.,min(edges.x,edges.y));
     float fade=1.-smoothstep(.52,1.,length(metres/vec2(960.,780.)));
     gl_FragColor=vec4(.45,.65,.88,.135*fade*line);
    }`
 }));
 grid.position.z=-3;
 const world=new T.Scene(),light=new T.DirectionalLight(0xfffdf5,2.55);
 light.position.set(-.4,-.7,1);
 world.add(grid,light,new T.HemisphereLight(0xffffff,0x9daabb,1.6),mesh,cloud);
 cache[name]={world,cloud,mesh,white,texture};
 if(key===name&&modal.open){q('#loading').textContent='';schedule()}
 }catch(err){console.error(err);failed(name)}
};
function schedule(){if(!frame)frame=requestAnimationFrame(draw)}
function draw(){
 frame=0;
 if(!modal.open)return;
 if(tab==='images'){fitAerial();return}
 const item=cache[key];if(!item)return;
 if(!renderer){
  try{renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true,preserveDrawingBuffer:true})}
  catch{q('#loading').textContent=tr('Enable WebGL to view the 3D model.','请开启 WebGL 查看三维模型。');return}
 }
 const w=viewer.clientWidth,h=viewer.clientHeight;if(!w||!h)return;
 const d=Math.min(2,devicePixelRatio,2300/w);
 if(canvas.width!==Math.floor(w*d)||canvas.height!==Math.floor(h*d)){
  renderer.setPixelRatio(d);renderer.setSize(w,h,false)
 }
 let ease=0;
 if(arrival!==null&&!reduced.matches){
  const now=performance.now();
  if(!arrival)arrival=now;
  const t=Math.min(1,(now-arrival)/760);
  ease=(1-t)**3;
  if(t<1)schedule();else arrival=null
 }
 const a=(yaw-8*ease)*Math.PI/180,e=(pitch+5*ease)*Math.PI/180;
 const [span,,,z]=cfg[key];
 const fitPortrait=Math.max(752/(w*.94),1070/Math.max(180,h-116));
 const unit=(h>w*1.18?fitPortrait:span/Math.min(w*.95,h*1.32))*(1+.16*ease)/zoom;
 camera.left=(-w/2-dx)*unit;camera.right=(w/2-dx)*unit;
 camera.top=(h/2+dy)*unit;camera.bottom=(-h/2+dy)*unit;
 camera.position.set(4500*Math.sin(a)*Math.cos(e),-4500*Math.cos(a)*Math.cos(e),z+4500*Math.sin(e));
 camera.lookAt(0,0,z);camera.updateProjectionMatrix();
 item.mesh.visible=layer!=='points';
 item.mesh.material=skin&&item.texture?item.texture:item.white;
 item.cloud.visible=layer!=='white';
 item.cloud.material.size=auto?Math.min(2,Math.max(.75,Math.min(w,h*1.5)/805*Math.sqrt(zoom))):+q('#dot').value;
 q('#px').value=item.cloud.material.size.toFixed(1)+' px';
 if(auto)q('#dot').value=item.cloud.material.size;
 renderer.render(item.world,camera)
}
function resetPose(){
 const portrait=viewer.clientHeight>viewer.clientWidth*1.18;
 yaw=portrait?276:cfg[key][1];pitch=portrait?63:cfg[key][2];zoom=1;angle=dx=dy=0;
 q('#aerialCut').value=50;schedule();
}
function updateLayers(){
 all('[data-layer]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.layer===layer));
 q('#skin').setAttribute('aria-pressed',skin);
 q('#auto').setAttribute('aria-pressed',auto);
 q('#size').hidden=tab!=='cloud'||layer==='white';schedule()
}
const tools=q('#tools'),layers=q('#layers'),settings=q('#settings');
function showSettings(open){
 layers.hidden=!open;
 settings.setAttribute('aria-expanded',open);
}
function fitAerial(){
 const orientation=viewer.clientHeight>viewer.clientWidth*1.18?90:0;
 const rotation=(angle+orientation)%360,rotated=rotation%180!==0;
 const ratio=rotated?3/5:5/3;
 const compact=innerWidth<700&&!(innerHeight<=510&&innerWidth>innerHeight);
 const gutter=compact?16:viewer.clientWidth<700?64:94;
 const limitH=viewer.clientHeight-(compact?112:viewer.clientHeight<480?24:48);
 const w=Math.min(viewer.clientWidth-2*gutter,Math.max(100,limitH)*ratio);
 const h=w/ratio;
 aerial.style.width=w+'px';aerial.style.height=h+'px';
 dx=Math.sign(dx)*Math.min(Math.abs(dx),w*(zoom-1)/2);
 dy=Math.sign(dy)*Math.min(Math.abs(dy),h*(zoom-1)/2);
 for(const im of all('#aerialPair img')){
  im.style.width=(rotated?h:w)+'px';im.style.height=(rotated?w:h)+'px';
  im.style.transform='translate(-50%,-50%) translate('+dx+'px,'+dy+'px) rotate('+rotation+'deg) scale('+zoom+')';
 }
 slideAerial()
}
function slideAerial(){
 const range=q('#aerialCut'),x=aerial.clientWidth*range.value/100;
 aerial.style.setProperty('--pos',range.value+'%');
 const names=[];
 all('#aerialPair .tags span').forEach((tag,i)=>{
  const room=i?aerial.clientWidth-x:x;
  tag.style.visibility=room<tag.offsetWidth+tag.parentElement.offsetLeft+3?'hidden':'visible';
  names.push(tag.textContent)
 });
 range.setAttribute('aria-valuetext',names[0]+' '+range.value+'%, '+names[1]+' '+(100-range.value)+'%')
}
q('#aerialCut').oninput=slideAerial;
function refresh(){
 const cloud=tab==='cloud';
 all('[data-tab]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.tab===tab));
 canvas.hidden=settings.hidden=!cloud;
 flat.hidden=q('#rotate').hidden=cloud;
 viewer.dataset.view=tab;
 q('#aerialCut').setAttribute('aria-label',tr('Optical and radar comparison','光学影像与雷达影像对照'));
 q('#loading').textContent='';
 if(cloud&&!cache[key]){
  q('#loading').textContent=tr('Loading Tai Po…','正在加载大埔场景…');loadCity(key)
 }
 updateLayers()
}
function openDemo(model=false,remember=true){
 tab='cloud';layer=model?'white':'points';skin=model;
 showSettings(false);modal.showModal();resetPose();
 // Decode the co-registered pair while the point view is open.
 for(const img of all('#aerialPair img'))img.loading='eager';
 arrival=reduced.matches?null:0;
 refresh();
 if(remember)history.pushState({taiPo:true,model},'');
}
function leaveDemo(){
 if(history.state?.taiPo)history.back();
 else modal.close()
}
addEventListener('popstate',e=>{
 if(e.state?.taiPo&&!modal.open)openDemo(e.state.model,false);
 else if(!e.state?.taiPo&&modal.open)modal.close()
});
if(history.state?.taiPo)history.replaceState(null,'');
for(const el of [q('#launch'),q('#modelLink')]){
 const prepare=()=>{if(!cache[key]&&!navigator.connection?.saveData)loadCity(key)};
 el.addEventListener('pointerenter',prepare,{once:true});
 el.addEventListener('focus',prepare,{once:true})
}
q('#launch').onclick=()=>openDemo();
q('#openModel').onclick=q('#modelLink').onclick=()=>openDemo(true);
q('#returnHome').onclick=leaveDemo;
modal.oncancel=e=>{
 e.preventDefault();
 if(layers.hidden)leaveDemo();
 else{showSettings(false);settings.focus()}
};
settings.onclick=()=>showSettings(layers.hidden);
modal.addEventListener('pointerdown',e=>{
 if(!e.target.closest('#layers,#settings'))showSettings(false)
});
all('[data-tab]').forEach(b=>b.onclick=()=>{
 if(tab===b.dataset.tab)return;
 stopMotion();showSettings(false);tab=b.dataset.tab;resetPose();refresh();
 if(tab==='images'){fitAerial();revealPair()}
 else if(!reduced.matches)canvas.animate([{opacity:.18},{opacity:1}],{duration:260,easing:'ease-out'})
});
all('[data-layer]').forEach(b=>b.onclick=()=>{layer=b.dataset.layer;skin=false;updateLayers()});
q('#skin').onclick=()=>{skin=!skin;if(skin&&layer==='points')layer='white';updateLayers()};
q('#auto').onclick=()=>{auto=true;updateLayers()};q('#dot').oninput=()=>{auto=false;updateLayers()};
q('#homepose').onclick=resetPose;
q('#rotate').onclick=()=>{angle=(angle+90)%360;dx=dy=0;schedule()};
function magnify(v,x=0,y=0){
 const z=Math.min(20,Math.max(tab==='images'?1:.35,zoom*v));dx=x+(dx-x)*z/zoom;dy=y+(dy-y)*z/zoom;zoom=z;if(tab==='images'&&zoom===1)dx=dy=0;schedule()
}
q('#minus').onclick=()=>magnify(.8);q('#plus').onclick=()=>magnify(1.25);
const pointers=new Map();
let pinching=false;
function setDivider(x){
 const box=aerial.getBoundingClientRect();
 q('#aerialCut').value=100*(x-box.left)/box.width;slideAerial()
}
modal.addEventListener("close",()=>pointers.clear());
for(const el of [aerial,canvas]){
 el.oncontextmenu=e=>e.preventDefault();
 el.onwheel=e=>{e.preventDefault();const r=el.getBoundingClientRect();magnify(Math.exp(-e.deltaY*.0015),e.clientX-r.left-r.width/2,e.clientY-r.top-r.height/2)};
 el.ondblclick=resetPose;
 el.onpointerdown=e=>{
  if(el===aerial&&e.button===0&&!e.shiftKey&&e.pointerType!=='touch'){
   pinching=false;setDivider(e.clientX)
  }
  if(el===aerial&&e.pointerType==='touch')pinching=pointers.size>0;
  e.preventDefault();el.setPointerCapture(e.pointerId);pointers.set(e.pointerId,e)
 };
 el.onlostpointercapture=el.onpointerup=el.onpointercancel=e=>{
  const start=pointers.get(e.pointerId);
  if(start&&el===aerial&&e.pointerType==='touch'&&!pinching&&e.type==='pointerup')setDivider(e.clientX);
  pointers.delete(e.pointerId)
 };
 el.onpointermove=e=>{
  const prev=pointers.get(e.pointerId);if(!prev)return;
  const x=e.clientX-prev.clientX,y=e.clientY-prev.clientY;
  const other=[...pointers.values()].find(p=>p.pointerId!==e.pointerId);
  if(other){
   const dist=p=>Math.hypot(p.clientX-other.clientX,p.clientY-other.clientY);
   dx+=x/2;dy+=y/2;magnify(dist(e)/Math.max(1,dist(prev)));
  }else if(tab==='cloud'&&(e.buttons===1||e.pointerType==='touch')&&!e.shiftKey){
   yaw+=x*.3;pitch=Math.max(1,Math.min(89,pitch+y*.28));
  }else if(tab==='images'&&(e.pointerType==='touch'||(e.buttons===1&&!e.shiftKey))){
   if(!pinching)setDivider(e.clientX)
  }else if(tab==='images'&&zoom===1)return;
  else{dx+=x;dy+=y}
  pointers.set(e.pointerId,e);schedule()
 }
}
canvas.onkeydown=e=>{
 const rot={ArrowLeft:[-7,0],ArrowRight:[7,0],ArrowUp:[0,5],ArrowDown:[0,-5]}[e.key];
 if(rot){e.preventDefault();yaw+=rot[0];pitch=Math.max(1,Math.min(89,pitch+rot[1]));schedule()}
 if(e.key==='Home')resetPose()
};
let lastPortrait;
new ResizeObserver(()=>{
 if(!modal.open)return;
 const portrait=viewer.clientHeight>viewer.clientWidth*1.18;
 if(lastPortrait!==undefined&&lastPortrait!==portrait)resetPose();
 lastPortrait=portrait;
 schedule()
}).observe(viewer);
