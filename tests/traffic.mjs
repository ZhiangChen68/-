import assert from 'node:assert/strict'
import * as T from 'three'
import {applyImpact,dents} from '../src/impact.js'
import {makeTraffic,signal} from '../src/traffic.js'
import {spawn,solids,move} from '../src/physics.js'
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
