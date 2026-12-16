import * as T from 'three'
import {moveGlass} from './windows.js'
import {spawn,dist,move,clamp} from './physics.js'
import {canStep} from './region.js'
import {makeAvatar} from './avatar.js'
import {btn,key,el,icon,zone,drawMap} from './hud.js'

const {sin,cos,abs}=Math
export function walking(scene,world,traffic){
 const avatar=makeAvatar()
 scene.add(avatar.body);avatar.body.visible=false
 let parked=null,returnEngine=true,returnPark=false,timer=0
 const pos=new T.Vector3(),focus=new T.Vector3()
 function exit(car){
  if(car.kind!=='car'||abs(car.speed)>.35||abs(car.strafe)>.32)return null
  for(const [side,along] of [[-1,0],[1,0],[-1,-1.25],[1,-1.25],[0,-3.4]]){
   const x=car.x+side*2.35*cos(car.yaw)-along*sin(car.yaw)
   const z=car.z-side*2.35*sin(car.yaw)-along*cos(car.yaw)
   if(world.near(x,z).some(b=>b.h>car.y+.05&&b.b<car.y+1.89&&world.inside(b,x,z,.52)))continue
   if(traffic.cars.some(o=>abs(o.y-car.y)<2&&Math.hypot(o.x-x,o.z-z)<o.half+1))continue
   if(car.deck&&abs(z-Math.round(z/960)*960)>11.9)continue
   if(!car.deck&&!canStep(car,x,z))continue
   const p=spawn('foot',x,z,car.yaw+.36*side,car.y)
   Object.assign(p,{bearing:car.yaw,landed:true,engine:false,gear:'P',deck:car.deck,grade:car.grade,section:car.section,car:car.car,road:car.road})
   parked=car;timer=car.door?0:1.18
   returnEngine=car.engine;returnPark=car.park
   Object.assign(parked,{engine:false,park:true,gear:'P',speed:0,brake:false,boost:false,steer:0,squat:0,squatSpeed:0,roll:0,
    doorSide:car.door?0:side,door:true,opening:Math.max(car.opening,.34),vy:0,vx:0,vz:0,strafe:0,radius:1.007,axles:[-1.275,0,1.275]})
   return p
  }
  return null
 }
 const near=p=>!!parked&&dist(p,parked)<5.1&&abs(p.y-parked.y)<2.45
 function enter(p){
  if(!near(p))return null
  const car=parked
  car.engine=returnEngine;car.park=returnPark;car.door=false
  car.gear=car.engine&&!car.park?'N':'P'
  clear();return car
 }
 function clear(){
  avatar.body.visible=false;parked=null;timer=0
 }
 function simulate(p,down,dt){
  const actors=parked?[parked,...traffic.cars]:traffic.cars
  move(p,down,dt,world,actors,()=>{})
  if(!parked)return
  moveGlass(parked,dt)
  if(timer>0){
   timer=Math.max(0,timer-dt)
   if(!timer)parked.door=false
  }
  parked.opening=clamp(parked.opening+dt*(parked.door?2.75:-1.76),0,1)
  parked.impact=0
  parked.blink=(parked.blink+dt)%.8
 }
 function door(p){
  if(!near(p))return false
  parked.door=!parked.door;if(parked.door)parked.doorSide=0;timer=0;return true
 }
 function camera(cam,p,dt,first,elev,collision=world){
  avatar.pose(p,dt);avatar.body.visible=!first
  cam.fov=first?69:54;cam.near=.047;cam.updateProjectionMatrix()
  const fx=-sin(p.yaw),fz=-cos(p.yaw),pitch=clamp(elev,-.81,.67)
  if(first){
   cam.position.set(p.x,p.y+1.625,p.z)
   cam.rotation.set(pitch,p.yaw,0,'YXZ')
  }else{
   focus.set(p.x,p.y+1.08,p.z)
   const r=4.42*Math.max(1,Math.min(1.53,1.18/cam.aspect))
   pos.set(p.x-r*fx*cos(pitch),Math.max(p.y+.27,p.y+1.956-r*sin(pitch)),p.z-r*fz*cos(pitch))
   collision.cameraSafe(focus,pos)
   cam.position.copy(pos);cam.lookAt(focus)
  }
 }
 let last='',lastCall='',lastZone=''
 function hud(p,extraCall=''){
  const time=key('Shift')+' 跑步',jump=key('Space')+' 跳跃'
  const controls='<span class="ctrl">'+key('WASD')+' 步行</span><span class="ctrl">'+time+'</span><span class="ctrl">'+jump+'</span>'+btn('cam',key('C')+' 视角','')+btn('retry',key('R')+' 返回车旁','')
  const call=extraCall||(near(p)?btn('walk',key('Q')+' 驾驶 '+parked.car.code,'')+btn('door',key('O')+(parked.door?' 关门':' 开门'),''):'')
  const place=zone(p)
  if(controls!==last){el('keys').innerHTML=last=controls;el('keys')._markup=undefined}
  if(call!==lastCall){el('call').innerHTML=lastCall=call;el('call')._markup=undefined}
  if(place!==lastZone){el('location').innerHTML=icon('location')+place;el('location')._markup=undefined;lastZone=place}
  drawMap(el('radar'),p,null,0,traffic.cars)
  const marker=el('pedStatus')
  marker.textContent=parked?'爱车　'+Math.round(dist(p,parked))+' m':'步行'
  el('way').hidden=true;el('racebox').hidden=el('standings').hidden=true
 }
 return {exit,enter,simulate,camera,door,hud,clear,near,
  reset(){last=lastZone='';lastCall=null},
  get car(){return parked},get avatar(){return avatar.body}}
}
