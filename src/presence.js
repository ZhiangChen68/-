import {cars} from './cars.js'
import {dents} from './impact.js'
import {modValues,tune} from './mods.js'
import {grades} from './region.js'

const kinds=['car','air','foot']
const lamps=['off','low','high']
const {min,max,sin,cos,atan2}=Math
const fixed=n=>Math.round((n||0)*1000)/1000
const angle=n=>fixed(atan2(sin(n||0),cos(n||0)))
const limit=(v,lo,hi)=>Number.isFinite(v)?min(hi,max(lo,v)):0
// Only send data visible to the other player. No save, balance, settings,
// clipboard or personal identifier is part of the state packet.
export function packet(p,seq,light,horn,paused,wipe=0){
 const v=p.parked||p
 const mods=v.car?.mods
 const look=mods?[mods.color,mods.plate,mods.finish,mods.wrap,mods.rim,mods.wing,mods.ride,mods.neon,
  mods.cabin,mods.wheel,mods.trim,fixed(v.bank),fixed(v.squat),v.engine!==false,fixed(wipe)]:null
 if(look&&v.damage&&v.dents)look.push(fixed(v.dents.rear),fixed(v.dents.frontX),fixed(v.dents.rearX))
 if(look&&v.panes?.some(a=>a>0)){
  for(let i=0;i<3;i++)look[i+18]=fixed(v.panes[i])
 }
 if(look&&mods.film)look[21]=mods.film
 return JSON.stringify([seq,kinds.indexOf(p.kind),fixed(p.x),fixed(p.y),fixed(p.z),angle(p.yaw),fixed(p.speed),
  fixed(p.kind==='car'?p.slope??p.pitch:p.pitch),fixed(p.roll),fixed(p.steer),!!p.brake,!!p.boost,!!p.landed,angle(p.bearing),
  v.car?.id,look,lamps.indexOf(light),!!horn,fixed(v.opening),v.doorSide||0,v.turn||0,fixed(v.blink),
  fixed(v.damage),p.grade||'',!!p.indoor,!!paused,
  p.parked?[fixed(v.x),fixed(v.y),fixed(v.z),angle(v.yaw),fixed(v.slope??v.pitch)]:null])
}
export function receive(text,previous){
 let a
 try{a=JSON.parse(text)}catch{return null}
 if(!Array.isArray(a)||a.length!==27||!Number.isSafeInteger(a[0])||a[0]<1||a[0]<=(previous?.seq||0))return null
 if(!Number.isInteger(a[1])||!kinds[a[1]]||!a.slice(2,10).every(Number.isFinite))return null
 if(Math.abs(a[2])>3841||Math.abs(a[4])>3841||a[3]< -24||a[3]>650)return null
 const kind=kinds[a[1]],spec=cars.find(s=>s.id===a[14])
 if(kind!=='air'&&!spec)return null
 const look=Array.isArray(a[15])?a[15]:[]
 const [color,plate,finish,wrap,rim,wing,ride,neon,cabin,wheel,trim]=look
 const mods=modValues({color,plate,finish,wrap,rim,wing,ride,neon,cabin,wheel,trim,film:look[21]})
 const stamp=spec?spec.id+JSON.stringify(mods):''
 const car=!spec?null:previous?.stamp===stamp?previous.car:tune(spec,mods)
 const parked=a[26]
 const v={seq:a[0],kind,x:a[2],y:a[3],z:a[4],yaw:limit(a[5],-3.142,3.142),speed:limit(a[6],-120,120),
  pitch:limit(a[7],-1,1),roll:limit(a[8],-1,1),steer:limit(a[9],-1,1),brake:a[10]===true,boost:a[11]===true,
  bank:limit(look[11],-.22,.22),squat:limit(look[12],-.05,.05),engine:look[13]!==false,wipe:limit(look[14],0,1),
  panes:[18,19,20].map(i=>limit(look[i],0,1)),
  landed:a[12]===true,bearing:limit(a[13],-3.142,3.142),car,stamp,light:Number.isInteger(a[16])?lamps[a[16]]||'off':'off',
  horn:kind==='car'&&a[17]===true,opening:limit(a[18],0,1),doorSide:limit(a[19],-1,1),
  turn:limit(a[20],-1,2),blink:limit(a[21],0,.81),damage:limit(a[22],0,1),
  grade:typeof a[23]==='string'&&Object.hasOwn(grades,a[23])?a[23]:'',indoor:a[24]===true,paused:a[25]===true}
 if(v.damage)v.dents=dents({rear:look[15],frontX:look[16],rearX:look[17]},v.damage)
 if(kind==='foot'&&Array.isArray(parked)&&parked.length===5&&parked.every(Number.isFinite)){
  v.parked={...v,kind:'car',x:limit(parked[0],-3840,3840),y:limit(parked[1],-25,650),z:limit(parked[2],-3840,3840),
   yaw:limit(parked[3],-3.142,3.142),pitch:limit(parked[4],-1,1),speed:0,steer:0,roll:0,engine:false,unoccupied:true}
 }
 return v
}
export function interpolate(prev,target,t){
 if(!prev||prev.kind!==target.kind||Math.hypot(prev.x-target.x,prev.y-target.y,prev.z-target.z)>21)return {...target}
 const v={...target}
 for(const key of ['x','y','z','speed','steer','pitch','roll','opening','bank','squat','wipe'])v[key]=prev[key]+(target[key]-prev[key])*t
 if(prev.car?.id===target.car?.id&&prev.panes&&target.panes){
  v.panes=target.panes.map((stop,i)=>{
   const d=stop-prev.panes[i]
   return Math.abs(d)<.001?stop:prev.panes[i]+d*t
  })
  if(v.parked)v.parked={...v.parked,panes:v.panes}
 }
 for(const key of ['yaw','bearing']){
  const d=target[key]-prev[key]
  v[key]=prev[key]+atan2(sin(d),cos(d))*t
 }
 return v
}
