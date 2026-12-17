import * as T from 'three'
import {race,advanceRace,record,book,chrono} from './motorsport.js'
import {club,leaders,podium} from './club.js'
import {grid,raceway} from './circuit.js'
import {buildRegion} from './region-view.js'
import {homes,closeHome,destinations} from './places.js'
import {makeParty} from './party.js'
import {navigation} from './navigation.js'
import {residence} from './residence.js'
import {makeCollection} from './collection.js'
import {walking} from './walk.js'
import {buildCircuit} from './circuit-view.js'
import {buildCity} from './buildings.js'
import {mood} from './sky.js'
import {makeClimate} from './climate.js'
import {makeClimateUI} from './climate-ui.js'
import {makeRain,covered} from './rain.js'
import {makeWindscreen} from './windscreen.js'
import {stations,roads,H,overBridge} from './roads.js'
import {spawn,fitCar,solids,move,clamp,dist,swapStation,mix} from './physics.js'
import {makeLife,money} from './life.js'
import {cityHub,account,chooseMode,orderBoard,purchase,settlement,jobResult} from './life-ui.js'
import {order,jobProgress,jobPay,opponentZ,opponentSpeed} from './jobs.js'
import {makeDriving,carKeys} from './driving.js'
import {makeReverse} from './reverse.js'
import {makeTraffic} from './traffic.js'
import {missions,gates,medals,colors} from './routes.js'
import {makePhoto} from './photo.js'
import {roadOcclusion} from './studio-depth.js'
import {mirrorRender} from './door-mirror.js'
import {makePaintProbe} from './clearcoat.js'
import {makeGT} from './gt.js'
import {makeVehicle} from './vehicles.js'
import {cars} from './cars.js'
import {makeWorkshop} from './workshop.js'
import {modBook,tune} from './mods.js'
import {makeGarage} from './garage.js'
import {stockCards} from './stock-cards.js'
import {warmMaterials} from './warm-materials.js'
import {tireMarks} from './effects.js'
import {makeAudio} from './audio.js'
import {makePlan,heading,el,icon,btn,key,fmtDist,hud} from './hud.js'

function init(){
 const scene=new T.Scene(),canvas=el('scene')
 const renderer=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance',alpha:false})
 const cam=new T.PerspectiveCamera(56,innerWidth/innerHeight,.18,6000);scene.add(cam)
 const storage='pujiang.drive.v1'
 let saved
 try{saved=JSON.parse(localStorage.getItem(storage)||'{}')}catch{}
 const racing=book(saved?.racing)
 let board=racing.skill
 const records=Array.from({length:6},(_,i)=>Number.isFinite(saved?.best?.[i])?saved.best[i]:null)
 const findCar=id=>cars.find(car=>car.id===id)
 const life=makeLife(saved?.life),profile=life.data
 const property=residence(life,saved?.freeHome)
 let freeCar=findCar(saved?.car)||cars[0]
 const currentCar=()=>profile.active?findCar(profile.car):freeCar
 let selectedCar=currentCar()
 const mods=modBook(saved?.mods)
 const effective=car=>tune(car,(profile.active?profile.mods:mods)[car.id])
 const access={
  cost:life.cost,get career(){return profile.active},get cash(){return profile.cash},
  install(car,draft){
   if(profile.active){
    if(!life.install(car,draft))return false
   }else mods[car.id]=draft
   if(car===selectedCar)fitCar(walk.car||p,effective(car))
   save();return true
  }
 }
 let quality=[0,1,2].includes(saved?.quality)?saved.quality:1
 let sound=false,first=false,immersive=false,seatZoom=0,savedSound=!!saved?.sound
 const climate=makeClimate(saved?.climate),env=climate.env
 function save(){
  try{localStorage.setItem(storage,JSON.stringify({quality,sound:sound||savedSound,best:records,racing,mods,freeHome:property.free,car:freeCar.id,life:profile,climate:climate.data,driving:driving.data}));return true}
  catch{return false}
 }
 const sky=mood(scene),world=solids(),city=buildCity(scene,world.addBox,sky.u),street=roads(scene,world.addBox,world.blocks,sky.u)
 const circuit=buildCircuit(scene,world.addBox,sky.u)
 const region=buildRegion(scene,world.addBox,sky.u)
 makePlan(world.blocks)
 const traffic=makeTraffic(scene),showGates=gates(scene),audio=makeAudio()
 const walk=walking(scene,world,traffic)
 const marks=tireMarks(scene),paintProbe=makePaintProbe(),shadeCar=roadOcclusion(renderer)
 const drawMirrors=mirrorRender(renderer)
 const rain=makeRain(scene,sky.u)
 const fleet=new Map()
 function getCar(spec){
  if(!fleet.has(spec))fleet.set(spec,makeVehicle('car',spec.id))
  return fleet.get(spec)
 }
 const vehicles={car:getCar(selectedCar),air:makeVehicle('air')}
 for(const a of Object.values(vehicles)){scene.add(a.body);a.body.visible=a.cockpit.visible=false}
 cam.add(vehicles.air.cockpit)
 let garage,workshop,collection,bid=-1
 const damageProfile=()=>profile.active&&!m?.loan?profile:null
 function equip(spec){
  if(spec!==selectedCar){
   stopHorn()
   scene.remove(vehicles.car.body)
   vehicles.car=getCar(spec)
   vehicles.car.body.visible=false
   scene.add(vehicles.car.body)
   selectedCar=spec
  }
  fitCar(walk.car||p,effective(spec))
  driving.reset(walk.car||p,damageProfile())
  if(p.kind==='foot')p.car=effective(spec)
  hudTick=1
 }
 function selectCar(spec){
  if(!spec)return
  if(m?.track){notify('赛道比赛期间已锁定车辆');return}
  if(m?.loan){notify('试驾期间使用借来的 F8，完成后自动还车');return}
  if(life.cost(spec)){notify(spec.code+' 尚未拥有 · 按 B 进入车库购买');return}
  if(spec!==selectedCar){
   if(profile.active)profile.car=spec.id
   else freeCar=spec
   equip(spec);save();audio.ping('mode')
  }
  notify((p.kind==='air'?'下次换乘 · ':'')+spec.name,1500)
 }
 let paintGT,windshield,wasGT=false,photo,resumeFirst,resumeFov
 const initial=property.start
 let p=initial(),lastSafe=p,mode='',m=null,index=0,clock=0,active=false,top=0,result=null
 let time=0,lag=0,lastFrame=0,delta=0,hudTick=0,step=1/90
 let yaw=p.yaw,look=-.29,elev=.045,pointer=null,relax=0,shake=0,stopToast,liftTime=0
 let qualityScale=1,slow=0,fast=0,landingView=0,coldStart=true
 const keys=new Set()
 function resize(){
  cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix()
  const pixel=Math.min([.87,1.26,1.7][quality],window.devicePixelRatio,Math.sqrt([1250000,2250000,3950000][quality]/(innerWidth*innerHeight)))
  renderer.setPixelRatio(pixel*qualityScale);renderer.setSize(innerWidth,innerHeight,false)
 }
 resize();window.addEventListener('resize',resize)
 const down=code=>keys.has(code)||(code==='ControlLeft'&&(keys.has('ControlRight')||keys.has('KeyX')))||(code==='ShiftLeft'&&keys.has('ShiftRight'))||(code==='Space'&&time<liftTime)
 const notify=(s,len=2300)=>{
  clearTimeout(stopToast);el('notice').textContent=s;el('notice').classList.add('shown')
  stopToast=setTimeout(()=>el('notice').classList.remove('shown'),len)
 }
 const navigator=navigation(scene,notify)
 const driving=makeDriving(saved?.driving,traffic,env,audio,save,notify)
 let reverse
 const weatherPanel=makeClimateUI(climate,save,notify)
 const hornButton=el('horn'),hornInputs=new Set()
 const party=makeParty(scene,()=>({p,mode,light:env.light,wipe:env.arm,horn:!!hornInputs.size}),()=>{
  if(mode==='party')party.show(el('content'))
 },notify)
 function startHorn(id){
  if(mode||p.kind!=='car')return
  gesture()
  traffic.honk(p,time)
  if(!sound){notify('已静音，按 V 开启声音后即可鸣笛',1800);return}
  if(!hornInputs.size){
   audio.horn(selectedCar.horn);party.honk()
   hornButton.setAttribute('aria-pressed','true')
  }
  hornInputs.add(id)
 }
 function stopHorn(id){
  // A keyboard and a pointer can be down together. No id means cancel all input.
  const cancel=id===undefined
  if(cancel)hornInputs.clear()
  else if(!hornInputs.delete(id)||hornInputs.size)return
  audio.horn(null,cancel)
  hornButton.setAttribute('aria-pressed','false')
 }
 function soundToggle(){
  if(sound)stopHorn()
  savedSound=false;sound=audio.enable(!sound)
  el('sound').innerHTML=icon(sound?'sound':'mute');save()
  notify(sound?'声音已开启':'声音已关闭',1300)
 }
 function setPlayer(v,intro=false){
  const foot=v.kind==='foot'
  if(v.kind!=='car'||!first)immersive=false
  seatZoom=0
  if(navigator.active&&(m||v.indoor||p.indoor||dist(p,v)>45))navigator.clear(p)
  if(p.indoor&&!v.indoor)collection.leave(vehicles.car.body)
  el('hud').classList.toggle('indoor',!!v.indoor)
  if(v.indoor){walk.clear();collection.reset()}
  if(!foot){walk.clear();v.parked=null}
  else{walk.reset();v.parked=walk.car}
  el('hud').classList.toggle('walking',foot)
  if(foot){
   el('hud').classList.remove('gt','tesla','onboard','dashboardMap','onTrack','reversing')
   el('rearCamera').hidden=el('roadInfo').hidden=true
   wasGT=false
  }
  stopHorn();hornButton.hidden=v.kind!=='car'
  marks(null);p=v;fitCar(p,effective(selectedCar));driving.reset(p,damageProfile());lastSafe={...p};yaw=p.yaw;look=intro?-.29:0;elev=intro?.045:0
  shake=0;landingView=0;liftTime=0;keys.clear();pointer=null;relax=0
  hudTick=1
 }
 function visit(id,indoor=false){
  const h=homes[id]
  if(!h)return
  if(indoor&&!property.owns(id)){bid=id;menu('bid');return}
  clearMission()
  first=false;el('hud').classList.remove('pilot')
  if(indoor){
   collection??=makeCollection(scene,walk,getCar,effective,life)
   setPlayer(collection.enter(id,selectedCar))
  }else setPlayer(property.arrival(id))
  menu('');audio.ping('mode')
  notify(h.name+(indoor?' · 走近爱车后按 Q 驶出，按 O 开门':' · 停稳按 Enter 进入车库'))
 }
 function depart(spec=selectedCar){
  if(!p.indoor)return
  if(life.cost(spec)){notify('请先购买这辆车');return}
  const id=p.house
  setPlayer(property.arrival(id))
  if(spec!==selectedCar)selectCar(spec)
  menu('');audio.ping('door')
  notify(homes[id].district+' · '+spec.name+' · 按 W 驶出')
 }
 function onFoot(){
  if(p.indoor){
   const v=collection.nearest(p)
   if(v)depart(v.spec)
   else notify('走近想驾驶的车，或按 E 驾驶当前车辆')
   return
  }
  if(m){notify('结束当前任务后可以下车');return}
  if(p.kind==='foot'){
   const car=walk.enter(p)
   if(!car){notify('靠近爱车后按 Q 上车 · 按 R 返回车旁');return}
   const {damage,dents}=car
   setPlayer(car);p.damage=damage;p.dents=dents
   audio.ping('door');notify('已上车 · '+selectedCar.code);return
  }
  if(p.kind!=='car')return
  if(Math.abs(p.speed)>.35){notify('请先停车再按 Q 下车');return}
  const person=walk.exit(p)
  if(!person){notify('旁边没有可下车的空间，换个停车位吧');return}
  setPlayer(person)
  first=false;el('hud').classList.remove('pilot')
  audio.ping('door');notify('拖动调整朝向 · Shift 跑步 · Q 上车')
 }
 function atPad(n,kind=p.kind==='foot'?'car':p.kind){
  const o=stations[n];setPlayer(spawn(kind,o.x,o.z,kind==='car'?Math.sign(o.x)*Math.PI/2:0,.19))
 }
 function nearestPad(){
  let best=0
  for(let i=1;i<stations.length;i++)if(dist(p,stations[i])<dist(p,stations[best]))best=i
  return best
 }
 function nearRace(){
  if(m)return -1
  return missions.findIndex(a=>a.kind===p.kind&&Math.hypot(a.start[0]-p.x,a.start[1]-p.z,(a.start[3]||0)-p.y)<27)
 }
 const contestants=new Map()
 function clearGrid(){
  for(const driver of contestants.values())driver.body.visible=false
  p.racing=false
 }
 function startRace(id){
  clearMission()
  m=race(id,selectedCar,racing)
  board=m.slot
  traffic.closeRoad(true,env.hour)
  for(const a of m.bots){
   if(!contestants.has(a.id)){
    const car=makeVehicle('car',a.id)
    contestants.set(a.id,car);scene.add(car.body)
   }
  }
  setPlayer(m.vehicle())
  menu('');audio.ping('mode')
 }
 function updateRivals(){
  if(!m?.track)return
  for(const a of m.bots){
   const v=contestants.get(a.id)
   v.body.visible=!a.finished&&dist(a,p)<405
   if(!v.body.visible)continue
   v.body.position.set(a.x,.056,a.z);v.body.rotation.y=a.yaw
   v.animate({dt:delta,time,occupied:true,wipe:env.arm,light:env.light,steer:a.steer,speed:a.speed,brake:a.brake,boost:false})
  }
 }
 let opponent
 const rival=[{x:-260,y:.056,z:705,yaw:0,radius:1,axles:[-1.24,1.24]}]
 function clearMission(){
  const loan=m?.loan
  if(m?.track)clearGrid()
  if(m?.sport)traffic.closeRoad(false,env.hour)
  if(opponent)opponent.body.visible=false
  m=null;active=false;index=clock=top=0;showGates(null);result=null;hudTick=1
  if(loan)equip(currentCar())
 }
 function startJob(id){
  clearMission();m=order(id)
  if(m.sport)traffic.closeRoad(true,env.hour)
  if(m.loan)equip(findCar(m.loan))
  if(m.duel&&!opponent){
   opponent=makeVehicle('car','drift')
   scene.add(opponent.body)
  }
  setPlayer(m.vehicle());showGates(m,0);menu('');audio.ping('mode')
 }
 function finishJob(reason){
  const detail=jobPay(m)
  const reward=reason?null:life.reward(m.name,detail.base,detail.xp,m.job,clock)
  result={reason,reward,detail,v:clock}
  save();audio.ping(reason?'stop':'win');showGates(null);menu('result')
 }
 function nextGate(){
  index++;showGates(m,index);audio.ping('gate');hudTick=1
 }
 function career(){
  clearMission()
  profile.active=!profile.active
  equip(currentCar())
  setPlayer(initial(),true)
  menu('hub');audio.ping('mode')
  if(!save())el('content').insertAdjacentHTML('afterbegin','<p class="muted">浏览器禁用了本地存储，生涯进度仅在当前页面保留。</p>')
 }
 function start(id){
  clearMission();m=missions[id];setPlayer(m.vehicle());showGates(m,0);menu('');audio.ping('mode')
  if(id===5)notify('按住空格升至 75 米，再向前穿环',3600)
 }
 function complete(){
  const id=m.id,v=id===1?top:clock
  const better=records[id]==null||m.better(v,records[id])
  if(better)records[id]=v
  const tier=(m.grade(v)+4)%4
  result={v,better,tier,reward:life.reward(m.name,[3200,2550,1900,1200][tier],100-tier*18)};save();audio.ping('win');showGates(null);menu('result')
 }
 function updateRun(dt){
  if(!m||result)return
  if(m.track){
   clock+=dt;top=Math.max(top,Math.abs(p.speed)*3.6)
   const status=advanceRace(m,p,dt,clock,env.wet)
   index=m.sector
   if(status==='lap'){notify('单圈计时　'+chrono(m.lapsDone.at(-1)));audio.ping('gate')}
   if(status==='finish'||status==='out'){
    result=status==='finish'?record(m,clock,racing,life):{reason:'out'}
    save();audio.ping(result.reason?'stop':'win');menu('result')
   }
   return
  }
  if(!active)active=['KeyW','KeyS','KeyQ','KeyF','Space','ControlLeft'].some(down)
  if(!active)return
  clock+=dt;top=Math.max(top,Math.abs(p.speed)*3.6)
  if(m.job!=null){
   const status=jobProgress(m,index,p,dt,clock,top)
   if(status==='next')nextGate()
   else if(status)finishJob(status==='done'?'':status)
   return
  }
  const next=m.points[index],land=m.landing&&index===m.points.length-1
  const valid=land?p.landed&&Math.abs(p.y-next.y)<.7&&dist(p,next)<20:Math.hypot(dist(p,next),p.y-next.y)<(m.air?(m.id===4?10.8:18.9):m.id===2?16:11.5)
  if(!valid)return
  if(index===m.points.length-1){complete();return}
  nextGate()
 }
 function hot(a,b){return '<div>'+a.split(' ').map(key).join(' ')+'</div><label>'+b+'</label>'}
 function menu(next){
  if(mode==='photo'){
   photo.end();first=resumeFirst;cam.fov=resumeFov
  }
  if(result&&next!=='result')clearMission()
  const fromShop=mode==='workshop'||mode==='purchase'
  if(mode==='garage'||fromShop)garage.close()
  if(mode==='climate')weatherPanel.close()
  stopHorn();mode=next;keys.clear();pointer=null;liftTime=0;lag=0;hudTick=1
  const menuEl=el('menu')
  el('overlay').hidden=!mode;el('hud').hidden=!!mode
  menuEl.classList.toggle('garage',mode==='garage'||mode==='workshop')
  menuEl.classList.toggle('climate',mode==='climate')
  menuEl.classList.toggle('hub',mode==='hub')
  menuEl.classList.toggle('party',mode==='party')
  menuEl.classList.toggle('mapDesk',mode==='map')
  menuEl.scrollTop=0
  el('overlay').classList.toggle('climate',mode==='climate')
  if(!mode){lastFrame=performance.now();el('racebox').hidden=!m;return}
  audio.update(0,p,true);el('notice').classList.remove('shown')
  menuEl.classList.toggle('compact',['bid','pause','result','help','toggleCareer','purchase'].includes(mode))
  if(mode==='photo'){
   resumeFirst=first;resumeFov=cam.fov;first=false;delta=0
   el('overlay').hidden=true
   photo??=makePhoto(renderer,renderView,resize,()=>menu(''))
   photo.begin(p.indoor?collection.nearest(p)||p:p)
   return
  }
  if(mode==='party'){party.show(el('content'));return}
  if(mode==='climate'){
   weatherPanel.open(el('content'),p.kind==='air')
   menuEl.scrollTop=0
   return
  }
  if(mode==='garage'||mode==='workshop'){
   garage??=makeGarage(getCar,effective,env,access,stockCards)
   const choice=garage.choice
   if(mode==='workshop'){
    workshop??=makeWorkshop(garage,effective,access)
    workshop.open(el('content'),choice)
   }else{
    garage.open(el('content'),selectedCar,p.kind==='air')
    if(fromShop)garage.pick(cars.indexOf(choice))
   }
   menuEl.scrollTop=0
   return
  }
  let html=''
  if(mode==='loan')html=heading('TEST DRIVE','正在试驾 F8 Tributo')+'<p class="muted">试驾结束后会自动切回自己的车。</p><div class="flex">'+btn('close','继续试驾','strong')+btn('free','结束试驾')+'</div>'
  if(mode==='hub')html=cityHub(life,m,property)
  if(mode==='residences')html=property.list(m)
  if(mode==='bid')html=property.confirm(bid)
  if(mode==='orders')html=orderBoard(life,m)
  if(mode==='ledger')html=account(life)
  if(mode==='toggleCareer')html=chooseMode(life,m)
  if(mode==='purchase')html=purchase(life,garage.choice)
  if(mode==='driving')html=driving.panel(p,m?.loan?0:Math.min(profile.cash,life.serviceCost(p)),profile.active)
  if(mode==='club')html=club(selectedCar,racing)
  if(mode==='leaders')html=leaders(racing,board)
  if(mode==='locked')html=heading('PUJIANG CIRCUIT','比赛期间已锁定车辆')+'<div class="flex">'+btn('close','继续比赛','strong')+btn('free','退出比赛')+'</div>'
  if(mode==='race'){
   html=heading('CITY EVENTS　/　06','城市挑战')+'<div class="flex">'+btn('club','浦江国际赛车场　→','strong')+btn('leaders','本机排行')+'</div>'+'<p class="muted">选择路线，直接前往起点。起步开始计时，R 键重新挑战。</p><div class="tiles">'
   for(const a of missions){
    const best=records[a.id],idx=best==null?3:(a.grade(best)+4)%4
    html+=btn('enter'+a.id,'<strong>'+icon(a.kind)+' 0'+(a.id+1)+'　'+a.type+'</strong><b>'+a.name+'</b><span class="muted">'+a.brief+'</span><span class="stat"><span>金牌 '+a.fmt(a.scores[0])+'</span><span style="color:'+colors[idx]+'">'+(best==null?'未挑战':medals[idx]+' '+a.fmt(best))+'</span></span>','tile')
   }
   html+='</div><div class="flex">'+btn('close','返回')+btn('map','查看地图')+'</div>'
  }
  if(mode==='map')html=navigator.sheet(p,m)
  if(mode==='pause'){
   html=heading('P A U S E　/　'+(p.kind==='air'?'EV–X4':selectedCar.code),'已暂停')
    +'<div class="flex">'+btn('close','继续游戏','strong')+btn('hub','城市大厅')+btn('party','双人车队')+btn('photo','拍照模式')+btn('garage','车库')+btn('map','城市地图')+btn('race','挑战')+btn('climate','时间与天气')+btn('driving','驾驶设置')+btn('help','操作说明')+'</div>'
    +'<div class="sep"></div><div class="flex">画质 '
    +['流畅','均衡','精细'].map((label,i)=>btn('quality'+i,label,'soft'+(quality===i?' active':''))).join('')
    +btn('sound',icon(sound?'sound':'mute')+(sound?'有声':'静音'))+'</div>'
    +'<div class="flex">'+btn('resetplace','返回最近换乘站')+btn('home','回到外滩')+(m?btn('free','退出挑战'):'')+'</div>'
  }
  if(mode==='help'){
   html=heading('PILOT MANUAL','操作说明')+'<div class="hotkeys">'
    +hot('Tab','城市大厅、订单、生涯、住所与双人车队')+hot('Enter','在住所门前进入私人车库，Q 选择身边的车，E 驶出')+hot('G','城市挑战和专业赛道入口')+hot('F2','拍照模式，拖动环绕、滚轮变焦、Enter 保存')+hot('W S','前进 / 刹车或后退')+hot('A D','转向')+hot('Space','汽车手刹漂移 / 飞行器垂直上升')
    +hot('X Ctrl','飞行下降，推荐 X 以免触发浏览器快捷键')+hot('Q F','飞行器向左 / 右平移')+hot('Q','停稳后上下车，步行时拖动转向')+hot('WASD Shift','步行与奔跑，空格跳跃')
    +hot('B','进入车库选车，飞行时可预选换乘车型')+hot('1–4','超跑 / 漂移街车 / 越野 SUV / 纯电轿跑')
    +hot('5–8','Model 3 / Model Y / 911 GT3 / F8 Tributo')
    +hot('J','汽车鸣笛，点按短鸣，按住长鸣，松开停止')
    +hot('Z X F','汽车左转灯 / 右转灯 / 双闪')+hot('I P O','启动或熄火 / 驻车 / 开关车门')
    +hot('[ ]','主驾 / 副驾车窗')+hot('\\ /','后排（特斯拉）/ 全部车窗')
    +hot('U','时间与天气，设置昼夜周期和氛围灯')+hot('N Y','切换时段 / 天气')
    +hot('L K','开关大灯 / 切换远近光')+hot('T','切换雨刷速度，雨天默认自动开启')
    +hot('Shift','持续加速，松开后恢复能量')+hot('E','H 区停稳后换乘，其他位置打开地图')
    +hot('C','仪表驾驶舱 / 跟车视角，拖动鼠标环顾')+hot('9','坐进实车模型，拖动环顾、滚轮变焦、双击回正。再按 9 切回仪表视角')+hot('G M','挑战列表 / 地图选点导航与直达')
    +hot('R','恢复到安全位置 / 重试挑战')+hot('V Esc','声音 / 暂停')+'</div>'+btn('pause','返回设置')+' '+btn('close','继续游戏','strong')
  }
  if(mode==='result'&&m.track)html=podium(m,result)
  else if(mode==='result'&&m.job!=null)html=jobResult(m,result)
  else if(mode==='result'){
   const {tier,v,better}=result
   html=heading('EVENT　0'+(m.id+1)+'　/　FINISH',m.name+' · '+medals[tier])+'<div class="bigNumber" style="color:'+colors[tier]+'">'+m.fmt(v)+'</div><h3>'+(better?'刷新个人纪录':'个人最佳　'+m.fmt(records[m.id]))+'</h3><div class="sep"></div><p class="muted">'+m.scores.map((v,i)=>medals[i]+' '+m.fmt(v)).join('　')+'</p>'+settlement(result.reward)+'<div class="flex">'+btn('retry','再来一次','strong')+btn('race','其他挑战')+btn('free','继续探索')+'</div>'
  }
  el('content').innerHTML=html
  if(mode==='map')navigator.bind(el('content'),p,m,index,traffic.cars)
 }
 function action(k){
  if(mode==='workshop'){
   const outcome=workshop.handle(k)
   if(k==='close'||outcome){
    menu('garage')
    if(outcome==='saved')audio.ping('gate')
   }
   return
  }
  if(k==='workshop'&&mode==='garage'&&!access.cost(garage.choice)){menu(k);return}
  if(k==='party'){menu(k);return}
  if(mode==='party'&&party.handle(k))return
  if(k==='followPeer'&&mode==='party'){
   const target=party.location()
   if(!target){menu('');notify('还未收到好友位置，请稍后再试');return}
   clearMission();if(p.indoor)depart()
   menu('')
   if(navigator.begin(p,target))notify('前往好友当前位置')
   return
  }
  if(k==='navStart'&&mode==='map'){
   const target=navigator.preview?.target
   if(!target)return
   clearMission()
   if(p.indoor)depart()
   menu('')
   if(navigator.begin(p,target))notify('开始导航 · '+target.name)
   return
  }
  if(k==='navEnd'){
   navigator.clear(p)
   if(mode==='map')menu('map')
   else notify('已结束导航')
   return
  }
  if(/^travel([0-9]|10)$/.test(k)){
   const d=destinations[Number(k.slice(6))]
   clearMission();navigator.clear(p)
   setPlayer(spawn('car',d.x,d.z,d.yaw));menu('');notify(d.name+' · 按 W 出发');return
  }
  if(k==='walk'){onFoot();return}
  if(k==='door'&&p.kind==='foot'){
   if(p.indoor?collection.door(p):walk.door(p))audio.ping('door')
   else notify('靠近爱车后可开关车门')
   return
  }
  if(k==='atHome'&&!m&&closeHome(p)>=0){
   if(Math.abs(p.speed)>.42&&p.kind==='car'){notify('请先停稳车辆');return}
   visit(closeHome(p),true);return
  }
  if(k==='residences'){menu(k);return}
  if(k==='depart'||k==='swap'&&p.indoor){depart();return}
  if(/^(visit|collection|reside|bid|payHome)[0-2]$/.test(k)){
   const n=Number(k.at(-1))
   if(k.startsWith('visit'))visit(n)
   else if(k.startsWith('collection'))visit(n,true)
   else if(k.startsWith('reside')&&property.set(property.primary()===n?null:n)){save();menu('residences')}
   else if(k.startsWith('bid')){bid=n;menu('bid')}
   else if(mode==='bid'&&bid===n&&property.buy(n)){save();menu('residences');audio.ping('win')}
   return
  }
  if(k==='garage'&&m?.track){menu('locked');return}
  if(k==='club'||k==='leaders'||k==='photo'){menu(k);return}
  if(/^board[0-4]$/.test(k)){board=Number(k.at(-1));menu('leaders');return}
  if(/^skill[0-2]$/.test(k)){board=racing.skill=Number(k.at(-1));save();menu('club');return}
  if(k==='assist'){racing.assist=!racing.assist;if(m?.track)m.assist=racing.assist;save();menu('club');return}
  if(/^heat[0-2]$/.test(k)){startRace(Number(k.at(-1)));return}
  if(k==='practice'){
   clearMission();const pad=grid(4);setPlayer(spawn('car',pad.x,pad.z,pad.yaw))
   menu('');notify('浦江国际赛车场 · 按 G 参加比赛');return
  }
  if(k==='garage'&&m?.loan){
   if(!mode)notify('请先结束试驾再进入车库')
   else menu('loan')
   return
  }
  if(k==='changeMode'&&mode==='toggleCareer'){career();return}
  if(/^job[0-5]$/.test(k)){startJob(Number(k.slice(-1)));return}
  if(k==='buy'&&mode==='purchase'){
   if(life.buy(garage.choice)){menu('');selectCar(garage.choice);save();audio.ping('win')}
   return
  }
  if(k==='road')k='driving'
  if(driving.control(k,p))return
  if(mode==='driving'&&driving.settings(k)){menu(mode);return}
  if(k==='repair'&&p.kind==='car'){
   if(m?.loan)driving.reset(p)
   else life.repair(p)
   save();menu('');notify('维修完成 · 车况 100%');return
  }
  if(['time','weather','lights','beam','wipe'].includes(k)){
   weatherPanel.shortcut(k,p.kind==='air')
   return
  }
  if(k.startsWith('pick')&&mode==='garage'){garage.pick(Number(k.slice(4)));return}
  if(k==='useCar'&&mode==='garage'){
   const choice=garage.choice
   if(access.cost(choice)){menu('purchase');return}
   menu('')
   if(p.indoor){depart(choice);return}
   if(choice!==selectedCar)selectCar(choice)
   return
  }
  if(k.startsWith('quality')){quality=Number(k.slice(-1));qualityScale=1;save();resize();menu('pause');return}
  if(k.startsWith('pad')){clearMission();atPad(Number(k.slice(-1)));menu('');notify('已到达换乘站 · 按 E 切换载具');return}
  if(k.startsWith('enter')){start(Number(k.slice(-1)));return}
  if(k==='sound'){soundToggle();if(mode==='pause')menu(mode);return}
  if(k==='close'){if(result)clearMission();menu('');return}
  if(['pause','help','race','map','garage','climate','driving','hub','orders','ledger','toggleCareer'].includes(k)){menu(k);return}
  if(k==='free'){clearMission();menu('');notify('自由探索');return}
  if(k==='retry'&&p.kind==='foot'){setPlayer({...lastSafe});notify(p.indoor?'已回到车库入口':'已返回车旁');return}
  if(k==='retry'){if(m?.track)startRace(m.discipline);else if(m?.job!=null)startJob(m.job);else if(m)start(m.id);else {setPlayer({...lastSafe});notify('已恢复到安全位置')}return}
  if(k==='resetplace'){clearMission();atPad(nearestPad());menu('');return}
  if(k==='home'){clearMission();first=false;el('hud').classList.remove('pilot');setPlayer(spawn('car',-255,422,0),true);menu('');return}
  if(k==='cam'||k==='seat'){
   if(k==='seat'&&p.kind!=='car')return
   immersive=k==='seat'&&!(first&&immersive)
   first=k==='seat'||!first
   el('hud').classList.toggle('pilot',first)
   hudTick=1;yaw=p.yaw;look=elev=seatZoom=0;pointer=null
   return
  }
  if(k==='lift'){liftTime=time+1;return}
  if(k==='swap'){
   if(p.kind==='foot'){onFoot();return}
   if(m?.points[index]?.transfer){
    if(swapStation(p)!==0||Math.abs(p.speed)>2){notify('进入西岸 H 区，停稳后按 E');return}
    m.air=m.swapped=true
    setPlayer(spawn('air',stations[0].x,stations[0].z,-Math.PI/2,.19))
    nextGate();notify('已接力 · 按住空格垂直升至 75 m');return
   }
   if(m){notify('退出当前任务后可换乘载具');return}
   const n=swapStation(p)
   if(n<0){
    if(dist(stations[nearestPad()],p)<23){notify('请先降落在 H 区');return}
    menu('map');return
   }
   if(Math.abs(p.speed)>3){notify('减速停稳后换乘');return}
   atPad(n,p.kind==='car'?'air':'car')
   audio.ping('mode');notify(p.kind==='air'?'已换乘 EV-X4 · 按住空格垂直起飞，X 下降':'已换乘 '+selectedCar.code+' · 按 W 出发')
  }
 }
 function startCountdown(){
  if(m?.track&&m.countdown>0&&!m.started){m.started=true;audio.ping('relay')}
 }
 const bound={F2:'photo',Tab:'hub',KeyB:'garage',KeyE:'swap',KeyC:'cam',Digit9:'seat',Numpad9:'seat',KeyV:'sound',KeyR:'retry',Escape:'pause',KeyG:'race',KeyM:'map',KeyH:'help',
  KeyU:'climate',KeyN:'time',KeyY:'weather',KeyL:'lights',KeyK:'beam',KeyT:'wipe'}
 const arrow={ArrowUp:'KeyW',ArrowDown:'KeyS',ArrowLeft:'KeyA',ArrowRight:'KeyD'}
 function gesture(){if(savedSound)soundToggle()}
 addEventListener('keydown',e=>{
  const k=arrow[e.code]||e.code
  if(e.metaKey||e.altKey||e.ctrlKey&&!['ControlLeft','ControlRight'].includes(k))return
  if(mode==='photo'){photo.key(e);return}
  if(mode==='garage'&&!e.repeat&&garage.viewer.key(k)){e.preventDefault();return}
  if(k==='Tab'&&mode&&mode!=='hub')return
  if(mode==='party'&&e.target.matches('textarea')&&k!=='Escape')return
  if(mode==='workshop'&&e.target.matches('input')&&k!=='Escape')return
  if(mode==='climate'&&e.target.matches('input')&&!bound[k])return
  if(k==='KeyJ'||(e.target===hornButton&&(k==='Enter'||k==='Space'))){
   e.preventDefault()
   if(!e.repeat)startHorn(k)
   return
  }
  if(/^(Digit|Numpad)[1-8]$/.test(k)){
   if(!mode||mode==='garage'){
    e.preventDefault()
    if(e.repeat)return
    gesture()
    const choice=Number(k.slice(-1))-1
    if(mode==='garage')garage.pick(choice)
    else selectCar(cars[choice])
   }
   return
  }
  if(e.target.matches('button')&&(k==='Enter'||k==='Space')&&mode)return
  if(!carKeys[k]&&!['KeyW','KeyS','KeyA','KeyD','KeyQ','KeyF','KeyX','Space','Enter','ShiftLeft','ShiftRight','ControlRight','ControlLeft'].includes(k)&&!bound[k])return
  e.preventDefault()
  if(e.repeat)return
  gesture()
  if(mode){
   if(mode==='garage'&&(k==='KeyA'||k==='KeyD'))garage.step(k==='KeyA'?-1:1)
   else if(mode==='garage'&&k==='Enter')action('useCar')
   else if(k==='KeyB'&&mode==='pause')action('garage')
   else if(k==='KeyU'&&mode==='pause')action('climate')
   else if(mode==='climate'&&['KeyC','KeyN','KeyY','KeyL','KeyK','KeyT'].includes(k))action(bound[k])
   else if(k==='Escape'||bound[k]===mode)action('close')
   else if(k==='KeyR'&&m)action('retry')
   else if(k==='KeyM'||k==='KeyG')action(bound[k])
   return
  }
  // A short press can begin and end before the next simulation frame.
  if(k==='KeyW')startCountdown()
  if(k==='KeyQ'&&p.kind!=='air')onFoot()
  else if(k==='KeyO'&&p.kind==='foot')action('door')
  else if(carKeys[k]&&p.kind==='car')action(carKeys[k])
  else if(bound[k])action(bound[k])
  else if(k==='Enter'&&p.indoor)onFoot()
  else if(k==='Enter'&&!m&&closeHome(p)>=0)action('atHome')
  else if(k==='Enter'&&raceway(p.x,p.z)&&!m)menu('club')
  else if(k==='Enter'&&nearRace()>=0)start(nearRace())
  else keys.add(k)
 })
 addEventListener('keyup',e=>{
  stopHorn(e.code)
  keys.delete(arrow[e.code]||e.code)
 })
 hornButton.addEventListener('pointerdown',e=>{
  if(e.button!==0)return
  e.preventDefault()
  hornButton.setPointerCapture(e.pointerId)
  startHorn(e.pointerId)
 })
 for(const event of ['pointerup','pointercancel','lostpointercapture']){
  hornButton.addEventListener(event,e=>stopHorn(e.pointerId))
 }
 hornButton.addEventListener('contextmenu',e=>e.preventDefault())
 document.addEventListener('click',e=>{
  const view=e.target.closest('[data-studio]')
  if(view&&mode==='garage'){view.blur();gesture();garage.viewer.alter(view.dataset.studio);return}
  const b=e.target.closest('[data-action]')
  if(b){b.blur();if(b.dataset.action!=='sound')gesture();action(b.dataset.action)}
  else if(e.target===el('overlay'))action('close')
 })
 canvas.addEventListener('pointerdown',e=>{
  gesture();canvas.setPointerCapture(e.pointerId);pointer={x:e.clientX,y:e.clientY}
 })
 canvas.addEventListener('pointermove',e=>{
  if(!pointer)return
  const factor=immersive?Math.min(1,(76+seatZoom)/76):1
  look-=(e.clientX-pointer.x)*.0055*factor
  elev=clamp(elev-(e.clientY-pointer.y)*.0045*factor,immersive?-1.03:-.65,immersive?.92:.16)
  if(immersive)look=clamp(look,-2.83,2.83)
  if(p.kind==='foot'){p.yaw+=look;look=0}
  pointer.x=e.clientX;pointer.y=e.clientY
 })
 canvas.addEventListener('wheel',e=>{
  if(!immersive||mode||e.ctrlKey||e.metaKey)return
  e.preventDefault()
  seatZoom=clamp(seatZoom+clamp(e.deltaY*(e.deltaMode?2:.061),-10,10),-47,14)
 },{passive:false})
 canvas.addEventListener('dblclick',()=>{if(immersive&&!mode)look=elev=seatZoom=0})
 const release=()=>{pointer=null;relax=time+1.7}
 canvas.addEventListener('pointerup',release);canvas.addEventListener('lostpointercapture',release)
 const pause=()=>{keys.clear();if(!mode&&time>.2)menu('pause');else stopHorn()}
 window.addEventListener('blur',pause);document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()})
 window.addEventListener('pagehide',save)
 canvas.addEventListener('webglcontextlost',()=>{el('boot').hidden=false;el('load').textContent='图形设备已重置，请刷新网页重新进入。'})
 const seatRotation=new T.Quaternion()
 const pos=new T.Vector3(),target=new T.Vector3(),offset=new T.Vector3(),anchor=new T.Vector3(),v=new T.Vector3()
 function renderFoot(){
  const car=walk.car,veh=vehicles.car
  vehicles.air.body.visible=vehicles.air.cockpit.visible=false
  veh.body.visible=!!car
  if(car){
   veh.body.position.set(car.x,car.y,car.z);veh.body.rotation.set(car.slope,car.yaw,car.bank,'YXZ')
   veh.animate({...car,dt:delta,time,wipe:env.arm,light:env.light})
  }
  walk.camera(cam,p,delta,first,elev)
  if(mode==='photo')photo.camera(cam,p,world)
  sky.update(cam,car||p,false,env,veh.body);street(p.x,p.z,quality,time,env);city.update(p.x,p.z,quality);circuit(p,m,env)
  rain(p,env,quality,canvas.height,first)
  if(car&&dist(car,p)<130)paintProbe(renderer,scene,car,veh,quality,env,mode==='photo')
  sky.reflect(renderer,scene,cam,p,quality,env)
  drawMirrors(scene,cam,car&&veh.body,quality,mode==='photo')
  if(car)shadeCar(veh.body,cam,env,quality,qualityScale,mode==='photo')
  party.project(cam,p,mode==='photo')
  driving.show(p)
 }
 function renderView(){
  const air=p.kind==='air',veh=vehicles[p.kind],s=Math.abs(p.speed)
  weatherPanel.hud(air)
  el('cityHub').classList.toggle('active',profile.active)
  const badge='Lv.'+(life.level()+1)
  if(el('level').textContent!==badge)el('level').textContent=badge
  party.update(p,delta,time,mode==='photo')
  updateRivals();region(p,env,quality)
  if(m?.duel){
   const speed=opponentSpeed(clock)
   opponent.body.visible=true
   opponent.body.position.set(rival[0].x,.056,opponentZ(clock))
   opponent.animate({dt:delta,time,occupied:true,wipe:env.arm,speed,steer:0,boost:false,brake:false,light:env.light})
  }
  if(p.indoor){collection.render(renderer,cam,p,delta,time,first,elev,mode==='photo'?photo:null,quality);return}
  if(p.kind==='foot'){renderFoot();return}
  const gt=first&&!air,onboard=gt&&immersive
  el('hud').classList.toggle('gt',gt)
  el('hud').classList.toggle('onboard',onboard)
  el('hud').classList.toggle('tesla',!!(gt&&p.car.tesla))
  el('hud').classList.toggle('dashboardMap',!!(gt&&(onboard?veh.seat.map:p.car.cabinMap)))
  const qt=1-Math.exp(-delta*8)
  yaw+=Math.atan2(Math.sin(p.yaw-yaw),Math.cos(p.yaw-yaw))*qt
  if(!pointer&&time>relax&&(s>1||air||first&&!onboard)){look*=1-qt*.54;elev*=1-qt*.54}
  const ang=(first?p.yaw:yaw)+look,fx=-Math.sin(ang),fz=-Math.cos(ang)
  for(const a of Object.values(vehicles)){a.body.visible=a===veh&&(!first||onboard);a.cockpit.visible=a===veh&&first&&air}
  veh.body.position.set(p.x,p.y,p.z)
  veh.body.rotation.set(air?p.pitch:p.slope,p.yaw,air?p.roll:p.bank,'YXZ')
  veh.animate({...p,dt:delta,time,wipe:env.arm,occupied:true,altitude:p.y,light:env.light,
   seated:onboard,rearView:onboard,studioNight:env.night>.43,hour:env.hour,night:env.night,ambient:env.ambient,
   radar:onboard?el('radar'):null,place:onboard?el('location').textContent:undefined})
  const fov=onboard?76+seatZoom+Math.min(4,s*.049):(gt?61:first?63:air?55:56)+Math.min(7,s*.096)+(p.boost?3:0)
  cam.fov=mix(cam.fov,fov,qt);cam.near=onboard?.024:first?.055:air?clamp(p.y*.017,.19,2.5):.19;cam.updateProjectionMatrix()
  const shakeY=Math.sin(time*66)*shake*.075
  if(onboard){
   // Stay in the suspension's coordinate frame even on a banked bridge.
   const frame=veh.body.children[0],{x,y,z,scale,eye}=veh.seat
   // Look past the appropriate shoulder. The driver's window limits travel
   // on the left, while the centre console allows more room on the right.
   const headTurn=Math.sin(look),turn=T.MathUtils.smoothstep(Math.abs(look),1.11,2.641)
   const lean=look<0?.238:-.18
   const nod=T.MathUtils.smoothstep(-elev,.37,1.03)*(1-turn)
   cam.position.set(x-.032*headTurn+turn*lean,y+.717*scale+eye+.024*turn+shakeY*.12-.037*nod,
    z+.022*scale-.064*headTurn**2-.026*turn-.093*nod)
   frame.localToWorld(cam.position)
   cam.rotation.set(veh.seat.pitch*(1-.881*turn)+elev,look,0,'YXZ')
   cam.quaternion.premultiply(frame.getWorldQuaternion(seatRotation))
  }else if(first){
   cam.position.set(p.x,p.y+(air?1.85:p.car.eye)+shakeY,p.z)
   cam.rotation.set(clamp(p.pitch+elev-(gt?.119-p.squat*.67:0),-.46,.24),ang,p.roll*.68+(gt?p.bank:0),'YXZ')
  }else{
   const dest=m?.landing&&index===m.points.length-1?m.points[index]:stations[nearestPad()]
   const ly=p.y-(dest.y||0)
   const descent=air&&!pointer&&time>relax?clamp((64-dist(dest,p))/44,0,1)*clamp(ly/9,0,1)*clamp((73-ly)/28,0,1)*clamp(1-s/26,0,1)*(m?.landing&&index===m.points.length-1||p.vy<0||landingView>.03?1:0):0
   landingView=mix(landingView,descent,1-Math.exp(-3*delta))
   const zoom=clamp(1.32/cam.aspect,1,1.7)
   const extra=air?0:p.car.eye-1.09
   const back=(air?15.4:6.65+extra*1.4+(m?.duel?1.65:0))*zoom,ty=air?3.0:1.14+extra
   const backH=(air?6.8:2.6+extra*1.55)-elev*back-p.pitch*back
   pos.set(p.x-fx*back,p.y+backH+shakeY+landingView*13,p.z-fz*back)
   target.set(p.x+fx*(air?5.6:3.43),p.y+ty+elev*(air?5.6:3.43)+p.pitch*3.2,p.z+fz*(air?5.6:3.43))
   target.y-=landingView*4.2
   anchor.set(p.x,p.y+(air?1.92:p.car.eye),p.z)
   if(m?.duel&&!pointer){const bias=1.9*clamp(1-Math.abs(m.lead||0)/12,0,1);pos.x-=bias;target.x-=bias}
   world.cameraSafe(anchor,pos);cam.position.copy(pos);cam.lookAt(target)
   cam.rotateZ(p.roll*.11)
  }
  if(mode==='photo')photo.camera(cam,p,world)
  sky.update(cam,p,first,env,veh.body);street(p.x,p.z,quality,time,env);city.update(p.x,p.z,quality);circuit(p,m,env)
  rain(p,env,quality,canvas.height,first)
  if(coldStart){warmMaterials(renderer,scene,cam);coldStart=false}
  if((!first||onboard)&&!air)paintProbe(renderer,scene,p,veh,mode==='photo'?2:quality,env,mode==='photo')
  if(onboard)veh.reflections.strength.value*=.12
  sky.reflect(renderer,scene,cam,p,quality,env)
  drawMirrors(scene,cam,(!first||onboard)&&!air&&veh.body,quality,mode==='photo')
  if(!air&&!first)shadeCar(veh.body,cam,env,quality,qualityScale,mode==='photo')
  party.project(cam,p,mode==='photo')
  if(gt&&!onboard){
   windshield??=makeWindscreen()
   windshield(renderer,p,env,quality)
   paintGT??=makeGT()
   paintGT(renderer,scene,p,env.time,delta,quality,cam.aspect,!wasGT,env)
  }
  driving.show(p)
  const backing=!mode&&!air&&p.speed<-.42&&driving.data.reverse
  el('rearCamera').hidden=!backing
  el('hud').classList.toggle('reversing',backing)
  if(backing){reverse??=makeReverse();reverse(renderer,scene,p,veh.body)}
  wasGT=gt&&!onboard
 }
 function goal(){
  if(m?.track||navigator.active&&!m)return null
  let k=m?m.points[index]:stations[nearestPad()]
  const distance=dist(k,p)
  if(m?.landing&&index===m.points.length-1&&distance<23)return {x:innerWidth*.5,y:innerHeight*.37,title:distance<20?(p.y-k.y<11?'已对准 · 轻点 X 着陆':'已对准 · X 下降　'+fmtDist(Math.max(0,p.y-k.y))):'再靠近一点'}
  if(!m&&(distance<27||distance>480||p.y>66))return null
  v.set(k.x,m?k.y+(m.air?12:9):10,k.z)
  const view=v.clone().applyMatrix4(cam.matrixWorldInverse)
  v.project(cam)
  if(v.z>1||view.z>0||Math.abs(v.x)>1){
   if(!m)return null
   return {x:view.x<0?87:innerWidth-87,y:innerHeight*.47,title:(view.x<0?'◀ ':'')+fmtDist(distance)+(view.x>=0?' ▶':'')}
  }
  if(!m&&Math.abs(v.x)>.86)return null
  return {x:clamp((v.x+1)*innerWidth*.5,90,innerWidth-90),y:clamp((1-v.y)*innerHeight*.5,innerHeight*.29,innerHeight*.69),title:(m?'':('H　'+k.name+'　'))+fmtDist(distance)}
 }
 function simulate(dt){
  time+=dt;shake=Math.max(0,shake-dt*2.6)
  if(p.indoor){collection.simulate(p,down,dt);return}
  if(p.kind==='foot'){walk.simulate(p,down,dt);return}
  if(m?.track&&m.countdown>0){
   if(!m.started&&down('KeyW'))startCountdown()
   if(!m.started)return
   const previous=Math.ceil(m.countdown)
   m.countdown=Math.max(0,m.countdown-dt)
   if(!m.countdown){audio.ping('gate');m.go=1.6}
   else if(Math.ceil(m.countdown)<previous)audio.ping('relay')
   return
  }
  driving.before(p,down,dt)
  const {x,z}=p
  if(m?.duel)rival[0].z=opponentZ(clock)
  move(p,down,dt,world,m?.track?m.bots.filter(a=>!a.finished):m?.duel?rival:traffic.cars,(speed,rear,side)=>{
   shake=1;driving.impact(p,speed,rear,side)
   if(m?.job!=null||m?.track)m.taps++
   if(p.kind==='car'&&profile.active&&!m?.loan){
    profile.damage[selectedCar.id]=p.damage
    profile.dents[selectedCar.id]=p.dents;save()
   }
  },env.wet)
  driving.after(p,x,z,dt,time,!!m&&(m.job==null||!!m.sport),life.chargeFine)
  marks(p,down('Space'));updateRun(dt)
 }
 function drawHud(){
  if(p.indoor){collection.hud(p);return}
  const h=!m&&homes[closeHome(p)]
  const homeCall=h?btn('atHome',key('Enter')+' '+h.name,''):''
  if(p.kind==='foot')walk.hud(p,homeCall)
  else hud(p,m,index,clock,top,traffic.cars,swapStation(p),nearRace(),goal(),selectedCar,homeCall)
 }
 function updateClimate(dt,preview=false){
  env.sheltered=p.indoor||covered(p)
  env.carSheltered=walk.car?covered(walk.car):env.sheltered
  climate.update(dt,preview)
 }
 function tick(now){
  requestAnimationFrame(tick)
  const real=(now-lastFrame)/1000;lastFrame=now
  if(mode==='photo'){photo.tick();return}
  if(mode==='garage'){garage.viewer.tick(real);return}
  if(mode==='climate'){
   // Live preview without advancing the vehicle, AI, race timer or game clock.
   delta=0
   updateClimate(clamp(real,0,.12),true)
   traffic.update(0,time,p,env)
   renderView()
   if(hudTick){hudTick=0;drawHud()}
   return
  }
  if(mode)return
  delta=clamp(real,0,.12);lag+=delta
  while(lag>=step&&!mode){lag-=step;simulate(step)}
  if(mode)return
  updateClimate(delta)
  navigator.update(p,m,delta)
  traffic.update(delta,time,p,env);audio.update(delta,p,false,env,first)
  // Resizing clears the drawing buffer. Adapt first so the same frame fills it.
  if(real>.033&&real<1.1){slow+=delta;fast=0}else if(real<.021){fast+=delta;slow=0}
  if(slow>2.7&&qualityScale>.68){qualityScale=Math.max(.68,qualityScale-.12);slow=0;resize()}
  if(fast>7&&qualityScale<1){qualityScale=Math.min(1,qualityScale+.06);fast=0;resize()}
  renderView();hudTick+=delta
  if(hudTick>=.035){hudTick=0;drawHud()}
 }
 if(typeof __TESTS__!=='undefined'&&__TESTS__){
  window.testGame={cam,sky,drawMirrors,cast:new T.Raycaster(),party,navigator,property,get collection(){return collection},walk,racing,life,climate,driving,vehicles,get time(){return time},get p(){return p},action,atPad,missions,world,traffic,get run(){return {m,index,clock,mode,top,result,records}},keys,simulate,updateRun,setPlayer,draw:renderView,renderer}
 }
 setPlayer(initial(),true);tick(performance.now());el('boot').hidden=true
}
try{init()}catch(err){
 console.error(err);el('load').textContent='无法启动 3D 场景。请在 Chrome 或 Edge 中开启硬件加速后重试。 '+err.message
}
