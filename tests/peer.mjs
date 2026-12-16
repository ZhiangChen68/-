import assert from 'node:assert/strict'
import {packet,receive,interpolate} from '../src/presence.js'
import {decode,encode} from '../src/peer.js'
import {cars} from '../src/cars.js'
import {spawn} from '../src/physics.js'
import {modValues,tune} from '../src/mods.js'

const car=spawn('car',-310,360,Math.PI-.07)
car.opening=.95;car.turn=-1;car.bank=.056;car.slope=-.047;car.squat=.018
car.car=tune(cars[5],modValues({plate:'A66666',color:'#ee0203',rim:2,trim:3,film:2}))
car.panes=[.125,.5,1]
car.wallet=87349
car.damage=.45;car.dents={frontX:.475,rear:.19,rearX:-.92}
const data=packet(car,1,'high',true,false,.55)
const v=receive(data)
assert(v.horn&&v.car.id==='modely'&&v.opening===.95&&v.car.mods.plate==='A66666'&&v.light==='high')
assert(v.car.mods.film===2&&v.car.mods.trim===3&&v.bank===.056&&v.squat===.018&&v.pitch===-.047&&v.wipe===.55)
assert.equal(v.damage,.45)
assert.deepEqual(v.dents,car.dents)
assert.deepEqual(v.panes,car.panes)
assert.deepEqual(interpolate(v,{...v,panes:[.375,1,0]},.5).panes,[.25,.75,.5])
const cleanGlass=packet({...car,damage:0,panes:[-.5,2,.33]},1,'low')
assert.deepEqual(receive(cleanGlass).panes,[0,1,.33])
const legacy=JSON.parse(data)
legacy[15].length=8
const old=receive(JSON.stringify(legacy))
assert(old.bank===0&&old.squat===0&&old.wipe===0&&old.car.mods.film===0&&old.car.mods.trim===0&&old.engine)
assert.deepEqual(old.panes,[0,0,0])
assert.deepEqual(old.dents,{frontX:0,rear:0,rearX:0})
assert(!data.includes('87349'))
assert(!receive(data,v))
for(const s of ['{' , '[]','42','null',data.replace('-310','999999'),data.replace('modely','fake')])assert(!receive(s))
const unsafe=JSON.parse(data);unsafe[15]=[['#FFFFFF'],'<script>',-20,555,[],null,'3',80]
const clean=receive(JSON.stringify(unsafe))
assert(clean.car.mods.color===''&&clean.car.mods.rim===0&&clean.car.mods.plate==='SCRIPT')
const ped=spawn('foot',-311.9,360)
ped.parked=car
const q=receive(packet(ped,2,'low',false,true),v)
assert(q.paused&&q.kind==='foot'&&q.parked.car.id==='modely'&&!q.parked.engine)
assert.deepEqual(q.parked.dents,car.dents)
assert.deepEqual(q.parked.panes,car.panes)
const air=spawn('air',-310,360,0,120)
const pilot=receive(packet(air,3,'off',false,false),q)
assert(pilot.kind==='air'&&pilot.y===120)
assert(Math.abs(interpolate(v,{...v,yaw:-Math.PI+.07},.5).yaw-Math.PI)<.01)
assert.equal(interpolate(v,{...v,x:250},.5).x,250)
for(const bad of ['PJ2-I.','pj2','a'.repeat(33000),encode({type:'offer',sdp:'v=0\r\nm=video 0\r\n'})]){
 assert.throws(()=>decode(bad,'offer'))
}
console.log('Peer packet round-trip, appearance, no save data, invalid codes, ordering and wraparound verified')
