import * as T from 'three'
import {handleView} from './handle-view.js'
import {wheelStudy} from './wheel-view.js'
import {glassKeys,glassState,hasRearWindows,switchGlass,moveGlass} from './windows.js'
import {cardCamera,consoleCamera} from './detail-camera.js'
import {lampTravel} from './pop-up.js'
import {driverPreview,pedalsPanel} from './driver-preview.js'
import {cargoMotion} from './cargo-motion.js'
import {icon} from './hud.js'
import {backdrop,polishedFloor,studioExposure} from './studio-stage.js'
import {downloadPNG} from './download.js'

const clamp=T.MathUtils.clamp,pi=Math.PI
const views={whole:'整车',front:'车头',side:'侧面',rear:'车尾',wheels:'轮毂',bay:'俯视',trunk:'后备箱',seats:'内饰',row:'后排',bucket:'桶椅',console:'中控',dash:'驾驶席'}
const paths={
 rotor:'M17 5A9 9 0 1 0 19 18M12 9A3 3 0 1 0 12 15A3 3 0 1 0 12 9M16 8L19 5Q24 9 21 16L17 15Z',
 axle:'M6 6V18M18 6V18M6 12H18M4 4H8V8H4ZM16 4H20V8H16ZM4 16H8V20H4ZM16 16H20V20H16Z',
 roll:'M7 5A9 9 0 1 1 3 14M3 5V10H8M10 9L15 12L10 15Z',
 glass:'M3 18V12L9 5H21V18H3ZM14 8V15M11 12L14 15L17 12',
 driver:'M3 14A9 9 0 0 1 21 14V18C18 20 10 21 4 19L3 14ZM4 10H14L13 14H3M14 17H17',
 expand:'M4 9V4H9M15 4H20V9M20 15V20H15M9 20H4V15',
 back:'M19 12H5M11 6L5 12L11 18',prev:'M15 5L8 12L15 19',next:'M9 5L16 12L9 19',
 light:'M3 12Q3 5 10 5L13 6V18L10 19Q3 19 3 12ZM16 7L21 5M16 12L21 10M16 17L21 15',
 lid:'M3 18L4 13L13 12L16 9L21 10V18H3ZM4 12L10 5L14 11M7 18V20M18 18V20',
 hatch:'M2 18L3 13L9 12L13 9L19 11L22 15V18H2ZM16 10L17 4H22M6 18V20M18 18V20',
 floor:'M3 18L5 11H19L21 18H3ZM8 12L9 8H15L16 12M12 8V2M9 5L12 2L15 5',
 door:'M3 11L10 4H20V20H3ZM4 11H20M14 14H17',
 panel:'M3 12L9 5H21V20H3ZM3 12H21M8 15L11 17H17',
 wiper:'M6 18L2 8Q12 3 22 8L18 18Q12 16 6 18ZM11 19L17 11M7 10Q12 8 17 10',
 turn:'M6 9V4L2 8L6 12V9H15A5 5 0 1 1 15 19H9',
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
 control('glass','升降车窗 /','车窗')+control('driver','展示车手 Q','车手')+control('save','保存展厅照片 F2','','camera')+'<button class="viewerDrive" data-action="useCar"></button></div>'+
 '<div class="viewerStatus" role="status"></div>'+
 '<div class="viewerSwitches">'+control('axle','切换前后轮 P','后轮')+control('rotor','隐藏或装回车轮 H','制动')+control('roll','车轮慢转 R','慢转')+control('door','车门 O','车门')+control('lid','机盖 H','机盖')+
 control('hatch','开关尾门 U','尾门')+control('floor','掀起或放下行李厢地板 F','地板')+control('turn','后排视角换向 P','回看')+control('light','车灯 L','车灯')+
 control('panel','查看门板 H','门板')+control('wiper','试刮一次 T','雨刮')+control('night','切换展厅灯光','夜景')+'</div>'+
 '<div class="viewerScale">'+control('plus','放大')+'<output></output>'+control('minus','缩小')+control('reset','恢复视角')+'</div>'+
 '<div class="viewerDock"><div class="viewerViews">'+Object.entries(views).map(([k,v])=>control(k,v,v,null)).join('')+
 '</div>'+pedalsPanel+'<div class="viewerHint">拖动环绕　·　滚轮缩放　·　右键平移　·　双击复位</div></div></div>'

// Expanded inspection borrows the existing car and renderer. None of these
// controls change the road camera, save data, engine or parked vehicle state.
export function makeShowcase(renderer,studio,platform,canvas,repaint,pick){
 let root,menu,tools,active=false,night=false,lamps=true,popup=1,open=false,opening=0
 const luggage=cargoMotion(),wheel=wheelStudy(),driver=driverPreview(),handles=handleView(canvas)
 const dome=new T.PointLight(0xffebcf,1,1.82,2)
 let secondRow=false,buckets=false,lookingBack=false
 const frontSeat=()=>view==='bucket'||secondRow&&view==='seats'
 const cabinView=()=>view==='row'||frontSeat()||view==='console'
 let glazing=glassState()
 const paneIndex=()=>view==='row'?2:frontSeat()?(lookingBack?0:1):3
 const glassAction=()=>['windowLeft','windowRight','windowRear','windowAll'][paneIndex()]
 let panel=false,covered=false,cover=0,selector=0
 const options=()=>model.id==='ferrari'?'DR':'PRND'
 const displayGear=()=>view==='console'&&buckets?options()[selector]:undefined
 let bayName='俯视',canLift=false,raised=false,lift=0,sweep=0
 let view='whole',model,heading=-.867,pitch=.158,zoom=1,reference=3,span=3,dirty=false
 let drag=null,pinch=null,floor,timer,lastHandle=-Infinity
 const focus=new T.Vector3()
 const illuminate=studioExposure(renderer,studio)
 const pointers=new Map()
 const button=id=>tools.querySelector('[data-studio="'+id+'"]')
 function mount(node){
  root=node;menu=node.parentElement
  root.insertAdjacentHTML('beforeend',chrome)
  tools=root.querySelector('.showcaseTools')
  driver.mount(tools)
  root.querySelector('.showFloor').insertAdjacentHTML('afterbegin','<canvas class="studioBackground" width="512" height="512" aria-hidden="true"></canvas>')
 }
 function update(){
  if(!active)return
  menu.classList.toggle('nightStudio',night)
  menu.classList.toggle('dashStudio',view==='dash')
  tools.classList.toggle('demonstrating',driver.enabled)
  tools.classList.toggle('driverStudy',!!driver.angle)
  tools.classList.toggle('closeStudy',!!driver.angle||['wheels','bay','trunk','seats','row','bucket','console'].includes(view))
  const bg=root.querySelector('.studioBackground')
  const key=night?'night':view==='dash'?'dash':'day'
  if(bg.dataset.light!==key){
   backdrop(bg.getContext('2d'),night,view==='dash')
   bg.dataset.light=key
  }
  for(const k of Object.keys(views))button(k).setAttribute('aria-pressed',String(!driver.angle&&k===view))
  for(const [k,on] of Object.entries({driver:driver.enabled,door:open,panel,lid:raised,hatch:luggage.open,floor:luggage.raised,light:lamps,wiper:sweep>0,night}))button(k).setAttribute('aria-pressed',String(on))
  const inside=cabinView()
  const glass=button('glass'),index=paneIndex(),stops=glazing.stops
  const mixed=index===3&&stops.slice(1,secondRow?3:2).some(t=>t!==stops[0])
  const stop=index===3?stops[0]:stops[index]
  glass.lastChild.textContent=mixed?'分控':['车窗','半开','降下'][2*stop]
  glass.title=['主驾','副驾','后排','全部'][index]+'车窗 · '+(mixed?'全部升起':['半开','降下','升起'][2*stop])+' /'
  glass.setAttribute('aria-label',glass.title)
  glass.setAttribute('aria-pressed',mixed?'mixed':String(stop>0))
  glass.hidden=button('driver').hidden=view==='dash'
  const cargo=view==='trunk',wheels=view==='wheels'
  wheel.update(button,wheels)
  button('door').hidden=wheels
  button('lid').hidden=!canLift||inside||cargo||wheels
  button('hatch').hidden=!secondRow||inside||view==='dash'||wheels
  button('floor').hidden=!cargo
  const tunnel=view==='console'
  button('wiper').hidden=cargo||frontSeat()||tunnel||wheels
  button('panel').hidden=!frontSeat()
  button('panel').lastChild.textContent=panel?'座椅':'门板'
  button('panel').title=panel?'返回座椅 H':'查看门板 H'
  button('panel').setAttribute('aria-label',button('panel').title)
  button('console').hidden=!secondRow&&!buckets
  button('trunk').hidden=!secondRow
  tools.classList.toggle('sixSwitches',secondRow&&!inside&&!cargo&&view!=='dash'&&!wheels)
  button('turn').hidden=!inside
  const turn=button('turn')
  if(tunnel&&buckets){
   turn.lastChild.textContent=displayGear()+' 挡'
   turn.title='演示挡位 P，当前 '+displayGear()+' 挡'
  }else{
   turn.lastChild.textContent=tunnel?(covered?'开盖':'合盖'):frontSeat()?(lookingBack?'副驾':'主驾'):lookingBack?'向前':'回看'
   turn.title=tunnel?'开关中控滑盖 P':frontSeat()?'主副驾座椅切换 P':'后排视角换向 P'
  }
  turn.setAttribute('aria-label',turn.title)
  if(tunnel&&secondRow)turn.setAttribute('aria-pressed',String(covered))
  else turn.removeAttribute('aria-pressed')
  const flip=model?.id==='drift'
  button('light').lastChild.textContent=flip?'跳灯':'车灯'
  button('light').title=flip?'开合跳灯 L':'车灯 L'
  button('light').setAttribute('aria-label',button('light').title)
  button('door').lastChild.textContent=view==='row'?'后门':'车门'
  button('bucket').hidden=!buckets
  button('row').hidden=!secondRow
  const seats=button('seats')
  seats.textContent=seats.title=secondRow?'前排':'内饰'
  seats.setAttribute('aria-label',seats.title)
  button('door').disabled=button('wiper').disabled=button('lid').disabled=button('light').disabled=view==='dash'
  let text
  if(tunnel&&buckets)text='P 切换演示挡位　·　拖动环顾　·　滚轮变焦'
  else if(tunnel)text='拖动环顾　·　P 开合滑盖　·　滚轮变焦'
  else if(panel)text='H 返回座椅　·　P 切换左右门　·　O 开关车门'
  else if(cargo)text='U 开合尾门　·　F 掀起地板　·　拖动环绕　·　滚轮变焦'
  else if(frontSeat())text='P 切换主副驾　·　H 门板　·　Q 车手　·　滚轮变焦'
  else if(view==='row')text='拖动环顾　·　P 前后换向　·　O 后门　·　滚轮变焦'
  else if(view==='dash')text='驾驶席预览　·　仪表使用演示数据'
  else if(handles.enabled)text=matchMedia('(pointer:coarse)').matches?'点把手开关车门　·　单指环绕　·　双指缩放':'点击把手单独开门　·　拖动环绕　·　滚轮缩放'
  else text=matchMedia('(pointer:coarse)').matches?'单指环绕　·　双指缩放和移动':'拖动环绕　·　滚轮缩放　·　右键平移　·　双击复位'
  if(!wheels)tools.querySelector('.viewerHint').textContent=text
  tools.querySelector('output').textContent=Math.round(zoom*100)+'%'
 }
 function select(index,car,label,count){
  if(handles.enabled){handles.reset();open=false;opening=0}
  model=car;popup=+lamps
  secondRow=hasRearWindows(car.id)
  glazing=glassState()
  buckets=car.id==='porsche'||car.id==='ferrari'
  if((view==='row'&&!secondRow)||(view==='bucket'&&!buckets))view='seats'
  if(view==='trunk'&&!secondRow)view='rear'
  if(view==='console'&&!secondRow&&!buckets)view='seats'
  luggage.reset()
  bayName=car.id==='ferrari'?'机舱':car.hasFrunk?'前备箱':'俯视'
  canLift=bayName!=='俯视';raised=false;lift=0;sweep=0
  if(!tools)return
  button('bay').textContent=bayName
  button('bay').setAttribute('aria-label',bayName);button('bay').title=bayName
  const tip=(car.id==='ferrari'?'开关发动机舱盖':'开关前备箱盖')+' H'
  button('lid').title=tip;button('lid').setAttribute('aria-label',tip)
  tools.querySelector('.viewerIdentity strong').textContent=car.code
  tools.querySelector('.viewerIdentity small').textContent=(car.brand?car.brand+' · ':'')+car.label
  tools.querySelector('.viewerCycle b').textContent=(index+1)+' / '+count
  tools.querySelector('.viewerDrive').textContent=label
  if(active)preset(view)
 }
 function hasView(k){
  if(k==='bucket')return buckets
  if(k==='console')return buckets||secondRow
  return secondRow||!['row','trunk'].includes(k)
 }
 function preset(k){
  const h=model.height,high=Math.max(0,h-1.42)
  if(!hasView(k))return
  const interactive=!driver.angle&&(secondRow||buckets)&&['whole','side','front','rear'].includes(k)
  if(handles.enabled&&!interactive){handles.reset();open=false;opening=0}
  if(cabinView())open=false
  if(interactive&&!handles.enabled)handles.reset(secondRow?4:2,open,open?opening:0)
  panel=covered=false;cover=selector=0
  wheel.reset()
  view=k;zoom=1;raised=k==='bay'&&canLift;sweep=0
  luggage.set(k==='trunk')
  heading=-.85;pitch=.148;focus.set(0,h*.474,0)
  if(k==='front'||k==='rear')focus.y=h*.388
  if(k==='front'){heading=0;pitch=.089}
  if(k==='side'){heading=-pi/2;pitch=.048}
  if(k==='rear'){heading=pi;pitch=.083}
  if(k==='wheels'){
   heading=-1.347;pitch=.116;open=false
  }
  if(k==='bay'){
   open=false
   if(model.id==='ferrari'){
    heading=-2.965;pitch=1.025
    focus.set(0,.936,1.223)
   }else if(canLift){
    heading=-.314;pitch=.729
    focus.set(0,h*.611,-1.651)
   }else{
    heading=-pi/2;pitch=1.39;focus.set(0,h*.512,0)
   }
  }
  if(k==='trunk'){
   open=false;heading=-2.856;pitch=.163
   focus.set(0,h*.651,1.772)
  }
  if(k==='seats'&&!secondRow){
   heading=-2.166;pitch=.196;open=true
   focus.set(-.522,h*.492,-.223)
  }
  if(cabinView()){
   open=false;opening=0
   orient(frontSeat()&&driver.enabled)
  }
  if(driver.angle)heading=pitch=0
  update();dirty=true
 }
 function orient(reverse){
  lookingBack=reverse
  if(panel||view==='console')heading=pitch=0
  else if(frontSeat()){
   heading=(reverse?1:-1)*(secondRow?2.383:2.372)
   pitch=secondRow?.266:.224
  }else{heading=reverse?pi:0;pitch=reverse?.257:.57}
  zoom=1
 }
 function activate(value){
  glazing=glassState();handles.reset()
  active=value;menu.classList.toggle('inspecting',active)
  menu.scrollTop=0;drag=pinch=null;pointers.clear()
  panel=covered=false;cover=0
  night=false;open=false;opening=0;lamps=true;popup=1;lift=0;raised=false;sweep=0
  driver.set()
  luggage.reset()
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
  driver.close();handles.reset()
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
   const label=view==='wheels'?wheel.title():driver.angle?['','车手','踏板'][driver.angle]:view==='bay'?bayName:frontSeat()?(lookingBack?'主驾':'副驾')+(panel?'门板':buckets?'桶椅':'座椅'):views[view]
   await downloadPNG(image,model.code+'-'+label)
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
  if(view==='wheels'&&['roll','rotor','axle'].includes(k)){
   wheel.action(k)
   if(k==='rotor')zoom=1
  }
  else if((k==='glass'||k.startsWith('window'))&&view!=='dash'){
   switchGlass(glazing,k==='glass'?glassAction():k,secondRow)
  }
  else if(k==='panel'&&frontSeat()){
   panel=!panel
   if(panel)driver.set(false)
   open=panel
   orient(lookingBack)
  }
  else if(k==='driver'&&frontSeat()){
   if(panel)open=panel=false
   driver.set(!driver.enabled)
   if(driver.enabled)orient(true)
  }
  else if(k==='driver'||k==='angle'){
   const enabled=k==='angle'||!driver.enabled
   const angle=k==='angle'?(driver.angle+1)%3:+enabled
   const reset=driver.angle||angle
   driver.set(enabled,angle)
   if(reset)preset('whole')
  }
  else if(k==='turn'&&view==='console'){
   if(buckets)selector=(selector+1)%options().length
   else covered=!covered
  }
  else if(k==='turn'&&cabinView())orient(!lookingBack)
  else if(k in views){
   if(!hasView(k))return
   if(driver.enabled)driver.set(k!=='dash')
   preset(k)
  }
  else if(k==='night')night=!night
  else if(k==='lid'&&view!=='dash'&&!cabinView()&&canLift)raised=!raised
  else if(k==='hatch'&&secondRow&&!cabinView()&&view!=='dash'){
   luggage.set(!luggage.open)
  }
  else if(k==='floor'&&secondRow&&!cabinView()&&view!=='dash'){
   if(driver.angle)driver.set(true)
   if(view!=='trunk')preset('trunk')
   luggage.toggleBoard()
  }
  else if(k==='door'&&view!=='dash')open=handles.enabled?handles.set(!open):!open
  else if(k==='light'&&view!=='dash')lamps=!lamps
  else if(k==='wiper'&&view!=='dash'&&!button('wiper').hidden&&!sweep)sweep=.0001
  else if(k==='reset')preset(cabinView()?view:'whole')
  else if(k==='plus'||k==='minus')magnify(k==='plus'?1.25:.8)
  dirty=true;update()
 }
 function key(k){
  if(!active)return false
  if(driver.key(k))return true
  if(view==='wheels'){
   const action={KeyP:'axle',KeyH:'rotor',KeyR:'roll'}[k]
   if(action){alter(action);return true}
  }
  const a={...glassKeys,Slash:'glass',KeyQ:'driver',KeyG:driver.enabled?'angle':null,F2:'save',KeyP:cabinView()?'turn':buckets?'bucket':'row',KeyO:'door',KeyV:'console',KeyH:frontSeat()?'panel':'lid',KeyU:'hatch',KeyF:'floor',KeyL:'light',KeyT:'wiper',KeyN:'night',KeyC:view==='dash'?'whole':'dash',Escape:'back',
   NumpadAdd:'plus',Equal:'plus',NumpadSubtract:'minus',Minus:'minus',Digit0:'reset',Home:'reset'}[k]
  if(!a)return false
  alter(a);return true
 }
 function tick(dt){
  if(!active)return
  if(view==='wheels'&&wheel.tick(dt))dirty=true
  if(driver.tick(dt))dirty=true
  if(moveGlass(glazing,dt))dirty=true
  if(model.id==='drift'&&popup!==+lamps){
   popup=lampTravel(popup,lamps,dt)
   dirty=true
  }
  if(sweep){
   sweep+=clamp(dt,0,.12)/1.48
   if(sweep>=1){
    sweep=0;button('wiper').setAttribute('aria-pressed','false')
   }
   dirty=true
  }
  if(cover!==+covered){
   const step=clamp(dt,0,.1)*1.86
   cover+=clamp(+covered-cover,-step,step)
   dirty=true
  }
  if(handles.enabled){
   if(handles.tick(dt)){opening=handles.opening;dirty=true}
  }else if(opening!==+open){
   const delta=clamp(dt,0,.12)*(panel?1.29:2.75)
   opening=open?Math.min(1,opening+delta):Math.max(0,opening-delta)
   dirty=true
  }
  if(lift!==+raised){
   const delta=clamp(dt,0,.12)*1.59
   lift=raised?Math.min(1,lift+delta):Math.max(0,lift-delta)
   dirty=true
  }
  if(luggage.step(dt))dirty=true
  if(!dirty)return
  dirty=false;repaint()
 }
 function draw(camera,body,aspect){
  const tall=Math.max(0,model.height-1.44)
  const wheels=view==='wheels',insideWheel=wheels&&wheel.cutaway
  if(wheels)wheel.aim(body,focus,tools.querySelector('.viewerHint'))
  const detail=view==='bay'&&canLift,cargo=view==='trunk'
  const fullHeight=clamp(.986+100/canvas.clientHeight,1.055,1.238)
  const lower=cargo?(model.id==='modely'?2.926:2.51):detail?(model.id==='ferrari'?2.44:2.78):wheels?(insideWheel?.934:1.458+tall*.51):view==='seats'?1.885+tall*1.15:
   view==='front'||view==='rear'?(2.582+tall*1.71)*fullHeight:2.977+tall*1.52
  const narrow=canvas.clientWidth<=640
  const wide=cargo?(narrow?2.87:3.846):detail?(narrow?2.43:3.25):wheels?(insideWheel?(narrow?1.16:1.777):(narrow?1.61:2.37)):view==='seats'?(narrow?2.63:3.43):
   view==='front'||view==='rear'?(narrow?2.91:3.79)+opening*1.65:(narrow?5.57:6.85)+opening*.91
  // The mid-engine hatch rises much higher than the three front lids.
  // Allow space for the preset bar below the nearest wheel even at 21:9.
  const {hatch,board}=luggage
  const travel=['whole','front','rear','side'].includes(view)?Math.max(lift,hatch):0
  const rearHatch=model.id==='ferrari',shift=travel*(rearHatch?.393:.135)+hatch*.147
  const expanded=rearHatch?4.26:3.857+tall*1.345
  reference=Math.max(lower+(expanded-lower)*travel,wide/aspect)
  span=reference/zoom
  const tray=cargo?T.MathUtils.smoothstep(board,0,1):0
  const distance=span*(1-.476*tray)/(2*Math.tan(camera.fov*pi/360))
  const ground=distance*Math.cos(Math.min(1.493,pitch+.592*tray))
  camera.position.set(ground*Math.sin(heading),Math.sin(Math.min(1.493,pitch+.592*tray))*distance,-ground*Math.cos(heading)).add(focus)
  camera.position.y=Math.max(.089,camera.position.y)
  if(shift||tray){
   const y=shift-tray*(model.id==='modely'?.544:.428),z=.151*tray
   camera.position.y+=y;camera.position.z+=z
   camera.lookAt(focus.x,focus.y+y,focus.z+z)
  }else camera.lookAt(focus)
  // A very narrow portrait viewport needs more than 50 m of camera range.
  const fov=camera.fov,near=camera.near
  if(driver.angle){
   driver.look(camera,body.getObjectByName('passenger compartment').userData.seat,aspect,zoom,heading,pitch)
   camera.position.y+=body.children[0].position.y
  }else if(panel){
   cardCamera(camera,model.id,lookingBack?-1:1,opening,aspect,zoom,heading,pitch,body.children[0].position.y)
  }else if(view==='console'){
   consoleCamera(camera,model.id,aspect,zoom,heading,pitch,body.children[0].position.y)
  }else if(cabinView()){
   const base=model.id==='modely'?.495:.371
   const crew=secondRow&&frontSeat()&&lookingBack&&driver.enabled
   if(crew)camera.position.set(.186,base+.705,-.467)
   else if(secondRow&&frontSeat())camera.position.set(lookingBack?.142:-.142,base+.656,-.456)
   else if(view==='bucket')camera.position.set(lookingBack?.157:-.157,.942,-.389)
   else camera.position.set(0,base+.628,lookingBack?-.012:.744)
   camera.position.y+=body.children[0].position.y
   camera.rotation.set(-pitch+(crew?.164:0),heading,0,'YXZ')
   const lens=(crew?77:frontSeat()?(secondRow?64:73):lookingBack?72:83)*Math.max(1,1.14/aspect)
   camera.fov=clamp(lens/zoom,23,101)
   camera.near=.018
  }
  camera.far=distance+12
  camera.aspect=aspect;camera.updateProjectionMatrix()
  const prev=studio.environmentIntensity,mode=renderer.toneMapping,exposure=renderer.toneMappingExposure
  try{
   platform.visible=false
   renderer.toneMapping=T.NeutralToneMapping
   illuminate(night)
   if(cabinView()||driver.angle){
    // Inside the car the roof cuts out almost all of the studio key.
    // Use a short-range reading light just in front of the shoulder line.
    const y=body.getObjectByName('passenger compartment').userData.seat.y
    dome.position.set(0,y+.709+body.children[0].position.y,-.21)
    dome.color.set(night?0xffd2a8:0xfff7ec);dome.intensity=night?.862:.716
    if(panel&&opening>0){
     const x=T.MathUtils.smoothstep(opening,.16,1)
     dome.position.x=(lookingBack?-1:1)*.991*x
     dome.position.z+=.303*x
     dome.intensity+=(buckets?.73:.284)*x
    }
    studio.add(dome)
   }
   floor??=polishedFloor(renderer,studio)
   if(wheels)wheel.render(body,()=>floor(body,camera,night))
   else floor(body,camera,night)
   if(handles.enabled)handles.project(camera,body)
  }finally{
   dome.removeFromParent()
   camera.near=near;camera.fov=fov;camera.updateProjectionMatrix()
   if(night)illuminate(false)
   renderer.toneMapping=mode;renderer.toneMappingExposure=exposure
   studio.environmentIntensity=prev;platform.visible=true
  }
 }
 function pan(x,y){
  if(cabinView()||driver.angle)return
  const sin=Math.sin(heading),cos=Math.cos(heading)
  focus.x=clamp(focus.x-x*cos-y*sin*Math.sin(pitch),-1.372,1.372)
  focus.z=clamp(focus.z-x*sin+y*cos*Math.sin(pitch),-2.309,2.309)
  focus.y=clamp(focus.y+y*Math.cos(pitch),.103,model.height+.144)
  dirty=true
 }
 function magnify(k,x,y){
  if(view==='dash')return
  const prev=reference/zoom
  zoom=driver.angle?clamp(zoom*k,.78,2.16):cabinView()?clamp(zoom*k,.78,3):clamp(zoom*k,.722,Math.min(6.25,reference/(view==='wheels'?.347:.808)))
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
 canvas.addEventListener('dblclick',e=>{if(active&&e.timeStamp-lastHandle>480)alter('reset')})
 canvas.addEventListener('pointerleave',()=>handles.preview(-1))
 canvas.addEventListener('contextmenu',e=>{if(active)e.preventDefault()})
 canvas.addEventListener('pointerdown',e=>{
  if(!active||view==='dash')return
  const x=e.clientX,y=e.clientY
  canvas.setPointerCapture(e.pointerId);pointers.set(e.pointerId,[x,y])
  if(pointers.size===1){
   const pan=!cabinView()&&(e.button!==0||e.shiftKey)
   drag={id:e.pointerId,x,y,pan,hit:pan?-1:handles.hit(e)}
  }else{handles.preview(-1);drag=null;pinch=fingers()}
 })
 canvas.addEventListener('pointermove',e=>{
  if(!active||view==='dash')return
  if(!pointers.has(e.pointerId)){
   if(handles.enabled&&!e.buttons&&e.pointerType==='mouse')handles.preview(handles.hit(e))
   return
  }
  pointers.set(e.pointerId,[e.clientX,e.clientY])
  if(pinch&&pointers.size>=2){
   const next=fingers()
   magnify(next.d/pinch.d,next.x,next.y)
   const scale=span/canvas.clientHeight
   pan((pinch.x-next.x)*scale,(next.y-pinch.y)*scale);pinch=next
  }else if(drag?.id===e.pointerId){
   const x=e.clientX-drag.x,y=e.clientY-drag.y
   if(drag.hit>=0){
    if(Math.hypot(x,y)<7)return
    drag.hit=-1
   }
   handles.preview(-1)
   if(driver.angle){
    heading=clamp(heading+x*2.6/(canvas.clientWidth*zoom),-.76,.76)
    pitch=clamp(pitch-y*1.8/(canvas.clientHeight*zoom),-.74,.77)
   }else if(cabinView()){
    heading+=x*3.5/(canvas.clientWidth*zoom)
    pitch=clamp(pitch-y*2.27/(canvas.clientHeight*zoom),-.644,1.172)
   }else if(drag.pan)pan(-x*span/canvas.clientHeight,y*span/canvas.clientHeight)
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
  if(drag?.id===e.pointerId){
   if(e.type==='pointerup'&&active&&handles.enabled&&drag.hit>=0&&Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<7){
    lastHandle=e.timeStamp
    open=handles.toggle(drag.hit);dirty=true;update()
   }
   drag=null
  }
  if(pointers.size===1){
   const [id,[x,y]]=[...pointers][0];drag={id,x,y,pan:false}
  }
 }
 for(const k of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(k,end)
 return {mount,close,select,draw,alter,key,tick,
  get active(){return active},
  get demo(){return active?driver.state:null},
  get handles(){return active?handles.state:null},
  get inside(){return active&&view==='dash'},
  get rearView(){return active&&view==='row'},
  get panes(){return glazing.panes},
  get consoleClosed(){return active&&view==='console'?cover:0},
  get displayGear(){return displayGear()},
  get showTrim(){return active&&cabinView()},
  get night(){return night},
  get wipe(){return active?(.5-.5*Math.cos(2*pi*sweep)):0},
  get opening(){return active?opening:0},
  get lift(){return active?lift:0},
  get hatch(){return active?luggage.hatch:0},
  get cargoFloor(){return active?luggage.board:0},
  get doorSide(){return frontSeat()?(lookingBack?-1:1):view==='seats'?-1:0},
  get popup(){return popup},
  get light(){return lamps?'low':'off'}
 }
}
