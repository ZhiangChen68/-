import * as T from 'three'
import {el} from './hud.js'
import {clamp} from './physics.js'

const filters=[
 ['原片','none'],
 ['银幕','contrast(1.14) saturate(.81) sepia(.15) hue-rotate(339deg)'],
 ['日落','sepia(.27) saturate(1.42) contrast(1.09)'],
 ['冷调','contrast(1.14) saturate(.95) hue-rotate(12deg)'],
 ['黑白','grayscale(1) contrast(1.23)']
]
const sliders=[
 ['fov','视角',12,83,1,'°'],['range','距离',2.6,36,.1,' m'],
 ['aim','对焦高度',.15,3.8,.05,' m'],['roll','倾斜',-22,22,1,'°'],
 ['brightness','曝光',53,164,1,'%']
]
const presets=['车头','车尾','侧面','俯拍']
const pi=Math.PI
const pos=new T.Vector3(),aim=new T.Vector3()
export function makePhoto(renderer,draw,resize,exit){
 const canvas=renderer.domElement,wrap=el('photo')
 let state=null,drag=null,dirty=false,saving=false,subject
 const button=(k,name,cls='')=>'<button class="'+cls+'" data-photo="'+k+'">'+name+'</button>'
 wrap.innerHTML='<div id="lens"></div><div class="thirds" hidden></div>'+
  '<div class="snapBar">'+button('exit','‹　返回')+'<b>PHOTO　/　拍照模式</b>'+button('hide','隐藏面板　H')+'</div>'+
  '<div class="lensPanel"><strong>取景器</strong><p>拖动环绕，滚轮调整距离</p>'+
  '<div class="angles">'+presets.map((name,i)=>button('pose'+i,name)).join('')+'</div>'+
  sliders.map(([id,name,min,max,step,unit])=>'<label>'+name+'<output id="val-'+id+'"></output><input aria-label="'+name+'" data-lens="'+id+'" type="range" step="'+step+'" min="'+min+'" max="'+max+'"></label>').join('')+
  '<div class="angles">'+filters.map(([name],i)=>button('film'+i,name)).join('')+'</div>'+
  '<div class="angles">'+button('grid','九宫格')+button('reset','复位')+'</div>'+
  button('save','保存 PNG　↵','shutter')+'<small id="shotState" role="status"></small></div>'+
  button('hide','显示面板　H','unhide')
 wrap.insertAdjacentHTML('beforeend','<div id="frameInfo"></div>')
 const lens=el('lens'),lines=wrap.querySelector('.thirds'),note=el('shotState')
 const filter=()=>[filters[state.film][1],state.brightness===100?'none':'brightness('+state.brightness+'%)'].filter(f=>f!=='none').join(' ')||'none'
 // Keep the complete composition visible next to controls. Scale only the
 // displayed canvas and grid so saved images use the full render target.
 function compose(){
  const full=wrap.classList.contains('minimal'),portrait=innerWidth<=535
  const wide=innerWidth>780
  const gap=wide?297:248
  const scale=full?1:portrait?.548:Math.max(.35,Math.min((innerHeight-164)/innerHeight,(innerWidth-gap-(wide?42:18))/innerWidth))
  const tx=full||portrait?0:-gap/2,ty=full?0:portrait?-innerHeight*.135:0
  const transform='translate('+tx+'px,'+ty+'px) scale('+scale+')'
  canvas.style.transform=transform;lines.style.transform=transform
  const info=el('frameInfo')
  info.textContent=(subject.kind==='air'?'EV-X4':subject.car.name)+'　 /　'+state.fov+'°　·　'+filters[state.film][0]
  info.style.left=(innerWidth*(1-scale)/2+tx)+'px'
  info.style.top=(innerHeight*(1+scale)/2+ty+12)+'px'
 }
 function refresh(){
  dirty=true
  for(const [id,,,,,unit] of sliders){
   wrap.querySelector('[data-lens="'+id+'"]').value=state[id]
   el('val-'+id).textContent=Number(state[id].toFixed(2))+unit
  }
  for(const b of wrap.querySelectorAll('[data-photo]')){
   const k=b.dataset.photo
   if(!k.startsWith('pose')&&!k.startsWith('film')&&k!=='grid')continue
   b.setAttribute('aria-pressed',String(k==='film'+state.film||k==='pose'+state.pose||k==='grid'&&state.grid))
  }
  lines.hidden=!state.grid
  canvas.style.filter=filter();compose()
 }
 function pose(i){
  const air=subject.kind==='air'
  const [yaw,pitch,range,fov]=[[-.83,.158,7.6,28],[-2.35,.119,8,27],[-pi/2,.084,9.15,24],[-2.53,1.165,9,39]][i]
  state.pose=i;state.yaw=yaw;state.pitch=pitch;state.range=range*(air?1.95:1)
  state.roll=0;state.aim=air?1.4:subject.car.height*.535
  state.fov=Math.min(81,Math.round(fov*Math.max(1,1.62/(innerWidth/innerHeight))))
  refresh()
 }
 function reset(){state={film:0,grid:false,brightness:100};pose(0)}
 function begin(p){
  subject=p;wrap.hidden=false;wrap.classList.remove('minimal')
  note.textContent='画面不含界面 · 按 Enter 保存'
  reset()
 }
 function end(){
  state=drag=null;wrap.hidden=true
  canvas.style.removeProperty('filter');canvas.style.removeProperty('transform')
 }
 function tick(){
  if(state&&dirty){dirty=false;draw()}
 }
 function camera(cam,p,world){
  const a=p.yaw-state.yaw,r=state.range*Math.cos(state.pitch)
  aim.set(p.x,p.y+state.aim,p.z)
  const h=Math.max(p.kind==='car'?p.y+.125:.15,aim.y+state.range*Math.sin(state.pitch))
  pos.set(p.x-r*Math.sin(a),h,p.z-r*Math.cos(a))
  world.cameraSafe(aim,pos)
  cam.position.copy(pos);cam.lookAt(aim);cam.rotateZ(state.roll*pi/180)
  cam.fov=state.fov;cam.near=.056;cam.updateProjectionMatrix()
 }
 async function save(){
  if(saving||!state)return
  saving=true
  note.textContent='正在生成照片…'
  const image=document.createElement('canvas')
  const aspect=innerWidth/innerHeight,long=Math.min(2560,renderer.capabilities.maxTextureSize)
  const w=image.width=Math.round(long*Math.min(aspect,1)),h=image.height=Math.round(long/Math.max(1,aspect))
  try{
   renderer.setPixelRatio(1);renderer.setSize(w,h,false)
   draw()
   const ctx=image.getContext('2d')
   ctx.filter=filter();ctx.drawImage(canvas,0,0,w,h)
  }catch{
   note.textContent='导出失败，请降低浏览器缩放比例后重试'
   saving=false;return
  }finally{resize();dirty=true}
  const vehicle=subject.kind==='air'?'EV-X4':subject.car.code
  const blob=await new Promise(resolve=>image.toBlob(resolve,'image/png'))
  saving=false
  if(!blob){note.textContent='照片生成失败';return}
  const url=URL.createObjectURL(blob),a=document.createElement('a')
  a.download='浦江飞驰-'+vehicle+'-'+Date.now()+'.png';a.href=url
  document.body.append(a);a.click();a.remove()
  setTimeout(()=>URL.revokeObjectURL(url),30000)
  note.textContent='已生成 '+w+' × '+h+' PNG'
 }
 function action(k){
  if(!state)return
  if(k==='exit')exit()
  else if(k==='save')save()
  else if(k==='hide'){wrap.classList.toggle('minimal');compose()}
  else if(k==='reset')reset()
  else if(k.startsWith('pose'))pose(+k.at(-1))
  else if(k==='grid'){state.grid=!state.grid;refresh()}
  else if(k.startsWith('film')){state.film=+k.at(-1);refresh()}
 }
 function key(e){
  if(e.target.matches?.('input')&&e.code.startsWith('Arrow'))return
  const k={Escape:'exit',KeyH:'hide',Enter:'save',KeyR:'reset',F2:'exit'}[e.code]
  if(k){e.preventDefault();if(!e.repeat)action(k)}
 }
 wrap.addEventListener('click',e=>{
  const b=e.target.closest('[data-photo]')
  if(b){b.blur();action(b.dataset.photo)}
 })
 wrap.addEventListener('input',e=>{
  const id=e.target.dataset.lens
  if(!id||!state)return
  state[id]=Number(e.target.value);refresh()
 })
 lens.addEventListener('pointerdown',e=>{
  if(!state)return
  lens.setPointerCapture(e.pointerId);drag={x:e.clientX,y:e.clientY,a:state.yaw,h:state.pitch}
 })
 lens.addEventListener('pointermove',e=>{
  if(!drag||!state)return
  state.yaw=drag.a-(e.clientX-drag.x)*.007
  state.pitch=clamp(drag.h+(e.clientY-drag.y)*.005,-.38,1.535)
  state.pose=-1;refresh()
 })
 lens.addEventListener('lostpointercapture',()=>{drag=null})
 lens.addEventListener('wheel',e=>{
  if(!state)return
  e.preventDefault()
  state.range=clamp(state.range*Math.exp(.001*e.deltaY),2.6,36);refresh()
 },{passive:false})
 window.addEventListener('resize',()=>{if(state){dirty=true;compose()}})
 return {begin,end,tick,camera,key}
}
