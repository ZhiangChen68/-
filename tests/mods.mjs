import assert from 'node:assert/strict'
import {cars,sprint} from '../src/cars.js'
import {modValues,modBook,tune,changeCost} from '../src/mods.js'
import {move,spawn,fitCar,solids} from '../src/physics.js'

const basic=modValues()
const upgraded=modValues({color:'#c77012',ride:1,engine:3,nitro:3,tyres:1,spring:2,brakes:3,trim:2,plate:'沪A·66666'})
assert.deepEqual(modValues({color:'" onclick=alert(1)',wrap:-1,cabin:'2',plate:''}),basic)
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
