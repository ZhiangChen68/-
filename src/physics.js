import {glassState} from './windows.js'
import {raceway,locate,asphalt,barrier,entry,openPit,entryX} from './circuit.js'
import {extent,deckBlock,nearbyDecks,outsideRoad,travelOnGrade,water} from './region.js'
import {cars,acceleration} from './cars.js'
import {H,overBridge,byBridge,smoothRoad,stations} from './roads.js'
const {abs,sin,cos,sign,hypot,min,max,floor}=Math
export const clamp=(v,l,r)=>min(r,max(l,v))
export const mix=(a,b,t)=>a+(b-a)*t
export const along=(x,z,dir)=>-x*sin(dir)-z*cos(dir)
export const dist=(a,b)=>hypot(a.x-b.x,a.z-b.z)
const key=(x,z)=>x+z*128
export function solids(){
 const cells=new Map(),blocks=[]
 function addBox(x,z,w,d,h,b=0){
  let box={l:x-w/2,r:x+w/2,f:z-d/2,t:z+d/2,b,h:b+h}
  blocks.push(box)
  for(let i=floor((box.l-18)/80);i<=floor((box.r+18)/80);i++)
  for(let j=floor((box.f-18)/80);j<=floor((box.t+18)/80);j++){
   const k=key(i,j);if(!cells.has(k))cells.set(k,[]);cells.get(k).push(box)
  }
 }
 function near(x,z){return cells.get(key(floor(x/80),floor(z/80)))||[]}
 function inside(o,x,z,r){return x>o.l-r&&x<o.r+r&&z>o.f-r&&z<o.t+r}
 function cameraSafe(from,to){
  const objs=near(from.x,from.z)
  for(let i=2;i<=24;i++){
   const u=i/24,x=mix(from.x,to.x,u),z=mix(from.z,to.z,u),y=mix(from.y,to.y,u)
   if(deckBlock(x,y,z)||(overBridge(x,z)&&y>H(x)-2.8&&y<H(x)+.12)||objs.some(o=>o.h>=y&&o.b<y&&inside(o,x,z,.25))){
    to.lerp(from,1-(i-1)/24);return
   }
  }
 }
 return {addBox,near,blocks,inside,cameraSafe}
}
export function spawn(kind,x,z,yaw=0,y=.055){
 return {kind,...(kind==='car'?glassState():null),car:kind==='car'?cars[0]:null,x,z,yaw,y,speed:0,steer:0,brake:false,throttle:0,boost:false,
  engine:true,park:false,door:false,opening:0,turn:0,blink:0,damage:0,
  gear:'N',rpm:900,charge:1,roll:0,pitch:0,bank:0,slope:0,squat:0,squatSpeed:0,strafe:0,vy:0,vx:0,vz:0,landed:kind==='car'||y<=.23,
  deck:overBridge(x,z)&&H(x)<1,hitDelay:0}
}
export function swapStation(p){
 return stations.findIndex(o=>dist(o,p)<23 && p.y<1 && p.landed)
}
// Keep both tachometers and the engine loop on the same automatic transmission.
const limits=[13,23,35,48,62,75]
function transmission(p){
 if(!p.engine||p.park){p.gear='P';p.rpm=p.engine&&!p.car.ev?900:0;return}
 const v=abs(p.speed)
 if(p.car.ev){
  p.gear=v<.4?'N':p.speed<0?'R':'D'
  p.rpm=9400*v/p.car.max
  return
 }
 const {shifts,redline}=p.car
 if(shifts){
  // Dual clutch. Lifting the throttle short-shifts and downshifts use
  // hysteresis to avoid hunting at a boundary, including when a tune changes.
  const demand=p.boost?1:p.throttle
  const shift=.71+demand*.283
  const ratio=v/p.car.max
  let i=Math.min(shifts.length-1,Math.max(0,Number(p.gear)-1||0))
  while(i<shifts.length-1&&ratio>=shifts[i]*shift)i++
  while(i>0&&ratio<shifts[i-1]*(shift-.117))i--
  p.gear=v<.4?'N':p.speed<0?'R':String(i+1)
  const rpm=redline*(p.speed<0?v/16:ratio/shifts[i])
  p.rpm=clamp(Math.max(rpm,900+Math.min(1250,v*390)*demand),900,redline)
  return
 }
 const scaled=v*cars[0].max/p.car.max
 let i=Math.max(0,Number(p.gear)-1||0)
 while(i<5&&scaled>limits[i])i++
 while(i>0&&scaled<limits[i-1]*.80)i--
 p.gear=v<.4?'N':p.speed<0?'R':String(i+1)
 const ratio=p.speed<0?v/15:scaled/limits[i]
 p.rpm=clamp(900+ratio*7630+510*p.throttle+(p.boost?420:0),900,9600)
}
// Switching keeps position, motion, steering, charge and mission progress.
export function fitCar(p,car){
 if(p.kind!=='car')return
 if(p.car?.id!==car.id)Object.assign(p,glassState())
 p.car=car
 if(p.speed>car.max){
  const ratio=car.max/p.speed
  p.vx*=ratio;p.vz*=ratio;p.strafe*=ratio;p.speed=car.max
 }
 transmission(p)
}
// The wheels follow the road plane. The body alone takes a damped pitch
// displacement under acceleration and braking, independent of hill grade.
function loadTransfer(p,accel,dt){
 const rate=p.car.rollRate??1
 const target=clamp(accel*.00125*rate,-.028,.023)
 const omega=17/Math.sqrt(rate)
 p.squatSpeed+=((target-p.squat)*omega*omega-1.47*omega*p.squatSpeed)*dt
 p.squat+=p.squatSpeed*dt
}
function drive(p,i,dt,wet){
 const car=p.car
 wet*=car.wetGrip??1
 if(p.park||!p.engine||p.opening>.08){
  p.speed=p.strafe=p.vx=p.vz=p.throttle=0
  p.steer*=Math.exp(-dt*12);p.roll*=Math.exp(-dt*8)
  p.brake=p.park;p.boost=false
  loadTransfer(p,0,dt)
  return
 }
 const power=1-.48*p.damage
 let v=p.speed
 const s=abs(v),dir=(+i('KeyD'))-(+i('KeyA')),gas=i('KeyW'),reverse=i('KeyS')
 const drift=i('Space')
 p.steer=mix(p.steer,dir,1-Math.exp(-dt*(dir?8:11)))
 p.boost=i('ShiftLeft')&&gas&&p.charge>.005&&v>4
 p.charge=clamp(p.charge+dt*(p.boost?-.27/(car.capacity??1):.055),0,1)
 p.throttle=mix(p.throttle,gas||reverse?.95:0,dt*9)
 p.brake=(reverse&&v>0)||(gas&&v<-.5)||drift
 if(p.brake&&(!drift||reverse)){v=sign(v)*max(0,s-car.braking*dt*(1-.16*wet))}
 else if(gas)v+=dt*(acceleration(car,s)+(p.boost?car.boost:0))*power
 else if(reverse)v-=8*dt
 const edge=smoothRoad(p.x,p.z)
 const off=p.road==='track'||p.road==='highway'||p.road==='paved'?false:p.road==='gravel'||min(...edge)>13.5
 const rolling=gas||reverse?.22:car.ev?4.6:1.9
 v=sign(v)*max(0,abs(v)-dt*(rolling+s*.028+(drift?10:0)+(off?(.14*s+2)*car.dirt:0)))
 if(v>car.cruise&&!p.boost)v=max(car.cruise,v-dt*15)
 v=clamp(v,-14,car.max*(1-.37*p.damage))
 loadTransfer(p,(v-p.speed)/Math.max(dt,.00001),dt)
 p.speed=v
 const yawSpeed=p.steer*clamp(s*.16,0,1)*sign(v)*(1.84*car.turn/(1+s*.034))*(drift?1.45:1)*(1-.045*wet)*(1-.19*p.damage)
 p.yaw-=yawSpeed*dt
 p.strafe=mix(p.strafe,-yawSpeed*s*(drift?car.slide:.072)*(1+.28*wet),1-Math.exp(-dt*(drift?3.8:8)*(1-.12*wet)))
 p.vx=-sin(p.yaw)*v+cos(p.yaw)*p.strafe;p.vz=-cos(p.yaw)*v-sin(p.yaw)*p.strafe
 p.roll=mix(p.roll,yawSpeed*s*.0026*(car.rollRate??1),dt*7)
}
function fly(p,i,dt){
 const dir=(+i('KeyD'))-(+i('KeyA')),gas=(+i('KeyW'))-(+i('KeyS'))
 const vert=(+i('Space'))-(+i('ControlLeft'))
 p.steer=mix(p.steer,dir,1-Math.exp(-6*dt))
 p.yaw-=p.steer*dt*(1.33-abs(p.speed)*.005)
 p.boost=i('ShiftLeft')&&gas===1
 p.brake=gas<0
 const target=(p.landed&&!vert)?0:gas>0?(p.boost?61:39):gas*16
 p.speed=mix(p.speed,target,1-Math.exp(-(gas?1.08:2.55)*dt))
 p.strafe=mix(p.strafe,p.landed?0:(i('KeyF')-i('KeyQ'))*19,dt*4.5)
 const x=-sin(p.yaw)*p.speed+cos(p.yaw)*p.strafe,z=-cos(p.yaw)*p.speed-sin(p.yaw)*p.strafe
 p.vx=mix(p.vx,x,dt*6);p.vz=mix(p.vz,z,dt*6)
 p.vy=mix(p.vy,vert*(p.boost?28:vert>0?22:17),dt*(vert?3.7:6))
 p.throttle=clamp(.24+abs(p.speed)/95+abs(p.vy)*.02,0,1)
 p.pitch=mix(p.pitch,p.landed?0:-p.speed*.003,dt*4)
 p.roll=mix(p.roll,p.landed?0:-p.steer*(.09+abs(p.speed)*.006)-p.strafe*.012,dt*4.7)
}
// Walking uses the same collision geometry and deck rules as driving.
function onFoot(p,i,dt){
 const x=+i('KeyD')-+i('KeyA'),z=+i('KeyW')-+i('KeyS')
 const maxSpeed=i('ShiftLeft')?6.65:2.58
 const speed=maxSpeed/Math.max(1,hypot(x,z))
 const traction=1-Math.exp(-(p.landed?13:3)*dt)
 const sx=cos(p.yaw)*x-sin(p.yaw)*z,sz=-cos(p.yaw)*z-sin(p.yaw)*x
 p.vx=mix(p.vx,sx*speed,traction);p.vz=mix(p.vz,sz*speed,traction)
 p.speed=hypot(p.vx,p.vz)
 if(p.speed>.13){
  const a=Math.atan2(-p.vx,-p.vz)-p.bearing
  p.bearing+=Math.atan2(sin(a),cos(a))*(1-Math.exp(-15*dt))
 }
 if(i('Space')&&p.landed&&!p.hopping){p.vy=4.65;p.landed=false}
 p.hopping=i('Space')
 p.vy-=12.8*dt
}
export function move(p,i,dt,world,cars,bump,wet=0){
 p.hitDelay=max(0,p.hitDelay-dt)
 const air=p.kind==='air',foot=p.kind==='foot'
 if(air)fly(p,i,dt);else if(foot)onFoot(p,i,dt);else drive(p,i,dt,wet)
 const s0=abs(p.speed)
 let x=p.x+p.vx*dt,z=p.z+p.vz*dt,y=p.y+p.vy*dt
 let hit=false
 const radius=air?3.85:foot?.355:1.39
 const high=air?3.05:foot?1.81:p.car.height
 const oldX=p.x,oldZ=p.z
 const pad=stations.some(o=>abs(x-o.x)<26&&abs(z-o.z)<26)
 let base=pad?.19:.056,pitch=0,bank=0
 if(air){
  base=water(x,z)?.08:base
  for(const q of nearbyDecks(x,z)){
   if(q.y<0)continue
   if(p.y>=q.y-.27)base=max(base,q.y+.09)
   else if(y+high>q.y-1.66){
    if(p.y+high<q.y-1.56){p.vy=min(0,p.vy);y=q.y-1.71-high}
    else{x=oldX;z=oldZ;hit=true}
   }
  }
  if(overBridge(x,z)){
   const bridge=H(x)
   if(p.y>=bridge-.27)base=bridge+.106
   else if(y+high>bridge-2.72){
    if(p.y+high<bridge-2.58){p.vy=min(0,p.vy);y=bridge-2.74-high}
    else{x=oldX;z=oldZ;hit=true}
   }
  }
  y=min(y,645)
  if(y>=645)p.vy=min(0,p.vy)
 }else{
  const grade=travelOnGrade(p,x,z,radius)
  x=grade.x;z=grade.z;hit=grade.hit
  if(p.grade){base=grade.y;pitch=grade.pitch;bank=grade.bank}
  const track=raceway(x,z)?locate(x,z):null
  const access=entry(x,z)||x< -1990&&x>=entryX-13&&abs(z+1920)<13
  p.road=track&&track.d<asphalt+1?'track':access||p.grade?'highway':
   outsideRoad(x,z)||x> -3376&&x< -3284&&z> -1640&&z<570?'paved':abs(x)>2016||abs(z)>2016?'gravel':'street'
  if(track&&abs(track.d-barrier)<radius+.68&&(p.racing||!openPit(track.s,track.lane))){
   // Resolve against the curved barrier along its normal, not a grid of
   // overlapping square boxes. Cars outside can enter only via the pit gate.
   const prev=locate(oldX,oldZ)
   const gap=(prev?.d||0)>barrier?radius+.69:-radius-.69
   const delta=(barrier+gap-track.d)*Math.sign(track.lane)
   x-=delta*track.dz;z+=delta*track.dx;hit=true
  }
  const b=byBridge(oldZ)
  if(p.deck&&abs(x)<688){
   if(abs(z-b)>12.05){z=b+sign(z-b)*12.04;hit=true}
  }else p.deck=overBridge(x,z)&&abs(x)>650
  if(!p.grade&&!p.deck&&abs(x)<213){x=sign(oldX)*213;hit=true}
  if(p.deck)base=H(x)+.107
  if(!p.deck&&overBridge(x,z)&&H(x)<5&&abs(x)<652){
   x=oldX;z=oldZ;hit=true
  }
  if(foot){
   p.landed=y<=base+.02&&p.vy<=0
   if(p.landed){y=base;p.vy=0}
  }else y=base
 }
 function collide(o){
  if(y+high<o.b||!world.inside(o,x,z,radius))return
  if(air&&p.y>=o.h-.12){base=max(base,o.h+.08);return}
  if(air&&p.y+high<=o.b+.05&&p.vy>0){y=o.b-high-.07;p.vy=0;return}
  if(y>=o.h+.02)return
  const dl=x-o.l+radius,dr=o.r+radius-x,df=z-o.f+radius,db=o.t+radius-z
  const m=min(dl,dr,df,db)
  if(m===dl)x=o.l-radius-.015
  else if(m===dr)x=o.r+radius+.015
  else if(m===df)z=o.f-radius-.015
  else z=o.t+radius+.015
  hit=true
 }
 for(const o of world.near(x,z))collide(o)
 for(const a of cars){
   if(abs(y-a.y)>2.05||abs(x-a.x)>11||abs(z-a.z)>11)continue
   const r=(air?3.85:foot?.357:1.32)+(a.radius||1.1)
   for(const j of a.axles||[-.92,.92]){
    const dx=x-(a.x-j*sin(a.yaw)),dz=z-(a.z-j*cos(a.yaw)),d=hypot(dx,dz)
    if(d<r&&d>.001){x+=dx/d*(r-d+.03);z+=dz/d*(r-d+.03);hit=true}
   }
 }
 // The outer coast stays just inside the playable land and water meshes.
 const bx=x,bz=z
 x=clamp(x,-extent,extent)
 z=clamp(z,-extent,extent)
 if(x!==bx||z!==bz)hit=true
 if(hit&&!foot){
  if(!p.hitDelay&&s0>3){
   // Invert the separating displacement to locate the impact on the
   // car's right axis. A glancing hit still belongs to the leading end.
   const dx=oldX+p.vx*dt-x,dz=oldZ+p.vz*dt-z
   const side=(dx*cos(p.yaw)-dz*sin(p.yaw))/max(.001,hypot(dx,dz))
   p.hitDelay=.75;bump(s0,p.speed<0,side)
  }
  p.speed*=-.16;p.vx*=.05;p.vz*=.05;p.strafe*=.05
 }
 if(air){
  p.landed=y<=base+.04&&p.vy<=0
  if(p.landed){
   if(p.vy<-14&&!p.hitDelay){p.hitDelay=.7;bump(-p.vy)}
   y=base;p.vy=0;p.vx*=.81;p.vz*=.81;p.speed*=.84;p.strafe*=.84
  }
 }else if(!foot){
  if(p.deck){
   const gradient=(H(x+1)-H(x-1))*.5
   pitch=Math.atan(-gradient*sin(p.yaw))
   bank=Math.atan(gradient*cos(p.yaw)*cos(pitch))
  }
  p.slope=pitch;p.bank=bank
  p.pitch=mix(p.pitch,pitch,dt*16)
  transmission(p)
 }
 p.x=x;p.z=z;p.y=y
}
