import * as T from 'three'
import {Reflector} from 'three/addons/objects/Reflector.js'
import {solids,spawn,dist,move,clamp} from './physics.js'
import {cars} from './cars.js'
import {homes} from './places.js'
import {batch,sign} from './scenery.js'
import {showroom} from './clearcoat.js'
import {el,btn,key} from './hud.js'

const {PI}=Math
const sides=[-1,1]
const slots=Array.from({length:8},(_,j)=>{
 const k=j%2?1:-1
 return {x:5.83*k,z:4.14-4.18*Math.floor(j/2),yaw:k*1.681}
})
function roomShell(scene){
 const room=new T.Group()
 scene.add(room)
 const b=batch(room),{box,post}=b
 const frame=0x17202b,slate=0x293442,pale=0x71818f
 box(0,-.15,0,21,.3,26,0x505969)
 box(0,5.18,0,21,.39,26,frame)
 for(let j=-12;j<13;j++)box(0,.009,j,21,.012,.012,0x313740)
 for(let j=-10;j<11;j++)box(j,.01,0,.012,.012,26,0x363e48)
 for(const s of sides){
  box(10.43*s,2.41,0,.19,5.4,26,slate)
  box(0,2.45,12.9*s,21,5.25,.34,slate)
  box(2.16*s,.012,-1.91,.057,.012,17.32,0xe7e3d2)
  box(s*2.16,4.77,-1.93,.12,.18,21,0xf8ffff,0,true)
  box(s*2.16,4.9,-1.93,.21,.13,21.3,frame)
  for(let j=-6;j<7;j++)box(0,4.89,j*1.95,20.81,.21,.122,0x37414c)
  for(let i=0;i<20;i++){
   box(s*(5.37+.242*i),2.46,-12.62,.156,5.2,.202,0x895e40)
   box(s*(5.37+.242*i),2.46,12.5,.156,5.2,.202,0x895e40)
  }
  for(let j=0;j<=4;j++){
   const z=6.23-4.18*j
   box(6.25*s,.018,z,8.19,.013,.063,pale)
   box(s*10.19,2.31,z,.29,4.71,.24,frame)
   box(s*10.02,2.43,z,.052,3.84,.115,0xc9e1ff,0,true)
  }
  for(let j=0;j<2;j++){
   const z=7.66+j*3.11
   for(let k=0;k<5;k++){
    box(s*10.1,.25+k*.86,z,.78,.093,2.9,0x687791)
    for(let n=0;n<3;n++){
     post(s*10.07,.48+k*.86,z-.91+n*.91,.37,.383,0x1a222c)
     post(s*10.07,.58+k*.86,z-.91+n*.91,.253,.232,0x8b97a4)
    }
   }
  }
  box(s*6.89,2.9,9.33,.14,.14,3.4,0xc9e6ff,0,true)
  box(s*6.89,3.02,9.33,.16,.14,3.6,frame)
  post(s*6.89,3.98,9.33,.034,1.92,frame)
 }
 for(const [i,d] of slots.entries()){
  const {x,z}=d
  box(x,.014,z,6.03,.016,3.34,0x4a5362)
  box(x,4.63,z,5.71,.14,2.84,frame)
  for(const k of sides){
   box(x,4.532,z+k*1.31,5.62,.082,.083,0xf5faff,0,true)
   box(x+2.77*k,4.532,z,.081,.082,2.69,0xf5faff,0,true)
  }
  const dir=Math.sign(x)
  box(10.27*dir,2.36,z,.16,3.52,3.97,0x313c4a)
  sign(room,10.14*dir,2.29,z,2.97,1.83,-dir*PI/2,'0'+(i+1),'#26313c','#607384',144)
 }
 box(0,2.38,-12.58,9.73,4.33,.248,0x17212e)
 box(0,2.41,12.56,9.89,5.08,.27,frame)
 for(let i=0;i<12;i++)box(0,.206+i*.316,12.39,9.42,.297,.16,0x445061)
 sign(room,0,4.39,12.32,6.2,.922,PI,'出 口　 /　 E X I T','#141e2a','#8affdf',93)
 sign(room,0,2.86,-12.41,8.32,1.38,0,'P U J I A N G    D R I V E','#18222f','#ffffff',68)
 for(const k of sides){
  for(let n=0;n<6;n++)box((4.58+n*.88)*k,1.19,-12.01,.86,.81,1.18,0x27313d)
  box(7.09*k,.19,-12.02,5.9,.4,1.31,0x171e24)
  for(let j=0;j<4;j++)box((4.96+j*1.418)*k,.52,-12,1.38,.43,1.47,0x76553f)
 }
 const mirror=new Reflector(new T.PlaneGeometry(20.62,25.21),{
  color:0xa6b5bf,textureWidth:640,textureHeight:396,multisample:0,clipBias:.002
 })
 mirror.material.transparent=true;mirror.material.depthWrite=false
 mirror.material.fragmentShader=mirror.material.fragmentShader.replace('blendOverlay( base.rgb, color ), 1.0','blendOverlay( base.rgb, color ), 0.21')
 mirror.rotation.x=-PI/2;mirror.position.y=.033;mirror.renderOrder=-2;room.add(mirror)
 b.bake()
 const accents=homes.map(h=>{
  const g=new T.Group(),a=batch(g)
  room.add(g)
  sign(g,0,1.72,-12.4,6.01,.73,0,h.name+'　/　PRIVATE COLLECTION','#18222f',h.finish,71)
  for(const s of sides){
   a.box(9.83*s,.201,0,.042,.061,25.13,h.finish,0,true)
   a.box(0,.193,12.24*s,19.6,.08,.075,h.finish,0,true)
   a.box(s*4.7,2.44,-12.38,.04,4.15,.073,h.finish,0,true)
   a.box(s*9.96,4.28,-2.14,.044,.077,16.4,h.finish,0,true)
  }
  a.bake()
  return g
 })
 return {room,accents,mirror}
}

export function makeCollection(main,walk,getCar,effective,life){
 const scene=new T.Scene()
 scene.background=new T.Color(0x1b2635)
 scene.environment=showroom();scene.environmentIntensity=.796
 scene.add(new T.HemisphereLight(0xe9f6ff,0x867269,1.23))
 for(const [x,y,z,c,p] of [[5,5,-4,0xd8eaff,1.24],[-5,7,6,0xffe5ce,1.89],[1,2,4,0x83cfff,.59]]){
  const light=new T.DirectionalLight(c,p)
  light.position.set(x,y,z);scene.add(light)
 }
 const shell=roomShell(scene),entries=[]
 let current,world,layout='',lastCall='',lastStatus='',lastKeys=''
 const eligible=()=>[5,6,4,7,0,1,2,3].map(i=>cars[i]).filter(car=>!life.cost(car))
 function release(){
  for(const d of entries){d.vehicle.body.visible=false;scene.remove(d.vehicle.body)}
  entries.length=0;layout=''
 }
 function arrange(){
  const specs=eligible(),list=specs.map(c=>c.id).join(',')
  if(list===layout)return
  release();layout=list
  for(const [i,spec] of specs.entries()){
   const a=slots[i]
   const vehicle=getCar(spec)
   scene.add(vehicle.body)
   const v=spawn('car',current.x+a.x,current.z-13+a.z,a.yaw,.06)
   Object.assign(v,{vehicle,spec,car:effective(spec),radius:1.06,axles:[-1.24,0,1.24],engine:false,park:true})
   entries.push(v)
  }
 }
 function enter(id,car){
  release()
  current=homes[id]
  const x=current.x,z=current.z-13
  shell.room.position.set(x,0,z)
  shell.accents.forEach((a,i)=>a.visible=i===id)
  scene.add(walk.avatar)
  world=solids()
  for(const k of sides){
   world.addBox(x+k*10.16,z,.63,27,6)
   world.addBox(x,z+k*12.71,21,.69,6)
   world.addBox(x+k*7.02,z-11.89,6.33,1.66,1.45)
   world.addBox(x+k*9.83,z+9.31,1.12,6.41,4.37)
  }
  world.addBox(x,z,21,26,1,4.86)
  arrange();reset()
  const foot=spawn('foot',x,z+7.28)
  return Object.assign(foot,{indoor:true,house:id,bearing:0,landed:true,engine:false,gear:'P',car:effective(car)})
 }
 function leave(active){
  release();main.add(walk.avatar,active);current=null
 }
 function nearest(p){
  let d=5.16,best=null
  for(const v of entries){
   const n=dist(v,p)
   if(n<d){d=n;best=v}
  }
  return best
 }
 function door(p){
  const v=nearest(p)
  if(!v)return false
  v.door=!v.door;return true
 }
 function simulate(p,down,dt){
  move(p,down,dt,world,entries,()=>{})
  for(const v of entries)v.opening=clamp(v.opening+(v.door?2.15:-2.39)*dt,0,1)
 }
 function render(renderer,cam,p,dt,time,first,elev,photo,quality){
  arrange()
  walk.camera(cam,p,dt,first,elev,world)
  const focus=nearest(p)
  if(photo){
   if(focus)walk.avatar.visible=false
   photo.camera(cam,focus||p,world)
  }
  shell.mirror.visible=quality>0||!!photo
  for(const v of entries){
   const car=effective(v.spec)
   v.car=car
   const rig=v.vehicle,body=rig.body
   if(body.parent!==scene)scene.add(body)
   body.visible=true
   body.position.set(v.x,v.y,v.z);body.rotation.set(0,v.yaw,0)
   rig.reflections.strength.value=0
   const {active,damage,dents}=life.data
   rig.animate({...v,dt,time,light:'off',damage:active?damage[car.id]:0,dents:active?dents[car.id]:undefined})
  }
  // The shared camera remains parented to the outdoor scene. The studio
  // renderer does not traverse that parent when updating world matrices.
  cam.updateMatrixWorld(true)
  renderer.render(scene,cam)
 }
 function reset(){lastCall=lastStatus=lastKeys=null}
 function hud(p){
  const v=nearest(p)
  const keys='<span class="ctrl">'+key('WASD')+' 步行</span><span class="ctrl">拖动环顾</span>'+btn('cam',key('C')+' 视角','')+btn('garage',key('B')+' 改装','')+btn('photo',key('F2')+' 拍照','')+btn('depart',key('E')+' 驶出','')
  const status='<strong>'+current.name+'</strong>私人车库　'+entries.length+' / 8'
  const call=v?btn('walk',key('Q')+' 驾驶 '+v.spec.code,'')+btn('door',key('O')+(v.door?' 关门':' 开门'),''):''
  if(keys!==lastKeys){el('keys').innerHTML=lastKeys=keys;el('keys')._markup=undefined}
  if(status!==lastStatus)el('pedStatus').innerHTML=lastStatus=status
  if(call!==lastCall){el('call').innerHTML=lastCall=call;el('call')._markup=undefined}
  el('racebox').hidden=el('way').hidden=el('standings').hidden=true
 }
 return {enter,leave,door,nearest,simulate,render,hud,reset,entries}
}
