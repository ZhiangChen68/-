import {H} from './roads.js'
import {spawn,dist} from './physics.js'

const post=(x,z,hint,extra={})=>({x,y:.06,z,hint,...extra})
const ring=(x,y,z,hint)=>({x,y,z,hint,air:true})
export const jobs=[
 {name:'外滩专车',type:'网约车',brief:'靠边接客，沿外滩送到北岸，平稳停车。',base:3400,limit:100,start:[-255,445,0],
  points:[post(-255,331,'停稳接客 · 等候 1 秒',{stop:true}),post(-255,94,'沿江向北，尽量避免碰撞'),post(-255,-170,'继续直行，准备靠边停车'),post(-255,-344,'抵达北岸 · 停稳送客',{stop:true})]},
 {name:'陆家嘴急件',type:'限时配送',brief:'沿浦东滨江大道穿过三道门，限时送达。',base:4200,limit:58,start:[273,633,0],
  points:[post(273,392,'直行穿门，留意横向车流'),post(273,126,'沿东岸继续向北'),post(273,-187,'前方终点，提前减速'),post(273,-358,'进入收货区，停稳交货',{stop:true})]},
 {name:'跨江试驾',type:'超跑试车',brief:'借用 F8 Tributo，在封闭高架跑到 245 km/h。',base:4900,limit:55,loan:'ferrari',sport:true,start:[-1085,8.8,-Math.PI/2],
  points:[post(-833,9,'按 W + Shift 加速'),post(-465,9,'保持直线，目标 245 km/h',{y:H(-465)+.1}),post(-42,9,'越过桥顶，继续加速',{y:35.1}),post(428,9,'通过下坡，保持方向',{y:H(428)+.1}),post(838,9,'通过试车终点')]},
 {name:'浦江天际线',type:'空中观光',brief:'带游客飞越三座大桥，依次穿过五个观景环。',base:4700,limit:105,start:[0,1250,0,88],air:true,
  points:[ring(0,90,977,'向北越过南浦大桥'),ring(0,110,416,'空格升至 110 m'),ring(0,94,-135,'X 下降至 94 m'),ring(0,116,-735,'升至 116 m，俯瞰陆家嘴'),ring(0,86,-1152,'越过北滨大桥 · 目标 86 m')]},
 {name:'空陆接力',type:'联合运输',brief:'开到西岸 H 区，按 E 换乘，跨江降落在东港。',base:6900,limit:155,start:[-255,680,0],landing:true,
  points:[post(-255,485,'沿外滩向北行驶'),post(-255,365,'向左转进 H 换乘站'),post(-310,360,'进入 H 区停稳 · 按 E 换乘',{transfer:true,stop:true,radius:23}),
   ring(-310,75,360,'按住空格，垂直升至 75 m'),ring(0,76,360,'按 W 向东飞越黄浦江'),
   {...ring(310,.19,360,'靠近 H 区松开 W，按 X 降落'),land:true}]},
 {name:'西岸追风',type:'AI 对决',brief:'沿西岸直道起步，与 DR-86 比拼冲线速度。',base:5500,limit:52,start:[-255,705,0],sport:true,duel:true,
  points:[post(-258,395,'与蓝色 DR-86 同时起步'),post(-258,65,'保持方向 · Shift 额外加速'),post(-258,-355,'通过北岸码头'),post(-258,-808,'直道冲刺')]}
]

export function order(id){
 const template=jobs[id]
 return {...template,job:id,id:10+id,kind:template.air?'air':'car',timer:0,taps:0,hold:0,swapped:false,
  fmt:v=>v.toFixed(1)+' 秒',vehicle:()=>spawn(template.air?'air':'car',...template.start)}
}
const launch=3.18,cruise=53.5
export const opponentZ=time=>705-(time<launch?.5*cruise*time*time/launch:cruise*(time-launch*.5))
export const opponentSpeed=t=>Math.min(1,t/launch)*cruise
export function jobProgress(m,index,p,dt,time,top){
 const to=m.points[index],finish=index===m.points.length-1
 m.timer=time;m.peak=top
 m.lead=m.duel?opponentZ(time)-p.z:0
 if(m.duel&&opponentZ(time)<=m.points.at(-1).z&&(!finish||p.z>to.z))return '对手先冲线了'
 if(time>=m.limit)return '超过订单时限'
 const ground=dist(p,to),height=Math.abs(p.y-to.y)
 const near=ground<(to.radius||(to.air?19:to.stop?14:12))&&height<(to.air?18:9)
 if(!near||!!to.air!==(p.kind==='air')){m.hold=0;return null}
 if(to.transfer)return null
 if(to.land&&(!p.landed||p.y>1))return null
 if(to.stop){
  m.hold=Math.abs(p.speed)<.8?m.hold+dt:0
  if(m.hold<1)return null
 }
 if(finish&&m.duel&&p.z>to.z)return null
 if(finish&&m.loan&&top<245)return '极速未达到 245 km/h'
 return finish?'done':'next'
}
export function jobHint(m,index,p){
 const to=m.points[index]
 const info=m.loan?' · 极速 '+Math.round(m.peak||0):m.duel?' · '+(m.lead>=0?'领先 ':'落后 ')+Math.round(Math.abs(m.lead||0))+' m':''
 const distance=dist(p,to)
 if(to.land&&distance<20&&p.y<11)return p.vy<-8?'松开 X 减缓下降，再轻点 X 着陆':'轻点 X 柔和着陆'
 if(to.stop&&!to.transfer&&distance>14&&p.speed>6&&distance<p.speed*p.speed/(1.54*p.car.braking)+18)return '开始制动 · 按 S 停在光圈内'
 const waiting=to.stop&&!to.transfer&&distance<14
 const hint=waiting&&Math.abs(p.speed)>=.8?'减速刹停 · 在光圈内停稳':to.stop&&m.hold>0?'停靠中 '+Math.floor(m.hold*100)+'%':to.land&&dist(p,to)<20?'保持对准，X 下降 · '+Math.round(p.y)+' m':to.hint
 return hint+info
}
export function jobPay(m){
 const clean=m.taps===0,quick=m.timer<m.limit*.65
 const base=Math.round(m.base*(1+(clean?.15:0)+(quick?.1:0)-Math.min(m.taps*.06,.3)))
 return {base,clean,quick,xp:80+(quick?30:0)+(clean?20:0)}
}
