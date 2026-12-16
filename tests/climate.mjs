import assert from 'node:assert/strict'
import {makeClimate,clockText,weather} from '../src/climate.js'
import {move,solids,spawn} from '../src/physics.js'
import {covered} from '../src/rain.js'

const c=makeClimate({minute:1439,rate:4,weather:'clear'})
c.update(.5)
assert.equal(clockText(c.data.minute),'00:01')
assert.equal(c.env.light,'low')
c.update(60,true)
assert.equal(c.data.minute,1,'The preview must pause the game clock')
c.set('rate',0)
c.set('minute',720)
c.update(45)
assert.equal(c.data.minute,720)
assert.equal(c.env.light,'off')
c.set('weather','rain')
c.update(7)
assert.equal(c.env.light,'low')
assert.equal(c.env.wiper,'fast')
assert(c.env.wet>.98)
for(const mode of ['slow','fast','off','auto']){
 c.nextWiper()
 assert.equal(c.data.wipers,mode)
}
c.switchLamp(true)
assert.equal(c.env.light,'high')
c.switchLamp(false)
assert.equal(c.env.light,'off')
c.set('weather','clear')
c.update(.2)
assert(c.env.wet>.7,'Roads need time to dry')
c.update(40)
assert.equal(c.env.wet,0)
assert.equal(c.env.wiper,'off')
c.set('weather','auto')
const sequence=new Set()
for(let t=0;t<620;t++){
 c.update(1)
 sequence.add(c.env.weather)
 for(const field of ['night','lit','rain','cloud','wet','haze']){
  assert(c.env[field]>=0&&c.env[field]<=1,field)
 }
}
assert.deepEqual(sequence,new Set(Object.keys(weather).filter(name=>name!=='auto')))
assert.deepEqual(makeClimate({minute:'bad',rate:9,weather:'bogus'}).data,makeClimate().data)
assert(covered({x:-264,y:0,z:0}))
assert(!covered({x:-264,y:35,z:0}))
const motor=makeClimate({weather:'clear',wipers:'slow'})
const env=motor.env
motor.update(.37)
assert(Math.abs(env.arm-.5)<.00001&&env.previousArm===0&&env.sweep>.99)
motor.set('wipers','off')
motor.update(.38)
assert(env.crossedTop&&env.arm>.998,'Switching off mid-stroke must still reach the top')
motor.update(.35)
assert(!env.crossedTop&&env.previousArm>.99&&env.arm<.6)
motor.update(.4)
assert(env.arm===0&&env.sweep===0,'Blades must return to the cowl')
motor.update(.25)
assert.equal(env.arm,0)
motor.set('wipers','fast')
motor.update(.215,true)
assert(Math.abs(env.arm-.5)<.00001,'Preview and gameplay should run the same wiper motor')
const drops=makeClimate({weather:'rain',wipers:'slow'})
const {film}=drops.env
assert(drops.env.beads===1&&film.every(v=>v===1))
drops.update(.37)
assert(film[1]===0&&film[64]===0&&film[106]===1,'Only the swept region should be clean')
drops.update(.4)
assert(film[127]===0&&film[10]>0,'Drops return behind moving wipers')
drops.set('wipers','off')
drops.update(.75)
assert(film[0]===0,'The return stroke must wipe the base')
drops.update(2.1)
assert(film.every(v=>v===1))
drops.env.sheltered=true
drops.update(2)
assert(drops.env.beads>.5&&drops.env.beads<.8&&drops.env.rain===1)
drops.update(60)
assert.equal(drops.env.beads,0)
drops.env.carSheltered=false
drops.update(3)
assert(drops.env.beads>.95,'A parked car in the rain stays wet when its driver finds shelter')
const world=solids()
function brake(wet){
 const p=spawn('car',-255,140)
 p.speed=33
 for(let t=0;t<300&&p.speed>0;t++)move(p,k=>k==='KeyS',1/90,world,[],()=>{},wet)
 return 140-p.z
}
assert(brake(1)>brake(0)*1.1)
console.log('Clock, weather transition, lights, wipers, shelter and wet braking passed')
