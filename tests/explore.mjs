import {launch} from './harness.mjs'

const {page,finish}=await launch()
try{
 console.log(await page.evaluate(()=>{
  const g=window.testGame,dt=1/90
  const assert=(v,msg)=>{if(!v)throw Error(msg)}
  const step=(n,...keys)=>{
   g.keys.clear()
   keys.forEach(k=>g.keys.add(k))
   while(n--)g.simulate(dt)
   g.keys.clear()
  }
  const go=g.action
  const original=g.p
  const plate=g.vehicles.car.body.parent.getObjectByName('traffic registration')
  const ids=plate.geometry.attributes.plateCell
  const center={x:0,z:0,y:0},fleet=g.traffic.cars
  const savedCars=fleet.slice()
  try{
   const actors=[0,1,2].map((model,k)=>({...savedCars.find(c=>c.model===model),x:k*4,y:.05,z:-10}))
   fleet.splice(0,fleet.length,...actors)
   g.traffic.update(0,1,center)
   const id=i=>ids.getX(i)+8*ids.getY(i)
   const first=id(0)
   assert(plate.count===6&&id(0)===id(1)&&id(2)===id(3)&&id(4)===id(5),'front and rear tags match')
   assert(new Set([first,id(2),id(4)]).size===3,'distinct traffic plates')
   g.traffic.update(0,1,{x:160,y:0,z:0})
   assert(!plate.visible,'skip small distant plates')
   fleet.reverse()
   g.traffic.update(0,1,center)
   assert(plate.visible&&id(4)===first,'same plate after changing distance and draw order')
   const panel=g.vehicles.car.body.parent.getObjectByName('traffic destination')
   const services=[3,4,5].map((model,k)=>({...savedCars.find(c=>c.model===model),
    x:k*4-4,y:.05,z:-14,signal:-1,brake:true}))
   fleet.splice(0,fleet.length,...services)
   g.traffic.update(0,0,center)
   assert(plate.count===5&&id(0)===id(1)&&id(2)===id(3)&&id(4)!==id(2),'five commercial plates')
   assert(panel.count===1&&panel.visible&&panel.material.map.image.width===768,'bus route board')
   g.traffic.update(0,0,{x:128,y:0,z:0})
   assert(!plate.visible&&panel.visible,'destination remains lit on a distant bus')
  }finally{
   fleet.splice(0,fleet.length,...savedCars)
   g.traffic.update(0,1,original)
  }
  go('density0')
  const tap=code=>document.body.dispatchEvent(new KeyboardEvent('keydown',{code,bubbles:true}))
  original.speed=.8;tap('BracketLeft')
  assert(original.stops.join()==='0.5,0,0','driver glass control at speed')
  go('walk')
  assert(g.p===original,'exit while moving')
  original.speed=0;original.damage=.17;original.dents={rear:.05,frontX:-.39,rearX:.242}
  go('park');go('walk')
  const foot=g.p
  assert(foot.kind==='foot'&&g.walk.car===original&&original.doorSide===-1&&original.door,'driver exit')
  step(162)
  assert(!original.door&&!original.opening,'auto close')
  assert(original.panes.join()==='0.5,0,0','unfinished window motor on foot')
  go('door');step(45)
  assert(original.doorSide===0&&original.opening===1,'dual doors')
  const face=foot.yaw
  step(23,'Space','KeyW')
  assert(!foot.landed&&foot.y>.6&&Math.abs(foot.bearing-face)<.03,'jump')
  step(110,'KeyW','ShiftLeft')
  assert(foot.landed&&foot.speed>6&&!g.walk.near(foot),'run')
  go('walk');assert(g.p===foot,'re-entry from far away')
  go('retry');go('walk')
  assert(g.p===original&&!original.door&&original.park&&original.engine&&original.damage===.17&&original.dents.rear===.05,'recover engine, damage and brake')
  assert(g.p.panes.join()==='0.5,0,0','window lost on reentry')
  tap('Slash')
  go('park');step(80,'KeyW')
  assert(g.p.panes.every(k=>!k),'mixed windows must close first')
  tap('BracketRight');step(10,'KeyW')
  assert(g.p.panes[1]>0&&g.p.panes[1]<.5&&!g.p.panes[0],'moving passenger glass')
  assert(g.p.speed>1,'driving after door closure')
  go('home')
  const {x,z}=g.p
  g.world.addBox(x-2.34,z,1,4,3)
  go('walk')
  assert(g.p.kind==='foot'&&g.p.x>x&&g.walk.car.doorSide===1,'wall blocks left door')
  go('walk');go('enter0')
  go('walk')
  assert(g.p.kind==='car'&&g.run.m!==null,'exit during challenge')
  go('home')
  go('residences');go('reside2');go('collection0')
  assert(g.p.indoor&&g.collection.entries.length===8&&g.property.primary()===2,'free collection')
  const gt=g.collection.entries[1]
  Object.assign(g.p,{x:gt.x-3.44,z:gt.z})
  assert(g.collection.nearest(g.p)===gt,'approach car')
  go('door');step(48)
  assert(gt.door&&gt.opening===1,'operate showroom doors')
  go('walk')
  assert(g.p.kind==='car'&&g.p.car.id==='porsche'&&!g.p.indoor,'selected near car')
  go('atHome');go('retry');go('swap')
  assert(g.p.car.id==='porsche'&&!g.p.indoor,'drive back out')
  go('toggleCareer');go('changeMode')
  const d=g.life.data
  assert(d.active&&d.home===null&&g.property.primary()===null,'free address leaked')
  go('collection1');assert(g.run.mode==='bid'&&!g.p.indoor,'enter locked garage')
  go('payHome1');assert(d.cash===8000&&d.homes.length===0,'insufficient funds')
  go('residences');go('bid0');go('payHome0');go('payHome0')
  assert(d.cash===1500&&d.homes.length===1&&d.home===0&&d.log.length===1,'property ledger')
  go('collection0')
  assert(g.collection.entries.length===1&&g.collection.entries[0].spec.id==='model3','unowned cars in collection')
  const {x:before,z:old}=g.p
  step(260,'KeyW','ShiftLeft')
  assert(g.p.z<old-10,'walk inside garage')
  step(300,'KeyW','ShiftLeft')
  assert(g.p.z>old-20&&Math.abs(g.p.x-before)<1,'garage wall')
  go('depart');go('toggleCareer');go('changeMode')
  assert(!d.active&&g.p.z<-2800&&g.p.car.id==='porsche','return to free driveway')
  go('collection2');go('enter1');assert(!g.p.indoor&&g.run.m.id===1,'launch outside from garage')
  go('free');go('toggleCareer');go('changeMode');go('close')
  assert(g.p.x===-1344&&g.p.z===2135&&g.p.car.id==='model3','career residence persistence')
  const crash=g.p,profile=g.life.data
  crash.yaw=Math.PI/4;crash.speed=21
  g.world.addBox(crash.x-1.96,crash.z,1,5,3)
  step(2)
  assert(crash.damage>.14&&crash.dents.frontX<-.65&&!crash.dents.rear,'front contact centre')
  const first=crash.damage
  crash.hitDelay=0;crash.speed=-12
  g.world.addBox(crash.x+1.96,crash.z,1,5,3)
  step(2)
  assert(crash.damage>first&&crash.dents.rearX>.65&&crash.dents.rear>0,'rear contact')
  assert(profile.dents.model3===crash.dents&&profile.damage.model3===crash.damage,'forgot impact')
  const cash=profile.cash,price=g.life.serviceCost(crash)
  go('collection0');g.draw()
  go('depart');go('toggleCareer');go('changeMode');go('close')
  assert(g.p.damage===0&&!g.p.dents,'deformation leaked into free drive')
  go('toggleCareer');go('changeMode');go('close')
  assert(g.p.damage===crash.damage&&g.p.dents.rear===crash.dents.rear,'lost damage when changing cars')
  g.draw()
  go('driving');go('repair');g.draw()
  assert(!g.p.dents&&g.p.damage===0&&profile.cash===cash-price&&!profile.dents.model3,'repair')
  return 'Walking, recovery, doors, home ownership, garage, two impacts, mode isolation, repair and departure verified'
 }))
}finally{await finish()}
