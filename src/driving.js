import {glassKeys,hasRearWindows,switchGlass,moveGlass} from './windows.js'
import {btn,heading,el,key} from './hud.js'
import {clamp} from './physics.js'
import {applyImpact} from './impact.js'
const directions={left:-1,right:1,hazards:2}
const densities=['无车','稀疏','日常','繁忙','早晚高峰']
const actions=['left','right','hazards','door','ignition','park']
export const carKeys={...glassKeys,KeyZ:'left',KeyX:'right',KeyF:'hazards',KeyI:'ignition',KeyO:'door',KeyP:'park'}
const count=v=>Number.isSafeInteger(v)&&v>=0?v:0
export function makeDriving(saved,traffic,env,audio,save,notify){
 const data={density:densities[saved?.density]?Number(saved.density):2,law:!!saved?.law,
  points:count(saved?.points),fines:count(saved?.fines),collision:saved?.collision!==false,reverse:saved?.reverse!==false}
 traffic.setDensity(data.density,env.hour)
 let speeding=0,cooldown=0,redDelay=0,tip=0,lawSuspended=false
 function reset(p,profile){
  speeding=tip=0
  if(p.kind==='car'){
   p.damage=profile?.damage[p.car.id]||0
   p.dents=profile?.dents[p.car.id]
   p.impact=0
  }
 }
 function control(k,p){
  if(p.kind!=='car')return false
  const glass=switchGlass(p,k,hasRearWindows(p.car.id))
  if(glass){notify(glass,1300);audio.ping('relay');return true}
  if(!actions.includes(k))return false
  if(k in directions){
   const code=directions[k]
   p.turn=p.turn===code?0:code;p.blink=0;p.turned=false
   audio.ping(p.turn?'relay':'release')
   return true
  }
  if(Math.abs(p.speed)>.38||Math.abs(p.strafe)>.5){notify('请先停稳车辆',1300);return true}
  if(k==='door'){
   p.door=!p.door;if(p.door)p.doorSide=0;audio.ping('door')
   notify(p.door?'车门开启 · 行驶前自动关闭':'车门已关',1400)
  }else if(k==='park'){
   if(!p.engine){notify('按 I 启动车辆');return true}
   p.park=!p.park;audio.ping('release')
   notify(p.park?'P 挡驻车 · 按 P 挂回行驶挡':'已解除驻车',1400)
  }else{
   p.engine=!p.engine;p.park=!p.engine
   audio.ping(p.engine?'start':'stop')
   notify(p.engine?(p.car.ev?'电机就绪':'发动机已启动'):'已断电驻车 · 按 I 启动',1350)
  }
  return true
 }
 function settings(k){
  if(/^density[0-4]$/.test(k)){data.density=Number(k.slice(-1));traffic.setDensity(data.density,env.hour)}
  else if(k==='law'||k==='collision'||k==='reverse')data[k]=!data[k]
  else return false
  save();return true
 }
 function panel(p,repairCost=0,career=false){
  const toggle=(name,label)=>btn(name,label+'　'+(data[name]?'开':'关'),'soft'+(data[name]?' active':''))
  return heading('ON THE ROAD　/　DRIVING','驾驶设置')
   +'<div class="flex"><b>车流</b>'+densities.map((n,i)=>btn('density'+i,n,'soft'+(data.density===i?' active':''))).join('')+'</div>'
   +'<p class="muted">当前全城 '+traffic.cars.length+' 辆车'+(data.density===4&&traffic.peak?'，正值高峰':'')+'。高峰时段为游戏内 07:00–09:30 和 17:00–19:30。</p>'
   +'<div class="sep"></div><div class="flex">'+toggle('law','交通执法')+toggle('collision','碰撞车损')+toggle('reverse','倒车影像')+'</div>'
   +'<p class="muted">游戏规则为市区限速 60 km/h，高架 100 km/h。持续超速记 2 分，闯红灯记 6 分。比赛和挑战中暂停执法。'+(career?'生涯罚款从余额扣除。':'自由模式的罚单只做记录。')+'</p>'
   +'<div class="roadLedger"><span>累计记分 <b>'+data.points+'</b></span><span>累计罚单 <b>¥ '+data.fines.toLocaleString()+'</b></span>'
   +(p.kind==='car'?'<span>车况 <b>'+Math.round((1-p.damage)*100)+'%</b></span>':'')+'</div>'
   +'<div class="flex">'+btn('close','继续游戏','strong')+btn('help','操作说明')+(p.kind==='car'&&p.damage>0?btn('repair',repairCost?'维修 ¥ '+repairCost:'免费维修'):'')+'</div>'
 }
 function before(p,down,dt){
  tip=Math.max(0,tip-dt)
  if(p.kind!=='car')return
  moveGlass(p,dt)
  if(p.turn){
   const phase=p.blink
   p.blink=(p.blink+dt)%.8
   if(phase<.4&&p.blink>=.4)audio.ping('release')
   if(phase>p.blink)audio.ping('relay')
   if(p.turn!==2){
    if(p.steer*p.turn>.48&&Math.abs(p.speed)>2)p.turned=true
    if(p.turned&&Math.abs(p.steer)<.11)p.turn=0
   }
  }
  if(down('KeyW')||down('KeyS')){
   if(p.park&&!tip){notify(p.engine?'按 P 解除驻车':'按 I 启动车辆',1350);tip=2}
   if(!p.park&&p.door){p.door=false;audio.ping('door')}
  }
  p.opening=clamp(p.opening+dt*(p.door?2.1:-3.1),0,1)
  p.impact=Math.max(0,(p.impact||0)-dt*2.9)
 }
 const limit=p=>p.deck||p.road==='highway'?100:60
 function after(p,x,z,dt,time,event,fine){
  cooldown=Math.max(0,cooldown-dt);redDelay=Math.max(0,redDelay-dt)
  lawSuspended=event||p.road==='track'
  if(!data.law||p.kind!=='car'||lawSuspended){speeding=0;return}
  const ticket=(title,points,amount)=>{
   data.points+=points;data.fines+=amount
   const cost=fine(amount)
   notify(title+' · 记 '+points+' 分 · '+(cost===null?'模拟罚单 ¥ '+amount:'扣除 ¥ '+cost),2600)
   audio.ping('stop');save()
  }
  speeding=p.speed*3.6>limit(p)+4?speeding+dt:0
  if(!redDelay&&traffic.crossing(x,z,p,time)){
   ticket('闯红灯',6,200);redDelay=3
  }else if(!cooldown&&speeding>=3){
   ticket('持续超速',2,100);speeding=0;cooldown=24
  }
 }
 function impact(p,speed,rear,side){
  audio.ping('bump')
  if(p.kind!=='car')return
  p.impact=1
  if(!data.collision||speed<5)return
  applyImpact(p,speed,rear,side)
  if(p.damage>=.45)notify('车损 '+Math.round(p.damage*100)+'% · 驾驶设置可维修',1600)
 }
 const tag=el('roadInfo'),hud=el('hud')
 let last=''
 function show(p){
  const car=p.kind==='car',rules=car&&data.law&&!lawSuspended
  hud.style.setProperty('--impact',car?p.impact||0:0)
  const turn=car&&p.turn?'<b class="flash'+(p.blink<.4?' lit':'')+'">'+(p.turn===2?'◀　▶':p.turn<0?'◀ 左转':'右转 ▶')+'</b>':''
  const text=car?turn+(rules?'<span class="limit'+(Math.abs(p.speed)*3.6>limit(p)+4?' over':'')+'">'+limit(p)+'</span>':'')
    +(!p.engine?key('I')+'已熄火':p.park?key('P')+'驻车':'')+(p.door?'车门开启':'')
    +(p.damage>.01?'<b style="color:var(--o)">车损 '+Math.round(100*p.damage)+'%</b>':''):''
  if(text!==last){tag.innerHTML=last=text;tag.hidden=!text}
 }
 return {data,reset,impact,before,after,control,settings,panel,show}
}
