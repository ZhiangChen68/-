import {launch} from './harness.mjs'
import assert from 'node:assert/strict'
import {length,samples,entryX,targetSpeed,point,space,locate,grid} from '../src/circuit.js'
import {book,chrono} from '../src/motorsport.js'
import {move,solids,spawn} from '../src/physics.js'

for(let i=0;i<200;i++){
 const s=i/200*length,lane=i%2?10:-10,p=point(s,lane),k=locate(p.x,p.z)
 assert.ok(Math.abs(space(k.s,s))<.6&&Math.abs(k.lane-lane)<.026)
}
const world=solids(),pad=grid(0)
let hits=0
const go=p=>move(p,k=>k==='KeyW',1/90,world,[],()=>{hits++})
const entry=spawn('car',entryX,-1910,0)
while(entry.z>-2330&&hits===0)go(entry)
assert.equal(hits,0)
assert.equal(entry.road,'track')
const wall=spawn('car',pad.x,pad.z,0)
for(let j=0;j<450;j++)go(wall)
assert.ok(hits>=1&&locate(wall.x,wall.z).d<18)
assert.equal(book({list:[[{car:'<div>'}]]}).list[0].length,0)
const {page,finish}=await launch()
try{
 const results=await page.evaluate(({points,length,order})=>{
  const g=testGame,out=[]
  const at=s=>points[(Math.round((s+length*10)/length*points.length))%points.length]
  const wrap=n=>Math.atan2(Math.sin(n),Math.cos(n))
  const check=(v,msg)=>{if(!v)throw Error(msg)}
  const digit=k=>document.body.dispatchEvent(new KeyboardEvent('keydown',{code:'Digit'+k,bubbles:true}))
  const tick=()=>g.simulate(1/90)
  const go=(...args)=>args.forEach(g.action)
  go('practice');check(g.p.x<-2800,'practice did not start')
  for(const id of order){
   digit(id===2?2:7)
   go('heat'+id)
   const p=g.p,m=g.run.m
   let slideFrames=0,maxSlip=0,longest=0,holding=0,frames=0,max=0,hits=0,peak=0,lead=0,stuck=0,prev,log=[]
   digit(8);check(p.car.id===m.car,'car lock bypassed')
   for(let j=0;j<90*42;j++)tick()
   check(m.progress<0&&!g.run.clock&&!m.started,'premature start')
   for(let i=0;i<90*375&&!g.run.result;i++){
    g.keys.clear()
    const use=(...k)=>k.forEach(code=>g.keys.add(code))
    const speed=p.speed,dt=1/90
    const aim=m.progress+Math.max(17,speed*.57)
    const next=at(aim)
    const line=at(m.progress)
    const leadPoint=at(m.progress+Math.max(20,.8*speed))
    const lane=m.progress<120&&id===0?Math.max(0,2.5-(m.progress+28)*.047):0
    const target=Math.atan2(p.x-next.x+lane*next.dz,p.z-next.z-lane*next.dx)
    const sliding=id===2&&speed>19&&Math.abs(line.bend)>.0055&&p.hitDelay<=0
    const power=1.84*p.car.turn/(1+.034*Math.abs(speed))*(sliding?1.45:1)
    const err=wrap(target-p.yaw+p.steer*.093*power)
    if(err>.013)use('KeyA')
    if(err<-.013)use('KeyD')
    const advised=Math.min(id===2?34:63,line.v,leadPoint.v+12)
    if(speed<advised-.06)use('KeyW')
    if(speed>advised+.6)use('KeyS')
    if(sliding)use('Space')
    if(sliding){
     slideFrames++;holding++;longest=Math.max(longest,holding)
     maxSlip=Math.max(maxSlip,Math.atan2(Math.abs(p.strafe),Math.max(1,p.speed))*180/Math.PI)
    }else holding=0
    const was=p.hitDelay
    tick()
    if(p.hitDelay>was){hits++;if(log.length<12)log.push([m.progress|0,speed|0,m.position])}
    if(i%90===0){
     if(Math.abs(m.progress-(prev??m.progress))<1.1)stuck++;else stuck=0
     if(stuck>9)break
     prev=m.progress
    }
    peak=Math.max(peak,p.speed)
    if(m.position===1)lead++
    max=Math.max(max,Math.abs((p.z-line.z)*line.dx-(p.x-line.x)*line.dz))
    frames++
   }
   const r=g.run.result
   out.push({id,t:r?.entry?.time,lap:m.lap,position:m.position,drift:m.drift,top:peak*3.6|0,max,hits,progress:m.progress,log,stuck,lead,frames,slideFrames,maxSlip,longest})
   check(m.bots.every(bot=>Number.isFinite(bot.progress)&&Math.abs(bot.lane)<10.1),'bot route')
   if(r?.entry){
    check(g.racing.list[m.slot][0].value===r.entry.value,'record missing')
    go('retry');check(!g.run.clock&&!g.run.result&&g.run.m.discipline===id,'race retry')
   }
   go('free')
  }
  return out
 },{points:samples.map(a=>({...a,v:targetSpeed(a.s,14,17,73),bend:((point(a.s+20).dz-point(a.s-20).dz)*a.dx-(point(a.s+20).dx-point(a.s-20).dx)*a.dz)/40})),length,order:process.argv.length>2?process.argv.slice(2).map(Number):[1,0,2]})
 for(const r of results){
  console.log(['Grand Prix','Time trial','Drift'][r.id],r.t?chrono(r.t):'DNF','lap',r.lap,'position',r.position,'drift',r.drift,'top',r.top,'max offset',r.max.toFixed(1),'hits',r.hits,'slip',r.maxSlip.toFixed(1),'deg',r.slideFrames,'ticks',r.longest)
  if(!r.t||r.id===2&&r.drift<1||r.max>15||r.hits>3){console.error(r);process.exitCode=1}
 }
}finally{await finish()}
