import * as T from 'three'
import {icon} from './hud.js'
import {downloadPNG} from './download.js'

const clamp=T.MathUtils.clamp,pi=Math.PI
const views={whole:'整车',front:'车头',side:'侧面',rear:'车尾',wheels:'轮毂',seats:'内饰',dash:'驾驶席'}
const paths={
 expand:'M4 9V4H9M15 4H20V9M20 15V20H15M9 20H4V15',
 back:'M19 12H5M11 6L5 12L11 18',prev:'M15 5L8 12L15 19',next:'M9 5L16 12L9 19',
 light:'M3 12Q3 5 10 5L13 6V18L10 19Q3 19 3 12ZM16 7L21 5M16 12L21 10M16 17L21 15',
 door:'M3 11L10 4H20V20H3ZM4 11H20M14 14H17',
 night:'M11 2A10 10 0 1 0 22 13A9 9 0 0 1 11 2Z',
 plus:'M5 12H19M12 5V19',minus:'M5 12H19',reset:'M4 10A8 8 0 1 1 5 17M4 4V10H10'
}
const glyph=id=>paths[id]?'<svg viewBox="0 0 24 24" width="19" height="19" stroke="currentColor" fill="none" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+paths[id]+'"/></svg>':icon(id)
function control(k,tip,label='',img=k){
 return '<button type="button" data-studio="'+k+'" title="'+tip+'" aria-label="'+tip+'">'+(img?glyph(img):'')+label+'</button>'
}
export const enlargeButton=control('expand','放大看车','放大看车')
const chrome='<div class="showcaseTools">'+
 '<div class="viewerHeader">'+control('back','返回车库 Esc','车库')+
 '<div class="viewerIdentity" aria-live="polite"><strong></strong><small></small></div>'+
 '<div class="viewerCycle">'+control('prev','上一辆')+'<b></b>'+control('next','下一辆')+'</div>'+
 control('save','保存展厅照片 F2','','camera')+'<button class="viewerDrive" data-action="useCar"></button></div>'+
 '<div class="viewerStatus" role="status"></div>'+
 '<div class="viewerSwitches">'+control('door','车门 O','车门')+control('light','车灯 L','车灯')+
 control('night','切换展厅灯光','夜景')+'</div>'+
 '<div class="viewerScale">'+control('plus','放大')+'<output></output>'+control('minus','缩小')+control('reset','恢复视角')+'</div>'+
 '<div class="viewerDock"><div class="viewerViews">'+Object.entries(views).map(([k,v])=>control(k,v,v,null)).join('')+
 '</div><div class="viewerHint">拖动环绕　·　滚轮缩放　·　右键平移　·　双击复位</div></div></div>'

// Paint the canvas behind the car and the PNG from a single studio palette.
function backdrop(ctx,night,dash){
 const {width:w,height:h}=ctx.canvas
 const base=ctx.createLinearGradient(0,0,0,h)
 const stops=night?[[0,'#091425'],[.52,'#152639'],[.59,'#18293a'],[1,'#030911']]:
  dash?[[0,'#aecbdd'],[.48,'#e6e9e5'],[.59,'#9ba7b1'],[.79,'#111e2a']]:
  [[0,'#f8fafa'],[.34,'#e8edf1'],[.53,'#d3dce2'],[.70,'#aebdc8'],[1,'#98aab5']]
 for(const [at,color] of stops)base.addColorStop(at,color)
 ctx.fillStyle=base;ctx.fillRect(0,0,w,h)
 if(!night&&dash)return
 ctx.save();ctx.scale(w,h)
 const x=night?.52:.5,y=night?.54:.63,glow=ctx.createRadialGradient(x,y,0,x,y,.51)
 glow.addColorStop(0,night?'#49607788':'#ffffff70');glow.addColorStop(1,night?'#49607700':'#ffffff00')
 ctx.fillStyle=glow;ctx.fillRect(0,0,1,1);ctx.restore()
}

// Reflect the live, articulated model about y=0. Only redraw while the camera,
// lights or doors change. A small buffer suffices for the soft floor reflection.
function polishedFloor(renderer,studio){
 const target=new T.WebGLRenderTarget(1,1,{minFilter:T.LinearFilter,magFilter:T.LinearFilter})
 const uniforms={reflection:{value:target.texture},resolution:{value:new T.Vector2()},strength:{value:.17}}
 const ground=new T.Mesh(new T.PlaneGeometry(76,76),new T.ShaderMaterial({
  transparent:true,depthWrite:false,uniforms,
  vertexShader:`
   varying vec2 plane;
   void main(){
    plane=position.xy;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
   }
  `,
  fragmentShader:`
   uniform vec2 resolution;
   uniform sampler2D reflection;
   uniform float strength;
   varying vec2 plane;
   void main(){
    vec2 uv=gl_FragCoord.xy/resolution;
    float fade=smoothstep(1.15,8.7,length(plane));
    vec2 blur=vec2(2.2,5.)*(1.+6.*fade)/resolution;
    vec4 sum=texture2D(reflection,uv)*.24;
    for(int j=0;j<8;j++){
     float t=6.283185*float(j)/8.;
     sum+=texture2D(reflection,uv+vec2(sin(t),cos(t))*blur)*.095;
    }
    gl_FragColor=vec4(sum.rgb/max(sum.a,.006),strength*sum.a*(1.-fade));
    #include <colorspace_fragment>
   }
  `
 }))
 ground.rotation.x=-pi/2
 ground.position.y=-.004;ground.visible=false;studio.add(ground)
 return (model,camera,night)=>{
  const size=renderer.getDrawingBufferSize(uniforms.resolution.value)
  target.setSize(Math.ceil(size.x*.36),Math.ceil(size.y*.36))
  uniforms.strength.value=night?.212:.158
  const oldTarget=renderer.getRenderTarget(),scale=model.scale.y
  try{
   renderer.setRenderTarget(target)
   model.scale.y=-scale
   renderer.render(studio,camera)
   model.scale.y=scale
   renderer.setRenderTarget(oldTarget)
   ground.visible=true
   renderer.render(studio,camera)
  }finally{
   ground.visible=false;model.scale.y=scale
   renderer.setRenderTarget(oldTarget)
  }
 }
}

// Expanded inspection borrows the existing car and renderer. None of these
// controls change the road camera, save data, engine or parked vehicle state.
export function makeShowcase(renderer,studio,platform,canvas,repaint,pick){
 let root,menu,tools,active=false,night=false,lamps=true,open=false,opening=0
 let view='whole',model,heading=-.867,pitch=.158,zoom=1,reference=3,span=3,dirty=false
 let drag=null,pinch=null,floor,timer
 const focus=new T.Vector3()
 const lights=studio.children.filter(o=>o.isLight).map(o=>[o,o.intensity])
 const pointers=new Map()
 const button=id=>tools.querySelector('[data-studio="'+id+'"]')
 function mount(node){
  root=node;menu=node.parentElement
  root.insertAdjacentHTML('beforeend',chrome)
  tools=root.querySelector('.showcaseTools')
  root.querySelector('.showFloor').insertAdjacentHTML('afterbegin','<canvas class="studioBackground" width="512" height="512" aria-hidden="true"></canvas>')
 }
 function update(){
  if(!active)return
  menu.classList.toggle('nightStudio',night)
  menu.classList.toggle('dashStudio',view==='dash')
  const bg=root.querySelector('.studioBackground')
  const key=night?'night':view==='dash'?'dash':'day'
  if(bg.dataset.light!==key){
   backdrop(bg.getContext('2d'),night,view==='dash')
   bg.dataset.light=key
  }
  for(const k of Object.keys(views))button(k).setAttribute('aria-pressed',String(k===view))
  for(const [k,on] of Object.entries({door:open,light:lamps,night}))button(k).setAttribute('aria-pressed',String(on))
  button('door').disabled=button('light').disabled=view==='dash'
  const text=view==='dash'?'驾驶席预览　·　仪表使用演示数据':matchMedia('(pointer:coarse)').matches?'单指环绕　·　双指缩放和移动':'拖动环绕　·　滚轮缩放　·　右键平移　·　双击复位'
  tools.querySelector('.viewerHint').textContent=text
  tools.querySelector('output').textContent=Math.round(zoom*100)+'%'
 }
 function select(index,car,label,count){
  model=car
  if(!tools)return
  tools.querySelector('.viewerIdentity strong').textContent=car.code
  tools.querySelector('.viewerIdentity small').textContent=(car.brand?car.brand+' · ':'')+car.label
  tools.querySelector('.viewerCycle b').textContent=(index+1)+' / '+count
  tools.querySelector('.viewerDrive').textContent=label
  if(active)preset(view)
 }
 function preset(k){
  const h=model.height,high=Math.max(0,h-1.42)
  view=k;zoom=1
  heading=-.85;pitch=.148;focus.set(0,h*.474,0)
  if(k==='front'){heading=0;pitch=.089}
  if(k==='side'){heading=-pi/2;pitch=.048}
  if(k==='rear'){heading=pi;pitch=.083}
  if(k==='wheels'){
   const z=({gt:-1.407,drift:-1.345,trail:-1.46,electric:-1.505,model3:-1.492,modely:-1.5025,porsche:-1.267,ferrari:-1.348})[model.id]
   heading=-1.343;pitch=.119;open=false
   focus.set(-.811,.421+high*.131,z)
  }
  if(k==='seats'){
   heading=-2.166;pitch=.196;open=true
   focus.set(-.522,h*.492,-.223)
  }
  update();dirty=true
 }
 function activate(value){
  active=value;menu.classList.toggle('inspecting',active)
  menu.scrollTop=0;drag=pinch=null;pointers.clear()
  night=false;open=false;opening=0;lamps=true
  if(active){
   preset('whole')
   tools.querySelector('.viewerDrive').focus({preventScroll:true})
  }else{
   view='whole';dirty=false
   menu.classList.remove('nightStudio','dashStudio')
   root.querySelector('.driveBtn').focus({preventScroll:true})
  }
  repaint()
 }
 function close(){
  if(menu)menu.classList.remove('inspecting','nightStudio','dashStudio')
  root=menu=tools=null;active=dirty=night=open=false;opening=0;view='whole'
  drag=pinch=null;pointers.clear()
 }
 async function savePhoto(){
  const status=tools.querySelector('.viewerStatus'),save=button('save')
  if(save.disabled)return
  save.disabled=true;clearTimeout(timer)
  status.textContent='正在生成照片…'
  const image=document.createElement('canvas')
  try{
   try{
    repaint(true)
    image.width=canvas.width;image.height=canvas.height
    const ctx=image.getContext('2d')
    backdrop(ctx,night,view==='dash')
    ctx.drawImage(canvas,0,0)
   }finally{repaint()}
   await downloadPNG(image,model.code+'-'+views[view])
   status.textContent='已生成 '+image.width+' × '+image.height+' PNG'
  }catch{status.textContent='未能保存照片，请重试'}
  finally{
   save.disabled=false
   if(status.isConnected)timer=setTimeout(()=>{status.textContent=''},3200)
  }
 }
 function alter(k){
  if(k==='expand'){activate(true);return}
  if(!active)return
  if(k==='back'){activate(false);return}
  if(k==='save'){savePhoto();return}
  if(k==='next'||k==='prev'){pick(k==='next'?1:-1);return}
  if(k in views)preset(k)
  else if(k==='night')night=!night
  else if(k==='door'&&view!=='dash')open=!open
  else if(k==='light'&&view!=='dash')lamps=!lamps
  else if(k==='reset')preset('whole')
  else if(k==='plus'||k==='minus')magnify(k==='plus'?1.25:.8)
  dirty=true;update()
 }
 function key(k){
  if(!active)return false
  const a={F2:'save',KeyO:'door',KeyL:'light',KeyN:'night',KeyC:view==='dash'?'whole':'dash',Escape:'back',
   NumpadAdd:'plus',Equal:'plus',NumpadSubtract:'minus',Minus:'minus',Digit0:'reset',Home:'reset'}[k]
  if(!a)return false
  alter(a);return true
 }
 function tick(dt){
  if(!active)return
  if(opening!==+open){
   const delta=clamp(dt,0,.12)*2.75
   opening=open?Math.min(1,opening+delta):Math.max(0,opening-delta)
   dirty=true
  }
  if(!dirty)return
  dirty=false;repaint()
 }
 function draw(camera,body,aspect){
  const tall=Math.max(0,model.height-1.44)
  const lower=view==='wheels'?1.49+tall*.51:view==='seats'?1.885+tall*1.15:
   view==='front'||view==='rear'?2.582+tall*1.71:2.977+tall*1.52
  const narrow=canvas.clientWidth<=640
  const wide=view==='wheels'?(narrow?1.61:2.44):view==='seats'?(narrow?2.63:3.43):
   view==='front'||view==='rear'?(narrow?2.91:3.79)+opening*1.65:(narrow?5.57:6.85)+opening*.91
  reference=Math.max(lower,wide/aspect)
  span=reference/zoom
  const distance=span/(2*Math.tan(camera.fov*pi/360))
  const ground=distance*Math.cos(pitch)
  camera.position.set(ground*Math.sin(heading),Math.sin(pitch)*distance,-ground*Math.cos(heading)).add(focus)
  camera.position.y=Math.max(.089,camera.position.y)
  // A very narrow portrait viewport needs more than 50 m of camera range.
  camera.far=distance+12
  camera.aspect=aspect;camera.lookAt(focus);camera.updateProjectionMatrix()
  const prev=studio.environmentIntensity,mode=renderer.toneMapping,exposure=renderer.toneMappingExposure
  try{
   platform.visible=false
   renderer.toneMapping=T.NeutralToneMapping
   renderer.toneMappingExposure=night?.834:.938
   studio.environmentIntensity=night?.42:.834
   if(night)lights.forEach(([o,strength],i)=>{o.intensity=strength*[.24,.46,1.08,.09][i]})
   floor??=polishedFloor(renderer,studio)
   floor(body,camera,night)
  }finally{
   lights.forEach(([o,strength])=>{o.intensity=strength})
   renderer.toneMapping=mode;renderer.toneMappingExposure=exposure
   studio.environmentIntensity=prev;platform.visible=true
  }
 }
 function pan(x,y){
  const sin=Math.sin(heading),cos=Math.cos(heading)
  focus.x=clamp(focus.x-x*cos-y*sin*Math.sin(pitch),-1.372,1.372)
  focus.z=clamp(focus.z-x*sin+y*cos*Math.sin(pitch),-2.309,2.309)
  focus.y=clamp(focus.y+y*Math.cos(pitch),.103,model.height+.144)
  dirty=true
 }
 function magnify(k,x,y){
  if(view==='dash')return
  const prev=reference/zoom
  zoom=clamp(zoom*k,.722,Math.min(6.25,reference/.808))
  if(x!=null){
   const rect=canvas.getBoundingClientRect(),scale=(prev-reference/zoom)/rect.height
   pan((x-rect.x-rect.width/2)*scale,(rect.y+rect.height/2-y)*scale)
  }
  tools.querySelector('output').textContent=Math.round(zoom*100)+'%'
  dirty=true
 }
 function fingers(){
  const [[a,b],[c,d]]=[...pointers.values()]
  return {x:(a+c)/2,y:(b+d)/2,d:Math.max(1,Math.hypot(a-c,b-d))}
 }
 canvas.addEventListener('wheel',e=>{
  if(!active||view==='dash'||e.ctrlKey||e.metaKey)return
  e.preventDefault()
  magnify(Math.exp(-clamp(e.deltaY*(e.deltaMode?12:1),-270,270)*.0013),e.clientX,e.clientY)
 },{passive:false})
 canvas.addEventListener('dblclick',()=>{if(active)preset('whole')})
 canvas.addEventListener('contextmenu',e=>{if(active)e.preventDefault()})
 canvas.addEventListener('pointerdown',e=>{
  if(!active||view==='dash')return
  const x=e.clientX,y=e.clientY
  canvas.setPointerCapture(e.pointerId);pointers.set(e.pointerId,[x,y])
  if(pointers.size===1)drag={id:e.pointerId,x,y,pan:e.button!==0||e.shiftKey}
  else{drag=null;pinch=fingers()}
 })
 canvas.addEventListener('pointermove',e=>{
  if(!active||view==='dash'||!pointers.has(e.pointerId))return
  pointers.set(e.pointerId,[e.clientX,e.clientY])
  if(pinch&&pointers.size>=2){
   const next=fingers()
   magnify(next.d/pinch.d,next.x,next.y)
   const scale=span/canvas.clientHeight
   pan((pinch.x-next.x)*scale,(next.y-pinch.y)*scale);pinch=next
  }else if(drag?.id===e.pointerId){
   const x=e.clientX-drag.x,y=e.clientY-drag.y
   if(drag.pan)pan(-x*span/canvas.clientHeight,y*span/canvas.clientHeight)
   else{
    heading-=x*2*pi/canvas.clientWidth
    pitch=clamp(pitch+y*2.48/canvas.clientHeight,-.038,1.39)
   }
   drag.x=e.clientX;drag.y=e.clientY;dirty=true
  }
 })
 function end(e){
  pointers.delete(e.pointerId)
  if(pointers.size<2)pinch=null
  if(drag?.id===e.pointerId)drag=null
  if(pointers.size===1){
   const [id,[x,y]]=[...pointers][0];drag={id,x,y,pan:false}
  }
 }
 for(const k of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(k,end)
 return {mount,close,select,draw,alter,key,tick,
  get active(){return active},
  get inside(){return active&&view==='dash'},
  get night(){return night},
  get opening(){return active?opening:0},
  get doorSide(){return view==='seats'?-1:0},
  get light(){return lamps?'low':'off'}
 }
}
