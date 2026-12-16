import assert from 'node:assert/strict'
import * as T from 'three'
import {applyImpact,dents} from '../src/impact.js'
import {makeTraffic,signal} from '../src/traffic.js'
import {spawn,solids,move} from '../src/physics.js'
// Check what reaches the renderer as well as the traffic simulation.
function streetDetail(){
 const scene=new T.Scene(),city=makeTraffic(scene)
 const part=name=>{
  const node=scene.getObjectByName('traffic '+name)
  assert.ok(node,name)
  return node
 }
 const at=(name,i=0)=>{
  const m=new T.Matrix4()
  part(name).getMatrixAt(i,m)
  assert.ok(Math.abs(m.determinant()-1)<.00001,'proper transform for '+name)
  return m
 }
 const matrix=part('wheels'),fleet=city.cars.slice()
 const signalColor=()=>{const c=new T.Color();part('stop lamps').getColorAt(0,c);return c}
 for(const model of [0,1,2]){
  const car=fleet.find(c=>c.model===model)
  city.cars.splice(0,city.cars.length,car)
  const show=(x,time=0,lit=0)=>city.update(0,time,{x:car.x+x,z:car.z,y:car.y},{lit})
  car.brake=false
  const body=part('near '+model+' paint'),glass=part('near '+model+' glazing'),low=part('far '+model+' paint')
  for(const [d,near] of [[98,true],[109,true],[116,false],[107,false],[98,true],[5,true]]){
   show(d)
   assert.equal(body.visible,near)
   assert.equal(glass.visible,near)
   assert.equal(low.visible,!near)
   assert.equal(matrix.count,near?4:0)
   assert.equal(part('headlights').count,1)
   assert.equal(part('stop lamps').count,1)
   assert.equal(part('high stop').count,0)
  }
  const day=signalColor()
  show(2,.5,1)
  assert.ok(day.r<signalColor().r)
  car.brake=true
  for(const dir of [-1,1]){
   car.signal=dir
   show(9)
   const lamp=part('blinkers '+dir)
   assert.ok(lamp.visible&&!part('blinkers '+(-dir)).visible)
   at('blinkers '+dir)
   lamp.geometry.computeBoundingBox()
   assert.ok(lamp.geometry.boundingBox.min.x*dir>.63)
   assert.ok(signalColor().r>1&&part('high stop').count===1)
   show(9,.5)
   assert.equal(lamp.visible,false)
  }
  const pose=at('wheels'),angle=car.spin,s=car.s
  show(8)
  assert.ok(pose.equals(at('wheels'))&&car.spin===angle)
  city.update(.015,.4,{x:car.x+65,y:0,z:car.z})
  assert.ok(Math.abs(car.spin-angle-(car.s-s)/.337)<1e-8)
  assert.ok(!pose.equals(at('wheels')))
  for(let i=0;i<4;i++)at('wheels',i)
 }
 for(const model of [3,4,5]){
  const car={...fleet.find(c=>c.model===model),x:0,y:0,z:0,yaw:0,spin:0,lateral:0,curve:false,signal:1,brake:true}
  city.cars.splice(0,city.cars.length,car)
  const scooter=model===5
  const rims=part(scooter?'scooter wheels':'heavy wheels')
  const draw=x=>city.update(0,0,{x,y:0,z:0})
  draw(7)
  const count=scooter?2:6
  assert.equal(rims.count,count)
  assert.equal(part('near '+model+' paint').count,1)
  assert.equal(part('blinkers 1 '+model).count,1)
  const m=new T.Matrix4()
  const centres=new Set()
  for(let i=0;i<count;i++){
   rims.getMatrixAt(i,m)
   const scale=new T.Vector3().setFromMatrixScale(m)
   assert.ok(m.determinant()>0&&Math.abs(m.elements[13]-scale.y*.46)<1e-6,'tyre tangent to road')
   centres.add([m.elements[12],m.elements[14]].join(','))
  }
  assert.equal(centres.size,count)
  // The illuminated lens should be visible from the road and attached
  // to its own housing, especially on the short wheelbase scooter.
  for(const end of [-1,1]){
   const f=end===-1
   const y=scooter?(f?1.038:.656):f?.731:model===3?.928:.603
   const x=scooter?0:.807
   const check=(name,x,y)=>{
    const sight=new T.Raycaster(new T.Vector3(x,y,9*end),new T.Vector3(0,0,-end))
    const gap=name=>sight.intersectObject(part(name))[0]?.distance??Infinity
    const lens=gap(name+' '+model),back=Math.min(gap('near '+model+' trim'),gap('near '+model+' paint'))
    assert.ok(lens<back&&back-lens<.09,model+' '+name+' '+end+' lamp seating '+(back-lens))
   }
   check(f?'headlights':'stop lamps',x,y)
   check('blinkers 1',scooter?(f?.192:.224):1.021,scooter?(f?.743:.637):y)
  }
  draw(126)
  assert.equal(part('far '+model+' trim').count,1)
  assert.equal(rims.count,0)
  assert.equal(part('stop lamps '+model).count,1)
 }
 city.closeRoad(true)
 city.update(0,0)
 assert.ok(!matrix.visible)
 assert.ok(!part('headlights').visible&&!part('high stop').visible)
 for(const obj of scene.getObjectByName('滨江车流').children){
  if(!obj.name.startsWith('traffic '))continue
  for(const key of ['normal','position'])assert.ok(obj.geometry.attributes[key].array.every(Number.isFinite),obj.name)
 }
}
streetDetail()
const traffic=makeTraffic(new T.Scene())
assert.equal(traffic.cars.length,64)
assert.equal(new Set(traffic.cars.map(c=>c.model)).size,6)
traffic.setDensity(4,8)
assert.equal(traffic.cars.length,148)
traffic.update(0,0,null,{hour:13})
assert.equal(traffic.cars.length,44)
traffic.setDensity(0)
assert.equal(traffic.cars.length,0)
traffic.setDensity(1)
const car=traffic.cars.find(c=>c.straight>40&&c.freeRun>100&&c.route.stops[c.next].s-c.s>110&&c.model===0)
const honker=spawn('car',car.x-car.dx*12,car.z-car.dz*12,car.yaw)
traffic.honk(honker,0)
for(let i=0;i<100;i++)traffic.update(1/30,i/30,honker)
assert.ok(Math.abs(car.shift)>5,'A driver should move over when the neighbouring lane is clear')
const snd=traffic.cars.find(a=>a.route.stops.some(s=>s.ns))
const node=snd.route.stops.find(s=>s.ns).node
const p=spawn('car',node.x+3,node.z+21)
p.speed=12
for(let t=0;t<30;t++){
 const red=signal(t,node,true)===0
 assert.equal(traffic.crossing(p.x,node.z+22,p,t),red)
 assert.equal(traffic.crossing(p.x,node.z+21,p,t),false)
}
traffic.setDensity(3)
let total=0,stopped=0,maxSkipped=0
for(let i=0;i<1800;i++){
 traffic.update(.05,i*.05,null)
 for(const c of traffic.cars){
  assert.ok(Number.isFinite(c.x+c.z+c.speed)&&c.speed>=0&&Math.abs(c.shift)<=6.01)
  assert.ok(!c.claim||c.claim.node.owner===c.id)
  total+=c.speed*.05
  if(c.speed<.01)stopped++
  if(c.curve)maxSkipped=Math.max(maxSkipped,Math.abs(c.shift))
 }
}
assert.ok(stopped>500)
assert.ok(total>45000)
assert.ok(maxSkipped<.3,'Return to the turning lane before each corner')
const a=spawn('car',255,445)
a.park=true
for(let i=0;i<200;i++)move(a,k=>k==='KeyW',1/90,solids(),[],()=>{})
assert.equal(a.gear,'P')
assert.equal(a.z,445)
a.park=false
a.engine=false
move(a,k=>k==='KeyW',1/90,solids(),[],()=>{})
assert.equal(a.rpm,0)
// Hit a wall on the front left, then touch another with the right rear.
const wreck=spawn('car',255,445,Math.PI/4)
const knock=(rear,v)=>{
 const world=solids()
 world.addBox(wreck.x+(rear?1:-1)*1.96,wreck.z,1,5,3)
 wreck.speed=v;wreck.hitDelay=0
 let hit=false
 for(let i=0;i<10&&!hit;i++)move(wreck,()=>false,1/90,world,[],(speed,back,side)=>{
  assert.equal(back,rear)
  assert(Math.abs(side-(rear?1:-1)*Math.SQRT1_2)<.005)
  applyImpact(wreck,speed,back,side);hit=true
 })
 assert(hit)
}
knock(false,22)
const front=wreck.damage
assert(front>.15&&wreck.dents.rear===0)
knock(true,-12)
assert(wreck.dents.rear>0&&wreck.damage===front+wreck.dents.rear)
const previous=wreck.dents
applyImpact(wreck,4.8,true,1)
assert.equal(wreck.dents,previous)
applyImpact(wreck,1000,false,1)
assert.equal(wreck.damage,1)
assert.equal(wreck.dents.rear,previous.rear)
assert(wreck.dents.frontX>0&&previous.frontX<0)
assert.deepEqual(dents({frontX:-21,rear:9,rearX:NaN},.13),{frontX:-1,rear:.13,rearX:0})
let speed=[]
for(const damage of [0,.8]){
 const b=spawn('car',255,445);b.damage=damage
 for(let i=0;i<180;i++)move(b,k=>k==='KeyW',1/90,solids(),[],()=>{})
 speed.push(b.speed)
}
assert.ok(speed[0]>speed[1]*1.25)
console.log('Checked all six traffic actors, right of way, overtaking, damage, gearing and 90s of busy traffic',Math.round(total/1000),'km')
