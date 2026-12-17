import {chromium} from 'playwright-core'
import {build} from 'esbuild'
import {styles} from '../styles.mjs'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import fs from 'node:fs'
import assert from 'node:assert/strict'

const inspect=process.argv.includes('--inspect')
const browser=await chromium.launch({channel:process.env.BROWSER||'chrome',headless:true,args:['--mute-audio','--enable-unsafe-swiftshader']})
const errors=[]
try{
 let html
 if(inspect){
  const game=await build({entryPoints:['src/game.js'],bundle:true,format:'iife',write:false,loader:{'.png':'dataurl','.webp':'dataurl'},define:{__TESTS__:'true'}})
  html=fs.readFileSync('src/screen.html','utf8').replace('/*STYLE*/',styles).replace('/*GAME*/',()=>game.outputFiles[0].text.replace(/<\/script/gi,'<\\/script'))
 }
 async function player(n){
  const p=await browser.newPage({viewport:{width:1024,height:619}})
  p.setDefaultTimeout(22000)
  p.on('pageerror',e=>errors.push(String(e)))
  p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(-630))})
  p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())})
  if(inspect)await p.setContent(html)
  else await p.goto(pathToFileURL(resolve('outputs/浦江飞驰.html')).href)
  await p.waitForSelector('#boot',{state:'hidden'})
  const hit=k=>p.locator('[data-action="'+k+'"]:visible').first().click()
  const press=k=>p.keyboard.press(k)
  const read=async()=>{
   await p.waitForSelector('#peerOutput')
   return p.locator('#peerOutput').inputValue()
  }
  const input=text=>p.locator('#peerInput').fill(text)
  const wait=fn=>p.waitForFunction(fn)
  const status=()=>p.locator('#crewStatus').textContent()
  await press(n===1?'6':'7')
  await press('Tab');await hit('party')
  return {p,hit,press,read,input,status,wait}
 }
 const a=await player(1),b=await player(2)
 await a.hit('hostPeer');await b.hit('joinPeer')
 await b.input('bad invitation');await b.hit('replyPeer')
 await b.p.waitForSelector('.peerError')
 const invitation=await a.read()
 assert(invitation.startsWith('PJ2-I.'))
 await b.input(invitation);await b.hit('replyPeer')
 const answer=await b.read()
 assert(answer.startsWith('PJ2-R.'))
 await a.input(answer);await a.hit('acceptPeer')
 for(const u of [a,b]){
  try{await u.p.waitForSelector('.partyReady')}catch(e){
   console.error(await u.p.locator('#content').innerText());throw e
  }
  await u.press('Escape')
 }
 await a.wait(()=>document.querySelector('#crewStatus').innerText.includes('911 GT3'))
 await b.wait(()=>document.querySelector('#crewStatus').innerText.includes('Model Y'))
 console.log('Two-page manual pairing and model exchange passed')
 await a.press('8')
 await b.wait(()=>document.querySelector('#crewStatus').innerText.includes('F8 Tributo'))
 if(inspect){
  await a.p.evaluate(()=>{testGame.p.x=-260;testGame.p.z=402;testGame.p.yaw=.31})
  await b.wait(()=>!!testGame.p.partner&&Math.abs(testGame.p.partner.z-402)<.5)
  await a.press('v')
  await a.p.keyboard.down('j')
  await b.wait(()=>testGame.party.remote?.horn===true)
  await a.p.keyboard.up('j')
  await b.wait(()=>testGame.party.remote?.horn===false)
  await a.press('[');await b.wait(()=>testGame.party.remote?.panes[0]===.5)
  await a.press('[');await b.wait(()=>testGame.party.remote?.panes[0]===1)
  await a.press('o');await b.wait(()=>testGame.party.remote?.opening>.85)
  await a.press('o')
  await b.p.waitForSelector('#crewTag')
  if(process.env.CAPTURE)await b.p.screenshot({path:'work/v-peer.jpg',quality:95})
  console.log('Partner interpolation, horn, window, door and distance marker passed')
 }
 await a.press('q')
 await b.wait(()=>document.querySelector('#crewStatus').innerText.includes('步行'))
 if(inspect)await b.wait(()=>testGame.party.remote?.parked?.car.id==='ferrari'&&testGame.party.remote.parked.panes.join()==='1,0,0')
 await a.press('q');await a.press('m');await a.hit('pad0');await a.press('e')
 await b.wait(()=>document.querySelector('#crewStatus').innerText.includes('EV-X4'))
 await b.hit('party');await b.hit('followPeer')
 await b.wait(()=>document.querySelector('#navigationTip').innerText.includes('好友位置'))
 await a.press('Tab');await a.hit('party');await a.hit('endPeer')
 await b.wait(()=>document.querySelector('#crewStatus').hidden)
 assert.deepEqual(errors,[])
 console.log(inspect?'Harness':'Standalone HTML','walking, parked car, aircraft, rendezvous, disconnect and no HTTP requests passed')
}finally{await browser.close()}
