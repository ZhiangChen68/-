import * as T from 'three'
import {makeVehicle as oldCar} from 'before/vehicles.js'
import {makeVehicle as newCar} from '../src/vehicles.js'
import {cars} from '../src/cars.js'
import {modValues} from '../src/mods.js'
import {lightStudio,polishedFloor,backdrop} from '../src/studio-stage.js'
import {cargoMotion} from '../src/cargo-motion.js'
import {downloadPNG} from '../src/download.js'

const $=id=>document.getElementById(id)
const clamp=T.MathUtils.clamp,pi=Math.PI
const paths={
 picture:'M4 7H7L9 4H15L17 7H20Q22 7 22 9V18Q22 20 20 20H4Q2 20 2 18V9Q2 7 4 7ZM16 13A4 4 0 1 1 8 13A4 4 0 1 1 16 13',
 expand:'M4 9V4H9M15 4H20V9M20 15V20H15M9 20H4V15',slide:'M8 7L3 12L8 17M16 7L21 12L16 17',
 spin:'M6 7Q1 9 2 13C3 19 18 20 21 14C23 10 20 7 15 6H9M12 2L8 6L12 10',
 light:'M3 12Q3 5 10 5L13 6V18L10 19Q3 19 3 12ZM16 7L21 5M16 12L21 10M16 17L21 15',
 door:'M3 11L10 4H20V20H3ZM4 11H20M14 14H17',night:'M11 2A10 10 0 1 0 22 13A9 9 0 0 1 11 2Z',
 plus:'M5 12H19M12 5V19',minus:'M5 12H19',reset:'M4 10A8 8 0 1 1 5 17M4 4V10H10',
 compare:'M3 5H8V19H3ZM16 5H21V19H16ZM12 2V22'
}
const icon=name=>'<svg viewBox="0 0 24 24" stroke="currentColor" fill="none" stroke-width="1.72" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+paths[name]+'"/></svg>'
const button=(k,title,label='',shape=k)=>'<button type="button" data-k="'+k+'" title="'+title+'" aria-label="'+title+'">'+
 (paths[shape]?icon(shape):'')+(label?'<span>'+label+'</span>':'')+'</button>'
const views={whole:'整车',side:'侧面',front:'车头',rear:'车尾',wheel:'轮毂',bay:'俯视',trunk:'后备箱',seats:'内饰'}
const order=['modely','model3','porsche','ferrari','gt','drift','electric','trail'].map(id=>cars.find(c=>c.id===id))
const makeCode=(n)=>String(n).padStart(2,'0')
const brand={model3:'TESLA',modely:'TESLA',ferrari:'FERRARI',porsche:'PORSCHE'}
const stage=$('stage'),handle=$('handle'),photo=$('photo'),focus=new T.Vector3()
const control=k=>document.querySelector('[data-k="'+k+'"]')
const pressed=(k,on)=>control(k).setAttribute('aria-pressed',String(on))
$('actions').innerHTML=button('picture','保存对比图 F2','保存图片')+button('expand','全屏查看')
if(!document.fullscreenEnabled)control('expand').hidden=true
$('tools').innerHTML=button('door','打开或关闭车门 O')+button('light','开关车灯 L')+button('night','切换展厅灯光 N')+button('spin','自动旋转 R')
$('scale').innerHTML=button('plus','放大')+'<output>100%</output>'+button('minus','缩小')+button('reset','重置视角 0')
$('mode').innerHTML=button('before','只看 V1.3','V1.3')+button('compare','拖动分屏对比','对比')+button('after','只看 V2.0','V2.0')
$('views').innerHTML=Object.entries(views).map(([k,label])=>button(k,label,label)).join('')+button('board','掀起或放下后备箱地板 F','地板')
handle.querySelector('i').innerHTML=icon('slide')
$('cars').innerHTML=order.map(car=>'<button type="button" data-k="'+car.id+'" aria-label="'+car.name+'"><canvas width="252" height="118"></canvas>'+
 '<span><small>'+(car.brand||car.label)+'</small><strong>'+car.code+'</strong></span><b>'+(cars.indexOf(car)+1)+'</b></button>').join('')
const mouseHint=$('hint').textContent
let toast
function notify(text,ms=2800){
 clearTimeout(toast);$('status').textContent=text;$('status').hidden=false
 if(ms)toast=setTimeout(()=>$('status').hidden=true,ms)
}
try{start()}catch(e){
 console.error(e)
 notify('无法开启 3D 展厅，请使用支持 WebGL 2 的 Chrome 或 Edge。',0)
}

function start(){
 const renderer=new T.WebGLRenderer({antialias:true,alpha:true,powerPreference:'high-performance'})
 const studio=new T.Scene(),cam=new T.PerspectiveCamera(16.4,2,.065,100)
 lightStudio(studio)
 const lamps=studio.children.filter(o=>o.isLight).map(o=>[o,o.intensity])
 const floor=polishedFloor(renderer,studio)
 renderer.toneMapping=T.NeutralToneMapping
 const registry=[new Map(),new Map()]
 let selected=order[0],yaw=0,tilt=0,zoom=1,reference=3,panScale=1
 let view='whole',mode='compare',split=50,night=false,light=true,open=false,opening=0,spin=false
 const luggage=cargoMotion(),target=new T.Vector3()
 const hasRear=()=>selected.id==='model3'||selected.id==='modely'
 let raised=false,lift=0
 const canLift=()=>selected.hasFrunk||selected.id==='ferrari'
 let dirty=false,scheduled=false,lastTime=performance.now(),saving=false
 const fingers=new Map()
 let gesture,sliding=null
 function find(car,version){
  const map=registry[version]
  if(!map.has(car.id)){
   const spec={...car,mods:modValues()}
   map.set(car.id,{v:(version?newCar:oldCar)('car',car.id),spec})
  }
  return map.get(car.id)
 }
 function update(){
  for(const k of ['before','compare','after'])pressed(k,mode===k)
  for(const k in views)pressed(k,k===view)
  for(const [k,value] of Object.entries({door:open,light,night,spin}))pressed(k,value)
  const name=selected.hasFrunk?'前备箱':selected.id==='ferrari'?'机舱':'俯视'
  control('bay').querySelector('span').textContent=name
  control('bay').title=name+(canLift()?' · 再点一次开合 V2.0 盖板 H':'')
  control('bay').setAttribute('aria-label',name)
  control('trunk').hidden=!hasRear()
  control('trunk').title='后备箱 · 再点一次开合 V2.0 尾门 U'
  control('trunk').setAttribute('aria-expanded',String(luggage.open))
  control('board').hidden=view!=='trunk'
  pressed('board',luggage.raised)
  stage.classList.toggle('night',night)
  $('hint').textContent=matchMedia('(pointer:coarse),(max-width:655px)').matches?'拖动中线对比　·　单指环绕　·　双指缩放和平移':mouseHint
  if(canLift()&&view==='bay')$('hint').textContent='仅 V2.0 支持开合　·　再点一次「'+name+'」或按 H'
  if(view==='trunk')$('hint').textContent='V2.0　·　U 开合尾门　·　F 掀起地板'
  handle.hidden=mode!=='compare'
  const value=mode==='compare'?split:mode==='after'?0:100
  handle.setAttribute('aria-valuenow',String(Math.round(value)))
  stage.style.setProperty('--split',value+'%')
  $('scale').querySelector('output').textContent=Math.round(zoom*100)+'%'
 }
 function setView(k){
  const {id,height:h}=selected
  if(k==='trunk'&&!hasRear())k='rear'
  luggage.set(k==='trunk')
  raised=k==='bay'&&canLift()
  view=k;zoom=1;spin=false;yaw=-.816;tilt=.145;focus.set(0,h*.475,0)
  if(k==='front'){yaw=0;tilt=.07}
  if(k==='side'){yaw=-pi/2;tilt=.033}
  if(k==='rear'){yaw=pi;tilt=.076}
  if(k==='bay'){
   open=false
   if(id==='ferrari'){yaw=-2.965;tilt=1.025;focus.set(0,.936,1.223)}
   else if(selected.hasFrunk){yaw=-.314;tilt=.754;focus.set(0,h*.621,-1.66)}
   else {yaw=-pi/2;tilt=1.39;focus.set(0,h*.48,0)}
  }
  if(k==='trunk'){
   open=false;yaw=-2.856;tilt=.163;focus.set(0,h*.651,1.772)
  }
  if(k==='wheel'){
   yaw=-1.378;tilt=.097;open=false
   const z=({gt:-1.407,drift:-1.345,trail:-1.46,electric:-1.505,model3:-1.492,modely:-1.5025,porsche:-1.267,ferrari:-1.348})[id]
   focus.set(-.795,.395+Math.max(0,h-1.38)*.143,z)
  }
  if(k==='seats'){yaw=-2.22;tilt=.188;open=true;focus.set(-.526,h*.5,-.197)}
  update();schedule()
 }
 function showSelection(car){
  const list=$('cars'),item=control(car.id),a=list.getBoundingClientRect(),b=item.getBoundingClientRect()
  if(b.left<a.left+4||b.right>a.right-4)list.scrollLeft+=b.left-a.left-(a.width-b.width)*.5
  if(b.top<a.top||b.bottom>a.bottom)list.scrollTop+=b.top-a.top-(a.height-b.height)*.5
 }
 function select(car){
  if(!car)return
  selected=car;lift=0;luggage.reset()
  $('brand').textContent=brand[car.id]||'PUJIANG'
  $('name').textContent=car.code
  $('count').textContent=makeCode(order.indexOf(car)+1)+' / '+makeCode(order.length)
  order.forEach(item=>pressed(item.id,item===car))
  showSelection(car)
  setView(view||'whole')
 }
 function illuminate(dim){
  renderer.toneMappingExposure=dim?.85:.938
  studio.environmentIntensity=dim?.42:.834
  lamps.forEach(([o,n],i)=>o.intensity=dim?n*[.24,.46,1.08,.09][i]:n)
 }
 function present(vehicle,isThumb=false){
  const {v,spec}=vehicle
  v.animate({car:spec,hatch:isThumb?0:luggage.hatch,cargoFloor:isThumb?0:luggage.board,
   lift:isThumb?0:lift,opening:isThumb?0:opening,light:isThumb||light?'low':'off',
   speed:0,steer:0,brake:false,time:0,boost:false,dt:0,occupied:false})
  studio.add(v.body)
  try{
   if(isThumb)renderer.render(studio,cam)
   else floor(v.body,cam,night)
  }finally{studio.remove(v.body)}
 }
 function size(w,h){
  const c=renderer.domElement
  if(c.width!==w||c.height!==h)renderer.setSize(w,h,false)
 }
 function render(){
  const w=stage.clientWidth,h=stage.clientHeight
  if(!w||!h)return
  const style=getComputedStyle(stage),pad=k=>parseFloat(style.getPropertyValue('--'+k))
  const top=pad('top'),bottom=pad('bottom'),free=Math.max(h*.36,h-top-bottom)
  const hh=Math.max(0,selected.height-1.44)
  const head=view==='front'||view==='rear',medium=w<685
  const detail=view==='bay'&&canLift(),cargo=view==='trunk'
  const spanX=cargo?(medium?2.73:3.654):detail?(medium?2.134:3.162):view==='wheel'?(medium?1.54:2.108):view==='seats'?(medium?2.46:3.37):
   head?(medium?3.17:3.77)+opening*1.55:(medium?5.65:6.23)+opening*.65
  const spanY=cargo?(selected.id==='modely'?2.59:2.24):detail?2.122:view==='wheel'?1.039+hh*.498:view==='seats'?1.435+hh*.82:
   head?2.017+hh*1.38:2.331+hh*1.414
  reference=Math.max(spanX*h/w,spanY*h/free)
  const tray=cargo?T.MathUtils.smoothstep(luggage.board,0,1):0
  const span=reference/zoom*(1-.476*tray),d=span/(2*Math.tan(cam.fov*pi/360))
  const pitch=Math.min(1.493,tilt+tray*.592),radius=Math.cos(pitch)*d
  target.copy(focus)
  target.y+=luggage.hatch*.147-tray*(selected.id==='modely'?.544:.428)
  target.z+=.151*tray
  panScale=span/h
  cam.position.set(radius*Math.sin(yaw),Math.sin(pitch)*d,-radius*Math.cos(yaw)).add(target)
  cam.position.y=Math.max(.102,cam.position.y)
  cam.lookAt(target);cam.far=d+12;cam.setViewOffset(w,h,0,(bottom-top)/2,w,h)
  cam.updateProjectionMatrix()
  const ratio=Math.min(2.14,2560/w,1710/h),pw=Math.round(w*ratio),ph=Math.round(h*ratio)
  size(pw,ph);illuminate(night)
  for(let j=0;j<2;j++){
   if(j===0&&mode==='after'||j===1&&mode==='before')continue
   present(find(selected,j))
   const layer=$(j?'right':'left'),ctx=layer.getContext('2d')
   if(layer.width!==pw||layer.height!==ph){layer.width=pw;layer.height=ph}
   backdrop(ctx,night,false);ctx.drawImage(renderer.domElement,0,0)
  }
 }
 function schedule(){
  stage.setAttribute('aria-busy','true')
  dirty=true
  if(!scheduled){scheduled=true;requestAnimationFrame(frame)}
 }
 function frame(now){
  scheduled=false
  const dt=clamp((now-lastTime)*.001,.004,.071);lastTime=now
  if(opening!==+open)opening=open?Math.min(1,opening+dt*3):Math.max(0,opening-dt*3)
  if(lift!==+raised)lift=raised?Math.min(1,lift+dt*1.644):Math.max(0,lift-dt*1.644)
  luggage.step(dt)
  if(spin)yaw+=dt*.285
  if(dirty)render()
  dirty=false
  if(spin||opening!==+open||lift!==+raised||luggage.moving)schedule()
  else stage.setAttribute('aria-busy','false')
 }
 function thumb(car){
  const c=control(car.id).querySelector('canvas'),rise=Math.max(0,car.height-1.51)
  const d=10.13+rise*1.59
  cam.clearViewOffset();cam.aspect=c.width/c.height;cam.far=40
  cam.position.set(-.913*d,2.52+rise*.5,-.404*d);cam.lookAt(0,.583+rise*.38,0);cam.updateProjectionMatrix()
  size(c.width*2,c.height*2);illuminate(false)
  present(find(car,1),true)
  c.getContext('2d').drawImage(renderer.domElement,0,0,c.width,c.height)
 }
 function nextThumb(i){
  if(i>=order.length)return
  requestAnimationFrame(()=>{
   if(!gesture&&opening===+open){thumb(order[i]);i++}
   nextThumb(i)
  })
 }
 function pan(dx,dy){
  const cos=Math.cos(yaw),sin=Math.sin(yaw),up=Math.sin(tilt)
  focus.x=clamp(focus.x-dx*cos-dy*sin*up,-1.64,1.64)
  focus.z=clamp(focus.z-dx*sin+dy*cos*up,-2.47,2.47)
  focus.y=clamp(focus.y+dy*Math.cos(tilt),.1,selected.height+.18)
 }
 function magnify(k,x,y){
  const prev=reference/zoom
  zoom=clamp(zoom*k,.64,Math.min(7,reference/.728))
  if(x!=null){
   const rect=stage.getBoundingClientRect(),scale=(prev-reference/zoom)/rect.height
   const style=getComputedStyle(stage),offset=(parseFloat(style.getPropertyValue('--top'))-parseFloat(style.getPropertyValue('--bottom')))*.5
   pan((x-rect.left-.5*rect.width)*scale,(rect.top+rect.height*.5+offset-y)*scale)
  }
  update();schedule()
 }
 function moveSplit(n){
  split=clamp(n,0,100)
  handle.querySelector('span:first-child').hidden=split*stage.clientWidth<7800
  handle.querySelector('span:last-child').hidden=(100-split)*stage.clientWidth<7800
  update()
 }
 async function savePicture(){
  if(saving)return
  saving=true;control('picture').disabled=true
  try{
   render()
   const canvas=document.createElement('canvas'),left=$('left'),right=$('right')
   const layer=mode==='before'?left:right
   const w=canvas.width=layer.width,h=canvas.height=layer.height
   const c=canvas.getContext('2d'),offset=mode==='compare'?Math.round(w*split/100):mode==='after'?0:w
   if(offset<w)c.drawImage(right,0,0,w,h)
   if(offset>0)c.drawImage(left,0,0,offset,h,0,0,offset,h)
   const scale=Math.min(w/950,h/520)
   if(offset>0&&offset<w){
    c.fillStyle='#ffffffed';c.fillRect(offset-scale*.59,h*.18,scale*1.18,h*.721)
   }
   c.textBaseline='middle'
   c.fillStyle=night?'#f0f7fa':'#192930'
   c.font='bold '+(27*scale)+'px Arial';c.fillText((brand[selected.id]||'PUJIANG')+'   '+selected.code,w*.035,h*.087)
   c.textAlign='right';c.font='bold '+(14*scale)+'px Arial'
   c.fillText('PUJIANG DRIVE',w*.965,h*.087)
   c.font='bold '+(17*scale)+'px Arial'
   if(offset!==w)c.fillText('V2.0',w*.965,h*.926)
   c.textAlign='left'
   if(offset!==0)c.fillText('V1.3',w*.035,h*.926)
   await downloadPNG(canvas,selected.code+(mode==='compare'?'-新旧对比':mode==='after'?'-V2.0':'-V1.3'))
   notify('已生成 '+w+' × '+h+' PNG')
  }catch{notify('未能保存图片，请重试')}
  finally{saving=false;control('picture').disabled=false}
 }
 async function fullscreen(){
  try{
   if(document.fullscreenElement)await document.exitFullscreen()
   else await $('app').requestFullscreen()
  }catch{notify('浏览器未允许全屏显示')}
 }
 function act(k){
  if(!k)return
  if(k==='lid'||k==='bay'&&view==='bay'&&canLift()){
   if(!canLift())return
   if(view!=='bay')return setView('bay')
   raised=!raised;update();schedule();return
  }
  if(k==='board'||k==='trunk'){
   if(!hasRear())return
   if(view!=='trunk')setView('trunk')
   else if(k==='trunk')luggage.set(!luggage.open)
   if(k==='board')luggage.toggleBoard()
   update();schedule();return
  }
  if(k in views)return setView(k)
  const car=order.find(a=>a.id===k)
  if(car)return select(car)
  if(['before','compare','after'].includes(k)){mode=k;if(k==='compare')moveSplit(50)}
  if(k==='spin'){spin=!spin;if(spin&&view!=='trunk')view=''}
  if(k==='night')night=!night
  if(k==='door')open=!open
  if(k==='light')light=!light
  if(k==='reset')return setView('whole')
  if(k==='picture')return savePicture()
  if(k==='expand')return fullscreen()
  if(k==='plus'||k==='minus')return magnify(k==='plus'?1.24:1/1.24)
  update();schedule()
 }
 $('app').addEventListener('click',e=>act(e.target.closest('button')?.dataset.k))
 handle.onpointerdown=e=>{
  e.preventDefault();handle.setPointerCapture(e.pointerId);sliding=e.pointerId
 }
 handle.onpointermove=e=>{
  if(e.pointerId!==sliding)return
  const {left,width}=stage.getBoundingClientRect()
  moveSplit(100*(e.clientX-left)/width)
 }
 handle.onlostpointercapture=()=>sliding=null
 handle.onkeydown=e=>{
  const steps={ArrowLeft:split-4,ArrowRight:split+4,Home:0,End:100,Enter:50}
  if(e.code in steps){e.preventDefault();e.stopPropagation();moveSplit(steps[e.code])}
 }
 photo.addEventListener('wheel',e=>{
  if(e.ctrlKey||e.metaKey)return
  e.preventDefault();magnify(Math.exp(-clamp(e.deltaY*(e.deltaMode?12:1),-235,235)*.00145),e.clientX,e.clientY)
 },{passive:false})
 photo.ondblclick=()=>setView('whole')
 photo.oncontextmenu=e=>e.preventDefault()
 function center(){
  const [a,b]=[...fingers.values()]
  if(!b)return a&&{...a}
  return {x:(a.x+b.x)/2,y:(a.y+b.y)/2,d:Math.max(1,Math.hypot(a.x-b.x,a.y-b.y)),pan:true}
 }
 photo.onpointerdown=e=>{
  spin=false;pressed('spin',false)
  photo.setPointerCapture(e.pointerId);photo.classList.add('moving')
  fingers.set(e.pointerId,{x:e.clientX,y:e.clientY,pan:e.button!==0||e.shiftKey})
  gesture=center()
 }
 photo.onpointermove=e=>{
  const p=fingers.get(e.pointerId)
  if(!p||!gesture)return
  p.x=e.clientX;p.y=e.clientY
  const next=center(),dx=next.x-gesture.x,dy=next.y-gesture.y
  if(next.pan){
   pan(-dx*panScale,dy*panScale)
   if(next.d&&gesture.d)magnify(next.d/gesture.d)
  }else{
   yaw+=dx*.008;tilt=clamp(tilt+dy*.005,-.063,1.431);if(view!=='trunk')view='';update()
  }
  gesture=next;schedule()
 }
 photo.onlostpointercapture=e=>{
  fingers.delete(e.pointerId);gesture=center()
  if(!gesture)photo.classList.remove('moving')
 }
 window.addEventListener('keydown',e=>{
  if(e.altKey||e.ctrlKey||e.metaKey||e.repeat)return
  const k=e.code
  if(/^(Digit|Numpad)[1-8]$/.test(k)){select(cars[Number(k.at(-1))-1]);return}
  if(k==='ArrowLeft'||k==='ArrowRight'){
   e.preventDefault();select(order[(order.indexOf(selected)+(k==='ArrowLeft'?7:1))%8]);return
  }
  const action={KeyO:'door',KeyH:'lid',KeyU:'trunk',KeyF:'board',KeyN:'night',KeyL:'light',KeyR:'spin',Digit0:'reset',Home:'reset',KeyB:'compare',
   BracketLeft:'before',BracketRight:'after',Equal:'plus',Minus:'minus',NumpadAdd:'plus',NumpadSubtract:'minus',F2:'picture'}[k]
  if(action){e.preventDefault();act(action)}
 })
 new ResizeObserver(()=>{showSelection(selected);moveSplit(split);schedule()}).observe(stage)
 select(selected);nextThumb(0)
}
