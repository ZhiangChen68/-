import {launch} from './harness.mjs'
import assert from 'node:assert/strict'
import {makeLife} from '../src/life.js'
import {cars} from '../src/cars.js'
const life=makeLife({active:true,owned:['trail','unknown','trail'],cash:17000,car:'gt',mods:null,damage:{trail:5}})
assert.deepEqual(life.data.owned,['model3','trail'])
assert.equal(life.data.damage.trail,1)
assert.deepEqual(life.data.dents.trail,{frontX:0,rearX:0,rear:0})
life.data.dents.trail={frontX:-.43,rearX:.582,rear:.49}
assert.deepEqual(makeLife(JSON.parse(JSON.stringify(life.data))).data.dents,life.data.dents)
assert.equal(life.data.car,'model3')
assert(!life.buy(cars[7]))
assert(life.buy(cars[1]))
assert(!life.buy(cars[1]))
assert.equal(life.data.cash,7400)
assert(life.install(cars[1],{...life.data.mods.drift,engine:2}))
assert.equal(life.data.cash,4200)
assert.equal(life.chargeFine(4500),4200)
assert(!life.pay('overspend',-1))
assert.ok(life.repair({kind:'car',car:cars[2],damage:.9}))
assert.equal(life.data.damage.trail,0)
assert(!life.data.dents.trail)
assert.equal(life.reward('首单',1000,180,0,21).total,1250)
assert.equal(life.reward('次单',1000,130,0,32).total,1000)
assert.equal(life.data.best[0],21)
assert.equal(life.level(),1)
assert.deepEqual(makeLife(JSON.parse(JSON.stringify(life.data))).data,life.data)
const {page,finish}=await launch()
try{
 const results=await page.evaluate(()=>{
  const g=testGame,d=g.life.data,go=(...actions)=>actions.forEach(g.action),out=[]
  const key=code=>document.body.dispatchEvent(new KeyboardEvent('keydown',{code,bubbles:true}))
  const check=(v,msg)=>{if(!v)throw Error(msg)}
  const tick=()=>g.simulate(1/90)
  key('Tab')
  check(g.run.mode==='hub','Tab did not open the hub')
  go('toggleCareer','changeMode','close')
  check(d.active&&g.p.car.id==='model3','career mode did not start')
  key('Digit8')
  check(g.p.car.id==='model3','hotkey bypassed garage')
  go('garage','pick5','useCar','buy')
  check(d.cash===8000&&!d.owned.includes('modely'),'overspending')
  go('close','driving','density0','close')
  for(let id=0;id<6;id++){
   go('job'+id)
   let previous=-1,log=[],hits=0,stage=0
   const m=g.run.m,cash=d.cash
   if(m.loan){
    check(g.p.car.id==='ferrari','loan missing')
    key('Digit5')
    check(g.p.car.id==='ferrari','loan hot swap')
   }
   for(let j=0;j<(m.limit+1)*90&&!g.run.result;j++){
    const p=g.p,idx=g.run.index,goal=m.points[idx]
    if(idx!==previous||j%900===0){
     log.push([idx,j/90|0,p.x|0,p.z|0,p.y|0,p.speed|0,+p.yaw.toFixed(2)])
     previous=idx
    }
    g.keys.clear()
    function use(...args){args.forEach(k=>g.keys.add(k))}
    const speed=p.speed
    const brake=(dist,cruise=28)=>{
     const target=Math.min(cruise,Math.sqrt(35*Math.max(0,dist-2)))
     if(speed>target+.15)use('KeyS')
     else if(speed<target-.15)use('KeyW')
    }
    if(id===0||id===1){
     const end=m.points[idx===0&&id===0?0:m.points.length-1]
     brake(p.z-end.z,31)
    }else if(id===2||id===5)use('KeyW','ShiftLeft')
    else if(id===3){
     const dy=goal.y-p.y
     if(dy>Math.max(.25,p.vy*.17))use('Space')
     else if(dy<Math.min(-.25,p.vy*.17))use('KeyX')
     use('KeyW')
    }else if(p.kind==='car'){
     const turnAt=360+12
     if(p.z<turnAt)stage=1
     const target=stage?Math.PI*.5-Math.max(-.7,Math.min(.7,(p.z-360)/18)):0
     const err=target-p.yaw+p.steer*.12
     if(err>.02)use('KeyA')
     else if(err<-.02)use('KeyD')
     if(stage)brake(p.x+310,14)
     else brake(p.z-360,Math.min(30,Math.sqrt(196+30*Math.max(0,p.z-turnAt-3))))
     if(idx===2&&Math.abs(speed)<1&&Math.abs(p.x+310)<13){
      go('swap')
      check(g.p.kind==='air'&&g.run.clock>2,'relay lost progress')
      continue
     }
    }else{
     if(idx===3||p.x<273){
      if(p.y<73)use('Space')
      if(p.y>78)use('KeyX')
     }else if(p.y>6||p.vy>-3.8)use('KeyX')
     if(idx>=4&&310-p.x>p.speed*.39+p.vx*.16+1)use('KeyW')
    }
    const prev=p.hitDelay
    tick()
    if(p.hitDelay>prev){hits++;log.push(['impact',p.x|0,p.y|0,p.z|0])}
   }
   const r=g.run.result
   out.push({name:m.name,t:r?.v,reason:r?.reason??'DNF',earned:d.cash-cash,hits,log})
   if(r&&!r.reason){
    check(d.jobs[id]===1&&d.cash-cash===r.reward.total,'incorrect reward')
    const after=d.cash
    for(let j=0;j<100;j++)g.updateRun(1/90)
    check(d.cash===after,'duplicate settlement')
   }
   go('free')
   check(d.car==='model3'&&!d.owned.includes('ferrari'),'loan changed ownership')
   check(g.p.kind==='air'||g.p.car.id==='model3','loan was not returned')
  }
  const cash=d.cash
  go('job5')
  g.keys.add('KeyS')
  for(let j=0;j<90*40&&!g.run.result;j++)tick()
  check(g.run.result?.reason&&d.cash===cash,'lost duel paid out')
  go('retry')
  check(!g.run.result&&g.run.m.job===5&&g.run.clock===0,'retry')
  go('free','garage','pick5','useCar','buy')
  check(g.p.car.id==='modely'&&d.cash===cash-18000,'sale failed')
  go('garage','workshop','color6','applyMods','useCar')
  check(g.p.car.mods.color==='#386dff'&&d.cash===cash-18350,'workshop accounting')
  go('toggleCareer','changeMode','close')
  check(!d.active&&g.p.car.id==='gt','free car lost')
  key('Digit6')
  check(!g.p.car.mods.color,'career mods overwrote free mods')
  go('toggleCareer','changeMode','close')
  check(g.p.car.mods.color==='#386dff','career mods not restored')
  return out
 })
 for(const result of results){
  console.log(result.name,result.t?.toFixed(1),result.earned,'hits',result.hits)
  if(result.reason||result.hits){console.error(result);process.exitCode=1}
 }
}finally{await finish()}
