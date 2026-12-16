const {chromium}=require('playwright-core'),{pathToFileURL}=require('url'),path=require('path'),assert=require('node:assert/strict'),fs=require('fs')
const url=pathToFileURL(path.resolve('outputs/浦江飞驰.html')).href
const channels=process.env.BROWSER?[process.env.BROWSER]:['chrome','msedge']
const shortcuts=['gt','drift','trail','electric','model3','modely','porsche','ferrari']
// Sample the game's final Web Audio mix before Playwright mutes the browser.
function listenToMix(){
 const connect=AudioNode.prototype.connect
 AudioNode.prototype.connect=function(node,...args){
  if(node===this.context.destination){
   AudioNode.prototype.connect=connect
   const meter=this.context.createAnalyser()
   meter.fftSize=4096;meter.smoothingTimeConstant=0
   connect.call(this,meter)
   const fft=new Float32Array(meter.frequencyBinCount)
   window.levels=hz=>{
    meter.getFloatFrequencyData(fft)
    return hz.map(f=>fft[Math.round(f*meter.fftSize/meter.context.sampleRate)])
   }
  }
  return connect.call(this,node,...args)
 }
}
async function checkHorn(p,cars){
 const key=p.keyboard,button=p.locator('#horn')
 const pressed=async on=>assert.equal(await button.getAttribute('aria-pressed'),String(on))
 const audible=car=>p.waitForFunction(hz=>window.levels(hz).every(db=>db>-54),car.horn)
 const quiet=()=>p.waitForFunction(hz=>window.levels(hz).every(db=>db< -60),cars[0].horn)
 await key.press('j')
 await pressed(false)
 assert.match(await p.locator('#notice').textContent(),/静音.*V/)
 await key.press('v')
 for(const [i,car] of cars.entries()){
  await key.press(String(i+1))
  await key.down('j')
  await pressed(true)
  await audible(car)
  if(i===0){
   await key.press('2')
   await pressed(false)
  }
  await key.up('j')
  await pressed(false)
 }
 await key.press('1')
 await key.press('c')
 await button.hover();await p.mouse.down()
 await audible(cars[0])
 await key.down('j')
 await p.mouse.move(25,160);await p.mouse.up()
 await pressed(true)
 await key.up('j')
 await pressed(false);await quiet()
 await key.down('j');await key.press('Escape')
 await pressed(false);await key.press('Escape');await key.up('j')
 await quiet()
 await key.down('j');await key.press('v')
 await pressed(false);await key.up('j')
 await key.press('c')
}
async function smoke(channel){
 const {cars,sprint}=await import('../src/cars.js')
 const b=await chromium.launch({channel,headless:true,args:['--enable-unsafe-swiftshader','--mute-audio']})
 try{
  const problems=[]
  const p=await b.newPage({viewport:{width:1120,height:710},offline:true})
  p.setDefaultTimeout(12000)
  p.on('pageerror',e=>problems.push(e.message))
  p.on('console',m=>{if(m.type()==='error')problems.push(m.text())})
  p.on('request',r=>{if(/^https?:/.test(r.url()))problems.push(r.url())})
  await p.addInitScript(listenToMix)
  await p.goto(url)
  await p.waitForSelector('#boot',{state:'hidden'})
  const press=k=>p.keyboard.press(k)
  const hit=a=>p.locator('[data-action="'+a+'"]').first().click()
  const wait=async fn=>p.waitForFunction(fn)
  await wait(()=>document.querySelector('#keys').innerText.includes('手刹'))
  const stored=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('pujiang.drive.v1')||'{}'))
  const title=()=>p.locator('.spec h2').innerText()
  const switchCar=async n=>{
   await press(String(n))
   assert.equal((await stored()).car,shortcuts[n-1],'Driving shortcut '+n)
  }
  const cockpit=async tesla=>{
   await p.waitForSelector(tesla?'#hud.tesla':'#hud.gt:not(.tesla)',{state:'attached'})
   assert.equal(await p.locator('#dial').isVisible(),false)
   assert.equal(await p.locator('.backView').isVisible(),true)
  }
  await hit('garage')
  assert.equal(await title(),'GT-07')
  const thumbs=p.locator('.carOption canvas')
  assert.equal(await thumbs.count(),shortcuts.length)
  assert.equal(await thumbs.evaluateAll(nodes=>new Set(nodes.map(c=>c.toDataURL())).size),shortcuts.length,'Each car has a distinct preview')
  const surface=p.locator('.studio canvas')
  const box=await surface.boundingBox()
  const before=await surface.screenshot()
  await p.mouse.move(box.x+box.width*.25,box.y+box.height/2);await p.mouse.down()
  await p.mouse.move(box.x+box.width*.63,box.y+box.height/2,{steps:4});await p.mouse.up()
  assert(!before.equals(await surface.screenshot()),'Drag should rotate preview')
  await press('ArrowLeft');assert.equal(await title(),'F8 Tributo')
  await press('ArrowRight');assert.equal(await title(),'GT-07')
  for(const [i,car] of cars.entries()){
   await hit('pick'+i)
   assert.equal(await title(),car.code)
   assert.equal(await p.locator('.carOption[aria-pressed=true]').getAttribute('aria-label'),car.name)
   assert.deepEqual(await p.locator('.metrics strong').allTextContents(),[String(Math.round(car.max*3.6)),sprint(car)])
  }
  await press('Escape')
  await press('b');assert.equal(await title(),'GT-07')
  await hit('pick2');assert.equal(await title(),'RX-4')
  await hit('useCar');assert.equal((await stored()).car,'trail')
  await p.reload()
  await press('b');assert.equal(await title(),'RX-4')
  await press('a');assert.equal(await title(),'DR-86')
  await press('Enter');assert.equal((await stored()).car,'drift')
  await switchCar(4)
  await p.keyboard.down('w');await p.waitForTimeout(510);await p.keyboard.up('w')
  await press('c')
  await cockpit(false)
  await p.keyboard.down('a');await p.waitForTimeout(370);await p.keyboard.up('a')
  // Cross between the two cockpit styles without changing the camera.
  for(const n of [5,7,6,8,3,2,1]){
   await switchCar(n)
   await cockpit(n===5||n===6)
  }
  await p.locator('.backView').click()
  await wait(()=>!document.getElementById('hud').classList.contains('gt'))
  assert.equal(await p.locator('#dial').isVisible(),true)
  await press('r')
  await checkHorn(p,cars)
  console.log(channel,'passed eight dual-tone horns, mute, release, camera, pause and swap')
  for(let i=0;i<4;i++){
    await press('m');await hit('pad'+i);await press('e')
    await wait(()=>document.querySelector('#keys').innerText.includes('飞行'))
    assert.equal(await p.locator('#horn').isVisible(),false)
    await press('e');await wait(()=>document.querySelector('#keys').innerText.includes('手刹'))
  }
  await press('c')
  await cockpit(false)
  await press('e');await wait(()=>document.querySelector('#keys').innerText.includes('飞行'))
  assert.equal(await p.locator('#hud.gt, #hud.tesla').count(),0)
  assert.equal(await p.locator('#dial').isVisible(),true)
  await switchCar(5)
  await press('e');await cockpit(true)
  await press('e');await wait(()=>document.querySelector('#keys').innerText.includes('飞行'))
  assert.equal(await p.locator('#hud.gt, #hud.tesla').count(),0)
  await press('c')
  await p.keyboard.down('Space');await p.waitForTimeout(720);await p.keyboard.up('Space')
  await wait(()=>document.querySelector('#call').innerText.length===0)
  await press('b');await press('3')
  assert((await p.locator('.driveBtn').innerText()).includes('预选'))
  await press('Enter');assert.equal((await stored()).car,'trail')
  assert((await p.locator('#keys').innerText()).includes('飞行'))
  await p.keyboard.down('x');await wait(()=>document.querySelector('#call').innerText.includes('RX-4'));await p.keyboard.up('x')
  assert((await p.locator('#call').innerText()).includes('越野 SUV'))
  await press('e');await wait(()=>document.querySelector('#keys').innerText.includes('手刹'))
  await press('b');assert.equal(await title(),'RX-4');await press('Escape')
  await press('1')
  console.log(channel,'passed eight-car garage, rotation, shortcuts, cockpit switching and aircraft selection')
  await press('Escape');await hit('quality0');await hit('quality2');await hit('help')
  await wait(()=>document.querySelector('#content').innerText.includes('平移'))
  await press('Escape');await press('g');await hit('enter1')
  await wait(()=>document.querySelector('#racebox').innerText.includes('高架极速'))
  await p.keyboard.down('w');await wait(()=>!document.querySelector('#racebox').innerText.includes('按 W'))
  await p.keyboard.up('w');await press('r')
  await wait(()=>document.querySelector('#racebox').innerText.includes('按 W'))
  await press('Escape');await hit('free');await press('Escape');await hit('home')
  await press('b');await press('6');assert.equal(await title(),'Model Y')
  assert.equal((await stored()).car,'gt','Preview must not overwrite the saved car')
  await hit('useCar');assert.equal((await stored()).car,'modely')
  await p.reload();await p.waitForSelector('#boot',{state:'hidden'})
  assert.equal((await stored()).quality,2)
  await press('b');assert.equal(await title(),'Model Y');await press('Escape')
  assert.equal(await p.locator('#hud.tesla').count(),0)
  await press('c');await cockpit(true)
  await p.locator('.backView').click()
  await wait(()=>!document.querySelector('#hud.gt, #hud.tesla'))
  assert.equal(await p.locator('#dial').isVisible(),true)
  await switchCar(1)
  await press('Escape');await wait(()=>document.querySelector('#menu').innerText.includes('已暂停'))
  await hit('close');await press('g');await hit('enter4')
  await press('c');await p.waitForTimeout(320)
  assert.equal(await p.locator('#racebox').isVisible(),true)
  if(channel==='chrome'){
   // Keep simulation identical, drive one actual packaged event with keyboard controls.
   await p.setViewportSize({width:600,height:368})
   await p.addInitScript(()=>{
    const raf=window.requestAnimationFrame.bind(window)
    let now=0
    window.requestAnimationFrame=fn=>raf(t=>{
     if(fn.name!=='bound'&&window.fast){now=Math.max(now,t)+118;fn(now)}
     else fn(t)
    })
   })
   await p.reload()
   await press('g');await hit('enter1')
   await p.keyboard.down('w');await p.keyboard.down('Shift')
   await p.evaluate(()=>{window.fast=true})
   await p.waitForFunction(()=>document.getElementById('content').innerText.includes('个人纪录')||document.getElementById('content').innerText.includes('个人最佳'),{},{timeout:62000,polling:300})
   await p.keyboard.up('w');await p.keyboard.up('Shift')
   await p.reload()
   await press('g')
   const score=await p.locator('[data-action=enter1]').innerText()
   assert(score.includes('金牌 260 km/h'),score)
   const records=(await stored()).best
   await press('Escape');await press('2')
   assert.deepEqual((await stored()).best,records)
   console.log('Record saved and reloaded on file URL')
  }
  assert.deepEqual(problems,[])
  console.log(channel,'passed offline cold start, swap x4, takeoff/landing, controls, pause, settings, reload, retry, exit, cameras')
 }finally{await b.close()}
}
async function core(){
 const {solids,move,spawn,swapStation,fitCar}=await import('../src/physics.js')
 const {cars,sprint}=await import('../src/cars.js')
 const {H}=await import('../src/roads.js')
 assert.deepEqual(cars.map(car=>car.id),shortcuts)
 assert.deepEqual(cars.filter(car=>car.ev).map(car=>car.id),['electric','model3','modely'])
 const world=solids();world.addBox(1000,260,50,20,50)
 let crash=0
 const step=(p,n,...keys)=>{for(let j=0;j<n;j++)move(p,k=>keys.includes(k),1/90,world,[],()=>{crash++})}
 for(const car of cars){
  const vehicle=spawn('car',-264,650)
  fitCar(vehicle,car)
  let ticks=0
  do{step(vehicle,1,'KeyW');ticks++}while(vehicle.speed<100/3.6&&ticks<600)
  assert.equal((ticks/90).toFixed(2),sprint(car))
  if(car.ev)assert.equal(vehicle.gear,'D')
  else assert.match(vehicle.gear,/^[1-6]$/)
  step(vehicle,240,'KeyW','ShiftLeft')
  assert.equal(vehicle.speed,car.max)
  const {x,z,yaw,charge,speed}=vehicle
  fitCar(vehicle,cars[2])
  assert.deepEqual([vehicle.x,vehicle.z,vehicle.yaw,vehicle.charge,vehicle.speed],[x,z,yaw,charge,Math.min(speed,cars[2].max)])
 }
 console.log('Eight garage speed ratings and driving-state continuity passed')
 let p=spawn('car',-264,650)
 assert.equal(p.gear,'N')
 assert.equal(p.rpm,900)
 step(p,30,'KeyS');assert.equal(p.gear,'R')
 step(p,25,'KeyW');assert.equal(p.gear,'1')
 const gears=new Set(),peak=[]
 for(let i=0;i<360;i++){
  step(p,1,'KeyW','ShiftLeft')
  gears.add(p.gear)
  assert(p.rpm>=900&&p.rpm<=9600)
  peak.push(p.rpm)
 }
 assert.deepEqual([...gears],['1','2','3','4','5','6'])
 assert(Math.max(...peak)>8500)
 step(p,215,'KeyS');assert(['1','2'].includes(p.gear),p.gear)
 step(p,60,'KeyS');assert.equal(p.gear,'R')
 console.log('GT transmission, reversals, upshifts, redline and downshifts passed')
 p=spawn('car',1000,345)
 step(p,420,'KeyW')
 assert(crash>0&&p.z>270)
 p=spawn('car',744,700)
 step(p,65,'KeyW');step(p,20,'KeyW','KeyD');assert(p.vx>1&&p.yaw<0)
 step(p,24,'Space','KeyD');assert(Math.abs(p.strafe)>0)
 p=spawn('air',1000,260,0,75);step(p,200,'ControlLeft')
 assert(p.landed&&Math.abs(p.y-50)<.2)
 step(p,110,'Space');assert(p.y>63&&!p.landed)
 step(p,100);assert(Math.abs(p.vy)<.06)
 p=spawn('car',-772,8,-Math.PI/2);step(p,1110,'KeyW','ShiftLeft')
 assert(p.deck&&Math.abs(p.y-H(p.x))<.25&&p.y>25)
 assert.equal(swapStation(spawn('car',-310,360)),0)
 assert(!fs.readFileSync('outputs/浦江飞驰.html','utf8').includes('window.testGame='))
 console.log('Kinematics, solid contacts, bridge height and hover passed')
}
;(async()=>{await core();for(const channel of channels)await smoke(channel)})().catch(e=>{console.error(e);process.exitCode=1})
