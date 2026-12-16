import assert from 'node:assert/strict'
import {cars,sprint} from '../src/cars.js'
import {modValues,modBook,tune,changeCost} from '../src/mods.js'
import {move,spawn,fitCar,solids} from '../src/physics.js'

import {wheelStudy} from '../src/wheel-view.js'

{
 const hub=()=>({userData:{rim:{}},rotation:{x:.7},children:['tyre','brake disc','factory','custom'].map(name=>({name,visible:name!=='factory'}))})
 const joint=(x,z)=>({position:{x,z},children:[hub()]})
 const body={children:[joint(1,-1),joint(-1,-1),joint(-1,1),joint(1,1)]}
 const wheels=body.children.map(j=>j.children[0]),initial=JSON.stringify(body)
 const view=wheelStudy()
 view.action('rotor');view.action('roll')
 assert.equal(view.tick(.06),true)
 const inspect=index=>wheels.forEach((h,i)=>{
  assert.equal(h.rotation.x<.7,i===index)
  assert.deepEqual(h.children.map(c=>c.visible),i===index?[false,true,false,false]:[true,true,false,true])
 })
 view.render(body,()=>inspect(1))
 assert.equal(JSON.stringify(body),initial)
 view.action('axle')
 assert.throws(()=>view.render(body,()=>{inspect(2);throw new Error('Interrupted draw')}),/Interrupted draw/)
 assert.equal(JSON.stringify(body),initial)
 view.reset()
 assert.equal(view.tick(.06),false)
 view.render(body,()=>assert.equal(JSON.stringify(body),initial))
 console.log('Wheel inspection restores rotation, tyre and custom rim including interrupted renders')
}

const basic=modValues()
const upgraded=modValues({color:'#c77012',ride:1,engine:3,nitro:3,tyres:1,spring:2,brakes:3,trim:2,plate:'沪A·66666'})
assert.deepEqual(modValues({color:'" onclick=alert(1)',wrap:-1,cabin:'2',plate:''}),basic)
assert.deepEqual(modValues({color:['#CCBB00'],film:4}),basic)
assert.equal(changeCost(basic,{...basic,film:3}),260)
assert.equal(upgraded.plate,'A66666')
assert.equal(changeCost(basic,basic),0)
assert.equal(changeCost(upgraded,basic),0)
assert.equal(changeCost(basic,{...basic,engine:2}),3200)
assert.equal(changeCost({...basic,engine:1},{...basic,engine:2}),1600)
const book=modBook({gt:upgraded})
assert.notStrictEqual(book.drift,book.gt)
assert.deepEqual(book.drift,basic)
for(const car of cars){
 const tuned=tune(car,upgraded)
 const lifted=tune(car,modValues({ride:2}))
 assert.ok(tuned.height<car.height&&lifted.height>car.height)
 for(const v of [tuned,lifted])assert.ok(Math.abs((v.height-car.height)-(v.eye-car.eye))<1e-7)
 assert.ok(tuned.max>car.max&&tuned.braking>car.braking&&tuned.capacity>1)
 assert.ok(Number(sprint(tuned))<Number(sprint(car)))
 const p=spawn('car',-264,650)
 fitCar(p,tuned)
 const world=solids()
 let ticks=0
 do{move(p,k=>k==='KeyW',1/90,world,[],()=>{});ticks++}while(p.speed<100/3.6&&ticks<600)
 assert.equal((ticks/90).toFixed(2),sprint(tuned))
 for(let i=0;i<300;i++)move(p,k=>['KeyW','ShiftLeft'].includes(k),1/90,world,[],()=>{})
 assert.ok(p.charge>.4)
 assert.equal(tune(car,modValues({cabin:1})).tesla,false)
 assert.equal(tune(car,modValues({cabin:2})).tesla,true)
}
console.log('Car-specific finishes, reversible upgrades, pricing and instrumented 0–100 km/h times passed')

for(const spec of cars.filter(car=>car.shifts)){
 const p=spawn('car',-264,650),all=new Set()
 assert.equal(tune(spec,basic).cabinMap,spec.id==='porsche')
 assert.equal(tune(spec,modValues({cabin:1})).cabinMap,false)
 assert.equal(tune(spec,modValues({cabin:2})).cabinMap,true)
 for(const car of [spec,tune(spec,upgraded)]){
  p.throttle=1
  let last=0,rpm=900
  for(let n=0;n<=500;n++){
   p.speed=car.max*n/500
   fitCar(p,car)
   assert.ok(p.rpm>=900&&p.rpm<=car.redline)
   const gear=Number(p.gear)||0
   if(gear)all.add(gear)
   if(gear!==last&&last>0){
    assert.equal(gear,last+1)
    assert.ok(p.rpm<rpm,'RPM must fall on upshift')
   }
   last=gear;rpm=p.rpm
  }
  assert.deepEqual([...all],[1,2,3,4,5,6,7])
  p.speed=-5;fitCar(p,car);assert.equal(p.gear,'R')
  p.speed=0;fitCar(p,car);assert.equal(p.gear,'N')
  p.engine=false;fitCar(p,car);assert.equal(p.gear,'P');assert.equal(p.rpm,0)
  p.engine=true;all.clear()
 }
}
console.log('GT3 and F8 instruments, 7-speed shifts, reverse, neutral and parked RPM passed')

for(const car of cars){
 const p=spawn('car',-264,630),world=solids()
 fitCar(p,car)
 const step=(n,key)=>{for(let i=0;i<n;i++)move(p,k=>k===key,1/90,world,[],()=>{})}
 step(119,'KeyW')
 assert(p.squat>.006&&p.squat<.03,'Missing load transfer under acceleration')
 step(31,'KeyS')
 assert(p.squat<-.008&&p.squat>-.033,'Missing nose dive')
 p.park=true
 step(112,'')
 assert(Math.abs(p.squat)<.0001&&Math.abs(p.squatSpeed)<.001,'Body must settle when parked')
}
console.log('Acceleration squat, braking dive and rebound passed on all eight vehicles')
