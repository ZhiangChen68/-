const assert=require('node:assert/strict')

// Exercise the shipped canvas. The standard side camera puts the driver's
// grip slightly to the right of centre. A half turn reveals the passenger.
module.exports=async function checkInput(page){
 const before=page.viewportSize()
 const side=page.locator('[data-studio="side"]')
 const door=page.locator('[data-studio="door"]')
 const press=k=>page.keyboard.press(k)
 const pose=()=>page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve(true)))))
 const state=v=>page.waitForSelector('[data-studio="door"][aria-pressed="'+v+'"]')
 const tip=async(x,y,text)=>{
  await page.mouse.move(x,y)
  assert.equal(await page.locator('.studio canvas').getAttribute('title'),text)
 }
 try{
  await page.setViewportSize({width:1440,height:810})
  await press('6');await side.click();await pose()
  await tip(740,367,'打开左前门')
  await page.mouse.down()
  await page.mouse.move(784,357,{steps:3})
  await page.mouse.up()
  assert.equal(await door.getAttribute('aria-pressed'),'false','orbiting over a handle opened a door')
  await side.click();await pose()
  await tip(945,360,'打开左后门')
  await page.mouse.click(945,360)
  await state(true)
  await press('o');await state(false)
  await press('5');await press('6');await side.click();await pose()
  await page.mouse.move(360,320);await page.mouse.down()
  await page.mouse.move(1080,320,{steps:4});await page.mouse.up();await pose()
  await tip(700,367,'打开右前门')
  await page.mouse.click(700,367);await state(true)
  await press('5');await press('6');await state(false)
  await page.setViewportSize({width:393,height:852})
  await side.click();await pose()
  const input=await page.context().newCDPSession(page)
  try{
   await input.send('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:2})
   await input.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:283,y:409}]})
   await input.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
   await state(true)
  }finally{
   await input.send('Emulation.setTouchEmulationEnabled',{enabled:false})
   await input.detach()
  }
  await press('8')
  await page.locator('[data-studio="whole"]').click();await state(false)
 }finally{await page.setViewportSize(before)}
}
