import assert from 'node:assert/strict'
import path from 'node:path'
import {pathToFileURL} from 'node:url'
import {chromium} from 'playwright-core'
import fs from 'node:fs'

const url=pathToFileURL(path.resolve('outputs/车型对比.html')).href
for(const channel of process.env.BROWSER?[process.env.BROWSER]:['chrome','msedge']){
 const b=await chromium.launch({channel,headless:true,args:['--enable-unsafe-swiftshader','--mute-audio']})
 try{
  const p=await b.newPage({viewport:{width:1280,height:748},offline:true,hasTouch:true})
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,260))})
  p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push('Network request '+r.url())})
  p.setDefaultTimeout(12000)
  await p.goto(url)
  const button=k=>p.locator('[data-k="'+k+'"]')
  const select=k=>button(k).click()
  const active=k=>button(k).getAttribute('aria-pressed').then(s=>s==='true')
  const key=k=>p.keyboard.press(k)
  await p.waitForFunction(()=>[...document.querySelectorAll('#cars canvas')].every(c=>c.getContext('2d').getImageData(0,0,c.width,c.height).data.some(n=>n>15)))
  const settle=()=>p.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done()))))
  const digest=(check='')=>p.evaluate(check=>['left','right'].map(id=>{
   const source=document.getElementById(id),c=document.createElement('canvas')
   c.width=96;c.height=54
   // Read back with a consistent canvas backend even when the GPU is busy.
   const ctx=c.getContext('2d',{willReadFrequently:true})
   ctx.drawImage(source,0,0,96,54)
   const data=ctx.getImageData(0,0,96,54).data
   if(check==='store')source.initial=data
   if(check==='reset'){
    const limit=4
    let changed=0
    for(let i=0;i<data.length;i++)if(data[i]!==source.initial[i]){
     if(Math.abs(data[i]-source.initial[i])>1||++changed>limit)return false
    }
    return true
   }
   return data.reduce((n,v)=>Math.imul(n^v,16777619)>>>0,0)
  }),check)
  const initial=await digest('store')
  assert.notEqual(initial[0],initial[1])
  const handle=p.locator('#handle'),rect=await handle.boundingBox()
  const x=rect.x+rect.width/2,y=rect.y+rect.height/2
  await p.mouse.move(x,y);await p.mouse.down();await p.mouse.move(x-202,y,{steps:4});await p.mouse.up()
  assert(Number(await handle.getAttribute('aria-valuenow'))<40)
  assert.deepEqual(await digest(),initial)
  await p.mouse.move(x+125,y);await p.mouse.down();await p.mouse.move(x+246,y-41,{steps:5});await p.mouse.up()
  await settle()
  const rotated=await digest()
  assert(rotated.every((n,i)=>n!==initial[i]),'both models rotate')
  await key('0')
  await settle()
  assert.deepEqual(await digest('reset'),[true,true],'camera reset restores both models')
  await select('after');assert(await handle.isHidden());assert(await active('after'))
  await select('before');assert(await active('before'))
  await select('compare');assert.equal(await handle.getAttribute('aria-valuenow'),'50')
  for(const [i,car] of ['gt','drift','trail','electric','model3','modely','porsche','ferrari'].entries()){
   await key(String(i+1));await settle()
   assert(await active(car),car)
   const pixels=await digest();assert.notEqual(pixels[0],pixels[1],car)
  }
  const finishMotion=()=>p.waitForSelector('#stage[aria-busy="false"]',{timeout:24000})
  // Inspect both lamp buckets at the native resolution. Sparse differences
  // at the subpixel edges of a lens rib can be amplified by downsampling.
  const lamps=store=>p.evaluate(store=>{
   const canvas=document.getElementById('right'),{width:w,height:h}=canvas
   const ctx=canvas.getContext('2d')
   if(store)canvas.lamps=[]
   return [.29,.71].map((x,j)=>{
    const data=ctx.getImageData((x-.124)*w,.387*h,.248*w,.242*h).data
    if(store){canvas.lamps.push(data);return}
    const ref=canvas.lamps[j]
    let sum=0,peak=0,lit=0
    for(let i=0;i<ref.length;i++){
     const delta=Math.abs(ref[i]-data[i])
     sum+=delta;peak=Math.max(peak,delta)
     if(delta>48)lit++
    }
    return {peak,error:sum/data.length,contrast:lit/data.length}
   })
  },store)
  await key('2');await select('front');await finishMotion()
  await lamps(true)
  await key('L');await finishMotion()
  const shut=await lamps(false)
  assert(!await active('light')&&shut.every(v=>v.contrast>.01),'both lamps close '+JSON.stringify(shut))
  await key('L');await finishMotion()
  const reopened=await lamps(false)
  assert(await active('light')&&reopened.every(v=>v.peak<=12&&v.error<.005),'both lamps reopen '+JSON.stringify(reopened))
  await key('8')
  await key('H');assert(await active('bay'))
  assert.equal(await button('bay').getAttribute('aria-label'),'机舱')
  await finishMotion()
  const openBay=await digest()
  await key('H');await finishMotion()
  const closedBay=await digest()
  assert.equal(openBay[0],closedBay[0])
  assert.notEqual(openBay[1],closedBay[1])
  assert(await button('trunk').isHidden())
  await key('6')
  assert.equal(await button('bay').getAttribute('aria-label'),'前备箱')
  await key('U');await finishMotion()
  assert(await active('trunk'))
  // A second identical WebGL draw can vary by one channel level along
  // antialiased edges. Use the same bounded comparison as the camera reset.
  const tail=await digest('store')
  await key('F');await finishMotion()
  assert(await active('board'))
  const board=await digest()
  assert.notEqual(board[1],tail[1],'lower bin should be visible')
  await select('trunk');await finishMotion()
  assert(!await active('board'))
  assert.equal(await button('trunk').getAttribute('aria-expanded'),'false')
  await select('trunk');await finishMotion()
  assert.deepEqual(await digest('reset'),[true,true],'return to raised hatch')
  await key('5');await finishMotion()
  assert(await active('trunk'))
  assert.equal(await button('trunk').getAttribute('aria-expanded'),'true')
  await key('6')
  await select('wheel');assert(await active('wheel'))
  await select('seats');assert(await active('door'))
  await p.waitForTimeout(700)
  await key('N');await key('L')
  assert(await active('night'));assert(!await active('light'))
  await key('O');await select('whole')
  await p.waitForTimeout(650)
  for(const [width,height] of [[393,844],[320,568],[752,363],[934,620]]){
   await p.setViewportSize({width,height});await settle()
   await select('trunk')
   const result=await p.evaluate(()=>{
    const current=document.querySelector('#cars [aria-pressed=true]').getBoundingClientRect()
    return [document.documentElement.scrollWidth,document.getElementById('stage').clientWidth,
     current.left>=-1&&current.right<=innerWidth+1&&current.bottom<=innerHeight+1,
     [...document.querySelectorAll('#views button,#tools button')].every(o=>{
      const r=o.getBoundingClientRect()
      return r.x>=0&&r.right<=innerWidth&&r.bottom<=innerHeight
     })]
   })
   assert(result[0]<=width&&result[1]<=width&&result[2]&&result[3],width+'px '+result)
   await select('whole');await finishMotion()
   if(width===393){
    const h=await handle.boundingBox(),cdp=await p.context().newCDPSession(p)
    const touch=(type,points)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:points.map(([x,y],id)=>({x,y,id}))})
    await touch('touchStart',[[h.x+h.width/2,353]])
    await touch('touchMove',[[101,354]]);await touch('touchEnd',[])
    assert(Number(await handle.getAttribute('aria-valuenow'))<33)
    await touch('touchStart',[[190,361],[267,361]])
    await touch('touchMove',[[165,359],[301,363]]);await touch('touchEnd',[])
    await settle()
    assert(parseInt(await p.locator('#scale output').textContent())>130,'pinch')
    await cdp.detach()
    await select('compare');await select('reset')
    await settle()
    const pending=p.waitForEvent('download')
    await key('F2')
    const file=await pending
    assert(file.suggestedFilename().endsWith('.png'))
    const bytes=fs.readFileSync(await file.path())
    assert(bytes.length>25000&&bytes.readUInt32BE(16)>=750&&bytes.readUInt32BE(20)>1000,'portrait PNG')
   }
  }
  assert.deepEqual(errors,[])
  console.log(channel,'matched V1.3 / V2.0 render, 8 pairs, camera, compartments, touch divider, zoom, 4 sizes and PNG verified')
 }finally{await b.close()}
}
