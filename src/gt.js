import * as T from 'three'
import {makeTeslaCabin} from './tesla-cabin.js'
import {makeSportCabin} from './sport-cabin.js'
import {makeShell} from './gt-shell.js'
import {makeRack} from './rack.js'
import {makeGTGauges} from './gt-gauges.js'

// Use a separate projection to keep instrumentation physically steady as the road FOV changes.
export function makeGT(){
 const cabin=new T.Scene()
 const camera=new T.OrthographicCamera(-836,836,0,-941,.5,4000)
 camera.position.z=1600
 const key=new T.DirectionalLight(0xffcc99,2.05),fill=new T.DirectionalLight(0xffe7dd,1)
 key.position.set(.66,.75,-.3);fill.position.set(-.34,.28,.6)
 cabin.add(new T.HemisphereLight(0xffeadd,0x8d8fa8,1.33),key,fill)
 const light={inCar:{value:false},cabinNight:{value:0},interiorGlow:{value:new T.Color(0)}}
 const shell=makeShell(cabin,light),wheel=makeRack(light,false),gauges=makeGTGauges()
 wheel.position.set(836,-844,205)
 shell.core.add(gauges.group,wheel)
 const sports=new Map()
 let tesla,previous=0,player=null,aspect=0,shift=0,model=null
 function updateGT(p,time,dt,view,snap,km){
  gauges.update({electric:model.ev,rpm:p.rpm,gear:p.gear,km,charge:p.charge,boost:p.boost,dt:snap?0:dt})
  const gear=Number(p.gear)||0
  if(snap)shift=0
  else if(gear&&previous&&gear!==previous)shift=gear>previous?1:-1
  else shift*=Math.exp(-dt*13)
  previous=gear
  for(const [i,paddle] of shell.paddles.entries()){
   const pull=Math.max(0,shift*(i?1:-1))
   paddle.rotation.x=pull*.21;paddle.position.z=79+pull*19
  }
  wheel.select(model)
  wheel.rotation.z=-p.steer*(.337+.047*Math.exp(-km/38))
  shell.pose(p,view,time,p.throttle)
  const bounce=Math.sin(time*32)*Math.min(1.1,km/180)
  shell.stage.position.y=-30+bounce+(p.brake?2:0)-p.throttle*2
 }
 return function render(renderer,scene,p,time,dt,quality,view,enter,env){
  const snap=enter||player!==p||model!==p.car
  model=p.car
  if(view!==aspect){
   camera.left=-470.5*view;camera.right=-camera.left
   camera.updateProjectionMatrix();aspect=view
  }
  shell.mirror(renderer,scene,p,time,quality,view,snap)
  const km=Math.round(Math.hypot(p.speed,p.strafe)*3.6)
  const night=light.cabinNight.value=env.night*.85+env.lit*.15
  light.interiorGlow.value.set(env.ambient??0).multiplyScalar(night)
  key.intensity=2.05-night*1.52
  fill.color.set(0xffe7dd).lerp(light.interiorGlow.value,night*.74)
  player=p
  const sport=model.shifts&&!model.mods?.cabin
  shell.stage.visible=!model.tesla&&!sport
  if(sport&&!sports.has(model.id))sports.set(model.id,makeSportCabin(cabin,shell.rearTexture,light,model.id==='ferrari'))
  for(const [id,a] of sports)a.group.visible=!!sport&&id===model.id
  if(model.tesla)tesla??=makeTeslaCabin(cabin,shell.rearTexture,light)
  if(tesla)tesla.group.visible=!!model.tesla
  if(model.tesla)tesla.update(p,km,view,time,snap)
  else if(sport)sports.get(model.id).update(p,km,view,dt,env,snap)
  else updateGT(p,time,dt,view,snap,km)
  const clear=renderer.autoClear
  try{
   renderer.autoClear=false
   renderer.clearDepth()
   renderer.render(cabin,camera)
  }finally{renderer.autoClear=clear}
 }
}
